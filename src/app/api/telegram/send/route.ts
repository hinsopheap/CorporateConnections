import { NextRequest, NextResponse } from "next/server";
import { makeId, readStore, updateStore } from "@/lib/store";
import { sendTelegramMessage } from "@/lib/telegram";
import { OutreachLog } from "@/lib/types";

export async function POST(req: NextRequest) {
  try {
    const body = (await req.json()) as {
      channelType?: "Individual" | "Group" | "Channel";
      recipientLabel?: string;
      recipientHandleOrId?: string;
      message?: string;
      sentBy?: string;
      sentByRole?: "Admin" | "Active Member" | "Automation" | "Telegram Bot";
      adminId?: string;
      posterId?: string;
    };

    if (!body.recipientHandleOrId || !body.message?.trim()) {
      return NextResponse.json(
        { error: "recipientHandleOrId and message are required." },
        { status: 400 }
      );
    }

    const state = readStore();
    let senderName = body.sentBy || "Sopheap Hin";
    const senderRole = body.sentByRole || "Admin";

    if (body.adminId) {
      const admin = state.administrators.find((a) => a.id === body.adminId && a.active);
      if (!admin) {
        return NextResponse.json({ error: "Unauthorized administrator." }, { status: 403 });
      }
      senderName = admin.name;
    }

    const delivery = await sendTelegramMessage(
      body.recipientHandleOrId,
      body.message.trim()
    );

    const now = new Date().toISOString();
    const log: OutreachLog = {
      id: makeId("out"),
      channelType: body.channelType || "Individual",
      recipientLabel: body.recipientLabel || body.recipientHandleOrId,
      recipientHandleOrId: body.recipientHandleOrId,
      message: body.message.trim(),
      sentBy: senderName,
      sentByRole: senderRole,
      mode: delivery.mode,
      status: delivery.ok ? "Delivered" : "Failed",
      createdAt: now,
      posterId: body.posterId,
    };

    updateStore((s) => {
      s.outreachLogs.unshift(log);
      if (body.adminId) {
        s.adminAuditLog.unshift({
          id: makeId("aud"),
          adminId: body.adminId,
          adminName: senderName,
          action: `Telegram ${log.channelType} Message`,
          detail: `Sent to ${log.recipientLabel} (${log.recipientHandleOrId}) via ${log.mode}.`,
          createdAt: now,
        });
      }
    });

    return NextResponse.json({ ok: delivery.ok, log, detail: delivery.detail });
  } catch {
    return NextResponse.json({ error: "Failed to dispatch Telegram message." }, { status: 400 });
  }
}
