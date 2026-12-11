import { NextRequest, NextResponse } from "next/server";
import { createAndDispatchTelegramAlert } from "@/lib/alerts";
import { makeId, readStore, updateStore } from "@/lib/store";
import { BusinessOpportunity, Industry, OpportunityType } from "@/lib/types";

export async function GET(req: NextRequest) {
  const state = readStore();
  const { searchParams } = new URL(req.url);
  const memberId = searchParams.get("memberId") || "";
  const sector = searchParams.get("sector") || "All";

  const memberSectors = Array.from(
    new Set(
      state.members
        .map((m) => m.industry)
        .filter((i) => i !== "Unclassified")
    )
  ).sort();

  const opportunities = (state.opportunities || []).filter((o) =>
    sector === "All" ? true : o.sector === sector
  );

  return NextResponse.json({
    opportunities,
    lastOpportunityScanAt: state.lastOpportunityScanAt,
    memberSectors,
    subscription: memberId ? state.opportunitySubscriptions?.[memberId] || null : null,
    totalSubscribers: Object.values(state.opportunitySubscriptions || {}).filter(
      (s) => s.enabled
    ).length,
  });
}

// Member opts in / opts out of Daily 6:00 AM ICT Business Opportunity Alerts
export async function PATCH(req: NextRequest) {
  try {
    const body = (await req.json()) as {
      memberId?: string;
      enabled?: boolean;
      sectors?: Industry[];
      channel?: "Telegram & Dashboard" | "Dashboard Only";
    };

    if (!body.memberId || typeof body.enabled !== "boolean") {
      return NextResponse.json(
        { error: "memberId and enabled are required." },
        { status: 400 }
      );
    }

    const state = readStore();
    const member = state.members.find((m) => m.id === body.memberId);
    if (!member) {
      return NextResponse.json({ error: "Member not found." }, { status: 404 });
    }

    const chosenSectors: Industry[] =
      Array.isArray(body.sectors) && body.sectors.length > 0
        ? body.sectors
        : member.industry !== "Unclassified"
          ? [member.industry]
          : ["Technology", "Logistics"];

    const sub = {
      memberId: member.id,
      enabled: body.enabled,
      sectors: chosenSectors,
      channel: body.channel || ("Telegram & Dashboard" as const),
      updatedAt: new Date().toISOString(),
    };

    updateStore((s) => {
      if (!s.opportunitySubscriptions) s.opportunitySubscriptions = {};
      s.opportunitySubscriptions[member.id] = sub;
    });

    return NextResponse.json({ ok: true, subscription: sub });
  } catch {
    return NextResponse.json(
      { error: "Failed to save notification preference." },
      { status: 400 }
    );
  }
}

// Admin manually publishes a curated Cambodia Business Opportunity with source URL
export async function POST(req: NextRequest) {
  try {
    const body = (await req.json()) as {
      adminId?: string;
      sector?: Industry;
      title?: string;
      brief?: string;
      opportunityType?: OpportunityType;
      province?: string;
      estimatedImpact?: string;
      deadline?: string;
      sourceName?: string;
      sourceUrl?: string;
      notifySubscribers?: boolean;
    };

    const state = readStore();
    const admin = state.administrators.find((a) => a.id === body.adminId && a.active);
    if (!admin) {
      return NextResponse.json(
        { error: "Only the 3 authorized Administrators can publish manual opportunities." },
        { status: 403 }
      );
    }

    if (!body.title?.trim() || !body.brief?.trim() || !body.sourceUrl?.trim()) {
      return NextResponse.json(
        { error: "title, brief, and sourceUrl are required." },
        { status: 400 }
      );
    }

    const sector: Industry = body.sector || "Logistics";
    const now = new Date().toISOString();
    const cleanUrl = body.sourceUrl.trim().startsWith("http")
      ? body.sourceUrl.trim()
      : `https://${body.sourceUrl.trim()}`;

    const opp: BusinessOpportunity = {
      id: makeId("opp"),
      sector,
      title: body.title.trim(),
      brief: body.brief.trim(),
      opportunityType: body.opportunityType || "Private RFP / B2B",
      province: body.province?.trim() || "Phnom Penh",
      estimatedImpact: body.estimatedImpact?.trim() || "Direct Cambodia B2B Opportunity",
      deadline: body.deadline?.trim() || undefined,
      sourceName: body.sourceName?.trim() || "Verified Cambodia Source",
      sourceUrl: cleanUrl,
      aiRelevanceNote: `Curated by ${admin.name} for Cambodia ${sector} members.`,
      capturedAt: now,
    };

    updateStore((s) => {
      if (!Array.isArray(s.opportunities)) s.opportunities = [];
      s.opportunities.unshift(opp);
      s.adminAuditLog.unshift({
        id: makeId("aud"),
        adminId: admin.id,
        adminName: admin.name,
        action: "Published Business Opportunity",
        detail: `[${opp.sector}] ${opp.title} (${opp.sourceName})`,
        createdAt: now,
      });
    });

    if (body.notifySubscribers !== false) {
      await createAndDispatchTelegramAlert({
        audience: "member",
        alertType: "daily_opportunities_digest",
        title: `New ${opp.sector} Opportunity in Cambodia`,
        message: `📈 [${opp.sector}] ${opp.title}\n\n${opp.brief}\n🔗 Source (${opp.sourceName}): ${opp.sourceUrl}`,
        telegramChannel: "@cc_phnompenh_active",
      });
    }

    return NextResponse.json({ ok: true, opportunity: opp }, { status: 201 });
  } catch {
    return NextResponse.json({ error: "Failed to publish opportunity." }, { status: 400 });
  }
}
