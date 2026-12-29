import { z } from "zod";
import { sanitizeText } from "./security.js";

export type ScenarioId = "london" | "nyc" | "spam";
export type SortMode = "out_tonight" | "online";
export type ModerationActionType = "shadow_mute" | "block" | "approve";

export const GeoQuerySchema = z.object({
  scenario: z.enum(["london", "nyc", "spam"]).default("london"),
  radiusKm: z.union([z.literal(5), z.literal(15), z.literal(25)]).default(15),
  sort: z.enum(["out_tonight", "online"]).default("out_tonight"),
  rateLimitPerMin: z.union([z.literal(3), z.literal(5), z.literal(10)]).default(5),
});

export const BurstSimulateSchema = z.object({
  accountId: z.string().min(3).max(64).default("usr_new_402"),
  accountAgeHours: z.number().min(0).max(8760).default(2),
  isReply: z.boolean().default(false),
  messageCount: z.number().int().min(1).max(30).default(6),
  rateLimitPerMin: z.union([z.literal(3), z.literal(5), z.literal(10)]).default(5),
  sampleMessage: z
    .string()
    .min(1)
    .max(300)
    .default("Hey check out my telegram t.me/fast_vip_tonight"),
});

export const ModerationActionSchema = z.object({
  accountId: z.string().min(3).max(64),
  action: z.enum(["shadow_mute", "block", "approve"]),
  moderatorNote: z.string().max(200).optional(),
});

export interface MemberHotspot {
  id: string;
  code: string;
  name: string;
  area: string;
  lat: number;
  lon: number;
  x: number;
  y: number;
  outTonight: boolean;
  approxKm: number;
  lastActiveSecAgo: number;
}

export interface TriageItem {
  id: string;
  score: number;
  reason: string;
  status: "Pending" | "Shadow-Muted" | "Blocked" | "Approved";
  source: "Auto-Burst" | "2-Tap Report" | "Geo-Velocity";
  createdAt: string;
}

export interface AuditEntry {
  timestamp: string;
  accountId: string;
  action: string;
  note: string;
}

export interface ScenarioSeed {
  id: ScenarioId;
  title: string;
  subtitle: string;
  city: string;
  coordsLabel: string;
  centerLat: number;
  centerLon: number;
  activeUsersInCity: number;
  seqScanMs: number;
  baseIndexedMs: number;
  baseBlockedBursts: number;
  riverPath: string;
  members: Omit<MemberHotspot, "approxKm">[];
  initialQueue: TriageItem[];
}

