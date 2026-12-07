import { computeSupplierCustomerMatches, searchMembersByRole } from "./matching";
import { TELEGRAM_GROUPS } from "./seed-data";
import { makeId } from "./store";
import {
  Administrator,
  DiscoveredLead,
  Member,
  PosterSpec,
  StoreState,
  SupplierCustomerMatch,
} from "./types";

export interface MemberAgentResponse {
  reply: string;
  intent: "search_suppliers" | "search_customers" | "matches" | "create_poster" | "general";
  matchedMembers?: Array<{
    id: string;
    companyName: string;
    contactPerson: string;
    roleTitle: string;
    category: Member["category"];
    industry: Member["industry"];
    city: string;
    telegramHandle: string;
    matchedOn: string[];
    productsServices: string[];
    supplierNeeds: string[];
  }>;
  matches?: SupplierCustomerMatch[];
  poster?: PosterSpec;
}

export function buildPosterFromPrompt(member: Member, prompt: string): PosterSpec {
  const lower = prompt.toLowerCase();
  const isEvent =
    lower.includes("event") ||
    lower.includes("invite") ||
    lower.includes("breakfast") ||
    lower.includes("meeting") ||
    lower.includes("chapter") ||
    lower.includes("friend");
  const isSupplierCall =
    lower.includes("supplier") ||
    lower.includes("looking for") ||
    lower.includes("sourcing") ||
    lower.includes("partner");
  const isLaunch =
    lower.includes("product") ||
    lower.includes("launch") ||
    lower.includes("promo") ||
    lower.includes("offer") ||
    lower.includes("discount");

  let template: PosterSpec["template"] = "spotlight";
  let theme: PosterSpec["theme"] = "obsidian-gold";
  let badge = "CORPORATECONNECTIONS CAMBODIA • ACTIVE MEMBER";
  let headline = `${member.companyName}`;
  let subheadline = member.bio.slice(0, 125) + (member.bio.length > 125 ? "…" : "");
  let highlights = member.productsServices.slice(0, 3);
  let ctaText = `Message ${member.telegramHandle} on Telegram`;

  if (isEvent) {
    template = "event-invite";
    theme = "obsidian-gold";
    badge = "PERSONAL EXECUTIVE INVITATION • CC CAMBODIA";
    headline = "Join Me at CorporateConnections Cambodia";
    subheadline = `Hosted alongside ${member.companyName} (${member.chapter}) — where Cambodia's CEOs & founders build trusted collaborations.`;
    highlights = [
      "Category-exclusive C-suite peer network in Phnom Penh & Siem Reap",
      "Direct AI-powered Customer–Supplier deal matching",
      `Personal guest referral by ${member.contactPerson}`,
    ];
    ctaText = `RSVP via Telegram: ${member.telegramHandle}`;
  } else if (isSupplierCall) {
    template = "supplier-call";
    theme = "emerald-exec";
    badge = "VERIFIED BUYER • SEEKING SUPPLIERS & PARTNERS";
    headline = `Partner With ${member.companyName}`;
    subheadline = `Active CC Cambodia member actively sourcing trusted B2B suppliers in ${member.city} & nationwide.`;
    highlights =
      member.supplierNeeds.length > 0
        ? member.supplierNeeds.slice(0, 3)
        : member.partnershipInterests.slice(0, 3);
    ctaText = `Send Proposal on Telegram ${member.telegramHandle}`;
  } else if (isLaunch) {
    template = "product-launch";
    theme = "royal-indigo";
    badge = "FEATURED MEMBER OFFERING • CC CAMBODIA";
    headline = member.productsServices[0] || `Work With ${member.companyName}`;
    subheadline = `Special partner priority for CorporateConnections Cambodia members, friends & business groups.`;
    highlights = member.productsServices.slice(0, 3);
    ctaText = `Inquire on Telegram ${member.telegramHandle}`;
  }

  // Extract custom quoted headline if user specified one like "Summer Logistics Expo"
  const quoted = prompt.match(/["“]([^"”]{4,70})["”]/);
  if (quoted && quoted[1]) {
    headline = quoted[1];
  }

  return {
    id: makeId("pst"),
    template,
    theme,
    badge,
    headline,
    subheadline,
    highlights: highlights.length > 0 ? highlights : ["Trusted CC Cambodia Active Member"],
    ctaText,
    companyName: member.companyName,
    contactName: `${member.contactPerson} • ${member.roleTitle}`,
    telegramHandle: member.telegramHandle,
    phone: member.phone,
    chapter: member.chapter,
    createdAt: new Date().toISOString(),
  };
}

export function runMemberAgent(
  member: Member,
  prompt: string,
  state: StoreState
): MemberAgentResponse {
  const lower = prompt.toLowerCase().trim();

  // 1. Poster creation intent
  if (
    lower.startsWith("/poster") ||
    lower.includes("poster") ||
    lower.includes("flyer") ||
    lower.includes("banner") ||
    lower.includes("invite card") ||
    lower.includes("graphic")
  ) {
    const poster = buildPosterFromPrompt(member, prompt);
    return {
      reply: `I designed a share-ready executive poster for **${member.companyName}** (${poster.template.replace("-", " ")} style). You can customize the theme, download the high-resolution PNG, or forward it directly to your friends and Telegram groups below.`,
      intent: "create_poster",
      poster,
    };
  }

  // 2. Customer-Supplier matching intent
  if (
    lower.startsWith("/matches") ||
    lower.includes("match me") ||
    lower.includes("best match") ||
    lower.includes("synergy") ||
    lower.includes("recommend partner") ||
    (lower.includes("match") && (lower.includes("supplier") || lower.includes("customer") || lower.includes("partner")))
  ) {
    const matches = computeSupplierCustomerMatches(state.members, {
      focusMemberId: member.id,
      limit: 5,
    });
    if (matches.length === 0) {
      return {
        reply: `I analyzed your profile (${member.companyName}), and didn't find exact keyword overlaps yet. Try updating your "Products/Services" and "Supplier Needs" in My Profile, or ask me directly for a specific industry (e.g. "Find solar suppliers").`,
        intent: "matches",
        matches: [],
      };
    }
    const topLines = matches
      .slice(0, 3)
      .map(
        (m, i) =>
          `${i + 1}. **${m.supplierCompany}** → **${m.customerCompany}** (${m.score}% match): ${m.rationale}`
      )
      .join("\n");
    return {
      reply: `Here are the strongest Customer–Supplier matches for **${member.companyName}** in the CC Cambodia Member Database:\n\n${topLines}\n\nClick any match below to send a Telegram introduction.`,
      intent: "matches",
      matches,
    };
  }

  // 3. Supplier search intent
  const isSupplierSearch =
    lower.startsWith("/suppliers") ||
    lower.includes("supplier") ||
    lower.includes("vendor") ||
    lower.includes("who provides") ||
    lower.includes("who offers") ||
    lower.includes("who sells") ||
    lower.includes("need a ") ||
    lower.includes("looking for ");

  // 4. Customer / Buyer search intent
  const isCustomerSearch =
    lower.startsWith("/customers") ||
    lower.includes("customer") ||
    lower.includes("buyer") ||
    lower.includes("client") ||
    lower.includes("who needs") ||
    lower.includes("who wants") ||
    lower.includes("sell to");

  const cleanedQuery = prompt
    .replace(/^\/(suppliers|customers|search)\s*/i, "")
    .replace(/\b(find|search|me|for|suppliers?|customers?|buyers?|clients?|in|the|database|member|members|who|needs?|provides?|offers?|sells?|looking)\b/gi, " ")
    .replace(/\s+/g, " ")
    .trim();

  if (isSupplierSearch || isCustomerSearch) {
    const role = isSupplierSearch && isCustomerSearch ? "both" : isCustomerSearch ? "customer" : "supplier";
    const effectiveQuery =
      cleanedQuery ||
      (role === "customer"
        ? member.productsServices.join(" ")
        : member.supplierNeeds.join(" "));

    const others = state.members.filter((m) => m.id !== member.id);
    const results = searchMembersByRole(others, effectiveQuery, role).slice(0, 5);

    if (results.length === 0) {
      return {
        reply: `No direct ${role} matches found for "${effectiveQuery || prompt}". Try searching by industry or service such as **cold-chain logistics**, **solar rooftop**, **export packaging**, **ERP software**, **Kampot pepper**, or **legal advisory**.`,
        intent: role === "customer" ? "search_customers" : "search_suppliers",
        matchedMembers: [],
      };
    }

    const summary = results
      .map(
        (r, idx) =>
          `${idx + 1}. **${r.member.companyName}** (${r.member.contactPerson}, ${r.member.telegramHandle}) — *${r.member.category}* • ${r.matchedOn[0] || r.member.industry}`
      )
      .join("\n");

    return {
      reply: `Found **${results.length} ${role === "customer" ? "potential customer(s)" : "verified supplier(s)"}** matching "${effectiveQuery || "your business profile"}":\n\n${summary}`,
      intent: role === "customer" ? "search_customers" : "search_suppliers",
      matchedMembers: results.map((r) => ({
        id: r.member.id,
        companyName: r.member.companyName,
        contactPerson: r.member.contactPerson,
        roleTitle: r.member.roleTitle,
        category: r.member.category,
        industry: r.member.industry,
        city: r.member.city,
        telegramHandle: r.member.telegramHandle,
        matchedOn: r.matchedOn,
        productsServices: r.member.productsServices,
        supplierNeeds: r.member.supplierNeeds,
      })),
    };
  }

  // Fallback general assistant with quick recommendations
  const fallbackSearch = searchMembersByRole(
    state.members.filter((m) => m.id !== member.id),
    cleanedQuery || prompt,
    "both"
  ).slice(0, 4);

  if (fallbackSearch.length > 0 && prompt.trim().length > 3 && !lower.startsWith("/start") && !lower.includes("help")) {
    return {
      reply: `I searched the CC Cambodia Member Database for "${prompt}" and found **${fallbackSearch.length} relevant partner(s)**:\n\n` +
        fallbackSearch
          .map(
            (r, i) =>
              `${i + 1}. **${r.member.companyName}** (${r.member.contactPerson}, ${r.member.telegramHandle}) — ${r.matchedOn[0] || r.member.industry}`
          )
          .join("\n") +
        `\n\nYou can also ask me to **create a poster** for your Telegram groups or **match suppliers & customers** for your company.`,
      intent: "general",
      matchedMembers: fallbackSearch.map((r) => ({
        id: r.member.id,
        companyName: r.member.companyName,
        contactPerson: r.member.contactPerson,
        roleTitle: r.member.roleTitle,
        category: r.member.category,
        industry: r.member.industry,
        city: r.member.city,
        telegramHandle: r.member.telegramHandle,
        matchedOn: r.matchedOn,
        productsServices: r.member.productsServices,
        supplierNeeds: r.member.supplierNeeds,
      })),
    };
  }

  return {
    reply: `Welcome, **${member.contactPerson}** (*Active Member*, ${member.companyName})! Your CC Cambodia AI Business Agent is active on both Web & Telegram.\n\nTry asking me:\n• **"Find suppliers for solar power or export packaging"**\n• **"Find customers who need ${member.productsServices[0] || "my products"}"**\n• **"Show my best customer–supplier matches"**\n• **"Create a promotional poster for my Telegram group"**`,
    intent: "general",
  };
}

export interface AdminAgentResponse {
  reply: string;
  intent:
    | "search_leads"
    | "draft_telegram_message"
    | "match_members"
    | "network_report"
    | "general";
  discoveredLeads?: DiscoveredLead[];
  draftMessage?: {
    channelType: "Individual" | "Group" | "Channel";
    recipientLabel: string;
    recipientHandleOrId: string;
    message: string;
  };
  matches?: SupplierCustomerMatch[];
}

export function searchDiscoveredLeads(
  leads: DiscoveredLead[],
  query: string,
  sourceFilter?: "All" | "LinkedIn" | "Facebook" | "Online Community"
): DiscoveredLead[] {
  const lower = query.toLowerCase();
  const inferredSource =
    sourceFilter && sourceFilter !== "All"
      ? sourceFilter
      : lower.includes("linkedin") && !lower.includes("facebook") && !lower.includes("communit")
        ? "LinkedIn"
        : lower.includes("facebook") && !lower.includes("linkedin") && !lower.includes("communit")
          ? "Facebook"
          : lower.includes("communit") && !lower.includes("linkedin") && !lower.includes("facebook")
            ? "Online Community"
            : "All";

  const stripped = lower
    .replace(
      /\b(search|find|get|discover|leads?|members?|from|in|on|linkedin|facebook|online|communities|community|cambodia|please|for|the|and|or|admin|agent|new)\b/g,
      " "
    )
    .replace(/\s+/g, " ")
    .trim();

  const keywords = stripped.split(" ").filter((w) => w.length >= 3);

  return leads
    .filter((l) => (inferredSource === "All" ? true : l.source === inferredSource))
    .filter((l) => {
      if (keywords.length === 0) return true;
      const haystack = `${l.fullName} ${l.companyName} ${l.roleTitle} ${l.industry} ${l.city} ${l.summary} ${l.communityName} ${l.productsServices.join(" ")}`.toLowerCase();
      return keywords.some((kw) => haystack.includes(kw));
    })
    .sort((a, b) => b.confidenceScore - a.confidenceScore);
}

export function runAdminAgent(
  admin: Administrator,
  prompt: string,
  state: StoreState
): AdminAgentResponse {
  const lower = prompt.toLowerCase().trim();

  // 1. Lead search on LinkedIn, Facebook, Online Communities
  if (
    lower.includes("lead") ||
    lower.includes("linkedin") ||
    lower.includes("facebook") ||
    lower.includes("communit") ||
    lower.includes("prospect") ||
    lower.includes("scout") ||
    lower.includes("scrape") ||
    lower.includes("recruit")
  ) {
    const leads = searchDiscoveredLeads(state.discoveredLeads, prompt);
    const availableCount = leads.filter((l) => !l.importedMemberId).length;
    return {
      reply:
        leads.length > 0
          ? `**Admin Agent (${admin.name})** scanned LinkedIn, Facebook, and Cambodia online business communities and found **${leads.length} qualified executive lead(s)** (${availableCount} ready to import).\n\nClick **"Add as Lead Member"** on any card below to insert them straight into the Member Database under **Lead Member**.`
          : `No leads matched that exact filter. Try broadening your query (e.g., *"Search LinkedIn and Facebook leads in Logistics, Manufacturing, or F&B"*).`,
      intent: "search_leads",
      discoveredLeads: leads.slice(0, 6),
    };
  }

  // 2. Customer-Supplier matching across members
  if (
    lower.includes("match") ||
    lower.includes("supplier") ||
    lower.includes("customer") ||
    lower.includes("synergy") ||
    lower.includes("introduce")
  ) {
    const matches = computeSupplierCustomerMatches(state.members, { limit: 6 });
    const top = matches[0];
    return {
      reply: `**Admin Agent (${admin.name})** analyzed all ${state.members.length} members and identified **${matches.length} high-synergy Customer–Supplier pairings**.\n\nTop opportunity: **${top?.supplierCompany}** ↔ **${top?.customerCompany}** (${top?.score}% match). You can dispatch a warm Telegram introduction to both executives in 1 click below.`,
      intent: "match_members",
      matches,
    };
  }

  // 3. Draft & send Telegram communication (group or individual)
  if (
    lower.includes("message") ||
    lower.includes("telegram") ||
    lower.includes("communicate") ||
    lower.includes("broadcast") ||
    lower.includes("announce") ||
    lower.includes("invite") ||
    lower.includes("draft") ||
    lower.includes("write") ||
    lower.includes("notify")
  ) {
    // Check if an individual member is mentioned by name or company
    const mentionedMember = state.members.find(
      (m) =>
        lower.includes(m.contactPerson.toLowerCase()) ||
        lower.includes(m.companyName.toLowerCase().split(" ")[0].toLowerCase()) ||
        lower.includes(m.telegramHandle.toLowerCase())
    );

    if (mentionedMember && !lower.includes("group") && !lower.includes("channel") && !lower.includes("all ")) {
      const drafted = `Dear ${mentionedMember.contactPerson} (${mentionedMember.companyName}),\n\nWarm greetings from ${admin.name}, ${admin.title} at CorporateConnections Cambodia.\n\n${
        mentionedMember.category === "Active Member"
          ? `We noticed strong B2B supplier–customer synergies aligned with ${mentionedMember.companyName} in our Phnom Penh network this week. Feel free to use our @CCCambodiaAIBot on Telegram anytime to search verified suppliers/customers or generate promotional posters for your business.`
          : mentionedMember.category === "Prospective Member"
            ? `Thank you for connecting with CorporateConnections Cambodia! We would be delighted to host you at our upcoming Phnom Penh Executive Breakfast so you can meet our Active Members and explore full chapter membership.`
            : `We came across your leadership at ${mentionedMember.companyName} and believe you would be an outstanding executive voice in CorporateConnections Cambodia. May we schedule a brief 10-minute introduction call this week?`
      }\n\nBest regards,\n${admin.name} (${admin.telegramHandle})`;

      return {
        reply: `I prepared a personalized **Individual Telegram message** for **${mentionedMember.contactPerson}** (*${mentionedMember.category}* — ${mentionedMember.telegramHandle}). Review, edit if needed, and click **Send via Telegram** below.`,
        intent: "draft_telegram_message",
        draftMessage: {
          channelType: "Individual",
          recipientLabel: `${mentionedMember.contactPerson} (${mentionedMember.companyName})`,
          recipientHandleOrId: mentionedMember.telegramHandle,
          message: drafted,
        },
      };
    }

    // Group or channel target
    const targetGroup = lower.includes("prospective")
      ? TELEGRAM_GROUPS[2]
      : lower.includes("deal") || lower.includes("supplier") || lower.includes("match")
        ? TELEGRAM_GROUPS[1]
        : lower.includes("channel") || lower.includes("official") || lower.includes("all")
          ? TELEGRAM_GROUPS[3]
          : TELEGRAM_GROUPS[0];

    const drafted =
      targetGroup.categoryScope === "Prospective Member"
        ? `🌟 CorporateConnections Cambodia — Executive Visitor Invitation\n\nDear Prospective Members,\n\nWe invite you to join our upcoming CC Phnom Penh Executive Roundtable to meet Cambodia's top business owners and C-suite leaders. Once activated as an Active Member, you also unlock our AI Telegram Business Bot for instant Supplier–Customer matching and promotional poster creation.\n\nReply directly to ${admin.telegramHandle} to reserve your seat.\n— ${admin.name}, ${admin.title}`
        : `🤝 CorporateConnections Cambodia — Active Member Update\n\nDear Leaders,\n\nNew Customer–Supplier opportunities have just been matched across Logistics, Agriculture, Solar Construction, Manufacturing, and Technology. Message @CCCambodiaAIBot on Telegram with /suppliers, /customers, /matches, or /poster to grow your pipeline and share branded offers with your network.\n\nWarm regards,\n${admin.name} • ${admin.title}`;

    return {
      reply: `I drafted a **${targetGroup.type} Telegram communication** targeting **${targetGroup.name}** (${targetGroup.handle}). You can send it right away or tweak the copy below.`,
      intent: "draft_telegram_message",
      draftMessage: {
        channelType: targetGroup.type,
        recipientLabel: targetGroup.name,
        recipientHandleOrId: targetGroup.handle,
        message: drafted,
      },
    };
  }

  // 4. Network health / audit summary
  const activeCount = state.members.filter((m) => m.category === "Active Member").length;
  const prospectiveCount = state.members.filter((m) => m.category === "Prospective Member").length;
  const leadCount = state.members.filter((m) => m.category === "Lead Member").length;
  const unclassifiedCount = state.members.filter((m) => m.industry === "Unclassified").length;
  const topMatches = computeSupplierCustomerMatches(state.members, { limit: 3 });

  return {
    reply: `**Admin Agent Ready** — Signed in as **${admin.name}** (${admin.roleLevel}, 1 of 3 authorized Administrators).\n\n📊 **Live Member Database Snapshot:**\n• **Active Members:** ${activeCount} (Telegram AI Bot unlocked)\n• **Prospective Members:** ${prospectiveCount}\n• **Lead Members:** ${leadCount}\n• **Needs Industry Classification:** ${unclassifiedCount}\n• **Top Customer–Supplier Matches Ready:** ${topMatches.length}+\n\nAsk me to:\n1. **"Search LinkedIn and Facebook leads in Logistics or Manufacturing"**\n2. **"Draft a Telegram group announcement for Active Members"**\n3. **"Write an individual Telegram message to Dara Pich"**\n4. **"Match customers and suppliers across our members"**`,
    intent: "network_report",
    matches: topMatches,
  };
}
