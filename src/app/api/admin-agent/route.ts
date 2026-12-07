import { NextRequest, NextResponse } from "next/server";
import { runAdminAgent } from "@/lib/ai-agents";
import { makeId, readStore, updateStore } from "@/lib/store";

export async function POST(req: NextRequest) {
  try {
    const body = (await req.json()) as { adminId?: string; message?: string };
    const message = body.message?.trim() || "";

    if (!body.adminId || !message) {
      return NextResponse.json(
        { error: "adminId and message are required." },
        { status: 400 }
      );
    }

    const state = readStore();
    const admin = state.administrators.find(
      (a) => a.id === body.adminId && a.active
    );

    // Strict RBAC: Only the 3 authorized Administrators can run the Admin Agent
    if (!admin) {
      return NextResponse.json(
        {
          error: "ADMIN_ONLY",
          message:
            "Access denied: Only the 3 authorized CorporateConnections Cambodia Administrators may run the Admin AI Agent.",
        },
        { status: 403 }
      );
    }

    const result = runAdminAgent(admin, message, state);

    updateStore((s) => {
      s.adminAuditLog.unshift({
        id: makeId("aud"),
        adminId: admin.id,
        adminName: admin.name,
        action: `Admin Agent (${result.intent.replace(/_/g, " ")})`,
        detail: `Prompt: "${message.slice(0, 120)}${message.length > 120 ? "…" : ""}"`,
        createdAt: new Date().toISOString(),
      });
    });

    return NextResponse.json({
      admin,
      ...result,
    });
  } catch {
    return NextResponse.json({ error: "Admin agent request failed." }, { status: 400 });
  }
}