export const SCENARIOS: Record<ScenarioId, ScenarioSeed> = {
  london: {
    id: "london",
    title: "London Friday 21:00",
    subtitle: "2,400 active nearby · Soho / Shoreditch spike",
    city: "London",
    coordsLabel: "51.5136 N, 0.1365 W",
    centerLat: 51.5136,
    centerLon: -0.1365,
    activeUsersInCity: 2400,
    seqScanMs: 148.4,
    baseIndexedMs: 4.2,
    baseBlockedBursts: 14,
    riverPath: "M 35 178 C 88 175, 118 145, 165 152 C 212 158, 238 132, 288 142",
    members: [
      { id: "m_4812", code: "48", name: "Member #4812", area: "Soho", lat: 51.5142, lon: -0.1319, x: 182, y: 112, outTonight: true, lastActiveSecAgo: 25 },
      { id: "m_3109", code: "31", name: "Member #3109", area: "Covent Garden", lat: 51.5117, lon: -0.124, x: 132, y: 152, outTonight: true, lastActiveSecAgo: 42 },
      { id: "m_7741", code: "77", name: "Member #7741", area: "Southbank", lat: 51.5055, lon: -0.1145, x: 198, y: 168, outTonight: true, lastActiveSecAgo: 65 },
      { id: "m_2094", code: "20", name: "Member #2094", area: "Marylebone", lat: 51.5225, lon: -0.1546, x: 108, y: 98, outTonight: false, lastActiveSecAgo: 18 },
      { id: "m_6502", code: "65", name: "Member #6502", area: "Shoreditch", lat: 51.5245, lon: -0.0754, x: 226, y: 106, outTonight: true, lastActiveSecAgo: 90 },
      { id: "m_1944", code: "19", name: "Member #1944", area: "Camden", lat: 51.539, lon: -0.1426, x: 145, y: 70, outTonight: false, lastActiveSecAgo: 110 },
      { id: "m_5510", code: "55", name: "Member #5510", area: "Brixton", lat: 51.4613, lon: -0.1156, x: 210, y: 200, outTonight: false, lastActiveSecAgo: 140 },
    ],
    initialQueue: [
      { id: "usr_91f2a", score: 92, reason: "12 first-messages in 18s (copy-paste URL)", status: "Pending", source: "Auto-Burst", createdAt: "21:04 UTC" },
      { id: "usr_44c8e", score: 81, reason: "2-tap user report + Telegram handle spam", status: "Pending", source: "2-Tap Report", createdAt: "21:02 UTC" },
      { id: "usr_73b1d", score: 68, reason: "Geo-jump London -> Berlin in 4 min", status: "Pending", source: "Geo-Velocity", createdAt: "20:58 UTC" },
    ],
  },
  nyc: {
    id: "nyc",
    title: "New York Saturday 22:30",
    subtitle: "4,100 active nearby · Lower East Side peak",
    city: "New York",
    coordsLabel: "40.7209 N, 73.9840 W",
    centerLat: 40.7209,
    centerLon: -73.984,
    activeUsersInCity: 4100,
    seqScanMs: 264.0,
    baseIndexedMs: 5.1,
    baseBlockedBursts: 27,
    riverPath: "M 192 24 C 198 85, 185 155, 206 248",
    members: [
      { id: "m_8821", code: "88", name: "Member #8821", area: "Lower East Side", lat: 40.7185, lon: -73.9885, x: 170, y: 122, outTonight: true, lastActiveSecAgo: 15 },
      { id: "m_4190", code: "41", name: "Member #4190", area: "East Village", lat: 40.7265, lon: -73.9815, x: 138, y: 112, outTonight: true, lastActiveSecAgo: 34 },
      { id: "m_6023", code: "60", name: "Member #6023", area: "Williamsburg", lat: 40.7081, lon: -73.9571, x: 214, y: 158, outTonight: true, lastActiveSecAgo: 51 },
      { id: "m_1182", code: "11", name: "Member #1182", area: "West Village", lat: 40.7336, lon: -74.0027, x: 116, y: 168, outTonight: true, lastActiveSecAgo: 72 },
      { id: "m_9015", code: "90", name: "Member #9015", area: "Midtown", lat: 40.7549, lon: -73.984, x: 168, y: 66, outTonight: false, lastActiveSecAgo: 28 },
      { id: "m_3377", code: "33", name: "Member #3377", area: "Chelsea", lat: 40.7465, lon: -74.0014, x: 102, y: 92, outTonight: false, lastActiveSecAgo: 95 },
    ],
    initialQueue: [
      { id: "usr_88e1c", score: 95, reason: "19 first-messages in 22s from new account", status: "Pending", source: "Auto-Burst", createdAt: "22:31 UTC" },
      { id: "usr_29a4f", score: 79, reason: "Repeated blocked-phrase solicitation", status: "Pending", source: "2-Tap Report", createdAt: "22:27 UTC" },
      { id: "usr_61d0b", score: 71, reason: "3 rapid 2-tap blocks within 10 min", status: "Pending", source: "2-Tap Report", createdAt: "22:22 UTC" },
    ],
  },
  spam: {
    id: "spam",
    title: "First-Message Spam Burst",
    subtitle: "3 scripted accounts blasting 42 new chats/min",
    city: "Global Spike",
    coordsLabel: "51.5136 N, 0.1365 W",
    centerLat: 51.5136,
    centerLon: -0.1365,
    activeUsersInCity: 3100,
    seqScanMs: 192.8,
    baseIndexedMs: 4.6,
    baseBlockedBursts: 63,
    riverPath: "M 35 178 C 88 175, 118 145, 165 152 C 212 158, 238 132, 288 142",
    members: [
      { id: "m_5101", code: "51", name: "Member #5101", area: "Verified Zone", lat: 51.515, lon: -0.128, x: 170, y: 116, outTonight: true, lastActiveSecAgo: 12 },
      { id: "m_2284", code: "22", name: "Member #2284", area: "Verified Zone", lat: 51.509, lon: -0.145, x: 140, y: 148, outTonight: true, lastActiveSecAgo: 29 },
      { id: "m_7903", code: "79", name: "Member #7903", area: "Verified Zone", lat: 51.52, lon: -0.105, x: 202, y: 132, outTonight: false, lastActiveSecAgo: 44 },
    ],
    initialQueue: [
      { id: "usr_bot01", score: 99, reason: "42 first-messages/min · auto-quarantined", status: "Pending", source: "Auto-Burst", createdAt: "21:14 UTC" },
      { id: "usr_bot02", score: 96, reason: "Duplicate scam link across 16 recipients", status: "Pending", source: "Auto-Burst", createdAt: "21:13 UTC" },
      { id: "usr_bot03", score: 94, reason: "Device fingerprint matches banned actor", status: "Pending", source: "2-Tap Report", createdAt: "21:10 UTC" },
    ],
  },
};

