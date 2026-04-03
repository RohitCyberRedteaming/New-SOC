"""
Third-EYE-AI-SOC UEBA Module
User and Entity Behavior Analytics — Real DB queries
"""
from __future__ import annotations
import logging
import math
from typing import Dict, Any, List, Optional
from datetime import datetime, timedelta

logger = logging.getLogger(__name__)


class UEBAEngine:
    RISK_FACTORS = {
        "impossible_travel": 35, "off_hours_access": 15, "new_device": 20,
        "privilege_escalation": 25, "bulk_download": 30, "failed_logins": 20,
        "lateral_movement": 30, "sensitive_data_access": 25, "account_sharing": 40,
        "anomalous_dns": 15, "large_outbound_transfer": 35, "access_outside_scope": 20,
    }

    def compute_risk_score(self, events: List[Dict[str, Any]], baseline: Dict[str, Any]) -> Dict[str, Any]:
        triggered_factors = []
        total_score = 0
        for event in events:
            event_type = event.get("type", "")
            severity = event.get("severity", "medium")
            if event_type in self.RISK_FACTORS:
                base_weight = self.RISK_FACTORS[event_type]
                multiplier = {"critical": 2.0, "high": 1.5, "medium": 1.0, "low": 0.5}.get(severity, 1.0)
                score = base_weight * multiplier
                total_score += score
                triggered_factors.append({"factor": event_type, "score": score, "event": event})
        normalized_score = min(100, total_score)
        return {
            "risk_score": round(normalized_score, 2),
            "risk_level": self._score_to_level(normalized_score),
            "triggered_factors": triggered_factors,
            "event_count": len(events),
            "computed_at": datetime.utcnow().isoformat(),
        }

    def get_profiles_from_db(self, db, tenant_id: int, limit: int = 20) -> List[Dict[str, Any]]:
        """Get real UEBA profiles from database."""
        try:
            from backend.models import UEBAProfile
            profiles = db.query(UEBAProfile).filter(
                UEBAProfile.tenant_id == tenant_id
            ).order_by(UEBAProfile.risk_score.desc()).limit(limit).all()

            return [
                {
                    "entity_type": p.entity_type,
                    "entity_id": p.entity_id,
                    "entity_name": p.entity_name,
                    "risk_score": p.risk_score,
                    "risk_level": self._score_to_level(p.risk_score),
                    "anomaly_count": p.anomaly_count,
                    "last_activity": p.last_activity.isoformat() if p.last_activity else None,
                    "behavioral_flags": p.behavioral_flags or [],
                    "peer_group": p.peer_group,
                    "is_privileged": p.is_privileged,
                    "tenant_id": tenant_id,
                }
                for p in profiles
            ]
        except Exception as e:
            logger.error(f"UEBA DB query failed: {e}")
            return []

    def detect_impossible_travel(self, logins: List[Dict[str, Any]]) -> List[Dict[str, Any]]:
        anomalies = []
        sorted_logins = sorted(logins, key=lambda x: x.get("timestamp", ""))
        for i in range(1, len(sorted_logins)):
            prev = sorted_logins[i - 1]
            curr = sorted_logins[i]
            if prev.get("country") and curr.get("country") and prev["country"] != curr["country"]:
                try:
                    t1 = datetime.fromisoformat(prev["timestamp"])
                    t2 = datetime.fromisoformat(curr["timestamp"])
                    time_diff_hours = abs((t2 - t1).total_seconds()) / 3600
                    if time_diff_hours < 4:
                        anomalies.append({
                            "type": "impossible_travel",
                            "severity": "high",
                            "from_location": prev.get("country"),
                            "to_location": curr.get("country"),
                            "time_diff_hours": round(time_diff_hours, 2),
                            "from_ip": prev.get("ip"),
                            "to_ip": curr.get("ip"),
                            "timestamp": curr["timestamp"],
                        })
                except Exception:
                    pass
        return anomalies

    def peer_group_analysis(self, user_metrics: Dict[str, Any], peer_metrics: List[Dict[str, Any]]) -> Dict[str, Any]:
        if not peer_metrics:
            return {"deviations": [], "peer_rank": "unknown"}
        metrics_to_compare = ["avg_daily_logins", "avg_files_accessed", "avg_outbound_bytes", "avg_privilege_uses"]
        deviations = []
        for metric in metrics_to_compare:
            user_val = user_metrics.get(metric, 0)
            peer_vals = [p.get(metric, 0) for p in peer_metrics if p.get(metric) is not None]
            if not peer_vals:
                continue
            peer_mean = sum(peer_vals) / len(peer_vals)
            if peer_mean == 0:
                continue
            peer_std = math.sqrt(sum((v - peer_mean) ** 2 for v in peer_vals) / len(peer_vals))
            z_score = (user_val - peer_mean) / max(peer_std, 0.001)
            if abs(z_score) > 2.0:
                deviations.append({
                    "metric": metric,
                    "user_value": user_val,
                    "peer_mean": round(peer_mean, 2),
                    "z_score": round(z_score, 2),
                    "deviation_pct": round(((user_val - peer_mean) / peer_mean) * 100, 1),
                    "severity": "high" if abs(z_score) > 3.0 else "medium",
                })
        return {"deviations": deviations, "total_deviations": len(deviations), "peer_size": len(peer_metrics), "analyzed_at": datetime.utcnow().isoformat()}

    def _score_to_level(self, score: float) -> str:
        if score >= 80: return "CRITICAL"
        elif score >= 60: return "HIGH"
        elif score >= 40: return "MEDIUM"
        elif score >= 20: return "LOW"
        return "MINIMAL"


ueba_engine = UEBAEngine()
