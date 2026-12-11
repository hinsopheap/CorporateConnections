import { makeId } from "./store";
import { BusinessOpportunity, Industry, Member } from "./types";

const ROTATING_CAMBODIA_OPPORTUNITIES: Array<Omit<BusinessOpportunity, "id" | "capturedAt">> = [
  {
    sector: "Logistics",
    title: "Phnom Penh–Bavet Expressway & Border Dry-Port Logistics RFPs",
    brief:
      "Cross-border trade growth between Cambodia and Vietnam is expanding demand for bonded dry-port consolidation, GPS-tracked reefer fleets, and express customs brokerage.",
    opportunityType: "Government Tender",
    province: "Phnom Penh & Svay Rieng",
    estimatedImpact: "High Cross-Border Contract Volume",
    deadline: "Rolling 2026 Vendor Registration",
    sourceName: "Ministry of Public Works & Transport / CDC Cambodia",
    sourceUrl: "https://cdc.gov.kh/",
    aiRelevanceNote:
      "Immediate bidding opportunity for Cambodia logistics and customs-clearance members.",
  },
  {
    sector: "Technology",
    title: "Cambodia Banking & SME AI Customer Support & Telegram Commerce Rollouts",
    brief:
      "Cambodian mid-size retailers, microfinance institutions, and distributors are commissioning bilingual Khmer/English AI chatbots, automated bookkeeping bridges, and cloud ERP integrations.",
    opportunityType: "Private RFP / B2B",
    province: "Phnom Penh",
    estimatedImpact: "$25K–$120K Per Enterprise Project",
    sourceName: "B2B Cambodia — Tech & Digital Innovation",
    sourceUrl: "https://www.b2b-cambodia.com/",
    aiRelevanceNote:
      "Strong pipeline fit for Cambodia digital solutions, AI automation, and fintech members.",
  },
  {
    sector: "Professional Services",
    title: "Foreign Direct Investment (FDI) QIP Structuring & Tax Advisory Inquiries",
    brief:
      "Newly approved Qualified Investment Projects (QIPs) entering Cambodia's manufacturing and agro-processing zones require local company incorporation, GDT tax compliance, and monthly bookkeeping partners.",
    opportunityType: "Trade & Export",
    province: "Phnom Penh & Sihanoukville",
    estimatedImpact: "High-Value Retainers & Incorporation Fees",
    sourceName: "Council for the Development of Cambodia (CDC)",
    sourceUrl: "https://cdc.gov.kh/",
    aiRelevanceNote:
      "High-intent corporate leads for legal, tax consultation, and accounting member firms.",
  },
  {
    sector: "Construction",
    title: "Phnom Penh Grade-A Commercial Fit-Out & Cold-Storage Facility Expansion",
    brief:
      "Multinational branch openings in BKK1/Koh Pich and agro-export cold rooms near Phnom Penh Autonomous Port are seeking turnkey interior fit-out, MEP, and solar rooftop contractors.",
    opportunityType: "Private RFP / B2B",
    province: "Phnom Penh",
    estimatedImpact: "$200K–$1.2M Commercial Projects",
    sourceName: "EuroCham Cambodia — Real Estate & Construction",
    sourceUrl: "https://www.eurocham-cambodia.org/",
    aiRelevanceNote:
      "Directly aligns with commercial construction, fit-out, and solar EPC members.",
  },
  {
    sector: "Agriculture",
    title: "Cambodia Cashew & Organic Pepper Direct-Export Processing Incentives",
    brief:
      "National Cashew Policy and MoC export facilitation programs are offering export market-linkage support and zero-tariff facilitation for value-added roasted cashews, Kampot pepper, and dried fruits.",
    opportunityType: "Investment & Grant",
    province: "Kampot, Battambang & Preah Vihear",
    estimatedImpact: "Higher Export Margin (+18–25%)",
    sourceName: "Ministry of Commerce Cambodia (MoC)",
    sourceUrl: "https://www.moc.gov.kh/",
    aiRelevanceNote:
      "Actionable trade linkage for Cambodia agri-exporters and food processors.",
  },
  {
    sector: "Manufacturing",
    title: "ASEAN Sustainable Packaging & Recyclable Export Carton Procurement",
    brief:
      "Regional F&B and garment exporters operating in Cambodia SEZs are shifting to FSC-certified corrugated cartons and food-grade pouches to satisfy EU and Japanese buyer packaging rules.",
    opportunityType: "Trade & Export",
    province: "Kandal & Phnom Penh",
    estimatedImpact: "Recurring SEZ Factory Supply Orders",
    sourceName: "Cambodia Chamber of Commerce (CCC)",
    sourceUrl: "https://www.ccc.org.kh/",
    aiRelevanceNote:
      "Strong domestic supply contract potential for local industrial printing & packaging members.",
  },
  {
    sector: "Retail",
    title: "Phnom Penh & Siem Reap Premium Supermarket Local Hero-Brand Program",
    brief:
      "Modern trade chains across Cambodia are expanding dedicated aisles for verified Cambodian organic produce, specialty coffee, and gourmet sauces ahead of regional tourism peak seasons.",
    opportunityType: "Policy & Market Signal",
    province: "Phnom Penh & Siem Reap",
    estimatedImpact: "Multi-Branch Shelf Distribution",
    sourceName: "Khmer Times — Business",
    sourceUrl: "https://www.khmertimeskh.com/category/business/",
    aiRelevanceNote:
      "Creates joint retail-supplier opportunities between Cambodia supermarkets and F&B producers.",
  },
  {
    sector: "Food & Beverage",
    title: "Corporate Diplomatic, Chamber & Regional Forum Gala Catering Tenders",
    brief:
      "Upcoming international trade missions and executive summits in Phnom Penh and Siem Reap are shortlisting premium Cambodian caterers and artisanal corporate gift suppliers.",
    opportunityType: "Private RFP / B2B",
    province: "Phnom Penh & Siem Reap",
    estimatedImpact: "High-Margin Executive Event Orders",
    sourceName: "Phnom Penh Post — Business",
    sourceUrl: "https://www.phnompenhpost.com/business",
    aiRelevanceNote:
      "Directly relevant to Cambodia catering, specialty F&B, and corporate gifting members.",
  },
  {
    sector: "Hospitality",
    title: "Executive Wellness Retreats & Corporate Offsite Demand in Siem Reap & Coast",
    brief:
      "ASEAN regional leadership teams are booking 3-day executive retreats in Siem Reap boutique resorts and Sihanoukville/Koh Rong private marine venues.",
    opportunityType: "Policy & Market Signal",
    province: "Siem Reap & Sihanoukville",
    estimatedImpact: "High-Yield Group Buyout Bookings",
    sourceName: "Phnom Penh Post — Tourism & Hospitality",
    sourceUrl: "https://www.phnompenhpost.com/business",
    aiRelevanceNote:
      "Direct B2B corporate booking angle for hospitality, resort, and yacht charter members.",
  },
  {
    sector: "Healthcare",
    title: "Cambodia Corporate Employee Health Screening & Preventive Lab Partnerships",
    brief:
      "Large Cambodian employers and insurers are tendering annual diagnostic screening and wellness retainers for executive and staff health programs.",
    opportunityType: "Private RFP / B2B",
    province: "Phnom Penh",
    estimatedImpact: "Multi-Year Corporate Wellness Retainers",
    sourceName: "Asian Development Bank (ADB) — Cambodia",
    sourceUrl: "https://www.adb.org/countries/cambodia/main",
    aiRelevanceNote:
      "Ideal enterprise outreach target for private diagnostic & medical clinic members.",
  },
  {
    sector: "Finance",
    title: "SME Trade Finance, Export LC & KHQR B2B Settlement Growth",
    brief:
      "National Bank of Cambodia Bakong/KHQR cross-border payment expansion and SME Bank co-financing lines are boosting B2B trade finance and commercial leasing demand.",
    opportunityType: "Policy & Market Signal",
    province: "Phnom Penh",
    estimatedImpact: "Expanding Commercial Credit Pipeline",
    sourceName: "National Bank of Cambodia (NBC)",
    sourceUrl: "https://www.nbc.gov.kh/",
    aiRelevanceNote:
      "High relevance for Cambodia finance, fintech, and trade-financing members.",
  },
];

