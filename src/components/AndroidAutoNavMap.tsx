import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  ArrowUp,
  Camera,
  CornerUpRight,
  ExternalLink,
  Fuel,
  GitFork,
  Layers,
  MapPin,
  Maximize2,
  MessageSquarePlus,
  Minimize2,
  Minus,
  Plus,
  Search,
  Settings,
  Volume2,
  VolumeX,
  X,
} from 'lucide-react';
import type { LayoutMode } from './CarScene';
import { DESTINATIONS } from '../data/qashqaiData';
import type { SpeedCamera } from '../utils/speedCameras';

export interface AndroidAutoNavMapProps {
  mapQuery: string;
  mapLabel: string;
  activeDest: number;
  onSelectDest: (idx: number, query: string, label: string) => void;
  onSearchSubmit: (query: string, label: string) => void;
  onResetRoute: () => void;
  gpsCoords: string | null;
  speedLimit: number;
  isOverSpeed: boolean;
  nearestCamera: { camera: SpeedCamera; meters: number } | null;
  timeStr: string;
  isCompact: boolean;
  layoutMode: LayoutMode;
  onOpenFullscreen: () => void;
  isFullscreen?: boolean;
  onToggleFullscreen?: () => void;
  mapStyle: 'dark' | 'satellite';
  onToggleMapStyle: () => void;
}

const TILE_SIZE = 256;
const DEFAULT_LAT = 51.3563;
const DEFAULT_LON = 1.3917;

const KNOWN_DEST_COORDS: Record<string, [number, number]> = {
  'Westwood Cross, Margate, Kent': [51.3571, 1.3926],
  'Shell Diesel Station, Thanet, Kent': [51.3648, 1.3842],
  'Margate Seafront, CT9 1XJ': [51.3894, 1.3806],
};

function latLonToWorldTile(lat: number, lon: number, zoom: number) {
  const clampedLat = Math.max(-85.0511, Math.min(85.0511, lat));
  const latRad = (clampedLat * Math.PI) / 180;
  const n = 2 ** zoom;
  const x = ((lon + 180) / 360) * n;
  const y = ((1 - Math.log(Math.tan(latRad) + 1 / Math.cos(latRad)) / Math.PI) / 2) * n;
  return { x, y };
}

function parseCoords(raw: string | null): [number, number] | null {
  if (!raw) return null;
  const parts = raw.split(',').map((p) => Number(p.trim()));
  if (parts.length === 2 && Number.isFinite(parts[0]) && Number.isFinite(parts[1])) {
    return [parts[0], parts[1]];
  }
  return null;
}

function formatDistanceLabel(meters: number): string {
  const feet = meters * 3.28084;
  if (feet < 1000) {
    return `${Math.max(50, Math.round(feet / 50) * 50)} ft`;
  }
  const miles = meters / 1609.344;
  return miles < 10 ? `${miles.toFixed(1)} mi` : `${Math.round(miles)} mi`;
}

function formatDurationLabel(seconds: number): string {
  const mins = Math.max(1, Math.round(seconds / 60));
  if (mins < 60) return `${mins} min`;
  const h = Math.floor(mins / 60);
  const m = mins % 60;
  return m > 0 ? `${h} hr ${m} min` : `${h} hr`;
}

