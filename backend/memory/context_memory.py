"""
Third-EYE-AI-SOC Context Memory
Per-session AI conversation memory
"""
from __future__ import annotations
import logging
from typing import Dict, Any, List, Optional
from datetime import datetime
from collections import defaultdict

logger = logging.getLogger(__name__)


class ContextMemory:
    """Manages per-user/session AI conversation context."""

    def __init__(self, max_history: int = 20):
        self.max_history = max_history
        # session_id -> list of messages
        self._sessions: Dict[str, List[Dict[str, str]]] = defaultdict(list)
        # session_id -> metadata
        self._session_meta: Dict[str, Dict[str, Any]] = {}

    def add_message(self, session_id: str, role: str, content: str, metadata: Optional[Dict] = None):
        self._sessions[session_id].append({
            "role": role,
            "content": content,
            "timestamp": datetime.utcnow().isoformat(),
        })
        # Trim to max history
        if len(self._sessions[session_id]) > self.max_history * 2:
            self._sessions[session_id] = self._sessions[session_id][-self.max_history * 2:]

        if session_id not in self._session_meta:
            self._session_meta[session_id] = {
                "created_at": datetime.utcnow().isoformat(),
                "message_count": 0,
            }
        self._session_meta[session_id]["message_count"] += 1
        self._session_meta[session_id]["last_activity"] = datetime.utcnow().isoformat()

    def get_history(self, session_id: str) -> List[Dict[str, str]]:
        return [
            {"role": m["role"], "content": m["content"]}
            for m in self._sessions.get(session_id, [])
        ]

    def clear_session(self, session_id: str):
        self._sessions.pop(session_id, None)
        self._session_meta.pop(session_id, None)

    def get_session_summary(self, session_id: str) -> Dict[str, Any]:
        meta = self._session_meta.get(session_id, {})
        return {
            "session_id": session_id,
            "message_count": meta.get("message_count", 0),
            "created_at": meta.get("created_at"),
            "last_activity": meta.get("last_activity"),
        }

    def list_sessions(self) -> List[Dict[str, Any]]:
        return [self.get_session_summary(sid) for sid in self._session_meta]


context_memory = ContextMemory()
