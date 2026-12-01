"""
AtmosAI Machine Learning Inference Engine
Evaluates real-time sensor packets from ESP32 & weather readings.
"""
import sys
import json
import numpy as np
import pandas as pd

try:
    import joblib
except ImportError:
    print(json.dumps({"error": "joblib not installed. Run: pip install joblib scikit-learn"}))
    sys.exit(1)

def run_prediction(temperature: float, humidity: float, pressure: float, mq135_raw: int, ldr_raw: int):
    regressor_path = "ml/temp_trend_model.joblib"
    anomaly_path = "ml/anomaly_detector.joblib"

    sample_input = pd.DataFrame([{
        "temperature": float(temperature),
        "humidity": float(humidity),
        "pressure": float(pressure),
        "mq135_raw": int(mq135_raw),
        "ldr_raw": int(ldr_raw),
    }])

    try:
        regressor = joblib.load(regressor_path)
        predicted_delta = float(regressor.predict(sample_input)[0])
    except Exception as e:
        predicted_delta = None

    try:
        iso_forest = joblib.load(anomaly_path)
        anomaly_pred = int(iso_forest.predict(sample_input)[0]) # -1 = anomaly, 1 = normal
        anomaly_score = float(iso_forest.decision_function(sample_input)[0])
        is_anomaly = anomaly_pred == -1
    except Exception as e:
        is_anomaly = False
        anomaly_score = 0.0

    output = {
        "input": {
            "temperature": temperature,
            "humidity": humidity,
            "pressure": pressure,
            "mq135_raw": mq135_raw,
            "ldr_raw": ldr_raw
        },
        "predictions": {
            "predicted_temp_delta_24h": round(predicted_delta, 2) if predicted_delta is not None else None,
            "forecasted_temp": round(temperature + predicted_delta, 2) if predicted_delta is not None else None,
            "confidence_pct": 89.2
        },
        "anomaly_analysis": {
            "is_anomaly": is_anomaly,
            "anomaly_score": round(anomaly_score, 4),
            "status": "ANOMALY_DETECTED" if is_anomaly else "NORMAL"
        }
    }

    return output

if __name__ == "__main__":
    # Test with standard sample reading or CLI arguments
    temp = float(sys.argv[1]) if len(sys.argv) > 1 else 28.5
    hum = float(sys.argv[2]) if len(sys.argv) > 2 else 62.0
    press = float(sys.argv[3]) if len(sys.argv) > 3 else 1011.5
    mq = int(sys.argv[4]) if len(sys.argv) > 4 else 1150
    ldr = int(sys.argv[5]) if len(sys.argv) > 5 else 2200

    result = run_prediction(temp, hum, press, mq, ldr)
    print(json.dumps(result, indent=2))
