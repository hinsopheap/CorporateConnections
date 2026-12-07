import { NextRequest, NextResponse } from "next/server";
import { createAndDispatchTelegramAlert } from "@/lib/alerts";
import { makeId, updateStore } from "@/lib/store";
import { sendTelegramPhoto } from "@/lib/telegram";
import { OutreachLog } from "@/lib/types";

export async function POST(req: NextRequest) {
  try {
    const body = (await req.json()) as {
      channelType?: "Individual" | "Group" | "Channel";
      recipientLabel?: string;
      recipientHandleOrId?: string;
      caption?: string;
      pngDataUrl?: string;
      sentBy?: string;
      posterId?: string;
    };

    if (!body.recipientHandleOrId || !body.caption?.trim()) {
      return NextResponse.json(
        { error: "recipientHandleOrId and caption are required." },
        { status: 400 }
      );
    }

    const delivery = await sendTelegramPhoto(
      body.recipientHandleOrId,
      body.caption.trim(),
      body.pngDataUrl
    );

    const now = new Date().toISOString();
    const log: OutreachLog = {
      id: makeId("out"),
      channelType: body.channelType || "Group",
      recipientLabel: body.recipientLabel || body.recipientHandleOrId,
      recipientHandleOrId: body.recipientHandleOrId,
      message: body.caption.trim(),
      sentBy: body.sentBy || "Active Member",
      sentByRole: "Active Member",
      mode: delivery.mode,
      status: delivery.ok ? "Delivered" : "Failed",
      createdAt: now,
      posterId: body.posterId,
      photoPreviewUrl: body.pngDataUrl?.slice(0, 180000),
    };

    updateStore((s) => {
      s.outreachLogs.unshift(log);
    });

    await createAndDispatchTelegramAlert({
      audience: "admin",
      alertType: "poster_shared",
      title: `Poster Shared via Telegram (${log.channelType})`,
      message: `🎨 ${log.sentBy} shared a branded PNG poster via sendPhoto to ${log.recipientLabel} (${log.recipientHandleOrId}).`,
      telegramChannel: "@cc_cambodia_admins",
    });

    return NextResponse.json({
      ok: delivery.ok,
      log,
      detail: delivery.detail,
    });
  } catch {
    return NextResponse.json({ error: "Failed to send poster photo via Telegram." }, { status: 400 });
  }
}
