import { useState, useCallback, useEffect, useRef } from 'react';
import {
  ChevronLeft,
  ChevronRight,
  Lightbulb,
  DoorOpen,
  PackageOpen,
  Car,
  Gauge,
  Navigation,
  Radio,
  Volume2,
  VolumeX,
  Flame,
  Camera,
  Play,
  Pause,
  ParkingSquare,
  Mic,
  Coffee,
  Hand,
  Info,
  Wrench,
  Sparkles,
  X,
  Bluetooth,
  Wifi,
  Fuel,
  Palette,
  Menu,
  PanelRightClose,
  PanelRightOpen,
} from 'lucide-react';
import { CarScene, type CarHotspotState, type CameraPreset, type LayoutMode } from './components/CarScene';
import {
  DEFAULT_THEATRE_VISUAL_CONFIG,
  type TheatreVisualConfig,
} from './components/TheatreVisualizer3D';
import { MenuStrip, type TabKey, type MediaMode } from './components/MenuStrip';
import { ObsidianLuxeCockpit } from './components/ObsidianLuxeCockpit';
import { AgamaCockpit, type AgamaHubMode } from './components/AgamaCockpit';
import { VoltMobileCockpit } from './components/VoltMobileCockpit';
import { VividCockpit } from './components/VividCockpit';
import { VoiceAssistantOverlay } from './components/VoiceAssistantOverlay';
import { loadStoredTheme, THEME_STORAGE_KEY, type DashboardTheme } from './types/theme';
import { MobileLandingOverlay } from './components/MobileLandingOverlay';
import type { CabinCamControlApi } from './components/CabinCamPanel';
import type { DetectedGesture } from './utils/cabinVision';
import {
  KENT_FALLBACK_CAMERAS,
  fetchNearbySpeedCameras,
  haversineMeters,
  playSpeedCameraChime,
  type SpeedCamera,
} from './utils/speedCameras';
import { QASHQAI_DASHBOARD_HOTSPOTS, QASHQAI_ENGINE_HOTSPOTS } from './data/qashqaiData';
import { speakReply } from './utils/voiceAssistant';

type Gear = 'P' | 'R' | 'N' | 'D';
type DriveMode = 'Eco' | 'Comfort' | 'Sport';

export interface ParkedPin {
  coords: string;
  savedAt: string;
}

const HOTSPOT_TO_PRESET: Record<keyof CarHotspotState, CameraPreset> = {
  headlights: 'lights',
  doorsOpen: 'doors',
  trunkOpen: 'trunk',
};

const WESTWOOD_CROSS_LAT = 51.3563;
const WESTWOOD_CROSS_LON = 1.3917;

function detectLayoutMode(): LayoutMode {
  if (typeof window === 'undefined') return 'horizontal-tablet';
  const w = window.innerWidth;
  const h = window.innerHeight;
  if (h > w && w < 900) return 'vertical-mobile';
  if (w >= h && h < 520) return 'horizontal-mobile';
  return 'horizontal-tablet';
}

const MAIN_INTERIOR_BG =
  'https://parkers-images.bauersecure.com/wp-images/3183/main-interior/930x620/nmgb_431_09.jpg';

const MAIN_ENGINE_BG = 'images/qashqai-engine-bay.jpg';

const SECTION_LABELS: Record<TabKey, string> = {
  overview: 'Vehicle Overview',
  carInfo: 'Car Information',
  navigation: 'Navigation',
  media: 'Media & Radio',
  interior: 'the Interior',
  engine: 'the Engine Bay',
  camera: 'Cabin Cam',
  about: 'DriveSmart',
};

interface DockExpandButtonProps {
  label: string;
  ariaLabel: string;
  title: string;
  active: boolean;
  compact?: boolean;
  activeClassName?: string;
  inactiveClassName?: string;
  liveDotColor?: string;
  onClick: () => void;
  children: React.ReactNode;
}

function DockExpandButton({
  label,
  ariaLabel,
  title,
  active,
  compact = false,
  activeClassName = 'bg-white text-black',
  inactiveClassName = 'text-zinc-400 hover:bg-white/10 hover:text-white',
  liveDotColor,
  onClick,
  children,
}: DockExpandButtonProps) {
  return (
    <button
      type="button"
      onClick={onClick}
      className={`group relative inline-flex ${
        compact ? 'h-8 px-2' : 'h-9 px-2.5'
      } items-center justify-center rounded-xl transition-all duration-200 cursor-pointer ${
        active ? activeClassName : inactiveClassName
      }`}
      title={title}
      aria-label={ariaLabel}
    >
      {children}
      <span
        className={`overflow-hidden whitespace-nowrap text-[11px] font-semibold transition-all duration-200 ${
          active
            ? 'ml-1.5 max-w-[84px] opacity-100'
            : 'ml-0 max-w-0 opacity-0 group-hover:ml-1.5 group-hover:max-w-[84px] group-hover:opacity-100 group-active:ml-1.5 group-active:max-w-[84px] group-active:opacity-100'
        }`}
      >
        {label}
      </span>
      {liveDotColor && (
        <span
          className={`absolute right-1.5 top-1.5 h-1.5 w-1.5 rounded-full ${liveDotColor} animate-pulse`}
        />
      )}
    </button>
  );
}

