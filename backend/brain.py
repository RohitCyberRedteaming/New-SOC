"""
Third-EYE-AI-SOC Brain — Uses Free LLM Provider
Routes to Groq → Gemini → Ollama → Built-in rules
"""
from __future__ import annotations
import logging
from typing import Dict, Any, List, Optional
from datetime import datetime

logger = logging.getLogger(__name__)

# Import the free LLM provider
try:
    from backend.llm.provider import llm_provider
    _provider_ready = True
except Exception as e:
    logger.warning(f"LLM provider import failed: {e}")
    _provider_ready = False


class SOCBrain:
    """Central AI brain — delegates to free LLM provider."""

    async def chat(
        self,
        message: str,
        history: Optional[List[Dict[str, str]]] = None,
        context: Optional[Dict[str, Any]] = None,
        tenant_id: Optional[int] = None,
    ) -> Dict[str, Any]:
        if _provider_ready:
            return await llm_provider.chat(message, history or [], context or {})
        return self._fallback(message)

    async def analyze_alert(self, alert_data: Dict[str, Any]) -> Dict[str, Any]:
        if _provider_ready:
            return await llm_provider.analyze_alert(alert_data)
        return {
            "analysis": "Configure GROQ_API_KEY for AI analysis",
            "risk_score": 50.0,
            "false_positive_score": 10.0,
            "mitre_techniques": [],
            "recommendations": ["Add GROQ_API_KEY to .env"],
        }

    async def generate_incident_summary(self, incident_data: Dict[str, Any]) -> str:
        if _provider_ready:
            result = await llm_provider.chat(
                f"Generate a concise executive incident summary:\n{incident_data}",
                context=incident_data,
            )
            return result["response"]
        return "Configure GROQ_API_KEY for AI incident summaries"

    async def threat_hunt(self, hypothesis: str, context: Dict[str, Any] = None) -> Dict[str, Any]:
        if _provider_ready:
            result = await llm_provider.chat(
                f"Execute threat hunt for: {hypothesis}\n\nProvide: methodology, queries (KQL/SPL), IOCs, expected findings",
                context=context or {},
            )
            return {"hypothesis": hypothesis, "hunt_plan": result["response"], "timestamp": datetime.utcnow().isoformat()}
        return {"hypothesis": hypothesis, "hunt_plan": "Configure GROQ_API_KEY", "timestamp": datetime.utcnow().isoformat()}

    def _fallback(self, msg: str) -> Dict[str, Any]:
        return {
            "response": f"Add GROQ_API_KEY to .env for free AI. Visit groq.com → free API key → add to .env",
            "model": "no-provider",
            "provider": "none",
            "tokens_used": 0,
            "timestamp": datetime.utcnow().isoformat(),
        }


soc_brain = SOCBrain()
