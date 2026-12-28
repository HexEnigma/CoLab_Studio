from django.contrib import admin
from django.urls import path, re_path
from users.views import (
    UserRegistrationView,
    PasswordResetRequestView,
    PasswordResetVerifyView,
    PasswordResetConfirmView,
    PasswordChangeView
)
from rest_framework_simplejwt.views import TokenObtainPairView, TokenRefreshView
from workspaces.views import (
    WorkspaceListCreateView,
    WorkspaceDetailView,
    PresenceStatsView,
    WorkspaceMemberManagerView,
    WorkspaceActivityView
)

urlpatterns = [
    path('admin/', admin.site.urls),
    
    # System Authentication Endpoints
    path('api/v1/auth/register/', UserRegistrationView.as_view(), name='auth_register'),
    path('api/v1/auth/token/', TokenObtainPairView.as_view(), name='token_obtain_pair'),
    path('api/v1/auth/token/refresh/', TokenRefreshView.as_view(), name='token_refresh'),
    
    # Password Reset & Change Endpoints
    path('api/v1/auth/password-reset/', PasswordResetRequestView.as_view(), name='password_reset'),
    path('api/v1/auth/password-reset/verify/', PasswordResetVerifyView.as_view(), name='password_reset_verify'),
    path('api/v1/auth/password-reset/confirm/', PasswordResetConfirmView.as_view(), name='password_reset_confirm'),
    path('api/v1/auth/password-change/', PasswordChangeView.as_view(), name='password_change'),
    
    # Workspace Endpoints
    path('api/v1/workspaces/', WorkspaceListCreateView.as_view(), name='workspace-list-create'),
    
    # Activity route MUST come before <slug:slug> so it isn't swallowed by the slug catcher
    path('api/v1/workspaces/activity/', WorkspaceActivityView.as_view(), name='workspace-activity'),
    
    path('api/v1/workspaces/<slug:slug>/', WorkspaceDetailView.as_view(), name='workspace-detail'),
    path('api/v1/workspaces/<slug:slug>/members/', WorkspaceMemberManagerView.as_view(), name='workspace-members-add'),
    path('api/v1/workspaces/<slug:slug>/members/<int:user_id>/', WorkspaceMemberManagerView.as_view(), name='workspace-members-manage'),
    
    path('api/v1/presence/', PresenceStatsView.as_view(), name='presence-stats'),
]
# ---------------------------------------------------------
# Health check + SPA catch-all (must remain last)
# ---------------------------------------------------------
from core.views import healthz, serve_spa

urlpatterns += [
    path('healthz/', healthz, name='healthz'),
    # Serve the React SPA for any unmatched path, but never intercept
    # API, admin, static, media, websocket, healthz, or Vite's /assets/.
    re_path(
        r'^(?!api/|admin/|static/|media/|ws/|healthz/|assets/).*$',
        serve_spa,
        name='spa',
    ),
]