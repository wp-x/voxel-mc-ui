import React, { useEffect, useMemo, useRef, useState } from "react";
import {
  PRESET_CLAUDE_CODE_REVIEW,
  StoryboardPlayer,
  VOXEL_VIDEO_PRESETS,
  applyDirectorPatch,
  muxToIsoMp4,
  type BiomeThemeId,
  type DirectorPatchSpec,
  type EncodedAudioSample,
  type EncodedVideoSample,
  type VideoAspectRatio,
  type VoxelVideoStoryboard,
} from "../lib";

interface RenderPayload {
  storyboard?: VoxelVideoStoryboard;
  patch?: DirectorPatchSpec | null;
  preset?: string;
  aspectRatio?: VideoAspectRatio;
  theme?: BiomeThemeId;
  showSafeZone?: boolean;
  showPresenter?: boolean;
  showSubtitles?: boolean;
  fps?: number;
}

interface ActiveWebCodecsSession {
  width: number;
  height: number;
  fps: number;
  videoEncoder: VideoEncoder;
  avcDecoderConfig: Uint8Array | null;
  videoSamples: EncodedVideoSample[];
  audioPayload?: {
    codec: "aac" | "opus";
    sampleRate: number;
    channels: number;
    decoderDescription?: Uint8Array;
    samples: EncodedAudioSample[];
  };
}

function uint8ToBase64(bytes: Uint8Array): string {
  let binary = "";
  const chunk = 0x8000;
  for (let i = 0; i < bytes.length; i += chunk) {
    binary += String.fromCharCode(...bytes.subarray(i, i + chunk));
  }
  return btoa(binary);
}

function base64ToUint8(b64: string): Uint8Array {
  const bin = atob(b64);
  const out = new Uint8Array(bin.length);
  for (let i = 0; i < bin.length; i++) out[i] = bin.charCodeAt(i);
  return out;
}

declare global {
  interface Window {
    __VOXEL_VIDEO_HARNESS__?: {
      setPayload: (payload: RenderPayload) => void;
      setFrame: (frame: number) => void;
      getMeta: () => {
        id: string;
        aspectRatio: VideoAspectRatio;
        theme: BiomeThemeId;
        fps: number;
        totalFrames: number;
        width: number;
        height: number;
        frame: number;
      };
      initWebCodecsMp4: (opts: {
        width: number;
        height: number;
        fps: number;
        wavBase64?: string;
      }) => Promise<{ ok: boolean; audioCodec?: string }>;
      pushPngFrameToWebCodecs: (
        pngBase64: string,
        frameIndex: number,
        keyFrame: boolean
      ) => Promise<void>;
      finalizeWebCodecsMp4Base64: () => Promise<string>;
    };
  }
}

