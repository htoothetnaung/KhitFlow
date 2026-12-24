import os
from dataclasses import dataclass

from google.adk.models.lite_llm import LiteLlm

from app.core.config import get_settings


@dataclass
class ProviderCredentials:
    openai_api_key: str = ""
    gemini_api_key: str = ""
    anthropic_api_key: str = ""
    typesafe_api_key: str = ""
    typesafe_base_url: str = ""


def resolve_adk_model(
    model_name: str | None = None,
    credentials: ProviderCredentials | None = None,
) -> str | LiteLlm | None:
    """Resolve an ADK model string or LiteLlm wrapper using workspace DB credentials (BYOK)
    with optional fallback to environment settings.
    Returns None when no provider API key is configured (triggers deterministic demo mode).
    """
    settings = get_settings()
    chosen = (model_name or settings.default_llm_model).strip()

    openai_key = credentials.openai_api_key if credentials is not None else settings.openai_api_key
    gemini_key = credentials.gemini_api_key if credentials is not None else settings.gemini_api_key
    anthropic_key = (
        credentials.anthropic_api_key if credentials is not None else settings.anthropic_api_key
    )

    if gemini_key:
        os.environ["GEMINI_API_KEY"] = gemini_key

    if chosen.startswith("openai/"):
        return LiteLlm(model=chosen, api_key=openai_key) if openai_key else None
    if chosen.startswith("anthropic/"):
        return LiteLlm(model=chosen, api_key=anthropic_key) if anthropic_key else None
    if chosen.startswith("gemini/"):
        if not gemini_key:
            return None
        # Native Gemini string works directly in ADK without LiteLLM overhead
        return chosen.removeprefix("gemini/")
    if openai_key:
        return LiteLlm(model="openai/gpt-6-luna", api_key=openai_key)
    if gemini_key:
        return "gemini-3.8-flash"
    if anthropic_key:
        return LiteLlm(model="anthropic/claude-haiku-5-5", api_key=anthropic_key)
    return None


def demo_bilingual_reply(node_label: str, user_text: str, route: str | None = None) -> str:
    """Deterministic bilingual response used when no live LLM API key is configured."""
    is_myanmar = any("\u1000" <= ch <= "\u109f" for ch in user_text)
    if route == "payment_slip":
        return (
            f"KBZPay/WavePay ငွေလွှဲစလစ်ကို စစ်ဆေးပြီးပါပြီ ({user_text[:80]})။ "
            "ငွေပမာဏအတည်ပြုရန် စစ်ဆေးနေပါသည်။"
            if is_myanmar
            else f"Extracted KBZPay/WavePay transfer details ({user_text[:80]}). Checking verification threshold."
        )
    if route == "new_order":
        return (
            "မင်္ဂလာပါ။ အော်ဒါလက်ခံရရှိပါပြီ။ ပို့ဆောင်မည့်မြို့နယ်နှင့် ဖုန်းနံပါတ်ကို ပေးပို့ပေးပါ။"
            if is_myanmar
            else "Order received! Please share your Yangon/Mandalay township and phone number to confirm delivery."
        )
    if route == "billing_refund" or route == "vip_complaint":
        return (
            "အဆင်မပြေမှုအတွက် တောင်းပန်ပါသည်။ ငွေပြန်အမ်းခြင်း/VIP ဖြေရှင်းချက်ကို မန်နေဂျာအတည်ပြုချက်ယူပြီး ချက်ချင်းပြန်ကြားပေးပါမည်။"
            if is_myanmar
            else "We're sorry for the inconvenience. A resolution draft has been queued for manager sign-off."
        )
    if route == "book_appointment":
        return (
            "ရက်ချိန်းတောင်းဆိုမှုကို မှတ်သားပြီးပါပြီ။ မနက်ဖြန် နံနက် ၁၀:၀၀ နာရီအတွက် အတည်ပြုပေးထားပါသည်။"
            if is_myanmar
            else "Appointment request logged. Tentatively reserved for tomorrow at 10:00 AM — reply YES to lock it in."
        )
    if route == "false":
        return (
            "ပို့ဆောင်မှုအတွက် မြို့နယ်၊ လမ်းအမည်နှင့် ဖုန်းနံပါတ်အပြည့်အစုံကို ထပ်မံပေးပို့ပေးပါခင်ဗျာ။"
            if is_myanmar
            else "Could you please include your township, street/ward, and phone number so we can dispatch your COD parcel?"
        )
    if route == "true":
        return (
            "လိပ်စာအပြည့်အစုံရရှိပါပြီ။ COD ပို့ဆောင်မှုတိုကင် #KF-2026 ကို ဖန်တီးပြီးပါပြီ။"
            if is_myanmar
            else "Complete delivery address verified! Created COD dispatch ticket #KF-2026."
        )
    return (
        f"မင်္ဂလာပါ။ KhitFlow ({node_label}) မှ လက်ခံရရှိပြီး ဖြေကြားပေးပါသည် — '{user_text[:120]}'"
        if is_myanmar
        else f"KhitFlow ({node_label}) processed your message: '{user_text[:120]}'"
    )
