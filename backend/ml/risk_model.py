"""
Third-EYE-AI-SOC Risk Scoring Model
"""
from __future__ import annotations
import logging
import random
from typing import Dict, Any, List
from datetime import datetime

logger = logging.getLogger(__name__)


class RiskModel:
    """Multi-factor risk scoring model for entities and alerts."""

    RISK_WEIGHTS = {
        "threat_intel_score": 0.30,
        "behavioral_anomaly_score": 0.25,
        "vulnerability_score": 0.20,
        "asset_criticality": 0.15,
        "attack_complexity": 0.10,
    }

    def compute_alert_risk(self, alert_data: Dict[str, Any]) -> float:
        severity_map = {"critical": 90, "high": 70, "medium": 50, "low": 25, "info": 5}
        base = severity_map.get(alert_data.get("severity", "medium"), 50)
        ti = float(alert_data.get("threat_intel_score", 0))
        behavioral = float(alert_data.get("behavioral_score", 0))
        weighted = (
            base * 0.30 +
            ti * 0.30 +
            behavioral * 0.25 +
            random.uniform(5, 15) * 0.15
        )
        return round(min(100, max(0, weighted)), 2)

    def compute_entity_risk(
        self,
        entity_events: List[Dict[str, Any]],
        entity_profile: Dict[str, Any],
    ) -> Dict[str, Any]:
        if not entity_events:
            return {"risk_score": 0.0, "risk_level": "MINIMAL", "factors": []}

        scores = []
        factors = []

        severity_map = {"critical": 100, "high": 75, "medium": 50, "low": 25, "info": 5}
        event_scores = [severity_map.get(e.get("severity", "medium"), 50) for e in entity_events]
        avg_event_score = sum(event_scores) / len(event_scores)
        scores.append(avg_event_score)
        factors.append({"factor": "recent_events", "contribution": round(avg_event_score, 1)})

        if entity_profile.get("is_privileged"):
            privilege_boost = 20
            scores.append(privilege_boost)
            factors.append({"factor": "privileged_account", "contribution": privilege_boost})

        if entity_profile.get("anomaly_count", 0) > 5:
            anomaly_boost = min(30, entity_profile["anomaly_count"] * 3)
            scores.append(anomaly_boost)
            factors.append({"factor": "high_anomaly_count", "contribution": anomaly_boost})

        final_score = min(100, sum(scores) / max(len(scores), 1))
        risk_level = self._score_to_level(final_score)

        return {
            "risk_score": round(final_score, 2),
            "risk_level": risk_level,
            "factors": factors,
            "computed_at": datetime.utcnow().isoformat(),
        }

    def _score_to_level(self, score: float) -> str:
        if score >= 80:
            return "CRITICAL"
        elif score >= 60:
            return "HIGH"
        elif score >= 40:
            return "MEDIUM"
        elif score >= 20:
            return "LOW"
        return "MINIMAL"

    def batch_score_alerts(self, alerts: List[Dict[str, Any]]) -> List[Dict[str, Any]]:
        return [
            {**a, "risk_score": self.compute_alert_risk(a)}
            for a in alerts
        ]


risk_model = RiskModel()
