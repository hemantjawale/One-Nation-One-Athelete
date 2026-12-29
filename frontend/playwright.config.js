import { defineConfig } from "@playwright/test";
import { mkdtempSync } from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";

const baseURL = "http://127.0.0.1:4179";
export default defineConfig({
  testDir: "./tests",
  timeout: 60000,
  workers: 1,
  reporter: "list",
  use: {
    baseURL,
    headless: true,
    viewport: { width: 1440, height: 960 },
    reducedMotion: "reduce",
    screenshot: "only-on-failure",
    actionTimeout: 6000,
  },
  webServer: {
    command: "node ../backend/src/index.js",
    url: baseURL + "/api/health",
    env: {
      PORT: "4179",
      NODE_ENV: "test",
      MONGODB_URI: "",
      DOTENV_CONFIG_PATH: ".env.e2e-disabled",
      DATA_DIR: (process.env.ONONA_E2E_DIR ||= mkdtempSync(
        path.join(tmpdir(), "onona-browser-"),
      )),
    },
  },
});
