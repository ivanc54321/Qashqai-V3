import React, { useEffect, useRef } from 'react';
import { Pause, Play } from 'lucide-react';
import { sampleAudioBands } from '../utils/audioAnalyser';

interface LuminousBeatsVisualizerProps {
  isPlaying: boolean;
  isLoading?: boolean;
  stationName?: string;
  onTogglePlay?: () => void;
}

interface Particle {
  angle: number;
  dist: number;
  speed: number;
  size: number;
  alpha: number;
}

const RADIAL_BARS = 64;
const PARTICLE_COUNT = 85;

function createParticles(): Particle[] {
  return Array.from({ length: PARTICLE_COUNT }, () => ({
    angle: Math.random() * Math.PI * 2,
    dist: Math.random(),
    speed: 0.18 + Math.random() * 0.45,
    size: 0.9 + Math.random() * 1.9,
    alpha: 0.25 + Math.random() * 0.65,
  }));
}

export const LuminousBeatsVisualizer: React.FC<LuminousBeatsVisualizerProps> = ({
  isPlaying,
  isLoading = false,
  stationName = 'Live Radio',
  onTogglePlay,
}) => {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const barsRef = useRef<Float32Array>(new Float32Array(RADIAL_BARS));
  const particlesRef = useRef<Particle[]>([]);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;
    if (particlesRef.current.length === 0) {
      particlesRef.current = createParticles();
    }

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

      // Deep monochrome concert backdrop with subtle radial spotlight
      const bgGrad = ctx.createRadialGradient(w * 0.5, h * 0.5, 8, w * 0.5, h * 0.5, w * 0.65);
      bgGrad.addColorStop(0, 'rgba(30, 41, 59, 0.35)');
      bgGrad.addColorStop(0.55, 'rgba(9, 11, 16, 0.9)');
      bgGrad.addColorStop(1, '#020305');
      ctx.fillStyle = bgGrad;
      ctx.fillRect(0, 0, w, h);

      const cx = w * 0.5;
      const cy = h * 0.5;
      const innerR = Math.min(w, h) * 0.27;
      const maxBarLen = Math.min(w, h) * 0.22;

      // Subtle concentric echo rings on the left
      ctx.save();
      for (let rIdx = 1; rIdx <= 4; rIdx++) {
        ctx.beginPath();
        ctx.arc(w * 0.14, cy, innerR * (0.7 + rIdx * 0.42), 0, Math.PI * 2);
        ctx.strokeStyle = `rgba(255, 255, 255, ${0.045 - rIdx * 0.008})`;
        ctx.lineWidth = 1;
        ctx.stroke();
      }
      ctx.restore();

      // Update starburst particles
      const particles = particlesRef.current;
      const speedMult = isPlaying ? 1.45 : isLoading ? 0.6 : 0.22;
      for (const p of particles) {
        p.dist += dt * p.speed * speedMult;
        if (p.dist > 1) {
          p.dist = 0.02 + Math.random() * 0.15;
          p.angle = Math.random() * Math.PI * 2;
        }
        const radius =
          p.dist < 0.35
            ? innerR * (p.dist / 0.35) * 0.92
            : innerR + (p.dist - 0.35) * Math.max(w, h) * 0.55;
        const px = cx + Math.cos(p.angle) * radius;
        const py = cy + Math.sin(p.angle) * radius;
        const fade = p.dist < 0.35 ? 0.7 : Math.max(0, 1 - (p.dist - 0.35) / 0.65);

        ctx.fillStyle = `rgba(241, 245, 249, ${p.alpha * fade * (isPlaying ? 0.95 : 0.45)})`;
        ctx.beginPath();
        ctx.arc(px, py, p.size, 0, Math.PI * 2);
        ctx.fill();
      }

      // Update & draw 64 glowing radial light bars (real FFT when available)
      const bars = barsRef.current;
      const liveBands = isPlaying ? sampleAudioBands(RADIAL_BARS) : null;
      const beatKick = isPlaying ? Math.pow(Math.max(0, Math.sin(t * 3.6)), 3) : 0;

      ctx.save();
      ctx.translate(cx, cy);

      // Inner crisp dotted ring
      ctx.beginPath();
      ctx.arc(0, 0, innerR - 3, 0, Math.PI * 2);
      ctx.strokeStyle = isPlaying ? 'rgba(255, 255, 255, 0.38)' : 'rgba(255, 255, 255, 0.14)';
      ctx.lineWidth = 1;
      ctx.stroke();

      for (let i = 0; i < RADIAL_BARS; i++) {
        const theta = (i / RADIAL_BARS) * Math.PI * 2 - Math.PI / 2;
        let target = 0.12;
        if (liveBands) {
          target = Math.max(0.1, liveBands[i]);
        } else if (isPlaying) {
          const wave1 = 0.45 * Math.sin(t * 5.2 + i * 0.45);
          const wave2 = 0.3 * Math.cos(t * 8.4 - i * 0.85);
          const spike = 0.25 * Math.sin(t * 13.0 + i * 1.7);
          target = Math.max(0.14, Math.min(1, 0.42 + beatKick * 0.35 + wave1 * 0.35 + wave2 * 0.28 + spike * 0.2));
        } else if (isLoading) {
          target = 0.18 + 0.18 * Math.sin(t * 4.0 - i * 0.25);
        } else {
          target = 0.1 + 0.05 * Math.sin(t * 1.6 + i * 0.3);
        }

        const rate = target > bars[i] ? 20 : 6.5;
        bars[i] += (target - bars[i]) * Math.min(1, dt * rate);

        const barLen = 4 + bars[i] * maxBarLen;
        const x1 = Math.cos(theta) * innerR;
        const y1 = Math.sin(theta) * innerR;
        const x2 = Math.cos(theta) * (innerR + barLen);
        const y2 = Math.sin(theta) * (innerR + barLen);

        const grad = ctx.createLinearGradient(x1, y1, x2, y2);
        grad.addColorStop(0, 'rgba(255, 255, 255, 0.95)');
        grad.addColorStop(0.45, 'rgba(226, 232, 240, 0.72)');
        grad.addColorStop(1, 'rgba(148, 163, 184, 0)');

        ctx.strokeStyle = grad;
        ctx.lineWidth = 2.6;
        ctx.lineCap = 'round';
        ctx.shadowColor = 'rgba(255, 255, 255, 0.65)';
        ctx.shadowBlur = isPlaying ? 10 : 4;
        ctx.beginPath();
        ctx.moveTo(x1, y1);
        ctx.lineTo(x2, y2);
        ctx.stroke();

        // Crisp inner dot at base of each radial beam
        ctx.fillStyle = isPlaying ? 'rgba(255, 255, 255, 0.92)' : 'rgba(255, 255, 255, 0.4)';
        ctx.beginPath();
        ctx.arc(x1, y1, 1.4, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.restore();
    };

    animId = requestAnimationFrame(draw);
    return () => cancelAnimationFrame(animId);
  }, [isPlaying, isLoading]);

  return (
    <div
      className="relative w-full h-40 sm:h-48 overflow-hidden rounded-2xl border border-white/15 bg-black shadow-2xl"
      aria-label="Luminous Beats Audio Visualizer"
    >
      <canvas ref={canvasRef} className="block h-full w-full" />

      {/* Left Title Overlay (matches Luminous Beats reference) */}
      <div className="pointer-events-none absolute left-4 top-1/2 -translate-y-1/2 z-10 max-w-[32%]">
        <div className="text-sm sm:text-base font-bold tracking-tight text-white drop-shadow">
          Luminous Beats
        </div>
        <div className="truncate text-[11px] text-zinc-300">
          {isPlaying ? stationName : isLoading ? 'Connecting…' : 'Music Visualizer'}
        </div>
      </div>

      {/* Central Play / Pause Button Inside Ring */}
      {onTogglePlay && (
        <button
          type="button"
          onClick={onTogglePlay}
          className="absolute left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2 z-20 flex h-11 w-11 items-center justify-center rounded-full bg-white/10 text-white backdrop-blur-sm hover:bg-white/20 hover:scale-105 active:scale-95 transition cursor-pointer"
          aria-label={isPlaying ? 'Pause Luminous Beats' : 'Play Luminous Beats'}
        >
          {isPlaying ? (
            <Pause className="h-5 w-5 fill-current" />
          ) : (
            <Play className="h-5 w-5 fill-current ml-0.5" />
          )}
        </button>
      )}

      {/* Right Status Pill */}
      <div className="pointer-events-none absolute right-4 top-1/2 -translate-y-1/2 z-10 flex flex-col items-end gap-1">
        <span className="text-[11px] font-semibold tabular-nums text-zinc-200">
          {isPlaying ? 'LIVE' : 'READY'}
        </span>
        <div className="h-1 w-16 overflow-hidden rounded-full bg-white/20">
          <div
            className={`h-full rounded-full bg-white transition-all duration-500 ${
              isPlaying ? 'w-3/4 animate-pulse' : 'w-1/4'
            }`}
          />
        </div>
      </div>
    </div>
  );
};
