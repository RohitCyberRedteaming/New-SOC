"""
Third-EYE-AI-SOC — AI Alert Correlation Engine
Links related alerts into attack campaigns
Auto-creates incidents when threshold reached
Predictive threat scoring using ML patterns
"""
from __future__ import annotations
import logging
import json
import re
from typing import Dict, Any, List, Optional, Tuple
from datetime import datetime, timedelta
from sqlalchemy.orm import Session
from sqlalchemy import and_, or_, func

logger = logging.getLogger(__name__)


class AlertCorrelationEngine:
    """
    AI-powered alert correlation.
    Groups related alerts into attack campaigns and auto-creates incidents.
    """

    # Correlation rules — link alerts that share these fields
    CORRELATION_RULES = [
        {"name": "Same Source IP", "field": "source_ip", "weight": 0.8, "window_minutes": 60},
        {"name": "Same Target Asset", "field": "asset_involved", "weight": 0.7, "window_minutes": 120},
        {"name": "Same User", "field": "user_involved", "weight": 0.7, "window_minutes": 240},
        {"name": "Same MITRE Technique", "field": "mitre_technique_id", "weight": 0.6, "window_minutes": 480},
        {"name": "Same MITRE Tactic", "field": "mitre_tactic", "weight": 0.4, "window_minutes": 720},
    ]

    # Auto-incident threshold: if 3+ correlated alerts, create incident
    AUTO_INCIDENT_THRESHOLD = 3

    # Severity escalation thresholds
    ESCALATION_RULES = {
        "critical": {"count": 1, "action": "create_incident"},
        "high": {"count": 3, "action": "create_incident"},
        "medium": {"count": 5, "action": "notify_analyst"},
        "low": {"count": 10, "action": "flag_review"},
    }

    def correlate_alerts(
        self,
        new_alert: Dict[str, Any],
        existing_alerts: List[Dict[str, Any]],
        window_hours: int = 24,
    ) -> Dict[str, Any]:
        """
        Find alerts related to a new alert.
        Returns correlation score and related alert IDs.
        """
        related = []
        cutoff = datetime.utcnow() - timedelta(hours=window_hours)

        for alert in existing_alerts:
            # Skip if too old
            try:
                alert_time = datetime.fromisoformat(alert.get("created_at", ""))
                if alert_time < cutoff:
                    continue
            except Exception:
                pass

            score = self._calculate_correlation_score(new_alert, alert)
            if score > 0.3:  # Minimum correlation threshold
                related.append({
                    "alert_id": alert.get("id"),
                    "alert_title": alert.get("title", ""),
                    "correlation_score": round(score, 3),
                    "matched_rules": self._get_matched_rules(new_alert, alert),
                })

        # Sort by correlation score
        related.sort(key=lambda x: x["correlation_score"], reverse=True)

        # Determine if this is a campaign
        is_campaign = len(related) >= self.AUTO_INCIDENT_THRESHOLD - 1
        campaign_type = self._detect_campaign_type(new_alert, related)

        return {
            "alert_id": new_alert.get("id"),
            "related_alerts": related[:10],  # Top 10 related
            "total_related": len(related),
            "correlation_score": related[0]["correlation_score"] if related else 0,
            "is_campaign": is_campaign,
            "campaign_type": campaign_type,
            "should_create_incident": is_campaign,
            "recommendation": self._get_recommendation(new_alert, related, is_campaign),
            "analyzed_at": datetime.utcnow().isoformat(),
        }

    def _calculate_correlation_score(
        self,
        alert1: Dict[str, Any],
        alert2: Dict[str, Any],
    ) -> float:
        """Calculate correlation score between two alerts (0.0 - 1.0)."""
        total_score = 0.0

        for rule in self.CORRELATION_RULES:
            field = rule["field"]
            weight = rule["weight"]
            val1 = alert1.get(field)
            val2 = alert2.get(field)

            if val1 and val2 and val1 == val2:
                total_score += weight

        # Bonus for same severity
        if alert1.get("severity") == alert2.get("severity"):
            total_score += 0.1

        # Bonus for temporal proximity (within 1 hour)
        try:
            t1 = datetime.fromisoformat(alert1.get("created_at", ""))
            t2 = datetime.fromisoformat(alert2.get("created_at", ""))
            diff_minutes = abs((t1 - t2).total_seconds() / 60)
            if diff_minutes < 60:
                total_score += 0.2
            elif diff_minutes < 180:
                total_score += 0.1
        except Exception:
            pass

        return min(1.0, total_score)

    def _get_matched_rules(
        self,
        alert1: Dict[str, Any],
        alert2: Dict[str, Any],
    ) -> List[str]:
        """Get list of correlation rules that matched."""
        matched = []
        for rule in self.CORRELATION_RULES:
            field = rule["field"]
            val1 = alert1.get(field)
            val2 = alert2.get(field)
            if val1 and val2 and val1 == val2:
                matched.append(rule["name"])
        return matched

    def _detect_campaign_type(
        self,
        alert: Dict[str, Any],
        related: List[Dict],
    ) -> str:
        """Detect the type of attack campaign."""
        title = (alert.get("title") or "").lower()
        tactic = (alert.get("mitre_tactic") or "").lower()

        if "ransomware" in title or "encrypt" in title:
            return "Ransomware Campaign"
        elif "brute" in title or "password" in title:
            return "Credential Brute Force Campaign"
        elif "lateral" in tactic or "lateral" in title:
            return "Lateral Movement Campaign"
        elif "exfil" in tactic or "exfil" in title:
            return "Data Exfiltration Campaign"
        elif "phish" in title:
            return "Phishing Campaign"
        elif len(related) > 5:
            return "Multi-Vector Attack Campaign"
        elif related:
            return "Correlated Attack Activity"
        return "Unknown"

    def _get_recommendation(
        self,
        alert: Dict[str, Any],
        related: List[Dict],
        is_campaign: bool,
    ) -> str:
        """Generate AI recommendation."""
        if is_campaign:
            return (
                f"CAMPAIGN DETECTED — {len(related)} related alerts found. "
                "Auto-creating incident. Recommended: execute SOAR playbook, "
                "isolate affected hosts, escalate to SOC lead."
            )
        elif related:
            return (
                f"{len(related)} related alerts found. "
                "Monitor for escalation. Consider grouping into incident if more alerts appear."
            )
        return "Isolated alert. Standard triage and investigation recommended."

    def should_auto_create_incident(
        self,
        severity: str,
        correlated_count: int,
    ) -> bool:
        """Determine if an incident should be auto-created."""
        rule = self.ESCALATION_RULES.get(severity, {})
        threshold = rule.get("count", 999)
        action = rule.get("action", "")
        return correlated_count >= threshold and action == "create_incident"