// Haversine distance in km (rounded to 0.1 km for approximate privacy)
export function haversineKm(lat1: number, lon1: number, lat2: number, lon2: number): number {
  const R = 6371;
  const toRad = (deg: number) => (deg * Math.PI) / 180;
  const dLat = toRad(lat2 - lat1);
  const dLon = toRad(lon2 - lon1);
  const a =
    Math.sin(dLat / 2) * Math.sin(dLat / 2) +
    Math.cos(toRad(lat1)) * Math.cos(toRad(lat2)) * Math.sin(dLon / 2) * Math.sin(dLon / 2);
  const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
  return Math.max(0.4, Math.round(R * c * 10) / 10);
}

// Compute PostGIS bounding box approximation for documentation & SQL display
export function computeBoundingBox(lat: number, lon: number, radiusKm: number) {
  const latDelta = radiusKm / 111.32;
  const lonDelta = radiusKm / (111.32 * Math.cos((lat * Math.PI) / 180));
  return {
    minLat: Number((lat - latDelta).toFixed(4)),
    maxLat: Number((lat + latDelta).toFixed(4)),
    minLon: Number((lon - lonDelta).toFixed(4)),
    maxLon: Number((lon + lonDelta).toFixed(4)),
  };
}

// In-memory runtime state (resettable per scenario / serverless warm container)
const queueByScenario = new Map<ScenarioId, TriageItem[]>();
const auditLog: AuditEntry[] = [];
const slidingWindows = new Map<string, number[]>();
let totalBlockedBurstsExtra = 0;

export function getQueueForScenario(scenario: ScenarioId): TriageItem[] {
  if (!queueByScenario.has(scenario)) {
    queueByScenario.set(
      scenario,
      SCENARIOS[scenario].initialQueue.map((item) => ({ ...item }))
    );
  }
  return queueByScenario.get(scenario)!;
}

export function resetStateForTests(): void {
  queueByScenario.clear();
  auditLog.length = 0;
  slidingWindows.clear();
  totalBlockedBurstsExtra = 0;
}

export function runGeoQuery(input: z.infer<typeof GeoQuerySchema>) {
  const sc = SCENARIOS[input.scenario];
  const bbox = computeBoundingBox(sc.centerLat, sc.centerLon, input.radiusKm);

  const nearbyMembers: MemberHotspot[] = sc.members
    .map((m) => ({
      ...m,
      approxKm: haversineKm(sc.centerLat, sc.centerLon, m.lat, m.lon),
    }))
    .filter((m) => m.approxKm <= input.radiusKm)
    .sort((a, b) => {
      if (input.sort === "out_tonight") {
        if (a.outTonight !== b.outTonight) return a.outTonight ? -1 : 1;
        return a.lastActiveSecAgo - b.lastActiveSecAgo;
      }
      return a.lastActiveSecAgo - b.lastActiveSecAgo;
    });

  const radiusFactor = input.radiusKm === 5 ? 0.45 : input.radiusKm === 25 ? 1.55 : 1.0;
  const estimatedMatches = Math.round(sc.activeUsersInCity * 0.076 * radiusFactor);
  const indexedMs = Number((sc.baseIndexedMs + (input.radiusKm === 25 ? 0.9 : 0)).toFixed(1));
  const speedupX = Number((sc.seqScanMs / indexedMs).toFixed(1));

  const orderClause =
    input.sort === "out_tonight"
      ? "is_out_tonight DESC, last_active_at DESC"
      : "last_active_at DESC, is_out_tonight DESC";

  const sql = [
    "SELECT id, age, sign_type, is_out_tonight,",
    "  ROUND(ST_Distance(",
    "    geog, ST_MakePoint($1, $2)::geography",
    "  ) / 1000.0, 1) AS approx_km",
    "FROM profiles",
    "WHERE account_status = 'active'",
    "  AND shadow_muted = FALSE",
    "  AND ST_DWithin(",
    "    geog, ST_MakePoint($1, $2)::geography, $3",
    "  )",
    `ORDER BY ${orderClause}`,
    "LIMIT 60;",
    `-- Params: [$1=${sc.centerLon}, $2=${sc.centerLat}, $3=${input.radiusKm * 1000}]`,
  ].join("\n");

  const queue = getQueueForScenario(input.scenario);
  const pendingFlagged = queue.filter((q) => q.status === "Pending").length;

  return {
    scenario: input.scenario,
    city: sc.city,
    coordsLabel: sc.coordsLabel,
    radiusKm: input.radiusKm,
    sort: input.sort,
    rateLimitPerMin: input.rateLimitPerMin,
    riverPath: sc.riverPath,
    boundingBox: bbox,
    metrics: {
      indexedMs,
      seqScanMs: sc.seqScanMs,
      speedupX,
      estimatedMatches,
      blockedBursts: sc.baseBlockedBursts + totalBlockedBurstsExtra,
      pendingFlagged,
    },
    sql,
    params: [sc.centerLon, sc.centerLat, input.radiusKm * 1000],
    members: nearbyMembers,
    rateLimitStatus: [
      {
        label: "New account (age < 24h)",
        windowUsed: Math.min(input.rateLimitPerMin + totalBlockedBurstsExtra, input.rateLimitPerMin + 6),
        windowCap: String(input.rateLimitPerMin),
        status: totalBlockedBurstsExtra > 0 ? "HTTP 429 + Quarantined" : "Allowed",
        blocked: totalBlockedBurstsExtra > 0,
      },
      {
        label: "Verified member (existing chat reply)",
        windowUsed: 18,
        windowCap: "Unlimited",
        status: "Always Free & Allowed",
        blocked: false,
      },
      {
        label: "Scripted burst actor (usr_bot01)",
        windowUsed: 14,
        windowCap: String(input.rateLimitPerMin),
        status: "HTTP 429 + Shadow-Muted",
        blocked: true,
      },
    ],
    queue,
    auditLog: auditLog.slice(0, 12),
  };
}

