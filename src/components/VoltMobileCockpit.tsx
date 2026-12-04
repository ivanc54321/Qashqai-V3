import React, { useState } from 'react';
import {
  Armchair,
  ArrowUpRight,
  ChevronLeft,
  ChevronRight,
  Disc3,
  Fuel,
  Gauge,
  MapPin,
  Menu,
  Mic,
  Navigation,
  Palette,
  Pause,
  Play,
  SkipForward,
  Star,
} from 'lucide-react';
import type { TabKey } from './MenuStrip';

type VoltScreen = 'splash' | 'home' | 'detail';
type VoltCategory = 'all' | 'media' | 'navigation' | 'carInfo' | 'interior' | 'engine';

export interface VoltMobileCockpitProps {
  activeTab: TabKey;
  onSelectTab: (tab: TabKey) => void;
  menuCollapsed: boolean;
  onReturnToHome: () => void;
  displayedSpeed: number;
  driverTemp: number;
  nowPlayingLabel: string;
  isAudioPlaying: boolean;
  onTogglePlay: () => void;
  onSkipMedia: (dir: 1 | -1) => void;
  assistantOpen: boolean;
  onToggleAssistant: () => void;
  onToggleTheme: () => void;
  children?: React.ReactNode;
}

const NissanMark: React.FC<{ className?: string }> = ({ className = 'h-7 w-8' }) => (
  <svg viewBox="0 0 180 150" className={className} aria-hidden="true">
    <circle cx="90" cy="75" r="52" fill="none" stroke="#f4f4f5" strokeWidth="14" />
    <rect x="16" y="57" width="148" height="36" rx="5" fill="#f4f4f5" />
    <text
      x="90"
      y="83"
      textAnchor="middle"
      fill="#09090b"
      fontSize="22"
      fontWeight="900"
      letterSpacing="3"
      fontFamily="system-ui, -apple-system, sans-serif"
    >
      NISSAN
    </text>
  </svg>
);

