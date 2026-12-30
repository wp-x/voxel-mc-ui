/**
 * Headless Director Kernel — Pure TypeScript Zero-Dependency ISO-BMFF (MP4) Muxer
 *
 * 100% clean-room MIT implementation of ISO/IEC 14496-12 & 14496-15 container muxing:
 * - Zero MPL-2.0 or LGPL third-party runtime dependencies.
 * - Muxes WebCodecs `EncodedVideoChunk` (H.264 / `avc1` with `avcC` decoder config)
 *   + optional WebCodecs `EncodedAudioChunk` (AAC-LC `mp4a` with `esds` OR Opus `Opus` with `dOps`)
 *   into a standard, fast-start (`ftyp` + `moov` + `mdat`) streamable `.mp4` binary `Uint8Array`!
 * - Uses 64-bit chunk offsets (`co64`) so 4K / long exports never hit 32-bit 4GB wraparound.
 */

export interface EncodedVideoSample {
  /** Annex-B converted or length-prefixed AVC NALU payload bytes. */
  data: Uint8Array;
  /** Duration of this frame in timescale ticks (e.g. 90000 / fps). */
  durationTicks: number;
  isKeyframe: boolean;
  /** Optional composition time offset (PTS - DTS) in timescale ticks. */
  ctsOffsetTicks?: number;
}

export interface EncodedAudioSample {
  data: Uint8Array;
  /** Duration of this packet in audio sample-rate ticks (e.g. 1024 for AAC, 960 for 48kHz Opus). */
  durationSamples: number;
}

export interface PureMp4MuxInput {
  width: number;
  height: number;
  fps: number;
  /** Raw `avcC` (AVCDecoderConfigurationRecord) bytes from WebCodecs `decoderConfig.description`. */
  avcDecoderConfigRecord: Uint8Array;
  videoSamples: EncodedVideoSample[];
  audio?: {
    codec: "aac" | "opus";
    sampleRate: number;
    channels: number;
    /** Raw AudioSpecificConfig (`aac`) or OpusHead (`opus`) from WebCodecs `decoderConfig.description`. */
    decoderDescription?: Uint8Array;
    samples: EncodedAudioSample[];
  };
}

const VIDEO_TIMESCALE = 90000;

function u8(...vals: number[]): Uint8Array {
  return new Uint8Array(vals);
}

function u16be(v: number): Uint8Array {
  const b = new Uint8Array(2);
  new DataView(b.buffer).setUint16(0, v >>> 0, false);
  return b;
}

function u32be(v: number): Uint8Array {
  const b = new Uint8Array(4);
  new DataView(b.buffer).setUint32(0, v >>> 0, false);
  return b;
}

function i32be(v: number): Uint8Array {
  const b = new Uint8Array(4);
  new DataView(b.buffer).setInt32(0, v | 0, false);
  return b;
}

function u64be(v: number): Uint8Array {
  const b = new Uint8Array(8);
  const dv = new DataView(b.buffer);
  const hi = Math.floor(v / 4294967296);
  const lo = v >>> 0;
  dv.setUint32(0, hi >>> 0, false);
  dv.setUint32(4, lo, false);
  return b;
}

function ascii(str: string): Uint8Array {
  const out = new Uint8Array(str.length);
  for (let i = 0; i < str.length; i++) out[i] = str.charCodeAt(i) & 0xff;
  return out;
}

function concatBytes(parts: Uint8Array[]): Uint8Array {
  let total = 0;
  for (const p of parts) total += p.byteLength;
  const out = new Uint8Array(total);
  let offset = 0;
  for (const p of parts) {
    out.set(p, offset);
    offset += p.byteLength;
  }
  return out;
}

function box(type: string, ...payloads: Uint8Array[]): Uint8Array {
  let payloadLen = 0;
  for (const p of payloads) payloadLen += p.byteLength;
  const total = 8 + payloadLen;
  const out = new Uint8Array(total);
  new DataView(out.buffer).setUint32(0, total, false);
  for (let i = 0; i < 4; i++) out[4 + i] = type.charCodeAt(i) & 0xff;
  let offset = 8;
  for (const p of payloads) {
    out.set(p, offset);
    offset += p.byteLength;
  }
  return out;
}

