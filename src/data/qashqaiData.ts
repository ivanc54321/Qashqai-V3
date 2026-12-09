export type StationCategory = 'urban' | 'mainstream';

export interface RadioStation {
  id: string;
  name: string;
  shortName: string;
  subtitle: string;
  nowPlaying: { artist: string; track: string };
  category: StationCategory;
  gradient: string;
  bgImage: string;
  streams: string[];
  bbcServiceId?: string;
  planetRadioCode?: string;
  icyMetaUrl?: string;
}

export const RADIO_STATIONS: RadioStation[] = [
  // Urban, Hip-Hop, Grime, R&B & UK Beats
  {
    id: '1xtra',
    name: 'BBC Radio 1Xtra',
    shortName: '1XTRA',
    subtitle: 'UK Hip-Hop, Grime & Afrobeats',
    nowPlaying: { artist: 'Central Cee', track: 'BAND4BAND' },
    category: 'urban',
    gradient: 'from-zinc-800 via-neutral-900 to-black',
    bgImage: './images/radio/1xtra.jpg',
    bbcServiceId: 'bbc_1xtra',
    streams: [
      'https://stream.live.vc.bbcmedia.co.uk/bbc_1xtra',
      'https://as-hls-ww-live.akamaized.net/pool_92079267/live/ww/bbc_1xtra/bbc_1xtra.isml/bbc_1xtra-audio%3d128000.norewind.m3u8',
    ],
  },
  {
    id: 'capital-xtra',
    name: 'Capital XTRA',
    shortName: 'XTRA',
    subtitle: 'Hip-Hop & R&B • London',
    nowPlaying: { artist: 'Stormzy', track: 'Vossi Bop' },
    category: 'urban',
    gradient: 'from-emerald-500 via-teal-600 to-zinc-900',
    icyMetaUrl: 'https://media-ice.musicradio.com/CapitalXTRALondonMP3',
    bgImage: './images/radio/capital-xtra.jpg',
    streams: [
      'https://media-the.musicradio.com/CapitalXTRALondonMP3',
      'https://media-ice.musicradio.com/CapitalXTRANationalMP3',
      'https://media-ssl.musicradio.com/CapitalXTRALondonMP3',
    ],
  },
  {
    id: 'capital-xtra-reloaded',
    name: 'Capital XTRA Reloaded',
    shortName: 'RELOAD',
    subtitle: 'Old Skool Hip-Hop & R&B',
    nowPlaying: { artist: '50 Cent', track: 'In Da Club' },
    category: 'urban',
    gradient: 'from-amber-500 via-orange-600 to-zinc-900',
    icyMetaUrl: 'https://media-ice.musicradio.com/CapitalXTRAReloadedMP3',
    bgImage: './images/radio/capital-xtra-reloaded.jpg',
    streams: [
      'https://media-ice.musicradio.com/CapitalXTRAReloadedMP3',
      'https://media-ssl.musicradio.com/CapitalXTRAReloadedMP3',
    ],
  },
  {
    id: 'kisstory',
    name: 'KISSTORY',
    shortName: 'KISS\nTORY',
    subtitle: 'Old Skool & Anthems',
    nowPlaying: { artist: 'Craig David', track: '7 Days' },
    category: 'urban',
    gradient: 'from-violet-500 via-purple-600 to-indigo-900',
    planetRadioCode: 'ki2',
    bgImage: './images/radio/kisstory.jpg',
    streams: [
      'https://stream-al.planetradio.co.uk/kisstory.aac',
      'https://stream-mz.planetradio.co.uk/kisstory.aac',
      'https://edge-bauerall-01-gos2.sharp-stream.com/kisstory.aac',
    ],
  },
  {
    id: 'kissfresh',
    name: 'KISS Fresh',
    shortName: 'FRESH',
    subtitle: 'Non-Stop New Beats',
    nowPlaying: { artist: 'Fred again..', track: 'Delilah' },
    category: 'urban',
    gradient: 'from-cyan-500 via-sky-600 to-blue-900',
    planetRadioCode: 'ki3',
    bgImage: './images/radio/kissfresh.jpg',
    streams: [
      'https://stream-al.planetradio.co.uk/kissfresh.aac',
      'https://edge-bauerall-01-gos2.sharp-stream.com/kissfresh.aac',
    ],
  },
  {
    id: 'rinse-fm',
    name: 'Rinse FM',
    shortName: 'RINSE',
    subtitle: '106.8 FM • London Underground',
    nowPlaying: { artist: 'Skepta', track: 'Shutdown' },
    category: 'urban',
    gradient: 'from-slate-600 via-zinc-800 to-black',
    icyMetaUrl: 'https://admin.stream.rinse.fm/proxy/rinse_uk/stream',
    bgImage: './images/radio/rinse-fm.jpg',
    streams: ['https://admin.stream.rinse.fm/proxy/rinse_uk/stream'],
  },
  {
    id: 'mi-soul',
    name: 'Mi-Soul',
    shortName: 'MI-SOUL',
    subtitle: 'Soul, R&B & House • London',
    nowPlaying: { artist: 'Jazmine Sullivan', track: 'Pick Up Your Feelings' },
    category: 'urban',
    gradient: 'from-orange-500 via-rose-600 to-purple-950',
    icyMetaUrl: 'https://listen-misoul.sharp-stream.com/462_mi_soul_128_mp3',
    bgImage: './images/radio/mi-soul.jpg',
    streams: ['https://listen-misoul.sharp-stream.com/462_mi_soul_128_mp3'],
  },
  {
    id: 'reprezent',
    name: 'Reprezent 107.3',
    shortName: '107.3',
    subtitle: 'South London • UK Rap & Drill',
    nowPlaying: { artist: 'Dave', track: 'Sprinter' },
    category: 'urban',
    gradient: 'from-yellow-500 via-amber-600 to-zinc-900',
    icyMetaUrl: 'https://radio.canstream.co.uk:8022/live.mp3',
    bgImage: './images/radio/reprezent.jpg',
    streams: ['https://radio.canstream.co.uk:8022/live.mp3'],
  },
  // Mainstream UK Hits
  {
    id: 'capital-fm',
    name: 'Capital FM',
    shortName: 'CAPITAL',
    subtitle: 'UK No.1 Hit Music',
    nowPlaying: { artist: 'Dua Lipa', track: 'Houdini' },
    category: 'mainstream',
    gradient: 'from-blue-500 via-indigo-600 to-blue-950',
    icyMetaUrl: 'https://media-ice.musicradio.com/CapitalMP3',
    bgImage: './images/radio/capital-fm.jpg',
    streams: [
      'https://media-ice.musicradio.com/CapitalMP3',
      'https://media-ssl.musicradio.com/CapitalMP3',
    ],
  },
  {
    id: 'heart-kent',
    name: 'Heart Kent',
    shortName: 'HEART',
    subtitle: '102.8 / 96.1 FM • Kent',
    nowPlaying: { artist: 'Calvin Harris', track: 'Miracle' },
    category: 'mainstream',
    gradient: 'from-rose-500 via-red-600 to-rose-950',
    icyMetaUrl: 'https://media-ice.musicradio.com/HeartKentMP3',
    bgImage: './images/radio/heart-kent.jpg',
    streams: [
      'https://media-ice.musicradio.com/HeartKentMP3',
      'https://media-ssl.musicradio.com/HeartKentMP3',
    ],
  },
  {
    id: 'bbc-r1',
    name: 'BBC Radio 1',
    shortName: 'R1',
    subtitle: 'UK National • Live',
    nowPlaying: { artist: 'Sabrina Carpenter', track: 'Espresso' },
    category: 'mainstream',
    gradient: 'from-zinc-600 via-zinc-800 to-black',
    bgImage: './images/radio/bbc-r1.jpg',
    bbcServiceId: 'bbc_radio_one',
    streams: ['https://stream.live.vc.bbcmedia.co.uk/bbc_radio_one'],
  },
  {
    id: 'bbc-r2',
    name: 'BBC Radio 2',
    shortName: 'R2',
    subtitle: 'UK Mainstream & Classics',
    nowPlaying: { artist: 'Fleetwood Mac', track: 'Dreams' },
    category: 'mainstream',
    gradient: 'from-orange-400 via-amber-600 to-orange-950',
    bgImage: './images/radio/bbc-r2.jpg',
    bbcServiceId: 'bbc_radio_two',
    streams: [
      'https://stream.live.vc.bbcmedia.co.uk/bbc_radio_two',
      'https://as-hls-ww-live.akamaized.net/pool_74208725/live/ww/bbc_radio_two/bbc_radio_two.isml/bbc_radio_two-audio%3d128000.norewind.m3u8',
    ],
  },
];