export function App() {
  const [layoutMode, setLayoutMode] = useState<LayoutMode>(detectLayoutMode);
  const [showMobileLanding, setShowMobileLanding] = useState<boolean>(
    () => detectLayoutMode() !== 'horizontal-tablet'
  );
  const [hotspotState, setHotspotState] = useState<CarHotspotState>({
    headlights: true,
    doorsOpen: false,
    trunkOpen: false,
  });
  const [activeTab, setActiveTab] = useState<TabKey>('navigation');
  const [interiorBgUrl, setInteriorBgUrl] = useState<string>(MAIN_INTERIOR_BG);
  const [activeDashHotspotId, setActiveDashHotspotId] = useState<string>(
    QASHQAI_DASHBOARD_HOTSPOTS[0].id
  );
  const [activeEngineHotspotId, setActiveEngineHotspotId] = useState<string>(
    QASHQAI_ENGINE_HOTSPOTS[0].id
  );
  const [geminiPrompt, setGeminiPrompt] = useState<{ tab: TabKey; text: string } | null>(null);
  const geminiTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const [cameraPreset, setCameraPreset] = useState<CameraPreset>('overview');
  const [presetTrigger, setPresetTrigger] = useState<number>(1);
  const [menuCollapsed, setMenuCollapsed] = useState<boolean>(true);
  const [navFullscreen, setNavFullscreen] = useState<boolean>(false);
  const [classicDrawerOpen, setClassicDrawerOpen] = useState<boolean>(false);
  const [classicNow, setClassicNow] = useState<Date>(() => new Date());
  const [theme, setTheme] = useState<DashboardTheme>(loadStoredTheme);
  const [agamaHubMode, setAgamaHubMode] = useState<AgamaHubMode>('nissan');

  useEffect(() => {
    const id = setInterval(() => setClassicNow(new Date()), 15000);
    return () => clearInterval(id);
  }, []);

  useEffect(() => {
    try {
      localStorage.setItem(THEME_STORAGE_KEY, theme);
    } catch {
      // Ignore storage errors
    }
  }, [theme]);

  const handleToggleTheme = useCallback(() => {
    setTheme((t) =>
      t === 'obsidian-luxe'
        ? 'classic'
        : t === 'classic'
          ? 'agama'
          : t === 'agama'
            ? 'volt'
            : t === 'volt'
              ? 'vivid'
              : 'obsidian-luxe'
    );
  }, []);

  // Tesla-style driving HUD state
  const [gear, setGear] = useState<Gear>('D');
  const [driveMode, setDriveMode] = useState<DriveMode>('Comfort');
  const [gpsSpeedMph, setGpsSpeedMph] = useState<number | null>(null);
  const [gpsActive, setGpsActive] = useState<boolean>(false);
  const [gpsCoords, setGpsCoords] = useState<string | null>(null);
  const [nightDim, setNightDim] = useState<boolean>(false);

  // Speed Camera Radar state
  const [cameras, setCameras] = useState<SpeedCamera[]>(KENT_FALLBACK_CAMERAS);
  const [nearestCamera, setNearestCamera] = useState<{ camera: SpeedCamera; meters: number } | null>(
    null
  );
  const lastChimedCamRef = useRef<string | null>(null);

  // Reverse Camera feed ref
  const reverseVideoRef = useRef<HTMLVideoElement | null>(null);
  const [reverseCamActive, setReverseCamActive] = useState<boolean>(false);
  const [reverseCamError, setReverseCamError] = useState<string | null>(null);

  // Where Did I Park auto-pin
  const [parkedPin, setParkedPin] = useState<ParkedPin | null>(() => {
    try {
      const raw = localStorage.getItem('qashqai_parked_pin');
      return raw ? (JSON.parse(raw) as ParkedPin) : null;
    } catch {
      return null;
    }
  });

  // Bottom dock climate & audio state
  const [driverTemp, setDriverTemp] = useState<number>(21.5);
  const [passengerTemp, setPassengerTemp] = useState<number>(22.0);
  const [driverSeatHeat, setDriverSeatHeat] = useState<boolean>(false);
  const [passengerSeatHeat, setPassengerSeatHeat] = useState<boolean>(false);
  const [volume, setVolume] = useState<number>(80);
  const [radioLive, setRadioLive] = useState<boolean>(false);
  const [nowPlayingLabel, setNowPlayingLabel] = useState<string>('BBC Radio 1Xtra');
  const [isAudioPlaying, setIsAudioPlaying] = useState<boolean>(false);
  const [mediaTheatreMode, setMediaTheatreMode] = useState<boolean>(false);
  const [theatreMediaMode, setTheatreMediaMode] = useState<'radio' | 'spotify'>('radio');
  const [theatreResetCamTrigger, setTheatreResetCamTrigger] = useState<number>(0);
  const [theatreVisualConfig, setTheatreVisualConfig] = useState<TheatreVisualConfig>(() => {
    try {
      const raw = localStorage.getItem('qashqai_theatre_visual_v1');
      if (raw) {
        return { ...DEFAULT_THEATRE_VISUAL_CONFIG, ...(JSON.parse(raw) as Partial<TheatreVisualConfig>) };
      }
    } catch {
      // Ignore storage errors
    }
    return DEFAULT_THEATRE_VISUAL_CONFIG;
  });
  const toggleMiniPlayRef = useRef<(() => void) | null>(null);
  const jumpToParkedRef = useRef<((coords: string) => void) | null>(null);
  const playStationRef = useRef<((stationId: string) => void) | null>(null);
  const navigateToRef = useRef<((query: string, label?: string) => void) | null>(null);
  const skipMediaRef = useRef<((dir: 1 | -1) => string) | null>(null);
  const openMediaModeRef = useRef<((mode: MediaMode) => void) | null>(null);
  const cabinCamApiRef = useRef<CabinCamControlApi | null>(null);

  // Tablet Front Camera (Cabin Cam) state
  const [cabinCamActive, setCabinCamActive] = useState<boolean>(false);
  const [gestureToast, setGestureToast] = useState<string | null>(null);
  const [fatigueBannerOpen, setFatigueBannerOpen] = useState<boolean>(false);
  const gestureTimerRef = useRef<number | null>(null);

  const handleCabinGesture = useCallback((gesture: DetectedGesture) => {
    let message = '';
    if (gesture === 'palm-hold') {
      toggleMiniPlayRef.current?.();
      message = 'Palm Hold → Play / Pause';
    } else if (gesture === 'wave-right') {
      const nextLabel = skipMediaRef.current?.(1) ?? 'Next';
      message = `Wave Right → ${nextLabel}`;
    } else {
      const prevLabel = skipMediaRef.current?.(-1) ?? 'Previous';
      message = `Wave Left → ${prevLabel}`;
    }
    setGestureToast(message);
    if (gestureTimerRef.current !== null) window.clearTimeout(gestureTimerRef.current);
    gestureTimerRef.current = window.setTimeout(() => setGestureToast(null), 2400);
  }, []);

  // Voice AI Assistant state + radio volume ducking
  const [assistantOpen, setAssistantOpen] = useState<boolean>(false);
  const [wakeWordActive, setWakeWordActive] = useState<boolean>(false);
  const preDuckVolumeRef = useRef<number | null>(null);

  const handleDuckAudio = useCallback((ducked: boolean) => {
    if (ducked) {
      setVolume((curr) => {
        if (preDuckVolumeRef.current === null) {
          preDuckVolumeRef.current = curr;
        }
        return Math.min(curr, 15);
      });
    } else if (preDuckVolumeRef.current !== null) {
      const restore = preDuckVolumeRef.current;
      preDuckVolumeRef.current = null;
      setVolume(restore);
    }
  }, []);

  // Update layout mode on window resize or device orientation change
  useEffect(() => {
    const handleResize = () => {
      const next = detectLayoutMode();
      setLayoutMode(next);
      if (next === 'horizontal-tablet') {
        setShowMobileLanding(false);
        setCameraPreset((prev) => (prev === 'landing' ? 'navigation' : prev));
      }
    };
    window.addEventListener('resize', handleResize);
    window.addEventListener('orientationchange', handleResize);
    return () => {
      window.removeEventListener('resize', handleResize);
      window.removeEventListener('orientationchange', handleResize);
    };
  }, []);

  // Screen Wake Lock so tablet doesn't sleep while driving
  useEffect(() => {
    let sentinel: WakeLockSentinel | null = null;
    const requestWakeLock = async () => {
      try {
        if ('wakeLock' in navigator) {
          sentinel = await navigator.wakeLock.request('screen');
        }
      } catch {
        // Wake lock not permitted or unsupported
      }
    };
    requestWakeLock();
    const onVis = () => {
      if (document.visibilityState === 'visible') requestWakeLock();
    };
    document.addEventListener('visibilitychange', onVis);
    return () => {
      document.removeEventListener('visibilitychange', onVis);
      sentinel?.release().catch(() => {});
    };
  }, []);

  // Fetch nearby UK speed cameras around Westwood Cross or live GPS
  useEffect(() => {
    const lat = gpsCoords ? parseFloat(gpsCoords.split(',')[0]) : WESTWOOD_CROSS_LAT;
    const lon = gpsCoords ? parseFloat(gpsCoords.split(',')[1]) : WESTWOOD_CROSS_LON;
    fetchNearbySpeedCameras(lat, lon).then((list) => {
      setCameras(list);
    });
  }, [gpsCoords]);

  // Compute nearest speed camera & chime when approaching (< 450m)
  useEffect(() => {
    const lat = gpsCoords ? parseFloat(gpsCoords.split(',')[0]) : WESTWOOD_CROSS_LAT;
    const lon = gpsCoords ? parseFloat(gpsCoords.split(',')[1]) : WESTWOOD_CROSS_LON;
    if (cameras.length === 0) return;

    let best: { camera: SpeedCamera; meters: number } | null = null;
    for (const cam of cameras) {
      const m = haversineMeters(lat, lon, cam.lat, cam.lon);
      if (!best || m < best.meters) best = { camera: cam, meters: m };
    }
    setNearestCamera(best);

    if (best && best.meters <= 450 && gear === 'D' && lastChimedCamRef.current !== best.camera.id) {
      lastChimedCamRef.current = best.camera.id;
      playSpeedCameraChime();
    }
  }, [cameras, gpsCoords, gear]);

  // Live GPS speed & location tracking
  useEffect(() => {
    if (!gpsActive || !('geolocation' in navigator)) return;
    const watchId = navigator.geolocation.watchPosition(
      (pos) => {
        const mps = pos.coords.speed;
        if (mps !== null && !Number.isNaN(mps)) {
          setGpsSpeedMph(Math.max(0, Math.round(mps * 2.23694)));
        }
        setGpsCoords(`${pos.coords.latitude.toFixed(5)},${pos.coords.longitude.toFixed(5)}`);
      },
      () => {
        setGpsActive(false);
      },
      { enableHighAccuracy: true, maximumAge: 2000 }
    );
    return () => navigator.geolocation.clearWatch(watchId);
  }, [gpsActive]);

  // Reverse camera stream management when gear === 'R'
  useEffect(() => {
    if (gear !== 'R' || !reverseCamActive) {
      const video = reverseVideoRef.current;
      if (video && video.srcObject) {
        const stream = video.srcObject as MediaStream;
        stream.getTracks().forEach((t) => t.stop());
        video.srcObject = null;
      }
      return;
    }

    let cancelled = false;
    navigator.mediaDevices
      ?.getUserMedia({ video: { facingMode: 'environment' }, audio: false })
      .then((stream) => {
        if (cancelled) {
          stream.getTracks().forEach((t) => t.stop());
          return;
        }
        setReverseCamError(null);
        if (reverseVideoRef.current) {
          reverseVideoRef.current.srcObject = stream;
        }
      })
      .catch(() => {
        if (!cancelled) {
          setReverseCamError('No reverse/USB camera detected');
        }
      });

    return () => {
      cancelled = true;
    };
  }, [gear, reverseCamActive]);

  const handleSelectCameraPreset = useCallback((preset: CameraPreset) => {
    setCameraPreset(preset);
    setPresetTrigger((n) => n + 1);
  }, []);

  const handleSelectTab = useCallback(
    (tab: TabKey) => {
      setActiveTab(tab);
      if (tab !== 'navigation') setNavFullscreen(false);
      if (tab !== 'media') setMediaTheatreMode(false);
      if (menuCollapsed) setMenuCollapsed(false);
      handleSelectCameraPreset(
        tab === 'camera' || tab === 'about' || tab === 'engine' ? 'overview' : tab
      );
      const text = `Ivan, what would you like to know about ${SECTION_LABELS[tab]}?`;
      setGeminiPrompt({ tab, text });
      if (geminiTimerRef.current) clearTimeout(geminiTimerRef.current);
      geminiTimerRef.current = setTimeout(() => setGeminiPrompt(null), 6500);
      speakReply(text);
    },
    [menuCollapsed, handleSelectCameraPreset]
  );

  const handleToggleHotspot = useCallback((key: keyof CarHotspotState) => {
    setHotspotState((prev) => ({
      ...prev,
      [key]: !prev[key],
    }));
    setCameraPreset(HOTSPOT_TO_PRESET[key]);
    setPresetTrigger((n) => n + 1);
  }, []);

  const saveParkedLocation = useCallback(() => {
    const coords = gpsCoords || `${WESTWOOD_CROSS_LAT},${WESTWOOD_CROSS_LON}`;
    const pin: ParkedPin = {
      coords,
      savedAt: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
    };
    setParkedPin(pin);
    try {
      localStorage.setItem('qashqai_parked_pin', JSON.stringify(pin));
    } catch {
      // Ignore storage quota errors
    }
  }, [gpsCoords]);

  const handleSelectGear = (nextGear: Gear) => {
    setGear(nextGear);
    if (nextGear === 'D') {
      setReverseCamActive(false);
      handleSelectCameraPreset('navigation');
    } else if (nextGear === 'R') {
      handleSelectCameraPreset('trunk');
    } else if (nextGear === 'P') {
      setReverseCamActive(false);
      saveParkedLocation();
      handleSelectCameraPreset('overview');
    }
  };

  const displayedSpeed =
    gear === 'P' || gear === 'N'
      ? 0
      : gpsSpeedMph !== null
        ? gpsSpeedMph
        : gear === 'R'
          ? 5
          : driveMode === 'Sport'
            ? 40
            : driveMode === 'Eco'
              ? 28
              : 30;

  const activeCameraLimit = nearestCamera?.camera.maxspeed ?? 30;
  const isOverSpeed = gear === 'D' && displayedSpeed > activeCameraLimit;
  const showLaneLines = false;

  const isLuxe = theme === 'obsidian-luxe';
  const isAgama = theme === 'agama';
  const isVolt = theme === 'volt';
  const isVivid = theme === 'vivid';

  const menuStripNode = (
    <MenuStrip
      activeTab={activeTab}
      onSelectTab={handleSelectTab}
      hotspotState={hotspotState}
      onToggleHotspot={handleToggleHotspot}
      isCollapsed={menuCollapsed}
      onToggleCollapse={() => setMenuCollapsed((c) => !c)}
      volume={volume}
      onChangeVolume={setVolume}
      onRadioLiveChange={setRadioLive}
      onMediaStateChange={(label, playing) => {
        setNowPlayingLabel(label);
        setIsAudioPlaying(playing);
      }}
      onRegisterMiniPlayToggle={(fn) => {
        toggleMiniPlayRef.current = fn;
      }}
      onRegisterJumpToCoords={(fn) => {
        jumpToParkedRef.current = fn;
      }}
      onRegisterPlayStation={(fn) => {
        playStationRef.current = fn;
      }}
      onRegisterNavigateTo={(fn) => {
        navigateToRef.current = fn;
      }}
      onRegisterSkipMedia={(fn) => {
        skipMediaRef.current = fn;
      }}
      onRegisterOpenMediaMode={(fn) => {
        openMediaModeRef.current = fn;
      }}
      gpsCoords={gpsActive ? gpsCoords : null}
      isOverSpeed={isOverSpeed}
      nearestCamera={nearestCamera}
      speedLimit={activeCameraLimit}
      parkedPin={parkedPin}
      onSaveParkedPin={saveParkedLocation}
      layoutMode={layoutMode}
      gear={gear}
      speedMph={displayedSpeed}
      cabinCamActive={cabinCamActive}
      interiorBgUrl={interiorBgUrl}
      onSelectInteriorBg={setInteriorBgUrl}
      activeDashHotspotId={activeDashHotspotId}
      onSelectDashHotspot={setActiveDashHotspotId}
      activeEngineHotspotId={activeEngineHotspotId}
      onSelectEngineHotspot={setActiveEngineHotspotId}
      onCabinCamActiveChange={setCabinCamActive}
      onCabinGesture={handleCabinGesture}
      onAutoNightDim={setNightDim}
      onFatigueAlert={() => setFatigueBannerOpen(true)}
      onRegisterCabinCamControl={(api) => {
        cabinCamApiRef.current = api;
      }}
      theme={theme}
      onToggleTheme={handleToggleTheme}
      isNavFullscreen={navFullscreen}
      onToggleNavFullscreen={() => setNavFullscreen((f) => !f)}
      theatreMode={isLuxe && mediaTheatreMode && activeTab === 'media'}
      onToggleTheatreMode={() => {
        setMediaTheatreMode((prev) => {
          const next = !prev;
          handleSelectCameraPreset(next ? 'theatre' : 'media');
          return next;
        });
      }}
      theatreVisualConfig={theatreVisualConfig}
      onChangeTheatreVisualConfig={(next) => {
        setTheatreVisualConfig(next);
        try {
          localStorage.setItem('qashqai_theatre_visual_v1', JSON.stringify(next));
        } catch {
          // Ignore storage quota errors
        }
      }}
      onResetTheatreCamera={() => setTheatreResetCamTrigger((n) => n + 1)}
      onMediaModeChange={(mode) => {
        setTheatreMediaMode(mode === 'spotify' ? 'spotify' : 'radio');
      }}
    />
  );

  const isMediaTheatreActive =
    isLuxe && mediaTheatreMode && activeTab === 'media' && !menuCollapsed && !showMobileLanding;

  return (
    <div
      data-theme={theme}
      className="relative h-screen w-screen overflow-hidden bg-black font-sans select-none"
    >
      {/* Pure dark studio spotlight atmosphere */}
      <div
        className="pointer-events-none fixed inset-0"
        style={{
          background: isLuxe
            ? 'radial-gradient(ellipse 60% 60% at 50% 42%, rgba(212, 180, 131, 0.1) 0%, rgba(16, 15, 13, 0.72) 55%, #000000 100%)'
            : 'radial-gradient(ellipse 52% 62% at 24% 20%, rgba(186, 210, 235, 0.14) 0%, rgba(15, 23, 42, 0.22) 42%, rgba(2, 3, 5, 0.94) 78%, #000000 100%)',
        }}
      />

      {/* Full-Bleed 3D Car Stage */}
      <main
        className={`${
          isVivid && !showMobileLanding && menuCollapsed && layoutMode !== 'vertical-mobile'
            ? 'pointer-events-none relative z-30 h-full w-full pb-0'
            : `relative z-10 h-full w-full ${
                showMobileLanding
                  ? 'pb-0'
                  : isLuxe
                    ? 'pb-24'
                    : layoutMode === 'horizontal-mobile'
                      ? 'pb-11'
                      : layoutMode === 'vertical-mobile'
                        ? 'pb-12'
                        : 'pb-14'
              }`
        }`}
      >
        <section
          className={`absolute z-10 transition-all duration-300 ${
            isVivid && !showMobileLanding && menuCollapsed && layoutMode !== 'vertical-mobile'
              ? 'vivid-car-stage pointer-events-auto top-[39%] bottom-[132px] left-[33.8%] right-[33.8%]'
              : isLuxe && !showMobileLanding && menuCollapsed && layoutMode !== 'vertical-mobile'
                ? 'top-9 bottom-4 left-[34%] right-3 sm:left-[58%] sm:right-5'
                : 'inset-0'
          }`}
        >
          <CarScene
            hotspotState={hotspotState}
            onToggleHotspot={handleToggleHotspot}
            cameraPreset={
              isMediaTheatreActive ? 'theatre' : showMobileLanding ? 'landing' : cameraPreset
            }
            presetTrigger={presetTrigger}
            menuCollapsed={menuCollapsed}
            showLaneLines={showLaneLines && !showMobileLanding && !(isLuxe && menuCollapsed)}
            layoutMode={layoutMode}
            cinematicMusicMode={
              activeTab === 'media' && isAudioPlaying && !showMobileLanding && !isMediaTheatreActive
            }
            theme={theme}
            theatreMode={isMediaTheatreActive}
            theatreAudioPlaying={isAudioPlaying}
            theatreVisualConfig={theatreVisualConfig}
            theatreResetCamTrigger={theatreResetCamTrigger}
          />
          {activeTab === 'interior' && !showMobileLanding && (
            <div className="pointer-events-none absolute inset-0 z-10 bg-black">
              <img
                src={interiorBgUrl}
                alt="Nissan Qashqai J10 interior"
                className="h-full w-full object-cover object-center"
              />
              <div
                className="absolute inset-0"
                style={{
                  background:
                    'linear-gradient(180deg, rgba(0,0,0,0.45) 0%, rgba(0,0,0,0.12) 35%, rgba(0,0,0,0.2) 72%, rgba(0,0,0,0.65) 100%)',
                }}
              />
              {interiorBgUrl === MAIN_INTERIOR_BG &&
                QASHQAI_DASHBOARD_HOTSPOTS.map((spot) => {
                  const isSelected = activeDashHotspotId === spot.id;
                  return (
                    <button
                      key={spot.id}
                      type="button"
                      onClick={() => {
                        setActiveDashHotspotId(spot.id);
                        if (menuCollapsed) setMenuCollapsed(false);
                      }}
                      style={{ left: `${spot.xPct}%`, top: `${spot.yPct}%` }}
                      className={`pointer-events-auto absolute -translate-x-1/2 -translate-y-1/2 flex h-7 w-7 items-center justify-center rounded-full border transition cursor-pointer ${
                        isSelected
                          ? 'scale-110 border-white bg-white text-black shadow-[0_0_16px_rgba(255,255,255,0.85)]'
                          : 'border-white/70 bg-black/70 text-white hover:scale-110 hover:bg-white hover:text-black'
                      }`}
                      title={spot.label}
                      aria-label={`Inspect ${spot.label}`}
                    >
                      <span className="text-[11px] font-bold">i</span>
                    </button>
                  );
                })}
            </div>
          )}
          {activeTab === 'engine' && !showMobileLanding && (
            <div className="pointer-events-none absolute inset-x-0 top-14 bottom-44 z-10 flex items-center justify-center bg-black px-4 py-2">
              <div className="relative h-full max-h-full max-w-full aspect-[4/3] overflow-hidden rounded-2xl border border-white/10 shadow-2xl">
                <img
                  src={MAIN_ENGINE_BG}
                  alt="Nissan Qashqai J10 1.5 dCi Engine Bay"
                  className="h-full w-full object-contain"
                />
                {QASHQAI_ENGINE_HOTSPOTS.map((spot) => {
                  const isSelected = activeEngineHotspotId === spot.id;
                  return (
                    <button
                      key={spot.id}
                      type="button"
                      onClick={() => {
                        setActiveEngineHotspotId(spot.id);
                        if (menuCollapsed) setMenuCollapsed(false);
                      }}
                      style={{ left: `${spot.xPct}%`, top: `${spot.yPct}%` }}
                      className={`pointer-events-auto absolute -translate-x-1/2 -translate-y-1/2 flex h-7 w-7 items-center justify-center rounded-full border transition cursor-pointer ${
                        isSelected
                          ? 'scale-110 border-white bg-white text-black shadow-[0_0_16px_rgba(255,255,255,0.85)]'
                          : 'border-white/80 bg-black/75 text-white hover:scale-110 hover:bg-white hover:text-black'
                      }`}
                      title={spot.label}
                      aria-label={`Inspect ${spot.label}`}
                    >
                      <span className="text-[11px] font-bold">i</span>
                    </button>
                  );
                })}
              </div>
            </div>
          )}
        </section>

        {/* Driving HUD Overlay (Speed Camera Radar & Reverse Assist) */}
        <section
          className={`pointer-events-none absolute top-9 left-0 z-20 flex flex-col items-center transition-all duration-300 ${
            showMobileLanding || isAgama || isVolt || ((isLuxe || isVivid) && gear !== 'R')
              ? 'hidden'
              : ''
          } ${
            layoutMode === 'vertical-mobile'
              ? 'w-full pt-2 px-3'
              : layoutMode === 'horizontal-mobile'
                ? menuCollapsed
                  ? 'w-full max-w-[300px] pt-2 px-3'
                  : 'w-[35%] min-w-[200px] pt-2 px-3'
                : menuCollapsed
                  ? 'w-full max-w-[360px] pt-4 px-5'
                  : 'w-[38%] min-w-[260px] pt-4 px-5'
          }`}
        >
          {/* Top-left status indicators */}
          <div
            className={`pointer-events-auto flex w-full items-center justify-between ${
              layoutMode === 'horizontal-tablet' ? 'mb-2' : 'mb-1'
            }`}
          >
            <div className="flex items-center gap-1.5">
              {cabinCamActive && (
                <button
                  type="button"
                  onClick={() => handleSelectTab('camera')}
                  className="inline-flex items-center gap-1 rounded-lg border border-red-400/40 bg-red-500/15 px-1.5 py-1 text-[10px] font-bold text-red-300 transition hover:bg-red-500/25 cursor-pointer"
                  title="Cabin Cam Active"
                  aria-label="Cabin Cam Live Indicator"
                >
                  <span className="h-1.5 w-1.5 rounded-full bg-red-500 animate-pulse" />
                  <span>CAM</span>
                </button>
              )}
            </div>

          </div>



          {/* Parked Car Pin Quick Chip when in P */}
          {gear === 'P' && parkedPin && (
            <button
              type="button"
              onClick={() => {
                setActiveTab('navigation');
                if (menuCollapsed) setMenuCollapsed(false);
                jumpToParkedRef.current?.(parkedPin.coords);
              }}
              className="pointer-events-auto mt-3 inline-flex items-center gap-1.5 rounded-full border border-emerald-400/30 bg-emerald-950/60 px-3 py-1 text-[11px] font-medium text-emerald-200 backdrop-blur-md hover:bg-emerald-900/70 transition cursor-pointer"
            >
              <ParkingSquare className="h-3.5 w-3.5 text-emerald-400" />
              <span>Parked @ {parkedPin.savedAt} • View Pin</span>
            </button>
          )}

          {/* Reverse Assist / Live Camera Overlay when in R */}
          {gear === 'R' && (
            <div className="pointer-events-auto mt-3 w-full max-w-[290px] overflow-hidden rounded-2xl border border-amber-400/40 bg-black/85 p-2.5 backdrop-blur-xl shadow-2xl">
              <div className="flex items-center justify-between mb-2">
                <span className="text-[11px] font-bold uppercase tracking-wider text-amber-300">
                  Reverse Assist
                </span>
                <button
                  type="button"
                  onClick={() => setReverseCamActive((v) => !v)}
                  className="rounded-lg border border-white/15 bg-white/10 px-2 py-0.5 text-[10px] font-semibold text-white hover:bg-white/20 transition cursor-pointer"
                >
                  {reverseCamActive ? 'Stop Cam' : 'Live Cam'}
                </button>
              </div>
              {reverseCamActive ? (
                reverseCamError ? (
                  <div className="py-4 text-center text-[11px] text-zinc-400">{reverseCamError}</div>
                ) : (
                  <div className="relative overflow-hidden rounded-xl bg-black">
                    <video
                      ref={reverseVideoRef}
                      autoPlay
                      playsInline
                      muted
                      className="h-28 w-full object-cover"
                    />
                    <svg viewBox="0 0 200 80" className="pointer-events-none absolute inset-0 h-full w-full">
                      <path d="M 35 78 L 65 20" stroke="#facc15" strokeWidth="2.5" fill="none" opacity="0.8" />
                      <path d="M 165 78 L 135 20" stroke="#facc15" strokeWidth="2.5" fill="none" opacity="0.8" />
                      <path d="M 65 20 L 135 20" stroke="#ef4444" strokeWidth="2" strokeDasharray="5 4" fill="none" />
                    </svg>
                  </div>
                )
              ) : (
                <div className="flex flex-col items-center py-2">
                  <svg viewBox="0 0 180 48" className="h-10 w-40">
                    <path d="M 30 10 Q 90 38 150 10" stroke="#22c55e" strokeWidth="3" fill="none" opacity="0.7" />
                    <path d="M 48 18 Q 90 36 132 18" stroke="#facc15" strokeWidth="3" fill="none" opacity="0.85" />
                    <path d="M 66 26 Q 90 36 114 26" stroke="#ef4444" strokeWidth="3" fill="none" />
                  </svg>
                  <span className="text-[10px] text-zinc-400">Rear Ultrasonic Arcs Active</span>
                </div>
              )}
            </div>
          )}
        </section>

        {/* Classic Thin Full-Width Top Status Bar (Obsidian-style, transparent, no duplicate nav tabs) */}
        {!isLuxe && !isAgama && !isVolt && !isVivid && !showMobileLanding && (
          <header className="fixed top-0 inset-x-0 z-30 flex h-9 items-center justify-between px-3 sm:px-5 text-xs text-zinc-200">
            <div className="flex items-center gap-2.5 min-w-0">
              <span className="font-semibold tabular-nums text-white whitespace-nowrap">
                {classicNow.toLocaleTimeString('en-US', { hour: '2-digit', minute: '2-digit', hour12: true })}
              </span>
              <span className="hidden sm:inline text-zinc-400 whitespace-nowrap">
                {classicNow.toLocaleDateString('en-US', { weekday: 'short', month: 'short', day: 'numeric' })}
              </span>
              <span className="inline-flex items-center gap-1 font-semibold text-emerald-400 shrink-0">
                <Fuel className="h-3.5 w-3.5" />
                76%
              </span>
              <span className="hidden md:inline font-semibold tracking-wide text-white truncate">
                NISSAN QASHQAI
              </span>
              <span className="hidden sm:inline rounded bg-[#facc15] px-1.5 py-0.5 text-[10px] font-black tracking-wider text-zinc-950 shrink-0">
                WG62 HJC
              </span>
            </div>

            <div className="flex items-center gap-2 shrink-0">
              <div className="flex items-baseline gap-1 whitespace-nowrap">
                <span className={`font-semibold tabular-nums ${isOverSpeed ? 'text-red-400' : 'text-white'}`}>
                  {displayedSpeed}
                </span>
                <span className="text-[9px] font-medium uppercase tracking-widest text-zinc-400">mph</span>
              </div>
              <Bluetooth className="hidden sm:block h-3.5 w-3.5 text-sky-400" />
              <Wifi className="hidden sm:block h-3.5 w-3.5 text-zinc-300" />
              <span className="hidden sm:inline text-[11px] text-zinc-400">11°C</span>
              <button
                type="button"
                onClick={handleToggleTheme}
                className="flex h-6 items-center gap-1 rounded-lg border border-white/15 bg-white/[0.08] px-2 text-[10px] font-semibold text-zinc-200 hover:bg-white/15 hover:text-white transition cursor-pointer"
                aria-label="Switch UI Theme"
                title="Switch to Obsidian Luxe Theme"
              >
                <Palette className="h-3 w-3" />
                <span>Classic</span>
              </button>
              <button
                type="button"
                onClick={() => handleSelectTab(activeTab === 'about' ? 'overview' : 'about')}
                className={`flex h-6 w-6 items-center justify-center rounded-lg border transition cursor-pointer ${
                  activeTab === 'about' && !menuCollapsed
                    ? 'border-sky-400/50 bg-sky-500/25 text-sky-200'
                    : 'border-white/10 bg-white/[0.06] text-zinc-300 hover:bg-white/15 hover:text-white'
                }`}
                aria-label="About DriveSmart"
                title="About DriveSmart"
              >
                <Info className="h-3.5 w-3.5" />
              </button>
              <button
                type="button"
                onClick={() => setMenuCollapsed((c) => !c)}
                className="flex h-6 w-6 items-center justify-center rounded-lg border border-white/10 bg-white/[0.06] text-zinc-300 hover:bg-white/15 hover:text-white transition cursor-pointer"
                aria-label={menuCollapsed ? 'Expand side panel' : 'Minimize side panel'}
                title={menuCollapsed ? 'Expand Panel' : 'Minimize Panel'}
              >
                {menuCollapsed ? <PanelRightOpen className="h-3.5 w-3.5" /> : <PanelRightClose className="h-3.5 w-3.5" />}
              </button>
            </div>
          </header>
        )}

        {/* Infotainment Panel (Classic Split-screen; Luxe/AGAMA/Volt/Vivid host menuStripNode directly) */}
        {(isLuxe || isAgama || isVolt || isVivid) && !showMobileLanding ? null : (
          <section
            className={`absolute z-20 flex flex-col origin-bottom transition-all duration-300 ease-[cubic-bezier(0.22,1,0.36,1)] ${
              showMobileLanding ? 'hidden' : ''
            } ${
              menuCollapsed
                ? 'pointer-events-none translate-y-[85%] scale-75 opacity-0'
                : 'pointer-events-none translate-y-0 scale-100 opacity-100'
            } ${
              activeTab === 'carInfo' || activeTab === 'engine'
                ? 'top-9 inset-x-0 p-2 lg:p-3'
                : activeTab === 'navigation' && navFullscreen && !menuCollapsed
                  ? layoutMode === 'vertical-mobile'
                    ? 'inset-x-0 top-9 bottom-12 justify-stretch p-1.5'
                    : layoutMode === 'horizontal-mobile'
                      ? 'inset-x-0 top-9 bottom-11 justify-stretch p-1.5'
                      : 'inset-x-0 top-9 bottom-14 justify-stretch p-2'
                  : layoutMode === 'vertical-mobile'
                    ? 'inset-x-0 top-[38%] bottom-12 justify-stretch p-2'
                    : layoutMode === 'horizontal-mobile'
                      ? `top-9 bottom-11 ${activeTab === 'interior' ? 'left-0 w-[52%]' : 'right-0 w-[65%]'} justify-stretch p-2`
                      : `top-9 bottom-14 ${activeTab === 'interior' ? 'left-0 w-[44%] max-w-[520px]' : 'right-0 w-[62%] max-w-[820px]'} justify-stretch p-3 lg:p-4`
            }`}
          >
            <div
              className={`${
                menuCollapsed ? 'pointer-events-none' : 'pointer-events-auto'
              } ${
                activeTab === 'carInfo' || activeTab === 'engine'
                  ? 'h-auto'
                  : 'h-full max-h-full overflow-y-auto'
              }`}
            >
              {menuStripNode}
            </div>
          </section>
        )}
      </main>

      {/* Obsidian Luxe Bento Cockpit */}
      {isLuxe && !showMobileLanding && (
        <ObsidianLuxeCockpit
          activeTab={activeTab}
          onSelectTab={handleSelectTab}
          menuCollapsed={menuCollapsed}
          onReturnToBentoHome={() => {
            setMediaTheatreMode(false);
            setActiveTab('overview');
            setMenuCollapsed(true);
            setCameraPreset('overview');
            setPresetTrigger((n) => n + 1);
          }}
          driverTemp={driverTemp}
          onChangeDriverTemp={setDriverTemp}
          passengerTemp={passengerTemp}
          onChangePassengerTemp={setPassengerTemp}
          nowPlayingLabel={nowPlayingLabel}
          isAudioPlaying={isAudioPlaying}
          onTogglePlay={() => toggleMiniPlayRef.current?.()}
          onSkipMedia={(dir) => {
            skipMediaRef.current?.(dir);
          }}
          cabinCamActive={cabinCamActive}
          radioLive={radioLive}
          assistantOpen={assistantOpen}
          onToggleAssistant={() => setAssistantOpen((o) => !o)}
          theme={theme}
          onToggleTheme={handleToggleTheme}
          onSelectTheme={setTheme}
          layoutMode={layoutMode}
          volume={volume}
          onChangeVolume={setVolume}
          theatreMode={isMediaTheatreActive}
          theatreMediaMode={theatreMediaMode}
          onSelectTheatreMediaMode={(mode) => {
            setTheatreMediaMode(mode);
            openMediaModeRef.current?.(mode);
          }}
          onExitTheatre={() => {
            setMediaTheatreMode(false);
            handleSelectCameraPreset('media');
          }}
          nightDim={nightDim}
          onToggleNightDim={() => setNightDim((d) => !d)}
          theatreVisualConfig={theatreVisualConfig}
          onChangeTheatreVisualConfig={(next) => {
            setTheatreVisualConfig(next);
            try {
              localStorage.setItem('qashqai_theatre_visual_v1', JSON.stringify(next));
            } catch {
              // Ignore storage quota errors
            }
          }}
        >
          {menuStripNode}
        </ObsidianLuxeCockpit>
      )}

      {/* AGAMA Radial Hub Cockpit */}
      {isAgama && !showMobileLanding && (
        <AgamaCockpit
          activeTab={activeTab}
          onSelectTab={handleSelectTab}
          onSelectMediaMode={(mode) => openMediaModeRef.current?.(mode)}
          menuCollapsed={menuCollapsed}
          onReturnToHub={() => {
            setActiveTab('overview');
            setMenuCollapsed(true);
            setCameraPreset('overview');
            setPresetTrigger((n) => n + 1);
          }}
          hubMode={agamaHubMode}
          onCycleHubMode={() => {
            setAgamaHubMode((m) =>
              m === 'nissan' ? 'car3d' : m === 'car3d' ? 'clock' : 'nissan'
            );
          }}
          nowPlayingLabel={nowPlayingLabel}
          isAudioPlaying={isAudioPlaying}
          onTogglePlay={() => toggleMiniPlayRef.current?.()}
          onSkipMedia={(dir) => {
            skipMediaRef.current?.(dir);
          }}
          nightDim={nightDim}
          onToggleNightDim={() => setNightDim((d) => !d)}
          assistantOpen={assistantOpen}
          onToggleAssistant={() => setAssistantOpen((o) => !o)}
          onToggleTheme={handleToggleTheme}
          layoutMode={layoutMode}
        >
          {menuStripNode}
        </AgamaCockpit>
      )}

      {/* Volt Vertical Mobile Cockpit */}
      {isVolt && !showMobileLanding && (
        <VoltMobileCockpit
          activeTab={activeTab}
          onSelectTab={handleSelectTab}
          menuCollapsed={menuCollapsed}
          onReturnToHome={() => {
            setActiveTab('overview');
            setMenuCollapsed(true);
            setCameraPreset('overview');
            setPresetTrigger((n) => n + 1);
          }}
          displayedSpeed={displayedSpeed}
          driverTemp={driverTemp}
          nowPlayingLabel={nowPlayingLabel}
          isAudioPlaying={isAudioPlaying}
          onTogglePlay={() => toggleMiniPlayRef.current?.()}
          onSkipMedia={(dir) => {
            skipMediaRef.current?.(dir);
          }}
          assistantOpen={assistantOpen}
          onToggleAssistant={() => setAssistantOpen((o) => !o)}
          onToggleTheme={handleToggleTheme}
          layoutMode={layoutMode}
          volume={volume}
          onChangeVolume={setVolume}
        >
          {menuStripNode}
        </VoltMobileCockpit>
      )}

      {/* Vivid 3-Column Split-Screen Cockpit */}
      {isVivid && !showMobileLanding && (
        <VividCockpit
          activeTab={activeTab}
          onSelectTab={handleSelectTab}
          menuCollapsed={menuCollapsed}
          onReturnToHome={() => {
            setActiveTab('overview');
            setMenuCollapsed(true);
            setCameraPreset('navigation');
            setPresetTrigger((n) => n + 1);
          }}
          displayedSpeed={displayedSpeed}
          speedLimit={activeCameraLimit}
          isOverSpeed={isOverSpeed}
          hotspotState={hotspotState}
          onToggleHotspot={handleToggleHotspot}
          nightDim={nightDim}
          onToggleNightDim={() => setNightDim((d) => !d)}
          driverTemp={driverTemp}
          onChangeDriverTemp={setDriverTemp}
          passengerTemp={passengerTemp}
          onChangePassengerTemp={setPassengerTemp}
          volume={volume}
          onChangeVolume={setVolume}
          nowPlayingLabel={nowPlayingLabel}
          isAudioPlaying={isAudioPlaying}
          radioLive={radioLive}
          onTogglePlay={() => toggleMiniPlayRef.current?.()}
          onSkipMedia={(dir) => {
            skipMediaRef.current?.(dir);
          }}
          assistantOpen={assistantOpen}
          onToggleAssistant={() => setAssistantOpen((o) => !o)}
          theme={theme}
          onSelectTheme={setTheme}
          onToggleTheme={handleToggleTheme}
          layoutMode={layoutMode}
        >
          {menuStripNode}
        </VividCockpit>
      )}

      {/* Gemini AI Minimalist Bottom Text Overlay (Classic only) */}
      {!isLuxe && !isAgama && !isVolt && !isVivid && geminiPrompt && !showMobileLanding && !assistantOpen && (
        <div
          className={`fixed left-3 sm:left-4 z-35 flex items-center gap-2 rounded-full border border-white/10 bg-black/55 px-3 py-1.5 backdrop-blur-md shadow-lg ${
            activeTab === 'media'
              ? 'bottom-30 sm:bottom-32'
              : activeTab === 'carInfo' || activeTab === 'engine'
                ? 'bottom-16'
                : 'bottom-16'
          }`}
          role="status"
          aria-label="Gemini AI Section Prompt"
        >
          <Sparkles className="h-3 w-3 shrink-0 text-sky-400" />
          <button
            type="button"
            onClick={() => {
              setGeminiPrompt(null);
              setAssistantOpen(true);
            }}
            className="text-[11px] font-medium text-zinc-200 hover:text-white transition cursor-pointer truncate max-w-[320px] sm:max-w-[420px]"
            title="Tap to ask Gemini"
          >
            {geminiPrompt.text}
          </button>
          <button
            type="button"
            onClick={() => setGeminiPrompt(null)}
            className="flex h-4 w-4 shrink-0 items-center justify-center rounded-full text-zinc-500 hover:text-white transition cursor-pointer"
            aria-label="Dismiss Gemini prompt"
          >
            <X className="h-3 w-3" />
          </button>
        </div>
      )}

      {/* Auto Night Dimmer Overlay */}
      {nightDim && (
        <div className="pointer-events-none fixed inset-0 z-40 bg-black/40 transition-opacity duration-300" />
      )}

      {/* Touchless Hand-Wave Gesture Confirmation Pill */}
      {gestureToast && (
        <div className="pointer-events-none fixed top-4 left-1/2 z-50 -translate-x-1/2">
          <div className="inline-flex items-center gap-2 rounded-full border border-sky-400/40 bg-black/85 px-4 py-2 text-xs font-semibold text-white shadow-2xl backdrop-blur-xl">
            <Hand className="h-4 w-4 text-sky-400" />
            <span>{gestureToast}</span>
          </div>
        </div>
      )}

      {/* Driver Fatigue / Motorway Break Alert Banner */}
      {fatigueBannerOpen && (
        <div className="fixed top-4 left-1/2 z-50 -translate-x-1/2 w-[92%] max-w-md">
          <div className="flex items-center justify-between gap-3 rounded-2xl border border-amber-400/45 bg-zinc-950/95 px-4 py-3 text-white shadow-2xl backdrop-blur-xl">
            <div className="flex items-center gap-2.5 min-w-0">
              <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-amber-500/20 text-amber-300">
                <Coffee className="h-5 w-5" />
              </div>
              <div className="min-w-0">
                <div className="text-xs font-bold text-amber-200">Time for a Motorway Break?</div>
                <div className="text-[11px] text-zinc-400">
                  Prolonged stillness detected on Cabin Cam.
                </div>
              </div>
            </div>
            <button
              type="button"
              onClick={() => setFatigueBannerOpen(false)}
              className="shrink-0 rounded-xl bg-white px-3 py-1.5 text-xs font-bold text-black hover:bg-zinc-200 transition cursor-pointer"
            >
              I&apos;m Awake
            </button>
          </div>
        </div>
      )}

      {/* Google Assistant-Style Voice AI Overlay */}
      <VoiceAssistantOverlay
        isOpen={assistantOpen}
        onOpenChange={setAssistantOpen}
        layoutMode={layoutMode}
        onDuckAudio={handleDuckAudio}
        onWakeWordActiveChange={setWakeWordActive}
        context={{
          speedMph: displayedSpeed,
          speedLimit: activeCameraLimit,
          gear,
          driveMode,
          driverTemp,
          passengerTemp,
          volume,
          isAudioPlaying,
          nowPlayingLabel,
          hotspotState,
          nightDim,
          nearestCamera,
          hasParkedPin: Boolean(parkedPin),
        }}
        actions={{
          navigateTo: (query, label) => {
            setActiveTab('navigation');
            setMenuCollapsed(false);
            setCameraPreset('navigation');
            setPresetTrigger((n) => n + 1);
            navigateToRef.current?.(query, label);
          },
          playRadioStation: (stationId) => {
            playStationRef.current?.(stationId);
          },
          togglePlayback: (mode) => {
            if (mode === 'pause' && isAudioPlaying) {
              toggleMiniPlayRef.current?.();
            } else if (mode === 'play' && !isAudioPlaying) {
              toggleMiniPlayRef.current?.();
            } else if (mode === 'toggle') {
              toggleMiniPlayRef.current?.();
            }
          },
          setVolume: (vol) => {
            preDuckVolumeRef.current = vol;
            setVolume(vol);
          },
          setDriverTemp,
          setPassengerTemp,
          setSeatHeat: (side, on) => {
            if (side === 'driver' || side === 'both') setDriverSeatHeat(on);
            if (side === 'passenger' || side === 'both') setPassengerSeatHeat(on);
          },
          setHotspot: (key, on) => {
            setHotspotState((prev) => ({ ...prev, [key]: on }));
            setCameraPreset(HOTSPOT_TO_PRESET[key]);
            setPresetTrigger((n) => n + 1);
          },
          setGear: handleSelectGear,
          setDriveMode,
          setNightDim,
          selectTab: handleSelectTab,
          saveParkedPin: saveParkedLocation,
          showParkedPin: () => {
            if (parkedPin) {
              setActiveTab('navigation');
              setMenuCollapsed(false);
              jumpToParkedRef.current?.(parkedPin.coords);
            }
          },
          saveDashcamClip: () => {
            void cabinCamApiRef.current?.saveClip();
          },
          setSentryMode: (enabled) => {
            cabinCamApiRef.current?.setSentryEnabled(enabled);
          },
          openMediaMode: (mode) => {
            openMediaModeRef.current?.(mode);
          },
        }}
      />

      {/* Mobile Visual Landing Screen (Vertical & Horizontal Mobile on Launch) */}
      {showMobileLanding && (
        <MobileLandingOverlay
          layoutMode={layoutMode}
          onStart={() => {
            setShowMobileLanding(false);
            setCameraPreset('navigation');
            setPresetTrigger((n) => n + 1);
          }}
          onOpenAbout={() => {
            setShowMobileLanding(false);
            handleSelectTab('about');
          }}
        />
      )}

      {/* Classic Slide-Up Burger Drawer (Lights, Doors, Trunk, Heated Seats, Interior, Engine, Mini Player & Volume) */}
      {!isLuxe && !isAgama && !isVolt && !isVivid && !showMobileLanding && (
        <div
          className={`fixed inset-x-0 z-30 overflow-hidden transition-all duration-300 ease-out ${
            layoutMode === 'horizontal-mobile'
              ? 'bottom-11'
              : layoutMode === 'vertical-mobile'
                ? 'bottom-12'
                : 'bottom-14'
          } ${classicDrawerOpen ? 'max-h-36 opacity-100' : 'max-h-0 opacity-0 pointer-events-none'}`}
        >
          <div className="flex flex-wrap items-center justify-between gap-2 border-t border-white/10 bg-black/90 px-3 sm:px-5 py-2.5 backdrop-blur-2xl shadow-[0_-16px_40px_rgba(0,0,0,0.85)]">
            <div className="flex items-center gap-1.5 flex-wrap">
              <button
                type="button"
                onClick={() => handleToggleHotspot('headlights')}
                className={`inline-flex items-center gap-1.5 rounded-xl border px-2.5 py-1.5 text-[11px] font-semibold transition cursor-pointer ${
                  hotspotState.headlights
                    ? 'border-white/35 bg-white/20 text-white'
                    : 'border-white/10 bg-white/[0.04] text-zinc-400 hover:text-white'
                }`}
              >
                <Lightbulb className="h-3.5 w-3.5" />
                <span>Lights</span>
              </button>
              <button
                type="button"
                onClick={() => handleToggleHotspot('doorsOpen')}
                className={`inline-flex items-center gap-1.5 rounded-xl border px-2.5 py-1.5 text-[11px] font-semibold transition cursor-pointer ${
                  hotspotState.doorsOpen
                    ? 'border-white/35 bg-white/20 text-white'
                    : 'border-white/10 bg-white/[0.04] text-zinc-400 hover:text-white'
                }`}
              >
                <DoorOpen className="h-3.5 w-3.5" />
                <span>Doors</span>
              </button>
              <button
                type="button"
                onClick={() => handleToggleHotspot('trunkOpen')}
                className={`inline-flex items-center gap-1.5 rounded-xl border px-2.5 py-1.5 text-[11px] font-semibold transition cursor-pointer ${
                  hotspotState.trunkOpen
                    ? 'border-white/35 bg-white/20 text-white'
                    : 'border-white/10 bg-white/[0.04] text-zinc-400 hover:text-white'
                }`}
              >
                <PackageOpen className="h-3.5 w-3.5" />
                <span>Trunk</span>
              </button>
              <button
                type="button"
                onClick={() => setDriverSeatHeat((s) => !s)}
                className={`inline-flex items-center gap-1 rounded-xl border px-2.5 py-1.5 text-[11px] font-semibold transition cursor-pointer ${
                  driverSeatHeat
                    ? 'border-orange-400/40 bg-orange-500/20 text-orange-300'
                    : 'border-white/10 bg-white/[0.04] text-zinc-400 hover:text-white'
                }`}
              >
                <Flame className="h-3.5 w-3.5" />
                <span>L Seat</span>
              </button>
              <button
                type="button"
                onClick={() => setPassengerSeatHeat((s) => !s)}
                className={`inline-flex items-center gap-1 rounded-xl border px-2.5 py-1.5 text-[11px] font-semibold transition cursor-pointer ${
                  passengerSeatHeat
                    ? 'border-orange-400/40 bg-orange-500/20 text-orange-300'
                    : 'border-white/10 bg-white/[0.04] text-zinc-400 hover:text-white'
                }`}
              >
                <Flame className="h-3.5 w-3.5" />
                <span>R Seat</span>
              </button>
            </div>

            <div className="flex items-center gap-1.5 flex-wrap">
              <button
                type="button"
                onClick={() => {
                  handleSelectTab('interior');
                  setClassicDrawerOpen(false);
                }}
                className="inline-flex items-center gap-1.5 rounded-xl border border-white/10 bg-white/[0.05] px-2.5 py-1.5 text-[11px] font-semibold text-zinc-200 hover:bg-white/10 transition cursor-pointer"
              >
                <Gauge className="h-3.5 w-3.5" />
                <span>Interior</span>
              </button>
              <button
                type="button"
                onClick={() => {
                  handleSelectTab('engine');
                  setClassicDrawerOpen(false);
                }}
                className="inline-flex items-center gap-1.5 rounded-xl border border-white/10 bg-white/[0.05] px-2.5 py-1.5 text-[11px] font-semibold text-zinc-200 hover:bg-white/10 transition cursor-pointer"
              >
                <Wrench className="h-3.5 w-3.5" />
                <span>Engine</span>
              </button>
              <button
                type="button"
                onClick={() => {
                  handleSelectTab('about');
                  setClassicDrawerOpen(false);
                }}
                className={`inline-flex items-center gap-1.5 rounded-xl border px-2.5 py-1.5 text-[11px] font-semibold transition cursor-pointer ${
                  activeTab === 'about' && !menuCollapsed
                    ? 'border-sky-400/50 bg-sky-500/20 text-sky-200'
                    : 'border-white/10 bg-white/[0.05] text-zinc-200 hover:bg-white/10'
                }`}
              >
                <Info className="h-3.5 w-3.5" />
                <span>About Us</span>
              </button>

              {/* Mini Player & Volume inside Drawer */}
              <div className="flex items-center gap-1.5 rounded-xl border border-white/10 bg-white/[0.05] px-2.5 py-1">
                <button
                  type="button"
                  onClick={() => toggleMiniPlayRef.current?.()}
                  className="flex h-5 w-5 items-center justify-center rounded-full bg-white text-black hover:scale-105 transition cursor-pointer"
                  aria-label="Mini player play or pause"
                >
                  {isAudioPlaying ? <Pause className="h-2.5 w-2.5 fill-current" /> : <Play className="h-2.5 w-2.5 fill-current ml-0.5" />}
                </button>
                <span className="max-w-[96px] truncate text-[11px] font-medium text-zinc-200">{nowPlayingLabel}</span>
                <button
                  type="button"
                  onClick={() => setVolume((v) => Math.max(0, v - 10))}
                  className="p-0.5 text-zinc-400 hover:text-white cursor-pointer"
                  aria-label="Volume down"
                >
                  <ChevronLeft className="h-3.5 w-3.5" />
                </button>
                <button
                  type="button"
                  onClick={() => setVolume((v) => (v === 0 ? 75 : 0))}
                  className="p-0.5 text-zinc-200 hover:text-white cursor-pointer"
                  aria-label="Mute toggle"
                >
                  {volume === 0 ? <VolumeX className="h-3.5 w-3.5" /> : <Volume2 className="h-3.5 w-3.5" />}
                </button>
                <button
                  type="button"
                  onClick={() => setVolume((v) => Math.min(100, v + 10))}
                  className="p-0.5 text-zinc-400 hover:text-white cursor-pointer"
                  aria-label="Volume up"
                >
                  <ChevronRight className="h-3.5 w-3.5" />
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Clean Obsidian-Style Bottom Dock Bar (Classic Theme) */}
      <footer
        className={`fixed inset-x-0 bottom-0 z-30 flex items-center justify-between border-t border-white/10 bg-black/85 backdrop-blur-xl text-zinc-200 ${
          showMobileLanding || isLuxe || isAgama || isVolt || isVivid ? 'hidden' : ''
        } ${
          layoutMode === 'horizontal-mobile'
            ? 'h-11 px-3'
            : layoutMode === 'vertical-mobile'
              ? 'h-12 px-2.5'
              : 'h-14 px-4 sm:px-6'
        }`}
      >
        {/* Driver Climate */}
        <div className="flex items-center gap-0.5 shrink-0">
          <button
            type="button"
            onClick={() => setDriverTemp((t) => Math.max(16, Number((t - 0.5).toFixed(1))))}
            className="p-1 text-zinc-400 hover:text-white transition cursor-pointer"
            aria-label="Decrease driver temperature"
          >
            <ChevronLeft className="h-3.5 w-3.5" />
          </button>
          <span className="w-10 text-center text-xs sm:text-sm font-semibold tabular-nums text-white">
            {driverTemp.toFixed(1)}°
          </span>
          <button
            type="button"
            onClick={() => setDriverTemp((t) => Math.min(28, Number((t + 0.5).toFixed(1))))}
            className="p-1 text-zinc-400 hover:text-white transition cursor-pointer"
            aria-label="Increase driver temperature"
          >
            <ChevronRight className="h-3.5 w-3.5" />
          </button>
        </div>

        {/* Clean Centered Navigation Icons + Burger Slider Toggle */}
        <div className="flex items-center gap-1.5 sm:gap-3 min-w-0">
          <DockExpandButton
            label="Overview"
            ariaLabel="Dock Overview"
            title="Vehicle Overview"
            active={activeTab === 'overview' && !menuCollapsed}
            compact={layoutMode === 'vertical-mobile'}
            onClick={() => handleSelectTab('overview')}
          >
            <Car className="h-4 w-4 shrink-0" />
          </DockExpandButton>
          <DockExpandButton
            label="Car Info"
            ariaLabel="Dock Car Information"
            title="Car Information"
            active={activeTab === 'carInfo' && !menuCollapsed}
            compact={layoutMode === 'vertical-mobile'}
            onClick={() => handleSelectTab('carInfo')}
          >
            <Info className="h-4 w-4 shrink-0" />
          </DockExpandButton>
          <DockExpandButton
            label="Nav"
            ariaLabel="Dock Navigation"
            title="Navigation"
            active={activeTab === 'navigation' && !menuCollapsed}
            compact={layoutMode === 'vertical-mobile'}
            onClick={() => handleSelectTab('navigation')}
          >
            <Navigation className="h-4 w-4 shrink-0" />
          </DockExpandButton>
          <DockExpandButton
            label="Media"
            ariaLabel="Dock Media"
            title="Media & Radio"
            active={activeTab === 'media' && !menuCollapsed}
            compact={layoutMode === 'vertical-mobile'}
            liveDotColor={radioLive ? 'bg-red-500' : undefined}
            onClick={() => handleSelectTab('media')}
          >
            <Radio className="h-4 w-4 shrink-0" />
          </DockExpandButton>
          <DockExpandButton
            label="Cam"
            ariaLabel="Dock Cabin Cam"
            title="Cabin Cam"
            active={activeTab === 'camera' && !menuCollapsed}
            compact={layoutMode === 'vertical-mobile'}
            liveDotColor={cabinCamActive ? 'bg-red-500' : undefined}
            onClick={() => handleSelectTab('camera')}
          >
            <Camera className="h-4 w-4 shrink-0" />
          </DockExpandButton>
          <DockExpandButton
            label="Voice AI"
            ariaLabel="Voice AI Assistant"
            title="Qashqai Voice AI Assistant"
            active={assistantOpen}
            compact={layoutMode === 'vertical-mobile'}
            activeClassName="bg-gradient-to-tr from-blue-500 via-sky-400 to-emerald-400 text-white shadow-[0_0_18px_rgba(56,189,248,0.65)]"
            inactiveClassName={
              wakeWordActive
                ? 'border border-emerald-400/40 bg-emerald-500/15 text-emerald-300 hover:bg-emerald-500/25'
                : 'border border-sky-400/25 bg-sky-500/10 text-sky-300 hover:bg-sky-500/20 hover:text-white'
            }
            liveDotColor={wakeWordActive && !assistantOpen ? 'bg-emerald-400' : undefined}
            onClick={() => setAssistantOpen((o) => !o)}
          >
            <Mic className="h-4 w-4 shrink-0" />
          </DockExpandButton>

          <button
            type="button"
            onClick={() => setClassicDrawerOpen((o) => !o)}
            className={`flex h-8 w-8 items-center justify-center rounded-xl border transition cursor-pointer ${
              classicDrawerOpen
                ? 'border-white/40 bg-white text-black'
                : 'border-white/10 bg-white/[0.05] text-zinc-300 hover:bg-white/10 hover:text-white'
            }`}
            aria-label={classicDrawerOpen ? 'Close Controls Menu' : 'Open Controls Menu'}
            title="Lights, Doors, Trunk & Controls"
          >
            <Menu className="h-4 w-4" />
          </button>
        </div>

        {/* Passenger Climate */}
        <div className="flex items-center gap-0.5 shrink-0">
          <button
            type="button"
            onClick={() => setPassengerTemp((t) => Math.max(16, Number((t - 0.5).toFixed(1))))}
            className="p-1 text-zinc-400 hover:text-white transition cursor-pointer"
            aria-label="Decrease passenger temperature"
          >
            <ChevronLeft className="h-3.5 w-3.5" />
          </button>
          <span className="w-10 text-center text-xs sm:text-sm font-semibold tabular-nums text-white">
            {passengerTemp.toFixed(1)}°
          </span>
          <button
            type="button"
            onClick={() => setPassengerTemp((t) => Math.min(28, Number((t + 0.5).toFixed(1))))}
            className="p-1 text-zinc-400 hover:text-white transition cursor-pointer"
            aria-label="Increase passenger temperature"
          >
            <ChevronRight className="h-3.5 w-3.5" />
          </button>
        </div>
      </footer>
    </div>
  );
}

export default App;
