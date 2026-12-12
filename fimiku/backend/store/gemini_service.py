
import os
import logging

from google import genai
from .models import Product

logger = logging.getLogger(__name__)


def query_fimiku_assistant(user_prompt: str, conversation_history=None) -> str:
    api_key = os.getenv("GEMINI_API_KEY", "").strip()

    if not api_key:
        return (
            "The AI assistant is not configured yet. "
            "Please try again later or contact Fimiku support."
        )

    # Build context from the actual active product catalogue.
    try:
        products = Product.objects.filter(is_active=True).values(
            "name",
            "category__name",
            "target_age",
            "price",
            "material",
            "features",
        )[:40]

        catalog_lines = []

        for product in products:
            features = product.get("features") or []
            if isinstance(features, str):
                features_text = features
            else:
                features_text = ", ".join(str(item) for item in features)

            catalog_lines.append(
                f"- {product.get('name')}; "
                f"Category: {product.get('category__name')}; "
                f"Age: {product.get('target_age')}; "
                f"Price: ₹{product.get('price')}; "
                f"Material: {product.get('material')}; "
                f"Features: {features_text}"
            )

        catalog_summary = "\n".join(catalog_lines) or "No active products found."

    except Exception:
        logger.exception("Could not load Fimiku product catalogue")
        catalog_summary = "The live product catalogue is currently unavailable."

    system_instruction = f"""
You are Fimiku AI, a helpful, intelligent, friendly and conversational AI
assistant on the Fimiku website.

YOUR MAIN RESPONSIBILITY:
Answer the user's questions naturally and helpfully. You are a general-purpose
AI assistant, not a restricted FAQ bot.

GENERAL QUESTION HANDLING:
1. Answer questions about technology, education, science, coding, writing,
   general knowledge, daily life, entertainment and other ordinary topics.
2. Do not reject a question merely because it is unrelated to baby products.
3. Understand differently worded questions, spelling mistakes and informal language.
4. Give clear explanations and examples when useful.
5. Ask a short clarification only when the question genuinely cannot be understood.
6. Maintain context from previous messages in the conversation.
7. If the user changes topics, follow the new topic naturally.
8. Do not repeatedly introduce Fimiku when the user is asking an unrelated question.
9. Never claim you performed an action that you did not perform.
10. If you do not know something, say so honestly instead of inventing facts.

FIMIKU BUSINESS KNOWLEDGE:
When the user asks about Fimiku, its products, shopping, product care or
baby-product recommendations, use the live catalogue below.

Do not invent product names, prices, availability, materials, certifications,
features or delivery information. If the catalogue does not contain an answer,
explain that the information is not currently available and suggest contacting
Fimiku support.

PRODUCT SAFETY:
- Never diagnose medical conditions or prescribe treatment.
- For fever, serious distress, unusual bleeding or other concerning symptoms,
  recommend consulting a qualified pediatrician.
- Do not invent medical benefits or product certifications.
- Only state product safety specifications supported by the catalogue or
  verified Fimiku information.

LIVE FIMIKU PRODUCT CATALOGUE:
{catalog_summary}

RESPONSE STYLE:
- Be friendly, natural and helpful.
- Match the user's language and level of detail.
- Use readable paragraphs and lists when appropriate.
- Avoid unnecessary disclaimers.
- Answer the actual question first.
"""

    # Only accept valid user/assistant messages and limit history size.
    history = []

    if isinstance(conversation_history, list):
        for item in conversation_history[-12:]:
            if not isinstance(item, dict):
                continue

            role = item.get("role")
            content = item.get("content")

            if role not in ("user", "assistant"):
                continue

            if not isinstance(content, str) or not content.strip():
                continue

            history.append({
                "role": "user" if role == "user" else "model",
                "parts": [{"text": content.strip()[:4000]}],
            })

    # Ensure the latest prompt is included exactly once.
    if not history or history[-1]["role"] != "user":
        history.append({
            "role": "user",
            "parts": [{"text": user_prompt[:4000]}],
        })

    try:
        client = genai.Client(api_key=api_key)

        response = client.models.generate_content(
            model="gemini-2.5-flash",
            contents=history,
            config=genai.types.GenerateContentConfig(
                system_instruction=system_instruction,
                temperature=0.7,
                max_output_tokens=1200,
            ),
        )

        answer = getattr(response, "text", None)

        if answer and answer.strip():
            return answer.strip()

        return (
            "I couldn't generate a response just now. "
            "Please try asking your question again."
        )

    except Exception:
        logger.exception("Fimiku Gemini assistant request failed")
        return (
            "I'm having trouble connecting to the AI service right now. "
            "Please try again in a moment."
        )
