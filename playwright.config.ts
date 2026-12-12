import fs from "node:fs";
import path from "node:path";
import { defineConfig } from "@playwright/test";

const cachedHeadless = process.env.LOCALAPPDATA
  ? path.join(
      process.env.LOCALAPPDATA,
      "ms-playwright",
      "chromium_headless_shell-1234",
      "chrome-headless-shell-win64",
      "chrome-headless-shell.exe",
    )
  : "";

export default defineConfig({
  testDir: "./tests",
  timeout: 45_000,
  use: {
    baseURL: "http://127.0.0.1:3107",
    headless: true,
    ...(cachedHeadless && fs.existsSync(cachedHeadless)
      ? { launchOptions: { executablePath: cachedHeadless } }
      : {}),
  },
  webServer: {
    command: "npx next start -H 127.0.0.1 -p 3107",
    url: "http://127.0.0.1:3107",
    reuseExistingServer: false,
    timeout: 60_000,
  },
});
