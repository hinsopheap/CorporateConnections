import { NextRequest, NextResponse } from "next/server";
import { runAdminAgent } from "@/lib/ai-agents";
import { createAndDispatchTelegramAlert } from "@/lib/alerts";
import { makeId, readStore, updateStore } from "@/lib/store";
import { sendTelegramMessage } from "@/lib/telegram";

interface TelegramAdminUpdate {
  update_id?: number;
  message?: {
    text?: string;
    chat?: { id: number | string };
    from?: { id?: number | string; username?: string };
  };
}

export async function GET() {
  return NextResponse.json({
    status: "ready",
    botUsername: "@CCCambodiaAdminBot",
    policy: "Strictly restricted to the 3 authorized CorporateConnections Cambodia Administrators.",
    commands: ["/leads <query>", "/draft <recipient/group>", "/matches", "/status", "/alert <message>"],
  });
}

export async function POST(req: NextRequest) {
  try {
    const isSimulated = req.headers.get("x-cc-simulate") === "true";
    const update = (await req.json()) as TelegramAdminUpdate;
    const msg = update.message;
    if (!msg?.text) {
      return NextResponse.json({ ok: true, ignored: true });
    }

    const rawUsername = msg.from?.username?.trim() || "";
    const normalizedHandle = rawUsername
      ? rawUsername.startsWith("@")
        ? rawUsername.toLowerCase()
        : `@${rawUsername.toLowerCase()}`
      : "";
    const chatId = String(msg.chat?.id ?? msg.from?.id ?? "admin-chat");
    const text = msg.text.trim();

    const state = readStore();
    const admin = state.administrators.find(
      (a) => a.active && a.telegramHandle.toLowerCase() === normalizedHandle
    );

    if (!admin) {
      const denyText = `🔒 Unauthorized — @CCCambodiaAdminBot is strictly restricted to the 3 authorized CorporateConnections Cambodia Administrators (${state.administrators.map((a) => a.telegramHandle).join(", ")}).`;
      if (!isSimulated) {
        await sendTelegramMessage(chatId, denyText);
      }
      return NextResponse.json(
        { ok: false, accessGranted: false, replyText: denyText },
        { status: 403 }
      );
    }

    // Handle /alert <message> command to broadcast an Admin Dashboard + Telegram Alert
    if (text.toLowerCase().startsWith("/alert")) {
      const alertBody =
        text.replace(/^\/alert\s*/i, "").trim() ||
        `Dashboard alert triggered via Telegram by ${admin.name}.`;
      const alert = await createAndDispatchTelegramAlert({
        audience: "admin",
        alertType: "admin_manual_alert",
        title: `Admin Alert from ${admin.name}`,
        message: `🚨 ${alertBody}`,
        telegramChannel: "@cc_cambodia_admins",
      });
      return NextResponse.json({
        ok: true,
        accessGranted: true,
        admin,
        replyText: `✅ Admin Alert dispatched to @cc_cambodia_admins and pinned to the Admin Dashboard:\n\n"${alertBody}"`,
        alert,
      });
    }

    // Normalize slash commands to natural prompts for runAdminAgent
    const normalizedPrompt = text
      .replace(/^\/leads\b/i, "Search LinkedIn, Facebook, and online communities leads")
      .replace(/^\/draft\b/i, "Draft a Telegram message for")
      .replace(/^\/matches\b/i, "Match customers and suppliers across all members")
      .replace(/^\/status\b/i, "Show live network health report");

    const agentResult = runAdminAgent(admin, normalizedPrompt, state);

    updateStore((s) => {
      s.adminAuditLog.unshift({
        id: makeId("aud"),
        adminId: admin.id,
        adminName: admin.name,
        action: `Telegram Admin Bot (${agentResult.intent.replace(/_/g, " ")})`,
        detail: `Via @CCCambodiaAdminBot (${admin.telegramHandle}): "${text.slice(0, 110)}"`,
        createdAt: new Date().toISOString(),
      });
    });

    const plainReply = agentResult.reply.replace(/\*\*/g, "");
    if (!isSimulated) {
      await sendTelegramMessage(chatId, plainReply, { useAdminBot: true });
    }

    return NextResponse.json({
      ok: true,
      accessGranted: true,
      admin,
      replyText: plainReply,
      agentResult,
    });
  } catch {
    return NextResponse.json({ error: "Invalid Admin Telegram webhook payload." }, { status: 400 });
  }
}