export const VoltMobileCockpit: React.FC<VoltMobileCockpitProps> = ({
  activeTab,
  onSelectTab,
  menuCollapsed,
  onReturnToHome,
  displayedSpeed,
  driverTemp,
  nowPlayingLabel,
  isAudioPlaying,
  onTogglePlay,
  onSkipMedia,
  assistantOpen,
  onToggleAssistant,
  onToggleTheme,
  children,
}) => {
  const [screen, setScreen] = useState<VoltScreen>('splash');
  const [category, setCategory] = useState<VoltCategory>('all');

  const isOverlayOpen = !menuCollapsed;

  const handleCategorySelect = (cat: VoltCategory) => {
    setCategory(cat);
    if (cat !== 'all') {
      onSelectTab(cat);
    }
  };

  return (
    <div className="pointer-events-none fixed inset-0 z-20 flex justify-center">
      {/* Vertical Phone Container (full screen on portrait phones, centered phone frame on wider viewports) */}
      <div
        className={`pointer-events-auto relative flex h-full w-full max-w-[440px] flex-col overflow-hidden text-white ${
          screen === 'splash' && !isOverlayOpen
            ? 'bg-[radial-gradient(ellipse_at_top_right,rgba(232,245,0,0.09)_0%,rgba(8,8,10,0.28)_52%,rgba(8,8,10,0.92)_100%)]'
            : screen === 'detail' && !isOverlayOpen
              ? 'bg-[radial-gradient(ellipse_at_top,rgba(232,245,0,0.08)_0%,rgba(8,8,10,0.25)_38%,rgba(8,8,10,0.96)_68%)]'
              : 'bg-[#08080a] bg-[radial-gradient(ellipse_at_top_right,rgba(232,245,0,0.12)_0%,rgba(8,8,10,0)_52%)]'
        }`}
      >
        {isOverlayOpen ? (
          /* Sub-Panel Overlay (Media, Nav, Car Info, Interior, Engine, Cabin Cam) */
          <div className="flex h-full flex-col gap-2.5 p-3.5">
            <div className="flex items-center justify-between gap-2">
              <button
                type="button"
                onClick={onReturnToHome}
                className="inline-flex items-center gap-1.5 rounded-full border border-white/10 bg-white/[0.06] px-3 py-1.5 text-xs font-semibold text-white hover:bg-white/15 transition cursor-pointer"
              >
                <ChevronLeft className="h-4 w-4 text-[#e8f500]" />
                <span>Volt Home</span>
              </button>
              <span className="text-xs font-bold uppercase tracking-wider text-[#e8f500]">
                {activeTab === 'carInfo'
                  ? 'Car Info'
                  : activeTab === 'camera'
                    ? '360° View'
                    : activeTab}
              </span>
              <button
                type="button"
                onClick={onToggleTheme}
                className="inline-flex items-center gap-1 rounded-full border border-white/15 bg-white/[0.06] px-2.5 py-1 text-[10px] font-semibold text-zinc-200 hover:bg-white/15 transition cursor-pointer"
                title="Switch UI Theme"
              >
                <Palette className="h-3 w-3 text-[#e8f500]" />
                <span>Volt</span>
              </button>
            </div>
            <div className="volt-card flex-1 min-h-0 overflow-y-auto rounded-3xl p-2.5">
              {children}
            </div>
          </div>
        ) : screen === 'splash' ? (
          /* SCREEN 1: Splash / Welcome Landing */
          <div className="flex h-full flex-col justify-between px-6 pt-6 pb-8">
            <div className="flex items-center justify-between">
              <span className="w-16" aria-hidden="true" />
              <NissanMark className="h-8 w-10" />
              <button
                type="button"
                onClick={onToggleTheme}
                className="inline-flex items-center gap-1 rounded-full border border-white/15 bg-white/[0.06] px-2.5 py-1 text-[10px] font-semibold text-zinc-200 hover:bg-white/15 transition cursor-pointer"
                title="Switch UI Theme (Volt → Obsidian Luxe)"
              >
                <Palette className="h-3 w-3 text-[#e8f500]" />
                <span>Volt</span>
              </button>
            </div>

            <div className="flex items-end justify-between gap-4">
              <div className="min-w-0">
                <h1 className="text-4xl font-bold leading-[1.05] tracking-tight text-white">
                  Drive <span className="text-[#e8f500]">Qashqai</span>
                  <br />
                  Smart Cockpit
                </h1>
                <p className="mt-2.5 text-xs leading-relaxed text-zinc-400">
                  Nissan Qashqai J10 • WG62 HJC • 1.5 dCi
                  <br />
                  Tap to enter Ivan&apos;s vertical launcher.
                </p>
              </div>
              <button
                type="button"
                onClick={() => setScreen('home')}
                className="flex h-13 w-13 shrink-0 items-center justify-center rounded-full bg-[#e8f500] text-black shadow-[0_0_24px_rgba(232,245,0,0.4)] hover:scale-105 active:scale-95 transition cursor-pointer"
                aria-label="Enter Volt Cockpit"
              >
                <ChevronRight className="h-6 w-6 stroke-[2.5]" />
              </button>
            </div>
          </div>
        ) : screen === 'home' ? (
          /* SCREEN 2: Vertical Cockpit Home */
          <div className="flex h-full flex-col gap-3.5 overflow-y-auto px-4 pt-4 pb-5">
            {/* Top Bar */}
            <header className="flex items-center justify-between gap-2">
              <div className="flex h-9 w-9 items-center justify-center rounded-full bg-[#e8f500] text-xs font-black text-black">
                I
              </div>
              <div className="flex items-center gap-1 text-[11px] font-medium text-zinc-300">
                <MapPin className="h-3.5 w-3.5 text-[#e8f500]" />
                <span>Westwood Cross, UK</span>
              </div>
              <div className="flex items-center gap-1.5">
                <button
                  type="button"
                  onClick={onToggleTheme}
                  className="inline-flex h-8 items-center gap-1 rounded-full border border-white/15 bg-white/[0.06] px-2.5 text-[10px] font-semibold text-white hover:bg-white/15 transition cursor-pointer"
                  title="Switch UI Theme"
                >
                  <Palette className="h-3 w-3 text-[#e8f500]" />
                  <span>Volt</span>
                </button>
                <button
                  type="button"
                  onClick={() => setScreen('detail')}
                  className="flex h-8 w-8 items-center justify-center rounded-full border border-white/10 bg-white/[0.06] text-white hover:bg-white/15 transition cursor-pointer"
                  aria-label="Vehicle Details"
                >
                  <Menu className="h-4 w-4" />
                </button>
              </div>
            </header>

            {/* Greeting */}
            <div>
              <h2 className="text-2xl font-bold tracking-tight text-white">Hello, Ivan</h2>
              <p className="text-xs text-zinc-400">Nissan Qashqai J10 • System Ready</p>
            </div>

            {/* Category Pills */}
            <div className="flex shrink-0 items-center gap-1.5 overflow-x-auto pb-0.5 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
              {(
                [
                  { id: 'all', label: 'All' },
                  { id: 'media', label: 'Media' },
                  { id: 'navigation', label: 'Nav' },
                  { id: 'carInfo', label: 'Car Info' },
                  { id: 'interior', label: 'Interior' },
                  { id: 'engine', label: 'Engine' },
                ] as const
              ).map(({ id, label }) => {
                const active = category === id;
                return (
                  <button
                    key={id}
                    type="button"
                    onClick={() => handleCategorySelect(id)}
                    className={`shrink-0 rounded-full px-3.5 py-1.5 text-[11px] font-semibold transition cursor-pointer ${
                      active
                        ? 'bg-[#e8f500] text-black'
                        : 'bg-[#18181b] text-zinc-300 border border-white/10 hover:text-white'
                    }`}
                  >
                    {label}
                  </button>
                );
              })}
            </div>

            {/* Featured Vehicle Card */}
            <div className="volt-card flex flex-col gap-3 rounded-3xl p-4">
              <div className="flex items-start justify-between gap-2">
                <div>
                  <span className="text-[10px] font-medium text-zinc-400">WG62 HJC • 1.5 dCi</span>
                  <h3 className="text-lg font-bold text-white leading-tight">
                    Nissan Qashqai J10
                  </h3>
                  <div className="mt-1 flex items-center gap-3 text-xs text-zinc-300">
                    <span className="font-semibold text-white">{displayedSpeed} mph</span>
                    <span className="inline-flex items-center gap-1 text-zinc-400">
                      <Star className="h-3.5 w-3.5 fill-[#e8f500] text-[#e8f500]" />
                      76% Fuel
                    </span>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => setScreen('detail')}
                  className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-[#e8f500] text-black hover:scale-105 transition cursor-pointer"
                  aria-label="Open Vehicle Details"
                >
                  <ArrowUpRight className="h-5 w-5 stroke-[2.2]" />
                </button>
              </div>

              <button
                type="button"
                onClick={() => setScreen('detail')}
                className="relative flex h-36 w-full items-center justify-center overflow-hidden rounded-2xl border border-white/10 bg-black/55 cursor-pointer group"
              >
                <NissanMark className="h-16 w-20 opacity-90 group-hover:scale-105 transition" />
                <span className="absolute bottom-2.5 right-2.5 rounded-full bg-black/75 px-2.5 py-1 text-[10px] font-semibold text-[#e8f500] border border-[#e8f500]/30">
                  Live 3D &amp; Specs ›
                </span>
              </button>
            </div>

            {/* Now Playing Card */}
            <div className="volt-card flex items-center justify-between gap-3 rounded-3xl p-3.5">
              <div className="flex min-w-0 items-center gap-2.5">
                <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-2xl bg-[#e8f500]/15 text-[#e8f500]">
                  <Disc3 className={`h-5 w-5 ${isAudioPlaying ? 'animate-spin' : ''}`} />
                </div>
                <div className="min-w-0">
                  <div className="text-[10px] font-medium uppercase tracking-wider text-zinc-400">
                    Now Playing
                  </div>
                  <div className="truncate text-xs font-semibold text-white">
                    {nowPlayingLabel}
                  </div>
                </div>
              </div>
              <div className="flex shrink-0 items-center gap-1.5">
                <button
                  type="button"
                  onClick={onTogglePlay}
                  className="flex h-9 w-9 items-center justify-center rounded-full bg-white/10 text-white hover:bg-white/20 transition cursor-pointer"
                  aria-label={isAudioPlaying ? 'Pause' : 'Play'}
                >
                  {isAudioPlaying ? (
                    <Pause className="h-4 w-4 fill-current" />
                  ) : (
                    <Play className="h-4 w-4 fill-current ml-0.5" />
                  )}
                </button>
                <button
                  type="button"
                  onClick={() => onSkipMedia(1)}
                  className="flex h-9 w-9 items-center justify-center rounded-full bg-white/10 text-white hover:bg-white/20 transition cursor-pointer"
                  aria-label="Next track"
                >
                  <SkipForward className="h-4 w-4" />
                </button>
                <button
                  type="button"
                  onClick={() => onSelectTab('media')}
                  className="flex h-9 w-9 items-center justify-center rounded-full bg-[#e8f500] text-black hover:scale-105 transition cursor-pointer"
                  aria-label="Open Media"
                >
                  <ArrowUpRight className="h-4 w-4 stroke-[2.2]" />
                </button>
              </div>
            </div>

            {/* Bottom Quick Row: Navigation & Voice AI */}
            <div className="grid grid-cols-2 gap-2.5">
              <button
                type="button"
                onClick={() => onSelectTab('navigation')}
                className="volt-card flex items-center justify-between rounded-2xl p-3 text-left hover:border-[#e8f500]/40 transition cursor-pointer"
              >
                <div className="min-w-0">
                  <div className="text-xs font-bold text-white">Navigation</div>
                  <div className="truncate text-[10px] text-zinc-400">Westwood Cross</div>
                </div>
                <Navigation className="h-4 w-4 shrink-0 text-[#e8f500]" />
              </button>
              <button
                type="button"
                onClick={onToggleAssistant}
                className={`volt-card flex items-center justify-between rounded-2xl p-3 text-left transition cursor-pointer ${
                  assistantOpen ? 'border-[#e8f500]/60' : 'hover:border-[#e8f500]/40'
                }`}
              >
                <div className="min-w-0">
                  <div className="text-xs font-bold text-white">Voice AI</div>
                  <div className="truncate text-[10px] text-zinc-400">
                    {assistantOpen ? 'Listening...' : 'Tap to speak'}
                  </div>
                </div>
                <Mic className="h-4 w-4 shrink-0 text-[#e8f500]" />
              </button>
            </div>
          </div>
        ) : (
          /* SCREEN 3: Vehicle Detail & Route View */
          <div className="flex h-full flex-col justify-between px-4 pt-4 pb-5">
            {/* Top Bar */}
            <header className="flex items-center justify-between">
              <button
                type="button"
                onClick={() => setScreen('home')}
                className="flex h-9 w-9 items-center justify-center rounded-full border border-white/10 bg-black/60 text-white backdrop-blur hover:bg-white/15 transition cursor-pointer"
                aria-label="Back to Volt Home"
              >
                <ChevronLeft className="h-5 w-5" />
              </button>
              <NissanMark className="h-7 w-9" />
              <button
                type="button"
                onClick={onToggleTheme}
                className="flex h-9 w-9 items-center justify-center rounded-full bg-[#e8f500] text-black hover:scale-105 transition cursor-pointer"
                title="Switch UI Theme"
                aria-label="Switch UI Theme"
              >
                <Star className="h-4 w-4 fill-current" />
              </button>
            </header>

            {/* Open Viewport for Live 3D Nissan Qashqai */}
            <div className="flex-1 min-h-[120px]" />

            {/* Bottom Details Card Stack */}
            <div className="flex flex-col gap-3">
              <div className="flex items-center justify-between">
                <h2 className="text-xl font-bold text-white">Nissan Qashqai</h2>
                <span className="inline-flex items-center gap-1 text-xs font-semibold text-zinc-300">
                  <Star className="h-3.5 w-3.5 fill-[#e8f500] text-[#e8f500]" />
                  1.5 dCi
                </span>
              </div>

              {/* 3-Column Spec Cards */}
              <div className="grid grid-cols-3 gap-2">
                <div className="volt-card flex flex-col items-center rounded-2xl p-2.5 text-center">
                  <Gauge className="h-4 w-4 text-[#e8f500]" />
                  <span className="mt-1.5 text-[10px] text-zinc-400">Speed</span>
                  <span className="text-xs font-bold text-white">{displayedSpeed} mph</span>
                </div>
                <div className="volt-card flex flex-col items-center rounded-2xl p-2.5 text-center">
                  <Fuel className="h-4 w-4 text-[#e8f500]" />
                  <span className="mt-1.5 text-[10px] text-zinc-400">Fuel</span>
                  <span className="text-xs font-bold text-white">76%</span>
                </div>
                <div className="volt-card flex flex-col items-center rounded-2xl p-2.5 text-center">
                  <Armchair className="h-4 w-4 text-[#e8f500]" />
                  <span className="mt-1.5 text-[10px] text-zinc-400">Cabin</span>
                  <span className="text-xs font-bold text-white">5 Seats</span>
                </div>
              </div>

              {/* Location & Mini Volt Route Card */}
              <div className="volt-card flex items-center justify-between gap-3 rounded-2xl p-3">
                <div className="min-w-0">
                  <div className="text-[10px] text-zinc-400">Navigation</div>
                  <div className="mt-0.5 truncate text-xs font-semibold text-white">
                    Thanet Way · Westwood Cross
                  </div>
                  <div className="text-[10px] text-zinc-400">Kent, United Kingdom</div>
                </div>
                <svg
                  viewBox="0 0 110 64"
                  className="h-14 w-24 shrink-0 rounded-xl bg-[#0c0c0e] border border-white/10"
                  aria-hidden="true"
                >
                  <path d="M 10 18 L 100 18 M 10 44 L 100 44 M 38 6 L 38 58 M 74 6 L 74 58" stroke="rgba(255,255,255,0.08)" strokeWidth="1.5" />
                  <path d="M 38 14 L 38 44 L 74 44 L 88 52" fill="none" stroke="#e8f500" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" />
                  <circle cx="38" cy="14" r="4" fill="#22c55e" />
                </svg>
              </div>

              {/* Bottom Sticky CTA */}
              <div className="volt-card flex items-center justify-between gap-3 rounded-2xl p-3">
                <div>
                  <div className="text-[10px] text-zinc-400">Climate</div>
                  <div className="text-sm font-bold text-white">{driverTemp.toFixed(1)}°C</div>
                </div>
                <button
                  type="button"
                  onClick={() => onSelectTab('navigation')}
                  className="flex-1 rounded-full bg-[#e8f500] py-2.5 text-center text-xs font-bold text-black hover:brightness-105 active:scale-[0.98] transition cursor-pointer"
                >
                  Start Navigation
                </button>
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};
