import { useEffect, useState } from 'react';
import { Loader2, Pause, Play } from 'lucide-react';
import type { RadioStation } from '../data/qashqaiData';

interface CollapsingRadioCardsProps {
  stations: RadioStation[];
  activeStationId: string;
  isPlaying: boolean;
  isLoading: boolean;
  theme: string;
  onToggleStation: (station: RadioStation) => void;
}

type StationGroup = 'urban-1' | 'hits-2' | 'all';

function BbcBlocks({ accent = '#ffffff' }: { accent?: string }) {
  return (
    <g>
      {[
        { x: 0, ch: 'B' },
        { x: 14, ch: 'B' },
        { x: 28, ch: 'C' },
      ].map((b) => (
        <g key={b.x} transform={`translate(${b.x}, 0)`}>
          <rect width="12" height="12" rx="1.5" fill={accent} />
          <text
            x="6"
            y="9.2"
            textAnchor="middle"
            fill="#09090b"
            fontSize="9"
            fontWeight="900"
            fontFamily="Inter, system-ui, sans-serif"
          >
            {b.ch}
          </text>
        </g>
      ))}
    </g>
  );
}

export function StationBrandLogo({
  stationId,
  compact = false,
}: {
  stationId: string;
  compact?: boolean;
}) {
  const cls = compact ? 'h-[18px] w-auto max-w-[92px]' : 'h-7 w-auto';

  switch (stationId) {
    case '1xtra':
      return (
        <svg viewBox="0 0 116 32" className={cls} aria-label="BBC Radio 1Xtra">
          <g transform="translate(0, 2)">
            <BbcBlocks />
          </g>
          <text
            x="0"
            y="29"
            fill="#ffffff"
            fontSize="15"
            fontWeight="900"
            letterSpacing="0.5"
            fontFamily="Inter, system-ui, sans-serif"
          >
            1<tspan fill="#a3e635">XTRA</tspan>
          </text>
        </svg>
      );

    case 'capital-xtra':
      return (
        <svg viewBox="0 0 120 32" className={cls} aria-label="Capital XTRA">
          <rect x="0" y="2" width="118" height="28" rx="6" fill="rgba(0,0,0,0.55)" stroke="#00e5a3" strokeWidth="1.2" />
          <text
            x="10"
            y="20.5"
            fill="#ffffff"
            fontSize="11"
            fontWeight="800"
            letterSpacing="0.6"
            fontFamily="Inter, system-ui, sans-serif"
          >
            CAPITAL
          </text>
          <text
            x="68"
            y="21"
            fill="#00e5a3"
            fontSize="13"
            fontWeight="900"
            fontStyle="italic"
            fontFamily="Inter, system-ui, sans-serif"
          >
            XTRA
          </text>
        </svg>
      );

    case 'capital-xtra-reloaded':
      return (
        <svg viewBox="0 0 132 32" className={cls} aria-label="Capital XTRA Reloaded">
          <rect x="0" y="2" width="130" height="28" rx="6" fill="rgba(0,0,0,0.6)" stroke="#f59e0b" strokeWidth="1.2" />
          <text
            x="9"
            y="14"
            fill="#e4e4e7"
            fontSize="7.5"
            fontWeight="800"
            letterSpacing="0.9"
            fontFamily="Inter, system-ui, sans-serif"
          >
            CAPITAL XTRA
          </text>
          <text
            x="9"
            y="25.5"
            fill="#fbbf24"
            fontSize="11.5"
            fontWeight="900"
            letterSpacing="0.8"
            fontFamily="Inter, system-ui, sans-serif"
          >
            RELOADED
          </text>
          <path d="M112 12l-5 4 5 4v-8zm7 0l-5 4 5 4v-8z" fill="#fbbf24" />
        </svg>
      );

    case 'kisstory':
      return (
        <svg viewBox="0 0 116 32" className={cls} aria-label="KISSTORY">
          <rect x="0" y="2" width="114" height="28" rx="6" fill="rgba(88,28,135,0.65)" stroke="#d8b4fe" strokeWidth="1.2" />
          <text
            x="57"
            y="21.5"
            textAnchor="middle"
            fill="#ffffff"
            fontSize="14"
            fontWeight="900"
            fontStyle="italic"
            letterSpacing="0.8"
            fontFamily="Inter, system-ui, sans-serif"
          >
            KISS<tspan fill="#e879f9">TORY</tspan>
          </text>
        </svg>
      );

    case 'kissfresh':
      return (
        <svg viewBox="0 0 116 32" className={cls} aria-label="KISS Fresh">
          <rect x="0" y="2" width="114" height="28" rx="6" fill="rgba(8,51,68,0.72)" stroke="#22d3ee" strokeWidth="1.2" />
          <text
            x="57"
            y="21"
            textAnchor="middle"
            fill="#ffffff"
            fontSize="13"
            fontWeight="900"
            fontStyle="italic"
            letterSpacing="0.5"
            fontFamily="Inter, system-ui, sans-serif"
          >
            KISS <tspan fill="#22d3ee">FRESH</tspan>
          </text>
        </svg>
      );

    case 'rinse-fm':
      return (
        <svg viewBox="0 0 106 32" className={cls} aria-label="Rinse FM">
          <rect x="0" y="2" width="104" height="28" rx="4" fill="#09090b" stroke="rgba(255,255,255,0.7)" strokeWidth="1.3" />
          <text
            x="10"
            y="21"
            fill="#ffffff"
            fontSize="14.5"
            fontWeight="900"
            letterSpacing="1.6"
            fontFamily="Inter, system-ui, sans-serif"
          >
            RINSE
          </text>
          <text
            x="70"
            y="20.5"
            fill="#f87171"
            fontSize="9"
            fontWeight="800"
            fontFamily="Inter, system-ui, sans-serif"
          >
            106.8
          </text>
        </svg>
      );

    case 'mi-soul':
      return (
        <svg viewBox="0 0 114 32" className={cls} aria-label="Mi-Soul">
          <circle cx="15" cy="16" r="11" fill="#ea580c" />
          <circle cx="15" cy="16" r="4" fill="#09090b" />
          <circle cx="15" cy="16" r="1.5" fill="#fed7aa" />
          <text
            x="32"
            y="21"
            fill="#ffffff"
            fontSize="14"
            fontWeight="900"
            letterSpacing="0.4"
            fontFamily="Inter, system-ui, sans-serif"
          >
            MI<tspan fill="#fb923c">-SOUL</tspan>
          </text>
        </svg>
      );

    case 'reprezent':
      return (
        <svg viewBox="0 0 124 32" className={cls} aria-label="Reprezent 107.3">
          <rect x="0" y="2" width="122" height="28" rx="5" fill="#facc15" />
          <text
            x="8"
            y="19"
            fill="#09090b"
            fontSize="10.5"
            fontWeight="900"
            letterSpacing="0.5"
            fontFamily="Inter, system-ui, sans-serif"
          >
            REPREZENT
          </text>
          <text
            x="84"
            y="24"
            fill="#09090b"
            fontSize="9.5"
            fontWeight="900"
            fontFamily="Inter, system-ui, sans-serif"
          >
            107.3
          </text>
        </svg>
      );

    case 'capital-fm':
      return (
        <svg viewBox="0 0 114 32" className={cls} aria-label="Capital FM">
          <rect x="0" y="2" width="112" height="28" rx="14" fill="#0066ff" />
          <circle cx="17" cy="16" r="7" fill="#ffffff" />
          <circle cx="17" cy="16" r="3" fill="#0066ff" />
          <text
            x="30"
            y="20.5"
            fill="#ffffff"
            fontSize="13"
            fontWeight="900"
            letterSpacing="0.6"
            fontFamily="Inter, system-ui, sans-serif"
          >
            CAPITAL
          </text>
        </svg>
      );

    case 'heart-kent':
      return (
        <svg viewBox="0 0 112 32" className={cls} aria-label="Heart Kent">
          <path
            d="M15 26.5s-9.5-5.8-9.5-12.5C5.5 10.3 8.3 7.5 11.7 7.5c2 0 3.3 1.1 3.3 1.1s1.3-1.1 3.3-1.1c3.4 0 6.2 2.8 6.2 6.5 0 6.7-9.5 12.5-9.5 12.5z"
            fill="#e11d48"
          />
          <text
            x="30"
            y="20.5"
            fill="#ffffff"
            fontSize="15"
            fontWeight="800"
            letterSpacing="-0.2"
            fontFamily="Inter, system-ui, sans-serif"
          >
            heart
          </text>
          <text
            x="76"
            y="20"
            fill="#fda4af"
            fontSize="8.5"
            fontWeight="700"
            fontFamily="Inter, system-ui, sans-serif"
          >
            KENT
          </text>
        </svg>
      );

    case 'bbc-r1':
      return (
        <svg viewBox="0 0 116 32" className={cls} aria-label="BBC Radio 1">
          <g transform="translate(0, 2)">
            <BbcBlocks />
          </g>
          <text
            x="0"
            y="29"
            fill="#ffffff"
            fontSize="13.5"
            fontWeight="900"
            letterSpacing="0.5"
            fontFamily="Inter, system-ui, sans-serif"
          >
            RADIO <tspan fill="#d4d4d8">1</tspan>
          </text>
        </svg>
      );

    case 'bbc-r2':
      return (
        <svg viewBox="0 0 116 32" className={cls} aria-label="BBC Radio 2">
          <g transform="translate(0, 2)">
            <BbcBlocks />
          </g>
          <text
            x="0"
            y="29"
            fill="#ffffff"
            fontSize="13.5"
            fontWeight="900"
            letterSpacing="0.5"
            fontFamily="Inter, system-ui, sans-serif"
          >
            RADIO <tspan fill="#fb923c">2</tspan>
          </text>
        </svg>
      );

    default:
      return null;
  }
}

