import { cp, mkdir, rm } from "node:fs/promises";
import { existsSync } from "node:fs";
import path from "node:path";

const root = process.cwd();
const out = path.join(root, "dist");
const files = [
  "index.html",
  "styles.css",
  "game.js",
  "static.js",
  "portfolio-data.js",
  "lop.glb"
];

await rm(out, { recursive: true, force: true });
await mkdir(out, { recursive: true });

for (const file of files) {
  await cp(path.join(root, file), path.join(out, file));
}

const assets = path.join(root, "assets");
if (existsSync(assets)) {
  await cp(assets, path.join(out, "assets"), { recursive: true });
}

console.log("Built static site to dist/");
