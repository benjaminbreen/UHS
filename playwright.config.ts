import { defineConfig } from "@playwright/test";
const baseURL = process.env.UHS_URL ?? process.env.UHS_BASE_URL ?? `http://127.0.0.1:${process.env.PORT ?? 5173}`;
const lowCpu = process.env.UHS_LOW_CPU === "1";
// Playwright's own disabled features plus MacAppCodeSignClone. Without it, installed
// Chrome leaves a 750 MB copy of itself in the temp folder after every run.
const chromeArgs = ["--disable-features=AvoidUnnecessaryBeforeUnloadCheckSync,DestroyProfileOnBrowserClose,DialMediaRouteProvider,GlobalMediaControls,HttpsUpgrades,LensOverlay,MediaRouter,PaintHolding,ThirdPartyStoragePartitioning,BlockOriginHeaderModificationOnRedirect,Translate,AutoDeElevate,OptimizationHints,MacAppCodeSignClone"];

export default defineConfig({
  testDir: "tests/browser",
  timeout: 180000,
  retries: 1,
  use: {
    // Another checkout's dev server may already hold 5173.
    baseURL,
    viewport: { width: 1440, height: 1000 },
    screenshot: "only-on-failure",
    trace: "retain-on-failure",
    video: lowCpu ? "off" : "retain-on-failure",
  },
  projects: [
    { name: "chromium", use: { browserName: "chromium", launchOptions: process.env.CHROME_PATH
      ? { executablePath: process.env.CHROME_PATH } : { channel: "chrome", args: chromeArgs } } },
    { name: "mobile-webkit", testMatch: /mobile\.spec\.ts/, use: { browserName: "webkit" } },
  ],
  // Browser worlds share one Vite server and substantial generation memory.
  workers: lowCpu ? 1 : 2,
  webServer: {
    command: "npm run dev",
    url: baseURL,
    reuseExistingServer: true,
    timeout: 120000,
    env: { ...process.env, UHS_OFFLINE: "1" },
  },
});
