"use client";

/**
 * 100% Offline Local Telugu Neural TTS Engine (Piper VITS ONNX + WASM)
 *
 * Model: te_IN-padmavathi-medium (rhasspy/piper-voices, AI4Bharat IndicVoices-R, CC-BY-4.0)
 * Runtime: onnxruntime-web@1.18.0 (MIT) + piper_phonemize WASM (MIT / GPL-3.0 eSpeak-NG data)
 * Zero external network calls at runtime — all assets served locally from /public.
 */

export const LOCAL_PIPER_MODEL_ID = "te_IN-padmavathi-medium";
export const LOCAL_PIPER_MODEL_LICENSE = "CC-BY-4.0";
export const LOCAL_PIPER_MODEL_PATH =
  "/models/piper/te_IN-padmavathi-medium/te_IN-padmavathi-medium.onnx";
export const LOCAL_PIPER_CONFIG_PATH =
  "/models/piper/te_IN-padmavathi-medium/te_IN-padmavathi-medium.onnx.json";
export const LOCAL_PIPER_PHONEMIZE_JS = "/wasm/piper/piper_phonemize.js";
export const LOCAL_PIPER_PHONEMIZE_WASM = "/wasm/piper/piper_phonemize.wasm";
export const LOCAL_PIPER_PHONEMIZE_DATA = "/wasm/piper/piper_phonemize.data";
export const LOCAL_ONNX_WASM_BASE = "/wasm/onnx/";

interface PiperModelConfig {
  audio: { sample_rate: number; quality?: string };
  espeak: { voice: string };
  inference: { noise_scale: number; length_scale: number; noise_w: number };
  num_speakers: number;
  speaker_id_map?: Record<string, number>;
}

interface PiperSessionState {
  ort: any;
  session: any;
  config: PiperModelConfig;
  createPiperPhonemize: (moduleArg?: Record<string, unknown>) => Promise<any>;
}

let cachedSessionPromise: Promise<PiperSessionState> | null = null;

export function splitTeluguTextChunks(text: string, maxLength = 350): string[] {
  const trimmed = (text || "").replace(/\s+/g, " ").trim();
  if (!trimmed) return [];
  if (trimmed.length <= maxLength) return [trimmed];

  const sentences = trimmed.match(/[^.!?।\n]+[.!?।]*\s*/g) ?? [trimmed];
  const chunks: string[] = [];
  let current = "";
  for (const s of sentences) {
    if ((current + s).length > maxLength && current.trim()) {
      chunks.push(current.trim());
      current = s;
    } else {
      current += s;
    }
  }
  if (current.trim()) chunks.push(current.trim());
  return chunks;
}

export function pcmToWavBuffer(
  pcm: Float32Array,
  numChannels: number,
  sampleRate: number
): ArrayBuffer {
  const numSamples = pcm.length;
  const dataByteLength = numSamples * 2;
  const buffer = new ArrayBuffer(44 + dataByteLength);
  const view = new DataView(buffer);

  const writeStr = (offset: number, str: string) => {
    for (let i = 0; i < str.length; i++) {
      view.setUint8(offset + i, str.charCodeAt(i));
    }
  };

  writeStr(0, "RIFF");
  view.setUint32(4, 36 + dataByteLength, true);
  writeStr(8, "WAVE");
  writeStr(12, "fmt ");
  view.setUint32(16, 16, true); // PCM chunk size
  view.setUint16(20, 1, true); // PCM format
  view.setUint16(22, numChannels, true);
  view.setUint32(24, sampleRate, true);
  view.setUint32(28, sampleRate * numChannels * 2, true);
  view.setUint16(32, numChannels * 2, true);
  view.setUint16(34, 16, true); // 16-bit
  writeStr(36, "data");
  view.setUint32(40, dataByteLength, true);

  let offset = 44;
  for (let i = 0; i < numSamples; i++) {
    const clamped = Math.max(-1, Math.min(1, pcm[i]));
    view.setInt16(offset, clamped < 0 ? clamped * 0x8000 : clamped * 0x7fff, true);
    offset += 2;
  }

  return buffer;
}

