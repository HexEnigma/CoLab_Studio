from rest_framework import generics, status
from rest_framework.permissions import IsAuthenticated
from rest_framework.views import APIView
from rest_framework.response import Response
from django.shortcuts import get_object_or_404
from django.utils import timezone
from datetime import timedelta
from django.contrib.auth import get_user_model

from .models import Workspace, ActiveConnection, WorkspaceMember, ActivityLog
from .serializers import WorkspaceSerializer, WorkspaceMemberSerializer
from .permissions import IsWorkspaceEditorOrReadOnly

User = get_user_model()

class WorkspaceListCreateView(generics.ListCreateAPIView):
    serializer_class = WorkspaceSerializer
    permission_classes = [IsAuthenticated]

    def get_queryset(self):
        return Workspace.objects.filter(members=self.request.user).distinct()

    def perform_create(self, serializer):
        workspace = serializer.save(owner=self.request.user)
        WorkspaceMember.objects.create(workspace=workspace, user=self.request.user, role='owner')
        ActivityLog.objects.create(workspace=workspace, user=self.request.user, action="created this workspace")


class WorkspaceDetailView(generics.RetrieveUpdateDestroyAPIView):
    serializer_class = WorkspaceSerializer
    permission_classes = [IsAuthenticated, IsWorkspaceEditorOrReadOnly]
    lookup_field = 'slug'

    def get_queryset(self):
        return Workspace.objects.filter(rbac_members__user=self.request.user).distinct()

    def perform_update(self, serializer):
        workspace = serializer.save()
        ActivityLog.objects.create(workspace=workspace, user=self.request.user, action="updated workspace settings")


class WorkspaceMemberManagerView(APIView):
    permission_classes = [IsAuthenticated]

    def post(self, request, slug):
        workspace = get_object_or_404(Workspace, slug=slug)
        if not WorkspaceMember.objects.filter(workspace=workspace, user=request.user, role='owner').exists():
            return Response({'error': 'Only owners can add members'}, status=status.HTTP_403_FORBIDDEN)

        email = request.data.get('email')
        role = request.data.get('role', 'viewer')
        try:
            new_user = User.objects.get(email=email)
        except User.DoesNotExist:
            return Response({'error': 'User with this email not found'}, status=status.HTTP_404_NOT_FOUND)

        member, created = WorkspaceMember.objects.get_or_create(workspace=workspace, user=new_user, defaults={'role': role})
        if not created:
            return Response({'error': 'User is already a member'}, status=status.HTTP_400_BAD_REQUEST)

        target_name = getattr(new_user, 'username', new_user.email)
        ActivityLog.objects.create(workspace=workspace, user=request.user, action=f"added {target_name} as {role}")
        return Response(WorkspaceMemberSerializer(member).data, status=status.HTTP_201_CREATED)

    def patch(self, request, slug, user_id):
        workspace = get_object_or_404(Workspace, slug=slug)
        if not WorkspaceMember.objects.filter(workspace=workspace, user=request.user, role='owner').exists():
            return Response({'error': 'Only owners can change roles'}, status=status.HTTP_403_FORBIDDEN)

        member = get_object_or_404(WorkspaceMember, workspace=workspace, user__id=user_id)
        if member.user == request.user:
            return Response({'error': 'You cannot change your own owner status'}, status=status.HTTP_400_BAD_REQUEST)

        member.role = request.data.get('role', member.role)
        member.save()

        target_name = getattr(member.user, 'username', member.user.email)
        ActivityLog.objects.create(workspace=workspace, user=request.user, action=f"changed {target_name}'s role to {member.role}")
        return Response(WorkspaceMemberSerializer(member).data, status=status.HTTP_200_OK)

    def delete(self, request, slug, user_id):
        workspace = get_object_or_404(Workspace, slug=slug)
        if not WorkspaceMember.objects.filter(workspace=workspace, user=request.user, role='owner').exists():
            return Response({'error': 'Only owners can remove members'}, status=status.HTTP_403_FORBIDDEN)

        member = get_object_or_404(WorkspaceMember, workspace=workspace, user__id=user_id)
        if member.user == request.user:
            return Response({'error': 'You cannot remove yourself'}, status=status.HTTP_400_BAD_REQUEST)

        target_name = getattr(member.user, 'username', member.user.email)
        member.delete()

        ActivityLog.objects.create(workspace=workspace, user=request.user, action=f"removed {target_name} from the workspace")
        return Response(status=status.HTTP_204_NO_CONTENT)


class PresenceStatsView(APIView):
    permission_classes = [IsAuthenticated]

    def get(self, request, *args, **kwargs):
        user_workspaces = Workspace.objects.filter(members=request.user).distinct()
        member_ids = WorkspaceMember.objects.filter(workspace__in=user_workspaces).values_list('user', flat=True).distinct()
        cutoff = timezone.now() - timedelta(minutes=5)
        active_count = ActiveConnection.objects.filter(
            user_id__in=member_ids,
            connected_at__gte=cutoff
        ).values('user').distinct().count()
        return Response({'members_count': member_ids.count(), 'active_count': active_count})


class WorkspaceActivityView(APIView):
    permission_classes = [IsAuthenticated]

    def get(self, request):
        user_workspaces = Workspace.objects.filter(members=request.user)
        logs = ActivityLog.objects.filter(workspace__in=user_workspaces)[:20]

        data = []
        for log in logs:
            # ✅ Prefer username, fallback to email, then "System"
            actor = getattr(log.user, 'username', None) if log.user else None
            if not actor:
                actor = log.user.email if log.user else "System"

            data.append({
                "id": log.id,
                "title": log.action,
                "time": log.timestamp.strftime("%Y-%m-%d %H:%M"),
                "workspace": log.workspace.name,
                "actor": actor
            })
        return Response(data)