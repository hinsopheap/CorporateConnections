import { Member, SupplierCustomerMatch } from "./types";

const STOP_WORDS = new Set([
  "and",
  "the",
  "for",
  "with",
  "from",
  "that",
  "this",
  "into",
  "your",
  "our",
  "cambodia",
  "cambodian",
  "company",
  "companies",
  "services",
  "service",
  "solutions",
  "solution",
  "business",
  "local",
  "commercial",
  "corporate",
  "enterprise",
  "custom",
  "needs",
  "need",
  "looking",
  "find",
  "search",
  "who",
  "want",
  "wants",
  "such",
  "provider",
  "providers",
]);

function stemWord(w: string): string {
  if (w.endsWith("ing") && w.length > 5) return w.slice(0, -3);
  if (w.endsWith("ies") && w.length > 4) return w.slice(0, -3) + "y";
  if (w.endsWith("tion") && w.length > 6) return w.slice(0, -4);
  if (w.endsWith("s") && w.length > 4 && !w.endsWith("ss")) return w.slice(0, -1);
  return w;
}

export function levenshtein(a: string, b: string): number {
  if (a === b) return 0;
  if (!a.length) return b.length;
  if (!b.length) return a.length;
  // Quick length short-circuit
  if (Math.abs(a.length - b.length) > 2) return 3;

  const dp: number[] = Array.from({ length: b.length + 1 }, (_, j) => j);
  for (let i = 1; i <= a.length; i++) {
    let prev = dp[0];
    dp[0] = i;
    for (let j = 1; j <= b.length; j++) {
      const temp = dp[j];
      const cost = a[i - 1] === b[j - 1] ? 0 : 1;
      dp[j] = Math.min(dp[j] + 1, dp[j - 1] + 1, prev + cost);
      prev = temp;
    }
  }
  return dp[b.length];
}

// Allow 1 edit for words >= 4 chars (or transposition like "digtial" -> "digital" which is distance 2 for 7 chars)
export function isFuzzyTokenMatch(queryToken: string, targetToken: string): boolean {
  if (queryToken === targetToken) return true;
  if (queryToken.length >= 4 && targetToken.startsWith(queryToken)) return true;
  if (targetToken.length >= 4 && queryToken.startsWith(targetToken)) return true;
  if (queryToken.length < 4 || targetToken.length < 4) return false;

  const maxDist = queryToken.length >= 6 && targetToken.length >= 6 ? 2 : 1;
  return levenshtein(queryToken, targetToken) <= maxDist;
}

function extractRawTokens(items: string[], keepShortAcronyms = true): string[] {
  const tokens: string[] = [];
  for (const item of items) {
    const words = item
      .toLowerCase()
      .replace(/[^a-z0-9\s-]/g, " ")
      .split(/[\s-]+/)
      .filter((w) => {
        if (keepShortAcronyms && (w === "ai" || w === "it" || w === "hr" || w === "fb")) {
          return true;
        }
        return w.length >= 3 && !STOP_WORDS.has(w);
      });
    for (const w of words) {
      tokens.push(w);
    }
  }
  return Array.from(new Set(tokens));
}

function tokenize(items: string[]): Set<string> {
  const tokens = new Set<string>();
  for (const w of extractRawTokens(items)) {
    tokens.add(w);
    tokens.add(stemWord(w));
  }
  return tokens;
}

