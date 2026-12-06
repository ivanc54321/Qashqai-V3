import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  ChevronLeft,
  ChevronRight,
  Film,
  Fuel,
  Info,
  LayoutGrid,
  Mic,
  Moon,
  Music,
  Navigation,
  Palette,
  PanelBottomClose,
  Pause,
  Play,
  Radio,
  Satellite,
  Settings,
  SkipBack,
  SkipForward,
  Wifi,
} from 'lucide-react';
import type { LayoutMode } from './CarScene';
import type { MediaMode, TabKey } from './MenuStrip';
import { sampleAudioBands } from '../utils/audioAnalyser';

export type AgamaHubMode = 'nissan' | 'car3d' | 'clock';
type AgamaAccent = 'greyscale' | 'magenta' | 'cyan' | 'amber';

const ACCENT_MAP: Record<AgamaAccent, { hex: string; glow: string; label: string }> = {
  greyscale: { hex: '#d4d4d8', glow: 'rgba(212, 212, 216, 0.45)', label: 'Greyscale' },
  magenta: { hex: '#d946ef', glow: 'rgba(217, 70, 239, 0.55)', label: 'Magenta' },
  cyan: { hex: '#38bdf8', glow: 'rgba(56, 189, 248, 0.55)', label: 'Cyan' },
  amber: { hex: '#f59e0b', glow: 'rgba(245, 158, 11, 0.55)', label: 'Amber' },
};

export interface AgamaCockpitProps {
  activeTab: TabKey;
  onSelectTab: (tab: TabKey) => void;
  onSelectMediaMode: (mode: MediaMode) => void;
  menuCollapsed: boolean;
  onReturnToHub: () => void;
  hubMode: AgamaHubMode;
  onCycleHubMode: () => void;
  nowPlayingLabel: string;
  isAudioPlaying: boolean;
  onTogglePlay: () => void;
  onSkipMedia: (dir: 1 | -1) => void;
  nightDim: boolean;
  onToggleNightDim: () => void;
  assistantOpen: boolean;
  onToggleAssistant: () => void;
  onToggleTheme: () => void;
  layoutMode: LayoutMode;
  children?: React.ReactNode;
}

const SPECTRUM_BARS = 32;

const NissanEmblemSvg: React.FC = () => (
  <svg viewBox="6 8 168 134" className="h-[88%] w-[94%] drop-shadow-[0_6px_18px_rgba(0,0,0,0.9)]" aria-hidden="true">
    <defs>
      <linearGradient id="nissan-chrome" x1="0%" y1="0%" x2="100%" y2="100%">
        <stop offset="0%" stopColor="#ffffff" />
        <stop offset="35%" stopColor="#cbd5e1" />
        <stop offset="68%" stopColor="#94a3b8" />
        <stop offset="100%" stopColor="#e2e8f0" />
      </linearGradient>
      <linearGradient id="nissan-bar" x1="0%" y1="0%" x2="0%" y2="100%">
        <stop offset="0%" stopColor="#f8fafc" />
        <stop offset="50%" stopColor="#cbd5e1" />
        <stop offset="100%" stopColor="#94a3b8" />
      </linearGradient>
    </defs>
    {/* Outer circular brushed chrome ring */}
    <circle cx="90" cy="75" r="56" fill="none" stroke="url(#nissan-chrome)" strokeWidth="14" />
    {/* Horizontal NISSAN nameplate bar */}
    <rect x="14" y="55" width="152" height="40" rx="5" fill="url(#nissan-bar)" stroke="#475569" strokeWidth="1.2" />
    <text
      x="90"
      y="83"
      textAnchor="middle"
      fill="#0f172a"
      fontSize="23"
      fontWeight="900"
      letterSpacing="3.5"
      fontFamily="system-ui, -apple-system, sans-serif"
    >
      NISSAN
    </text>
  </svg>
);