export function evaluateFirstMessageBurst(input: z.infer<typeof BurstSimulateSchema>) {
  const cleanAccountId = sanitizeText(input.accountId, 64);
  const cleanMsg = sanitizeText(input.sampleMessage, 300);

  // YesTonite core rule: replies inside an open conversation are ALWAYS free and uncapped
  if (input.isReply) {
    return {
      allowed: true,
      httpStatus: 200,
      riskScore: 8,
      decision: "Allowed (Existing chat reply is unlimited)",
      windowUsed: 0,
      windowLimit: "Unlimited",
      quarantined: false,
    };
  }

  const now = Date.now();
  const windowMs = 60_000;
  const existing = (slidingWindows.get(cleanAccountId) ?? []).filter((t) => now - t < windowMs);
  for (let i = 0; i < input.messageCount; i++) {
    existing.push(now);
  }
  slidingWindows.set(cleanAccountId, existing);

  const hasExternalLink = /(https?:\/\/|t\.me\/|telegram|whatsapp|snapchat|crypto|onlyfans)/i.test(cleanMsg);
  const isNewAccount = input.accountAgeHours < 24;
  const exceededLimit = existing.length > input.rateLimitPerMin;

  let riskScore = 15;
  if (isNewAccount) riskScore += 25;
  if (hasExternalLink) riskScore += 32;
  if (exceededLimit) riskScore += 30;
  riskScore = Math.min(99, riskScore);

  const quarantined = exceededLimit || riskScore >= 75;

  if (quarantined) {
    totalBlockedBurstsExtra += input.messageCount;
    const queue = getQueueForScenario("london");
    const alreadyQueued = queue.some((q) => q.id === cleanAccountId);
    if (!alreadyQueued) {
      queue.unshift({
        id: cleanAccountId,
        score: riskScore,
        reason: `${existing.length} first-messages in 60s${hasExternalLink ? " + off-platform link" : ""}`,
        status: "Pending",
        source: "Auto-Burst",
        createdAt: "Just now",
      });
    }
  }

  return {
    allowed: !quarantined,
    httpStatus: quarantined ? 429 : 200,
    riskScore,
    decision: quarantined
      ? "HTTP 429 + Auto-Quarantined to Moderation Triage"
      : "Allowed within sliding window",
    windowUsed: existing.length,
    windowLimit: input.rateLimitPerMin,
    quarantined,
  };
}

export function applyModerationAction(
  scenario: ScenarioId,
  input: z.infer<typeof ModerationActionSchema>
) {
  const cleanId = sanitizeText(input.accountId, 64);
  const cleanNote = sanitizeText(input.moderatorNote ?? "Reviewed via Trust-Safety Console", 200);
  const queue = getQueueForScenario(scenario);
  const target = queue.find((item) => item.id === cleanId);

  const statusMap: Record<ModerationActionType, TriageItem["status"]> = {
    shadow_mute: "Shadow-Muted",
    block: "Blocked",
    approve: "Approved",
  };

  if (target) {
    target.status = statusMap[input.action];
  }

  const entry: AuditEntry = {
    timestamp: new Date().toISOString().slice(11, 19) + " UTC",
    accountId: cleanId,
    action: statusMap[input.action],
    note: cleanNote,
  };
  auditLog.unshift(entry);

  return {
    updated: Boolean(target),
    item: target ?? null,
    auditEntry: entry,
    pendingFlagged: queue.filter((q) => q.status === "Pending").length,
  };
}
