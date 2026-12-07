import { NextRequest, NextResponse } from "next/server";
import { createAndDispatchTelegramAlert } from "@/lib/alerts";
import { readStore, updateStore } from "@/lib/store";
import { TelegramAlert } from "@/lib/types";

export async function GET(req: NextRequest) {
  const state = readStore();
  const { searchParams } = new URL(req.url);
  const audience = searchParams.get("audience");
  const alerts = (state.telegramAlerts || []).filter((a) =>
    audience && (audience === "admin" || audience === "member")
      ? a.audience === audience
      : true
  );
  return NextResponse.json({
    alerts,
    unreadCount: alerts.filter((a) => !a.read).length,
  });
}

export async function POST(req: NextRequest) {
  try {
    const body = (await req.json()) as {
      audience?: "admin" | "member";
      alertType?: TelegramAlert["alertType"];
      title?: string;
      message?: string;
      telegramChannel?: string;
    };

    if (!body.title?.trim() || !body.message?.trim()) {
      return NextResponse.json(
        { error: "title and message are required." },
        { status: 400 }
      );
    }

    const alert = await createAndDispatchTelegramAlert({
      audience: body.audience || "admin",
      alertType: body.alertType || "admin_manual_alert",
      title: body.title.trim(),
      message: body.message.trim(),
      telegramChannel: body.telegramChannel,
    });

    return NextResponse.json({ ok: true, alert }, { status: 201 });
  } catch {
    return NextResponse.json({ error: "Failed to create Telegram alert." }, { status: 400 });
  }
}

export async function PATCH(req: NextRequest) {
  try {
    const body = (await req.json()) as {
      alertId?: string;
      markAllForAudience?: "admin" | "member";
    };

    updateStore((state) => {
      for (const a of state.telegramAlerts || []) {
        if (body.alertId && a.id === body.alertId) {
          a.read = true;
        } else if (body.markAllForAudience && a.audience === body.markAllForAudience) {
          a.read = true;
        }
      }
    });

    return NextResponse.json({ ok: true });
  } catch {
    return NextResponse.json({ error: "Failed to update alert read state." }, { status: 400 });
  }
}
