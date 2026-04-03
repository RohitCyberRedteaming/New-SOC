"""
Third-EYE-AI-SOC Auto Remediation Agent
"""
from __future__ import annotations
import logging
from typing import Dict, Any, List
from datetime import datetime

logger = logging.getLogger(__name__)

REMEDIATION_ACTIONS = {
    "block_ip": {"description": "Block IP at firewall", "reversible": True, "risk": "low"},
    "isolate_host": {"description": "Network isolate endpoint", "reversible": True, "risk": "medium"},
    "disable_account": {"description": "Disable user account in AD", "reversible": True, "risk": "medium"},
    "force_password_reset": {"description": "Force password reset for user", "reversible": False, "risk": "low"},
    "revoke_session": {"description": "Revoke all active sessions", "reversible": False, "risk": "low"},
    "kill_process": {"description": "Terminate malicious process", "reversible": False, "risk": "low"},
    "quarantine_file": {"description": "Move file to quarantine", "reversible": True, "risk": "low"},
    "patch_vulnerability": {"description": "Apply security patch", "reversible": False, "risk": "medium"},
}


class AutoRemediationAgent:
    def get_available_actions(self) -> List[Dict[str, Any]]:
        return [{"action": k, **v} for k, v in REMEDIATION_ACTIONS.items()]

    async def remediate(
        self,
        action: str,
        target: str,
        context: Dict[str, Any],
        approved_by: str,
        tenant_id: int,
    ) -> Dict[str, Any]:
        if action not in REMEDIATION_ACTIONS:
            return {"success": False, "error": f"Unknown action: {action}"}

        action_info = REMEDIATION_ACTIONS[action]
        logger.info(f"Auto-remediation: {action} on {target} approved by {approved_by}")

        return {
            "action": action,
            "target": target,
            "status": "executed",
            "description": action_info["description"],
            "reversible": action_info["reversible"],
            "approved_by": approved_by,
            "executed_at": datetime.utcnow().isoformat(),
            "result": f"{action_info['description']} applied to {target} (simulated)",
            "tenant_id": tenant_id,
        }

    async def auto_respond(self, alert_data: Dict[str, Any], tenant_id: int) -> List[Dict[str, Any]]:
        """Automatically determine and execute remediation based on alert type."""
        results = []
        severity = alert_data.get("severity", "medium")
        title = str(alert_data.get("title", "")).lower()

        if severity == "critical":
            if "ransomware" in title:
                results.append(await self.remediate("isolate_host", alert_data.get("asset_involved", "unknown"), alert_data, "auto", tenant_id))
            if alert_data.get("source_ip"):
                results.append(await self.remediate("block_ip", alert_data["source_ip"], alert_data, "auto", tenant_id))
        elif severity == "high":
            if alert_data.get("source_ip"):
                results.append(await self.remediate("block_ip", alert_data["source_ip"], alert_data, "auto", tenant_id))

        return results


auto_remediation_agent = AutoRemediationAgent()