export default function CollapsingRadioCards({
  stations,
  activeStationId,
  isPlaying,
  isLoading,
  theme,
  onToggleStation,
}: CollapsingRadioCardsProps) {
  const [group, setGroup] = useState<StationGroup>(() => {
    const idx = stations.findIndex((s) => s.id === activeStationId);
    return idx >= 6 ? 'hits-2' : 'urban-1';
  });
  const [expandedId, setExpandedId] = useState<string>(activeStationId || stations[0]?.id);

  // Sync accordion focus when activeStationId changes externally (voice assistant, next/prev)
  useEffect(() => {
    if (!activeStationId) return;
    setExpandedId(activeStationId);
    const idx = stations.findIndex((s) => s.id === activeStationId);
    if (group !== 'all') {
      if (idx >= 0 && idx < 6) setGroup('urban-1');
      else if (idx >= 6) setGroup('hits-2');
    }
  }, [activeStationId, stations]);

  const visibleStations =
    group === 'urban-1'
      ? stations.slice(0, 6)
      : group === 'hits-2'
        ? stations.slice(6, 12)
        : stations;

  // Ensure expandedId is always one of the visible cards when switching tabs
  useEffect(() => {
    if (!visibleStations.some((s) => s.id === expandedId) && visibleStations[0]) {
      setExpandedId(visibleStations[0].id);
    }
  }, [group, visibleStations, expandedId]);

  const isLuxe = theme === 'obsidian-luxe';

  return (
    <div className="flex flex-col gap-2">
      <style>{ACCORDION_CSS}</style>

      {/* Group switcher pills */}
      <div className="flex items-center justify-between gap-2">
        <div className="inline-flex items-center gap-1 rounded-xl border border-white/10 bg-white/[0.04] p-0.5">
          {(
            [
              { id: 'urban-1', label: 'Urban & Beats (6)' },
              { id: 'hits-2', label: 'Soul & UK Hits (6)' },
              { id: 'all', label: `All (${stations.length})` },
            ] as { id: StationGroup; label: string }[]
          ).map((tab) => {
            const active = group === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                onClick={() => setGroup(tab.id)}
                className={`rounded-lg px-2.5 py-1 text-[10px] font-semibold tracking-wide transition cursor-pointer ${
                  active
                    ? isLuxe
                      ? 'bg-[#d4b483]/20 text-[#f0d9b5] border border-[#d4b483]/40 shadow-sm'
                      : 'bg-white text-black shadow-sm'
                    : 'text-zinc-400 hover:text-white border border-transparent'
                }`}
              >
                {tab.label}
              </button>
            );
          })}
        </div>
        <span className="text-[10px] font-medium tracking-wider uppercase text-zinc-400 hidden sm:inline">
          Hover to preview • Tap to tune
        </span>
      </div>

      {/* Collapsing Cards Horizontal Accordion */}
      <div
        className={`cc-radio-cards ${group === 'all' ? 'cc-radio-cards-scroll' : ''}`}
      >
        {visibleStations.map((station, i) => {
          const isExpanded = expandedId === station.id;
          const isTuned = activeStationId === station.id;
          const isPlayingThis = isTuned && isPlaying;
          const isLoadingThis = isTuned && isLoading;
          const wordmark = station.shortName.replace(/\n/g, ' ');

          return (
            <div
              key={station.id}
              role="button"
              tabIndex={0}
              aria-label={`${station.name} — ${station.subtitle}`}
              className={`cc-radio-card ${isExpanded ? 'active' : ''} ${
                isTuned
                  ? isLuxe
                    ? 'ring-1 ring-[#d4b483]/60'
                    : 'ring-1 ring-white/45'
                  : 'ring-1 ring-white/10'
              }`}
              onMouseEnter={() => setExpandedId(station.id)}
              onClick={() => {
                setExpandedId(station.id);
                onToggleStation(station);
              }}
              onKeyDown={(e) => {
                if (e.key === 'Enter' || e.key === ' ') {
                  e.preventDefault();
                  setExpandedId(station.id);
                  onToggleStation(station);
                }
              }}
            >
              {/* Gradient fallback + atmospheric station background */}
              <div className={`absolute inset-0 bg-gradient-to-br ${station.gradient}`} />
              <div
                className="cc-radio-img"
                style={{ backgroundImage: `url('${station.bgImage}')` }}
              />

              {/* Collapsed vertical wordmark */}
              <div className="cc-radio-v-title">
                {isPlayingThis && (
                  <span className="mr-1.5 inline-block h-1.5 w-1.5 rounded-full bg-red-500 animate-pulse" />
                )}
                {wordmark}
              </div>

              {/* Expanded content */}
              <div className="cc-radio-content">
                <div className="flex items-start justify-between gap-2">
                  <div className="cc-radio-idx">
                    {String(i + 1).padStart(2, '0')} / {String(visibleStations.length).padStart(2, '0')}
                    {isPlayingThis && (
                      <span className="ml-2 inline-flex items-center gap-1 rounded-full bg-red-500/20 px-1.5 py-0.5 text-[9px] font-bold tracking-wider text-red-300 border border-red-500/35">
                        <span className="h-1.5 w-1.5 rounded-full bg-red-500 animate-pulse" />
                        LIVE
                      </span>
                    )}
                  </div>
                  <div className="cc-radio-logo">
                    <StationBrandLogo stationId={station.id} compact />
                  </div>
                </div>

                <div className="cc-radio-meta">
                  <div className="min-w-0">
                    <div className="cc-radio-title truncate">{station.name}</div>
                    <div className="cc-radio-sub truncate">{station.subtitle}</div>
                  </div>
                  <button
                    type="button"
                    className={`cc-radio-cta shrink-0 ${
                      isPlayingThis
                        ? 'bg-white text-black border-white'
                        : 'bg-white/15 text-white border-white/25 hover:bg-white/25'
                    }`}
                    onClick={(e) => {
                      e.stopPropagation();
                      setExpandedId(station.id);
                      onToggleStation(station);
                    }}
                  >
                    {isLoadingThis ? (
                      <>
                        <Loader2 className="h-3 w-3 animate-spin" />
                        <span>Tuning</span>
                      </>
                    ) : isPlayingThis ? (
                      <>
                        <Pause className="h-3 w-3 fill-current" />
                        <span>Playing</span>
                      </>
                    ) : (
                      <>
                        <Play className="h-3 w-3 fill-current" />
                        <span>Listen</span>
                      </>
                    )}
                  </button>
                </div>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}

const ACCORDION_CSS = `
.cc-radio-cards {
  display: flex;
  gap: 8px;
  width: 100%;
  height: 215px;
}

.cc-radio-cards-scroll {
  overflow-x: auto;
  padding-bottom: 4px;
  scrollbar-width: thin;
  scrollbar-color: rgba(255,255,255,0.2) transparent;
}

.cc-radio-cards-scroll .cc-radio-card {
  min-width: 46px;
}

.cc-radio-cards-scroll .cc-radio-card.active {
  min-width: 220px;
}

.cc-radio-card {
  position: relative;
  flex: 0.65;
  min-width: 40px;
  border-radius: 14px;
  overflow: hidden;
  cursor: pointer;
  transition: flex 0.75s cubic-bezier(0.2, 1, 0.3, 1);
  will-change: flex;
  background: #141416;
}

.cc-radio-card.active {
  flex: 3.4;
}

.cc-radio-img {
  position: absolute;
  inset: 0;
  background-size: cover;
  background-position: center;
  transform: scale(1.06);
  transition: transform 0.9s cubic-bezier(0.2, 1, 0.3, 1),
              filter 0.75s cubic-bezier(0.2, 1, 0.3, 1);
  filter: grayscale(35%) brightness(0.65);
}

.cc-radio-card.active .cc-radio-img {
  transform: scale(1);
  filter: grayscale(0%) brightness(0.92);
}

.cc-radio-card::after {
  content: '';
  position: absolute;
  inset: 0;
  background: linear-gradient(
    to top,
    rgba(0, 0, 0, 0.82) 0%,
    rgba(0, 0, 0, 0.34) 42%,
    rgba(0, 0, 0, 0.14) 68%,
    rgba(0, 0, 0, 0.48) 100%
  );
  pointer-events: none;
}

.cc-radio-content {
  position: relative;
  z-index: 2;
  height: 100%;
  padding: 14px;
  display: flex;
  flex-direction: column;
  color: #fff;
}

.cc-radio-idx {
  font-size: 10px;
  letter-spacing: 0.14em;
  color: rgba(255, 255, 255, 0.75);
  font-weight: 600;
  display: flex;
  align-items: center;
  white-space: nowrap;
}

.cc-radio-logo {
  opacity: 0;
  transform: translateY(-4px);
  transition: opacity 0.35s ease 0.15s,
              transform 0.5s cubic-bezier(0.2, 1, 0.3, 1) 0.15s;
}

.cc-radio-card.active .cc-radio-logo {
  opacity: 1;
  transform: translateY(0);
}

.cc-radio-meta {
  margin-top: auto;
  display: flex;
  align-items: flex-end;
  justify-content: space-between;
  gap: 10px;
}

.cc-radio-title {
  font-size: 16px;
  font-weight: 700;
  letter-spacing: -0.015em;
  opacity: 0;
  transform: translateY(6px);
  transition: opacity 0.35s ease 0.15s,
              transform 0.5s cubic-bezier(0.2, 1, 0.3, 1) 0.15s;
}

.cc-radio-sub {
  font-size: 11px;
  color: rgba(255, 255, 255, 0.72);
  margin-top: 2px;
  opacity: 0;
  transform: translateY(6px);
  transition: opacity 0.35s ease 0.18s,
              transform 0.5s cubic-bezier(0.2, 1, 0.3, 1) 0.18s;
}

.cc-radio-card.active .cc-radio-title,
.cc-radio-card.active .cc-radio-sub {
  opacity: 1;
  transform: translateY(0);
}

.cc-radio-v-title {
  position: absolute;
  left: 50%;
  bottom: 14px;
  transform: translateX(-50%) rotate(180deg);
  writing-mode: vertical-rl;
  font-size: 11px;
  font-weight: 600;
  letter-spacing: 0.14em;
  text-transform: uppercase;
  color: rgba(255, 255, 255, 0.88);
  white-space: nowrap;
  transition: opacity 0.25s ease;
  z-index: 2;
  pointer-events: none;
}

.cc-radio-card.active .cc-radio-v-title {
  opacity: 0;
}

.cc-radio-cta {
  font-size: 10px;
  letter-spacing: 0.12em;
  text-transform: uppercase;
  font-weight: 700;
  padding: 6px 11px;
  border-radius: 9999px;
  border-width: 1px;
  display: inline-flex;
  align-items: center;
  gap: 5px;
  cursor: pointer;
  opacity: 0;
  transform: translateY(6px);
  transition: opacity 0.35s ease 0.2s,
              transform 0.5s cubic-bezier(0.2, 1, 0.3, 1) 0.2s,
              background-color 0.2s ease;
}

.cc-radio-card.active .cc-radio-cta {
  opacity: 1;
  transform: translateY(0);
}

@media (prefers-reduced-motion: reduce) {
  .cc-radio-card,
  .cc-radio-img,
  .cc-radio-title,
  .cc-radio-sub,
  .cc-radio-cta,
  .cc-radio-logo,
  .cc-radio-v-title {
    transition-duration: 0.15s !important;
  }
}
`;
