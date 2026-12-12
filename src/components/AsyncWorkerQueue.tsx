"use client";

import type { AsyncWorkerJob, Locale, SamplingWindow } from "@/domain/types";
import type { AnlagenDictionary } from "@/i18n/dictionaries";
import { CheckCircle2, Cpu, Loader2, Play } from "lucide-react";

interface AsyncWorkerQueueProps {
  readonly dict: AnlagenDictionary;
  readonly locale: Locale;
  readonly jobs: readonly AsyncWorkerJob[];
  readonly selectedFormat: "CSV" | "JSON" | "OPC-UA";
  readonly onChangeFormat: (fmt: "CSV" | "JSON" | "OPC-UA") => void;
  readonly samplingWindow: SamplingWindow;
  readonly onEnqueueJob: () => void;
}

export function AsyncWorkerQueue({
  dict,
  locale,
  jobs,
  selectedFormat,
  onChangeFormat,
  samplingWindow,
  onEnqueueJob,
}: AsyncWorkerQueueProps) {
  return (
    <section className="ap-card flex flex-col overflow-hidden">
      <div className="border-b border-slate-100 bg-slate-50/70 px-4 py-3 flex items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <Cpu className="h-4 w-4 text-[#0284c7]" />
          <span className="text-xs font-semibold uppercase tracking-wider text-slate-700">
            {dict.panels.workersTitle}
          </span>
        </div>
        <span className="rounded-md border border-emerald-200 bg-emerald-50 px-2 py-0.5 font-mono-tech text-[10px] font-medium text-emerald-700">
          FASTAPI + CELERY / ASYNCIO
        </span>
      </div>

      <div className="p-4 space-y-3 border-b border-slate-100 bg-slate-50/35">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center rounded-lg border border-slate-200 bg-white p-0.5 font-mono-tech text-[11px]">
            {(["CSV", "JSON", "OPC-UA"] as const).map((fmt) => (
              <button
                key={fmt}
                type="button"
                data-testid={`job-fmt-${fmt}`}
                onClick={() => onChangeFormat(fmt)}
                className={`rounded-md px-2.5 py-1 font-medium cursor-pointer transition-colors ${
                  selectedFormat === fmt
                    ? "bg-slate-900 text-white"
                    : "text-slate-600 hover:text-slate-900"
                }`}
              >
                {fmt}
              </button>
            ))}
          </div>

          <button
            type="button"
            data-testid="enqueue-job-btn"
            onClick={onEnqueueJob}
            className="ap-btn inline-flex items-center gap-1.5 bg-[#0284c7] px-3.5 py-2 text-xs font-semibold text-white hover:bg-[#0369a1] cursor-pointer"
          >
            <Play className="h-3.5 w-3.5" />
            <span>{dict.panels.enqueueBtn}</span>
          </button>
        </div>
        <div className="font-mono-tech text-[10px] text-slate-500">
          POST /api/jobs · window={samplingWindow} · non-blocking cache warm-up
        </div>
      </div>

      <div data-testid="async-job-list" className="p-4 space-y-2.5 max-h-[270px] overflow-y-auto">
        {jobs.map((job) => {
          const done = job.status === "COMPLETED";
          return (
            <div
              key={job.id}
              data-testid={`worker-job-${job.status}`}
              className="rounded-xl border border-slate-200/80 bg-slate-50/60 p-3 space-y-2"
            >
              <div className="flex items-center justify-between gap-2 font-mono-tech text-[11px]">
                <div className="flex items-center gap-2 min-w-0">
                  {done ? (
                    <CheckCircle2 className="h-3.5 w-3.5 shrink-0 text-emerald-600" />
                  ) : (
                    <Loader2 className="h-3.5 w-3.5 shrink-0 animate-spin text-[#0284c7]" />
                  )}
                  <span className="truncate font-semibold text-slate-900">{job.label}</span>
                </div>
                <span
                  className={`rounded-full border px-2 py-0.5 text-[9px] font-semibold ${
                    job.cacheStatus === "HIT"
                      ? "border-emerald-200 bg-emerald-50 text-emerald-700"
                      : "border-blue-200 bg-blue-50 text-[#0284c7]"
                  }`}
                >
                  CACHE {job.cacheStatus}
                </span>
              </div>

              <div className="h-1.5 w-full rounded-full bg-slate-200/80 overflow-hidden">
                <div
                  className={`h-full rounded-full transition-all duration-200 ${
                    done ? "bg-emerald-500" : "bg-[#0284c7]"
                  }`}
                  style={{ width: `${job.progressPct}%` }}
                />
              </div>

              <div className="flex items-center justify-between font-mono-tech text-[10px] text-slate-500">
                <span>
                  {job.id} · {job.format} ({job.window})
                </span>
                <span>
                  {done
                    ? locale === "de"
                      ? `Fertig in ${job.durationMs}ms`
                      : `Done in ${job.durationMs}ms`
                    : `${job.status} · ${job.progressPct}%`}
                </span>
              </div>
            </div>
          );
        })}
      </div>
    </section>
  );
}
