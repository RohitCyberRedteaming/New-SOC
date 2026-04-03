"""
Third-EYE-AI-SOC SOAR Agent
Security Orchestration, Automation and Response
"""
from __future__ import annotations
import logging
import asyncio
from typing import Dict, Any, List, Optional
from datetime import datetime

from backend.config import settings

logger = logging.getLogger(__name__)

PLAYBOOKS = {
    "phishing_response": {
        "name": "Phishing Email Response",
        "trigger": "phishing_alert",
        "steps": [
            {"action": "block_sender", "description": "Block sender email address"},
            {"action": "quarantine_email", "description": "Quarantine all matching emails"},
            {"action": "scan_attachments", "description": "Submit attachments to sandbox"},
            {"action": "check_url_reputation", "description": "Check URLs against threat intel"},
            {"action": "notify_recipients", "description": "Notify email recipients"},
            {"action": "create_incident", "description": "Create security incident"},
            {"action": "block_iocs", "description": "Block malicious IOCs at firewall/proxy"},
        ],
    },
    "ransomware_response": {
        "name": "Ransomware Containment",
        "trigger": "ransomware_alert",
        "steps": [
            {"action": "isolate_host", "description": "Isolate affected host from network"},
            {"action": "disable_user_account", "description": "Disable compromised user account"},
            {"action": "snapshot_system", "description": "Take forensic snapshot"},
            {"action": "block_c2_ips", "description": "Block C2 IP addresses at firewall"},
            {"action": "scan_network_shares", "description": "Scan network shares for encryption"},
            {"action": "notify_management", "description": "Notify CISO and management"},
            {"action": "engage_ir_team", "description": "Engage incident response team"},
            {"action": "create_critical_incident", "description": "Create critical severity incident"},
        ],
    },
    "brute_force_response": {
        "name": "Brute Force Attack Response",
        "trigger": "brute_force_alert",
        "steps": [
            {"action": "block_source_ip", "description": "Block attacking IP at firewall"},
            {"action": "lock_account", "description": "Temporarily lock targeted account"},
            {"action": "enable_mfa", "description": "Force MFA enrollment"},
            {"action": "check_successful_logins", "description": "Check for successful logins from attacker"},
            {"action": "notify_user", "description": "Notify targeted user"},
            {"action": "log_incident", "description": "Log as security incident"},
        ],
    },
    "data_exfiltration_response": {
        "name": "Data Exfiltration Response",
        "trigger": "exfiltration_alert",
        "steps": [
            {"action": "block_destination_ip", "description": "Block destination IP/domain"},
            {"action": "isolate_source_host", "description": "Isolate data source host"},
            {"action": "capture_traffic", "description": "Enable full packet capture"},
            {"action": "identify_data_owner", "description": "Identify data owner and classification"},
            {"action": "notify_dpo", "description": "Notify Data Protection Officer"},
            {"action": "preserve_evidence", "description": "Preserve logs and evidence"},
            {"action": "assess_breach", "description": "Assess if breach notification required"},
        ],
    },
    "malware_response": {
        "name": "Malware Infection Response",
        "trigger": "malware_alert",
        "steps": [
            {"action": "isolate_host", "description": "Network isolate infected host"},
            {"action": "kill_process", "description": "Terminate malicious process"},
            {"action": "collect_sample", "description": "Collect malware sample for analysis"},
            {"action": "scan_network", "description": "Scan for lateral spread"},
            {"action": "update_signatures", "description": "Update AV/EDR signatures"},
            {"action": "patch_vulnerability", "description": "Identify and patch exploit vector"},
        ],
    },
}


