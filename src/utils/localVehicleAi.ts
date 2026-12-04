import type { AssistantContext, AssistantResponse } from './voiceAssistant';

interface KnowledgeEntry {
  id: string;
  badge: string;
  keywords: string[];
  answer: string;
}

const QASHQAI_LOCAL_KB: KnowledgeEntry[] = [
  {
    id: 'dpf',
    badge: 'DPF Guide',
    keywords: ['dpf', 'particulate', 'filter', 'regen', 'regeneration', 'soot', 'clogged', 'exhaust'],
    answer:
      'Your 2012 Qashqai 1.5 dCi uses a Diesel Particulate Filter. To clear soot buildup, drive for 15–20 minutes above 40 mph at around 2,000–2,500 RPM so passive regeneration completes.',
  },
  {
    id: 'glow-plugs',
    badge: 'Cold Start',
    keywords: ['glow', 'plug', 'cold', 'start', 'starting', 'crank', 'morning', 'coil'],
    answer:
      'Wait for the amber glow-plug coil light to go out before cranking in cold weather. If the coil light flashes or hard-starts persist on the K9K 1.5 dCi, check glow plug resistance and battery voltage.',
  },
  {
    id: 'timing-belt',
    badge: 'Timing Belt',
    keywords: ['timing', 'belt', 'cambelt', 'water', 'pump', 'interval', 'chain'],
    answer:
      'The 1.5 dCi K9K engine uses a timing belt (not a chain). Replace it together with the water pump every 5 years or 72,000 miles, whichever comes first.',
  },
  {
    id: 'battery',
    badge: '12V Battery',
    keywords: ['battery', 'alternator', 'volt', 'voltage', 'charging', 'flat', 'dead'],
    answer:
      'A healthy 12V AGM/EFB battery reads 12.6V with the engine off and 13.8V–14.4V while idling. Weak cranking or random dashboard warnings usually point to a tired 12V battery.',
  },
  {
    id: 'brakes',
    badge: 'Brakes',
    keywords: ['brake', 'brakes', 'pad', 'pads', 'disc', 'discs', 'fluid', 'squeak', 'handbrake'],
    answer:
      'Use DOT 4 brake fluid (flush every 2 years). Rear electric or cable handbrake drag and front disc lipping are common checks at MOT time.',
  },
  {
    id: 'coolant',
    badge: 'Cooling',
    keywords: ['coolant', 'antifreeze', 'overheat', 'overheating', 'temperature', 'radiator', 'thermostat'],
    answer:
      'Your 1.5 dCi uses Type D / OAT coolant. Normal operating temperature sits steady near 90°C; only open the expansion cap when the engine is completely cool.',
  },
  {
    id: 'bulbs',
    badge: 'Bulbs',
    keywords: ['bulb', 'bulbs', 'headlight', 'h7', 'h11', 'fog', 'brake light', 'lamp'],
    answer:
      'Standard 2012 Qashqai J10 halogen bulbs: H7 dipped beam, H7 main beam, H11 front fogs, and P21/5W rear brake/tail lamps.',
  },
  {
    id: 'adblue',
    badge: 'No AdBlue',
    keywords: ['adblue', 'def', 'urea', 'emissions'],
    answer:
      'Your 2012 Qashqai J10 1.5 dCi (Euro 5) does not use AdBlue—only regular diesel and low-SAPS 5W-30 C4 engine oil.',
  },
  {
    id: 'fuel-economy',
    badge: 'Fuel & Range',
    keywords: ['fuel', 'mpg', 'economy', 'range', 'diesel', 'tank', 'consumption'],
    answer:
      'The 1.5 dCi holds a 65-litre tank and typically averages 48–58 MPG mixed. Switching Drive Mode to Eco smooths throttle response for maximum range.',
  },
  {
    id: 'service',
    badge: 'Service Info',
    keywords: ['service', 'maintenance', 'schedule', 'inspection', 'warranty', 'check'],
    answer:
      'Recommended service interval for the 1.5 dCi is every 12 months or 12,000 miles (oil + filter with ACEA C4 5W-30, plus fuel/air/cabin filters every 2 years).',
  },
];

const STOP_WORDS = new Set([
  'the', 'is', 'a', 'an', 'my', 'for', 'to', 'of', 'in', 'on', 'and', 'or',
  'what', 'how', 'when', 'why', 'where', 'can', 'do', 'does', 'it', 'me', 'car', 'qashqai',
]);

function tokenize(text: string): string[] {
  return text
    .toLowerCase()
    .replace(/[^a-z0-9\s]/g, ' ')
    .split(/\s+/)
    .filter((t) => t.length > 1 && !STOP_WORDS.has(t));
}

export function runLocalVehicleAi(
  query: string,
  ctx: AssistantContext
): AssistantResponse | null {
  const lower = query.toLowerCase();

  // 1. Live Local Vehicle Health & Diagnostics Summary
  if (
    /(health|diagnostic|diagnostics|status|check\s*car|how.?s\s*(?:my|the)\s*car|system\s*check|summary)/i.test(
      lower
    )
  ) {
    const camNote = ctx.nearestCamera
      ? `Nearest speed camera is ${Math.round(ctx.nearestCamera.meters)} metres away.`
      : 'No speed cameras nearby.';
    const lightsNote = ctx.hotspotState.headlights ? 'Headlights on' : 'Headlights off';
    return {
      reply: `Offline Diagnostics OK for WG62 HJC. Gear ${ctx.gear}, ${ctx.driveMode} mode, ${ctx.speedMph} mph, climate ${ctx.driverTemp.toFixed(1)}°C / ${ctx.passengerTemp.toFixed(1)}°C, ${lightsNote}. ${camNote}`,
      source: 'offline',
      actionBadge: 'Local AI OK',
    };
  }

  // 2. Token-scored local Qashqai J10 knowledge retrieval
  const tokens = tokenize(query);
  if (tokens.length === 0) return null;

  let bestEntry: KnowledgeEntry | null = null;
  let bestScore = 0;

  for (const entry of QASHQAI_LOCAL_KB) {
    let score = 0;
    for (const kw of entry.keywords) {
      if (lower.includes(kw)) {
        score += kw.includes(' ') ? 3 : 2;
      } else {
        for (const tok of tokens) {
          if (kw.startsWith(tok) || tok.startsWith(kw)) {
            score += 1;
          }
        }
      }
    }
    if (score > bestScore) {
      bestScore = score;
      bestEntry = entry;
    }
  }

  if (bestEntry && bestScore >= 2) {
    return {
      reply: bestEntry.answer,
      source: 'offline',
      actionBadge: bestEntry.badge,
    };
  }

  return null;
}
