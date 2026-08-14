from rest_framework import permissions
from .models import WorkspaceMember

class IsWorkspaceEditorOrReadOnly(permissions.BasePermission):
    """
    - SAFE_METHODS (GET) are allowed for any member.
    - PATCH/PUT are only allowed for 'editor' and 'owner'.
    - Direct owners (legacy) are always allowed.
    """
    def has_object_permission(self, request, view, obj):
        if not request.user or not request.user.is_authenticated:
            return False

        # ✅ THE FIX: If you are the core owner (legacy workspace), let you through unconditionally.
        if obj.owner == request.user:
            return True

        try:
            membership = WorkspaceMember.objects.get(workspace=obj, user=request.user)
        except WorkspaceMember.DoesNotExist:
            return False  # Not a member of this workspace

        # If they just want to view (GET), let them in
        if request.method in permissions.SAFE_METHODS:
            return True

        # If they want to edit (PATCH/PUT), they must be an editor or owner
        return membership.role in ['owner', 'editor']