import React, { useEffect, useRef } from 'react';
import { EyeOff, Heart, LayoutList, Pause, Play, SkipBack, SkipForward, Sparkles } from 'lucide-react';
import type { DashboardTheme } from '../types/theme';
import { sampleAudioBands } from '../utils/audioAnalyser';

interface PulseWaveVisualizerProps {
  isPlaying: boolean;
  isLoading?: boolean;
  theme?: DashboardTheme;
  stationName?: string;
  trackTitle?: string;
  onTogglePlay?: () => void;
  onPrev?: () => void;
  onNext?: () => void;
  isFavorite?: boolean;
  onToggleFavorite?: () => void;
  onHide?: () => void;
  onSwitchToFrost?: () => void;
  onSwitchToCompact?: () => void;
}

interface ThemePalette {
  backdrop: [string, string, string];
  radialGlow: string;
  topWave: [string, string];
  topContour: [string, string];
  midWave: [string, string];
  midContour: [string, string];
  bottomWave: [string, string];
  bottomEdge: string;
  accent: string;
  emblemFill: string;
  boltCutout: string;
  containerClass: string;
}

function getThemePalette(theme: DashboardTheme): ThemePalette {
  switch (theme) {
    case 'vivid':
      return {
        backdrop: ['#2b0d2c', '#1c0b1e', '#110713'],
        radialGlow: 'rgba(232, 121, 249, 0.18)',
        topWave: ['rgba(236, 72, 153, 0.88)', 'rgba(190, 24, 93, 0.84)'],
        topContour: ['rgba(253, 242, 248, 0.92)', 'rgba(244, 114, 182, 0.55)'],
        midWave: ['rgba(56, 189, 248, 0.88)', 'rgba(14, 165, 233, 0.9)'],
        midContour: ['rgba(240, 249, 255, 0.9)', 'rgba(125, 211, 252, 0.5)'],
        bottomWave: ['rgba(17, 7, 19, 0.96)', 'rgba(8, 4, 10, 0.99)'],
        bottomEdge: 'rgba(8, 4, 10, 0.96)',
        accent: '#f472b6',
        emblemFill: '#ffffff',
        boltCutout: '#110713',
        containerClass: 'border-[#f472b6]/25 bg-[#110713]',
      };
    case 'volt':
      return {
        backdrop: ['#232429', '#18191d', '#111216'],
        radialGlow: 'rgba(232, 245, 0, 0.14)',
        topWave: ['rgba(168, 184, 8, 0.88)', 'rgba(118, 132, 4, 0.84)'],
        topContour: ['rgba(248, 255, 190, 0.92)', 'rgba(232, 245, 0, 0.55)'],
        midWave: ['rgba(232, 245, 0, 0.9)', 'rgba(198, 212, 0, 0.92)'],
        midContour: ['rgba(255, 255, 230, 0.9)', 'rgba(232, 245, 0, 0.5)'],
        bottomWave: ['rgba(11, 11, 13, 0.96)', 'rgba(6, 6, 8, 0.99)'],
        bottomEdge: 'rgba(6, 6, 8, 0.96)',
        accent: '#e8f500',
        emblemFill: '#ffffff',
        boltCutout: '#0b0b0d',
        containerClass: 'border-[#e8f500]/25 bg-[#0b0b0d]',
      };
    case 'agama':
      return {
        backdrop: ['#25212c', '#1a1820', '#121116'],
        radialGlow: 'rgba(217, 70, 239, 0.18)',
        topWave: ['rgba(217, 70, 239, 0.88)', 'rgba(162, 28, 175, 0.84)'],
        topContour: ['rgba(253, 244, 255, 0.92)', 'rgba(232, 121, 249, 0.55)'],
        midWave: ['rgba(168, 85, 247, 0.86)', 'rgba(126, 34, 206, 0.9)'],
        midContour: ['rgba(245, 243, 255, 0.9)', 'rgba(192, 132, 252, 0.5)'],
        bottomWave: ['rgba(12, 11, 16, 0.96)', 'rgba(5, 5, 7, 0.99)'],
        bottomEdge: 'rgba(5, 5, 7, 0.96)',
        accent: '#e879f9',
        emblemFill: '#f8fafc',
        boltCutout: '#0c0b10',
        containerClass: 'border-[#d946ef]/25 bg-[#0c0b10]',
      };
    case 'classic':
      return {
        backdrop: ['#1e293b', '#0f172a', '#090f1f'],
        radialGlow: 'rgba(56, 189, 248, 0.2)',
        topWave: ['rgba(2, 132, 199, 0.88)', 'rgba(3, 105, 161, 0.84)'],
        topContour: ['rgba(240, 249, 255, 0.92)', 'rgba(125, 211, 252, 0.55)'],
        midWave: ['rgba(56, 189, 248, 0.88)', 'rgba(14, 165, 233, 0.9)'],
        midContour: ['rgba(240, 249, 255, 0.9)', 'rgba(186, 230, 253, 0.5)'],
        bottomWave: ['rgba(2, 6, 23, 0.96)', 'rgba(2, 4, 14, 0.99)'],
        bottomEdge: 'rgba(2, 4, 14, 0.96)',
        accent: '#38bdf8',
        emblemFill: '#f8fafc',
        boltCutout: '#020617',
        containerClass: 'border-sky-400/20 bg-[#020617]',
      };
    case 'obsidian-luxe':
    default:
      return {
        backdrop: ['#2a2520', '#1c1916', '#141210'],
        radialGlow: 'rgba(245, 232, 206, 0.22)',
        topWave: ['rgba(154, 123, 79, 0.9)', 'rgba(116, 89, 52, 0.85)'],
        topContour: ['rgba(245, 232, 206, 0.92)', 'rgba(212, 180, 131, 0.55)'],
        midWave: ['rgba(212, 180, 131, 0.88)', 'rgba(176, 142, 92, 0.9)'],
        midContour: ['rgba(255, 248, 235, 0.88)', 'rgba(240, 217, 181, 0.45)'],
        bottomWave: ['rgba(13, 12, 11, 0.96)', 'rgba(6, 6, 7, 0.99)'],
        bottomEdge: 'rgba(6, 6, 7, 0.96)',
        accent: '#d4b483',
        emblemFill: '#f5f2ec',
        boltCutout: '#0b0a08',
        containerClass: 'border-[#d4b483]/20 bg-[#0b0a08]',
      };
  }
}

