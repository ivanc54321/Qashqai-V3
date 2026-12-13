import React, { useEffect, useState } from 'react';
import {
  AudioLines,
  ChevronDown,
  ChevronUp,
  Heart,
  Loader2,
  PanelBottomClose,
  Pause,
  Play,
  RotateCcw,
  SkipBack,
  SkipForward,
  SlidersHorizontal,
  Sparkles,
  Volume2,
  VolumeX,
} from 'lucide-react';
import type { RadioStation } from '../data/qashqaiData';
import type { DashboardTheme } from '../types/theme';
import { EQ_BANDS, setEqualizerGains } from '../utils/audioAnalyser';
import CollapsingRadioCards, { StationBrandLogo } from './CollapsingRadioCards';
import { StreamingAppsPanel } from './StreamingAppsPanel';
import {
  THEATRE_SHADER_PRESETS,
  type TheatreShaderPreset,
  type TheatreVisualConfig,
} from './TheatreVisualizer3D';

export interface MediaTheatreOverlayProps {
  mediaMode: 'radio' | 'spotify';
  stations: RadioStation[];
  activeStation: RadioStation;
  activeLiveTrack?: string;
  isPlaying: boolean;
  isLoading: boolean;
  isError: boolean;
  theme: DashboardTheme;
  isFavorite: boolean;
  onToggleStation: (station: RadioStation) => void;
  onToggleActivePlay: () => void;
  onPrev: () => void;
  onNext: () => void;
  onToggleFavorite: () => void;
  onStopRadio: () => void;
  volume: number;
  onChangeVolume: (next: number) => void;
  visualConfig: TheatreVisualConfig;
  onChangeVisualConfig: (next: TheatreVisualConfig) => void;
  onResetCamera: () => void;
  onExitTheatre: () => void;
}

