import { NextRequest, NextResponse } from "next/server";
import { createAndDispatchTelegramAlert } from "@/lib/alerts";
import { makeId, updateStore } from "@/lib/store";
import { Member, MemberCategory } from "@/lib/types";

export async function PATCH(
  req: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await context.params;
    const body = (await req.json()) as Partial<Member> & { adminId?: string };

    let updated: Member | undefined;
    let previousCategory: MemberCategory | undefined;

    updateStore((state) => {
      const idx = state.members.findIndex((m) => m.id === id);
      if (idx === -1) return;

      const existing = state.members[idx];
      previousCategory = existing.category;
      const nextCategory: MemberCategory = body.category ?? existing.category;
      const merged: Member = {
        ...existing,
        ...body,
        id: existing.id,
        category: nextCategory,
        verifiedTelegramBot:
          nextCategory === "Active Member"
            ? body.verifiedTelegramBot ?? true
            : false,
        lastActiveAt: new Date().toISOString(),
      };
      state.members[idx] = merged;
      updated = merged;

      if (body.adminId) {
        const admin = state.administrators.find((a) => a.id === body.adminId);
        if (admin) {
          const detailParts: string[] = [];
          if (body.category && body.category !== existing.category) {
            detailParts.push(`changed category from ${existing.category} to ${body.category}`);
          }
          if (body.industry && body.industry !== existing.industry) {
            detailParts.push(`classified industry as ${body.industry}`);
          }
          state.adminAuditLog.unshift({
            id: makeId("aud"),
            adminId: admin.id,
            adminName: admin.name,
            action: "Updated Member Profile",
            detail: `${merged.contactPerson} (${merged.companyName}): ${detailParts.join(", ") || "updated details"}.`,
            createdAt: new Date().toISOString(),
          });
        }
      }
    });

    if (!updated) {
      return NextResponse.json({ error: "Member not found." }, { status: 404 });
    }

    // If member category changed, push Admin Telegram alert & (when promoted to Active Member) alert all Members!
    if (previousCategory && updated.category !== previousCategory) {
      await createAndDispatchTelegramAlert({
        audience: "admin",
        alertType: "member_promoted",
        title: `Category Updated: ${updated.contactPerson}`,
        message: `🔄 Admin Alert: ${updated.contactPerson} (${updated.companyName}) moved from ${previousCategory} → ${updated.category}.`,
        telegramChannel: "@cc_cambodia_admins",
        relatedMemberId: updated.id,
        relatedMemberName: updated.contactPerson,
        relatedCompany: updated.companyName,
        relatedCategory: updated.category,
      });

      if (updated.category === "Active Member") {
        await createAndDispatchTelegramAlert({
          audience: "member",
          alertType: "new_member_joined",
          title: `New Active Member: ${updated.contactPerson}`,
          message: `🌟 Congratulations & welcome to ${updated.contactPerson} (${updated.companyName} — ${updated.industry}, ${updated.city}) as our newest Active Member! Connect on Telegram ${updated.telegramHandle}.`,
          telegramChannel: "@cc_phnompenh_active",
          relatedMemberId: updated.id,
          relatedMemberName: updated.contactPerson,
          relatedCompany: updated.companyName,
          relatedCategory: updated.category,
        });
      }
    }

    return NextResponse.json({ member: updated });
  } catch {
    return NextResponse.json({ error: "Failed to update member." }, { status: 400 });
  }
}

export async function DELETE(
  _req: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  const { id } = await context.params;
  let removed = false;

  updateStore((state) => {
    const before = state.members.length;
    state.members = state.members.filter((m) => m.id !== id);
    removed = state.members.length < before;
  });

  if (!removed) {
    return NextResponse.json({ error: "Member not found." }, { status: 404 });
  }

  return NextResponse.json({ ok: true });
}
