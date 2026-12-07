import { NextRequest, NextResponse } from "next/server";
import { createAndDispatchTelegramAlert } from "@/lib/alerts";
import { makeId, readStore, updateStore } from "@/lib/store";
import { DealRecord, DealStage } from "@/lib/types";

export async function GET() {
  const state = readStore();
  const deals = state.deals || [];
  const closedWonUsd = deals
    .filter((d) => d.stage === "Closed Won")
    .reduce((sum, d) => sum + d.valueUsd, 0);
  const pipelineUsd = deals
    .filter((d) => d.stage !== "Closed Won" && d.stage !== "Paused")
    .reduce((sum, d) => sum + d.valueUsd, 0);

  return NextResponse.json({
    deals,
    summary: {
      totalDeals: deals.length,
      closedWonCount: deals.filter((d) => d.stage === "Closed Won").length,
      closedWonUsd,
      pipelineUsd,
    },
  });
}

export async function POST(req: NextRequest) {
  try {
    const body = (await req.json()) as {
      title?: string;
      supplierId?: string;
      customerId?: string;
      stage?: DealStage;
      valueUsd?: number;
      notes?: string;
      referredBy?: string;
    };

    if (!body.title?.trim() || !body.supplierId || !body.customerId) {
      return NextResponse.json(
        { error: "title, supplierId, and customerId are required." },
        { status: 400 }
      );
    }

    const state = readStore();
    const supplier = state.members.find((m) => m.id === body.supplierId);
    const customer = state.members.find((m) => m.id === body.customerId);
    if (!supplier || !customer) {
      return NextResponse.json({ error: "Supplier or Customer member not found." }, { status: 404 });
    }

    const now = new Date().toISOString();
    const deal: DealRecord = {
      id: makeId("deal"),
      title: body.title.trim(),
      supplierId: supplier.id,
      supplierCompany: supplier.companyName,
      supplierContact: supplier.contactPerson,
      customerId: customer.id,
      customerCompany: customer.companyName,
      customerContact: customer.contactPerson,
      stage: body.stage || "Intro Sent",
      valueUsd: Math.max(0, Number(body.valueUsd) || 0),
      notes: body.notes?.trim() || "",
      referredBy: body.referredBy?.trim() || "CC Cambodia AI Matchmaker",
      createdAt: now,
      updatedAt: now,
    };

    updateStore((s) => {
      if (!Array.isArray(s.deals)) s.deals = [];
      s.deals.unshift(deal);
    });

    await createAndDispatchTelegramAlert({
      audience: "admin",
      alertType: "admin_manual_alert",
      title: `New Customer–Supplier Deal Tracked ($${deal.valueUsd.toLocaleString()})`,
      message: `💼 Deal Pipeline Alert: ${deal.supplierCompany} ↔ ${deal.customerCompany} — "${deal.title}" ($${deal.valueUsd.toLocaleString()} • ${deal.stage}).`,
      telegramChannel: "@cc_cambodia_admins",
    });

    return NextResponse.json({ deal }, { status: 201 });
  } catch {
    return NextResponse.json({ error: "Failed to create deal." }, { status: 400 });
  }
}
