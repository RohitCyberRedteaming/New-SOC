"""
Third-EYE-AI-SOC Investigation Agent — v2
Autonomous alert investigation with:
  • AgentControl toggle check
  • 5 raw logs capture (QRadar mock)
  • Real-time WebSocket broadcast at each step
  • Full verdict + storage payload
"""
from __future__ import annotations
import asyncio
import logging
import random
import uuid
from datetime import datetime
from typing import Dict, Any, List, Optional

from backend.brain import soc_brain
from backend.modules.threat_intel import threat_intel_engine
from backend.modules.mitre_mapper import mitre_mapper

logger = logging.getLogger(__name__)

# ── helpers ──────────────────────────────────────────────────────────────────

def _get_agent_control(tenant_id: int, agent_name: str) -> bool:
    """Return True if agent is active for this tenant (DB check)."""
    try:
        from backend.database import get_db_context
        from backend.models import AgentControl
        with get_db_context() as db:
            ctrl = db.query(AgentControl).filter(
                AgentControl.tenant_id == tenant_id,
                AgentControl.agent_name == agent_name,
            ).first()
            if ctrl is None:
                return True          # default active when no row exists
            return ctrl.is_active
    except Exception as e:
        logger.warning(f"AgentControl check failed (defaulting active): {e}")
        return True


async def _broadcast(tenant_id: int, payload: Dict[str, Any]):
    """Fire-and-forget WebSocket broadcast — never raises."""
    try:
        from backend.websocket.manager import ws_manager
        await ws_manager.broadcast_to_tenant(str(tenant_id), payload)
    except Exception as e:
        logger.debug(f"WS broadcast skipped: {e}")


def _mock_qradar_logs(alert_id: Any) -> List[Dict[str, Any]]:
    """
    Simulate fetching exactly 5 raw logs from QRadar for an alert.
    In production replace with real QRadar AQL query via integrations/qradar.py
    """
    event_types = [
        "AUTHENTICATION_FAILURE", "PROCESS_CREATE", "NETWORK_CONNECTION",
        "FILE_WRITE", "REGISTRY_MODIFY", "DNS_QUERY", "PRIVILEGE_ESCALATION",
        "LATERAL_MOVEMENT", "DATA_EXFIL", "COMMAND_EXEC",
    ]
    logs = []
    for i in range(5):
        logs.append({
            "log_index": i + 1,
            "source": "QRadar-SIEM",
            "event_type": random.choice(event_types),
            "timestamp": datetime.utcnow().isoformat(),
            "src_ip": f"192.168.{random.randint(1,5)}.{random.randint(1,254)}",
            "dst_ip": f"185.{random.randint(100,250)}.{random.randint(1,250)}.{random.randint(1,254)}",
            "username": random.choice(["jsmith", "mjohnson", "alee", "SYSTEM", "svc_backup"]),
            "process": random.choice(["powershell.exe", "cmd.exe", "wscript.exe", "svchost.exe", "lsass.exe"]),
            "raw": f"CEF:0|Microsoft|Windows|10.0|{random.randint(4000,5000)}|EventLog|{random.randint(1,10)}|"
                   f"src={f'192.168.{random.randint(1,5)}.{random.randint(1,254)}'} "
                   f"alert_id={alert_id} log_seq={i+1}",
        })
    return logs


def _build_device_chain(alert_data: Dict[str, Any]) -> List[Dict[str, Any]]:
    """
    Build the security device path the alert travelled through.
    e.g.  Internet → Palo Alto FW → Snort IDS → CrowdStrike EDR → QRadar SIEM
    """
    source = str(alert_data.get("source", "SIEM")).upper()
    chain = [
        {"device": "Internet / External", "type": "origin", "flagged": False},
        {"device": "Palo Alto NGFW", "type": "firewall", "flagged": "firewall" in source.lower() or random.random() > 0.6},
        {"device": "Snort / Suricata IDS", "type": "ids", "flagged": random.random() > 0.5},
        {"device": "CrowdStrike EDR", "type": "edr", "flagged": "edr" in source.lower() or random.random() > 0.4},
        {"device": "QRadar SIEM", "type": "siem", "flagged": True},
    ]
    return chain


# ── Agent class ───────────────────────────────────────────────────────────────

