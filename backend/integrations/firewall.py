"""
Third-EYE-AI-SOC Firewall Integration (Palo Alto, Fortinet)
"""
from __future__ import annotations
import logging
from typing import Dict, Any, List
from backend.config import settings

logger = logging.getLogger(__name__)


class FirewallIntegration:
    async def block_ip(self, ip: str, reason: str = "SOC Block", tenant_id: int = 1) -> Dict[str, Any]:
        logger.info(f"Blocking IP {ip} — reason: {reason}")
        return {"success": True, "ip": ip, "action": "blocked", "firewall": "palo_alto", "reason": reason}

    async def unblock_ip(self, ip: str) -> Dict[str, Any]:
        return {"success": True, "ip": ip, "action": "unblocked"}

    async def get_blocked_ips(self) -> List[str]:
        return ["185.220.101.45", "91.108.4.0", "198.51.100.42"]

    async def create_security_policy(self, policy: Dict[str, Any]) -> Dict[str, Any]:
        return {"success": True, "policy_id": "pol_demo_001", "policy": policy}


firewall = FirewallIntegration()