const SYNONYM_GROUPS: string[][] = [
  [
    "digital",
    "software",
    "ai",
    "automation",
    "chatbot",
    "erp",
    "crm",
    "web",
    "website",
    "ecommerce",
    "app",
    "portal",
    "it",
    "tech",
    "technology",
    "cloud",
    "platform",
    "marketing",
    "gps",
    "invoicing",
    "fintech",
    "khqr",
    "payment",
  ],
  [
    "tax",
    "consultation",
    "consult",
    "consulting",
    "advisory",
    "advisor",
    "legal",
    "accounting",
    "accountant",
    "bookkeeping",
    "bookkeeper",
    "audit",
    "compliance",
    "finance",
    "financing",
    "insurance",
    "payroll",
    "cpa",
    "financial",
  ],
  [
    "logistics",
    "freight",
    "trucking",
    "shipping",
    "transport",
    "cold",
    "chain",
    "warehousing",
    "warehouse",
    "customs",
    "export",
    "import",
    "delivery",
    "reefer",
  ],
  [
    "solar",
    "rooftop",
    "epc",
    "power",
    "energy",
    "green",
    "electricity",
  ],
  [
    "construction",
    "interior",
    "fit",
    "renovation",
    "office",
    "factory",
    "building",
    "engineering",
    "mep",
  ],
  [
    "packaging",
    "carton",
    "pouch",
    "label",
    "printing",
    "pallet",
    "box",
    "manufacturing",
    "bag",
  ],
  [
    "pepper",
    "cashew",
    "spice",
    "sugar",
    "rice",
    "produce",
    "organic",
    "agri",
    "agricultural",
    "agriculture",
    "food",
    "beverage",
    "snack",
  ],
  [
    "catering",
    "event",
    "hospitality",
    "venue",
    "hotel",
    "resort",
    "retreat",
    "dining",
    "yacht",
  ],
  [
    "supermarket",
    "retail",
    "grocery",
    "shelf",
    "distribution",
    "store",
  ],
  [
    "health",
    "healthcare",
    "medical",
    "wellness",
    "clinic",
    "diagnostic",
    "screening",
  ],
];

const KNOWN_VOCAB = Array.from(new Set(SYNONYM_GROUPS.flat()));

function correctToken(token: string): { canonical: string; wasCorrected: boolean } {
  if (KNOWN_VOCAB.includes(token)) return { canonical: token, wasCorrected: false };
  const stemmed = stemWord(token);
  if (KNOWN_VOCAB.includes(stemmed)) return { canonical: stemmed, wasCorrected: false };

  let best: string | null = null;
  let bestDist = 99;
  for (const vocab of KNOWN_VOCAB) {
    if (token.length < 4 || vocab.length < 4) continue;
    const d = levenshtein(token, vocab);
    const maxAllowed = token.length >= 6 && vocab.length >= 6 ? 2 : 1;
    if (d <= maxAllowed && d < bestDist) {
      bestDist = d;
      best = vocab;
    }
  }
  if (best) return { canonical: best, wasCorrected: true };
  return { canonical: token, wasCorrected: false };
}

function expandSynonyms(tokens: Set<string>): Set<string> {
  const expanded = new Set<string>();
  for (const raw of tokens) {
    const { canonical } = correctToken(raw);
    expanded.add(raw);
    expanded.add(canonical);
    expanded.add(stemWord(canonical));
  }

  for (const group of SYNONYM_GROUPS) {
    if (group.some((term) => expanded.has(term) || expanded.has(stemWord(term)))) {
      for (const term of group) {
        expanded.add(term);
        expanded.add(stemWord(term));
      }
    }
  }
  return expanded;
}

export interface PartnerSearchResult {
  member: Member;
  role: "supplier" | "customer";
  score: number; // 0-99 percentage display
  rawScore: number;
  matchedOn: string[];
  exactMatches: string[];
  inferredTerms: string[];
}