class InvestigationAgent:
    """Autonomous investigation agent with real-time WS feedback."""

    AGENT_NAME = "investigator"

    async def investigate(
        self,
        alert_data: Dict[str, Any],
        depth: str = "standard",
        tenant_id: int = 1,
    ) -> Dict[str, Any]:
        """
        Full investigation pipeline:
        1. AgentControl check
        2. Broadcast: starting
        3. Fetch 5 raw logs (QRadar)
        4. IOC extraction + threat intel enrichment
        5. MITRE mapping
        6. AI analysis
        7. Verdict + broadcast result
        """
        alert_id = alert_data.get("alert_id", alert_data.get("id", "unknown"))

        # ── Step 0: AgentControl toggle check ──────────────────────────────
        if not _get_agent_control(tenant_id, self.AGENT_NAME):
            logger.info(f"InvestigationAgent skipped (disabled) for alert {alert_id}")
            return {
                "alert_id": alert_id,
                "status": "skipped",
                "reason": "InvestigationAgent is disabled from Agent Control dashboard",
                "timestamp": datetime.utcnow().isoformat(),
            }

        investigation: Dict[str, Any] = {
            "alert_id": alert_id,
            "tenant_id": tenant_id,
            "status": "running",
            "started_at": datetime.utcnow().isoformat(),
            "steps": [],
            "findings": [],
            "raw_logs": [],
            "device_chain": [],
            "risk_score": 0,
            "verdict": "unknown",
            "recommended_actions": [],
            "mitre_mapping": {},
            "ai_analysis": "",
            "ioc_enrichments": [],
        }

        # ── Broadcast: investigation started ───────────────────────────────
        await _broadcast(tenant_id, {
            "type": "investigation_update",
            "alert_id": alert_id,
            "state": "starting",
            "message": f"🔍 Investigation started for alert {alert_id}",
            "timestamp": datetime.utcnow().isoformat(),
        })
        await asyncio.sleep(0.05)

        # ── Step 1: Fetch raw logs ──────────────────────────────────────────
        await _broadcast(tenant_id, {
            "type": "investigation_update",
            "alert_id": alert_id,
            "state": "fetching_logs",
            "message": "📥 Fetching 5 raw logs from QRadar...",
            "timestamp": datetime.utcnow().isoformat(),
        })
        raw_logs = _mock_qradar_logs(alert_id)
        investigation["raw_logs"] = raw_logs
        investigation["steps"].append({
            "step": "log_capture",
            "status": "done",
            "logs_captured": len(raw_logs),
            "source": "QRadar SIEM",
        })
        await asyncio.sleep(0.1)

        # ── Step 2: Device chain ────────────────────────────────────────────
        device_chain = _build_device_chain(alert_data)
        investigation["device_chain"] = device_chain
        investigation["steps"].append({
            "step": "device_chain_mapping",
            "status": "done",
            "devices": [d["device"] for d in device_chain],
        })

        # ── Step 3: IOC extraction ──────────────────────────────────────────
        await _broadcast(tenant_id, {
            "type": "investigation_update",
            "alert_id": alert_id,
            "state": "extracting_iocs",
            "message": "🔎 Extracting IOCs from logs...",
            "timestamp": datetime.utcnow().isoformat(),
        })
        iocs = self._extract_iocs(alert_data, raw_logs)
        investigation["steps"].append({"step": "ioc_extraction", "iocs_found": len(iocs), "iocs": iocs})

        # ── Step 4: Threat intel enrichment ────────────────────────────────
        await _broadcast(tenant_id, {
            "type": "investigation_update",
            "alert_id": alert_id,
            "state": "enriching",
            "message": "🌐 Enriching IOCs with threat intelligence...",
            "timestamp": datetime.utcnow().isoformat(),
        })
        enriched_iocs = []
        for ioc in iocs[:5]:
            try:
                enrichment = await threat_intel_engine.enrich_ioc(ioc["value"], ioc["type"])
                enriched_iocs.append(enrichment)
                if enrichment.get("is_malicious"):
                    investigation["findings"].append({
                        "type": "malicious_ioc",
                        "ioc": ioc["value"],
                        "threat_score": enrichment.get("threat_score"),
                        "categories": enrichment.get("threat_categories", []),
                    })
            except Exception as e:
                logger.warning(f"IOC enrichment failed for {ioc['value']}: {e}")
        investigation["ioc_enrichments"] = enriched_iocs
        investigation["steps"].append({"step": "threat_intel_enrichment", "enriched": len(enriched_iocs)})

        # ── Step 5: MITRE mapping ───────────────────────────────────────────
        await _broadcast(tenant_id, {
            "type": "investigation_update",
            "alert_id": alert_id,
            "state": "mapping_mitre",
            "message": "🎯 Mapping to MITRE ATT&CK framework...",
            "timestamp": datetime.utcnow().isoformat(),
        })
        mitre_result = mitre_mapper.map_alert_to_mitre(alert_data)
        investigation["mitre_mapping"] = mitre_result
        investigation["steps"].append({
            "step": "mitre_mapping",
            "techniques_found": len(mitre_result.get("techniques", [])),
            "tactics": [t["name"] for t in mitre_result.get("tactics", [])],
        })

        # ── Step 6: AI analysis ─────────────────────────────────────────────
        await _broadcast(tenant_id, {
            "type": "investigation_update",
            "alert_id": alert_id,
            "state": "ai_analyzing",
            "message": "🤖 AI SOC Brain analyzing behavior patterns...",
            "timestamp": datetime.utcnow().isoformat(),
        })
        enriched_alert = {
            **alert_data,
            "raw_logs_summary": [l["event_type"] for l in raw_logs],
            "device_chain": [d["device"] for d in device_chain],
            "mitre_techniques": mitre_result.get("technique_ids", []),
        }
        ai_analysis = await soc_brain.analyze_alert(enriched_alert)
        investigation["ai_analysis"] = ai_analysis.get("analysis", "")
        investigation["risk_score"] = ai_analysis.get("risk_score", 50)
        investigation["steps"].append({"step": "ai_analysis", "completed": True, "risk_score": investigation["risk_score"]})

        # ── Step 7: Verdict ─────────────────────────────────────────────────
        await _broadcast(tenant_id, {
            "type": "investigation_update",
            "alert_id": alert_id,
            "state": "generating_verdict",
            "message": "⚖️ Generating final verdict...",
            "timestamp": datetime.utcnow().isoformat(),
        })
        investigation["verdict"] = self._determine_verdict(investigation)
        investigation["recommended_actions"] = self._get_recommendations(investigation)
        investigation["status"] = "completed"
        investigation["completed_at"] = datetime.utcnow().isoformat()

        # ── Broadcast: completed ────────────────────────────────────────────
        await _broadcast(tenant_id, {
            "type": "investigation_complete",
            "alert_id": alert_id,
            "state": "complete",
            "verdict": investigation["verdict"],
            "risk_score": investigation["risk_score"],
            "message": f"✅ Investigation complete — Verdict: {investigation['verdict'].upper()}",
            "timestamp": datetime.utcnow().isoformat(),
        })

        logger.info(f"Investigation complete: alert={alert_id} verdict={investigation['verdict']} risk={investigation['risk_score']}")
        return investigation

    # ── helpers ──────────────────────────────────────────────────────────────

    def _extract_iocs(
        self,
        alert_data: Dict[str, Any],
        raw_logs: List[Dict[str, Any]],
    ) -> List[Dict[str, str]]:
        import re
        text_parts = [
            str(alert_data.get("source_ip", "")),
            str(alert_data.get("destination_ip", "")),
            str(alert_data.get("raw_log", "")),
            str(alert_data.get("description", "")),
        ]
        for log in raw_logs:
            text_parts.extend([str(log.get("src_ip", "")), str(log.get("dst_ip", "")), str(log.get("raw", ""))])

        text = " ".join(text_parts)
        iocs = []

        for ip in set(re.findall(r'\b(?:\d{1,3}\.){3}\d{1,3}\b', text)):
            if not any(ip.startswith(p) for p in ("127.", "10.", "192.168.", "0.")):
                iocs.append({"type": "ip", "value": ip})

        for h in set(re.findall(r'\b[a-fA-F0-9]{32,64}\b', text)):
            if len(h) in (32, 40, 64):
                iocs.append({"type": "hash", "value": h})

        for url in set(re.findall(r'https?://[^\s]+', text)):
            iocs.append({"type": "url", "value": url})

        return iocs[:20]

    def _determine_verdict(self, inv: Dict[str, Any]) -> str:
        risk = inv.get("risk_score", 0)
        malicious = sum(1 for f in inv.get("findings", []) if f.get("type") == "malicious_ioc")
        if risk >= 80 or malicious >= 2:
            return "true_positive_critical"
        elif risk >= 60 or malicious >= 1:
            return "true_positive"
        elif risk >= 30:
            return "suspicious"
        return "likely_false_positive"

    def _get_recommendations(self, inv: Dict[str, Any]) -> List[str]:
        verdict = inv.get("verdict", "")
        if "critical" in verdict:
            return [
                "Isolate affected endpoints immediately",
                "Initiate incident response procedure",
                "Notify SOC Manager and CISO",
                "Preserve forensic evidence",
                "Block identified malicious IPs/domains at firewall",
            ]
        elif verdict == "true_positive":
            return [
                "Investigate affected systems",
                "Review related alerts for wider campaign",
                "Block malicious IOCs",
                "Escalate to incident if confirmed",
            ]
        elif verdict == "suspicious":
            return [
                "Continue monitoring for additional indicators",
                "Request additional log data",
                "Correlate with other recent alerts",
            ]
        return ["Mark as false positive", "Tune detection rule to reduce noise"]


investigation_agent = InvestigationAgent()
