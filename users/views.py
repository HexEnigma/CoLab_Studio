import random
from rest_framework import generics, status
from rest_framework.response import Response
from rest_framework.permissions import AllowAny, IsAuthenticated
from rest_framework.views import APIView
from django.contrib.auth import get_user_model
from django.core.mail import send_mail
from django.core.cache import cache
from .serializers import UserRegistrationSerializer

User = get_user_model()

class UserRegistrationView(generics.CreateAPIView):
    queryset = User.objects.all()
    serializer_class = UserRegistrationSerializer
    permission_classes = [AllowAny]

    def create(self, request, *args, **kwargs):
        serializer = self.get_serializer(data=request.data)
        if serializer.is_valid():
            self.perform_create(serializer)
            return Response({"message": "User account generated successfully."}, status=status.HTTP_201_CREATED)
        return Response(serializer.errors, status=status.HTTP_400_BAD_REQUEST)

class PasswordResetRequestView(APIView):
    permission_classes = [AllowAny]
    def post(self, request):
        email = request.data.get('email')
        try:
            user = User.objects.get(email=email)
            code = str(random.randint(100000, 999999))
            cache.set(f"reset_code_{email}", code, timeout=900)
            
            send_mail(
                'CoLab Studio - Authentication Override',
                f'Your secure authorization code is: {code}\n\nUse this code to bypass standard authentication protocols.',
                None,
                [email],
                fail_silently=False,
            )
            return Response({"message": "Authorization code transmitted."}, status=status.HTTP_200_OK)
        except User.DoesNotExist:
            return Response({"error": "No architect found with this email designation."}, status=status.HTTP_404_NOT_FOUND)
        except Exception as e:
            return Response({"error": f"Transmission failure: {str(e)}"}, status=status.HTTP_500_INTERNAL_SERVER_ERROR)

class PasswordResetVerifyView(APIView):
    permission_classes = [AllowAny]
    def post(self, request):
        email = request.data.get('email')
        code = request.data.get('code')
        cached_code = cache.get(f"reset_code_{email}")
        
        if cached_code and str(cached_code) == str(code):
            return Response({"message": "Code verified."}, status=status.HTTP_200_OK)
        return Response({"error": "Invalid or expired authorization code."}, status=status.HTTP_400_BAD_REQUEST)

class PasswordResetConfirmView(APIView):
    permission_classes = [AllowAny]
    def post(self, request):
        email = request.data.get('email')
        code = request.data.get('code')
        password = request.data.get('password')
        cached_code = cache.get(f"reset_code_{email}")
        
        if cached_code and str(cached_code) == str(code):
            user = User.objects.get(email=email)
            user.set_password(password)
            user.save()
            cache.delete(f"reset_code_{email}") 
            return Response({"message": "Password successfully overridden."}, status=status.HTTP_200_OK)
        return Response({"error": "Session expired. Please request a new code."}, status=status.HTTP_400_BAD_REQUEST)

# ✅ NEW: Authenticated Password Change
class PasswordChangeView(APIView):
    permission_classes = [IsAuthenticated]
    def post(self, request):
        user = request.user
        old_password = request.data.get('old_password')
        new_password = request.data.get('new_password')
        
        if not user.check_password(old_password):
            return Response({'error': 'Invalid current passcode.'}, status=status.HTTP_400_BAD_REQUEST)
            
        user.set_password(new_password)
        user.save()
        return Response({'message': 'Passcode successfully updated.'}, status=status.HTTP_200_OK)