export function searchMembersByRole(
  members: Member[],
  query: string,
  role: "supplier" | "customer" | "both"
): Array<{
  member: Member;
  score: number;
  matchPercent: number;
  matchedOn: string[];
  correctedTerms: string[];
}> {
  const rawQuery = query.toLowerCase().trim();
  const rawQueryTokens = extractRawTokens([rawQuery]);
  const correctedTerms: string[] = [];

  const exactQueryTokens = new Set<string>();
  for (const qt of rawQueryTokens) {
    const { canonical, wasCorrected } = correctToken(qt);
    exactQueryTokens.add(qt);
    exactQueryTokens.add(canonical);
    exactQueryTokens.add(stemWord(canonical));
    if (wasCorrected && canonical !== qt) {
      correctedTerms.push(`${qt} → ${canonical}`);
    }
  }
  const expandedQueryTokens = expandSynonyms(exactQueryTokens);

  const results: Array<{
    member: Member;
    score: number;
    matchPercent: number;
    matchedOn: string[];
    correctedTerms: string[];
  }> = [];

  for (const m of members) {
    let score = 0;
    const matchedOn: string[] = [];

    const evaluateFields = (
      fields: string[],
      exactWeight: number,
      synWeight: number,
      label: string
    ) => {
      for (const field of fields) {
        if (!field) continue;
        const lower = field.toLowerCase();
        const fieldRawTokens = extractRawTokens([field]);
        const fieldStemTokens = tokenize([field]);
        const fieldExpanded = expandSynonyms(fieldStemTokens);

        // 1. Direct phrase substring match
        if (rawQuery.length >= 3 && lower.includes(rawQuery)) {
          score += exactWeight * 2.4;
          matchedOn.push(`${label}: ${field}`);
          continue;
        }

        // 2. Exact or fuzzy typo match against query tokens
        let directHits = 0;
        for (const qt of exactQueryTokens) {
          if (fieldStemTokens.has(qt)) {
            directHits++;
          } else if (fieldRawTokens.some((ft) => isFuzzyTokenMatch(qt, ft))) {
            directHits++;
          }
        }

        if (directHits > 0) {
          score += directHits * exactWeight;
          matchedOn.push(`${label}: ${field}`);
          continue;
        }

        // 3. Domain synonym match (e.g. "digital" -> "AI chatbots & ERP", "tax" -> "accounting & legal")
        let synHits = 0;
        for (const qt of expandedQueryTokens) {
          if (fieldStemTokens.has(qt) || fieldExpanded.has(qt)) {
            if (fieldStemTokens.has(qt)) synHits++;
          }
        }
        if (synHits > 0) {
          score += Math.min(synHits, 3) * synWeight;
          matchedOn.push(`${label}: ${field}`);
        }
      }
    };

    if (role === "supplier" || role === "both") {
      // Suppliers = what they SUPPLY (productsServices + industry + bio)
      evaluateFields(m.productsServices, 22, 9, "Supplies");
      evaluateFields([m.industry, m.companyName], 10, 4, "Sector");
      evaluateFields([m.bio], 8, 3, "Overview");
    }

    if (role === "customer" || role === "both") {
      // Customers = what they NEED to buy (supplierNeeds + partnershipInterests + bio + industry)
      evaluateFields(m.supplierNeeds, 24, 10, "Actively Needs");
      evaluateFields(m.partnershipInterests, 12, 5, "Seeking");
      evaluateFields(m.targetCustomers, 6, 2, "Market");
      evaluateFields([m.bio, m.industry, m.companyName], 7, 3, "Profile");
    }

    if (score > 0) {
      if (m.category === "Active Member") score += 6;
      const matchPercent = Math.min(99, Math.max(66, Math.round(58 + Math.min(score, 62) * 0.65)));
      results.push({
        member: m,
        score,
        matchPercent,
        matchedOn: Array.from(new Set(matchedOn)).slice(0, 3),
        correctedTerms: Array.from(new Set(correctedTerms)),
      });
    }
  }

  results.sort((a, b) => b.score - a.score);
  return results;
}

export function matchesPairQuery(match: SupplierCustomerMatch, query: string): boolean {
  const trimmed = query.trim();
  if (!trimmed) return true;

  const rawQueryTokens = extractRawTokens([trimmed]);
  if (rawQueryTokens.length === 0) return true;

  const haystack = `${match.supplierCompany} ${match.supplierContact} ${match.supplierIndustry} ${match.customerCompany} ${match.customerContact} ${match.customerIndustry} ${match.rationale} ${match.matchedOfferings.join(" ")} ${match.matchedNeeds.join(" ")}`;
  const hayLower = haystack.toLowerCase();
  if (hayLower.includes(trimmed.toLowerCase())) return true;

  const hayTokens = extractRawTokens([haystack]);
  const hayExpanded = expandSynonyms(tokenize([haystack]));

  const queryExpanded = new Set<string>();
  for (const qt of rawQueryTokens) {
    const { canonical } = correctToken(qt);
    queryExpanded.add(qt);
    queryExpanded.add(canonical);
    queryExpanded.add(stemWord(canonical));
  }

  for (const qt of queryExpanded) {
    if (hayExpanded.has(qt)) return true;
    if (hayTokens.some((ht) => isFuzzyTokenMatch(qt, ht))) return true;
  }

  return false;
}

