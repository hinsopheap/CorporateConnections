"use client";

import { useState } from "react";
import {
  Send,
  CheckCheck,
  Bot,
  Users,
  Bell,
  Shield,
  Lock,
  ShieldCheck,
  UserPlus,
  Check,
  Handshake,
  Terminal,
  Sparkles,
} from "lucide-react";
import {
  Administrator,
  DiscoveredLead,
  Member,
  PosterSpec,
  SupplierCustomerMatch,
  TelegramAlert,
} from "@/lib/types";
import { PosterCanvasCard } from "./PosterCanvasCard";

interface TgMemberMsg {
  id: string;
  sender: "me" | "bot";
  text: string;
  time: string;
  accessGranted?: boolean;
  matchedMembers?: Array<{
    id: string;
    companyName: string;
    contactPerson: string;
    telegramHandle: string;
    city: string;
    matchedOn: string[];
  }>;
  matches?: SupplierCustomerMatch[];
  poster?: PosterSpec;
}

interface TgAdminMsg {
  id: string;
  sender: "me" | "bot";
  text: string;
  time: string;
  discoveredLeads?: DiscoveredLead[];
  draftMessage?: {
    channelType: "Individual" | "Group" | "Channel";
    recipientLabel: string;
    recipientHandleOrId: string;
    message: string;
  };
  matches?: SupplierCustomerMatch[];
}

function nowTimeLabel() {
  return new Date().toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" });
}

