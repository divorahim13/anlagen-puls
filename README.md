# AnlagenPuls · Next.js + FastAPI Industrial Telemetry Modernization

Live Demo: https://anlagen-puls.vercel.app

Portfolio: https://www.devdivo.my.id

## Overview

Modernized industrial plant telemetry cockpit demonstrating a migration from Flask/Plotly to Next.js 15 + React with WebSocket streaming, FastAPI TTL caching, and async worker queues.

## Stack & Modules

- **Core Stack:** Next.js 15, React 19, TypeScript, Tailwind CSS, Zod, Vitest, Playwright
- **Key Modules:** Live Telemetry Canvas, Async Worker Queue, Telemetry & Jobs API Routes

## Local Development & Verification

```bash
npm install
npm run dev         # Start local development server
npm run typecheck   # Strict TypeScript check
npm run lint        # ESLint verification
npm run test        # Vitest unit tests
npm run build       # Production Next.js build
npm run test:e2e    # Playwright end-to-end tests
```

---

Copyright (c) 2026 Divo Tarjono (devdivo.my.id)