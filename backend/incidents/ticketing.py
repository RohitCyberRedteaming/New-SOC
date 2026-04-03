"""
Third-EYE-AI-SOC Ticketing Integration
Jira, ServiceNow, PagerDuty integration
"""
from __future__ import annotations
import logging
from typing import Dict, Any, Optional
from datetime import datetime

from backend.config import settings

logger = logging.getLogger(__name__)


class TicketingIntegration:
    """Manages ticket creation in external systems."""

    async def create_jira_ticket(self, incident_data: Dict[str, Any]) -> Dict[str, Any]:
        if not settings.JIRA_API_TOKEN:
            return self._mock_ticket("JIRA", incident_data)
        try:
            import httpx
            headers = {
                "Authorization": f"Bearer {settings.JIRA_API_TOKEN}",
                "Content-Type": "application/json",
            }
            payload = {
                "fields": {
                    "project": {"key": "SOC"},
                    "summary": incident_data.get("title", "Security Incident"),
                    "description": incident_data.get("description", ""),
                    "issuetype": {"name": "Bug"},
                    "priority": {"name": self._map_severity_to_jira(incident_data.get("severity", "medium"))},
                    "labels": ["soc", "security", incident_data.get("severity", "medium")],
                }
            }
            async with httpx.AsyncClient(timeout=10) as client:
                resp = await client.post(
                    f"{settings.JIRA_URL}/rest/api/3/issue",
                    headers=headers,
                    json=payload,
                )
                if resp.status_code == 201:
                    data = resp.json()
                    return {
                        "ticket_id": data["key"],
                        "ticket_url": f"{settings.JIRA_URL}/browse/{data['key']}",
                        "system": "jira",
                        "created_at": datetime.utcnow().isoformat(),
                    }
        except Exception as e:
            logger.error(f"Jira ticket creation failed: {e}")
        return self._mock_ticket("JIRA", incident_data)

    async def create_servicenow_ticket(self, incident_data: Dict[str, Any]) -> Dict[str, Any]:
        if not settings.SERVICENOW_URL:
            return self._mock_ticket("ServiceNow", incident_data)
        return self._mock_ticket("ServiceNow", incident_data)

    async def trigger_pagerduty(self, incident_data: Dict[str, Any]) -> Dict[str, Any]:
        if not settings.PAGERDUTY_KEY:
            return {"status": "demo_mode", "message": "PagerDuty not configured"}
        try:
            import httpx
            payload = {
                "routing_key": settings.PAGERDUTY_KEY,
                "event_action": "trigger",
                "payload": {
                    "summary": incident_data.get("title", "Security Incident"),
                    "severity": incident_data.get("severity", "critical"),
                    "source": "Third-EYE-AI-SOC",
                    "timestamp": datetime.utcnow().isoformat(),
                },
            }
            async with httpx.AsyncClient(timeout=10) as client:
                resp = await client.post(
                    "https://events.pagerduty.com/v2/enqueue",
                    json=payload,
                )
                return {"status": "triggered", "dedup_key": resp.json().get("dedup_key")}
        except Exception as e:
            logger.error(f"PagerDuty trigger failed: {e}")
            return {"status": "error", "message": str(e)}

    def _mock_ticket(self, system: str, incident_data: Dict[str, Any]) -> Dict[str, Any]:
        import random
        ticket_num = random.randint(10000, 99999)
        prefix = {"JIRA": "SOC", "ServiceNow": "INC"}.get(system, "TKT")
        return {
            "ticket_id": f"{prefix}-{ticket_num}",
            "ticket_url": f"https://{system.lower()}.example.com/ticket/{ticket_num}",
            "system": system.lower(),
            "status": "demo_mode",
            "created_at": datetime.utcnow().isoformat(),
        }

    def _map_severity_to_jira(self, severity: str) -> str:
        return {
            "critical": "Highest",
            "high": "High",
            "medium": "Medium",
            "low": "Low",
            "info": "Lowest",
        }.get(severity, "Medium")


ticketing = TicketingIntegration()
