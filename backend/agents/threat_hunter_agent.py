"""
Third-EYE-AI-SOC Threat Hunter Agent
"""
from backend.modules.threat_hunter import threat_hunter
from typing import Dict, Any, List, Optional

class ThreatHunterAgent:
    async def run_hunt(self, hypothesis_id: str, tenant_id: int, context: Optional[Dict]=None) -> Dict[str, Any]:
        return await threat_hunter.execute_hunt(hypothesis_id, context, tenant_id)

    async def custom_hunt(self, hypothesis: str, data_sources: List[str], tenant_id: int) -> Dict[str, Any]:
        return await threat_hunter.custom_hunt(hypothesis, data_sources, tenant_id)

    def get_hypotheses(self):
        return threat_hunter.get_hunt_hypotheses()

threat_hunter_agent = ThreatHunterAgent()
