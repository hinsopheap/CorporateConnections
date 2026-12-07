import { NextRequest, NextResponse } from "next/server";
import { runMemberAgent } from "@/lib/ai-agents";
import { readStore, updateStore } from "@/lib/store";

export async function POST(req: NextRequest) {
  try {
    const body = (await req.json()) as { memberId?: string; message?: string };
    const message = body.message?.trim() || "";
    if (!body.memberId || !message) {
      return NextResponse.json(
        { error: "memberId and message are required." },
        { status: 400 }
      );
    }

    const state = readStore();
    const member = state.members.find((m) => m.id === body.memberId);
    if (!member) {
      return NextResponse.json({ error: "Member not found." }, { status: 404 });
    }

    // Strict business rule: ONLY Active Members can use the AI Chatbot / Supplier-Customer Search / Poster Agent
    if (member.category !== "Active Member") {
      return NextResponse.json(
        {
          error: "ACTIVE_MEMBER_ONLY",
          message: `Access restricted: Only Active Members can use the CC Cambodia AI Business Agent & Telegram Bot to search Suppliers/Customers or create posters. Your current category is "${member.category}".`,
          currentCategory: member.category,
        },
        { status: 403 }
      );
    }

    const result = runMemberAgent(member, message, state);

    if (result.poster) {
      const createdPoster = result.poster;
      updateStore((s) => {
        s.posters.unshift(createdPoster);
      });
    }

    return NextResponse.json({
      member: {
        id: member.id,
        companyName: member.companyName,
        contactPerson: member.contactPerson,
        category: member.category,
        telegramHandle: member.telegramHandle,
      },
      ...result,
    });
  } catch {
    return NextResponse.json({ error: "Member agent request failed." }, { status: 400 });
  }
}