function fullBox(type: string, version: number, flags: number, ...payloads: Uint8Array[]): Uint8Array {
  const vf = new Uint8Array(4);
  vf[0] = version & 0xff;
  vf[1] = (flags >>> 16) & 0xff;
  vf[2] = (flags >>> 8) & 0xff;
  vf[3] = flags & 0xff;
  return box(type, vf, ...payloads);
}

const IDENTITY_MATRIX = concatBytes([
  u32be(0x00010000), u32be(0), u32be(0),
  u32be(0), u32be(0x00010000), u32be(0),
  u32be(0), u32be(0), u32be(0x40000000),
]);

function buildFtyp(): Uint8Array {
  return box(
    "ftyp",
    ascii("isom"),
    u32be(0x200),
    ascii("isom"),
    ascii("iso2"),
    ascii("avc1"),
    ascii("mp41")
  );
}

function buildMvhd(timescale: number, durationTicks: number, nextTrackId: number): Uint8Array {
  return fullBox(
    "mvhd",
    0,
    0,
    u32be(0), // creation_time
    u32be(0), // modification_time
    u32be(timescale),
    u32be(durationTicks),
    u32be(0x00010000), // rate 1.0
    u16be(0x0100), // volume 1.0
    new Uint8Array(10), // reserved
    IDENTITY_MATRIX,
    new Uint8Array(24), // pre_defined
    u32be(nextTrackId)
  );
}

function buildTkhd(trackId: number, durationTicks: number, width: number, height: number, isAudio: boolean): Uint8Array {
  return fullBox(
    "tkhd",
    0,
    0x000003, // track_enabled | track_in_movie
    u32be(0),
    u32be(0),
    u32be(trackId),
    u32be(0),
    u32be(durationTicks),
    new Uint8Array(8),
    u16be(0), // layer
    u16be(isAudio ? 1 : 0), // alternate_group
    u16be(isAudio ? 0x0100 : 0), // volume
    u16be(0),
    IDENTITY_MATRIX,
    u32be(isAudio ? 0 : (width << 16) >>> 0),
    u32be(isAudio ? 0 : (height << 16) >>> 0)
  );
}

function buildMdhd(timescale: number, durationTicks: number): Uint8Array {
  return fullBox(
    "mdhd",
    0,
    0,
    u32be(0),
    u32be(0),
    u32be(timescale),
    u32be(durationTicks),
    u16be(0x55c4), // 'und' language
    u16be(0)
  );
}

function buildHdlr(handlerType: "vide" | "soun", name: string): Uint8Array {
  return fullBox(
    "hdlr",
    0,
    0,
    u32be(0),
    ascii(handlerType),
    new Uint8Array(12),
    ascii(`${name}\0`)
  );
}

/** Synthesizes standard ISO-14496-3 AAC-LC AudioSpecificConfig (2 bytes) if browser omits description. */
function defaultAacAudioSpecificConfig(sampleRate: number, channels: number): Uint8Array {
  const freqTable = [96000, 88200, 64000, 48000, 44100, 32000, 24000, 22050, 16000, 12000, 11025, 8000, 7350];
  let freqIdx = freqTable.indexOf(sampleRate);
  if (freqIdx < 0) freqIdx = 4; // default 44100
  const audioObjectType = 2; // AAC-LC
  const b0 = ((audioObjectType << 3) | (freqIdx >> 1)) & 0xff;
  const b1 = (((freqIdx & 1) << 7) | ((channels & 0x0f) << 3)) & 0xff;
  return u8(b0, b1);
}

function mp4Descriptor(tag: number, payload: Uint8Array): Uint8Array {
  // Compact 4-byte 0x80.. size encoding per ISO/IEC 14496-1
  const len = payload.byteLength;
  const hdr = u8(
    tag,
    0x80 | ((len >>> 21) & 0x7f),
    0x80 | ((len >>> 14) & 0x7f),
    0x80 | ((len >>> 7) & 0x7f),
    len & 0x7f
  );
  return concatBytes([hdr, payload]);
}

