import logging
from collections.abc import Mapping
from typing import Any

from google.adk.integrations.typesafe import TypesafeClassifier
from google.adk.labs.classifiers import (
    Binary,
    Choice,
    LlmClassifier,
)
from google.adk.labs.classifiers._base_classifier import BaseClassifier
from google.adk.labs.classifiers._types import (
    BinaryAnswer,
    ChoiceAnswer,
    ClassifierResponse,
    Question,
)

from app.core.config import get_settings
from app.orchestrator.model_router import ProviderCredentials, resolve_adk_model
from app.schemas.workflow import ClassifierConfig

logger = logging.getLogger(__name__)

# Keyword heuristics for offline/CI deterministic classifier execution
_ROUTE_HINTS: dict[str, tuple[str, ...]] = {
    "payment_slip": ("kbzpay", "wavepay", "aya pay", "cb pay", "slip", "transfer", "ငွေလွှဲ", "စလစ်", "ကျပ်", "mmk", "ks"),
    "new_order": ("order", "buy", "price", "မှာ", "ဝယ်", "ဈေး", "အော်ဒါ"),
    "delivery_status": ("track", "delivery", "where", "ပို့", "ဘယ်ရောက်"),
    "billing_refund": ("refund", "charge", "invoice", "billing", "ပြန်အမ်း", "ငွေ"),
    "vip_complaint": ("angry", "terrible", "broken", "urgent", "vip", "complaint", "မကျေနပ်", "ပျက်"),
    "technical_issue": ("bug", "error", "login", "down", "crash", "မရဘူး"),
    "book_appointment": ("book", "appointment", "doctor", "slot", "ရက်ချိန်း", "ချိန်း"),
    "reschedule_cancel": ("cancel", "reschedule", "change time", "ဖျက်", "ပြောင်း"),
    "hours_and_fees": ("open", "hours", "fee", "location", "ဖွင့်ချိန်", "ဈေးနှုန်း"),
}


class DeterministicDemoClassifier(BaseClassifier):
    """Offline/CI BaseClassifier implementation that runs inside ADK's real ClassifierNode."""

    model: str = "jev-demo-mock"

    async def classify(
        self,
        *,
        input: Any,
        questions: Mapping[str, Question],
        context: Any = None,
    ) -> ClassifierResponse:
        text = str(input).lower()
        answers: dict[str, Any] = {}

        for key, q in questions.items():
            if isinstance(q, Choice):
                labels = list(q.criteria.keys())
                scores = {label: 0.05 for label in labels}
                for label in labels:
                    hints = _ROUTE_HINTS.get(label, (label.replace("_", " "),))
                    hits = sum(1 for h in hints if h in text)
                    scores[label] += hits * 0.65
                total = sum(scores.values()) or 1.0
                probs = {k: round(v / total, 4) for k, v in scores.items()}
                best = max(probs, key=lambda k: probs[k])
                answers[key] = ChoiceAnswer(choice=best, probabilities=probs)
            elif isinstance(q, Binary):
                # High-value slip check OR complete Myanmar address check
                has_high_value = any(
                    tok in text
                    for tok in ("100000", "100,000", "150000", "150,000", "200000", "200,000", "500000", "သိန်း", "suspicious", "duplicate")
                )
                has_address = any(
                    tok in text
                    for tok in ("township", "hledan", "kamayut", "sanchaung", "bahan", "mandalay", "yangon", "မြို့နယ်", "လမ်း", "09")
                )
                is_address_q = "address" in str(q.instructions).lower() or "township" in str(q.instructions).lower()
                p_true = 0.92 if (has_address if is_address_q else has_high_value) else 0.14
                answers[key] = BinaryAnswer(probability=p_true)

        return ClassifierResponse(answers=answers, model_version=self.model)


class ResilientClassifier(BaseClassifier):
    """Tries primary classifier (e.g. TypeSafe Jev) and falls back cleanly on auth/network error."""

    primary: BaseClassifier
    fallback: BaseClassifier

    async def classify(
        self,
        *,
        input: Any,
        questions: Mapping[str, Question],
        context: Any = None,
    ) -> ClassifierResponse:
        try:
            return await self.primary.classify(input=input, questions=questions, context=context)
        except Exception as exc:  # noqa: BLE001
            logger.warning("Primary classifier failed (%s); falling back.", exc)
            return await self.fallback.classify(input=input, questions=questions, context=context)


def build_classifier(
    config: ClassifierConfig,
    credentials: ProviderCredentials | None = None,
) -> tuple[BaseClassifier, str]:
    """Return (ADK BaseClassifier, engine_label) honoring TypeSafe Jev -> LlmClassifier -> Mock."""
    settings = get_settings()
    typesafe_key = (
        credentials.typesafe_api_key if credentials is not None else settings.typesafe_api_key
    )
    typesafe_url = (
        (credentials.typesafe_base_url or settings.typesafe_base_url)
        if credentials is not None
        else settings.typesafe_base_url
    )

    resolved_llm = resolve_adk_model(config.llm_model, credentials=credentials)
    fallback_clf: BaseClassifier = (
        LlmClassifier(model=resolved_llm)
        if resolved_llm is not None
        else DeterministicDemoClassifier()
    )

    if config.engine in ("jev", "auto") and typesafe_key:
        clf = TypesafeClassifier(
            model=config.jev_model or settings.typesafe_model,
            api_key=typesafe_key,
            base_url=typesafe_url,
        )
        if config.engine == "auto":
            return ResilientClassifier(primary=clf, fallback=fallback_clf), f"typesafe:{clf.model}"
        return clf, f"typesafe:{clf.model}"

    if config.engine in ("llm", "auto") and resolved_llm is not None:
        return LlmClassifier(model=resolved_llm), f"llm-classifier:{config.llm_model}"

    return DeterministicDemoClassifier(), "jev-demo-mock"
