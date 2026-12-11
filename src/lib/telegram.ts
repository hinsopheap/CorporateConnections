export interface TelegramSendResult {
  ok: boolean;
  mode: "Live Telegram API" | "Telegram Simulation";
  detail: string;
}

export function getTelegramConfig() {
  const token = process.env.TELEGRAM_BOT_TOKEN?.trim() || "";
  const adminToken = process.env.TELEGRAM_ADMIN_BOT_TOKEN?.trim() || token;
  const webhookSecret = process.env.TELEGRAM_WEBHOOK_SECRET?.trim() || "cc-cambodia-secret-2026";
  const memberGroupChatId =
    process.env.TELEGRAM_MEMBER_GROUP_CHAT_ID?.trim() ||
    process.env.TELEGRAM_DEFAULT_GROUP_CHAT_ID?.trim() ||
    "";
  const adminGroupChatId = process.env.TELEGRAM_ADMIN_GROUP_CHAT_ID?.trim() || "";
  const appBaseUrl =
    process.env.NEXT_PUBLIC_APP_URL?.trim() ||
    (process.env.VERCEL_PROJECT_PRODUCTION_URL
      ? `https://${process.env.VERCEL_PROJECT_PRODUCTION_URL}`
      : "https://corporate-connections.vercel.app");

  return {
    isLiveConfigured: Boolean(token),
    hasWebhookSecret: Boolean(webhookSecret),
    webhookSecret,
    defaultGroupChatId: memberGroupChatId,
    memberGroupChatId,
    adminGroupChatId,
    hasDedicatedAdminBot: Boolean(process.env.TELEGRAM_ADMIN_BOT_TOKEN?.trim()),
    adminToken,
    miniAppUrl: `${appBaseUrl.replace(/\/$/, "")}/tg-mini-app`,
    botUsername: process.env.TELEGRAM_BOT_USERNAME?.trim() || "@CCCambodiaAIBot",
  };
}

export function resolveTelegramTarget(chatIdOrHandle: string): string {
  const cfg = getTelegramConfig();
  if (
    (chatIdOrHandle === "@cc_phnompenh_active" || chatIdOrHandle === "@cc_cambodia_deals") &&
    cfg.memberGroupChatId
  ) {
    return cfg.memberGroupChatId;
  }
  if (chatIdOrHandle === "@cc_cambodia_admins" && cfg.adminGroupChatId) {
    return cfg.adminGroupChatId;
  }
  return chatIdOrHandle;
}

export async function sendTelegramMessage(
  chatIdOrHandle: string,
  text: string,
  options?: {
    useAdminBot?: boolean;
    replyMarkup?: Record<string, unknown>;
  }
): Promise<TelegramSendResult> {
  const cfg = getTelegramConfig();
  const token = options?.useAdminBot ? cfg.adminToken : process.env.TELEGRAM_BOT_TOKEN?.trim();
  const resolvedTarget = resolveTelegramTarget(chatIdOrHandle);

  if (!token) {
    return {
      ok: true,
      mode: "Telegram Simulation",
      detail: `Simulated Telegram delivery to ${resolvedTarget} (set TELEGRAM_BOT_TOKEN in Vercel Environment Variables for live Bot API delivery).`,
    };
  }

  try {
    const payload: Record<string, unknown> = {
      chat_id: resolvedTarget,
      text,
    };
    if (options?.replyMarkup) {
      payload.reply_markup = options.replyMarkup;
    }

    const res = await fetch(`https://api.telegram.org/bot${token}/sendMessage`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(payload),
    });

    if (!res.ok) {
      const errText = await res.text();
      return {
        ok: false,
        mode: "Live Telegram API",
        detail: `Telegram API returned ${res.status}: ${errText}`,
      };
    }

    return {
      ok: true,
      mode: "Live Telegram API",
      detail: `Delivered live via Telegram Bot API to ${resolvedTarget}.`,
    };
  } catch (err) {
    return {
      ok: false,
      mode: "Live Telegram API",
      detail: err instanceof Error ? err.message : "Network error calling Telegram Bot API",
    };
  }
}

export async function sendTelegramPhoto(
  chatIdOrHandle: string,
  caption: string,
  pngDataUrl?: string
): Promise<TelegramSendResult> {
  const { isLiveConfigured } = getTelegramConfig();
  const token = process.env.TELEGRAM_BOT_TOKEN?.trim();
  const resolvedTarget = resolveTelegramTarget(chatIdOrHandle);

  if (!isLiveConfigured || !token || !pngDataUrl) {
    return {
      ok: true,
      mode: "Telegram Simulation",
      detail: `Simulated Telegram sendPhoto (PNG poster + caption) to ${resolvedTarget}.`,
    };
  }

  try {
    const base64 = pngDataUrl.replace(/^data:image\/\w+;base64,/, "");
    const buffer = Buffer.from(base64, "base64");
    const blob = new Blob([buffer], { type: "image/png" });
    const form = new FormData();
    form.append("chat_id", resolvedTarget);
    form.append("caption", caption.slice(0, 1020));
    form.append("photo", blob, "cc-cambodia-poster.png");

    const res = await fetch(`https://api.telegram.org/bot${token}/sendPhoto`, {
      method: "POST",
      body: form,
    });

    if (!res.ok) {
      const errText = await res.text();
      return {
        ok: false,
        mode: "Live Telegram API",
        detail: `Telegram sendPhoto returned ${res.status}: ${errText}`,
      };
    }

    return {
      ok: true,
      mode: "Live Telegram API",
      detail: `Delivered PNG poster live via Telegram sendPhoto to ${chatIdOrHandle}.`,
    };
  } catch (err) {
    return {
      ok: false,
      mode: "Live Telegram API",
      detail: err instanceof Error ? err.message : "Network error calling Telegram sendPhoto",
    };
  }
}
