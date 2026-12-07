import { NextRequest, NextResponse } from "next/server";
import { searchDiscoveredLeads } from "@/lib/ai-agents";
import { createAndDispatchTelegramAlert } from "@/lib/alerts";
import { makeId, readStore, updateStore } from "@/lib/store";
import { Member } from "@/lib/types";

export async function GET(req: NextRequest) {
  const state = readStore();
  const { searchParams } = new URL(req.url);
  const q = searchParams.get("q") || "";
  const source = (searchParams.get("source") || "All") as
    | "All"
    | "LinkedIn"
    | "Facebook"
    | "Online Community";

  const leads = searchDiscoveredLeads(state.discoveredLeads, q, source);
  return NextResponse.json({ leads });
}

export async function POST(req: NextRequest) {
  try {
    const body = (await req.json()) as { leadId?: string; adminId?: string };
    const state = readStore();

    const admin = state.administrators.find((a) => a.id === body.adminId && a.active);
    if (!admin) {
      return NextResponse.json(
        { error: "Only the 3 authorized Administrators can import leads into the Member Database." },
        { status: 403 }
      );
    }

    const lead = state.discoveredLeads.find((l) => l.id === body.leadId);
    if (!lead) {
      return NextResponse.json({ error: "Lead not found." }, { status: 404 });
    }

    if (lead.importedMemberId) {
      const existing = state.members.find((m) => m.id === lead.importedMemberId);
      return NextResponse.json({
        member: existing,
        alreadyImported: true,
      });
    }

    const now = new Date().toISOString();
    const newMember: Member = {
      id: makeId("mem"),
      companyName: lead.companyName,
      contactPerson: lead.fullName,
      roleTitle: lead.roleTitle,
      category: "Lead Member",
      industry: lead.industry,
      city: lead.city,
      chapter: "Unassigned",
      phone: lead.phone || "+855 12 000 000",
      email: lead.email || "",
      telegramHandle:
        lead.telegramHandle ||
        `@${lead.fullName.toLowerCase().replace(/[^a-z0-9]/g, "_")}`,
      linkedinUrl: lead.source === "LinkedIn" ? lead.profileUrl : undefined,
      facebookPage: lead.source === "Facebook" ? lead.profileUrl : undefined,
      annualRevenueBand: lead.annualRevenueEstimate,
      sources: [lead.source],
      bio: `${lead.summary} (Sourced via ${lead.communityName})`,
      productsServices: lead.productsServices,
      supplierNeeds: lead.supplierNeeds,
      targetCustomers: lead.targetCustomers,
      partnershipInterests: ["Executive network & B2B growth"],
      verifiedTelegramBot: false,
      lastActiveAt: now,
      createdAt: now,
      addedByAdminId: admin.id,
    };

    updateStore((s) => {
      s.members.unshift(newMember);
      const targetLead = s.discoveredLeads.find((l) => l.id === lead.id);
      if (targetLead) {
        targetLead.importedMemberId = newMember.id;
      }
      s.adminAuditLog.unshift({
        id: makeId("aud"),
        adminId: admin.id,
        adminName: admin.name,
        action: "Added Lead Member",
        detail: `Imported ${lead.fullName} (${lead.companyName}) from ${lead.source} (${lead.communityName}) under Lead Member.`,
        createdAt: now,
      });
    });

    await createAndDispatchTelegramAlert({
      audience: "admin",
      alertType: "lead_imported",
      title: `Lead Imported by ${admin.name}`,
      message: `📥 Admin Alert: ${admin.name} imported ${newMember.contactPerson} (${newMember.companyName}, ${newMember.city}) from ${lead.source} under Lead Member.`,
      telegramChannel: "@cc_cambodia_admins",
      relatedMemberId: newMember.id,
      relatedMemberName: newMember.contactPerson,
      relatedCompany: newMember.companyName,
      relatedCategory: "Lead Member",
    });

    return NextResponse.json({ member: newMember, alreadyImported: false }, { status: 201 });
  } catch {
    return NextResponse.json({ error: "Failed to import lead." }, { status: 400 });
  }
}
