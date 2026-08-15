from rest_framework import generics, status
from rest_framework.permissions import IsAuthenticated, AllowAny
from rest_framework.views import APIView
from rest_framework.response import Response
from django.shortcuts import get_object_or_404
from django.db.models import Count, Q  # ✅ Added Q
from django.utils import timezone
from datetime import timedelta
from django.contrib.auth import get_user_model

from .models import Workspace, ActiveConnection, WorkspaceMember
from .serializers import WorkspaceSerializer, WorkspaceMemberSerializer
from .permissions import IsWorkspaceEditorOrReadOnly

User = get_user_model()


class WorkspaceListCreateView(generics.ListCreateAPIView):
    """
    GET: Lists all workspaces the authenticated user is a member of.
    POST: Creates a new workspace and assigns the creator as the OWNER.
    """
    serializer_class = WorkspaceSerializer
    
    # Strict security: No token, no access.
    permission_classes = [IsAuthenticated]

    def get_queryset(self):
        # ✅ THE FIX: Fetch if you are in the members list OR if you are the direct owner
        return Workspace.objects.filter(
            Q(members=self.request.user) | Q(owner=self.request.user)
        ).distinct()


class WorkspaceDetailView(generics.RetrieveUpdateDestroyAPIView):
    """
    GET: Fetches a single workspace's data (including the schema_code).
    PUT/PATCH: Updates the schema_code when the user types in the editor.
    """
    serializer_class = WorkspaceSerializer
    
    # ✅ Apply our new ironclad permission class instead of AllowAny
    permission_classes = [IsAuthenticated, IsWorkspaceEditorOrReadOnly] 
    lookup_field = 'slug'

    def get_queryset(self):
        # ✅ THE FIX: Apply the same dual-check logic here
        return Workspace.objects.filter(
            Q(rbac_members__user=self.request.user) | Q(owner=self.request.user)
        ).distinct()


# --- NEW MEMBER MANAGEMENT VIEW ---
class WorkspaceMemberManagerView(APIView):
    permission_classes = [IsAuthenticated]

    def post(self, request, slug):
        """Add a new member via email"""
        workspace = get_object_or_404(Workspace, slug=slug)
        
        # Verify the person making the request is the Owner
        if not WorkspaceMember.objects.filter(workspace=workspace, user=request.user, role='owner').exists():
            return Response({'error': 'Only owners can add members'}, status=status.HTTP_403_FORBIDDEN)
            
        email = request.data.get('email')
        role = request.data.get('role', 'viewer')
        
        try:
            new_user = User.objects.get(email=email)
        except User.DoesNotExist:
            return Response({'error': 'User with this email not found'}, status=status.HTTP_404_NOT_FOUND)
            
        member, created = WorkspaceMember.objects.get_or_create(
            workspace=workspace, 
            user=new_user,
            defaults={'role': role}
        )
        
        if not created:
            return Response({'error': 'User is already a member'}, status=status.HTTP_400_BAD_REQUEST)
            
        return Response(WorkspaceMemberSerializer(member).data, status=status.HTTP_201_CREATED)

    def patch(self, request, slug, user_id):
        """Update an existing member's role"""
        workspace = get_object_or_404(Workspace, slug=slug)
        
        if not WorkspaceMember.objects.filter(workspace=workspace, user=request.user, role='owner').exists():
            return Response({'error': 'Only owners can change roles'}, status=status.HTTP_403_FORBIDDEN)

        member = get_object_or_404(WorkspaceMember, workspace=workspace, user__id=user_id)
        
        # Prevent the owner from accidentally downgrading themselves
        if member.user == request.user:
            return Response({'error': 'You cannot change your own owner status'}, status=status.HTTP_400_BAD_REQUEST)

        member.role = request.data.get('role', member.role)
        member.save()
        
        return Response(WorkspaceMemberSerializer(member).data, status=status.HTTP_200_OK)

    def delete(self, request, slug, user_id):
        """Remove a member from the workspace"""
        workspace = get_object_or_404(Workspace, slug=slug)
        
        if not WorkspaceMember.objects.filter(workspace=workspace, user=request.user, role='owner').exists():
            return Response({'error': 'Only owners can remove members'}, status=status.HTTP_403_FORBIDDEN)

        member = get_object_or_404(WorkspaceMember, workspace=workspace, user__id=user_id)
        
        if member.user == request.user:
            return Response({'error': 'You cannot remove yourself'}, status=status.HTTP_400_BAD_REQUEST)

        member.delete()
        return Response(status=status.HTTP_204_NO_CONTENT)


class PresenceStatsView(APIView):
    """Return the current active user count and member count for the requesting user."""
    permission_classes = [IsAuthenticated]

    def get(self, request, *args, **kwargs):
        # Members: distinct users across workspaces the requesting user owns or belongs to.
        # Counting distinct user IDs prevents the same teammate being counted twice when
        # they are part of more than one workspace.
        user_workspaces = Workspace.objects.filter(
            Q(members=request.user) | Q(owner=request.user)
        ).distinct()
        member_ids = WorkspaceMember.objects.filter(workspace__in=user_workspaces).values_list('user', flat=True).distinct()
        members_count = member_ids.count()

        # Active: only members of those workspaces with a recent connection.
        # This avoids displaying online users from unrelated teams/workspaces.
        cutoff = timezone.now() - timedelta(minutes=5)
        active_count = ActiveConnection.objects.filter(
            user_id__in=member_ids,
            connected_at__gte=cutoff,
        ).values('user').distinct().count()

        return Response({'members_count': members_count, 'active_count': active_count})
