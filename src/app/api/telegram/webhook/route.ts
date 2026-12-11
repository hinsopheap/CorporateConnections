import { NextRequest, NextResponse } from "next/server";
import { runAdminAgent, runMemberAgent } from "@/lib/ai-agents";
import { createAndDispatchTelegramAlert } from "@/lib/alerts";
import { makeId, readStore, updateStore } from "@/lib/store";
import { getTelegramConfig, sendTelegramMessage } from "@/lib/telegram";
import { WebhookEventLog } from "@/lib/types";

interface TelegramUpdate {
  update_id?: number;
  message?: {
    message_id?: number;
    text?: string;
    chat?: {
      id: number | string;
      type?: string;
      title?: string;
    };
    from?: {
      id?: number | string;
      username?: string;
      first_name?: string;
      last_name?: string;
    };
  };
}

export async function GET() {
  const config = getTelegramConfig();
  const state = readStore();
  return NextResponse.json({
    status: "ready",
    botUsername: config.botUsername,
    liveTelegramApiEnabled: config.isLiveConfigured,
    policy: "ONLY Active Members may query Suppliers/Customers, view Matches, or create Posters via Telegram Webhook.",
    commands: ["/start", "/suppliers <query>", "/customers <query>", "/matches", "/poster <topic>"],
    recentEventsCount: state.webhookLogs.length,
  });
}

