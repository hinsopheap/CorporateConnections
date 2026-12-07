import { NextRequest, NextResponse } from "next/server";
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

    updateStore((state) => {
      const idx = state.members.findIndex((m) => m.id === id);
      if (idx === -1) return;

      const existing = state.members[idx];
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
