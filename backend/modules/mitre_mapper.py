"""
Third-EYE-AI-SOC MITRE ATT&CK Mapper
Maps security events to MITRE ATT&CK framework
"""
from typing import Dict, Any, List, Optional
import re
import json
import logging

logger = logging.getLogger(__name__)

MITRE_TACTICS = {
    "TA0001": {"name": "Initial Access", "color": "#e74c3c"},
    "TA0002": {"name": "Execution", "color": "#e67e22"},
    "TA0003": {"name": "Persistence", "color": "#f39c12"},
    "TA0004": {"name": "Privilege Escalation", "color": "#d35400"},
    "TA0005": {"name": "Defense Evasion", "color": "#8e44ad"},
    "TA0006": {"name": "Credential Access", "color": "#2980b9"},
    "TA0007": {"name": "Discovery", "color": "#27ae60"},
    "TA0008": {"name": "Lateral Movement", "color": "#16a085"},
    "TA0009": {"name": "Collection", "color": "#1abc9c"},
    "TA0010": {"name": "Exfiltration", "color": "#2ecc71"},
    "TA0011": {"name": "Command and Control", "color": "#3498db"},
    "TA0040": {"name": "Impact", "color": "#c0392b"},
    "TA0042": {"name": "Resource Development", "color": "#7f8c8d"},
    "TA0043": {"name": "Reconnaissance", "color": "#95a5a6"},
}

MITRE_TECHNIQUES = {
    "T1566": {"name": "Phishing", "tactic": "TA0001", "sub": ["T1566.001", "T1566.002", "T1566.003"]},
    "T1566.001": {"name": "Spearphishing Attachment", "tactic": "TA0001"},
    "T1566.002": {"name": "Spearphishing Link", "tactic": "TA0001"},
    "T1190": {"name": "Exploit Public-Facing Application", "tactic": "TA0001"},
    "T1078": {"name": "Valid Accounts", "tactic": "TA0001"},
    "T1059": {"name": "Command and Scripting Interpreter", "tactic": "TA0002"},
    "T1059.001": {"name": "PowerShell", "tactic": "TA0002"},
    "T1059.003": {"name": "Windows Command Shell", "tactic": "TA0002"},
    "T1059.004": {"name": "Unix Shell", "tactic": "TA0002"},
    "T1059.007": {"name": "JavaScript", "tactic": "TA0002"},
    "T1204": {"name": "User Execution", "tactic": "TA0002"},
    "T1547": {"name": "Boot/Logon Autostart Execution", "tactic": "TA0003"},
    "T1053": {"name": "Scheduled Task/Job", "tactic": "TA0003"},
    "T1543": {"name": "Create or Modify System Process", "tactic": "TA0003"},
    "T1136": {"name": "Create Account", "tactic": "TA0003"},
    "T1548": {"name": "Abuse Elevation Control Mechanism", "tactic": "TA0004"},
    "T1134": {"name": "Access Token Manipulation", "tactic": "TA0004"},
    "T1055": {"name": "Process Injection", "tactic": "TA0005"},
    "T1027": {"name": "Obfuscated Files or Information", "tactic": "TA0005"},
    "T1070": {"name": "Indicator Removal", "tactic": "TA0005"},
    "T1140": {"name": "Deobfuscate/Decode Files or Information", "tactic": "TA0005"},
    "T1110": {"name": "Brute Force", "tactic": "TA0006"},
    "T1555": {"name": "Credentials from Password Stores", "tactic": "TA0006"},
    "T1003": {"name": "OS Credential Dumping", "tactic": "TA0006"},
    "T1003.001": {"name": "LSASS Memory", "tactic": "TA0006"},
    "T1082": {"name": "System Information Discovery", "tactic": "TA0007"},
    "T1083": {"name": "File and Directory Discovery", "tactic": "TA0007"},
    "T1057": {"name": "Process Discovery", "tactic": "TA0007"},
    "T1021": {"name": "Remote Services", "tactic": "TA0008"},
    "T1021.001": {"name": "Remote Desktop Protocol", "tactic": "TA0008"},
    "T1021.002": {"name": "SMB/Windows Admin Shares", "tactic": "TA0008"},
    "T1560": {"name": "Archive Collected Data", "tactic": "TA0009"},
    "T1005": {"name": "Data from Local System", "tactic": "TA0009"},
    "T1041": {"name": "Exfiltration Over C2 Channel", "tactic": "TA0010"},
    "T1048": {"name": "Exfiltration Over Alternative Protocol", "tactic": "TA0010"},
    "T1071": {"name": "Application Layer Protocol", "tactic": "TA0011"},
    "T1071.001": {"name": "Web Protocols", "tactic": "TA0011"},
    "T1105": {"name": "Ingress Tool Transfer", "tactic": "TA0011"},
    "T1486": {"name": "Data Encrypted for Impact", "tactic": "TA0040"},
    "T1490": {"name": "Inhibit System Recovery", "tactic": "TA0040"},
    "T1489": {"name": "Service Stop", "tactic": "TA0040"},
}

