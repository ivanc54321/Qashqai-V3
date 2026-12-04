import React from 'react';

export interface VoiceOrbProps {
  isActive?: boolean;
  size?: 'xs' | 'sm' | 'md' | 'lg' | 'xl';
  className?: string;
  onClick?: (e: React.MouseEvent<HTMLButtonElement>) => void;
  ariaLabel?: string;
}

const SIZE_MAP = {
  xs: { outer: 'h-6 w-6', ring1: '-inset-1', ring2: '-inset-2', ring3: '-inset-3' },
  sm: { outer: 'h-10 w-10', ring1: '-inset-1.5', ring2: '-inset-3', ring3: '-inset-4.5' },
  md: { outer: 'h-20 w-20', ring1: '-inset-3', ring2: '-inset-6', ring3: '-inset-9' },
  lg: { outer: 'h-32 w-32', ring1: '-inset-4', ring2: '-inset-8', ring3: '-inset-12' },
  xl: { outer: 'h-36 w-36 sm:h-40 sm:w-40', ring1: '-inset-4', ring2: '-inset-9', ring3: '-inset-14' },
} as const;

export const VoiceOrb: React.FC<VoiceOrbProps> = ({
  isActive = false,
  size = 'lg',
  className = '',
  onClick,
  ariaLabel = 'Voice Orb',
}) => {
  const dims = SIZE_MAP[size];

  const orbContent = (
    <span
      className={`relative inline-flex items-center justify-center rounded-full select-none ${dims.outer} ${className}`}
    >
      {/* Wide ambient halo matching app champagne-gold palette */}
      <span
        aria-hidden="true"
        className={`pointer-events-none absolute -inset-10 rounded-full blur-2xl transition-opacity duration-700 ${
          isActive ? 'opacity-75' : 'opacity-45'
        }`}
        style={{
          background:
            'radial-gradient(circle, rgba(176,142,92,0.28) 0%, rgba(112,86,52,0.14) 44%, rgba(6,6,7,0) 72%)',
        }}
      />

      {/* Concentric subtle ripple rings (matches reference image) */}
      <span
        aria-hidden="true"
        className={`pointer-events-none absolute ${dims.ring3} rounded-full border border-[#c4a26e]/[0.04]`}
        style={{
          animation: isActive ? 'voice-orb-ripple 3.6s ease-in-out infinite 0.6s' : 'voice-orb-ripple 6s ease-in-out infinite 0.6s',
        }}
      />
      <span
        aria-hidden="true"
        className={`pointer-events-none absolute ${dims.ring2} rounded-full border border-[#c4a26e]/[0.07]`}
        style={{
          animation: isActive ? 'voice-orb-ripple 3.6s ease-in-out infinite 0.3s' : 'voice-orb-ripple 6s ease-in-out infinite 0.3s',
        }}
      />
      <span
        aria-hidden="true"
        className={`pointer-events-none absolute ${dims.ring1} rounded-full border border-[#c4a26e]/[0.12]`}
        style={{
          animation: isActive ? 'voice-orb-ripple 3.6s ease-in-out infinite' : 'voice-orb-ripple 6s ease-in-out infinite',
        }}
      />

      {/* Smooth solid diagonal-gradient sphere */}
      <span
        aria-hidden="true"
        className={`relative h-full w-full overflow-hidden rounded-full transition-transform duration-500 ${
          isActive ? 'scale-[1.04]' : 'scale-100'
        }`}
        style={{
          background:
            'linear-gradient(135deg, #17120c 0%, #342617 30%, #634b2e 58%, #9a7b4f 84%, #b89664 100%)',
          boxShadow: isActive
            ? '0 0 32px rgba(176,142,92,0.34), inset -10px -12px 24px rgba(235,211,171,0.15), inset 10px 12px 28px rgba(5,4,3,0.72)'
            : '0 0 22px rgba(154,123,79,0.2), inset -8px -10px 20px rgba(235,211,171,0.11), inset 10px 12px 26px rgba(5,4,3,0.78)',
        }}
      >
        {/* Soft internal specular sheen */}
        <span
          className="absolute inset-0 rounded-full opacity-35"
          style={{
            background:
              'radial-gradient(circle at 76% 78%, rgba(235,211,171,0.42) 0%, rgba(176,142,92,0.12) 38%, rgba(0,0,0,0) 70%)',
          }}
        />
      </span>
    </span>
  );

  if (onClick) {
    return (
      <button
        type="button"
        onClick={onClick}
        aria-label={ariaLabel}
        className="inline-flex items-center justify-center rounded-full focus:outline-none focus-visible:ring-2 focus-visible:ring-[#d4b483]/70 cursor-pointer"
      >
        {orbContent}
      </button>
    );
  }

  return orbContent;
};

const WAVE_BAR_HEIGHTS = [
  14, 10, 18, 12, 8, 16, 20, 11, 15, 22, 13, 19, 24, 15, 22, 12, 18, 21, 10, 16, 20, 12, 17, 11, 15, 9, 13,
];

export const VoiceWaveform: React.FC<{ isActive?: boolean; className?: string }> = ({
  isActive = false,
  className = '',
}) => {
  return (
    <div
      aria-hidden="true"
      className={`flex h-7 items-center justify-center gap-[3.5px] ${className}`}
    >
      {WAVE_BAR_HEIGHTS.map((height, idx) => (
        <span
          key={idx}
          className={`w-[2.5px] rounded-full transition-colors duration-300 ${
            isActive ? 'bg-[#d4b483]/80' : 'bg-[#d4b483]/30'
          }`}
          style={{
            height: `${height}px`,
            animation: isActive
              ? `voice-orb-wave ${0.95 + (idx % 5) * 0.14}s ease-in-out infinite ${(idx % 7) * 0.08}s`
              : `voice-orb-wave ${2.4 + (idx % 4) * 0.35}s ease-in-out infinite ${(idx % 9) * 0.12}s`,
          }}
        />
      ))}
    </div>
  );
};
