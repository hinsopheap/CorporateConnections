import { NextRequest, NextResponse } from "next/server";
import { createAndDispatchTelegramAlert } from "@/lib/alerts";
import { generateDailyOpportunities } from "@/lib/opportunities-ai";
import { makeId, readStore, updateStore } from "@/lib/store";
import { sendTelegramMessage } from "@/lib/telegram";

async function runDailyOpportunityUpdate(triggeredBy: string) {
  const state = readStore();
  const { generated, engine } = await generateDailyOpportunities(
    state.members,
    state.opportunities || []
  );

  const now = new Date().toISOString();

  updateStore((s) => {
    if (!Array.isArray(s.opportunities)) s.opportunities = [];
    // Prepend fresh daily briefs & keep latest 24
    const existingIds = new Set(s.opportunities.map((o) => o.title.toLowerCase()));
    const uniqueNew = generated.filter((g) => !existingIds.has(g.title.toLowerCase()));
    if (uniqueNew.length > 0) {
      s.opportunities = [...uniqueNew, ...s.opportunities].slice(0, 24);
    } else {
      // Refresh capturedAt timestamps on top items so the 6 AM scan reflects today's check
      for (const item of s.opportunities.slice(0, 4)) {
        item.capturedAt = now;
      }
    }
    s.lastOpportunityScanAt = now;
  });

  const updatedState = readStore();
  const allOpps = updatedState.opportunities || [];
  const subs = Object.values(updatedState.opportunitySubscriptions || {}).filter(
    (sub) => sub.enabled
  );

  let notifiedMembersCount = 0;

  for (const sub of subs) {
    const member = updatedState.members.find((m) => m.id === sub.memberId);
    if (!member) continue;

    const matchedOpps = allOpps
      .filter((o) => sub.sectors.includes(o.sector))
      .slice(0, 3);
    if (matchedOpps.length === 0) continue;

    const lines = matchedOpps
      .map(
        (o, idx) =>
          `${idx + 1}. [${o.sector}] ${o.title}\n   ${o.brief}\n   🔗 Source (${o.sourceName}): ${o.sourceUrl}`
      )
      .join("\n\n");

    const digestMsg = `🌅 6:00 AM Cambodia Business Opportunities Digest for ${member.contactPerson} (${member.companyName})\n\n${lines}\n\nOpen CC Cambodia Hub → Business Opportunities to explore all sectors or manage your 6:00 AM alert preferences.`;

    if (sub.channel === "Telegram & Dashboard") {
      const target = member.telegramChatId || member.telegramHandle;
      const delivery = await sendTelegramMessage(target, digestMsg);
      updateStore((s) => {
        s.outreachLogs.unshift({
          id: makeId("out"),
          channelType: "Individual",
          recipientLabel: `6 AM Digest → ${member.contactPerson} (${member.companyName})`,
          recipientHandleOrId: member.telegramHandle,
          message: digestMsg,
          sentBy: `AI Opportunities Tracker (${engine})`,
          sentByRole: "Automation",
          mode: delivery.mode,
          status: delivery.ok ? "Delivered" : "Failed",
          createdAt: now,
        });
      });
    }
    notifiedMembersCount++;
  }

  // Push summary alert to Member Group & Admin Dashboard
  const topHeadline = generated[0] || allOpps[0];
  if (topHeadline) {
    await createAndDispatchTelegramAlert({
      audience: "member",
      alertType: "daily_opportunities_digest",
      title: `🌅 Daily 6:00 AM Cambodia Opportunities Updated (${generated.length} Briefs)`,
      message: `AI refreshed Cambodia business opportunities across member sectors via ${engine}. Featured [${topHeadline.sector}]: ${topHeadline.title} (${topHeadline.sourceName}: ${topHeadline.sourceUrl}).`,
      telegramChannel: "@cc_phnompenh_active",
    });
  }

  await createAndDispatchTelegramAlert({
    audience: "admin",
    alertType: "daily_opportunities_digest",
    title: `Daily 6:00 AM Opportunities Scan Complete`,
    message: `🤖 ${triggeredBy} completed via ${engine}: ${generated.length} sector brief(s) refreshed, ${notifiedMembersCount} opted-in member(s) notified.`,
    telegramChannel: "@cc_cambodia_admins",
  });

  return {
    ok: true,
    engine,
    refreshedCount: generated.length,
    notifiedMembersCount,
    lastOpportunityScanAt: now,
  };
}

// Automated Daily 6:00 AM ICT (23:00 UTC) Vercel Cron endpoint
export async function GET(req: NextRequest) {
  const cronSecret = process.env.CRON_SECRET?.trim();
  const authHeader = req.headers.get("authorization");
  if (cronSecret && process.env.VERCEL && authHeader !== `Bearer ${cronSecret}`) {
    return NextResponse.json({ error: "Unauthorized cron invocation." }, { status: 401 });
  }

  const result = await runDailyOpportunityUpdate("Vercel Daily 6:00 AM ICT Cron");
  return NextResponse.json(result);
}

// Manual trigger from Dashboard ("Run 6:00 AM AI Scan Now")
export async function POST(req: NextRequest) {
  try {
    const body = (await req.json().catch(() => ({}))) as { triggeredBy?: string };
    const result = await runDailyOpportunityUpdate(
      body.triggeredBy || "Manual 6:00 AM AI Refresh"
    );
    return NextResponse.json(result);
  } catch {
    return NextResponse.json(
      { error: "Failed to run daily opportunities scan." },
      { status: 400 }
    );
  }
}
