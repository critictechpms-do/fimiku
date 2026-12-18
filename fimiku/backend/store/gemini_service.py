import logging
import os

from google import genai
from .models import Product

logger = logging.getLogger(__name__)


def _get_product_catalogue() -> str:
    """Build a small, current catalogue context without blocking the chat on errors."""
    try:
        products = (
            Product.objects.filter(is_active=True)
            .values(
                "name",
                "category__name",
                "target_age",
                "price",
                "material",
                "features",
            )[:30]
        )

        lines = []
        for product in products:
            features = product.get("features") or []
            if isinstance(features, str):
                feature_text = features
            else:
                feature_text = ", ".join(str(item) for item in features)

            lines.append(
                f"- {product.get('name')}; "
                f"Category: {product.get('category__name')}; "
                f"Age: {product.get('target_age')}; "
                f"Price: ₹{product.get('price')}; "
                f"Material: {product.get('material')}; "
                f"Features: {feature_text}"
            )

        return "\n".join(lines) or "No active products found."
    except Exception:
        logger.exception("Fimiku AI could not load the product catalogue")
        return "The live product catalogue is temporarily unavailable."


def query_fimiku_assistant(user_prompt: str, conversation_history=None) -> str:
    api_key = os.getenv("GEMINI_API_KEY", "").strip()

    if not api_key:
        logger.error("Fimiku AI is unavailable: GEMINI_API_KEY is not configured")
        return (
            "Fimiku AI is temporarily unavailable because its service is not "
            "configured. Please contact Fimiku support."
        )

    catalogue = _get_product_catalogue()

    system_instruction = f"""
You are Fimiku AI, a fast, friendly and useful assistant on the Fimiku website.

Answer the customer's actual question directly. You can answer general questions
about education, science, technology, coding, writing and everyday topics. Do not
force unrelated questions back to Fimiku.

When asked about Fimiku products, use only the catalogue below. Never invent
product names, prices, stock, materials, certifications, safety claims or delivery
details. If a detail is not listed, say that you cannot confirm it and suggest
contacting Fimiku support.

For baby or child health concerns, do not diagnose or prescribe treatment.
Recommend speaking with a qualified paediatrician for medical concerns.
Do not claim a product treats or prevents a medical condition.

Keep answers concise and quick by default (usually 2-5 sentences). Use bullets
when they make the answer easier to follow. Match the customer's language.
Ask a clarification only when genuinely necessary.

LIVE FIMIKU PRODUCT CATALOGUE:
{catalogue}
"""

    history = []
    if isinstance(conversation_history, list):
        for item in conversation_history[-10:]:
            if not isinstance(item, dict):
                continue

            role = item.get("role")
            text = item.get("content")

            if role not in ("user", "assistant"):
                continue
            if not isinstance(text, str) or not text.strip():
                continue

            history.append(
                {
                    "role": "user" if role == "user" else "model",
                    "parts": [{"text": text.strip()[:2500]}],
                }
            )

    # Ensure the latest question is included exactly once.
    if not history or history[-1]["role"] != "user":
        history.append(
            {
                "role": "user",
                "parts": [{"text": user_prompt.strip()[:4000]}],
            }
        )

    # Gemini 2.5 Flash was retired on 1 December 2026.
    # Flash-Lite is the faster first choice; Flash is the fallback.
    primary_model = os.getenv(
        "GEMINI_MODEL", "gemini-3.5-flash-lite"
    ).strip()

    fallback_model = os.getenv(
        "GEMINI_FALLBACK_MODEL", "gemini-3.8-flash"
    ).strip()

    models_to_try = [primary_model]
    if fallback_model and fallback_model != primary_model:
        models_to_try.append(fallback_model)

    client = genai.Client(api_key=api_key)
    last_error = None

    for model_name in models_to_try:
        try:
            response = client.models.generate_content(
                model=model_name,
                contents=history,
                config=genai.types.GenerateContentConfig(
                    system_instruction=system_instruction,
                    temperature=0.4,
                    max_output_tokens=700,
                ),
            )

            answer = getattr(response, "text", None)
            if answer and answer.strip():
                logger.info("Fimiku AI response generated using %s", model_name)
                return answer.strip()

            logger.warning("Fimiku AI returned an empty response from %s", model_name)
            last_error = RuntimeError("The AI provider returned an empty response.")

        except Exception as exc:
            last_error = exc
            # Log the provider error on the server, never expose credentials to the browser.
            logger.exception("Fimiku AI request failed using model %s", model_name)

    error_text = str(last_error or "").lower()

    if "api key" in error_text or "api_key" in error_text or "unauthorized" in error_text:
        return (
            "Fimiku AI could not authenticate with its AI provider. "
            "The service administrator needs to check the Gemini API key."
        )

    if "quota" in error_text or "resource_exhausted" in error_text or "429" in error_text:
        return (
            "Fimiku AI is temporarily busy. Please wait a little and try again."
        )

    if "permission" in error_text or "forbidden" in error_text or "403" in error_text:
        return (
            "Fimiku AI is not currently authorised to use its AI service. "
            "The service administrator needs to check the Gemini project access."
        )

    return (
        "Fimiku AI is temporarily unavailable. Please try again in a moment."
    )