export function MemberTelegramInterface({
  currentMember,
  memberAlerts,
  onSelectMemberById,
  onSharePosterTelegram,
  onSendTelegram,
  onMarkAlertsRead,
  onSwitchToActiveDemo,
  onRefresh,
}: {
  currentMember: Member;
  memberAlerts: TelegramAlert[];
  onSelectMemberById: (id: string) => void;
  onSharePosterTelegram: (
    poster: PosterSpec,
    targetHandle: string,
    targetLabel: string,
    channelType: "Individual" | "Group",
    pngDataUrl?: string
  ) => Promise<void>;
  onSendTelegram: (
    recipientLabel: string,
    handle: string,
    message: string,
    channelType?: "Individual" | "Group" | "Channel"
  ) => Promise<void>;
  onMarkAlertsRead: () => Promise<void>;
  onSwitchToActiveDemo: () => void;
  onRefresh: () => Promise<void>;
}) {
  const [activeThread, setActiveThread] = useState<"bot" | "group">("bot");
  const [input, setInput] = useState("");
  const [sending, setSending] = useState(false);
  const [showCommands, setShowCommands] = useState(false);
  const [welcomedIds, setWelcomedIds] = useState<Record<string, boolean>>({});

  const [botMessages, setBotMessages] = useState<TgMemberMsg[]>([
    {
      id: "tg-m-init",
      sender: "bot",
      time: "08:30",
      accessGranted: currentMember.category === "Active Member",
      text:
        currentMember.category === "Active Member"
          ? `🇰🇭 Welcome to CorporateConnections® Cambodia AI Bot (@CCCambodiaAIBot)!\n\nVerified Active Member: ${currentMember.contactPerson} (${currentMember.telegramHandle})\n\nUse slash commands or type naturally:\n• /suppliers <query> — Find Cambodia suppliers\n• /customers <query> — Find Cambodia buyers\n• /matches — Your top Customer–Supplier matches\n• /poster <topic> — Generate a shareable poster`
          : `🇰🇭 CorporateConnections® Cambodia AI Bot (@CCCambodiaAIBot)\n\nSigned in as ${currentMember.contactPerson} (${currentMember.telegramHandle}) • Status: ${currentMember.category}.\n\nTry sending a message below to test the live Telegram webhook Active-Member-Only gate!`,
    },
  ]);

  const unreadMemberAlerts = memberAlerts.filter((a) => !a.read).length;

  const sendToMemberWebhook = async (text: string) => {
    const trimmed = text.trim();
    if (!trimmed || sending) return;

    setBotMessages((prev) => [
      ...prev,
      { id: `u-${Date.now()}`, sender: "me", text: trimmed, time: nowTimeLabel() },
    ]);
    setInput("");
    setShowCommands(false);
    setSending(true);

    try {
      const cleanUsername = currentMember.telegramHandle.replace(/^@/, "");
      const res = await fetch("/api/telegram/webhook", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          "x-cc-simulate": "true",
        },
        body: JSON.stringify({
          update_id: Date.now(),
          message: {
            message_id: Math.floor(Math.random() * 10000),
            text: trimmed,
            chat: { id: currentMember.telegramChatId || "100200399", type: "private" },
            from: {
              id: currentMember.telegramChatId || "100200399",
              username: cleanUsername,
              first_name: currentMember.contactPerson,
            },
          },
        }),
      });
      const data = await res.json();
      setBotMessages((prev) => [
        ...prev,
        {
          id: `b-${Date.now()}`,
          sender: "bot",
          text: data.replyText || data.error || "No response.",
          time: nowTimeLabel(),
          accessGranted: Boolean(data.accessGranted),
          matchedMembers: data.agentResult?.matchedMembers,
          matches: data.agentResult?.matches,
          poster: data.agentResult?.poster,
        },
      ]);
      await onRefresh();
    } finally {
      setSending(false);
    }
  };

  const slashCommands = [
    { cmd: "/suppliers solar rooftop", desc: "Search Cambodia suppliers in Member DB" },
    { cmd: "/customers cold-chain logistics", desc: "Find potential Cambodia buyers" },
    { cmd: "/matches", desc: "Top Customer–Supplier matches for your company" },
    { cmd: "/poster Business spotlight for my Telegram group", desc: "Generate downloadable PNG poster" },
    { cmd: "/poster Chapter invitation for my friends", desc: "Create executive friend referral card" },
  ];

  return (
    <div className="space-y-4">
      <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="font-serif text-2xl font-bold text-zinc-900">
            Telegram Member Bot &amp; New Member Alerts
          </h1>
          <p className="text-xs text-zinc-500">
            Live Telegram interface synced to <code>POST /api/telegram/webhook</code> — Active
            Members query suppliers/customers &amp; posters; all members receive New Member Joining
            alerts in the group.
          </p>
        </div>
        {currentMember.category !== "Active Member" && (
          <button
            type="button"
            onClick={onSwitchToActiveDemo}
            className="inline-flex items-center gap-1.5 rounded-xl bg-emerald-700 px-3.5 py-2 text-xs font-bold text-white hover:bg-emerald-800"
          >
            <ShieldCheck className="h-4 w-4" />
            Switch to Active Member (@sokha_chan)
          </button>
        )}
      </div>

      {/* Authentic Telegram Desktop Client Shell */}
      <div className="grid h-[660px] grid-cols-1 overflow-hidden rounded-2xl border border-zinc-300 bg-white shadow-md md:grid-cols-12">
        {/* Telegram Left Chat List */}
        <div className="flex flex-col border-r border-zinc-200 bg-white md:col-span-4">
          <div className="flex items-center justify-between bg-[#2AABEE] px-4 py-3.5 text-white">
            <div className="flex items-center gap-2">
              <div className="flex h-8 w-8 items-center justify-center rounded-full bg-white/20 text-xs font-black">
                TG
              </div>
              <div>
                <div className="text-xs font-bold">Telegram • CC Cambodia</div>
                <div className="text-[10px] text-sky-100">
                  Signed in as {currentMember.telegramHandle}
                </div>
              </div>
            </div>
            {currentMember.category === "Active Member" ? (
              <span className="rounded-full bg-emerald-400/25 px-2 py-0.5 text-[10px] font-bold text-white ring-1 ring-white/30">
                Active
              </span>
            ) : (
              <span className="rounded-full bg-black/25 px-2 py-0.5 text-[10px] font-bold text-amber-200">
                Locked
              </span>
            )}
          </div>

          <div className="flex-1 divide-y divide-zinc-100 overflow-y-auto">
            {/* Chat 1: Member AI Bot */}
            <button
              type="button"
              onClick={() => setActiveThread("bot")}
              className={`flex w-full items-center gap-3 px-4 py-3.5 text-left transition ${
                activeThread === "bot" ? "bg-[#2AABEE]/12" : "hover:bg-zinc-50"
              }`}
            >
              <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-gradient-to-br from-[#2AABEE] to-[#1A8CD8] text-white shadow-xs">
                <Bot className="h-5 w-5" />
              </div>
              <div className="min-w-0 flex-1">
                <div className="flex items-center justify-between">
                  <span className="truncate text-xs font-bold text-zinc-900">
                    @CCCambodiaAIBot
                  </span>
                  <span className="rounded bg-sky-100 px-1.5 py-0.5 text-[9px] font-bold text-sky-800 uppercase">
                    Bot
                  </span>
                </div>
                <p className="mt-0.5 truncate text-[11px] text-zinc-500">
                  Suppliers, Customers, Matches &amp; Posters
                </p>
              </div>
            </button>

            {/* Chat 2: Active Members Group (New Member Joining Alerts) */}
            <button
              type="button"
              onClick={() => {
                setActiveThread("group");
                if (unreadMemberAlerts > 0) onMarkAlertsRead();
              }}
              className={`flex w-full items-center gap-3 px-4 py-3.5 text-left transition ${
                activeThread === "group" ? "bg-[#2AABEE]/12" : "hover:bg-zinc-50"
              }`}
            >
              <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-gradient-to-br from-emerald-600 to-teal-700 text-white shadow-xs">
                <Users className="h-5 w-5" />
              </div>
              <div className="min-w-0 flex-1">
                <div className="flex items-center justify-between">
                  <span className="truncate text-xs font-bold text-zinc-900">
                    CC Phnom Penh Members
                  </span>
                  {unreadMemberAlerts > 0 && (
                    <span className="inline-flex h-5 min-w-5 items-center justify-center rounded-full bg-[#2AABEE] px-1.5 text-[10px] font-bold text-white">
                      {unreadMemberAlerts}
                    </span>
                  )}
                </div>
                <p className="mt-0.5 truncate text-[11px] text-emerald-700">
                  🎉 New Member Joining Alerts ({memberAlerts.length})
                </p>
              </div>
            </button>
          </div>

          <div className="border-t border-zinc-200 bg-zinc-50 p-3 text-[11px] text-zinc-500">
            <div className="font-semibold text-zinc-700">Webhook Security Policy</div>
            <p className="mt-0.5 leading-snug">
              Only <strong>Active Members</strong> can run Supplier/Customer search &amp; Poster
              commands on <code>@CCCambodiaAIBot</code>.
            </p>
          </div>
        </div>

        {/* Telegram Right Conversation Pane */}
        <div className="flex h-full flex-col bg-[#DDE7D8] md:col-span-8">
          {/* Chat Header */}
          <div className="flex items-center justify-between border-b border-zinc-200 bg-white px-5 py-3">
            {activeThread === "bot" ? (
              <div className="flex items-center gap-3">
                <div className="flex h-9 w-9 items-center justify-center rounded-full bg-[#2AABEE] text-white">
                  <Bot className="h-4 w-4" />
                </div>
                <div>
                  <div className="flex items-center gap-1.5 text-sm font-bold text-zinc-900">
                    CC Cambodia AI Business Bot
                    <span className="rounded bg-sky-50 px-1.5 py-0.5 text-[10px] font-semibold text-sky-700">
                      @CCCambodiaAIBot
                    </span>
                  </div>
                  <div className="text-[11px] text-emerald-600">
                    bot • webhook connected to /api/telegram/webhook
                  </div>
                </div>
              </div>
            ) : (
              <div className="flex items-center gap-3">
                <div className="flex h-9 w-9 items-center justify-center rounded-full bg-emerald-600 text-white">
                  <Bell className="h-4 w-4" />
                </div>
                <div>
                  <div className="text-sm font-bold text-zinc-900">
                    CC Phnom Penh — Active Members Group
                  </div>
                  <div className="text-[11px] text-zinc-500">
                    @cc_phnompenh_active • Automatic New Member Joining Alerts
                  </div>
                </div>
              </div>
            )}
          </div>

          {/* Chat Feed */}
          {activeThread === "bot" ? (
            <>
              <div
                className="flex-1 space-y-3 overflow-y-auto p-4"
                style={{
                  backgroundImage:
                    "radial-gradient(rgba(16, 185, 129, 0.08) 1px, transparent 1px)",
                  backgroundSize: "18px 18px",
                }}
              >
                {botMessages.map((m) => (
                  <div
                    key={m.id}
                    className={`flex ${m.sender === "me" ? "justify-end" : "justify-start"}`}
                  >
                    <div
                      className={`max-w-[85%] rounded-2xl px-3.5 py-2.5 text-xs shadow-xs ${
                        m.sender === "me"
                          ? "rounded-br-sm bg-[#EEFFDE] text-zinc-900"
                          : m.accessGranted === false
                            ? "rounded-bl-sm border border-rose-200 bg-rose-50 text-rose-950"
                            : "rounded-bl-sm bg-white text-zinc-900"
                      }`}
                    >
                      <div className="whitespace-pre-line leading-relaxed">{m.text}</div>

                      {/* Telegram Inline Keyboard Buttons for Matched Members */}
                      {m.matchedMembers && m.matchedMembers.length > 0 && (
                        <div className="mt-2.5 space-y-1.5 border-t border-zinc-100 pt-2">
                          {m.matchedMembers.map((mm) => (
                            <div
                              key={mm.id}
                              className="flex flex-wrap items-center justify-between gap-2 rounded-lg bg-sky-50/70 px-2.5 py-1.5"
                            >
                              <div className="min-w-0">
                                <div className="truncate font-bold text-zinc-900">
                                  {mm.companyName}
                                </div>
                                <div className="text-[10px] text-zinc-600">
                                  {mm.contactPerson} • {mm.telegramHandle} • {mm.city}
                                </div>
                              </div>
                              <div className="flex gap-1">
                                <button
                                  type="button"
                                  onClick={() => onSelectMemberById(mm.id)}
                                  className="rounded-md bg-white px-2 py-1 text-[10px] font-bold text-sky-700 ring-1 ring-sky-200 hover:bg-sky-100"
                                >
                                  Profile
                                </button>
                                <button
                                  type="button"
                                  onClick={() =>
                                    onSendTelegram(
                                      `${mm.contactPerson} (${mm.companyName})`,
                                      mm.telegramHandle,
                                      `Hi ${mm.contactPerson}, connecting via @CCCambodiaAIBot! I am ${currentMember.contactPerson} (${currentMember.companyName}). Would love to discuss a B2B collaboration.`,
                                      "Individual"
                                    )
                                  }
                                  className="rounded-md bg-[#2AABEE] px-2 py-1 text-[10px] font-bold text-white hover:bg-[#1e98d8]"
                                >
                                  DM on Telegram
                                </button>
                              </div>
                            </div>
                          ))}
                        </div>
                      )}

                      {/* Inline Poster inside Telegram Bot Reply */}
                      {m.poster && (
                        <div className="mt-3">
                          <PosterCanvasCard
                            poster={m.poster}
                            onShareTelegram={onSharePosterTelegram}
                            compact
                          />
                        </div>
                      )}

                      <div className="mt-1 flex items-center justify-end gap-1 text-[10px] text-zinc-400">
                        <span>{m.time}</span>
                        {m.sender === "me" && (
                          <CheckCheck className="h-3.5 w-3.5 text-[#2AABEE]" />
                        )}
                      </div>
                    </div>
                  </div>
                ))}
                {sending && (
                  <div className="inline-block rounded-xl bg-white/90 px-3 py-1.5 text-[11px] font-medium text-zinc-600 shadow-2xs">
                    @CCCambodiaAIBot is typing…
                  </div>
                )}
              </div>

              {/* Telegram Slash Command Tray */}
              {showCommands && (
                <div className="border-t border-zinc-200 bg-white px-3 py-2">
                  <div className="mb-1 text-[10px] font-bold tracking-wider text-zinc-400 uppercase">
                    Telegram Bot Commands
                  </div>
                  <div className="grid grid-cols-1 gap-1 sm:grid-cols-2">
                    {slashCommands.map((c) => (
                      <button
                        key={c.cmd}
                        type="button"
                        onClick={() => sendToMemberWebhook(c.cmd)}
                        className="flex flex-col rounded-lg px-2.5 py-1.5 text-left hover:bg-sky-50"
                      >
                        <span className="font-mono text-[11px] font-bold text-[#1A8CD8]">
                          {c.cmd}
                        </span>
                        <span className="text-[10px] text-zinc-500">{c.desc}</span>
                      </button>
                    ))}
                  </div>
                </div>
              )}

              {/* Telegram Input Bar */}
              <form
                onSubmit={(e) => {
                  e.preventDefault();
                  sendToMemberWebhook(input);
                }}
                className="flex items-center gap-2 border-t border-zinc-200 bg-white px-3 py-2.5"
              >
                <button
                  type="button"
                  onClick={() => setShowCommands((v) => !v)}
                  className="inline-flex items-center gap-1 rounded-xl bg-[#2AABEE]/10 px-2.5 py-2 text-xs font-bold text-[#1A8CD8] hover:bg-[#2AABEE]/20"
                  title="Bot commands"
                >
                  <Terminal className="h-3.5 w-3.5" /> /
                </button>
                <input
                  value={input}
                  onChange={(e) => setInput(e.target.value)}
                  placeholder="Write a Telegram message or /suppliers, /customers, /matches, /poster…"
                  className="flex-1 bg-transparent px-2 py-1.5 text-xs text-zinc-900 focus:outline-none"
                />
                <button
                  type="submit"
                  disabled={sending || !input.trim()}
                  className="inline-flex h-9 w-9 items-center justify-center rounded-full bg-[#2AABEE] text-white transition hover:bg-[#1e98d8] disabled:opacity-50"
                >
                  <Send className="h-4 w-4" />
                </button>
              </form>
            </>
          ) : (
            /* Group Thread: New Member Joining Alerts */
            <div
              className="flex-1 space-y-3 overflow-y-auto p-4"
              style={{
                backgroundImage:
                  "radial-gradient(rgba(16, 185, 129, 0.08) 1px, transparent 1px)",
                backgroundSize: "18px 18px",
              }}
            >
              <div className="mx-auto w-fit rounded-full bg-black/15 px-3 py-1 text-[10px] font-semibold text-white">
                Automatic New Member Joining Alerts • Cambodia Network
              </div>
              {memberAlerts.map((al) => (
                <div key={al.id} className="max-w-[90%] rounded-2xl rounded-bl-sm bg-white p-3.5 text-xs shadow-xs">
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-bold text-[#1A8CD8]">@CCCambodiaAIBot • Group Alert</span>
                    <span className="rounded bg-emerald-50 px-1.5 py-0.5 text-[10px] font-bold text-emerald-700">
                      {al.relatedCategory || "New Member"}
                    </span>
                  </div>
                  <div className="mt-1 font-bold text-zinc-900">{al.title}</div>
                  <p className="mt-1 whitespace-pre-line leading-relaxed text-zinc-700">
                    {al.message}
                  </p>
                  <div className="mt-2.5 flex flex-wrap items-center justify-between gap-2 border-t border-zinc-100 pt-2">
                    <span className="text-[10px] text-zinc-400">
                      {al.telegramChannel} • {al.deliveryMode}
                    </span>
                    <div className="flex gap-1.5">
                      {al.relatedMemberId && (
                        <button
                          type="button"
                          onClick={() => onSelectMemberById(al.relatedMemberId!)}
                          className="rounded-lg bg-zinc-100 px-2.5 py-1 text-[10px] font-bold text-zinc-800 hover:bg-zinc-200"
                        >
                          View Profile
                        </button>
                      )}
                      {al.relatedMemberName && (
                        <button
                          type="button"
                          disabled={welcomedIds[al.id]}
                          onClick={async () => {
                            await onSendTelegram(
                              al.relatedMemberName!,
                              al.telegramChannel,
                              `👋 Warm welcome to CorporateConnections Cambodia, ${al.relatedMemberName} (${al.relatedCompany || ""})! Looking forward to connecting — ${currentMember.contactPerson}, ${currentMember.companyName}.`,
                              "Group"
                            );
                            setWelcomedIds((p) => ({ ...p, [al.id]: true }));
                          }}
                          className={`rounded-lg px-2.5 py-1 text-[10px] font-bold text-white ${
                            welcomedIds[al.id]
                              ? "bg-emerald-600"
                              : "bg-[#2AABEE] hover:bg-[#1e98d8]"
                          }`}
                        >
                          {welcomedIds[al.id] ? "✓ Welcomed!" : "👋 Send Welcome"}
                        </button>
                      )}
                    </div>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

export function AdminTelegramInterface({
  activeAdmin,
  adminAlerts,
  discoveredLeads,
  onImportLead,
  onSendTelegram,
  onMarkAdminAlertsRead,
  onRefresh,
}: {
  activeAdmin: Administrator;
  adminAlerts: TelegramAlert[];
  discoveredLeads: DiscoveredLead[];
  onImportLead: (leadId: string) => Promise<void>;
  onSendTelegram: (
    recipientLabel: string,
    handle: string,
    message: string,
    channelType: "Individual" | "Group" | "Channel"
  ) => Promise<void>;
  onMarkAdminAlertsRead: () => Promise<void>;
  onRefresh: () => Promise<void>;
}) {
  const [activeThread, setActiveThread] = useState<"bot" | "alerts">("bot");
  const [input, setInput] = useState("");
  const [sending, setSending] = useState(false);
  const [showCommands, setShowCommands] = useState(false);
  const [importingId, setImportingId] = useState<string | null>(null);
  const [sentDrafts, setSentDrafts] = useState<Record<string, boolean>>({});
  const [testAlertSending, setTestAlertSending] = useState(false);

  const [messages, setMessages] = useState<TgAdminMsg[]>([
    {
      id: "tg-adm-init",
      sender: "bot",
      time: "08:35",
      text: `🛡️ CorporateConnections® Cambodia Admin Bot (@CCCambodiaAdminBot)\n\nAuthenticated Admin: ${activeAdmin.name} (${activeAdmin.telegramHandle}) • 1 of 3 Authorized Administrators.\n\nCommands:\n• /leads <industry> — Scout LinkedIn, Facebook & Cambodia communities\n• /draft <group or member> — Draft & send Telegram communications\n• /matches — Find Customer–Supplier intros\n• /alert <message> — Push instant alert to Admin Dashboard + Telegram\n• /status — Live 3-tier Member Database report`,
    },
  ]);

  const importedMap = new Map(discoveredLeads.map((l) => [l.id, Boolean(l.importedMemberId)]));
  const unreadAdminAlerts = adminAlerts.filter((a) => !a.read).length;

  const sendToAdminWebhook = async (text: string) => {
    const trimmed = text.trim();
    if (!trimmed || sending) return;

    setMessages((prev) => [
      ...prev,
      { id: `u-${Date.now()}`, sender: "me", text: trimmed, time: nowTimeLabel() },
    ]);
    setInput("");
    setShowCommands(false);
    setSending(true);

    try {
      const cleanUser = activeAdmin.telegramHandle.replace(/^@/, "");
      const res = await fetch("/api/telegram/admin-webhook", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          "x-cc-simulate": "true",
        },
        body: JSON.stringify({
          update_id: Date.now(),
          message: {
            text: trimmed,
            chat: { id: `admin-${activeAdmin.id}` },
            from: { username: cleanUser },
          },
        }),
      });
      const data = await res.json();
      setMessages((prev) => [
        ...prev,
        {
          id: `b-${Date.now()}`,
          sender: "bot",
          text: data.replyText || data.error || "No response.",
          time: nowTimeLabel(),
          discoveredLeads: data.agentResult?.discoveredLeads,
          draftMessage: data.agentResult?.draftMessage,
          matches: data.agentResult?.matches,
        },
      ]);
      await onRefresh();
    } finally {
      setSending(false);
    }
  };

  const triggerTestDashboardAlert = async () => {
    setTestAlertSending(true);
    try {
      await fetch("/api/alerts", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          audience: "admin",
          alertType: "admin_manual_alert",
          title: `Live Telegram Alert by ${activeAdmin.name}`,
          message: `🚨 Dashboard Alert synced to Telegram (@cc_cambodia_admins): Phnom Penh Executive Matching review ready for all 3 Administrators.`,
        }),
      });
      await onRefresh();
    } finally {
      setTestAlertSending(false);
    }
  };

  const adminSlashCommands = [
    { cmd: "/leads Logistics & Manufacturing", desc: "Search LinkedIn/Facebook Cambodia leads" },
    { cmd: "/draft Active Members Group", desc: "Draft Telegram broadcast for Active Members" },
    { cmd: "/draft Dara Pich", desc: "Draft individual Telegram follow-up" },
    { cmd: "/matches", desc: "Generate Customer–Supplier intros" },
    { cmd: "/alert New VIP Prospective CEO inquiry in Phnom Penh", desc: "Push instant Dashboard + Telegram alert" },
    { cmd: "/status", desc: "Live 3-tier Member Database health snapshot" },
  ];

  return (
    <div className="space-y-4">
      <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h2 className="font-serif text-2xl font-bold text-zinc-900">
            Admin Telegram Bot (@CCCambodiaAdminBot) &amp; Live Alerts Channel
          </h2>
          <p className="text-xs text-zinc-500">
            Control the Admin AI Agent directly via Telegram (<code>/api/telegram/admin-webhook</code>)
            and receive real-time Telegram alerts on the dashboard.
          </p>
        </div>
        <button
          type="button"
          onClick={triggerTestDashboardAlert}
          disabled={testAlertSending}
          className="inline-flex items-center gap-1.5 rounded-xl bg-zinc-900 px-3.5 py-2 text-xs font-bold text-[#FFD100] hover:bg-zinc-800"
        >
          <Bell className="h-3.5 w-3.5" />
          {testAlertSending ? "Pushing Alert…" : "Push Live Admin Telegram Alert"}
        </button>
      </div>

      {/* Authentic Dark-Accented Telegram Client for 3 Admins */}
      <div className="grid h-[650px] grid-cols-1 overflow-hidden rounded-2xl border border-zinc-300 bg-white shadow-md md:grid-cols-12">
        {/* Left Telegram Sidebar */}
        <div className="flex flex-col border-r border-zinc-200 bg-[#17212B] text-white md:col-span-4">
          <div className="flex items-center justify-between border-b border-white/10 px-4 py-3.5">
            <div className="flex items-center gap-2.5">
              <div className="flex h-8 w-8 items-center justify-center rounded-full bg-[#FFD100] text-xs font-black text-zinc-950">
                {activeAdmin.avatarInitials}
              </div>
              <div>
                <div className="text-xs font-bold">{activeAdmin.name}</div>
                <div className="text-[10px] text-sky-300">{activeAdmin.telegramHandle}</div>
              </div>
            </div>
            <span className="rounded-full bg-[#FFD100]/20 px-2 py-0.5 text-[10px] font-bold text-[#FFD100]">
              3-Admin
            </span>
          </div>

          <div className="flex-1 divide-y divide-white/5 overflow-y-auto">
            <button
              type="button"
              onClick={() => setActiveThread("bot")}
              className={`flex w-full items-center gap-3 px-4 py-3.5 text-left transition ${
                activeThread === "bot" ? "bg-[#2B5278]" : "hover:bg-white/5"
              }`}
            >
              <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-[#2AABEE] text-white">
                <Shield className="h-5 w-5" />
              </div>
              <div className="min-w-0 flex-1">
                <div className="flex items-center justify-between">
                  <span className="truncate text-xs font-bold">@CCCambodiaAdminBot</span>
                  <span className="rounded bg-white/15 px-1.5 py-0.5 text-[9px] font-bold uppercase">
                    Agent
                  </span>
                </div>
                <p className="mt-0.5 truncate text-[11px] text-zinc-300">
                  Leads, Broadcasts, Matches &amp; Alerts
                </p>
              </div>
            </button>

            <button
              type="button"
              onClick={() => {
                setActiveThread("alerts");
                if (unreadAdminAlerts > 0) onMarkAdminAlertsRead();
              }}
              className={`flex w-full items-center gap-3 px-4 py-3.5 text-left transition ${
                activeThread === "alerts" ? "bg-[#2B5278]" : "hover:bg-white/5"
              }`}
            >
              <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-amber-500 text-zinc-950">
                <Bell className="h-5 w-5" />
              </div>
              <div className="min-w-0 flex-1">
                <div className="flex items-center justify-between">
                  <span className="truncate text-xs font-bold">3-Admin Alerts Channel</span>
                  {unreadAdminAlerts > 0 && (
                    <span className="inline-flex h-5 min-w-5 items-center justify-center rounded-full bg-[#FFD100] px-1.5 text-[10px] font-black text-zinc-950">
                      {unreadAdminAlerts}
                    </span>
                  )}
                </div>
                <p className="mt-0.5 truncate text-[11px] text-amber-200">
                  @cc_cambodia_admins ({adminAlerts.length} alerts)
                </p>
              </div>
            </button>
          </div>

          <div className="border-t border-white/10 p-3 text-[11px] text-zinc-400">
            <div className="flex items-center gap-1 font-semibold text-zinc-200">
              <Lock className="h-3 w-3 text-[#FFD100]" /> Authorized Admin Handles
            </div>
            <div className="mt-1 font-mono text-[10px] text-sky-300">
              @sopheap_hin • @bo_samnang • @sachak_sambath
            </div>
          </div>
        </div>

        {/* Right Telegram Pane */}
        <div className="flex h-full flex-col bg-[#0E1621] text-white md:col-span-8">
          <div className="flex items-center justify-between border-b border-white/10 bg-[#17212B] px-5 py-3">
            {activeThread === "bot" ? (
              <div className="flex items-center gap-3">
                <div className="flex h-9 w-9 items-center justify-center rounded-full bg-[#2AABEE] text-white">
                  <Shield className="h-4 w-4" />
                </div>
                <div>
                  <div className="text-sm font-bold">
                    CC Cambodia Admin Agent Bot{" "}
                    <span className="ml-1 text-xs font-normal text-sky-300">
                      @CCCambodiaAdminBot
                    </span>
                  </div>
                  <div className="text-[11px] text-emerald-400">
                    online • operating as {activeAdmin.name}
                  </div>
                </div>
              </div>
            ) : (
              <div className="flex items-center gap-3">
                <div className="flex h-9 w-9 items-center justify-center rounded-full bg-amber-500 text-zinc-950">
                  <Bell className="h-4 w-4" />
                </div>
                <div>
                  <div className="text-sm font-bold">CC Cambodia — 3-Admin Alerts Channel</div>
                  <div className="text-[11px] text-zinc-400">
                    @cc_cambodia_admins • Synced live with Admin Dashboard
                  </div>
                </div>
              </div>
            )}
          </div>

          {activeThread === "bot" ? (
            <>
              <div className="flex-1 space-y-3 overflow-y-auto p-4">
                {messages.map((m) => (
                  <div
                    key={m.id}
                    className={`flex ${m.sender === "me" ? "justify-end" : "justify-start"}`}
                  >
                    <div
                      className={`max-w-[88%] rounded-2xl px-3.5 py-2.5 text-xs ${
                        m.sender === "me"
                          ? "rounded-br-sm bg-[#2B5278] text-white"
                          : "rounded-bl-sm bg-[#182533] text-zinc-100 ring-1 ring-white/5"
                      }`}
                    >
                      <div className="whitespace-pre-line leading-relaxed">{m.text}</div>

                      {/* Inline Lead Member Import Buttons inside Telegram */}
                      {m.discoveredLeads && m.discoveredLeads.length > 0 && (
                        <div className="mt-2.5 space-y-1.5 border-t border-white/10 pt-2">
                          {m.discoveredLeads.map((lead) => {
                            const imported =
                              importedMap.get(lead.id) || Boolean(lead.importedMemberId);
                            return (
                              <div
                                key={lead.id}
                                className="flex flex-wrap items-center justify-between gap-2 rounded-xl bg-black/25 px-3 py-2"
                              >
                                <div className="min-w-0">
                                  <div className="font-bold text-white">
                                    {lead.fullName} • {lead.companyName}
                                  </div>
                                  <div className="text-[10px] text-sky-300">
                                    {lead.source} • {lead.city} • {lead.confidenceScore}% Fit
                                  </div>
                                </div>
                                <button
                                  type="button"
                                  disabled={imported || importingId === lead.id}
                                  onClick={async () => {
                                    setImportingId(lead.id);
                                    try {
                                      await onImportLead(lead.id);
                                    } finally {
                                      setImportingId(null);
                                    }
                                  }}
                                  className={`inline-flex items-center gap-1 rounded-lg px-2.5 py-1 text-[10px] font-bold ${
                                    imported
                                      ? "bg-emerald-500/20 text-emerald-300"
                                      : "bg-[#2AABEE] text-white hover:bg-[#1e98d8]"
                                  }`}
                                >
                                  {imported ? (
                                    <>
                                      <Check className="h-3 w-3" /> Added as Lead Member
                                    </>
                                  ) : (
                                    <>
                                      <UserPlus className="h-3 w-3" /> Add as Lead Member
                                    </>
                                  )}
                                </button>
                              </div>
                            );
                          })}
                        </div>
                      )}

                      {/* Inline Broadcast Confirm Button inside Telegram */}
                      {m.draftMessage && (
                        <div className="mt-2.5 rounded-xl bg-black/30 p-3">
                          <div className="text-[10px] font-bold text-[#FFD100] uppercase">
                            Ready to Send → {m.draftMessage.channelType}:{" "}
                            {m.draftMessage.recipientLabel} ({m.draftMessage.recipientHandleOrId})
                          </div>
                          <p className="mt-1.5 whitespace-pre-line text-[11px] text-zinc-200">
                            {m.draftMessage.message}
                          </p>
                          <button
                            type="button"
                            disabled={sentDrafts[m.id]}
                            onClick={async () => {
                              if (!m.draftMessage) return;
                              await onSendTelegram(
                                m.draftMessage.recipientLabel,
                                m.draftMessage.recipientHandleOrId,
                                m.draftMessage.message,
                                m.draftMessage.channelType
                              );
                              setSentDrafts((p) => ({ ...p, [m.id]: true }));
                            }}
                            className={`mt-2 inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-[11px] font-bold ${
                              sentDrafts[m.id]
                                ? "bg-emerald-600 text-white"
                                : "bg-[#2AABEE] text-white hover:bg-[#1e98d8]"
                            }`}
                          >
                            {sentDrafts[m.id] ? (
                              <>
                                <Check className="h-3.5 w-3.5" /> Dispatched!
                              </>
                            ) : (
                              <>
                                <Send className="h-3.5 w-3.5" /> Confirm &amp; Send on Telegram
                              </>
                            )}
                          </button>
                        </div>
                      )}

                      {/* Inline Customer-Supplier Matches inside Telegram */}
                      {m.matches && m.matches.length > 0 && (
                        <div className="mt-2.5 space-y-1.5 border-t border-white/10 pt-2">
                          {m.matches.slice(0, 3).map((mt) => (
                            <div
                              key={mt.id}
                              className="flex flex-wrap items-center justify-between gap-2 rounded-lg bg-black/25 px-2.5 py-2"
                            >
                              <div>
                                <div className="font-bold text-white">
                                  {mt.supplierCompany} → {mt.customerCompany} ({mt.score}%)
                                </div>
                                <div className="text-[10px] text-zinc-400">
                                  {mt.supplierTelegram} ↔ {mt.customerTelegram}
                                </div>
                              </div>
                              <button
                                type="button"
                                onClick={() =>
                                  onSendTelegram(
                                    `${mt.supplierContact} ↔ ${mt.customerContact}`,
                                    mt.supplierTelegram,
                                    mt.suggestedIntro,
                                    "Individual"
                                  )
                                }
                                className="inline-flex items-center gap-1 rounded-md bg-emerald-600 px-2.5 py-1 text-[10px] font-bold text-white hover:bg-emerald-700"
                              >
                                <Handshake className="h-3 w-3" /> Send Intro
                              </button>
                            </div>
                          ))}
                        </div>
                      )}

                      <div className="mt-1 flex items-center justify-end gap-1 text-[10px] text-zinc-400">
                        <span>{m.time}</span>
                        {m.sender === "me" && <CheckCheck className="h-3.5 w-3.5 text-sky-400" />}
                      </div>
                    </div>
                  </div>
                ))}
                {sending && (
                  <div className="text-[11px] text-sky-300">
                    @CCCambodiaAdminBot is executing…
                  </div>
                )}
              </div>

              {showCommands && (
                <div className="border-t border-white/10 bg-[#17212B] px-3 py-2">
                  <div className="mb-1 text-[10px] font-bold tracking-wider text-zinc-400 uppercase">
                    Admin Bot Slash Commands
                  </div>
                  <div className="grid grid-cols-1 gap-1 sm:grid-cols-2">
                    {adminSlashCommands.map((c) => (
                      <button
                        key={c.cmd}
                        type="button"
                        onClick={() => sendToAdminWebhook(c.cmd)}
                        className="flex flex-col rounded-lg px-2.5 py-1.5 text-left hover:bg-white/10"
                      >
                        <span className="font-mono text-[11px] font-bold text-[#FFD100]">
                          {c.cmd}
                        </span>
                        <span className="text-[10px] text-zinc-400">{c.desc}</span>
                      </button>
                    ))}
                  </div>
                </div>
              )}

              <form
                onSubmit={(e) => {
                  e.preventDefault();
                  sendToAdminWebhook(input);
                }}
                className="flex items-center gap-2 border-t border-white/10 bg-[#17212B] px-3 py-2.5"
              >
                <button
                  type="button"
                  onClick={() => setShowCommands((v) => !v)}
                  className="inline-flex items-center gap-1 rounded-xl bg-white/10 px-2.5 py-2 text-xs font-bold text-[#FFD100] hover:bg-white/15"
                >
                  <Sparkles className="h-3.5 w-3.5" /> /
                </button>
                <input
                  value={input}
                  onChange={(e) => setInput(e.target.value)}
                  placeholder="Command @CCCambodiaAdminBot (/leads, /draft, /matches, /alert, /status)…"
                  className="flex-1 bg-transparent px-2 py-1.5 text-xs text-white placeholder:text-zinc-400 focus:outline-none"
                />
                <button
                  type="submit"
                  disabled={sending || !input.trim()}
                  className="inline-flex h-9 w-9 items-center justify-center rounded-full bg-[#2AABEE] text-white hover:bg-[#1e98d8] disabled:opacity-50"
                >
                  <Send className="h-4 w-4" />
                </button>
              </form>
            </>
          ) : (
            <div className="flex-1 space-y-3 overflow-y-auto p-4">
              <div className="mx-auto w-fit rounded-full bg-white/10 px-3 py-1 text-[10px] font-semibold text-zinc-300">
                Real-Time Admin Alerts • Synced to Dashboard &amp; Telegram
              </div>
              {adminAlerts.map((al) => (
                <div
                  key={al.id}
                  className="rounded-2xl rounded-bl-sm bg-[#182533] p-4 text-xs ring-1 ring-white/10"
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-bold text-[#FFD100]">{al.title}</span>
                    <span className="rounded bg-white/10 px-2 py-0.5 text-[10px] text-sky-300">
                      {al.alertType.replace(/_/g, " ")}
                    </span>
                  </div>
                  <p className="mt-1.5 whitespace-pre-line leading-relaxed text-zinc-200">
                    {al.message}
                  </p>
                  <div className="mt-2 text-[10px] text-zinc-400">
                    {al.telegramChannel} • {al.deliveryMode}
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
