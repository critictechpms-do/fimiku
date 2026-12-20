
import json

from django.core.exceptions import ValidationError
from django.core.validators import validate_email

from rest_framework import status, views, permissions
from rest_framework.response import Response

from .models import BulkOrderInquiry
from .email_service import (
    send_bulk_order_business_notification,
    send_bulk_order_customer_confirmation,
)


class BulkOrderInquiryCreateView(views.APIView):
    permission_classes = [permissions.AllowAny]

    def post(self, request):
        data = request.data

        required_fields = (
            "contact_name",
            "email",
            "phone",
        )

        missing = [
            field for field in required_fields
            if not str(data.get(field, "")).strip()
        ]

        if missing:
            return Response(
                {
                    "detail": "Please complete all required fields.",
                    "fields": missing,
                },
                status=status.HTTP_400_BAD_REQUEST,
            )

        email = str(data.get("email", "")).strip()

        try:
            validate_email(email)
        except ValidationError:
            return Response(
                {"detail": "Please enter a valid email address."},
                status=status.HTTP_400_BAD_REQUEST,
            )

        contact_name = str(data.get("contact_name", "")).strip()
        phone = str(data.get("phone", "")).strip()
        company_name = str(data.get("company_name", "")).strip()
        message = str(data.get("message", "")).strip()

        if (
            len(contact_name) > 150
            or len(phone) > 25
            or len(company_name) > 180
            or len(message) > 3000
        ):
            return Response(
                {"detail": "One or more fields exceed the allowed length."},
                status=status.HTTP_400_BAD_REQUEST,
            )

        products = data.get("products")

        if not isinstance(products, list) or not products:
            return Response(
                {"detail": "Please select at least one product."},
                status=status.HTTP_400_BAD_REQUEST,
            )

        if len(products) > 50:
            return Response(
                {"detail": "You can select up to 50 products per enquiry."},
                status=status.HTTP_400_BAD_REQUEST,
            )

        selected_lines = []
        total_quantity = 0

        for item in products:
            if not isinstance(item, dict):
                return Response(
                    {"detail": "Invalid product selection."},
                    status=status.HTTP_400_BAD_REQUEST,
                )

            category = str(item.get("category", "")).strip()
            product_name = str(item.get("name", "")).strip()

            try:
                quantity = int(item.get("quantity"))
            except (TypeError, ValueError):
                quantity = 0

            if not category or not product_name or quantity < 1:
                return Response(
                    {
                        "detail": (
                            "Each selected product must have a category, "
                            "product name and valid quantity."
                        )
                    },
                    status=status.HTTP_400_BAD_REQUEST,
                )

            if len(category) > 150 or len(product_name) > 220:
                return Response(
                    {"detail": "A selected product name is too long."},
                    status=status.HTTP_400_BAD_REQUEST,
                )

            total_quantity += quantity

            if total_quantity > 1000000:
                return Response(
                    {"detail": "Total quantity cannot exceed 1,000,000."},
                    status=status.HTTP_400_BAD_REQUEST,
                )

            selected_lines.append(
                f"- Category: {category} | "
                f"Product: {product_name} | "
                f"Quantity: {quantity}"
            )

        product_summary = (
            f"{len(products)} selected product(s)"
        )

        # Store detailed selections in the existing message field.
        selection_details = (
            "SELECTED PRODUCTS\n"
            "------------------------------\n"
            + "\n".join(selected_lines)
        )

        complete_message = (
            f"{selection_details}\n\n"
            f"ADDITIONAL REQUIREMENTS\n{message or 'None'}"
        )

        # Keep the existing database structure unchanged.
        inquiry = BulkOrderInquiry.objects.create(
            company_name=company_name,
            contact_name=contact_name,
            email=email,
            phone=phone,
            product_interest=product_summary,
            quantity=total_quantity,
            message=complete_message,
        )

        business_email_sent = (
            send_bulk_order_business_notification(inquiry)
        )

        customer_email_sent = (
            send_bulk_order_customer_confirmation(inquiry)
        )

        return Response(
            {
                "detail": "Your bulk order enquiry has been received.",
                "id": str(inquiry.pk),
                "business_email_sent": business_email_sent,
                "customer_confirmation_sent": customer_email_sent,
            },
            status=status.HTTP_201_CREATED,
        )