export function computeSupplierCustomerMatches(
  members: Member[],
  options?: { focusMemberId?: string; onlyActive?: boolean; limit?: number }
): SupplierCustomerMatch[] {
  const pool = options?.onlyActive
    ? members.filter((m) => m.category === "Active Member")
    : members;

  const matches: SupplierCustomerMatch[] = [];

  for (const supplier of pool) {
    const supplyTokens = tokenize(supplier.productsServices);
    const supplyExpanded = expandSynonyms(supplyTokens);
    const targetCustomerTokens = expandSynonyms(tokenize(supplier.targetCustomers));

    for (const customer of pool) {
      if (supplier.id === customer.id) continue;
      if (
        options?.focusMemberId &&
        supplier.id !== options.focusMemberId &&
        customer.id !== options.focusMemberId
      ) {
        continue;
      }

      const needTokens = tokenize(customer.supplierNeeds);
      const needExpanded = expandSynonyms(needTokens);
      const customerIdentityTokens = expandSynonyms(
        tokenize([customer.industry, customer.bio, ...customer.productsServices])
      );

      const matchedOfferings: string[] = [];
      const matchedNeeds: string[] = [];
      let directOverlapScore = 0;

      for (const offering of supplier.productsServices) {
        const offTokens = expandSynonyms(tokenize([offering]));
        let hit = false;
        for (const need of customer.supplierNeeds) {
          const nTokens = tokenize([need]);
          const nExpanded = expandSynonyms(nTokens);
          let exactCount = 0;
          let synCount = 0;
          for (const t of nTokens) {
            if (supplyTokens.has(t)) exactCount++;
          }
          for (const t of nExpanded) {
            if (offTokens.has(t)) synCount++;
          }
          if (exactCount >= 1 || synCount >= 2) {
            hit = true;
            if (!matchedNeeds.includes(need)) matchedNeeds.push(need);
            directOverlapScore += exactCount * 18 + Math.min(synCount, 4) * 6;
          }
        }
        if (hit && !matchedOfferings.includes(offering)) {
          matchedOfferings.push(offering);
        }
      }

      let audienceFitScore = 0;
      for (const t of customerIdentityTokens) {
        if (targetCustomerTokens.has(t)) audienceFitScore += 4;
      }
      audienceFitScore = Math.min(audienceFitScore, 20);

      const activeBonus =
        supplier.category === "Active Member" && customer.category === "Active Member"
          ? 12
          : supplier.category === "Active Member" || customer.category === "Active Member"
            ? 5
            : 0;

      let semanticCount = 0;
      for (const t of needExpanded) {
        if (supplyExpanded.has(t)) semanticCount++;
      }

      if (matchedOfferings.length === 0 || directOverlapScore < 14) continue;

      const rawScore = Math.min(
        98,
        Math.max(
          64,
          Math.round(
            48 +
              Math.min(directOverlapScore, 34) +
              audienceFitScore * 0.6 +
              activeBonus +
              Math.min(semanticCount, 6)
          )
        )
      );

      const primaryOffering = matchedOfferings[0];
      const primaryNeed = matchedNeeds[0];

      matches.push({
        id: `match-${supplier.id}-${customer.id}`,
        supplierId: supplier.id,
        supplierCompany: supplier.companyName,
        supplierContact: supplier.contactPerson,
        supplierTelegram: supplier.telegramHandle,
        supplierIndustry: supplier.industry,
        supplierCategory: supplier.category,
        customerId: customer.id,
        customerCompany: customer.companyName,
        customerContact: customer.contactPerson,
        customerTelegram: customer.telegramHandle,
        customerIndustry: customer.industry,
        customerCategory: customer.category,
        score: rawScore,
        matchedOfferings: matchedOfferings.slice(0, 3),
        matchedNeeds: matchedNeeds.slice(0, 3),
        rationale: `${supplier.companyName} supplies "${primaryOffering}", directly matching ${customer.companyName}'s active need for "${primaryNeed}".`,
        suggestedIntro: `Hi ${supplier.contactPerson} (${supplier.telegramHandle}) & ${customer.contactPerson} (${customer.telegramHandle}) — introducing you both via CorporateConnections Cambodia! ${supplier.companyName} specializes in ${primaryOffering}, which aligns directly with ${customer.companyName}'s requirement for ${primaryNeed}. Would love to connect you for a quick 15-min call this week.`,
      });
    }
  }

  matches.sort((a, b) => b.score - a.score);
  return options?.limit ? matches.slice(0, options.limit) : matches;
}
