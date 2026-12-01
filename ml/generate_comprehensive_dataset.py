"""
AtmosAI Comprehensive Environmental & Meteorological Dataset Generator
Simulates 2,400 hours (100 days) of paired microclimate IoT sensor telemetry
and regional Open-Meteo weather features, including rainfall events and anomalous shifts.
"""
import numpy as np
import pandas as pd
import os

def generate_dataset(samples: int = 2400, output_path: str = "ml/environmental_training_dataset.csv"):
    np.random.seed(42)
    
    timestamps = pd.date_range(end=pd.Timestamp.now(), periods=samples, freq="h")
    hours = timestamps.hour.values
    day_of_year = timestamps.dayofyear.values

    # Seasonal & Diurnal Solar Insolation
    seasonal_temp = 22.0 + 6.0 * np.sin((day_of_year - 80) * (2 * np.pi / 365))
    diurnal_temp = seasonal_temp + 6.5 * np.sin((hours - 8) * (2 * np.pi / 24)) + np.random.normal(0, 0.8, samples)
    
    # Humidity has strong inverse correlation with temperature
    diurnal_humidity = np.clip(
        70.0 - 28.0 * np.sin((hours - 8) * (2 * np.pi / 24)) - (diurnal_temp - 25.0) * 1.5 + np.random.normal(0, 2.5, samples),
        15.0, 98.0
    )
    
    # Barometric pressure (semi-diurnal atmospheric tide)
    barometric_pressure = np.round(1012.0 + 2.2 * np.cos((hours - 10) * (4 * np.pi / 24)) + np.random.normal(0, 0.6, samples), 1)

    # Wind speed (higher in late afternoon)
    wind_speed = np.clip(8.0 + 6.0 * np.sin((hours - 12) * (2 * np.pi / 24)) + np.random.normal(0, 2.0, samples), 0.5, 38.0)
    
    # Cloud cover (correlated with high humidity and pressure drop)
    cloud_cover = np.clip(
        (diurnal_humidity - 40.0) * 1.4 + (1014.0 - barometric_pressure) * 8.0 + np.random.normal(0, 10.0, samples),
        0.0, 100.0
    )
    
    # Solar LDR (0 at night, up to 3600 ADC at midday, attenuated by clouds)
    sun_intensity = np.maximum(0, np.sin((hours - 6) * (np.pi / 12)))
    cloud_attenuation = 1.0 - (cloud_cover / 100.0) * 0.65
    ldr_raw = np.clip(
        (sun_intensity * 3400.0 * cloud_attenuation + np.random.normal(150, 60, samples)),
        40, 4095
    ).astype(int)

    # MQ-135 Gas Sensor baseline (normal air ~ 800 - 1300 ADC, humidity dependent resistance drift)
    mq135_raw = np.clip(
        (850 + diurnal_humidity * 2.8 + np.random.normal(0, 60, samples)),
        300, 3900
    ).astype(int)

    # Rainfall Occurrence Target (Binary classification: Rain occurs when humidity is very high and pressure is falling)
    rain_probability_raw = (
        (diurnal_humidity > 78).astype(float) * 0.45 +
        (cloud_cover > 70).astype(float) * 0.35 +
        (barometric_pressure < 1010.5).astype(float) * 0.25 +
        np.random.normal(0, 0.08, samples)
    )
    rain_target = (rain_probability_raw > 0.65).astype(int)
    precipitation_mm = np.where(rain_target == 1, np.round(np.random.exponential(3.5, samples), 1), 0.0)

    # 24-hour Ahead Targets
    temp_24h_ahead = np.roll(diurnal_temp, -24)
    humidity_24h_ahead = np.roll(diurnal_humidity, -24)
    pressure_24h_ahead = np.roll(barometric_pressure, -24)
    rain_24h_ahead = np.roll(rain_target, -24)

    # Inject 2.5% Realistic Sensor Anomalies
    anomaly_indices = np.random.choice(samples - 30, size=int(samples * 0.025), replace=False)
    for idx in anomaly_indices:
        r = np.random.rand()
        if r < 0.25:
            # Extreme sudden temperature spike (e.g. direct heater / sunlight focus)
            diurnal_temp[idx] = np.random.uniform(43.0, 51.0)
        elif r < 0.50:
            # Sudden humidity drop/saturation (e.g. sensor short / wetting)
            diurnal_humidity[idx] = np.random.choice([4.0, 99.8])
        elif r < 0.75:
            # High MQ-135 spike (e.g. smoke or aerosol burst)
            mq135_raw[idx] = np.random.randint(2900, 4050)
        else:
            # LDR disconnection / short
            ldr_raw[idx] = np.random.choice([5, 4090])

    df = pd.DataFrame({
        "timestamp": timestamps,
        "temperature": np.round(diurnal_temp, 2),
        "humidity": np.round(diurnal_humidity, 2),
        "pressure": np.round(barometric_pressure, 2),
        "wind_speed": np.round(wind_speed, 2),
        "cloud_cover": np.round(cloud_cover, 1),
        "precipitation_mm": precipitation_mm,
        "mq135_raw": mq135_raw,
        "ldr_raw": ldr_raw,
        "target_temp_24h": np.round(temp_24h_ahead, 2),
        "target_humidity_24h": np.round(humidity_24h_ahead, 2),
        "target_pressure_24h": np.round(pressure_24h_ahead, 2),
        "target_rain_24h": rain_24h_ahead,
    })

    # Drop end boundary where rolling wrapped around
    df = df.iloc[:-24]

    os.makedirs(os.path.dirname(output_path), exist_ok=True)
    df.to_csv(output_path, index=False)
    print(f"[AtmosAI ML] Generated {len(df)} environmental observations to {output_path}")
    return df

if __name__ == "__main__":
    generate_dataset()