export interface SpotifyPreset {
  id: string;
  name: string;
  subtitle: string;
  embedType: 'playlist' | 'album' | 'track';
  spotifyId: string;
  custom?: boolean;
}

export const DEFAULT_SPOTIFY_PRESETS: SpotifyPreset[] = [
  {
    id: 'sp-who-we-be',
    name: 'Who We Be',
    subtitle: 'UK Rap, Grime & Afrobeats',
    embedType: 'playlist',
    spotifyId: '37i9dQZF1DXc8kgYqQLMfH',
  },
  {
    id: 'sp-rapcaviar',
    name: 'RapCaviar',
    subtitle: 'Hip-Hop & Rap Hits',
    embedType: 'playlist',
    spotifyId: '37i9dQZF1DX0XUsuxWHRQd',
  },
  {
    id: 'sp-90s-hiphop',
    name: "90s Hip-Hop",
    subtitle: 'Old Skool Classics',
    embedType: 'playlist',
    spotifyId: '37i9dQZF1DX186v583rmzp',
  },
  {
    id: 'sp-rnb',
    name: 'R&B Weekly',
    subtitle: 'Smooth Night Drive',
    embedType: 'playlist',
    spotifyId: '37i9dQZF1DX4SBhb3fqCJd',
  },
  {
    id: 'sp-top-hits',
    name: "Today's Top Hits",
    subtitle: 'Mainstream Chart',
    embedType: 'playlist',
    spotifyId: '37i9dQZF1DXcBWIGoYBM5M',
  },
];