async function loadLocalAssetBytes(publicRelativePath: string): Promise<ArrayBuffer> {
  if (typeof window === "undefined") {
    const fs = await import("node:fs");
    const path = await import("node:path");
    const fullPath = path.join(process.cwd(), "public", publicRelativePath.replace(/^\/+/, ""));
    const buf = fs.readFileSync(fullPath);
    return buf.buffer.slice(buf.byteOffset, buf.byteOffset + buf.byteLength);
  }
  const res = await fetch(publicRelativePath);
  if (!res.ok) {
    throw new Error(`Failed to load local TTS asset ${publicRelativePath} (HTTP ${res.status})`);
  }
  return res.arrayBuffer();
}

async function loadPiperPhonemizeFactory(): Promise<
  (moduleArg?: Record<string, unknown>) => Promise<any>
> {
  if (typeof window === "undefined") {
    const path = await import("node:path");
    const { pathToFileURL } = await import("node:url");
    const fullPath = path.join(
      process.cwd(),
      "public",
      LOCAL_PIPER_PHONEMIZE_JS.replace(/^\/+/, "")
    );
    const mod = await import(/* webpackIgnore: true */ pathToFileURL(fullPath).href);
    return mod.createPiperPhonemize;
  }
  const mod = await import(/* webpackIgnore: true */ LOCAL_PIPER_PHONEMIZE_JS);
  return mod.createPiperPhonemize;
}

async function loadOrtModule(): Promise<any> {
  if (typeof window === "undefined") {
    const { createRequire } = await import("node:module");
    const path = await import("node:path");
    const req = createRequire(import.meta.url);
    return req(path.join(process.cwd(), "node_modules", "onnxruntime-web", "dist", "ort.node.min.js"));
  }
  const ortModule = await import("onnxruntime-web/wasm");
  return (ortModule as any).default || ortModule;
}

export async function initLocalTeluguPiperSession(): Promise<PiperSessionState> {
  if (cachedSessionPromise) return cachedSessionPromise;

  cachedSessionPromise = (async () => {
    try {
      const [configBytes, modelBytes, createPiperPhonemize, ort] = await Promise.all([
        loadLocalAssetBytes(LOCAL_PIPER_CONFIG_PATH),
        loadLocalAssetBytes(LOCAL_PIPER_MODEL_PATH),
        loadPiperPhonemizeFactory(),
        loadOrtModule(),
      ]);

      const config = JSON.parse(new TextDecoder().decode(configBytes)) as PiperModelConfig;

      if (ort.env?.wasm) {
        if (typeof window === "undefined") {
          const fs = await import("node:fs");
          const path = await import("node:path");
          const onnxDir = path.join(process.cwd(), "public", "wasm", "onnx");
          if (typeof (globalThis as any).__dirname === "undefined") {
            (globalThis as any).__dirname = onnxDir;
          }
          const wasmBuf = fs.readFileSync(path.join(onnxDir, "ort-wasm-simd.wasm"));
          ort.env.wasm.wasmBinary = wasmBuf.buffer.slice(
            wasmBuf.byteOffset,
            wasmBuf.byteOffset + wasmBuf.byteLength
          );
          ort.env.wasm.numThreads = 1;
        } else {
          ort.env.wasm.wasmPaths = LOCAL_ONNX_WASM_BASE;
          ort.env.wasm.numThreads = Math.min(4, navigator.hardwareConcurrency || 2);
        }
      }

      const session = await ort.InferenceSession.create(new Uint8Array(modelBytes), {
        executionProviders: ["wasm"],
      });

      return { ort, session, config, createPiperPhonemize };
    } catch (err) {
      cachedSessionPromise = null;
      throw err;
    }
  })();

  return cachedSessionPromise;
}

