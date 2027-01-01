import init, { greet } from "./pkg/app_core.js";

function element<T extends HTMLElement>(id: string, type: new () => T): T {
  const found = document.getElementById(id);
  if (!(found instanceof type)) {
    throw new Error(`missing #${id}`);
  }
  return found;
}

async function start(): Promise<void> {
  const form = element("form", HTMLFormElement);
  const input = element("name", HTMLInputElement);
  const button = element("greet", HTMLButtonElement);
  const output = element("greeting", HTMLParagraphElement);

  await init({ module_or_path: "./app_core_bg.wasm" });
  form.addEventListener("submit", (event) => {
    event.preventDefault();
    output.textContent = greet(input.value);
  });
  button.disabled = false;

  // The native shell already ships its files: offline caching is for the web only.
  if (!("__TAURI_INTERNALS__" in window) && "serviceWorker" in navigator) {
    await navigator.serviceWorker.register("./sw.js");
  }
}

start().catch((error: unknown) => {
  console.error(error);
  element("greeting", HTMLParagraphElement).textContent = "L'application n'a pas pu démarrer.";
});
