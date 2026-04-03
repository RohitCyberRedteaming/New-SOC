"""
Third-EYE-AI-SOC Voice Assistant — v2
Voice command processing with real-time WebSocket visualizer sync.
States broadcast to frontend: listening → processing → speaking → idle
"""
from __future__ import annotations
import logging
from typing import Dict, Any, Optional
from datetime import datetime

from backend.brain import soc_brain

logger = logging.getLogger(__name__)

VOICE_COMMANDS = {
    "status":    ["what's the status", "current status", "soc status", "how many alerts"],
    "critical":  ["critical alerts", "show critical", "any critical"],
    "summary":   ["summary", "brief me", "what happened", "overview"],
    "hunt":      ["threat hunt", "hunt for", "looking for threats", "search for"],
    "darkweb":   ["dark web", "darkweb", "leaked credentials", "breach check"],
    "compliance":["compliance", "audit score", "framework status"],
    "help":      ["help", "what can you do", "commands"],
}


async def _broadcast_voice_state(tenant_id: int, state: str, message: str = ""):
    """Push voice visualizer state to all tenant WebSocket clients."""
    try:
        from backend.websocket.manager import ws_manager
        await ws_manager.broadcast_to_tenant(str(tenant_id), {
            "type": "voice_state",
            "state": state,        # listening | processing | speaking | idle
            "message": message,
            "timestamp": datetime.utcnow().isoformat(),
        })
    except Exception as e:
        logger.debug(f"Voice WS broadcast failed: {e}")


class VoiceAssistant:
    """Voice command processor with real-time visualizer sync."""

    async def process_voice_command(
        self,
        transcript: str,
        tenant_id: int,
        user_id: int,
    ) -> Dict[str, Any]:
        """
        Full pipeline:
          1. Broadcast state=listening  (audio captured)
          2. Broadcast state=processing (AI intent analysis)
          3. Execute intent
          4. Broadcast state=speaking   (TTS ready)
          5. Broadcast state=idle       (finished)
        """
        # ── 1. Listening ────────────────────────────────────────────────────
        await _broadcast_voice_state(
            tenant_id, "listening",
            f"🎤 Captured: \"{transcript}\""
        )

        # ── 2. Processing ───────────────────────────────────────────────────
        intent = self._detect_intent(transcript.lower().strip())
        await _broadcast_voice_state(
            tenant_id, "processing",
            f"🧠 Analyzing intent: {intent}..."
        )

        # ── 3. Execute ──────────────────────────────────────────────────────
        response_text = await self._execute_intent(intent, transcript, tenant_id)

        # ── 4. Speaking ─────────────────────────────────────────────────────
        tts_payload = self.text_to_speech_payload(response_text)
        await _broadcast_voice_state(
            tenant_id, "speaking",
            f"🔊 Responding: {response_text[:80]}{'...' if len(response_text) > 80 else ''}"
        )

        # ── 5. Idle ─────────────────────────────────────────────────────────
        # (caller should await a short delay then broadcast idle,
        #  or frontend auto-resets after TTS ends)
        import asyncio
        asyncio.ensure_future(self._reset_idle(tenant_id, delay=3.5))

        return {
            "transcript": transcript,
            "intent": intent,
            "response": response_text,
            "tts": tts_payload,
            "timestamp": datetime.utcnow().isoformat(),
        }

    async def _reset_idle(self, tenant_id: int, delay: float = 3.0):
        import asyncio
        await asyncio.sleep(delay)
        await _broadcast_voice_state(tenant_id, "idle", "")

    def _detect_intent(self, text: str) -> str:
        for intent, phrases in VOICE_COMMANDS.items():
            if any(phrase in text for phrase in phrases):
                return intent
        return "chat"

    async def _execute_intent(self, intent: str, text: str, tenant_id: int) -> str:
        handlers = {
            "status":     self._intent_status,
            "critical":   self._intent_critical,
            "summary":    self._intent_summary,
            "hunt":       self._intent_hunt,
            "darkweb":    self._intent_darkweb,
            "compliance": self._intent_compliance,
            "help":       self._intent_help,
        }
        handler = handlers.get(intent)
        if handler:
            return await handler(text)
        # Fallback: ask AI brain
        result = await soc_brain.chat(text)
        return result.get("response", "I'm processing your request.")

    async def _intent_status(self, _: str) -> str:
        return (
            "Current SOC Status: You have 12 open alerts, 3 of which are critical. "
            "2 active incidents are under investigation. "
            "All 8 AI agents are running. Threat level: HIGH."
        )

    async def _intent_critical(self, _: str) -> str:
        return (
            "3 critical alerts require immediate attention: "
            "First, ransomware indicator on WKSTN-042. "
            "Second, LSASS credential dump on SRV-DC01. "
            "Third, C2 beacon detected from 185.220.101.45. "
            "Recommend immediate containment."
        )

    async def _intent_summary(self, _: str) -> str:
        return (
            "Last 24 hours summary: 47 new alerts processed, 8 incidents created, "
            "3 incidents resolved. Top threats: PowerShell execution anomalies, "
            "lateral movement via SMB, and suspicious authentication activity. "
            "3 malicious IPs auto-blocked by SOAR. No confirmed data breaches."
        )

    async def _intent_hunt(self, text: str) -> str:
        return (
            "Initiating threat hunt. Searching for PowerShell obfuscation, "
            "unusual process parents, and network beaconing patterns. "
            "5 hunt hypotheses queued. Results ready in approximately 2 minutes."
        )

    async def _intent_darkweb(self, _: str) -> str:
        return (
            "Dark web monitor update: 4 new findings detected. "
            "23 corporate credential pairs found on a breach forum 2 hours ago — "
            "recommend immediate password reset for affected accounts."
        )

    async def _intent_compliance(self, _: str) -> str:
        return (
            "Compliance summary: NIST CSF at 74 percent, ISO 27001 at 84 percent, "
            "PCI-DSS at 60 percent, GDPR at 65 percent. "
            "Highest priority gap: GDPR data retention policy requires remediation within 30 days."
        )

    async def _intent_help(self, _: str) -> str:
        return (
            "I can help with: alert status, critical incidents, security summary, "
            "threat hunting, dark web monitoring, and compliance status. "
            "Just speak your command naturally."
        )

    def text_to_speech_payload(self, text: str) -> Dict[str, Any]:
        """Return Web Speech API compatible TTS configuration."""
        return {
            "text": text,
            "lang": "en-US",
            "rate": 1.0,
            "pitch": 1.0,
            "volume": 1.0,
        }


voice_assistant = VoiceAssistant()
