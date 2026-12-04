import React, { useEffect, useMemo, useState } from 'react';
import {
  Bluetooth,
  Camera,
  Car,
  ChevronUp,
  Disc3,
  Gauge,
  Heart,
  Info,
  ListMusic,
  Mic,
  Navigation,
  Palette,
  PanelRightClose,
  PanelRightOpen,
  Pause,
  Play,
  Radio,
  Repeat,
  Signal,
  SkipBack,
  SkipForward,
  Volume2,
  VolumeX,
  Wifi,
  Wrench,
} from 'lucide-react';
import { isVoiceMuted, setVoiceMuted, stopSpeaking } from '../utils/voiceAssistant';
import type { LayoutMode } from './CarScene';
import type { TabKey } from './MenuStrip';
import type { DashboardTheme } from '../types/theme';
import {
  MetallicAppsIcon,
  MetallicCarIcon,
  MetallicHomeIcon,
  MetallicMusicIcon,
  MetallicNavIcon,
  ServicesGridMotif,
  SurroundLensMotif,
} from './ObsidianIcons';
import { ObsidianNavMap } from './ObsidianNavMap';

export interface ObsidianLuxeCockpitProps {
  activeTab: TabKey;
  onSelectTab: (tab: TabKey) => void;
  menuCollapsed: boolean;
  onReturnToBentoHome: () => void;
  driverTemp: number;
  onChangeDriverTemp: (next: number) => void;
  passengerTemp: number;
  onChangePassengerTemp: (next: number) => void;
  nowPlayingLabel: string;
  isAudioPlaying: boolean;
  onTogglePlay: () => void;
  onSkipMedia: (dir: 1 | -1) => void;
  cabinCamActive: boolean;
  radioLive: boolean;
  assistantOpen: boolean;
  onToggleAssistant: () => void;
  theme: DashboardTheme;
  onToggleTheme: () => void;
  layoutMode: LayoutMode;
  children?: React.ReactNode;
}

function getGreeting(): string {
  const hour = new Date().getHours();
  if (hour < 12) return 'Good Morning, Qashqai';
  if (hour < 18) return 'Good Afternoon, Qashqai';
  return 'Good Evening, Qashqai';
}

