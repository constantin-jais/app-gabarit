// The built site in a real browser: the action, installability, then offline.
import { afterAll, beforeAll, expect, test } from "bun:test";
import { type Browser, chromium, type Page } from "playwright";

let server: ReturnType<typeof Bun.serve>;
let browser: Browser;
let page: Page;
const errors: string[] = [];

beforeAll(async () => {
  server = Bun.serve({
    hostname: "127.0.0.1",
    port: 0,
    async fetch(request) {
      const { pathname } = new URL(request.url);
      const file = Bun.file(`dist${pathname === "/" ? "/index.html" : pathname}`);
      return (await file.exists()) ? new Response(file) : new Response(null, { status: 404 });
    },
  });
  browser = await chromium.launch({ channel: "chromium" });
  page = await browser.newPage();
  page.on("console", (message) => {
    if (message.type() === "error") errors.push(message.text());
  });
  page.on("pageerror", (error) => errors.push(error.message));
  await page.goto(server.url.href);
}, 60_000);

afterAll(async () => {
  await browser?.close();
  await server?.stop(true);
});

async function greet(name: string): Promise<string | null> {
  await page.fill("#name", name);
  await page.click("#greet");
  return page.textContent("#greeting");
}

test("the button calls the core", async () => {
  expect(await greet("  Ada ")).toBe("Bonjour, Ada !");
});

test("the browser finds the site installable", async () => {
  await page.evaluate(() => navigator.serviceWorker.ready.then(() => null));
  const session = await page.context().newCDPSession(page);
  const { installabilityErrors } = await session.send("Page.getInstallabilityErrors");
  // A fresh test profile is "in incognito" for Chromium: unrelated to the site.
  const real = installabilityErrors.filter((error) => error.errorId !== "in-incognito");
  expect(real).toEqual([]);
});

test("the site still works offline, without console errors", async () => {
  await page.context().setOffline(true);
  await page.reload();
  expect(await greet("Grace")).toBe("Bonjour, Grace !");
  expect(errors).toEqual([]);
});
