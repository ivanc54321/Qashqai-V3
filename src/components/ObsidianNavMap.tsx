import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  ArrowLeft,
  ChevronDown,
  ChevronUp,
  Clock,
  CornerUpRight,
  LocateFixed,
  MapPin,
  Maximize2,
  Navigation,
} from 'lucide-react';
import { VoiceOrb, VoiceWaveform } from '@/components/ui/voice-orb';
import { haversineMeters } from '../utils/speedCameras';

interface ObsidianNavMapProps {
  onOpenMap: () => void;
  onOpenAiChat?: () => void;
  assistantOpen?: boolean;
  destination?: string;
  destinationLat?: number;
  destinationLon?: number;
}

const SWIPE_THRESHOLD_PX = 28;
const TILE_SIZE = 256;
const MAP_ZOOM = 16;
const DEFAULT_LAT = 51.3563;
const DEFAULT_LON = 1.3917;

interface GpsFix {
  lat: number;
  lon: number;
  heading: number;
  speedMph: number | null;
  accuracy: number | null;
}

type GpsStatus = 'locating' | 'live' | 'denied' | 'unavailable';

function latLonToWorldTile(lat: number, lon: number, zoom: number) {
  const clampedLat = Math.max(-85.0511, Math.min(85.0511, lat));
  const latRad = (clampedLat * Math.PI) / 180;
  const n = 2 ** zoom;
  const x = ((lon + 180) / 360) * n;
  const y = ((1 - Math.log(Math.tan(latRad) + 1 / Math.cos(latRad)) / Math.PI) / 2) * n;
  return { x, y };
}

function computeBearingDeg(lat1: number, lon1: number, lat2: number, lon2: number): number {
  const toRad = (d: number) => (d * Math.PI) / 180;
  const toDeg = (r: number) => (r * 180) / Math.PI;
  const dLon = toRad(lon2 - lon1);
  const y = Math.sin(dLon) * Math.cos(toRad(lat2));
  const x =
    Math.cos(toRad(lat1)) * Math.sin(toRad(lat2)) -
    Math.sin(toRad(lat1)) * Math.cos(toRad(lat2)) * Math.cos(dLon);
  return (toDeg(Math.atan2(y, x)) + 360) % 360;
}

function headingToCardinal(deg: number): string {
  const dirs = ['N', 'NE', 'E', 'SE', 'S', 'SW', 'W', 'NW'];
  return dirs[Math.round((((deg % 360) + 360) % 360) / 45) % 8];
}

