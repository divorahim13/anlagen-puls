import { NextResponse } from "next/server";
import { AsyncJobInputSchema } from "@/domain/telemetryEngine";

export async function POST(request: Request) {
  const body = await request.json().catch(() => null);
  const parsed = AsyncJobInputSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: "INVALID_JOB_PAYLOAD", issues: parsed.error.issues },
      { status: 400 },
    );
  }

  return NextResponse.json(
    {
      jobId: `job-${Date.now().toString(36)}`,
      plantId: parsed.data.plantId,
      window: parsed.data.window,
      format: parsed.data.format,
      status: "QUEUED",
      cacheKey: `telemetry:${parsed.data.plantId}:${parsed.data.window}:${parsed.data.format.toLowerCase()}`,
    },
    { status: 202 },
  );
}
