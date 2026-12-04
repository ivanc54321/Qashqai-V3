let sharedCtx: AudioContext | null = null;
let sharedAnalyser: AnalyserNode | null = null;
let sharedFreqData: Uint8Array<ArrayBuffer> | null = null;
const attachedElements = new WeakSet<HTMLAudioElement>();

export function attachAudioAnalyser(audio: HTMLAudioElement | null): void {
  if (!audio || attachedElements.has(audio)) return;
  try {
    const AudioCtx =
      window.AudioContext ||
      (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
    if (!AudioCtx) return;

    if (!sharedCtx) {
      sharedCtx = new AudioCtx();
    }
    if (!sharedAnalyser) {
      sharedAnalyser = sharedCtx.createAnalyser();
      sharedAnalyser.fftSize = 512;
      sharedAnalyser.smoothingTimeConstant = 0.72;
      sharedAnalyser.connect(sharedCtx.destination);
      sharedFreqData = new Uint8Array(new ArrayBuffer(sharedAnalyser.frequencyBinCount));
    }

    const source = sharedCtx.createMediaElementSource(audio);
    source.connect(sharedAnalyser);
    attachedElements.add(audio);
  } catch {
    // Ignore if already attached or browser blocks MediaElementSource
  }
}

export function resumeAudioAnalyser(): void {
  if (sharedCtx && sharedCtx.state === 'suspended') {
    void sharedCtx.resume().catch(() => {});
  }
}

/**
 * Samples `bandCount` logarithmically spaced frequency bands (30 Hz - 10 kHz)
 * with perceptual loudness equalization matching Rainmeter Frost's Variables.inc.
 * Returns null if the stream is silent or CORS-zeroed by the browser.
 */
export function sampleAudioBands(bandCount: number): Float32Array | null {
  if (!sharedAnalyser || !sharedFreqData || !sharedCtx) return null;
  sharedAnalyser.getByteFrequencyData(sharedFreqData);

  let energySum = 0;
  for (let i = 0; i < sharedFreqData.length; i++) {
    energySum += sharedFreqData[i];
  }
  if (energySum < 12) return null;

  const sampleRate = sharedCtx.sampleRate || 44100;
  const nyquist = sampleRate / 2;
  const binCount = sharedFreqData.length;
  const minFreq = 35;
  const maxFreq = Math.min(10000, nyquist);
  const out = new Float32Array(bandCount);

  for (let i = 0; i < bandCount; i++) {
    const t0 = i / bandCount;
    const t1 = (i + 1) / bandCount;
    const f0 = minFreq * Math.pow(maxFreq / minFreq, t0);
    const f1 = minFreq * Math.pow(maxFreq / minFreq, t1);

    const b0 = Math.max(0, Math.min(binCount - 1, Math.floor((f0 / nyquist) * binCount)));
    const b1 = Math.max(b0, Math.min(binCount - 1, Math.ceil((f1 / nyquist) * binCount)));

    let peak = 0;
    let sum = 0;
    for (let b = b0; b <= b1; b++) {
      const v = sharedFreqData[b] / 255;
      if (v > peak) peak = v;
      sum += v;
    }
    const avg = sum / Math.max(1, b1 - b0 + 1);
    // Blend peak + average and apply gentle high-frequency loudness boost
    const loudnessBoost = 1 + (i / bandCount) * 0.45;
    out[i] = Math.min(1, (peak * 0.65 + avg * 0.35) * loudnessBoost);
  }

  return out;
}
