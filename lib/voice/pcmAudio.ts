/**
 * Browser PCM audio utilities for Gemini Live API (16kHz Int16 input / 24kHz Int16 output).
 * Operates purely in browser memory — zero audio is recorded or persisted.
 */

const TARGET_INPUT_RATE = 16000

/**
 * Linearly resamples Float32 mono audio from `inputSampleRate` to 16kHz Int16 LE PCM
 * and returns a base64-encoded string ready for Gemini Live `realtimeInput.audio`.
 */
export function resampleTo16kPcmBase64(
  input: Float32Array,
  inputSampleRate: number
): string {
  const ratio = inputSampleRate / TARGET_INPUT_RATE
  const outLength = Math.max(1, Math.floor(input.length / ratio))
  const pcm16 = new Int16Array(outLength)

  for (let i = 0; i < outLength; i += 1) {
    const srcIndex = i * ratio
    const idx0 = Math.floor(srcIndex)
    const idx1 = Math.min(input.length - 1, idx0 + 1)
    const frac = srcIndex - idx0
    const sample = input[idx0] + (input[idx1] - input[idx0]) * frac
    const clamped = Math.max(-1, Math.min(1, sample))
    pcm16[i] = clamped < 0 ? clamped * 0x8000 : clamped * 0x7fff
  }

  return uint8ToBase64(new Uint8Array(pcm16.buffer))
}

/**
 * Decodes base64-encoded 24kHz Int16 LE PCM audio from Gemini Live into Float32Array [-1, 1].
 */
export function decodePcm24kToFloat32(base64: string): Float32Array {
  const binary = window.atob(base64)
  const byteLen = binary.length
  const bytes = new Uint8Array(byteLen)
  for (let i = 0; i < byteLen; i += 1) {
    bytes[i] = binary.charCodeAt(i)
  }

  const sampleCount = Math.floor(byteLen / 2)
  const float32 = new Float32Array(sampleCount)
  const view = new DataView(bytes.buffer)

  for (let i = 0; i < sampleCount; i += 1) {
    const int16 = view.getInt16(i * 2, true)
    float32[i] = int16 / 32768
  }

  return float32
}

/**
 * Computes 5 normalized volume bar heights (15..100) from a mic audio buffer
 * so the visualizer animates without opening a second MediaStream.
 */
export function computeMicBars(samples: Float32Array): number[] {
  if (samples.length === 0) return [16, 20, 18, 22, 16]
  let sumSq = 0
  for (let i = 0; i < samples.length; i += 1) {
    sumSq += samples[i] * samples[i]
  }
  const rms = Math.sqrt(sumSq / samples.length)
  const normalized = Math.min(1, rms * 8)
  const weights = [0.65, 0.9, 1.0, 0.85, 0.6]
  return weights.map((w) => Math.max(16, Math.min(100, Math.round(16 + normalized * 84 * w))))
}

function uint8ToBase64(bytes: Uint8Array): string {
  const chunkSize = 0x8000
  let binary = ''
  for (let i = 0; i < bytes.length; i += chunkSize) {
    const slice = bytes.subarray(i, i + chunkSize)
    binary += String.fromCharCode.apply(null, Array.from(slice))
  }
  return window.btoa(binary)
}

/**
 * Creates an ephemeral Blob URL for an AudioWorkletProcessor that forwards mic Float32 frames
 * to the main thread with minimal latency.
 */
export function createMicWorkletBlobUrl(): string {
  const workletCode = `
    class PcmMicProcessor extends AudioWorkletProcessor {
      constructor() {
        super();
        this.buffer = new Float32Array(Math.round(sampleRate * 0.04));
        this.offset = 0;
      }

      process(inputs) {
        const samples = inputs[0]?.[0];
        if (!samples) return true;
        let position = 0;
        while (position < samples.length) {
          const size = Math.min(samples.length - position, this.buffer.length - this.offset);
          this.buffer.set(samples.subarray(position, position + size), this.offset);
          this.offset += size;
          position += size;
          if (this.offset === this.buffer.length) {
            this.port.postMessage(this.buffer);
            this.offset = 0;
          }
        }
        return true;
      }
    }
    registerProcessor('pcm-mic-processor', PcmMicProcessor);
  `
  const blob = new Blob([workletCode], { type: 'application/javascript' })
  return URL.createObjectURL(blob)
}
