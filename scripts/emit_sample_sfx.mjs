#!/usr/bin/env node
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";

const rootDir = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const videoMod = await import(pathToFileURL(path.join(rootDir, "dist-lib/video.js")).href);

const outDir = path.join(rootDir, "public/sfx");
fs.mkdirSync(outDir, { recursive: true });

for (const [key, storyboard] of Object.entries(videoMod.VOXEL_VIDEO_PRESETS)) {
  const cues = videoMod.extractStoryboardAudioCues(storyboard);
  const bgmStyle = videoMod.resolveStoryboardBgmStyle(storyboard);
  const wavBytes = videoMod.mixStoryboardSoundtrackToWav(storyboard, {
    bgmStyle,
    bgmVolume: storyboard.audio?.bgmVolume ?? 0.62,
    uiVolume: storyboard.audio?.uiVolume ?? 0.6,
    sfxVolume: storyboard.audio?.sfxVolume ?? 0.86,
  });
  const outFile = path.join(outDir, `${key}.wav`);
  fs.writeFileSync(outFile, wavBytes);
  console.log(
    `Emitted ${path.relative(rootDir, outFile)} [style=${bgmStyle}, ${cues.length} SFX cues, stereo 44.1kHz, ${(wavBytes.length / 1024).toFixed(1)} KB]`
  );
}