export const ObsidianNavMap: React.FC<ObsidianNavMapProps> = ({
  onOpenMap,
  onOpenAiChat,
  assistantOpen = false,
  destination = 'Westwood Cross',
  destinationLat = DEFAULT_LAT,
  destinationLon = DEFAULT_LON,
}) => {
  const hasAiSlide = Boolean(onOpenAiChat);
  const [activeSlide, setActiveSlide] = useState<0 | 1>(0);
  const [showLiveMap, setShowLiveMap] = useState(false);
  const [is3DMap, setIs3DMap] = useState(false);
  const [dragOffset, setDragOffset] = useState(0);
  const [isDragging, setIsDragging] = useState(false);

  const [gpsStatus, setGpsStatus] = useState<GpsStatus>(() =>
    typeof navigator !== 'undefined' && 'geolocation' in navigator ? 'locating' : 'unavailable'
  );
  const [gpsFix, setGpsFix] = useState<GpsFix>({
    lat: DEFAULT_LAT,
    lon: DEFAULT_LON,
    heading: 0,
    speedMph: null,
    accuracy: null,
  });
  const [roadName, setRoadName] = useState<string>('Thanet Way');
  const [locality, setLocality] = useState<string>('');
  const [gpsRetryTick, setGpsRetryTick] = useState(0);

  const swipeStartY = useRef<number | null>(null);
  const didSwipeRef = useRef(false);
  const lastFixRef = useRef<{ lat: number; lon: number; heading: number } | null>(null);
  const lastGeocodeRef = useRef<{ lat: number; lon: number } | null>(null);

  // Show AI slide if assistant is toggled externally (e.g. from bottom dock or wake word)
  useEffect(() => {
    if (assistantOpen && hasAiSlide) {
      setActiveSlide(1);
    }
  }, [assistantOpen, hasAiSlide]);

  // Reverse-geocode live coordinates to real street & town name (Nominatim)
  const reverseGeocode = useCallback(async (lat: number, lon: number, signal: AbortSignal) => {
    try {
      const res = await fetch(
        `https://nominatim.openstreetmap.org/reverse?format=jsonv2&lat=${lat.toFixed(6)}&lon=${lon.toFixed(6)}&zoom=18&addressdetails=1`,
        {
          signal,
          headers: { Accept: 'application/json' },
        }
      );
      if (!res.ok) return;
      const data = (await res.json()) as {
        address?: {
          road?: string;
          pedestrian?: string;
          footway?: string;
          neighbourhood?: string;
          suburb?: string;
          village?: string;
          town?: string;
          city?: string;
          postcode?: string;
        };
      };
      const addr = data.address;
      if (!addr) return;
      const street =
        addr.road ||
        addr.pedestrian ||
        addr.footway ||
        addr.neighbourhood ||
        addr.suburb ||
        'Current Location';
      const area = addr.suburb || addr.village || addr.town || addr.city || '';
      setRoadName(street);
      setLocality(area);
    } catch {
      // Ignore abort / offline errors
    }
  }, []);

  // Watch live GPS position with high accuracy
  useEffect(() => {
    if (typeof navigator === 'undefined' || !('geolocation' in navigator)) {
      setGpsStatus('unavailable');
      return;
    }

    setGpsStatus('locating');
    const watchId = navigator.geolocation.watchPosition(
      (pos) => {
        const lat = pos.coords.latitude;
        const lon = pos.coords.longitude;
        const rawHeading = pos.coords.heading;
        const rawSpeed = pos.coords.speed;
        const accuracy =
          pos.coords.accuracy !== null && Number.isFinite(pos.coords.accuracy)
            ? Math.round(pos.coords.accuracy)
            : null;

        let heading = lastFixRef.current?.heading ?? 0;
        if (rawHeading !== null && Number.isFinite(rawHeading) && rawHeading >= 0) {
          heading = rawHeading;
        } else if (lastFixRef.current) {
          const movedMeters = haversineMeters(
            lastFixRef.current.lat,
            lastFixRef.current.lon,
            lat,
            lon
          );
          if (movedMeters >= 5) {
            heading = computeBearingDeg(
              lastFixRef.current.lat,
              lastFixRef.current.lon,
              lat,
              lon
            );
          }
        }

        const speedMph =
          rawSpeed !== null && Number.isFinite(rawSpeed) && rawSpeed >= 0
            ? Math.round(rawSpeed * 2.23694)
            : null;

        lastFixRef.current = { lat, lon, heading };
        setGpsStatus('live');
        setGpsFix({ lat, lon, heading, speedMph, accuracy });
      },
      (err) => {
        setGpsStatus(err.code === err.PERMISSION_DENIED ? 'denied' : 'unavailable');
      },
      {
        enableHighAccuracy: true,
        maximumAge: 3000,
        timeout: 12000,
      }
    );

    return () => navigator.geolocation.clearWatch(watchId);
  }, [gpsRetryTick]);

  // Trigger reverse geocode on initial fix or after moving > 40m
  useEffect(() => {
    if (gpsStatus !== 'live') return;
    const prev = lastGeocodeRef.current;
    if (prev && haversineMeters(prev.lat, prev.lon, gpsFix.lat, gpsFix.lon) < 40) {
      return;
    }
    lastGeocodeRef.current = { lat: gpsFix.lat, lon: gpsFix.lon };
    const controller = new AbortController();
    reverseGeocode(gpsFix.lat, gpsFix.lon, controller.signal);
    return () => controller.abort();
  }, [gpsFix.lat, gpsFix.lon, gpsStatus, reverseGeocode]);

  // Compute slippy map tile grid centered precisely on (gpsFix.lat, gpsFix.lon)
  // Uses 5x5 grid in 3D tilted mode so horizon & rotated corners stay seamlessly filled
  const tileGrid = useMemo(() => {
    const { x, y } = latLonToWorldTile(gpsFix.lat, gpsFix.lon, MAP_ZOOM);
    const baseX = Math.floor(x);
    const baseY = Math.floor(y);
    const fracX = x - baseX;
    const fracY = y - baseY;
    const maxTile = 2 ** MAP_ZOOM;
    const radius = is3DMap ? 2 : 1;
    const span = radius * 2 + 1;

    const tiles: Array<{ key: string; url: string; col: number; row: number }> = [];
    for (let dy = -radius; dy <= radius; dy++) {
      for (let dx = -radius; dx <= radius; dx++) {
        const tx = ((baseX + dx) % maxTile + maxTile) % maxTile;
        const ty = Math.max(0, Math.min(maxTile - 1, baseY + dy));
        tiles.push({
          key: `${MAP_ZOOM}-${tx}-${ty}`,
          url: `https://tile.openstreetmap.org/${MAP_ZOOM}/${tx}/${ty}.png`,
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
  }, [gpsFix.lat, gpsFix.lon, is3DMap]);

  // Compute live distance & ETA to destination from current GPS coordinates
  const routeSummary = useMemo(() => {
    const meters = haversineMeters(gpsFix.lat, gpsFix.lon, destinationLat, destinationLon);
    const miles = meters / 1609.344;
    if (gpsStatus === 'live' && miles < 0.08) {
      return 'Arrived';
    }
    const mins = Math.max(1, Math.round((miles / 26) * 60));
    const distLabel = miles < 10 ? `${miles.toFixed(1)} mi` : `${Math.round(miles)} mi`;
    return `${distLabel}  •  ${mins} min`;
  }, [gpsFix.lat, gpsFix.lon, destinationLat, destinationLon, gpsStatus]);

  const handlePointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    if (!hasAiSlide) return;
    swipeStartY.current = e.clientY;
    didSwipeRef.current = false;
    setIsDragging(true);
  };

  const handlePointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    if (swipeStartY.current === null) return;
    const deltaY = e.clientY - swipeStartY.current;
    if (Math.abs(deltaY) > 6) {
      const minDrag = activeSlide === 0 ? -72 : -14;
      const maxDrag = activeSlide === 1 ? 72 : 14;
      const clamped = Math.max(minDrag, Math.min(maxDrag, deltaY * 0.55));
      setDragOffset(clamped);
    }
  };

  const handlePointerEnd = (e: React.PointerEvent<HTMLDivElement>) => {
    if (swipeStartY.current === null) return;
    const deltaY = e.clientY - swipeStartY.current;
    swipeStartY.current = null;
    setIsDragging(false);
    setDragOffset(0);

    if (deltaY <= -SWIPE_THRESHOLD_PX && activeSlide === 0) {
      didSwipeRef.current = true;
      setActiveSlide(1);
    } else if (deltaY >= SWIPE_THRESHOLD_PX && activeSlide === 1) {
      didSwipeRef.current = true;
      setActiveSlide(0);
    }
  };

  const handleVectorMapClick = () => {
    if (didSwipeRef.current) {
      didSwipeRef.current = false;
      return;
    }
    setShowLiveMap(true);
  };

  const handleAiOrbClick = () => {
    if (didSwipeRef.current) {
      didSwipeRef.current = false;
      return;
    }
    onOpenAiChat?.();
  };

  const cardinal = headingToCardinal(gpsFix.heading);

  return (
    <div
      onPointerDown={handlePointerDown}
      onPointerMove={handlePointerMove}
      onPointerUp={handlePointerEnd}
      onPointerCancel={() => {
        swipeStartY.current = null;
        setIsDragging(false);
        setDragOffset(0);
      }}
      className="relative h-full w-full overflow-hidden rounded-2xl obsidian-card touch-none select-none"
    >
      {/* Vertical 2-Slide Track (manual button press or touchscreen swipe) */}
      <div
        className={`flex h-full w-full flex-col ${
          isDragging
            ? 'transition-none'
            : 'transition-transform duration-500 ease-[cubic-bezier(0.22,1,0.36,1)]'
        }`}
        style={{
          transform: `translate3d(0, calc(${activeSlide === 0 ? '0%' : '-100%'} + ${dragOffset}px), 0)`,
        }}
      >
        {/* SLIDE 0: Bespoke Vector Preview (default) OR In-Place Live GPS Street Map (when clicked) */}
        <div className="group relative flex h-full w-full shrink-0 flex-col justify-between overflow-hidden bg-[#060607] p-3.5 text-left">
          {!showLiveMap ? (
            <>
              {/* Clickable full-card target to switch into Live GPS Street Map */}
              <button
                type="button"
                onClick={handleVectorMapClick}
                className="absolute inset-0 z-0 h-full w-full cursor-pointer transition group-hover:brightness-110 focus:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-[#d4b483]/60"
                aria-label="Open Navigation Map"
              />

              {/* Restored Bespoke Dark Vector Road Network */}
              <svg
                viewBox="0 0 420 300"
                preserveAspectRatio="xMidYMid slice"
                className="pointer-events-none absolute inset-0 h-full w-full"
                aria-hidden="true"
              >
                <defs>
                  <radialGradient id="nav-map-vignette" cx="52%" cy="48%" r="65%">
                    <stop offset="0%" stopColor="#141312" />
                    <stop offset="58%" stopColor="#09090a" />
                    <stop offset="100%" stopColor="#050506" />
                  </radialGradient>
                  <linearGradient id="nav-route-gold" x1="50%" y1="100%" x2="82%" y2="18%">
                    <stop offset="0%" stopColor="#3c3730" />
                    <stop offset="48%" stopColor="#9f8969" />
                    <stop offset="68%" stopColor="#f1dec0" />
                    <stop offset="100%" stopColor="#7a684e" />
                  </linearGradient>
                  <linearGradient id="nav-road-alt" x1="50%" y1="60%" x2="35%" y2="0%">
                    <stop offset="0%" stopColor="#353438" />
                    <stop offset="100%" stopColor="#121214" />
                  </linearGradient>
                  <linearGradient id="nav-arrow-metal" x1="0%" y1="0%" x2="100%" y2="100%">
                    <stop offset="0%" stopColor="#fff9ee" />
                    <stop offset="55%" stopColor="#d4b483" />
                    <stop offset="100%" stopColor="#6f5a3a" />
                  </linearGradient>
                </defs>

                <rect width="420" height="300" fill="url(#nav-map-vignette)" />

                {/* Subtle dark city grid & side streets */}
                <g stroke="#17171a" strokeWidth="2.2" fill="none" opacity="0.9">
                  <path d="M 35 125 L 155 110 L 170 210 L 60 220 Z" />
                  <path d="M 105 55 L 165 55 L 175 100 L 105 108 Z" />
                  <path d="M 110 155 L 162 150" />
                  <path d="M 245 105 L 335 90 L 348 165 L 258 175 Z" />
                  <path d="M 258 188 L 360 175 L 372 245 L 268 258 Z" />
                  <path d="M 240 42 L 320 26" />
                  <path d="M 75 70 L 95 250" />
                  <path d="M 295 45 L 318 265" />
                  <path d="M 40 185 L 385 142" />
                  <path d="M 155 245 L 365 215" />
                </g>

                {/* Secondary continuing straight branch */}
                <path
                  d="M 206 146 Q 204 95 190 10"
                  stroke="url(#nav-road-alt)"
                  strokeWidth="12"
                  strokeLinecap="round"
                  fill="none"
                  opacity="0.7"
                />

                {/* Main active route ribbon curving right */}
                <path
                  d="M 206 298 L 206 148 Q 206 116 238 98 L 365 28"
                  stroke="url(#nav-route-gold)"
                  strokeWidth="9.5"
                  strokeLinecap="round"
                  fill="none"
                />
                {/* Crisp bright inner centerline */}
                <path
                  d="M 206 298 L 206 148 Q 206 116 238 98 L 365 28"
                  stroke="#f5ebd8"
                  strokeWidth="1.5"
                  strokeLinecap="round"
                  fill="none"
                  opacity="0.55"
                />

                {/* Compass Ring & 3D Metallic Navigation Chevron */}
                <g transform="translate(206, 152)">
                  <circle
                    r="24"
                    fill="rgba(10,10,12,0.55)"
                    stroke="rgba(255,255,255,0.16)"
                    strokeWidth="1"
                  />
                  <text x="0" y="-17" textAnchor="middle" fill="#e06d53" fontSize="8" fontWeight="700">
                    N
                  </text>
                  <text x="0" y="23" textAnchor="middle" fill="rgba(255,255,255,0.55)" fontSize="7.5" fontWeight="600">
                    S
                  </text>
                  <text x="-20" y="3" textAnchor="middle" fill="rgba(255,255,255,0.55)" fontSize="7.5" fontWeight="600">
                    W
                  </text>
                  <text x="20" y="3" textAnchor="middle" fill="rgba(255,255,255,0.55)" fontSize="7.5" fontWeight="600">
                    E
                  </text>
                  <g transform={`rotate(${Math.round(gpsFix.heading)})`}>
                    <path
                      d="M 0 -13 L 9.5 10 L 0 5.5 L -9.5 10 Z"
                      fill="url(#nav-arrow-metal)"
                      stroke="rgba(0,0,0,0.45)"
                      strokeWidth="0.6"
                    />
                  </g>
                </g>
              </svg>

              {/* Soft Black Feathered Edge Vignette */}
              <div
                className="pointer-events-none absolute inset-0"
                style={{
                  boxShadow: 'inset 0 0 44px 24px #060607',
                  background:
                    'radial-gradient(ellipse 72% 68% at 50% 52%, rgba(6,6,7,0) 42%, rgba(6,6,7,0.72) 82%, rgba(5,5,6,0.98) 100%)',
                }}
                aria-hidden="true"
              />

              {/* Top-Left Live GPS Road & Heading/Speed */}
              <div className="pointer-events-none relative z-10 flex items-start gap-2.5">
                <CornerUpRight className="mt-0.5 h-7 w-7 shrink-0 text-[#f5f2ec] stroke-[2.6]" />
                <div className="min-w-0">
                  <div className="flex items-baseline gap-1.5 leading-none">
                    {gpsFix.speedMph !== null && gpsFix.speedMph > 0 ? (
                      <>
                        <span className="text-2xl sm:text-[26px] font-semibold tracking-tight text-[#f5f2ec] tabular-nums">
                          {gpsFix.speedMph}
                        </span>
                        <span className="text-xs font-medium text-[#b5afa5]">mph {cardinal}</span>
                      </>
                    ) : (
                      <>
                        <span className="text-2xl sm:text-[26px] font-semibold tracking-tight text-[#f5f2ec] tabular-nums">
                          {cardinal}
                        </span>
                        <span className="text-xs font-medium text-[#b5afa5]">
                          {gpsStatus === 'live' ? 'Live GPS' : 'onto'}
                        </span>
                      </>
                    )}
                  </div>
                  <div className="mt-1 truncate text-sm font-medium text-[#e7e2d8]">{roadName}</div>
                </div>
              </div>
            </>
          ) : (
            <>
              {/* Live Dark-Styled OpenStreetMap Street Map (2D top-down or 3D tilted sat-nav perspective) */}
              <div
                aria-hidden="true"
                className="pointer-events-none absolute inset-0 overflow-hidden"
                style={{ perspective: '680px' }}
              >
                <div
                  className="absolute inset-0 transition-transform duration-500 ease-[cubic-bezier(0.22,1,0.36,1)]"
                  style={{
                    transformStyle: 'preserve-3d',
                    transformOrigin: '50% 62%',
                    transform: is3DMap
                      ? `translateY(10%) rotateX(56deg) rotateZ(${-Math.round(gpsFix.heading)}deg) scale(1.42)`
                      : 'translateY(0%) rotateX(0deg) rotateZ(0deg) scale(1)',
                  }}
                >
                  <div
                    className="absolute left-1/2 top-1/2"
                    style={{
                      width: `${TILE_SIZE * tileGrid.span}px`,
                      height: `${TILE_SIZE * tileGrid.span}px`,
                      transform: `translate3d(${tileGrid.offsetX}px, ${tileGrid.offsetY}px, 0)`,
                      filter:
                        'invert(100%) hue-rotate(190deg) sepia(26%) saturate(70%) brightness(0.78) contrast(1.16)',
                      transition: 'transform 600ms cubic-bezier(0.22, 1, 0.36, 1)',
                    }}
                  >
                    {tileGrid.tiles.map((tile) => (
                      <img
                        key={tile.key}
                        src={tile.url}
                        alt=""
                        draggable={false}
                        loading="eager"
                        className="absolute block select-none"
                        style={{
                          left: `${tile.col * TILE_SIZE}px`,
                          top: `${tile.row * TILE_SIZE}px`,
                          width: `${TILE_SIZE}px`,
                          height: `${TILE_SIZE}px`,
                        }}
                      />
                    ))}
                  </div>
                </div>
              </div>

              {/* 3D Horizon Atmospheric Fade (dissolves distant horizon into dark obsidian sky) */}
              <div
                aria-hidden="true"
                className={`pointer-events-none absolute inset-x-0 top-0 h-2/5 transition-opacity duration-500 ${
                  is3DMap ? 'opacity-100' : 'opacity-0'
                }`}
                style={{
                  background:
                    'linear-gradient(180deg, #060607 0%, rgba(6,6,7,0.88) 38%, rgba(6,6,7,0.35) 72%, rgba(6,6,7,0) 100%)',
                }}
              />

              {/* Center Compass Ring & Live Heading Metallic Chevron (tilts into 3D driving plane) */}
              <div
                aria-hidden="true"
                className={`pointer-events-none absolute left-1/2 z-10 -translate-x-1/2 -translate-y-1/2 transition-all duration-500 ease-[cubic-bezier(0.22,1,0.36,1)] ${
                  is3DMap ? 'top-[60%]' : 'top-1/2'
                }`}
                style={{
                  transform: is3DMap ? 'perspective(260px) rotateX(44deg) scale(1.12)' : undefined,
                }}
              >
                {is3DMap && (
                  <span
                    className="pointer-events-none absolute -top-10 left-1/2 h-14 w-12 -translate-x-1/2 rounded-full blur-md"
                    style={{
                      background:
                        'linear-gradient(180deg, rgba(212,180,131,0) 0%, rgba(212,180,131,0.32) 100%)',
                    }}
                  />
                )}
                {gpsStatus === 'live' && (
                  <span className="absolute -inset-3 rounded-full bg-[#d4b483]/15 animate-ping [animation-duration:3.2s]" />
                )}
                <svg
                  width="64"
                  height="64"
                  viewBox="-32 -32 64 64"
                  className="drop-shadow-[0_4px_12px_rgba(0,0,0,0.85)]"
                >
                  <defs>
                    <linearGradient id="nav-live-arrow-metal" x1="0%" y1="0%" x2="100%" y2="100%">
                      <stop offset="0%" stopColor="#fff9ee" />
                      <stop offset="55%" stopColor="#d4b483" />
                      <stop offset="100%" stopColor="#6f5a3a" />
                    </linearGradient>
                  </defs>
                  <circle
                    r="24"
                    fill="rgba(8,8,10,0.68)"
                    stroke="rgba(212,180,131,0.34)"
                    strokeWidth="1"
                  />
                  <g transform={is3DMap ? `rotate(${-Math.round(gpsFix.heading)})` : undefined}>
                    <text x="0" y="-16.5" textAnchor="middle" fill="#e06d53" fontSize="7.5" fontWeight="700">
                      N
                    </text>
                    <text x="0" y="22" textAnchor="middle" fill="rgba(255,255,255,0.58)" fontSize="7" fontWeight="600">
                      S
                    </text>
                    <text x="-19.5" y="2.5" textAnchor="middle" fill="rgba(255,255,255,0.58)" fontSize="7" fontWeight="600">
                      W
                    </text>
                    <text x="19.5" y="2.5" textAnchor="middle" fill="rgba(255,255,255,0.58)" fontSize="7" fontWeight="600">
                      E
                    </text>
                  </g>
                  <g transform={is3DMap ? undefined : `rotate(${Math.round(gpsFix.heading)})`}>
                    <path
                      d="M 0 -13 L 9.5 10 L 0 5.5 L -9.5 10 Z"
                      fill="url(#nav-live-arrow-metal)"
                      stroke="rgba(0,0,0,0.55)"
                      strokeWidth="0.7"
                    />
                  </g>
                </svg>
              </div>

              {/* Soft Black Feathered Edge Vignette */}
              <div
                className="pointer-events-none absolute inset-0"
                style={{
                  boxShadow: 'inset 0 0 44px 22px #060607',
                  background:
                    'radial-gradient(ellipse 74% 68% at 50% 50%, rgba(6,6,7,0.08) 38%, rgba(6,6,7,0.72) 82%, rgba(5,5,6,0.97) 100%)',
                }}
                aria-hidden="true"
              />

              {/* Top Bar: Back Button + Live Road + GPS Status & Full Navigation Expand */}
              <div className="relative z-10 flex items-start justify-between gap-2">
                <div className="flex min-w-0 items-start gap-2">
                  <button
                    type="button"
                    onClick={(e) => {
                      e.stopPropagation();
                      if (didSwipeRef.current) {
                        didSwipeRef.current = false;
                        return;
                      }
                      setShowLiveMap(false);
                    }}
                    aria-label="Back to Vector Preview"
                    className="mt-0.5 flex h-7 w-7 shrink-0 items-center justify-center rounded-full border border-white/12 bg-black/65 text-[#e7e2d8] backdrop-blur-md transition hover:border-[#d4b483]/50 hover:text-[#f5f2ec] cursor-pointer"
                  >
                    <ArrowLeft className="h-3.5 w-3.5" />
                  </button>
                  <div className="pointer-events-none min-w-0">
                    <div className="flex items-baseline gap-1.5 leading-none">
                      <Navigation
                        className="h-3.5 w-3.5 shrink-0 text-[#d4b483]"
                        style={{ transform: `rotate(${Math.round(gpsFix.heading)}deg)` }}
                      />
                      <span className="text-base font-semibold tracking-tight text-[#f5f2ec] tabular-nums">
                        {gpsFix.speedMph !== null && gpsFix.speedMph > 0
                          ? `${gpsFix.speedMph} mph ${cardinal}`
                          : cardinal}
                      </span>
                      {gpsStatus === 'live' && gpsFix.accuracy !== null && (
                        <span className="text-[11px] font-medium text-[#b5afa5] tabular-nums">
                          ±{gpsFix.accuracy}m
                        </span>
                      )}
                    </div>
                    <div className="mt-0.5 truncate text-xs font-medium text-[#e7e2d8]">
                      {roadName}
                    </div>
                  </div>
                </div>

                <div className="flex shrink-0 items-center gap-1.5">
                  <button
                    type="button"
                    onClick={(e) => {
                      e.stopPropagation();
                      if (didSwipeRef.current) {
                        didSwipeRef.current = false;
                        return;
                      }
                      setIs3DMap((prev) => !prev);
                    }}
                    aria-label="Toggle 3D Map View"
                    aria-pressed={is3DMap}
                    title={is3DMap ? 'Switch to 2D Top-Down' : 'Switch to 3D Driving View'}
                    className={`flex h-6 items-center justify-center rounded-full border px-2 text-[10px] font-semibold tracking-wide backdrop-blur-md transition cursor-pointer ${
                      is3DMap
                        ? 'border-[#d4b483]/60 bg-[#d4b483]/20 text-[#f5ebd8] shadow-[0_0_12px_rgba(212,180,131,0.3)]'
                        : 'border-white/10 bg-black/65 text-[#d8d3c9] hover:border-[#d4b483]/45 hover:text-[#f5f2ec]'
                    }`}
                  >
                    {is3DMap ? '3D' : '2D'}
                  </button>

                  <button
                    type="button"
                    onClick={(e) => {
                      e.stopPropagation();
                      if (didSwipeRef.current) {
                        didSwipeRef.current = false;
                        return;
                      }
                      setGpsRetryTick((n) => n + 1);
                    }}
                    aria-label="Refresh GPS Location"
                    title={`${gpsFix.lat.toFixed(5)}, ${gpsFix.lon.toFixed(5)}`}
                    className="flex items-center gap-1.5 rounded-full border border-white/10 bg-black/65 px-2.5 py-1 text-[10px] font-medium text-[#d8d3c9] backdrop-blur-md transition hover:border-[#d4b483]/45 hover:text-[#f5f2ec] cursor-pointer"
                  >
                    <span
                      className={`h-1.5 w-1.5 rounded-full ${
                        gpsStatus === 'live'
                          ? 'bg-emerald-400 shadow-[0_0_6px_rgba(52,211,153,0.8)]'
                          : gpsStatus === 'locating'
                            ? 'bg-[#d4b483] animate-pulse'
                            : 'bg-amber-500/70'
                      }`}
                    />
                    <LocateFixed className="h-3 w-3 text-[#d4b483]" />
                    <span>
                      {gpsStatus === 'live'
                        ? 'GPS Live'
                        : gpsStatus === 'locating'
                          ? 'Locating'
                          : 'Retry GPS'}
                    </span>
                  </button>

                  <button
                    type="button"
                    onClick={(e) => {
                      e.stopPropagation();
                      if (didSwipeRef.current) {
                        didSwipeRef.current = false;
                        return;
                      }
                      onOpenMap();
                    }}
                    aria-label="Open Full Navigation"
                    title="Open Full Navigation"
                    className="flex h-6 w-6 items-center justify-center rounded-full border border-white/10 bg-black/65 text-[#d8d3c9] backdrop-blur-md transition hover:border-[#d4b483]/45 hover:text-[#f5f2ec] cursor-pointer"
                  >
                    <Maximize2 className="h-3 w-3" />
                  </button>
                </div>
              </div>
            </>
          )}

          {/* Bottom Row (shared): Live Location / Destination ETA + Slide-Up AI Chat Pill */}
          <div className="relative z-10 flex items-end justify-between gap-2">
            <div className="pointer-events-none flex min-w-0 flex-col gap-1">
              <div className="flex items-center gap-1.5 text-xs font-medium text-[#d8d3c9]">
                <MapPin className="h-3.5 w-3.5 shrink-0 text-[#9a958d]" />
                <span className="truncate">
                  {gpsStatus === 'live'
                    ? locality || `${gpsFix.lat.toFixed(4)}, ${gpsFix.lon.toFixed(4)}`
                    : destination}
                </span>
              </div>
              <div className="flex items-center gap-1.5 text-[11px] text-[#8d887f]">
                <Clock className="h-3 w-3 shrink-0" />
                <span className="truncate tabular-nums">
                  {showLiveMap && gpsStatus === 'live'
                    ? `${gpsFix.lat.toFixed(4)}, ${gpsFix.lon.toFixed(4)} • ${routeSummary}`
                    : routeSummary}
                </span>
              </div>
            </div>

            {hasAiSlide && (
              <button
                type="button"
                onClick={(e) => {
                  e.stopPropagation();
                  if (didSwipeRef.current) {
                    didSwipeRef.current = false;
                    return;
                  }
                  setActiveSlide(1);
                }}
                aria-label="Open AI Chat View"
                className="group/pill flex shrink-0 flex-col items-center gap-1 rounded-2xl border border-white/12 bg-black/60 px-3 py-1.5 text-[#e7e2d8] backdrop-blur-md transition-all hover:border-[#d4b483]/45 hover:bg-black/80 cursor-pointer focus:outline-none focus-visible:ring-2 focus-visible:ring-[#d4b483]/60"
              >
                <span
                  aria-hidden="true"
                  className="h-0.5 w-6 rounded-full bg-white/25 transition-colors group-hover/pill:bg-[#d4b483]/80"
                />
                <span className="flex items-center gap-2">
                  <VoiceOrb size="xs" isActive={assistantOpen} />
                  <span className="text-[11px] font-semibold tracking-wide">AI Chat</span>
                  <ChevronUp className="h-3.5 w-3.5 text-[#d4b483] transition-transform duration-200 group-hover/pill:-translate-y-0.5" />
                </span>
              </button>
            )}
          </div>
        </div>

        {/* SLIDE 1: Full-Section Large AI VoiceOrb View */}
        {hasAiSlide && (
          <div
            className="relative flex h-full w-full shrink-0 flex-col items-center justify-center overflow-hidden"
            style={{
              background:
                'radial-gradient(circle at 50% 40%, rgba(176,142,92,0.12) 0%, rgba(14,12,10,0.94) 48%, #060607 100%)',
            }}
          >
            {/* Top Drag Handle / Return to Map Pill */}
            <button
              type="button"
              onClick={(e) => {
                e.stopPropagation();
                if (didSwipeRef.current) {
                  didSwipeRef.current = false;
                  return;
                }
                setActiveSlide(0);
              }}
              aria-label="Back to Navigation Map"
              className="group/back absolute top-2.5 left-1/2 z-20 flex -translate-x-1/2 flex-col items-center gap-1 rounded-full border border-white/10 bg-black/50 px-3.5 py-1 text-[11px] font-medium text-[#b5afa5] backdrop-blur-md transition hover:border-[#d4b483]/40 hover:text-[#f5f2ec] cursor-pointer focus:outline-none focus-visible:ring-2 focus-visible:ring-[#d4b483]/60"
            >
              <span
                aria-hidden="true"
                className="h-0.5 w-7 rounded-full bg-white/25 transition-colors group-hover/back:bg-[#d4b483]/80"
              />
              <span className="flex items-center gap-1 leading-none">
                <span>Map</span>
                <ChevronDown className="h-3 w-3 text-[#d4b483] transition-transform duration-200 group-hover/back:translate-y-0.5" />
              </span>
            </button>

            {/* Full-Section Clickable VoiceOrb Button */}
            <button
              type="button"
              onClick={handleAiOrbClick}
              aria-label="Open Qashqai AI Assistant"
              className="group/ai relative flex h-full w-full flex-col items-center justify-center gap-6 px-6 pt-10 pb-5 text-center transition hover:brightness-110 cursor-pointer focus:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-[#d4b483]/60"
            >
              {/* Large Centered Smooth Gradient VoiceOrb with Concentric Ripples */}
              <div className="relative z-10 transition-transform duration-300 group-hover/ai:scale-[1.04] group-active/ai:scale-95">
                <VoiceOrb size="lg" isActive={assistantOpen} />
              </div>

              {/* Subtle Animated Audio Waveform Bar Strip */}
              <div className="relative z-10 pt-2">
                <VoiceWaveform isActive={assistantOpen} />
              </div>

              {/* Title & Subtitle */}
              <div className="relative z-10 flex flex-col items-center gap-1">
                <span className="text-base sm:text-lg font-semibold tracking-tight text-[#f5f2ec]">
                  {assistantOpen ? 'Listening' : 'Qashqai AI'}
                </span>
                <span className="text-xs font-normal tracking-wide text-[#9a958d] group-hover/ai:text-[#c9c3b8] transition-colors">
                  {assistantOpen ? 'Go ahead, I am listening.' : 'Tap to speak, I am listening.'}
                </span>
              </div>
            </button>
          </div>
        )}
      </div>
    </div>
  );
};
