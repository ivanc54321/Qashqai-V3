import React, { useState } from 'react';
import {
  ExternalLink,
  Plus,
  Trash2,
  Maximize2,
  X,
  Music2,
  Tv,
  Disc3,
  UserPlus,
  LogIn,
} from 'lucide-react';
import {
  DEFAULT_SPOTIFY_PRESETS,
  DEFAULT_YOUTUBE_PRESETS,
  DEFAULT_YTMUSIC_PRESETS,
  type SpotifyPreset,
  type YouTubePreset,
} from '../data/qashqaiData';

const SPOTIFY_STORAGE_KEY = 'qashqai_custom_spotify_v1';
const YOUTUBE_STORAGE_KEY = 'qashqai_custom_youtube_v1';
const YTMUSIC_STORAGE_KEY = 'qashqai_custom_ytmusic_v1';
const GOOGLE_ACCOUNTS_STORAGE_KEY = 'qashqai_ytmusic_accounts_v1';
const ACTIVE_ACCOUNT_STORAGE_KEY = 'qashqai_ytmusic_active_account_v1';
const YTMUSIC_HOME_STORAGE_KEY = 'qashqai_ytmusic_home_v1';
const SPOTIFY_HOME_STORAGE_KEY = 'qashqai_spotify_home_v1';

interface GoogleAccount {
  id: string;
  name: string;
  email: string;
  authIndex: number;
}

function parseSpotifyUrl(input: string): { embedType: 'playlist' | 'album' | 'track'; spotifyId: string } | null {
  const match = input.match(/spotify\.com\/(?:intl-[a-z]+\/)?(playlist|album|track)\/([a-zA-Z0-9]+)/i);
  if (match) {
    return {
      embedType: match[1].toLowerCase() as 'playlist' | 'album' | 'track',
      spotifyId: match[2],
    };
  }
  const uriMatch = input.match(/spotify:(playlist|album|track):([a-zA-Z0-9]+)/i);
  if (uriMatch) {
    return {
      embedType: uriMatch[1].toLowerCase() as 'playlist' | 'album' | 'track',
      spotifyId: uriMatch[2],
    };
  }
  return null;
}

function parseYouTubeUrl(input: string): { videoId?: string; playlistId?: string } | null {
  const trimmed = input.trim();
  const listMatch = trimmed.match(/[?&]list=([a-zA-Z0-9_-]+)/);
  const vMatch =
    trimmed.match(/[?&]v=([a-zA-Z0-9_-]{11})/) ||
    trimmed.match(/youtu\.be\/([a-zA-Z0-9_-]{11})/) ||
    trimmed.match(/youtube\.com\/(?:embed|live|shorts)\/([a-zA-Z0-9_-]{11})/);

  if (vMatch) {
    return { videoId: vMatch[1], playlistId: listMatch?.[1] };
  }
  if (listMatch) {
    return { playlistId: listMatch[1] };
  }
  return null;
}

interface StreamingAppsPanelProps {
  mode: 'spotify' | 'youtube' | 'ytmusic';
  isCompact?: boolean;
  onStopRadio?: () => void;
}

