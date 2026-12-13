import React, { useState, useEffect, useRef, useCallback } from 'react';
import Hls from 'hls.js';
import {
  Navigation,
  MapPin,
  Play,
  Pause,
  SkipBack,
  SkipForward,
  Volume2,
  VolumeX,
  Minus,
  Plus,
  Fuel,
  Search,
  ShieldCheck,
  AlertTriangle,
  Gauge,
  Thermometer,
  Radio,
  Music,
  Film,
  FolderOpen,
  Maximize2,
  X,
  Trash2,
  Loader2,
  ExternalLink,
  Layers,
  PanelRightClose,
  ArrowUp,
  Wifi,
  Bluetooth,
  Wrench,
  CheckCircle2,
  Camera,
  ParkingSquare,
  BatteryCharging,
  Activity,
  Info,
  Palette,
  Eye,
  EyeOff,
  Heart,
  SlidersHorizontal,
  Sparkles,
  Waves,
} from 'lucide-react';
import type { DashboardTheme } from '../types/theme';
import type { CarHotspotState, LayoutMode } from './CarScene';
import type { ParkedPin } from '../App';
import { CabinCamPanel, type CabinCamControlApi } from './CabinCamPanel';
import { StreamingAppsPanel } from './StreamingAppsPanel';
import { AboutPanel } from './AboutPanel';
import { FrostVisualizer } from './FrostVisualizer';
import { LuminousBeatsVisualizer } from './LuminousBeatsVisualizer';
import { PulseWaveVisualizer } from './PulseWaveVisualizer';
import { AndroidAutoNavMap } from './AndroidAutoNavMap';
import CollapsingRadioCards from './CollapsingRadioCards';
import { MediaTheatreOverlay } from './MediaTheatreOverlay';
import { DEFAULT_THEATRE_VISUAL_CONFIG, type TheatreVisualConfig } from './TheatreVisualizer3D';
import type { DetectedGesture } from '../utils/cabinVision';
import {
  RADIO_STATIONS,
  DESTINATIONS,
  DEFAULT_MAINTENANCE_ITEMS,
  QASHQAI_GLOVEBOX_SPECS,
  QASHQAI_DASHBOARD_HOTSPOTS,
  QASHQAI_ENGINE_HOTSPOTS,
  type RadioStation,
  type MaintenanceItem,
} from '../data/qashqaiData';
import type { SpeedCamera } from '../utils/speedCameras';
import { loadMediaRecords, saveMediaRecords, deleteMediaRecord } from '../utils/mediaStore';
import {
  attachAudioAnalyser,
  resumeAudioAnalyser,
  EQ_BANDS,
  setEqualizerGains,
} from '../utils/audioAnalyser';

const EQ_PRESETS: ReadonlyArray<{ id: string; label: string; gains: number[] }> = [
  { id: 'Flat', label: 'Flat', gains: [0, 0, 0, 0, 0] },
  { id: 'Bass Boost', label: 'Bass Boost', gains: [7, 4, 0, 1, 2] },
  { id: 'Urban', label: 'Urban', gains: [6, 3, -1, 3, 5] },
  { id: 'Vocal', label: 'Vocal', gains: [-2, 1, 5, 4, 1] },
  { id: 'Treble', label: 'Treble', gains: [0, 0, 2, 5, 7] },
];

export type TabKey = 'overview' | 'carInfo' | 'navigation' | 'media' | 'interior' | 'engine' | 'camera' | 'about';
export type MediaMode = 'radio' | 'ytmusic' | 'spotify' | 'youtube' | 'music' | 'videos';

interface MenuStripProps {
  activeTab: TabKey;
  onSelectTab: (tab: TabKey) => void;
  hotspotState: CarHotspotState;
  onToggleHotspot: (key: keyof CarHotspotState) => void;
  isCollapsed: boolean;
  onToggleCollapse: () => void;
  volume: number;
  onChangeVolume: (vol: number) => void;
  onRadioLiveChange: (live: boolean) => void;
  onMediaStateChange: (label: string, playing: boolean) => void;
  onRegisterMiniPlayToggle: (fn: () => void) => void;
  onRegisterJumpToCoords: (fn: (coords: string) => void) => void;
  onRegisterPlayStation?: (fn: (stationId: string) => void) => void;
  onRegisterNavigateTo?: (fn: (query: string, label?: string) => void) => void;
  onRegisterSkipMedia?: (fn: (dir: 1 | -1) => string) => void;
  onRegisterOpenMediaMode?: (fn: (mode: MediaMode) => void) => void;
  gpsCoords: string | null;
  isOverSpeed: boolean;
  nearestCamera: { camera: SpeedCamera; meters: number } | null;
  speedLimit: number;
  parkedPin: ParkedPin | null;
  onSaveParkedPin: () => void;
  layoutMode?: LayoutMode;
  gear: 'P' | 'R' | 'N' | 'D';
  speedMph: number;
  cabinCamActive: boolean;
  interiorBgUrl?: string;
  onSelectInteriorBg?: (url: string) => void;
  activeDashHotspotId?: string;
  onSelectDashHotspot?: (id: string) => void;
  activeEngineHotspotId?: string;
  onSelectEngineHotspot?: (id: string) => void;
  onCabinCamActiveChange: (active: boolean) => void;
  onCabinGesture: (gesture: DetectedGesture) => void;
  onAutoNightDim: (dim: boolean) => void;
  onFatigueAlert: () => void;
  onRegisterCabinCamControl?: (api: CabinCamControlApi) => void;
  theme?: DashboardTheme;
  onToggleTheme?: () => void;
  isNavFullscreen?: boolean;
  onToggleNavFullscreen?: () => void;
  theatreMode?: boolean;
  onToggleTheatreMode?: () => void;
  theatreVisualConfig?: TheatreVisualConfig;
  onChangeTheatreVisualConfig?: (next: TheatreVisualConfig) => void;
  onResetTheatreCamera?: () => void;
  onMediaModeChange?: (mode: MediaMode) => void;
}

type ActiveAudioSource = 'none' | 'radio' | 'local-music';
type RadioStatus = 'idle' | 'loading' | 'playing' | 'error';

interface LocalMediaItem {
  id: string;
  name: string;
  url: string;
  sizeLabel: string;
}

