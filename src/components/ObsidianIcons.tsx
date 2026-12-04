import React from 'react';

interface MetallicIconProps {
  active?: boolean;
  className?: string;
}

const MetallicDefs: React.FC<{ id: string; active?: boolean }> = ({ id, active }) => (
  <defs>
    <linearGradient id={id} x1="0%" y1="0%" x2="100%" y2="100%">
      {active ? (
        <>
          <stop offset="0%" stopColor="#fff7e8" />
          <stop offset="48%" stopColor="#e3c594" />
          <stop offset="100%" stopColor="#a88450" />
        </>
      ) : (
        <>
          <stop offset="0%" stopColor="#d4d0c8" />
          <stop offset="52%" stopColor="#8d887f" />
          <stop offset="100%" stopColor="#4f4c46" />
        </>
      )}
    </linearGradient>
  </defs>
);

export const MetallicHomeIcon: React.FC<MetallicIconProps> = ({ active, className = 'h-5 w-5' }) => (
  <svg
    viewBox="0 0 24 24"
    fill="none"
    className={`${className} metallic-icon ${active ? 'metallic-icon-active scale-105' : ''}`}
    aria-hidden="true"
  >
    <MetallicDefs id="metal-home" active={active} />
    <path
      d="M4 10.5L12 4l8 6.5V19a1.5 1.5 0 0 1-1.5 1.5h-4v-5.2a2.5 2.5 0 0 0-5 0v5.2h-4A1.5 1.5 0 0 1 4 19v-8.5Z"
      fill="url(#metal-home)"
    />
  </svg>
);

export const MetallicNavIcon: React.FC<MetallicIconProps> = ({ active, className = 'h-5 w-5' }) => (
  <svg
    viewBox="0 0 24 24"
    fill="none"
    className={`${className} metallic-icon ${active ? 'metallic-icon-active scale-105' : ''}`}
    aria-hidden="true"
  >
    <MetallicDefs id="metal-nav" active={active} />
    <path
      d="M20.5 3.5L3.8 10.6c-.8.35-.74 1.5.1 1.77l6.65 2.13 2.13 6.65c.27.84 1.42.9 1.77.1L21.5 4.5a.75.75 0 0 0-1-1Z"
      fill="url(#metal-nav)"
    />
  </svg>
);

export const MetallicMusicIcon: React.FC<MetallicIconProps> = ({ active, className = 'h-5 w-5' }) => (
  <svg
    viewBox="0 0 24 24"
    fill="none"
    className={`${className} metallic-icon ${active ? 'metallic-icon-active scale-105' : ''}`}
    aria-hidden="true"
  >
    <MetallicDefs id="metal-music" active={active} />
    <path
      d="M17.5 4.2a1.2 1.2 0 0 1 1.5 1.16v10.14a3.2 3.2 0 1 1-1.8-2.88V8.15l-7.2 1.9V17.5a3.2 3.2 0 1 1-1.8-2.88V7.2c0-.54.36-1.01.88-1.15l8.42-1.85Z"
      fill="url(#metal-music)"
    />
  </svg>
);

export const MetallicCarIcon: React.FC<MetallicIconProps> = ({ active, className = 'h-5 w-5' }) => (
  <svg
    viewBox="0 0 24 24"
    fill="none"
    className={`${className} metallic-icon ${active ? 'metallic-icon-active scale-105' : ''}`}
    aria-hidden="true"
  >
    <MetallicDefs id="metal-car" active={active} />
    <path
      d="M6.4 6.2A2.4 2.4 0 0 1 8.65 4.6h6.7a2.4 2.4 0 0 1 2.25 1.6l1.35 3.85c.65.45 1.05 1.2 1.05 2.02v4.68a1.25 1.25 0 0 1-1.25 1.25h-1.2a1.25 1.25 0 0 1-1.25-1.25V15.8H7.7v.95A1.25 1.25 0 0 1 6.45 18H5.25A1.25 1.25 0 0 1 4 16.75v-4.68c0-.82.4-1.57 1.05-2.02L6.4 6.2Zm1.4 1.1-.95 2.7h10.3l-.95-2.7a.85.85 0 0 0-.8-.55H8.6a.85.85 0 0 0-.8.55ZM7.25 13.6a1.1 1.1 0 1 0 0-2.2 1.1 1.1 0 0 0 0 2.2Zm9.5 0a1.1 1.1 0 1 0 0-2.2 1.1 1.1 0 0 0 0 2.2Z"
      fill="url(#metal-car)"
    />
  </svg>
);

