import fs from "node:fs";
import path from "node:path";
import { pathToFileURL } from "node:url";

const rootDir = process.cwd();
const videoEntry = path.join(rootDir, "dist-lib", "video.js");

if (!fs.existsSync(videoEntry)) {
  console.error("dist-lib/video.js not found. Run vite build --config vite.lib.config.ts first.");
  process.exit(1);
}

const mod = await import(pathToFileURL(videoEntry).href);
const payload = {
  schemaVersion: "4.0.0",
  generator: "voxel-mc-ui/video",
  generatedAt: "deterministic",
  aspectRatios: mod.VIDEO_ASPECT_SPECS,
  archetypes: mod.VOXEL_VIDEO_CATALOG,
  presets: Object.keys(mod.VOXEL_VIDEO_PRESETS),
};

const json = JSON.stringify(payload, null, 2) + "\n";
const distTarget = path.join(rootDir, "dist-lib", "video-catalog.json");
const publicTarget = path.join(rootDir, "public", "video-catalog.json");

fs.writeFileSync(distTarget, json, "utf8");
fs.mkdirSync(path.dirname(publicTarget), { recursive: true });
fs.writeFileSync(publicTarget, json, "utf8");

console.log(`Emitted video-catalog.json (${payload.archetypes.length} archetypes) -> dist-lib/ & public/`);
