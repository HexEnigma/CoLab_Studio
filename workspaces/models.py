from django.db import models
from django.conf import settings

DEFAULT_SCHEMA_CODE = """-- Start designing your database schema\nCREATE TABLE users (\n  id SERIAL PRIMARY KEY,\n  name VARCHAR(100) NOT NULL,\n  email VARCHAR(255) UNIQUE\n);\n\nCREATE TABLE projects (\n  id SERIAL PRIMARY KEY,\n  owner_id INTEGER NOT NULL,\n  name VARCHAR(150) NOT NULL,\n  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP\n);\n\nALTER TABLE projects\n  ADD CONSTRAINT projects_owner_id_fkey\n  FOREIGN KEY (owner_id) REFERENCES users(id);\n"""

class Workspace(models.Model):
    """
    The core organizational container in CoLab Studio.
    Every diagram, document, and chat belongs to a workspace.
    """
    name = models.CharField(max_length=255)
    slug = models.SlugField(max_length=255, unique=True, help_text="URL-friendly name")
    
    # This will store the raw text from the Monaco Editor
    schema_code = models.TextField(
        default=DEFAULT_SCHEMA_CODE,
        blank=True
    )
    
    # Documentation field
    documentation = models.TextField(
        blank=True,
        default="# Workspace Documentation\n\nStart writing here..."
    )
    
    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)
    
    # Added explicit owner
    owner = models.ForeignKey(
        settings.AUTH_USER_MODEL,
        on_delete=models.CASCADE,
        related_name='owned_workspaces'
    )
    
    # The members of this workspace, connected through our custom membership model
    members = models.ManyToManyField(
        settings.AUTH_USER_MODEL,
        through='WorkspaceMember',
        related_name='workspaces'
    )

    def __str__(self):
        return self.name


class WorkspaceMember(models.Model):
    """
    The connection table handling Role-Based Access Control (RBAC).
    Determines exactly what a specific user can do inside a specific workspace.
    """
    ROLE_CHOICES = (
        ('owner', 'Owner'),
        ('editor', 'Editor'),
        ('viewer', 'Viewer'),
    )

    # ✅ Changed related_name from 'members' to 'rbac_members'
    workspace = models.ForeignKey(Workspace, on_delete=models.CASCADE, related_name='rbac_members')
    user = models.ForeignKey(settings.AUTH_USER_MODEL, on_delete=models.CASCADE, related_name='workspace_memberships')
    role = models.CharField(max_length=10, choices=ROLE_CHOICES, default='viewer')
    added_at = models.DateTimeField(auto_now_add=True)

    class Meta:
        unique_together = ('workspace', 'user')
        ordering = ['-added_at']

    def __str__(self):
        return f"{self.user.email} - {self.role} in {self.workspace.name}"


class ActiveConnection(models.Model):
    """
    Tracks a single active WebSocket connection for an authenticated user.
    Each browser tab/connection creates one row keyed by `channel_name`.
    The distinct count of `user` across active records is used to compute
    the number of currently-online users (prevents double-counting tabs).
    """
    user = models.ForeignKey(settings.AUTH_USER_MODEL, on_delete=models.CASCADE)
    channel_name = models.CharField(max_length=255, unique=True)
    connected_at = models.DateTimeField(auto_now_add=True)

    def __str__(self):
        return f"{self.user.email} @ {self.connected_at.isoformat()} ({self.channel_name})"


class ChatMessage(models.Model):
    """
    Permanent ledger for all workspace communications.
    """
    workspace = models.ForeignKey(Workspace, on_delete=models.CASCADE, related_name='messages')
    user = models.ForeignKey(settings.AUTH_USER_MODEL, on_delete=models.SET_NULL, null=True)
    text = models.TextField()
    timestamp = models.DateTimeField(auto_now_add=True)

    class Meta:
        ordering = ['timestamp']

    def __str__(self):
        return f"{self.user.email if self.user else 'Unknown'}: {self.text[:20]}"


# ✅ NEW: Activity Log for tracking architectural modifications
class ActivityLog(models.Model):
    """
    Immutable ledger for tracking all architectural modifications.
    """
    workspace = models.ForeignKey(Workspace, on_delete=models.CASCADE, related_name='activity_logs')
    user = models.ForeignKey(settings.AUTH_USER_MODEL, on_delete=models.SET_NULL, null=True)
    action = models.CharField(max_length=255)
    timestamp = models.DateTimeField(auto_now_add=True)

    class Meta:
        ordering = ['-timestamp']

    def __str__(self):
        return f"{self.user.email if self.user else 'System'} - {self.action}"