export const MetallicAppsIcon: React.FC<MetallicIconProps> = ({ active, className = 'h-5 w-5' }) => (
  <svg
    viewBox="0 0 24 24"
    fill="none"
    className={`${className} metallic-icon ${active ? 'metallic-icon-active scale-105' : ''}`}
    aria-hidden="true"
  >
    <MetallicDefs id="metal-apps" active={active} />
    <rect x="4" y="4" width="6.8" height="6.8" rx="1.8" fill="url(#metal-apps)" />
    <rect x="13.2" y="4" width="6.8" height="6.8" rx="1.8" fill="url(#metal-apps)" />
    <rect x="4" y="13.2" width="6.8" height="6.8" rx="1.8" fill="url(#metal-apps)" />
    <rect x="13.2" y="13.2" width="6.8" height="6.8" rx="1.8" fill="url(#metal-apps)" />
  </svg>
);

export const MetallicVoiceIcon: React.FC<MetallicIconProps> = ({ active, className = 'h-5 w-5' }) => (
  <svg
    viewBox="0 0 24 24"
    fill="none"
    className={`${className} metallic-icon ${active ? 'metallic-icon-active scale-105' : ''}`}
    aria-hidden="true"
  >
    <MetallicDefs id="metal-voice" active={active} />
    <rect x="9" y="3.5" width="6" height="10.5" rx="3" fill="url(#metal-voice)" />
    <path
      d="M6.2 11.2a5.8 5.8 0 0 0 11.6 0M12 17v3.2m-3 0h6"
      stroke="url(#metal-voice)"
      strokeWidth="1.9"
      strokeLinecap="round"
    />
  </svg>
);

export const MetallicThemeIcon: React.FC<MetallicIconProps> = ({ active, className = 'h-5 w-5' }) => (
  <svg
    viewBox="0 0 24 24"
    fill="none"
    className={`${className} metallic-icon ${active ? 'metallic-icon-active scale-105' : ''}`}
    aria-hidden="true"
  >
    <MetallicDefs id="metal-theme" active={active} />
    <path
      d="M12 3.2a8.8 8.8 0 1 0 0 17.6c1.25 0 2.1-.85 2.1-1.95 0-.52-.2-.96-.52-1.32-.3-.33-.48-.75-.48-1.22 0-.98.8-1.76 1.78-1.76h2.12A4.8 4.8 0 0 0 21.8 9.8C21.8 6.1 17.4 3.2 12 3.2Zm-4.2 8a1.2 1.2 0 1 1 0-2.4 1.2 1.2 0 0 1 0 2.4Zm2.6-3.4a1.2 1.2 0 1 1 0-2.4 1.2 1.2 0 0 1 0 2.4Zm4.2 0a1.2 1.2 0 1 1 0-2.4 1.2 1.2 0 0 1 0 2.4Zm2.8 3.4a1.2 1.2 0 1 1 0-2.4 1.2 1.2 0 0 1 0 2.4Z"
      fill="url(#metal-theme)"
    />
  </svg>
);

export const SurroundLensMotif: React.FC<{ className?: string }> = ({ className = '' }) => (
  <svg viewBox="0 0 120 80" fill="none" className={className} aria-hidden="true">
    <circle cx="72" cy="52" r="34" stroke="rgba(212,180,131,0.16)" strokeWidth="1.2" />
    <circle cx="72" cy="52" r="24" fill="rgba(255,255,255,0.03)" stroke="rgba(255,255,255,0.08)" />
    <circle cx="72" cy="52" r="13" fill="rgba(0,0,0,0.45)" stroke="rgba(212,180,131,0.25)" />
    <text
      x="56"
      y="56"
      fill="rgba(255,255,255,0.09)"
      fontSize="14"
      fontWeight="700"
      letterSpacing="1"
    >
      360°
    </text>
  </svg>
);

export const ServicesGridMotif: React.FC<{ className?: string }> = ({ className = '' }) => (
  <svg viewBox="0 0 100 72" fill="none" className={className} aria-hidden="true">
    <rect x="28" y="14" width="26" height="22" rx="4" fill="rgba(255,255,255,0.04)" />
    <rect x="58" y="14" width="26" height="22" rx="4" fill="rgba(212,180,131,0.07)" />
    <rect x="28" y="40" width="26" height="22" rx="4" fill="rgba(212,180,131,0.05)" />
    <rect x="58" y="40" width="26" height="22" rx="4" fill="rgba(255,255,255,0.03)" />
  </svg>
);
