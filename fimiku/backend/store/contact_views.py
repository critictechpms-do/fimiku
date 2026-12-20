
from types import SimpleNamespace

from django.core.validators import validate_email
from django.core.exceptions import ValidationError

from rest_framework import status, views, permissions
from rest_framework.response import Response

from .email_service import send_contact_query_business_notification


class ContactQueryCreateView(views.APIView):
    permission_classes = [permissions.AllowAny]

    def post(self, request):
        data = request.data

        name = str(data.get("name", "")).strip()
        email = str(data.get("email", "")).strip()
        phone = str(data.get("phone", "")).strip()
        subject = str(data.get("subject", "")).strip()
        message = str(data.get("message", "")).strip()

        if not all([name, email, subject, message]):
            return Response(
                {"error": "Name, email, subject and message are required."},
                status=status.HTTP_400_BAD_REQUEST,
            )

        if len(name) > 150 or len(subject) > 220 or len(phone) > 25:
            return Response(
                {"error": "One or more fields exceed the allowed length."},
                status=status.HTTP_400_BAD_REQUEST,
            )

        if len(message) > 5000:
            return Response(
                {"error": "Message must not exceed 5000 characters."},
                status=status.HTTP_400_BAD_REQUEST,
            )

        try:
            validate_email(email)
        except ValidationError:
            return Response(
                {"error": "Please enter a valid email address."},
                status=status.HTTP_400_BAD_REQUEST,
            )

        query = SimpleNamespace(
            name=name,
            email=email,
            phone=phone,
            subject=subject,
            message=message,
        )

        email_sent = send_contact_query_business_notification(query)

        if not email_sent:
            return Response(
                {
                    "error": (
                        "Your message could not be sent right now. "
                        "Please try again later."
                    )
                },
                status=status.HTTP_503_SERVICE_UNAVAILABLE,
            )

        return Response(
            {
                "success": True,
                "message": "Your message has been sent successfully.",
            },
            status=status.HTTP_201_CREATED,
        )