export interface YouTubePreset {
  id: string;
  name: string;
  subtitle: string;
  videoId?: string;
  playlistId?: string;
  custom?: boolean;
}

export const DEFAULT_YOUTUBE_PRESETS: YouTubePreset[] = [
  {
    id: 'yt-hiphop-247',
    name: 'Hip-Hop & Chill 24/7',
    subtitle: 'Live Urban Beats Stream',
    videoId: '5yx6BWlEVcY',
  },
  {
    id: 'yt-lofi-drive',
    name: 'Lofi Girl Radio',
    subtitle: 'Beats to Drive / Relax',
    videoId: 'jfKfPfyJRdk',
  },
  {
    id: 'yt-night-drive',
    name: 'Night Drive Synth',
    subtitle: 'Late Night Motorway',
    videoId: '4xDzrJKXOOY',
  },
  {
    id: 'yt-rnb-vibes',
    name: 'Smooth R&B Mix',
    subtitle: 'Soul & Chill Vibes',
    videoId: 'kgx4WGK0oNU',
  },
];

export const DEFAULT_YTMUSIC_PRESETS: YouTubePreset[] = [
  {
    id: 'ytm-hiphop-chill',
    name: 'YouTube Music • Hip-Hop Chill',
    subtitle: 'music.youtube.com Mix',
    videoId: '5yx6BWlEVcY',
  },
  {
    id: 'ytm-lofi-drive',
    name: 'YouTube Music • Drive Focus',
    subtitle: 'music.youtube.com Radio',
    videoId: 'jfKfPfyJRdk',
  },
  {
    id: 'ytm-synth-night',
    name: 'YouTube Music • Night Drive',
    subtitle: 'music.youtube.com Synthwave',
    videoId: '4xDzrJKXOOY',
  },
  {
    id: 'ytm-soul-rnb',
    name: 'YouTube Music • R&B & Soul',
    subtitle: 'music.youtube.com Vibes',
    videoId: 'kgx4WGK0oNU',
  },
];

