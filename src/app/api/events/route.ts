import { NextRequest, NextResponse } from "next/server";
import { createAndDispatchTelegramAlert } from "@/lib/alerts";
import { CAMBODIA_CITIES } from "@/lib/seed-data";
import { makeId, readStore, updateStore } from "@/lib/store";
import { sendTelegramMessage } from "@/lib/telegram";
import { ChapterEvent } from "@/lib/types";

export async function GET() {
  const state = readStore();
  return NextResponse.json({ events: state.events || [] });
}

export async function POST(req: NextRequest) {
  try {
    const body = (await req.json()) as {
      title?: string;
      chapter?: string;
      city?: string;
      venue?: string;
      dateIso?: string;
      timeLabel?: string;
      description?: string;
      capacity?: number;
      adminId?: string;
      broadcastTelegram?: boolean;
    };

    const state = readStore();
    const admin = state.administrators.find((a) => a.id === body.adminId && a.active);
    if (!admin) {
      return NextResponse.json(
        { error: "Only the 3 authorized Administrators can create Cambodia Chapter Events." },
        { status: 403 }
      );
    }

    if (!body.title?.trim() || !body.venue?.trim() || !body.dateIso?.trim()) {
      return NextResponse.json(
        { error: "title, venue, and dateIso are required." },
        { status: 400 }
      );
    }

    const rawCity = body.city?.trim() || "Phnom Penh";
    const city = CAMBODIA_CITIES.includes(rawCity as (typeof CAMBODIA_CITIES)[number])
      ? rawCity
      : "Phnom Penh";

    const now = new Date().toISOString();
    const event: ChapterEvent = {
      id: makeId("evt"),
      title: body.title.trim(),
      chapter: body.chapter?.trim() || (city === "Siem Reap" ? "CC Siem Reap" : "CC Phnom Penh"),
      city,
      venue: body.venue.trim(),
      dateIso: body.dateIso.trim(),
      timeLabel: body.timeLabel?.trim() || "07:30 AM – 10:00 AM ICT",
      description:
        body.description?.trim() ||
        "Executive networking & Customer–Supplier matching session for Cambodia members.",
      capacity: Math.max(5, Number(body.capacity) || 40),
      hostAdminName: admin.name,
      rsvps: [],
      createdAt: now,
    };

    updateStore((s) => {
      if (!Array.isArray(s.events)) s.events = [];
      s.events.unshift(event);
      s.adminAuditLog.unshift({
        id: makeId("aud"),
        adminId: admin.id,
        adminName: admin.name,
        action: "Created Chapter Event",
        detail: `${event.title} (${event.city}, ${event.dateIso})`,
        createdAt: now,
      });
    });

    if (body.broadcastTelegram !== false) {
      const inviteText = `📅 New CorporateConnections® Cambodia Event\n\n${event.title}\n📍 ${event.venue} (${event.city})\n🗓 ${event.dateIso} • ${event.timeLabel}\n\nOpen CC Cambodia Hub → Events to Confirm Seat or Bring a Prospective Executive Guest!`;
      const delivery = await sendTelegramMessage("@cc_phnompenh_active", inviteText);
      updateStore((s) => {
        s.outreachLogs.unshift({
          id: makeId("out"),
          channelType: "Group",
          recipientLabel: "CC Phnom Penh — Active Members",
          recipientHandleOrId: "@cc_phnompenh_active",
          message: inviteText,
          sentBy: admin.name,
          sentByRole: "Admin",
          mode: delivery.mode,
          status: delivery.ok ? "Delivered" : "Failed",
          createdAt: now,
        });
      });

      await createAndDispatchTelegramAlert({
        audience: "member",
        alertType: "new_member_joined",
        title: `New Event: ${event.title}`,
        message: inviteText,
        telegramChannel: "@cc_phnompenh_active",
      });
    }

    return NextResponse.json({ event }, { status: 201 });
  } catch {
    return NextResponse.json({ error: "Failed to create event." }, { status: 400 });
  }
}