const BANDS = 28;
const SAMPLES_PER_SEGMENT = 6;

/**
 * Paul Bourke cubic interpolation for smooth organic wave contours.
 */
function cubicInterpolate(y0: number, y1: number, y2: number, y3: number, mu: number): number {
  const mu2 = mu * mu;
  const a0 = y3 - y2 - y0 + y1;
  const a1 = y0 - y1 - a0;
  return a0 * mu * mu2 + a1 * mu2 + (y2 - y0) * mu + y1;
}

function sampleSmoothCurve(source: Float32Array, normX: number): number {
  const exactBand = Math.max(0, Math.min(source.length - 1, normX * (source.length - 1)));
  const idx = Math.min(source.length - 2, Math.floor(exactBand));
  const mu = exactBand - idx;
  const y0 = source[Math.max(0, idx - 1)];
  const y1 = source[idx];
  const y2 = source[Math.min(source.length - 1, idx + 1)];
  const y3 = source[Math.min(source.length - 1, idx + 2)];
  return Math.max(0, cubicInterpolate(y0, y1, y2, y3, mu));
}

export const PulseWaveVisualizer: React.FC<PulseWaveVisualizerProps> = ({
  isPlaying,
  isLoading = false,
  theme = 'obsidian-luxe',
  stationName = 'LIVE RADIO',
  trackTitle,
  onTogglePlay,
  onPrev,
  onNext,
  isFavorite = false,
  onToggleFavorite,
  onHide,
  onSwitchToFrost,
  onSwitchToCompact,
}) => {
  const palette = getThemePalette(theme);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const spectrumRef = useRef<Float32Array>(new Float32Array(BANDS));
  const bassWaveRef = useRef<Float32Array>(new Float32Array(BANDS));
  const midWaveRef = useRef<Float32Array>(new Float32Array(BANDS));

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;
    const drawPalette = getThemePalette(theme);

    let animId = 0;
    let lastTime = performance.now();

    const draw = (now: number) => {
      animId = requestAnimationFrame(draw);
      const dt = Math.min(0.05, (now - lastTime) / 1000);
      lastTime = now;
      const t = now * 0.001;

      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      const rect = canvas.getBoundingClientRect();
      const w = Math.max(1, Math.floor(rect.width));
      const h = Math.max(1, Math.floor(rect.height));
      if (canvas.width !== Math.floor(w * dpr) || canvas.height !== Math.floor(h * dpr)) {
        canvas.width = Math.floor(w * dpr);
        canvas.height = Math.floor(h * dpr);
      }

      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      ctx.clearRect(0, 0, w, h);

      const liveBands = isPlaying ? sampleAudioBands(BANDS) : null;
      const spectrum = spectrumRef.current;
      const bassWave = bassWaveRef.current;
      const midWave = midWaveRef.current;

      // Compute average bass & mid energy when live FFT is available
      let bassEnergy = 0;
      let midEnergy = 0;
      if (liveBands) {
        for (let i = 0; i < 6; i++) bassEnergy += liveBands[i];
        bassEnergy /= 6;
        for (let i = 6; i < 18; i++) midEnergy += liveBands[i];
        midEnergy /= 12;
      }

      for (let i = 0; i < BANDS; i++) {
        const norm = i / (BANDS - 1);

        // 1. Bottom spectrum ridge target (energetic 28-band peaks)
        let specTarget = 0.08;
        if (liveBands) {
          specTarget = Math.max(0.06, liveBands[i]);
        } else if (isPlaying) {
          const kick = Math.pow(Math.max(0, Math.sin(t * 3.4)), 2.4) * (1 - norm * 0.55);
          const ridge =
            0.34 * Math.sin(t * 5.1 + i * 0.78) +
            0.26 * Math.cos(t * 8.3 - i * 1.15) +
            0.2 * Math.sin(t * 12.6 + i * 1.65);
          specTarget = Math.max(0.08, Math.min(1, 0.36 + kick * 0.38 + ridge * 0.42));
        } else if (isLoading) {
          specTarget = 0.14 + 0.1 * Math.sin(t * 3.2 - i * 0.4);
        } else {
          specTarget = 0.09 + 0.045 * Math.sin(t * 1.4 + i * 0.45);
        }

        const specRate = specTarget > spectrum[i] ? 22 : 6.5;
        spectrum[i] += (specTarget - spectrum[i]) * Math.min(1, dt * specRate);

        // 2. Top crimson arch wave target (smooth low-frequency sweep)
        const archShape = Math.sin(norm * Math.PI);
        let bassTarget = 0.25;
        if (liveBands) {
          bassTarget = 0.22 + bassEnergy * 0.65 * (0.5 + 0.5 * archShape) + liveBands[Math.min(7, Math.floor(norm * 7))] * 0.2;
        } else if (isPlaying) {
          const pulse = Math.pow(Math.max(0, Math.sin(t * 2.8)), 1.8);
          bassTarget = 0.25 + (0.28 + pulse * 0.42) * (0.45 + 0.55 * Math.sin(norm * Math.PI + Math.sin(t * 1.4) * 0.35));
        } else if (isLoading) {
          bassTarget = 0.24 + 0.12 * Math.sin(t * 2.2 + norm * 3.0);
        } else {
          bassTarget = 0.22 + 0.06 * Math.sin(t * 1.1 + norm * Math.PI);
        }
        bassWave[i] += (bassTarget - bassWave[i]) * Math.min(1, dt * 8);

        // 3. Mid-lower golden-yellow undulating ribbon target
        let midTarget = 0.2;
        if (liveBands) {
          const bandIdx = Math.min(BANDS - 1, 6 + Math.floor(norm * 14));
          midTarget = 0.18 + midEnergy * 0.45 + liveBands[bandIdx] * 0.3;
        } else if (isPlaying) {
          midTarget =
            0.3 +
            0.22 * Math.sin(t * 2.7 + norm * 4.5) +
            0.14 * Math.cos(t * 4.2 - norm * 6.2);
        } else if (isLoading) {
          midTarget = 0.22 + 0.08 * Math.sin(t * 2.6 - norm * 4.0);
        } else {
          midTarget = 0.2 + 0.04 * Math.sin(t * 0.95 + norm * 3.2);
        }
        midWave[i] += (midTarget - midWave[i]) * Math.min(1, dt * 9);
      }

      // Layer 1: Theme-Matched Backdrop
      const bgGrad = ctx.createLinearGradient(0, 0, w, h);
      bgGrad.addColorStop(0, drawPalette.backdrop[0]);
      bgGrad.addColorStop(0.5, drawPalette.backdrop[1]);
      bgGrad.addColorStop(1, drawPalette.backdrop[2]);
      ctx.fillStyle = bgGrad;
      ctx.fillRect(0, 0, w, h);

      const radialGlow = ctx.createRadialGradient(w * 0.52, h * 0.24, 6, w * 0.52, h * 0.24, w * 0.48);
      radialGlow.addColorStop(0, drawPalette.radialGlow);
      radialGlow.addColorStop(1, 'rgba(0, 0, 0, 0)');
      ctx.fillStyle = radialGlow;
      ctx.fillRect(0, 0, w, h);

      const totalSamples = (BANDS - 1) * SAMPLES_PER_SEGMENT;

      // Helper to build a curve point list across the width
      const buildPoints = (fn: (normX: number) => number): Array<[number, number]> => {
        const pts: Array<[number, number]> = [];
        for (let s = 0; s <= totalSamples; s++) {
          const normX = s / totalSamples;
          pts.push([normX * w, fn(normX)]);
        }
        return pts;
      };

      // Layer 2: Top Crimson/Magenta-Red Wave Band
      const topPts = buildPoints((nx) => {
        const val = sampleSmoothCurve(bassWave, nx);
        // Sweeps from y=0 down to ~22-38% height as a smooth arch
        const archBias = Math.sin(nx * Math.PI) * 0.08;
        return h * (0.14 + Math.min(0.28, val * 0.26) - archBias);
      });

      ctx.save();
      ctx.beginPath();
      ctx.moveTo(0, 0);
      for (const [x, y] of topPts) ctx.lineTo(x, y);
      ctx.lineTo(w, 0);
      ctx.closePath();
      const topGrad = ctx.createLinearGradient(0, 0, w, h * 0.38);
      topGrad.addColorStop(0, drawPalette.topWave[0]);
      topGrad.addColorStop(1, drawPalette.topWave[1]);
      ctx.fillStyle = topGrad;
      ctx.fill();

      // Double-line contour along lower curve of top wave
      ctx.beginPath();
      topPts.forEach(([x, y], idx) => (idx === 0 ? ctx.moveTo(x, y) : ctx.lineTo(x, y)));
      ctx.strokeStyle = drawPalette.topContour[0];
      ctx.lineWidth = 1.5;
      ctx.stroke();

      ctx.beginPath();
      topPts.forEach(([x, y], idx) => (idx === 0 ? ctx.moveTo(x, y + 3.5) : ctx.lineTo(x, y + 3.5)));
      ctx.strokeStyle = drawPalette.topContour[1];
      ctx.lineWidth = 1.0;
      ctx.stroke();
      ctx.restore();

      // Layer 3: Mid-Lower Golden Yellow / Amber Wave Band
      const midPts = buildPoints((nx) => {
        const val = sampleSmoothCurve(midWave, nx);
        return h * (0.5 - Math.min(0.14, val * 0.11));
      });

      ctx.save();
      ctx.beginPath();
      ctx.moveTo(0, h);
      for (const [x, y] of midPts) ctx.lineTo(x, y);
      ctx.lineTo(w, h);
      ctx.closePath();
      const midGrad = ctx.createLinearGradient(0, h * 0.38, 0, h);
      midGrad.addColorStop(0, drawPalette.midWave[0]);
      midGrad.addColorStop(1, drawPalette.midWave[1]);
      ctx.fillStyle = midGrad;
      ctx.fill();

      // Double-line contour along upper curve of mid band
      ctx.beginPath();
      midPts.forEach(([x, y], idx) => (idx === 0 ? ctx.moveTo(x, y) : ctx.lineTo(x, y)));
      ctx.strokeStyle = drawPalette.midContour[0];
      ctx.lineWidth = 1.2;
      ctx.stroke();

      ctx.beginPath();
      midPts.forEach(([x, y], idx) => (idx === 0 ? ctx.moveTo(x, y - 3.0) : ctx.lineTo(x, y - 3.0)));
      ctx.strokeStyle = drawPalette.midContour[1];
      ctx.lineWidth = 0.8;
      ctx.stroke();
      ctx.restore();

      // Layer 4: Bottom Deep Midnight-Plum Spectrum Wave Band
      const bottomPts = buildPoints((nx) => {
        const val = sampleSmoothCurve(spectrum, nx);
        const baseY = h * 0.56;
        const maxPeakLift = h * 0.21;
        return Math.max(h * 0.28, baseY - val * maxPeakLift);
      });

      ctx.save();
      ctx.beginPath();
      ctx.moveTo(0, h);
      for (const [x, y] of bottomPts) ctx.lineTo(x, y);
      ctx.lineTo(w, h);
      ctx.closePath();
      const bottomGrad = ctx.createLinearGradient(0, h * 0.42, 0, h);
      bottomGrad.addColorStop(0, drawPalette.bottomWave[0]);
      bottomGrad.addColorStop(1, drawPalette.bottomWave[1]);
      ctx.fillStyle = bottomGrad;
      ctx.fill();

      // Signature double contour: dark edge + parallel theme-accent ridge line
      ctx.beginPath();
      bottomPts.forEach(([x, y], idx) => (idx === 0 ? ctx.moveTo(x, y) : ctx.lineTo(x, y)));
      ctx.strokeStyle = drawPalette.bottomEdge;
      ctx.lineWidth = 1.4;
      ctx.stroke();

      ctx.beginPath();
      bottomPts.forEach(([x, y], idx) => (idx === 0 ? ctx.moveTo(x, y - 3.0) : ctx.lineTo(x, y - 3.0)));
      ctx.strokeStyle = drawPalette.accent;
      ctx.lineWidth = 1.1;
      ctx.stroke();
      ctx.restore();

      // Layer 5: Subtle Diagonal Translucent Beam Overlay
      ctx.save();
      ctx.beginPath();
      ctx.moveTo(0, 0);
      ctx.lineTo(w * 0.16, 0);
      ctx.lineTo(w * 0.62, h);
      ctx.lineTo(w * 0.36, h);
      ctx.closePath();
      ctx.fillStyle = 'rgba(255, 255, 255, 0.06)';
      ctx.fill();

      ctx.beginPath();
      ctx.moveTo(w * 0.24, 0);
      ctx.lineTo(w * 0.48, 0);
      ctx.lineTo(w * 0.88, h);
      ctx.lineTo(w * 0.68, h);
      ctx.closePath();
      ctx.fillStyle = 'rgba(12, 7, 20, 0.1)';
      ctx.fill();
      ctx.restore();
    };

    animId = requestAnimationFrame(draw);
    return () => cancelAnimationFrame(animId);
  }, [isPlaying, isLoading, theme]);

  const subtitleText =
    trackTitle || (isLoading ? 'Buffering…' : isPlaying ? 'Live Audio' : 'Ready');

  return (
    <div
      className={`relative w-full h-40 sm:h-48 overflow-hidden rounded-2xl border shadow-2xl ${palette.containerClass}`}
      aria-label="Pulse Wave Audio Visualizer"
    >
      <canvas ref={canvasRef} className="block h-full w-full" />

      {/* Top-right compact controls */}
      <div className="pointer-events-none absolute top-2.5 right-3 z-10 flex items-center gap-1.5">
        {onSwitchToFrost && (
          <button
            type="button"
            onClick={onSwitchToFrost}
            className="pointer-events-auto inline-flex items-center gap-1 rounded-md bg-black/45 px-2 py-0.5 text-[9px] font-semibold uppercase tracking-wider text-white/90 backdrop-blur-sm hover:bg-black/65 hover:text-white transition cursor-pointer"
            title="Switch to Frost Visualizer"
            aria-label="Switch to Frost Visualizer"
          >
            <Sparkles className="h-3 w-3" style={{ color: palette.accent }} />
            <span>Frost</span>
          </button>
        )}
        {onSwitchToCompact && (
          <button
            type="button"
            onClick={onSwitchToCompact}
            className="pointer-events-auto inline-flex items-center gap-1 rounded-md bg-black/45 px-2 py-0.5 text-[9px] font-semibold uppercase tracking-wider text-white/90 backdrop-blur-sm hover:bg-black/65 hover:text-white transition cursor-pointer"
            title="Switch to Compact Station Card"
            aria-label="Switch to Compact Station Card"
          >
            <LayoutList className="h-3 w-3" style={{ color: palette.accent }} />
            <span>Card</span>
          </button>
        )}
        {onHide && (
          <button
            type="button"
            onClick={onHide}
            className="pointer-events-auto inline-flex items-center gap-1 rounded-md bg-black/45 px-2 py-0.5 text-[9px] font-semibold uppercase tracking-wider text-white/90 backdrop-blur-sm hover:bg-black/65 hover:text-white transition cursor-pointer"
            title="Hide Visualizer"
            aria-label="Hide Visualizer"
          >
            <EyeOff className="h-3 w-3" />
            <span>Hide</span>
          </button>
        )}
      </div>

      {/* Bottom-left graphic identity + bottom transport bar */}
      <div className="pointer-events-none absolute inset-x-0 bottom-0 z-10 px-3.5 pb-2.5 pt-4 flex flex-col gap-2">
        <div className="flex items-center gap-2.5 min-w-0">
          {/* Play-triangle with lightning bolt emblem */}
          <svg
            viewBox="0 0 40 40"
            className="h-9 w-9 shrink-0 drop-shadow-md"
            aria-hidden="true"
          >
            <path
              d="M9 6.5C9 4.3 11.4 3 13.3 4.1L34.5 16.6C36.4 17.7 36.4 20.5 34.5 21.6L13.3 34.1C11.4 35.2 9 33.9 9 31.7V6.5Z"
              fill={palette.emblemFill}
            />
            <path
              d="M21.2 10.2L15.4 19.6H19.8L17.8 28.4L25.4 18.1H20.8L21.2 10.2Z"
              fill={palette.boltCutout}
            />
          </svg>
          <div className="min-w-0 flex-1">
            <div className="truncate text-sm sm:text-base font-black uppercase tracking-wide text-white drop-shadow">
              {stationName || 'LIVE RADIO'}
            </div>
            <div
              className="truncate text-[11px] font-semibold drop-shadow-sm"
              style={{ color: palette.accent }}
            >
              {subtitleText}
            </div>
          </div>
        </div>

        {/* Compact transport & accent track */}
        <div className="flex items-center gap-2">
          {onPrev && (
            <button
              type="button"
              onClick={onPrev}
              className="pointer-events-auto flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-white/10 text-white/90 hover:bg-white/25 hover:text-white active:scale-95 transition cursor-pointer"
              aria-label="Previous station"
              title="Previous station"
            >
              <SkipBack className="h-3 w-3 fill-current" />
            </button>
          )}
          {onTogglePlay && (
            <button
              type="button"
              onClick={onTogglePlay}
              className="pointer-events-auto flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-white/15 text-white hover:bg-white/25 active:scale-95 transition cursor-pointer"
              aria-label={isPlaying ? 'Pause Radio' : 'Play Radio'}
            >
              {isPlaying ? (
                <Pause className="h-3.5 w-3.5 fill-current" />
              ) : (
                <Play className="h-3.5 w-3.5 fill-current ml-0.5" />
              )}
            </button>
          )}
          {onNext && (
            <button
              type="button"
              onClick={onNext}
              className="pointer-events-auto flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-white/10 text-white/90 hover:bg-white/25 hover:text-white active:scale-95 transition cursor-pointer"
              aria-label="Next station"
              title="Next station"
            >
              <SkipForward className="h-3 w-3 fill-current" />
            </button>
          )}
          <div className="h-1 flex-1 overflow-hidden rounded-full bg-white/30">
            <div
              className={`h-full rounded-full transition-all duration-500 ${
                isPlaying ? 'w-3/4 animate-pulse' : isLoading ? 'w-1/2 animate-pulse' : 'w-1/4'
              }`}
              style={{ backgroundColor: palette.accent }}
            />
          </div>
          {onToggleFavorite && (
            <button
              type="button"
              onClick={onToggleFavorite}
              className="pointer-events-auto flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-white/10 hover:bg-white/20 active:scale-95 transition cursor-pointer"
              aria-label="Favorite station"
              title={isFavorite ? 'Remove favorite' : 'Favorite station'}
            >
              <Heart
                className="h-3 w-3 transition"
                style={
                  isFavorite
                    ? { color: palette.accent, fill: palette.accent }
                    : { color: 'rgba(255,255,255,0.7)' }
                }
              />
            </button>
          )}
          <span className="text-[10px] font-bold uppercase tracking-wider tabular-nums text-white/85">
            {isPlaying ? 'LIVE' : isLoading ? 'SYNC' : 'READY'}
          </span>
        </div>
      </div>
    </div>
  );
};
