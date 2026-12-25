"""
MachineIQ Predictive Maintenance — Scikit-learn Model Pipeline
==============================================================
Trains and evaluates an explainable Random Forest failure-risk classifier
and Isolation Forest anomaly detector on historical machine readings.

IMPORTANT DISCLAIMER:
When executed on synthetic/simulated demonstration readings, the reported
evaluation metrics reflect ONLY how well the model fits the simulator's
synthetic distributions. They are NOT proof of real-world industrial
accuracy or field-validated Remaining Useful Life (RUL) performance.
"""

from __future__ import annotations

import json
import sys
from pathlib import Path
from datetime import datetime, timezone

try:
    import numpy as np
    from sklearn.ensemble import IsolationForest, RandomForestClassifier
    from sklearn.metrics import accuracy_score, f1_score, precision_score, recall_score, roc_auc_score
    from sklearn.model_selection import train_test_split
    SKLEARN_AVAILABLE = True
except ImportError:
    SKLEARN_AVAILABLE = False


FEATURES = [
    "temperature_c",
    "vibration_mm_s",
    "machine_load_pct",
    "operating_speed_rpm",
    "energy_kwh",
    "runtime_minutes",
]


def generate_synthetic_training_set(n_samples: int = 800, seed: int = 42):
    rng = np.random.default_rng(seed)
    X = []
    y = []
    for _ in range(n_samples):
        is_fault = rng.random() < 0.24
        if not is_fault:
            temp = rng.normal(58.0, 6.0)
            vib = rng.normal(2.4, 0.7)
            load = rng.normal(68.0, 12.0)
            rpm = rng.normal(3200.0, 450.0)
            energy = rng.normal(14.5, 3.2)
            runtime = rng.uniform(60, 480)
            y.append(0)
        else:
            fault_type = rng.choice(["overheat", "vibration", "overload"])
            if fault_type == "overheat":
                temp = rng.normal(84.0, 5.5)
                vib = rng.normal(4.1, 0.9)
                load = rng.normal(88.0, 8.0)
            elif fault_type == "vibration":
                temp = rng.normal(69.0, 5.0)
                vib = rng.normal(7.2, 1.1)
                load = rng.normal(76.0, 10.0)
            else:
                temp = rng.normal(76.0, 4.5)
                vib = rng.normal(5.3, 0.8)
                load = rng.normal(104.0, 6.0)
            rpm = rng.normal(3600.0, 600.0)
            energy = rng.normal(24.0, 4.5)
            runtime = rng.uniform(180, 480)
            y.append(1)

        X.append([
            max(20.0, temp),
            max(0.2, vib),
            max(5.0, min(130.0, load)),
            max(0.0, rpm),
            max(0.5, energy),
            runtime,
        ])
    return np.array(X), np.array(y)


def train_and_evaluate(seed: int = 42, input_json: str | None = None) -> dict:
    if not SKLEARN_AVAILABLE:
        return {
            "status": "dependency_missing",
            "message": "scikit-learn and numpy are not installed in this Python environment. Install via: pip install scikit-learn numpy",
            "disclaimer": "Rule-based explainable scoring remains active in the MachineIQ web runtime.",
        }

    data_source = "synthetic_demo_generator"
    if input_json and Path(input_json).exists():
        rows = json.loads(Path(input_json).read_text())
        if len(rows) >= 50:
            X = np.array([[r[f] for f in FEATURES] for r in rows], dtype=float)
            y = np.array([1 if r.get("health_score", 100) < 65 else 0 for r in rows], dtype=int)
            data_source = f"exported_readings:{Path(input_json).name}"
        else:
            X, y = generate_synthetic_training_set(seed=seed)
    else:
        X, y = generate_synthetic_training_set(seed=seed)

    X_train, X_test, y_train, y_test = train_test_split(
        X, y, test_size=0.25, random_state=seed, stratify=y
    )

    clf = RandomForestClassifier(
        n_estimators=120,
        max_depth=6,
        random_state=seed,
        class_weight="balanced",
    )
    clf.fit(X_train, y_train)
    y_pred = clf.predict(X_test)
    y_prob = clf.predict_proba(X_test)[:, 1]

    iso = IsolationForest(contamination=0.12, random_state=seed)
    iso.fit(X_train)
    anomaly_rate = float(np.mean(iso.predict(X_test) == -1))

    feature_importance = [
        {"feature": name, "importance": round(float(score), 4)}
        for name, score in sorted(
            zip(FEATURES, clf.feature_importances_), key=lambda item: item[1], reverse=True
        )
    ]

    result = {
        "model_name": "RandomForestClassifier + IsolationForest",
        "model_version": "sklearn-1.0-demo",
        "trained_at": datetime.now(timezone.utc).isoformat(),
        "data_source": data_source,
        "random_seed": seed,
        "sample_count": int(len(X)),
        "train_count": int(len(X_train)),
        "test_count": int(len(X_test)),
        "is_simulated_data": True,
        "metrics": {
            "accuracy": round(float(accuracy_score(y_test, y_pred)), 4),
            "precision": round(float(precision_score(y_test, y_pred, zero_division=0)), 4),
            "recall": round(float(recall_score(y_test, y_pred, zero_division=0)), 4),
            "f1_score": round(float(f1_score(y_test, y_pred, zero_division=0)), 4),
            "roc_auc": round(float(roc_auc_score(y_test, y_prob)), 4),
            "isolation_forest_anomaly_rate": round(anomaly_rate, 4),
        },
        "feature_importance": feature_importance,
        "disclaimer": (
            "IMPORTANT: These metrics are computed on SYNTHETIC/SIMULATED demonstration data. "
            "They validate the ML pipeline logic only and are NOT proof of real-world industrial "
            "predictive maintenance accuracy."
        ),
    }
    return result


if __name__ == "__main__":
    input_path = sys.argv[1] if len(sys.argv) > 1 else None
    report = train_and_evaluate(input_json=input_path)
    print(json.dumps(report, indent=2))
