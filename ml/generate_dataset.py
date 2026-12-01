"""
AtmosAI Synthetic Dataset Generator
Simulates realistic time-series environmental telemetry and Open-Meteo atmospheric variables
for training Scikit-Learn regression and anomaly detection models.
"""
import numpy as np
import pandas as pd
import os

def generate_environmental_dataset(samples: int = 1200, output_path: str = "ml/training_data.csv"):
    np.random.seed(42)
    
    # Generate continuous timeline
    timestamps = pd.date_range(end=pd.Timestamp.now(), periods=samples, freq="h")
    hours = timestamps.hour.values
    
    # Diurnal cycle modeling
    diurnal_temp = 25.0 + 7.0 * np.sin((hours - 8) * (2 * np.pi / 24)) + np.random.normal(0, 1.2, samples)
    diurnal_humidity = np.clip(60.0 - 25.0 * np.sin((hours - 8) * (2 * np.pi / 24)) + np.random.normal(0, 3.5, samples), 15, 98)
    barometric_pressure = 1012.0 + 2.5 * np.cos((hours - 14) * (2 * np.pi / 24)) + np.random.normal(0, 1.0, samples)
    
    # LDR optical flux (high in daytime 06:00 - 18:00, low at night)
    sun_intensity = np.maximum(0, np.sin((hours - 6) * (np.pi / 12)))
    ldr_raw = np.clip((sun_intensity * 3200 + np.random.normal(200, 150, samples)), 50, 4095).astype(int)
    
    # MQ-135 Gas Sensor baseline (normal urban air ~ 700 - 1400 ADC)
    mq135_raw = np.clip((850 + diurnal_humidity * 2.5 + np.random.normal(0, 80, samples)), 200, 4000).astype(int)
    
    # Ground-truth 24h temperature delta target
    temp_delta_24h = np.roll(diurnal_temp, -24) - diurnal_temp
    
    # Inject 1.5% anomalies (e.g. sensor disconnect, extreme sudden smoke burst, sensor drift)
    anomaly_indices = np.random.choice(samples, size=int(samples * 0.015), replace=False)
    for idx in anomaly_indices:
        if np.random.rand() > 0.5:
            mq135_raw[idx] = np.random.randint(2800, 4050) # Smoke / exhaust spike
        else:
            diurnal_temp[idx] = np.random.uniform(42.0, 49.0) # Thermal anomaly

    df = pd.DataFrame({
        "timestamp": timestamps,
        "temperature": np.round(diurnal_temp, 2),
        "humidity": np.round(diurnal_humidity, 2),
        "pressure": np.round(barometric_pressure, 2),
        "mq135_raw": mq135_raw,
        "ldr_raw": ldr_raw,
        "temp_delta_24h": np.round(temp_delta_24h, 2)
    })
    
    os.makedirs(os.path.dirname(output_path), exist_ok=True)
    df.to_csv(output_path, index=False)
    print(f"[AtmosAI ML] Generated {len(df)} sample rows to {output_path}")
    return df

if __name__ == "__main__":
    generate_environmental_dataset()
