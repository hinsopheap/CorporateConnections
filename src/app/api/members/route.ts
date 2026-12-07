import { NextRequest, NextResponse } from "next/server";
import { createAndDispatchTelegramAlert } from "@/lib/alerts";
import { CAMBODIA_CITIES } from "@/lib/seed-data";
import { makeId, readStore, updateStore } from "@/lib/store";
import { Industry, LeadSource, Member, MemberCategory } from "@/lib/types";

export async function GET(req: NextRequest) {
  const state = readStore();
  const { searchParams } = new URL(req.url);
  const category = searchParams.get("category");
  const industry = searchParams.get("industry");
  const q = searchParams.get("q")?.toLowerCase().trim() || "";

  const filtered = state.members.filter((m) => {
    if (category && category !== "All" && m.category !== category) return false;
    if (industry && industry !== "All" && m.industry !== industry) return false;
    if (q) {
      const hay = `${m.companyName} ${m.contactPerson} ${m.roleTitle} ${m.industry} ${m.city} ${m.telegramHandle} ${m.productsServices.join(" ")} ${m.supplierNeeds.join(" ")}`.toLowerCase();
      if (!hay.includes(q)) return false;
    }
    return true;
  });

  return NextResponse.json({ members: filtered, total: filtered.length });
}

export async function POST(req: NextRequest) {
  try {
    const body = (await req.json()) as Partial<Member> & { adminId?: string };

    if (!body.companyName?.trim() || !body.contactPerson?.trim()) {
      return NextResponse.json(
        { error: "companyName and contactPerson are required." },
        { status: 400 }
      );
    }

    const validCategories: MemberCategory[] = [
      "Active Member",
      "Prospective Member",
      "Lead Member",
    ];
    const category: MemberCategory =
      body.category && validCategories.includes(body.category)
        ? body.category
        : "Prospective Member";

    const rawHandle = body.telegramHandle?.trim() || "";
    const telegramHandle = rawHandle
      ? rawHandle.startsWith("@")
        ? rawHandle
        : `@${rawHandle}`
      : `@${body.contactPerson.toLowerCase().replace(/[^a-z0-9]/g, "_")}`;

    const requestedCity = body.city?.trim() || "Phnom Penh";
    const cambodiaCity = CAMBODIA_CITIES.includes(requestedCity as (typeof CAMBODIA_CITIES)[number])
      ? requestedCity
      : "Phnom Penh";

    const now = new Date().toISOString();
    const newMember: Member = {
      id: makeId("mem"),
      companyName: body.companyName.trim(),
      contactPerson: body.contactPerson.trim(),
      roleTitle: body.roleTitle?.trim() || "Executive",
      category,
      industry: (body.industry as Industry) || "Unclassified",
      city: cambodiaCity,
      chapter: body.chapter?.trim() || (category === "Lead Member" ? "Unassigned" : "CC Phnom Penh"),
      phone: body.phone?.trim() || "+855 12 000 000",
      email: body.email?.trim() || "",
      telegramHandle,
      website: body.website?.trim(),
      linkedinUrl: body.linkedinUrl?.trim(),
      facebookPage: body.facebookPage?.trim(),
      yearEstablished: body.yearEstablished,
      annualRevenueBand: body.annualRevenueBand || "$5M - $10M",
      sources: (body.sources as LeadSource[])?.length ? (body.sources as LeadSource[]) : ["Chapter Referral"],
      bio: body.bio?.trim() || "Member of CorporateConnections Cambodia business network.",
      productsServices: Array.isArray(body.productsServices) ? body.productsServices.filter(Boolean) : [],
      supplierNeeds: Array.isArray(body.supplierNeeds) ? body.supplierNeeds.filter(Boolean) : [],
      targetCustomers: Array.isArray(body.targetCustomers) ? body.targetCustomers.filter(Boolean) : [],
      partnershipInterests: Array.isArray(body.partnershipInterests)
        ? body.partnershipInterests.filter(Boolean)
        : [],
      verifiedTelegramBot: category === "Active Member",
      lastActiveAt: now,
      createdAt: now,
      addedByAdminId: body.adminId,
    };

    updateStore((state) => {
      state.members.unshift(newMember);
      if (body.adminId) {
        const admin = state.administrators.find((a) => a.id === body.adminId);
        if (admin) {
          state.adminAuditLog.unshift({
            id: makeId("aud"),
            adminId: admin.id,
            adminName: admin.name,
            action: `Added ${category}`,
            detail: `Created ${newMember.contactPerson} (${newMember.companyName}) under ${category}.`,
            createdAt: now,
          });
        }
      }
    });

    // Auto-alert 1: Alert existing Members via Telegram on new member joining
    await createAndDispatchTelegramAlert({
      audience: "member",
      alertType: "new_member_joined",
      title: `New Member Joined: ${newMember.contactPerson}`,
      message: `🎉 Welcome ${newMember.contactPerson} (${newMember.companyName} — ${newMember.industry}, ${newMember.city}) who just joined CorporateConnections Cambodia as a ${newMember.category}! Connect on Telegram ${newMember.telegramHandle}.`,
      telegramChannel: "@cc_phnompenh_active",
      relatedMemberId: newMember.id,
      relatedMemberName: newMember.contactPerson,
      relatedCompany: newMember.companyName,
      relatedCategory: newMember.category,
    });

    // Auto-alert 2: Alert the 3 Administrators via Telegram + Admin Dashboard
    await createAndDispatchTelegramAlert({
      audience: "admin",
      alertType: "new_member_joined",
      title: `New ${newMember.category} Joined`,
      message: `🔔 Admin Dashboard Alert: ${newMember.contactPerson} (${newMember.companyName}, ${newMember.city}) was added under ${newMember.category}. Telegram: ${newMember.telegramHandle}.`,
      telegramChannel: "@cc_cambodia_admins",
      relatedMemberId: newMember.id,
      relatedMemberName: newMember.contactPerson,
      relatedCompany: newMember.companyName,
      relatedCategory: newMember.category,
    });

    return NextResponse.json({ member: newMember }, { status: 201 });
  } catch {
    return NextResponse.json({ error: "Invalid request payload." }, { status: 400 });
  }
}