function buildEsdsBox(asc: Uint8Array): Uint8Array {
  const decSpecific = mp4Descriptor(0x05, asc);
  const decConfigPayload = concatBytes([
    u8(0x40), // ObjectTypeIndication: Audio ISO/IEC 14496-3 (AAC)
    u8(0x15), // streamType: AudioStream (5 << 2 | 1)
    u8(0x00, 0x00, 0x00), // bufferSizeDB
    u32be(192000), // maxBitrate
    u32be(192000), // avgBitrate
    decSpecific,
  ]);
  const decConfig = mp4Descriptor(0x04, decConfigPayload);
  const slConfig = mp4Descriptor(0x06, u8(0x02));
  const esDesc = mp4Descriptor(0x03, concatBytes([u16be(1), u8(0x00), decConfig, slConfig]));
  return fullBox("esds", 0, 0, esDesc);
}

function buildStts(durations: number[]): Uint8Array {
  const runs: Array<[number, number]> = [];
  for (const d of durations) {
    const safeD = Math.max(1, Math.round(d));
    const last = runs[runs.length - 1];
    if (last && last[1] === safeD) last[0]++;
    else runs.push([1, safeD]);
  }
  const entries = runs.map(([count, delta]) => concatBytes([u32be(count), u32be(delta)]));
  return fullBox("stts", 0, 0, u32be(runs.length), ...entries);
}

function buildCtts(offsets: number[]): Uint8Array | null {
  if (offsets.every((o) => o === 0)) return null;
  const runs: Array<[number, number]> = [];
  for (const o of offsets) {
    const safeO = Math.round(o);
    const last = runs[runs.length - 1];
    if (last && last[1] === safeO) last[0]++;
    else runs.push([1, safeO]);
  }
  const entries = runs.map(([count, off]) => concatBytes([u32be(count), i32be(off)]));
  return fullBox("ctts", 1, 0, u32be(runs.length), ...entries);
}

function buildStsz(sizes: number[]): Uint8Array {
  return fullBox(
    "stsz",
    0,
    0,
    u32be(0),
    u32be(sizes.length),
    ...sizes.map((s) => u32be(s))
  );
}

function buildCo64(offsets: number[]): Uint8Array {
  return fullBox("co64", 0, 0, u32be(offsets.length), ...offsets.map((o) => u64be(o)));
}

function buildOneSamplePerChunkStsc(): Uint8Array {
  return fullBox("stsc", 0, 0, u32be(1), u32be(1), u32be(1), u32be(1));
}

function buildVideoTrak(
  input: PureMp4MuxInput,
  sampleOffsets: number[]
): { trak: Uint8Array; movieDurationTicks: number } {
  const { width, height, avcDecoderConfigRecord, videoSamples } = input;
  const totalTicks = videoSamples.reduce((s, f) => s + Math.max(1, Math.round(f.durationTicks)), 0);

  const avcC = box("avcC", avcDecoderConfigRecord);
  const avc1 = box(
    "avc1",
    new Uint8Array(6),
    u16be(1), // data_reference_index
    new Uint8Array(16),
    u16be(width),
    u16be(height),
    u32be(0x00480000), // 72 dpi
    u32be(0x00480000),
    u32be(0),
    u16be(1), // frame_count
    new Uint8Array(32), // compressorname
    u16be(0x0018), // depth 24
    u16be(0xffff),
    avcC
  );

  const stsd = fullBox("stsd", 0, 0, u32be(1), avc1);
  const stts = buildStts(videoSamples.map((s) => s.durationTicks));
  const ctts = buildCtts(videoSamples.map((s) => s.ctsOffsetTicks ?? 0));
  const syncIndices: number[] = [];
  videoSamples.forEach((s, idx) => {
    if (s.isKeyframe) syncIndices.push(idx + 1);
  });
  const stss = fullBox(
    "stss",
    0,
    0,
    u32be(syncIndices.length),
    ...syncIndices.map((n) => u32be(n))
  );
  const stsc = buildOneSamplePerChunkStsc();
  const stsz = buildStsz(videoSamples.map((s) => s.data.byteLength));
  const co64 = buildCo64(sampleOffsets);

  const stblParts = [stsd, stts, ...(ctts ? [ctts] : []), stss, stsc, stsz, co64];
  const stbl = box("stbl", ...stblParts);
  const vmhd = fullBox("vmhd", 0, 1, new Uint8Array(8));
  const dinf = box("dinf", fullBox("dref", 0, 0, u32be(1), fullBox("url ", 0, 1)));
  const minf = box("minf", vmhd, dinf, stbl);
  const mdia = box(
    "mdia",
    buildMdhd(VIDEO_TIMESCALE, totalTicks),
    buildHdlr("vide", "VoxelMC Video Handler"),
    minf
  );
  const trak = box("trak", buildTkhd(1, totalTicks, width, height, false), mdia);
  return { trak, movieDurationTicks: totalTicks };
}