export interface DashboardHotspot {
  id: string;
  label: string;
  xPct: number;
  yPct: number;
  summary: string;
  buttons: Array<{ name: string; action: string }>;
}

export const QASHQAI_DASHBOARD_HOTSPOTS: DashboardHotspot[] = [
  {
    id: 'steering-left',
    label: 'Steering Left (Audio & Phone)',
    xPct: 63,
    yPct: 53,
    summary: 'Left-hand steering wheel controls for audio, source, and Bluetooth calls.',
    buttons: [
      { name: '+ / - Toggle', action: 'Adjusts radio or media volume' },
      { name: 'Up / Down Rocker', action: 'Skips tracks or cycles preset radio stations' },
      { name: 'SOURCE', action: 'Switches between FM/AM, CD, USB/AUX, and Bluetooth' },
      { name: 'Phone / Back', action: 'Answers/ends Bluetooth calls or goes back a menu' },
    ],
  },
  {
    id: 'steering-right',
    label: 'Steering Right (Cruise & Limiter)',
    xPct: 79,
    yPct: 53,
    summary: 'Right-hand steering wheel controls for Cruise Control and Speed Limiter.',
    buttons: [
      { name: 'CRUISE ON/OFF', action: 'Arms Cruise Control (shows green CRUISE in cluster)' },
      { name: 'SPEED LIMITER', action: 'Caps maximum speed until pedal kickdown' },
      { name: 'SET / -', action: 'Locks current speed or decreases target by 1 mph' },
      { name: 'RES / +', action: 'Resumes saved speed or increases target by 1 mph' },
      { name: 'CANCEL', action: 'Pauses cruise/limiter without clearing saved speed' },
    ],
  },
  {
    id: 'cluster',
    label: 'Instrument Cluster & Trip',
    xPct: 71,
    yPct: 37,
    summary: 'Twin-dial gauges with central LCD trip computer.',
    buttons: [
      { name: 'i Button (Wheel / Stalk)', action: 'Cycles MPG, range, average speed, and trip distance' },
      { name: 'TRIP A/B Reset Pin', action: 'Resets Trip A/B odometer (hold to zero)' },
      { name: 'Illumination Dial', action: 'Adjusts dashboard backlight brightness' },
    ],
  },
  {
    id: 'nissan-connect',
    label: 'Nissan Connect Screen',
    xPct: 43,
    yPct: 50,
    summary: '5-inch touchscreen infotainment, Sat-Nav, and rear camera unit.',
    buttons: [
      { name: 'MAP / NAV', action: 'Opens SD-card Sat-Nav map and postcode entry' },
      { name: 'FM/AM / CD / AUX', action: 'Selects radio bands, CD, or USB/Bluetooth audio' },
      { name: 'CAMERA / DAY-NIGHT', action: 'Toggles rear-view camera or screen brightness' },
      { name: 'SETUP / INFO', action: 'Bluetooth pairing, clock, and traffic (TMC) alerts' },
    ],
  },
  {
    id: 'hazard-lock',
    label: 'Hazard & Central Lock',
    xPct: 43,
    yPct: 39,
    summary: 'Upper center console safety and locking switches.',
    buttons: [
      { name: 'Red Triangle', action: 'Activates hazard warning indicators' },
      { name: 'Padlock Switch', action: 'Locks or unlocks all cabin doors & tailgate' },
    ],
  },
  {
    id: 'climate',
    label: 'Dual-Zone Climate Control',
    xPct: 43,
    yPct: 64,
    summary: 'Independent driver and passenger automatic climate panel.',
    buttons: [
      { name: 'AUTO', action: 'Automatically regulates fan speed & air vents' },
      { name: 'DUAL', action: 'Splits driver & passenger temperature zones' },
      { name: 'A/C', action: 'Engages air-conditioning compressor & dehumidifier' },
      { name: 'Front / Rear Defrost', action: 'Clears windscreen mist and heats rear glass/mirrors' },
      { name: 'Recirculate', action: 'Closes outside air intake in traffic or tunnels' },
    ],
  },
  {
    id: 'console',
    label: 'Gearbox & Center Console',
    xPct: 44,
    yPct: 81,
    summary: '6-speed manual / CVT shifter and lower console controls.',
    buttons: [
      { name: '12V Power Socket', action: 'Accessory power outlet for dashcam or phone charger' },
      { name: 'Door Lock / Child Lock', action: 'Controls rear window & door safety locks' },
      { name: 'Handbrake / Cupholders', action: 'Mechanical parking brake and twin console storage' },
    ],
  },
  {
    id: 'driver-panel',
    label: 'Driver Side & Stalks',
    xPct: 88,
    yPct: 58,
    summary: 'Right-side lower dash switches and steering column stalks.',
    buttons: [
      { name: 'Headlight / Auto Stalk', action: 'Off, Auto, Sidelights, Dipped/Main Beam & Fog lights' },
      { name: 'Wiper Stalk', action: 'Auto rain-sensing, Intermittent, Low/High & Rear wipe' },
      { name: 'ESP OFF / Headlight Level', action: 'Disables traction control or adjusts beam height' },
      { name: 'Wing Mirror Knob', action: 'Selects L/R mirror adjustment & power-fold' },
    ],
  },
  {
    id: 'door-controls',
    label: 'Interior Car Doors',
    xPct: 93,
    yPct: 68,
    summary: 'Driver & passenger door armrest switches, locks, and rear child safety.',
    buttons: [
      { name: '4x Window Switches', action: 'Opens/closes all 4 windows (Driver has One-Touch Auto)' },
      { name: 'Window Lock Button', action: 'Disables passenger & rear window switches for safety' },
      { name: 'Door Lock Rocker', action: 'Locks or unlocks all cabin doors from the armrest' },
      { name: 'Rear Child Safety Lock', action: 'Mechanical tab on rear door edge prevents inside opening' },
    ],
  },
];

