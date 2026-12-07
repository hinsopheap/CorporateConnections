import { NextRequest, NextResponse } from "next/server";
import { createAndDispatchTelegramAlert } from "@/lib/alerts";
import { updateStore } from "@/lib/store";
import { DealRecord, DealStage } from "@/lib/types";

export async function PATCH(
  req: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await context.params;
    const body = (await req.json()) as Partial<Pick<DealRecord, "stage" | "valueUsd" | "notes">>;

    let updated: DealRecord | undefined;
    let prevStage: DealStage | undefined;

    updateStore((state) => {
      const target = (state.deals || []).find((d) => d.id === id);
      if (!target) return;
      prevStage = target.stage;
      if (body.stage) target.stage = body.stage;
      if (typeof body.valueUsd === "number") target.valueUsd = Math.max(0, body.valueUsd);
      if (typeof body.notes === "string") target.notes = body.notes;
      target.updatedAt = new Date().toISOString();
      updated = { ...target };
    });

    if (!updated) {
      return NextResponse.json({ error: "Deal not found." }, { status: 404 });
    }

    // Celebratory Telegram Alert when a Deal reaches Closed Won!
    if (prevStage !== "Closed Won" && updated.stage === "Closed Won") {
      await createAndDispatchTelegramAlert({
        audience: "member",
        alertType: "new_member_joined",
        title: `🎉 Thank You For Closed Business: $${updated.valueUsd.toLocaleString()}`,
        message: `🏆 Congratulations to ${updated.supplierCompany} & ${updated.customerCompany} on closing "${updated.title}" worth $${updated.valueUsd.toLocaleString()} through CorporateConnections Cambodia!`,
        telegramChannel: "@cc_phnompenh_active",
      });

      await createAndDispatchTelegramAlert({
        audience: "admin",
        alertType: "admin_manual_alert",
        title: `Closed Won Deal Recorded ($${updated.valueUsd.toLocaleString()})`,
        message: `💰 Admin ROI Alert: "${updated.title}" between ${updated.supplierCompany} and ${updated.customerCompany} closed for $${updated.valueUsd.toLocaleString()}.`,
        telegramChannel: "@cc_cambodia_admins",
      });
    }

    return NextResponse.json({ deal: updated });
  } catch {
    return NextResponse.json({ error: "Failed to update deal." }, { status: 400 });
  }
}
