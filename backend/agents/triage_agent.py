"""
Third-EYE-AI-SOC Triage Agent
Automated alert triage and prioritization
"""
from __future__ import annotations
import logging
from typing import Dict, Any, List
from datetime import datetime

logger = logging.getLogger(__name__)

SEVERITY_SCORES = {"critical": 100, "high": 75, "medium": 50, "low": 25, "info": 5}

TRIAGE_RULES = [
    {"name": "ransomware_indicator", "keywords": ["ransomware", "encrypt", "ransom", ".locked", "readme.txt"], "score_boost": 40, "severity": "critical"},
    {"name": "credential_theft", "keywords": ["lsass", "mimikatz", "credential dump", "pass-the-hash"], "score_boost": 35, "severity": "critical"},
    {"name": "lateral_movement", "keywords": ["psexec", "wmi", "dcom", "lateral", "pass-the-ticket"], "score_boost": 30, "severity": "high"},
    {"name": "c2_communication", "keywords": ["beacon", "cobalt strike", "c2", "command and control", "metasploit"], "score_boost": 35, "severity": "critical"},
    {"name": "data_exfiltration", "keywords": ["exfil", "data transfer", "mega upload", "ftp outbound"], "score_boost": 30, "severity": "high"},
    {"name": "privilege_escalation", "keywords": ["privilege escalation", "uac bypass", "token impersonation", "sudo"], "score_boost": 25, "severity": "high"},
    {"name": "malware_execution", "keywords": ["malware", "trojan", "backdoor", "rootkit", "keylogger"], "score_boost": 30, "severity": "high"},
    {"name": "brute_force", "keywords": ["brute force", "password spray", "multiple failed logins"], "score_boost": 20, "severity": "medium"},
]


class TriageAgent:
    """Automated alert triage and prioritization agent."""

    def triage_alert(self, alert_data: Dict[str, Any]) -> Dict[str, Any]:
        """Run automated triage on an alert."""
        base_severity = alert_data.get("severity", "medium")
        base_score = SEVERITY_SCORES.get(base_severity, 50)

        # Rule-based scoring
        triggered_rules = []
        text = (
            str(alert_data.get("title", "")) + " " +
            str(alert_data.get("description", "")) + " " +
            str(alert_data.get("raw_log", ""))
        ).lower()

        score_boost = 0
        final_severity = base_severity

        for rule in TRIAGE_RULES:
            if any(kw in text for kw in rule["keywords"]):
                score_boost += rule["score_boost"]
                triggered_rules.append(rule["name"])
                if SEVERITY_SCORES.get(rule["severity"], 0) > SEVERITY_SCORES.get(final_severity, 0):
                    final_severity = rule["severity"]

        # Asset criticality boost
        asset = str(alert_data.get("asset_involved", "")).lower()
        if any(kw in asset for kw in ["dc", "domain controller", "pdc", "bdc", "ad"]):
            score_boost += 20
        elif any(kw in asset for kw in ["server", "srv", "db", "database"]):
            score_boost += 10

        final_score = min(100, base_score + score_boost)
        priority = self._score_to_priority(final_score)

        false_positive_indicators = self._check_false_positive_indicators(alert_data)

        return {
            "original_severity": base_severity,
            "triaged_severity": final_severity,
            "triage_score": final_score,
            "priority": priority,
            "triggered_rules": triggered_rules,
            "false_positive_probability": len(false_positive_indicators) * 20,
            "false_positive_indicators": false_positive_indicators,
            "recommended_action": self._recommend_action(priority, false_positive_indicators),
            "triaged_at": datetime.utcnow().isoformat(),
        }

    def _score_to_priority(self, score: float) -> str:
        if score >= 85:
            return "P1_CRITICAL"
        elif score >= 70:
            return "P2_HIGH"
        elif score >= 50:
            return "P3_MEDIUM"
        elif score >= 25:
            return "P4_LOW"
        return "P5_INFO"

    def _check_false_positive_indicators(self, alert_data: Dict[str, Any]) -> List[str]:
        indicators = []
        source = str(alert_data.get("source", "")).lower()
        if "scanner" in source or "nessus" in source or "qualys" in source:
            indicators.append("Source is a known scanner")
        asset = str(alert_data.get("asset_involved", "")).lower()
        if "test" in asset or "dev" in asset or "lab" in asset:
            indicators.append("Asset appears to be in test/dev environment")
        title = str(alert_data.get("title", "")).lower()
        if "test" in title or "drill" in title:
            indicators.append("Alert title suggests test activity")
        return indicators

    def _recommend_action(self, priority: str, fp_indicators: List[str]) -> str:
        if fp_indicators and priority in ("P3_MEDIUM", "P4_LOW"):
            return "investigate_low_priority"
        actions = {
            "P1_CRITICAL": "immediate_response",
            "P2_HIGH": "escalate_to_analyst",
            "P3_MEDIUM": "queue_for_investigation",
            "P4_LOW": "monitor_and_log",
            "P5_INFO": "suppress_or_tune",
        }
        return actions.get(priority, "investigate")

    def batch_triage(self, alerts: List[Dict[str, Any]]) -> List[Dict[str, Any]]:
        """Triage multiple alerts and return sorted by priority."""
        results = []
        for alert in alerts:
            triage = self.triage_alert(alert)
            results.append({**alert, "triage": triage})
        return sorted(results, key=lambda x: x["triage"]["triage_score"], reverse=True)


triage_agent = TriageAgent()