function buildAudioTrak(
  audio: NonNullable<PureMp4MuxInput["audio"]>,
  sampleOffsets: number[],
  movieTimescale: number
): Uint8Array {
  const totalAudioSamples = audio.samples.reduce(
    (s, p) => s + Math.max(1, Math.round(p.durationSamples)),
    0
  );
  const movieDurationTicks = Math.round((totalAudioSamples / audio.sampleRate) * movieTimescale);

  let sampleEntry: Uint8Array;
  if (audio.codec === "opus") {
    // ISO-BMFF Opus (`Opus` + `dOps` box)
    const dOps = box(
      "dOps",
      u8(0), // Version 0
      u8(audio.channels),
      u16be(312), // PreSkip
      u32be(audio.sampleRate),
      u16be(0), // OutputGain
      u8(0) // ChannelMappingFamily 0
    );
    sampleEntry = box(
      "Opus",
      new Uint8Array(6),
      u16be(1),
      new Uint8Array(8),
      u16be(audio.channels),
      u16be(16),
      u16be(0),
      u16be(0),
      u32be((audio.sampleRate << 16) >>> 0),
      dOps
    );
  } else {
    const asc =
      audio.decoderDescription && audio.decoderDescription.byteLength >= 2
        ? audio.decoderDescription
        : defaultAacAudioSpecificConfig(audio.sampleRate, audio.channels);
    sampleEntry = box(
      "mp4a",
      new Uint8Array(6),
      u16be(1),
      new Uint8Array(8),
      u16be(audio.channels),
      u16be(16),
      u16be(0),
      u16be(0),
      u32be((audio.sampleRate << 16) >>> 0),
      buildEsdsBox(asc)
    );
  }

  const stsd = fullBox("stsd", 0, 0, u32be(1), sampleEntry);
  const stts = buildStts(audio.samples.map((s) => s.durationSamples));
  const stsc = buildOneSamplePerChunkStsc();
  const stsz = buildStsz(audio.samples.map((s) => s.data.byteLength));
  const co64 = buildCo64(sampleOffsets);
  const stbl = box("stbl", stsd, stts, stsc, stsz, co64);
  const smhd = fullBox("smhd", 0, 0, new Uint8Array(4));
  const dinf = box("dinf", fullBox("dref", 0, 0, u32be(1), fullBox("url ", 0, 1)));
  const minf = box("minf", smhd, dinf, stbl);
  const mdia = box(
    "mdia",
    buildMdhd(audio.sampleRate, totalAudioSamples),
    buildHdlr("soun", "VoxelMC Stereo Audio Handler"),
    minf
  );
  return box("trak", buildTkhd(2, movieDurationTicks, 0, 0, true), mdia);
}

/**
 * Muxes WebCodecs H.264 video samples + optional AAC/Opus audio packets into a fast-start
 * (`ftyp` + `moov` + `mdat`) ISO-BMFF `.mp4` byte array with zero third-party dependencies.
 */
