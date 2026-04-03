"""
Third-EYE-AI-SOC UEBA Agent
"""
from backend.modules.ueba import ueba_engine
from typing import Dict, Any, List

class UEBAAgent:
    def get_profiles(self, tenant_id: int, count: int = 10) -> List[Dict[str, Any]]:
        return ueba_engine.generate_demo_profiles(tenant_id, count)

    def compute_risk(self, events: List[Dict], baseline: Dict) -> Dict[str, Any]:
        return ueba_engine.compute_risk_score(events, baseline)

    def detect_travel(self, logins: List[Dict]) -> List[Dict]:
        return ueba_engine.detect_impossible_travel(logins)

    def peer_analysis(self, user_metrics: Dict, peer_metrics: List[Dict]) -> Dict[str, Any]:
        return ueba_engine.peer_group_analysis(user_metrics, peer_metrics)

ueba_agent = UEBAAgent()
