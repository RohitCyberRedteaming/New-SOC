"""
Third-EYE-AI-SOC Behavioral Analysis Model
"""
from __future__ import annotations
import logging
import math
import random
from typing import Dict, Any, List, Tuple
from datetime import datetime, timedelta

logger = logging.getLogger(__name__)


class BehaviorModel:
    """User and entity behavioral baseline and deviation analysis."""

    def build_baseline(self, historical_events: List[Dict[str, Any]]) -> Dict[str, Any]:
        if not historical_events:
            return {}

        login_hours = [datetime.fromisoformat(e["timestamp"]).hour
                       for e in historical_events if "timestamp" in e]
        login_days = [datetime.fromisoformat(e["timestamp"]).weekday()
                      for e in historical_events if "timestamp" in e]

        baseline = {
            "avg_daily_events": len(historical_events) / max(1, 30),
            "typical_hours": self._get_distribution(login_hours, 24),
            "typical_days": self._get_distribution(login_days, 7),
            "event_count": len(historical_events),
            "built_at": datetime.utcnow().isoformat(),
        }
        return baseline

    def _get_distribution(self, values: List[int], buckets: int) -> List[float]:
        counts = [0] * buckets
        for v in values:
            if 0 <= v < buckets:
                counts[v] += 1
        total = sum(counts) or 1
        return [round(c / total, 4) for c in counts]

    def detect_deviations(
        self,
        current_events: List[Dict[str, Any]],
        baseline: Dict[str, Any],
    ) -> List[Dict[str, Any]]:
        deviations = []
        if not baseline:
            return deviations

        current_count = len(current_events)
        expected = baseline.get("avg_daily_events", 10)

        if expected > 0:
            ratio = current_count / expected
            if ratio > 3.0:
                deviations.append({
                    "type": "event_volume_spike",
                    "description": f"Event volume {ratio:.1f}x above baseline",
                    "severity": "high" if ratio > 5 else "medium",
                    "current": current_count,
                    "expected": round(expected, 1),
                })

        current_hours = [
            datetime.fromisoformat(e["timestamp"]).hour
            for e in current_events if "timestamp" in e
        ]
        if current_hours:
            typical_hours = baseline.get("typical_hours", [])
            off_hours = sum(1 for h in current_hours if typical_hours and typical_hours[h] < 0.02)
            if off_hours > len(current_hours) * 0.5:
                deviations.append({
                    "type": "off_hours_activity",
                    "description": f"{off_hours}/{len(current_hours)} events outside normal hours",
                    "severity": "medium",
                })

        return deviations

    def generate_demo_behavior_data(self, entity: str, days: int = 30) -> Dict[str, Any]:
        events = []
        base_time = datetime.utcnow() - timedelta(days=days)
        for d in range(days):
            n_events = random.randint(5, 30)
            for _ in range(n_events):
                hour = random.choice(list(range(8, 18)) * 5 + list(range(0, 8)) + list(range(18, 24)))
                events.append({
                    "timestamp": (base_time + timedelta(days=d, hours=hour, minutes=random.randint(0, 59))).isoformat(),
                    "type": random.choice(["login", "file_access", "network", "process"]),
                    "severity": random.choice(["info"] * 8 + ["low"] * 3 + ["medium"] + ["high"]),
                })

        baseline = self.build_baseline(events)
        recent = events[-50:]
        deviations = self.detect_deviations(recent, baseline)

        return {
            "entity": entity,
            "baseline": baseline,
            "recent_deviations": deviations,
            "total_events_30d": len(events),
            "generated_at": datetime.utcnow().isoformat(),
        }


behavior_model = BehaviorModel()
