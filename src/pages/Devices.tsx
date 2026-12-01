import React, { useState } from 'react';
import { motion } from 'framer-motion';
import { 
  Cpu, 
  Radio, 
  CheckCircle2, 
  Send, 
  Copy, 
  Check, 
  Terminal, 
  Shield, 
  Activity, 
  Wifi, 
  Waves,
  Zap,
  Layers,
  ArrowUpRight
} from 'lucide-react';
import { useApp } from '../contexts/AppContext';
import { SourceBadge } from '../components/ui/SourceBadge';
import { supabase } from '../services/supabase';

export const Devices: React.FC = () => {
  const { selectedDevice, deviceStatus, isDemoMode, latestReading } = useApp();
  const [copiedPayload, setCopiedPayload] = useState(false);
  const [pingSending, setPingSending] = useState(false);
  const [pingSuccess, setPingSuccess] = useState<string | null>(null);

  const samplePayload = {
    device_id: selectedDevice?.device_identifier || 'ATMOSAI_ESP32_001',
    temperature: 29.5,
    humidity: null, // Bosch BMP280 does not measure humidity (sent as null)
    pressure: 1008.4,
    mq135_raw: 1250,
    ldr_raw: 1800,
  };

  const handleCopy = () => {
    navigator.clipboard.writeText(JSON.stringify(samplePayload, null, 2));
    setCopiedPayload(true);
    setTimeout(() => setCopiedPayload(false), 2000);
  };

  const handleSimulateESP32POST = async () => {
    try {
      setPingSending(true);
      setPingSuccess(null);

      const targetDevId = selectedDevice?.id;
      if (!targetDevId) throw new Error('No device registered');

      const now = new Date().toISOString();

      // Ingest explicitly labeled as a SIMULATED test packet
      const { error: readingErr } = await supabase.from('sensor_readings').insert([
        {
          device_id: targetDevId,
          temperature: +(25.0 + (Math.random() - 0.5) * 4).toFixed(1),
          humidity: null, // Bosch BMP280 does not measure humidity
          pressure: +(1012.0 + (Math.random() - 0.5) * 3).toFixed(1),
          mq135_raw: Math.round(950 + Math.random() * 200),
          ldr_raw: Math.round(2100 + Math.random() * 400),
          recorded_at: now,
          is_simulated: true, // Strictly tagged as SIMULATED
        },
      ]);

      if (readingErr) throw readingErr;

      // CRITICAL ARCHITECTURE RULE:
      // Do NOT update devices.last_seen or devices.is_online!
      // Simulated packets must NEVER falsely establish physical hardware connectivity.

      setPingSuccess('Simulated packet ingested! Tagged as SIMULATED (physical device connectivity remains strictly based on genuine hardware heartbeat).');
    } catch (err: any) {
      console.error('Ping failed:', err);
      setPingSuccess(`Error: ${err.message || 'Telemetry send failed'}`);
    } finally {
      setPingSending(false);
    }
  };

  // Physical connectivity is strictly based on genuine hardware packets arriving within 60s
  const isOnline = deviceStatus === 'ONLINE';
  const isSimulated = Boolean(isDemoMode || latestReading?.is_simulated || latestReading?.is_demo);

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-2 border-b border-white/10 dark:border-white/10 border-slate-200">
        <div>
          <div className="flex items-center gap-2">
            <h1 className="text-2xl sm:text-3xl font-black tracking-tight text-slate-900 dark:text-white">
              ESP32 IoT Telemetry Station
            </h1>
            <SourceBadge source={isOnline ? 'ESP32' : isSimulated ? 'SIMULATED' : 'ESP32'} isLive={isOnline} />
          </div>
          <p className="text-xs text-slate-400 mt-1">
            Real-time physical hardware connection, Supabase Edge Ingestion & Antenna Signal Monitor
          </p>
        </div>

        <button
          onClick={handleSimulateESP32POST}
          disabled={pingSending}
          className="flex items-center gap-2 px-5 py-2.5 rounded-2xl text-xs font-bold bg-amber-500 hover:bg-amber-400 text-slate-950 shadow-lg shadow-amber-500/25 transition-all self-start sm:self-auto"
        >
          <Send className={`w-3.5 h-3.5 ${pingSending ? 'animate-bounce' : ''}`} />
          <span>{pingSending ? 'Injecting Simulated Packet...' : 'Simulate ESP32 Ingest Ping (Test)'}</span>
        </button>
      </div>

      {pingSuccess && (
        <div className="glass-card rounded-2xl p-4 border-amber-500/30 text-amber-300 text-xs flex items-center gap-2">
          <CheckCircle2 className="w-4 h-4 text-amber-400 shrink-0" />
          <span>{pingSuccess}</span>
        </div>
      )}

      {/* Futuristic Animated ESP32 Hardware Visualizer */}
      <div className="glass-card rounded-3xl p-6 relative overflow-hidden">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-center">
          {/* Animated ESP32-WROOM-32 PCB Visual */}
          <div className="lg:col-span-5 flex justify-center">
            <div className="relative w-64 h-80 rounded-2xl bg-gradient-to-b from-slate-900 to-black border-2 border-slate-700/80 p-4 shadow-2xl flex flex-col justify-between select-none">
              {/* Antenna PCB Trace at Top with Radio Signal Waves */}
              <div className="relative h-14 rounded-lg bg-yellow-600/30 border border-yellow-500/40 flex items-center justify-center overflow-hidden">
                <div className="absolute inset-0 flex items-center justify-around opacity-40">
                  <div className="w-1 h-8 bg-yellow-400" />
                  <div className="w-1 h-8 bg-yellow-400" />
                  <div className="w-1 h-8 bg-yellow-400" />
                  <div className="w-1 h-8 bg-yellow-400" />
                </div>
                {/* Radio waves (strictly displayed only when physical hardware is live) */}
                {isOnline ? (
                  <div className="relative flex items-center justify-center">
                    <span className="animate-ping absolute w-10 h-10 rounded-full bg-emerald-400/40" />
                    <Wifi className="w-6 h-6 text-emerald-400 z-10 animate-pulse" />
                  </div>
                ) : (
                  <div className="relative flex items-center justify-center opacity-40">
                    <Wifi className="w-6 h-6 text-slate-500" />
                  </div>
                )}
              </div>

              {/* Metal Shield Canister (ESP32-WROOM-32) */}
              <div className="my-2 p-4 rounded-xl bg-gradient-to-tr from-slate-800 to-slate-700 border border-slate-500/50 shadow-inner flex flex-col items-center justify-center text-center">
                <Cpu className={`w-8 h-8 mb-1 transition-colors ${isOnline ? 'text-emerald-400' : 'text-slate-500'}`} />
                <span className="text-xs font-black tracking-widest text-white uppercase">
                  ESP32-WROOM-32
                </span>
                <span className="text-[10px] font-mono text-slate-400">
                  MAC: 24:6F:28:B1:0C:44
                </span>
                <div className="mt-2 flex items-center gap-1.5">
                  <span className={`w-2 h-2 rounded-full ${isOnline ? 'bg-emerald-400 animate-pulse' : 'bg-rose-500'}`} />
                  <span className={`text-[10px] font-bold ${isOnline ? 'text-emerald-400' : 'text-rose-400'}`}>
                    {deviceStatus}
                  </span>
                  {isSimulated && (
                    <span className="text-[9px] font-bold text-amber-400 uppercase tracking-wider ml-1">
                      (SIMULATED)
                    </span>
                  )}
                </div>
              </div>

              {/* Bottom Pin Header Pins */}
              <div className="flex justify-between items-center px-2 pt-2 border-t border-slate-800 text-[9px] font-mono text-slate-400">
                <span>3V3</span>
                <span>GND</span>
                <span>D21</span>
                <span>D22</span>
                <span>D34</span>
                <span>D35</span>
              </div>
            </div>
          </div>

          {/* Connection Telemetry & Heartbeat Details */}
          <div className="lg:col-span-7 space-y-4">
            <div className="flex items-center justify-between">
              <div>
                <span className="text-[10px] font-bold uppercase tracking-wider text-slate-400">Station Identity</span>
                <h3 className="text-xl font-black text-slate-900 dark:text-white">
                  {selectedDevice?.device_name || 'AtmosAI Core Station - Pune'}
                </h3>
                <span className="text-xs font-mono text-sky-400">
                  ID: {selectedDevice?.device_identifier || 'ATMOSAI_ESP32_001'}
                </span>
              </div>

              <div className={`px-3 py-1 rounded-full text-xs font-black tracking-wider uppercase border ${
                isOnline
                  ? 'bg-emerald-500/15 text-emerald-400 border-emerald-500/30'
                  : 'bg-rose-500/15 text-rose-400 border-rose-500/30'
              }`}>
                ● {deviceStatus}
              </div>
            </div>

            {/* Heartbeat Waveform Oscilloscope (flatlines when offline, no fake animation) */}
            <div className="p-4 rounded-2xl bg-slate-950/80 border border-white/5 space-y-2">
              <div className="flex items-center justify-between text-xs">
                <span className="text-slate-400 flex items-center gap-1.5 font-bold">
                  <Activity className={`w-3.5 h-3.5 ${isOnline ? 'text-emerald-400' : 'text-slate-500'}`} /> 
                  Realtime Heartbeat Stream
                </span>
                <span className={`font-mono font-bold text-[11px] ${isOnline ? 'text-emerald-400' : 'text-slate-500'}`}>
                  {isOnline ? '10s Cadence (Physical Hardware Active)' : 'Stream Idle (Physical ESP32 Disconnected)'}
                </span>
              </div>

              <div className="h-10 w-full flex items-center justify-between gap-1 overflow-hidden">
                {Array.from({ length: 32 }).map((_, i) => (
                  <div
                    key={i}
                    style={{
                      height: isOnline ? `${20 + Math.sin((i + Date.now() / 300)) * 18 + Math.random() * 8}px` : '4px',
                    }}
                    className={`w-1 rounded-full transition-all duration-300 ${
                      isOnline ? 'bg-emerald-400' : 'bg-slate-700'
                    }`}
                  />
                ))}
              </div>
            </div>

            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 text-xs">
              <div className="p-3 rounded-2xl bg-white/5 border border-white/5">
                <span className="text-slate-400 block text-[10px] uppercase font-bold">Heartbeat Window</span>
                <span className="font-bold text-white text-sm">60 Seconds</span>
              </div>
              <div className="p-3 rounded-2xl bg-white/5 border border-white/5">
                <span className="text-slate-400 block text-[10px] uppercase font-bold">Last Hardware Ping</span>
                <span className="font-bold text-white text-xs font-mono block">
                  {selectedDevice?.last_seen ? new Date(selectedDevice.last_seen).toLocaleTimeString() : 'Never'}
                </span>
                <span className={`text-[10px] font-bold ${isOnline ? 'text-emerald-400' : 'text-rose-400'}`}>
                  {isOnline ? 'Within 60s active' : 'Expired (> 60s)'}
                </span>
              </div>
              <div className="p-3 rounded-2xl bg-white/5 border border-white/5">
                <span className="text-slate-400 block text-[10px] uppercase font-bold">Telemetry Stream</span>
                <span className={`font-bold text-xs block ${isSimulated ? 'text-amber-400' : isOnline ? 'text-emerald-400' : 'text-slate-400'}`}>
                  {isSimulated ? 'Simulated Stream' : isOnline ? 'Live Physical' : 'Historical Cached'}
                </span>
              </div>
              <div className="p-3 rounded-2xl bg-white/5 border border-white/5">
                <span className="text-slate-400 block text-[10px] uppercase font-bold">Security Transport</span>
                <span className="font-bold text-emerald-400 text-xs block">TLS HTTPS 443</span>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Sensor Pinout Reference Table */}
      <div className="glass-card rounded-3xl p-6 space-y-4">
        <h3 className="text-base font-bold text-slate-900 dark:text-white flex items-center gap-2">
          <Layers className="w-4 h-4 text-sky-400" /> Physical Sensor Interface & Voltage Specifications
        </h3>

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 text-xs">
          <div className="p-4 rounded-2xl bg-white/5 border border-white/5 space-y-1">
            <span className="text-[10px] font-bold uppercase tracking-wider text-emerald-400">BMP280 Probe</span>
            <div className="font-bold text-white text-sm">Temperature & Barometric Pressure</div>
            <p className="text-slate-400 text-[11px] leading-relaxed">
              I2C bus (GPIO 21 SDA, GPIO 22 SCL). Powered via 3.3V rail. Chip ID 0x58 (0x76 primary, 0x77 fallback). Note: BMP280 does not have a humidity sensor; relative humidity is N/A.
            </p>
          </div>

          <div className="p-4 rounded-2xl bg-white/5 border border-white/5 space-y-1">
            <span className="text-[10px] font-bold uppercase tracking-wider text-amber-400">MQ-135 Air Quality Sensor: Experimental</span>
            <div className="font-bold text-white text-sm">12-Bit Analog ADC (0 - 4095) & Rs/R0 Physics</div>
            <p className="text-slate-400 text-[11px] leading-relaxed">
              Analog pin GPIO 34 via 10k/20k voltage divider. SnO2 semiconductor sensor with 10kΩ load resistor. Experimental physics model; not official AQI.
            </p>
          </div>

          <div className="p-4 rounded-2xl bg-white/5 border border-white/5 space-y-1">
            <span className="text-[10px] font-bold uppercase tracking-wider text-purple-400">LDR Photocell</span>
            <div className="font-bold text-white text-sm">Ambient Solar Photonic Flux</div>
            <p className="text-slate-400 text-[11px] leading-relaxed">
              Analog pin GPIO 35. Cadmium sulfide photoresistor configured with 10kΩ pull-down divider.
            </p>
          </div>
        </div>
      </div>

      {/* Supabase Edge Function API Endpoint & Copyable Payload */}
      <div className="glass-card rounded-3xl p-6 space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div>
            <h3 className="text-base font-bold text-slate-900 dark:text-white flex items-center gap-2">
              <Terminal className="w-4 h-4 text-sky-400" /> Supabase Ingest Endpoint Specification
            </h3>
            <span className="text-xs text-slate-400 font-mono">
              POST https://aslgbqphypttivoiwnez.supabase.co/functions/v1/ingest-sensor-data
            </span>
          </div>

          <button
            onClick={handleCopy}
            className="flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-bold bg-slate-800 hover:bg-slate-700 text-slate-200 transition-colors self-start sm:self-auto"
          >
            {copiedPayload ? <Check className="w-3.5 h-3.5 text-emerald-400" /> : <Copy className="w-3.5 h-3.5" />}
            <span>{copiedPayload ? 'Copied' : 'Copy JSON'}</span>
          </button>
        </div>

        <pre className="p-4 rounded-2xl bg-black/60 text-sky-400 font-mono text-xs overflow-x-auto leading-relaxed border border-white/5 scrollbar-thin">
{`// HTTP Headers:
//   Content-Type: application/json
//   x-device-token: YOUR_DEVICE_SECRET

${JSON.stringify(samplePayload, null, 2)}`}
        </pre>
      </div>
    </div>
  );
};
