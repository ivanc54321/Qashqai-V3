import React from 'react';
import { Clock, CornerUpRight, MapPin } from 'lucide-react';

interface ObsidianNavMapProps {
  onOpenMap: () => void;
  destination?: string;
  street?: string;
  distanceTurn?: string;
  remaining?: string;
}

export const ObsidianNavMap: React.FC<ObsidianNavMapProps> = ({
  onOpenMap,
  destination = 'Westwood Cross',
  street = 'Thanet Way',
  distanceTurn = '280',
  remaining = '3.3 mi   17 min',
}) => {
  return (
    <button
      type="button"
      onClick={onOpenMap}
      className="group relative flex h-full w-full flex-col justify-between overflow-hidden rounded-2xl obsidian-card p-3.5 text-left transition hover:brightness-110 cursor-pointer"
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

      {/* Soft Black Feathered Edge Vignette (dissolves roads smoothly into card edges) */}
      <div
        className="pointer-events-none absolute inset-0 rounded-2xl"
        style={{
          boxShadow: 'inset 0 0 44px 24px #060607',
          background:
            'radial-gradient(ellipse 72% 68% at 50% 52%, rgba(6,6,7,0) 42%, rgba(6,6,7,0.72) 82%, rgba(5,5,6,0.98) 100%)',
        }}
        aria-hidden="true"
      />

      {/* Top-Left Turn Instruction */}
      <div className="relative z-10 flex items-start gap-2.5">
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
      <div className="relative z-10 flex flex-col gap-1">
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
  );
};
