import { NextResponse } from "next/server";
import { computeSupplierCustomerMatches } from "@/lib/matching";
import { TELEGRAM_GROUPS } from "@/lib/seed-data";
import { readStore } from "@/lib/store";
import { getTelegramConfig } from "@/lib/telegram";

export async function GET() {
  const state = readStore();
  const matches = computeSupplierCustomerMatches(state.members, { limit: 24 });
  const telegramConfig = getTelegramConfig();

  return NextResponse.json({
    ...state,
    matches,
    telegramGroups: TELEGRAM_GROUPS,
    telegramConfig: {
      isLiveConfigured: telegramConfig.isLiveConfigured,
      botUsername: telegramConfig.botUsername,
      webhookPath: "/api/telegram/webhook",
    },
  });
}
