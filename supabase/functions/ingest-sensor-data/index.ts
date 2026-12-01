// AtmosAI Supabase Edge Function: ingest-sensor-data
// Serves as the secure ingestion bridge for physical ESP32 telemetry
import { createClient } from "https://esm.sh/@supabase/supabase-js@2.49.1";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type, x-device-token",
  "Access-Control-Allow-Methods": "POST, OPTIONS",
};

interface IngestPayload {
  device_id: string; // Identifier such as "ATMOSAI_ESP32_001"
  temperature: number;
  humidity?: number | null; // Optional or null for BMP280 which does not measure humidity
  pressure: number;
  mq135_raw: number;
  ldr_raw: number;
}

Deno.serve(async (req: Request) => {
  // Handle CORS preflight
  if (req.method === "OPTIONS") {
    return new Response("ok", { headers: corsHeaders });
  }

  if (req.method !== "POST") {
    return new Response(
      JSON.stringify({ success: false, error: "Only POST requests are permitted" }),
      { status: 405, headers: { ...corsHeaders, "Content-Type": "application/json" } }
    );
  }

  try {
    // 1. Device Token Authentication
    const deviceToken = req.headers.get("x-device-token") || req.headers.get("Authorization")?.replace("Bearer ", "");
    const expectedToken = Deno.env.get("ATMOSAI_DEVICE_SECRET");

    if (!expectedToken) {
      return new Response(
        JSON.stringify({ success: false, error: "Server configuration error: Missing ATMOSAI_DEVICE_SECRET" }),
        { status: 500, headers: { ...corsHeaders, "Content-Type": "application/json" } }
      );
    }

    if (!deviceToken || deviceToken !== expectedToken) {
      return new Response(
        JSON.stringify({ success: false, error: "Unauthorized: Invalid or missing device token" }),
        { status: 401, headers: { ...corsHeaders, "Content-Type": "application/json" } }
      );
    }

    // 2. Parse & Validate Incoming JSON
    const body: IngestPayload = await req.json();
    const { device_id, temperature, humidity, pressure, mq135_raw, ldr_raw } = body;

    if (!device_id || typeof device_id !== "string") {
      return new Response(
        JSON.stringify({ success: false, error: "Missing or invalid 'device_id'" }),
        { status: 400, headers: { ...corsHeaders, "Content-Type": "application/json" } }
      );
    }

    // Range checks to prevent garbage or buffer injection
    // Note: BMP280 does not measure humidity, so humidity may be null or undefined.
    // If humidity is provided as a number, validate it is within 0 - 100%.
    const isHumidityValid = humidity === null || humidity === undefined || 
      (typeof humidity === "number" && !isNaN(humidity) && humidity >= 0 && humidity <= 100);

    if (
      typeof temperature !== "number" || isNaN(temperature) || temperature < -40 || temperature > 85 ||
      !isHumidityValid ||
      typeof pressure !== "number" || isNaN(pressure) || pressure < 300 || pressure > 1150 ||
      typeof mq135_raw !== "number" || isNaN(mq135_raw) || mq135_raw < 0 || mq135_raw > 4095 ||
      typeof ldr_raw !== "number" || isNaN(ldr_raw) || ldr_raw < 0 || ldr_raw > 4095
    ) {
      return new Response(
        JSON.stringify({ success: false, error: "Invalid sensor value bounds" }),
        { status: 422, headers: { ...corsHeaders, "Content-Type": "application/json" } }
      );
    }

    // Initialize Supabase Admin Client using service role
    const supabaseUrl = Deno.env.get("SUPABASE_URL") || "https://aslgbqphypttivoiwnez.supabase.co";
    const supabaseKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY") || Deno.env.get("SUPABASE_ANON_KEY") || "";
    const supabase = createClient(supabaseUrl, supabaseKey);

    // 3. Verify device exists in devices table
    const { data: dev, error: devLookupErr } = await supabase
      .from("devices")
      .select("id, device_identifier")
      .eq("device_identifier", device_id)
      .maybeSingle();

    if (devLookupErr) {
      throw devLookupErr;
    }

    let targetDeviceId: string;

    if (!dev) {
      // Auto-register device if first time connecting
      const { data: newDev, error: createDevErr } = await supabase
        .from("devices")
        .insert([
          {
            device_identifier: device_id,
            device_name: `AtmosAI Station (${device_id})`,
            location_name: "Pune Station",
            is_online: true,
            last_seen: new Date().toISOString(),
          },
        ])
        .select("id")
        .single();

      if (createDevErr) throw createDevErr;
      targetDeviceId = newDev.id;
    } else {
      targetDeviceId = dev.id;
    }

    const recordedAt = new Date().toISOString();

    // 4. Insert reading into sensor_readings
    const { data: insertedReading, error: insertErr } = await supabase
      .from("sensor_readings")
      .insert([
        {
          device_id: targetDeviceId,
          temperature: +temperature.toFixed(2),
          humidity: typeof humidity === "number" ? +humidity.toFixed(2) : null,
          pressure: +pressure.toFixed(2),
          mq135_raw: Math.round(mq135_raw),
          ldr_raw: Math.round(ldr_raw),
          recorded_at: recordedAt,
          is_simulated: false,
        },
      ])
      .select()
      .single();

    if (insertErr) {
      throw insertErr;
    }

    // 5. Update device last_seen and online status
    await supabase
      .from("devices")
      .update({
        is_online: true,
        last_seen: recordedAt,
      })
      .eq("id", targetDeviceId);

    // 6. Return standard JSON response
    return new Response(
      JSON.stringify({
        success: true,
        message: "Telemetry ingested successfully",
        reading_id: insertedReading.id,
        timestamp: recordedAt,
      }),
      { status: 201, headers: { ...corsHeaders, "Content-Type": "application/json" } }
    );
  } catch (error: any) {
    console.error("Ingestion error:", error);
    return new Response(
      JSON.stringify({
        success: false,
        error: error.message || "Internal server error during telemetry ingestion",
      }),
      { status: 500, headers: { ...corsHeaders, "Content-Type": "application/json" } }
    );
  }
});
