import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  ArrowLeft,
  Car,
  CloudSun,
  DoorOpen,
  Gauge,
  Info,
  LayoutGrid,
  Lightbulb,
  Mic,
  Minus,
  Navigation,
  PackageOpen,
  Palette,
  Pause,
  Play,
  Plus,
  Settings,
  Shirt,
  SkipBack,
  SkipForward,
  SunMoon,
  Volume2,
  Wrench,
} from 'lucide-react';
import { haversineMeters } from '../utils/speedCameras';
import type { CarHotspotState, LayoutMode } from './CarScene';
import type { TabKey } from './MenuStrip';
import type { DashboardTheme } from '../types/theme';

export interface VividCockpitProps {
  activeTab: TabKey;
  onSelectTab: (tab: TabKey) => void;
  menuCollapsed: boolean;
  onReturnToHome: () => void;
  displayedSpeed: number;
  speedLimit: number;
  isOverSpeed: boolean;
  hotspotState: CarHotspotState;
  onToggleHotspot: (key: keyof CarHotspotState) => void;
  nightDim: boolean;
  onToggleNightDim: () => void;
  driverTemp: number;
  onChangeDriverTemp: (next: number) => void;
  passengerTemp: number;
  onChangePassengerTemp: (next: number) => void;
  volume: number;
  onChangeVolume: (next: number) => void;
  nowPlayingLabel: string;
  isAudioPlaying: boolean;
  radioLive: boolean;
  onTogglePlay: () => void;
  onSkipMedia: (dir: 1 | -1) => void;
  assistantOpen: boolean;
  onToggleAssistant: () => void;
  theme: DashboardTheme;
  onSelectTheme: (theme: DashboardTheme) => void;
  onToggleTheme: () => void;
  layoutMode: LayoutMode;
  children?: React.ReactNode;
}

const TILE_SIZE = 256;
const DEFAULT_LAT = 51.3563;
const DEFAULT_LON = 1.3917;
const DEST_LAT = 51.3758;
const DEST_LON = 1.4192;
const VIVID_GREYSCALE_STORAGE_KEY = 'qashqai_vivid_greyscale';

const THEME_OPTIONS: Array<{ id: DashboardTheme; label: string }> = [
  { id: 'obsidian-luxe', label: 'Obsidian Luxe' },
  { id: 'classic', label: 'Classic' },
  { id: 'agama', label: 'AGAMA' },
  { id: 'volt', label: 'Volt' },
  { id: 'vivid', label: 'Vivid' },
];

const TAB_TITLES: Record<TabKey, string> = {
  overview: 'Vehicle Overview',
  carInfo: 'Car Information',
  navigation: 'Navigation',
  media: 'Media & Radio',
  interior: 'Interior View',
  engine: 'Engine Bay',
  camera: 'Cabin Cam',
  about: 'About DriveSmart',
};

function latLonToWorldTile(lat: number, lon: number, zoom: number) {
  const clampedLat = Math.max(-85.0511, Math.min(85.0511, lat));
  const latRad = (clampedLat * Math.PI) / 180;
  const n = 2 ** zoom;
  const x = ((lon + 180) / 360) * n;
  const y = ((1 - Math.log(Math.tan(latRad) + 1 / Math.cos(latRad)) / Math.PI) / 2) * n;
  return { x, y };
}

