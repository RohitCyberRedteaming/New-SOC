"""
Third-EYE-AI-SOC WebSocket Manager — v2
Tenant-isolated real-time connections.
Supports investigation feedback, voice visualizer state, alert pop-ups.
"""
from __future__ import annotations
import json
import asyncio
import logging
from typing import Dict, List, Any, Optional
from fastapi import WebSocket, WebSocketDisconnect
from datetime import datetime

logger = logging.getLogger(__name__)


class ConnectionManager:
    """Manages WebSocket connections with strict tenant isolation."""

    def __init__(self):
        # tenant_id (str) → list of WebSocket connections
        self._connections: Dict[str, List[WebSocket]] = {}
        # websocket → metadata dict
        self._metadata: Dict[int, Dict[str, Any]] = {}   # keyed by id(ws)
        self._lock = asyncio.Lock()

    # ── Lifecycle ─────────────────────────────────────────────────────────

    async def connect(self, websocket: WebSocket, tenant_id: str, user_id: str):
        await websocket.accept()
        async with self._lock:
            self._connections.setdefault(str(tenant_id), []).append(websocket)
            self._metadata[id(websocket)] = {
                "tenant_id": str(tenant_id),
                "user_id": str(user_id),
                "connected_at": datetime.utcnow().isoformat(),
            }
        logger.info(f"WS connected: user={user_id} tenant={tenant_id}")
        await self._send(websocket, {
            "type": "connected",
            "message": "Third-EYE SOC real-time feed connected",
            "timestamp": datetime.utcnow().isoformat(),
        })

    async def disconnect(self, websocket: WebSocket):
        async with self._lock:
            meta = self._metadata.pop(id(websocket), {})
            tid = meta.get("tenant_id", "")
            conns = self._connections.get(tid, [])
            try:
                conns.remove(websocket)
            except ValueError:
                pass
            if not conns and tid in self._connections:
                del self._connections[tid]
        logger.info(f"WS disconnected: user={meta.get('user_id')} tenant={meta.get('tenant_id')}")

    # ── Send helpers ──────────────────────────────────────────────────────

    async def _send(self, websocket: WebSocket, data: Dict[str, Any]) -> bool:
        """Send to single socket. Returns False if socket is dead."""
        try:
            await websocket.send_json(data)
            return True
        except Exception:
            return False

    async def send_personal(self, websocket: WebSocket, data: Dict[str, Any]):
        await self._send(websocket, data)

    # ── Tenant broadcast (core method) ───────────────────────────────────

    async def broadcast_to_tenant(self, tenant_id: str, data: Dict[str, Any]):
        """
        Send a message to ALL connected users of a specific tenant.
        Dead connections are cleaned up automatically.
        This is the primary method for real-time SOC updates:
          - investigation_update  (agent step feedback)
          - voice_state           (listening/processing/speaking/idle)
          - new_alert             (live alert pop-up)
          - incident_update       (incident status change)
          - threat_intel          (IOC feed update)
          - system_notification   (platform-wide messages)
        """
        tid = str(tenant_id)
        conns = list(self._connections.get(tid, []))
        if not conns:
            return

        dead: List[WebSocket] = []
        for ws in conns:
            ok = await self._send(ws, data)
            if not ok:
                dead.append(ws)

        # prune dead connections
        if dead:
            async with self._lock:
                live = self._connections.get(tid, [])
                for ws in dead:
                    try:
                        live.remove(ws)
                        self._metadata.pop(id(ws), None)
                    except ValueError:
                        pass

    # ── Typed broadcast helpers ───────────────────────────────────────────

    async def broadcast_alert(self, tenant_id: str, alert: Dict[str, Any]):
        await self.broadcast_to_tenant(tenant_id, {
            "type": "new_alert",
            "data": alert,
            "timestamp": datetime.utcnow().isoformat(),
        })

    async def broadcast_incident_update(self, tenant_id: str, incident: Dict[str, Any]):
        await self.broadcast_to_tenant(tenant_id, {
            "type": "incident_update",
            "data": incident,
            "timestamp": datetime.utcnow().isoformat(),
        })

    async def broadcast_threat_intel(self, tenant_id: str, intel: Dict[str, Any]):
        await self.broadcast_to_tenant(tenant_id, {
            "type": "threat_intel",
            "data": intel,
            "timestamp": datetime.utcnow().isoformat(),
        })

    async def broadcast_investigation_step(
        self,
        tenant_id: str,
        alert_id: str,
        state: str,
        message: str,
    ):
        """Broadcast a single investigation pipeline step to the UI."""
        await self.broadcast_to_tenant(str(tenant_id), {
            "type": "investigation_update",
            "alert_id": alert_id,
            "state": state,
            "message": message,
            "timestamp": datetime.utcnow().isoformat(),
        })

    async def broadcast_voice_state(
        self,
        tenant_id: str,
        state: str,
        message: str = "",
    ):
        """
        Broadcast voice assistant visualizer state.
        state: listening | processing | speaking | idle
        """
        await self.broadcast_to_tenant(str(tenant_id), {
            "type": "voice_state",
            "state": state,
            "message": message,
            "timestamp": datetime.utcnow().isoformat(),
        })

    async def broadcast_agent_status(self, tenant_id: str, agents: List[Dict[str, Any]]):
        """Broadcast updated agent control status to dashboard."""
        await self.broadcast_to_tenant(str(tenant_id), {
            "type": "agent_status_update",
            "agents": agents,
            "timestamp": datetime.utcnow().isoformat(),
        })

    async def broadcast_system_notification(self, message: str, level: str = "info"):
        """Broadcast to ALL tenants (platform-wide)."""
        data = {
            "type": "system_notification",
            "level": level,
            "message": message,
            "timestamp": datetime.utcnow().isoformat(),
        }
        for tid in list(self._connections.keys()):
            await self.broadcast_to_tenant(tid, data)

    # ── Stats ─────────────────────────────────────────────────────────────

    def get_connection_count(self, tenant_id: Optional[str] = None) -> int:
        if tenant_id:
            return len(self._connections.get(str(tenant_id), []))
        return sum(len(v) for v in self._connections.values())

    def get_stats(self) -> Dict[str, Any]:
        return {
            "total_connections": self.get_connection_count(),
            "tenant_connections": {
                tid: len(conns) for tid, conns in self._connections.items()
            },
        }


# Singleton
ws_manager = ConnectionManager()
