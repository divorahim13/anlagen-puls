import { z } from "zod";
import type {
  ArchitectureComparison,
  ArchitectureMode,
  PlantUnit,
  SamplingWindow,
  TelemetryPoint,
} from "./types";

export const INDUSTRIAL_PLANTS: readonly PlantUnit[] = [
  {
    id: "k-12",
    code: "ACT-K12",
    nameDe: "Drehrohrofen & Kalzinierung K-12",
    nameEn: "Rotary Kiln & Calciner K-12",
    location: "Bremen · Werk Nord",
    nominalThroughputTph: 142.5,
    nominalTempC: 865,
    maxTempLimitC: 888,
    nominalPressureBar: 4.15,
    legacyStackLabel: "Flask + Plotly Dash (Sync)",
  },
  {
    id: "h-04",
    code: "ACT-H04",
    nameDe: "Hydrometallurgie Reaktor H-04",
    nameEn: "Hydrometallurgy Reactor H-04",
    location: "Ingolstadt · Süd",
    nominalThroughputTph: 198.0,
    nominalTempC: 640,
    maxTempLimitC: 662,
    nominalPressureBar: 6.8,
    legacyStackLabel: "Python Jinja + Dash Callback",
  },
  {
    id: "m-07",
    code: "ACT-M07",
    nameDe: "SAG-Kugelmühle & Flotation M-07",
    nameEn: "SAG Ball Mill & Flotation M-07",
    location: "Freiberg · Sachsen",
    nominalThroughputTph: 88.4,
    nominalTempC: 118,
    maxTempLimitC: 132,
    nominalPressureBar: 3.4,
    legacyStackLabel: "WSGI Sync Chart Polling",
  },
];

export const AsyncJobInputSchema = z.object({
  plantId: z.string().min(2),
  window: z.enum(["5m", "15m", "1h"]),
  format: z.enum(["CSV", "JSON", "OPC-UA"]),
});

export function formatTimeShort(tsMs: number): string {
  const d = new Date(tsMs);
  const hh = String(d.getHours()).padStart(2, "0");
  const mm = String(d.getMinutes()).padStart(2, "0");
  const ss = String(d.getSeconds()).padStart(2, "0");
  return `${hh}:${mm}:${ss}`;
}

export function generateTelemetryTick(
  plant: PlantUnit,
  tickIndex: number,
  window: SamplingWindow,
  injectSpike = false,
  baseTimestampMs = Date.now(),
): TelemetryPoint {
  const stepFactor = window === "5m" ? 0.32 : window === "15m" ? 0.55 : 0.85;
  const angle = tickIndex * stepFactor;

  const throughputDelta = Math.sin(angle) * 6.8 + Math.cos(angle * 0.45) * 2.1;
  const tempDelta =
    Math.cos(angle * 0.7) * 14.5 + (injectSpike ? 34.0 : 0) + (tickIndex % 17 === 0 ? 11.2 : 0);
  const pressureDelta = Math.sin(angle * 1.15) * 0.26 + (injectSpike ? 0.45 : 0);

  const throughputTph = Number((plant.nominalThroughputTph + throughputDelta).toFixed(1));
  const kilnTempC = Number((plant.nominalTempC + tempDelta).toFixed(1));
  const pressureBar = Number((plant.nominalPressureBar + pressureDelta).toFixed(2));
  const recoveryPct = Number(
    Math.max(68, Math.min(97.5, 85.4 - Math.abs(tempDelta) * 0.14 + Math.sin(angle * 0.3) * 2.4)).toFixed(1),
  );

  const anomaly = kilnTempC > plant.maxTempLimitC || pressureBar > plant.nominalPressureBar + 0.38;

  return {
    timestampMs: baseTimestampMs,
    timeLabel: formatTimeShort(baseTimestampMs),
    throughputTph,
    kilnTempC,
    pressureBar,
    recoveryPct,
    anomaly,
  };
}

export function buildInitialSeries(
  plant: PlantUnit,
  window: SamplingWindow,
  count = 36,
  anchorMs = 1796950000000,
): TelemetryPoint[] {
  const intervalMs = window === "5m" ? 2000 : window === "15m" ? 5000 : 15000;
  return Array.from({ length: count }, (_, idx) =>
    generateTelemetryTick(plant, idx, window, false, anchorMs - (count - 1 - idx) * intervalMs),
  );
}

export function evaluateArchitectureMetrics(mode: ArchitectureMode): ArchitectureComparison {
  if (mode === "modern_ws_fastapi") {
    return {
      mode,
      frameLatencyMs: 16,
      cacheHitRatioPct: 94.2,
      payloadKb: 1.8,
      blockingUiMs: 0,
      concurrencyMode: "Next.js 15 App Router + FastAPI AsyncIO / WS",
    };
  }
  return {
    mode,
    frameLatencyMs: 2840,
    cacheHitRatioPct: 12.0,
    payloadKb: 428.5,
    blockingUiMs: 1120,
    concurrencyMode: "Flask WSGI + Plotly Dash Full-Figure Redraw",
  };
}

export function buildTelemetryCsv(
  plant: PlantUnit,
  series: readonly TelemetryPoint[],
): string {
  const header = "plant_code;timestamp_iso;throughput_tph;kiln_temp_c;pressure_bar;recovery_pct;anomaly";
  const rows = series.map(
    (p) =>
      `${plant.code};${new Date(p.timestampMs).toISOString()};${p.throughputTph.toFixed(1)};${p.kilnTempC.toFixed(1)};${p.pressureBar.toFixed(2)};${p.recoveryPct.toFixed(1)};${p.anomaly}`,
  );
  return [header, ...rows].join("\n");
}
