// Installs, inside the project, the one tool cargo and bun do not provide.
import { $ } from "bun";

// Same version as the `wasm-bindgen` dependency of core/Cargo.toml, by construction.
const manifest = await Bun.file("core/Cargo.toml").text();
const version = /^wasm-bindgen = "=([\d.]+)"$/m.exec(manifest)?.[1];
if (version === undefined) {
  throw new Error("core/Cargo.toml must pin wasm-bindgen with =X.Y.Z");
}
await $`cargo install wasm-bindgen-cli --version ${version} --locked --root .tools`;
