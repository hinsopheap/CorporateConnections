import { NextRequest, NextResponse } from "next/server";
import { makeId, readStore, updateStore } from "@/lib/store";

export async function GET() {
  const state = readStore();
  return NextResponse.json({ automations: state.automations });
}

export async function PATCH(req: NextRequest) {
  try {
    const body = (await req.json()) as {
      id?: string;
      enabled?: boolean;
      adminId?: string;
    };

    if (!body.id || typeof body.enabled !== "boolean") {
      return NextResponse.json({ error: "id and enabled are required." }, { status: 400 });
    }

    let updatedRule;
    updateStore((state) => {
      const rule = state.automations.find((a) => a.id === body.id);
      if (!rule) return;
      rule.enabled = body.enabled as boolean;
      updatedRule = rule;

      if (body.adminId) {
        const admin = state.administrators.find((a) => a.id === body.adminId);
        if (admin) {
          state.adminAuditLog.unshift({
            id: makeId("aud"),
            adminId: admin.id,
            adminName: admin.name,
            action: `${rule.enabled ? "Enabled" : "Paused"} Automation`,
            detail: `${rule.name} (${rule.channelType})`,
            createdAt: new Date().toISOString(),
          });
        }
      }
    });

    if (!updatedRule) {
      return NextResponse.json({ error: "Automation rule not found." }, { status: 404 });
    }

    return NextResponse.json({ automation: updatedRule });
  } catch {
    return NextResponse.json({ error: "Failed to update automation." }, { status: 400 });
  }
}
