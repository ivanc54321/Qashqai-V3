export const EQ_BANDS = [
  { freq: 60, label: '60Hz', type: 'lowshelf' as BiquadFilterType },
  { freq: 230, label: '230Hz', type: 'peaking' as BiquadFilterType },
  { freq: 910, label: '910Hz', type: 'peaking' as BiquadFilterType },
  { freq: 3600, label: '3.6kHz', type: 'peaking' as BiquadFilterType },
  { freq: 14000, label: '14kHz', type: 'highshelf' as BiquadFilterType },
] as const;

let sharedCtx: AudioContext | null = null;
let sharedAnalyser: AnalyserNode | null = null;
let sharedFreqData: Uint8Array<ArrayBuffer> | null = null;
let eqFilters: BiquadFilterNode[] = [];
let currentEqGains: number[] = [0, 0, 0, 0, 0];
const attachedElements = new WeakSet<HTMLAudioElement>();

export function setEqualizerGains(gains: number[]): void {
  const next = EQ_BANDS.map((_, i) => {
    const raw = gains[i] ?? 0;
    return Math.max(-12, Math.min(12, Number.isFinite(raw) ? raw : 0));
  });
  currentEqGains = next;
  if (!sharedCtx || eqFilters.length !== EQ_BANDS.length) return;
  const now = sharedCtx.currentTime;
  eqFilters.forEach((filter, i) => {
    filter.gain.setTargetAtTime(next[i], now, 0.02);
  });
}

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
      sharedAnalyser.fftSize = 2048;
      sharedAnalyser.minDecibels = -82;
      sharedAnalyser.maxDecibels = -10;
      sharedAnalyser.smoothingTimeConstant = 0.32;
      sharedAnalyser.connect(sharedCtx.destination);
      sharedFreqData = new Uint8Array(new ArrayBuffer(sharedAnalyser.frequencyBinCount));
    }
    if (eqFilters.length === 0) {
      eqFilters = EQ_BANDS.map((band, idx) => {
        const filter = sharedCtx!.createBiquadFilter();
        filter.type = band.type;
        filter.frequency.value = band.freq;
        filter.Q.value = 1.1;
        filter.gain.value = currentEqGains[idx] ?? 0;
        return filter;
      });
      for (let i = 0; i < eqFilters.length - 1; i++) {
        eqFilters[i].connect(eqFilters[i + 1]);
      }
      eqFilters[eqFilters.length - 1].connect(sharedAnalyser);
    }

    const source = sharedCtx.createMediaElementSource(audio);
    source.connect(eqFilters[0] ?? sharedAnalyser);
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

let theatreRollingPeak = 0.35;
let theatreLastSampleMs = 0;

/**
 * Samples `bandCount` logarithmically spaced frequency bands (38 Hz – 14 kHz)
 * with pink-noise tilt, bass trim, and rolling AGC peak normalization for the
 * 3D Theatre Mode equalizer. Returns null when silent or CORS-zeroed.
 */
export function sampleTheatreAudioBands(
  bandCount: number,
  bassTrim = 0.7,
  gain = 1.15
): { bands: Float32Array; bassEnergy: number } | null {
  if (!sharedAnalyser || !sharedFreqData || !sharedCtx) return null;
  sharedAnalyser.getByteFrequencyData(sharedFreqData);

  let energySum = 0;
  for (let i = 0; i < sharedFreqData.length; i++) {
    energySum += sharedFreqData[i];
  }
  if (energySum < 12) return null;

  const nowMs = performance.now();
  const dt = theatreLastSampleMs > 0 ? Math.min((nowMs - theatreLastSampleMs) / 1000, 0.08) : 0.016;
  theatreLastSampleMs = nowMs;

  const nyquist = (sharedCtx.sampleRate || 48000) * 0.5;
  const binCount = sharedFreqData.length;
  const minHz = 38;
  const maxHz = Math.min(14000, nyquist);

  const weighted = new Float32Array(bandCount);
  let frameMax = 0;
  let bassSum = 0;

  for (let i = 0; i < bandCount; i++) {
    const f0 = minHz * Math.pow(maxHz / minHz, i / bandCount);
    const f1 = minHz * Math.pow(maxHz / minHz, (i + 1) / bandCount);
    const b0 = Math.max(1, Math.min(binCount - 1, Math.round((f0 / nyquist) * binCount)));
    const b1 = Math.max(b0, Math.min(binCount - 1, Math.round((f1 / nyquist) * binCount)));

    let sum = 0;
    let peak = 0;
    for (let b = b0; b <= b1; b++) {
      const v = sharedFreqData[b];
      sum += v;
      if (v > peak) peak = v;
    }
    const mean = sum / (b1 - b0 + 1);
    const raw = (mean * 0.65 + peak * 0.35) / 255;

    const tNorm = i / Math.max(1, bandCount - 1);
    const bassAtten = i < 5 ? bassTrim + (1 - bassTrim) * (i / 5) : 1.0;
    const pinkTilt = (0.58 + 0.78 * Math.pow(tNorm, 0.85)) * bassAtten;

    const w = raw * pinkTilt;
    weighted[i] = w;
    if (w > frameMax) frameMax = w;
    if (i < 3) bassSum += raw;
  }

  theatreRollingPeak = Math.max(frameMax, theatreRollingPeak * Math.exp(-dt * 0.95), 0.18);

  const bands = new Float32Array(bandCount);
  for (let i = 0; i < bandCount; i++) {
    const norm = (weighted[i] / theatreRollingPeak) * gain;
    bands[i] = Math.tanh(Math.pow(norm, 1.32) * 1.25);
  }

  return {
    bands,
    bassEnergy: bassSum / 3,
  };
}
