from rest_framework import serializers
from django.utils.text import slugify
from .models import Workspace, WorkspaceMember
import uuid

# --- NEW MEMBER SERIALIZER (Updated with Name) ---
class WorkspaceMemberSerializer(serializers.ModelSerializer):
    email = serializers.EmailField(source='user.email', read_only=True)
    name = serializers.SerializerMethodField()  # ✅ Add custom name field
    
    class Meta:
        model = WorkspaceMember
        fields = ['id', 'user', 'email', 'name', 'role', 'added_at']
        read_only_fields = ['added_at']

    def get_name(self, obj):
        # Safely combine first and last name
        full_name = f"{obj.user.first_name} {obj.user.last_name}".strip()
        
        # Fallback logic: Name -> Username -> Email
        if full_name:
            return full_name
        if obj.user.username:
            return obj.user.username
        return obj.user.email


# --- EXISTING WORKSPACE SERIALIZER (updated) ---
class WorkspaceSerializer(serializers.ModelSerializer):
    # ✅ Added source='rbac_members'
    members = WorkspaceMemberSerializer(source='rbac_members', many=True, read_only=True)
    
    class Meta:
        model = Workspace
        fields = ['id', 'name', 'slug', 'schema_code', 'documentation', 'owner', 'members', 'created_at', 'updated_at']
        read_only_fields = ['id', 'slug', 'created_at', 'updated_at', 'owner']

    def create(self, validated_data):
        # Auto-generate a unique slug (e.g., "my-project-a1b2c3")
        base_slug = slugify(validated_data['name'])
        unique_slug = f"{base_slug}-{uuid.uuid4().hex[:6]}"
        
        # Extract the authenticated user making the API request
        user = self.context['request'].user
        
        # Set the owner to the current user
        validated_data['owner'] = user
        
        # Create the Workspace instance
        workspace = Workspace.objects.create(slug=unique_slug, **validated_data)
        
        # Securely lock the creator in as the OWNER (role = 'owner')
        WorkspaceMember.objects.create(
            workspace=workspace,
            user=user,
            role='owner'
        )
        
        return workspace