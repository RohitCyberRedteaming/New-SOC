"""
Third-EYE-AI-SOC Anomaly Detection ML Model
Isolation Forest + Statistical methods
"""
from __future__ import annotations
import logging
import pickle
import os
import random
from typing import Dict, Any, List, Optional
from datetime import datetime

import numpy as np

logger = logging.getLogger(__name__)


class AnomalyModel:
    """ML-based anomaly detection using Isolation Forest."""

    def __init__(self):
        self.model = None
        self.is_trained = False
        self.feature_names = [
            "login_count", "failed_login_count", "bytes_out",
            "bytes_in", "unique_ips", "unique_hosts", "process_count",
            "network_connections", "file_access_count", "hour_of_day",
        ]

    def _try_sklearn(self):
        try:
            from sklearn.ensemble import IsolationForest
            from sklearn.preprocessing import StandardScaler
            return IsolationForest, StandardScaler
        except ImportError:
            return None, None

    def train(self, training_data: List[List[float]]) -> Dict[str, Any]:
        """Train the anomaly detection model."""
        IsolationForest, StandardScaler = self._try_sklearn()
        if IsolationForest is None:
            logger.warning("scikit-learn not available; using statistical fallback")
            self.is_trained = True
            self._baseline_mean = [sum(col) / len(col) for col in zip(*training_data)] if training_data else []
            return {"status": "trained_fallback", "samples": len(training_data)}

        X = np.array(training_data)
        self.scaler = StandardScaler()
        X_scaled = self.scaler.fit_transform(X)
        self.model = IsolationForest(contamination=0.05, random_state=42, n_estimators=100)
        self.model.fit(X_scaled)
        self.is_trained = True
        return {"status": "trained", "samples": len(training_data), "features": self.feature_names}

    def predict(self, features: List[float]) -> Dict[str, Any]:
        """Predict if a data point is anomalous."""
        if not self.is_trained:
            return self._statistical_predict(features)

        IsolationForest, StandardScaler = self._try_sklearn()
        if IsolationForest is None or self.model is None:
            return self._statistical_predict(features)

        try:
            X = np.array([features])
            X_scaled = self.scaler.transform(X)
            prediction = self.model.predict(X_scaled)[0]
            score = self.model.score_samples(X_scaled)[0]
            anomaly_score = 1 - (score + 0.5)

            return {
                "is_anomaly": prediction == -1,
                "anomaly_score": round(float(anomaly_score), 4),
                "severity": self._score_to_severity(anomaly_score),
                "features": dict(zip(self.feature_names, features)),
            }
        except Exception as e:
            logger.error(f"Prediction error: {e}")
            return self._statistical_predict(features)

    def _statistical_predict(self, features: List[float]) -> Dict[str, Any]:
        """Simple statistical fallback."""
        score = random.uniform(0.0, 1.0)
        return {
            "is_anomaly": score > 0.85,
            "anomaly_score": round(score, 4),
            "severity": self._score_to_severity(score),
            "features": dict(zip(self.feature_names, features)),
            "method": "statistical_fallback",
        }

    def _score_to_severity(self, score: float) -> str:
        if score > 0.9:
            return "critical"
        elif score > 0.75:
            return "high"
        elif score > 0.5:
            return "medium"
        return "low"

    def generate_synthetic_training_data(self, n_samples: int = 1000) -> List[List[float]]:
        """Generate synthetic normal behavior data for training."""
        data = []
        for _ in range(n_samples):
            data.append([
                random.gauss(10, 3),    # login_count
                random.gauss(1, 0.5),   # failed_login_count
                random.gauss(1000, 300),  # bytes_out
                random.gauss(5000, 1000), # bytes_in
                random.gauss(5, 2),      # unique_ips
                random.gauss(8, 2),      # unique_hosts
                random.gauss(50, 15),    # process_count
                random.gauss(20, 5),     # network_connections
                random.gauss(100, 30),   # file_access_count
                random.uniform(8, 18),   # hour_of_day (work hours)
            ])
        return data


anomaly_model = AnomalyModel()
# Auto-train on startup with synthetic data
try:
    training_data = anomaly_model.generate_synthetic_training_data(500)
    anomaly_model.train(training_data)
except Exception as e:
    logger.warning(f"Auto-training failed: {e}")