export const MediaTheatreOverlay: React.FC<MediaTheatreOverlayProps> = ({
  mediaMode,
  stations,
  activeStation,
  activeLiveTrack,
  isPlaying,
  isLoading,
  isError,
  theme,
  isFavorite,
  onToggleStation,
  onToggleActivePlay,
  onPrev,
  onNext,
  onToggleFavorite,
  onStopRadio,
  volume,
  onChangeVolume,
  visualConfig,
  onChangeVisualConfig,
  onResetCamera,
  onExitTheatre,
}) => {
  const [settingsOpen, setSettingsOpen] = useState(false);
  const [eqOpen, setEqOpen] = useState(false);
  const [accordionMinimized, setAccordionMinimized] = useState(false);
  const [eqGains, setEqGains] = useState<number[]>([0, 0, 0, 0, 0]);
  const [progressPct, setProgressPct] = useState(56);

  useEffect(() => {
    if (!isPlaying) return;
    const id = window.setInterval(() => {
      setProgressPct((prev) => (prev >= 88 ? 24 : prev + 0.35));
    }, 1000);
    return () => window.clearInterval(id);
  }, [isPlaying]);

  const handleEqBandChange = (idx: number, val: number) => {
    const next = eqGains.map((g, i) => (i === idx ? val : g));
    setEqGains(next);
    setEqualizerGains(next);
  };

  const updateConfig = (patch: Partial<TheatreVisualConfig>) => {
    onChangeVisualConfig({ ...visualConfig, ...patch });
  };

  const subtitle = isLoading
    ? 'Connecting to live stream...'
    : isError
      ? activeLiveTrack || 'Stream unavailable — tap to retry'
      : activeLiveTrack || activeStation.subtitle;

  return (
    <div className="pointer-events-none fixed inset-x-0 top-9 bottom-[76px] z-30 flex flex-col justify-between px-4 sm:px-6 py-2.5">
      {/* Top-Right Borderless Floating Icons (Visualizer Settings + Exit Theatre) */}
      <div className="flex items-center justify-end">
        <div className="pointer-events-auto relative flex items-center gap-2">
          <button
            type="button"
            onClick={() => {
              setSettingsOpen((v) => !v);
              setEqOpen(false);
            }}
            className={`flex h-7 w-7 items-center justify-center bg-transparent border-0 transition cursor-pointer ${
              settingsOpen
                ? 'text-[#f5dfb8]'
                : 'text-white/55 hover:text-[#f5dfb8]'
            }`}
            title="Visualizer Shader & Camera Settings"
            aria-label="Visualizer settings"
          >
            <Sparkles className="h-4 w-4 drop-shadow-[0_1px_4px_rgba(0,0,0,0.85)]" />
          </button>

          <button
            type="button"
            onClick={onExitTheatre}
            className="flex h-7 w-7 items-center justify-center bg-transparent border-0 text-white/55 hover:text-white transition cursor-pointer"
            title="Exit Full-Screen Theatre Mode"
            aria-label="Exit theatre mode"
          >
            <PanelBottomClose className="h-4 w-4 drop-shadow-[0_1px_4px_rgba(0,0,0,0.85)]" />
          </button>

          {/* Subtle Visualizer Customization Popover */}
          {settingsOpen && (
            <div className="absolute right-0 top-9 z-40 w-[300px] rounded-2xl border border-[#d4b483]/25 bg-black/88 p-3.5 backdrop-blur-xl shadow-2xl">
              <div className="mb-2.5 flex items-center justify-between border-b border-white/10 pb-2">
                <span className="text-[11px] font-semibold uppercase tracking-wider text-[#f0d9b5]">
                  3D Equalizer Shader
                </span>
                <button
                  type="button"
                  onClick={onResetCamera}
                  className="inline-flex items-center gap-1 rounded-md border border-white/10 bg-white/[0.06] px-2 py-0.5 text-[10px] font-medium text-zinc-200 hover:bg-white/15 transition cursor-pointer"
                >
                  <RotateCcw className="h-2.5 w-2.5" />
                  <span>Reset Cam</span>
                </button>
              </div>

              <div className="flex items-center gap-2 mb-2.5">
                <select
                  value={visualConfig.preset}
                  onChange={(e) => {
                    const key = e.target.value as TheatreShaderPreset;
                    const p = THEATRE_SHADER_PRESETS[key];
                    if (p) {
                      updateConfig({
                        preset: key,
                        accentColor: p.hex,
                        rainbowMode: p.rainbow,
                      });
                    }
                  }}
                  className="flex-1 rounded-lg border border-white/15 bg-zinc-900/90 px-2 py-1 text-[11px] text-white outline-none"
                >
                  {Object.entries(THEATRE_SHADER_PRESETS).map(([key, p]) => (
                    <option key={key} value={key}>
                      {p.label}
                    </option>
                  ))}
                </select>
                <input
                  type="color"
                  value={visualConfig.accentColor}
                  onChange={(e) =>
                    updateConfig({
                      accentColor: e.target.value,
                      rainbowMode: false,
                    })
                  }
                  title="Custom Accent Color"
                  className="h-7 w-7 cursor-pointer rounded-md border border-white/20 bg-transparent p-0"
                />
              </div>

              <div className="grid grid-cols-2 gap-x-3 gap-y-2 mb-3 text-[10px] text-zinc-300">
                <label className="flex flex-col gap-1">
                  <div className="flex justify-between">
                    <span>Glow</span>
                    <span className="text-[#d4b483]">{visualConfig.glowIntensity.toFixed(2)}</span>
                  </div>
                  <input
                    type="range"
                    min="0.2"
                    max="2.0"
                    step="0.05"
                    value={visualConfig.glowIntensity}
                    onChange={(e) => updateConfig({ glowIntensity: parseFloat(e.target.value) })}
                    className="accent-[#d4b483]"
                  />
                </label>

                <label className="flex flex-col gap-1">
                  <div className="flex justify-between">
                    <span>Bar Width</span>
                    <span className="text-[#d4b483]">{visualConfig.barWidth.toFixed(2)}</span>
                  </div>
                  <input
                    type="range"
                    min="0.45"
                    max="0.94"
                    step="0.02"
                    value={visualConfig.barWidth}
                    onChange={(e) => updateConfig({ barWidth: parseFloat(e.target.value) })}
                    className="accent-[#d4b483]"
                  />
                </label>

                <label className="flex flex-col gap-1">
                  <div className="flex justify-between">
                    <span>Decay</span>
                    <span className="text-[#d4b483]">{visualConfig.releaseSpeed}</span>
                  </div>
                  <input
                    type="range"
                    min="4"
                    max="22"
                    step="1"
                    value={visualConfig.releaseSpeed}
                    onChange={(e) => updateConfig({ releaseSpeed: parseFloat(e.target.value) })}
                    className="accent-[#d4b483]"
                  />
                </label>

                <label className="flex flex-col gap-1">
                  <div className="flex justify-between">
                    <span>Gain</span>
                    <span className="text-[#d4b483]">{visualConfig.gain.toFixed(2)}</span>
                  </div>
                  <input
                    type="range"
                    min="0.5"
                    max="2.5"
                    step="0.05"
                    value={visualConfig.gain}
                    onChange={(e) => updateConfig({ gain: parseFloat(e.target.value) })}
                    className="accent-[#d4b483]"
                  />
                </label>
              </div>

              <div className="flex flex-wrap gap-1.5">
                {[
                  {
                    label: `Grid: ${visualConfig.showGrid ? 'ON' : 'OFF'}`,
                    active: visualConfig.showGrid,
                    onClick: () => updateConfig({ showGrid: !visualConfig.showGrid }),
                  },
                  {
                    label: `Reflections: ${visualConfig.showReflections ? 'ON' : 'OFF'}`,
                    active: visualConfig.showReflections,
                    onClick: () => updateConfig({ showReflections: !visualConfig.showReflections }),
                  },
                  {
                    label: `Peak Caps: ${visualConfig.showPeakCaps ? 'ON' : 'OFF'}`,
                    active: visualConfig.showPeakCaps,
                    onClick: () => updateConfig({ showPeakCaps: !visualConfig.showPeakCaps }),
                  },
                  {
                    label: visualConfig.centeredLayout ? 'Centered' : 'Linear',
                    active: visualConfig.centeredLayout,
                    onClick: () => updateConfig({ centeredLayout: !visualConfig.centeredLayout }),
                  },
                  {
                    label: `Auto-Orbit: ${visualConfig.autoOrbit ? 'ON' : 'OFF'}`,
                    active: visualConfig.autoOrbit,
                    onClick: () => updateConfig({ autoOrbit: !visualConfig.autoOrbit }),
                  },
                ].map((btn) => (
                  <button
                    key={btn.label}
                    type="button"
                    onClick={btn.onClick}
                    className={`rounded-md border px-2 py-1 text-[10px] font-semibold transition cursor-pointer ${
                      btn.active
                        ? 'border-[#d4b483]/50 bg-[#d4b483]/20 text-[#f5dfb8]'
                        : 'border-white/10 bg-white/[0.04] text-zinc-400 hover:text-white'
                    }`}
                  >
                    {btn.label}
                  </button>
                ))}
              </div>
            </div>
          )}
        </div>
      </div>

      {/* Middle Stage (transparent for 360° orbit) + Collapsible Bottom-Right CollapsingRadioCards / Spotify */}
      <div className="flex-1 min-h-0 flex items-end justify-end pb-3">
        {accordionMinimized ? (
          <button
            type="button"
            onClick={() => setAccordionMinimized(false)}
            className="pointer-events-auto inline-flex items-center gap-1.5 bg-transparent border-0 px-2 py-1 text-[11px] font-semibold tracking-wide text-[#f0d9b5]/85 hover:text-[#f5dfb8] transition cursor-pointer drop-shadow-[0_1px_6px_rgba(0,0,0,0.9)]"
            title={mediaMode === 'radio' ? 'Show Stations' : 'Show Spotify'}
            aria-label={mediaMode === 'radio' ? 'Show Stations' : 'Show Spotify'}
          >
            <ChevronUp className="h-3.5 w-3.5 text-[#d4b483]" />
            <span>{mediaMode === 'radio' ? 'Stations' : 'Spotify'}</span>
          </button>
        ) : mediaMode === 'radio' ? (
          <div className="pointer-events-auto relative w-full max-w-[475px] rounded-2xl bg-black/40 p-2 backdrop-blur-md">
            <button
              type="button"
              onClick={() => setAccordionMinimized(true)}
              className="absolute right-2.5 top-2 z-10 flex h-5 w-5 items-center justify-center rounded-md bg-transparent text-white/50 hover:text-white transition cursor-pointer"
              title="Minimize Stations to show full car & visualizer"
              aria-label="Minimize Stations"
            >
              <ChevronDown className="h-3.5 w-3.5" />
            </button>
            <CollapsingRadioCards
              stations={stations}
              activeStationId={activeStation.id}
              isPlaying={isPlaying}
              isLoading={isLoading}
              theme={theme}
              onToggleStation={onToggleStation}
            />
          </div>
        ) : (
          <div className="pointer-events-auto relative w-full max-w-[440px] max-h-[340px] overflow-y-auto rounded-2xl border border-white/12 bg-black/78 p-3 backdrop-blur-xl shadow-2xl">
            <button
              type="button"
              onClick={() => setAccordionMinimized(true)}
              className="sticky top-0 float-right z-10 flex h-6 w-6 items-center justify-center rounded-md bg-black/50 text-white/60 hover:text-white transition cursor-pointer"
              title="Minimize Spotify to show full car & visualizer"
              aria-label="Minimize Spotify"
            >
              <ChevronDown className="h-3.5 w-3.5" />
            </button>
            <StreamingAppsPanel mode="spotify" isCompact onStopRadio={onStopRadio} />
          </div>
        )}
      </div>

      {/* Bottom Full-Width Floating Player Bar (pill-free, transparent) */}
      <div className="pointer-events-auto relative flex items-center gap-3 px-1.5 py-1.5">
        {/* Station Brand + Track Info */}
        <div className="flex items-center gap-2.5 min-w-0 w-[190px] sm:w-[220px] shrink-0">
          <div
            className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-lg border border-white/15 bg-gradient-to-br ${activeStation.gradient} p-1 shadow-inner`}
          >
            <StationBrandLogo stationId={activeStation.id} compact />
          </div>
          <div className="min-w-0">
            <div className="truncate text-xs font-semibold text-white">{activeStation.name}</div>
            <div className="truncate text-[10px] text-[#a8a298]">{subtitle}</div>
          </div>
        </div>

        {/* Transport Controls */}
        <div className="flex items-center gap-1.5 shrink-0">
          <button
            type="button"
            onClick={onPrev}
            className="flex h-7 w-7 items-center justify-center rounded-full text-zinc-300 hover:bg-white/10 hover:text-white transition cursor-pointer"
            aria-label="Previous station"
          >
            <SkipBack className="h-3.5 w-3.5 fill-current" />
          </button>

          <button
            type="button"
            onClick={onToggleActivePlay}
            className="flex h-8 w-8 items-center justify-center rounded-full bg-[#e6c28b] text-black shadow-[0_0_16px_rgba(230,194,139,0.45)] hover:bg-[#f0d1a0] active:scale-95 transition cursor-pointer"
            aria-label={isPlaying ? 'Pause' : 'Play'}
          >
            {isLoading ? (
              <Loader2 className="h-4 w-4 animate-spin" />
            ) : isPlaying ? (
              <Pause className="h-4 w-4 fill-current" />
            ) : (
              <Play className="h-4 w-4 fill-current ml-0.5" />
            )}
          </button>

          <button
            type="button"
            onClick={onNext}
            className="flex h-7 w-7 items-center justify-center rounded-full text-zinc-300 hover:bg-white/10 hover:text-white transition cursor-pointer"
            aria-label="Next station"
          >
            <SkipForward className="h-3.5 w-3.5 fill-current" />
          </button>

          <button
            type="button"
            onClick={onToggleFavorite}
            className={`flex h-7 w-7 items-center justify-center rounded-full transition cursor-pointer ${
              isFavorite ? 'text-[#e6c28b]' : 'text-zinc-400 hover:text-white'
            }`}
            aria-label="Toggle favorite"
          >
            <Heart className={`h-3.5 w-3.5 ${isFavorite ? 'fill-current' : ''}`} />
          </button>
        </div>

        {/* Glowing Gold Waveform & Scrubber */}
        <div className="hidden sm:flex flex-1 items-center gap-2.5 px-2 min-w-0">
          <AudioLines className="h-3.5 w-3.5 shrink-0 text-[#d4b483]/80" />
          <div className="relative h-1.5 flex-1 rounded-full bg-white/12">
            <div
              className="h-full rounded-full bg-gradient-to-r from-[#b88944] via-[#e6c28b] to-[#fff0cc] shadow-[0_0_10px_rgba(230,194,139,0.55)] transition-all duration-700"
              style={{ width: `${progressPct}%` }}
            />
            <div
              className="absolute top-1/2 -translate-y-1/2 h-3.5 w-0.5 rounded-full bg-[#fff4d6] shadow-[0_0_8px_rgba(255,244,214,0.95)] transition-all duration-700"
              style={{ left: `${progressPct}%` }}
            />
          </div>
          <AudioLines className="h-3.5 w-3.5 shrink-0 text-zinc-500/70" />
        </div>

        {/* Volume & EQ Controls */}
        <div className="ml-auto flex items-center gap-2 shrink-0">
          <button
            type="button"
            onClick={() => onChangeVolume(volume === 0 ? 80 : 0)}
            className="text-zinc-300 hover:text-white transition cursor-pointer"
            aria-label={volume === 0 ? 'Unmute' : 'Mute'}
          >
            {volume === 0 ? (
              <VolumeX className="h-3.5 w-3.5 text-zinc-500" />
            ) : (
              <Volume2 className="h-3.5 w-3.5 text-[#d4b483]" />
            )}
          </button>

          <button
            type="button"
            onClick={() => onChangeVolume(Math.max(0, volume - 5))}
            className="hidden md:flex h-5 w-5 items-center justify-center rounded text-xs text-zinc-400 hover:bg-white/10 hover:text-white cursor-pointer"
            aria-label="Volume down"
          >
            −
          </button>

          <input
            type="range"
            min={0}
            max={100}
            value={volume}
            onChange={(e) => onChangeVolume(Number(e.target.value))}
            aria-label="Volume"
            className="w-20 sm:w-24 h-1 accent-[#e6c28b] cursor-pointer"
          />

          <button
            type="button"
            onClick={() => onChangeVolume(Math.min(100, volume + 5))}
            className="hidden md:flex h-5 w-5 items-center justify-center rounded text-xs text-zinc-400 hover:bg-white/10 hover:text-white cursor-pointer"
            aria-label="Volume up"
          >
            +
          </button>

          <div className="h-4 w-px bg-white/10 mx-0.5" />

          <button
            type="button"
            onClick={() => {
              setEqOpen((v) => !v);
              setSettingsOpen(false);
            }}
            className={`inline-flex items-center gap-1.5 bg-transparent border-0 px-1.5 py-1 text-[11px] font-medium transition cursor-pointer ${
              eqOpen
                ? 'text-[#f5dfb8]'
                : 'text-[#d6d0c7] hover:text-white'
            }`}
            title="5-Band Equalizer"
          >
            <SlidersHorizontal className="h-3 w-3 text-[#d4b483]" />
            <span className="tabular-nums">{volume}%</span>
          </button>
        </div>

        {/* Floating 5-Band EQ Popover */}
        {eqOpen && (
          <div className="absolute right-0 bottom-14 z-40 w-[260px] rounded-2xl border border-[#d4b483]/25 bg-black/90 p-3.5 backdrop-blur-xl shadow-2xl">
            <div className="mb-2 flex items-center justify-between border-b border-white/10 pb-1.5">
              <span className="text-[11px] font-semibold uppercase tracking-wider text-[#f0d9b5]">
                5-Band Equalizer
              </span>
              <button
                type="button"
                onClick={() => {
                  const flat = [0, 0, 0, 0, 0];
                  setEqGains(flat);
                  setEqualizerGains(flat);
                }}
                className="text-[10px] text-zinc-400 hover:text-white cursor-pointer"
              >
                Reset
              </button>
            </div>
            <div className="flex flex-col gap-2">
              {EQ_BANDS.map((band, idx) => (
                <label key={band.freq} className="flex items-center gap-2 text-[10px] text-zinc-300">
                  <span className="w-11 shrink-0 text-zinc-400">{band.label}</span>
                  <input
                    type="range"
                    min={-12}
                    max={12}
                    step={1}
                    value={eqGains[idx]}
                    onChange={(e) => handleEqBandChange(idx, Number(e.target.value))}
                    className="flex-1 accent-[#e6c28b]"
                  />
                  <span className="w-8 text-right tabular-nums text-[#d4b483]">
                    {eqGains[idx] > 0 ? `+${eqGains[idx]}` : eqGains[idx]}
                  </span>
                </label>
              ))}
            </div>
          </div>
        )}
      </div>
    </div>
  );
};
