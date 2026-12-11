"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import {
  Search,
  Sunrise,
  Image as ImageIcon,
  Calendar,
  User,
  Send,
  Bell,
  BellOff,
  ExternalLink,
  Lock,
  ShieldCheck,
  Shield,
  Sparkles,
  Check,
  RefreshCw,
  ArrowUpRight,
  CheckCircle2,
  Bot,
  CheckCheck,
} from "lucide-react";
import { searchMembersByRole } from "@/lib/matching";
import {
  Administrator,
  Industry,
  Member,
  PosterSpec,
  StoreState,
} from "@/lib/types";
import { CategoryBadge } from "./CategoryBadge";
import { PosterCanvasCard } from "./PosterCanvasCard";

interface TelegramWebAppApi {
  initData: string;
  ready: () => void;
  expand: () => void;
  openLink?: (url: string) => void;
  openTelegramLink?: (url: string) => void;
  HapticFeedback?: {
    impactOccurred: (style: "light" | "medium" | "heavy") => void;
  };
}

declare global {
  interface Window {
    Telegram?: {
      WebApp?: TelegramWebAppApi;
    };
  }
}

type MiniTab = "bot" | "find" | "opps" | "events" | "me";

interface MiniBotMessage {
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
  poster?: PosterSpec;
}

export function TelegramMiniAppClient() {
  const [data, setData] = useState<StoreState | null>(null);
  const [isInsideTelegram, setIsInsideTelegram] = useState(false);
  const [verifiedByTg, setVerifiedByTg] = useState(false);
  const [previewHandle, setPreviewHandle] = useState("@sokha_chan");
  const [activeMember, setActiveMember] = useState<Member | null>(null);
  const [activeAdmin, setActiveAdmin] = useState<Administrator | null>(null);
  const [tab, setTab] = useState<MiniTab>("bot");
  const [botSubTab, setBotSubTab] = useState<"chat" | "posters">("chat");
  const [botInput, setBotInput] = useState("");
  const [botSending, setBotSending] = useState(false);
  const [botMessages, setBotMessages] = useState<MiniBotMessage[]>([
    {
      id: "mini-bot-welcome",
      sender: "bot",
      time: "Now",
      accessGranted: true,
      text: "🇰🇭 Welcome to CC Cambodia AI Business Bot (@CCCambodiaAIBot)!\n\nAsk me to find Cambodia Suppliers or Customers, match partners, or create a shareable PNG poster for your Telegram groups.",
    },
  ]);
  const [toast, setToast] = useState<string | null>(null);

  // Find tab state
  const [findRole, setFindRole] = useState<"supplier" | "customer">("supplier");
  const [findQuery, setFindQuery] = useState("");
  const [sentMap, setSentMap] = useState<Record<string, boolean>>({});

  // Opportunities tab state
  const [oppSector, setOppSector] = useState<"All" | Industry>("All");
  const [savingAlert, setSavingAlert] = useState(false);
  const [scanningOpps, setScanningOpps] = useState(false);

  // Poster tab state
  const [generatingPoster, setGeneratingPoster] = useState(false);
  const [latestPoster, setLatestPoster] = useState<PosterSpec | null>(null);

  // Event RSVP state
  const [rsvpingId, setRsvpingId] = useState<string | null>(null);

  const showToast = (msg: string) => {
    setToast(msg);
    setTimeout(() => setToast(null), 2800);
  };

  const haptic = () => {
    try {
      window.Telegram?.WebApp?.HapticFeedback?.impactOccurred("light");
    } catch {
      // ignore outside Telegram
    }
  };

  const loadState = useCallback(async () => {
    const res = await fetch("/api/state", { cache: "no-store" });
    if (res.ok) {
      const json = (await res.json()) as StoreState;
      setData(json);
      return json;
    }
    return null;
  }, []);

  const authenticateMiniApp = useCallback(
    async (handleOverride?: string) => {
      const wa = typeof window !== "undefined" ? window.Telegram?.WebApp : undefined;
      const initData = wa?.initData || "";
      if (wa && initData) {
        setIsInsideTelegram(true);
        wa.ready();
        wa.expand();
      } else if (wa) {
        wa.ready();
        wa.expand();
      }

      const res = await fetch("/api/telegram/mini-app-auth", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(
          initData
            ? { initData }
            : { previewHandle: handleOverride || previewHandle }
        ),
      });

      if (res.ok) {
        const auth = await res.json();
        setVerifiedByTg(Boolean(auth.verifiedByTelegram));
        setActiveAdmin(auth.admin || null);
        setActiveMember(auth.member || null);
      }
    },
    [previewHandle]
  );

  useEffect(() => {
    loadState().then(() => {
      authenticateMiniApp();
    });
  }, [loadState, authenticateMiniApp]);

  if (!data) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-[#0F1722] text-white">
        <div className="text-center">
          <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-2xl bg-[#FFD100] font-serif text-lg font-black text-zinc-950">
            CC
          </div>
          <p className="mt-3 text-xs font-semibold text-sky-300">
            Opening CC Cambodia Telegram Mini App…
          </p>
        </div>
      </div>
    );
  }

  const effectiveMember: Member =
    activeMember ||
    data.members.find((m) => m.telegramHandle.toLowerCase() === previewHandle.toLowerCase()) ||
    data.members[0];

  const isActiveMember =
    effectiveMember.category === "Active Member" || Boolean(activeAdmin);

  const memberSub = data.opportunitySubscriptions?.[effectiveMember.id] || null;
  const alertsOn = Boolean(memberSub?.enabled);

  // Open external links cleanly inside Telegram WebApp or browser
  const openExternal = (url: string) => {
    const wa = window.Telegram?.WebApp;
    if (wa?.openLink && isInsideTelegram) {
      wa.openLink(url);
    } else {
      window.open(url, "_blank", "noopener,noreferrer");
    }
  };

  const openTelegramDm = (handle: string) => {
    const clean = handle.replace(/^@/, "");
    const url = `https://t.me/${clean}`;
    const wa = window.Telegram?.WebApp;
    if (wa?.openTelegramLink && isInsideTelegram) {
      wa.openTelegramLink(url);
    } else {
      window.open(url, "_blank", "noopener,noreferrer");
    }
  };

  // Search results for Find tab
  const otherMembers = data.members.filter((m) => m.id !== effectiveMember.id);
  const effectiveSearchQuery =
    findQuery.trim() ||
    (findRole === "supplier"
      ? effectiveMember.supplierNeeds.join(" ")
      : effectiveMember.productsServices.join(" "));
  const searchResults = searchMembersByRole(
    otherMembers,
    effectiveSearchQuery,
    findRole
  ).slice(0, 8);
  const correctedTerms = Array.from(
    new Set(searchResults.flatMap((r) => r.correctedTerms))
  );

  // Opportunities filtered by sector
  const oppSectors = Array.from(
    new Set([
      ...data.members.map((m) => m.industry).filter((i) => i !== "Unclassified"),
      ...(data.opportunities || []).map((o) => o.sector),
    ])
  ).sort() as Industry[];

  const visibleOpps = (data.opportunities || []).filter((o) =>
    oppSector === "All" ? true : o.sector === oppSector
  );

  const handleToggle6AmAlert = async () => {
    haptic();
    setSavingAlert(true);
    try {
      const nextEnabled = !alertsOn;
      const sectors: Industry[] =
        memberSub?.sectors?.length
          ? memberSub.sectors
          : effectiveMember.industry !== "Unclassified"
            ? [effectiveMember.industry]
            : ["Technology", "Logistics"];

      const res = await fetch("/api/opportunities", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          memberId: effectiveMember.id,
          enabled: nextEnabled,
          sectors,
          channel: "Telegram & Dashboard",
        }),
      });
      if (res.ok) {
        await loadState();
        showToast(
          nextEnabled
            ? `6:00 AM ICT Telegram alerts enabled (${sectors.join(", ")})`
            : "6:00 AM Telegram alerts paused."
        );
      }
    } finally {
      setSavingAlert(false);
    }
  };

  const handleSendMiniBotMessage = async (promptText: string) => {
    const trimmed = promptText.trim();
    if (!trimmed || botSending) return;
    haptic();

    const timeLabel = new Date().toLocaleTimeString([], {
      hour: "2-digit",
      minute: "2-digit",
    });

    setBotMessages((prev) => [
      ...prev,
      { id: `u-${Date.now()}`, sender: "me", text: trimmed, time: timeLabel },
    ]);
    setBotInput("");
    setBotSending(true);

    try {
      const senderHandle = (
        activeAdmin?.telegramHandle || effectiveMember.telegramHandle
      ).replace(/^@/, "");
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
            chat: { id: effectiveMember.telegramChatId || "100200399", type: "private" },
            from: {
              id: effectiveMember.telegramChatId || "100200399",
              username: senderHandle,
              first_name: activeAdmin?.name || effectiveMember.contactPerson,
            },
          },
        }),
      });
      const json = await res.json();
      if (json.agentResult?.poster) {
        setLatestPoster(json.agentResult.poster);
      }
      setBotMessages((prev) => [
        ...prev,
        {
          id: `b-${Date.now()}`,
          sender: "bot",
          text: json.replyText || json.error || "No response from bot.",
          time: new Date().toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" }),
          accessGranted: Boolean(json.accessGranted),
          matchedMembers: json.agentResult?.matchedMembers,
          poster: json.agentResult?.poster,
        },
      ]);
      await loadState();
    } finally {
      setBotSending(false);
    }
  };

  const handleGeneratePoster = async (prompt: string) => {
    haptic();
    setGeneratingPoster(true);
    try {
      const res = await fetch("/api/member-agent", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          memberId: effectiveMember.id,
          message: prompt,
        }),
      });
      const json = await res.json();
      if (res.ok && json.poster) {
        setLatestPoster(json.poster);
        await loadState();
        showToast("Poster created! Download PNG or send to Telegram.");
      } else {
        showToast(json.message || json.error || "Active Member required.");
      }
    } finally {
      setGeneratingPoster(false);
    }
  };

  const handleSharePoster = async (
    poster: PosterSpec,
    targetHandle: string,
    targetLabel: string,
    channelType: "Individual" | "Group",
    pngDataUrl?: string
  ) => {
    haptic();
    const caption = `🎨 ${poster.headline}\n\n${poster.subheadline}\n\n${poster.ctaText} — ${poster.companyName}`;
    await fetch("/api/telegram/send-photo", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        channelType,
        recipientLabel: targetLabel,
        recipientHandleOrId: targetHandle,
        caption,
        pngDataUrl,
        sentBy: effectiveMember.contactPerson,
        posterId: poster.id,
      }),
    });
    await loadState();
    showToast(`Poster sent to ${targetLabel} on Telegram!`);
  };

  const handleConfirmEventSeat = async (eventId: string) => {
    haptic();
    setRsvpingId(eventId);
    try {
      const res = await fetch(`/api/events/${eventId}/rsvp`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          memberId: effectiveMember.id,
          status: "Confirmed",
        }),
      });
      if (res.ok) {
        await loadState();
        showToast("Seat confirmed & Chapter Directors notified on Telegram!");
      }
    } finally {
      setRsvpingId(null);
    }
  };

  const handleRunAdminScan = async () => {
    haptic();
    setScanningOpps(true);
    try {
      const res = await fetch("/api/cron/opportunities", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          triggeredBy: `Telegram Mini App Admin (${activeAdmin?.name || "Admin"})`,
        }),
      });
      if (res.ok) {
        await loadState();
        showToast("6:00 AM AI Opportunity scan completed!");
      }
    } finally {
      setScanningOpps(false);
    }
  };

  const activePosterToShow = latestPoster || data.posters?.[0] || null;
  const adminAlerts = (data.telegramAlerts || []).filter((a) => a.audience === "admin");

  return (
    <div className="min-h-screen bg-[#0D131A] sm:py-6">
      {/* Desktop Browser Preview Frame (full-screen native on mobile inside Telegram!) */}
      <div className="mx-auto flex min-h-screen w-full max-w-md flex-col overflow-hidden bg-[#F5F7FA] shadow-2xl sm:min-h-[820px] sm:rounded-[32px] sm:border sm:border-white/15">
        {/* Top Telegram Mini App Bar */}
        <header className="sticky top-0 z-30 bg-[#17212B] px-4 pt-3.5 pb-3 text-white">
          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-2.5">
              <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-[#FFD100] font-serif text-sm font-black text-zinc-950">
                CC
              </div>
              <div>
                <div className="flex items-center gap-1.5 text-xs font-extrabold tracking-wide">
                  CC Cambodia Mini App
                  {verifiedByTg && (
                    <span className="rounded bg-emerald-500/20 px-1.5 py-0.5 text-[9px] font-bold text-emerald-300">
                      TG Verified
                    </span>
                  )}
                </div>
                <div className="text-[11px] text-sky-300">
                  {activeAdmin
                    ? `Admin: ${activeAdmin.name} (${activeAdmin.telegramHandle})`
                    : `${effectiveMember.contactPerson} • ${effectiveMember.telegramHandle}`}
                </div>
              </div>
            </div>

            <Link
              href="/"
              className="inline-flex items-center gap-1 rounded-lg bg-white/10 px-2.5 py-1.5 text-[10px] font-bold text-zinc-200 hover:bg-white/20"
            >
              Web Hub <ArrowUpRight className="h-3 w-3" />
            </Link>
          </div>

          {/* Browser Preview Switcher (Hidden automatically when running inside real Telegram!) */}
          {!isInsideTelegram && (
            <div className="mt-2.5 flex items-center justify-between gap-2 rounded-xl bg-white/8 px-2.5 py-1.5 text-[10px]">
              <span className="font-semibold text-zinc-300">Preview TG User:</span>
              <select
                value={previewHandle}
                onChange={(e) => {
                  const next = e.target.value;
                  setPreviewHandle(next);
                  authenticateMiniApp(next);
                }}
                className="flex-1 rounded-lg bg-[#0E1621] px-2 py-1 text-[11px] font-semibold text-white focus:outline-none"
              >
                <option value="@sokha_chan">@sokha_chan (Active • Mekong Logistics)</option>
                <option value="@lotus_digital">@lotus_digital (Active • Lotus Digital)</option>
                <option value="@dara_emerald">@dara_emerald (Prospective Member)</option>
                <option value="@nary_tonleagro">@nary_tonleagro (Lead Member)</option>
                <option value="@sopheap_hin">@sopheap_hin (Admin 1 • Sopheap Hin)</option>
              </select>
            </div>
          )}
        </header>

        {/* Scrollable Mini App Body */}
        <main className="flex-1 space-y-4 overflow-y-auto p-4 pb-24">
          {/* TAB 1: CC CAMBODIA AI BUSINESS BOT CHAT + QUICK POSTERS */}
          {tab === "bot" && (
            <div className="space-y-3">
              {/* Sub-mode switcher: AI Bot Chat vs Quick Posters */}
              <div className="grid grid-cols-2 gap-1.5 rounded-xl bg-zinc-200/80 p-1 text-xs">
                <button
                  type="button"
                  onClick={() => {
                    haptic();
                    setBotSubTab("chat");
                  }}
                  className={`inline-flex items-center justify-center gap-1.5 rounded-lg py-2 font-bold transition ${
                    botSubTab === "chat"
                      ? "bg-[#2AABEE] text-white shadow-xs"
                      : "text-zinc-700"
                  }`}
                >
                  <Bot className="h-3.5 w-3.5" /> AI Business Bot
                </button>
                <button
                  type="button"
                  onClick={() => {
                    haptic();
                    setBotSubTab("posters");
                  }}
                  className={`inline-flex items-center justify-center gap-1.5 rounded-lg py-2 font-bold transition ${
                    botSubTab === "posters"
                      ? "bg-zinc-900 text-[#FFD100] shadow-xs"
                      : "text-zinc-700"
                  }`}
                >
                  <ImageIcon className="h-3.5 w-3.5" /> Poster Studio
                </button>
              </div>

              {botSubTab === "chat" ? (
                <div className="flex flex-col overflow-hidden rounded-2xl border border-zinc-200 bg-[#DDE7D8] shadow-xs">
                  {/* Bot Status Header */}
                  <div className="flex items-center justify-between border-b border-zinc-200 bg-white px-3.5 py-2.5">
                    <div className="flex items-center gap-2">
                      <div className="flex h-8 w-8 items-center justify-center rounded-full bg-[#2AABEE] text-white">
                        <Bot className="h-4 w-4" />
                      </div>
                      <div>
                        <div className="text-xs font-bold text-zinc-900">
                          CC Cambodia AI Business Bot
                        </div>
                        <div className="text-[10px] text-emerald-600">
                          @CCCambodiaAIBot •{" "}
                          {isActiveMember
                            ? "Active Member Verified"
                            : `${effectiveMember.category} (Locked)`}
                        </div>
                      </div>
                    </div>
                    {isActiveMember ? (
                      <ShieldCheck className="h-4 w-4 text-emerald-600" />
                    ) : (
                      <Lock className="h-4 w-4 text-amber-600" />
                    )}
                  </div>

                  {/* Quick Tap Command Chips */}
                  <div className="flex gap-1.5 overflow-x-auto border-b border-zinc-200/70 bg-white/90 px-3 py-2">
                    {(activeAdmin
                      ? [
                          "/leads Logistics",
                          "/draft Active Members",
                          "/status",
                          "/suppliers tax consultation",
                          "/poster Business spotlight",
                        ]
                      : [
                          "/suppliers tax consultation",
                          "/customers digital solution",
                          "/matches",
                          "/poster Business spotlight",
                          "/poster Invite friends",
                        ]
                    ).map((cmd) => (
                      <button
                        key={cmd}
                        type="button"
                        onClick={() => handleSendMiniBotMessage(cmd)}
                        className="shrink-0 rounded-full bg-sky-50 px-2.5 py-1 font-mono text-[10px] font-bold text-sky-800 ring-1 ring-sky-200 hover:bg-[#2AABEE] hover:text-white"
                      >
                        {cmd}
                      </button>
                    ))}
                  </div>

                  {/* Chat Bubbles */}
                  <div
                    className="max-h-[400px] min-h-[300px] space-y-2.5 overflow-y-auto p-3"
                    style={{
                      backgroundImage:
                        "radial-gradient(rgba(16, 185, 129, 0.08) 1px, transparent 1px)",
                      backgroundSize: "16px 16px",
                    }}
                  >
                    {botMessages.map((msg) => (
                      <div
                        key={msg.id}
                        className={`flex ${msg.sender === "me" ? "justify-end" : "justify-start"}`}
                      >
                        <div
                          className={`max-w-[90%] rounded-2xl px-3 py-2 text-[11px] shadow-2xs ${
                            msg.sender === "me"
                              ? "rounded-br-sm bg-[#EEFFDE] text-zinc-900"
                              : msg.accessGranted === false
                                ? "rounded-bl-sm border border-rose-200 bg-rose-50 text-rose-950"
                                : "rounded-bl-sm bg-white text-zinc-900"
                          }`}
                        >
                          <div className="whitespace-pre-line leading-relaxed">{msg.text}</div>

                          {msg.matchedMembers && msg.matchedMembers.length > 0 && (
                            <div className="mt-2 space-y-1.5 border-t border-zinc-100 pt-2">
                              {msg.matchedMembers.slice(0, 3).map((mm) => (
                                <div
                                  key={mm.id}
                                  className="flex items-center justify-between gap-2 rounded-lg bg-sky-50/70 px-2 py-1.5"
                                >
                                  <div className="min-w-0">
                                    <div className="truncate font-bold text-zinc-900">
                                      {mm.companyName}
                                    </div>
                                    <div className="truncate text-[10px] text-zinc-600">
                                      {mm.contactPerson} • {mm.telegramHandle}
                                    </div>
                                  </div>
                                  <button
                                    type="button"
                                    onClick={() => openTelegramDm(mm.telegramHandle)}
                                    className="shrink-0 rounded-md bg-[#2AABEE] px-2 py-1 text-[10px] font-bold text-white"
                                  >
                                    DM
                                  </button>
                                </div>
                              ))}
                            </div>
                          )}

                          {msg.poster && (
                            <div className="mt-2.5">
                              <PosterCanvasCard
                                poster={msg.poster}
                                onShareTelegram={handleSharePoster}
                                compact
                              />
                            </div>
                          )}

                          <div className="mt-1 flex items-center justify-end gap-1 text-[9px] text-zinc-400">
                            <span>{msg.time}</span>
                            {msg.sender === "me" && (
                              <CheckCheck className="h-3 w-3 text-[#2AABEE]" />
                            )}
                          </div>
                        </div>
                      </div>
                    ))}
                    {botSending && (
                      <div className="inline-block rounded-xl bg-white/90 px-2.5 py-1 text-[10px] font-semibold text-zinc-600">
                        @CCCambodiaAIBot is typing…
                      </div>
                    )}
                  </div>

                  {/* Message Composer */}
                  <form
                    onSubmit={(e) => {
                      e.preventDefault();
                      handleSendMiniBotMessage(botInput);
                    }}
                    className="flex items-center gap-2 border-t border-zinc-200 bg-white px-2.5 py-2"
                  >
                    <input
                      value={botInput}
                      onChange={(e) => setBotInput(e.target.value)}
                      placeholder="Message @CCCambodiaAIBot (/suppliers, /customers, /poster)…"
                      className="flex-1 bg-transparent px-2 py-1 text-xs text-zinc-900 focus:outline-none"
                    />
                    <button
                      type="submit"
                      disabled={botSending || !botInput.trim()}
                      className="inline-flex h-8 w-8 items-center justify-center rounded-full bg-[#2AABEE] text-white disabled:opacity-50"
                    >
                      <Send className="h-3.5 w-3.5" />
                    </button>
                  </form>
                </div>
              ) : !isActiveMember ? (
                <div className="rounded-2xl border border-amber-200 bg-white p-6 text-center">
                  <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-2xl bg-amber-50 text-amber-700">
                    <Lock className="h-6 w-6" />
                  </div>
                  <h2 className="mt-3 font-serif text-lg font-bold text-zinc-900">
                    Active Members Only
                  </h2>
                  <p className="mt-1.5 text-xs leading-relaxed text-zinc-600">
                    AI Poster creation and Telegram `sendPhoto` sharing are exclusive to{" "}
                    <strong>Active Members</strong> of CorporateConnections Cambodia. Your current
                    tier is <strong>{effectiveMember.category}</strong>.
                  </p>
                </div>
              ) : (
                <>
                  <div className="rounded-2xl border border-zinc-200 bg-white p-3.5">
                    <div className="flex items-center justify-between">
                      <div className="text-xs font-bold text-zinc-900">
                        1-Tap Executive Poster Generator
                      </div>
                      <span className="inline-flex items-center gap-1 text-[10px] font-bold text-emerald-700">
                        <ShieldCheck className="h-3 w-3" /> Active Unlocked
                      </span>
                    </div>
                    <div className="mt-2.5 grid grid-cols-3 gap-1.5">
                      <button
                        type="button"
                        disabled={generatingPoster}
                        onClick={() =>
                          handleGeneratePoster("Create a business spotlight poster for my company")
                        }
                        className="rounded-xl bg-zinc-900 py-2 text-[11px] font-bold text-white"
                      >
                        Spotlight
                      </button>
                      <button
                        type="button"
                        disabled={generatingPoster}
                        onClick={() =>
                          handleGeneratePoster("Create a poster looking for suppliers and partners")
                        }
                        className="rounded-xl bg-emerald-700 py-2 text-[11px] font-bold text-white"
                      >
                        Suppliers
                      </button>
                      <button
                        type="button"
                        disabled={generatingPoster}
                        onClick={() =>
                          handleGeneratePoster("Create an executive invitation poster for my friends")
                        }
                        className="rounded-xl bg-amber-600 py-2 text-[11px] font-bold text-white"
                      >
                        Invite Friend
                      </button>
                    </div>
                  </div>

                  {activePosterToShow && (
                    <PosterCanvasCard
                      key={activePosterToShow.id}
                      poster={activePosterToShow}
                      onShareTelegram={handleSharePoster}
                      compact
                    />
                  )}
                </>
              )}
            </div>
          )}

          {/* TAB 2: FIND SUPPLIERS & CUSTOMERS */}
          {tab === "find" && (
            <div className="space-y-3.5">
              <div className="grid grid-cols-2 gap-1.5 rounded-xl bg-zinc-200/80 p-1 text-xs">
                <button
                  type="button"
                  onClick={() => {
                    haptic();
                    setFindRole("supplier");
                  }}
                  className={`rounded-lg py-2 font-bold transition ${
                    findRole === "supplier"
                      ? "bg-emerald-700 text-white shadow-xs"
                      : "text-zinc-700"
                  }`}
                >
                  Find Suppliers (Buy)
                </button>
                <button
                  type="button"
                  onClick={() => {
                    haptic();
                    setFindRole("customer");
                  }}
                  className={`rounded-lg py-2 font-bold transition ${
                    findRole === "customer"
                      ? "bg-amber-600 text-white shadow-xs"
                      : "text-zinc-700"
                  }`}
                >
                  Find Customers (Sell)
                </button>
              </div>

              <div className="relative">
                <Search className="pointer-events-none absolute top-2.5 left-3 h-4 w-4 text-zinc-400" />
                <input
                  value={findQuery}
                  onChange={(e) => setFindQuery(e.target.value)}
                  placeholder={
                    findRole === "supplier"
                      ? 'Need supplier? e.g. "Tax consultation", "Solar"…'
                      : 'Sell solution? e.g. "Digital solution", "Bookkeeping"…'
                  }
                  className="w-full rounded-xl border border-zinc-200 bg-white py-2.5 pr-3 pl-9 text-xs text-zinc-900 shadow-2xs focus:border-[#2AABEE] focus:outline-none"
                />
              </div>

              <div className="flex flex-wrap gap-1.5">
                {(findRole === "supplier"
                  ? ["Tax consultation", "Bookkeeping", "Digital & AI", "Solar rooftop", "Cold-chain"]
                  : ["Digital solution", "Bookkeeping", "AI solutions", "Cold-chain", "Export packaging"]
                ).map((chip) => (
                  <button
                    key={chip}
                    type="button"
                    onClick={() => {
                      haptic();
                      setFindQuery(chip);
                    }}
                    className={`rounded-full px-2.5 py-1 text-[11px] font-semibold ${
                      findQuery.toLowerCase() === chip.toLowerCase()
                        ? "bg-[#2AABEE] text-white"
                        : "bg-white text-zinc-700 ring-1 ring-zinc-200"
                    }`}
                  >
                    {chip}
                  </button>
                ))}
              </div>

              {correctedTerms.length > 0 && (
                <div className="inline-flex items-center gap-1 rounded-full bg-indigo-50 px-2.5 py-1 text-[11px] font-semibold text-indigo-700">
                  <Sparkles className="h-3 w-3" /> Smart match: {correctedTerms.join(", ")}
                </div>
              )}

              <div className="space-y-3">
                {searchResults.map(({ member: m, matchPercent, matchedOn }) => {
                  const key = `${findRole}-${m.id}`;
                  return (
                    <div
                      key={m.id}
                      className="rounded-2xl border border-zinc-200 bg-white p-3.5 shadow-2xs"
                    >
                      <div className="flex items-center justify-between gap-2">
                        <span
                          className={`rounded-full px-2 py-0.5 text-[10px] font-bold ${
                            findRole === "supplier"
                              ? "bg-emerald-50 text-emerald-800"
                              : "bg-amber-50 text-amber-800"
                          }`}
                        >
                          {matchPercent}% {findRole === "supplier" ? "Supplier" : "Customer"}
                        </span>
                        <CategoryBadge category={m.category} size="xs" />
                      </div>
                      <h3 className="mt-2 text-sm font-bold text-zinc-900">{m.companyName}</h3>
                      <p className="text-[11px] text-zinc-500">
                        {m.contactPerson} • {m.city} •{" "}
                        <span className="font-semibold text-sky-700">{m.telegramHandle}</span>
                      </p>
                      <div className="mt-2 rounded-lg bg-zinc-50 p-2 text-[11px] font-medium text-zinc-700">
                        {matchedOn[0] || m.industry}
                      </div>
                      <div className="mt-2.5 flex gap-2">
                        <button
                          type="button"
                          onClick={() => openTelegramDm(m.telegramHandle)}
                          className="flex-1 rounded-xl bg-[#2AABEE] py-2 text-[11px] font-bold text-white hover:bg-[#1e98d8]"
                        >
                          Open TG Chat
                        </button>
                        <button
                          type="button"
                          onClick={async () => {
                            haptic();
                            await fetch("/api/telegram/send", {
                              method: "POST",
                              headers: { "Content-Type": "application/json" },
                              body: JSON.stringify({
                                channelType: "Individual",
                                recipientLabel: `${m.contactPerson} (${m.companyName})`,
                                recipientHandleOrId: m.telegramHandle,
                                message: `Hi ${m.contactPerson}, I found ${m.companyName} in the CC Cambodia Mini App (${findQuery || matchedOn[0]}). Let's connect — ${effectiveMember.contactPerson} (${effectiveMember.companyName}).`,
                                sentBy: effectiveMember.contactPerson,
                                sentByRole: "Active Member",
                              }),
                            });
                            setSentMap((p) => ({ ...p, [key]: true }));
                            showToast(`Intro sent to ${m.telegramHandle}!`);
                          }}
                          className="flex-1 rounded-xl bg-zinc-900 py-2 text-[11px] font-bold text-white"
                        >
                          {sentMap[key] ? "✓ Sent!" : "Quick Intro"}
                        </button>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          )}

          {/* TAB 2: DAILY 6 AM CAMBODIA BUSINESS OPPORTUNITIES */}
          {tab === "opps" && (
            <div className="space-y-3.5">
              <div className="rounded-2xl bg-gradient-to-br from-[#17212B] to-[#0F2A22] p-4 text-white">
                <div className="flex items-center justify-between gap-2">
                  <div>
                    <div className="text-[10px] font-bold tracking-widest text-[#FFD100] uppercase">
                      Daily 6:00 AM ICT AI Digest
                    </div>
                    <h2 className="mt-0.5 font-serif text-lg font-bold">
                      Cambodia Opportunities
                    </h2>
                  </div>
                  <button
                    type="button"
                    disabled={savingAlert}
                    onClick={handleToggle6AmAlert}
                    className={`inline-flex items-center gap-1 rounded-xl px-3 py-2 text-[11px] font-bold ${
                      alertsOn
                        ? "bg-emerald-500 text-zinc-950"
                        : "bg-white/15 text-white ring-1 ring-white/20"
                    }`}
                  >
                    {alertsOn ? (
                      <>
                        <Bell className="h-3.5 w-3.5" /> 6 AM ON
                      </>
                    ) : (
                      <>
                        <BellOff className="h-3.5 w-3.5" /> Alert Me
                      </>
                    )}
                  </button>
                </div>
                <p className="mt-1.5 text-[11px] text-zinc-300">
                  Brief opportunities by Cambodia member sector with direct source links.
                </p>
              </div>

              <div className="flex gap-1.5 overflow-x-auto pb-1">
                <button
                  type="button"
                  onClick={() => setOppSector("All")}
                  className={`shrink-0 rounded-full px-3 py-1 text-[11px] font-bold ${
                    oppSector === "All"
                      ? "bg-zinc-900 text-white"
                      : "bg-white text-zinc-700 ring-1 ring-zinc-200"
                  }`}
                >
                  All Sectors
                </button>
                {oppSectors.map((sec) => (
                  <button
                    key={sec}
                    type="button"
                    onClick={() => setOppSector(sec)}
                    className={`shrink-0 rounded-full px-3 py-1 text-[11px] font-semibold ${
                      oppSector === sec
                        ? "bg-zinc-900 text-white"
                        : "bg-white text-zinc-700 ring-1 ring-zinc-200"
                    }`}
                  >
                    {sec}
                  </button>
                ))}
              </div>

              <div className="space-y-3">
                {visibleOpps.map((o) => (
                  <div
                    key={o.id}
                    className="rounded-2xl border border-zinc-200 bg-white p-3.5 shadow-2xs"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="rounded-full bg-zinc-900 px-2 py-0.5 text-[10px] font-bold text-[#FFD100]">
                        {o.sector}
                      </span>
                      <span className="text-[10px] font-medium text-zinc-500">{o.province}</span>
                    </div>
                    <h3 className="mt-2 font-serif text-sm font-bold text-zinc-900">{o.title}</h3>
                    <p className="mt-1 text-[11px] leading-relaxed text-zinc-600">{o.brief}</p>
                    <button
                      type="button"
                      onClick={() => openExternal(o.sourceUrl)}
                      className="mt-2.5 inline-flex w-full items-center justify-center gap-1.5 rounded-xl bg-sky-50 py-2 text-[11px] font-bold text-sky-800 ring-1 ring-sky-200 hover:bg-sky-100"
                    >
                      Read Source: {o.sourceName} <ExternalLink className="h-3 w-3" />
                    </button>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* TAB 4: CAMBODIA CHAPTER EVENTS */}
          {tab === "events" && (
            <div className="space-y-3">
              <div className="text-xs font-bold tracking-wide text-zinc-500 uppercase">
                Upcoming Cambodia Chapter Events
              </div>
              {(data.events || []).map((ev) => {
                const confirmed = ev.rsvps.some((r) => r.memberId === effectiveMember.id);
                return (
                  <div
                    key={ev.id}
                    className="rounded-2xl border border-zinc-200 bg-white p-4 shadow-2xs"
                  >
                    <div className="flex items-center justify-between text-[11px]">
                      <span className="rounded-full bg-amber-100 px-2 py-0.5 font-bold text-amber-900">
                        {ev.chapter}
                      </span>
                      <span className="font-semibold text-zinc-500">
                        {ev.rsvps.length}/{ev.capacity} seats
                      </span>
                    </div>
                    <h3 className="mt-2 font-serif text-base font-bold text-zinc-900">
                      {ev.title}
                    </h3>
                    <p className="mt-1 text-[11px] text-zinc-600">
                      🗓 {ev.dateIso} • {ev.timeLabel}
                    </p>
                    <p className="text-[11px] text-zinc-500">📍 {ev.venue}</p>
                    <button
                      type="button"
                      disabled={rsvpingId === ev.id}
                      onClick={() => handleConfirmEventSeat(ev.id)}
                      className={`mt-3 inline-flex w-full items-center justify-center gap-1.5 rounded-xl py-2.5 text-xs font-bold ${
                        confirmed
                          ? "bg-emerald-50 text-emerald-800 ring-1 ring-emerald-200"
                          : "bg-zinc-900 text-white"
                      }`}
                    >
                      <Check className="h-3.5 w-3.5" />
                      {confirmed ? "Seat Confirmed ✓" : "Confirm My Seat"}
                    </button>
                  </div>
                );
              })}
            </div>
          )}

          {/* TAB 5: PROFILE & 3-ADMIN QUICK CONTROLS */}
          {tab === "me" && (
            <div className="space-y-3.5">
              <div className="rounded-2xl border border-zinc-200 bg-white p-4">
                <div className="flex items-center justify-between">
                  <CategoryBadge category={effectiveMember.category} />
                  <span className="text-xs font-bold text-sky-700">
                    {effectiveMember.telegramHandle}
                  </span>
                </div>
                <h2 className="mt-2.5 font-serif text-lg font-bold text-zinc-900">
                  {effectiveMember.companyName}
                </h2>
                <p className="text-xs text-zinc-600">
                  {effectiveMember.contactPerson} • {effectiveMember.roleTitle} •{" "}
                  {effectiveMember.city}
                </p>
                <div className="mt-3 grid grid-cols-2 gap-2 text-[11px]">
                  <div className="rounded-xl bg-emerald-50 p-2.5">
                    <div className="font-bold text-emerald-800">Supplies</div>
                    <div className="mt-0.5 text-zinc-700">
                      {effectiveMember.productsServices[0] || "—"}
                    </div>
                  </div>
                  <div className="rounded-xl bg-amber-50 p-2.5">
                    <div className="font-bold text-amber-800">Needs</div>
                    <div className="mt-0.5 text-zinc-700">
                      {effectiveMember.supplierNeeds[0] || "—"}
                    </div>
                  </div>
                </div>
              </div>

              {activeAdmin && (
                <div className="space-y-2.5 rounded-2xl border border-zinc-900 bg-[#17212B] p-4 text-white">
                  <div className="flex items-center justify-between">
                    <span className="inline-flex items-center gap-1.5 text-xs font-bold text-[#FFD100]">
                      <Shield className="h-4 w-4" /> 3-Admin Quick Console ({activeAdmin.name})
                    </span>
                  </div>
                  <button
                    type="button"
                    disabled={scanningOpps}
                    onClick={handleRunAdminScan}
                    className="inline-flex w-full items-center justify-center gap-1.5 rounded-xl bg-[#FFD100] py-2 text-xs font-bold text-zinc-950"
                  >
                    <RefreshCw className={`h-3.5 w-3.5 ${scanningOpps ? "animate-spin" : ""}`} />
                    {scanningOpps ? "Running 6 AM AI Scan…" : "Trigger 6:00 AM Opportunities Scan"}
                  </button>
                  <div className="space-y-1.5 pt-1">
                    <div className="text-[10px] font-bold tracking-wider text-zinc-400 uppercase">
                      Latest Admin Alerts ({adminAlerts.length})
                    </div>
                    {adminAlerts.slice(0, 3).map((al) => (
                      <div key={al.id} className="rounded-lg bg-white/8 p-2.5 text-[11px]">
                        <div className="font-bold text-amber-300">{al.title}</div>
                        <div className="mt-0.5 text-zinc-300">{al.message}</div>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              <Link
                href="/"
                className="flex w-full items-center justify-center gap-2 rounded-2xl bg-zinc-900 py-3 text-xs font-bold text-white"
              >
                <Send className="h-3.5 w-3.5 text-[#FFD100]" />
                Open Full CorporateConnections® Web Hub
              </Link>
            </div>
          )}
        </main>

        {/* Native-Style Telegram Mini App Bottom Tab Bar */}
        <nav className="sticky bottom-0 z-30 grid grid-cols-5 border-t border-zinc-200 bg-white/95 px-1 py-2 backdrop-blur-md">
          {[
            { id: "bot" as const, label: "AI Bot", icon: Bot },
            { id: "find" as const, label: "Find", icon: Search },
            { id: "opps" as const, label: "6 AM Opps", icon: Sunrise },
            { id: "events" as const, label: "Events", icon: Calendar },
            { id: "me" as const, label: activeAdmin ? "Admin" : "Me", icon: User },
          ].map((item) => {
            const Icon = item.icon;
            const active = tab === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => {
                  haptic();
                  setTab(item.id);
                }}
                className={`flex flex-col items-center gap-0.5 rounded-xl py-1 text-[10px] font-bold transition ${
                  active ? "text-[#1A8CD8]" : "text-zinc-500 hover:text-zinc-900"
                }`}
              >
                <Icon className={`h-5 w-5 ${active ? "text-[#2AABEE]" : ""}`} />
                <span>{item.label}</span>
              </button>
            );
          })}
        </nav>

        {/* Mini App Toast */}
        {toast && (
          <div className="fixed bottom-20 left-1/2 z-50 flex w-[90%] max-w-sm -translate-x-1/2 items-center gap-2 rounded-xl bg-zinc-900 px-3.5 py-2.5 text-xs font-semibold text-white shadow-xl">
            <CheckCircle2 className="h-4 w-4 shrink-0 text-emerald-400" />
            <span>{toast}</span>
          </div>
        )}
      </div>
    </div>
  );
}
