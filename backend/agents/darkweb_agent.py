"""
Third-EYE-AI-SOC Dark Web Agent
"""
from backend.modules.darkweb import darkweb_monitor
from typing import Dict, Any, List

class DarkWebAgent:
    async def scan(self, keywords: List[str], tenant_id: int) -> List[Dict[str, Any]]:
        return await darkweb_monitor.scan_for_keywords(keywords, tenant_id)

    async def check_email(self, email: str) -> Dict[str, Any]:
        return await darkweb_monitor.check_email_breach(email)

    async def check_domain(self, domain: str) -> Dict[str, Any]:
        return await darkweb_monitor.check_domain_exposure(domain)

    async def recent_findings(self, tenant_id: int) -> List[Dict[str, Any]]:
        return await darkweb_monitor.get_recent_findings(tenant_id)

darkweb_agent = DarkWebAgent()
