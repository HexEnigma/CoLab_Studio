from urllib.parse import parse_qs
from channels.middleware import BaseMiddleware
from django.contrib.auth.models import AnonymousUser
from django.contrib.auth import get_user_model
from rest_framework_simplejwt.tokens import UntypedToken
from django.conf import settings
from jwt import decode as jwt_decode
from asgiref.sync import sync_to_async


@sync_to_async
def get_user_from_token(token):
    try:
        # Validate token using Simple JWT
        UntypedToken(token)
        decoded = jwt_decode(token, settings.SECRET_KEY, algorithms=['HS256'])
        user_id = decoded.get('user_id') or decoded.get('user_id')
        User = get_user_model()
        return User.objects.get(id=user_id)
    except Exception:
        return None


class JWTAuthMiddleware(BaseMiddleware):
    """Custom ASGI middleware that reads JWT access token from the WebSocket
    query string as `token=<ACCESS_TOKEN>` and authenticates the connecting user.
    """
    async def __call__(self, scope, receive, send):
        query_string = scope.get('query_string', b'').decode()
        qs = parse_qs(query_string)
        token = None
        if 'token' in qs:
            token = qs['token'][0]
        elif 'access' in qs:
            token = qs['access'][0]

        if token:
            user = await get_user_from_token(token)
            if user:
                scope['user'] = user
            else:
                scope['user'] = AnonymousUser()
        else:
            scope['user'] = AnonymousUser()

        return await super().__call__(scope, receive, send)


def JWTAuthMiddlewareStack(inner):
    return JWTAuthMiddleware(inner)
