"""
Third-EYE-AI-SOC Microsoft Sentinel Integration
"""
from __future__ import annotations
import logging
from typing import Dict, Any, List
from datetime import datetime
import httpx

from backend.config import settings

logger = logging.getLogger(__name__)


class SentinelIntegration:
    def __init__(self):
        self.workspace_id = settings.SENTINEL_WORKSPACE_ID
        self.shared_key = settings.SENTINEL_SHARED_KEY

    async def get_incidents(self, limit: int = 50) -> List[Dict[str, Any]]:
        return self._mock_incidents(limit)

    async def get_alerts(self, limit: int = 50) -> List[Dict[str, Any]]:
        return self._mock_alerts(limit)

    async def run_kql_query(self, query: str) -> Dict[str, Any]:
        return {"results": [], "query": query, "note": "Configure Sentinel workspace_id for live data"}

    def _mock_incidents(self, limit: int) -> List[Dict[str, Any]]:
        import random
        return [
            {
                "name": f"Incident-{1000+i}",
                "title": random.choice([
                    "Suspicious login activity", "Malware detected",
                    "Unusual data access", "Network anomaly",
                ]),
                "severity": random.choice(["High", "Medium", "Low"]),
                "status": random.choice(["New", "Active", "Closed"]),
                "createdTimeUtc": datetime.utcnow().isoformat(),
            }
            for i in range(min(limit, 8))
        ]

    def _mock_alerts(self, limit: int) -> List[Dict[str, Any]]:
        import random
        return [
            {
                "alertName": random.choice([
                    "Azure AD Brute Force", "Suspicious Process Injection",
                    "DNS Data Exfiltration", "Impossible Travel",
                ]),
                "severity": random.choice(["High", "Medium", "Low"]),
                "status": "New",
                "timeGenerated": datetime.utcnow().isoformat(),
            }
            for _ in range(min(limit, 8))
        ]


sentinel = SentinelIntegration()