const formatFileSize = (bytes: number) => {
  if (bytes < 1024 * 1024) return `${Math.max(1, Math.round(bytes / 1024))} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
};

const stripExtension = (filename: string) => filename.replace(/\.[^/.]+$/, '');

export const MenuStrip: React.FC<MenuStripProps> = ({
  activeTab,
  onSelectTab,
  onToggleCollapse,
  volume,
  onChangeVolume,
  onRadioLiveChange,
  onMediaStateChange,
  onRegisterMiniPlayToggle,
  onRegisterJumpToCoords,
  onRegisterPlayStation,
  onRegisterNavigateTo,
  onRegisterSkipMedia,
  onRegisterOpenMediaMode,
  gpsCoords,
  isOverSpeed,
  nearestCamera,
  speedLimit,
  parkedPin,
  onSaveParkedPin,
  layoutMode = 'horizontal-tablet',
  gear,
  speedMph,
  cabinCamActive,
  interiorBgUrl,
  onSelectInteriorBg,
  activeDashHotspotId,
  onSelectDashHotspot,
  activeEngineHotspotId,
  onSelectEngineHotspot,
  onCabinCamActiveChange,
  onCabinGesture,
  onAutoNightDim,
  onFatigueAlert,
  onRegisterCabinCamControl,
  theme = 'classic',
  onToggleTheme,
  isNavFullscreen = false,
  onToggleNavFullscreen,
  theatreMode = false,
  onToggleTheatreMode,
  theatreVisualConfig = DEFAULT_THEATRE_VISUAL_CONFIG,
  onChangeTheatreVisualConfig,
  onResetTheatreCamera,
  onMediaModeChange,
}) => {
  const isCompact = layoutMode !== 'horizontal-tablet';
  const [mediaMode, setMediaMode] = useState<MediaMode>('radio');
  useEffect(() => {
    onMediaModeChange?.(mediaMode);
  }, [mediaMode, onMediaModeChange]);
  const [showFrostVisualizer, setShowFrostVisualizer] = useState<boolean>(() => {
    try {
      return localStorage.getItem('qashqai_show_frost_visualizer') !== 'false';
    } catch {
      return true;
    }
  });
  const [visualizerStyle, setVisualizerStyle] = useState<'pulse-wave' | 'frost' | 'compact'>(() => {
    try {
      const saved = localStorage.getItem('qashqai_visualizer_style');
      if (saved === 'frost' || saved === 'compact') return saved;
      return 'pulse-wave';
    } catch {
      return 'pulse-wave';
    }
  });
  const [likedStationIds, setLikedStationIds] = useState<string[]>(() => {
    try {
      const raw = localStorage.getItem('qashqai_liked_stations');
      const parsed = raw ? (JSON.parse(raw) as unknown) : null;
      return Array.isArray(parsed) ? parsed.filter((x): x is string => typeof x === 'string') : [];
    } catch {
      return [];
    }
  });
  const toggleFrostVisualizer = useCallback(() => {
    setShowFrostVisualizer((prev) => {
      const next = !prev;
      try {
        localStorage.setItem('qashqai_show_frost_visualizer', next ? 'true' : 'false');
      } catch {
        // Ignore storage errors
      }
      return next;
    });
  }, []);
  const selectVisualizerStyle = useCallback((next: 'pulse-wave' | 'frost' | 'compact') => {
    setVisualizerStyle(next);
    try {
      localStorage.setItem('qashqai_visualizer_style', next);
    } catch {
      // Ignore storage errors
    }
  }, []);
  const toggleFavoriteStation = useCallback((stationId: string) => {
    setLikedStationIds((prev) => {
      const next = prev.includes(stationId)
        ? prev.filter((id) => id !== stationId)
        : [...prev, stationId];
      try {
        localStorage.setItem('qashqai_liked_stations', JSON.stringify(next));
      } catch {
        // Ignore storage errors
      }
      return next;
    });
  }, []);
  const [timeStr, setTimeStr] = useState('');
  const [activeDest, setActiveDest] = useState(0);
  const [searchQuery, setSearchQuery] = useState('');
  const [mapQuery, setMapQuery] = useState(DESTINATIONS[0].query);
  const [mapLabel, setMapLabel] = useState(DESTINATIONS[0].name);
  const [mapStyle, setMapStyle] = useState<'dark' | 'satellite'>('dark');
  const [mapFullscreen, setMapFullscreen] = useState(false);
  const [carInfoPage, setCarInfoPage] = useState<0 | 1 | 2>(0);
  const [activeMapPanel, setActiveMapPanel] = useState<'search' | 'route' | 'layers' | 'hud' | null>(null);
  const toggleMapPanel = (panel: 'search' | 'route' | 'layers' | 'hud') =>
    setActiveMapPanel((cur) => (cur === panel ? null : panel));

  // Radio state
  const [activeStation, setActiveStation] = useState<RadioStation>(RADIO_STATIONS[0]);
  const audioRef = useRef<HTMLAudioElement | null>(null);
  const hlsRef = useRef<Hls | null>(null);
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const musicInputRef = useRef<HTMLInputElement | null>(null);
  const videoInputRef = useRef<HTMLInputElement | null>(null);
  const streamIdxRef = useRef(0);
  const activeStationRef = useRef<RadioStation>(RADIO_STATIONS[0]);
  const activeSourceRef = useRef<ActiveAudioSource>('none');
  const createdUrlsRef = useRef<string[]>([]);

  const [activeAudioSource, setActiveAudioSource] = useState<ActiveAudioSource>('none');
  const [radioStatus, setRadioStatus] = useState<RadioStatus>('idle');
  const [liveTrack, setLiveTrack] = useState<{ stationId: string; text: string } | null>(null);

  // 5-Band Web Audio Equaliser state
  const [showEqualizer, setShowEqualizer] = useState(false);
  const [eqPreset, setEqPreset] = useState<string>(() => {
    try {
      return localStorage.getItem('qashqai-eq-preset') || 'Flat';
    } catch {
      return 'Flat';
    }
  });
  const [eqGains, setEqGains] = useState<number[]>(() => {
    try {
      const raw = localStorage.getItem('qashqai-eq-gains');
      if (raw) {
        const parsed = JSON.parse(raw) as unknown;
        if (Array.isArray(parsed) && parsed.length === EQ_BANDS.length) {
          return parsed.map((v) => Math.max(-12, Math.min(12, Number(v) || 0)));
        }
      }
    } catch {
      // Ignore storage errors
    }
    return [0, 0, 0, 0, 0];
  });

  useEffect(() => {
    setEqualizerGains(eqGains);
    try {
      localStorage.setItem('qashqai-eq-preset', eqPreset);
      localStorage.setItem('qashqai-eq-gains', JSON.stringify(eqGains));
    } catch {
      // Ignore storage errors
    }
  }, [eqGains, eqPreset]);

  // Local Music & Video state (persisted via IndexedDB)
  const [localTracks, setLocalTracks] = useState<LocalMediaItem[]>([]);
  const [localTrackIndex, setLocalTrackIndex] = useState(0);
  const [localPlaying, setLocalPlaying] = useState(false);
  const [audioCurrentTime, setAudioCurrentTime] = useState(0);
  const [audioDuration, setAudioDuration] = useState(0);

  const [localVideos, setLocalVideos] = useState<LocalMediaItem[]>([]);
  const [localVideoIndex, setLocalVideoIndex] = useState(0);
  const [videoFullscreen, setVideoFullscreen] = useState(false);

  // Qashqai Maintenance Log (persisted in localStorage)
  const [maintenance, setMaintenance] = useState<MaintenanceItem[]>(() => {
    try {
      const raw = localStorage.getItem('qashqai_maintenance_log');
      return raw ? (JSON.parse(raw) as MaintenanceItem[]) : DEFAULT_MAINTENANCE_ITEMS;
    } catch {
      return DEFAULT_MAINTENANCE_ITEMS;
    }
  });

  // OBD-II Bluetooth / Live Telemetry State
  const [obdStatus, setObdStatus] = useState<'disconnected' | 'connecting' | 'connected' | 'demo'>(
    'demo'
  );
  const [obdData, setObdData] = useState({
    rpm: 820,
    coolantC: 89,
    boostBar: 0.2,
    batteryV: 14.1,
    dpfSootPct: 34,
  });

  useEffect(() => {
    activeStationRef.current = activeStation;
  }, [activeStation]);

  // Fetch live artist & track (or live on-air show) metadata for all stations
  useEffect(() => {
    const stationId = activeStation.id;
    const serviceId = activeStation.bbcServiceId;
    const planetCode = activeStation.planetRadioCode;
    const icyUrl = activeStation.icyMetaUrl;
    let cancelled = false;

    const fetchNowPlaying = async () => {
      try {
        if (serviceId) {
          const res = await fetch(
            `/api/bbc-rms/v2/services/${serviceId}/segments/latest?limit=1`
          );
          if (res.ok && !cancelled) {
            const json = (await res.json()) as {
              data?: Array<{
                titles?: { primary?: string | null; secondary?: string | null };
              }>;
            };
            const titles = json.data?.[0]?.titles;
            if (titles?.primary) {
              setLiveTrack({
                stationId,
                text: titles.secondary ? `${titles.primary} — ${titles.secondary}` : titles.primary,
              });
              return;
            }
          }
          // Fallback to live on-air show when no music segment is tagged (e.g. DJ mix shows)
          const showRes = await fetch(`/api/bbc-rms/v2/broadcasts/poll/${serviceId}`);
          if (showRes.ok && !cancelled) {
            const showJson = (await showRes.json()) as {
              data?: Array<{
                titles?: { primary?: string | null; secondary?: string | null };
              }>;
            };
            const titles = showJson.data?.[0]?.titles;
            if (titles?.primary) {
              setLiveTrack({
                stationId,
                text: titles.secondary ? `${titles.primary} — ${titles.secondary}` : titles.primary,
              });
              return;
            }
          }
        } else if (planetCode) {
          const res = await fetch('/api/planet-radio/api9.2/stations_nowplaying/uk');
          if (res.ok && !cancelled) {
            const list = (await res.json()) as Array<{
              stationCode?: string;
              stationNowPlaying?: {
                nowPlayingArtist?: string | null;
                nowPlayingTrack?: string | null;
              };
            }>;
            const entry = list.find((item) => item.stationCode === planetCode)?.stationNowPlaying;
            const artist = entry?.nowPlayingArtist?.trim();
            const track = entry?.nowPlayingTrack?.trim();
            if (artist || track) {
              setLiveTrack({
                stationId,
                text: artist && track ? `${artist} — ${track}` : artist || track || '',
              });
              return;
            }
          }
        } else if (icyUrl) {
          const res = await fetch(`/api/radio-icy?url=${encodeURIComponent(icyUrl)}`);
          if (res.ok && !cancelled) {
            const json = (await res.json()) as { title?: string | null };
            if (json.title) {
              setLiveTrack({
                stationId,
                text: json.title,
              });
              return;
            }
          }
        }
      } catch {
        // Keep subtitle fallback on network/CORS error
      }
    };

    void fetchNowPlaying();
    const id = setInterval(fetchNowPlaying, 15000);
    return () => {
      cancelled = true;
      clearInterval(id);
    };
  }, [
    activeStation.id,
    activeStation.bbcServiceId,
    activeStation.planetRadioCode,
    activeStation.icyMetaUrl,
  ]);

  const activeLiveTrack = liveTrack?.stationId === activeStation.id ? liveTrack.text : null;

  useEffect(() => {
    activeSourceRef.current = activeAudioSource;
    const isRadioPlaying = activeAudioSource === 'radio' && radioStatus === 'playing';
    onRadioLiveChange(isRadioPlaying);
    const stationTrack = activeLiveTrack || activeStation.subtitle;
    if (activeAudioSource === 'radio') {
      onMediaStateChange(
        `${activeStation.name} • ${stationTrack}`,
        isRadioPlaying || radioStatus === 'loading'
      );
    } else if (activeAudioSource === 'local-music' && localTracks[localTrackIndex]) {
      onMediaStateChange(localTracks[localTrackIndex].name, localPlaying);
    } else {
      onMediaStateChange(`${activeStation.name} • ${stationTrack}`, false);
    }
  }, [
    activeAudioSource,
    radioStatus,
    activeStation.name,
    activeStation.subtitle,
    activeLiveTrack,
    localPlaying,
    localTracks,
    localTrackIndex,
    onRadioLiveChange,
    onMediaStateChange,
  ]);

  // Subtle realistic telemetry pulse in demo mode
  useEffect(() => {
    if (obdStatus !== 'demo') return;
    const id = setInterval(() => {
      setObdData((prev) => ({
        rpm: 780 + Math.round(Math.random() * 80),
        coolantC: 89 + (Math.random() > 0.7 ? 1 : 0),
        boostBar: Number((0.15 + Math.random() * 0.15).toFixed(2)),
        batteryV: Number((14.0 + Math.random() * 0.2).toFixed(1)),
        dpfSootPct: prev.dpfSootPct,
      }));
    }, 2500);
    return () => clearInterval(id);
  }, [obdStatus]);

  // Load persisted local music & videos from IndexedDB on startup
  useEffect(() => {
    let mounted = true;
    loadMediaRecords().then((records) => {
      if (!mounted || records.length === 0) return;
      const music: LocalMediaItem[] = [];
      const videos: LocalMediaItem[] = [];
      records.forEach((rec) => {
        const url = URL.createObjectURL(rec.blob);
        createdUrlsRef.current.push(url);
        const item = { id: rec.id, name: rec.name, url, sizeLabel: rec.sizeLabel };
        if (rec.kind === 'music') music.push(item);
        else videos.push(item);
      });
      if (music.length > 0) setLocalTracks(music);
      if (videos.length > 0) setLocalVideos(videos);
    });
    return () => {
      mounted = false;
    };
  }, []);

  useEffect(() => {
    const updateTime = () => {
      const now = new Date();
      setTimeStr(now.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }));
    };
    updateTime();
    const id = setInterval(updateTime, 10000);
    return () => clearInterval(id);
  }, []);

  useEffect(() => {
    const v = Math.min(1, Math.max(0, volume / 100));
    if (audioRef.current) audioRef.current.volume = v;
    if (videoRef.current) videoRef.current.volume = v;
  }, [volume]);

  useEffect(() => {
    const urls = createdUrlsRef.current;
    const audio = audioRef.current;
    return () => {
      if (audio) {
        audio.pause();
        audio.src = '';
      }
      urls.forEach((u) => URL.revokeObjectURL(u));
    };
  }, []);

  const streamFallbackRef = useRef<(() => void) | null>(null);
  const streamTimeoutRef = useRef<number | null>(null);
  const workingStreamCacheRef = useRef<
    Map<string, { idx: number; mode: 'cors' | 'proxy' | 'nocors' }>
  >(new Map());

  const clearStreamTimer = useCallback(() => {
    if (streamTimeoutRef.current !== null) {
      window.clearTimeout(streamTimeoutRef.current);
      streamTimeoutRef.current = null;
    }
  }, []);

  const stopAudio = useCallback(() => {
    clearStreamTimer();
    streamFallbackRef.current = null;
    if (hlsRef.current) {
      hlsRef.current.destroy();
      hlsRef.current = null;
    }
    const audio = audioRef.current;
    if (audio) {
      audio.pause();
      audio.removeAttribute('src');
      audio.load();
    }
    setActiveAudioSource('none');
    setRadioStatus('idle');
    setLocalPlaying(false);
  }, [clearStreamTimer]);

  const startStationStreamAt = useCallback(
    (station: RadioStation, initialIdx: number) => {
      const hasLocalProxy =
        typeof window !== 'undefined' &&
        (window.location.hostname === 'localhost' ||
          window.location.hostname === '127.0.0.1' ||
          /^192\.168\./.test(window.location.hostname));

      const defaultModeForUrl = (rawUrl: string): 'cors' | 'proxy' | 'nocors' => {
        if (rawUrl.includes('.m3u8')) return 'cors';
        return hasLocalProxy ? 'proxy' : 'nocors';
      };

      const tryStream = (idx: number, mode: 'cors' | 'proxy' | 'nocors') => {
        const audio = audioRef.current;
        if (!audio) return;
        clearStreamTimer();
        if (hlsRef.current) {
          hlsRef.current.destroy();
          hlsRef.current = null;
        }
        streamIdxRef.current = idx;
        const rawUrl = station.streams[idx];
        const url =
          mode === 'proxy'
            ? `/api/radio-audio?url=${encodeURIComponent(rawUrl)}`
            : rawUrl;
        audio.muted = false;
        audio.volume = volume / 100;
        if (mode !== 'nocors') {
          audio.crossOrigin = 'anonymous';
        } else {
          audio.removeAttribute('crossorigin');
          audio.crossOrigin = null;
        }
        attachAudioAnalyser(audio);
        resumeAudioAnalyser();

        let settled = false;
        const fallbackOrError = () => {
          if (settled || activeSourceRef.current !== 'radio') return;
          settled = true;
          clearStreamTimer();
          if (mode === 'proxy' && !rawUrl.includes('.m3u8')) {
            tryStream(idx, 'nocors');
            return;
          }
          if (mode === 'cors' && !rawUrl.includes('.m3u8')) {
            tryStream(idx, hasLocalProxy ? 'proxy' : 'nocors');
            return;
          }
          if (idx + 1 < station.streams.length) {
            const nextUrl = station.streams[idx + 1];
            tryStream(idx + 1, defaultModeForUrl(nextUrl));
          } else {
            setRadioStatus('error');
          }
        };

        streamFallbackRef.current = () => {
          workingStreamCacheRef.current.delete(station.id);
          fallbackOrError();
        };

        // Fast 3.2s failover if a stream stalls before playing
        streamTimeoutRef.current = window.setTimeout(() => {
          if (!settled && activeSourceRef.current === 'radio' && audio.paused) {
            fallbackOrError();
          }
        }, 3200);

        if (
          rawUrl.includes('.m3u8') &&
          !audio.canPlayType('application/vnd.apple.mpegurl') &&
          Hls.isSupported()
        ) {
          const hls = new Hls({
            enableWorker: true,
            lowLatencyMode: true,
            maxBufferLength: 6,
            maxMaxBufferLength: 12,
            backBufferLength: 0,
          });
          hlsRef.current = hls;
          hls.loadSource(rawUrl);
          hls.attachMedia(audio);
          hls.on(Hls.Events.MANIFEST_PARSED, () => {
            audio.play().then(() => {
              workingStreamCacheRef.current.set(station.id, { idx, mode });
            }).catch(fallbackOrError);
          });
          hls.on(Hls.Events.ERROR, (_evt, data) => {
            if (data.fatal) {
              hls.destroy();
              if (hlsRef.current === hls) hlsRef.current = null;
              fallbackOrError();
            }
          });
          return;
        }

        audio.src = url;
        audio
          .play()
          .then(() => {
            workingStreamCacheRef.current.set(station.id, { idx, mode });
          })
          .catch(fallbackOrError);
      };

      const cached = initialIdx === 0 ? workingStreamCacheRef.current.get(station.id) : undefined;
      if (cached && cached.idx < station.streams.length) {
        tryStream(cached.idx, cached.mode);
      } else {
        const firstUrl = station.streams[initialIdx] ?? '';
        tryStream(initialIdx, defaultModeForUrl(firstUrl));
      }
    },
    [volume, clearStreamTimer]
  );

  const handleToggleStation = useCallback(
    (station: RadioStation) => {
      const isSameStationActive =
        activeStation.id === station.id &&
        activeAudioSource === 'radio' &&
        (radioStatus === 'playing' || radioStatus === 'loading');

      if (isSameStationActive) {
        stopAudio();
        return;
      }
      if (videoRef.current) videoRef.current.pause();
      setLocalPlaying(false);
      setActiveStation(station);
      activeStationRef.current = station;
      setActiveAudioSource('radio');
      activeSourceRef.current = 'radio';
      setRadioStatus('loading');
      startStationStreamAt(station, 0);
    },
    [activeStation.id, activeAudioSource, radioStatus, stopAudio, startStationStreamAt]
  );

  const playLocalTrack = useCallback(
    (index: number, tracksList: LocalMediaItem[] = localTracks) => {
      const track = tracksList[index];
      const audio = audioRef.current;
      if (!track || !audio) return;
      if (videoRef.current) videoRef.current.pause();
      setRadioStatus('idle');
      setActiveAudioSource('local-music');
      activeSourceRef.current = 'local-music';
      setLocalTrackIndex(index);
      setAudioCurrentTime(0);
      setAudioDuration(0);
      audio.src = track.url;
      audio.volume = volume / 100;
      attachAudioAnalyser(audio);
      resumeAudioAnalyser();
      audio.play().catch(() => setLocalPlaying(false));
    },
    [localTracks, volume]
  );

  const handleToggleLocalMusic = useCallback(() => {
    const audio = audioRef.current;
    if (!audio || localTracks.length === 0) return;
    if (activeAudioSource !== 'local-music') {
      playLocalTrack(localTrackIndex);
      return;
    }
    if (audio.paused) {
      if (videoRef.current) videoRef.current.pause();
      audio.play().catch(() => setLocalPlaying(false));
    } else {
      audio.pause();
    }
  }, [audioRef, localTracks.length, activeAudioSource, localTrackIndex, playLocalTrack]);

  // Register bottom dock mini-player toggle & parked-pin map jump
  const handleToggleActiveAudio = useCallback(() => {
    if (activeAudioSource === 'local-music' && localTracks.length > 0) {
      handleToggleLocalMusic();
    } else {
      handleToggleStation(activeStation);
    }
  }, [activeAudioSource, localTracks.length, handleToggleLocalMusic, handleToggleStation, activeStation]);

  const handleSkipMedia = useCallback(
    (dir: 1 | -1): string => {
      if (activeAudioSource === 'local-music' && localTracks.length > 0) {
        const nextIdx = (localTrackIndex + dir + localTracks.length) % localTracks.length;
        playLocalTrack(nextIdx);
        return localTracks[nextIdx]?.name ?? 'Next Track';
      }
      const currIdx = RADIO_STATIONS.findIndex((s) => s.id === activeStation.id);
      const nextStation =
        RADIO_STATIONS[(currIdx + dir + RADIO_STATIONS.length) % RADIO_STATIONS.length];
      handleToggleStation(nextStation);
      return nextStation.name;
    },
    [activeAudioSource, localTracks, localTrackIndex, playLocalTrack, activeStation, handleToggleStation]
  );

  useEffect(() => {
    onRegisterMiniPlayToggle(() => {
      handleToggleActiveAudio();
    });
  }, [onRegisterMiniPlayToggle, handleToggleActiveAudio]);

  useEffect(() => {
    onRegisterJumpToCoords((coords: string) => {
      setMapQuery(coords);
      setMapLabel('Parked Qashqai');
    });
  }, [onRegisterJumpToCoords]);

  useEffect(() => {
    if (!onRegisterNavigateTo) return;
    onRegisterNavigateTo((query: string, label?: string) => {
      setMapQuery(query);
      setMapLabel(label || query);
    });
  }, [onRegisterNavigateTo]);

  useEffect(() => {
    if (!onRegisterPlayStation) return;
    onRegisterPlayStation((stationId: string) => {
      const found = RADIO_STATIONS.find((s) => s.id === stationId) ?? RADIO_STATIONS[0];
      if (found) {
        handleToggleStation(found);
      }
    });
  }, [onRegisterPlayStation, handleToggleStation]);

  useEffect(() => {
    if (!onRegisterSkipMedia) return;
    onRegisterSkipMedia(handleSkipMedia);
  }, [onRegisterSkipMedia, handleSkipMedia]);

  useEffect(() => {
    if (!onRegisterOpenMediaMode) return;
    onRegisterOpenMediaMode((mode: MediaMode) => {
      setMediaMode(mode);
    });
  }, [onRegisterOpenMediaMode]);

  const handleConnectObd = async () => {
    const navBt = (navigator as unknown as { bluetooth?: { requestDevice: (opts: unknown) => Promise<unknown> } }).bluetooth;
    if (!navBt) {
      setObdStatus('demo');
      return;
    }
    try {
      setObdStatus('connecting');
      await navBt.requestDevice({
        acceptAllDevices: true,
        optionalServices: ['0000fff0-0000-1000-8000-00805f9b34fb'],
      });
      setObdStatus('connected');
    } catch {
      setObdStatus('demo');
    }
  };

  const handleMarkMaintenanceDone = (id: string) => {
    const today = new Date().toLocaleDateString('en-GB', {
      day: 'numeric',
      month: 'short',
      year: 'numeric',
    });
    const updated: MaintenanceItem[] = maintenance.map((m) =>
      m.id === id ? { ...m, status: 'ok', dueLabel: `Done ${today}` } : m
    );
    setMaintenance(updated);
    try {
      localStorage.setItem('qashqai_maintenance_log', JSON.stringify(updated));
    } catch {
      // Ignore
    }
  };

  const handleNextTrack = () => {
    if (localTracks.length === 0) return;
    playLocalTrack((localTrackIndex + 1) % localTracks.length);
  };

  const handlePrevTrack = () => {
    if (localTracks.length === 0) return;
    playLocalTrack((localTrackIndex - 1 + localTracks.length) % localTracks.length);
  };

  const handleAddMusicFiles = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = Array.from(e.target.files || []);
    if (files.length === 0) return;
    const nowTs = Date.now();
    const records = files.map((file, i) => ({
      id: `music-${file.name}-${file.size}-${nowTs}-${i}`,
      kind: 'music' as const,
      name: stripExtension(file.name),
      sizeLabel: formatFileSize(file.size),
      blob: file,
      addedAt: nowTs + i,
    }));
    const newItems: LocalMediaItem[] = records.map((r) => {
      const url = URL.createObjectURL(r.blob);
      createdUrlsRef.current.push(url);
      return { id: r.id, name: r.name, url, sizeLabel: r.sizeLabel };
    });
    const updated = [...localTracks, ...newItems];
    setLocalTracks(updated);
    setMediaMode('music');
    await saveMediaRecords(records);
    if (activeAudioSource !== 'local-music') {
      playLocalTrack(localTracks.length, updated);
    }
    e.target.value = '';
  };

  const handleRemoveMusicTrack = async (id: string, idx: number) => {
    const target = localTracks[idx];
    if (target) URL.revokeObjectURL(target.url);
    const updated = localTracks.filter((t) => t.id !== id);
    setLocalTracks(updated);
    await deleteMediaRecord(id);
    if (updated.length === 0) {
      if (activeAudioSource === 'local-music') stopAudio();
      setLocalTrackIndex(0);
    } else if (idx === localTrackIndex) {
      const nextIdx = Math.min(idx, updated.length - 1);
      setLocalTrackIndex(nextIdx);
      if (activeAudioSource === 'local-music') playLocalTrack(nextIdx, updated);
    } else if (idx < localTrackIndex) {
      setLocalTrackIndex((prev) => Math.max(0, prev - 1));
    }
  };

  const handleAddVideoFiles = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = Array.from(e.target.files || []);
    if (files.length === 0) return;
    const nowTs = Date.now();
    const records = files.map((file, i) => ({
      id: `video-${file.name}-${file.size}-${nowTs}-${i}`,
      kind: 'video' as const,
      name: stripExtension(file.name),
      sizeLabel: formatFileSize(file.size),
      blob: file,
      addedAt: nowTs + i,
    }));
    const newItems: LocalMediaItem[] = records.map((r) => {
      const url = URL.createObjectURL(r.blob);
      createdUrlsRef.current.push(url);
      return { id: r.id, name: r.name, url, sizeLabel: r.sizeLabel };
    });
    const startIdx = localVideos.length;
    setLocalVideos((prev) => [...prev, ...newItems]);
    setLocalVideoIndex(startIdx);
    setMediaMode('videos');
    await saveMediaRecords(records);
    e.target.value = '';
  };

  const handleRemoveVideo = async (id: string, idx: number) => {
    const target = localVideos[idx];
    if (target) URL.revokeObjectURL(target.url);
    const updated = localVideos.filter((v) => v.id !== id);
    setLocalVideos(updated);
    await deleteMediaRecord(id);
    if (updated.length === 0) {
      setLocalVideoIndex(0);
      setVideoFullscreen(false);
    } else if (idx <= localVideoIndex) {
      setLocalVideoIndex(
        Math.max(0, Math.min(localVideoIndex - (idx < localVideoIndex ? 1 : 0), updated.length - 1))
      );
    }
  };

  const formatTime = (sec: number) => {
    if (!isFinite(sec) || sec < 0) return '0:00';
    const whole = Math.floor(sec);
    const m = Math.floor(whole / 60);
    const s = whole % 60;
    return `${m}:${s < 10 ? '0' : ''}${s}`;
  };

  const currentLocalTrack = localTracks[localTrackIndex];
  const currentLocalVideo = localVideos[localVideoIndex];

  const filteredDests = DESTINATIONS.filter(
    (d) =>
      d.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
      d.address.toLowerCase().includes(searchQuery.toLowerCase())
  );

  const motExpiry = new Date('2026-10-18T23:59:59');
  const now = new Date();
  const daysUntilMot = Math.ceil((motExpiry.getTime() - now.getTime()) / (1000 * 60 * 60 * 24));
  const motExpired = daysUntilMot < 0;
  const motSoon = !motExpired && daysUntilMot <= 30;

  return (
    <aside className="flex h-full w-full flex-col gap-3 text-zinc-100">
      {/* Full Expanded Menu (parent section handles minimize-to-bottom-dock animation) */}
      <div className={`flex h-full w-full flex-col ${isCompact ? 'gap-1.5' : 'gap-2.5'}`}>
        {/* Top Status Bar removed: both Classic and Obsidian Luxe now use the thin full-width top status bar */}
        <div className="hidden">
          <div className="flex items-center gap-2 min-w-0">
            <span className="flex items-center gap-1 text-xs font-semibold text-emerald-400 shrink-0">
              <Fuel className="h-3.5 w-3.5" />
              76%
            </span>
            <span className="hidden lg:inline text-xs font-semibold tracking-wide text-white truncate">
              NISSAN QASHQAI
            </span>
            <span className="hidden sm:inline whitespace-nowrap shrink-0 rounded bg-[#facc15] px-1.5 py-0.5 text-[10px] font-black tracking-wider text-zinc-950">
              WG62 HJC
            </span>
          </div>

          <div className="flex items-center gap-1 rounded-xl border border-white/10 bg-white/[0.04] p-0.5">
            {(
              [
                { key: 'overview', label: isCompact ? 'Car' : 'Overview' },
                { key: 'carInfo', label: isCompact ? 'Info' : 'Car Info' },
                { key: 'navigation', label: isCompact ? 'Nav' : 'Navigation' },
                { key: 'media', label: 'Media' },
                { key: 'interior', label: 'Interior' },
                { key: 'engine', label: 'Engine' },
                { key: 'camera', label: isCompact ? 'Cam' : 'Cabin Cam' },
              ] as { key: TabKey; label: string }[]
            ).map((tab) => {
              const active = activeTab === tab.key;
              return (
                <button
                  key={tab.key}
                  onClick={() => onSelectTab(tab.key)}
                  className={`relative whitespace-nowrap rounded-lg ${isCompact ? 'px-2 py-1' : 'px-2.5 py-1'} text-[11px] font-semibold transition cursor-pointer ${
                    active
                      ? theme === 'obsidian-luxe'
                        ? 'bg-[#d4b483] text-black shadow-sm'
                        : 'bg-white text-black shadow-sm'
                      : 'text-zinc-400 hover:bg-white/10 hover:text-white'
                  }`}
                >
                  {tab.label}
                  {tab.key === 'camera' && cabinCamActive && (
                    <span className="ml-1 inline-block h-1.5 w-1.5 rounded-full bg-red-500 animate-pulse align-middle" />
                  )}
                </button>
              );
            })}
          </div>

          <div className="ml-auto flex items-center gap-1.5 text-xs text-zinc-300 shrink-0">
            <div className="flex shrink-0 items-center gap-1.5" role="group" aria-label="Speed">
              <div className="flex items-baseline gap-1 whitespace-nowrap">
                <span
                  className={`${isCompact ? 'text-xs' : 'text-sm'} font-semibold tabular-nums ${
                    isOverSpeed ? 'text-red-400' : 'text-white'
                  }`}
                >
                  {speedMph}
                </span>
                <span className="text-[9px] font-medium uppercase tracking-widest text-zinc-400">
                  mph
                </span>
              </div>
            </div>
            <Bluetooth className="hidden md:block h-3.5 w-3.5 text-sky-400" />
            <Wifi className="hidden md:block h-3.5 w-3.5 text-zinc-300" />
            <span className="hidden sm:inline text-[11px] text-zinc-400">11°C</span>
            <span className="hidden sm:inline font-medium text-white text-xs">{timeStr || '12:16'}</span>
            {onToggleTheme && (
              <button
                type="button"
                onClick={onToggleTheme}
                className={`flex h-6 items-center gap-1 rounded-lg border px-2 text-[10px] font-semibold transition cursor-pointer ${
                  theme === 'obsidian-luxe'
                    ? 'border-[#d4b483]/45 bg-[#d4b483]/15 text-[#f0d9b5] hover:bg-[#d4b483]/25'
                    : 'border-white/15 bg-white/[0.08] text-zinc-200 hover:bg-white/15 hover:text-white'
                }`}
                aria-label="Switch UI Theme"
                title={theme === 'obsidian-luxe' ? 'Switch to Classic Theme' : 'Switch to Obsidian Luxe Theme'}
              >
                <Palette className="h-3 w-3" />
                <span className="hidden sm:inline">
                  {theme === 'obsidian-luxe' ? 'Luxe' : 'Classic'}
                </span>
              </button>
            )}
            <button
              type="button"
              onClick={() => onSelectTab(activeTab === 'about' ? 'overview' : 'about')}
              className={`flex h-6 w-6 items-center justify-center rounded-lg border transition cursor-pointer ${
                activeTab === 'about'
                  ? 'border-sky-400/50 bg-sky-500/25 text-sky-200'
                  : 'border-white/10 bg-white/[0.06] text-zinc-300 hover:bg-white/15 hover:text-white'
              }`}
              aria-label="About DriveSmart by VIAN VISION"
              title="About DriveSmart (VIAN VISION)"
            >
              <Info className="h-3.5 w-3.5" />
            </button>
            <button
              type="button"
              onClick={onToggleCollapse}
              className="flex h-6 w-6 items-center justify-center rounded-lg border border-white/10 bg-white/[0.06] text-zinc-300 hover:bg-white/15 hover:text-white transition cursor-pointer"
              aria-label="Minimize menu to icons"
              title="Minimize to Icons"
            >
              <PanelRightClose className="h-3.5 w-3.5" />
            </button>
          </div>
        </div>

        {/* Tab 1: 2012 Qashqai J10 Tailored Overview, OBD-II, DPF & Service Log */}
        {activeTab === 'overview' && (
          <div className="flex flex-col gap-2.5 overflow-y-auto pr-0.5 pb-2">
            {/* OBD-II Live Telemetry & DPF Health */}
            <div className="flex flex-col gap-2.5 rounded-3xl border border-white/10 bg-black/42 p-4 backdrop-blur-xl shadow-2xl">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <Activity className="h-4 w-4 text-sky-400" />
                  <span className="text-xs font-semibold uppercase tracking-wider text-zinc-200">
                    J10 Diesel OBD-II & DPF
                  </span>
                </div>
                <button
                  type="button"
                  onClick={handleConnectObd}
                  className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-0.5 text-[10px] font-semibold transition cursor-pointer ${
                    obdStatus === 'connected'
                      ? 'border-emerald-400/40 bg-emerald-500/15 text-emerald-300'
                      : 'border-white/15 bg-white/10 text-zinc-200 hover:bg-white/20'
                  }`}
                >
                  <Bluetooth className="h-3 w-3" />
                  <span>
                    {obdStatus === 'connected'
                      ? 'ELM327 Live'
                      : obdStatus === 'connecting'
                        ? 'Pairing...'
                        : 'Pair ELM327'}
                  </span>
                </button>
              </div>

              <div className="grid grid-cols-4 gap-2">
                <div className="rounded-xl bg-white/[0.04] p-2.5">
                  <div className="text-[10px] text-zinc-500">RPM</div>
                  <div className="text-xs font-bold text-white tabular-nums">{obdData.rpm}</div>
                </div>
                <div className="rounded-xl bg-white/[0.04] p-2.5">
                  <div className="text-[10px] text-zinc-500">Coolant</div>
                  <div className="text-xs font-bold text-white tabular-nums">{obdData.coolantC}°C</div>
                </div>
                <div className="rounded-xl bg-white/[0.04] p-2.5">
                  <div className="text-[10px] text-zinc-500">12V Batt</div>
                  <div className="flex items-center gap-1 text-xs font-bold text-emerald-400 tabular-nums">
                    <BatteryCharging className="h-3 w-3" />
                    {obdData.batteryV}V
                  </div>
                </div>
                <div className="rounded-xl bg-white/[0.04] p-2.5">
                  <div className="text-[10px] text-zinc-500">DPF Soot</div>
                  <div
                    className={`text-xs font-bold tabular-nums ${
                      obdData.dpfSootPct > 65 ? 'text-amber-400' : 'text-sky-300'
                    }`}
                  >
                    {obdData.dpfSootPct}%
                  </div>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-2 text-xs">
                <div className="flex items-center justify-between rounded-xl bg-white/[0.04] px-3 py-2">
                  <span className="flex items-center gap-1.5 text-zinc-400">
                    <Gauge className="h-3.5 w-3.5" />
                    Avg MPG
                  </span>
                  <span className="font-bold text-white">54.2 mpg</span>
                </div>
                <div className="flex items-center justify-between rounded-xl bg-white/[0.04] px-3 py-2">
                  <span className="flex items-center gap-1.5 text-zinc-400">
                    <Thermometer className="h-3.5 w-3.5" />
                    Boost
                  </span>
                  <span className="font-bold text-white">{obdData.boostBar} bar</span>
                </div>
              </div>
            </div>

            {/* MOT & Parked Location */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
              <div className="flex flex-col justify-between gap-2 rounded-2xl border border-white/10 bg-black/42 p-3.5 backdrop-blur-xl">
                <div className="flex items-center justify-between">
                  <span className="flex items-center gap-1.5 text-xs font-semibold text-zinc-200">
                    {motExpired ? (
                      <AlertTriangle className="h-4 w-4 text-amber-400" />
                    ) : (
                      <ShieldCheck className="h-4 w-4 text-emerald-400" />
                    )}
                    MOT Status
                  </span>
                  <span
                    className={`rounded-full px-2 py-0.5 text-[10px] font-semibold border ${
                      motExpired
                        ? 'bg-amber-500/15 text-amber-300 border-amber-400/30'
                        : motSoon
                          ? 'bg-amber-500/15 text-amber-200 border-amber-400/30'
                          : 'bg-emerald-500/15 text-emerald-300 border-emerald-400/30'
                    }`}
                  >
                    {motExpired ? 'Expired' : motSoon ? `${daysUntilMot}d left` : 'Valid'}
                  </span>
                </div>
                <div className="text-[11px] text-zinc-400">
                  Valid until <span className="font-semibold text-white">18 Oct 2026</span>
                </div>
              </div>

              <div className="flex flex-col justify-between gap-2 rounded-2xl border border-white/10 bg-black/42 p-3.5 backdrop-blur-xl">
                <div className="flex items-center justify-between">
                  <span className="flex items-center gap-1.5 text-xs font-semibold text-zinc-200">
                    <ParkingSquare className="h-4 w-4 text-emerald-400" />
                    Parked Pin
                  </span>
                  <button
                    type="button"
                    onClick={onSaveParkedPin}
                    className="rounded-lg bg-white/10 px-2 py-0.5 text-[10px] font-semibold text-white hover:bg-white/20 transition cursor-pointer"
                  >
                    Save Now
                  </button>
                </div>
                <div className="flex items-center justify-between text-[11px] text-zinc-400">
                  <span>{parkedPin ? `Saved @ ${parkedPin.savedAt}` : 'Auto-saves in P'}</span>
                  {parkedPin && (
                    <button
                      type="button"
                      onClick={() => {
                        setMapQuery(parkedPin.coords);
                        setMapLabel('Parked Qashqai');
                        onSelectTab('navigation');
                      }}
                      className="text-sky-300 font-semibold hover:underline cursor-pointer"
                    >
                      Show on Map
                    </button>
                  )}
                </div>
              </div>
            </div>

            {/* 2012 Qashqai Service & Maintenance Log */}
            <div className="flex flex-col gap-2 rounded-3xl border border-white/10 bg-black/42 p-4 backdrop-blur-xl shadow-2xl">
              <div className="flex items-center justify-between">
                <span className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-zinc-200">
                  <Wrench className="h-3.5 w-3.5 text-zinc-300" />
                  Qashqai Service Log
                </span>
                <span className="text-[10px] text-zinc-500">Tap item to mark done</span>
              </div>
              <div className="flex flex-col gap-1.5">
                {maintenance.map((item) => (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => handleMarkMaintenanceDone(item.id)}
                    className="flex items-center justify-between gap-2 rounded-xl bg-white/[0.04] px-3 py-2 text-left hover:bg-white/10 transition cursor-pointer"
                  >
                    <div className="min-w-0">
                      <div className="truncate text-xs font-semibold text-white">{item.title}</div>
                      <div className="truncate text-[10px] text-zinc-400">{item.detail}</div>
                    </div>
                    <span
                      className={`inline-flex shrink-0 items-center gap-1 rounded-full px-2 py-0.5 text-[10px] font-semibold ${
                        item.status === 'ok'
                          ? 'bg-emerald-500/15 text-emerald-300'
                          : 'bg-amber-500/15 text-amber-300'
                      }`}
                    >
                      <CheckCircle2 className="h-3 w-3" />
                      {item.dueLabel}
                    </span>
                  </button>
                ))}
              </div>
            </div>

            {/* Glovebox Quick Reference */}
            <div className="grid grid-cols-2 sm:grid-cols-3 gap-2 rounded-2xl border border-white/10 bg-black/42 p-3 backdrop-blur-xl">
              {QASHQAI_GLOVEBOX_SPECS.map((spec) => (
                <div key={spec.label} className="rounded-xl bg-white/[0.04] px-2.5 py-2">
                  <div className="text-[10px] text-zinc-500">{spec.label}</div>
                  <div className="truncate text-[11px] font-semibold text-white">{spec.value}</div>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* Tab 2: Google Maps Navigation (3D Android Automotive Night-Nav in Classic only; original Google Maps in other themes) */}
        {activeTab === 'navigation' &&
          (theme === 'classic' ? (
            <AndroidAutoNavMap
              mapQuery={mapQuery}
              mapLabel={mapLabel}
              activeDest={activeDest}
              onSelectDest={(idx, query, label) => {
                setActiveDest(idx);
                setMapQuery(query);
                setMapLabel(label);
              }}
              onSearchSubmit={(query, label) => {
                setMapQuery(query);
                setMapLabel(label);
              }}
              onResetRoute={() => {
                setActiveDest(0);
                setMapQuery(DESTINATIONS[0].query);
                setMapLabel(DESTINATIONS[0].name);
              }}
              gpsCoords={gpsCoords}
              speedLimit={speedLimit}
              isOverSpeed={isOverSpeed}
              nearestCamera={nearestCamera}
              timeStr={timeStr}
              isCompact={isCompact}
              layoutMode={layoutMode}
              onOpenFullscreen={() => setMapFullscreen(true)}
              isFullscreen={isNavFullscreen}
              onToggleFullscreen={onToggleNavFullscreen}
              mapStyle={mapStyle}
              onToggleMapStyle={() =>
                setMapStyle((s) => (s === 'dark' ? 'satellite' : 'dark'))
              }
            />
          ) : (
            <div
              className={`map-no-blur relative flex-1 w-full overflow-hidden rounded-3xl border border-white/15 bg-zinc-950 shadow-2xl ${
                isCompact ? 'min-h-[180px]' : 'min-h-[340px]'
              }`}
            >
              <iframe
                title="Google Maps Navigation"
                src={`https://maps.google.com/maps?q=${encodeURIComponent(gpsCoords && mapLabel === 'My GPS Location' ? gpsCoords : mapQuery)}&t=${mapStyle === 'satellite' ? 'k' : ''}&z=14&ie=UTF8&iwloc=&output=embed`}
                loading="lazy"
                referrerPolicy="no-referrer-when-downgrade"
                className="h-full w-full border-0"
                style={
                  mapStyle === 'dark'
                    ? {
                        filter:
                          'invert(92%) hue-rotate(180deg) brightness(90%) contrast(96%) saturate(70%)',
                      }
                    : {
                        filter: 'brightness(88%) contrast(106%) saturate(90%)',
                      }
                }
              />

              <div className="map-no-blur pointer-events-none absolute inset-0 rounded-3xl ring-1 ring-inset ring-white/10 shadow-[inset_0_0_28px_rgba(0,0,0,0.6)]" />

              {/* Floating Top-Left: Compact Speed + Turn Pill (tap to expand details) */}
              <div className="absolute left-3 top-3 flex flex-col items-start gap-2">
                <button
                  type="button"
                  onClick={() => toggleMapPanel('hud')}
                  aria-label="Toggle route and speed camera details"
                  title="Tap for route & speed camera details"
                  className="flex h-10 items-center gap-2 rounded-full border border-white/15 bg-black/80 pl-1 pr-3 text-white backdrop-blur-md shadow-xl hover:bg-black/90 transition cursor-pointer"
                >
                  <span
                    className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-full border-[3px] border-red-500 bg-white text-[11px] font-black text-zinc-950 ${
                      isOverSpeed ? 'animate-pulse ring-2 ring-red-500/60' : ''
                    }`}
                  >
                    {speedLimit}
                  </span>
                  <span className="inline-flex items-center gap-1 text-xs font-bold text-white">
                    <ArrowUp className="h-3.5 w-3.5 text-blue-400" />
                    {DESTINATIONS[activeDest]?.distance ?? '2.1 mi'}
                  </span>
                  {nearestCamera && (
                    <span className="inline-flex items-center gap-1 border-l border-white/15 pl-2 text-[10px] font-semibold text-amber-300">
                      <Camera className="h-3 w-3 text-amber-400" />
                      {nearestCamera.meters < 1000
                        ? `${Math.round(nearestCamera.meters)}m`
                        : `${(nearestCamera.meters / 1609.34).toFixed(1)}mi`}
                    </span>
                  )}
                </button>

                {activeMapPanel === 'hud' && (
                  <div className="flex w-56 max-w-[calc(100vw-2rem)] flex-col gap-2 rounded-2xl border border-white/15 bg-black/85 p-3 backdrop-blur-xl shadow-2xl">
                    <div className="flex items-center gap-2 rounded-xl bg-blue-600/95 px-2.5 py-2 text-white">
                      <ArrowUp className="h-4 w-4 shrink-0" />
                      <div className="min-w-0">
                        <div className="text-xs font-bold leading-tight">
                          {DESTINATIONS[activeDest]?.distance ?? '2.1 mi'}
                        </div>
                        <div className="truncate text-[10px] text-blue-100">
                          Toward {mapLabel}
                        </div>
                      </div>
                    </div>
                    {nearestCamera && (
                      <div className="flex items-center gap-1.5 rounded-xl border border-amber-400/30 bg-amber-500/10 px-2.5 py-1.5 text-[11px] font-medium text-amber-200">
                        <Camera className="h-3.5 w-3.5 shrink-0 text-amber-400" />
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

              {/* Floating Top-Right: Compact Expandable Icon Controls (one panel open at a time) */}
              <div className="absolute right-3 top-3 flex flex-col items-end gap-2">
                <div className="flex items-center gap-1.5 rounded-2xl border border-white/15 bg-black/80 p-1 backdrop-blur-md shadow-xl">
                  <button
                    type="button"
                    onClick={() => toggleMapPanel('search')}
                    aria-label="Search postcode or place"
                    title="Search"
                    className={`flex h-8 w-8 items-center justify-center rounded-xl transition cursor-pointer ${
                      activeMapPanel === 'search'
                        ? 'bg-white text-black'
                        : 'text-zinc-200 hover:bg-white/15 hover:text-white'
                    }`}
                  >
                    <Search className="h-4 w-4" />
                  </button>
                  <button
                    type="button"
                    onClick={() => toggleMapPanel('route')}
                    aria-label="Destinations and route"
                    title="Destinations & Route"
                    className={`flex h-8 w-8 items-center justify-center rounded-xl transition cursor-pointer ${
                      activeMapPanel === 'route'
                        ? 'bg-white text-black'
                        : 'text-zinc-200 hover:bg-white/15 hover:text-white'
                    }`}
                  >
                    <MapPin className="h-4 w-4" />
                  </button>
                  <button
                    type="button"
                    onClick={() => toggleMapPanel('layers')}
                    aria-label="Map style and GPS"
                    title="Map Style & GPS"
                    className={`flex h-8 w-8 items-center justify-center rounded-xl transition cursor-pointer ${
                      activeMapPanel === 'layers'
                        ? 'bg-white text-black'
                        : 'text-zinc-200 hover:bg-white/15 hover:text-white'
                    }`}
                  >
                    <Layers className="h-4 w-4" />
                  </button>
                  <button
                    type="button"
                    onClick={() => setMapFullscreen(true)}
                    className="flex h-8 w-8 items-center justify-center rounded-xl text-zinc-200 hover:bg-white/15 hover:text-white transition cursor-pointer"
                    aria-label="Expand map fullscreen"
                    title="Fullscreen Map"
                  >
                    <Maximize2 className="h-4 w-4" />
                  </button>
                </div>

                {activeMapPanel === 'search' && (
                  <form
                    onSubmit={(e) => {
                      e.preventDefault();
                      const trimmed = searchQuery.trim();
                      if (!trimmed) return;
                      setMapQuery(trimmed);
                      setMapLabel(trimmed);
                      setActiveMapPanel(null);
                    }}
                    className="flex items-center gap-1 rounded-xl border border-white/15 bg-black/85 p-1.5 backdrop-blur-xl shadow-2xl"
                  >
                    <Search className="ml-1.5 h-3.5 w-3.5 shrink-0 text-zinc-400" />
                    <input
                      type="text"
                      autoFocus
                      value={searchQuery}
                      onChange={(e) => setSearchQuery(e.target.value)}
                      placeholder="Search postcode..."
                      className={`${
                        layoutMode === 'vertical-mobile' ? 'w-28' : 'w-40 sm:w-48'
                      } bg-transparent px-1 py-1 text-xs text-white placeholder-zinc-500 outline-none`}
                    />
                    <button
                      type="submit"
                      className="rounded-lg bg-white/15 px-2.5 py-1 text-[11px] font-semibold text-white hover:bg-white/25 transition cursor-pointer"
                    >
                      Go
                    </button>
                  </form>
                )}

                {activeMapPanel === 'layers' && (
                  <div className="flex items-center gap-1.5 rounded-xl border border-white/15 bg-black/85 p-1.5 backdrop-blur-xl shadow-2xl">
                    {gpsCoords && (
                      <button
                        type="button"
                        onClick={() => {
                          setMapQuery(gpsCoords);
                          setMapLabel('My GPS Location');
                          setActiveMapPanel(null);
                        }}
                        className="rounded-lg border border-sky-400/40 bg-sky-500/15 px-2.5 py-1 text-[11px] font-semibold text-sky-300 hover:bg-sky-500/25 transition cursor-pointer"
                      >
                        My GPS
                      </button>
                    )}
                    <button
                      type="button"
                      onClick={() => setMapStyle((s) => (s === 'dark' ? 'satellite' : 'dark'))}
                      className="inline-flex items-center gap-1.5 rounded-lg border border-white/15 bg-white/10 px-2.5 py-1 text-[11px] font-semibold text-zinc-100 hover:bg-white/20 transition cursor-pointer"
                      title="Switch Dark / Satellite map"
                    >
                      <Layers className="h-3.5 w-3.5" />
                      <span>{mapStyle === 'dark' ? 'Dark' : 'Satellite'}</span>
                    </button>
                  </div>
                )}

                {activeMapPanel === 'route' && (
                  <div className="flex w-64 max-w-[calc(100vw-2rem)] flex-col gap-2 rounded-2xl border border-white/15 bg-black/85 p-3 backdrop-blur-xl shadow-2xl">
                    <div className="flex items-center justify-between gap-2">
                      <div className="min-w-0">
                        <div className="truncate text-xs font-bold text-white">{mapLabel}</div>
                        <div className="text-[11px] text-zinc-400">
                          {DESTINATIONS[activeDest]?.eta ?? 'Live'} ·{' '}
                          {DESTINATIONS[activeDest]?.distance ?? 'Route'}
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
                      {filteredDests.map((dest) => {
                        const idx = DESTINATIONS.indexOf(dest);
                        const isSelected = mapQuery === dest.query;
                        return (
                          <button
                            key={dest.name}
                            type="button"
                            onClick={() => {
                              setActiveDest(idx);
                              setMapQuery(dest.query);
                              setMapLabel(dest.name);
                              setActiveMapPanel(null);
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
            </div>
          ))}

        {/* Fullscreen Dark Google Maps Overlay */}
        {mapFullscreen && (
          <div
            className={`fixed inset-0 z-50 flex flex-col p-4 backdrop-blur-md ${
              theme === 'classic' ? 'bg-[#111317]/95' : 'bg-black/95'
            }`}
          >
            <div className="mb-3 flex items-center justify-between gap-3">
              <div className="flex items-center gap-2.5 min-w-0">
                <div
                  className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-xl text-white ${
                    theme === 'classic'
                      ? 'border border-white/10 bg-[#1f2124]'
                      : 'bg-white/10'
                  }`}
                >
                  <Navigation className="h-4 w-4" />
                </div>
                <div className="min-w-0">
                  <div className="truncate text-sm font-bold text-white">{mapLabel}</div>
                  <div className="truncate text-[11px] text-zinc-400">{mapQuery}</div>
                </div>
              </div>
              <div className="flex items-center gap-2 shrink-0">
                <button
                  type="button"
                  onClick={() => setMapStyle((s) => (s === 'dark' ? 'satellite' : 'dark'))}
                  className={`inline-flex items-center gap-1.5 rounded-xl border px-3 py-1.5 text-xs font-semibold text-white transition cursor-pointer ${
                    theme === 'classic'
                      ? 'border-white/10 bg-[#1f2124] hover:bg-[#2a2d31]'
                      : 'border-white/15 bg-white/10 hover:bg-white/20'
                  }`}
                >
                  <Layers className="h-3.5 w-3.5" />
                  <span>{mapStyle === 'dark' ? 'Dark Mode' : 'Satellite'}</span>
                </button>
                <a
                  href={`https://www.google.com/maps/dir/?api=1&destination=${encodeURIComponent(mapQuery)}`}
                  target="_blank"
                  rel="noopener noreferrer"
                  className={`inline-flex items-center gap-1.5 rounded-xl px-3 py-1.5 text-xs font-bold transition ${
                    theme === 'classic'
                      ? 'bg-[#1a73e8] text-white hover:bg-[#1967d2]'
                      : 'bg-white text-black hover:bg-zinc-200'
                  }`}
                >
                  <span>Start GPS</span>
                  <ExternalLink className="h-3.5 w-3.5" />
                </a>
                <button
                  type="button"
                  onClick={() => setMapFullscreen(false)}
                  className={`inline-flex items-center gap-1.5 rounded-xl border px-3 py-1.5 text-xs font-semibold text-white transition cursor-pointer ${
                    theme === 'classic'
                      ? 'border-white/10 bg-[#1f2124] hover:bg-[#2a2d31]'
                      : 'border-white/15 bg-white/10 hover:bg-white/20'
                  }`}
                >
                  <X className="h-4 w-4" />
                  <span>Close</span>
                </button>
              </div>
            </div>
            <div className="map-no-blur relative flex-1 overflow-hidden rounded-2xl border border-white/15 bg-[#171c26] shadow-2xl">
              <iframe
                title="Google Maps Fullscreen"
                src={`https://maps.google.com/maps?q=${encodeURIComponent(mapQuery)}&t=${mapStyle === 'satellite' ? 'k' : ''}&z=14&ie=UTF8&iwloc=&output=embed`}
                referrerPolicy="no-referrer-when-downgrade"
                className="h-full w-full border-0"
                style={
                  mapStyle === 'dark'
                    ? theme === 'classic'
                      ? {
                          filter:
                            'invert(91%) hue-rotate(192deg) brightness(91%) contrast(104%) saturate(112%)',
                        }
                      : {
                          filter:
                            'invert(92%) hue-rotate(180deg) brightness(90%) contrast(96%) saturate(70%)',
                        }
                    : {
                        filter: 'brightness(90%) contrast(106%) saturate(95%)',
                      }
                }
              />
            </div>
          </div>
        )}

        {/* Persistent Audio Element & Hidden File Pickers */}
        <audio
          ref={audioRef}
          preload="none"
          onPlaying={(e) => {
            clearStreamTimer();
            attachAudioAnalyser(e.currentTarget);
            resumeAudioAnalyser();
            if (activeSourceRef.current === 'radio') setRadioStatus('playing');
            if (activeSourceRef.current === 'local-music') setLocalPlaying(true);
          }}
          onWaiting={() => {
            if (activeSourceRef.current === 'radio') setRadioStatus('loading');
          }}
          onPause={() => {
            if (activeSourceRef.current === 'local-music') setLocalPlaying(false);
          }}
          onTimeUpdate={(e) => {
            if (activeSourceRef.current === 'local-music') {
              setAudioCurrentTime(e.currentTarget.currentTime);
            }
          }}
          onLoadedMetadata={(e) => {
            if (activeSourceRef.current === 'local-music') {
              const dur = e.currentTarget.duration;
              setAudioDuration(isFinite(dur) ? dur : 0);
            }
          }}
          onEnded={() => {
            if (activeSourceRef.current === 'local-music') {
              if (localTracks.length > 1) {
                playLocalTrack((localTrackIndex + 1) % localTracks.length);
              } else {
                setLocalPlaying(false);
              }
            }
          }}
          onError={() => {
            if (activeSourceRef.current === 'radio') {
              if (streamFallbackRef.current) {
                streamFallbackRef.current();
                return;
              }
              const nextIdx = streamIdxRef.current + 1;
              if (nextIdx < activeStationRef.current.streams.length) {
                startStationStreamAt(activeStationRef.current, nextIdx);
              } else {
                setRadioStatus('error');
              }
            } else if (activeSourceRef.current === 'local-music') {
              setLocalPlaying(false);
            }
          }}
        />
        <input
          ref={musicInputRef}
          type="file"
          multiple
          accept="audio/*"
          onChange={handleAddMusicFiles}
          className="hidden"
          aria-label="Select local music files"
        />
        <input
          ref={videoInputRef}
          type="file"
          multiple
          accept="video/*"
          onChange={handleAddVideoFiles}
          className="hidden"
          aria-label="Select local video files"
        />

        {/* Tab 3: Media Hub (UK Radio • Spotify • YouTube • Persistent Local Music • Videos) */}
        {activeTab === 'media' && theatreMode && (
          <MediaTheatreOverlay
            mediaMode={mediaMode === 'spotify' ? 'spotify' : 'radio'}
            stations={RADIO_STATIONS}
            activeStation={activeStation}
            activeLiveTrack={activeLiveTrack ?? undefined}
            isPlaying={activeAudioSource === 'radio' && radioStatus === 'playing'}
            isLoading={activeAudioSource === 'radio' && radioStatus === 'loading'}
            isError={activeAudioSource === 'radio' && radioStatus === 'error'}
            theme={theme}
            isFavorite={likedStationIds.includes(activeStation.id)}
            onToggleStation={handleToggleStation}
            onToggleActivePlay={() => handleToggleStation(activeStation)}
            onPrev={() => handleSkipMedia(-1)}
            onNext={() => handleSkipMedia(1)}
            onToggleFavorite={() => toggleFavoriteStation(activeStation.id)}
            onStopRadio={() => {
              if (activeSourceRef.current !== 'none') stopAudio();
            }}
            volume={volume}
            onChangeVolume={onChangeVolume}
            visualConfig={theatreVisualConfig}
            onChangeVisualConfig={(next) => onChangeTheatreVisualConfig?.(next)}
            onResetCamera={() => onResetTheatreCamera?.()}
            onExitTheatre={() => onToggleTheatreMode?.()}
          />
        )}

        {activeTab === 'media' && !theatreMode && (
          <div className="flex flex-col gap-3 rounded-3xl border border-white/10 bg-black/42 p-3.5 sm:p-4 backdrop-blur-xl shadow-2xl">
            <div className="flex items-center justify-between gap-1 rounded-xl border border-white/10 bg-white/[0.04] p-1 overflow-x-auto [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
              {(
                [
                  { id: 'radio', label: 'Radio' },
                  { id: 'ytmusic', label: 'YT Music' },
                  { id: 'spotify', label: 'Spotify' },
                  { id: 'youtube', label: 'YouTube' },
                  { id: 'music', label: 'Music' },
                  { id: 'videos', label: 'Videos' },
                ] as const
              ).map(({ id, label }) => {
                const active = mediaMode === id;
                const renderLogo = () => {
                  if (id === 'ytmusic') {
                    return (
                      <svg viewBox="0 0 24 24" className="h-4 w-4 shrink-0" aria-hidden="true">
                        <circle cx="12" cy="12" r="10.5" fill="#FF0033" />
                        <circle cx="12" cy="12" r="6.5" fill="none" stroke="#fff" strokeWidth="1.4" />
                        <polygon points="10.5,8.8 15.8,12 10.5,15.2" fill="#fff" />
                      </svg>
                    );
                  }
                  if (id === 'spotify') {
                    return (
                      <svg viewBox="0 0 24 24" className="h-4 w-4 shrink-0" aria-hidden="true">
                        <circle cx="12" cy="12" r="10.5" fill="#1DB954" />
                        <path d="M7.2 9.8c3.2-.9 6.8-.6 9.6.9" fill="none" stroke="#000" strokeWidth="1.7" strokeLinecap="round" />
                        <path d="M8.1 12.6c2.6-.7 5.5-.4 7.8.7" fill="none" stroke="#000" strokeWidth="1.5" strokeLinecap="round" />
                        <path d="M9 15.3c2-.5 4.2-.3 6 .6" fill="none" stroke="#000" strokeWidth="1.3" strokeLinecap="round" />
                      </svg>
                    );
                  }
                  if (id === 'youtube') {
                    return (
                      <svg viewBox="0 0 24 24" className="h-4 w-4 shrink-0" aria-hidden="true">
                        <rect x="2" y="5" width="20" height="14" rx="4" fill="#FF0000" />
                        <polygon points="10,8.8 15.6,12 10,15.2" fill="#fff" />
                      </svg>
                    );
                  }
                  if (id === 'radio') return <Radio className="h-4 w-4 shrink-0" />;
                  if (id === 'music') return <Music className="h-4 w-4 shrink-0" />;
                  return <Film className="h-4 w-4 shrink-0" />;
                };

                return (
                  <button
                    key={id}
                    type="button"
                    onClick={() => setMediaMode(id)}
                    title={label}
                    aria-label={label}
                    className={`btn-shine group flex items-center justify-center rounded-lg py-1.5 px-2.5 text-[11px] font-semibold transition-all duration-300 cursor-pointer ${
                      active
                        ? id === 'spotify'
                          ? 'bg-[#1DB954]/20 text-[#1ed760] border border-[#1DB954]/40 shadow-sm'
                          : id === 'youtube'
                            ? 'bg-red-600/25 text-red-200 border border-red-500/40 shadow-sm'
                            : id === 'ytmusic'
                              ? 'bg-rose-600/25 text-rose-200 border border-rose-500/40 shadow-sm'
                              : 'bg-white text-black shadow-sm'
                        : 'text-zinc-300 hover:bg-white/10 hover:text-white border border-transparent'
                    }`}
                  >
                    {renderLogo()}
                    <span
                      className={`overflow-hidden whitespace-nowrap transition-all duration-300 ${
                        active
                          ? 'ml-1.5 max-w-[80px] opacity-100'
                          : 'max-w-0 opacity-0 group-hover:ml-1.5 group-hover:max-w-[80px] group-hover:opacity-100'
                      }`}
                    >
                      {label}
                    </span>
                  </button>
                );
              })}
              {onToggleTheatreMode && (
                <button
                  type="button"
                  onClick={onToggleTheatreMode}
                  title="Open Full-Screen Theatre Mode"
                  aria-label="Open Full-Screen Theatre Mode"
                  className="btn-shine ml-auto flex shrink-0 items-center gap-1.5 rounded-lg border border-[#d4b483]/40 bg-[#d4b483]/15 px-2.5 py-1.5 text-[11px] font-semibold text-[#f5dfb8] hover:bg-[#d4b483]/25 transition cursor-pointer"
                >
                  <Maximize2 className="h-3.5 w-3.5 text-[#d4b483]" />
                  <span>Theatre</span>
                </button>
              )}
            </div>

            {/* 1. UK Live Radio Presets (Urban, Hip-Hop & Mainstream) */}
            {mediaMode === 'radio' && (
              <div className="flex flex-col gap-2.5">
                {theme === 'classic' ? (
                  <>
                    {/* Featured One-Click Active Station (Classic Theme) */}
                    <button
                      onClick={() => handleToggleStation(activeStation)}
                      className={`btn-shine group flex w-full items-center gap-3.5 rounded-2xl border p-3 text-left transition cursor-pointer ${
                        activeAudioSource === 'radio' && (radioStatus === 'playing' || radioStatus === 'loading')
                          ? 'border-pink-500/50 bg-gradient-to-r from-pink-600/25 via-fuchsia-600/15 to-black/40 shadow-lg'
                          : 'border-white/15 bg-white/[0.05] hover:border-white/30 hover:bg-white/10'
                      }`}
                    >
                      <div
                        className={`flex h-12 w-12 shrink-0 items-center justify-center rounded-xl font-black tracking-tight text-xs text-center whitespace-pre-line shadow-md bg-gradient-to-br ${activeStation.gradient} text-white`}
                      >
                        {activeStation.shortName}
                      </div>
                      <div className="min-w-0 flex-1">
                        <div className="flex items-center gap-2">
                          <span className="truncate text-sm font-bold text-white">{activeStation.name}</span>
                          {activeAudioSource === 'radio' && radioStatus === 'playing' && (
                            <span className="inline-flex items-center gap-1 text-[10px] font-bold uppercase tracking-wider text-red-400">
                              <span className="h-1.5 w-1.5 rounded-full bg-red-500 animate-pulse" />
                              LIVE
                            </span>
                          )}
                        </div>
                        <div className="truncate text-[11px] text-zinc-300">
                          {activeAudioSource === 'radio' && radioStatus === 'loading'
                            ? 'Connecting to live stream...'
                            : activeAudioSource === 'radio' && radioStatus === 'error'
                              ? activeLiveTrack || 'Stream unavailable — tap to retry'
                              : activeLiveTrack || activeStation.subtitle}
                        </div>
                      </div>
                      {/* Apple-like equalizer visualizer */}
                      <div
                        className="flex h-10 flex-1 min-w-[120px] max-w-[300px] items-end gap-[3px] px-2"
                        aria-hidden="true"
                      >
                        {Array.from({ length: 28 }, (_, idx) => {
                          const heights = [45, 75, 58, 95, 65, 88, 50, 100, 72, 84, 52, 90, 62, 78];
                          const height = `${heights[idx % heights.length]}%`;
                          const delay = `${(idx * 65) % 420}ms`;
                          const isPlayingNow =
                            activeAudioSource === 'radio' && radioStatus === 'playing';
                          return (
                            <span
                              key={idx}
                              className={`flex-1 rounded-full transition-all duration-300 ${
                                isPlayingNow ? 'apple-eq-bar bg-white/85' : 'bg-white/25'
                              }`}
                              style={{
                                height: isPlayingNow ? height : '28%',
                                animationDelay: delay,
                              }}
                            />
                          );
                        })}
                      </div>
                      <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full shadow-md group-hover:scale-105 active:scale-95 transition bg-white text-black">
                        {activeAudioSource === 'radio' && radioStatus === 'loading' ? (
                          <Loader2 className="h-4 w-4 animate-spin" />
                        ) : activeAudioSource === 'radio' && radioStatus === 'playing' ? (
                          <Pause className="h-4 w-4 fill-current" />
                        ) : (
                          <Play className="h-4 w-4 fill-current ml-0.5" />
                        )}
                      </div>
                    </button>
                    <LuminousBeatsVisualizer
                      isPlaying={activeAudioSource === 'radio' && radioStatus === 'playing'}
                      isLoading={activeAudioSource === 'radio' && radioStatus === 'loading'}
                      stationName={activeStation.name}
                      onTogglePlay={() => handleToggleStation(activeStation)}
                    />
                  </>
                ) : showFrostVisualizer ? (
                  visualizerStyle === 'pulse-wave' ? (
                    <PulseWaveVisualizer
                      isPlaying={activeAudioSource === 'radio' && radioStatus === 'playing'}
                      isLoading={activeAudioSource === 'radio' && radioStatus === 'loading'}
                      theme={theme}
                      stationName={activeStation.name}
                      trackTitle={activeLiveTrack || activeStation.subtitle}
                      onTogglePlay={() => handleToggleStation(activeStation)}
                      onPrev={() => handleSkipMedia(-1)}
                      onNext={() => handleSkipMedia(1)}
                      isFavorite={likedStationIds.includes(activeStation.id)}
                      onToggleFavorite={() => toggleFavoriteStation(activeStation.id)}
                      onHide={toggleFrostVisualizer}
                      onSwitchToFrost={() => selectVisualizerStyle('frost')}
                      onSwitchToCompact={() => selectVisualizerStyle('compact')}
                    />
                  ) : visualizerStyle === 'frost' ? (
                    <FrostVisualizer
                      isPlaying={activeAudioSource === 'radio' && radioStatus === 'playing'}
                      isLoading={activeAudioSource === 'radio' && radioStatus === 'loading'}
                      theme={theme}
                      stationName={activeStation.name}
                      onHide={toggleFrostVisualizer}
                      onSwitchToPulseWave={() => selectVisualizerStyle('pulse-wave')}
                      onSwitchToCompact={() => selectVisualizerStyle('compact')}
                    />
                  ) : (
                    <div className="flex flex-col gap-1.5">
                      <div className="flex items-center justify-end gap-1.5">
                        <button
                          type="button"
                          onClick={() => selectVisualizerStyle('pulse-wave')}
                          className="inline-flex items-center gap-1 rounded-md bg-white/[0.06] px-2 py-0.5 text-[9px] font-semibold uppercase tracking-wider text-zinc-300 hover:bg-white/15 hover:text-white transition cursor-pointer"
                          title="Switch to Pulse Wave Visualizer"
                          aria-label="Switch to Pulse Wave Visualizer"
                        >
                          <Waves className="h-3 w-3" />
                          <span>Pulse Wave</span>
                        </button>
                        <button
                          type="button"
                          onClick={() => selectVisualizerStyle('frost')}
                          className="inline-flex items-center gap-1 rounded-md bg-white/[0.06] px-2 py-0.5 text-[9px] font-semibold uppercase tracking-wider text-zinc-300 hover:bg-white/15 hover:text-white transition cursor-pointer"
                          title="Switch to Frost Visualizer"
                          aria-label="Switch to Frost Visualizer"
                        >
                          <Sparkles className="h-3 w-3" />
                          <span>Frost</span>
                        </button>
                        <button
                          type="button"
                          onClick={toggleFrostVisualizer}
                          className="inline-flex items-center gap-1 rounded-md bg-white/[0.06] px-2 py-0.5 text-[9px] font-semibold uppercase tracking-wider text-zinc-300 hover:bg-white/15 hover:text-white transition cursor-pointer"
                          title="Hide Station Card"
                          aria-label="Hide Station Card"
                        >
                          <EyeOff className="h-3 w-3" />
                          <span>Hide</span>
                        </button>
                      </div>
                      <button
                        type="button"
                        onClick={() => handleToggleStation(activeStation)}
                        className={`btn-shine group flex w-full items-center gap-3.5 rounded-2xl border p-3 text-left transition cursor-pointer ${
                          activeAudioSource === 'radio' && (radioStatus === 'playing' || radioStatus === 'loading')
                            ? theme === 'volt'
                              ? 'border-[#e8f500]/55 bg-gradient-to-r from-[#e8f500]/20 via-[#e8f500]/8 to-[#121215]/90 shadow-lg'
                              : theme === 'obsidian-luxe'
                                ? 'border-[#d4b483]/50 bg-gradient-to-r from-[#d4b483]/20 via-[#9a7b4f]/12 to-black/50 shadow-lg'
                                : 'border-pink-500/50 bg-gradient-to-r from-pink-600/25 via-fuchsia-600/15 to-black/40 shadow-lg'
                            : theme === 'volt'
                              ? 'border-white/12 bg-[#141417] hover:border-[#e8f500]/40 hover:bg-[#1a1a1f]'
                              : 'border-white/15 bg-white/[0.05] hover:border-white/30 hover:bg-white/10'
                        }`}
                      >
                        <div
                          className={`flex h-12 w-12 shrink-0 items-center justify-center rounded-xl font-black tracking-tight text-xs text-center whitespace-pre-line shadow-md ${
                            theme === 'obsidian-luxe'
                              ? 'bg-gradient-to-br from-[#2a241b] via-[#171410] to-[#0b0a08] text-[#f0d9b5] border border-[#d4b483]/30'
                              : theme === 'volt'
                                ? 'bg-gradient-to-br from-[#232414] via-[#151518] to-[#0b0b0d] text-[#e8f500] border border-[#e8f500]/35'
                                : `bg-gradient-to-br ${activeStation.gradient} text-white`
                          }`}
                        >
                          {activeStation.shortName}
                        </div>
                        <div className="min-w-0 flex-1">
                          <div className="flex items-center gap-2">
                            <span className="truncate text-sm font-bold text-white">{activeStation.name}</span>
                            {activeAudioSource === 'radio' && radioStatus === 'playing' && (
                              <span className="inline-flex items-center gap-1 text-[10px] font-bold uppercase tracking-wider text-red-400">
                                <span className="h-1.5 w-1.5 rounded-full bg-red-500 animate-pulse" />
                                LIVE
                              </span>
                            )}
                          </div>
                          <div className="truncate text-[11px] text-zinc-300">
                            {activeAudioSource === 'radio' && radioStatus === 'loading'
                              ? 'Connecting to live stream...'
                              : activeAudioSource === 'radio' && radioStatus === 'error'
                                ? activeLiveTrack || 'Stream unavailable — tap to retry'
                                : activeLiveTrack || activeStation.subtitle}
                          </div>
                        </div>
                        <div
                          className="flex h-10 flex-1 min-w-[120px] max-w-[300px] items-end gap-[3px] px-2"
                          aria-hidden="true"
                        >
                          {Array.from({ length: 28 }, (_, idx) => {
                            const heights = [45, 75, 58, 95, 65, 88, 50, 100, 72, 84, 52, 90, 62, 78];
                            const height = `${heights[idx % heights.length]}%`;
                            const delay = `${(idx * 65) % 420}ms`;
                            const isPlayingNow =
                              activeAudioSource === 'radio' && radioStatus === 'playing';
                            return (
                              <span
                                key={idx}
                                className={`flex-1 rounded-full transition-all duration-300 ${
                                  isPlayingNow
                                    ? theme === 'volt'
                                      ? 'apple-eq-bar bg-[#e8f500]'
                                      : 'apple-eq-bar bg-white/85'
                                    : theme === 'volt'
                                      ? 'bg-[#e8f500]/25'
                                      : 'bg-white/25'
                                }`}
                                style={{
                                  height: isPlayingNow ? height : '28%',
                                  animationDelay: delay,
                                }}
                              />
                            );
                          })}
                        </div>
                        <div
                          className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-full shadow-md group-hover:scale-105 active:scale-95 transition ${
                            theme === 'volt' ? 'bg-[#e8f500] text-black' : 'bg-white text-black'
                          }`}
                        >
                          {activeAudioSource === 'radio' && radioStatus === 'loading' ? (
                            <Loader2 className="h-4 w-4 animate-spin" />
                          ) : activeAudioSource === 'radio' && radioStatus === 'playing' ? (
                            <Pause className="h-4 w-4 fill-current" />
                          ) : (
                            <Play className="h-4 w-4 fill-current ml-0.5" />
                          )}
                        </div>
                      </button>
                    </div>
                  )
                ) : (
                  <button
                    type="button"
                    onClick={toggleFrostVisualizer}
                    className={`flex w-full items-center justify-between rounded-xl px-3 py-2 text-[11px] font-medium transition cursor-pointer ${
                      theme === 'volt'
                        ? 'border border-white/10 bg-[#141417] text-[#e8f500] hover:bg-[#1a1a1f]'
                        : 'bg-white/[0.03] text-[#d4b483] hover:bg-white/[0.06]'
                    }`}
                    aria-label={
                      visualizerStyle === 'pulse-wave'
                        ? 'Show Pulse Wave Visualizer'
                        : visualizerStyle === 'frost'
                          ? 'Show Frost Visualizer'
                          : 'Show Station Card'
                    }
                  >
                    <span>
                      {visualizerStyle === 'pulse-wave'
                        ? 'Pulse Wave Visualizer Hidden'
                        : visualizerStyle === 'frost'
                          ? 'Frost Visualizer Hidden'
                          : 'Station Card Hidden'}
                    </span>
                    <span
                      className={`inline-flex items-center gap-1 ${
                        theme === 'volt' ? 'text-[#f4ff66]' : 'text-[#f0d9b5]'
                      }`}
                    >
                      <Eye className="h-3.5 w-3.5" />
                      <span>Show</span>
                    </span>
                  </button>
                )}

                {/* Collapsing Cards Accordion Station Presets */}
                <CollapsingRadioCards
                  stations={RADIO_STATIONS}
                  activeStationId={activeStation.id}
                  isPlaying={activeAudioSource === 'radio' && radioStatus === 'playing'}
                  isLoading={activeAudioSource === 'radio' && radioStatus === 'loading'}
                  theme={theme}
                  onToggleStation={handleToggleStation}
                />
              </div>
            )}

            {/* 2. Spotify Embedded Player & App Launcher */}
            {mediaMode === 'spotify' && (
              <StreamingAppsPanel
                mode="spotify"
                isCompact={isCompact}
                onStopRadio={() => {
                  if (activeSourceRef.current !== 'none') stopAudio();
                }}
              />
            )}

            {/* 1b. YouTube Music (Multi-Account + Google Sign-In) */}
            {mediaMode === 'ytmusic' && (
              <StreamingAppsPanel
                mode="ytmusic"
                isCompact={isCompact}
                onStopRadio={() => {
                  if (activeSourceRef.current !== 'none') stopAudio();
                }}
              />
            )}

            {/* 3. YouTube Embedded Player & App Launcher */}
            {mediaMode === 'youtube' && (
              <StreamingAppsPanel
                mode="youtube"
                isCompact={isCompact}
                onStopRadio={() => {
                  if (activeSourceRef.current !== 'none') stopAudio();
                }}
              />
            )}

            {/* 2. Local Music Player (IndexedDB Persisted) */}
            {mediaMode === 'music' && (
              <div className="flex flex-col gap-3">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-semibold text-zinc-300">
                    Saved Music ({localTracks.length})
                  </span>
                  <button
                    onClick={() => musicInputRef.current?.click()}
                    className="inline-flex items-center gap-1.5 rounded-xl border border-white/15 bg-white/10 px-2.5 py-1.5 text-[11px] font-semibold text-white hover:bg-white/20 transition cursor-pointer"
                  >
                    <FolderOpen className="h-3.5 w-3.5" />
                    Add Music
                  </button>
                </div>

                {currentLocalTrack ? (
                  <>
                    <div className="flex items-center gap-3 rounded-2xl bg-white/[0.05] p-3 border border-white/10">
                      <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-white/10 text-white">
                        <Music className="h-4 w-4" />
                      </div>
                      <div className="min-w-0 flex-1">
                        <div className="truncate text-xs font-semibold text-white">
                          {currentLocalTrack.name}
                        </div>
                        <div className="text-[11px] text-zinc-400">
                          Saved Locally • {currentLocalTrack.sizeLabel}
                        </div>
                      </div>
                      <button
                        onClick={handleToggleLocalMusic}
                        className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-white text-black shadow-md hover:scale-105 active:scale-95 transition cursor-pointer"
                        aria-label={localPlaying && activeAudioSource === 'local-music' ? 'Pause' : 'Play'}
                      >
                        {localPlaying && activeAudioSource === 'local-music' ? (
                          <Pause className="h-4 w-4 fill-current" />
                        ) : (
                          <Play className="h-4 w-4 fill-current ml-0.5" />
                        )}
                      </button>
                    </div>

                    <div className="flex flex-col gap-1">
                      <input
                        type="range"
                        min={0}
                        max={audioDuration || 1}
                        step={0.5}
                        value={Math.min(audioCurrentTime, audioDuration || 1)}
                        onChange={(e) => {
                          const t = Number(e.target.value);
                          setAudioCurrentTime(t);
                          if (audioRef.current) audioRef.current.currentTime = t;
                        }}
                        className="w-full accent-white cursor-pointer h-1"
                        aria-label="Seek track"
                      />
                      <div className="flex justify-between text-[10px] text-zinc-500">
                        <span>{formatTime(audioCurrentTime)}</span>
                        <span>{formatTime(audioDuration)}</span>
                      </div>
                    </div>

                    <div className="flex items-center justify-center gap-2">
                      <button
                        onClick={handlePrevTrack}
                        className="rounded-xl p-1.5 text-zinc-400 hover:bg-white/10 hover:text-white transition cursor-pointer"
                        aria-label="Previous track"
                      >
                        <SkipBack className="h-4 w-4" />
                      </button>
                      <button
                        onClick={handleNextTrack}
                        className="rounded-xl p-1.5 text-zinc-400 hover:bg-white/10 hover:text-white transition cursor-pointer"
                        aria-label="Next track"
                      >
                        <SkipForward className="h-4 w-4" />
                      </button>
                    </div>

                    <div className="flex max-h-28 flex-col gap-1 overflow-y-auto pr-0.5">
                      {localTracks.map((track, idx) => {
                        const isCurrent = idx === localTrackIndex && activeAudioSource === 'local-music';
                        return (
                          <div
                            key={track.id}
                            className={`flex items-center justify-between gap-2 rounded-xl px-2.5 py-1.5 text-xs transition ${
                              isCurrent
                                ? 'bg-white/15 text-white border border-white/20'
                                : 'bg-white/[0.03] text-zinc-300 hover:bg-white/10 border border-transparent'
                            }`}
                          >
                            <button
                              onClick={() => playLocalTrack(idx)}
                              className="min-w-0 flex-1 truncate text-left cursor-pointer"
                            >
                              {track.name}
                            </button>
                            <button
                              onClick={() => handleRemoveMusicTrack(track.id, idx)}
                              className="p-1 text-zinc-500 hover:text-red-400 transition cursor-pointer"
                              aria-label={`Remove ${track.name}`}
                            >
                              <Trash2 className="h-3.5 w-3.5" />
                            </button>
                          </div>
                        );
                      })}
                    </div>
                  </>
                ) : (
                  <button
                    onClick={() => musicInputRef.current?.click()}
                    className="flex flex-col items-center justify-center gap-2 rounded-2xl border border-dashed border-white/15 bg-white/[0.03] py-6 text-center hover:border-white/30 hover:bg-white/[0.06] transition cursor-pointer"
                  >
                    <Music className="h-6 w-6 text-zinc-400" />
                    <div className="text-xs font-medium text-zinc-200">Tap to load local music</div>
                    <div className="text-[11px] text-zinc-500">Saved automatically across restarts</div>
                  </button>
                )}
              </div>
            )}

            {/* 3. Local Video Player (IndexedDB Persisted) */}
            {mediaMode === 'videos' && (
              <div className="flex flex-col gap-3">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-semibold text-zinc-300">
                    Saved Videos ({localVideos.length})
                  </span>
                  <button
                    onClick={() => videoInputRef.current?.click()}
                    className="inline-flex items-center gap-1.5 rounded-xl border border-white/15 bg-white/10 px-2.5 py-1.5 text-[11px] font-semibold text-white hover:bg-white/20 transition cursor-pointer"
                  >
                    <FolderOpen className="h-3.5 w-3.5" />
                    Add Videos
                  </button>
                </div>

                {currentLocalVideo ? (
                  <>
                    <div className="relative overflow-hidden rounded-2xl border border-white/10 bg-black">
                      <video
                        ref={videoRef}
                        key={currentLocalVideo.id}
                        src={currentLocalVideo.url}
                        controls
                        playsInline
                        onPlay={() => {
                          if (activeSourceRef.current !== 'none') stopAudio();
                        }}
                        className="h-36 w-full object-contain bg-black"
                      />
                      <button
                        onClick={() => setVideoFullscreen(true)}
                        className="absolute right-2 top-2 flex h-7 w-7 items-center justify-center rounded-lg bg-black/70 text-white border border-white/15 hover:bg-black transition cursor-pointer"
                        aria-label="Expand video fullscreen"
                        title="Fullscreen"
                      >
                        <Maximize2 className="h-3.5 w-3.5" />
                      </button>
                    </div>

                    <div className="flex max-h-24 flex-col gap-1 overflow-y-auto pr-0.5">
                      {localVideos.map((vid, idx) => {
                        const isCurrent = idx === localVideoIndex;
                        return (
                          <div
                            key={vid.id}
                            className={`flex items-center justify-between gap-2 rounded-xl px-2.5 py-1.5 text-xs transition ${
                              isCurrent
                                ? 'bg-white/15 text-white border border-white/20'
                                : 'bg-white/[0.03] text-zinc-300 hover:bg-white/10 border border-transparent'
                            }`}
                          >
                            <button
                              onClick={() => setLocalVideoIndex(idx)}
                              className="min-w-0 flex-1 truncate text-left cursor-pointer"
                            >
                              {vid.name}
                            </button>
                            <button
                              onClick={() => handleRemoveVideo(vid.id, idx)}
                              className="p-1 text-zinc-500 hover:text-red-400 transition cursor-pointer"
                              aria-label={`Remove ${vid.name}`}
                            >
                              <Trash2 className="h-3.5 w-3.5" />
                            </button>
                          </div>
                        );
                      })}
                    </div>
                  </>
                ) : (
                  <button
                    onClick={() => videoInputRef.current?.click()}
                    className="flex flex-col items-center justify-center gap-2 rounded-2xl border border-dashed border-white/15 bg-white/[0.03] py-6 text-center hover:border-white/30 hover:bg-white/[0.06] transition cursor-pointer"
                  >
                    <Film className="h-6 w-6 text-zinc-400" />
                    <div className="text-xs font-medium text-zinc-200">Tap to load local videos</div>
                    <div className="text-[11px] text-zinc-500">Saved automatically across restarts</div>
                  </button>
                )}
              </div>
            )}

            {/* Collapsible 5-Band Web Audio Equaliser Panel */}
            {showEqualizer && (
              <div
                className={`ui-enter-up flex flex-col gap-2.5 rounded-2xl border p-3 ${
                  theme === 'volt'
                    ? 'border-[#e8f500]/25 bg-[#121215]/95'
                    : theme === 'obsidian-luxe'
                      ? 'border-[#d4b483]/25 bg-[#0c0b0a]/95'
                      : 'border-white/15 bg-black/70'
                }`}
              >
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex items-center gap-1.5">
                    <SlidersHorizontal
                      className={`h-3.5 w-3.5 ${
                        theme === 'volt'
                          ? 'text-[#e8f500]'
                          : theme === 'obsidian-luxe'
                            ? 'text-[#d4b483]'
                            : 'text-white'
                      }`}
                    />
                    <span className="text-[11px] font-bold uppercase tracking-wider text-zinc-200">
                      5-Band Equaliser
                    </span>
                    {eqPreset === 'Custom' && (
                      <span className="rounded-full bg-white/10 px-2 py-0.5 text-[9px] font-semibold text-zinc-300">
                        Custom
                      </span>
                    )}
                  </div>
                  <div className="flex flex-wrap items-center gap-1">
                    {EQ_PRESETS.map((preset) => {
                      const active = eqPreset === preset.id;
                      return (
                        <button
                          key={preset.id}
                          type="button"
                          onClick={() => {
                            setEqPreset(preset.id);
                            setEqGains([...preset.gains]);
                          }}
                          className={`btn-shine rounded-full px-2.5 py-0.5 text-[10px] font-semibold transition cursor-pointer ${
                            active
                              ? theme === 'volt'
                                ? 'bg-[#e8f500] text-black'
                                : theme === 'obsidian-luxe'
                                  ? 'bg-[#d4b483] text-black'
                                  : 'bg-white text-black'
                              : 'border border-white/10 bg-white/[0.04] text-zinc-300 hover:bg-white/10 hover:text-white'
                          }`}
                        >
                          {preset.label}
                        </button>
                      );
                    })}
                  </div>
                </div>

                <div className="grid grid-cols-5 gap-2 pt-1">
                  {EQ_BANDS.map((band, idx) => {
                    const gain = eqGains[idx] ?? 0;
                    const formattedGain = `${gain > 0 ? `+${gain}` : gain} dB`;
                    return (
                      <div
                        key={band.label}
                        className="flex flex-col items-center gap-1.5 rounded-xl border border-white/10 bg-black/35 px-1.5 py-2"
                      >
                        <span
                          className={`text-[10px] font-bold tabular-nums ${
                            gain === 0
                              ? 'text-zinc-400'
                              : theme === 'volt'
                                ? 'text-[#e8f500]'
                                : theme === 'obsidian-luxe'
                                  ? 'text-[#f0d9b5]'
                                  : 'text-white'
                          }`}
                        >
                          {formattedGain}
                        </span>
                        <input
                          type="range"
                          min={-12}
                          max={12}
                          step={1}
                          value={gain}
                          onChange={(e) => {
                            const nextVal = Number(e.target.value);
                            setEqPreset('Custom');
                            setEqGains((prev) => prev.map((g, i) => (i === idx ? nextVal : g)));
                          }}
                          aria-label={`${band.label} EQ gain`}
                          className={`w-full cursor-pointer h-1 ${
                            theme === 'volt'
                              ? 'accent-[#e8f500]'
                              : theme === 'obsidian-luxe'
                                ? 'accent-[#d4b483]'
                                : 'accent-white'
                          }`}
                        />
                        <span className="text-[10px] font-medium text-zinc-400">
                          {band.label}
                        </span>
                      </div>
                    );
                  })}
                </div>
              </div>
            )}

            {/* Shared Transport + Master Volume Bar */}
            <div className="flex flex-wrap items-center justify-between gap-2 border-t border-white/10 pt-2.5">
              <div className="flex items-center gap-1.5 min-w-0">
                <button
                  type="button"
                  onClick={() => handleSkipMedia(-1)}
                  className="btn-shine flex h-7 w-7 shrink-0 items-center justify-center rounded-lg border border-white/10 bg-white/[0.06] text-zinc-200 hover:bg-white/15 hover:text-white transition cursor-pointer"
                  aria-label="Previous track or station"
                  title="Previous"
                >
                  <SkipBack className="h-3.5 w-3.5 fill-current" />
                </button>
                <button
                  type="button"
                  onClick={handleToggleActiveAudio}
                  className={`btn-shine flex h-7 w-7 shrink-0 items-center justify-center rounded-lg transition cursor-pointer ${
                    theme === 'volt'
                      ? 'bg-[#e8f500] text-black hover:bg-[#f4ff66]'
                      : theme === 'obsidian-luxe'
                        ? 'bg-[#d4b483] text-black hover:bg-[#e6cc9f]'
                        : 'bg-white text-black hover:bg-zinc-200'
                  }`}
                  aria-label={
                    (activeAudioSource === 'radio' && radioStatus === 'playing') ||
                    (activeAudioSource === 'local-music' && localPlaying)
                      ? 'Pause'
                      : 'Play'
                  }
                  title="Play / Pause"
                >
                  {(activeAudioSource === 'radio' && radioStatus === 'playing') ||
                  (activeAudioSource === 'local-music' && localPlaying) ? (
                    <Pause className="h-3.5 w-3.5 fill-current" />
                  ) : (
                    <Play className="h-3.5 w-3.5 fill-current ml-0.5" />
                  )}
                </button>
                <button
                  type="button"
                  onClick={() => handleSkipMedia(1)}
                  className="btn-shine flex h-7 w-7 shrink-0 items-center justify-center rounded-lg border border-white/10 bg-white/[0.06] text-zinc-200 hover:bg-white/15 hover:text-white transition cursor-pointer"
                  aria-label="Next track or station"
                  title="Next"
                >
                  <SkipForward className="h-3.5 w-3.5 fill-current" />
                </button>
                <button
                  type="button"
                  onClick={() => toggleFavoriteStation(activeStation.id)}
                  className="btn-shine flex h-7 w-7 shrink-0 items-center justify-center rounded-lg border border-white/10 bg-white/[0.06] hover:bg-white/15 transition cursor-pointer"
                  aria-label="Favorite active station"
                  title={likedStationIds.includes(activeStation.id) ? 'Remove favorite' : 'Favorite station'}
                >
                  <Heart
                    className={`h-3.5 w-3.5 transition ${
                      likedStationIds.includes(activeStation.id)
                        ? theme === 'volt'
                          ? 'fill-[#e8f500] text-[#e8f500]'
                          : 'fill-[#d4b483] text-[#d4b483]'
                        : 'text-zinc-300'
                    }`}
                  />
                </button>
                <span className="truncate text-[11px] text-zinc-400 ml-1">
                  {activeAudioSource === 'radio'
                    ? `${activeStation.name} Live`
                    : activeAudioSource === 'local-music'
                      ? 'Local Audio'
                      : activeStation.name}
                </span>
                <button
                  type="button"
                  onClick={() => setShowEqualizer((v) => !v)}
                  aria-label="Toggle Equaliser"
                  aria-pressed={showEqualizer}
                  className={`btn-shine inline-flex shrink-0 items-center gap-1 rounded-full border px-2.5 py-0.5 text-[10px] font-semibold transition cursor-pointer ${
                    showEqualizer
                      ? theme === 'volt'
                        ? 'border-[#e8f500]/60 bg-[#e8f500]/20 text-[#e8f500]'
                        : theme === 'obsidian-luxe'
                          ? 'border-[#d4b483]/60 bg-[#d4b483]/20 text-[#f0d9b5]'
                          : 'border-white/40 bg-white/15 text-white'
                      : 'border-white/10 bg-white/[0.05] text-zinc-300 hover:bg-white/15 hover:text-white'
                  }`}
                >
                  <SlidersHorizontal className="h-3 w-3" />
                  <span>EQ</span>
                </button>
              </div>
              <div className="flex items-center gap-1.5 shrink-0">
                <button
                  type="button"
                  onClick={() => onChangeVolume(volume > 0 ? 0 : 75)}
                  className="btn-shine flex h-7 w-7 items-center justify-center rounded-lg border border-white/10 bg-white/[0.06] text-zinc-200 hover:bg-white/15 transition cursor-pointer"
                  aria-label="Mute or unmute audio"
                  title={volume === 0 ? 'Unmute' : 'Mute'}
                >
                  {volume === 0 ? (
                    <VolumeX className="h-3.5 w-3.5 text-red-400" />
                  ) : (
                    <Volume2
                      className={`h-3.5 w-3.5 ${
                        theme === 'volt'
                          ? 'text-[#e8f500]'
                          : theme === 'obsidian-luxe'
                            ? 'text-[#d4b483]'
                            : 'text-zinc-200'
                      }`}
                    />
                  )}
                </button>
                <button
                  type="button"
                  onClick={() => onChangeVolume(Math.max(0, volume - 10))}
                  className="btn-shine flex h-7 w-7 items-center justify-center rounded-lg border border-white/10 bg-white/[0.06] text-zinc-200 hover:bg-white/15 transition cursor-pointer"
                  aria-label="Volume down"
                  title="Volume down"
                >
                  <Minus className="h-3.5 w-3.5" />
                </button>
                <input
                  type="range"
                  min={0}
                  max={100}
                  value={volume}
                  onChange={(e) => onChangeVolume(Number(e.target.value))}
                  className={`w-24 sm:w-28 cursor-pointer h-1 ${
                    theme === 'volt'
                      ? 'accent-[#e8f500]'
                      : theme === 'obsidian-luxe'
                        ? 'accent-[#d4b483]'
                        : 'accent-white'
                  }`}
                  aria-label="Volume"
                />
                <button
                  type="button"
                  onClick={() => onChangeVolume(Math.min(100, volume + 10))}
                  className="btn-shine flex h-7 w-7 items-center justify-center rounded-lg border border-white/10 bg-white/[0.06] text-zinc-200 hover:bg-white/15 transition cursor-pointer"
                  aria-label="Volume up"
                  title="Volume up"
                >
                  <Plus className="h-3.5 w-3.5" />
                </button>
                <span className="w-8 text-right text-[11px] font-semibold text-zinc-300 tabular-nums">
                  {volume}%
                </span>
              </div>
            </div>
          </div>
        )}

        {activeTab === 'interior' && (
          <div className="flex flex-col gap-2.5 rounded-2xl border border-white/10 bg-black/65 p-3.5 backdrop-blur-xl shadow-xl">
            <div className="flex items-center gap-3">
              <Gauge className="h-5 w-5 shrink-0 text-zinc-200" />
              <div className="min-w-0 flex-1">
                <h2 className="text-sm font-semibold text-white">Interior view</h2>
                <p className="text-xs text-zinc-400">2012 Nissan Qashqai J10 • Cabin</p>
              </div>
              {interiorBgUrl &&
                interiorBgUrl !==
                  'https://parkers-images.bauersecure.com/wp-images/3183/main-interior/930x620/nmgb_431_09.jpg' && (
                  <button
                    type="button"
                    onClick={() =>
                      onSelectInteriorBg?.(
                        'https://parkers-images.bauersecure.com/wp-images/3183/main-interior/930x620/nmgb_431_09.jpg'
                      )
                    }
                    className="shrink-0 rounded-full border border-white/15 bg-white/10 px-2.5 py-1 text-[10px] font-semibold text-white hover:bg-white/20 transition cursor-pointer"
                  >
                    Main Cabin
                  </button>
                )}
              <a
                href="https://www.parkers.co.uk/nissan/qashqai/station-wagon-2007/used-review/interior/"
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex shrink-0 items-center gap-1 rounded-full border border-white/15 bg-white/10 px-2.5 py-1 text-[10px] font-semibold text-zinc-200 hover:bg-white/20 transition"
              >
                <span>Parkers</span>
                <ExternalLink className="h-2.5 w-2.5" />
              </a>
            </div>
            <p className="text-[11px] leading-relaxed text-zinc-300">
              Logically laid-out cabin with soft-touch plastics, well-damped switchgear,
              reach/height-adjustable multifunction steering wheel, and a lofty driving position
              for clear forward visibility.
            </p>
            <div className="grid grid-cols-4 gap-1.5">
              {[
                {
                  label: 'Dashboard & Wheel',
                  url: 'https://parkers-images.bauersecure.com/wp-images/3183/interior-detail/1024x768/nmgb_433_09.jpg?mode=max&quality=90&scale=down',
                },
                {
                  label: 'Center Console',
                  url: 'https://parkers-images.bauersecure.com/wp-images/3183/interior-detail/1024x768/nmgb_147_10.jpg?mode=max&quality=90&scale=down',
                },
                {
                  label: 'Instrument Cluster',
                  url: 'https://parkers-images.bauersecure.com/wp-images/3183/interior-detail/1024x768/nmgb_157_10.jpg?mode=max&quality=90&scale=down',
                },
                {
                  label: 'Gearbox & Controls',
                  url: 'https://parkers-images.bauersecure.com/wp-images/3183/interior-detail/1024x768/nmgb_682.jpg?mode=max&quality=90&scale=down',
                },
                {
                  label: 'Front Seats',
                  url: 'https://parkers-images.bauersecure.com/wp-images/3183/interior-detail/1024x768/16_2ed8dd7a-3890-4ace-9.jpg?mode=max&quality=90&scale=down',
                },
                {
                  label: 'Rear Cabin',
                  url: 'https://parkers-images.bauersecure.com/wp-images/3183/interior-detail/1024x768/17_b85dd29e-206f-4b8f-9.jpg?mode=max&quality=90&scale=down',
                },
                {
                  label: 'Interior Trim',
                  url: 'https://parkers-images.bauersecure.com/wp-images/3183/interior-detail/1024x768/18_b03b2f3c-2466-4e4e-a.jpg?mode=max&quality=90&scale=down',
                },
                {
                  label: 'Switchgear',
                  url: 'https://parkers-images.bauersecure.com/wp-images/3183/interior-detail/1024x768/017275100_1217417063.jpg?mode=max&quality=90&scale=down',
                },
              ].map((img) => {
                const active = interiorBgUrl === img.url;
                return (
                  <button
                    key={img.url}
                    type="button"
                    onClick={() => onSelectInteriorBg?.(img.url)}
                    className={`h-14 overflow-hidden rounded-xl border transition cursor-pointer ${
                      active
                        ? 'border-white ring-2 ring-white/40'
                        : 'border-white/15 opacity-80 hover:opacity-100'
                    }`}
                    title={img.label}
                  >
                    <img
                      src={img.url}
                      alt={img.label}
                      className="h-full w-full object-cover"
                    />
                  </button>
                );
              })}
            </div>
            <div className="flex flex-wrap gap-1.5">
              {['5-Seat Cabin', 'Panoramic Roof', 'Low Wind Noise'].map((tag) => (
                <span
                  key={tag}
                  className="rounded-lg border border-white/10 bg-white/[0.05] px-2 py-0.5 text-[10px] text-zinc-300"
                >
                  {tag}
                </span>
              ))}
            </div>

            {/* Interactive Dashboard & Interior Door Controls Guide */}
            {(() => {
              const selectedSpot =
                QASHQAI_DASHBOARD_HOTSPOTS.find((s) => s.id === activeDashHotspotId) ??
                QASHQAI_DASHBOARD_HOTSPOTS[0];
              return (
                <div className="mt-1 flex flex-col gap-2 rounded-2xl border border-white/10 bg-white/[0.03] p-3">
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-[11px] font-semibold uppercase tracking-wider text-zinc-300">
                      Dashboard & Door Controls Guide
                    </span>
                    <span className="text-[10px] text-zinc-500">Tap pin or zone</span>
                  </div>
                  <div className="flex flex-wrap gap-1">
                    {QASHQAI_DASHBOARD_HOTSPOTS.map((spot) => {
                      const active = spot.id === selectedSpot.id;
                      return (
                        <button
                          key={spot.id}
                          type="button"
                          onClick={() => onSelectDashHotspot?.(spot.id)}
                          className={`rounded-full border px-2 py-0.5 text-[10px] font-semibold transition cursor-pointer ${
                            active
                              ? 'border-white/50 bg-white text-black'
                              : 'border-white/10 bg-white/[0.04] text-zinc-300 hover:bg-white/15 hover:text-white'
                          }`}
                        >
                          {spot.label}
                        </button>
                      );
                    })}
                  </div>
                  <div className="rounded-xl border border-white/10 bg-black/50 p-2.5">
                    <div className="text-xs font-bold text-white">{selectedSpot.label}</div>
                    <div className="mt-0.5 text-[11px] text-zinc-400">{selectedSpot.summary}</div>
                    <div className="mt-2 flex flex-col gap-1.5">
                      {selectedSpot.buttons.map((btn) => (
                        <div
                          key={btn.name}
                          className="flex items-start justify-between gap-2 border-t border-white/5 pt-1.5 text-[11px]"
                        >
                          <span className="shrink-0 font-semibold text-sky-300">{btn.name}</span>
                          <span className="text-right text-zinc-300">{btn.action}</span>
                        </div>
                      ))}
                    </div>
                  </div>
                </div>
              );
            })()}
          </div>
        )}

        {activeTab === 'carInfo' && (
          <div
            className={
              theme === 'obsidian-luxe'
                ? 'w-full rounded-2xl obsidian-card p-3 sm:p-4'
                : 'pointer-events-auto fixed bottom-14 sm:bottom-15 inset-x-3 sm:inset-x-4 z-30 rounded-2xl sm:rounded-3xl border border-white/10 bg-black/80 p-3 sm:p-4 backdrop-blur-2xl shadow-2xl'
            }
          >
            {carInfoPage === 0 && (
              <div className="grid grid-cols-1 gap-2.5 md:grid-cols-12 md:items-center md:gap-4">
                <div className="flex flex-col gap-2 md:col-span-4">
                  <div className="flex items-end justify-between gap-2">
                    <div className="flex items-baseline gap-2">
                      <span className="text-2xl sm:text-3xl font-light tracking-tight text-white">76</span>
                      <span className="text-sm font-medium text-zinc-400">%</span>
                      <span className="rounded-lg border border-white/10 bg-white/10 px-2 py-0.5 text-[11px] font-medium text-zinc-300 whitespace-nowrap">
                        Diesel • 1.5 dCi
                      </span>
                    </div>
                    <span className="text-xs font-medium text-zinc-400 whitespace-nowrap">420 mi range</span>
                  </div>
                  <div className="h-2.5 w-full overflow-hidden rounded-full bg-white/10">
                    <div className="h-full w-[76%] rounded-full bg-gradient-to-r from-blue-500 to-sky-400" />
                  </div>
                </div>
                <div className="grid grid-cols-3 gap-2 md:col-span-4">
                  <div className="rounded-2xl border border-white/10 bg-white/[0.04] p-2.5">
                    <div className="text-[10px] text-zinc-400">Est. range</div>
                    <div className="mt-1 text-base sm:text-lg font-semibold text-white">
                      420 <span className="text-xs font-normal text-zinc-400">mi</span>
                    </div>
                  </div>
                  <div className="rounded-2xl border border-white/10 bg-white/[0.04] p-2.5">
                    <div className="text-[10px] text-zinc-400">Economy</div>
                    <div className="mt-1 text-base sm:text-lg font-semibold text-white">
                      54.2 <span className="text-xs font-normal text-zinc-400">mpg</span>
                    </div>
                  </div>
                  <div className="rounded-2xl border border-white/10 bg-white/[0.04] p-2.5">
                    <div className="text-[10px] text-zinc-400">Coolant</div>
                    <div className="mt-1 text-base sm:text-lg font-semibold text-white">
                      90 <span className="text-xs font-normal text-zinc-400">°C</span>
                    </div>
                  </div>
                </div>
                <div className="relative overflow-hidden rounded-2xl border border-white/10 bg-gradient-to-r from-zinc-900/95 via-zinc-900/90 to-blue-950/50 p-3 md:col-span-4">
                  <div className="relative z-10 flex items-center justify-between gap-3">
                    <div className="min-w-0">
                      <div className="text-sm font-medium text-white leading-snug">
                        Locate the nearest fuel stations
                      </div>
                      <div className="mt-0.5 truncate text-[11px] text-zinc-400">
                        Shell Diesel Station • 1.2 mi away
                      </div>
                    </div>
                    <button
                      type="button"
                      onClick={() => {
                        const fuelIdx = DESTINATIONS.findIndex((d) =>
                          d.name.toLowerCase().includes('shell')
                        );
                        const targetDest = DESTINATIONS[fuelIdx >= 0 ? fuelIdx : 1];
                        if (targetDest) {
                          setActiveDest(fuelIdx >= 0 ? fuelIdx : 1);
                          setMapQuery(targetDest.query);
                          setMapLabel(targetDest.name);
                        }
                        onSelectTab('navigation');
                      }}
                      className="shrink-0 rounded-full bg-blue-600 px-3.5 py-2 text-xs font-semibold text-white shadow-lg hover:bg-blue-500 transition cursor-pointer"
                    >
                      Find fuel stations
                    </button>
                  </div>
                </div>
              </div>
            )}

            {carInfoPage === 1 && (
              <div className="grid grid-cols-1 gap-2.5 md:grid-cols-12 md:items-center md:gap-4">
                <div className="flex flex-col gap-2 md:col-span-4">
                  <div className="flex items-end justify-between gap-2">
                    <div className="flex items-baseline gap-2">
                      <span className="text-xl sm:text-2xl font-light tracking-tight text-white">Tyres & DPF</span>
                      <span className="rounded-lg border border-emerald-400/25 bg-emerald-500/15 px-2 py-0.5 text-[11px] font-medium text-emerald-300">
                        Optimal
                      </span>
                    </div>
                    <span className="text-xs font-medium text-zinc-400 whitespace-nowrap">K9K Euro 5</span>
                  </div>
                  <div className="h-2.5 w-full overflow-hidden rounded-full bg-white/10">
                    <div className="h-full w-[94%] rounded-full bg-gradient-to-r from-emerald-500 to-teal-400" />
                  </div>
                </div>
                <div className="grid grid-cols-3 gap-2 md:col-span-4">
                  <div className="rounded-2xl border border-white/10 bg-white/[0.04] p-2.5">
                    <div className="text-[10px] text-zinc-400">Front tyres</div>
                    <div className="mt-1 text-base sm:text-lg font-semibold text-white">
                      33 <span className="text-xs font-normal text-zinc-400">PSI</span>
                    </div>
                  </div>
                  <div className="rounded-2xl border border-white/10 bg-white/[0.04] p-2.5">
                    <div className="text-[10px] text-zinc-400">Rear tyres</div>
                    <div className="mt-1 text-base sm:text-lg font-semibold text-white">
                      30 <span className="text-xs font-normal text-zinc-400">PSI</span>
                    </div>
                  </div>
                  <div className="rounded-2xl border border-white/10 bg-white/[0.04] p-2.5">
                    <div className="text-[10px] text-zinc-400">DPF soot</div>
                    <div className="mt-1 text-base sm:text-lg font-semibold text-white">
                      18 <span className="text-xs font-normal text-zinc-400">%</span>
                    </div>
                  </div>
                </div>
                <div className="flex items-center justify-between gap-3 rounded-2xl border border-white/10 bg-white/[0.04] p-3 md:col-span-4">
                  <div className="min-w-0">
                    <div className="text-sm font-medium text-white">DPF Regeneration Healthy</div>
                    <div className="mt-0.5 truncate text-[11px] text-zinc-400">
                      No fault codes • Passive regen ready
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() => onSelectTab('overview')}
                    className="shrink-0 rounded-full bg-white/15 px-3.5 py-2 text-xs font-semibold text-white hover:bg-white/25 transition cursor-pointer"
                  >
                    Open OBD-II
                  </button>
                </div>
              </div>
            )}

            {carInfoPage === 2 && (
              <div className="grid grid-cols-1 gap-2.5 md:grid-cols-12 md:items-center md:gap-4">
                <div className="flex flex-col gap-2 md:col-span-4">
                  <div className="flex items-end justify-between gap-2">
                    <div className="flex items-baseline gap-2">
                      <span className="text-xl sm:text-2xl font-light tracking-tight text-white">Service & MOT</span>
                      <span className="rounded-lg border border-sky-400/25 bg-sky-500/15 px-2 py-0.5 text-[11px] font-medium text-sky-300">
                        Valid
                      </span>
                    </div>
                    <span className="text-xs font-medium text-zinc-400 whitespace-nowrap">
                      {daysUntilMot > 0 ? `${daysUntilMot} days left` : 'Due'}
                    </span>
                  </div>
                  <div className="h-2.5 w-full overflow-hidden rounded-full bg-white/10">
                    <div className="h-full w-[88%] rounded-full bg-gradient-to-r from-sky-500 to-indigo-400" />
                  </div>
                </div>
                <div className="grid grid-cols-3 gap-2 md:col-span-4">
                  <div className="rounded-2xl border border-white/10 bg-white/[0.04] p-2.5">
                    <div className="text-[10px] text-zinc-400">MOT expiry</div>
                    <div className="mt-1 text-xs sm:text-sm font-semibold text-white">18 Oct 2026</div>
                  </div>
                  <div className="rounded-2xl border border-white/10 bg-white/[0.04] p-2.5">
                    <div className="text-[10px] text-zinc-400">Battery</div>
                    <div className="mt-1 text-base sm:text-lg font-semibold text-white">
                      12.6 <span className="text-xs font-normal text-zinc-400">V</span>
                    </div>
                  </div>
                  <div className="rounded-2xl border border-white/10 bg-white/[0.04] p-2.5">
                    <div className="text-[10px] text-zinc-400">Odometer</div>
                    <div className="mt-1 text-xs sm:text-sm font-semibold text-white">84,210 mi</div>
                  </div>
                </div>
                <div className="flex items-center justify-between gap-3 rounded-2xl border border-white/10 bg-white/[0.04] p-3 md:col-span-4">
                  <div className="min-w-0">
                    <div className="text-sm font-medium text-white">Service & Maintenance Log</div>
                    <div className="mt-0.5 truncate text-[11px] text-zinc-400">
                      WG62 HJC • 2012 Qashqai J10
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() => onSelectTab('overview')}
                    className="shrink-0 rounded-full bg-white/15 px-3.5 py-2 text-xs font-semibold text-white hover:bg-white/25 transition cursor-pointer"
                  >
                    View Log
                  </button>
                </div>
              </div>
            )}

            {/* Pagination Dots */}
            <div className="mt-2.5 flex items-center justify-center gap-2">
              {([0, 1, 2] as const).map((idx) => (
                <button
                  key={idx}
                  type="button"
                  onClick={() => setCarInfoPage(idx)}
                  aria-label={`Car Information page ${idx + 1}`}
                  className={`h-2 rounded-full transition-all cursor-pointer ${
                    carInfoPage === idx
                      ? 'w-5 bg-white'
                      : 'w-2 bg-white/25 hover:bg-white/50'
                  }`}
                />
              ))}
            </div>
          </div>
        )}

        {activeTab === 'engine' && (
          <div
            className={
              theme === 'obsidian-luxe'
                ? 'w-full rounded-2xl obsidian-card p-3 sm:p-4'
                : 'pointer-events-auto fixed bottom-14 sm:bottom-15 inset-x-3 sm:inset-x-4 z-30 rounded-2xl sm:rounded-3xl border border-white/10 bg-black/85 p-3 sm:p-3.5 backdrop-blur-2xl shadow-2xl'
            }
          >
            {(() => {
              const selectedSpot =
                QASHQAI_ENGINE_HOTSPOTS.find((s) => s.id === activeEngineHotspotId) ??
                QASHQAI_ENGINE_HOTSPOTS[0];
              return (
                <div className="grid grid-cols-1 gap-2.5 md:grid-cols-12 md:items-center md:gap-4">
                  <div className="flex flex-col gap-2 md:col-span-5">
                    <div className="flex items-center gap-2.5">
                      <Wrench className="h-4 w-4 shrink-0 text-amber-400" />
                      <div className="min-w-0 flex-1">
                        <h2 className="text-xs sm:text-sm font-semibold text-white">
                          Engine Bay • 1.5 dCi (K9K)
                        </h2>
                        <p className="text-[10px] text-zinc-400">
                          Tap any pin on the engine or select a component
                        </p>
                      </div>
                    </div>
                    <div className="flex flex-wrap gap-1">
                      {QASHQAI_ENGINE_HOTSPOTS.map((spot) => {
                        const active = spot.id === selectedSpot.id;
                        return (
                          <button
                            key={spot.id}
                            type="button"
                            onClick={() => onSelectEngineHotspot?.(spot.id)}
                            className={`rounded-full border px-2 py-0.5 text-[10px] font-semibold transition cursor-pointer ${
                              active
                                ? 'border-white/50 bg-white text-black'
                                : 'border-white/10 bg-white/[0.04] text-zinc-300 hover:bg-white/15 hover:text-white'
                            }`}
                          >
                            {spot.label}
                          </button>
                        );
                      })}
                    </div>
                  </div>
                  <div className="rounded-2xl border border-white/10 bg-white/[0.04] p-2.5 md:col-span-7">
                    <div className="flex items-baseline justify-between gap-2">
                      <span className="text-xs font-bold text-white">{selectedSpot.label}</span>
                      <span className="truncate text-[10px] text-zinc-400">
                        {selectedSpot.summary}
                      </span>
                    </div>
                    <div className="mt-1.5 grid grid-cols-1 sm:grid-cols-3 gap-1.5">
                      {selectedSpot.buttons.map((btn) => (
                        <div
                          key={btn.name}
                          className="rounded-xl border border-white/10 bg-black/40 px-2.5 py-1.5 text-[10px]"
                        >
                          <div className="font-semibold text-amber-300">{btn.name}</div>
                          <div className="mt-0.5 text-zinc-300 leading-snug">{btn.action}</div>
                        </div>
                      ))}
                    </div>
                  </div>
                </div>
              );
            })()}
          </div>
        )}

        {/* Tab 5: Tablet Front Camera (Cabin Cam) — always mounted for background vision & loop recording */}
        <CabinCamPanel
          visible={activeTab === 'camera'}
          gear={gear}
          speedMph={speedMph}
          onActiveChange={onCabinCamActiveChange}
          onGestureDetected={onCabinGesture}
          onAutoNightDim={onAutoNightDim}
          onFatigueAlert={onFatigueAlert}
          onRegisterControl={onRegisterCabinCamControl}
          isCompact={isCompact}
        />

        {/* Tab 5: About DriveSmart by VIAN VISION (Founded by Ivan Clague) */}
        {activeTab === 'about' && <AboutPanel isCompact={isCompact} />}

        {/* Fullscreen Video Theater Overlay */}
        {videoFullscreen && currentLocalVideo && (
          <div className="fixed inset-0 z-50 flex flex-col items-center justify-center bg-black/95 p-4 backdrop-blur-md">
            <div className="mb-3 flex w-full max-w-5xl items-center justify-between">
              <span className="truncate text-sm font-semibold text-white">
                {currentLocalVideo.name}
              </span>
              <button
                onClick={() => setVideoFullscreen(false)}
                className="flex items-center gap-1.5 rounded-xl border border-white/15 bg-white/10 px-3 py-1.5 text-xs font-semibold text-white hover:bg-white/20 transition cursor-pointer"
              >
                <X className="h-4 w-4" />
                Close
              </button>
            </div>
            <video
              src={currentLocalVideo.url}
              controls
              autoPlay
              playsInline
              onPlay={() => {
                if (activeSourceRef.current !== 'none') stopAudio();
              }}
              className="max-h-[82vh] w-full max-w-5xl rounded-2xl bg-black shadow-2xl"
            />
          </div>
        )}
      </div>
    </aside>
  );
};
