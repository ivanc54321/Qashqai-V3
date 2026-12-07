import React, { useEffect, useRef } from 'react';
import { EyeOff, LayoutList, Waves } from 'lucide-react';
import type { DashboardTheme } from '../types/theme';
import { sampleAudioBands } from '../utils/audioAnalyser';

interface FrostVisualizerProps {
  isPlaying: boolean;
  isLoading?: boolean;
  theme?: DashboardTheme;
  stationName?: string;
  onHide?: () => void;
  onSwitchToPulseWave?: () => void;
  onSwitchToCompact?: () => void;
}

const BANDS = 21; // Matches Frost/Variables.inc (Bands=21)

/**
 * Paul Bourke cubic interpolation from Frost.lua
 */
function cubicInterpolate(y0: number, y1: number, y2: number, y3: number, mu: number): number {
  const mu2 = mu * mu;
  const a0 = y3 - y2 - y0 + y1;
  const a1 = y0 - y1 - a0;
  return a0 * mu * mu2 + a1 * mu2 + (y2 - y0) * mu + y1;
}

export const FrostVisualizer: React.FC<FrostVisualizerProps> = ({
  isPlaying,
  isLoading = false,
  theme = 'classic',
  stationName,
  onHide,
  onSwitchToPulseWave,
  onSwitchToCompact,
}) => {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const bandsRef = useRef<Float32Array>(new Float32Array(BANDS));
  const echoBandsRef = useRef<Float32Array>(new Float32Array(BANDS));

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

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

      // Sample real Web Audio FFT bands first; fall back to synthesis only if stream blocks CORS
      const liveBands = isPlaying ? sampleAudioBands(BANDS) : null;

      const bands = bandsRef.current;
      const echo = echoBandsRef.current;

      for (let i = 0; i < BANDS; i++) {
        const norm = i / (BANDS - 1);
        // Frost SmoothEnds tapered envelope
        const edgeEnvelope = Math.sin(norm * Math.PI);
        const taper = Math.pow(edgeEnvelope, 0.65);

        let target = 0.035;
        if (liveBands) {
          target = Math.max(0.03, liveBands[i] * 0.94 * taper);
        } else if (isPlaying) {
          // Fallback multi-layered wave synthesis when stream is CORS-restricted
          const bassPulse = Math.pow(Math.max(0, Math.sin(t * 3.4)), 2.2) * (1 - norm * 0.75);
          const midWave =
            0.34 * Math.sin(t * 4.6 + i * 0.65) +
            0.24 * Math.cos(t * 7.1 - i * 0.92) +
            0.18 * Math.sin(t * 10.4 + i * 1.35);
          const shimmer = 0.14 * Math.sin(t * 14.5 + i * 2.1);
          target = Math.max(0.06, (0.36 + bassPulse * 0.42 + midWave * 0.45 + shimmer) * taper);
        } else if (isLoading) {
          target = (0.14 + 0.1 * Math.sin(t * 3.2 - i * 0.45)) * taper;
        } else {
          // Calm breathing Frost idle baseline
          target = (0.045 + 0.025 * Math.sin(t * 1.3 + i * 0.4)) * taper;
        }

        // Frost FFTAttack=0 (snappy rise), FFTDecay=240 (smooth exponential fall)
        const rate = target > bands[i] ? 24 : 6.0;
        bands[i] += (target - bands[i]) * Math.min(1, dt * rate);
        echo[i] += (bands[i] - echo[i]) * Math.min(1, dt * 3.0);
      }

      const isLuxe = theme === 'obsidian-luxe';
      const isVolt = theme === 'volt';

      const drawSplineLayer = (
        source: Float32Array,
        heightScale: number,
        stops: Array<[number, string]>,
        strokeColor: string | null,
        blurPx: number
      ) => {
        const stepsPerBand = 8;
        const totalSamples = (BANDS - 1) * stepsPerBand;
        const baseLine = h;
        const maxPeak = h * heightScale;

        ctx.save();
        if (blurPx > 0) {
          ctx.shadowColor = stops[2]?.[1] ?? stops[0][1];
          ctx.shadowBlur = blurPx;
        }

        ctx.beginPath();
        ctx.moveTo(0, baseLine);

        for (let s = 0; s <= totalSamples; s++) {
          const exactBand = (s / totalSamples) * (BANDS - 1);
          const idx = Math.min(BANDS - 2, Math.floor(exactBand));
          const mu = exactBand - idx;
          const y0 = source[Math.max(0, idx - 1)];
          const y1 = source[idx];
          const y2 = source[Math.min(BANDS - 1, idx + 1)];
          const y3 = source[Math.min(BANDS - 1, idx + 2)];
          const val = Math.max(0, cubicInterpolate(y0, y1, y2, y3, mu));
          const x = (s / totalSamples) * w;
          const y = baseLine - val * maxPeak;
          ctx.lineTo(x, y);
        }

        ctx.lineTo(w, baseLine);
        ctx.closePath();

        // Horizontal multi-stop gradient blend across frequency bands (fades seamlessly at edges)
        const hGrad = ctx.createLinearGradient(0, 0, w, 0);
        for (const [offset, color] of stops) {
          hGrad.addColorStop(offset, color);
        }
        ctx.fillStyle = hGrad;
        ctx.fill();

        // Vertical mist fade toward the bottom so the wave dissolves into the dark surface
        const vMask = ctx.createLinearGradient(0, baseLine - maxPeak, 0, baseLine);
        vMask.addColorStop(0, 'rgba(0, 0, 0, 0)');
        vMask.addColorStop(0.65, 'rgba(0, 0, 0, 0.25)');
        vMask.addColorStop(1, isVolt ? 'rgba(11, 11, 13, 0.9)' : 'rgba(6, 6, 7, 0.88)');
        ctx.fillStyle = vMask;
        ctx.fill();

        if (strokeColor) {
          const sGrad = ctx.createLinearGradient(0, 0, w, 0);
          sGrad.addColorStop(0, 'rgba(0, 0, 0, 0)');
          sGrad.addColorStop(0.18, strokeColor);
          sGrad.addColorStop(0.5, strokeColor);
          sGrad.addColorStop(0.82, strokeColor);
          sGrad.addColorStop(1, 'rgba(0, 0, 0, 0)');
          ctx.strokeStyle = sGrad;
          ctx.lineWidth = 0.9;
          ctx.stroke();
        }
        ctx.restore();
      };

      // Layer 1: Wide atmospheric Frost mist echo (seamless gradient blend)
      drawSplineLayer(
        echo,
        0.84,
        isLuxe
          ? [
              [0, 'rgba(0, 0, 0, 0)'],
              [0.18, 'rgba(138, 106, 62, 0.16)'],
              [0.5, 'rgba(212, 180, 131, 0.24)'],
              [0.82, 'rgba(138, 106, 62, 0.16)'],
              [1, 'rgba(0, 0, 0, 0)'],
            ]
          : isVolt
            ? [
                [0, 'rgba(0, 0, 0, 0)'],
                [0.18, 'rgba(180, 195, 16, 0.16)'],
                [0.5, 'rgba(232, 245, 0, 0.26)'],
                [0.82, 'rgba(180, 195, 16, 0.16)'],
                [1, 'rgba(0, 0, 0, 0)'],
              ]
            : [
                [0, 'rgba(0, 0, 0, 0)'],
                [0.2, 'rgba(56, 189, 248, 0.14)'],
                [0.5, 'rgba(192, 224, 192, 0.24)'],
                [0.8, 'rgba(56, 189, 248, 0.14)'],
                [1, 'rgba(0, 0, 0, 0)'],
              ],
        null,
        22
      );

      // Layer 2: Primary Frost cubic-interpolated gradient wave
      drawSplineLayer(
        bands,
        0.78,
        isLuxe
          ? [
              [0, 'rgba(0, 0, 0, 0)'],
              [0.15, 'rgba(154, 123, 79, 0.28)'],
              [0.38, 'rgba(212, 180, 131, 0.44)'],
              [0.52, 'rgba(245, 232, 206, 0.52)'],
              [0.68, 'rgba(212, 180, 131, 0.44)'],
              [0.85, 'rgba(154, 123, 79, 0.28)'],
              [1, 'rgba(0, 0, 0, 0)'],
            ]
          : isVolt
            ? [
                [0, 'rgba(0, 0, 0, 0)'],
                [0.15, 'rgba(170, 185, 12, 0.26)'],
                [0.38, 'rgba(232, 245, 0, 0.46)'],
                [0.52, 'rgba(248, 255, 160, 0.54)'],
                [0.68, 'rgba(232, 245, 0, 0.46)'],
                [0.85, 'rgba(170, 185, 12, 0.26)'],
                [1, 'rgba(0, 0, 0, 0)'],
              ]
            : [
                [0, 'rgba(0, 0, 0, 0)'],
                [0.2, 'rgba(125, 211, 252, 0.28)'],
                [0.5, 'rgba(192, 224, 192, 0.48)'],
                [0.8, 'rgba(125, 211, 252, 0.28)'],
                [1, 'rgba(0, 0, 0, 0)'],
              ],
        isLuxe
          ? 'rgba(240, 217, 181, 0.42)'
          : isVolt
            ? 'rgba(232, 245, 0, 0.48)'
            : 'rgba(214, 244, 224, 0.42)',
        14
      );

      // Layer 3: Soft inner luminous core blend
      drawSplineLayer(
        bands,
        0.52,
        isLuxe
          ? [
              [0, 'rgba(0, 0, 0, 0)'],
              [0.25, 'rgba(212, 180, 131, 0.18)'],
              [0.5, 'rgba(255, 245, 224, 0.34)'],
              [0.75, 'rgba(212, 180, 131, 0.18)'],
              [1, 'rgba(0, 0, 0, 0)'],
            ]
          : isVolt
            ? [
                [0, 'rgba(0, 0, 0, 0)'],
                [0.25, 'rgba(232, 245, 0, 0.18)'],
                [0.5, 'rgba(252, 255, 200, 0.36)'],
                [0.75, 'rgba(232, 245, 0, 0.18)'],
                [1, 'rgba(0, 0, 0, 0)'],
              ]
            : [
                [0, 'rgba(0, 0, 0, 0)'],
                [0.25, 'rgba(192, 224, 192, 0.18)'],
                [0.5, 'rgba(255, 255, 255, 0.34)'],
                [0.75, 'rgba(192, 224, 192, 0.18)'],
                [1, 'rgba(0, 0, 0, 0)'],
              ],
        null,
        0
      );
    };

    animId = requestAnimationFrame(draw);
    return () => cancelAnimationFrame(animId);
  }, [isPlaying, isLoading, theme]);

  const isLuxe = theme === 'obsidian-luxe';
  const isVolt = theme === 'volt';

  return (
    <div
      className={`relative w-full h-32 sm:h-40 overflow-hidden rounded-2xl ${
        isLuxe
          ? 'bg-gradient-to-b from-[#0d0d0f] to-[#060607]'
          : isVolt
            ? 'border border-white/10 bg-gradient-to-b from-[#16161a] to-[#0b0b0d]'
            : 'border border-white/10 bg-gradient-to-b from-slate-950/90 to-black/95'
      }`}
      aria-label="Frost Audio Visualizer"
    >
      <div className="pointer-events-none absolute top-2.5 left-3.5 right-3.5 z-10 flex items-center justify-between text-[10px] font-medium tracking-wider uppercase">
        <span className={isLuxe ? 'text-[#d4b483]' : isVolt ? 'text-[#e8f500]' : 'text-[#c0e0c0]'}>
          Frost Visualizer
        </span>
        <div className="flex items-center gap-2 min-w-0">
          <span className="truncate max-w-[140px] text-zinc-400">
            {isPlaying ? stationName || 'Live Audio' : isLoading ? 'Buffering…' : 'Ready'}
          </span>
          {onSwitchToPulseWave && (
            <button
              type="button"
              onClick={onSwitchToPulseWave}
              className="pointer-events-auto inline-flex items-center gap-1 rounded-md bg-white/[0.06] px-1.5 py-0.5 text-[9px] font-semibold text-zinc-300 hover:bg-white/15 hover:text-white transition cursor-pointer"
              title="Switch to Pulse Wave Visualizer"
              aria-label="Switch to Pulse Wave Visualizer"
            >
              <Waves className="h-3 w-3" />
              <span>Pulse Wave</span>
            </button>
          )}
          {onSwitchToCompact && (
            <button
              type="button"
              onClick={onSwitchToCompact}
              className="pointer-events-auto inline-flex items-center gap-1 rounded-md bg-white/[0.06] px-1.5 py-0.5 text-[9px] font-semibold text-zinc-300 hover:bg-white/15 hover:text-white transition cursor-pointer"
              title="Switch to Compact Station Card"
              aria-label="Switch to Compact Station Card"
            >
              <LayoutList className="h-3 w-3" />
              <span>Card</span>
            </button>
          )}
          {onHide && (
            <button
              type="button"
              onClick={onHide}
              className="pointer-events-auto inline-flex items-center gap-1 rounded-md bg-white/[0.06] px-1.5 py-0.5 text-[9px] font-semibold text-zinc-300 hover:bg-white/15 hover:text-white transition cursor-pointer"
              title="Hide Frost Visualizer"
              aria-label="Hide Frost Visualizer"
            >
              <EyeOff className="h-3 w-3" />
              <span>Hide</span>
            </button>
          )}
        </div>
      </div>

      <canvas ref={canvasRef} className="block h-full w-full" />
    </div>
  );
};
