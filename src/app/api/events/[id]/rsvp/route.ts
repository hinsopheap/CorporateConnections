import { NextRequest, NextResponse } from "next/server";
import { createAndDispatchTelegramAlert } from "@/lib/alerts";
import { makeId, readStore, updateStore } from "@/lib/store";
import { EventRsvp, Member } from "@/lib/types";

export async function POST(
  req: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await context.params;
    const body = (await req.json()) as {
      memberId?: string;
      status?: "Confirmed" | "Bringing Guest";
      guestName?: string;
      guestCompany?: string;
      guestTelegram?: string;
    };

    if (!body.memberId) {
      return NextResponse.json({ error: "memberId is required." }, { status: 400 });
    }

    const state = readStore();
    const event = (state.events || []).find((e) => e.id === id);
    const member = state.members.find((m) => m.id === body.memberId);
    if (!event || !member) {
      return NextResponse.json({ error: "Event or member not found." }, { status: 404 });
    }

    const now = new Date().toISOString();
    const status = body.status || "Confirmed";
    const rsvp: EventRsvp = {
      memberId: member.id,
      memberName: member.contactPerson,
      companyName: member.companyName,
      telegramHandle: member.telegramHandle,
      status,
      guestName: body.guestName?.trim() || undefined,
      guestCompany: body.guestCompany?.trim() || undefined,
      respondedAt: now,
    };

    let createdGuestMember: Member | undefined;

    updateStore((s) => {
      const targetEvent = (s.events || []).find((e) => e.id === id);
      if (!targetEvent) return;
      targetEvent.rsvps = targetEvent.rsvps.filter((r) => r.memberId !== member.id);
      targetEvent.rsvps.unshift(rsvp);

      // If bringing a Prospective Guest, auto-register them into Member Database under Prospective Member!
      if (status === "Bringing Guest" && body.guestName?.trim() && body.guestCompany?.trim()) {
        const alreadyExists = s.members.some(
          (m) => m.companyName.toLowerCase() === body.guestCompany!.trim().toLowerCase()
        );
        if (!alreadyExists) {
          const rawTg = body.guestTelegram?.trim() || "";
          const guestHandle = rawTg
            ? rawTg.startsWith("@")
              ? rawTg
              : `@${rawTg}`
            : `@${body.guestName.trim().toLowerCase().replace(/[^a-z0-9]/g, "_")}`;

          createdGuestMember = {
            id: makeId("mem"),
            companyName: body.guestCompany.trim(),
            contactPerson: body.guestName.trim(),
            roleTitle: "Executive Guest",
            category: "Prospective Member",
            industry: "Unclassified",
            city: targetEvent.city,
            chapter: targetEvent.chapter,
            phone: "+855 12 000 000",
            email: "",
            telegramHandle: guestHandle,
            sources: ["Chapter Referral"],
            bio: `Invited by ${member.contactPerson} (${member.companyName}) as a Prospective Executive Guest to "${targetEvent.title}".`,
            productsServices: [],
            supplierNeeds: [],
            targetCustomers: [],
            partnershipInterests: ["Chapter membership evaluation"],
            verifiedTelegramBot: false,
            lastActiveAt: now,
            createdAt: now,
          };
          s.members.unshift(createdGuestMember);
        }
      }
    });

    await createAndDispatchTelegramAlert({
      audience: "admin",
      alertType: "admin_manual_alert",
      title: `Event RSVP: ${member.contactPerson}`,
      message:
        status === "Bringing Guest" && rsvp.guestName
          ? `✅ ${member.contactPerson} (${member.companyName}) confirmed for "${event.title}" + bringing Prospective Guest ${rsvp.guestName} (${rsvp.guestCompany || ""}).`
          : `✅ ${member.contactPerson} (${member.companyName}) confirmed seat for "${event.title}".`,
      telegramChannel: "@cc_cambodia_admins",
    });

    if (createdGuestMember) {
      await createAndDispatchTelegramAlert({
        audience: "member",
        alertType: "new_member_joined",
        title: `New Prospective Guest: ${createdGuestMember.contactPerson}`,
        message: `🎉 ${member.contactPerson} invited ${createdGuestMember.contactPerson} (${createdGuestMember.companyName}, ${event.city}) as a Prospective Member guest for "${event.title}"!`,
        telegramChannel: "@cc_phnompenh_active",
        relatedMemberId: createdGuestMember.id,
        relatedMemberName: createdGuestMember.contactPerson,
        relatedCompany: createdGuestMember.companyName,
        relatedCategory: "Prospective Member",
      });
    }

    return NextResponse.json({
      ok: true,
      rsvp,
      createdGuestMember,
    });
  } catch {
    return NextResponse.json({ error: "RSVP failed." }, { status: 400 });
  }
}
