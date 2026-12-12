import { describe, expect, it } from "vitest";
import {
  INDUSTRIAL_PLANTS,
  buildInitialSeries,
  buildTelemetryCsv,
  evaluateArchitectureMetrics,
  generateTelemetryTick,
} from "../telemetryEngine";

describe("AnlagenPuls Telemetry & Migration Domain", () => {
  it("detects thermal spike anomaly cleanly when maxTempLimitC is exceeded", () => {
    const plant = INDUSTRIAL_PLANTS[0]!;
    const normal = generateTelemetryTick(plant, 1, "5m", false, 1796950000000);
    const spiked = generateTelemetryTick(plant, 1, "5m", true, 1796950002000);

    expect(normal.anomaly).toBe(false);
    expect(spiked.kilnTempC).toBeGreaterThan(plant.maxTempLimitC);
    expect(spiked.anomaly).toBe(true);
  });

  it("quantifies latency and payload reduction from Flask/Plotly Dash to Next.js + FastAPI", () => {
    const legacy = evaluateArchitectureMetrics("legacy_flask_dash");
    const modern = evaluateArchitectureMetrics("modern_ws_fastapi");

    expect(legacy.frameLatencyMs).toBeGreaterThan(2000);
    expect(modern.frameLatencyMs).toBeLessThan(30);
    expect(modern.payloadKb).toBeLessThan(5);
    expect(modern.cacheHitRatioPct).toBeGreaterThan(90);
  });

  it("exports German semicolon-delimited telemetry CSV matching industrial plant code", () => {
    const plant = INDUSTRIAL_PLANTS[0]!;
    const series = buildInitialSeries(plant, "15m", 4, 1796950000000);
    const csv = buildTelemetryCsv(plant, series);

    expect(csv.split("\n")).toHaveLength(5);
    expect(csv).toContain("ACT-K12;");
  });
});