export const StreamingAppsPanel: React.FC<StreamingAppsPanelProps> = ({
  mode,
  isCompact = false,
  onStopRadio,
}) => {
  // Spotify state
  const [customSpotify, setCustomSpotify] = useState<SpotifyPreset[]>(() => {
    try {
      const raw = localStorage.getItem(SPOTIFY_STORAGE_KEY);
      return raw ? (JSON.parse(raw) as SpotifyPreset[]) : [];
    } catch {
      return [];
    }
  });
  const [activeSpotify, setActiveSpotify] = useState<SpotifyPreset>(DEFAULT_SPOTIFY_PRESETS[0]);
  const [spotifyUrl, setSpotifyUrl] = useState('');
  const [spotifyName, setSpotifyName] = useState('');
  const [spotifyErr, setSpotifyErr] = useState<string | null>(null);
  const [spotifyShowHome, setSpotifyShowHome] = useState<boolean>(() => {
    try {
      return localStorage.getItem(SPOTIFY_HOME_STORAGE_KEY) === '1';
    } catch {
      return false;
    }
  });

  const toggleSpotifyShowHome = (next: boolean) => {
    setSpotifyShowHome(next);
    try {
      localStorage.setItem(SPOTIFY_HOME_STORAGE_KEY, next ? '1' : '0');
    } catch {
      // Ignore storage errors
    }
  };

  // YouTube state
  const [customYouTube, setCustomYouTube] = useState<YouTubePreset[]>(() => {
    try {
      const raw = localStorage.getItem(YOUTUBE_STORAGE_KEY);
      return raw ? (JSON.parse(raw) as YouTubePreset[]) : [];
    } catch {
      return [];
    }
  });
  const [activeYouTube, setActiveYouTube] = useState<YouTubePreset>(DEFAULT_YOUTUBE_PRESETS[0]);
  const [youtubeUrl, setTvUrl] = useState('');
  const [youtubeName, setTvName] = useState('');
  const [youtubeErr, setTvErr] = useState<string | null>(null);
  const [ytFullscreen, setYtFullscreen] = useState(false);

  // YouTube Music + Multi-Account Google state
  const [googleAccounts, setGoogleAccounts] = useState<GoogleAccount[]>(() => {
    try {
      const raw = localStorage.getItem(GOOGLE_ACCOUNTS_STORAGE_KEY);
      if (raw) {
        const parsed = JSON.parse(raw) as GoogleAccount[];
        if (parsed.length > 0) return parsed;
      }
    } catch {
      // Ignore storage errors
    }
    return [
      { id: 'ga-default', name: 'Primary Account', email: 'Google Account #1', authIndex: 0 },
    ];
  });
  const [activeAccountId, setActiveAccountId] = useState<string>(() => {
    try {
      const saved = localStorage.getItem(ACTIVE_ACCOUNT_STORAGE_KEY);
      if (saved && googleAccounts.some((a) => a.id === saved)) return saved;
    } catch {
      // Ignore storage errors
    }
    return googleAccounts[0]?.id ?? 'ga-default';
  });
  const [googleSignInOpen, setGoogleSignInOpen] = useState(false);
  const [newAccName, setNewAccName] = useState('');
  const [newAccEmail, setNewAccEmail] = useState('');
  const [newAccErr, setNewAccErr] = useState<string | null>(null);

  const [customYtMusic, setCustomYtMusic] = useState<YouTubePreset[]>(() => {
    try {
      const raw = localStorage.getItem(YTMUSIC_STORAGE_KEY);
      return raw ? (JSON.parse(raw) as YouTubePreset[]) : [];
    } catch {
      return [];
    }
  });
  const [activeYtMusic, setActiveYtMusic] = useState<YouTubePreset>(DEFAULT_YTMUSIC_PRESETS[0]);
  const [ytmShowHome, setYtmShowHome] = useState<boolean>(() => {
    try {
      return localStorage.getItem(YTMUSIC_HOME_STORAGE_KEY) === '1';
    } catch {
      return false;
    }
  });

  const selectGoogleAccount = (id: string) => {
    setActiveAccountId(id);
    try {
      localStorage.setItem(ACTIVE_ACCOUNT_STORAGE_KEY, id);
    } catch {
      // Ignore storage errors
    }
  };

  const toggleYtmShowHome = (next: boolean) => {
    setYtmShowHome(next);
    try {
      localStorage.setItem(YTMUSIC_HOME_STORAGE_KEY, next ? '1' : '0');
    } catch {
      // Ignore storage errors
    }
  };
  const [ytmUrl, setYtmUrl] = useState('');
  const [ytmName, setYtmName] = useState('');
  const [ytmErr, setYtmErr] = useState<string | null>(null);

  const allYtMusic = [...customYtMusic, ...DEFAULT_YTMUSIC_PRESETS];
  const activeGoogleAccount =
    googleAccounts.find((a) => a.id === activeAccountId) ?? googleAccounts[0];

  const openGoogleSignInPopup = () => {
    setNewAccErr(null);
    setGoogleSignInOpen(true);
    try {
      const w = 520;
      const h = 680;
      const left = Math.max(0, Math.round((window.screen.width - w) / 2));
      const top = Math.max(0, Math.round((window.screen.height - h) / 2));
      window.open(
        'https://accounts.google.com/AccountChooser?continue=https%3A%2F%2Fmusic.youtube.com%2F',
        'GoogleSignInPopup',
        `width=${w},height=${h},left=${left},top=${top},menubar=no,toolbar=no,status=no`
      );
    } catch {
      // Ignore popup blockers; in-app modal still lets user add account
    }
  };

  const handleSaveGoogleAccount = (e: React.FormEvent) => {
    e.preventDefault();
    const email = newAccEmail.trim();
    const name = newAccName.trim() || email.split('@')[0] || `Account #${googleAccounts.length + 1}`;
    if (!email || !email.includes('@')) {
      setNewAccErr('Enter a valid Google email address.');
      return;
    }
    const nextAccount: GoogleAccount = {
      id: `ga-${Date.now()}`,
      name,
      email,
      authIndex: googleAccounts.length,
    };
    const updated = [...googleAccounts, nextAccount];
    setGoogleAccounts(updated);
    selectGoogleAccount(nextAccount.id);
    try {
      localStorage.setItem(GOOGLE_ACCOUNTS_STORAGE_KEY, JSON.stringify(updated));
    } catch {
      // Ignore storage errors
    }
    setNewAccName('');
    setNewAccEmail('');
    setNewAccErr(null);
    setGoogleSignInOpen(false);
  };

  const handleRemoveGoogleAccount = (id: string) => {
    if (googleAccounts.length <= 1) return;
    const updated = googleAccounts
      .filter((a) => a.id !== id)
      .map((a, idx) => ({ ...a, authIndex: idx }));
    setGoogleAccounts(updated);
    if (activeAccountId === id && updated[0]) {
      selectGoogleAccount(updated[0].id);
    }
    try {
      localStorage.setItem(GOOGLE_ACCOUNTS_STORAGE_KEY, JSON.stringify(updated));
    } catch {
      // Ignore storage errors
    }
  };

  const handleAddYtMusic = (e: React.FormEvent) => {
    e.preventDefault();
    const parsed = parseYouTubeUrl(ytmUrl);
    if (!parsed) {
      setYtmErr('Paste a valid music.youtube.com track or playlist URL.');
      return;
    }
    setYtmErr(null);
    const nextItem: YouTubePreset = {
      id: `ytm-custom-${Date.now()}`,
      name: ytmName.trim() || (parsed.playlistId && !parsed.videoId ? 'YT Music Playlist' : 'YT Music Track'),
      subtitle: `${activeGoogleAccount?.name ?? 'YouTube Music'} • Saved`,
      videoId: parsed.videoId,
      playlistId: parsed.playlistId,
      custom: true,
    };
    const updated = [nextItem, ...customYtMusic];
    setCustomYtMusic(updated);
    setActiveYtMusic(nextItem);
    onStopRadio?.();
    setYtmUrl('');
    setYtmName('');
    try {
      localStorage.setItem(YTMUSIC_STORAGE_KEY, JSON.stringify(updated));
    } catch {
      // Ignore storage errors
    }
  };

  const handleDeleteYtMusic = (id: string) => {
    const updated = customYtMusic.filter((item) => item.id !== id);
    setCustomYtMusic(updated);
    if (activeYtMusic.id === id) setActiveYtMusic(DEFAULT_YTMUSIC_PRESETS[0]);
    try {
      localStorage.setItem(YTMUSIC_STORAGE_KEY, JSON.stringify(updated));
    } catch {
      // Ignore storage errors
    }
  };

  const allSpotify = [...customSpotify, ...DEFAULT_SPOTIFY_PRESETS];
  const allYouTube = [...customYouTube, ...DEFAULT_YOUTUBE_PRESETS];

  const handleAddSpotify = (e: React.FormEvent) => {
    e.preventDefault();
    const parsed = parseSpotifyUrl(spotifyUrl);
    if (!parsed) {
      setSpotifyErr('Paste a valid Spotify playlist, album, or track URL.');
      return;
    }
    setSpotifyErr(null);
    const nextItem: SpotifyPreset = {
      id: `sp-custom-${Date.now()}`,
      name: spotifyName.trim() || `My ${parsed.embedType}`,
      subtitle: 'Saved Spotify Link',
      embedType: parsed.embedType,
      spotifyId: parsed.spotifyId,
      custom: true,
    };
    const updated = [nextItem, ...customSpotify];
    setCustomSpotify(updated);
    setActiveSpotify(nextItem);
    onStopRadio?.();
    setSpotifyUrl('');
    setSpotifyName('');
    try {
      localStorage.setItem(SPOTIFY_STORAGE_KEY, JSON.stringify(updated));
    } catch {
      // ignore
    }
  };

  const handleDeleteSpotify = (id: string) => {
    const updated = customSpotify.filter((p) => p.id !== id);
    setCustomSpotify(updated);
    if (activeSpotify.id === id) setActiveSpotify(DEFAULT_SPOTIFY_PRESETS[0]);
    try {
      localStorage.setItem(SPOTIFY_STORAGE_KEY, JSON.stringify(updated));
    } catch {
      // ignore
    }
  };

  const handleAddYouTube = (e: React.FormEvent) => {
    e.preventDefault();
    const parsed = parseYouTubeUrl(youtubeUrl);
    if (!parsed) {
      setTvErr('Paste a valid YouTube video, live stream, or playlist URL.');
      return;
    }
    setTvErr(null);
    const nextItem: YouTubePreset = {
      id: `yt-custom-${Date.now()}`,
      name: youtubeName.trim() || (parsed.playlistId && !parsed.videoId ? 'My Playlist' : 'Saved Video'),
      subtitle: 'Saved YouTube Link',
      videoId: parsed.videoId,
      playlistId: parsed.playlistId,
      custom: true,
    };
    const updated = [nextItem, ...customYouTube];
    setCustomYouTube(updated);
    setActiveYouTube(nextItem);
    onStopRadio?.();
    setTvUrl('');
    setTvName('');
    try {
      localStorage.setItem(YOUTUBE_STORAGE_KEY, JSON.stringify(updated));
    } catch {
      // ignore
    }
  };

  const handleDeleteYouTube = (id: string) => {
    const updated = customYouTube.filter((p) => p.id !== id);
    setCustomYouTube(updated);
    if (activeYouTube.id === id) setActiveYouTube(DEFAULT_YOUTUBE_PRESETS[0]);
    try {
      localStorage.setItem(YOUTUBE_STORAGE_KEY, JSON.stringify(updated));
    } catch {
      // ignore
    }
  };

  if (mode === 'spotify') {
    const embedSrc = `https://open.spotify.com/embed/${activeSpotify.embedType}/${activeSpotify.spotifyId}?utm_source=generator&theme=0`;
    const openUrl = `https://open.spotify.com/${activeSpotify.embedType}/${activeSpotify.spotifyId}`;

    return (
      <div className="flex flex-col gap-2.5">
        {/* Header + 1-tap Native App Launcher */}
        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-2 min-w-0">
            <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-xl bg-[#1DB954]/20 text-[#1DB954]">
              <Music2 className="h-4 w-4" />
            </span>
            <div className="min-w-0">
              <div className="truncate text-xs font-semibold text-white">{activeSpotify.name}</div>
              <div className="truncate text-[10px] text-zinc-400">{activeSpotify.subtitle}</div>
            </div>
          </div>
          <a
            href={openUrl}
            target="_blank"
            rel="noopener noreferrer"
            onClick={() => onStopRadio?.()}
            className="inline-flex shrink-0 items-center gap-1.5 rounded-xl bg-[#1DB954] px-3 py-1.5 text-[11px] font-bold text-black hover:bg-[#1ed760] transition"
          >
            <span>Open Spotify App</span>
            <ExternalLink className="h-3 w-3" />
          </a>
        </div>

        {/* Preset & Saved Playlist Segmented Strip + Spotify Home */}
        <div className="flex items-center gap-1 rounded-xl border border-white/10 bg-white/[0.03] p-1 overflow-x-auto">
          <button
            type="button"
            onClick={() => {
              toggleSpotifyShowHome(!spotifyShowHome);
              onStopRadio?.();
            }}
            className={`shrink-0 rounded-lg px-2.5 py-1 text-[11px] font-semibold transition cursor-pointer ${
              spotifyShowHome
                ? 'bg-[#1DB954] text-black shadow-sm'
                : 'text-zinc-300 hover:bg-white/[0.06] hover:text-white'
            }`}
            title="Open Spotify Home Hub"
          >
            Spotify Home
          </button>
          <span className="h-4 w-px shrink-0 bg-white/10" aria-hidden="true" />
          {allSpotify.map((item) => {
            const selected = !spotifyShowHome && activeSpotify.id === item.id;
            return (
              <div
                key={item.id}
                className={`flex shrink-0 items-center gap-1 rounded-lg px-2.5 py-1 text-[11px] font-semibold transition ${
                  selected
                    ? 'bg-[#1DB954]/20 text-[#1ed760]'
                    : 'text-zinc-400 hover:bg-white/[0.06] hover:text-zinc-200'
                }`}
              >
                <button
                  type="button"
                  onClick={() => {
                    toggleSpotifyShowHome(false);
                    setActiveSpotify(item);
                    onStopRadio?.();
                  }}
                  className="cursor-pointer"
                >
                  {item.name}
                </button>
                {item.custom && (
                  <button
                    type="button"
                    onClick={() => handleDeleteSpotify(item.id)}
                    className="rounded p-0.5 text-zinc-500 opacity-60 hover:bg-red-500/20 hover:text-red-300 hover:opacity-100 transition cursor-pointer"
                    aria-label={`Remove ${item.name}`}
                    title={`Remove ${item.name}`}
                  >
                    <X className="h-3 w-3" />
                  </button>
                )}
              </div>
            );
          })}
        </div>

        {/* Embedded Dark Spotify Player OR Interactive Spotify Home Hub */}
        <div className="overflow-hidden rounded-2xl border border-white/10 bg-zinc-950">
          {spotifyShowHome ? (
            <div
              className={`flex flex-col justify-between bg-gradient-to-br from-[#1DB954]/15 via-zinc-950 to-black p-3 ${
                isCompact ? 'h-[152px]' : 'h-[232px]'
              }`}
            >
              <div className="flex items-center justify-between gap-2">
                <div className="min-w-0">
                  <div className="text-xs font-bold text-white">Spotify Home</div>
                  <div className="truncate text-[10px] text-zinc-400">
                    Select a playlist below or open the full Spotify web player
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => {
                    onStopRadio?.();
                    window.open(
                      'https://open.spotify.com',
                      'SpotifyHome',
                      'width=1120,height=740,menubar=no,toolbar=no,status=no'
                    );
                  }}
                  className="inline-flex shrink-0 items-center gap-1.5 rounded-xl bg-[#1DB954] px-3 py-1.5 text-[11px] font-bold text-black hover:bg-[#1ed760] transition cursor-pointer shadow-lg"
                >
                  <span>Open Spotify Web</span>
                  <ExternalLink className="h-3.5 w-3.5" />
                </button>
              </div>

              <div className="grid grid-cols-2 gap-1.5 overflow-y-auto py-1.5 pr-0.5">
                {allSpotify.map((item) => (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => {
                      toggleSpotifyShowHome(false);
                      setActiveSpotify(item);
                      onStopRadio?.();
                    }}
                    className="flex items-center gap-2 rounded-xl border border-white/10 bg-white/[0.05] px-2.5 py-2 text-left hover:border-[#1DB954]/40 hover:bg-[#1DB954]/15 transition cursor-pointer"
                  >
                    <Music2 className="h-3.5 w-3.5 shrink-0 text-[#1DB954]" />
                    <div className="min-w-0">
                      <div className="truncate text-[11px] font-semibold text-white">
                        {item.name}
                      </div>
                      <div className="truncate text-[9px] text-zinc-400">{item.subtitle}</div>
                    </div>
                  </button>
                ))}
              </div>

              <div className="text-[10px] text-zinc-500">
                Spotify blocks framing open.spotify.com directly — tap a mix above or Open Spotify Web.
              </div>
            </div>
          ) : (
            <iframe
              key={embedSrc}
              title="Spotify Player"
              src={embedSrc}
              width="100%"
              height={isCompact ? 152 : 232}
              allow="autoplay; clipboard-write; encrypted-media; fullscreen; picture-in-picture"
              loading="lazy"
              className="border-0"
            />
          )}
        </div>

        {/* Add Custom Spotify Playlist / Album / Track */}
        <form onSubmit={handleAddSpotify} className="flex flex-wrap items-center gap-1.5">
          <input
            type="text"
            value={spotifyName}
            onChange={(e) => setSpotifyName(e.target.value)}
            placeholder="Label (optional)"
            className="w-28 rounded-xl border border-white/10 bg-white/[0.04] px-2.5 py-1.5 text-xs text-white placeholder-zinc-500 outline-none focus:border-[#1DB954]/50"
          />
          <input
            type="text"
            value={spotifyUrl}
            onChange={(e) => setSpotifyUrl(e.target.value)}
            placeholder="Paste Spotify playlist/album link..."
            className="flex-1 min-w-[160px] rounded-xl border border-white/10 bg-white/[0.04] px-2.5 py-1.5 text-xs text-white placeholder-zinc-500 outline-none focus:border-[#1DB954]/50"
          />
          <button
            type="submit"
            className="inline-flex items-center gap-1 rounded-xl bg-white px-3 py-1.5 text-xs font-semibold text-black hover:bg-zinc-200 transition cursor-pointer"
          >
            <Plus className="h-3.5 w-3.5" />
            <span>Save</span>
          </button>
        </form>
        {spotifyErr && <p className="text-[11px] text-red-400">{spotifyErr}</p>}
      </div>
    );
  }

  if (mode === 'ytmusic') {
    const ytmEmbedSrc = activeYtMusic.videoId
      ? `https://www.youtube.com/embed/${activeYtMusic.videoId}?rel=0${
          activeYtMusic.playlistId ? `&list=${encodeURIComponent(activeYtMusic.playlistId)}` : ''
        }`
      : `https://www.youtube.com/embed/videoseries?list=${encodeURIComponent(
          activeYtMusic.playlistId ?? ''
        )}`;
    const ytmAuthUrl = `https://music.youtube.com/?authuser=${activeGoogleAccount?.authIndex ?? 0}`;

    return (
      <div className="flex flex-col gap-2.5">
        {/* Header + Google Sign-In Pop-up + Open YT Music */}
        <div className="flex items-center justify-between gap-2 flex-wrap">
          <div className="flex items-center gap-2 min-w-0">
            <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-xl bg-rose-600/20 text-rose-400">
              <Disc3 className="h-4 w-4" />
            </span>
            <div className="min-w-0">
              <div className="truncate text-xs font-semibold text-white">{activeYtMusic.name}</div>
              <div className="truncate text-[10px] text-zinc-400">
                {activeGoogleAccount?.email ?? 'music.youtube.com'}
              </div>
            </div>
          </div>
          <div className="flex items-center gap-1.5">
            <button
              type="button"
              onClick={openGoogleSignInPopup}
              className="inline-flex items-center gap-1 rounded-xl border border-white/15 bg-white/[0.08] px-2.5 py-1.5 text-[11px] font-semibold text-white hover:bg-white/15 transition cursor-pointer"
            >
              <UserPlus className="h-3 w-3" />
              <span>Google Sign-In</span>
            </button>
            <a
              href={ytmAuthUrl}
              target="_blank"
              rel="noopener noreferrer"
              onClick={() => onStopRadio?.()}
              className="inline-flex items-center gap-1 rounded-xl bg-rose-600 px-2.5 py-1.5 text-[11px] font-bold text-white hover:bg-rose-500 transition"
            >
              <span>Open YT Music</span>
              <ExternalLink className="h-3 w-3" />
            </a>
          </div>
        </div>

        {/* Multi-Account Segmented Switcher */}
        <div className="flex items-center gap-1 rounded-xl border border-white/10 bg-white/[0.03] p-1 overflow-x-auto">
          {googleAccounts.map((acc) => {
            const isCurrent = acc.id === activeGoogleAccount?.id;
            return (
              <div
                key={acc.id}
                className={`group flex shrink-0 items-center gap-1.5 rounded-lg px-2.5 py-1 text-[11px] font-semibold transition ${
                  isCurrent
                    ? 'bg-white/15 text-white shadow-sm'
                    : 'text-zinc-400 hover:bg-white/[0.06] hover:text-zinc-200'
                }`}
              >
                <button
                  type="button"
                  onClick={() => selectGoogleAccount(acc.id)}
                  className="flex items-center gap-1.5 cursor-pointer"
                  title={acc.email}
                >
                  <span
                    className={`flex h-4 w-4 items-center justify-center rounded-full text-[9px] font-bold ${
                      isCurrent ? 'bg-rose-500 text-white' : 'bg-white/10 text-zinc-300'
                    }`}
                  >
                    {acc.name.slice(0, 1).toUpperCase()}
                  </span>
                  <span className="max-w-[140px] truncate">{acc.name}</span>
                </button>
                {googleAccounts.length > 1 && (
                  <button
                    type="button"
                    onClick={() => handleRemoveGoogleAccount(acc.id)}
                    className="ml-0.5 rounded p-0.5 text-zinc-500 opacity-60 hover:bg-red-500/20 hover:text-red-300 hover:opacity-100 transition cursor-pointer"
                    aria-label={`Remove ${acc.name}`}
                    title={`Remove ${acc.name}`}
                  >
                    <X className="h-3 w-3" />
                  </button>
                )}
              </div>
            );
          })}
        </div>

        {/* Saved & Default YouTube Music Presets + Homepage Strip */}
        <div className="flex items-center gap-1 rounded-xl border border-white/10 bg-white/[0.03] p-1 overflow-x-auto">
          <button
            type="button"
            onClick={() => {
              toggleYtmShowHome(!ytmShowHome);
              onStopRadio?.();
            }}
            className={`shrink-0 rounded-lg px-2.5 py-1 text-[11px] font-semibold transition cursor-pointer ${
              ytmShowHome
                ? 'bg-rose-600 text-white shadow-sm'
                : 'text-zinc-300 hover:bg-white/[0.06] hover:text-white'
            }`}
            title="Load YouTube Music Homepage in iframe"
          >
            YT Music Home
          </button>
          <span className="h-4 w-px shrink-0 bg-white/10" aria-hidden="true" />
          {allYtMusic.map((item) => {
            const selected = !ytmShowHome && activeYtMusic.id === item.id;
            return (
              <div
                key={item.id}
                className={`flex shrink-0 items-center gap-1 rounded-lg px-2.5 py-1 text-[11px] font-semibold transition ${
                  selected
                    ? 'bg-rose-500/25 text-rose-200'
                    : 'text-zinc-400 hover:bg-white/[0.06] hover:text-zinc-200'
                }`}
              >
                <button
                  type="button"
                  onClick={() => {
                    toggleYtmShowHome(false);
                    setActiveYtMusic(item);
                    onStopRadio?.();
                  }}
                  className="cursor-pointer"
                >
                  {item.name}
                </button>
                {item.custom && (
                  <button
                    type="button"
                    onClick={() => handleDeleteYtMusic(item.id)}
                    className="rounded p-0.5 text-zinc-500 opacity-60 hover:bg-red-500/20 hover:text-red-300 hover:opacity-100 transition cursor-pointer"
                    aria-label={`Remove ${item.name}`}
                    title={`Remove ${item.name}`}
                  >
                    <X className="h-3 w-3" />
                  </button>
                )}
              </div>
            );
          })}
        </div>

        {/* Embedded Player OR Interactive YT Music Home Hub (avoids X-Frame-Options block) */}
        <div
          className={`relative w-full overflow-hidden rounded-2xl border border-white/10 bg-black ${
            isCompact ? 'h-[160px]' : 'h-[210px]'
          }`}
        >
          {ytmShowHome ? (
            <div className="flex h-full flex-col justify-between bg-gradient-to-br from-rose-950/35 via-zinc-950 to-black p-3">
              <div className="flex items-center justify-between gap-2">
                <div className="min-w-0">
                  <div className="text-xs font-bold text-white">YouTube Music Home</div>
                  <div className="truncate text-[10px] text-zinc-400">
                    Signed-in account: {activeGoogleAccount?.name ?? 'Primary'} ({activeGoogleAccount?.email})
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => {
                    onStopRadio?.();
                    window.open(
                      ytmAuthUrl,
                      'YTMusicHome',
                      'width=1120,height=740,menubar=no,toolbar=no,status=no'
                    );
                  }}
                  className="inline-flex shrink-0 items-center gap-1.5 rounded-xl bg-rose-600 px-3 py-1.5 text-[11px] font-bold text-white hover:bg-rose-500 transition cursor-pointer shadow-lg"
                >
                  <span>Open YT Music App</span>
                  <ExternalLink className="h-3.5 w-3.5" />
                </button>
              </div>

              <div className="grid grid-cols-2 gap-1.5 overflow-y-auto py-1.5 pr-0.5">
                {allYtMusic.map((item) => (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => {
                      toggleYtmShowHome(false);
                      setActiveYtMusic(item);
                      onStopRadio?.();
                    }}
                    className="flex items-center gap-2 rounded-xl border border-white/10 bg-white/[0.05] px-2.5 py-2 text-left hover:border-rose-500/40 hover:bg-rose-500/15 transition cursor-pointer"
                  >
                    <Disc3 className="h-3.5 w-3.5 shrink-0 text-rose-400" />
                    <div className="min-w-0">
                      <div className="truncate text-[11px] font-semibold text-white">
                        {item.name}
                      </div>
                      <div className="truncate text-[9px] text-zinc-400">{item.subtitle}</div>
                    </div>
                  </button>
                ))}
              </div>

              <div className="text-[10px] text-zinc-500">
                Google blocks framing music.youtube.com in browsers — tap a mix above or Open YT Music App.
              </div>
            </div>
          ) : (
            <iframe
              key={ytmEmbedSrc}
              title={`YouTube Music — ${activeYtMusic.name}`}
              src={ytmEmbedSrc}
              allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
              allowFullScreen
              className="h-full w-full border-0"
            />
          )}
        </div>

        {/* Paste music.youtube.com URL */}
        <form onSubmit={handleAddYtMusic} className="flex flex-wrap items-center gap-1.5">
          <input
            type="text"
            value={ytmName}
            onChange={(e) => setYtmName(e.target.value)}
            placeholder="Label (optional)"
            className="w-28 rounded-xl border border-white/10 bg-white/[0.05] px-2.5 py-1.5 text-[11px] text-white placeholder-zinc-500 outline-none focus:border-rose-400/50"
          />
          <input
            type="text"
            value={ytmUrl}
            onChange={(e) => setYtmUrl(e.target.value)}
            placeholder="Paste music.youtube.com track or playlist URL..."
            className="min-w-0 flex-1 rounded-xl border border-white/10 bg-white/[0.05] px-2.5 py-1.5 text-[11px] text-white placeholder-zinc-500 outline-none focus:border-rose-400/50"
          />
          <button
            type="submit"
            className="inline-flex items-center gap-1 rounded-xl bg-white/15 px-3 py-1.5 text-[11px] font-semibold text-white hover:bg-white/25 transition cursor-pointer"
          >
            <Plus className="h-3.5 w-3.5" />
            <span>Add</span>
          </button>
        </form>
        {ytmErr && <p className="text-[11px] text-red-400">{ytmErr}</p>}

        {/* Google Sign-In Pop-up Modal */}
        {googleSignInOpen && (
          <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-4 backdrop-blur-md">
            <div className="w-full max-w-sm rounded-3xl border border-white/15 bg-zinc-950 p-5 shadow-2xl">
              <div className="flex items-center justify-between gap-3">
                <div className="flex items-center gap-2.5">
                  <span className="flex h-8 w-8 items-center justify-center rounded-xl bg-white text-black font-black text-sm">
                    G
                  </span>
                  <div>
                    <h3 className="text-sm font-bold text-white">Sign in with Google</h3>
                    <p className="text-[11px] text-zinc-400">Add a YouTube Music account</p>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => setGoogleSignInOpen(false)}
                  className="flex h-7 w-7 items-center justify-center rounded-full bg-white/10 text-zinc-300 hover:bg-white/20 cursor-pointer"
                  aria-label="Close Google Sign-In"
                >
                  <X className="h-4 w-4" />
                </button>
              </div>
              <form onSubmit={handleSaveGoogleAccount} className="mt-4 flex flex-col gap-2.5">
                <input
                  type="text"
                  value={newAccName}
                  onChange={(e) => setNewAccName(e.target.value)}
                  placeholder="Account name (e.g. Personal, Work)"
                  className="w-full rounded-xl border border-white/15 bg-white/[0.06] px-3 py-2 text-xs text-white placeholder-zinc-500 outline-none focus:border-white/40"
                />
                <input
                  type="email"
                  value={newAccEmail}
                  onChange={(e) => setNewAccEmail(e.target.value)}
                  placeholder="Google email (you@gmail.com)"
                  className="w-full rounded-xl border border-white/15 bg-white/[0.06] px-3 py-2 text-xs text-white placeholder-zinc-500 outline-none focus:border-white/40"
                />
                {newAccErr && <p className="text-[11px] text-red-400">{newAccErr}</p>}
                <div className="mt-1 flex items-center justify-end gap-2">
                  <button
                    type="button"
                    onClick={() => setGoogleSignInOpen(false)}
                    className="rounded-xl border border-white/10 bg-white/5 px-3 py-2 text-xs font-semibold text-zinc-300 hover:bg-white/10 cursor-pointer"
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    className="inline-flex items-center gap-1.5 rounded-xl bg-white px-3.5 py-2 text-xs font-bold text-black hover:bg-zinc-200 transition cursor-pointer"
                  >
                    <LogIn className="h-3.5 w-3.5" />
                    <span>Save Account</span>
                  </button>
                </div>
              </form>
            </div>
          </div>
        )}
      </div>
    );
  }

  // YouTube mode
  const ytEmbedSrc = activeYouTube.videoId
    ? `https://www.youtube.com/embed/${activeYouTube.videoId}?rel=0${
        activeYouTube.playlistId ? `&list=${encodeURIComponent(activeYouTube.playlistId)}` : ''
      }`
    : `https://www.youtube.com/embed/videoseries?list=${encodeURIComponent(
        activeYouTube.playlistId ?? ''
      )}`;

  return (
    <div className="flex flex-col gap-2.5">
      {/* Header + App Launchers + Fullscreen */}
      <div className="flex items-center justify-between gap-2 flex-wrap">
        <div className="flex items-center gap-2 min-w-0">
          <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-xl bg-red-600/20 text-red-400">
            <Tv className="h-4 w-4" />
          </span>
          <div className="min-w-0">
            <div className="truncate text-xs font-semibold text-white">{activeYouTube.name}</div>
            <div className="truncate text-[10px] text-zinc-400">{activeYouTube.subtitle}</div>
          </div>
        </div>
        <div className="flex items-center gap-1.5">
          <button
            type="button"
            onClick={() => setYtFullscreen(true)}
            className="flex h-7 w-7 items-center justify-center rounded-xl border border-white/10 bg-white/[0.06] text-zinc-200 hover:bg-white/15 cursor-pointer"
            title="Fullscreen YouTube"
            aria-label="Fullscreen YouTube"
          >
            <Maximize2 className="h-3.5 w-3.5" />
          </button>
          <a
            href="https://music.youtube.com"
            target="_blank"
            rel="noopener noreferrer"
            onClick={() => onStopRadio?.()}
            className="inline-flex items-center gap-1 rounded-xl border border-white/15 bg-white/[0.08] px-2.5 py-1.5 text-[11px] font-semibold text-white hover:bg-white/15 transition"
          >
            <span>YT Music</span>
            <ExternalLink className="h-3 w-3" />
          </a>
          <a
            href="https://www.youtube.com"
            target="_blank"
            rel="noopener noreferrer"
            onClick={() => onStopRadio?.()}
            className="inline-flex items-center gap-1 rounded-xl bg-red-600 px-2.5 py-1.5 text-[11px] font-bold text-white hover:bg-red-500 transition"
          >
            <span>YouTube</span>
            <ExternalLink className="h-3 w-3" />
          </a>
        </div>
      </div>

      {/* Preset & Saved YouTube Chips */}
      <div className="flex items-center gap-1.5 overflow-x-auto pb-0.5">
        {allYouTube.map((item) => {
          const selected = activeYouTube.id === item.id;
          return (
            <div key={item.id} className="inline-flex shrink-0 items-center">
              <button
                type="button"
                onClick={() => {
                  setActiveYouTube(item);
                  onStopRadio?.();
                }}
                className={`rounded-full border px-2.5 py-1 text-[11px] font-semibold transition cursor-pointer ${
                  selected
                    ? 'border-red-500/60 bg-red-500/20 text-red-200'
                    : 'border-white/10 bg-white/[0.04] text-zinc-300 hover:bg-white/10 hover:text-white'
                } ${item.custom ? 'rounded-r-none border-r-0' : ''}`}
              >
                {item.name}
              </button>
              {item.custom && (
                <button
                  type="button"
                  onClick={() => handleDeleteYouTube(item.id)}
                  className="rounded-r-full border border-white/10 bg-white/[0.04] px-1.5 py-1 text-zinc-400 hover:bg-red-500/20 hover:text-red-300 cursor-pointer"
                  aria-label={`Remove ${item.name}`}
                >
                  <Trash2 className="h-3 w-3" />
                </button>
              )}
            </div>
          );
        })}
      </div>

      {/* Embedded YouTube Player */}
      <div
        className={`relative w-full overflow-hidden rounded-2xl border border-white/10 bg-black ${
          isCompact ? 'h-40' : 'h-52 sm:h-56'
        }`}
      >
        <iframe
          title="YouTube Player"
          src={ytEmbedSrc}
          className="h-full w-full border-0"
          allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; fullscreen"
          allowFullScreen
        />
      </div>

      {/* Play / Save Custom YouTube URL */}
      <form onSubmit={handleAddYouTube} className="flex flex-wrap items-center gap-1.5">
        <input
          type="text"
          value={youtubeName}
          onChange={(e) => setTvName(e.target.value)}
          placeholder="Label (optional)"
          className="w-28 rounded-xl border border-white/10 bg-white/[0.04] px-2.5 py-1.5 text-xs text-white placeholder-zinc-500 outline-none focus:border-red-400/50"
        />
        <input
          type="text"
          value={youtubeUrl}
          onChange={(e) => setTvUrl(e.target.value)}
          placeholder="Paste YouTube video or playlist link..."
          className="flex-1 min-w-[160px] rounded-xl border border-white/10 bg-white/[0.04] px-2.5 py-1.5 text-xs text-white placeholder-zinc-500 outline-none focus:border-red-400/50"
        />
        <button
          type="submit"
          className="inline-flex items-center gap-1 rounded-xl bg-white px-3 py-1.5 text-xs font-semibold text-black hover:bg-zinc-200 transition cursor-pointer"
        >
          <Plus className="h-3.5 w-3.5" />
          <span>Play & Save</span>
        </button>
      </form>
      {youtubeErr && <p className="text-[11px] text-red-400">{youtubeErr}</p>}

      {/* Fullscreen YouTube Overlay */}
      {ytFullscreen && (
        <div className="fixed inset-0 z-50 flex flex-col items-center justify-center bg-black/95 p-4 backdrop-blur-md">
          <div className="mb-3 flex w-full max-w-5xl items-center justify-between">
            <span className="truncate text-sm font-semibold text-white">{activeYouTube.name}</span>
            <button
              type="button"
              onClick={() => setYtFullscreen(false)}
              className="flex items-center gap-1.5 rounded-xl border border-white/15 bg-white/10 px-3 py-1.5 text-xs font-semibold text-white hover:bg-white/20 transition cursor-pointer"
            >
              <X className="h-4 w-4" />
              Close
            </button>
          </div>
          <div className="h-[78vh] w-full max-w-5xl overflow-hidden rounded-2xl border border-white/10 bg-black shadow-2xl">
            <iframe
              title="YouTube Fullscreen Player"
              src={ytEmbedSrc}
              className="h-full w-full border-0"
              allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; fullscreen"
              allowFullScreen
            />
          </div>
        </div>
      )}
    </div>
  );
};