export const AgamaCockpit: React.FC<AgamaCockpitProps> = ({
  activeTab,
  onSelectTab,
  onSelectMediaMode,
  menuCollapsed,
  onReturnToHub,
  hubMode,
  onCycleHubMode,
  nowPlayingLabel,
  isAudioPlaying,
  onTogglePlay,
  onSkipMedia,
  nightDim,
  onToggleNightDim,
  assistantOpen,
  onToggleAssistant,
  onToggleTheme,
  layoutMode,
  children,
}) => {
  const [now, setNow] = useState(() => new Date());
  const [accent, setAccent] = useState<AgamaAccent>('greyscale');
  const [spectrumHeights, setSpectrumHeights] = useState<number[]>(() =>
    Array.from({ length: SPECTRUM_BARS }, () => 18)
  );
  const animRef = useRef<number>(0);

  useEffect(() => {
    const id = setInterval(() => setNow(new Date()), 15000);
    return () => clearInterval(id);
  }, []);

  // Live LED spectrum bar driven by sampleAudioBands() when playing
  useEffect(() => {
    let lastUpdate = 0;
    const tick = (ts: number) => {
      animRef.current = requestAnimationFrame(tick);
      if (ts - lastUpdate < 55) return; // ~18fps smooth LED bar refresh
      lastUpdate = ts;
      const t = ts * 0.001;
      const live = isAudioPlaying ? sampleAudioBands(SPECTRUM_BARS) : null;
      const next = new Array<number>(SPECTRUM_BARS);
      for (let i = 0; i < SPECTRUM_BARS; i++) {
        if (live) {
          next[i] = Math.max(12, Math.min(100, Math.round(live[i] * 100)));
        } else if (isAudioPlaying) {
          const wave =
            0.5 +
            0.35 * Math.sin(t * 5.2 + i * 0.55) +
            0.2 * Math.cos(t * 8.4 - i * 0.9);
          next[i] = Math.max(14, Math.min(96, Math.round(wave * 85)));
        } else {
          next[i] = Math.round(14 + 8 * Math.sin(t * 1.8 + i * 0.45));
        }
      }
      setSpectrumHeights(next);
    };
    animRef.current = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(animRef.current);
  }, [isAudioPlaying]);

  const timeText = useMemo(
    () =>
      now.toLocaleTimeString('en-US', {
        hour: '2-digit',
        minute: '2-digit',
        hour12: false,
      }),
    [now]
  );

  const dateText = useMemo(
    () =>
      now.toLocaleDateString('en-US', {
        weekday: 'short',
        day: 'numeric',
        month: 'short',
      }),
    [now]
  );

  const activeAccent = ACCENT_MAP[accent];
  const cycleAccent = () => {
    const order: AgamaAccent[] = ['greyscale', 'magenta', 'cyan', 'amber'];
    setAccent(order[(order.indexOf(accent) + 1) % order.length]);
  };

  const isHubHome = menuCollapsed;
  const isCompact = layoutMode !== 'horizontal-tablet';

  const openMediaWithMode = (mode: MediaMode) => {
    onSelectMediaMode(mode);
    onSelectTab('media');
  };

  return (
    <div
      className={`pointer-events-none fixed inset-0 z-20 flex flex-col justify-between ${
        isHubHome && (hubMode === 'nissan' || hubMode === 'car3d')
          ? 'bg-[radial-gradient(circle_at_center,rgba(0,0,0,0.12)_0%,rgba(0,0,0,0.68)_100%)]'
          : 'agama-carbon-bg'
      }`}
    >
      {/* Top AGAMA Status Bar */}
      <header className="pointer-events-auto flex h-10 shrink-0 items-center justify-between px-4 sm:px-6 text-xs text-zinc-200">
        <div className="flex items-center gap-3">
          <Wifi className="h-4 w-4" style={{ color: activeAccent.hex }} />
          <Satellite className="h-4 w-4" style={{ color: activeAccent.hex }} />
          <span className="hidden sm:inline-flex items-center gap-1 text-[11px] font-semibold text-zinc-300">
            <Fuel className="h-3.5 w-3.5" style={{ color: activeAccent.hex }} />
            76%
          </span>
        </div>

        <div className="flex items-baseline gap-2.5">
          <span className="text-xl sm:text-2xl font-bold tracking-tight text-white tabular-nums">
            {timeText}
          </span>
          <span className="hidden sm:inline text-[11px] text-zinc-400">11°C</span>
        </div>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={onToggleTheme}
            className="inline-flex items-center gap-1.5 rounded-full border border-white/15 bg-white/[0.06] px-2.5 py-1 text-[10px] font-semibold text-white hover:bg-white/15 transition cursor-pointer"
            title="Switch UI Theme (AGAMA → Obsidian Luxe)"
            aria-label="Switch UI Theme"
          >
            <Palette className="h-3 w-3" style={{ color: activeAccent.hex }} />
            <span>AGAMA</span>
          </button>
        </div>
      </header>

      {/* Main Middle Stage: Symmetrical 6-Arc Radial Hub OR Sub-Panel Overlay */}
      <div className="relative flex flex-1 min-h-0 items-center justify-center px-3 sm:px-6 py-1">
        {isHubHome ? (
          <div className="relative flex h-full w-full max-w-4xl items-center justify-center">
            {/* Symmetrical 3-Column Radial Wing Layout */}
            <div className="grid w-full grid-cols-12 items-center gap-2 sm:gap-4">
              {/* Left 3 Winged Arcs (RADIO, MAPS, MUSIC) */}
              <div className="pointer-events-auto col-span-4 flex flex-col gap-2.5 sm:gap-3">
                {[
                  {
                    label: 'RADIO',
                    Icon: Radio,
                    onClick: () => openMediaWithMode('radio'),
                    offset: 'sm:translate-x-4',
                  },
                  {
                    label: 'MAPS',
                    Icon: Navigation,
                    onClick: () => onSelectTab('navigation'),
                    offset: 'sm:translate-x-0',
                  },
                  {
                    label: 'MUSIC',
                    Icon: Music,
                    onClick: () => openMediaWithMode('music'),
                    offset: 'sm:translate-x-4',
                  },
                ].map(({ label, Icon, onClick, offset }) => (
                  <button
                    key={label}
                    type="button"
                    onClick={onClick}
                    className={`group relative flex items-center justify-between overflow-hidden rounded-l-full rounded-r-2xl agama-arc-card px-3 sm:px-5 py-2.5 sm:py-3.5 text-left transition hover:scale-[1.02] active:scale-[0.98] cursor-pointer ${offset}`}
                  >
                    <span className="text-xs sm:text-sm font-semibold tracking-wider text-zinc-100">
                      {label}
                    </span>
                    <Icon className="h-5 w-5 sm:h-6 sm:w-6 text-white drop-shadow" />
                    <span
                      className="pointer-events-none absolute inset-x-4 bottom-0 h-[2.5px] rounded-full transition-opacity group-hover:opacity-100 opacity-85"
                      style={{
                        backgroundColor: activeAccent.hex,
                        boxShadow: `0 0 12px ${activeAccent.glow}`,
                      }}
                    />
                  </button>
                ))}
              </div>

              {/* Center Circular Hub (Nissan Emblem / Live 3D Qashqai / Radial Clock) */}
              <div className="col-span-4 flex flex-col items-center justify-center gap-2">
                <button
                  type="button"
                  onClick={onCycleHubMode}
                  className={`pointer-events-auto relative flex items-center justify-center rounded-full border-4 border-white/25 shadow-[0_0_45px_rgba(0,0,0,0.9)] transition hover:scale-[1.02] cursor-pointer ${
                    isCompact ? 'h-44 w-44' : 'h-56 w-56 sm:h-64 sm:w-64'
                  } ${
                    hubMode === 'car3d'
                      ? 'bg-transparent'
                      : hubMode === 'nissan'
                        ? 'bg-black/35 backdrop-blur-sm'
                        : 'bg-[radial-gradient(circle_at_center,#1b1c20_0%,#09090b_78%)]'
                  }`}
                  style={{
                    boxShadow: `0 0 32px ${activeAccent.glow.replace('0.55', '0.22')}, inset 0 0 24px rgba(0,0,0,0.85)`,
                  }}
                  title="Tap Center Hub to switch: Nissan Emblem / 3D Qashqai / Clock"
                  aria-label="Cycle AGAMA Center Hub"
                >
                  {/* Tick-mark radial ring */}
                  <span className="pointer-events-none absolute inset-1.5 rounded-full border border-dashed border-white/25" />

                  {hubMode === 'nissan' && <NissanEmblemSvg />}

                  {hubMode === 'clock' && (
                    <div className="flex flex-col items-center text-center">
                      <span className="text-3xl sm:text-4xl font-light tracking-tight text-white tabular-nums">
                        {timeText}
                      </span>
                      <span className="mt-1 text-[11px] font-medium text-zinc-400">
                        {dateText}
                      </span>
                    </div>
                  )}

                  {hubMode === 'car3d' && (
                    <span className="absolute bottom-3 rounded-full bg-black/70 px-2.5 py-0.5 text-[9px] font-semibold uppercase tracking-wider text-zinc-200 backdrop-blur">
                      3D Qashqai
                    </span>
                  )}
                </button>

                {/* Bottom < Music Player > Arc Switcher */}
                <div className="pointer-events-auto flex items-center gap-2 rounded-full border border-white/15 bg-black/75 px-3 py-1 backdrop-blur-md">
                  <button
                    type="button"
                    onClick={() => onSkipMedia(-1)}
                    className="text-zinc-300 hover:text-white transition cursor-pointer"
                    aria-label="Previous station"
                  >
                    <ChevronLeft className="h-4 w-4" />
                  </button>
                  <button
                    type="button"
                    onClick={() => openMediaWithMode('radio')}
                    className="max-w-[130px] text-center cursor-pointer"
                  >
                    <div className="truncate text-[11px] font-semibold text-white">
                      Music Player
                    </div>
                    <div
                      className="truncate text-[9px] font-semibold"
                      style={{ color: activeAccent.hex }}
                    >
                      {nowPlayingLabel}
                    </div>
                  </button>
                  <button
                    type="button"
                    onClick={() => onSkipMedia(1)}
                    className="text-zinc-300 hover:text-white transition cursor-pointer"
                    aria-label="Next station"
                  >
                    <ChevronRight className="h-4 w-4" />
                  </button>
                </div>
              </div>

              {/* Right 3 Winged Arcs (VIDEO, CAR INFO, APPS) */}
              <div className="pointer-events-auto col-span-4 flex flex-col gap-2.5 sm:gap-3">
                {[
                  {
                    label: 'VIDEO',
                    Icon: Film,
                    onClick: () => openMediaWithMode('videos'),
                    offset: 'sm:-translate-x-4',
                  },
                  {
                    label: 'CAR INFO',
                    Icon: Info,
                    onClick: () => onSelectTab('carInfo'),
                    offset: 'sm:translate-x-0',
                  },
                  {
                    label: 'APPS',
                    Icon: LayoutGrid,
                    onClick: () => onSelectTab('overview'),
                    offset: 'sm:-translate-x-4',
                  },
                ].map(({ label, Icon, onClick, offset }) => (
                  <button
                    key={label}
                    type="button"
                    onClick={onClick}
                    className={`group relative flex items-center justify-between overflow-hidden rounded-r-full rounded-l-2xl agama-arc-card px-3 sm:px-5 py-2.5 sm:py-3.5 text-right transition hover:scale-[1.02] active:scale-[0.98] cursor-pointer ${offset}`}
                  >
                    <Icon className="h-5 w-5 sm:h-6 sm:w-6 text-white drop-shadow" />
                    <span className="text-xs sm:text-sm font-semibold tracking-wider text-zinc-100">
                      {label}
                    </span>
                    <span
                      className="pointer-events-none absolute inset-x-4 bottom-0 h-[2.5px] rounded-full transition-opacity group-hover:opacity-100 opacity-85"
                      style={{
                        backgroundColor: activeAccent.hex,
                        boxShadow: `0 0 12px ${activeAccent.glow}`,
                      }}
                    />
                  </button>
                ))}
              </div>
            </div>

            {/* Bottom-Left Voice AI Mic & Bottom-Right Night/Accent/Settings */}
            <div className="pointer-events-auto absolute bottom-1 left-1 sm:left-2">
              <button
                type="button"
                onClick={onToggleAssistant}
                className="flex h-10 w-10 items-center justify-center rounded-full border border-white/15 bg-black/75 transition hover:scale-105 cursor-pointer"
                style={{
                  color: activeAccent.hex,
                  boxShadow: assistantOpen ? `0 0 18px ${activeAccent.glow}` : undefined,
                }}
                aria-label="Voice AI Assistant"
                title="Qashqai Voice AI"
              >
                <Mic className="h-5 w-5" />
              </button>
            </div>

            <div className="pointer-events-auto absolute bottom-1 right-1 sm:right-2 flex items-center gap-2">
              <button
                type="button"
                onClick={onToggleNightDim}
                className={`flex h-9 items-center gap-0.5 rounded-full border px-2.5 text-xs font-bold transition cursor-pointer ${
                  nightDim ? 'border-white/35 bg-white/15' : 'border-white/10 bg-black/70'
                }`}
                style={{ color: activeAccent.hex }}
                title="Auto Night Dimmer"
                aria-label="Toggle Night Dimmer"
              >
                <Moon className="h-4 w-4" />
                <span className="text-[10px]">A</span>
              </button>
              <button
                type="button"
                onClick={cycleAccent}
                className="flex h-9 w-9 items-center justify-center rounded-full border border-white/15 bg-black/70 transition hover:scale-105 cursor-pointer"
                title={`AGAMA Accent: ${activeAccent.label} (Click to cycle)`}
                aria-label="Cycle AGAMA Accent Color"
              >
                <span
                  className="h-3.5 w-3.5 rounded-full"
                  style={{
                    backgroundColor: activeAccent.hex,
                    boxShadow: `0 0 10px ${activeAccent.glow}`,
                  }}
                />
              </button>
              <button
                type="button"
                onClick={onToggleTheme}
                className="flex h-9 w-9 items-center justify-center rounded-full border border-white/15 bg-black/70 transition hover:scale-105 cursor-pointer"
                style={{ color: activeAccent.hex }}
                title="Switch UI Theme"
                aria-label="AGAMA Theme Settings"
              >
                <Settings className="h-4 w-4" />
              </button>
            </div>
          </div>
        ) : null}

        {/* Sub-Panel Overlay — always mounted so audio keeps playing when minimised */}
        <div
          aria-hidden={isHubHome}
          className={`${
            isHubHome ? 'hidden' : 'pointer-events-auto panel-enter-from-dock relative flex'
          } h-full w-full max-w-4xl flex-col gap-2 overflow-hidden rounded-2xl border border-white/15 bg-black/75 p-3 backdrop-blur-2xl shadow-2xl`}
        >
            <div className="flex items-center justify-between border-b border-white/10 pb-1.5">
              <div className="flex items-center gap-2">
                <span
                  className="h-2 w-2 rounded-full"
                  style={{
                    backgroundColor: activeAccent.hex,
                    boxShadow: `0 0 8px ${activeAccent.glow}`,
                  }}
                />
                <span className="text-xs font-semibold uppercase tracking-wider text-white">
                  {activeTab === 'carInfo'
                    ? 'Car Information'
                    : activeTab === 'camera'
                      ? 'Cabin Cam'
                      : activeTab}
                </span>
              </div>
              <button
                type="button"
                onClick={onReturnToHub}
                className="inline-flex items-center gap-1.5 rounded-lg border border-white/15 bg-white/[0.06] px-2.5 py-1 text-[11px] font-semibold text-zinc-200 hover:bg-white/15 transition cursor-pointer"
              >
                <PanelBottomClose className="h-3.5 w-3.5" style={{ color: activeAccent.hex }} />
                <span>← AGAMA Hub</span>
              </button>
            </div>
            <div className="flex-1 min-h-0 overflow-y-auto">{children}</div>
          </div>
      </div>

      {/* Bottom Rainbow/Neon LED Spectrum Media Bar (from Image 2) */}
      <footer className="pointer-events-auto flex h-12 shrink-0 items-center justify-between gap-3 border-t border-white/10 bg-black/90 px-4 sm:px-6 backdrop-blur-xl">
        <div className="flex items-center gap-2.5 shrink-0">
          <button
            type="button"
            onClick={() => onSkipMedia(-1)}
            className="text-zinc-300 hover:text-white transition cursor-pointer"
            aria-label="Previous track"
          >
            <SkipBack className="h-4 w-4 fill-current" />
          </button>
          <button
            type="button"
            onClick={onTogglePlay}
            className="flex h-8 w-8 items-center justify-center rounded-full border border-white/35 bg-white/10 text-white hover:bg-white/20 transition cursor-pointer"
            aria-label={isAudioPlaying ? 'Pause' : 'Play'}
          >
            {isAudioPlaying ? (
              <Pause className="h-3.5 w-3.5 fill-current" />
            ) : (
              <Play className="h-3.5 w-3.5 fill-current ml-0.5" />
            )}
          </button>
          <button
            type="button"
            onClick={() => onSkipMedia(1)}
            className="text-zinc-300 hover:text-white transition cursor-pointer"
            aria-label="Next track"
          >
            <SkipForward className="h-4 w-4 fill-current" />
          </button>
        </div>

        {/* Live LED Spectrum Equalizer */}
        <div className="relative flex h-8 flex-1 items-center gap-[2px] overflow-hidden px-1">
          {spectrumHeights.map((pct, idx) => {
            const hue = Math.round((idx / SPECTRUM_BARS) * 280 + 250) % 360;
            const barColor =
              accent === 'greyscale'
                ? `hsl(0, 0%, ${52 + (idx % 6) * 6}%)`
                : `hsl(${hue}, 85%, 62%)`;
            return (
              <span
                key={idx}
                className="flex-1 rounded-sm transition-all duration-75"
                style={{
                  height: `${pct}%`,
                  backgroundColor: barColor,
                  opacity: isAudioPlaying ? 0.85 : 0.35,
                }}
              />
            );
          })}
          <button
            type="button"
            onClick={() => openMediaWithMode('radio')}
            className="absolute inset-0 flex items-center justify-center cursor-pointer"
          >
            <span className="truncate rounded-full bg-black/55 px-3 py-0.5 text-xs font-semibold text-white backdrop-blur-sm">
              {nowPlayingLabel}
            </span>
          </button>
        </div>
      </footer>
    </div>
  );
};
