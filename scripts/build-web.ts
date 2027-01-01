// Builds the static, installable site in dist/, used as is by the native shell.
import { cp, mkdir, readdir, rm } from "node:fs/promises";
import { $ } from "bun";

await rm("dist", { recursive: true, force: true });
await mkdir("dist", { recursive: true });

await $`cargo build --locked --release --package app-core --target wasm32-unknown-unknown`;
await $`.tools/bin/wasm-bindgen --target web --out-dir ui/pkg target/wasm32-unknown-unknown/release/app_core.wasm`;
await $`bun build ui/main.ts --outdir dist --target browser --minify`;
for (const file of ["ui/index.html", "ui/style.css", "ui/manifest.webmanifest"]) {
  await cp(file, `dist/${file.slice("ui/".length)}`);
}
await cp("ui/pkg/app_core_bg.wasm", "dist/app_core_bg.wasm");
await $`bun x tauri icon ui/icon.svg --output dist/.icons --png 192 --png 512`;
await cp("dist/.icons/192x192.png", "dist/icon-192.png");
await cp("dist/.icons/512x512.png", "dist/icon-512.png");
await rm("dist/.icons", { recursive: true });

// The cache name changes with any file, so an installed site picks up each release.
const files = (await readdir("dist")).sort();
const hash = new Bun.CryptoHasher("sha256");
for (const file of files) {
  hash.update(file);
  hash.update(await Bun.file(`dist/${file}`).arrayBuffer());
}
const template = await Bun.file("ui/sw.js").text();
await Bun.write(
  "dist/sw.js",
  template
    .replace("__VERSION__", hash.digest("hex").slice(0, 16))
    .replace("__FILES__", JSON.stringify(["./", ...files.map((file) => `./${file}`)])),
);
