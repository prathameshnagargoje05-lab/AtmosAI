"""
AtmosAI Machine Learning Training Suite
Trains:
1. RandomForestRegressor: Predicts 24-hour temperature delta based on microclimate variables
2. IsolationForest: Unsupervised physical anomaly detector on 5 sensor channels
"""
import os
import sys
import pandas as pd
import numpy as np

try:
    from sklearn.ensemble import RandomForestRegressor, IsolationForest
    from sklearn.model_selection import train_test_split
    from sklearn.metrics import mean_squared_error, r2_score
    import joblib
except ImportError:
    print("[ERROR] Required ML packages not installed. Run: pip install -r ml/requirements.txt")
    sys.exit(1)

from generate_dataset import generate_environmental_dataset

def train():
    data_file = "ml/training_data.csv"
    if not os.path.exists(data_file):
        print("[AtmosAI ML] Training dataset not found. Generating new dataset...")
        df = generate_environmental_dataset(output_path=data_file)
    else:
        df = pd.read_csv(data_file)

    feature_cols = ["temperature", "humidity", "pressure", "mq135_raw", "ldr_raw"]
    X = df[feature_cols]
    y = df["temp_delta_24h"]

    print(f"\n[AtmosAI ML] Training on {len(df)} samples across features: {feature_cols}")

    # Train / Test Split
    X_train, X_test, y_train, y_test = train_test_split(X, y, test_size=0.2, random_state=42)

    # 1. Temperature Trend Model (RandomForestRegressor)
    print("\n--- Training Model 1: 24h Temperature Delta Regressor ---")
    regressor = RandomForestRegressor(n_estimators=100, max_depth=10, random_state=42)
    regressor.fit(X_train, y_train)

    y_pred = regressor.predict(X_test)
    mse = mean_squared_error(y_test, y_pred)
    r2 = r2_score(y_test, y_pred)

    print(f"[Results] Mean Squared Error (MSE): {mse:.4f}")
    print(f"[Results] R-squared (R²): {r2:.4f}")

    print("\n[Feature Importances]:")
    for feat, imp in zip(feature_cols, regressor.feature_importances_):
        print(f"  - {feat:15s}: {imp * 100:.2f}%")

    # 2. Sensor Anomaly Detector (IsolationForest)
    print("\n--- Training Model 2: Sensor Anomaly Detector (IsolationForest) ---")
    iso_forest = IsolationForest(contamination=0.02, random_state=42)
    iso_forest.fit(X)

    anomalies = iso_forest.predict(X)
    n_anomalies = (anomalies == -1).sum()
    print(f"[Results] Flagged {n_anomalies} anomalous records out of {len(X)} ({n_anomalies/len(X)*100:.1f}%)")

    # Save artifacts
    joblib.dump(regressor, "ml/temp_trend_model.joblib")
    joblib.dump(iso_forest, "ml/anomaly_detector.joblib")
    print("\n[SUCCESS] Trained model artifacts serialized to ml/*.joblib")

if __name__ == "__main__":
    train()
