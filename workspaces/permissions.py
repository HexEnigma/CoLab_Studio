from rest_framework import permissions
from .models import WorkspaceMember

class IsWorkspaceEditorOrReadOnly(permissions.BasePermission):
    """
    - SAFE_METHODS (GET) are allowed for any member.
    - PATCH/PUT are only allowed for 'editor' and 'owner'.
    - DELETE is strictly reserved for the 'owner'.
    """
    def has_object_permission(self, request, view, obj):
        if not request.user or not request.user.is_authenticated:
            return False

        try:
            membership = WorkspaceMember.objects.get(workspace=obj, user=request.user)
        except WorkspaceMember.DoesNotExist:
            return False  # Not a member, block entirely

        # Viewers get read-only access
        if request.method in permissions.SAFE_METHODS:
            return True

        # Only the Owner can delete the workspace
        if request.method == 'DELETE':
            return membership.role == 'owner'

        # Editors and Owners can save code/docs
        return membership.role in ['owner', 'editor']