export const VideoRenderHarness: React.FC = () => {
  const [payload, setPayloadState] = useState<RenderPayload>(() => {
    const params = new URLSearchParams(window.location.search);
    const presetKey = params.get("preset") ?? "claude-review";
    const aspect = params.get("aspect") as VideoAspectRatio | null;
    const theme = params.get("theme") as BiomeThemeId | null;
    const showSafeZone = params.get("safezone") === "1";
    const showPresenter =
      params.get("presenter") === "1"
        ? true
        : params.get("presenter") === "0"
          ? false
          : undefined;
    const showSubtitles =
      params.get("subtitles") === "1"
        ? true
        : params.get("subtitles") === "0"
          ? false
          : undefined;
    const fpsParam = Number(params.get("fps") ?? 0);
    return {
      preset: presetKey,
      aspectRatio: aspect ?? undefined,
      theme: theme ?? undefined,
      showSafeZone,
      showPresenter,
      showSubtitles,
      fps: fpsParam > 0 ? fpsParam : undefined,
    };
  });
  const [frame, setFrame] = useState(0);
  const wcSessionRef = useRef<ActiveWebCodecsSession | null>(null);

  const rawStoryboard =
    payload.storyboard ??
    (payload.preset ? VOXEL_VIDEO_PRESETS[payload.preset] : undefined) ??
    PRESET_CLAUDE_CODE_REVIEW;

  const effectiveStoryboard = useMemo(
    () => (payload.patch ? applyDirectorPatch(rawStoryboard, payload.patch) : rawStoryboard),
    [rawStoryboard, payload.patch]
  );

  const aspectRatio = payload.aspectRatio ?? effectiveStoryboard.aspectRatio;
  const theme = payload.theme ?? effectiveStoryboard.theme;
  const fps = payload.fps ?? effectiveStoryboard.fps ?? 30;
  const totalFrames = effectiveStoryboard.scenes.reduce(
    (s, sc) => s + Math.max(1, sc.durationFrames),
    0
  );
  const width =
    aspectRatio === "9:16" ? 1080 : aspectRatio === "4:3" ? 1440 : aspectRatio === "1:1" ? 1080 : 1920;
  const height = aspectRatio === "9:16" ? 1920 : 1080;

  useEffect(() => {
    document.body.style.margin = "0";
    document.body.style.padding = "0";
    document.body.style.overflow = "hidden";
    document.body.style.background = "#000000";
  }, []);

  useEffect(() => {
    window.__VOXEL_VIDEO_HARNESS__ = {
      setPayload: (next) => {
        setPayloadState(next);
        setFrame(0);
      },
      setFrame: (f) => {
        setFrame(Math.max(0, f));
      },
      getMeta: () => ({
        id: effectiveStoryboard.id,
        aspectRatio,
        theme,
        fps,
        totalFrames,
        width,
        height,
        frame,
      }),
      initWebCodecsMp4: async ({ width: outW, height: outH, fps: outFps, wavBase64 }) => {
        if (typeof VideoEncoder === "undefined") {
          throw new Error("WebCodecs VideoEncoder unavailable in this Chromium build");
        }
        const videoSamples: EncodedVideoSample[] = [];
        let avcConfig: Uint8Array | null = null;
        const durationTicks = Math.round(90000 / outFps);

        // Select highest supported AVC level for target dimensions
        const codecCandidates = ["avc1.640034", "avc1.640028", "avc1.4d002a", "avc1.42001f"];
        let chosenCodec = codecCandidates[1];
        for (const c of codecCandidates) {
          const sup = await VideoEncoder.isConfigSupported({
            codec: c,
            width: outW,
            height: outH,
            bitrate: Math.round(Math.max(5_000_000, outW * outH * outFps * 0.22)),
            framerate: outFps,
            avc: { format: "avc" },
          }).catch(() => ({ supported: false }));
          if (sup.supported) {
            chosenCodec = c;
            break;
          }
        }

        const videoEncoder = new VideoEncoder({
          output: (chunk, meta) => {
            if (meta?.decoderConfig?.description) {
              const desc = meta.decoderConfig.description;
              avcConfig = ArrayBuffer.isView(desc)
                ? new Uint8Array(desc.buffer, desc.byteOffset, desc.byteLength).slice()
                : new Uint8Array(desc as ArrayBuffer).slice();
            }
            const data = new Uint8Array(chunk.byteLength);
            chunk.copyTo(data);
            videoSamples.push({
              data,
              durationTicks,
              isKeyframe: chunk.type === "key",
            });
          },
          error: (e) => {
            console.error("WebCodecs VideoEncoder error:", e);
          },
        });

        videoEncoder.configure({
          codec: chosenCodec,
          width: outW,
          height: outH,
          bitrate: Math.round(Math.max(5_000_000, outW * outH * outFps * 0.22)),
          framerate: outFps,
          avc: { format: "avc" },
        });

        let audioPayload: ActiveWebCodecsSession["audioPayload"];
        if (wavBase64 && typeof AudioEncoder !== "undefined" && typeof AudioData !== "undefined") {
          const wavBytes = base64ToUint8(wavBase64);
          const dv = new DataView(wavBytes.buffer, wavBytes.byteOffset, wavBytes.byteLength);
          const channels = dv.getUint16(22, true);
          const sampleRate = dv.getUint32(24, true);
          const pcmBytes = wavBytes.byteLength - 44;
          const totalFramesPcm = Math.floor(pcmBytes / (channels * 2));

          // Probe OS hardware AAC-LC (`mp4a.40.2`) first, then fallback to universal `opus` in ISO-BMFF MP4
          let audioCodec: "aac" | "opus" | null = null;
          let targetRate = sampleRate;
          const aacSup = await AudioEncoder.isConfigSupported({
            codec: "mp4a.40.2",
            sampleRate,
            numberOfChannels: channels,
            bitrate: 192000,
          }).catch(() => ({ supported: false }));

          if (aacSup.supported) {
            audioCodec = "aac";
          } else {
            const opusSup = await AudioEncoder.isConfigSupported({
              codec: "opus",
              sampleRate: 48000,
              numberOfChannels: channels,
              bitrate: 160000,
            }).catch(() => ({ supported: false }));
            if (opusSup.supported) {
              audioCodec = "opus";
              targetRate = 48000;
            }
          }

          if (audioCodec) {
            const audioSamples: EncodedAudioSample[] = [];
            let audioDesc: Uint8Array | undefined;
            const packetSamples = audioCodec === "aac" ? 1024 : 960;

            const audioEncoder = new AudioEncoder({
              output: (chunk, meta) => {
                if (meta?.decoderConfig?.description) {
                  const d = meta.decoderConfig.description;
                  audioDesc = ArrayBuffer.isView(d)
                    ? new Uint8Array(d.buffer, d.byteOffset, d.byteLength).slice()
                    : new Uint8Array(d as ArrayBuffer).slice();
                }
                const data = new Uint8Array(chunk.byteLength);
                chunk.copyTo(data);
                const durSamples =
                  chunk.duration && chunk.duration > 0
                    ? Math.max(1, Math.round((chunk.duration / 1_000_000) * targetRate))
                    : packetSamples;
                audioSamples.push({ data, durationSamples: durSamples });
              },
              error: (e) => console.warn("AudioEncoder warning:", e),
            });

            audioEncoder.configure({
              codec: audioCodec === "aac" ? "mp4a.40.2" : "opus",
              sampleRate: targetRate,
              numberOfChannels: channels,
              bitrate: audioCodec === "aac" ? 192000 : 160000,
            });

            // Convert 16-bit interleaved PCM WAV (resample linearly if Opus requires 48kHz)
            const outFramesPcm =
              targetRate === sampleRate
                ? totalFramesPcm
                : Math.floor((totalFramesPcm * targetRate) / sampleRate);
            const planar = new Float32Array(outFramesPcm * channels);
            for (let ch = 0; ch < channels; ch++) {
              const chOffset = ch * outFramesPcm;
              for (let i = 0; i < outFramesPcm; i++) {
                const srcPos = targetRate === sampleRate ? i : (i * sampleRate) / targetRate;
                const idx = Math.min(totalFramesPcm - 1, Math.floor(srcPos));
                const s16 = dv.getInt16(44 + (idx * channels + ch) * 2, true);
                planar[chOffset + i] = s16 / 32768;
              }
            }

            const blockFrames = targetRate; // feed 1-second planar f32 blocks
            for (let start = 0; start < outFramesPcm; start += blockFrames) {
              const count = Math.min(blockFrames, outFramesPcm - start);
              const subPlanar = new Float32Array(count * channels);
              for (let ch = 0; ch < channels; ch++) {
                subPlanar.set(
                  planar.subarray(ch * outFramesPcm + start, ch * outFramesPcm + start + count),
                  ch * count
                );
              }
              const ad = new AudioData({
                format: "f32-planar",
                sampleRate: targetRate,
                numberOfFrames: count,
                numberOfChannels: channels,
                timestamp: Math.round((start / targetRate) * 1_000_000),
                data: subPlanar,
              });
              audioEncoder.encode(ad);
              ad.close();
            }

            await audioEncoder.flush();
            audioEncoder.close();
            if (audioSamples.length > 0) {
              audioPayload = {
                codec: audioCodec,
                sampleRate: targetRate,
                channels,
                decoderDescription: audioDesc,
                samples: audioSamples,
              };
            }
          }
        }

        wcSessionRef.current = {
          width: outW,
          height: outH,
          fps: outFps,
          videoEncoder,
          get avcDecoderConfig() {
            return avcConfig;
          },
          set avcDecoderConfig(val) {
            avcConfig = val;
          },
          videoSamples,
          audioPayload,
        };

        return { ok: true, audioCodec: audioPayload?.codec };
      },
      pushPngFrameToWebCodecs: async (pngBase64, frameIndex, keyFrame) => {
        const sess = wcSessionRef.current;
        if (!sess) throw new Error("WebCodecs session not initialized");
        const bytes = base64ToUint8(pngBase64);
        const blob = new Blob([bytes.buffer as ArrayBuffer], { type: "image/png" });
        const bitmap = await createImageBitmap(blob, {
          resizeWidth: sess.width,
          resizeHeight: sess.height,
          resizeQuality: "high",
        });
        const vf = new VideoFrame(bitmap, {
          timestamp: Math.round((frameIndex / sess.fps) * 1_000_000),
          duration: Math.round((1 / sess.fps) * 1_000_000),
        });
        sess.videoEncoder.encode(vf, { keyFrame });
        vf.close();
        bitmap.close();
      },
      finalizeWebCodecsMp4Base64: async () => {
        const sess = wcSessionRef.current;
        if (!sess) throw new Error("WebCodecs session not initialized");
        await sess.videoEncoder.flush();
        sess.videoEncoder.close();
        if (!sess.avcDecoderConfig) {
          throw new Error("VideoEncoder did not emit avcC decoderConfig");
        }
        const mp4Bytes = muxToIsoMp4({
          width: sess.width,
          height: sess.height,
          fps: sess.fps,
          avcDecoderConfigRecord: sess.avcDecoderConfig,
          videoSamples: sess.videoSamples,
          audio: sess.audioPayload,
        });
        wcSessionRef.current = null;
        return uint8ToBase64(mp4Bytes);
      },
    };
  }, [effectiveStoryboard, aspectRatio, theme, fps, totalFrames, width, height, frame]);

  return (
    <div style={{ width, height, overflow: "hidden", margin: 0, padding: 0 }}>
      <StoryboardPlayer
        storyboard={rawStoryboard}
        patch={payload.patch}
        aspectRatio={aspectRatio}
        theme={theme}
        fps={fps}
        frame={frame}
        showSafeZone={Boolean(payload.showSafeZone)}
        showPresenter={payload.showPresenter}
        showSubtitles={payload.showSubtitles}
        fixedViewport
      />
    </div>
  );
};
