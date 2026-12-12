"use client";

import { useEffect, useRef, useState } from "react";
import type { ArchitectureMode, Locale, PlantUnit, TelemetryPoint } from "@/domain/types";

interface LiveTelemetryCanvasProps {
  readonly locale: Locale;
  readonly plant: PlantUnit;
  readonly series: readonly TelemetryPoint[];
  readonly architectureMode: ArchitectureMode;
  readonly isStreaming: boolean;
}

/**
 * Interactive 2D Canvas industrial telemetry plotter comparing real-time
 * Next.js + FastAPI WebSocket streaming against Legacy Flask + Plotly Dash jitter.
 */
export function LiveTelemetryCanvas({
  locale,
  plant,
  series,
  architectureMode,
  isStreaming,
}: LiveTelemetryCanvasProps) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const [hoverIdx, setHoverIdx] = useState<number | null>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    const rect = canvas.getBoundingClientRect();
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    const w = Math.max(rect.width, 280);
    const h = Math.max(rect.height, 210);

    if (canvas.width !== Math.round(w * dpr) || canvas.height !== Math.round(h * dpr)) {
      canvas.width = Math.round(w * dpr);
      canvas.height = Math.round(h * dpr);
    }

    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.clearRect(0, 0, w, h);

    const padL = 14;
    const padR = 14;
    const padT = 18;
    const padB = 26;
    const plotW = w - padL - padR;
    const plotH = h - padT - padB;

    // Subtle precision gridlines
    ctx.strokeStyle = "rgba(15, 23, 42, 0.06)";
    ctx.lineWidth = 1;
    for (let row = 0; row <= 4; row++) {
      const y = padT + (plotH / 4) * row;
      ctx.beginPath();
      ctx.moveTo(padL, y);
      ctx.lineTo(w - padR, y);
      ctx.stroke();
    }

    if (series.length < 2) return;

    const minTp = plant.nominalThroughputTph - 18;
    const maxTp = plant.nominalThroughputTph + 18;
    const minTemp = plant.nominalTempC - 35;
    const maxTemp = plant.maxTempLimitC + 25;

    const xAt = (idx: number) => padL + (idx / (series.length - 1)) * plotW;
    const yTp = (val: number) =>
      padT + plotH - ((val - minTp) / Math.max(1, maxTp - minTp)) * plotH;
    const yTemp = (val: number) =>
      padT + plotH - ((val - minTemp) / Math.max(1, maxTemp - minTemp)) * plotH;

    // Thermal max threshold line
    const limitY = yTemp(plant.maxTempLimitC);
    ctx.beginPath();
    ctx.setLineDash([4, 4]);
    ctx.strokeStyle = "rgba(225, 29, 72, 0.45)";
    ctx.moveTo(padL, limitY);
    ctx.lineTo(w - padR, limitY);
    ctx.stroke();
    ctx.setLineDash([]);

    ctx.fillStyle = "#e11d48";
    ctx.font = "600 9px monospace";
    ctx.fillText(`MAX ${plant.maxTempLimitC}°C`, padL + 4, Math.max(12, limitY - 5));

    // Area fill under Throughput series
    ctx.beginPath();
    series.forEach((pt, idx) => {
      const x = xAt(idx);
      const y = yTp(pt.throughputTph);
      if (idx === 0) ctx.moveTo(x, y);
      else ctx.lineTo(x, y);
    });
    ctx.lineTo(xAt(series.length - 1), padT + plotH);
    ctx.lineTo(xAt(0), padT + plotH);
    ctx.closePath();

    const grad = ctx.createLinearGradient(0, padT, 0, padT + plotH);
    grad.addColorStop(0, "rgba(2, 132, 199, 0.20)");
    grad.addColorStop(1, "rgba(2, 132, 199, 0.01)");
    ctx.fillStyle = grad;
    ctx.fill();

    // Line 1: Throughput (t/h)
    ctx.beginPath();
    series.forEach((pt, idx) => {
      const x = xAt(idx);
      const y = yTp(pt.throughputTph);
      if (idx === 0) ctx.moveTo(x, y);
      else ctx.lineTo(x, y);
    });
    ctx.strokeStyle = "#0284c7";
    ctx.lineWidth = 2.2;
    ctx.stroke();

    // Line 2: Kiln Temperature (°C)
    ctx.beginPath();
    series.forEach((pt, idx) => {
      const x = xAt(idx);
      const y = yTemp(pt.kilnTempC);
      if (idx === 0) ctx.moveTo(x, y);
      else ctx.lineTo(x, y);
    });
    ctx.strokeStyle = "#059669";
    ctx.lineWidth = 1.8;
    ctx.stroke();

    // Highlight anomaly points in crimson
    series.forEach((pt, idx) => {
      if (!pt.anomaly) return;
      ctx.beginPath();
      ctx.arc(xAt(idx), yTemp(pt.kilnTempC), 4.2, 0, Math.PI * 2);
      ctx.fillStyle = "#e11d48";
      ctx.fill();
      ctx.strokeStyle = "#ffffff";
      ctx.lineWidth = 1.5;
      ctx.stroke();
    });

    // Crosshair hover inspection
    if (hoverIdx !== null && series[hoverIdx]) {
      const pt = series[hoverIdx]!;
      const hx = xAt(hoverIdx);
      ctx.beginPath();
      ctx.strokeStyle = "rgba(15, 23, 42, 0.25)";
      ctx.lineWidth = 1;
      ctx.moveTo(hx, padT);
      ctx.lineTo(hx, padT + plotH);
      ctx.stroke();

      ctx.beginPath();
      ctx.arc(hx, yTp(pt.throughputTph), 4, 0, Math.PI * 2);
      ctx.fillStyle = "#0284c7";
      ctx.fill();
    }

    // Bottom Time Ticks
    ctx.fillStyle = "#64748b";
    ctx.font = "500 9px monospace";
    const first = series[0];
    const mid = series[Math.floor(series.length / 2)];
    const last = series[series.length - 1];
    if (first) ctx.fillText(first.timeLabel, padL, h - 7);
    if (mid) ctx.fillText(mid.timeLabel, w * 0.48, h - 7);
    if (last) ctx.fillText(last.timeLabel, w - 58, h - 7);
  }, [series, plant, hoverIdx]);

  const hoveredPoint = hoverIdx !== null ? series[hoverIdx] : series[series.length - 1];

  return (
    <div className="space-y-3">
      <div className="flex flex-wrap items-center justify-between gap-2 text-[11px]">
        <div className="flex items-center gap-4 font-mono-tech">
          <span className="inline-flex items-center gap-1.5 text-slate-700">
            <span className="h-2.5 w-2.5 rounded-full bg-[#0284c7]" />
            <span>{locale === "de" ? "Durchsatz (t/h)" : "Throughput (t/h)"}</span>
          </span>
          <span className="inline-flex items-center gap-1.5 text-slate-700">
            <span className="h-2.5 w-2.5 rounded-full bg-[#059669]" />
            <span>{locale === "de" ? "Ofen-Temp (°C)" : "Kiln Temp (°C)"}</span>
          </span>
          <span className="inline-flex items-center gap-1.5 text-rose-700">
            <span className="h-2.5 w-2.5 rounded-full bg-[#e11d48]" />
            <span>{locale === "de" ? "Grenzwert-Spitze" : "Threshold Breach"}</span>
          </span>
        </div>

        <div className="font-mono-tech text-[11px] text-slate-600">
          {hoveredPoint && (
            <span>
              {hoveredPoint.timeLabel} · <strong className="text-[#0284c7]">{hoveredPoint.throughputTph} t/h</strong> ·{" "}
              <strong className={hoveredPoint.anomaly ? "text-rose-600" : "text-[#059669]"}>
                {hoveredPoint.kilnTempC} °C
              </strong>
            </span>
          )}
        </div>
      </div>

      <div className="relative h-[230px] w-full rounded-xl border border-slate-200/80 bg-slate-50/60 p-2 overflow-hidden">
        <canvas
          ref={canvasRef}
          data-testid="telemetry-canvas"
          onPointerMove={(e) => {
            const rect = e.currentTarget.getBoundingClientRect();
            const rel = Math.max(0, Math.min(1, (e.clientX - rect.left) / Math.max(1, rect.width)));
            const idx = Math.round(rel * (series.length - 1));
            setHoverIdx(idx);
          }}
          onPointerLeave={() => setHoverIdx(null)}
          className="h-full w-full block cursor-crosshair"
        />

        <div className="pointer-events-none absolute top-2.5 right-3 flex items-center gap-1.5 rounded-full border border-slate-200 bg-white/90 px-2.5 py-0.5 font-mono-tech text-[10px]">
          <span
            className={`h-1.5 w-1.5 rounded-full ${
              architectureMode === "legacy_flask_dash"
                ? "bg-amber-500"
                : isStreaming
                  ? "bg-emerald-500 animate-pulse"
                  : "bg-slate-400"
            }`}
          />
          <span className="text-slate-700 font-medium">
            {architectureMode === "legacy_flask_dash"
              ? "FLASK SYNC POLL (~2.8s)"
              : isStreaming
                ? "WS STREAM 16ms"
                : "PAUSED"}
          </span>
        </div>
      </div>
    </div>
  );
}