class SOARAgent:
    """SOAR Automation Agent."""

    async def execute_playbook(
        self,
        playbook_id: str,
        trigger_data: Dict[str, Any],
        tenant_id: int,
        dry_run: bool = False,
    ) -> Dict[str, Any]:
        """Execute a SOAR playbook."""
        playbook = PLAYBOOKS.get(playbook_id)
        if not playbook:
            return {"error": f"Playbook {playbook_id} not found"}

        execution = {
            "execution_id": f"exec_{datetime.utcnow().strftime('%Y%m%d_%H%M%S')}_{playbook_id}",
            "playbook_id": playbook_id,
            "playbook_name": playbook["name"],
            "trigger_data": trigger_data,
            "status": "running",
            "steps_completed": [],
            "steps_failed": [],
            "dry_run": dry_run,
            "started_at": datetime.utcnow().isoformat(),
            "tenant_id": tenant_id,
        }

        for step in playbook["steps"]:
            step_result = await self._execute_step(step, trigger_data, dry_run)
            if step_result["success"]:
                execution["steps_completed"].append({
                    "action": step["action"],
                    "description": step["description"],
                    "result": step_result.get("result", "completed"),
                    "timestamp": datetime.utcnow().isoformat(),
                })
            else:
                execution["steps_failed"].append({
                    "action": step["action"],
                    "error": step_result.get("error", "unknown error"),
                    "timestamp": datetime.utcnow().isoformat(),
                })
                if step_result.get("critical", False):
                    execution["status"] = "failed"
                    break

            await asyncio.sleep(0.05)

        if execution["status"] != "failed":
            execution["status"] = "completed" if not execution["steps_failed"] else "completed_with_errors"

        execution["completed_at"] = datetime.utcnow().isoformat()
        execution["success_rate"] = (
            len(execution["steps_completed"]) /
            max(len(playbook["steps"]), 1) * 100
        )

        logger.info(f"Playbook {playbook_id} executed: {execution['status']}")
        return execution

    async def _execute_step(
        self,
        step: Dict[str, Any],
        trigger_data: Dict[str, Any],
        dry_run: bool,
    ) -> Dict[str, Any]:
        """Execute a single playbook step."""
        action = step["action"]

        if dry_run:
            return {"success": True, "result": f"[DRY RUN] Would execute: {action}"}

        action_handlers = {
            "block_source_ip": self._block_ip,
            "block_destination_ip": self._block_ip,
            "block_c2_ips": self._block_ip,
            "block_iocs": self._block_iocs,
            "isolate_host": self._isolate_host,
            "isolate_source_host": self._isolate_host,
            "disable_user_account": self._disable_account,
            "lock_account": self._disable_account,
            "create_incident": self._create_incident,
            "create_critical_incident": self._create_incident,
            "notify_management": self._send_notification,
            "notify_user": self._send_notification,
            "notify_recipients": self._send_notification,
            "notify_dpo": self._send_notification,
        }

        handler = action_handlers.get(action, self._generic_action)
        try:
            result = await handler(action, trigger_data)
            return {"success": True, "result": result}
        except Exception as e:
            logger.error(f"Step {action} failed: {e}")
            return {"success": False, "error": str(e)}

    async def _block_ip(self, action: str, data: Dict) -> str:
        ip = data.get("source_ip") or data.get("destination_ip") or "unknown"
        return f"IP {ip} blocked at perimeter firewall (simulated)"

    async def _block_iocs(self, action: str, data: Dict) -> str:
        return "IOCs submitted to firewall/proxy block lists (simulated)"

    async def _isolate_host(self, action: str, data: Dict) -> str:
        host = data.get("asset_involved") or data.get("host") or "unknown"
        return f"Host {host} isolated from network via EDR (simulated)"

    async def _disable_account(self, action: str, data: Dict) -> str:
        user = data.get("user_involved") or data.get("user") or "unknown"
        return f"Account {user} disabled in Active Directory (simulated)"

    async def _create_incident(self, action: str, data: Dict) -> str:
        return f"Incident ticket created (simulated)"

    async def _send_notification(self, action: str, data: Dict) -> str:
        return f"Notification sent via email/Slack/Teams (simulated)"

    async def _generic_action(self, action: str, data: Dict) -> str:
        return f"Action {action} executed (simulated)"

    def get_available_playbooks(self) -> List[Dict[str, Any]]:
        return [
            {
                "id": pid,
                "name": pb["name"],
                "trigger": pb["trigger"],
                "steps_count": len(pb["steps"]),
            }
            for pid, pb in PLAYBOOKS.items()
        ]


soar_agent = SOARAgent()
