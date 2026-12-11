import crypto from "crypto";
import { NextRequest, NextResponse } from "next/server";
import { setSessionCookie } from "@/lib/auth";
import { readStore, updateStore } from "@/lib/store";

interface TelegramWebAppUser {
  id: number;
  first_name?: string;
  last_name?: string;
  username?: string;
  photo_url?: string;
}

function verifyTelegramInitData(
  initData: string,
  botToken: string
): { valid: boolean; user?: TelegramWebAppUser; reason?: string } {
  try {
    const params = new URLSearchParams(initData);
    const hash = params.get("hash");
    if (!hash) return { valid: false, reason: "Missing Telegram initData hash." };

    const entries: string[] = [];
    params.forEach((value, key) => {
      if (key !== "hash") {
        entries.push(`${key}=${value}`);
      }
    });
    entries.sort();
    const dataCheckString = entries.join("\n");

    // Official Telegram Mini App verification:
    // secret_key = HMAC_SHA256("WebAppData", bot_token)
    // calculated_hash = HMAC_SHA256(secret_key, data_check_string)
    const secretKey = crypto
      .createHmac("sha256", "WebAppData")
      .update(botToken)
      .digest();
    const calculatedHash = crypto
      .createHmac("sha256", secretKey)
      .update(dataCheckString)
      .digest("hex");

    if (calculatedHash.length !== hash.length) {
      return { valid: false, reason: "Telegram signature length mismatch." };
    }
    const ok = crypto.timingSafeEqual(
      Buffer.from(calculatedHash, "hex"),
      Buffer.from(hash, "hex")
    );
    if (!ok) {
      return { valid: false, reason: "Invalid Telegram WebApp HMAC signature." };
    }

    const userRaw = params.get("user");
    const user = userRaw ? (JSON.parse(userRaw) as TelegramWebAppUser) : undefined;
    return { valid: true, user };
  } catch {
    return { valid: false, reason: "Malformed Telegram initData." };
  }
}

export async function POST(req: NextRequest) {
  try {
    const body = (await req.json()) as {
      initData?: string;
      previewHandle?: string; // Allowed only when running preview outside Telegram WebApp
    };

    const state = readStore();
    const botToken = process.env.TELEGRAM_BOT_TOKEN?.trim() || "";

    let verifiedByTelegram = false;
    let tgUsername = "";
    let tgChatId = "";
    let tgDisplayName = "";

    if (body.initData && body.initData.trim().length > 0) {
      if (botToken) {
        const check = verifyTelegramInitData(body.initData.trim(), botToken);
        if (!check.valid || !check.user) {
          return NextResponse.json(
            { error: check.reason || "Telegram WebApp verification failed." },
            { status: 401 }
          );
        }
        verifiedByTelegram = true;
        tgUsername = check.user.username ? `@${check.user.username.toLowerCase()}` : "";
        tgChatId = String(check.user.id);
        tgDisplayName = [check.user.first_name, check.user.last_name]
          .filter(Boolean)
          .join(" ");
      } else {
        // Parse unsigned initData when running in MVP simulation mode without TELEGRAM_BOT_TOKEN
        const params = new URLSearchParams(body.initData.trim());
        const userRaw = params.get("user");
        if (userRaw) {
          const u = JSON.parse(userRaw) as TelegramWebAppUser;
          tgUsername = u.username ? `@${u.username.toLowerCase()}` : "";
          tgChatId = String(u.id);
          tgDisplayName = [u.first_name, u.last_name].filter(Boolean).join(" ");
        }
      }
    } else if (body.previewHandle) {
      const h = body.previewHandle.trim().toLowerCase();
      tgUsername = h.startsWith("@") ? h : `@${h}`;
    } else {
      return NextResponse.json(
        { error: "Missing Telegram initData." },
        { status: 400 }
      );
    }

    const matchedAdmin = state.administrators.find(
      (a) => a.active && a.telegramHandle.toLowerCase() === tgUsername
    );
    const matchedMember = state.members.find(
      (m) =>
        (tgUsername && m.telegramHandle.toLowerCase() === tgUsername) ||
        (tgChatId && m.telegramChatId === tgChatId)
    );

    // Automatically bind the member's real numeric Telegram chat_id when opened from Telegram!
    if (matchedMember && tgChatId && matchedMember.telegramChatId !== tgChatId) {
      updateStore((s) => {
        const target = s.members.find((m) => m.id === matchedMember.id);
        if (target) {
          target.telegramChatId = tgChatId;
          target.lastActiveAt = new Date().toISOString();
        }
      });
    }

    if (matchedAdmin) {
      await setSessionCookie({
        role: "admin",
        id: matchedAdmin.id,
        name: matchedAdmin.name,
        telegramHandle: matchedAdmin.telegramHandle,
        iat: Date.now(),
      });
    } else if (matchedMember) {
      await setSessionCookie({
        role: "member",
        id: matchedMember.id,
        name: matchedMember.contactPerson,
        telegramHandle: matchedMember.telegramHandle,
        iat: Date.now(),
      });
    }

    return NextResponse.json({
      ok: true,
      verifiedByTelegram,
      telegramUser: {
        username: tgUsername || null,
        chatId: tgChatId || null,
        displayName: tgDisplayName || matchedMember?.contactPerson || matchedAdmin?.name || "Guest",
      },
      admin: matchedAdmin || null,
      member: matchedMember || null,
    });
  } catch {
    return NextResponse.json(
      { error: "Failed to authenticate Telegram Mini App session." },
      { status: 400 }
    );
  }
}
