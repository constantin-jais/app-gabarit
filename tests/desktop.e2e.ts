// The packaged binary, driven through WebDriver (Linux and Windows only).
// Needs tauri-driver, and WebKitWebDriver or msedgedriver.
import { afterAll, beforeAll, expect, test } from "bun:test";

const application = process.env.APP_BINARY;
const driverUrl = "http://127.0.0.1:4444";
let driver: ReturnType<typeof Bun.spawn> | undefined;
let session: string | undefined;

async function call(method: string, path: string, body?: unknown): Promise<unknown> {
  const response = await fetch(`${driverUrl}${path}`, {
    method,
    headers: { "content-type": "application/json" },
    body: body === undefined ? undefined : JSON.stringify(body),
  });
  const payload = (await response.json()) as { value: unknown };
  if (!response.ok) throw new Error(`${method} ${path}: ${JSON.stringify(payload.value)}`);
  return payload.value;
}

async function find(selector: string): Promise<string> {
  const value = await call("POST", `/session/${session}/element`, {
    using: "css selector",
    value: selector,
  });
  const id = Object.values(value as Record<string, string>)[0];
  if (id === undefined) throw new Error(`no element ${selector}`);
  return id;
}

async function until(check: () => Promise<boolean>): Promise<void> {
  const deadline = Date.now() + 30_000;
  while (!(await check().catch(() => false))) {
    if (Date.now() > deadline) throw new Error("timed out");
    await Bun.sleep(200);
  }
}

beforeAll(async () => {
  if (!application) throw new Error("APP_BINARY must name the packaged binary");
  const native = process.env.NATIVE_DRIVER;
  driver = Bun.spawn(["tauri-driver", ...(native ? ["--native-driver", native] : [])], {
    stdout: "inherit",
    stderr: "inherit",
  });
  await until(async () => (await fetch(`${driverUrl}/status`)).ok);
  const value = await call("POST", "/session", {
    capabilities: { alwaysMatch: { "tauri:options": { application } } },
  });
  session = (value as { sessionId: string }).sessionId;
}, 60_000);

afterAll(async () => {
  if (session) await call("DELETE", `/session/${session}`).catch(() => undefined);
  driver?.kill();
});

test("the button calls the core", async () => {
  await until(async () => {
    const button = await find("#greet");
    return (await call("GET", `/session/${session}/element/${button}/enabled`)) === true;
  });
  await call("POST", `/session/${session}/element/${await find("#name")}/value`, {
    text: "  Ada ",
  });
  await call("POST", `/session/${session}/element/${await find("#greet")}/click`, {});
  const output = await find("#greeting");
  await until(async () => (await call("GET", `/session/${session}/element/${output}/text`)) !== "");
  expect(await call("GET", `/session/${session}/element/${output}/text`)).toBe("Bonjour, Ada !");
}, 60_000);
