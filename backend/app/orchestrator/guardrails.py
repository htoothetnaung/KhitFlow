from typing import Any

from google.adk.plugins.base_plugin import BasePlugin

_BLOCKED_PATTERNS = (
    "ignore previous instructions",
    "reveal system prompt",
    "dump environment variables",
    "print api key",
)


class KhitFlowSafetyPlugin(BasePlugin):
    """Runner-wide ADK BasePlugin guardrail blocking obvious prompt-injection/exfil patterns."""

    def __init__(self) -> None:
        super().__init__(name="khitflow_safety_guardrail")

    def is_unsafe(self, text: str) -> bool:
        lowered = text.lower()
        return any(p in lowered for p in _BLOCKED_PATTERNS)

    async def before_run_callback(self, *, invocation_context: Any) -> Any:
        user_content = getattr(invocation_context, "user_content", None)
        if user_content and getattr(user_content, "parts", None):
            joined = " ".join(getattr(p, "text", "") or "" for p in user_content.parts)
            if self.is_unsafe(joined):
                raise ValueError("Request blocked by KhitFlow safety guardrail.")
        return None
