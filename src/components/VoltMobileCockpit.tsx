import React, { useEffect, useRef, useState } from 'react';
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
  Minus,
  Navigation,
  Palette,
  Pause,
  Play,
  Plus,
  SkipBack,
  SkipForward,
  Star,
  Volume2,
  VolumeX,
  X,
} from 'lucide-react';
import type { TabKey } from './MenuStrip';
import type { LayoutMode } from './CarScene';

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
  layoutMode: LayoutMode;
  volume: number;
  onChangeVolume: (next: number) => void;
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
  layoutMode,
  volume,
  onChangeVolume,
  children,
}) => {
  const [screen, setScreen] = useState<VoltScreen>('splash');
  const [exitingScreen, setExitingScreen] = useState<VoltScreen | null>(null);
  const [isClosingOverlay, setIsClosingOverlay] = useState(false);
  const [category, setCategory] = useState<VoltCategory>('all');
  const transitionTimerRef = useRef<number | null>(null);

  const isOverlayOpen = !menuCollapsed;
  const isTabletHorizontal = layoutMode !== 'vertical-mobile';

  const [hasMediaSession, setHasMediaSession] = useState(isAudioPlaying);
  const [mediaBarDismissed, setMediaBarDismissed] = useState(false);
  const [prevPlaying, setPrevPlaying] = useState(isAudioPlaying);
  if (isAudioPlaying !== prevPlaying) {
    setPrevPlaying(isAudioPlaying);
    if (isAudioPlaying) {
      setHasMediaSession(true);
      setMediaBarDismissed(false);
    }
  }
  const showVoltMediaBar = isAudioPlaying || (hasMediaSession && !mediaBarDismissed);

  const renderVoltMediaBar = () => (
    <div className="pointer-events-auto flex items-center justify-between gap-2.5 rounded-2xl border border-[#e8f500]/25 bg-[#0e0e12]/90 px-3 py-1.5 backdrop-blur-xl shadow-lg">
      <button
        type="button"
        onClick={() => onSelectTab('media')}
        className="flex min-w-0 flex-1 items-center gap-2.5 text-left cursor-pointer group"
        title="Open Media"
      >
        <div className="flex h-7 w-7 shrink-0 items-center justify-center rounded-xl bg-[#e8f500]/15 text-[#e8f500]">
          <Disc3 className={`h-4 w-4 ${isAudioPlaying ? 'animate-spin' : ''}`} />
        </div>
        <div className="min-w-0 flex-1">
          <div className="flex items-center gap-1.5">
            {isAudioPlaying && (
              <span className="h-1.5 w-1.5 shrink-0 rounded-full bg-[#e8f500] animate-pulse" />
            )}
            <span className="truncate text-xs font-semibold text-white group-hover:text-[#e8f500] transition">
              {nowPlayingLabel}
            </span>
          </div>
        </div>
      </button>

      <div className="flex shrink-0 items-center gap-1.5">
        <button
          type="button"
          onClick={() => onSkipMedia(-1)}
          className="btn-shine flex h-7 w-7 items-center justify-center rounded-full bg-white/10 text-white hover:bg-white/20 transition cursor-pointer"
          aria-label="Previous track or station"
          title="Previous"
        >
          <SkipBack className="h-3.5 w-3.5 fill-current" />
        </button>
        <button
          type="button"
          onClick={onTogglePlay}
          className="btn-shine flex h-7 w-7 items-center justify-center rounded-full bg-[#e8f500] text-black hover:brightness-105 transition cursor-pointer"
          aria-label={isAudioPlaying ? 'Pause' : 'Play'}
          title={isAudioPlaying ? 'Pause' : 'Play'}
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
          className="btn-shine flex h-7 w-7 items-center justify-center rounded-full bg-white/10 text-white hover:bg-white/20 transition cursor-pointer"
          aria-label="Next track or station"
          title="Next"
        >
          <SkipForward className="h-3.5 w-3.5 fill-current" />
        </button>

        <div className="hidden sm:flex items-center gap-0.5 rounded-full border border-white/10 bg-black/40 px-1 py-0.5">
          <button
            type="button"
            onClick={() => onChangeVolume(volume > 0 ? 0 : 75)}
            className="btn-shine flex h-5 w-5 items-center justify-center rounded-full text-zinc-200 hover:bg-white/10 transition cursor-pointer"
            aria-label="Mute or unmute audio"
            title={volume === 0 ? 'Unmute' : 'Mute'}
          >
            {volume === 0 ? (
              <VolumeX className="h-3 w-3 text-red-400" />
            ) : (
              <Volume2 className="h-3 w-3 text-[#e8f500]" />
            )}
          </button>
          <button
            type="button"
            onClick={() => onChangeVolume(Math.max(0, volume - 10))}
            className="btn-shine flex h-5 w-5 items-center justify-center rounded-full bg-white/10 text-white hover:bg-white/20 transition cursor-pointer"
            aria-label="Volume down"
            title="Volume down"
          >
            <Minus className="h-2.5 w-2.5" />
          </button>
          <span className="min-w-[26px] text-center text-[10px] font-bold text-white tabular-nums">
            {volume}%
          </span>
          <button
            type="button"
            onClick={() => onChangeVolume(Math.min(100, volume + 10))}
            className="btn-shine flex h-5 w-5 items-center justify-center rounded-full bg-white/10 text-white hover:bg-white/20 transition cursor-pointer"
            aria-label="Volume up"
            title="Volume up"
          >
            <Plus className="h-2.5 w-2.5" />
          </button>
        </div>

        {!isAudioPlaying && (
          <button
            type="button"
            onClick={() => {
              setMediaBarDismissed(true);
              setHasMediaSession(false);
            }}
            className="flex h-6 w-6 items-center justify-center rounded-full text-zinc-400 hover:bg-white/10 hover:text-white transition cursor-pointer"
            aria-label="Dismiss media bar"
            title="Dismiss"
          >
            <X className="h-3.5 w-3.5" />
          </button>
        )}
      </div>
    </div>
  );

  useEffect(() => {
    return () => {
      if (transitionTimerRef.current !== null) {
        window.clearTimeout(transitionTimerRef.current);
      }
    };
  }, []);

  const transitionToScreen = (next: VoltScreen) => {
    if (next === screen || exitingScreen) return;
    if (transitionTimerRef.current !== null) {
      window.clearTimeout(transitionTimerRef.current);
    }
    setExitingScreen(screen);
    transitionTimerRef.current = window.setTimeout(() => {
      setScreen(next);
      setExitingScreen(null);
      transitionTimerRef.current = null;
    }, 240);
  };

  const handleCloseOverlay = () => {
    if (isClosingOverlay) return;
    setIsClosingOverlay(true);
    if (transitionTimerRef.current !== null) {
      window.clearTimeout(transitionTimerRef.current);
    }
    transitionTimerRef.current = window.setTimeout(() => {
      onReturnToHome();
      setIsClosingOverlay(false);
      transitionTimerRef.current = null;
    }, 230);
  };

  const handleCategorySelect = (cat: VoltCategory) => {
    setCategory(cat);
    if (cat !== 'all') {
      onSelectTab(cat);
    }
  };

  return (
    <div className="pointer-events-none fixed inset-0 z-20 flex justify-center">
      {/* Responsive Container: centered phone frame on vertical mobile, wide floating launcher on horizontal tablet */}
      <div
        className={`relative flex h-full w-full flex-col overflow-hidden text-white ${
          isTabletHorizontal
            ? isOverlayOpen
              ? 'pointer-events-none max-w-none px-4 sm:px-6'
              : 'pointer-events-none max-w-[1160px] px-5 sm:px-8'
            : 'pointer-events-auto max-w-[440px]'
        } ${
          isTabletHorizontal
            ? isOverlayOpen
              ? 'bg-transparent'
              : screen === 'splash'
                ? 'bg-[radial-gradient(ellipse_at_top_right,rgba(232,245,0,0.09)_0%,rgba(8,8,10,0.12)_48%,rgba(8,8,10,0.78)_100%)]'
                : 'bg-[radial-gradient(ellipse_at_top,rgba(232,245,0,0.07)_0%,rgba(8,8,10,0.05)_46%,rgba(8,8,10,0.72)_100%)]'
            : screen === 'splash' && !isOverlayOpen
              ? 'bg-[radial-gradient(ellipse_at_top_right,rgba(232,245,0,0.09)_0%,rgba(8,8,10,0.28)_52%,rgba(8,8,10,0.92)_100%)]'
              : screen === 'detail' && !isOverlayOpen
                ? 'bg-[radial-gradient(ellipse_at_top,rgba(232,245,0,0.08)_0%,rgba(8,8,10,0.25)_38%,rgba(8,8,10,0.96)_68%)]'
                : 'bg-[#08080a] bg-[radial-gradient(ellipse_at_top_right,rgba(232,245,0,0.12)_0%,rgba(8,8,10,0)_52%)]'
        }`}
      >
        {/* Sub-Panel Overlay — always mounted so radio/audio keeps playing when minimised */}
        <div
          aria-hidden={!isOverlayOpen}
          className={`${
            isOverlayOpen || isClosingOverlay ? 'pointer-events-auto flex' : 'hidden'
          } flex-col gap-2.5 ${
            isTabletHorizontal
              ? `ml-auto my-auto h-[90%] w-[58%] max-w-[780px] ${
                  isClosingOverlay ? 'ui-panel-exit-right' : 'ui-panel-enter-right'
                }`
              : `h-full p-3.5 ${isClosingOverlay ? 'ui-exit-down' : 'ui-enter-up'}`
          }`}
        >
          <div className="flex items-center justify-between gap-2">
            <button
              type="button"
              onClick={handleCloseOverlay}
              className="btn-shine inline-flex items-center gap-1.5 rounded-full border border-white/10 bg-black/70 px-3.5 py-1.5 text-xs font-semibold text-white backdrop-blur-md hover:bg-white/15 transition cursor-pointer"
            >
              <ChevronLeft className="h-4 w-4 text-[#e8f500]" />
              <span>Volt Home</span>
            </button>
            <span className="rounded-full border border-white/10 bg-black/60 px-3.5 py-1 text-xs font-bold uppercase tracking-wider text-[#e8f500] backdrop-blur-md">
              {activeTab === 'carInfo'
                ? 'Car Info'
                : activeTab === 'camera'
                  ? '360° View'
                  : activeTab}
            </span>
            <button
              type="button"
              onClick={onToggleTheme}
              className="btn-shine inline-flex items-center gap-1 rounded-full border border-white/15 bg-black/70 px-3 py-1.5 text-[10px] font-semibold text-zinc-200 backdrop-blur-md hover:bg-white/15 transition cursor-pointer"
              title="Switch UI Theme"
            >
              <Palette className="h-3 w-3 text-[#e8f500]" />
              <span>Volt</span>
            </button>
          </div>
          <div className="volt-card flex-1 min-h-0 overflow-y-auto rounded-3xl p-3 backdrop-blur-xl">
            {children}
          </div>
          {showVoltMediaBar && activeTab !== 'media' && renderVoltMediaBar()}
        </div>

        {!isOverlayOpen && (
          screen === 'splash' ? (
          /* SCREEN 1: Splash / Welcome Landing (adapts cleanly for wide tablet & portrait phone) */
          <div
            className={`pointer-events-none flex h-full flex-col justify-between ${
              isTabletHorizontal ? 'py-6 sm:py-8' : 'px-6 pt-6 pb-8'
            } ${exitingScreen === 'splash' ? 'ui-splash-exit' : 'ui-enter-up'}`}
          >
            <div className="pointer-events-auto flex items-center justify-between">
              <span className="w-16" aria-hidden="true" />
              <NissanMark className={isTabletHorizontal ? 'h-9 w-11' : 'h-8 w-10'} />
              <button
                type="button"
                onClick={onToggleTheme}
                className="btn-shine inline-flex items-center gap-1 rounded-full border border-white/15 bg-black/60 px-3 py-1.5 text-[10px] font-semibold text-zinc-200 backdrop-blur-md hover:bg-white/15 transition cursor-pointer"
                title="Switch UI Theme (Volt → Obsidian Luxe)"
              >
                <Palette className="h-3 w-3 text-[#e8f500]" />
                <span>Volt</span>
              </button>
            </div>

            <div className="pointer-events-auto flex items-end justify-between gap-6">
              <div className="min-w-0">
                <h1
                  className={`font-bold leading-[1.05] tracking-tight text-white ${
                    isTabletHorizontal ? 'text-4xl sm:text-5xl' : 'text-4xl'
                  }`}
                >
                  Drive <span className="text-[#e8f500]">Qashqai</span>
                  <br />
                  Smart Cockpit
                </h1>
                <p className="mt-2.5 text-xs sm:text-sm leading-relaxed text-zinc-300">
                  Nissan Qashqai J10 • WG62 HJC • 1.5 dCi
                  <br />
                  {isTabletHorizontal
                    ? "Tap to enter Ivan's horizontal tablet launcher."
                    : "Tap to enter Ivan's vertical launcher."}
                </p>
              </div>
              <button
                type="button"
                onClick={() => transitionToScreen('home')}
                className={`btn-shine btn-shine-cta flex shrink-0 items-center justify-center rounded-full bg-[#e8f500] text-black shadow-[0_0_28px_rgba(232,245,0,0.45)] hover:scale-105 transition cursor-pointer ${
                  isTabletHorizontal ? 'h-16 w-16' : 'h-13 w-13'
                }`}
                aria-label="Enter Volt Cockpit"
              >
                <ChevronRight className="h-7 w-7 stroke-[2.5]" />
              </button>
            </div>
          </div>
        ) : screen === 'home' ? (
          isTabletHorizontal ? (
            /* SCREEN 2A: Horizontal Tablet Launcher — floating horizontal cards over full-screen 3D Qashqai */
            <div
              className={`pointer-events-none flex h-full flex-col justify-between py-4 sm:py-5 ${
                exitingScreen === 'home' ? 'ui-exit-down' : ''
              }`}
            >
              {/* Top Header + Greeting */}
              <div className="pointer-events-auto flex flex-col gap-3 ui-enter-up stagger-1">
                <header className="flex items-center justify-between gap-3">
                  <div className="flex items-center gap-3">
                    <div className="flex h-9 w-9 items-center justify-center rounded-full bg-[#e8f500] text-xs font-black text-black shadow-[0_0_16px_rgba(232,245,0,0.3)]">
                      I
                    </div>
                    <div>
                      <h2 className="text-lg sm:text-xl font-bold leading-tight tracking-tight text-white">
                        Hello, Ivan
                      </h2>
                      <p className="text-[11px] text-zinc-400">
                        Nissan Qashqai J10 • System Ready
                      </p>
                    </div>
                  </div>

                  <div className="flex items-center gap-2">
                    <div className="hidden sm:flex items-center gap-1.5 rounded-full border border-white/10 bg-black/45 px-3 py-1.5 text-[11px] font-medium text-zinc-300 backdrop-blur-md">
                      <MapPin className="h-3.5 w-3.5 text-[#e8f500]" />
                      <span>Westwood Cross, UK</span>
                    </div>
                    <button
                      type="button"
                      onClick={onToggleTheme}
                      className="btn-shine inline-flex h-8 items-center gap-1.5 rounded-full border border-white/15 bg-black/50 px-3 text-[11px] font-semibold text-white backdrop-blur-md hover:bg-white/15 transition cursor-pointer"
                      title="Switch UI Theme"
                    >
                      <Palette className="h-3.5 w-3.5 text-[#e8f500]" />
                      <span>Volt</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => transitionToScreen('detail')}
                      className="btn-shine flex h-8 w-8 items-center justify-center rounded-full border border-white/10 bg-black/50 text-white backdrop-blur-md hover:bg-white/15 transition cursor-pointer"
                      aria-label="Vehicle Details"
                    >
                      <Menu className="h-4 w-4" />
                    </button>
                  </div>
                </header>
              </div>

              {/* Open Center Stage for Live 3D Nissan Qashqai */}
              <div className="flex-1 min-h-[120px]" />

              {/* Unified Translucent Bottom Menu: Category Pills + 3-Column Floating Cards */}
              <div className="pointer-events-auto ui-enter-up stagger-2 flex flex-col gap-1.5 rounded-2xl border border-white/10 bg-[#0b0b0e]/45 p-2 backdrop-blur-md shadow-[0_14px_36px_rgba(0,0,0,0.45)]">
                {/* Combined Category Pills Row */}
                <div className="flex items-center gap-1.5 overflow-x-auto [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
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
                        className={`btn-shine shrink-0 rounded-full px-3 py-0.5 text-[11px] font-semibold transition cursor-pointer ${
                          active
                            ? 'bg-[#e8f500] text-black shadow-[0_0_14px_rgba(232,245,0,0.3)]'
                            : 'border border-white/10 bg-black/35 text-zinc-300 hover:border-white/25 hover:text-white'
                        }`}
                      >
                        {label}
                      </button>
                    );
                  })}
                </div>

                {/* 3-Column Translucent Floating Card Row */}
                <div className="grid grid-cols-12 gap-2">
                  {/* Col 1 (5/12): Vehicle & Telemetry Card */}
                  <div className="ui-enter-up stagger-2 col-span-5 flex flex-col justify-between gap-1.5 rounded-2xl border border-white/10 bg-[#141418]/45 px-3 py-2 backdrop-blur-md">
                    <div className="flex items-center justify-between gap-2">
                      <div className="min-w-0">
                        <span className="text-[10px] font-medium text-zinc-400">
                          WG62 HJC • 1.5 dCi
                        </span>
                        <h3 className="truncate text-sm sm:text-base font-bold leading-tight text-white">
                          Nissan Qashqai J10
                        </h3>
                      </div>
                      <button
                        type="button"
                        onClick={() => transitionToScreen('detail')}
                        className="btn-shine flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-[#e8f500] text-black hover:scale-105 transition cursor-pointer"
                        aria-label="Open Vehicle Details"
                      >
                        <ArrowUpRight className="h-3.5 w-3.5 stroke-[2.2]" />
                      </button>
                    </div>

                    <div className="grid grid-cols-3 gap-1.5">
                      <div className="flex items-center justify-between gap-1 rounded-lg border border-white/10 bg-black/30 px-2 py-1">
                        <span className="text-[10px] text-zinc-400">Speed</span>
                        <span className="text-[11px] font-bold text-white tabular-nums">
                          {displayedSpeed} mph
                        </span>
                      </div>
                      <div className="flex items-center justify-between gap-1 rounded-lg border border-white/10 bg-black/30 px-2 py-1">
                        <span className="text-[10px] text-zinc-400">Fuel</span>
                        <span className="flex items-center gap-0.5 text-[11px] font-bold text-[#e8f500] tabular-nums">
                          <Star className="h-2.5 w-2.5 fill-[#e8f500]" />
                          76%
                        </span>
                      </div>
                      <div className="flex items-center justify-between gap-1 rounded-lg border border-white/10 bg-black/30 px-2 py-1">
                        <span className="text-[10px] text-zinc-400">Climate</span>
                        <span className="text-[11px] font-bold text-white tabular-nums">
                          {driverTemp.toFixed(1)}°C
                        </span>
                      </div>
                    </div>
                  </div>

                  {/* Col 2 (4/12): Now Playing Card */}
                  <div className="ui-enter-up stagger-3 col-span-4 min-w-0 flex flex-col justify-between gap-1.5 overflow-hidden rounded-2xl border border-white/10 bg-[#141418]/45 px-3 py-2 backdrop-blur-md">
                    <div className="flex items-center gap-2.5 min-w-0">
                      <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-xl bg-[#e8f500]/15 text-[#e8f500]">
                        <Disc3 className={`h-4 w-4 ${isAudioPlaying ? 'animate-spin' : ''}`} />
                      </div>
                      <div className="min-w-0">
                        <div className="text-[9px] font-medium uppercase tracking-wider text-zinc-400">
                          Now Playing
                        </div>
                        <div className="truncate text-xs font-semibold text-white">
                          {nowPlayingLabel}
                        </div>
                      </div>
                    </div>

                    <div className="flex items-center justify-between gap-1.5 min-w-0">
                      <div className="flex items-center gap-1 min-w-0">
                        <button
                          type="button"
                          onClick={onTogglePlay}
                          className="btn-shine flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-white/10 text-white hover:bg-white/20 transition cursor-pointer"
                          aria-label={isAudioPlaying ? 'Pause' : 'Play'}
                        >
                          {isAudioPlaying ? (
                            <Pause className="h-3 w-3 fill-current" />
                          ) : (
                            <Play className="h-3 w-3 fill-current ml-0.5" />
                          )}
                        </button>
                        <button
                          type="button"
                          onClick={() => onSkipMedia(1)}
                          className="btn-shine flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-white/10 text-white hover:bg-white/20 transition cursor-pointer"
                          aria-label="Next track"
                        >
                          <SkipForward className="h-3 w-3" />
                        </button>
                        <div className="ml-0.5 flex items-center gap-0.5 rounded-full border border-white/10 bg-black/35 px-1 py-0.5">
                          <button
                            type="button"
                            onClick={() => onChangeVolume(volume > 0 ? 0 : 75)}
                            className="btn-shine flex h-5 w-5 items-center justify-center rounded-full text-zinc-200 hover:bg-white/10 transition cursor-pointer"
                            aria-label="Mute or unmute audio"
                            title={volume === 0 ? 'Unmute' : 'Mute'}
                          >
                            {volume === 0 ? (
                              <VolumeX className="h-3 w-3 text-red-400" />
                            ) : (
                              <Volume2 className="h-3 w-3 text-[#e8f500]" />
                            )}
                          </button>
                          <button
                            type="button"
                            onClick={() => onChangeVolume(Math.max(0, volume - 10))}
                            className="btn-shine flex h-5 w-5 items-center justify-center rounded-full bg-white/10 text-white hover:bg-white/20 transition cursor-pointer"
                            aria-label="Volume down"
                            title="Volume down"
                          >
                            <Minus className="h-2.5 w-2.5" />
                          </button>
                          <span className="min-w-[26px] text-center text-[10px] font-bold text-white tabular-nums">
                            {volume}%
                          </span>
                          <button
                            type="button"
                            onClick={() => onChangeVolume(Math.min(100, volume + 10))}
                            className="btn-shine flex h-5 w-5 items-center justify-center rounded-full bg-white/10 text-white hover:bg-white/20 transition cursor-pointer"
                            aria-label="Volume up"
                            title="Volume up"
                          >
                            <Plus className="h-2.5 w-2.5" />
                          </button>
                        </div>
                      </div>
                      <button
                        type="button"
                        onClick={() => onSelectTab('media')}
                        className="btn-shine btn-shine-cta inline-flex h-7 shrink-0 items-center gap-1 rounded-full bg-[#e8f500] px-2.5 text-[11px] font-bold text-black hover:brightness-105 transition cursor-pointer"
                        aria-label="Open Media"
                      >
                        <span>Media</span>
                        <ArrowUpRight className="h-3 w-3 stroke-[2.2]" />
                      </button>
                    </div>
                  </div>

                  {/* Col 3 (3/12): Navigation & Voice AI Quick Stack */}
                  <div className="ui-enter-up stagger-4 col-span-3 flex flex-col gap-1.5">
                    <button
                      type="button"
                      onClick={() => onSelectTab('navigation')}
                      className="btn-shine flex flex-1 items-center justify-between rounded-2xl border border-white/10 bg-[#141418]/45 px-3 py-1.5 text-left backdrop-blur-md hover:border-[#e8f500]/45 transition cursor-pointer"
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
                      className={`btn-shine flex flex-1 items-center justify-between rounded-2xl border bg-[#141418]/45 px-3 py-1.5 text-left backdrop-blur-md transition cursor-pointer ${
                        assistantOpen
                          ? 'border-[#e8f500]/60'
                          : 'border-white/10 hover:border-[#e8f500]/45'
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
              </div>
            </div>
          ) : (
            /* SCREEN 2B: Vertical Mobile Cockpit Home */
          <div
            className={`flex h-full flex-col gap-3.5 overflow-y-auto px-4 pt-4 pb-5 ${
              exitingScreen === 'home' ? 'ui-exit-down' : 'ui-enter-up'
            }`}
          >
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
                  onClick={() => transitionToScreen('detail')}
                  className="btn-shine flex h-8 w-8 items-center justify-center rounded-full border border-white/10 bg-white/[0.06] text-white hover:bg-white/15 transition cursor-pointer"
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
            <div className="volt-card flex flex-col gap-2.5 rounded-3xl p-3.5">
              <div className="flex items-center justify-between gap-3">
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
                    className="btn-shine btn-shine-cta flex h-9 w-9 items-center justify-center rounded-full bg-[#e8f500] text-black hover:scale-105 transition cursor-pointer"
                    aria-label="Open Media"
                  >
                    <ArrowUpRight className="h-4 w-4 stroke-[2.2]" />
                  </button>
                </div>
              </div>
              <div className="flex items-center justify-between border-t border-white/10 pt-2">
                <span className="inline-flex items-center gap-1.5 text-[11px] font-medium text-zinc-400">
                  {volume === 0 ? (
                    <VolumeX className="h-3.5 w-3.5 text-red-400" />
                  ) : (
                    <Volume2 className="h-3.5 w-3.5 text-[#e8f500]" />
                  )}
                  <span>Volume</span>
                </span>
                <div className="flex items-center gap-1.5">
                  <button
                    type="button"
                    onClick={() => onChangeVolume(volume > 0 ? 0 : 75)}
                    className="btn-shine rounded-full border border-white/10 bg-white/[0.06] px-2.5 py-1 text-[10px] font-semibold text-zinc-200 hover:bg-white/15 transition cursor-pointer"
                    aria-label="Mute or unmute audio"
                  >
                    {volume === 0 ? 'Unmute' : 'Mute'}
                  </button>
                  <button
                    type="button"
                    onClick={() => onChangeVolume(Math.max(0, volume - 10))}
                    className="btn-shine flex h-7 w-7 items-center justify-center rounded-full bg-white/10 text-white hover:bg-white/20 transition cursor-pointer"
                    aria-label="Volume down"
                  >
                    <Minus className="h-3.5 w-3.5" />
                  </button>
                  <span className="w-8 text-center text-[11px] font-bold text-white tabular-nums">
                    {volume}%
                  </span>
                  <button
                    type="button"
                    onClick={() => onChangeVolume(Math.min(100, volume + 10))}
                    className="btn-shine flex h-7 w-7 items-center justify-center rounded-full bg-white/10 text-white hover:bg-white/20 transition cursor-pointer"
                    aria-label="Volume up"
                  >
                    <Plus className="h-3.5 w-3.5" />
                  </button>
                </div>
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
          )
        ) : (
          /* SCREEN 3: Vehicle Detail & Route View */
          <div
            className={`pointer-events-none flex h-full flex-col justify-between ${
              isTabletHorizontal ? 'py-5' : 'px-4 pt-4 pb-5'
            } ${exitingScreen === 'detail' ? 'ui-exit-down' : 'ui-enter-up'}`}
          >
            {/* Top Bar */}
            <header className="pointer-events-auto flex items-center justify-between">
              <button
                type="button"
                onClick={() => transitionToScreen('home')}
                className="btn-shine flex h-9 w-9 items-center justify-center rounded-full border border-white/10 bg-black/60 text-white backdrop-blur hover:bg-white/15 transition cursor-pointer"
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
            <div className="pointer-events-auto flex flex-col gap-3">
              <div className="flex items-center justify-between">
                <h2 className="text-xl font-bold text-white">Nissan Qashqai</h2>
                <span className="inline-flex items-center gap-1 text-xs font-semibold text-zinc-300">
                  <Star className="h-3.5 w-3.5 fill-[#e8f500] text-[#e8f500]" />
                  1.5 dCi
                </span>
              </div>

              <div className={isTabletHorizontal ? 'grid grid-cols-12 gap-3 items-stretch' : 'flex flex-col gap-3'}>
                {/* 3-Column Spec Cards */}
                <div className={`grid grid-cols-3 gap-2 ${isTabletHorizontal ? 'col-span-5' : ''}`}>
                  <div className="volt-card flex flex-col items-center justify-center rounded-2xl p-2.5 text-center backdrop-blur-xl">
                    <Gauge className="h-4 w-4 text-[#e8f500]" />
                    <span className="mt-1.5 text-[10px] text-zinc-400">Speed</span>
                    <span className="text-xs font-bold text-white">{displayedSpeed} mph</span>
                  </div>
                  <div className="volt-card flex flex-col items-center justify-center rounded-2xl p-2.5 text-center backdrop-blur-xl">
                    <Fuel className="h-4 w-4 text-[#e8f500]" />
                    <span className="mt-1.5 text-[10px] text-zinc-400">Fuel</span>
                    <span className="text-xs font-bold text-white">76%</span>
                  </div>
                  <div className="volt-card flex flex-col items-center justify-center rounded-2xl p-2.5 text-center backdrop-blur-xl">
                    <Armchair className="h-4 w-4 text-[#e8f500]" />
                    <span className="mt-1.5 text-[10px] text-zinc-400">Cabin</span>
                    <span className="text-xs font-bold text-white">5 Seats</span>
                  </div>
                </div>

                {/* Location & Mini Volt Route Card */}
                <div
                  className={`volt-card flex items-center justify-between gap-3 rounded-2xl p-3 backdrop-blur-xl ${
                    isTabletHorizontal ? 'col-span-4' : ''
                  }`}
                >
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
                <div
                  className={`volt-card flex items-center justify-between gap-3 rounded-2xl p-3 backdrop-blur-xl ${
                    isTabletHorizontal ? 'col-span-3' : ''
                  }`}
                >
                  <div>
                    <div className="text-[10px] text-zinc-400">Climate</div>
                    <div className="text-sm font-bold text-white">{driverTemp.toFixed(1)}°C</div>
                  </div>
                  <button
                    type="button"
                    onClick={() => onSelectTab('navigation')}
                    className="btn-shine btn-shine-cta flex-1 rounded-full bg-[#e8f500] py-2.5 text-center text-xs font-bold text-black hover:brightness-105 transition cursor-pointer"
                  >
                    Start Navigation
                  </button>
                </div>
              </div>
              {showVoltMediaBar && renderVoltMediaBar()}
            </div>
          </div>
        )
        )}
      </div>
    </div>
  );
};