export const ObsidianLuxeCockpit: React.FC<ObsidianLuxeCockpitProps> = ({
  activeTab,
  onSelectTab,
  menuCollapsed,
  onReturnToBentoHome,
  driverTemp,
  onChangeDriverTemp,
  passengerTemp,
  onChangePassengerTemp,
  nowPlayingLabel,
  isAudioPlaying,
  onTogglePlay,
  onSkipMedia,
  cabinCamActive,
  radioLive,
  assistantOpen,
  onToggleAssistant,
  onToggleTheme,
  layoutMode,
  children,
}) => {
  const [now, setNow] = useState(() => new Date());
  const [likedTrack, setLikedTrack] = useState(true);
  const [repeatOn, setRepeatOn] = useState(false);
  const [mediaProgressPct, setMediaProgressPct] = useState(33);
  const [elapsedSec, setElapsedSec] = useState(119); // 01:59
  const [showMediaPlayer, setShowMediaPlayer] = useState(false);
  const [bottomDrawerOpen, setBottomDrawerOpen] = useState(false);
  const [rightRailMinimized, setRightRailMinimized] = useState(false);
  const [voiceMuted, setVoiceMutedState] = useState<boolean>(() => isVoiceMuted());

  const handleToggleVoiceMute = () => {
    const next = !voiceMuted;
    setVoiceMuted(next);
    setVoiceMutedState(next);
    if (next) stopSpeaking();
  };

  useEffect(() => {
    const id = setInterval(() => setNow(new Date()), 15000);
    return () => clearInterval(id);
  }, []);

  useEffect(() => {
    if (!isAudioPlaying) return;
    const id = setInterval(() => {
      setMediaProgressPct((p) => (p >= 96 ? 12 : p + 0.35));
      setElapsedSec((s) => (s >= 260 ? 0 : s + 1));
    }, 1000);
    return () => clearInterval(id);
  }, [isAudioPlaying]);

  const formattedTime = useMemo(
    () =>
      now.toLocaleTimeString('en-US', {
        hour: '2-digit',
        minute: '2-digit',
        hour12: true,
      }),
    [now]
  );

  const formattedDate = useMemo(
    () =>
      now.toLocaleDateString('en-US', {
        month: 'short',
        day: 'numeric',
        weekday: 'long',
      }),
    [now]
  );

  const formatMmSs = (sec: number) => {
    const m = Math.floor(sec / 60);
    const s = sec % 60;
    return `${m < 10 ? '0' : ''}${m}:${s < 10 ? '0' : ''}${s}`;
  };

  const greeting = useMemo(() => getGreeting(), []);
  const isBentoHome = menuCollapsed;
  const isCompact = layoutMode !== 'horizontal-tablet';

  return (
    <div className="pointer-events-none fixed inset-0 z-20 flex flex-col justify-between">
      {/* Minimal Top Status Bar (matches reference) */}
      <header className="pointer-events-auto flex h-8 shrink-0 items-center justify-between px-4 sm:px-6 text-[11px] text-[#e5e2dc]">
        <div className="flex items-center gap-3 min-w-0">
          <span className="font-medium tracking-wide tabular-nums whitespace-nowrap">
            {formattedTime}
          </span>
          <span className="text-[#a5a098] truncate">{formattedDate}</span>
        </div>

        <div className="flex items-center gap-3 text-[#d6d2ca] shrink-0">
          <Signal className="h-3.5 w-3.5" />
          <Bluetooth className="h-3.5 w-3.5" />
          <Wifi className="h-3.5 w-3.5" />
          <span className="text-[10px] font-semibold tracking-tight">5G</span>
        </div>
      </header>

      {/* Main Middle Area: 3-Column Bento Grid OR Sub-Panel Overlay */}
      <div className="relative flex flex-1 min-h-0 flex-col justify-between px-3 sm:px-5 pt-1 pb-1.5">
        {isBentoHome ? (
          <>
            <div className="grid flex-1 min-h-0 grid-cols-12 gap-2.5 sm:gap-3">
              {/* Left Column (~42%): Dark Vector Navigation Map */}
              <div className="pointer-events-auto col-span-5 hidden sm:block min-h-0">
                <ObsidianNavMap onOpenMap={() => onSelectTab('navigation')} />
              </div>

              {/* Center Column (~16%): Two Stacked Service Tiles */}
              <div className="pointer-events-auto col-span-4 sm:col-span-2 flex flex-col gap-2.5 sm:gap-3 min-h-0">
                <button
                  type="button"
                  onClick={() => onSelectTab('carInfo')}
                  className="relative flex flex-1 flex-col items-start justify-start overflow-hidden rounded-2xl obsidian-card p-3 text-left transition hover:brightness-110 cursor-pointer"
                >
                  <div className="relative z-10 text-xs sm:text-[13px] font-medium text-[#f1ede6]">
                    More Services ›
                  </div>
                  <div className="relative z-10 mt-0.5 text-[10px] text-[#7c7770]">
                    View more
                  </div>
                  <ServicesGridMotif className="pointer-events-none absolute right-0 bottom-0 h-20 w-24 opacity-90" />
                </button>

                <button
                  type="button"
                  onClick={() => onSelectTab('camera')}
                  className="relative flex flex-1 flex-col items-start justify-start overflow-hidden rounded-2xl obsidian-card p-3 text-left transition hover:brightness-110 cursor-pointer"
                >
                  <div className="relative z-10 flex items-center gap-1.5 text-xs sm:text-[13px] font-medium text-[#f1ede6]">
                    <span>360° View ›</span>
                    {cabinCamActive && (
                      <span className="h-1.5 w-1.5 rounded-full bg-red-500 animate-pulse" />
                    )}
                  </div>
                  <div className="relative z-10 mt-0.5 text-[10px] text-[#7c7770]">
                    View more
                  </div>
                  <SurroundLensMotif className="pointer-events-none absolute right-0 bottom-0 h-20 w-28 opacity-95" />
                </button>
              </div>

              {/* Right Column (~42%): Pure Unobstructed 3D Qashqai Showcase (seamless, borderless) */}
              <div className="pointer-events-none col-span-8 sm:col-span-5 relative flex flex-col justify-between rounded-2xl bg-gradient-to-br from-transparent via-transparent to-black/45 p-3.5 sm:p-4">
                {/* Top-Left Greeting & Plate */}
                <div className="relative z-10">
                  <div className="text-sm sm:text-base font-medium tracking-tight text-[#f5f2ec]">
                    {greeting}
                  </div>
                  <div className="mt-1.5 flex items-center gap-2">
                    <span className="text-[11px] font-medium tracking-wide text-[#b5afa5]">
                      WG62 HJC
                    </span>
                    <span className="rounded-full bg-[#d4b483]/12 px-2 py-0.5 text-[9px] font-medium text-[#c9b086]">
                      1.5 dCi
                    </span>
                  </div>
                </div>

                {/* Bottom-Left Single Subtle Status Line */}
                <div className="relative z-10 flex items-center gap-1.5 text-[10px] text-[#9a958d]">
                  <Info className="h-3 w-3 shrink-0 text-[#8d887f]" />
                  <span className="truncate">Nissan Qashqai J10 • 1.5 dCi • System Ready</span>
                </div>
              </div>
            </div>

            {/* Subtle 3-Dot Page Indicator */}
            <div className="flex items-center justify-center gap-1.5 pt-1.5" aria-hidden="true">
              <span className="h-0.5 w-3 rounded-full bg-[#e5e2dc]" />
              <span className="h-0.5 w-1.5 rounded-full bg-white/25" />
              <span className="h-0.5 w-1.5 rounded-full bg-white/25" />
            </div>
          </>
        ) : rightRailMinimized ? (
          /* Minimized Right Icon Rail (like Classic MenuStrip icon dock, styled in Obsidian Luxe) */
          <div className="pointer-events-auto ml-auto my-auto flex flex-col items-center gap-1.5 rounded-2xl obsidian-card p-1.5 shadow-[0_24px_60px_rgba(0,0,0,0.92),0_0_32px_rgba(154,123,79,0.12)]">
            <button
              type="button"
              onClick={() => setRightRailMinimized(false)}
              className="flex h-9 w-9 items-center justify-center rounded-xl bg-gradient-to-br from-[#ebd3a7] to-[#c8a46e] text-black shadow-[0_4px_14px_rgba(212,180,131,0.28)] hover:scale-105 transition cursor-pointer"
              title="Expand Panel"
              aria-label="Expand Panel"
            >
              <PanelRightOpen className="h-4 w-4" />
            </button>
            <div className="h-px w-6 bg-white/10 my-0.5" />
            {(
              [
                { key: 'overview', label: 'Overview', Icon: Car },
                { key: 'carInfo', label: 'Car Info', Icon: Info },
                { key: 'navigation', label: 'Navigation', Icon: Navigation },
                { key: 'media', label: 'Media', Icon: Radio },
                { key: 'interior', label: 'Interior', Icon: Gauge },
                { key: 'engine', label: 'Engine', Icon: Wrench },
                { key: 'camera', label: 'Cabin Cam', Icon: Camera },
              ] as { key: TabKey; label: string; Icon: React.ComponentType<{ className?: string }> }[]
            ).map(({ key, label, Icon }) => {
              const isActive = activeTab === key;
              return (
                <button
                  key={key}
                  type="button"
                  onClick={() => {
                    onSelectTab(key);
                    setRightRailMinimized(false);
                  }}
                  className={`relative flex h-9 w-9 items-center justify-center rounded-xl transition cursor-pointer ${
                    isActive
                      ? 'bg-[#d4b483]/20 text-[#f0d9b5]'
                      : 'text-[#9a958d] hover:bg-white/[0.06] hover:text-white'
                  }`}
                  title={label}
                  aria-label={`Open ${label}`}
                >
                  <Icon className="h-4 w-4" />
                  {key === 'camera' && cabinCamActive && (
                    <span className="absolute right-1.5 top-1.5 h-1.5 w-1.5 rounded-full bg-red-500 animate-pulse" />
                  )}
                </button>
              );
            })}
          </div>
        ) : (
          /* Slide-Out Sub-Panel (keeps 3D Qashqai visible on the left for Overview/Nav/Media/Cam, or right for Interior) */
          <div
            className={`pointer-events-auto relative flex-1 min-h-0 overflow-hidden rounded-2xl obsidian-card-gold p-2.5 flex flex-col gap-2 transition-all duration-300 ${
              activeTab === 'carInfo' || activeTab === 'engine'
                ? 'w-full'
                : activeTab === 'interior'
                  ? 'mr-auto w-full sm:w-[44%] max-w-[520px]'
                  : 'ml-auto w-full sm:w-[60%] max-w-[820px]'
            }`}
          >
            <div className="flex items-center justify-between border-b border-white/[0.06] pb-1.5">
              <div className="flex items-center gap-2">
                <span className="h-1.5 w-1.5 rounded-full bg-[#d4b483]" />
                <span className="text-xs font-medium tracking-wide text-[#f0d9b5] uppercase">
                  {activeTab === 'carInfo'
                    ? 'Car Information'
                    : activeTab === 'camera'
                      ? '360° Cabin View'
                      : activeTab}
                </span>
              </div>
              <div className="flex items-center gap-1.5">
                <button
                  type="button"
                  onClick={() => setRightRailMinimized(true)}
                  className="flex h-7 w-7 items-center justify-center rounded-lg bg-white/[0.05] text-[#b5afa5] hover:bg-white/10 hover:text-white transition cursor-pointer"
                  title="Minimize to Icons"
                  aria-label="Minimize panel to icons"
                >
                  <PanelRightClose className="h-3.5 w-3.5" />
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setRightRailMinimized(false);
                    onReturnToBentoHome();
                  }}
                  className="rounded-lg bg-white/[0.05] px-2.5 py-1 text-[11px] font-medium text-[#e5dfd3] hover:bg-white/10 transition cursor-pointer"
                >
                  ← Cockpit
                </button>
              </div>
            </div>
            <div className="obsidian-menustrip-scope flex-1 min-h-0 overflow-y-auto">
              {children}
            </div>
          </div>
        )}
      </div>

      {/* Bottom Stack: Toggleable Media Bar + Slide-Up Controls Drawer + Minimal Metallic Climate Dock */}
      <div className="pointer-events-auto shrink-0 flex flex-col bg-black/95 shadow-[0_-18px_44px_rgba(0,0,0,0.92)]">
        {/* Music Player Bar — ONLY visible when Media button is pressed */}
        <div
          className={`overflow-hidden transition-all duration-300 ease-out ${
            showMediaPlayer ? 'max-h-14 opacity-100' : 'max-h-0 opacity-0 pointer-events-none'
          }`}
        >
          <div className="relative flex h-11 sm:h-12 items-center justify-between gap-3 bg-[#09090a] px-4 sm:px-6">
            {/* Warm Bronze Progress Fill */}
            <div
              className="pointer-events-none absolute inset-y-0 left-0 bronze-progress-fill transition-all duration-700"
              style={{ width: `${mediaProgressPct}%` }}
            />

            {/* Left Unboxed Transport Controls */}
            <div className="relative z-10 flex items-center gap-3 sm:gap-4 shrink-0">
              <button
                type="button"
                onClick={() => onSkipMedia(-1)}
                className="text-[#e5e2dc] hover:text-white transition cursor-pointer"
                aria-label="Previous track or station"
              >
                <SkipBack className="h-4 w-4 fill-current" />
              </button>
              <button
                type="button"
                onClick={onTogglePlay}
                className="text-[#f5f2ec] hover:scale-110 transition cursor-pointer"
                aria-label={isAudioPlaying ? 'Pause' : 'Play'}
              >
                {isAudioPlaying ? (
                  <Pause className="h-4 w-4 fill-current" />
                ) : (
                  <Play className="h-4 w-4 fill-current" />
                )}
              </button>
              <button
                type="button"
                onClick={() => onSkipMedia(1)}
                className="text-[#e5e2dc] hover:text-white transition cursor-pointer"
                aria-label="Next track or station"
              >
                <SkipForward className="h-4 w-4 fill-current" />
              </button>
              <button
                type="button"
                onClick={() => onSelectTab('media')}
                className="hidden sm:inline-flex text-[#c9c3b8] hover:text-white transition cursor-pointer"
                aria-label="Open Full Media"
                title="Open Full Media & Radio"
              >
                <ListMusic className="h-4 w-4" />
              </button>
              <button
                type="button"
                onClick={() => setLikedTrack((v) => !v)}
                className="hidden sm:inline-flex transition cursor-pointer"
                aria-label="Favorite track"
              >
                <Heart
                  className={`h-4 w-4 transition ${
                    likedTrack ? 'fill-[#e6cc9f] text-[#e6cc9f]' : 'text-[#8d887f] hover:text-white'
                  }`}
                />
              </button>
              <button
                type="button"
                onClick={() => setRepeatOn((r) => !r)}
                className={`hidden md:inline-flex transition cursor-pointer ${
                  repeatOn ? 'text-[#d4b483]' : 'text-[#c9c3b8] hover:text-white'
                }`}
                aria-label="Toggle Repeat"
              >
                <Repeat className="h-3.5 w-3.5" />
              </button>
            </div>

            {/* Center Track Info with Album Thumbnail & HQ Badge */}
            <button
              type="button"
              onClick={() => onSelectTab('media')}
              className="relative z-10 flex flex-1 items-center gap-2.5 min-w-0 text-left cursor-pointer group"
            >
              <div className="flex h-7 w-7 shrink-0 items-center justify-center rounded bg-gradient-to-br from-[#3a2f20] to-[#141210] border border-white/10">
                <Disc3 className={`h-4 w-4 text-[#d4b483] ${isAudioPlaying ? 'animate-spin' : ''}`} />
              </div>
              <span className="truncate text-xs font-medium text-[#f5f2ec] group-hover:text-[#f0d9b5] transition">
                {nowPlayingLabel}
              </span>
              <span className="hidden sm:inline-flex shrink-0 items-center rounded border border-[#d4b483]/40 px-1.5 py-0.5 text-[9px] font-semibold tracking-wider text-[#c9b086]">
                {radioLive ? 'LIVE' : 'HQ'}
              </span>
            </button>

            {/* Right Timestamp */}
            <div className="relative z-10 shrink-0 text-[11px] font-medium tabular-nums text-[#d6d2ca]">
              {formatMmSs(elapsedSec)} / 04:20
            </div>
          </div>
        </div>

        {/* Slide-Up Expandable Bottom Menu Drawer */}
        <div
          className={`overflow-hidden transition-all duration-300 ease-out ${
            bottomDrawerOpen ? 'max-h-28 opacity-100' : 'max-h-0 opacity-0 pointer-events-none'
          }`}
        >
          <div className="flex flex-wrap items-center justify-between gap-2 bg-[#0a0a0c] px-4 sm:px-6 py-2">
            {/* Classic Theme Elements: Interior, Engine, Overview, Car Info, Nav, Media, Cabin Cam */}
            <div className="flex items-center gap-1.5 flex-wrap">
              {(
                [
                  { key: 'interior', label: 'Interior', Icon: Gauge },
                  { key: 'engine', label: 'Engine', Icon: Wrench },
                  { key: 'overview', label: 'Overview', Icon: Car },
                  { key: 'carInfo', label: 'Car Info', Icon: Info },
                  { key: 'navigation', label: 'Nav', Icon: Navigation },
                  { key: 'media', label: 'Media', Icon: Radio },
                  { key: 'camera', label: 'Cabin Cam', Icon: Camera },
                ] as { key: TabKey; label: string; Icon: React.ComponentType<{ className?: string }> }[]
              ).map(({ key, label, Icon }) => {
                const isActive = !isBentoHome && activeTab === key;
                return (
                  <button
                    key={key}
                    type="button"
                    onClick={() => {
                      onSelectTab(key);
                      setBottomDrawerOpen(false);
                    }}
                    className={`inline-flex items-center gap-1.5 rounded-xl px-2.5 py-1.5 text-[11px] font-medium transition cursor-pointer ${
                      isActive
                        ? 'bg-[#d4b483]/20 text-[#f0d9b5]'
                        : 'bg-white/[0.04] text-[#b5afa5] hover:bg-white/[0.08] hover:text-white'
                    }`}
                  >
                    <Icon className="h-3.5 w-3.5" />
                    <span>{label}</span>
                  </button>
                );
              })}
            </div>

            {/* Voice AI, Stop Voice & Theme Switcher */}
            <div className="flex items-center gap-1.5">
              <button
                type="button"
                onClick={onToggleAssistant}
                className={`inline-flex items-center gap-1.5 rounded-xl px-2.5 py-1.5 text-[11px] font-medium transition cursor-pointer ${
                  assistantOpen
                    ? 'bg-[#d4b483]/20 text-[#f0d9b5]'
                    : 'bg-white/[0.04] text-[#e5e2dc] hover:bg-white/10'
                }`}
              >
                <Mic className="h-3.5 w-3.5 text-[#d4b483]" />
                <span>Voice AI</span>
              </button>
              <button
                type="button"
                onClick={handleToggleVoiceMute}
                className={`inline-flex items-center gap-1.5 rounded-xl px-2.5 py-1.5 text-[11px] font-medium transition cursor-pointer ${
                  voiceMuted
                    ? 'bg-[#d4b483]/20 text-[#f0d9b5]'
                    : 'bg-white/[0.04] text-[#b5afa5] hover:bg-white/10 hover:text-white'
                }`}
                title={voiceMuted ? 'AI Voice is Off (Click to Unmute)' : 'Stop & Mute AI Voice'}
                aria-label="Stop AI Voice"
              >
                {voiceMuted ? (
                  <VolumeX className="h-3.5 w-3.5 text-[#d4b483]" />
                ) : (
                  <Volume2 className="h-3.5 w-3.5 text-[#d4b483]" />
                )}
                <span className="hidden md:inline">{voiceMuted ? 'Voice Off' : 'Stop Voice'}</span>
              </button>
              <button
                type="button"
                onClick={onToggleTheme}
                className="inline-flex items-center gap-1.5 rounded-xl bg-[#d4b483]/15 px-2.5 py-1.5 text-[11px] font-medium text-[#f0d9b5] hover:bg-[#d4b483]/25 transition cursor-pointer"
                aria-label="Switch UI Theme"
              >
                <Palette className="h-3.5 w-3.5" />
                <span>Classic</span>
              </button>
            </div>
          </div>
        </div>

        {/* Bottom Climate & 5 Brushed-Metallic Icon Dock + Expand Button */}
        <footer
          className={`flex items-center justify-between px-4 sm:px-8 ${
            isCompact ? 'h-11' : 'h-12'
          }`}
        >
          {/* Driver Climate */}
          <div className="flex items-center gap-0.5 shrink-0">
            <button
              type="button"
              onClick={() => onChangeDriverTemp(Math.max(16, Number((driverTemp - 0.5).toFixed(1))))}
              className="px-1 py-1 text-xs text-transparent hover:text-[#9a958d] transition cursor-pointer"
              aria-label="Decrease driver temperature"
              title="Decrease Driver Temp"
            >
              −
            </button>
            <span className="text-xs sm:text-sm font-normal tabular-nums text-[#e5e2dc]">
              {driverTemp.toFixed(1)}
              <span className="ml-0.5 text-[10px] text-[#9a958d]">°C</span>
            </span>
            <button
              type="button"
              onClick={() => onChangeDriverTemp(Math.min(28, Number((driverTemp + 0.5).toFixed(1))))}
              className="px-1 py-1 text-xs text-transparent hover:text-[#9a958d] transition cursor-pointer"
              aria-label="Increase driver temperature"
              title="Increase Driver Temp"
            >
              +
            </button>
          </div>

          {/* 5 Brushed-Metallic Icons + Sleek Expand Drawer Button */}
          <div className="flex items-center justify-center gap-5 sm:gap-8 min-w-0">
            <button
              type="button"
              onClick={onReturnToBentoHome}
              className="flex h-8 w-8 items-center justify-center transition cursor-pointer"
              title="Cockpit Home"
              aria-label="Cockpit Home"
            >
              <MetallicHomeIcon active={isBentoHome && !showMediaPlayer} />
            </button>
            <button
              type="button"
              onClick={() => onSelectTab('navigation')}
              className="flex h-8 w-8 items-center justify-center transition cursor-pointer"
              title="Navigation"
              aria-label="Navigation"
            >
              <MetallicNavIcon active={!isBentoHome && activeTab === 'navigation'} />
            </button>
            <button
              type="button"
              onClick={() => setShowMediaPlayer((v) => !v)}
              className="flex h-8 w-8 items-center justify-center transition cursor-pointer"
              title="Toggle Music Player"
              aria-label="Media Player"
            >
              <MetallicMusicIcon active={showMediaPlayer || (!isBentoHome && activeTab === 'media')} />
            </button>
            <button
              type="button"
              onClick={() => onSelectTab('overview')}
              className="flex h-8 w-8 items-center justify-center transition cursor-pointer"
              title="Vehicle Overview"
              aria-label="Vehicle Overview"
            >
              <MetallicCarIcon active={!isBentoHome && activeTab === 'overview'} />
            </button>
            <button
              type="button"
              onClick={() => onSelectTab('interior')}
              className="flex h-8 w-8 items-center justify-center transition cursor-pointer"
              title="Interior & Engine Apps"
              aria-label="Interior & Engine Apps"
            >
              <MetallicAppsIcon
                active={!isBentoHome && (activeTab === 'interior' || activeTab === 'engine')}
              />
            </button>
            <button
              type="button"
              onClick={() => setBottomDrawerOpen((o) => !o)}
              className={`flex h-7 w-7 items-center justify-center rounded-full transition cursor-pointer ${
                bottomDrawerOpen
                  ? 'bg-[#d4b483]/20 text-[#f0d9b5]'
                  : 'bg-white/[0.05] text-[#9a958d] hover:text-white'
              }`}
              title={bottomDrawerOpen ? 'Collapse Bottom Menu' : 'Expand Bottom Menu'}
              aria-label={bottomDrawerOpen ? 'Collapse Bottom Menu' : 'Expand Bottom Menu'}
            >
              <ChevronUp
                className={`h-3.5 w-3.5 transition-transform duration-300 ${
                  bottomDrawerOpen ? 'rotate-180' : ''
                }`}
              />
            </button>
          </div>

          {/* Passenger Climate */}
          <div className="flex items-center gap-0.5 shrink-0">
            <button
              type="button"
              onClick={() =>
                onChangePassengerTemp(Math.max(16, Number((passengerTemp - 0.5).toFixed(1))))
              }
              className="px-1 py-1 text-xs text-transparent hover:text-[#9a958d] transition cursor-pointer"
              aria-label="Decrease passenger temperature"
              title="Decrease Passenger Temp"
            >
              −
            </button>
            <span className="text-xs sm:text-sm font-normal tabular-nums text-[#e5e2dc]">
              {passengerTemp.toFixed(1)}
              <span className="ml-0.5 text-[10px] text-[#9a958d]">°C</span>
            </span>
            <button
              type="button"
              onClick={() =>
                onChangePassengerTemp(Math.min(28, Number((passengerTemp + 0.5).toFixed(1))))
              }
              className="px-1 py-1 text-xs text-transparent hover:text-[#9a958d] transition cursor-pointer"
              aria-label="Increase passenger temperature"
              title="Increase Passenger Temp"
            >
              +
            </button>
          </div>
        </footer>
      </div>
    </div>
  );
};
