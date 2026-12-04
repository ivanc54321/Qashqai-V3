import React, { useEffect, useRef, useState } from 'react';
import { Clock, CornerUpRight, MapPin } from 'lucide-react';
import { VoiceOrb, VoiceWaveform } from '@/components/ui/voice-orb';

interface ObsidianNavMapProps {
  onOpenMap: () => void;
  onOpenAiChat?: () => void;
  assistantOpen?: boolean;
  destination?: string;
  street?: string;
  distanceTurn?: string;
  remaining?: string;
}

const AUTO_SLIDE_MS = 6000;
const SWIPE_THRESHOLD_PX = 28;

export const ObsidianNavMap: React.FC<ObsidianNavMapProps> = ({
  onOpenMap,
  onOpenAiChat,
  assistantOpen = false,
  destination = 'Westwood Cross',
  street = 'Thanet Way',
  distanceTurn = '280',
  remaining = '3.3 mi   17 min',
}) => {
  const hasAiSlide = Boolean(onOpenAiChat);
  const [activeSlide, setActiveSlide] = useState<0 | 1>(0);
  const [dragOffset, setDragOffset] = useState(0);
  const [isDragging, setIsDragging] = useState(false);
  const [isHovered, setIsHovered] = useState(false);
  const [timerSeed, setTimerSeed] = useState(0);

  const swipeStartY = useRef<number | null>(null);
  const didSwipeRef = useRef(false);

  // Focus the AI slide while the assistant is open
  useEffect(() => {
    if (assistantOpen && hasAiSlide) {
      setActiveSlide(1);
    }
  }, [assistantOpen, hasAiSlide]);

  // Continuous 6s vertical auto-slide loop (paused while AI Assistant is open, dragging, or hovered)
  useEffect(() => {
    if (!hasAiSlide || assistantOpen || isDragging || isHovered) return;
    const id = window.setInterval(() => {
      setActiveSlide((prev) => (prev === 0 ? 1 : 0));
    }, AUTO_SLIDE_MS);
    return () => window.clearInterval(id);
  }, [hasAiSlide, assistantOpen, isDragging, isHovered, timerSeed]);

  const selectSlide = (slide: 0 | 1) => {
    setActiveSlide(slide);
    setTimerSeed((s) => s + 1);
  };

  const handlePointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    if (!hasAiSlide) return;
    // Ignore pointer starts on indicator dots
    if ((e.target as HTMLElement).closest('[data-slide-dot="true"]')) return;
    swipeStartY.current = e.clientY;
    didSwipeRef.current = false;
    setIsDragging(true);
  };

  const handlePointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    if (swipeStartY.current === null) return;
    const deltaY = e.clientY - swipeStartY.current;
    if (Math.abs(deltaY) > 6) {
      // Soft resistance clamping
      const clamped = Math.max(-56, Math.min(56, deltaY * 0.55));
      setDragOffset(clamped);
    }
  };

  const handlePointerEnd = (e: React.PointerEvent<HTMLDivElement>) => {
    if (swipeStartY.current === null) return;
    const deltaY = e.clientY - swipeStartY.current;
    swipeStartY.current = null;
    setIsDragging(false);
    setDragOffset(0);

    if (deltaY <= -SWIPE_THRESHOLD_PX) {
      didSwipeRef.current = true;
      selectSlide(1);
    } else if (deltaY >= SWIPE_THRESHOLD_PX) {
      didSwipeRef.current = true;
      selectSlide(0);
    }
  };

  const handleNavClick = () => {
    if (didSwipeRef.current) {
      didSwipeRef.current = false;
      return;
    }
    onOpenMap();
  };

  const handleAiClick = () => {
    if (didSwipeRef.current) {
      didSwipeRef.current = false;
      return;
    }
    onOpenAiChat?.();
  };

  return (
    <div
      onMouseEnter={() => setIsHovered(true)}
      onMouseLeave={() => setIsHovered(false)}
      onPointerDown={handlePointerDown}
      onPointerMove={handlePointerMove}
      onPointerUp={handlePointerEnd}
      onPointerCancel={() => {
        swipeStartY.current = null;
        setIsDragging(false);
        setDragOffset(0);
      }}
      className="relative h-full w-full overflow-hidden rounded-2xl obsidian-card touch-pan-x select-none"
    >
      {/* Vertical 2-Slide Track */}
      <div
        className={`flex h-full w-full flex-col ${
          isDragging
            ? 'transition-none'
            : 'transition-transform duration-700 ease-[cubic-bezier(0.22,1,0.36,1)]'
        }`}
        style={{
          transform: `translate3d(0, calc(${activeSlide === 0 ? '0%' : '-100%'} + ${dragOffset}px), 0)`,
        }}
      >
        {/* SLIDE 0: Dark Vector Navigation Map */}
        <button
          type="button"
          onClick={handleNavClick}
          className="group relative flex h-full w-full shrink-0 flex-col justify-between overflow-hidden p-3.5 text-left transition hover:brightness-110 cursor-pointer focus:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-[#d4b483]/60"
          aria-label="Open Navigation Map"
        >
          {/* Bespoke Dark Vector Road Network (matches reference cockpit map) */}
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
              <circle r="24" fill="rgba(10,10,12,0.55)" stroke="rgba(255,255,255,0.16)" strokeWidth="1" />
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
              <path
                d="M 0 -13 L 9.5 10 L 0 5.5 L -9.5 10 Z"
                fill="url(#nav-arrow-metal)"
                stroke="rgba(0,0,0,0.45)"
                strokeWidth="0.6"
              />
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

          {/* Top-Left Turn Instruction */}
          <div className="relative z-10 flex items-start gap-2.5 pr-5">
            <CornerUpRight className="mt-0.5 h-7 w-7 shrink-0 text-[#f5f2ec] stroke-[2.6]" />
            <div className="min-w-0">
              <div className="flex items-baseline gap-1.5 leading-none">
                <span className="text-2xl sm:text-[26px] font-semibold tracking-tight text-[#f5f2ec] tabular-nums">
                  {distanceTurn}
                </span>
                <span className="text-xs font-medium text-[#b5afa5]">m onto</span>
              </div>
              <div className="mt-1 truncate text-sm font-medium text-[#e7e2d8]">{street}</div>
            </div>
          </div>

          {/* Bottom-Left Destination & ETA */}
          <div className="relative z-10 flex flex-col gap-1 pr-5">
            <div className="flex items-center gap-1.5 text-xs font-medium text-[#d8d3c9]">
              <MapPin className="h-3.5 w-3.5 shrink-0 text-[#9a958d]" />
              <span className="truncate">{destination}</span>
            </div>
            <div className="flex items-center gap-1.5 text-[11px] text-[#8d887f]">
              <Clock className="h-3 w-3 shrink-0" />
              <span className="truncate tabular-nums">{remaining}</span>
            </div>
          </div>
        </button>

        {/* SLIDE 1: Full-Section Large AI VoiceOrb Button */}
        {hasAiSlide && (
          <button
            type="button"
            onClick={handleAiClick}
            aria-label="Open Qashqai AI Assistant"
            className="group/ai relative flex h-full w-full shrink-0 flex-col items-center justify-center gap-6 overflow-hidden px-6 py-5 text-center transition hover:brightness-110 cursor-pointer focus:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-[#d4b483]/60"
            style={{
              background:
                'radial-gradient(circle at 50% 38%, rgba(212,180,131,0.14) 0%, rgba(16,14,12,0.92) 48%, #060607 100%)',
            }}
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
        )}
      </div>

      {/* Right-Edge Vertical Slide Indicator Dots */}
      {hasAiSlide && (
        <div
          className="absolute right-3 top-1/2 z-20 flex -translate-y-1/2 flex-col items-center gap-2"
          role="tablist"
          aria-label="Navigation and AI slides"
        >
          <button
            type="button"
            data-slide-dot="true"
            role="tab"
            aria-selected={activeSlide === 0}
            aria-label="Show Navigation Map"
            onClick={(e) => {
              e.stopPropagation();
              selectSlide(0);
            }}
            className={`rounded-full transition-all duration-300 cursor-pointer ${
              activeSlide === 0
                ? 'h-5 w-1.5 bg-[#d4b483] shadow-[0_0_8px_rgba(212,180,131,0.7)]'
                : 'h-1.5 w-1.5 bg-white/30 hover:bg-white/60'
            }`}
          />
          <button
            type="button"
            data-slide-dot="true"
            role="tab"
            aria-selected={activeSlide === 1}
            aria-label="Show Qashqai AI"
            onClick={(e) => {
              e.stopPropagation();
              selectSlide(1);
            }}
            className={`rounded-full transition-all duration-300 cursor-pointer ${
              activeSlide === 1
                ? 'h-5 w-1.5 bg-[#d4b483] shadow-[0_0_8px_rgba(212,180,131,0.7)]'
                : 'h-1.5 w-1.5 bg-white/30 hover:bg-white/60'
            }`}
          />
        </div>
      )}
    </div>
  );
};
