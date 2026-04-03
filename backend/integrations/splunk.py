"""
Third-EYE-AI-SOC Splunk Integration
"""
from __future__ import annotations
import logging
from typing import Dict, Any, List, Optional
from datetime import datetime
import httpx

from backend.config import settings

logger = logging.getLogger(__name__)


class SplunkIntegration:
    def __init__(self):
        self.base_url = settings.SPLUNK_URL
        self.token = settings.SPLUNK_TOKEN
        self.headers = {"Authorization": f"Bearer {self.token}"} if self.token else {}

    async def search(self, spl_query: str, earliest: str = "-24h", latest: str = "now") -> Dict[str, Any]:
        if not self.token:
            return self._mock_search_results(spl_query)
        try:
            async with httpx.AsyncClient(timeout=30, verify=False) as client:
                search_resp = await client.post(
                    f"{self.base_url}/services/search/jobs",
                    headers=self.headers,
                    data={
                        "search": f"search {spl_query}",
                        "earliest_time": earliest,
                        "latest_time": latest,
                        "output_mode": "json",
                    },
                )
                if search_resp.status_code in (200, 201):
                    sid = search_resp.json().get("sid")
                    if sid:
                        results_resp = await client.get(
                            f"{self.base_url}/services/search/jobs/{sid}/results",
                            headers=self.headers,
                            params={"output_mode": "json"},
                        )
                        if results_resp.status_code == 200:
                            return results_resp.json()
        except Exception as e:
            logger.warning(f"Splunk search error: {e}")
        return self._mock_search_results(spl_query)

    async def get_notable_events(self, limit: int = 50) -> List[Dict[str, Any]]:
        result = await self.search(
            f"index=notable | head {limit} | table _time, source, rule_name, severity, src, dest, user"
        )
        return result.get("results", self._mock_notable_events(limit))

    def _mock_search_results(self, query: str) -> Dict[str, Any]:
        import random
        return {
            "results": [
                {
                    "_time": datetime.utcnow().isoformat(),
                    "source": "WinEventLog",
                    "host": f"WKSTN-{random.randint(100,999)}",
                    "sourcetype": "WinEventLog:Security",
                    "EventCode": str(random.choice([4624, 4625, 4688, 4720, 4768])),
                    "user": f"user{random.randint(1,50)}",
                    "src_ip": f"192.168.{random.randint(1,5)}.{random.randint(1,254)}",
                }
                for _ in range(10)
            ],
            "preview": False,
            "init_offset": 0,
        }

    def _mock_notable_events(self, limit: int) -> List[Dict[str, Any]]:
        import random
        return [
            {
                "_time": (datetime.utcnow()).isoformat(),
                "rule_name": random.choice([
                    "Brute Force Attack", "Suspicious PowerShell",
                    "Lateral Movement Detected", "Data Exfiltration",
                ]),
                "severity": random.choice(["critical", "high", "medium"]),
                "src": f"192.168.{random.randint(1,5)}.{random.randint(1,254)}",
                "dest": f"10.0.0.{random.randint(1,254)}",
                "user": f"user{random.randint(1,50)}",
            }
            for _ in range(min(limit, 10))
        ]


splunk = SplunkIntegration()
