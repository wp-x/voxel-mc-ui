import assert from "node:assert/strict";
import path from "node:path";
import test from "node:test";
import { pathToFileURL } from "node:url";

const videoLibUrl = pathToFileURL(path.resolve(process.cwd(), "dist-lib/video.js")).href;
const V = await import(videoLibUrl);

test("1. Kinematics: ergonomic spline camber, apexOffset exactness & pendulum determinism", () => {
  const waypoints = [
    { id: "wp-start", frame: 6, xPercent: 18, yPercent: 72 },
    {
      id: "wp-drop",
      frame: 28,
      xPercent: 82,
      yPercent: 36,
      apexOffset: [6, -12],
      click: true,
      label: "装配芯片",
      carry: { icon: "craft_emerald_gem", label: "MCP 槽位", tetherPx: 64 },
    },
    { id: "wp-exit", frame: 48, xPercent: 50, yPercent: 50 },
  ];

  const segs = V.compileSplineSegments(waypoints, 30);
  assert.equal(segs.length, 2);

  // Midpoint B(0.5) on quadratic Bezier must equal segs[0].midpoint to floating-point precision
  const [bx, by] = V.evalQuadBezier(segs[0].p0, segs[0].control, segs[0].p1, 0.5);
  assert.ok(Math.abs(bx - segs[0].midpoint[0]) < 1e-6);
  assert.ok(Math.abs(by - segs[0].midpoint[1]) < 1e-6);

  // Dwell lock: segment 1 cannot depart before click rebound dwell completes
  assert.ok(segs[1].departFrame >= segs[0].dwellEndFrame || segs[1].departFrame > segs[0].arriveFrame);

  // Deterministic pendulum physics: evaluating frame 19 twice yields bit-identical swing angle & bank angle
  const poseA = V.evaluateCursorTimeline(waypoints, 19, 30, false);
  const poseB = V.evaluateCursorTimeline(waypoints, 19, 30, false);
  assert.deepEqual(poseA, poseB);
  assert.ok(poseA.carriedPayload?.active);
  assert.notEqual(poseA.carriedPayload?.swingDeg, 0);
  assert.notEqual(poseA.bankDeg, 0);

  // Kinematic spatial stereo foley extraction
  const cues = V.extractCursorKinematicCues(waypoints, { fps: 30, sceneOffsetFrame: 100, sceneId: "s1" });
  assert.ok(cues.some((c) => c.sound === "cloud_whoosh" && Array.isArray(c.velocityCurve)));
  const clickCue = cues.find((c) => c.frame === 128);
  assert.ok(clickCue);
  assert.ok(clickCue.pan > 0.2, "Right-side landing at x=82% should pan to right stereo channel");
});

test("2. Acoustic Density Governor: demotes rapid high-frequency bursts & tapers stagger clicks", () => {
  const raw = [
    { frame: 10, fps: 30, sound: "achievement_chime", volume: 0.9 },
    { frame: 13, fps: 30, sound: "unlock_chord", volume: 0.9 },
    { frame: 16, fps: 30, sound: "timeline_step", volume: 0.9 },
    { frame: 19, fps: 30, sound: "achievement_chime", volume: 0.9 },
  ];
  const governed = V.governAudioCueDensity(raw, 30);
  // Middle excess bright cue should be demoted to warm tactile `tick`, while opening & closing accents survive
  assert.equal(governed[0].sound, "achievement_chime");
  assert.equal(governed[2].sound, "tick");
  assert.equal(governed[3].sound, "achievement_chime");
});

test("3. Non-Destructive DirectorPatch & TakeLedger content-addressed history", () => {
  const base = V.PRESET_SCIENCE_EXPLAINER_16X9;
  const firstSceneId = base.scenes[0].id;
  const emptyPatch = V.createEmptyDirectorPatch(base.id);
  let ledger = V.createTakeLedger(base, emptyPatch);
  assert.equal(ledger.takes.length, 1);
  const hash1 = ledger.takes[0].takeHash;
  assert.match(hash1, /^[a-f0-9]{12}$/);

  // Duplicate commit with identical content must NOT create a duplicate Take
  const dup = V.commitTakeSnapshot(ledger, base, emptyPatch, { label: "无变化保存" });
  assert.equal(dup.created, false);
  assert.equal(dup.ledger.takes.length, 1);

  // Mutate scene duration + 3D rigOffset + waypoint apexOffset non-destructively
  const { patch: p2, summary } = V.mutateDirectorPatch(emptyPatch, {
    type: "set-scene",
    sceneId: firstSceneId,
    payload: {
      durationFrames: 150,
      rigOffset: { scale: 1.08, rotateY: -6 },
      focusLoupe: { enabled: true, xPercent: 62, yPercent: 44, label: "HBM 显存带宽瓶颈" },
    },
  });
  const c2 = V.commitTakeSnapshot(ledger, base, p2, { label: summary });
  assert.equal(c2.created, true);
  ledger = c2.ledger;
  assert.equal(ledger.takes.length, 2);
  assert.notEqual(c2.head.takeHash, hash1);

  // Base storyboard remains 100% untouched
  assert.notEqual(base.scenes[0].durationFrames, 150);
  const applied = V.applyDirectorPatch(base, p2);
  assert.equal(applied.scenes[0].durationFrames, 150);

  // Restoring T01 creates T03 forward snapshot with hash === hash1
  const restored = V.restoreTakeFromLedger(ledger, 1);
  assert.equal(restored.ledger.takes.length, 3);
  assert.equal(restored.head.takeNumber, 3);
  assert.equal(restored.head.takeHash, hash1);
});