export const QASHQAI_ENGINE_HOTSPOTS: DashboardHotspot[] = [
  {
    id: 'k9k-block',
    label: '1.5 dCi (K9K) Engine',
    xPct: 41,
    yPct: 37,
    summary: '1,461 cc 4-cylinder common-rail turbo diesel (110 PS / 240 Nm).',
    buttons: [
      { name: 'Common-Rail Injectors', action: 'Piezo high-pressure diesel injection under acoustic cover' },
      { name: 'Timing Belt Interval', action: 'Replace every 5 years or 72,000 miles with water pump' },
      { name: 'DPF & EGR System', action: 'Passive regeneration at motorway speeds (2,000+ RPM)' },
    ],
  },
  {
    id: 'oil-filler',
    label: 'Yellow Oil Filler & Dipstick',
    xPct: 43,
    yPct: 46,
    summary: 'Engine oil check & top-up points (4.4 L capacity).',
    buttons: [
      { name: 'Oil Spec', action: '5W-30 Low-SAPS (ACEA C4 / Renault RN0720) for DPF' },
      { name: 'Dipstick Check', action: 'Pull on level ground 5 mins after warm shutdown' },
    ],
  },
  {
    id: 'coolant-tank',
    label: 'Coolant Expansion Tank',
    xPct: 11,
    yPct: 45,
    summary: 'Pressurised coolant reservoir (check only when cold).',
    buttons: [
      { name: 'Coolant Spec', action: 'Nissan L248 / Type D premix (50/50 ethylene glycol)' },
      { name: 'Level Marks', action: 'Keep between MIN and MAX when engine is cold' },
    ],
  },
  {
    id: 'battery-fuse',
    label: '12V Battery & Fuse Box',
    xPct: 71,
    yPct: 45,
    summary: '12V starting battery and primary engine bay relay/fuse box.',
    buttons: [
      { name: 'Battery Spec', action: '12V 70Ah / 640CCA (EFB if Stop/Start equipped)' },
      { name: 'Jump-Start Points', action: 'Connect red to + terminal, black to chassis earth' },
      { name: 'IPDM / Fuse Box', action: 'Houses glow-plug relay, fan, and headlight fuses' },
    ],
  },
  {
    id: 'airbox-maf',
    label: 'Air Intake & Filter Box',
    xPct: 68,
    yPct: 60,
    summary: 'Intake air duct, filter housing, and Mass Airflow (MAF) sensor.',
    buttons: [
      { name: 'Air Filter', action: 'Replace every 20,000 miles or 12 months' },
      { name: 'MAF Sensor', action: 'Measures intake air mass for clean DPF combustion' },
    ],
  },
  {
    id: 'washer-brake',
    label: 'Washer & Brake Fluid',
    xPct: 17,
    yPct: 57,
    summary: 'Front screenwash filler neck and DOT 4 brake fluid reservoir.',
    buttons: [
      { name: 'Screenwash', action: 'White cap filler neck on front-left (use winter mix)' },
      { name: 'Brake Fluid', action: 'DOT 4 LV (top-left firewall) — flush every 24 months' },
    ],
  },
];