export const AndroidAutoNavMap: React.FC<AndroidAutoNavMapProps> = ({
  mapQuery,
  mapLabel,
  activeDest,
  onSelectDest,
  onSearchSubmit,
  onResetRoute,
  gpsCoords,
  speedLimit,
  isOverSpeed,
  nearestCamera,
  timeStr,
  isCompact,
  layoutMode,
  onOpenFullscreen,
  isFullscreen = false,
  onToggleFullscreen,
  mapStyle,
  onToggleMapStyle,
}) => {
  const [viewMode, setViewMode] = useState<'3d-night' | 'google-embed'>('3d-night');
  const [is3D, setIs3D] = useState(true);
  const [zoom, setZoom] = useState(15);
  const [panOffset, setPanOffset] = useState<{ dx: number; dy: number }>({ dx: 0, dy: 0 });
  const [activePanel, setActivePanel] = useState<'hud' | 'search' | 'route' | 'settings' | null>(null);
  const [searchInput, setSearchInput] = useState('');
  const [navVoiceMuted, setNavVoiceMuted] = useState(false);

  const [routeCoords, setRouteCoords] = useState<Array<[number, number]>>([]);
  const [routeDistanceText, setRouteDistanceText] = useState<string>(
    DESTINATIONS[activeDest]?.distance ?? '2.1 mi'
  );
  const [routeEtaText, setRouteEtaText] = useState<string>(
    DESTINATIONS[activeDest]?.eta ?? '6 min'
  );
  const [nextRoadName, setNextRoadName] = useState<string>(mapLabel);

  const dragRef = useRef<{ x: number; y: number; startDx: number; startDy: number } | null>(null);

  const originLatLon = useMemo<[number, number]>(() => {
    return parseCoords(gpsCoords) ?? [DEFAULT_LAT, DEFAULT_LON];
  }, [gpsCoords]);

  const togglePanel = (panel: 'hud' | 'search' | 'route' | 'settings') => {
    setActivePanel((cur) => (cur === panel ? null : panel));
  };

  // Geocode destination & fetch OSRM road-following cyan route
  useEffect(() => {
    let cancelled = false;
    const controller = new AbortController();

    const loadRoute = async () => {
      const [oLat, oLon] = originLatLon;
      let destLatLon: [number, number] | null = parseCoords(mapQuery);

      if (!destLatLon && KNOWN_DEST_COORDS[mapQuery]) {
        destLatLon = KNOWN_DEST_COORDS[mapQuery];
      }

      if (!destLatLon) {
        try {
          const geoRes = await fetch(
            `https://nominatim.openstreetmap.org/search?format=json&limit=1&q=${encodeURIComponent(mapQuery)}`,
            { signal: controller.signal, headers: { Accept: 'application/json' } }
          );
          if (geoRes.ok) {
            const geoJson = (await geoRes.json()) as Array<{ lat?: string; lon?: string }>;
            const first = geoJson[0];
            if (first?.lat && first?.lon) {
              const gLat = Number(first.lat);
              const gLon = Number(first.lon);
              if (Number.isFinite(gLat) && Number.isFinite(gLon)) {
                destLatLon = [gLat, gLon];
              }
            }
          }
        } catch {
          // Ignore geocode errors and use fallback
        }
      }

      if (!destLatLon) {
        destLatLon = [oLat + 0.012, oLon + 0.008];
      }

      try {
        const osrmUrl = `https://router.project-osrm.org/route/v1/driving/${oLon},${oLat};${destLatLon[1]},${destLatLon[0]}?overview=full&geometries=geojson&steps=true`;
        const res = await fetch(osrmUrl, { signal: controller.signal });
        if (res.ok && !cancelled) {
          const data = (await res.json()) as {
            routes?: Array<{
              distance?: number;
              duration?: number;
              geometry?: { coordinates?: Array<[number, number]> };
              legs?: Array<{ steps?: Array<{ name?: string; distance?: number }> }>;
            }>;
          };
          const route = data.routes?.[0];
          if (route?.geometry?.coordinates && route.geometry.coordinates.length > 1) {
            const latLngs = route.geometry.coordinates.map(
              ([lon, lat]) => [lat, lon] as [number, number]
            );
            setRouteCoords(latLngs);
            if (typeof route.distance === 'number') {
              setRouteDistanceText(formatDistanceLabel(route.distance));
            }
            if (typeof route.duration === 'number') {
              setRouteEtaText(formatDurationLabel(route.duration));
            }
            const firstNamedStep = route.legs?.[0]?.steps?.find(
              (s) => s.name && s.name.trim().length > 0
            );
            setNextRoadName(firstNamedStep?.name?.trim() || mapLabel);
            return;
          }
        }
      } catch {
        // Fallback to clean straight heading route
      }

      if (!cancelled) {
        setRouteCoords([
          [oLat, oLon],
          destLatLon,
        ]);
        setRouteDistanceText(DESTINATIONS[activeDest]?.distance ?? '2.1 mi');
        setRouteEtaText(DESTINATIONS[activeDest]?.eta ?? '6 min');
        setNextRoadName(mapLabel);
      }
    };

    void loadRoute();
    return () => {
      cancelled = true;
      controller.abort();
    };
  }, [mapQuery, mapLabel, activeDest, originLatLon]);

  // Build 5x5 slippy tile grid centered on origin
  const tileGrid = useMemo(() => {
    const [lat, lon] = originLatLon;
    const { x, y } = latLonToWorldTile(lat, lon, zoom);
    const baseX = Math.floor(x);
    const baseY = Math.floor(y);
    const fracX = x - baseX;
    const fracY = y - baseY;
    const maxTile = 2 ** zoom;
    const radius = 2;
    const span = radius * 2 + 1;

    const tiles: Array<{ key: string; url: string; col: number; row: number }> = [];
    for (let dy = -radius; dy <= radius; dy++) {
      for (let dx = -radius; dx <= radius; dx++) {
        const tx = (((baseX + dx) % maxTile) + maxTile) % maxTile;
        const ty = Math.max(0, Math.min(maxTile - 1, baseY + dy));
        tiles.push({
          key: `${zoom}-${tx}-${ty}`,
          url: `https://tile.openstreetmap.org/${zoom}/${tx}/${ty}.png`,
          col: dx + radius,
          row: dy + radius,
        });
      }
    }

    return {
      tiles,
      span,
      centerTileX: x,
      centerTileY: y,
      offsetX: -(radius + fracX) * TILE_SIZE,
      offsetY: -(radius + fracY) * TILE_SIZE,
    };
  }, [originLatLon, zoom]);

  // Project OSRM route coordinates onto the 5x5 tile stage
  const svgRoutePoints = useMemo(() => {
    if (routeCoords.length < 2) {
      return `0,400 0,-520`;
    }
    return routeCoords
      .map(([lat, lon]) => {
        const { x, y } = latLonToWorldTile(lat, lon, zoom);
        const px = (x - tileGrid.centerTileX) * TILE_SIZE;
        const py = (y - tileGrid.centerTileY) * TILE_SIZE;
        return `${px.toFixed(1)},${py.toFixed(1)}`;
      })
      .join(' ');
  }, [routeCoords, zoom, tileGrid.centerTileX, tileGrid.centerTileY]);

  const handlePointerDown = useCallback(
    (e: React.PointerEvent<HTMLDivElement>) => {
      dragRef.current = {
        x: e.clientX,
        y: e.clientY,
        startDx: panOffset.dx,
        startDy: panOffset.dy,
      };
    },
    [panOffset]
  );

  const handlePointerMove = useCallback((e: React.PointerEvent<HTMLDivElement>) => {
    const drag = dragRef.current;
    if (!drag) return;
    setPanOffset({
      dx: Math.max(-220, Math.min(220, drag.startDx + (e.clientX - drag.x))),
      dy: Math.max(-180, Math.min(180, drag.startDy + (e.clientY - drag.y))),
    });
  }, []);

  const handlePointerUp = useCallback(() => {
    dragRef.current = null;
  }, []);

  const showGoogleIframe = viewMode === 'google-embed' || mapStyle === 'satellite';

  return (
    <div
      className={`relative flex-1 w-full overflow-hidden rounded-3xl border border-white/15 bg-[#141416] shadow-2xl ${
        isCompact ? 'min-h-[240px]' : 'min-h-[380px]'
      }`}
    >
      {showGoogleIframe ? (
        <iframe
          title="Google Maps Navigation"
          src={`https://maps.google.com/maps?q=${encodeURIComponent(gpsCoords && mapLabel === 'My GPS Location' ? gpsCoords : mapQuery)}&t=${mapStyle === 'satellite' ? 'k' : ''}&z=14&ie=UTF8&iwloc=&output=embed`}
          loading="lazy"
          referrerPolicy="no-referrer-when-downgrade"
          className="h-full w-full border-0"
          style={
            mapStyle === 'dark'
              ? {
                  filter: 'grayscale(100%) invert(92%) brightness(0.85) contrast(1.12)',
                }
              : {
                  filter: 'grayscale(100%) brightness(90%) contrast(106%)',
                }
          }
        />
      ) : (
        /* 3D Night-Nav Interactive Tile Map */
        <div
          className="relative h-full w-full select-none touch-none overflow-hidden bg-[#141416] cursor-grab active:cursor-grabbing"
          onPointerDown={handlePointerDown}
          onPointerMove={handlePointerMove}
          onPointerUp={handlePointerUp}
          onPointerCancel={handlePointerUp}
        >
          {/* 3D Perspective Stage */}
          <div
            className="absolute inset-0 transition-transform duration-500 ease-out"
            style={{
              transform: is3D
                ? 'perspective(720px) rotateX(46deg) scale(1.42)'
                : 'perspective(1200px) rotateX(0deg) scale(1.0)',
              transformOrigin: '58% 62%',
            }}
          >
            {/* Pan & Center Anchor (positioned at 62% x, 56% y in split-screen, 54% x when expanded) */}
            <div
              className={`absolute top-[56%] ${isFullscreen ? 'left-[54%]' : 'left-[62%]'}`}
              style={{
                transform: `translate(${panOffset.dx}px, ${panOffset.dy}px)`,
              }}
            >
              {/* 5x5 Night-Nav Slippy Tile Grid */}
              <div
                className="relative"
                style={{
                  width: tileGrid.span * TILE_SIZE,
                  height: tileGrid.span * TILE_SIZE,
                  transform: `translate(${tileGrid.offsetX}px, ${tileGrid.offsetY}px)`,
                  filter: 'grayscale(100%) invert(94%) brightness(0.76) contrast(1.22)',
                }}
              >
                {tileGrid.tiles.map((tile) => (
                  <img
                    key={tile.key}
                    src={tile.url}
                    alt=""
                    draggable={false}
                    className="pointer-events-none absolute h-[256px] w-[256px] select-none"
                    style={{
                      left: tile.col * TILE_SIZE,
                      top: tile.row * TILE_SIZE,
                    }}
                  />
                ))}
              </div>

              {/* Bright Neon Blue Route Polyline Overlay */}
              <svg
                className="pointer-events-none absolute left-0 top-0 overflow-visible"
                width="1"
                height="1"
                aria-hidden="true"
              >
                <polyline
                  points={svgRoutePoints}
                  fill="none"
                  stroke="rgba(78, 203, 255, 0.35)"
                  strokeWidth="18"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                />
                <polyline
                  points={svgRoutePoints}
                  fill="none"
                  stroke="#4ecbff"
                  strokeWidth="8"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                />
              </svg>
            </div>
          </div>

          {/* Subtle top horizon atmospheric fade */}
          <div className="pointer-events-none absolute inset-x-0 top-0 h-16 bg-gradient-to-b from-[#111113]/75 to-transparent" />

          {/* Navigation Chevron Puck + Grayscale Road Pill (placed in open center-right area) */}
          <div
            className={`pointer-events-none absolute top-[54%] z-[5] flex -translate-x-1/2 -translate-y-1/2 flex-col items-center gap-1.5 ${
              isFullscreen ? 'left-[54%]' : 'left-[62%]'
            }`}
          >
            <div className="flex h-9 w-12 items-center justify-center rounded-full bg-white/15 backdrop-blur-[1px] ring-1 ring-white/25 shadow-xl">
              <svg viewBox="0 0 32 32" className="h-6 w-6 drop-shadow-[0_2px_6px_rgba(0,0,0,0.85)]">
                <path
                  d="M16 4 L27 26 L16 21 L5 26 Z"
                  fill="#e4e4e7"
                  stroke="#ffffff"
                  strokeWidth="2.4"
                  strokeLinejoin="round"
                />
              </svg>
            </div>
            <div className="max-w-[140px] truncate rounded-md border border-white/20 bg-[#27272a]/95 px-2.5 py-0.5 text-[11px] font-semibold text-white shadow-lg">
              {nextRoadName || mapLabel}
            </div>
          </div>
        </div>
      )}

      {/* Top-Left: Android Automotive Turn-by-Turn Instruction Card */}
      <div className="absolute left-3 top-3 z-10 flex flex-col items-start gap-2">
        <button
          type="button"
          onClick={() => togglePanel('hud')}
          aria-label="Toggle route and speed camera details"
          title="Tap for route & speed camera details"
          className="flex w-52 sm:w-56 flex-col gap-1 rounded-2xl border border-white/10 bg-[#1f2124]/92 px-3.5 py-2.5 text-left text-white backdrop-blur-md shadow-2xl hover:bg-[#26292d]/95 transition cursor-pointer"
        >
          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-2 min-w-0">
              <CornerUpRight className="h-5 w-5 shrink-0 text-white" />
              <span className="truncate text-lg font-bold tracking-tight text-white tabular-nums">
                {routeDistanceText}
              </span>
            </div>
            <span
              className={`flex h-7 w-7 shrink-0 items-center justify-center rounded-full border-[2.5px] border-zinc-400 bg-zinc-100 text-[10px] font-black text-zinc-950 ${
                isOverSpeed ? 'animate-pulse ring-2 ring-white/50' : ''
              }`}
            >
              {speedLimit}
            </span>
          </div>
          <div className="line-clamp-2 text-xs leading-snug text-zinc-300">
            toward {nextRoadName || mapLabel}
          </div>
        </button>

        {activePanel === 'hud' && (
          <div className="flex w-56 max-w-[calc(100vw-2rem)] flex-col gap-2 rounded-2xl border border-white/10 bg-[#1f2124]/95 p-3 backdrop-blur-xl shadow-2xl">
            <div className="flex items-center gap-2 rounded-xl bg-white/15 px-2.5 py-2 text-white">
              <ArrowUp className="h-4 w-4 shrink-0" />
              <div className="min-w-0">
                <div className="text-xs font-bold leading-tight">{routeDistanceText}</div>
                <div className="truncate text-[10px] text-zinc-300">Toward {mapLabel}</div>
              </div>
            </div>
            {nearestCamera && (
              <div className="flex items-center gap-1.5 rounded-xl border border-white/15 bg-white/5 px-2.5 py-1.5 text-[11px] font-medium text-zinc-200">
                <Camera className="h-3.5 w-3.5 shrink-0 text-zinc-300" />
                <span className="min-w-0 flex-1 truncate" title={nearestCamera.camera.name}>
                  {nearestCamera.camera.name}
                </span>
                <span className="shrink-0 font-semibold">
                  {nearestCamera.meters < 1000
                    ? `${Math.round(nearestCamera.meters)}m`
                    : `${(nearestCamera.meters / 1609.34).toFixed(1)}mi`}
                </span>
              </div>
            )}
          </div>
        )}
      </div>

      {/* Top-Right: 3 Floating Circular Controls (Route, Voice, Settings) */}
      <div className="absolute right-3 top-3 z-10 flex flex-col items-end gap-2">
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => togglePanel('route')}
            aria-label="Destinations and route"
            title="Destinations & Route"
            className={`flex h-10 w-10 items-center justify-center rounded-full border shadow-xl backdrop-blur-md transition cursor-pointer ${
              activePanel === 'route'
                ? 'border-white/40 bg-white text-black'
                : 'border-white/10 bg-[#1f2124]/92 text-white hover:bg-[#2a2d31]'
            }`}
          >
            <GitFork className="h-4.5 w-4.5" />
          </button>
          <button
            type="button"
            onClick={() => setNavVoiceMuted((m) => !m)}
            aria-label="Toggle navigation voice guidance"
            title={navVoiceMuted ? 'Unmute voice guidance' : 'Mute voice guidance'}
            className={`flex h-10 w-10 items-center justify-center rounded-full border shadow-xl backdrop-blur-md transition cursor-pointer ${
              navVoiceMuted
                ? 'border-white/25 bg-[#1f2124]/92 text-zinc-400 hover:bg-[#2a2d31]'
                : 'border-white/10 bg-[#1f2124]/92 text-white hover:bg-[#2a2d31]'
            }`}
          >
            {navVoiceMuted ? (
              <VolumeX className="h-4.5 w-4.5" />
            ) : (
              <Volume2 className="h-4.5 w-4.5" />
            )}
          </button>
          <button
            type="button"
            onClick={() => togglePanel('settings')}
            aria-label="Map style and GPS"
            title="Map Settings (3D/2D, Google Maps, Satellite, Fullscreen)"
            className={`flex h-10 w-10 items-center justify-center rounded-full border shadow-xl backdrop-blur-md transition cursor-pointer ${
              activePanel === 'settings'
                ? 'border-white/40 bg-white text-black'
                : 'border-white/10 bg-[#1f2124]/92 text-white hover:bg-[#2a2d31]'
            }`}
          >
            <Settings className="h-4.5 w-4.5" />
          </button>
          <button
            type="button"
            onClick={() => {
              setActivePanel(null);
              if (onToggleFullscreen) {
                onToggleFullscreen();
              } else {
                onOpenFullscreen();
              }
            }}
            aria-label={isFullscreen ? 'Exit fullscreen navigation' : 'Expand navigation to fullscreen'}
            title={isFullscreen ? 'Exit fullscreen (keep top & bottom bars)' : 'Expand to fullscreen (keep top & bottom bars)'}
            className={`flex h-10 w-10 items-center justify-center rounded-full border shadow-xl backdrop-blur-md transition cursor-pointer ${
              isFullscreen
                ? 'border-white/40 bg-white text-black'
                : 'border-white/10 bg-[#1f2124]/92 text-white hover:bg-[#2a2d31]'
            }`}
          >
            {isFullscreen ? (
              <Minimize2 className="h-4.5 w-4.5" />
            ) : (
              <Maximize2 className="h-4.5 w-4.5" />
            )}
          </button>
        </div>

        {activePanel === 'search' && (
          <form
            onSubmit={(e) => {
              e.preventDefault();
              const trimmed = searchInput.trim();
              if (!trimmed) return;
              onSearchSubmit(trimmed, trimmed);
              setSearchInput('');
              setPanOffset({ dx: 0, dy: 0 });
              setActivePanel(null);
            }}
            className="flex items-center gap-1 rounded-2xl border border-white/10 bg-[#1f2124]/95 p-1.5 backdrop-blur-xl shadow-2xl"
          >
            <Search className="ml-1.5 h-3.5 w-3.5 shrink-0 text-zinc-400" />
            <input
              type="text"
              autoFocus
              value={searchInput}
              onChange={(e) => setSearchInput(e.target.value)}
              placeholder="Search postcode..."
              className={`${
                layoutMode === 'vertical-mobile' ? 'w-28' : 'w-40 sm:w-48'
              } bg-transparent px-1 py-1 text-xs text-white placeholder-zinc-400 outline-none`}
            />
            <button
              type="submit"
              className="rounded-xl bg-white px-2.5 py-1 text-[11px] font-semibold text-black hover:bg-zinc-200 transition cursor-pointer"
            >
              Go
            </button>
          </form>
        )}

        {activePanel === 'settings' && (
          <div className="flex flex-wrap items-center justify-end gap-1.5 rounded-2xl border border-white/10 bg-[#1f2124]/95 p-2 backdrop-blur-xl shadow-2xl max-w-[270px]">
            {!showGoogleIframe && (
              <>
                <button
                  type="button"
                  onClick={() => setIs3D((v) => !v)}
                  className={`rounded-xl border px-2.5 py-1 text-[11px] font-semibold transition cursor-pointer ${
                    is3D
                      ? 'border-white/40 bg-white text-black'
                      : 'border-white/15 bg-white/10 text-zinc-200 hover:bg-white/20'
                  }`}
                >
                  {is3D ? '3D View' : '2D View'}
                </button>
                <div className="flex items-center gap-1 rounded-xl border border-white/15 bg-white/5 px-1 py-0.5">
                  <button
                    type="button"
                    onClick={() => setZoom((z) => Math.max(12, z - 1))}
                    aria-label="Zoom out"
                    className="flex h-5 w-5 items-center justify-center rounded text-zinc-200 hover:bg-white/15 cursor-pointer"
                  >
                    <Minus className="h-3 w-3" />
                  </button>
                  <span className="text-[10px] font-semibold text-zinc-300 tabular-nums px-1">
                    z{zoom}
                  </span>
                  <button
                    type="button"
                    onClick={() => setZoom((z) => Math.min(18, z + 1))}
                    aria-label="Zoom in"
                    className="flex h-5 w-5 items-center justify-center rounded text-zinc-200 hover:bg-white/15 cursor-pointer"
                  >
                    <Plus className="h-3 w-3" />
                  </button>
                </div>
              </>
            )}
            <button
              type="button"
              onClick={() =>
                setViewMode((v) => (v === '3d-night' ? 'google-embed' : '3d-night'))
              }
              className="inline-flex items-center gap-1 rounded-xl border border-white/15 bg-white/10 px-2.5 py-1 text-[11px] font-semibold text-zinc-100 hover:bg-white/20 transition cursor-pointer"
            >
              <Layers className="h-3 w-3" />
              <span>{viewMode === '3d-night' ? 'Google Maps' : '3D Night'}</span>
            </button>
            <button
              type="button"
              onClick={onToggleMapStyle}
              className="inline-flex items-center gap-1 rounded-xl border border-white/15 bg-white/10 px-2.5 py-1 text-[11px] font-semibold text-zinc-100 hover:bg-white/20 transition cursor-pointer"
            >
              <span>{mapStyle === 'dark' ? 'Satellite' : 'Dark Map'}</span>
            </button>
            {gpsCoords && (
              <button
                type="button"
                onClick={() => {
                  onSearchSubmit(gpsCoords, 'My GPS Location');
                  setPanOffset({ dx: 0, dy: 0 });
                  setActivePanel(null);
                }}
                className="rounded-xl border border-white/20 bg-white/10 px-2.5 py-1 text-[11px] font-semibold text-zinc-100 hover:bg-white/20 transition cursor-pointer"
              >
                My GPS
              </button>
            )}
            <button
              type="button"
              onClick={() => {
                setActivePanel(null);
                if (onToggleFullscreen) {
                  onToggleFullscreen();
                } else {
                  onOpenFullscreen();
                }
              }}
              className="inline-flex items-center gap-1 rounded-xl border border-white/15 bg-white/10 px-2.5 py-1 text-[11px] font-semibold text-zinc-100 hover:bg-white/20 transition cursor-pointer"
              aria-label={isFullscreen ? 'Exit fullscreen navigation' : 'Expand navigation to fullscreen'}
            >
              {isFullscreen ? (
                <Minimize2 className="h-3 w-3" />
              ) : (
                <Maximize2 className="h-3 w-3" />
              )}
              <span>{isFullscreen ? 'Exit Full' : 'Full'}</span>
            </button>
          </div>
        )}

        {activePanel === 'route' && (
          <div className="flex w-64 max-w-[calc(100vw-2rem)] flex-col gap-2 rounded-2xl border border-white/10 bg-[#1f2124]/95 p-3 backdrop-blur-xl shadow-2xl">
            <div className="flex items-center justify-between gap-2">
              <div className="min-w-0">
                <div className="truncate text-xs font-bold text-white">{mapLabel}</div>
                <div className="text-[11px] text-zinc-400">
                  {routeEtaText} · {routeDistanceText}
                </div>
              </div>
              <a
                href={`https://www.google.com/maps/dir/?api=1&destination=${encodeURIComponent(mapQuery)}`}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex shrink-0 items-center gap-1 rounded-full bg-white px-2.5 py-1 text-[10px] font-bold text-black hover:bg-zinc-200 transition"
              >
                <span>Start GPS</span>
                <ExternalLink className="h-2.5 w-2.5" />
              </a>
            </div>
            <div className="flex flex-wrap gap-1.5 border-t border-white/10 pt-2">
              {DESTINATIONS.map((dest, idx) => {
                const isSelected = mapQuery === dest.query;
                return (
                  <button
                    key={dest.name}
                    type="button"
                    onClick={() => {
                      onSelectDest(idx, dest.query, dest.name);
                      setPanOffset({ dx: 0, dy: 0 });
                      setActivePanel(null);
                    }}
                    className={`inline-flex items-center gap-1 rounded-full border px-2.5 py-1 text-[11px] font-medium transition cursor-pointer ${
                      isSelected
                        ? 'border-white/40 bg-white text-black font-semibold'
                        : 'border-white/15 bg-white/5 text-zinc-200 hover:bg-white/15'
                    }`}
                  >
                    <MapPin className="h-3 w-3" />
                    <span>{dest.name}</span>
                  </button>
                );
              })}
            </div>
          </div>
        )}
      </div>

      {/* Bottom-Left: 2-Row Trip Context & ETA Card */}
      <div className="absolute bottom-3 left-3 z-10 w-52 sm:w-56 overflow-hidden rounded-2xl border border-white/10 bg-[#1f2124]/92 backdrop-blur-md shadow-2xl">
        <button
          type="button"
          onClick={() => togglePanel('route')}
          className="flex w-full items-center gap-2.5 px-3 py-2 text-left hover:bg-white/[0.04] transition cursor-pointer"
        >
          <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-white/10 text-zinc-200 border border-white/15">
            <MapPin className="h-4 w-4" />
          </div>
          <div className="min-w-0 flex-1">
            <div className="truncate text-xs font-semibold text-white">{mapLabel}</div>
            <div className="truncate text-[11px] text-zinc-400">ahead · tap for route</div>
          </div>
        </button>
        <div className="flex items-center gap-2.5 border-t border-white/10 px-3 py-2">
          <button
            type="button"
            onClick={() => {
              onResetRoute();
              setPanOffset({ dx: 0, dy: 0 });
              setActivePanel(null);
            }}
            aria-label="Reset route"
            title="Reset route to default"
            className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-white/10 text-zinc-200 hover:bg-white/20 hover:text-white transition cursor-pointer"
          >
            <X className="h-4 w-4" />
          </button>
          <div className="min-w-0 flex-1">
            <div className="text-sm font-semibold leading-tight text-white">
              {routeEtaText}
            </div>
            <div className="truncate text-[11px] text-zinc-300 tabular-nums">
              {timeStr || 'Live'} · {routeDistanceText}
            </div>
          </div>
        </div>
      </div>

      {/* Bottom-Right: Search/Add-Stop & Fuel Quick Action Stack */}
      <div className="absolute bottom-3 right-3 z-10 flex flex-col items-end gap-2">
        <button
          type="button"
          onClick={() => togglePanel('search')}
          aria-label="Search postcode or place"
          title="Search postcode or place"
          className={`flex h-10 w-10 items-center justify-center rounded-2xl border shadow-xl transition cursor-pointer ${
            activePanel === 'search'
              ? 'border-white/50 bg-white text-black'
              : 'border-white/20 bg-[#2a2d31]/95 text-white hover:bg-[#35393e]'
          }`}
        >
          <MessageSquarePlus className="h-4.5 w-4.5" />
        </button>
        <button
          type="button"
          onClick={() => {
            onSearchSubmit(
              gpsCoords
                ? `petrol stations near ${gpsCoords}`
                : 'Shell Diesel Station, Thanet, Kent',
              'Nearby Petrol Stations'
            );
            setPanOffset({ dx: 0, dy: 0 });
            setActivePanel(null);
          }}
          aria-label="Find nearby petrol stations"
          title="Find nearby petrol stations"
          className="flex h-10 w-10 items-center justify-center rounded-full border border-white/10 bg-[#1f2124]/92 text-white shadow-xl backdrop-blur-md hover:bg-[#2a2d31] transition cursor-pointer"
        >
          <Fuel className="h-4.5 w-4.5" />
        </button>
      </div>
    </div>
  );
};