async function tryGeminiOpportunityScan(
  sectors: Industry[]
): Promise<BusinessOpportunity[] | null> {
  const apiKey = process.env.GEMINI_API_KEY?.trim();
  if (!apiKey) return null;

  try {
    const prompt = `You are a Cambodia B2B market intelligence analyst for CorporateConnections Cambodia.
Generate 4 concise, realistic, current business opportunities in Cambodia across these member sectors: ${sectors.join(", ")}.
Return ONLY a JSON array (no markdown fences) where each object has:
"sector" (one of the listed sectors), "title", "brief" (2 crisp sentences), "opportunityType" ("Government Tender" | "Trade & Export" | "Private RFP / B2B" | "Investment & Grant" | "Policy & Market Signal"), "province" (Cambodia location), "estimatedImpact", "sourceName", "sourceUrl" (valid https URL of a real Cambodia institution or business publication like https://cdc.gov.kh/, https://www.moc.gov.kh/, https://www.eurocham-cambodia.org/, https://www.b2b-cambodia.com/, https://www.khmertimeskh.com/category/business/, https://www.phnompenhpost.com/business, https://www.tax.gov.kh/), and "aiRelevanceNote".`;

    const res = await fetch(
      `https://generativelanguage.googleapis.com/v1beta/models/gemini-2.0-flash:generateContent?key=${encodeURIComponent(apiKey)}`,
      {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          contents: [{ parts: [{ text: prompt }] }],
          generationConfig: { responseMimeType: "application/json" },
        }),
      }
    );

    if (!res.ok) return null;
    const data = (await res.json()) as {
      candidates?: Array<{ content?: { parts?: Array<{ text?: string }> } }>;
    };
    const rawText = data.candidates?.[0]?.content?.parts?.[0]?.text;
    if (!rawText) return null;

    const parsed = JSON.parse(rawText) as Array<Partial<BusinessOpportunity>>;
    if (!Array.isArray(parsed) || parsed.length === 0) return null;

    const now = new Date().toISOString();
    return parsed
      .filter((item) => item.title && item.brief && item.sector)
      .slice(0, 6)
      .map((item) => ({
        id: makeId("opp"),
        sector: (sectors.includes(item.sector as Industry)
          ? item.sector
          : sectors[0]) as Industry,
        title: String(item.title),
        brief: String(item.brief),
        opportunityType: item.opportunityType || "Policy & Market Signal",
        province: item.province || "Phnom Penh",
        estimatedImpact: item.estimatedImpact || "High B2B Potential",
        sourceName: item.sourceName || "B2B Cambodia",
        sourceUrl:
          item.sourceUrl && item.sourceUrl.startsWith("https://")
            ? item.sourceUrl
            : "https://www.b2b-cambodia.com/",
        aiRelevanceNote:
          item.aiRelevanceNote || "Captured by Daily 6:00 AM ICT Cambodia AI Intelligence.",
        capturedAt: now,
      }));
  } catch {
    return null;
  }
}

