"use client";

import { useEffect, useMemo, useState } from "react";
import { AsyncWorkerQueue } from "@/components/AsyncWorkerQueue";
import { LiveTelemetryCanvas } from "@/components/LiveTelemetryCanvas";
import {
  INDUSTRIAL_PLANTS,
  buildInitialSeries,
  buildTelemetryCsv,
  evaluateArchitectureMetrics,
  generateTelemetryTick,
} from "@/domain/telemetryEngine";
import type {
  ArchitectureMode,
  AsyncWorkerJob,
  Locale,
  SamplingWindow,
  TelemetryPoint,
} from "@/domain/types";
import { ANLAGEN_DICTIONARIES } from "@/i18n/dictionaries";
import {
  Activity,
  ArrowUpRight,
  Database,
  Download,
  Flame,
  Gauge,
  Pause,
  Play,
  ServerCog,
} from "lucide-react";

export default function AnlagenPulsPage() {
  const [locale, setLocale] = useState<Locale>("de");
  const [selectedPlantId, setSelectedPlantId] = useState<string>(INDUSTRIAL_PLANTS[0]!.id);
  const [archMode, setArchMode] = useState<ArchitectureMode>("modern_ws_fastapi");
  const [samplingWindow, setSamplingWindow] = useState<SamplingWindow>("15m");
  const [isStreaming, setIsStreaming] = useState<boolean>(true);
  const [selectedJobFormat, setSelectedJobFormat] = useState<"CSV" | "JSON" | "OPC-UA">("CSV");
  const [tickCounter, setTickCounter] = useState<number>(40);

  const dict = ANLAGEN_DICTIONARIES[locale];
  const activePlant = INDUSTRIAL_PLANTS.find((p) => p.id === selectedPlantId) ?? INDUSTRIAL_PLANTS[0]!;
  const archMetrics = useMemo(() => evaluateArchitectureMetrics(archMode), [archMode]);

  const [seriesByPlant, setSeriesByPlant] = useState<Record<string, TelemetryPoint[]>>(() =>
    Object.fromEntries(
      INDUSTRIAL_PLANTS.map((p) => [p.id, buildInitialSeries(p, "15m", 32)]),
    ),
  );

  const [jobs, setJobs] = useState<AsyncWorkerJob[]>([
    {
      id: "job-9401a",
      plantId: "k-12",
      label: "ACT-K12 · Schichtbericht & Energiebilanz",
      format: "CSV",
      window: "15m",
      status: "COMPLETED",
      progressPct: 100,
      cacheStatus: "HIT",
      createdAt: "09:12:04",
      durationMs: 42,
    },
  ]);

  const series = seriesByPlant[activePlant.id] ?? buildInitialSeries(activePlant, samplingWindow, 32);
  const latest = series[series.length - 1] ?? series[0]!;

  // Live simulated WebSocket vs Legacy Flask polling interval
  useEffect(() => {
    if (!isStreaming) return;
    const cadenceMs = archMode === "modern_ws_fastapi" ? 1100 : 2800;
    const id = window.setInterval(() => {
      setTickCounter((prev) => {
        const nextTick = prev + 1;
        setSeriesByPlant((currMap) => {
          const currList = currMap[activePlant.id] ?? [];
          const nextPt = generateTelemetryTick(activePlant, nextTick, samplingWindow, false);
          return {
            ...currMap,
            [activePlant.id]: [...currList.slice(-35), nextPt],
          };
        });
        return nextTick;
      });
    }, cadenceMs);
    return () => window.clearInterval(id);
  }, [isStreaming, archMode, activePlant, samplingWindow]);

  const handleSelectPlant = (plantId: string) => {
    setSelectedPlantId(plantId);
    const target = INDUSTRIAL_PLANTS.find((p) => p.id === plantId);
    if (target && !seriesByPlant[plantId]) {
      setSeriesByPlant((prev) => ({
        ...prev,
        [plantId]: buildInitialSeries(target, samplingWindow, 32),
      }));
    }
  };

  const handleInjectSpike = () => {
    const spikeTick = tickCounter + 1;
    setTickCounter(spikeTick);
    const spiked = generateTelemetryTick(activePlant, spikeTick, samplingWindow, true);
    setSeriesByPlant((prev) => ({
      ...prev,
      [activePlant.id]: [...(prev[activePlant.id] ?? []).slice(-35), spiked],
    }));
  };

  const handleEnqueueJob = async () => {
    const localId = `job-${Date.now().toString(36).slice(-5)}`;
    const hasHit = jobs.some(
      (j) =>
        j.plantId === activePlant.id &&
        j.format === selectedJobFormat &&
        j.window === samplingWindow &&
        j.status === "COMPLETED",
    );

    // Call real Next.js API Route handler backed by Zod validation
    let createdId = localId;
    try {
      const res = await fetch("/api/jobs", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          plantId: activePlant.id,
          window: samplingWindow,
          format: selectedJobFormat,
        }),
      });
      if (res.ok) {
        const json = (await res.json()) as { jobId?: string };
        if (json.jobId) createdId = json.jobId;
      }
    } catch {
      // Fallback to optimistic queue item
    }

    const newJob: AsyncWorkerJob = {
      id: createdId,
      plantId: activePlant.id,
      label: `${activePlant.code} · Batch Export (${selectedJobFormat})`,
      format: selectedJobFormat,
      window: samplingWindow,
      status: "PROCESSING",
      progressPct: 45,
      cacheStatus: hasHit ? "HIT" : "MISS",
      createdAt: new Date().toLocaleTimeString("de-DE"),
      durationMs: hasHit ? 28 : 410,
    };

    setJobs((prev) => [newJob, ...prev.slice(0, 7)]);

    window.setTimeout(() => {
      setJobs((prev) =>
        prev.map((j) =>
          j.id === createdId ? { ...j, status: "COMPLETED", progressPct: 100 } : j,
        ),
      );
    }, hasHit ? 250 : 650);
  };

  const exportCsv = () => {
    const csv = buildTelemetryCsv(activePlant, series);
    const blob = new Blob([csv], { type: "text/csv;charset=utf-8" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `anlagenpuls-${activePlant.code.toLowerCase()}.csv`;
    a.click();
    URL.revokeObjectURL(url);
  };

  return (
    <div className="min-h-screen flex flex-col">
      {/* Clean Industrial Telemetry Top Bar */}
      <header className="sticky top-0 z-30 border-b border-slate-200/80 bg-white/85 backdrop-blur-xl px-4 sm:px-6 h-14 flex items-center justify-between gap-3">
        <div className="flex items-center gap-3 whitespace-nowrap">
          <div className="flex h-8 w-8 items-center justify-center rounded-xl bg-gradient-to-br from-[#0284c7] to-[#0369a1] font-mono-tech text-xs font-bold text-white shadow-sm">
            AP
          </div>
          <div className="flex items-center gap-2">
            <span className="font-display text-sm font-bold tracking-tight text-slate-900">
              {dict.brand.name}
            </span>
            <span className="hidden md:inline-block rounded-md border border-slate-200 bg-slate-50 px-2 py-0.5 font-mono-tech text-[10px] font-medium text-slate-600">
              {dict.brand.subtitle}
            </span>
          </div>
        </div>

        <div className="flex items-center gap-2.5">
          <a
            href="https://www.devdivo.my.id"
            target="_blank"
            rel="noreferrer"
            className="hidden sm:inline-flex items-center gap-1 rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs font-medium text-slate-600 hover:border-slate-300 hover:text-slate-900 transition-colors"
          >
            <span>{dict.brand.portfolioLink}</span>
            <ArrowUpRight className="h-3 w-3" />
          </a>

          <div className="flex rounded-lg border border-slate-200 bg-slate-100/70 p-0.5 font-mono-tech text-[11px]">
            {(["de", "en"] as const).map((lang) => (
              <button
                key={lang}
                type="button"
                data-testid={`ap-lang-${lang}`}
                onClick={() => setLocale(lang)}
                className={`rounded-md px-2.5 py-1 font-medium uppercase cursor-pointer transition-colors ${
                  locale === lang
                    ? "bg-white text-slate-900 shadow-xs"
                    : "text-slate-500 hover:text-slate-900"
                }`}
              >
                {lang}
              </button>
            ))}
          </div>
        </div>
      </header>

      <div className="max-w-[1580px] w-full mx-auto px-3 sm:px-6 py-5 space-y-5 flex-1">
        {/* Executive Modernization Hero + Architecture Switcher */}
        <section className="ap-card p-5 sm:p-6 space-y-5">
          <div className="flex flex-col gap-4 xl:flex-row xl:items-center xl:justify-between">
            <div className="space-y-2 max-w-3xl">
              <div className="inline-flex items-center gap-1.5 rounded-full border border-sky-200 bg-sky-50/75 px-3 py-1 font-mono-tech text-[10px] font-semibold text-[#0284c7]">
                <ServerCog className="h-3.5 w-3.5" />
                <span>{dict.hero.eyebrow}</span>
              </div>
              <h1 className="font-display text-2xl sm:text-3xl font-bold tracking-tight text-slate-900">
                {dict.hero.headlinePrefix}
                <span className="font-serif-editorial italic font-normal text-[#0284c7]">
                  {dict.hero.headlineAccent}
                </span>
                {dict.hero.headlineSuffix}
              </h1>
              <p className="text-xs sm:text-sm text-slate-600 leading-relaxed">{dict.hero.lead}</p>
            </div>

            <div className="space-y-1.5 shrink-0">
              <div className="font-mono-tech text-[10px] font-semibold uppercase tracking-wider text-slate-500">
                {dict.controls.architectureLabel}
              </div>
              <div className="flex flex-col sm:flex-row gap-1.5 rounded-xl border border-slate-200 bg-slate-100/75 p-1 font-mono-tech text-[11px]">
                <button
                  type="button"
                  data-testid="arch-modern-btn"
                  onClick={() => setArchMode("modern_ws_fastapi")}
                  className={`rounded-lg px-3 py-2 text-left font-medium cursor-pointer transition-all ${
                    archMode === "modern_ws_fastapi"
                      ? "bg-white text-[#0284c7] shadow-xs font-semibold"
                      : "text-slate-600 hover:text-slate-900"
                  }`}
                >
                  {dict.controls.modernMode}
                </button>
                <button
                  type="button"
                  data-testid="arch-legacy-btn"
                  onClick={() => setArchMode("legacy_flask_dash")}
                  className={`rounded-lg px-3 py-2 text-left font-medium cursor-pointer transition-all ${
                    archMode === "legacy_flask_dash"
                      ? "bg-white text-amber-700 shadow-xs font-semibold"
                      : "text-slate-600 hover:text-slate-900"
                  }`}
                >
                  {dict.controls.legacyMode}
                </button>
              </div>
            </div>
          </div>

          {/* Quantified Migration Performance Telemetry Strip */}
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 font-mono-tech">
            <div className="rounded-xl border border-slate-200/80 bg-slate-50/75 px-4 py-3">
              <div className="text-[10px] font-medium uppercase text-slate-500">
                {dict.metrics.latencyLabel}
              </div>
              <div
                data-testid="arch-latency-readout"
                className={`mt-1 text-lg font-bold ${
                  archMetrics.frameLatencyMs < 100 ? "text-emerald-700" : "text-amber-700"
                }`}
              >
                {archMetrics.frameLatencyMs} ms
              </div>
            </div>
            <div className="rounded-xl border border-slate-200/80 bg-slate-50/75 px-4 py-3">
              <div className="text-[10px] font-medium uppercase text-slate-500">
                {dict.metrics.cacheHitLabel}
              </div>
              <div className="mt-1 text-lg font-bold text-[#0284c7]">
                {archMetrics.cacheHitRatioPct.toFixed(1)}%
              </div>
            </div>
            <div className="rounded-xl border border-slate-200/80 bg-slate-50/75 px-4 py-3">
              <div className="text-[10px] font-medium uppercase text-slate-500">
                {dict.metrics.payloadLabel}
              </div>
              <div className="mt-1 text-lg font-bold text-slate-900">
                {archMetrics.payloadKb} KB
              </div>
            </div>
            <div className="rounded-xl border border-slate-200/80 bg-slate-50/75 px-4 py-3">
              <div className="text-[10px] font-medium uppercase text-slate-500">
                {dict.metrics.blockingLabel}
              </div>
              <div
                className={`mt-1 text-lg font-bold ${
                  archMetrics.blockingUiMs === 0 ? "text-emerald-700" : "text-rose-600"
                }`}
              >
                {archMetrics.blockingUiMs} ms
              </div>
            </div>
          </div>
        </section>

        {/* Main Industrial Telemetry Grid */}
        <main className="grid grid-cols-1 gap-5 lg:grid-cols-[310px_minmax(0,1fr)]">
          {/* Left Plant Selector & REST Contract Companion */}
          <aside className="flex flex-col gap-5">
            <div className="ap-card overflow-hidden">
              <div className="border-b border-slate-100 bg-slate-50/70 px-4 py-3 text-xs font-semibold uppercase tracking-wider text-slate-700">
                {dict.controls.plantsTitle}
              </div>
              <div className="p-2.5 space-y-1.5">
                {INDUSTRIAL_PLANTS.map((p) => {
                  const active = p.id === activePlant.id;
                  return (
                    <button
                      key={p.id}
                      type="button"
                      data-testid={`plant-card-${p.id}`}
                      onClick={() => handleSelectPlant(p.id)}
                      className={`w-full rounded-xl border p-3 text-left transition-all cursor-pointer ${
                        active
                          ? "border-[#0284c7]/40 bg-sky-50/70 ring-1 ring-[#0284c7]/20"
                          : "border-transparent bg-white hover:border-slate-200 hover:bg-slate-50"
                      }`}
                    >
                      <div className="flex items-center justify-between gap-2">
                        <span className="font-mono-tech text-[10px] font-bold text-[#0284c7]">
                          {p.code}
                        </span>
                        <span className="rounded bg-slate-100 px-1.5 py-0.5 font-mono-tech text-[9px] text-slate-600">
                          {p.location.split("·")[0]}
                        </span>
                      </div>
                      <div className="mt-1 text-xs font-semibold text-slate-900 leading-snug">
                        {locale === "de" ? p.nameDe : p.nameEn}
                      </div>
                      <div className="mt-1.5 font-mono-tech text-[10px] text-slate-500">
                        {p.legacyStackLabel}
                      </div>
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Standardized FastAPI + WebSocket Endpoint Contract */}
            <div className="ap-card overflow-hidden">
              <div className="border-b border-slate-100 bg-slate-50/70 px-4 py-3 flex items-center justify-between">
                <span className="text-xs font-semibold uppercase tracking-wider text-slate-700">
                  {dict.panels.apiInspectorTitle}
                </span>
                <Database className="h-3.5 w-3.5 text-[#0284c7]" />
              </div>
              <div className="p-4 space-y-2.5">
                <div className="rounded-lg border border-emerald-200 bg-emerald-50/70 px-3 py-1.5 font-mono-tech text-[10px] font-medium text-emerald-800">
                  {dict.panels.fastApiCompanion}
                </div>
                <pre className="rounded-xl border border-slate-200 bg-slate-900 p-3 font-mono-tech text-[10px] leading-relaxed text-slate-100 overflow-x-auto">
{`GET /api/v2/plants/${activePlant.id}/telemetry
WS  /ws/telemetry/${activePlant.id}
POST /api/v2/jobs (202 Accepted)

// Live Frame Sample
{
  "plant": "${activePlant.code}",
  "tph": ${latest.throughputTph},
  "tempC": ${latest.kilnTempC},
  "anomaly": ${latest.anomaly}
}`}
                </pre>
              </div>
            </div>
          </aside>

          {/* Right Sensor Oscillograph + KPIs + Async Worker Queue */}
          <div className="flex flex-col gap-5 min-w-0">
            <section className="ap-card overflow-hidden">
              <div className="border-b border-slate-100 bg-slate-50/70 px-4 sm:px-5 py-3 flex flex-wrap items-center justify-between gap-2">
                <div className="flex items-center gap-2">
                  <Activity className="h-4 w-4 text-[#0284c7]" />
                  <span className="text-xs font-semibold uppercase tracking-wider text-slate-700">
                    {dict.panels.liveChartTitle}
                  </span>
                </div>

                <div className="flex flex-wrap items-center gap-1.5">
                  <div className="flex rounded-lg border border-slate-200 bg-white p-0.5 font-mono-tech text-[10px]">
                    {(["5m", "15m", "1h"] as const).map((w) => (
                      <button
                        key={w}
                        type="button"
                        onClick={() => setSamplingWindow(w)}
                        className={`rounded-md px-2 py-0.5 font-medium cursor-pointer ${
                          samplingWindow === w ? "bg-slate-900 text-white" : "text-slate-600"
                        }`}
                      >
                        {w}
                      </button>
                    ))}
                  </div>

                  <button
                    type="button"
                    data-testid="toggle-stream-btn"
                    onClick={() => setIsStreaming((v) => !v)}
                    className={`ap-btn inline-flex items-center gap-1 border px-2.5 py-1.5 font-mono-tech text-[10px] font-semibold cursor-pointer ${
                      isStreaming
                        ? "border-emerald-200 bg-emerald-50 text-emerald-700"
                        : "border-slate-200 bg-white text-slate-700"
                    }`}
                  >
                    {isStreaming ? <Pause className="h-3 w-3" /> : <Play className="h-3 w-3" />}
                    <span>{isStreaming ? dict.controls.streamPlay : dict.controls.streamPause}</span>
                  </button>

                  <button
                    type="button"
                    data-testid="inject-spike-btn"
                    onClick={handleInjectSpike}
                    className="ap-btn inline-flex items-center gap-1 border border-rose-200 bg-rose-50 px-2.5 py-1.5 font-mono-tech text-[10px] font-semibold text-rose-700 hover:bg-rose-600 hover:text-white cursor-pointer"
                  >
                    <Flame className="h-3 w-3" />
                    <span>{dict.controls.injectSpike}</span>
                  </button>

                  <button
                    type="button"
                    data-testid="export-telemetry-csv"
                    onClick={exportCsv}
                    className="ap-btn inline-flex items-center gap-1 bg-slate-900 px-3 py-1.5 font-mono-tech text-[10px] font-semibold text-white hover:bg-[#0284c7] cursor-pointer"
                  >
                    <Download className="h-3 w-3" />
                    <span>{dict.controls.exportCsv}</span>
                  </button>
                </div>
              </div>

              <div className="p-4 sm:p-5 space-y-4">
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 font-mono-tech">
                  <div className="rounded-xl border border-slate-200/80 bg-slate-50/70 p-3">
                    <div className="text-[10px] text-slate-500">{dict.metrics.throughput}</div>
                    <div className="mt-0.5 text-lg font-bold text-[#0284c7]">
                      {latest.throughputTph.toFixed(1)}
                    </div>
                  </div>
                  <div
                    className={`rounded-xl border p-3 ${
                      latest.anomaly
                        ? "border-rose-200 bg-rose-50/70"
                        : "border-slate-200/80 bg-slate-50/70"
                    }`}
                  >
                    <div className="text-[10px] text-slate-500">{dict.metrics.kilnTemp}</div>
                    <div
                      data-testid="kiln-temp-readout"
                      className={`mt-0.5 text-lg font-bold ${
                        latest.anomaly ? "text-rose-700" : "text-emerald-700"
                      }`}
                    >
                      {latest.kilnTempC.toFixed(1)} °C
                    </div>
                  </div>
                  <div className="rounded-xl border border-slate-200/80 bg-slate-50/70 p-3">
                    <div className="text-[10px] text-slate-500">{dict.metrics.pressure}</div>
                    <div className="mt-0.5 text-lg font-bold text-slate-900">
                      {latest.pressureBar.toFixed(2)} bar
                    </div>
                  </div>
                  <div className="rounded-xl border border-slate-200/80 bg-slate-50/70 p-3">
                    <div className="text-[10px] text-slate-500">{dict.metrics.recovery}</div>
                    <div className="mt-0.5 flex items-center gap-1 text-lg font-bold text-slate-900">
                      <Gauge className="h-4 w-4 text-emerald-600" />
                      <span>{latest.recoveryPct.toFixed(1)}%</span>
                    </div>
                  </div>
                </div>

                <LiveTelemetryCanvas
                  locale={locale}
                  plant={activePlant}
                  series={series}
                  architectureMode={archMode}
                  isStreaming={isStreaming}
                />
              </div>
            </section>

            <AsyncWorkerQueue
              dict={dict}
              locale={locale}
              jobs={jobs}
              selectedFormat={selectedJobFormat}
              onChangeFormat={setSelectedJobFormat}
              samplingWindow={samplingWindow}
              onEnqueueJob={() => void handleEnqueueJob()}
            />
          </div>
        </main>
      </div>
    </div>
  );
}
