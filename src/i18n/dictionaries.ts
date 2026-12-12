import type { Locale } from "@/domain/types";

export interface AnlagenDictionary {
  readonly brand: {
    readonly name: string;
    readonly subtitle: string;
    readonly portfolioLink: string;
  };
  readonly hero: {
    readonly eyebrow: string;
    readonly headlinePrefix: string;
    readonly headlineAccent: string;
    readonly headlineSuffix: string;
    readonly lead: string;
  };
  readonly controls: {
    readonly architectureLabel: string;
    readonly modernMode: string;
    readonly legacyMode: string;
    readonly plantsTitle: string;
    readonly streamPlay: string;
    readonly streamPause: string;
    readonly injectSpike: string;
    readonly exportCsv: string;
  };
  readonly metrics: {
    readonly throughput: string;
    readonly kilnTemp: string;
    readonly pressure: string;
    readonly recovery: string;
    readonly latencyLabel: string;
    readonly cacheHitLabel: string;
    readonly payloadLabel: string;
    readonly blockingLabel: string;
  };
  readonly panels: {
    readonly liveChartTitle: string;
    readonly workersTitle: string;
    readonly enqueueBtn: string;
    readonly apiInspectorTitle: string;
    readonly fastApiCompanion: string;
  };
}

export const ANLAGEN_DICTIONARIES: Record<Locale, AnlagenDictionary> = {
  de: {
    brand: {
      name: "AnlagenPuls",
      subtitle: "Next.js · FastAPI · WebSocket Telemetry",
      portfolioLink: "Portfolio · devdivo.my.id",
    },
    hero: {
      eyebrow: "ARCHITEKTUR-MODERNISIERUNG // FLASK & PLOTLY DASH → NEXT.JS + FASTAPI",
      headlinePrefix: "Industrielle Prozessdaten in ",
      headlineAccent: "Echtzeit",
      headlineSuffix: " modernisiert.",
      lead: "Migration einer synchronen Python-Flask-/Plotly-Dash-Oberfläche auf eine reaktive React/Next.js-Architektur mit FastAPI-REST-Schnittstellen, WebSocket-Streaming, TTL-Caching und asynchronen Background-Workern.",
    },
    controls: {
      architectureLabel: "ARCHITEKTUR-BENCHMARK",
      modernMode: "Next.js 15 + FastAPI (WebSocket + Cache)",
      legacyMode: "Legacy Flask + Plotly Dash (Sync)",
      plantsTitle: "INDUSTRIEANLAGEN (METSO / PROZESS)",
      streamPlay: "WS Live-Stream aktiv",
      streamPause: "Stream pausiert",
      injectSpike: "Thermische Spitze testen",
      exportCsv: "Telemetrie CSV",
    },
    metrics: {
      throughput: "Durchsatz (t/h)",
      kilnTemp: "Ofentemperatur",
      pressure: "Differenzdruck",
      recovery: "Energierückgewinnung",
      latencyLabel: "UI-Latenz (P95)",
      cacheHitLabel: "Redis Cache-Treffer",
      payloadLabel: "Delta-Payload",
      blockingLabel: "Main-Thread Block",
    },
    panels: {
      liveChartTitle: "ECHTZEIT-SENSORDATEN & ANOMALIE-MONITOR",
      workersTitle: "ASYNCHRONE EXPORT-WORKER & CACHING",
      enqueueBtn: "Async Batch-Job starten",
      apiInspectorTitle: "STANDARDISIERTE REST / FASTAPI KONTRAKTE",
      fastApiCompanion: "Python FastAPI + Pydantic Engine aktiv",
    },
  },
  en: {
    brand: {
      name: "AnlagenPuls",
      subtitle: "Next.js · FastAPI · WebSocket Telemetry",
      portfolioLink: "Portfolio · devdivo.my.id",
    },
    hero: {
      eyebrow: "ARCHITECTURE MODERNIZATION // FLASK & PLOTLY DASH → NEXT.JS + FASTAPI",
      headlinePrefix: "Industrial plant telemetry ",
      headlineAccent: "rebuilt",
      headlineSuffix: " for real-time speed.",
      lead: "Live reference migration from synchronous Python Flask / Plotly Dash figures into a modern Next.js 15 + React cockpit backed by FastAPI REST endpoints, WebSocket streaming, TTL caching, and non-blocking background workers.",
    },
    controls: {
      architectureLabel: "ARCHITECTURE BENCHMARK",
      modernMode: "Next.js 15 + FastAPI (WebSocket + Cache)",
      legacyMode: "Legacy Flask + Plotly Dash (Sync)",
      plantsTitle: "INDUSTRIAL ASSETS (PROCESS PLANTS)",
      streamPlay: "WS Stream Active",
      streamPause: "Stream Paused",
      injectSpike: "Inject Thermal Spike",
      exportCsv: "Export Telemetry CSV",
    },
    metrics: {
      throughput: "Throughput (t/h)",
      kilnTemp: "Kiln Temperature",
      pressure: "Diff. Pressure",
      recovery: "Energy Recovery",
      latencyLabel: "Frame Latency (P95)",
      cacheHitLabel: "Redis Cache Hit Rate",
      payloadLabel: "Delta Payload",
      blockingLabel: "UI Thread Blocking",
    },
    panels: {
      liveChartTitle: "LIVE SENSOR STREAM & THERMAL ANOMALY MONITOR",
      workersTitle: "ASYNC BACKGROUND WORKER & TTL CACHE",
      enqueueBtn: "Dispatch Async Job",
      apiInspectorTitle: "STANDARDIZED REST / FASTAPI SCHEMA CONTRACTS",
      fastApiCompanion: "Python FastAPI + Pydantic Service Included",
    },
  },
};