export interface NavDestination {
  name: string;
  address: string;
  query: string;
  eta: string;
  distance: string;
  speedLimit: number;
}

export const DESTINATIONS: NavDestination[] = [
  {
    name: 'Westwood Cross',
    address: 'Margate, Kent CT10 2BF',
    query: 'Westwood Cross, Margate, Kent, UK',
    eta: '6 min',
    distance: '2.1 mi',
    speedLimit: 30,
  },
  {
    name: 'Shell Diesel Station',
    address: 'Margate Road • Broadstairs',
    query: 'Shell, Margate Road, Broadstairs, Kent, UK',
    eta: '4 min',
    distance: '1.3 mi',
    speedLimit: 40,
  },
  {
    name: 'Margate Seafront',
    address: 'Marine Terrace, Margate',
    query: 'Margate Main Sands, Margate, Kent, UK',
    eta: '9 min',
    distance: '3.2 mi',
    speedLimit: 30,
  },
];

export interface MaintenanceItem {
  id: string;
  title: string;
  detail: string;
  dueLabel: string;
  status: 'ok' | 'soon' | 'due';
  lastDone?: string;
}

export const DEFAULT_MAINTENANCE_ITEMS: MaintenanceItem[] = [
  {
    id: 'oil',
    title: 'Oil & Filter (5W-30 C4 Low SAPS)',
    detail: 'Critical for J10 dCi DPF longevity • Every 10k mi / 12 mo',
    dueLabel: 'In 2,400 mi',
    status: 'ok',
  },
  {
    id: 'dpf',
    title: 'DPF Motorway Regen Run',
    detail: '20+ min @ >2,000 RPM to clear soot from short Kent trips',
    dueLabel: 'Recommended',
    status: 'soon',
  },
  {
    id: 'bushes',
    title: 'Rear Suspension Bushes & Shocks',
    detail: 'Common 2012 J10 wear item — check for rear knocks',
    dueLabel: 'Inspected OK',
    status: 'ok',
  },
  {
    id: 'timing',
    title: 'Timing Belt & Water Pump',
    detail: '1.5 dCi (K9K) interval: 72,000 mi or 5 years',
    dueLabel: 'Check Log',
    status: 'soon',
  },
];

export const QASHQAI_GLOVEBOX_SPECS = [
  { label: 'Model', value: '2012 Qashqai J10 (WG62 HJC)' },
  { label: 'Engine / Oil', value: 'Diesel • 5W-30 ACEA C4' },
  { label: 'Tyres (Normal)', value: '33 PSI Front / 30 PSI Rear' },
  { label: 'Tyres (Loaded)', value: '36 PSI Front / 38 PSI Rear' },
  { label: 'Headlight Bulb', value: 'H7 Dipped / H7 Main' },
  { label: 'Wheel Nut Torque', value: '113 Nm (83 lb-ft)' },
];
