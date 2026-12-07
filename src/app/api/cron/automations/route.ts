import { NextRequest, NextResponse } from "next/server";
import { createAndDispatchTelegramAlert } from "@/lib/alerts";
import { computeSupplierCustomerMatches } from "@/lib/matching";
import { makeId, readStore, updateStore } from "@/lib/store";
import { sendTelegramMessage } from "@/lib/telegram";

async function executeAutomations(triggeredBy: string, specificRuleId?: string) {
  const state = readStore();
  const enabledRules = state.automations.filter((r) =>
    specificRuleId ? r.id === specificRuleId : r.enabled
  );

  const topMatches = computeSupplierCustomerMatches(state.members, {
    onlyActive: true,
    limit: 3,
  });

  const executed: Array<{ ruleId: string; ruleName: string; mode: string; target: string }> = [];
  const now = new Date().toISOString();

  for (const rule of enabledRules) {
    const targetHandle =
      rule.channelType === "Channel"
        ? "@cccambodia_official"
        : rule.targetCategory === "Prospective Member"
          ? "@cc_cambodia_prospective"
          : "@cc_phnompenh_active";

    let message = rule.template;
    if (rule.id === "auto-02" && topMatches.length > 0) {
      const matchLines = topMatches
        .map(
          (m, i) =>
            `${i + 1}. ${m.supplierCompany} → ${m.customerCompany} (${m.score}%): ${m.matchedOfferings[0]}`
        )
        .join("\n");
      message = `📊 Weekly Cambodia Customer–Supplier Match Digest\n\nTop AI matches across our Active Members this week:\n${matchLines}\n\nMessage @CCCambodiaAIBot with /matches to request a warm Telegram intro!`;
    }

    const delivery = await sendTelegramMessage(targetHandle, message);

    updateStore((s) => {
      const r = s.automations.find((x) => x.id === rule.id);
      if (r) r.lastRunAt = now;
      s.outreachLogs.unshift({
        id: makeId("out"),
        channelType: rule.channelType,
        recipientLabel: `${rule.name} (${targetHandle})`,
        recipientHandleOrId: targetHandle,
        message,
        sentBy: triggeredBy,
        sentByRole: "Automation",
        mode: delivery.mode,
        status: delivery.ok ? "Delivered" : "Failed",
        createdAt: now,
      });
    });

    executed.push({
      ruleId: rule.id,
      ruleName: rule.name,
      mode: delivery.mode,
      target: targetHandle,
    });
  }

  if (executed.length > 0) {
    await createAndDispatchTelegramAlert({
      audience: "admin",
      alertType: "admin_manual_alert",
      title: `Scheduled Automations Executed (${executed.length})`,
      message: `⚡ ${triggeredBy} executed ${executed.length} Telegram automation rule(s): ${executed
        .map((e) => e.ruleName)
        .join(", ")}.`,
      telegramChannel: "@cc_cambodia_admins",
    });
  }

  return executed;
}

// GET handler for Vercel Cron (vercel.json -> Mondays 08:30 ICT)
export async function GET(req: NextRequest) {
  const cronSecret = process.env.CRON_SECRET?.trim();
  const authHeader = req.headers.get("authorization");
  if (cronSecret && process.env.VERCEL && authHeader !== `Bearer ${cronSecret}`) {
    return NextResponse.json({ error: "Unauthorized cron invocation." }, { status: 401 });
  }

  const executed = await executeAutomations("Vercel Cron Scheduler");
  return NextResponse.json({ ok: true, executedCount: executed.length, executed });
}

// POST handler for Admin manual "Run Now" trigger
export async function POST(req: NextRequest) {
  try {
    const body = (await req.json()) as { adminId?: string; ruleId?: string };
    const state = readStore();
    const admin = state.administrators.find((a) => a.id === body.adminId && a.active);
    if (!admin) {
      return NextResponse.json(
        { error: "Only the 3 authorized Administrators can trigger automations manually." },
        { status: 403 }
      );
    }

    const executed = await executeAutomations(`Admin Cron Trigger (${admin.name})`, body.ruleId);
    return NextResponse.json({ ok: true, executedCount: executed.length, executed });
  } catch {
    return NextResponse.json({ error: "Failed to run automation." }, { status: 400 });
  }
}