class PredictiveThreatScorer:
    """
    ML-based predictive threat scoring.
    Predicts next attack step and overall risk.
    """

    # MITRE ATT&CK kill chain progression
    KILL_CHAIN = {
        "Reconnaissance": {"next": ["Initial Access", "Resource Development"], "stage": 1},
        "Resource Development": {"next": ["Initial Access"], "stage": 2},
        "Initial Access": {"next": ["Execution", "Persistence"], "stage": 3},
        "Execution": {"next": ["Persistence", "Privilege Escalation", "Credential Access"], "stage": 4},
        "Persistence": {"next": ["Privilege Escalation", "Defense Evasion"], "stage": 5},
        "Privilege Escalation": {"next": ["Defense Evasion", "Credential Access", "Lateral Movement"], "stage": 6},
        "Defense Evasion": {"next": ["Credential Access", "Discovery", "Lateral Movement"], "stage": 7},
        "Credential Access": {"next": ["Discovery", "Lateral Movement", "Collection"], "stage": 8},
        "Discovery": {"next": ["Lateral Movement", "Collection"], "stage": 9},
        "Lateral Movement": {"next": ["Collection", "Command and Control"], "stage": 10},
        "Collection": {"next": ["Exfiltration", "Command and Control"], "stage": 11},
        "Command and Control": {"next": ["Exfiltration", "Impact"], "stage": 12},
        "Exfiltration": {"next": ["Impact"], "stage": 13},
        "Impact": {"next": [], "stage": 14},
    }

    def predict_next_step(
        self,
        current_tactics: List[str],
        alert_history: List[Dict[str, Any]],
    ) -> Dict[str, Any]:
        """Predict the next likely attack step based on current TTPs."""
        if not current_tactics:
            return {"predictions": [], "risk_level": "UNKNOWN"}

        # Find the furthest stage in the kill chain
        max_stage = 0
        current_tactic = None
        for tactic in current_tactics:
            stage_info = self.KILL_CHAIN.get(tactic)
            if stage_info and stage_info["stage"] > max_stage:
                max_stage = stage_info["stage"]
                current_tactic = tactic

        if not current_tactic:
            return {"predictions": [], "risk_level": "LOW"}

        chain_info = self.KILL_CHAIN.get(current_tactic, {})
        next_tactics = chain_info.get("next", [])
        stage = chain_info.get("stage", 1)

        # Calculate risk level based on kill chain progress
        progress_pct = (stage / 14) * 100
        risk_level = (
            "CRITICAL" if stage >= 10
            else "HIGH" if stage >= 7
            else "MEDIUM" if stage >= 4
            else "LOW"
        )

        return {
            "current_tactic": current_tactic,
            "kill_chain_stage": f"{stage}/14",
            "kill_chain_progress": round(progress_pct, 1),
            "predicted_next_steps": next_tactics,
            "risk_level": risk_level,
            "estimated_impact": self._estimate_impact(stage),
            "recommended_actions": self._get_actions(stage, next_tactics),
        }

    def _estimate_impact(self, stage: int) -> str:
        if stage >= 13:
            return "DATA BREACH / RANSOMWARE IMMINENT"
        elif stage >= 10:
            return "SIGNIFICANT — Lateral movement active, data at risk"
        elif stage >= 7:
            return "MODERATE — Attacker establishing foothold"
        elif stage >= 4:
            return "LOW-MODERATE — Early stage compromise"
        return "LOW — Reconnaissance/initial access phase"

    def _get_actions(self, stage: int, next_tactics: List[str]) -> List[str]:
        actions = []
        if stage >= 10:
            actions.append("🔴 IMMEDIATE: Isolate all affected hosts")
            actions.append("🔴 Execute ransomware/exfil SOAR playbook")
            actions.append("🔴 Notify CISO and legal team")
        elif stage >= 7:
            actions.append("🟡 Force MFA re-authentication for all users")
            actions.append("🟡 Enable enhanced logging on affected systems")
            actions.append("🟡 Block lateral movement paths (SMB, RDP)")
        elif stage >= 4:
            actions.append("🟢 Isolate initial access point")
            actions.append("🟢 Reset credentials for affected accounts")
            actions.append("🟢 Scan for persistence mechanisms")
        else:
            actions.append("🔵 Monitor for follow-up activity")
            actions.append("🔵 Block identified reconnaissance IPs")

        if "Credential Access" in next_tactics:
            actions.append("⚠️ PREDICTED: Enable credential honeypots")
        if "Lateral Movement" in next_tactics:
            actions.append("⚠️ PREDICTED: Segment network to limit spread")
        if "Exfiltration" in next_tactics:
            actions.append("⚠️ PREDICTED: Enable DLP monitoring immediately")

        return actions

    def calculate_composite_risk_score(
        self,
        alert_count: int,
        critical_count: int,
        ueba_scores: List[float],
        dark_web_findings: int,
        kill_chain_stage: int,
        soar_executions: int,
    ) -> Dict[str, Any]:
        """Calculate overall SOC risk score (0-100)."""
        score = 0.0

        # Alert severity contribution (0-30 points)
        alert_score = min(30, (critical_count * 5) + (alert_count * 0.5))
        score += alert_score

        # UEBA contribution (0-20 points)
        if ueba_scores:
            avg_ueba = sum(ueba_scores) / len(ueba_scores)
            max_ueba = max(ueba_scores)
            ueba_score = min(20, (max_ueba * 0.15) + (avg_ueba * 0.05))
            score += ueba_score
        
        # Dark web contribution (0-20 points)
        dw_score = min(20, dark_web_findings * 5)
        score += dw_score

        # Kill chain stage contribution (0-20 points)
        kc_score = min(20, kill_chain_stage * 1.4)
        score += kc_score

        # SOAR execution (negative — being handled, -0 to -10 adjustment)
        soar_adjustment = min(10, soar_executions * 2)
        score = max(0, score - soar_adjustment * 0.5)

        final_score = round(min(100, score), 1)

        return {
            "composite_risk_score": final_score,
            "risk_level": (
                "CRITICAL" if final_score >= 80
                else "HIGH" if final_score >= 60
                else "MEDIUM" if final_score >= 40
                else "LOW"
            ),
            "breakdown": {
                "alert_severity": round(alert_score, 1),
                "ueba_behavior": round(ueba_scores[0] if ueba_scores else 0, 1),
                "dark_web": round(dw_score, 1),
                "kill_chain": round(kc_score, 1),
                "soar_mitigation": round(soar_adjustment, 1),
            },
            "trend": "INCREASING" if final_score > 60 else "STABLE",
            "calculated_at": datetime.utcnow().isoformat(),
        }