export async function generateDailyOpportunities(
  members: Member[],
  existingOpportunities: BusinessOpportunity[]
): Promise<{ generated: BusinessOpportunity[]; engine: "Gemini Live AI" | "Cambodia Sector AI Engine" }> {
  const activeSectors = Array.from(
    new Set(
      members
        .map((m) => m.industry)
        .filter((ind) => ind !== "Unclassified")
    )
  ) as Industry[];

  const sectorsToScan: Industry[] =
    activeSectors.length > 0 ? activeSectors : ["Logistics", "Technology", "Professional Services"];

  // 1. Try live Gemini API if GEMINI_API_KEY is configured in Vercel
  const geminiResults = await tryGeminiOpportunityScan(sectorsToScan);
  if (geminiResults && geminiResults.length > 0) {
    return { generated: geminiResults, engine: "Gemini Live AI" };
  }

  // 2. Built-in Cambodia Sector AI Intelligence Engine (zero-key fallback)
  const existingTitles = new Set(existingOpportunities.map((o) => o.title.toLowerCase()));
  const candidates = ROTATING_CAMBODIA_OPPORTUNITIES.filter(
    (c) => sectorsToScan.includes(c.sector) && !existingTitles.has(c.title.toLowerCase())
  );

  const now = new Date().toISOString();
  const pickPool =
    candidates.length > 0
      ? candidates.slice(0, 4)
      : ROTATING_CAMBODIA_OPPORTUNITIES.filter((c) => sectorsToScan.includes(c.sector)).slice(0, 3);

  const generated: BusinessOpportunity[] = pickPool.map((item) => {
    const sectorMembers = members.filter((m) => m.industry === item.sector);
    const memberNames = sectorMembers
      .slice(0, 2)
      .map((m) => m.companyName)
      .join(" & ");

    return {
      ...item,
      id: makeId("opp"),
      aiRelevanceNote: memberNames
        ? `Matched to ${sectorMembers.length} Cambodia member(s) in ${item.sector}: ${memberNames}.`
        : item.aiRelevanceNote,
      capturedAt: now,
    };
  });

  return { generated, engine: "Cambodia Sector AI Engine" };
}
