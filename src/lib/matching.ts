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
  "business",
  "local",
  "commercial",
  "corporate",
  "enterprise",
  "custom",
  "needs",
  "looking",
]);

function tokenize(items: string[]): Set<string> {
  const tokens = new Set<string>();
  for (const item of items) {
    const words = item
      .toLowerCase()
      .replace(/[^a-z0-9\s-]/g, " ")
      .split(/[\s-]+/)
      .filter((w) => w.length >= 3 && !STOP_WORDS.has(w));
    for (const w of words) {
      // light stemming for common plural/verb variants
      const stem = w.endsWith("ing") && w.length > 5
        ? w.slice(0, -3)
        : w.endsWith("ies") && w.length > 4
          ? w.slice(0, -3) + "y"
          : w.endsWith("s") && w.length > 4
            ? w.slice(0, -1)
            : w;
      tokens.add(stem);
      tokens.add(w);
    }
  }
  return tokens;
}

const SYNONYM_GROUPS: string[][] = [
  ["logistics", "freight", "trucking", "shipping", "transport", "cold", "chain", "warehousing", "customs", "export"],
  ["solar", "rooftop", "epc", "power", "energy", "green"],
  ["packaging", "carton", "pouch", "label", "printing", "pallet", "box"],
  ["software", "erp", "crm", "web", "ecommerce", "digital", "marketing", "chatbot", "tech", "portal", "app", "gps"],
  ["legal", "tax", "audit", "compliance", "insurance", "finance", "financing", "accounting"],
  ["pepper", "cashew", "spice", "sugar", "rice", "produce", "organic", "agri", "agricultural", "food"],
  ["catering", "event", "hospitality", "venue", "hotel", "resort", "retreat", "dining"],
  ["supermarket", "retail", "grocery", "shelf", "distribution", "store"],
  ["fit", "interior", "construction", "renovation", "office", "factory", "building"],
];

function expandSynonyms(tokens: Set<string>): Set<string> {
  const expanded = new Set(tokens);
  for (const group of SYNONYM_GROUPS) {
    if (group.some((term) => tokens.has(term))) {
      for (const term of group) expanded.add(term);
    }
  }
  return expanded;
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

      // Direct offering <-> need overlaps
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

      // Target customer profile fit
      let audienceFitScore = 0;
      for (const t of customerIdentityTokens) {
        if (targetCustomerTokens.has(t)) audienceFitScore += 4;
      }
      audienceFitScore = Math.min(audienceFitScore, 20);

      // Category & synergy bonus
      const activeBonus =
        supplier.category === "Active Member" && customer.category === "Active Member"
          ? 12
          : supplier.category === "Active Member" || customer.category === "Active Member"
            ? 5
            : 0;

      // Cross-check if raw supplyExpanded intersects needExpanded
      let semanticCount = 0;
      for (const t of needExpanded) {
        if (supplyExpanded.has(t)) semanticCount++;
      }

      if (matchedOfferings.length === 0 || directOverlapScore < 14) continue;

      const rawScore = Math.min(
        98,
        Math.max(64, Math.round(48 + Math.min(directOverlapScore, 34) + audienceFitScore * 0.6 + activeBonus + Math.min(semanticCount, 6)))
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

export function searchMembersByRole(
  members: Member[],
  query: string,
  role: "supplier" | "customer" | "both"
): Array<{ member: Member; score: number; matchedOn: string[] }> {
  const qTokens = expandSynonyms(tokenize([query]));
  const rawQuery = query.toLowerCase().trim();

  const results: Array<{ member: Member; score: number; matchedOn: string[] }> = [];

  for (const m of members) {
    let score = 0;
    const matchedOn: string[] = [];

    const checkFields = (fields: string[], weight: number, label: string) => {
      for (const f of fields) {
        const lower = f.toLowerCase();
        if (rawQuery && lower.includes(rawQuery)) {
          score += weight * 2;
          matchedOn.push(`${label}: ${f}`);
          continue;
        }
        const fTokens = expandSynonyms(tokenize([f]));
        let overlap = 0;
        for (const t of qTokens) {
          if (fTokens.has(t)) overlap++;
        }
        if (overlap > 0) {
          score += overlap * weight;
          matchedOn.push(`${label}: ${f}`);
        }
      }
    };

    if (role === "supplier" || role === "both") {
      checkFields(m.productsServices, 12, "Supplies");
      checkFields([m.industry, m.companyName, m.bio], 5, "Profile");
    }
    if (role === "customer" || role === "both") {
      checkFields(m.supplierNeeds, 12, "Needs");
      checkFields(m.targetCustomers, 8, "Target Market");
      checkFields([m.industry, m.companyName, m.bio], 4, "Profile");
    }

    if (score > 0) {
      // Slightly boost Active Members so verified partners surface first
      if (m.category === "Active Member") score += 6;
      results.push({
        member: m,
        score,
        matchedOn: Array.from(new Set(matchedOn)).slice(0, 3),
      });
    }
  }

  results.sort((a, b) => b.score - a.score);
  return results;
}
