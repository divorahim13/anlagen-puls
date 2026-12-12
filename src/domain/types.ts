export type Locale = "de" | "en";

export type ArchitectureMode = "modern_ws_fastapi" | "legacy_flask_dash";

export type SamplingWindow = "5m" | "15m" | "1h";

export type CacheStatus = "HIT" | "MISS" | "BYPASS";

export interface PlantUnit {
  readonly id: string;
  readonly code: string;
  readonly nameDe: string;
  readonly nameEn: string;
  readonly location: string;
  readonly nominalThroughputTph: number;
  readonly nominalTempC: number;
  readonly maxTempLimitC: number;
  readonly nominalPressureBar: number;
  readonly legacyStackLabel: string;
}

export interface TelemetryPoint {
  readonly timestampMs: number;
  readonly timeLabel: string;
  readonly throughputTph: number;
  readonly kilnTempC: number;
  readonly pressureBar: number;
  readonly recoveryPct: number;
  readonly anomaly: boolean;
}

export interface AsyncWorkerJob {
  readonly id: string;
  readonly plantId: string;
  readonly label: string;
  readonly format: "CSV" | "JSON" | "OPC-UA";
  readonly window: SamplingWindow;
  readonly status: "QUEUED" | "PROCESSING" | "COMPLETED";
  readonly progressPct: number;
  readonly cacheStatus: CacheStatus;
  readonly createdAt: string;
  readonly durationMs: number;
}

export interface ArchitectureComparison {
  readonly mode: ArchitectureMode;
  readonly frameLatencyMs: number;
  readonly cacheHitRatioPct: number;
  readonly payloadKb: number;
  readonly blockingUiMs: number;
  readonly concurrencyMode: string;
}
