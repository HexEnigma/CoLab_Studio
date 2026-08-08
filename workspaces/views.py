from rest_framework import generics
from rest_framework.permissions import IsAuthenticated, AllowAny
from .models import Workspace
from .serializers import WorkspaceSerializer
from rest_framework.views import APIView
from rest_framework.response import Response
from django.db.models import Count
from .models import ActiveConnection, WorkspaceMember
from rest_framework.permissions import IsAuthenticated
from django.utils import timezone
from datetime import timedelta

class WorkspaceListCreateView(generics.ListCreateAPIView):
    """
    GET: Lists all workspaces the authenticated user is a member of.
    POST: Creates a new workspace and assigns the creator as the OWNER.
    """
    serializer_class = WorkspaceSerializer
    
    # Strict security: No token, no access.
    permission_classes = [IsAuthenticated]

    def get_queryset(self):
        # Data isolation: A user can NEVER see a workspace they don't belong to.
        # This filters the database where the user matches the 'members' list.
        return Workspace.objects.filter(members=self.request.user).distinct()


class WorkspaceDetailView(generics.RetrieveUpdateDestroyAPIView):
    """
    GET: Fetches a single workspace's data (including the schema_code).
    PUT/PATCH: Updates the schema_code when the user types in the editor.
    """
    serializer_class = WorkspaceSerializer
    
    # FIX 1: Allow anyone with the slug link to view and edit this workspace
    permission_classes = [AllowAny] 
    
    # This tells Django to look for the 'slug' in the URL instead of the ID
    lookup_field = 'slug'

    def get_queryset(self):
        # FIX 2: Since users might not be logged in, we can't filter by request.user.
        # If they know the exact slug, they are allowed to access the object.
        return Workspace.objects.all()


class PresenceStatsView(APIView):
    """Return the current active user count and member count for the requesting user."""
    permission_classes = [IsAuthenticated]

    def get(self, request, *args, **kwargs):
        # Members: distinct users across all workspaces the user belongs to
        user_workspaces = Workspace.objects.filter(members=request.user)
        member_ids = WorkspaceMember.objects.filter(workspace__in=user_workspaces).values_list('user', flat=True).distinct()
        members_count = member_ids.count()

        # Active: distinct users with recent ActiveConnection entries
        cutoff = timezone.now() - timedelta(minutes=5)
        active_count = ActiveConnection.objects.filter(connected_at__gte=cutoff).values('user').distinct().count()

        return Response({'members_count': members_count, 'active_count': active_count})