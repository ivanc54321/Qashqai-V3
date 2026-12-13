import React, { useEffect, useMemo, useState } from 'react';
import {
  Bluetooth,
  Camera,
  Car,
  CloudSun,
  Disc3,
  Fuel,
  Gauge,
  Heart,
  Info,
  ListMusic,
  Menu,
  Mic,
  Minus,
  Moon,
  Navigation,
  Palette,
  PanelBottomClose,
  Pause,
  Play,
  Plus,
  Radio,
  Repeat,
  Route,
  Signal,
  SkipBack,
  SkipForward,
  Sparkles,
  Sun,
  Volume2,
  VolumeX,
  Wifi,
  Wrench,
} from 'lucide-react';
import { isVoiceMuted, setVoiceMuted, stopSpeaking } from '../utils/voiceAssistant';
import { haversineMeters } from '../utils/speedCameras';
import type { LayoutMode } from './CarScene';
import type { TabKey } from './MenuStrip';
import type { DashboardTheme } from '../types/theme';
import {
  MetallicCarIcon,
  MetallicHomeIcon,
  MetallicMusicIcon,
  MetallicNavIcon,
  ServicesGridMotif,
  SurroundLensMotif,
} from './ObsidianIcons';
import { ObsidianNavMap } from './ObsidianNavMap';
import {
  DEFAULT_THEATRE_VISUAL_CONFIG,
  THEATRE_SHADER_PRESETS,
  type TheatreShaderPreset,
  type TheatreVisualConfig,
} from './TheatreVisualizer3D';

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
  onSelectTheme: (theme: DashboardTheme) => void;
  layoutMode: LayoutMode;
  volume: number;
  onChangeVolume: (next: number) => void;
  theatreMode?: boolean;
  theatreMediaMode?: 'radio' | 'spotify';
  onSelectTheatreMediaMode?: (mode: 'radio' | 'spotify') => void;
  onExitTheatre?: () => void;
  nightDim?: boolean;
  onToggleNightDim?: () => void;
  theatreVisualConfig?: TheatreVisualConfig;
  onChangeTheatreVisualConfig?: (next: TheatreVisualConfig) => void;
  children?: React.ReactNode;
}