export async function POST(req: NextRequest) {
  try {
    const config = getTelegramConfig();
    const headerSecret = req.headers.get("x-telegram-bot-api-secret-token");
    const isSimulated = req.headers.get("x-cc-simulate") === "true";

    // Enforce secret token when live Telegram calls the webhook (if configured)
    if (!isSimulated && config.isLiveConfigured && config.webhookSecret) {
      if (headerSecret !== config.webhookSecret) {
        return NextResponse.json({ error: "Invalid Telegram webhook secret." }, { status: 401 });
      }
    }

    const update = (await req.json()) as TelegramUpdate;
    const msg = update.message;
    if (!msg || !msg.text) {
      return NextResponse.json({ ok: true, ignored: true });
    }

    const rawUsername = msg.from?.username?.trim() || "";
    const normalizedHandle = rawUsername
      ? rawUsername.startsWith("@")
        ? rawUsername.toLowerCase()
        : `@${rawUsername.toLowerCase()}`
      : "";
    const chatId = String(msg.chat?.id ?? msg.from?.id ?? "unknown");
    const incomingText = msg.text.trim();

    // Utility command /app or /miniapp opens the Telegram Mini App directly inside Telegram
    if (/^\/(app|miniapp|start)\b/i.test(incomingText)) {
      const miniAppButton = {
        inline_keyboard: [
          [
            {
              text: "🚀 Open CC Cambodia Mini App",
              web_app: { url: config.miniAppUrl },
            },
          ],
        ],
      };

      if (/^\/(app|miniapp)\b/i.test(incomingText)) {
        const replyText = `🇰🇭 CorporateConnections® Cambodia Mini App\n\nTap the button below to open Find Suppliers & Customers, Daily 6:00 AM Business Opportunities, Chapter Events, and AI Poster Studio directly inside Telegram — auto-signed in with your Telegram account!`;
        if (!isSimulated) {
          await sendTelegramMessage(chatId, replyText, { replyMarkup: miniAppButton });
        }
        return NextResponse.json({
          ok: true,
          accessGranted: true,
          replyText,
          miniAppUrl: config.miniAppUrl,
        });
      }
    }

    // Utility command /myid so Admins & Members can easily read their numeric chat_id for private Telegram groups
    if (incomingText.toLowerCase().startsWith("/myid")) {
      const idReply = `🆔 Telegram Chat Info\n• Chat ID: ${chatId}\n• Chat Type: ${msg.chat?.type || "private"}\n• Username: ${normalizedHandle || "(none)"}\n\nPaste this Chat ID into Vercel Environment Variables (TELEGRAM_MEMBER_GROUP_CHAT_ID or TELEGRAM_ADMIN_GROUP_CHAT_ID) to receive live alerts here.`;
      if (!isSimulated) {
        await sendTelegramMessage(chatId, idReply);
      }
      return NextResponse.json({ ok: true, accessGranted: true, replyText: idReply });
    }

    const state = readStore();
    const now = new Date().toISOString();

    // Single-bot convenience: if one of the 3 Administrators sends an Admin slash command (/leads, /draft, /alert, /status), run Admin Agent directly!
    const matchedAdmin = state.administrators.find(
      (a) => a.active && normalizedHandle && a.telegramHandle.toLowerCase() === normalizedHandle
    );
    const isAdminCommand = /^\/(leads|draft|alert|status)\b/i.test(incomingText);
    if (matchedAdmin && isAdminCommand) {
      if (incomingText.toLowerCase().startsWith("/alert")) {
        const alertBody =
          incomingText.replace(/^\/alert\s*/i, "").trim() ||
          `Admin alert triggered by ${matchedAdmin.name}`;
        await createAndDispatchTelegramAlert({
          audience: "admin",
          alertType: "admin_manual_alert",
          title: `Admin Alert from ${matchedAdmin.name}`,
          message: `🚨 ${alertBody}`,
          telegramChannel: "@cc_cambodia_admins",
        });
        const replyText = `✅ Admin Alert pushed to Dashboard & Admin Telegram Channel:\n"${alertBody}"`;
        if (!isSimulated) await sendTelegramMessage(chatId, replyText);
        return NextResponse.json({ ok: true, accessGranted: true, replyText });
      }

      const normalizedPrompt = incomingText
        .replace(/^\/leads\b/i, "Search LinkedIn, Facebook, and online communities leads")
        .replace(/^\/draft\b/i, "Draft a Telegram message for")
        .replace(/^\/status\b/i, "Show live network health report");

      const adminRes = runAdminAgent(matchedAdmin, normalizedPrompt, state);
      const replyText = adminRes.reply.replace(/\*\*/g, "");
      if (!isSimulated) await sendTelegramMessage(chatId, replyText);
      return NextResponse.json({ ok: true, accessGranted: true, replyText, adminRes });
    }

    const member = state.members.find(
      (m) =>
        (normalizedHandle && m.telegramHandle.toLowerCase() === normalizedHandle) ||
        (m.telegramChatId && m.telegramChatId === chatId)
    );

    // Gate 1: Unregistered or Non-Active Member -> Block Supplier/Customer search & Poster tools
    if (!member || member.category !== "Active Member") {
      const denyText = !member
        ? `🔒 Access Restricted — Your Telegram account (${normalizedHandle || chatId}) is not registered as an Active Member of CorporateConnections Cambodia. Please contact our Chapter Directors to apply.`
        : `🔒 Access Restricted — Hi ${member.contactPerson}, the CC Cambodia AI Supplier/Customer Bot is exclusive to Active Members. Your current category is "${member.category}". Contact your Chapter Director to activate full membership.`;

      const delivery = isSimulated
        ? { ok: true, mode: "Telegram Simulation" as const, detail: "Simulated webhook reply" }
        : await sendTelegramMessage(chatId, denyText);

      const event: WebhookEventLog = {
        id: makeId("wh"),
        receivedAt: now,
        telegramUsername: normalizedHandle || `chat:${chatId}`,
        telegramChatId: chatId,
        incomingText,
        matchedMemberName: member?.contactPerson,
        matchedCategory: member?.category ?? "Unregistered",
        accessGranted: false,
        intent: "access_denied",
        replyPreview: denyText,
        deliveryMode:
          delivery.mode === "Live Telegram API" ? "Live Telegram API" : "Webhook Simulation",
      };

      updateStore((s) => {
        s.webhookLogs.unshift(event);
      });

      await createAndDispatchTelegramAlert({
        audience: "admin",
        alertType: "bot_access_blocked",
        title: `Bot Access Blocked: ${normalizedHandle || chatId}`,
        message: `🔒 Telegram Bot Alert: ${member ? `${member.contactPerson} (${member.category})` : `Unregistered user ${normalizedHandle || chatId}`} tried messaging "${incomingText.slice(0, 80)}" to @CCCambodiaAIBot.`,
        telegramChannel: "@cc_cambodia_admins",
        relatedMemberId: member?.id,
        relatedMemberName: member?.contactPerson,
        relatedCompany: member?.companyName,
        relatedCategory: member?.category,
      });

      return NextResponse.json({
        ok: true,
        accessGranted: false,
        replyText: denyText,
        event,
      });
    }

    // Gate 2: Active Member verified! Run Member AI Agent
    const agentResult = runMemberAgent(member, incomingText, state);

    // Format plain/HTML-friendly Telegram reply
    let replyText = agentResult.reply.replace(/\*\*/g, "");
    if (agentResult.poster) {
      replyText += `\n\n🎨 Poster Created: "${agentResult.poster.headline}"\nShare Tag: ${agentResult.poster.ctaText}\nOpen CC Cambodia Hub → Poster Studio to download PNG or forward to your Telegram groups.`;
    }

    const miniAppMarkup = {
      inline_keyboard: [
        [
          {
            text: "🚀 Open CC Cambodia Mini App",
            web_app: { url: config.miniAppUrl },
          },
        ],
      ],
    };

    const delivery = isSimulated
      ? { ok: true, mode: "Telegram Simulation" as const, detail: "Simulated webhook reply" }
      : await sendTelegramMessage(chatId, replyText, { replyMarkup: miniAppMarkup });

    const event: WebhookEventLog = {
      id: makeId("wh"),
      receivedAt: now,
      telegramUsername: member.telegramHandle,
      telegramChatId: chatId,
      incomingText,
      matchedMemberName: member.contactPerson,
      matchedCategory: member.category,
      accessGranted: true,
      intent: agentResult.intent,
      replyPreview: replyText.slice(0, 260),
      deliveryMode:
        delivery.mode === "Live Telegram API" ? "Live Telegram API" : "Webhook Simulation",
    };

    updateStore((s) => {
      s.webhookLogs.unshift(event);
      if (agentResult.poster) {
        s.posters.unshift(agentResult.poster);
      }
      const target = s.members.find((m) => m.id === member.id);
      if (target) {
        target.telegramChatId = chatId;
        target.lastActiveAt = now;
      }
    });

    return NextResponse.json({
      ok: true,
      accessGranted: true,
      replyText,
      agentResult,
      event,
    });
  } catch {
    return NextResponse.json({ error: "Invalid Telegram webhook payload." }, { status: 400 });
  }
}
