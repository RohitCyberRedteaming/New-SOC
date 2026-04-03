"""
Third-EYE-AI-SOC Compliance Agent
"""
from backend.modules.compliance import compliance_engine
from typing import Dict, Any, List

class ComplianceAgent:
    def assess(self, framework_id: str, tenant_id: int) -> Dict[str, Any]:
        return compliance_engine.assess_framework(framework_id, tenant_id)

    def all_frameworks(self, tenant_id: int) -> List[Dict[str, Any]]:
        return compliance_engine.get_all_frameworks_summary(tenant_id)

    def gap_report(self, framework_id: str, tenant_id: int) -> Dict[str, Any]:
        return compliance_engine.generate_gap_report(framework_id, tenant_id)

compliance_agent = ComplianceAgent()
