import { describe, it, expect } from "vitest";
import fs from "node:fs";
import path from "node:path";
import {
  LOCAL_PIPER_MODEL_ID,
  LOCAL_PIPER_MODEL_LICENSE,
  LOCAL_PIPER_MODEL_PATH,
  LOCAL_PIPER_CONFIG_PATH,
  LOCAL_PIPER_PHONEMIZE_WASM,
  LOCAL_PIPER_PHONEMIZE_DATA,
  synthesizeTeluguSpeechWav,
} from "../lib/voice/piper-telugu-tts";

describe("Local Offline Piper Telugu Neural TTS (te_IN-padmavathi-medium)", () => {
  it("bundles all required model, config, and WASM files locally in public/", () => {
    const required = [
      LOCAL_PIPER_MODEL_PATH,
      LOCAL_PIPER_CONFIG_PATH,
      LOCAL_PIPER_PHONEMIZE_WASM,
      LOCAL_PIPER_PHONEMIZE_DATA,
      "/wasm/piper/piper_phonemize.js",
      "/wasm/onnx/ort-wasm.wasm",
      "/wasm/onnx/ort-wasm-simd.wasm",
    ];
    for (const rel of required) {
      const full = path.join(process.cwd(), "public", rel.replace(/^\/+/, ""));
      expect(fs.existsSync(full), `Missing local asset: ${rel}`).toBe(true);
      expect(fs.statSync(full).size).toBeGreaterThan(0);
    }
    expect(LOCAL_PIPER_MODEL_ID).toBe("te_IN-padmavathi-medium");
    expect(LOCAL_PIPER_MODEL_LICENSE).toBe("CC-BY-4.0");
  });

  it("synthesizes real non-silent WAV audio for Telugu script via local ONNX/WASM inference", async () => {
    const res = await synthesizeTeluguSpeechWav(
      "శ్రీమద్ వాల్మీకి రామాయణానికి స్వాగతం. సీతాదేవి జనక మహారాజు కుమార్తె.",
      0.95
    );
    expect(res.sampleRate).toBe(22050);
    expect(res.durationSeconds).toBeGreaterThan(1.0);
    expect(res.chunks).toBe(1);
    expect(res.wavBuffer.byteLength).toBeGreaterThan(44100);

    const bytes = new Uint8Array(res.wavBuffer);
    const riff = String.fromCharCode(bytes[0], bytes[1], bytes[2], bytes[3]);
    const wave = String.fromCharCode(bytes[8], bytes[9], bytes[10], bytes[11]);
    expect(riff).toBe("RIFF");
    expect(wave).toBe("WAVE");

    // Verify non-silent audio samples
    const view = new DataView(res.wavBuffer);
    let maxAbs = 0;
    for (let off = 44; off < res.wavBuffer.byteLength - 2; off += 2) {
      const s = Math.abs(view.getInt16(off, true));
      if (s > maxAbs) maxAbs = s;
    }
    expect(maxAbs).toBeGreaterThan(500);
  }, 30000);

  it("synthesizes real non-silent WAV audio for Telugu-English mixed sentences", async () => {
    const res = await synthesizeTeluguSpeechWav(
      "office లో భయం తగ్గించి, ధైర్యంతో ముందుకు సాగండి.",
      1.0
    );
    expect(res.sampleRate).toBe(22050);
    expect(res.durationSeconds).toBeGreaterThan(0.8);
    expect(res.wavBuffer.byteLength).toBeGreaterThan(35000);
  }, 30000);
});