class AutoIncidentCreator:
    """
    Automatically creates incidents when correlation threshold is met.
    """

    def __init__(self, correlation_engine: AlertCorrelationEngine):
        self.correlation_engine = correlation_engine

    def check_and_create_incident(
        self,
        db: Session,
        new_alert: Dict[str, Any],
        tenant_id: int,
    ) -> Optional[Dict[str, Any]]:
        """
        Check if a new alert should trigger automatic incident creation.
        Returns incident data if created, None otherwise.
        """
        try:
            from backend.models import Alert, Incident, AlertStatus, IncidentStatus
            import uuid

            # Get recent alerts for correlation
            cutoff = datetime.utcnow() - timedelta(hours=24)
            recent_alerts = db.query(Alert).filter(
                Alert.tenant_id == tenant_id,
                Alert.created_at >= cutoff,
                Alert.id != new_alert.get("id"),
                Alert.status != AlertStatus.SUPPRESSED,
            ).limit(50).all()

            recent_alert_dicts = [
                {
                    "id": a.id,
                    "title": a.title,
                    "source_ip": a.source_ip,
                    "user_involved": a.user_involved,
                    "asset_involved": a.asset_involved,
                    "mitre_tactic": a.mitre_tactic,
                    "mitre_technique_id": a.mitre_technique_id,
                    "severity": a.severity,
                    "created_at": a.created_at.isoformat() if a.created_at else "",
                }
                for a in recent_alerts
            ]

            # Correlate
            correlation = self.correlation_engine.correlate_alerts(
                new_alert, recent_alert_dicts
            )

            # Check if incident should be auto-created
            severity = new_alert.get("severity", "medium")
            related_count = len(correlation["related_alerts"])
            
            should_create = (
                correlation["is_campaign"]
                or self.correlation_engine.should_auto_create_incident(severity, related_count)
                or (severity == "critical" and related_count >= 1)
            )

            if not should_create:
                return None

            # Check if there's already an open incident for this campaign
            existing_incident = db.query(Incident).filter(
                Incident.tenant_id == tenant_id,
                Incident.status.in_(["open", "in_progress"]),
                Incident.title.contains(correlation["campaign_type"]),
            ).first()

            if existing_incident:
                # Add alert to existing incident instead
                logger.info(f"Alert correlated to existing incident #{existing_incident.id}")
                return {
                    "action": "linked_to_existing",
                    "incident_id": existing_incident.id,
                    "correlation": correlation,
                }

            # Create new incident
            incident_id = f"INC-AUTO-{datetime.utcnow().strftime('%Y%m%d')}-{uuid.uuid4().hex[:6].upper()}"

            incident = Incident(
                tenant_id=tenant_id,
                incident_id=incident_id,
                title=f"[AI AUTO] {correlation['campaign_type']} — {new_alert.get('title', 'Unknown')[:100]}",
                description=(
                    f"Automatically created by AI Correlation Engine.\n\n"
                    f"Campaign Type: {correlation['campaign_type']}\n"
                    f"Trigger Alert: {new_alert.get('title')}\n"
                    f"Related Alerts: {related_count}\n"
                    f"Correlation Score: {correlation['correlation_score']}\n\n"
                    f"Recommendation: {correlation['recommendation']}"
                ),
                severity=severity,
                status=IncidentStatus.OPEN,
                priority=1 if severity == "critical" else 2,
                ai_summary=f"AI-detected {correlation['campaign_type']} with {related_count} correlated alerts",
                ai_recommendations=correlation["recommendation"],
                sla_due=datetime.utcnow() + timedelta(hours=4 if severity == "critical" else 8),
            )
            db.add(incident)
            db.commit()
            db.refresh(incident)

            logger.info(f"Auto-created incident {incident_id} from correlated alerts")

            return {
                "action": "created",
                "incident_id": incident.id,
                "incident_ref": incident_id,
                "campaign_type": correlation["campaign_type"],
                "related_alerts": related_count,
                "correlation": correlation,
            }

        except Exception as e:
            logger.error(f"Auto-incident creation failed: {e}")
            return None


# Singletons
correlation_engine = AlertCorrelationEngine()
predictive_scorer = PredictiveThreatScorer()
auto_incident_creator = AutoIncidentCreator(correlation_engine)