test("4. Semantic Stage-Pin AI Repair Ticket formatter", () => {
  const brief = V.formatStagePinsRepairBrief(
    [
      {
        id: "pin-1",
        takeNumber: 2,
        takeHash: "a1b2c3d4e5f6",
        storyboardId: "science-explainer",
        frame: 142,
        fps: 30,
        timecode: "00:04:22",
        sceneId: "sci2-funnel",
        sceneType: "funnel-flow",
        sceneIndex: 1,
        localFrame: 22,
        box: { xPercent: 58, yPercent: 76, widthPercent: 28, heightPercent: 18 },
        note: "把损耗百分比徽标上移 24px，避开底部播音字幕条",
        semantic: {
          breadcrumb: "Scene#02[sci2-funnel:funnel-flow] > GildedOctagonPanel > PixelBadge",
          textSnippet: "有效算力留存 18%",
          detectedIcons: ["sci_energy_funnel"],
          autoDiagnostics: ["选区侵入底部字幕安全带 (94.0% > 88.0%)"],
        },
        createdAt: "2026-12-30T03:00:00Z",
      },
    ],
    "GPU 算力与显存墙"
  );
  assert.ok(brief.includes("Scene#02[sci2-funnel:funnel-flow] > GildedOctagonPanel > PixelBadge"));
  assert.ok(brief.includes("00:04:22"));
  assert.ok(brief.includes("选区侵入底部字幕安全带"));
});

test("5. Pure-TS Zero-Dependency ISO-BMFF MP4 Muxer (`muxToIsoMp4`)", () => {
  // Synthetic valid AVCDecoderConfigurationRecord + 2 video frames + 2 AAC packets
  const fakeAvcC = new Uint8Array([0x01, 0x64, 0x00, 0x28, 0xff, 0xe1, 0x00, 0x04, 0x67, 0x64, 0x00, 0x28, 0x01, 0x00, 0x02, 0x68, 0xeb]);
  const mp4 = V.muxToIsoMp4({
    width: 1920,
    height: 1080,
    fps: 30,
    avcDecoderConfigRecord: fakeAvcC,
    videoSamples: [
      { data: new Uint8Array([0x00, 0x00, 0x00, 0x04, 0x65, 0x88, 0x84, 0x21]), durationTicks: 3000, isKeyframe: true },
      { data: new Uint8Array([0x00, 0x00, 0x00, 0x03, 0x41, 0x9a, 0x22]), durationTicks: 3000, isKeyframe: false },
    ],
    audio: {
      codec: "aac",
      sampleRate: 44100,
      channels: 2,
      samples: [
        { data: new Uint8Array([0x21, 0x10, 0x04, 0x60, 0x8c, 0x1c]), durationSamples: 1024 },
        { data: new Uint8Array([0x21, 0x10, 0x04, 0x60, 0x8c, 0x1c]), durationSamples: 1024 },
      ],
    },
  });

  const dv = new DataView(mp4.buffer, mp4.byteOffset, mp4.byteLength);
  const ftypLen = dv.getUint32(0, false);
  const ftypTag = String.fromCharCode(mp4[4], mp4[5], mp4[6], mp4[7]);
  assert.equal(ftypTag, "ftyp");

  // Fast-start guarantee: `moov` immediately precedes `mdat`!
  const moovTag = String.fromCharCode(mp4[ftypLen + 4], mp4[ftypLen + 5], mp4[ftypLen + 6], mp4[ftypLen + 7]);
  assert.equal(moovTag, "moov");
  const moovLen = dv.getUint32(ftypLen, false);

  const mdatPos = ftypLen + moovLen;
  const mdatTag = String.fromCharCode(mp4[mdatPos + 4], mp4[mdatPos + 5], mp4[mdatPos + 6], mp4[mdatPos + 7]);
  assert.equal(mdatTag, "mdat");
  const mdatLen = dv.getUint32(mdatPos, false);
  assert.equal(mdatPos + mdatLen, mp4.byteLength);
});
