import { makeId, updateStore } from "./store";
import { sendTelegramMessage } from "./telegram";
import { MemberCategory, TelegramAlert } from "./types";

export async function createAndDispatchTelegramAlert(params: {
  audience: "admin" | "member";
  alertType: TelegramAlert["alertType"];
  title: string;
  message: string;
  telegramChannel?: string;
  relatedMemberId?: string;
  relatedMemberName?: string;
  relatedCompany?: string;
  relatedCategory?: MemberCategory;
}): Promise<TelegramAlert> {
  const channel =
    params.telegramChannel ||
    (params.audience === "admin" ? "@cc_cambodia_admins" : "@cc_phnompenh_active");

  const delivery = await sendTelegramMessage(channel, `${params.title}\n\n${params.message}`, {
    useAdminBot: params.audience === "admin",
  });

  const alert: TelegramAlert = {
    id: makeId("alrt"),
    audience: params.audience,
    alertType: params.alertType,
    title: params.title,
    message: params.message,
    telegramChannel: channel,
    relatedMemberId: params.relatedMemberId,
    relatedMemberName: params.relatedMemberName,
    relatedCompany: params.relatedCompany,
    relatedCategory: params.relatedCategory,
    deliveryMode: delivery.mode,
    read: false,
    createdAt: new Date().toISOString(),
  };

  updateStore((state) => {
    if (!Array.isArray(state.telegramAlerts)) {
      state.telegramAlerts = [];
    }
    state.telegramAlerts.unshift(alert);
    if (state.telegramAlerts.length > 60) {
      state.telegramAlerts = state.telegramAlerts.slice(0, 60);
    }
  });

  return alert;
}
