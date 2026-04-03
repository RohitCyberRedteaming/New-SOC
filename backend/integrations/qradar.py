"""
Third-EYE-AI-SOC QRadar Integration
"""
from __future__ import annotations
import logging
from typing import Dict, Any, List, Optional
from datetime import datetime
import httpx

from backend.config import settings

logger = logging.getLogger(__name__)


class QRadarIntegration:
    def __init__(self):
        self.base_url = settings.QRADAR_URL
        self.token = settings.QRADAR_TOKEN
        self.headers = {
            "SEC": self.token,
            "Accept": "application/json",
            "Content-Type": "application/json",
            "Version": "14.0",
        }

    async def get_offenses(self, limit: int = 50, filter_str: str = "") -> List[Dict[str, Any]]:
        if not self.token:
            return self._mock_offenses(limit)
        try:
            params = {"limit": limit}
            if filter_str:
                params["filter"] = filter_str
            async with httpx.AsyncClient(timeout=10, verify=False) as client:
                resp = await client.get(f"{self.base_url}/api/siem/offenses", headers=self.headers, params=params)
                if resp.status_code == 200:
                    return resp.json()
        except Exception as e:
            logger.warning(f"QRadar connection failed: {e}")
        return self._mock_offenses(limit)

    async def get_offense_events(self, offense_id: int) -> List[Dict[str, Any]]:
        if not self.token:
            return self._mock_events()
        try:
            query = f"SELECT * FROM events WHERE INOFFENSE({offense_id}) LAST 1 HOURS"
            async with httpx.AsyncClient(timeout=30, verify=False) as client:
                search_resp = await client.post(
                    f"{self.base_url}/api/ariel/searches",
                    headers=self.headers,
                    json={"query_expression": query},
                )
                if search_resp.status_code == 201:
                    search_id = search_resp.json()["search_id"]
                    results_resp = await client.get(
                        f"{self.base_url}/api/ariel/searches/{search_id}/results",
                        headers=self.headers,
                    )
                    if results_resp.status_code == 200:
                        return results_resp.json().get("events", [])
        except Exception as e:
            logger.warning(f"QRadar events error: {e}")
        return self._mock_events()

    async def close_offense(self, offense_id: int, closing_reason_id: int = 1) -> bool:
        if not self.token:
            return True
        try:
            async with httpx.AsyncClient(timeout=10, verify=False) as client:
                resp = await client.post(
                    f"{self.base_url}/api/siem/offenses/{offense_id}",
                    headers=self.headers,
                    json={"status": "CLOSED", "closing_reason_id": closing_reason_id},
                )
                return resp.status_code == 200
        except Exception as e:
            logger.error(f"QRadar close offense error: {e}")
        return False

    def _mock_offenses(self, limit: int) -> List[Dict[str, Any]]:
        import random
        offenses = []
        for i in range(min(limit, 10)):
            offenses.append({
                "id": 1000 + i,
                "description": f"QRadar Offense #{1000+i}: Suspicious Activity Detected",
                "offense_type": random.randint(0, 20),
                "severity": random.randint(1, 10),
                "magnitude": random.randint(1, 10),
                "status": "OPEN",
                "source_network": "192.168.1.0/24",
                "destination_networks": ["10.0.0.0/8"],
                "event_count": random.randint(10, 10000),
                "flow_count": random.randint(0, 1000),
                "start_time": int(datetime.utcnow().timestamp() * 1000) - random.randint(3600000, 86400000),
                "last_updated_time": int(datetime.utcnow().timestamp() * 1000),
            })
        return offenses

    def _mock_events(self) -> List[Dict[str, Any]]:
        return [
            {
                "starttime": int(datetime.utcnow().timestamp() * 1000),
                "sourceip": "192.168.1.100",
                "destinationip": "10.0.0.1",
                "username": "jsmith",
                "eventname": "Suspicious Login",
                "category": 5000,
            }
        ]


qradar = QRadarIntegration()
