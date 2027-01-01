// The installed binary on Windows, driven through the WebView2 debugging port.
// The port is opened by the caller with a machine policy: see the `windows` job
// of .github/workflows/platforms.yml. Do not set that policy on a workstation.
import { afterAll, beforeAll, expect, test } from "bun:test";
import { $ } from "bun";
import { type Browser, chromium } from "playwright";

const application = process.env.APP_BINARY;
let app: ReturnType<typeof Bun.spawn> | undefined;
let browser: Browser | undefined;

async function connect(): Promise<Browser> {
  const deadline = Date.now() + 30_000;
  for (;;) {
    try {
      return await chromium.connectOverCDP("http://127.0.0.1:9222", { timeout: 5_000 });
    } catch (error) {
      if (Date.now() > deadline) throw error;
      await Bun.sleep(500);
    }
  }
}

beforeAll(async () => {
  if (!application) throw new Error("APP_BINARY must name the installed binary");
  app = Bun.spawn([application]);
  browser = await connect();
  console.log(`WebView2 ${browser.version()}`);
}, 60_000);

afterAll(async () => {
  if (app) {
    // State of the process (running, not responding, window title), for the job log.
    console.log(await $`tasklist /v /fo list /fi ${`PID eq ${app.pid}`}`.text());
  }
  await browser?.close().catch(() => undefined);
  app?.kill();
});

test("the button calls the core", async () => {
  const context = browser?.contexts()[0];
  if (!context) throw new Error("the application exposes no browser context");
  // The port answers before the webview has created its page.
  const page = context.pages()[0] ?? (await context.waitForEvent("page"));
  await page.locator("#name").fill("  Ada ");
  await page.locator("#greet").click();
  const output = page.locator("#greeting");
  await output.filter({ hasText: /./ }).waitFor();
  expect(await output.textContent()).toBe("Bonjour, Ada !");
}, 60_000);
