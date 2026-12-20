
from django.conf import settings
from django.core.mail import send_mail
from django.utils import timezone


def _send_email(subject, message, recipient):
    """Send one email without interrupting a successful customer operation."""
    from_email = getattr(settings, "DEFAULT_FROM_EMAIL", "")

    if not from_email or not recipient:
        print("[Fimiku Email] Sender or recipient email is not configured.")
        return False

    try:
        return send_mail(
            subject=subject,
            message=message,
            from_email=from_email,
            recipient_list=[recipient],
            fail_silently=False,
        ) == 1
    except Exception as exc:
        print(f"[Fimiku Email Error] {exc}")
        return False


def send_order_confirmation(order):
    """
    Send a purchase confirmation to the customer only.
    Never sends normal purchase notifications to the business inbox.
    """

    if not order.email:
        return False

    items = order.items.select_related("product").all()

    lines = [
        f"Hello {order.full_name},",
        "",
        "Thank you for shopping with Fimiku!",
        "Your order has been successfully placed.",
        "",
        "ORDER DETAILS",
        "------------------------------",
        f"Order ID: {order.pk}",
        f"Order date: {timezone.localtime(order.created_at).strftime('%d %B %Y, %I:%M %p')}",
        "",
        "PRODUCTS",
        "------------------------------",
    ]

    for item in items:
        unit_price = item.price
        quantity = item.quantity
        line_total = unit_price * quantity

        lines.extend([
            f"Product: {item.product_name}",
            f"Quantity: {quantity}",
            f"Unit price: Rs. {unit_price}",
            f"Total: Rs. {line_total}",
            "",
        ])

    lines.extend([
        "PAYMENT SUMMARY",
        "------------------------------",
        f"Subtotal: Rs. {order.total_amount + order.discount_amount}",
        f"Discount: Rs. {order.discount_amount}",
        f"Order total: Rs. {order.total_amount}",
        f"Payment status: {order.payment_status}",
        f"Order status: {order.order_status}",
    ])

    if order.razorpay_payment_id:
        lines.append(f"Payment reference: {order.razorpay_payment_id}")
    elif str(order.payment_status).upper() == "COD":
        lines.append("Payment method: Cash on Delivery")

    lines.extend([
        "",
        "DELIVERY ADDRESS",
        "------------------------------",
        order.full_name,
        order.shipping_address,
        f"{order.city}, {order.state}",
        f"Postal code: {order.postal_code}",
        f"Phone: {order.phone}",
    ])

    # Only include a delivery estimate if the shipping integration
    # actually provides one. Never invent an estimated delivery date.
    expected_delivery = (
        getattr(order, "expected_delivery_date", None)
        or getattr(order, "estimated_delivery_date", None)
    )

    if expected_delivery:
        lines.extend([
            "",
            f"Expected delivery date: {expected_delivery}",
        ])
    else:
        lines.extend([
            "",
            "Expected delivery date: Not available yet.",
            "We will share tracking information when it becomes available.",
        ])

    if order.tracking_url:
        lines.extend([
            "",
            f"Track your order: {order.tracking_url}",
        ])

    lines.extend([
        "",
        "Thank you for choosing Fimiku.",
        "Warm regards,",
        "Team Fimiku",
    ])

    return _send_email(
        subject=f"Fimiku Order Confirmation - #{order.pk}",
        message="\n".join(lines),
        recipient=order.email,
    )


def send_bulk_order_business_notification(inquiry):
    """Notify the business about a new bulk order enquiry only."""

    recipient = getattr(
        settings,
        "BULK_ORDER_NOTIFICATION_EMAIL",
        "",
    ).strip()

    message = (
        "A new bulk order enquiry was submitted on the Fimiku website.\n\n"
        f"Enquiry ID: {inquiry.pk}\n"
        f"Company: {inquiry.company_name or 'Not provided'}\n"
        f"Contact person: {inquiry.contact_name}\n"
        f"Email: {inquiry.email}\n"
        f"Phone: {inquiry.phone}\n"
        f"Products: {inquiry.product_interest}\n"
        f"Quantity: {inquiry.quantity}\n"
        f"Message: {inquiry.message or 'None'}\n"
    )

    return _send_email(
        subject=f"New Fimiku Bulk Order Enquiry - #{inquiry.pk}",
        message=message,
        recipient=recipient,
    )


def send_bulk_order_customer_confirmation(inquiry):
    """Acknowledge receipt of a bulk order enquiry to the customer."""

    message = (
        f"Hello {inquiry.contact_name},\n\n"
        "Thank you for contacting Fimiku about a bulk order.\n\n"
        "We have received your enquiry successfully. "
        "Our team will review your requirements and contact you "
        "regarding the next steps.\n\n"
        f"Enquiry reference: #{inquiry.pk}\n"
        f"Products: {inquiry.product_interest}\n"
        f"Quantity: {inquiry.quantity}\n\n"
        "This email confirms receipt of your enquiry; it is not an "
        "order confirmation or payment receipt.\n\n"
        "Thank you,\n"
        "Team Fimiku"
    )

    return _send_email(
        subject=f"Fimiku Bulk Order Enquiry Received - #{inquiry.pk}",
        message=message,
        recipient=inquiry.email,
    )


def send_contact_query_business_notification(query):
    """
    Notify the business about a Contact Us query.
    The query object must provide name, email, subject and message fields.
    """

    recipient = getattr(
        settings,
        "CONTACT_QUERY_NOTIFICATION_EMAIL",
        "",
    ).strip()

    message = (
        "A new customer query was submitted through the Fimiku website.\n\n"
        f"Name: {query.name}\n"
        f"Email: {query.email}\n"
        f"Subject: {query.subject}\n"
        f"Message:\n{query.message}\n"
    )

    return _send_email(
        subject=f"New Fimiku Website Query: {query.subject}",
        message=message,
        recipient=recipient,
    )