export const VividCockpit: React.FC<VividCockpitProps> = ({
  activeTab,
  onSelectTab,
  menuCollapsed,
  onReturnToHome,
  displayedSpeed,
  speedLimit,
  isOverSpeed,
  hotspotState,
  onToggleHotspot,
  nightDim,
  onToggleNightDim,
  driverTemp,
  onChangeDriverTemp,
  passengerTemp,
  onChangePassengerTemp,
  volume,
  onChangeVolume,
  nowPlayingLabel,
  isAudioPlaying,
  radioLive,
  onTogglePlay,
  onSkipMedia,
  assistantOpen,
  onToggleAssistant,
  theme,
  onSelectTheme,
  layoutMode,
  children,
}) => {
  const [now, setNow] = useState(() => new Date());
  const [mapZoom, setMapZoom] = useState<number>(16);
  const [speedUnit, setSpeedUnit] = useState<'mph' | 'km/h'>('km/h');
  const [themePickerOpen, setThemePickerOpen] = useState(false);
  const [controlsOpen, setControlsOpen] = useState(false);
  const [greyscale, setGreyscale] = useState<boolean>(() => {
    try {
      return localStorage.getItem(VIVID_GREYSCALE_STORAGE_KEY) === '1';
    } catch {
      return false;
    }
  });

  useEffect(() => {
    try {
      localStorage.setItem(VIVID_GREYSCALE_STORAGE_KEY, greyscale ? '1' : '0');
    } catch {
      // Ignore storage errors
    }
    document.documentElement.dataset.vividGreyscale = greyscale ? 'true' : 'false';
    return () => {
      delete document.documentElement.dataset.vividGreyscale;
    };
  }, [greyscale]);

  const [coords, setCoords] = useState<{ lat: number; lon: number }>({
    lat: DEFAULT_LAT,
    lon: DEFAULT_LON,
  });
  const [gpsLive, setGpsLive] = useState(false);
  const [roadName, setRoadName] = useState('Thanet Way');
  const [locality, setLocality] = useState('Westwood Cross');
  const [area, setArea] = useState('Broadstairs, Kent');
  const lastGeocodeRef = useRef<{ lat: number; lon: number } | null>(null);

  const [weather, setWeather] = useState<{ tempC: number; label: string }>({
    tempC: 11,
    label: 'Partly Cloudy',
  });

  useEffect(() => {
    const id = setInterval(() => setNow(new Date()), 15000);
    return () => clearInterval(id);
  }, []);

  // Live Open-Meteo weather
  useEffect(() => {
    let cancelled = false;
    fetch(
      `https://api.open-meteo.com/v1/forecast?latitude=${coords.lat.toFixed(3)}&longitude=${coords.lon.toFixed(3)}&current=temperature_2m,weather_code`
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
  }, [coords.lat, coords.lon]);

  const reverseGeocode = useCallback(async (lat: number, lon: number, signal: AbortSignal) => {
    try {
      const res = await fetch(
        `https://nominatim.openstreetmap.org/reverse?format=jsonv2&lat=${lat.toFixed(6)}&lon=${lon.toFixed(6)}&zoom=18&addressdetails=1`,
        { signal, headers: { Accept: 'application/json' } }
      );
      if (!res.ok) return;
      const data = (await res.json()) as {
        address?: {
          road?: string;
          suburb?: string;
          neighbourhood?: string;
          town?: string;
          city?: string;
          county?: string;
        };
      };
      const addr = data.address;
      if (!addr) return;
      if (addr.road) setRoadName(addr.road);
      const loc = addr.suburb || addr.neighbourhood || '';
      const town = addr.town || addr.city || addr.county || '';
      if (loc) setLocality(loc);
      if (town) setArea(town);
    } catch {
      // Ignore abort / network errors
    }
  }, []);

  // Watch GPS for live map & street name
  useEffect(() => {
    if (typeof navigator === 'undefined' || !('geolocation' in navigator)) return;
    const controller = new AbortController();
    const watchId = navigator.geolocation.watchPosition(
      (pos) => {
        const lat = pos.coords.latitude;
        const lon = pos.coords.longitude;
        setCoords({ lat, lon });
        setGpsLive(true);
        const prev = lastGeocodeRef.current;
        if (!prev || haversineMeters(prev.lat, prev.lon, lat, lon) > 120) {
          lastGeocodeRef.current = { lat, lon };
          void reverseGeocode(lat, lon, controller.signal);
        }
      },
      () => {},
      { enableHighAccuracy: true, maximumAge: 5000, timeout: 12000 }
    );
    return () => {
      controller.abort();
      navigator.geolocation.clearWatch(watchId);
    };
  }, [reverseGeocode]);

  // OSM tile grid calculation
  const mapGrid = useMemo(() => {
    const { x, y } = latLonToWorldTile(coords.lat, coords.lon, mapZoom);
    const centerTileX = Math.floor(x);
    const centerTileY = Math.floor(y);
    const fracX = x - centerTileX;
    const fracY = y - centerTileY;
    const radius = 2;
    const span = radius * 2 + 1;
    const maxTile = 2 ** mapZoom;
    const tiles: Array<{ key: string; url: string; col: number; row: number }> = [];

    for (let dy = -radius; dy <= radius; dy++) {
      for (let dx = -radius; dx <= radius; dx++) {
        const tx = ((centerTileX + dx) % maxTile + maxTile) % maxTile;
        const ty = Math.max(0, Math.min(maxTile - 1, centerTileY + dy));
        tiles.push({
          key: `${mapZoom}-${tx}-${ty}`,
          url: `https://tile.openstreetmap.org/${mapZoom}/${tx}/${ty}.png`,
          col: dx + radius,
          row: dy + radius,
        });
      }
    }

    return {
      tiles,
      span,
      offsetX: -(radius + fracX) * TILE_SIZE,
      offsetY: -(radius + fracY) * TILE_SIZE,
    };
  }, [coords.lat, coords.lon, mapZoom]);

  const tripEtaText = useMemo(() => {
    const meters = haversineMeters(coords.lat, coords.lon, DEST_LAT, DEST_LON);
    if (gpsLive && meters < 120) return 'Arrived';
    const km = meters / 1000;
    const mins = Math.max(1, Math.round((km / 28) * 60));
    const kmLabel = km < 10 ? `${km.toFixed(1)}km` : `${Math.round(km)}km`;
    return `${mins} min  |  ${kmLabel}`;
  }, [coords.lat, coords.lon, gpsLive]);

  const formattedClock = useMemo(
    () =>
      now.toLocaleTimeString('en-GB', {
        hour: '2-digit',
        minute: '2-digit',
        hour12: false,
      }),
    [now]
  );

  const shownSpeed =
    speedUnit === 'km/h' ? Math.round(displayedSpeed * 1.60934) : Math.round(displayedSpeed);
  const shownLimit =
    speedUnit === 'km/h' ? Math.round((speedLimit * 1.60934) / 10) * 10 : speedLimit;

  const isVerticalMobile = layoutMode === 'vertical-mobile';

  return (
    <div className="fixed inset-0 z-20 flex flex-col bg-[#1c1c1e] text-white select-none">
      {/* Main Content Area: 3-Column Home OR Expanded Infotainment Panel */}
      {menuCollapsed ? (
        <div
          className={`flex-1 min-h-0 grid gap-2.5 p-2.5 ${
            isVerticalMobile ? 'grid-cols-1 overflow-y-auto' : 'grid-cols-3'
          }`}
        >
          {/* LEFT COLUMN: Live OpenStreetMap Card */}
          <div
            onClick={() => onSelectTab('navigation')}
            role="button"
            tabIndex={0}
            onKeyDown={(e) => {
              if (e.key === 'Enter' || e.key === ' ') onSelectTab('navigation');
            }}
            className={`relative overflow-hidden rounded-[3px] bg-[#d8e3d6] cursor-pointer group ${
              isVerticalMobile ? 'min-h-[260px]' : 'h-full'
            }`}
            aria-label="Open Full Navigation Map"
          >
            {/* OSM Tile Grid */}
            <div
              className={`pointer-events-none absolute left-1/2 top-1/2 ${
                greyscale ? 'grayscale contrast-110' : ''
              }`}
              style={{
                width: mapGrid.span * TILE_SIZE,
                height: mapGrid.span * TILE_SIZE,
                transform: `translate(${mapGrid.offsetX}px, ${mapGrid.offsetY}px)`,
              }}
            >
              {mapGrid.tiles.map((t) => (
                <img
                  key={t.key}
                  src={t.url}
                  alt=""
                  loading="eager"
                  draggable={false}
                  className="absolute h-[256px] w-[256px] select-none"
                  style={{
                    left: t.col * TILE_SIZE,
                    top: t.row * TILE_SIZE,
                  }}
                />
              ))}
            </div>

            {/* Subtle top vignette for contrast */}
            <div className="pointer-events-none absolute inset-x-0 top-0 h-10 bg-gradient-to-b from-black/25 to-transparent" />

            {/* Blue Navigation Chevron Marker */}
            <div
              className={`pointer-events-none absolute left-1/2 bottom-[22%] -translate-x-1/2 drop-shadow-[0_4px_10px_rgba(0,0,0,0.45)] ${
                greyscale ? 'grayscale' : ''
              }`}
            >
              <svg width="36" height="40" viewBox="0 0 36 40" fill="none">
                <path
                  d="M18 3L32 35L18 28L4 35L18 3Z"
                  fill="#1d74f5"
                  stroke="#ffffff"
                  strokeWidth="2.5"
                  strokeLinejoin="round"
                />
              </svg>
            </div>

            {/* Zoom + / - Controls */}
            <div
              className="absolute right-2.5 bottom-[68px] z-10 flex flex-col overflow-hidden rounded-[4px] bg-black/55 backdrop-blur-md border border-white/15"
              onClick={(e) => e.stopPropagation()}
            >
              <button
                type="button"
                onClick={() => setMapZoom((z) => Math.min(18, z + 1))}
                className="flex h-10 w-10 items-center justify-center text-white hover:bg-white/15 transition cursor-pointer"
                aria-label="Zoom in map"
              >
                <Plus className="h-5 w-5" />
              </button>
              <div className="h-px bg-white/15" />
              <button
                type="button"
                onClick={() => setMapZoom((z) => Math.max(12, z - 1))}
                className="flex h-10 w-10 items-center justify-center text-white hover:bg-white/15 transition cursor-pointer"
                aria-label="Zoom out map"
              >
                <Minus className="h-5 w-5" />
              </button>
            </div>

            {/* Bottom ETA / Distance Footer */}
            <div className="absolute inset-x-0 bottom-0 flex h-14 items-center justify-center bg-black/72 backdrop-blur-sm px-4">
              <span className="text-base sm:text-lg font-medium tracking-wide text-white tabular-nums">
                {tripEtaText}
              </span>
            </div>
          </div>

          {/* CENTER COLUMN: Atmospheric Driving & 3D Car Card */}
          <div
            className={`relative flex flex-col justify-between overflow-hidden rounded-[3px] ${
              greyscale ? 'vivid-drive-card-grey' : 'vivid-drive-card'
            } ${
              isVerticalMobile ? 'min-h-[340px]' : 'h-full'
            }`}
          >
            {/* Top Location + Speed + Limit */}
            <div className="relative z-10 flex flex-col items-center pt-5 px-4 text-center">
              <div className="space-y-0.5 text-sm sm:text-[15px] font-medium leading-snug text-white/95 drop-shadow">
                <div className="truncate max-w-[260px]">{roadName}</div>
                <div className="truncate max-w-[260px] text-white/90">{locality}</div>
                <div className="truncate max-w-[260px] text-white/85">{area}</div>
              </div>

              <div className="mt-5 flex items-center justify-center gap-5">
                <button
                  type="button"
                  onClick={() => setSpeedUnit((u) => (u === 'km/h' ? 'mph' : 'km/h'))}
                  className="flex flex-col items-center cursor-pointer group"
                  title="Tap to toggle mph / km/h"
                >
                  <span
                    className={`text-5xl font-bold leading-none tabular-nums drop-shadow ${
                      isOverSpeed ? 'text-red-300' : 'text-white'
                    }`}
                  >
                    {shownSpeed}
                  </span>
                  <span className="mt-1 text-xs font-medium text-white/80 group-hover:text-white transition">
                    {speedUnit}
                  </span>
                </button>

                <div
                  className={`flex h-[68px] w-[68px] items-center justify-center rounded-full border-[6px] bg-white text-zinc-950 shadow-lg ${
                    greyscale ? 'border-zinc-400' : 'border-[#e53935]'
                  }`}
                >
                  <span className="text-2xl font-extrabold tabular-nums tracking-tight">
                    {shownLimit}
                  </span>
                </div>
              </div>
            </div>

            {/* Perspective Lane Lines & Headlight Cones behind 3D Car */}
            <div className="pointer-events-none relative flex-1 min-h-[120px] flex items-end justify-center">
              <svg
                viewBox="0 0 360 220"
                preserveAspectRatio="none"
                className="absolute inset-0 h-full w-full"
                aria-hidden="true"
              >
                <defs>
                  <linearGradient id="vividHeadlightFan" x1="0" y1="1" x2="0" y2="0">
                    <stop
                      offset="0%"
                      stopColor={greyscale ? 'rgba(244, 244, 245, 0.32)' : 'rgba(224, 242, 254, 0.36)'}
                    />
                    <stop
                      offset="65%"
                      stopColor={greyscale ? 'rgba(228, 228, 231, 0.12)' : 'rgba(186, 230, 253, 0.14)'}
                    />
                    <stop
                      offset="100%"
                      stopColor={greyscale ? 'rgba(228, 228, 231, 0)' : 'rgba(186, 230, 253, 0)'}
                    />
                  </linearGradient>
                  <linearGradient id="vividLaneStroke" x1="0" y1="1" x2="0" y2="0">
                    <stop offset="0%" stopColor={greyscale ? '#e4e4e7' : '#38bdf8'} stopOpacity="0.95" />
                    <stop offset="70%" stopColor={greyscale ? '#a1a1aa' : '#2997ff'} stopOpacity="0.7" />
                    <stop offset="100%" stopColor={greyscale ? '#a1a1aa' : '#2997ff'} stopOpacity="0" />
                  </linearGradient>
                  <filter id="vividLaneGlow" x="-30%" y="-30%" width="160%" height="160%">
                    <feGaussianBlur stdDeviation="3.2" result="blur" />
                    <feMerge>
                      <feMergeNode in="blur" />
                      <feMergeNode in="SourceGraphic" />
                    </feMerge>
                  </filter>
                </defs>
                {/* Soft headlight beam fan */}
                <polygon
                  points="130,150 230,150 325,35 35,35"
                  fill="url(#vividHeadlightFan)"
                />
                {/* Left & Right glowing blue lane lines */}
                <line
                  x1="56"
                  y1="215"
                  x2="132"
                  y2="24"
                  stroke="url(#vividLaneStroke)"
                  strokeWidth="3.5"
                  filter="url(#vividLaneGlow)"
                />
                <line
                  x1="304"
                  y1="215"
                  x2="228"
                  y2="24"
                  stroke="url(#vividLaneStroke)"
                  strokeWidth="3.5"
                  filter="url(#vividLaneGlow)"
                />
              </svg>

              {isVerticalMobile && (
                <div className="relative z-10 mb-6 flex h-16 w-16 items-center justify-center rounded-full bg-white/15 backdrop-blur-md">
                  <Car className="h-9 w-9 text-white" />
                </div>
              )}
            </div>

            {/* Bottom 4-Icon Action Bar */}
            <div className="relative z-10 grid h-14 grid-cols-4 items-center bg-black/50 backdrop-blur-sm">
              <button
                type="button"
                onClick={() => onSelectTab('navigation')}
                className="flex h-full items-center justify-center text-white/90 hover:bg-white/10 hover:text-white transition cursor-pointer"
                aria-label="Open Navigation"
                title="Navigation"
              >
                <Navigation className="h-5 w-5 fill-current" />
              </button>
              <button
                type="button"
                onClick={onToggleAssistant}
                className={`flex h-full items-center justify-center transition cursor-pointer ${
                  assistantOpen
                    ? greyscale
                      ? 'text-white bg-white/15'
                      : 'text-sky-400 bg-sky-500/15'
                    : 'text-white/90 hover:bg-white/10 hover:text-white'
                }`}
                aria-label="Toggle Voice AI"
                title="Voice AI Assistant"
              >
                <Mic className="h-5 w-5" />
              </button>
              <button
                type="button"
                onClick={() => onToggleHotspot('headlights')}
                className={`flex h-full items-center justify-center transition cursor-pointer ${
                  hotspotState.headlights
                    ? greyscale
                      ? 'text-white bg-white/15'
                      : 'text-amber-300 bg-amber-400/10'
                    : 'text-white/75 hover:bg-white/10 hover:text-white'
                }`}
                aria-label="Toggle Headlights"
                title="Headlights"
              >
                <Lightbulb className="h-5 w-5" />
              </button>
              <button
                type="button"
                onClick={onToggleNightDim}
                className={`flex h-full items-center justify-center transition cursor-pointer ${
                  nightDim
                    ? greyscale
                      ? 'text-white bg-white/15'
                      : 'text-sky-300 bg-sky-400/15'
                    : 'text-white/75 hover:bg-white/10 hover:text-white'
                }`}
                aria-label="Toggle Night Dimmer"
                title="Night Dimmer"
              >
                <SunMoon className="h-5 w-5" />
              </button>
            </div>
          </div>

          {/* RIGHT COLUMN: Clock, Weather & Media Player Card */}
          <div
            className={`relative flex flex-col justify-between overflow-hidden rounded-[3px] ${
              greyscale ? 'vivid-media-card-grey' : 'vivid-media-card'
            } ${
              isVerticalMobile ? 'min-h-[340px]' : 'h-full'
            }`}
          >
            {/* Top Clock + Weather */}
            <div className="flex flex-col items-center pt-5 px-4 text-center">
              <div className="text-[44px] font-normal leading-none tracking-tight text-white tabular-nums drop-shadow">
                {formattedClock}
              </div>
              <div className="mt-2 inline-flex items-center gap-1.5 text-xs sm:text-[13px] font-medium text-white/90">
                <CloudSun
                  className={`h-4 w-4 shrink-0 ${
                    greyscale ? 'text-zinc-300' : 'text-amber-300'
                  }`}
                />
                <span>
                  {weather.tempC}°C {weather.label}
                </span>
              </div>
            </div>

            {/* Circular Album / Station Disc */}
            <div className="flex flex-col items-center justify-center px-4 py-2">
              <button
                type="button"
                onClick={() => onSelectTab('media')}
                className={`group relative flex h-36 w-36 sm:h-40 sm:w-40 items-center justify-center rounded-full overflow-hidden ring-2 ring-white/20 shadow-[0_14px_38px_rgba(0,0,0,0.55)] cursor-pointer transition-transform hover:scale-[1.03] ${
                  isAudioPlaying ? 'vivid-vinyl-spin' : ''
                } ${greyscale ? 'grayscale' : ''}`}
                aria-label="Open Media & Radio"
                title="Open Media & Radio"
              >
                <div
                  className="absolute inset-0"
                  style={{
                    background:
                      'radial-gradient(circle at 30% 25%, #f472b6 0%, #9d174d 38%, #4c1d95 72%, #1e1b4b 100%)',
                  }}
                />
                <div
                  className="absolute inset-2 rounded-full border border-white/15"
                  style={{
                    background:
                      'repeating-radial-gradient(circle at center, rgba(255,255,255,0.06) 0px, rgba(255,255,255,0.06) 1px, transparent 1px, transparent 6px)',
                  }}
                />
                <div className="relative z-10 flex h-12 w-12 items-center justify-center rounded-full bg-black/55 border border-white/25 backdrop-blur-sm">
                  <div className="h-3 w-3 rounded-full bg-white/90" />
                </div>
              </button>

              {/* Track Title & Subtitle */}
              <div className="mt-5 w-full max-w-[240px] text-center">
                <div className="truncate text-sm sm:text-base font-medium text-white">
                  {nowPlayingLabel}
                </div>
                <div className="mt-0.5 truncate text-xs text-white/75">
                  {radioLive
                    ? 'Live Radio Stream'
                    : isAudioPlaying
                      ? 'Now Playing'
                      : 'Tap Play to Resume'}
                </div>
              </div>
            </div>

            {/* Bottom Media Controls Bar */}
            <div className="flex h-14 items-center justify-center gap-8 bg-black/62 backdrop-blur-sm px-4">
              <button
                type="button"
                onClick={() => onSkipMedia(-1)}
                className="p-2 text-white/90 hover:text-white transition cursor-pointer"
                aria-label="Previous track"
              >
                <SkipBack className="h-5 w-5 fill-current" />
              </button>
              <button
                type="button"
                onClick={onTogglePlay}
                className="flex h-11 w-11 items-center justify-center rounded-full bg-white text-black shadow-lg hover:scale-105 active:scale-95 transition cursor-pointer"
                aria-label={isAudioPlaying ? 'Pause' : 'Play'}
              >
                {isAudioPlaying ? (
                  <Pause className="h-5 w-5 fill-current" />
                ) : (
                  <Play className="h-5 w-5 fill-current ml-0.5" />
                )}
              </button>
              <button
                type="button"
                onClick={() => onSkipMedia(1)}
                className="p-2 text-white/90 hover:text-white transition cursor-pointer"
                aria-label="Next track"
              >
                <SkipForward className="h-5 w-5 fill-current" />
              </button>
            </div>
          </div>
        </div>
      ) : (
        /* EXPANDED APP VIEW */
        <div className="flex flex-1 min-h-0 flex-col bg-[#141416]">
          <header className="flex h-12 shrink-0 items-center justify-between border-b border-white/10 bg-[#1c1c1e] px-4">
            <button
              type="button"
              onClick={onReturnToHome}
              className="inline-flex items-center gap-1.5 rounded-lg border border-white/15 bg-white/[0.06] px-3 py-1.5 text-xs font-semibold text-white hover:bg-white/15 transition cursor-pointer"
            >
              <ArrowLeft className="h-3.5 w-3.5" />
              <span>Vivid Home</span>
            </button>
            <span className="text-xs font-semibold tracking-wide text-zinc-200">
              {TAB_TITLES[activeTab]}
            </span>
            <button
              type="button"
              onClick={() => setThemePickerOpen((o) => !o)}
              className="inline-flex items-center gap-1.5 rounded-lg border border-white/15 bg-white/[0.06] px-2.5 py-1.5 text-xs font-semibold text-zinc-200 hover:bg-white/15 transition cursor-pointer"
            >
              <Palette className="h-3.5 w-3.5 text-emerald-400" />
              <span>Vivid</span>
            </button>
          </header>
          <div className="flex-1 min-h-0 overflow-y-auto p-3 sm:p-4">{children}</div>
        </div>
      )}

      {/* Theme Picker Popover */}
      {themePickerOpen && (
        <div className="fixed bottom-[76px] left-1/2 z-40 -translate-x-1/2 w-[92%] max-w-md rounded-2xl border border-white/15 bg-[#1c1c1f]/95 p-3 backdrop-blur-xl shadow-2xl">
          <div className="mb-2 flex items-center justify-between text-xs font-semibold text-zinc-300">
            <span className="inline-flex items-center gap-1.5">
              <Palette className="h-3.5 w-3.5 text-emerald-400" />
              Select Dashboard Theme
            </span>
            <button
              type="button"
              onClick={() => setThemePickerOpen(false)}
              className="text-zinc-400 hover:text-white cursor-pointer"
            >
              Close
            </button>
          </div>
          <div className="flex flex-wrap gap-1.5">
            {THEME_OPTIONS.map((opt) => (
              <button
                key={opt.id}
                type="button"
                onClick={() => {
                  onSelectTheme(opt.id);
                  setThemePickerOpen(false);
                }}
                className={`rounded-xl px-3 py-1.5 text-xs font-semibold transition cursor-pointer ${
                  theme === opt.id
                    ? greyscale
                      ? 'bg-white text-black'
                      : 'bg-emerald-500 text-black'
                    : 'bg-white/[0.07] text-zinc-200 hover:bg-white/15'
                }`}
              >
                {opt.label}
              </button>
            ))}
          </div>
          <div className="mt-3 flex items-center justify-between border-t border-white/10 pt-2.5 text-xs">
            <span className="font-medium text-zinc-300">Vivid Color Mode</span>
            <div className="flex items-center gap-1.5">
              <button
                type="button"
                onClick={() => setGreyscale(false)}
                className={`rounded-lg px-2.5 py-1 font-semibold transition cursor-pointer ${
                  !greyscale
                    ? 'bg-emerald-500 text-black'
                    : 'bg-white/[0.07] text-zinc-300 hover:bg-white/15'
                }`}
              >
                Color
              </button>
              <button
                type="button"
                onClick={() => setGreyscale(true)}
                className={`rounded-lg px-2.5 py-1 font-semibold transition cursor-pointer ${
                  greyscale
                    ? 'bg-white text-black'
                    : 'bg-white/[0.07] text-zinc-300 hover:bg-white/15'
                }`}
              >
                Greyscale
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Quick Controls & Settings Popover */}
      {controlsOpen && (
        <div className="fixed bottom-[76px] left-1/2 z-40 -translate-x-1/2 w-[94%] max-w-lg rounded-2xl border border-white/15 bg-[#1c1c1f]/95 p-3.5 backdrop-blur-xl shadow-2xl">
          <div className="mb-2.5 flex items-center justify-between text-xs font-semibold text-zinc-300">
            <span className="inline-flex items-center gap-1.5">
              <Settings className="h-3.5 w-3.5 text-orange-400" />
              Vehicle Controls &amp; Shortcuts
            </span>
            <button
              type="button"
              onClick={() => setControlsOpen(false)}
              className="text-zinc-400 hover:text-white cursor-pointer"
            >
              Close
            </button>
          </div>
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 text-xs">
            <button
              type="button"
              onClick={() => onToggleHotspot('doorsOpen')}
              className={`flex items-center justify-center gap-1.5 rounded-xl border px-2.5 py-2 font-semibold transition cursor-pointer ${
                hotspotState.doorsOpen
                  ? 'border-sky-400/50 bg-sky-500/20 text-sky-200'
                  : 'border-white/10 bg-white/[0.05] text-zinc-300 hover:bg-white/10'
              }`}
            >
              <DoorOpen className="h-3.5 w-3.5" />
              <span>Doors</span>
            </button>
            <button
              type="button"
              onClick={() => onToggleHotspot('trunkOpen')}
              className={`flex items-center justify-center gap-1.5 rounded-xl border px-2.5 py-2 font-semibold transition cursor-pointer ${
                hotspotState.trunkOpen
                  ? 'border-sky-400/50 bg-sky-500/20 text-sky-200'
                  : 'border-white/10 bg-white/[0.05] text-zinc-300 hover:bg-white/10'
              }`}
            >
              <PackageOpen className="h-3.5 w-3.5" />
              <span>Trunk</span>
            </button>
            <button
              type="button"
              onClick={() => {
                onSelectTab('carInfo');
                setControlsOpen(false);
              }}
              className="flex items-center justify-center gap-1.5 rounded-xl border border-white/10 bg-white/[0.05] px-2.5 py-2 font-semibold text-zinc-300 hover:bg-white/10 transition cursor-pointer"
            >
              <Info className="h-3.5 w-3.5" />
              <span>Car Info</span>
            </button>
            <button
              type="button"
              onClick={() => {
                onSelectTab('interior');
                setControlsOpen(false);
              }}
              className="flex items-center justify-center gap-1.5 rounded-xl border border-white/10 bg-white/[0.05] px-2.5 py-2 font-semibold text-zinc-300 hover:bg-white/10 transition cursor-pointer"
            >
              <Gauge className="h-3.5 w-3.5" />
              <span>Interior</span>
            </button>
            <button
              type="button"
              onClick={() => {
                onSelectTab('engine');
                setControlsOpen(false);
              }}
              className="flex items-center justify-center gap-1.5 rounded-xl border border-white/10 bg-white/[0.05] px-2.5 py-2 font-semibold text-zinc-300 hover:bg-white/10 transition cursor-pointer"
            >
              <Wrench className="h-3.5 w-3.5" />
              <span>Engine</span>
            </button>
            <button
              type="button"
              onClick={() => setGreyscale((g) => !g)}
              className={`flex items-center justify-center gap-1.5 rounded-xl border px-2.5 py-2 font-semibold transition cursor-pointer ${
                greyscale
                  ? 'border-white/50 bg-white text-black'
                  : 'border-white/10 bg-white/[0.05] text-zinc-300 hover:bg-white/10'
              }`}
            >
              <Palette className="h-3.5 w-3.5" />
              <span>Greyscale</span>
            </button>
            <button
              type="button"
              onClick={() => {
                onSelectTab('about');
                setControlsOpen(false);
              }}
              className="flex items-center justify-center gap-1.5 rounded-xl border border-white/10 bg-white/[0.05] px-2.5 py-2 font-semibold text-zinc-300 hover:bg-white/10 transition cursor-pointer"
            >
              <Info className="h-3.5 w-3.5" />
              <span>About</span>
            </button>
            <div className="col-span-2 sm:col-span-4 flex items-center justify-between rounded-xl border border-white/10 bg-white/[0.05] px-3 py-1.5">
              <span className="inline-flex items-center gap-1 text-zinc-300">
                <Volume2 className="h-3.5 w-3.5" />
                Vol {volume}%
              </span>
              <div className="flex items-center gap-1">
                <button
                  type="button"
                  onClick={() => onChangeVolume(Math.max(0, volume - 10))}
                  className="rounded-md bg-white/10 px-2 py-0.5 hover:bg-white/20 cursor-pointer"
                  aria-label="Volume down"
                >
                  −
                </button>
                <button
                  type="button"
                  onClick={() => onChangeVolume(Math.min(100, volume + 10))}
                  className="rounded-md bg-white/10 px-2 py-0.5 hover:bg-white/20 cursor-pointer"
                  aria-label="Volume up"
                >
                  +
                </button>
              </div>
            </div>
          </div>

          <div className="mt-2.5 flex items-center justify-between gap-3 border-t border-white/10 pt-2.5 text-xs">
            <div className="flex items-center gap-2">
              <span className="text-zinc-400">Driver:</span>
              <button
                type="button"
                onClick={() => onChangeDriverTemp(Math.max(16, Number((driverTemp - 0.5).toFixed(1))))}
                className="rounded bg-white/10 px-2 py-0.5 hover:bg-white/20 cursor-pointer"
              >
                −
              </button>
              <span className="font-semibold tabular-nums">{driverTemp.toFixed(1)}°</span>
              <button
                type="button"
                onClick={() => onChangeDriverTemp(Math.min(28, Number((driverTemp + 0.5).toFixed(1))))}
                className="rounded bg-white/10 px-2 py-0.5 hover:bg-white/20 cursor-pointer"
              >
                +
              </button>
            </div>
            <div className="flex items-center gap-2">
              <span className="text-zinc-400">Pass:</span>
              <button
                type="button"
                onClick={() =>
                  onChangePassengerTemp(Math.max(16, Number((passengerTemp - 0.5).toFixed(1))))
                }
                className="rounded bg-white/10 px-2 py-0.5 hover:bg-white/20 cursor-pointer"
              >
                −
              </button>
              <span className="font-semibold tabular-nums">{passengerTemp.toFixed(1)}°</span>
              <button
                type="button"
                onClick={() =>
                  onChangePassengerTemp(Math.min(28, Number((passengerTemp + 0.5).toFixed(1))))
                }
                className="rounded bg-white/10 px-2 py-0.5 hover:bg-white/20 cursor-pointer"
              >
                +
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Bottom Full-Width 7-Tile App Dock */}
      <footer
        className={`relative z-30 flex h-[68px] shrink-0 items-center justify-center gap-2.5 sm:gap-3 border-t border-white/[0.06] bg-[#232325] px-3 ${
          greyscale ? 'grayscale' : ''
        }`}
      >
        <button
          type="button"
          onClick={() => {
            setThemePickerOpen(false);
            setControlsOpen(false);
            if (!menuCollapsed) {
              onReturnToHome();
            } else {
              onSelectTab('overview');
            }
          }}
          className="flex h-12 w-12 items-center justify-center rounded-xl border border-white/[0.07] bg-[#141416] shadow-md hover:bg-[#2a2a2e] active:scale-95 transition cursor-pointer"
          aria-label="Apps & Overview"
          title="Overview / Home"
        >
          <LayoutGrid className="h-6 w-6 text-[#14b8a6]" />
        </button>

        <button
          type="button"
          onClick={() => {
            setThemePickerOpen(false);
            setControlsOpen(false);
            onSelectTab('navigation');
          }}
          className="flex h-12 w-12 items-center justify-center rounded-xl border border-white/[0.07] bg-[#141416] shadow-md hover:bg-[#2a2a2e] active:scale-95 transition cursor-pointer"
          aria-label="Navigation"
          title="Navigation"
        >
          <Navigation className="h-6 w-6 text-[#e838f5] fill-current" />
        </button>

        <button
          type="button"
          onClick={() => {
            setThemePickerOpen(false);
            setControlsOpen(false);
            onToggleAssistant();
          }}
          className={`flex h-12 w-12 items-center justify-center rounded-xl border shadow-md hover:bg-[#2a2a2e] active:scale-95 transition cursor-pointer ${
            assistantOpen
              ? 'border-sky-400/60 bg-sky-500/20 ring-2 ring-sky-400/40'
              : 'border-white/[0.07] bg-[#141416]'
          }`}
          aria-label="Voice AI Assistant"
          title="Voice AI Assistant"
        >
          <Mic className="h-6 w-6 text-[#38bdf8]" />
        </button>

        <button
          type="button"
          onClick={() => {
            setControlsOpen(false);
            setThemePickerOpen((o) => !o);
          }}
          className={`flex h-12 w-12 items-center justify-center rounded-xl border shadow-md hover:bg-[#2a2a2e] active:scale-95 transition cursor-pointer ${
            themePickerOpen
              ? 'border-emerald-400/60 bg-emerald-500/20'
              : 'border-white/[0.07] bg-[#141416]'
          }`}
          aria-label="Switch Theme"
          title="Switch Theme"
        >
          <Shirt className="h-6 w-6 text-[#10b981] fill-current" />
        </button>

        <button
          type="button"
          onClick={() => {
            setThemePickerOpen(false);
            setControlsOpen((o) => !o);
          }}
          className={`flex h-12 w-12 items-center justify-center rounded-xl border shadow-md hover:bg-[#2a2a2e] active:scale-95 transition cursor-pointer ${
            controlsOpen
              ? 'border-orange-400/60 bg-orange-500/20'
              : 'border-white/[0.07] bg-[#141416]'
          }`}
          aria-label="Vehicle Controls & Settings"
          title="Controls & Settings"
        >
          <Settings className="h-6 w-6 text-[#f97316]" />
        </button>

        <button
          type="button"
          onClick={() => {
            setThemePickerOpen(false);
            setControlsOpen(false);
            onSelectTab('media');
          }}
          className="flex h-12 w-12 items-center justify-center rounded-xl border border-white/[0.07] bg-[#141416] shadow-md hover:bg-[#2a2a2e] active:scale-95 transition cursor-pointer"
          aria-label="Media & Radio"
          title="Media & Radio"
        >
          <div className="flex h-7 w-9 items-center justify-center rounded-lg bg-[#ef4444]">
            <Play className="h-4 w-4 text-white fill-current ml-0.5" />
          </div>
        </button>

        <button
          type="button"
          onClick={() => {
            setThemePickerOpen(false);
            setControlsOpen(false);
            onSelectTab('camera');
          }}
          className="flex h-12 w-12 items-center justify-center rounded-xl border border-white/[0.07] bg-[#141416] shadow-md hover:bg-[#2a2a2e] active:scale-95 transition cursor-pointer"
          aria-label="Cabin Cam"
          title="Cabin Cam"
        >
          <div
            className="flex h-8 w-8 items-center justify-center rounded-full shadow-inner"
            style={{
              background:
                'conic-gradient(#ef4444, #f59e0b, #10b981, #3b82f6, #8b5cf6, #ef4444)',
            }}
          >
            <div className="flex h-4 w-4 items-center justify-center rounded-full bg-white">
              <div className="h-1.5 w-1.5 rounded-full bg-[#141416]" />
            </div>
          </div>
        </button>
      </footer>
    </div>
  );
};
