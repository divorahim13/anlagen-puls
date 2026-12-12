import { NextResponse } from "next/server";
import {
  INDUSTRIAL_PLANTS,
  buildInitialSeries,
} from "@/domain/telemetryEngine";
import type { SamplingWindow } from "@/domain/types";

export async function GET(request: Request) {
  const { searchParams } = new URL(request.url);
  const plantId = searchParams.get("plantId") ?? "k-12";
  const windowParam = (searchParams.get("window") ?? "15m") as SamplingWindow;
  const plant = INDUSTRIAL_PLANTS.find((p) => p.id === plantId) ?? INDUSTRIAL_PLANTS[0]!;
  const safeWindow: SamplingWindow =
    windowParam === "5m" || windowParam === "1h" ? windowParam : "15m";

  const series = buildInitialSeries(plant, safeWindow, 24);
  return NextResponse.json({
    plantId: plant.id,
    code: plant.code,
    window: safeWindow,
    cacheStatus: "HIT",
    engine: "Next.js Route Handler / FastAPI Parity",
    points: series,
  });
}
