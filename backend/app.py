"""
AnlagenPuls — Python FastAPI Telemetry & Async Worker Reference Service
Companion backend matching the Next.js / React frontend architecture requested in
industrial Python/Flask/Plotly-Dash -> React/Next.js + FastAPI modernization scopes.
"""

from __future__ import annotations

import asyncio
import math
import time
import uuid
from typing import Literal

from fastapi import FastAPI, HTTPException, WebSocket, WebSocketDisconnect
from pydantic import BaseModel, Field

app = FastAPI(title="AnlagenPuls FastAPI Telemetry Engine", version="2.4.0")


class TelemetryFrame(BaseModel):
    plant_id: str
    timestamp_ms: int
    throughput_tph: float
    kiln_temp_c: float
    pressure_bar: float
    energy_recovery_pct: float
    cache_status: Literal["HIT", "MISS"]


class AsyncJobRequest(BaseModel):
    plant_id: str
    window_minutes: int = Field(default=60, ge=5, le=1440)
    export_format: Literal["csv", "parquet", "json"] = "csv"


class AsyncJobRecord(BaseModel):
    job_id: str
    plant_id: str
    status: Literal["QUEUED", "PROCESSING", "COMPLETED"]
    progress_pct: int
    cache_key: str


_TTL_CACHE: dict[str, tuple[float, list[TelemetryFrame]]] = {}
_JOBS: dict[str, AsyncJobRecord] = {}


def _synthesize_series(plant_id: str, points: int = 30) -> list[TelemetryFrame]:
    base_map = {"k-12": 142.5, "h-04": 198.0, "m-07": 86.4}
    base_tp = base_map.get(plant_id, 120.0)
    now_ms = int(time.time() * 1000)
    frames: list[TelemetryFrame] = []
    for idx in range(points):
        t = (now_ms // 1000 - (points - idx)) * 0.25
        frames.append(
            TelemetryFrame(
                plant_id=plant_id,
                timestamp_ms=now_ms - (points - idx) * 1000,
                throughput_tph=round(base_tp + math.sin(t) * 6.4, 2),
                kiln_temp_c=round(865.0 + math.cos(t * 0.6) * 14.2, 1),
                pressure_bar=round(4.15 + math.sin(t * 1.1) * 0.28, 2),
                energy_recovery_pct=round(84.2 + math.cos(t * 0.4) * 3.1, 1),
                cache_status="MISS",
            )
        )
    return frames


@app.get("/api/v2/plants/{plant_id}/telemetry", response_model=list[TelemetryFrame])
async def get_telemetry(plant_id: str) -> list[TelemetryFrame]:
    if plant_id not in {"k-12", "h-04", "m-07"}:
        raise HTTPException(status_code=404, detail="Unknown industrial plant ID")
    cache_key = f"plant:{plant_id}:series"
    cached = _TTL_CACHE.get(cache_key)
    now = time.monotonic()
    if cached and now - cached[0] < 5.0:
        return [frame.model_copy(update={"cache_status": "HIT"}) for frame in cached[1]]

    series = _synthesize_series(plant_id)
    _TTL_CACHE[cache_key] = (now, series)
    return series


@app.post("/api/v2/jobs", response_model=AsyncJobRecord, status_code=202)
async def enqueue_export_job(payload: AsyncJobRequest) -> AsyncJobRecord:
    job_id = f"job-{uuid.uuid4().hex[:8]}"
    record = AsyncJobRecord(
        job_id=job_id,
        plant_id=payload.plant_id,
        status="QUEUED",
        progress_pct=0,
        cache_key=f"export:{payload.plant_id}:{payload.window_minutes}m:{payload.export_format}",
    )
    _JOBS[job_id] = record

    async def _run_worker() -> None:
        _JOBS[job_id] = record.model_copy(update={"status": "PROCESSING", "progress_pct": 55})
        await asyncio.sleep(0.8)
        _JOBS[job_id] = record.model_copy(update={"status": "COMPLETED", "progress_pct": 100})

    asyncio.create_task(_run_worker())
    return record


@app.websocket("/ws/telemetry/{plant_id}")
async def websocket_telemetry(ws: WebSocket, plant_id: str) -> None:
    await ws.accept()
    try:
        while True:
            frame = _synthesize_series(plant_id, points=1)[0]
            await ws.send_json(frame.model_dump())
            await asyncio.sleep(0.5)
    except WebSocketDisconnect:
        return
