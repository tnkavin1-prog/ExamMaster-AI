// ============================================================================
// CPRI GA Rule-Based Quiz Engine — domain dictionaries
// ----------------------------------------------------------------------------
// The only source of exam-domain knowledge the engine uses to synthesize
// distractors. Kept small, deterministic and auditable.
// ============================================================================

import type { CpriGaTopic } from "./types";

export interface Dictionaries {
  ministryClusters: Record<string, string[]>;
  stateClusters: Record<string, string[]>;
  schemeKeywords: string[];
  metricUnits: string[];
  unitSwapPairs: [string, string][];
  polarPairs: [string, string][];
  geographyAssets: string[];
  standardKeywords: string[];
}

export const CPRI_GA_DICTIONARIES: Dictionaries = {
  ministryClusters: {
    powerAndEnergy: [
      "Ministry of Power",
      "Ministry of New and Renewable Energy",
      "Ministry of Coal",
      "Ministry of Petroleum and Natural Gas",
      "Department of Atomic Energy",
    ],
    industryAndTech: [
      "Ministry of Heavy Industries",
      "Ministry of Science and Technology",
      "Ministry of Electronics and Information Technology",
      "Ministry of Environment, Forest and Climate Change",
    ],
    financeAndPlanning: [
      "Ministry of Finance",
      "NITI Aayog",
      "Department of Public Enterprises",
      "Department of Economic Affairs",
    ],
  },
  stateClusters: {
    north: [
      "Himachal Pradesh",
      "Uttarakhand",
      "Punjab",
      "Haryana",
      "Jammu and Kashmir",
      "Rajasthan",
      "Uttar Pradesh",
    ],
    west: ["Gujarat", "Rajasthan", "Maharashtra", "Madhya Pradesh", "Goa"],
    south: [
      "Karnataka",
      "Tamil Nadu",
      "Andhra Pradesh",
      "Telangana",
      "Kerala",
    ],
    east: ["Odisha", "West Bengal", "Jharkhand", "Chhattisgarh", "Bihar"],
    northEast: [
      "Assam",
      "Meghalaya",
      "Arunachal Pradesh",
      "Sikkim",
      "Tripura",
      "Nagaland",
      "Mizoram",
      "Manipur",
    ],
  },
  schemeKeywords: [
    "PM-KUSUM",
    "KUSUM",
    "RDSS",
    "UDAY",
    "Saubhagya",
    "Deendayal Upadhyaya Gram Jyoti Yojana",
    "PM Surya Ghar",
    "National Green Hydrogen Mission",
    "National Mission for Enhanced Energy Efficiency",
    "Electricity Act",
    "Energy Conservation Act",
    "National Electric Mobility Mission",
    "FAME",
    "PM Kisan Urja Suraksha",
    "Atmanirbhar Bharat",
    "National Infrastructure Pipeline",
    "Production Linked Incentive",
    "Make in India",
  ],
  metricUnits: ["GW", "MW", "kW", "kV", "MVA", "crore", "lakh crore", "percent", "%", "TWh"],
  unitSwapPairs: [
    ["GW", "MW"],
    ["MW", "kW"],
    ["kV", "MVA"],
    ["crore", "lakh crore"],
    ["TWh", "MWh"],
  ],
  polarPairs: [
    ["mandatory for", "purely voluntary for"],
    ["does not apply to", "applies uniformly to"],
    ["exempts", "mandatorily applies to"],
    ["prohibits", "expressly permits"],
    ["maximum permissible", "minimum mandatory"],
    ["must not", "must always"],
    ["including", "excluding"],
    ["covers all", "covers no"],
  ],
  geographyAssets: [
    "Solar Park",
    "Super Thermal Power Station",
    "Thermal Power Plant",
    "Hydroelectric Project",
    "Nuclear Power Station",
    "Research Centre",
    "Substation",
    "Ramsar Site",
    "National Park",
    "Transmission Corridor",
  ],
  standardKeywords: [
    "IS 9000",
    "IEC",
    "grid code",
    "Grid Code",
    "CEA Regulations",
    "standards",
    "metering standard",
    "safety standard",
    "protection standard",
  ],
};

// ---------------------------------------------------------------------------
// Helpers
// ---------------------------------------------------------------------------

/** Find which cluster a ministry belongs to, else undefined. */
export function ministryCluster(ministry: string): string[] | undefined {
  const m = ministry.trim().toLowerCase();
  for (const cluster of Object.values(CPRI_GA_DICTIONARIES.ministryClusters)) {
    if (cluster.some((c) => c.toLowerCase() === m)) return cluster;
  }
  // Partial match: "Ministry of X ..." may carry a suffix in the source.
  for (const cluster of Object.values(CPRI_GA_DICTIONARIES.ministryClusters)) {
    if (cluster.some((c) => m.startsWith(c.toLowerCase().split(" ").slice(0, 3).join(" ")))) {
      return cluster;
    }
  }
  return undefined;
}

/**
 * Resolve a (possibly run-on) raw capture against the known ministry names:
 * the longest dictionary ministry the raw text starts with. Raw regex captures
 * over prose can swallow trailing words, so we never trust them verbatim.
 */
export function resolveMinistry(raw: string): string | null {
  const r = raw.trim();
  const all = Object.values(CPRI_GA_DICTIONARIES.ministryClusters).flat();
  let best: string | null = null;
  for (const name of all) {
    if (r.toLowerCase().startsWith(name.toLowerCase())) {
      if (!best || name.length > best.length) best = name;
    }
  }
  if (r.toLowerCase().startsWith("niti aayog")) {
    if (!best || "NITI Aayog".length > best.length) best = "NITI Aayog";
  }
  return best;
}

/** Find which cluster a state belongs to, else undefined. */
export function stateCluster(state: string): string[] | undefined {
  const s = state.trim().toLowerCase();
  for (const cluster of Object.values(CPRI_GA_DICTIONARIES.stateClusters)) {
    if (cluster.some((c) => c.toLowerCase() === s)) return cluster;
  }
  return undefined;
}

/**
 * Resolve a (possibly run-on) raw state capture against the known state names:
 * the longest dictionary state the raw text starts with.
 */
export function resolveState(raw: string): string | null {
  const r = raw.trim();
  const all = Object.values(CPRI_GA_DICTIONARIES.stateClusters).flat();
  let best: string | null = null;
  for (const name of all) {
    if (r.toLowerCase().startsWith(name.toLowerCase())) {
      if (!best || name.length > best.length) best = name;
    }
  }
  return best;
}

/** Map an archetype sentence onto a CPRI topic via lightweight keyword matching. */
export function classifyTopic(sentence: string, fallback: CpriGaTopic): CpriGaTopic {
  const s = sentence.toLowerCase();
  if (CPRI_GA_DICTIONARIES.schemeKeywords.some((k) => s.includes(k.toLowerCase()))) {
    return "Energy Schemes & Policies";
  }
  if (
    CPRI_GA_DICTIONARIES.standardKeywords.some((k) => s.includes(k.toLowerCase())) ||
    /is\s+(?:code|standard|specification)/.test(s)
  ) {
    return "Engineering Standards & Grid Codes";
  }
  if (
    CPRI_GA_DICTIONARIES.geographyAssets.some((k) => s.includes(k.toLowerCase())) ||
    /located in|situated at|established at|Ramsar|National Park/.test(s)
  ) {
    return "Indian Geography & Energy Assets";
  }
  if (/grid|power|electricity|discom|transmission|distribution|generation/.test(s)) {
    return "Power Sector & Grid Governance";
  }
  return fallback;
}