KEYWORD_TECHNIQUE_MAP = {
    "powershell": "T1059.001",
    "cmd": "T1059.003",
    "bash": "T1059.004",
    "javascript": "T1059.007",
    "phishing": "T1566",
    "spearphishing": "T1566.001",
    "exploit": "T1190",
    "brute force": "T1110",
    "credential dump": "T1003",
    "lsass": "T1003.001",
    "rdp": "T1021.001",
    "smb": "T1021.002",
    "ransomware": "T1486",
    "encryption": "T1486",
    "exfiltration": "T1041",
    "c2": "T1071",
    "command and control": "T1071",
    "scheduled task": "T1053",
    "registry": "T1547",
    "process injection": "T1055",
    "obfuscation": "T1027",
    "lateral movement": "T1021",
    "privilege escalation": "T1548",
    "token manipulation": "T1134",
    "data collection": "T1005",
    "data exfil": "T1048",
    "valid accounts": "T1078",
    "user execution": "T1204",
    "system info": "T1082",
    "file discovery": "T1083",
}


class MITREMapper:
    """Maps security events to MITRE ATT&CK framework."""

    def map_alert_to_mitre(self, alert_data: Dict[str, Any]) -> Dict[str, Any]:
        """Map a security alert to MITRE techniques."""
        text_to_analyze = " ".join([
            str(alert_data.get("title", "")),
            str(alert_data.get("description", "")),
            str(alert_data.get("raw_log", "")),
            str(alert_data.get("tags", "")),
        ]).lower()

        # Extract explicit technique IDs
        explicit_techniques = re.findall(r'T\d{4}(?:\.\d{3})?', text_to_analyze.upper())

        # Keyword mapping
        keyword_techniques = []
        for keyword, technique_id in KEYWORD_TECHNIQUE_MAP.items():
            if keyword in text_to_analyze:
                keyword_techniques.append(technique_id)

        all_techniques = list(set(explicit_techniques + keyword_techniques))

        # Build enriched mapping
        mapped = []
        for tid in all_techniques:
            if tid in MITRE_TECHNIQUES:
                technique = MITRE_TECHNIQUES[tid].copy()
                technique["id"] = tid
                tactic_id = technique.get("tactic", "")
                technique["tactic_name"] = MITRE_TACTICS.get(tactic_id, {}).get("name", "Unknown")
                technique["tactic_id"] = tactic_id
                mapped.append(technique)

        # Get unique tactics
        tactics = list(set(t.get("tactic_id", "") for t in mapped))
        tactic_details = [
            {"id": tid, **MITRE_TACTICS[tid]}
            for tid in tactics if tid in MITRE_TACTICS
        ]

        return {
            "techniques": mapped,
            "tactics": tactic_details,
            "technique_ids": [t["id"] for t in mapped],
            "primary_tactic": tactic_details[0]["name"] if tactic_details else "Unknown",
            "attack_complexity": self._assess_complexity(mapped),
        }

    def _assess_complexity(self, techniques: List[Dict]) -> str:
        tactic_ids = set(t.get("tactic_id", "") for t in techniques)
        if len(tactic_ids) >= 5:
            return "HIGH"
        elif len(tactic_ids) >= 3:
            return "MEDIUM"
        return "LOW"

    def get_all_tactics(self) -> List[Dict[str, Any]]:
        return [{"id": tid, **data} for tid, data in MITRE_TACTICS.items()]

    def get_technique(self, technique_id: str) -> Optional[Dict[str, Any]]:
        if technique_id in MITRE_TECHNIQUES:
            t = MITRE_TECHNIQUES[technique_id].copy()
            t["id"] = technique_id
            tactic_id = t.get("tactic", "")
            t["tactic_name"] = MITRE_TACTICS.get(tactic_id, {}).get("name", "Unknown")
            return t
        return None

    def get_all_techniques(self) -> List[Dict[str, Any]]:
        result = []
        for tid, data in MITRE_TECHNIQUES.items():
            t = data.copy()
            t["id"] = tid
            tactic_id = t.get("tactic", "")
            t["tactic_name"] = MITRE_TACTICS.get(tactic_id, {}).get("name", "Unknown")
            result.append(t)
        return result

    def build_attack_chain(self, technique_ids: List[str]) -> List[Dict[str, Any]]:
        """Build a MITRE ATT&CK kill chain from technique IDs."""
        chain = []
        for tid in technique_ids:
            if tid in MITRE_TECHNIQUES:
                tech = MITRE_TECHNIQUES[tid].copy()
                tech["id"] = tid
                tactic_id = tech.get("tactic", "")
                tech["tactic_name"] = MITRE_TACTICS.get(tactic_id, {}).get("name", "")
                chain.append(tech)
        # Sort by tactic order
        tactic_order = list(MITRE_TACTICS.keys())
        chain.sort(key=lambda x: tactic_order.index(x.get("tactic", "TA0001"))
                   if x.get("tactic") in tactic_order else 99)
        return chain


mitre_mapper = MITREMapper()