function getGreeting(): string {
  const hour = new Date().getHours();
  if (hour < 12) return 'Good Morning, Ivan';
  if (hour < 18) return 'Good Afternoon, Ivan';
  return 'Good Evening, Ivan';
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
  theme,
  onSelectTheme,
  layoutMode,
  volume,
  onChangeVolume,
  theatreMode = false,
  theatreMediaMode = 'radio',
  onSelectTheatreMediaMode,
  onExitTheatre,
  nightDim = false,
  onToggleNightDim,
  theatreVisualConfig = DEFAULT_THEATRE_VISUAL_CONFIG,
  onChangeTheatreVisualConfig,
  children,
}) => {
  const [now, setNow] = useState(() => new Date());
  const [likedTrack, setLikedTrack] = useState(true);
  const [repeatOn, setRepeatOn] = useState(false);
  const [mediaProgressPct, setMediaProgressPct] = useState(33);
  const [elapsedSec, setElapsedSec] = useState(119); // 01:59
  const [showMediaPlayer, setShowMediaPlayer] = useState(false);
  const [bottomDrawerOpen, setBottomDrawerOpen] = useState(false);
  const [isMinimizing, setIsMinimizing] = useState(false);
  const [voiceMuted, setVoiceMutedState] = useState<boolean>(() => isVoiceMuted());
  const [petrolLevelPct] = useState<number>(76);
  const [distanceTraveledMi, setDistanceTraveledMi] = useState<number>(() => {
    try {
      const saved = Number(localStorage.getItem('qashqai-trip-miles'));
      return Number.isFinite(saved) && saved >= 0 ? saved : 14.2;
    } catch {
      return 14.2;
    }
  });

  // Accumulate live distance traveled from GPS movement
  useEffect(() => {
    if (typeof navigator === 'undefined' || !('geolocation' in navigator)) return;
    let lastPos: { lat: number; lon: number } | null = null;
    const watchId = navigator.geolocation.watchPosition(
      (pos) => {
        const lat = pos.coords.latitude;
        const lon = pos.coords.longitude;
        if (lastPos) {
          const deltaMeters = haversineMeters(lastPos.lat, lastPos.lon, lat, lon);
          // Ignore GPS jitter (<15m) or sudden jumps (>500m in one tick)
          if (deltaMeters >= 15 && deltaMeters <= 500) {
            const deltaMiles = deltaMeters / 1609.344;
            setDistanceTraveledMi((prev) => {
              const next = +(prev + deltaMiles).toFixed(1);
              try {
                localStorage.setItem('qashqai-trip-miles', String(next));
              } catch {
                // Ignore storage errors
              }
              return next;
            });
            lastPos = { lat, lon };
          }
        } else {
          lastPos = { lat, lon };
        }
      },
      () => {},
      { enableHighAccuracy: true, maximumAge: 4000, timeout: 12000 }
    );
    return () => navigator.geolocation.clearWatch(watchId);
  }, []);

  const handleMinimizeToDock = () => {
    if (isMinimizing) return;
    setIsMinimizing(true);
    setTimeout(() => {
      setIsMinimizing(false);
      onReturnToBentoHome();
    }, 280);
  };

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

  const [weather, setWeather] = useState<{ tempC: number; label: string }>({
    tempC: 11,
    label: 'Partly Cloudy',
  });

  useEffect(() => {
    let cancelled = false;
    fetch(
      'https://api.open-meteo.com/v1/forecast?latitude=51.356&longitude=1.391&current=temperature_2m,weather_code'
    )
      .then((r) => (r.ok ? r.json() : null))
      .then((data) => {
        if (cancelled || !data?.current) return;
        const tempC = Math.round(Number(data.current.temperature_2m));
        const code = Number(data.current.weather_code);
        const label =
          code === 0
            ? 'Clear Sky'
            : code <= 3
              ? 'Partly Cloudy'
              : code <= 48
                ? 'Foggy'
                : code <= 67
                  ? 'Rain'
                  : code <= 77
                    ? 'Snow'
                    : 'Showers';
        if (!Number.isNaN(tempC)) {
          setWeather({ tempC, label });
        }
      })
      .catch(() => {
        // Keep fallback weather
      });
    return () => {
      cancelled = true;
    };
  }, []);

  const greeting = useMemo(() => getGreeting(), []);
  const isBentoHome = menuCollapsed;
  const isVerticalMobile = layoutMode === 'vertical-mobile';
  const isMediaPageOpen = !isBentoHome && activeTab === 'media';
  const showBottomMediaBar = !isMediaPageOpen && (showMediaPlayer || isVerticalMobile);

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
          isVerticalMobile ? (
            /* Vertical Mobile Home: 3D Car Stage at Top (~38%) + Telemetry Strip & Nav/AI Card at Bottom (~62%) */
            <div className="flex flex-1 min-h-0 flex-col gap-2">
              {/* Top ~38% Unobstructed 3D Qashqai Stage */}
              <div className="pointer-events-none relative flex h-[38%] shrink-0 flex-col justify-between p-1.5">
                <div className="relative z-10 flex items-start justify-between gap-2">
                  <div>
                    <div className="text-sm font-medium tracking-tight text-[#f5f2ec]">
                      {greeting}
                    </div>
                    <div className="mt-0.5 flex items-center gap-1.5">
                      <CloudSun className="h-3.5 w-3.5 text-[#d4b483] shrink-0" />
                      <span className="text-[11px] font-medium tracking-wide text-[#e5e2dc] tabular-nums">
                        {weather.tempC}°C
                      </span>
                      <span className="text-[11px] font-medium text-[#c9b086]">
                        {weather.label}
                      </span>
                    </div>
                  </div>
                </div>

                <div className="relative z-10 flex items-center gap-1.5 text-[10px] text-[#9a958d]">
                  <Info className="h-3 w-3 shrink-0 text-[#8d887f]" />
                  <span className="truncate">Nissan Qashqai J10 • 1.5 dCi • System Ready</span>
                </div>
              </div>

              {/* Bottom ~62%: Compact Petrol/Distance Strip + Full-Width Nav/AI Card */}
              <div className="pointer-events-auto ui-enter-up stagger-1 flex flex-1 min-h-0 flex-col gap-2">
                <div className="flex shrink-0 items-center justify-between gap-3 rounded-xl obsidian-card px-3 py-2">
                  <div className="flex flex-1 items-center gap-2 min-w-0">
                    <Fuel className="h-3.5 w-3.5 shrink-0 text-[#d4b483]" />
                    <span className="text-[11px] text-[#b5afa5]">Petrol</span>
                    <div className="h-1.5 flex-1 max-w-[96px] overflow-hidden rounded-full bg-white/10">
                      <div
                        className="h-full rounded-full"
                        style={{
                          width: `${petrolLevelPct}%`,
                          background: 'linear-gradient(90deg, #8d6d42 0%, #d4b483 70%, #f1dec0 100%)',
                        }}
                      />
                    </div>
                    <span className="text-[11px] font-semibold text-[#f1ede6] tabular-nums">
                      {petrolLevelPct}%
                    </span>
                  </div>

                  <div className="h-3.5 w-px bg-white/10 shrink-0" />

                  <div className="flex items-center gap-1.5 shrink-0">
                    <Route className="h-3.5 w-3.5 text-[#d4b483]" />
                    <span className="text-[11px] text-[#b5afa5]">Trip</span>
                    <span className="text-[11px] font-semibold text-[#f1ede6] tabular-nums">
                      {distanceTraveledMi.toFixed(1)} mi
                    </span>
                  </div>
                </div>

                <div className="flex-1 min-h-0">
                  <ObsidianNavMap
                    onOpenMap={() => onSelectTab('navigation')}
                    onOpenAiChat={onToggleAssistant}
                    assistantOpen={assistantOpen}
                  />
                </div>
              </div>
            </div>
          ) : (
            <>
              <div className="grid flex-1 min-h-0 grid-cols-12 gap-2.5 sm:gap-3">
                {/* Left Column (~42%): Dark Vector Navigation Map */}
                <div className="pointer-events-auto ui-enter-up stagger-1 col-span-5 hidden sm:block min-h-0">
                  <ObsidianNavMap
                    onOpenMap={() => onSelectTab('navigation')}
                    onOpenAiChat={onToggleAssistant}
                    assistantOpen={assistantOpen}
                  />
                </div>

                {/* Center Column (~16%): Two Stacked Service Tiles */}
                <div className="pointer-events-auto ui-enter-up stagger-2 col-span-4 sm:col-span-2 flex flex-col gap-2.5 sm:gap-3 min-h-0">
                  <button
                    type="button"
                    onClick={() => onSelectTab('carInfo')}
                    className="btn-shine relative flex flex-1 flex-col items-start justify-between overflow-hidden rounded-2xl obsidian-card p-3 text-left transition hover:brightness-110 cursor-pointer"
                  >
                    <div className="relative z-10 w-full">
                      <div className="text-xs sm:text-[13px] font-medium text-[#f1ede6]">
                        More Services ›
                      </div>
                      <div className="mt-0.5 text-[10px] text-[#7c7770]">
                        Diagnostics &amp; MOT
                      </div>
                    </div>

                    {/* Petrol Level & Distance Traveled */}
                    <div className="relative z-10 my-2 flex w-full flex-col gap-2">
                      <div className="flex flex-col gap-1">
                        <div className="flex items-center justify-between text-[10px]">
                          <span className="inline-flex items-center gap-1 text-[#b5afa5]">
                            <Fuel className="h-3 w-3 shrink-0 text-[#d4b483]" />
                            <span>Petrol</span>
                          </span>
                          <span className="font-semibold text-[#f1ede6] tabular-nums">
                            {petrolLevelPct}%
                          </span>
                        </div>
                        <div className="h-1.5 w-full overflow-hidden rounded-full bg-white/10">
                          <div
                            className="h-full rounded-full transition-all duration-500"
                            style={{
                              width: `${petrolLevelPct}%`,
                              background: 'linear-gradient(90deg, #8d6d42 0%, #d4b483 70%, #f1dec0 100%)',
                            }}
                          />
                        </div>
                      </div>

                      <div className="flex items-center justify-between text-[10px]">
                        <span className="inline-flex items-center gap-1 text-[#b5afa5]">
                          <Route className="h-3 w-3 shrink-0 text-[#d4b483]" />
                          <span>Distance</span>
                        </span>
                        <span className="font-semibold text-[#f1ede6] tabular-nums">
                          {distanceTraveledMi.toFixed(1)} mi
                        </span>
                      </div>
                    </div>

                    <div className="relative z-10 flex flex-col gap-0.5 text-[10px] text-[#b5afa5]">
                      <span className="truncate">MOT • Oct 2026</span>
                      <span className="truncate text-[#8d887f]">DPF &amp; Oil OK</span>
                    </div>
                    <ServicesGridMotif className="pointer-events-none absolute right-0 bottom-0 h-20 w-24 opacity-90" />
                  </button>

                  <button
                    type="button"
                    onClick={() => onSelectTab('camera')}
                    className="btn-shine relative flex flex-1 flex-col items-start justify-between overflow-hidden rounded-2xl obsidian-card p-3 text-left transition hover:brightness-110 cursor-pointer"
                  >
                    <div className="relative z-10">
                      <div className="flex items-center gap-1.5 text-xs sm:text-[13px] font-medium text-[#f1ede6]">
                        <span>360° View ›</span>
                        {cabinCamActive && (
                          <span className="h-1.5 w-1.5 rounded-full bg-red-500 animate-pulse" />
                        )}
                      </div>
                      <div className="mt-0.5 text-[10px] text-[#7c7770]">
                        Cabin &amp; Surround
                      </div>
                    </div>
                    <div className="relative z-10 flex flex-col gap-0.5 text-[10px] text-[#b5afa5]">
                      <span className="truncate">
                        {cabinCamActive ? 'Dashcam REC' : 'Cam Standby'}
                      </span>
                      <span className="truncate text-[#8d887f]">Sentry Ready</span>
                    </div>
                    <SurroundLensMotif className="pointer-events-none absolute right-0 bottom-0 h-20 w-28 opacity-95" />
                  </button>
                </div>

                {/* Right Column (~42%): Pure Unobstructed 3D Qashqai Showcase (seamless, borderless) */}
                <div className="pointer-events-none ui-enter-up stagger-3 col-span-8 sm:col-span-5 relative flex flex-col justify-between rounded-2xl bg-gradient-to-br from-transparent via-transparent to-black/45 p-3.5 sm:p-4">
                  {/* Top-Left Greeting & Live Weather */}
                  <div className="relative z-10">
                    <div className="text-sm sm:text-base font-medium tracking-tight text-[#f5f2ec]">
                      {greeting}
                    </div>
                    <div className="mt-1.5 flex items-center gap-2">
                      <CloudSun className="h-3.5 w-3.5 text-[#d4b483] shrink-0" />
                      <span className="text-[11px] font-medium tracking-wide text-[#e5e2dc] tabular-nums">
                        {weather.tempC}°C
                      </span>
                      <span className="text-[11px] font-medium text-[#c9b086]">
                        {weather.label}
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
          )
        ) : null}

        {/* Slide-Out Sub-Panel — always mounted so audio keeps playing when minimised */}
        <div
          aria-hidden={isBentoHome}
          className={`${!isBentoHome || isMinimizing ? 'flex flex-1 min-h-0 flex-col' : 'hidden'}`}
        >
          {theatreMode && isMediaPageOpen ? (
            <div className="pointer-events-none flex-1 min-h-0">{children}</div>
          ) : (
            <>
              {isVerticalMobile && (
                <div className="pointer-events-none h-[38%] shrink-0" aria-hidden="true" />
              )}
              <div
                className={`pointer-events-auto relative flex-1 min-h-0 overflow-hidden rounded-2xl obsidian-card-gold p-2.5 flex flex-col gap-2 origin-bottom transition-all duration-300 ease-[cubic-bezier(0.22,1,0.36,1)] ${
                  isMinimizing
                    ? 'translate-y-[85%] scale-75 opacity-0 pointer-events-none'
                    : 'panel-enter-from-dock translate-y-0 scale-100 opacity-100'
                } ${
                  isVerticalMobile
                    ? 'w-full'
                    : activeTab === 'carInfo' || activeTab === 'engine'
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
                      onClick={handleMinimizeToDock}
                      className="flex h-7 w-7 items-center justify-center rounded-lg bg-white/[0.05] text-[#b5afa5] hover:bg-white/10 hover:text-white transition cursor-pointer"
                      title="Minimize to Bottom Dock"
                      aria-label="Minimize panel to bottom dock"
                    >
                      <PanelBottomClose className="h-3.5 w-3.5" />
                    </button>
                    <button
                      type="button"
                      onClick={handleMinimizeToDock}
                      className="btn-shine rounded-lg bg-white/[0.05] px-2.5 py-1 text-[11px] font-medium text-[#e5dfd3] hover:bg-white/10 transition cursor-pointer"
                    >
                      ← Cockpit
                    </button>
                  </div>
                </div>
                <div className="obsidian-menustrip-scope flex-1 min-h-0 overflow-y-auto">
                  {children}
                </div>
              </div>
            </>
          )}
        </div>
      </div>

      {/* Bottom Stack: Toggleable Media Bar + Slide-Up Controls Drawer + Minimal Metallic Climate Dock */}
      <div className="pointer-events-auto relative z-40 shrink-0 flex flex-col bg-black/95 pb-[env(safe-area-inset-bottom)] shadow-[0_-18px_44px_rgba(0,0,0,0.92)]">
        {/* Music Player Bar — visible when Media button is pressed OR on vertical mobile, hidden when Media side panel is open */}
        <div
          className={`overflow-hidden transition-all duration-300 ease-out ${
            showBottomMediaBar ? 'max-h-14 opacity-100' : 'max-h-0 opacity-0 pointer-events-none'
          }`}
        >
          <div className="relative flex h-11 sm:h-12 items-center justify-between gap-3 bg-[#040405] px-4 sm:px-6">
            {/* Warm Bronze Progress Fill (reaches past heart icon & fades smoothly) */}
            <div
              className="pointer-events-none absolute inset-y-0 left-0 bronze-progress-fill transition-all duration-700"
              style={{ width: `${Math.min(34, Math.max(26, mediaProgressPct * 0.65))}%` }}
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
              {isAudioPlaying && (
                <span className="inline-flex h-3.5 shrink-0 items-end gap-[2px]" aria-hidden="true">
                  {[
                    { delay: '0ms', height: '55%' },
                    { delay: '140ms', height: '100%' },
                    { delay: '280ms', height: '45%' },
                    { delay: '90ms', height: '85%' },
                    { delay: '210ms', height: '65%' },
                  ].map((bar, idx) => (
                    <span
                      key={idx}
                      className="apple-eq-bar w-[2px] rounded-full bg-[#e6cc9f]"
                      style={{ height: bar.height, animationDelay: bar.delay }}
                    />
                  ))}
                </span>
              )}
            </button>

            {/* Right Volume Buttons & Timestamp */}
            <div className="relative z-10 flex shrink-0 items-center gap-2">
              <div className="flex items-center gap-1 rounded-full border border-white/10 bg-white/[0.04] px-1.5 py-0.5">
                <button
                  type="button"
                  onClick={() => onChangeVolume(volume > 0 ? 0 : 75)}
                  className="btn-shine flex h-6 w-6 items-center justify-center rounded-full text-[#d4b483] hover:bg-white/10 transition cursor-pointer"
                  aria-label="Mute or unmute audio"
                  title={volume === 0 ? 'Unmute' : 'Mute'}
                >
                  {volume === 0 ? (
                    <VolumeX className="h-3 w-3 text-red-400" />
                  ) : (
                    <Volume2 className="h-3 w-3 text-[#d4b483]" />
                  )}
                </button>
                <button
                  type="button"
                  onClick={() => onChangeVolume(Math.max(0, volume - 10))}
                  className="btn-shine flex h-6 w-6 items-center justify-center rounded-full text-[#e5e2dc] hover:bg-white/10 transition cursor-pointer"
                  aria-label="Volume down"
                  title="Volume down"
                >
                  <Minus className="h-3 w-3" />
                </button>
                <span className="min-w-[28px] text-center text-[10px] font-semibold text-[#f1ede6] tabular-nums">
                  {volume}%
                </span>
                <button
                  type="button"
                  onClick={() => onChangeVolume(Math.min(100, volume + 10))}
                  className="btn-shine flex h-6 w-6 items-center justify-center rounded-full text-[#e5e2dc] hover:bg-white/10 transition cursor-pointer"
                  aria-label="Volume up"
                  title="Volume up"
                >
                  <Plus className="h-3 w-3" />
                </button>
              </div>
              <span className="hidden sm:inline text-[11px] font-medium tabular-nums text-[#d6d2ca]">
                {formatMmSs(elapsedSec)} / 04:20
              </span>
            </div>
          </div>
        </div>

        {/* Slide-Up Expandable Bottom Menu Drawer */}
        <div
          className={`transition-all duration-300 ease-out ${
            bottomDrawerOpen
              ? 'max-h-[65vh] overflow-y-auto opacity-100'
              : 'max-h-0 overflow-hidden opacity-0 pointer-events-none'
          }`}
        >
          <div className="flex flex-col gap-2 bg-[#0a0a0c] px-4 sm:px-6 py-2.5">
            <div className="flex flex-wrap items-center justify-between gap-2">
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
                  { key: 'about', label: 'About Us', Icon: Info },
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
                    className={`btn-shine inline-flex items-center gap-1.5 rounded-xl px-2.5 py-1.5 text-[11px] font-medium transition cursor-pointer ${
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
                className={`btn-shine inline-flex items-center gap-1.5 rounded-xl px-2.5 py-1.5 text-[11px] font-medium transition cursor-pointer ${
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
                className={`btn-shine inline-flex items-center gap-1.5 rounded-xl px-2.5 py-1.5 text-[11px] font-medium transition cursor-pointer ${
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
            </div>
            </div>

            {/* Direct Theme & Display Customizations Row inside Burger Menu */}
            <div className="flex flex-wrap items-center justify-between gap-2 border-t border-white/[0.06] pt-2">
              <div className="flex flex-wrap items-center gap-1.5">
                <span className="inline-flex items-center gap-1 text-[10px] font-medium uppercase tracking-wider text-[#8d887f] shrink-0 mr-1">
                  <Palette className="h-3 w-3 text-[#d4b483]" />
                  Theme:
                </span>
                {(
                  [
                    { id: 'obsidian-luxe', label: 'Obsidian Luxe' },
                    { id: 'classic', label: 'Classic' },
                    { id: 'agama', label: 'AGAMA' },
                    { id: 'volt', label: 'Volt' },
                    { id: 'vivid', label: 'Vivid' },
                  ] as const
                ).map(({ id, label }) => {
                  const isSelected = theme === id;
                  return (
                    <button
                      key={id}
                      type="button"
                      onClick={() => {
                        onSelectTheme(id);
                        setBottomDrawerOpen(false);
                      }}
                      className={`btn-shine shrink-0 rounded-lg px-2.5 py-1 text-[11px] font-medium transition cursor-pointer ${
                        isSelected
                          ? 'bg-[#d4b483]/20 text-[#f0d9b5]'
                          : 'bg-white/[0.04] text-[#b5afa5] hover:bg-white/[0.08] hover:text-white'
                      }`}
                    >
                      {label}
                    </button>
                  );
                })}
              </div>

              <div className="flex items-center gap-2">
                {onToggleNightDim && (
                  <button
                    type="button"
                    onClick={onToggleNightDim}
                    className={`inline-flex items-center gap-1.5 rounded-lg px-2.5 py-1 text-[11px] font-medium transition cursor-pointer ${
                      nightDim
                        ? 'bg-[#d4b483]/20 text-[#f0d9b5]'
                        : 'bg-white/[0.04] text-[#b5afa5] hover:bg-white/[0.08] hover:text-white'
                    }`}
                    title="Toggle Night Dimmer"
                  >
                    {nightDim ? (
                      <Moon className="h-3 w-3 text-[#d4b483]" />
                    ) : (
                      <Sun className="h-3 w-3 text-[#d4b483]" />
                    )}
                    <span>{nightDim ? 'Night Dim: ON' : 'HUD Bright'}</span>
                  </button>
                )}

                {/* Passenger Dual-Zone Climate Control (moved from footer) */}
                <div className="flex items-center gap-1 rounded-lg bg-white/[0.04] px-2 py-1">
                  <span className="text-[10px] uppercase tracking-wider text-[#8d887f] mr-0.5">
                    Pass
                  </span>
                  <button
                    type="button"
                    onClick={() =>
                      onChangePassengerTemp(Math.max(16, Number((passengerTemp - 0.5).toFixed(1))))
                    }
                    className="flex h-5 w-5 items-center justify-center rounded text-xs text-[#b5afa5] hover:bg-white/10 hover:text-white cursor-pointer"
                    aria-label="Decrease passenger temperature"
                  >
                    −
                  </button>
                  <span className="text-[11px] font-medium tabular-nums text-[#e5e2dc] px-0.5">
                    {passengerTemp.toFixed(1)}°C
                  </span>
                  <button
                    type="button"
                    onClick={() =>
                      onChangePassengerTemp(Math.min(28, Number((passengerTemp + 0.5).toFixed(1))))
                    }
                    className="flex h-5 w-5 items-center justify-center rounded text-xs text-[#b5afa5] hover:bg-white/10 hover:text-white cursor-pointer"
                    aria-label="Increase passenger temperature"
                  >
                    +
                  </button>
                </div>
              </div>
            </div>

            {/* 3D Equalizer & Visualizer Customizations Row */}
            {onChangeTheatreVisualConfig && (
              <div className="flex flex-wrap items-center justify-between gap-2 border-t border-white/[0.06] pt-2">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="inline-flex items-center gap-1 text-[10px] font-medium uppercase tracking-wider text-[#8d887f] shrink-0">
                    <Sparkles className="h-3 w-3 text-[#d4b483]" />
                    Equalizer:
                  </span>
                  <select
                    value={theatreVisualConfig.preset}
                    onChange={(e) => {
                      const key = e.target.value as TheatreShaderPreset;
                      const p = THEATRE_SHADER_PRESETS[key];
                      if (p) {
                        onChangeTheatreVisualConfig({
                          ...theatreVisualConfig,
                          preset: key,
                          accentColor: p.hex,
                          rainbowMode: p.rainbow,
                        });
                      }
                    }}
                    className="rounded-lg border border-white/10 bg-[#141418] px-2 py-1 text-[11px] text-[#e5e2dc] outline-none cursor-pointer"
                    aria-label="Equalizer shader preset"
                  >
                    {Object.entries(THEATRE_SHADER_PRESETS).map(([key, p]) => (
                      <option key={key} value={key}>
                        {p.label}
                      </option>
                    ))}
                  </select>
                  <label className="flex items-center gap-1.5 text-[10px] text-[#b5afa5]">
                    <span>Glow</span>
                    <input
                      type="range"
                      min="0.2"
                      max="2.0"
                      step="0.05"
                      value={theatreVisualConfig.glowIntensity}
                      onChange={(e) =>
                        onChangeTheatreVisualConfig({
                          ...theatreVisualConfig,
                          glowIntensity: parseFloat(e.target.value),
                        })
                      }
                      className="w-16 accent-[#d4b483] cursor-pointer"
                    />
                  </label>
                </div>

                <div className="flex flex-wrap items-center gap-1.5">
                  {[
                    {
                      label: `Grid: ${theatreVisualConfig.showGrid ? 'ON' : 'OFF'}`,
                      active: theatreVisualConfig.showGrid,
                      onClick: () =>
                        onChangeTheatreVisualConfig({
                          ...theatreVisualConfig,
                          showGrid: !theatreVisualConfig.showGrid,
                        }),
                    },
                    {
                      label: `Reflections: ${theatreVisualConfig.showReflections ? 'ON' : 'OFF'}`,
                      active: theatreVisualConfig.showReflections,
                      onClick: () =>
                        onChangeTheatreVisualConfig({
                          ...theatreVisualConfig,
                          showReflections: !theatreVisualConfig.showReflections,
                        }),
                    },
                    {
                      label: `Peak Caps: ${theatreVisualConfig.showPeakCaps ? 'ON' : 'OFF'}`,
                      active: theatreVisualConfig.showPeakCaps,
                      onClick: () =>
                        onChangeTheatreVisualConfig({
                          ...theatreVisualConfig,
                          showPeakCaps: !theatreVisualConfig.showPeakCaps,
                        }),
                    },
                    {
                      label: `Auto-Orbit: ${theatreVisualConfig.autoOrbit ? 'ON' : 'OFF'}`,
                      active: theatreVisualConfig.autoOrbit,
                      onClick: () =>
                        onChangeTheatreVisualConfig({
                          ...theatreVisualConfig,
                          autoOrbit: !theatreVisualConfig.autoOrbit,
                        }),
                    },
                  ].map((item) => (
                    <button
                      key={item.label}
                      type="button"
                      onClick={item.onClick}
                      className={`rounded-lg px-2 py-1 text-[10px] font-medium transition cursor-pointer ${
                        item.active
                          ? 'bg-[#d4b483]/20 text-[#f0d9b5]'
                          : 'bg-white/[0.04] text-[#9a958d] hover:bg-white/[0.08] hover:text-white'
                      }`}
                    >
                      {item.label}
                    </button>
                  ))}
                </div>
              </div>
            )}
          </div>
        </div>

        {/* Bottom Climate (tablet/desktop) & 4 Brushed-Metallic Icon Dock + Burger Menu Button */}
        <footer
          className={`relative z-20 flex items-center px-3 sm:px-8 ${
            layoutMode === 'vertical-mobile' ? 'justify-center h-16' : 'justify-between h-14 sm:h-12'
          }`}
        >
          {/* Driver Climate (hidden on vertical-mobile) */}
          {layoutMode !== 'vertical-mobile' && (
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
          )}

          {/* Center Dock: Pill-free Theatre Control Strip when in Theatre Mode, else 4 Brushed-Metallic Icons + Menu */}
          {theatreMode && isMediaPageOpen ? (
            <div className="flex items-center justify-center gap-4 sm:gap-7 min-w-0">
              <button
                type="button"
                onClick={onReturnToBentoHome}
                className="flex items-center gap-1.5 bg-transparent border-0 px-1 py-1 text-[11px] font-medium text-[#b5afa5] hover:text-white transition cursor-pointer"
                title="Return to Cockpit"
              >
                <span className="scale-75 -mx-1">
                  <MetallicHomeIcon active={false} />
                </span>
                <span>Cockpit</span>
              </button>

              <button
                type="button"
                onClick={onToggleAssistant}
                className={`flex items-center gap-1.5 bg-transparent border-0 px-1 py-1 text-[11px] font-medium transition cursor-pointer ${
                  assistantOpen ? 'text-[#f0d9b5]' : 'text-[#b5afa5] hover:text-white'
                }`}
                title="AI Voice Assistant"
              >
                <Mic className="h-3.5 w-3.5 text-[#d4b483]" />
                <span>AI</span>
              </button>

              <button
                type="button"
                onClick={() => onExitTheatre?.()}
                className="flex items-center gap-1.5 bg-transparent border-0 px-1 py-1 text-[11px] font-medium text-[#b5afa5] hover:text-white transition cursor-pointer"
                title="Media Drawer"
              >
                <Disc3 className="h-3.5 w-3.5 text-[#d4b483]" />
                <span>Media</span>
              </button>

              <button
                type="button"
                onClick={() => onSelectTheatreMediaMode?.('radio')}
                className={`relative flex items-center gap-1.5 bg-transparent border-0 px-1 py-1 text-[11px] font-semibold transition cursor-pointer ${
                  theatreMediaMode === 'radio'
                    ? 'text-[#f5dfb8]'
                    : 'text-[#9a958d] hover:text-white'
                }`}
                title="Radio"
              >
                <Radio className="h-3.5 w-3.5 text-[#d4b483]" />
                <span>Radio</span>
                {theatreMediaMode === 'radio' && (
                  <span className="absolute -bottom-0.5 inset-x-1 h-[2px] rounded-full bg-[#e6c28b]" />
                )}
              </button>

              <button
                type="button"
                onClick={() => onSelectTheatreMediaMode?.('spotify')}
                className={`relative flex items-center gap-1.5 bg-transparent border-0 px-1 py-1 text-[11px] font-semibold transition cursor-pointer ${
                  theatreMediaMode === 'spotify'
                    ? 'text-[#1ed760]'
                    : 'text-[#9a958d] hover:text-white'
                }`}
                title="Spotify"
              >
                <svg viewBox="0 0 24 24" className="h-3.5 w-3.5 shrink-0" aria-hidden="true">
                  <circle cx="12" cy="12" r="10.5" fill="#1DB954" />
                  <path
                    d="M7.2 9.8c3.2-.9 6.8-.6 9.6.9"
                    fill="none"
                    stroke="#000"
                    strokeWidth="1.7"
                    strokeLinecap="round"
                  />
                  <path
                    d="M8.1 12.6c2.6-.7 5.5-.4 7.8.7"
                    fill="none"
                    stroke="#000"
                    strokeWidth="1.5"
                    strokeLinecap="round"
                  />
                  <path
                    d="M9 15.3c2-.5 4.2-.3 6 .6"
                    fill="none"
                    stroke="#000"
                    strokeWidth="1.3"
                    strokeLinecap="round"
                  />
                </svg>
                <span>Spotify</span>
                {theatreMediaMode === 'spotify' && (
                  <span className="absolute -bottom-0.5 inset-x-1 h-[2px] rounded-full bg-[#1DB954]" />
                )}
              </button>
            </div>
          ) : (
            <div className="flex items-center justify-center gap-4 sm:gap-8 min-w-0">
              <button
                type="button"
                onClick={onReturnToBentoHome}
                className="flex h-12 w-12 sm:h-8 sm:w-8 items-center justify-center rounded-xl transition active:scale-95 cursor-pointer"
                title="Cockpit Home"
                aria-label="Cockpit Home"
              >
                <span className="scale-125 sm:scale-100">
                  <MetallicHomeIcon active={isBentoHome && !showMediaPlayer} />
                </span>
              </button>
              <button
                type="button"
                onClick={() => onSelectTab('navigation')}
                className="flex h-12 w-12 sm:h-8 sm:w-8 items-center justify-center rounded-xl transition active:scale-95 cursor-pointer"
                title="Navigation"
                aria-label="Navigation"
              >
                <span className="scale-125 sm:scale-100">
                  <MetallicNavIcon active={!isBentoHome && activeTab === 'navigation'} />
                </span>
              </button>
              <button
                type="button"
                onClick={() => {
                  if (isMediaPageOpen) {
                    onReturnToBentoHome();
                  } else if (isVerticalMobile) {
                    onSelectTab('media');
                  } else {
                    setShowMediaPlayer((v) => !v);
                  }
                }}
                className="flex h-12 w-12 sm:h-8 sm:w-8 items-center justify-center rounded-xl transition active:scale-95 cursor-pointer"
                title={isVerticalMobile ? 'Media' : 'Toggle Music Player'}
                aria-label="Media Player"
              >
                <span className="scale-125 sm:scale-100">
                  <MetallicMusicIcon
                    active={
                      isVerticalMobile
                        ? !isBentoHome && activeTab === 'media'
                        : showMediaPlayer || (!isBentoHome && activeTab === 'media')
                    }
                  />
                </span>
              </button>
              <button
                type="button"
                onClick={() => onSelectTab('overview')}
                className="flex h-12 w-12 sm:h-8 sm:w-8 shrink-0 items-center justify-center rounded-xl transition active:scale-95 cursor-pointer"
                title="Vehicle Overview"
                aria-label="Vehicle Overview"
              >
                <span className="scale-125 sm:scale-100">
                  <MetallicCarIcon active={!isBentoHome && activeTab === 'overview'} />
                </span>
              </button>
            </div>
          )}

          {/* Right: Burger Menu Button (replaces Passenger 22.0°C readout) */}
          <button
            type="button"
            onClick={() => setBottomDrawerOpen((o) => !o)}
            className={`flex h-10 w-10 sm:h-8 sm:w-8 shrink-0 items-center justify-center rounded-full transition active:scale-95 cursor-pointer ${
              bottomDrawerOpen
                ? 'bg-[#d4b483]/20 text-[#f0d9b5]'
                : 'bg-white/[0.06] text-[#9a958d] hover:text-white'
            }`}
            title={bottomDrawerOpen ? 'Close Menu' : 'Open Customizations & Menu'}
            aria-label={bottomDrawerOpen ? 'Close Menu' : 'Open Customizations & Menu'}
          >
            <Menu className="h-4 w-4" />
          </button>
        </footer>
      </div>
    </div>
  );
};
