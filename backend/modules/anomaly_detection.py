"""
Third-EYE-AI-SOC Anomaly Detection Module
Statistical and ML-based anomaly detection
"""
from __future__ import annotations
import logging
import math
import random
from typing import Dict, Any, List, Optional, Tuple
from datetime import datetime, timedelta
from collections import defaultdict

logger = logging.getLogger(__name__)


class AnomalyDetector:
    """Statistical anomaly detection for security events."""

    def __init__(self):
        self._baselines: Dict[str, Dict] = {}

    def update_baseline(
        self,
        entity_id: str,
        metric: str,
        values: List[float],
    ) -> Dict[str, float]:
        """Update baseline statistics for an entity metric."""
        if not values:
            return {}

        n = len(values)
        mean = sum(values) / n
        variance = sum((v - mean) ** 2 for v in values) / n
        std_dev = math.sqrt(variance)

        baseline = {
            "mean": round(mean, 4),
            "std_dev": round(std_dev, 4),
            "min": min(values),
            "max": max(values),
            "p50": sorted(values)[n // 2],
            "p95": sorted(values)[int(n * 0.95)],
            "p99": sorted(values)[int(n * 0.99)],
            "sample_count": n,
            "updated_at": datetime.utcnow().isoformat(),
        }

        key = f"{entity_id}:{metric}"
        self._baselines[key] = baseline
        return baseline

    def detect_point_anomaly(
        self,
        entity_id: str,
        metric: str,
        current_value: float,
        z_threshold: float = 3.0,
    ) -> Dict[str, Any]:
        """Detect if a single value is anomalous."""
        key = f"{entity_id}:{metric}"
        baseline = self._baselines.get(key)

        if not baseline:
            return {"is_anomaly": False, "reason": "no_baseline"}

        mean = baseline["mean"]
        std = baseline["std_dev"]

        if std == 0:
            is_anomaly = current_value != mean
            z_score = float("inf") if is_anomaly else 0
        else:
            z_score = abs((current_value - mean) / std)
            is_anomaly = z_score > z_threshold

        deviation_pct = ((current_value - mean) / max(abs(mean), 0.001)) * 100

        return {
            "is_anomaly": is_anomaly,
            "z_score": round(z_score, 3),
            "current_value": current_value,
            "baseline_mean": mean,
            "baseline_std": std,
            "deviation_pct": round(deviation_pct, 1),
            "severity": self._z_to_severity(z_score),
        }

    def _z_to_severity(self, z_score: float) -> str:
        if z_score > 5:
            return "critical"
        elif z_score > 4:
            return "high"
        elif z_score > 3:
            return "medium"
        return "low"

    def detect_time_series_anomaly(
        self,
        values: List[Tuple[str, float]],
        window_size: int = 10,
    ) -> List[Dict[str, Any]]:
        """Detect anomalies in a time series using rolling statistics."""
        if len(values) < window_size:
            return []

        anomalies = []
        for i in range(window_size, len(values)):
            window = [v[1] for v in values[i - window_size:i]]
            mean = sum(window) / window_size
            std = math.sqrt(sum((v - mean) ** 2 for v in window) / window_size)
            current_ts, current_val = values[i]

            if std > 0:
                z = abs((current_val - mean) / std)
                if z > 3.0:
                    anomalies.append({
                        "timestamp": current_ts,
                        "value": current_val,
                        "expected_mean": round(mean, 4),
                        "z_score": round(z, 3),
                        "severity": self._z_to_severity(z),
                    })

        return anomalies

    def generate_demo_anomalies(
        self,
        tenant_id: int,
        count: int = 20,
    ) -> List[Dict[str, Any]]:
        """Generate realistic demo anomalies."""
        anomaly_types = [
            "login_frequency_spike", "data_transfer_anomaly",
            "privilege_usage_spike", "failed_auth_burst",
            "unusual_process_execution", "network_scan_detected",
            "off_hours_admin_access", "bulk_file_access",
            "dns_query_spike", "outbound_connection_new_country",
        ]

        entities = [
            "user:jsmith", "user:mjohnson", "host:WKSTN-042",
            "host:SRV-DC01", "svc:svc_backup", "user:alee",
            "host:LAPTOP-CEO", "svc:svc_monitor",
        ]

        anomalies = []
        for i in range(count):
            severity = random.choice(["critical", "critical", "high", "high", "medium", "low"])
            anomalies.append({
                "id": f"anom_{i+1:04d}",
                "anomaly_type": random.choice(anomaly_types),
                "entity": random.choice(entities),
                "severity": severity,
                "score": round(random.uniform(60 if severity in ["critical", "high"] else 30, 100), 1),
                "description": f"Anomalous {random.choice(anomaly_types).replace('_', ' ')} detected",
                "current_value": round(random.uniform(10, 1000), 2),
                "baseline_value": round(random.uniform(1, 50), 2),
                "deviation_pct": round(random.uniform(150, 2000), 1),
                "z_score": round(random.uniform(3, 8), 2),
                "timestamp": (
                    datetime.utcnow() - timedelta(minutes=random.randint(1, 1440))
                ).isoformat(),
                "mitre_technique": random.choice(["T1059.001", "T1078", "T1055", "T1041", ""]),
                "tenant_id": tenant_id,
            })

        return sorted(anomalies, key=lambda x: x["score"], reverse=True)


anomaly_detector = AnomalyDetector()