export function muxToIsoMp4(input: PureMp4MuxInput): Uint8Array {
  if (input.videoSamples.length === 0) {
    throw new Error("muxToIsoMp4: videoSamples cannot be empty");
  }

  const ftyp = buildFtyp();
  const hasAudio = Boolean(input.audio && input.audio.samples.length > 0);

  // Interleave relative layout inside mdat: [video samples..., audio samples...]
  let cursor = 0;
  const relVideoOffsets: number[] = [];
  for (const s of input.videoSamples) {
    relVideoOffsets.push(cursor);
    cursor += s.data.byteLength;
  }
  const relAudioOffsets: number[] = [];
  if (hasAudio && input.audio) {
    for (const a of input.audio.samples) {
      relAudioOffsets.push(cursor);
      cursor += a.data.byteLength;
    }
  }
  const mdatPayloadBytes = cursor;

  // Pass 1: Build dummy moov with zero offsets to measure exact `moov.byteLength`
  // (`co64` has fixed 8-byte entries regardless of offset value, so moov byte size is invariant!)
  const dummyVideo = buildVideoTrak(input, relVideoOffsets);
  const dummyTraks = [dummyVideo.trak];
  if (hasAudio && input.audio) {
    dummyTraks.push(buildAudioTrak(input.audio, relAudioOffsets, VIDEO_TIMESCALE));
  }
  const dummyMoov = box(
    "moov",
    buildMvhd(VIDEO_TIMESCALE, dummyVideo.movieDurationTicks, hasAudio ? 3 : 2),
    ...dummyTraks
  );

  // Fast-start layout: [ftyp][moov][mdat header (8 or 16 bytes)][mdat payload]
  const useExtendedMdat = 8 + mdatPayloadBytes > 0xffffffff;
  const mdatHeaderSize = useExtendedMdat ? 16 : 8;
  const baseDataOffset = ftyp.byteLength + dummyMoov.byteLength + mdatHeaderSize;

  // Pass 2: Build final moov with exact absolute file offsets
  const absVideoOffsets = relVideoOffsets.map((o) => baseDataOffset + o);
  const absAudioOffsets = relAudioOffsets.map((o) => baseDataOffset + o);
  const finalVideo = buildVideoTrak(input, absVideoOffsets);
  const finalTraks = [finalVideo.trak];
  if (hasAudio && input.audio) {
    finalTraks.push(buildAudioTrak(input.audio, absAudioOffsets, VIDEO_TIMESCALE));
  }
  const finalMoov = box(
    "moov",
    buildMvhd(VIDEO_TIMESCALE, finalVideo.movieDurationTicks, hasAudio ? 3 : 2),
    ...finalTraks
  );

  const mdatHeader = new Uint8Array(mdatHeaderSize);
  const mdv = new DataView(mdatHeader.buffer);
  if (useExtendedMdat) {
    mdv.setUint32(0, 1, false);
    mdatHeader.set(ascii("mdat"), 4);
    mdatHeader.set(u64be(16 + mdatPayloadBytes), 8);
  } else {
    mdv.setUint32(0, 8 + mdatPayloadBytes, false);
    mdatHeader.set(ascii("mdat"), 4);
  }

  const totalSize = ftyp.byteLength + finalMoov.byteLength + mdatHeaderSize + mdatPayloadBytes;
  const out = new Uint8Array(totalSize);
  let pos = 0;
  out.set(ftyp, pos);
  pos += ftyp.byteLength;
  out.set(finalMoov, pos);
  pos += finalMoov.byteLength;
  out.set(mdatHeader, pos);
  pos += mdatHeaderSize;

  for (const s of input.videoSamples) {
    out.set(s.data, pos);
    pos += s.data.byteLength;
  }
  if (hasAudio && input.audio) {
    for (const a of input.audio.samples) {
      out.set(a.data, pos);
      pos += a.data.byteLength;
    }
  }

  return out;
}
