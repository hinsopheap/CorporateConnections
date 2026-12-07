export interface TelegramSendResult {
  ok: boolean;
  mode: "Live Telegram API" | "Telegram Simulation";
  detail: string;
}

export function getTelegramConfig() {
  const token = process.env.TELEGRAM_BOT_TOKEN?.trim() || "";
  const webhookSecret = process.env.TELEGRAM_WEBHOOK_SECRET?.trim() || "cc-cambodia-secret-2026";
  const defaultGroupChatId = process.env.TELEGRAM_DEFAULT_GROUP_CHAT_ID?.trim() || "";
  return {
    isLiveConfigured: Boolean(token),
    hasWebhookSecret: Boolean(webhookSecret),
    webhookSecret,
    defaultGroupChatId,
    botUsername: process.env.TELEGRAM_BOT_USERNAME?.trim() || "@CCCambodiaAIBot",
  };
}

export async function sendTelegramMessage(
  chatIdOrHandle: string,
  text: string
): Promise<TelegramSendResult> {
  const { isLiveConfigured } = getTelegramConfig();
  const token = process.env.TELEGRAM_BOT_TOKEN?.trim();

  if (!isLiveConfigured || !token) {
    return {
      ok: true,
      mode: "Telegram Simulation",
      detail: `Simulated Telegram delivery to ${chatIdOrHandle} (set TELEGRAM_BOT_TOKEN in .env.local for live Bot API delivery).`,
    };
  }

  try {
    const res = await fetch(`https://api.telegram.org/bot${token}/sendMessage`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        chat_id: chatIdOrHandle,
        text,
        parse_mode: "HTML",
      }),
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
      detail: `Delivered live via Telegram Bot API to ${chatIdOrHandle}.`,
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

  if (!isLiveConfigured || !token || !pngDataUrl) {
    return {
      ok: true,
      mode: "Telegram Simulation",
      detail: `Simulated Telegram sendPhoto (PNG poster + caption) to ${chatIdOrHandle}.`,
    };
  }

  try {
    const base64 = pngDataUrl.replace(/^data:image\/\w+;base64,/, "");
    const buffer = Buffer.from(base64, "base64");
    const blob = new Blob([buffer], { type: "image/png" });
    const form = new FormData();
    form.append("chat_id", chatIdOrHandle);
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