async function phonemizeChunk(
  createPiperPhonemize: PiperSessionState["createPiperPhonemize"],
  voiceCode: string,
  chunkText: string
): Promise<number[]> {
  let wasmPath = LOCAL_PIPER_PHONEMIZE_WASM;
  let dataPath = LOCAL_PIPER_PHONEMIZE_DATA;

  if (typeof window === "undefined") {
    const path = await import("node:path");
    wasmPath = path.join(process.cwd(), "public", "wasm", "piper", "piper_phonemize.wasm");
    dataPath = path.join(process.cwd(), "public", "wasm", "piper", "piper_phonemize.data");
  }

  return new Promise<number[]>(async (resolve, reject) => {
    try {
      let resolved = false;
      const module = await createPiperPhonemize({
        print: (data: string) => {
          if (resolved) return;
          try {
            const parsed = JSON.parse(data);
            if (Array.isArray(parsed?.phoneme_ids)) {
              resolved = true;
              resolve(parsed.phoneme_ids);
            }
          } catch {
            // ignore non-JSON stdout
          }
        },
        printErr: (message: string) => {
          if (!resolved && message && /error|fatal/i.test(message)) {
            resolved = true;
            reject(new Error(message));
          }
        },
        locateFile: (url: string) => {
          if (url.endsWith(".wasm")) return wasmPath;
          if (url.endsWith(".data")) return dataPath;
          return url;
        },
      });

      module.callMain([
        "-l",
        voiceCode || "te",
        "--input",
        JSON.stringify([{ text: chunkText }]),
        "--espeak_data",
        "/espeak-ng-data",
      ]);
    } catch (e) {
      reject(e);
    }
  });
}

export async function synthesizeTeluguSpeechWav(
  text: string,
  rate = 0.95
): Promise<{
  wavBuffer: ArrayBuffer;
  sampleRate: number;
  durationSeconds: number;
  chunks: number;
}> {
  const chunks = splitTeluguTextChunks(text);
  if (chunks.length === 0) {
    throw new Error("No Telugu text provided for local TTS synthesis.");
  }

  const { ort, session, config, createPiperPhonemize } = await initLocalTeluguPiperSession();
  const sampleRate = config.audio?.sample_rate || 22050;
  const noiseScale = config.inference?.noise_scale ?? 0.667;
  const baseLengthScale = config.inference?.length_scale ?? 1.0;
  const clampedRate = Math.max(0.6, Math.min(1.5, rate));
  const lengthScale = baseLengthScale / clampedRate;
  const noiseW = config.inference?.noise_w ?? 0.8;

  const pcmParts: Float32Array[] = [];
  for (const chunk of chunks) {
    const phonemeIds = await phonemizeChunk(
      createPiperPhonemize,
      config.espeak?.voice || "te",
      chunk
    );
    if (!phonemeIds.length) continue;

    const feeds: Record<string, any> = {
      input: new ort.Tensor("int64", BigInt64Array.from(phonemeIds.map((id) => BigInt(id))), [
        1,
        phonemeIds.length,
      ]),
      input_lengths: new ort.Tensor("int64", BigInt64Array.from([BigInt(phonemeIds.length)]), [1]),
      scales: new ort.Tensor("float32", Float32Array.from([noiseScale, lengthScale, noiseW]), [3]),
    };

    if (config.speaker_id_map && Object.keys(config.speaker_id_map).length > 0) {
      feeds.sid = new ort.Tensor("int64", BigInt64Array.from([BigInt(0)]), [1]);
    }

    const result = await session.run(feeds);
    const outTensor = result.output || Object.values(result)[0];
    if (outTensor?.data) {
      pcmParts.push(new Float32Array(outTensor.data));
    }
  }

  const totalLen = pcmParts.reduce((acc, p) => acc + p.length, 0);
  if (totalLen === 0) {
    throw new Error("Local Piper Telugu TTS produced empty audio output.");
  }

  const merged = new Float32Array(totalLen);
  let offset = 0;
  for (const part of pcmParts) {
    merged.set(part, offset);
    offset += part.length;
  }

  const wavBuffer = pcmToWavBuffer(merged, 1, sampleRate);
  return {
    wavBuffer,
    sampleRate,
    durationSeconds: Number((totalLen / sampleRate).toFixed(3)),
    chunks: chunks.length,
  };
}
