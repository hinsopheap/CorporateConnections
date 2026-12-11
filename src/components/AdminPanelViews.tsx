"use client";

import { useState } from "react";
import {
  Bot,
  Search,
  Send,
  UserPlus,
  Check,
  Shield,
  Sparkles,
  Radio,
  Lock,
  ShieldCheck,
  Handshake,
  Zap,
  Globe,
  ClipboardList,
  Bell,
  Upload,
  Download,
  Play,
} from "lucide-react";
import {
  AdminAuditEntry,
  Administrator,
  AutomationRule,
  DiscoveredLead,
  Member,
  MemberCategory,
  OutreachLog,
  SupplierCustomerMatch,
  TelegramAlert,
  WebhookEventLog,
} from "@/lib/types";
import { CategoryBadge, SourceBadge } from "./CategoryBadge";

interface TelegramGroupInfo {
  id: string;
  name: string;
  handle: string;
  type: "Group" | "Channel";
  memberCount: number;
  categoryScope: string;
}

interface AdminChatMessage {
  id: string;
  role: "user" | "assistant";
  text: string;
  discoveredLeads?: DiscoveredLead[];
  draftMessage?: {
    channelType: "Individual" | "Group" | "Channel";
    recipientLabel: string;
    recipientHandleOrId: string;
    message: string;
  };
  matches?: SupplierCustomerMatch[];
}

export function AdminStripBanner({
  administrators,
  activeAdmin,
  adminAlerts,
  onSelectAdmin,
  onOpenAdminTelegram,
  onMarkAdminAlertsRead,
}: {
  administrators: Administrator[];
  activeAdmin: Administrator;
  adminAlerts: TelegramAlert[];
  onSelectAdmin: (id: Administrator["id"]) => void;
  onOpenAdminTelegram: () => void;
  onMarkAdminAlertsRead: () => Promise<void>;
}) {
  const unreadCount = adminAlerts.filter((a) => !a.read).length;
  const latestAlert = adminAlerts[0];

  return (
    <div className="space-y-3">
      <div className="flex flex-col gap-3 rounded-2xl border border-zinc-900/15 bg-gradient-to-r from-[#111315] via-[#1C1F26] to-[#1E1B4B] p-4 text-white sm:flex-row sm:items-center sm:justify-between">
        <div className="flex items-center gap-3">
          <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-[#FFD100]/15 text-[#FFD100] ring-1 ring-[#FFD100]/30">
            <Shield className="h-5 w-5" />
          </div>
          <div>
            <div className="text-[10px] font-bold tracking-widest text-[#FFD100] uppercase">
              3-Administrator AI Operations Console
            </div>
            <div className="text-sm font-bold">
              Active Operator: {activeAdmin.name}{" "}
              <span className="font-normal text-zinc-300">({activeAdmin.roleLevel})</span>
            </div>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-1.5">
          {administrators.map((adm, idx) => (
            <button
              key={adm.id}
              type="button"
              onClick={() => onSelectAdmin(adm.id)}
              className={`inline-flex items-center gap-1.5 rounded-xl px-3 py-1.5 text-xs font-semibold transition ${
                activeAdmin.id === adm.id
                  ? "bg-[#FFD100] text-zinc-950 shadow-sm"
                  : "bg-white/10 text-zinc-200 hover:bg-white/20"
              }`}
            >
              <span className="inline-flex h-4 w-4 items-center justify-center rounded-full bg-black/20 text-[10px] font-bold">
                {idx + 1}
              </span>
              {adm.name}
            </button>
          ))}
        </div>
      </div>

      {/* Real-Time Admin Telegram Alert Dashboard Strip */}
      {latestAlert && (
        <div className="flex flex-col gap-3 rounded-2xl border border-amber-200 bg-amber-50/70 px-4 py-3 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex items-start gap-2.5">
            <div className="mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-amber-500 text-zinc-950">
              <Bell className="h-4 w-4" />
            </div>
            <div className="text-xs">
              <div className="flex flex-wrap items-center gap-2">
                <span className="font-bold text-zinc-900">
                  Admin Telegram Alert ({latestAlert.telegramChannel})
                </span>
                {unreadCount > 0 && (
                  <span className="rounded-full bg-rose-600 px-2 py-0.5 text-[10px] font-bold text-white">
                    {unreadCount} Unread
                  </span>
                )}
              </div>
              <p className="mt-0.5 text-zinc-700">{latestAlert.message}</p>
            </div>
          </div>
          <div className="flex shrink-0 items-center gap-2">
            {unreadCount > 0 && (
              <button
                type="button"
                onClick={onMarkAdminAlertsRead}
                className="rounded-lg border border-amber-300 bg-white px-3 py-1.5 text-[11px] font-semibold text-zinc-700 hover:bg-amber-100"
              >
                Mark Read
              </button>
            )}
            <button
              type="button"
              onClick={onOpenAdminTelegram}
              className="inline-flex items-center gap-1.5 rounded-lg bg-[#2AABEE] px-3 py-1.5 text-[11px] font-bold text-white hover:bg-[#1e98d8]"
            >
              <Send className="h-3.5 w-3.5" /> Open Admin Telegram
            </button>
          </div>
        </div>
      )}
    </div>
  );
}

export function AdminAgentView({
  activeAdmin,
  discoveredLeads,
  adminAuditLog,
  onImportLead,
  onSendTelegram,
}: {
  activeAdmin: Administrator;
  discoveredLeads: DiscoveredLead[];
  adminAuditLog: AdminAuditEntry[];
  onImportLead: (leadId: string) => Promise<void>;
  onSendTelegram: (
    recipientLabel: string,
    handle: string,
    message: string,
    channelType: "Individual" | "Group" | "Channel"
  ) => Promise<void>;
}) {
  const [input, setInput] = useState("");
  const [loading, setLoading] = useState(false);
  const [importingId, setImportingId] = useState<string | null>(null);
  const [sentDrafts, setSentDrafts] = useState<Record<string, boolean>>({});
  const [editedDrafts, setEditedDrafts] = useState<Record<string, string>>({});

  const [messages, setMessages] = useState<AdminChatMessage[]>([
    {
      id: "adm-welcome",
      role: "assistant",
      text: `Admin AI Agent ready for ${activeAdmin.name} (${activeAdmin.roleLevel}). I can:\n1. Search LinkedIn, Facebook & online communities for executive Member Leads and add them under Lead Member.\n2. Draft & send Telegram messages to individual members, groups, or channels.\n3. Match Customers & Suppliers across the Member Database and dispatch warm introductions.`,
    },
  ]);

  const importedMap = new Map(discoveredLeads.map((l) => [l.id, Boolean(l.importedMemberId)]));

  const runPrompt = async (promptText: string) => {
    const trimmed = promptText.trim();
    if (!trimmed || loading) return;

    setMessages((prev) => [...prev, { id: `u-${Date.now()}`, role: "user", text: trimmed }]);
    setInput("");
    setLoading(true);

    try {
      const res = await fetch("/api/admin-agent", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          adminId: activeAdmin.id,
          message: trimmed,
        }),
      });
      const data = await res.json();
      setMessages((prev) => [
        ...prev,
        {
          id: `a-${Date.now()}`,
          role: "assistant",
          text: data.reply || data.error || "Unable to complete request.",
          discoveredLeads: data.discoveredLeads,
          draftMessage: data.draftMessage,
          matches: data.matches,
        },
      ]);
    } finally {
      setLoading(false);
    }
  };

  const quickCommands = [
    "Search LinkedIn and Facebook leads in Logistics, Manufacturing, and F&B",
    "Search online communities for Finance and Technology executive leads",
    "Draft a Telegram group message for Active Members",
    "Write an individual Telegram message to Dara Pich",
    "Match customers and suppliers across our members",
  ];

  return (
    <div className="grid grid-cols-1 gap-5 lg:grid-cols-3">
      {/* Main Conversational Admin Agent */}
      <div className="flex h-[calc(100vh-290px)] min-h-[540px] flex-col overflow-hidden rounded-2xl border border-zinc-200 bg-white shadow-sm lg:col-span-2">
        <div className="flex flex-wrap gap-1.5 border-b border-zinc-100 bg-zinc-50 px-4 py-3">
          {quickCommands.map((cmd) => (
            <button
              key={cmd}
              type="button"
              onClick={() => runPrompt(cmd)}
              className="rounded-full bg-white px-3 py-1 text-[11px] font-medium text-zinc-700 ring-1 ring-zinc-200 transition hover:bg-zinc-900 hover:text-white"
            >
              {cmd}
            </button>
          ))}
        </div>

        <div className="flex-1 space-y-4 overflow-y-auto p-5">
          {messages.map((msg) => (
            <div
              key={msg.id}
              className={`flex ${msg.role === "user" ? "justify-end" : "justify-start"}`}
            >
              <div
                className={`max-w-2xl space-y-3 rounded-2xl px-4 py-3 text-sm ${
                  msg.role === "user"
                    ? "bg-zinc-900 text-white"
                    : "border border-zinc-200 bg-zinc-50 text-zinc-800"
                }`}
              >
                <div className="whitespace-pre-line leading-relaxed">
                  {msg.text.replace(/\*\*/g, "")}
                </div>

                {/* Discovered Leads from LinkedIn / Facebook / Online Communities */}
                {msg.discoveredLeads && msg.discoveredLeads.length > 0 && (
                  <div className="space-y-2.5 pt-1">
                    {msg.discoveredLeads.map((lead) => {
                      const alreadyImported =
                        importedMap.get(lead.id) || Boolean(lead.importedMemberId);
                      return (
                        <div
                          key={lead.id}
                          className="rounded-xl border border-indigo-200/80 bg-white p-3.5 text-xs shadow-2xs"
                        >
                          <div className="flex flex-wrap items-center justify-between gap-2">
                            <div className="flex items-center gap-2">
                              <SourceBadge source={lead.source} />
                              <span className="rounded bg-emerald-50 px-1.5 py-0.5 text-[10px] font-bold text-emerald-700">
                                {lead.confidenceScore}% Fit
                              </span>
                              <span className="text-[11px] text-zinc-500">
                                Est. {lead.annualRevenueEstimate}
                              </span>
                            </div>
                            <button
                              type="button"
                              disabled={alreadyImported || importingId === lead.id}
                              onClick={async () => {
                                setImportingId(lead.id);
                                try {
                                  await onImportLead(lead.id);
                                } finally {
                                  setImportingId(null);
                                }
                              }}
                              className={`inline-flex items-center gap-1 rounded-lg px-3 py-1.5 text-[11px] font-bold transition ${
                                alreadyImported
                                  ? "bg-emerald-50 text-emerald-700"
                                  : "bg-indigo-600 text-white hover:bg-indigo-700"
                              }`}
                            >
                              {alreadyImported ? (
                                <>
                                  <Check className="h-3.5 w-3.5" /> Added as Lead Member
                                </>
                              ) : importingId === lead.id ? (
                                "Adding…"
                              ) : (
                                <>
                                  <UserPlus className="h-3.5 w-3.5" /> Add as Lead Member
                                </>
                              )}
                            </button>
                          </div>
                          <div className="mt-2 font-bold text-zinc-900">
                            {lead.fullName} — {lead.roleTitle}, {lead.companyName}
                          </div>
                          <div className="text-[11px] text-zinc-500">
                            {lead.industry} • {lead.city} • {lead.communityName}
                          </div>
                          <p className="mt-1.5 text-[11px] leading-relaxed text-zinc-600">
                            {lead.summary}
                          </p>
                        </div>
                      );
                    })}
                  </div>
                )}

                {/* Draft Telegram Communication Card */}
                {msg.draftMessage && (
                  <div className="rounded-xl border border-sky-200 bg-white p-3.5 text-xs">
                    <div className="flex items-center justify-between">
                      <span className="font-bold text-zinc-900">
                        Draft {msg.draftMessage.channelType}: {msg.draftMessage.recipientLabel}
                      </span>
                      <span className="text-[11px] font-semibold text-sky-700">
                        {msg.draftMessage.recipientHandleOrId}
                      </span>
                    </div>
                    <textarea
                      rows={5}
                      value={editedDrafts[msg.id] ?? msg.draftMessage.message}
                      onChange={(e) =>
                        setEditedDrafts((prev) => ({ ...prev, [msg.id]: e.target.value }))
                      }
                      className="mt-2 w-full rounded-lg border border-zinc-200 bg-zinc-50 p-2.5 text-xs text-zinc-800 focus:border-zinc-900 focus:bg-white focus:outline-none"
                    />
                    <div className="mt-2 flex justify-end">
                      <button
                        type="button"
                        disabled={sentDrafts[msg.id]}
                        onClick={async () => {
                          if (!msg.draftMessage) return;
                          const finalText = editedDrafts[msg.id] ?? msg.draftMessage.message;
                          await onSendTelegram(
                            msg.draftMessage.recipientLabel,
                            msg.draftMessage.recipientHandleOrId,
                            finalText,
                            msg.draftMessage.channelType
                          );
                          setSentDrafts((prev) => ({ ...prev, [msg.id]: true }));
                        }}
                        className={`inline-flex items-center gap-1.5 rounded-lg px-3.5 py-1.5 text-xs font-bold text-white transition ${
                          sentDrafts[msg.id]
                            ? "bg-emerald-600"
                            : "bg-sky-600 hover:bg-sky-700"
                        }`}
                      >
                        {sentDrafts[msg.id] ? (
                          <>
                            <Check className="h-3.5 w-3.5" /> Sent to Telegram!
                          </>
                        ) : (
                          <>
                            <Send className="h-3.5 w-3.5" /> Send via Telegram
                          </>
                        )}
                      </button>
                    </div>
                  </div>
                )}

                {/* Customer-Supplier Matches */}
                {msg.matches && msg.matches.length > 0 && (
                  <div className="space-y-2 pt-1">
                    {msg.matches.map((mt) => (
                      <div
                        key={mt.id}
                        className="rounded-xl border border-emerald-200 bg-white p-3 text-xs"
                      >
                        <div className="flex items-center justify-between font-bold text-zinc-900">
                          <span>
                            {mt.supplierCompany} → {mt.customerCompany}
                          </span>
                          <span className="text-emerald-700">{mt.score}%</span>
                        </div>
                        <p className="mt-1 text-[11px] text-zinc-600">{mt.rationale}</p>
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
                          className="mt-2 inline-flex items-center gap-1 rounded-lg bg-zinc-900 px-2.5 py-1 text-[11px] font-semibold text-white hover:bg-zinc-800"
                        >
                          <Handshake className="h-3 w-3" /> Send Warm Telegram Intro
                        </button>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </div>
          ))}
          {loading && (
            <div className="text-xs font-medium text-zinc-500">
              Admin Agent ({activeAdmin.name}) is executing…
            </div>
          )}
        </div>

        <form
          onSubmit={(e) => {
            e.preventDefault();
            runPrompt(input);
          }}
          className="flex items-center gap-2 border-t border-zinc-200 p-3"
        >
          <Bot className="h-4 w-4 text-zinc-500" />
          <input
            value={input}
            onChange={(e) => setInput(e.target.value)}
            placeholder={`Ask Admin Agent as ${activeAdmin.name} (search leads, draft Telegram message, match members)…`}
            className="flex-1 rounded-xl border border-zinc-200 bg-zinc-50 px-3.5 py-2 text-xs focus:border-zinc-900 focus:bg-white focus:outline-none"
          />
          <button
            type="submit"
            disabled={loading || !input.trim()}
            className="inline-flex items-center gap-1.5 rounded-xl bg-zinc-900 px-4 py-2 text-xs font-bold text-white hover:bg-zinc-800 disabled:opacity-50"
          >
            <Sparkles className="h-3.5 w-3.5" /> Run
          </button>
        </form>
      </div>

      {/* Right Column: 3-Administrator Audit Trail */}
      <div className="rounded-2xl border border-zinc-200 bg-white p-5">
        <div className="flex items-center gap-2">
          <ClipboardList className="h-4 w-4 text-zinc-700" />
          <h3 className="text-sm font-bold text-zinc-900">3-Admin Activity &amp; Audit Log</h3>
        </div>
        <p className="mt-1 text-xs text-zinc-500">
          Every Agent command, Lead Member import, category change, and Telegram broadcast is
          logged with the responsible Administrator.
        </p>

        <div className="mt-4 max-h-[470px] space-y-3 overflow-y-auto pr-1">
          {adminAuditLog.slice(0, 15).map((entry) => (
            <div
              key={entry.id}
              className="rounded-xl border border-zinc-100 bg-zinc-50/70 p-3 text-xs"
            >
              <div className="flex items-center justify-between gap-2">
                <span className="font-bold text-zinc-900">{entry.adminName}</span>
                <span className="rounded bg-zinc-200/70 px-1.5 py-0.5 text-[10px] font-semibold text-zinc-700">
                  {entry.action}
                </span>
              </div>
              <p className="mt-1 text-[11px] leading-relaxed text-zinc-600">{entry.detail}</p>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}

export function AdminLeadDiscoveryView({
  leads,
  onImportLead,
}: {
  leads: DiscoveredLead[];
  onImportLead: (leadId: string) => Promise<void>;
}) {
  const [query, setQuery] = useState("");
  const [source, setSource] = useState<"All" | "LinkedIn" | "Facebook" | "Online Community">("All");
  const [importingId, setImportingId] = useState<string | null>(null);

  const filtered = leads.filter((l) => {
    if (source !== "All" && l.source !== source) return false;
    if (query.trim()) {
      const q = query.toLowerCase();
      return `${l.fullName} ${l.companyName} ${l.industry} ${l.city} ${l.communityName} ${l.summary}`
        .toLowerCase()
        .includes(q);
    }
    return true;
  });

  return (
    <div className="space-y-5">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h2 className="font-serif text-2xl font-bold text-zinc-900">
            Cambodia Lead Discovery — LinkedIn, Facebook &amp; Online Communities
          </h2>
          <p className="text-xs text-zinc-500">
            Strictly scoped to Cambodia-based businesses &amp; executives. Add verified prospects
            directly under <strong>Lead Member</strong>.
          </p>
        </div>
        <div className="flex flex-wrap gap-1.5">
          {(["All", "LinkedIn", "Facebook", "Online Community"] as const).map((src) => (
            <button
              key={src}
              type="button"
              onClick={() => setSource(src)}
              className={`rounded-xl px-3 py-1.5 text-xs font-semibold transition ${
                source === src
                  ? "bg-zinc-900 text-white"
                  : "bg-white text-zinc-700 ring-1 ring-zinc-200 hover:bg-zinc-50"
              }`}
            >
              {src}
            </button>
          ))}
        </div>
      </div>

      <div className="relative">
        <Search className="pointer-events-none absolute top-2.5 left-3.5 h-4 w-4 text-zinc-400" />
        <input
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          placeholder="Search leads by industry, city, company, or community (e.g. logistics, solar, cashew, fintech)…"
          className="w-full rounded-xl border border-zinc-200 bg-white py-2.5 pr-4 pl-10 text-xs focus:border-zinc-900 focus:outline-none"
        />
      </div>

      <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
        {filtered.map((lead) => {
          const imported = Boolean(lead.importedMemberId);
          return (
            <div
              key={lead.id}
              className="flex flex-col justify-between rounded-2xl border border-zinc-200 bg-white p-5 shadow-2xs"
            >
              <div>
                <div className="flex items-center justify-between gap-2">
                  <div className="flex items-center gap-2">
                    <SourceBadge source={lead.source} />
                    <span className="rounded-full bg-emerald-50 px-2 py-0.5 text-[11px] font-bold text-emerald-700">
                      {lead.confidenceScore}% Executive Fit
                    </span>
                  </div>
                  <span className="text-xs font-medium text-zinc-500">
                    {lead.annualRevenueEstimate}
                  </span>
                </div>

                <h3 className="mt-3 text-base font-bold text-zinc-900">{lead.fullName}</h3>
                <p className="text-xs font-medium text-zinc-600">
                  {lead.roleTitle} • {lead.companyName}
                </p>
                <div className="mt-1 flex items-center gap-1.5 text-[11px] text-zinc-500">
                  <Globe className="h-3 w-3" /> {lead.communityName} • {lead.city}
                </div>

                <p className="mt-2.5 text-xs leading-relaxed text-zinc-600">{lead.summary}</p>

                <div className="mt-3 flex flex-wrap gap-1.5">
                  {lead.productsServices.map((p) => (
                    <span
                      key={p}
                      className="rounded-md bg-zinc-100 px-2 py-0.5 text-[11px] text-zinc-700"
                    >
                      {p}
                    </span>
                  ))}
                </div>
              </div>

              <div className="mt-4 flex items-center justify-between border-t border-zinc-100 pt-3">
                <span className="text-xs font-medium text-sky-700">
                  {lead.telegramHandle || "No Telegram yet"}
                </span>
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
                  className={`inline-flex items-center gap-1.5 rounded-xl px-3.5 py-2 text-xs font-bold transition ${
                    imported
                      ? "bg-emerald-50 text-emerald-800 ring-1 ring-emerald-200"
                      : "bg-indigo-600 text-white hover:bg-indigo-700"
                  }`}
                >
                  {imported ? (
                    <>
                      <Check className="h-3.5 w-3.5" /> In Database (Lead Member)
                    </>
                  ) : importingId === lead.id ? (
                    "Adding…"
                  ) : (
                    <>
                      <UserPlus className="h-3.5 w-3.5" /> Add to DB as Lead Member
                    </>
                  )}
                </button>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}

export function AdminDatabaseView({
  members,
  activeAdminId,
  onSelectMember,
  onRefresh,
  onToast,
}: {
  members: Member[];
  activeAdminId: string;
  onSelectMember: (m: Member) => void;
  onRefresh: () => Promise<void>;
  onToast?: (msg: string) => void;
}) {
  const [catFilter, setCatFilter] = useState<"All" | MemberCategory>("All");
  const [q, setQ] = useState("");
  const [updatingId, setUpdatingId] = useState<string | null>(null);
  const [showCsvPanel, setShowCsvPanel] = useState(false);
  const [csvText, setCsvText] = useState("");
  const [csvDefaultCategory, setCsvDefaultCategory] = useState<MemberCategory>("Lead Member");
  const [importingCsv, setImportingCsv] = useState(false);
  const [csvResult, setCsvResult] = useState<string | null>(null);

  const handleCsvFile = (file?: File) => {
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      setCsvText(String(reader.result || ""));
    };
    reader.readAsText(file);
  };

  const handleImportCsv = async () => {
    if (!csvText.trim()) return;
    setImportingCsv(true);
    setCsvResult(null);
    try {
      const res = await fetch("/api/members/import", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          csvText,
          adminId: activeAdminId,
          defaultCategory: csvDefaultCategory,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setCsvResult(`Error: ${data.error || "Import failed."}`);
      } else {
        const msg = `Imported ${data.importedCount} Cambodia member(s) (${data.skippedDuplicates} duplicates skipped).`;
        setCsvResult(msg);
        setCsvText("");
        await onRefresh();
        onToast?.(msg);
      }
    } finally {
      setImportingCsv(false);
    }
  };

  const filtered = members.filter((m) => {
    if (catFilter !== "All" && m.category !== catFilter) return false;
    if (q.trim()) {
      const s = q.toLowerCase();
      return `${m.contactPerson} ${m.companyName} ${m.telegramHandle} ${m.industry} ${m.city}`
        .toLowerCase()
        .includes(s);
    }
    return true;
  });

  const handleCategoryChange = async (memberId: string, nextCategory: MemberCategory) => {
    setUpdatingId(memberId);
    try {
      await fetch(`/api/members/${memberId}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          category: nextCategory,
          adminId: activeAdminId,
        }),
      });
      await onRefresh();
    } finally {
      setUpdatingId(null);
    }
  };

  return (
    <div className="space-y-4">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h2 className="font-serif text-2xl font-bold text-zinc-900">
            Member Database &amp; 3-Category Access Control
          </h2>
          <p className="text-xs text-zinc-500">
            Promote <strong>Lead Member</strong> → <strong>Prospective Member</strong> →{" "}
            <strong>Active Member</strong> to immediately unlock Telegram AI Bot access.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <a
            href="/api/members/export"
            className="inline-flex items-center gap-1.5 rounded-xl border border-zinc-200 bg-white px-3 py-1.5 text-xs font-semibold text-zinc-700 hover:bg-zinc-50"
          >
            <Download className="h-3.5 w-3.5" /> Export CSV
          </a>
          <button
            type="button"
            onClick={() => setShowCsvPanel((v) => !v)}
            className="inline-flex items-center gap-1.5 rounded-xl bg-zinc-900 px-3 py-1.5 text-xs font-bold text-[#FFD100] hover:bg-zinc-800"
          >
            <Upload className="h-3.5 w-3.5" /> Bulk CSV Import
          </button>
        </div>
      </div>

      {/* Bulk CSV Import Panel */}
      {showCsvPanel && (
        <div className="space-y-3 rounded-2xl border border-indigo-200 bg-indigo-50/40 p-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <div className="text-xs font-bold text-zinc-900">
                Bulk Import Cambodia Members (CSV / Excel Export)
              </div>
              <p className="text-[11px] text-zinc-600">
                Upload a <code>.csv</code> file or paste rows below. Automatically deduplicates by
                Telegram handle / company name and fires Telegram alerts.
              </p>
            </div>
            <a
              href="/api/members/export?template=true"
              className="inline-flex items-center gap-1 rounded-lg bg-white px-2.5 py-1.5 text-[11px] font-bold text-indigo-700 ring-1 ring-indigo-200 hover:bg-indigo-50"
            >
              <Download className="h-3.5 w-3.5" /> Download Sample CSV Template
            </a>
          </div>

          <div className="flex flex-wrap items-center gap-3">
            <input
              type="file"
              accept=".csv,text/csv"
              onChange={(e) => handleCsvFile(e.target.files?.[0])}
              className="text-xs text-zinc-700 file:mr-2 file:rounded-lg file:border-0 file:bg-zinc-900 file:px-3 file:py-1.5 file:text-xs file:font-semibold file:text-white"
            />
            <div className="flex items-center gap-1.5 text-xs">
              <span className="font-medium text-zinc-600">Default Category:</span>
              <select
                value={csvDefaultCategory}
                onChange={(e) => setCsvDefaultCategory(e.target.value as MemberCategory)}
                className="rounded-lg border border-zinc-300 bg-white px-2.5 py-1 text-xs font-semibold"
              >
                <option value="Active Member">Active Member</option>
                <option value="Prospective Member">Prospective Member</option>
                <option value="Lead Member">Lead Member</option>
              </select>
            </div>
          </div>

          <textarea
            rows={4}
            value={csvText}
            onChange={(e) => setCsvText(e.target.value)}
            placeholder="companyName,contactPerson,roleTitle,category,industry,city,telegramHandle,phone,email,productsServices,supplierNeeds"
            className="w-full rounded-xl border border-zinc-300 bg-white p-2.5 font-mono text-[11px]"
          />

          <div className="flex flex-wrap items-center justify-between gap-2">
            {csvResult ? (
              <span className="text-xs font-semibold text-indigo-900">{csvResult}</span>
            ) : (
              <span className="text-[11px] text-zinc-500">
                Use semicolons (;) inside productsServices or supplierNeeds cells.
              </span>
            )}
            <button
              type="button"
              disabled={importingCsv || !csvText.trim()}
              onClick={handleImportCsv}
              className="inline-flex items-center gap-1.5 rounded-xl bg-indigo-600 px-4 py-2 text-xs font-bold text-white hover:bg-indigo-700 disabled:opacity-50"
            >
              <Upload className="h-3.5 w-3.5" />
              {importingCsv ? "Importing…" : "Import Members to Database"}
            </button>
          </div>
        </div>
      )}

      <div className="flex flex-wrap gap-1.5">
        {(["All", "Active Member", "Prospective Member", "Lead Member"] as const).map((c) => (
          <button
            key={c}
            type="button"
            onClick={() => setCatFilter(c)}
            className={`rounded-xl px-3 py-1.5 text-xs font-semibold ${
              catFilter === c
                ? "bg-zinc-900 text-white"
                : "bg-white text-zinc-700 ring-1 ring-zinc-200 hover:bg-zinc-50"
            }`}
          >
            {c}
          </button>
        ))}
      </div>

      <div className="relative">
        <Search className="pointer-events-none absolute top-2.5 left-3.5 h-4 w-4 text-zinc-400" />
        <input
          value={q}
          onChange={(e) => setQ(e.target.value)}
          placeholder="Search by member name, company, @telegram, or industry…"
          className="w-full rounded-xl border border-zinc-200 bg-white py-2.5 pr-4 pl-10 text-xs"
        />
      </div>

      <div className="overflow-x-auto rounded-2xl border border-zinc-200 bg-white">
        <table className="w-full text-left text-xs">
          <thead className="border-b border-zinc-200 bg-zinc-50 text-[11px] font-bold tracking-wide text-zinc-500 uppercase">
            <tr>
              <th className="px-4 py-3">Member &amp; Company</th>
              <th className="px-4 py-3">Category (3 Tiers)</th>
              <th className="px-4 py-3">Telegram AI Access</th>
              <th className="px-4 py-3">Industry &amp; City</th>
              <th className="px-4 py-3">Sources</th>
              <th className="px-4 py-3 text-right">Details</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-zinc-100">
            {filtered.map((m) => (
              <tr key={m.id} className="hover:bg-zinc-50/80">
                <td className="px-4 py-3">
                  <div className="font-bold text-zinc-900">{m.contactPerson}</div>
                  <div className="text-[11px] text-zinc-500">
                    {m.companyName} • <span className="text-sky-700">{m.telegramHandle}</span>
                  </div>
                </td>
                <td className="px-4 py-3">
                  <select
                    value={m.category}
                    disabled={updatingId === m.id}
                    onChange={(e) =>
                      handleCategoryChange(m.id, e.target.value as MemberCategory)
                    }
                    className="rounded-lg border border-zinc-300 bg-white px-2.5 py-1 text-xs font-semibold text-zinc-900"
                  >
                    <option value="Active Member">Active Member</option>
                    <option value="Prospective Member">Prospective Member</option>
                    <option value="Lead Member">Lead Member</option>
                  </select>
                </td>
                <td className="px-4 py-3">
                  {m.category === "Active Member" ? (
                    <span className="inline-flex items-center gap-1 rounded-full bg-emerald-50 px-2.5 py-0.5 text-[11px] font-semibold text-emerald-700">
                      <ShieldCheck className="h-3.5 w-3.5" /> Unlocked
                    </span>
                  ) : (
                    <span className="inline-flex items-center gap-1 rounded-full bg-zinc-100 px-2.5 py-0.5 text-[11px] font-medium text-zinc-500">
                      <Lock className="h-3 w-3" /> Blocked
                    </span>
                  )}
                </td>
                <td className="px-4 py-3">
                  <div className="font-medium text-zinc-800">{m.industry}</div>
                  <div className="text-[11px] text-zinc-500">{m.city}</div>
                </td>
                <td className="px-4 py-3">
                  <div className="flex flex-wrap gap-1">
                    {m.sources.map((s) => (
                      <SourceBadge key={s} source={s} />
                    ))}
                  </div>
                </td>
                <td className="px-4 py-3 text-right">
                  <button
                    type="button"
                    onClick={() => onSelectMember(m)}
                    className="rounded-lg border border-zinc-200 px-2.5 py-1 text-[11px] font-semibold text-zinc-700 hover:bg-zinc-900 hover:text-white"
                  >
                    Manage
                  </button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}

export function AdminTelegramAndAutomationsView({
  members,
  telegramGroups,
  outreachLogs,
  automations,
  webhookLogs,
  telegramConfig,
  activeAdminId,
  onSendTelegram,
  onRefresh,
}: {
  members: Member[];
  telegramGroups: TelegramGroupInfo[];
  outreachLogs: OutreachLog[];
  automations: AutomationRule[];
  webhookLogs: WebhookEventLog[];
  telegramConfig: { isLiveConfigured: boolean; botUsername: string; webhookPath: string };
  activeAdminId: string;
  onSendTelegram: (
    recipientLabel: string,
    handle: string,
    message: string,
    channelType: "Individual" | "Group" | "Channel"
  ) => Promise<void>;
  onRefresh: () => Promise<void>;
}) {
  const [channelType, setChannelType] = useState<"Individual" | "Group" | "Channel">("Group");
  const [recipientValue, setRecipientValue] = useState(
    telegramGroups[0]?.handle || "@cc_phnompenh_active"
  );
  const [composerText, setComposerText] = useState("");
  const [sending, setSending] = useState(false);

  // Live Webhook Simulator state
  const [simHandle, setSimHandle] = useState("@sokha_chan");
  const [simCommand, setSimCommand] = useState("/suppliers solar rooftop power");
  const [simRunning, setSimRunning] = useState(false);
  const [simResult, setSimResult] = useState<{
    accessGranted: boolean;
    replyText: string;
  } | null>(null);
  const [runningCronId, setRunningCronId] = useState<string | null>(null);

  const handleRunCronNow = async (ruleId?: string) => {
    setRunningCronId(ruleId || "all");
    try {
      await fetch("/api/cron/automations", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          adminId: activeAdminId,
          ruleId,
        }),
      });
      await onRefresh();
    } finally {
      setRunningCronId(null);
    }
  };

  const handleDispatch = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!composerText.trim()) return;
    setSending(true);
    try {
      let label = recipientValue;
      if (channelType === "Individual") {
        const m = members.find((x) => x.telegramHandle === recipientValue);
        if (m) label = `${m.contactPerson} (${m.companyName})`;
      } else {
        const g = telegramGroups.find((x) => x.handle === recipientValue);
        if (g) label = g.name;
      }
      await onSendTelegram(label, recipientValue, composerText.trim(), channelType);
      setComposerText("");
    } finally {
      setSending(false);
    }
  };

  const handleSimulateWebhook = async (e: React.FormEvent) => {
    e.preventDefault();
    setSimRunning(true);
    try {
      const cleanUser = simHandle.replace(/^@/, "");
      const res = await fetch("/api/telegram/webhook", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          "x-cc-simulate": "true",
        },
        body: JSON.stringify({
          update_id: Date.now(),
          message: {
            message_id: 101,
            text: simCommand,
            chat: { id: 99001122, type: "private" },
            from: { id: 99001122, username: cleanUser, first_name: cleanUser },
          },
        }),
      });
      const data = await res.json();
      setSimResult({
        accessGranted: Boolean(data.accessGranted),
        replyText: data.replyText || data.error || "No reply.",
      });
      await onRefresh();
    } finally {
      setSimRunning(false);
    }
  };

  const handleToggleAutomation = async (rule: AutomationRule) => {
    await fetch("/api/automations", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        id: rule.id,
        enabled: !rule.enabled,
        adminId: activeAdminId,
      }),
    });
    await onRefresh();
  };

  return (
    <div className="space-y-6">
      {/* Row 1: Telegram Outreach Composer + Live Webhook Simulator */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
        {/* Outreach Composer */}
        <form
          onSubmit={handleDispatch}
          className="space-y-4 rounded-2xl border border-zinc-200 bg-white p-5"
        >
          <div className="flex items-center justify-between">
            <div>
              <h3 className="text-base font-bold text-zinc-900">
                Telegram Outreach (Individual, Group &amp; Channel)
              </h3>
              <p className="text-xs text-zinc-500">
                Send targeted communications directly to Cambodia members or Telegram groups
              </p>
            </div>
            <span
              className={`rounded-full px-2.5 py-1 text-[10px] font-bold ${
                telegramConfig.isLiveConfigured
                  ? "bg-emerald-50 text-emerald-700"
                  : "bg-sky-50 text-sky-700"
              }`}
            >
              {telegramConfig.isLiveConfigured ? "Live Bot API" : "Simulation Mode"}
            </span>
          </div>

          <div className="flex gap-1.5 rounded-xl bg-zinc-100 p-1 text-xs">
            {(["Individual", "Group", "Channel"] as const).map((t) => (
              <button
                key={t}
                type="button"
                onClick={() => {
                  setChannelType(t);
                  if (t === "Individual") {
                    setRecipientValue(members[0]?.telegramHandle || "@sokha_chan");
                  } else if (t === "Group") {
                    setRecipientValue(
                      telegramGroups.find((g) => g.type === "Group")?.handle ||
                        "@cc_phnompenh_active"
                    );
                  } else {
                    setRecipientValue(
                      telegramGroups.find((g) => g.type === "Channel")?.handle ||
                        "@cccambodia_official"
                    );
                  }
                }}
                className={`flex-1 rounded-lg py-1.5 font-semibold transition ${
                  channelType === t ? "bg-white text-zinc-900 shadow-2xs" : "text-zinc-600"
                }`}
              >
                {t}
              </button>
            ))}
          </div>

          <div>
            <label className="mb-1 block text-xs font-semibold text-zinc-700">Recipient</label>
            <select
              value={recipientValue}
              onChange={(e) => setRecipientValue(e.target.value)}
              className="w-full rounded-xl border border-zinc-200 bg-zinc-50 px-3 py-2 text-xs"
            >
              {channelType === "Individual"
                ? members.map((m) => (
                    <option key={m.id} value={m.telegramHandle}>
                      {m.contactPerson} — {m.companyName} ({m.category}) [{m.telegramHandle}]
                    </option>
                  ))
                : telegramGroups
                    .filter((g) => g.type === channelType)
                    .map((g) => (
                      <option key={g.id} value={g.handle}>
                        {g.name} ({g.handle}) • {g.memberCount} members
                      </option>
                    ))}
            </select>
          </div>

          <div>
            <label className="mb-1 block text-xs font-semibold text-zinc-700">Message</label>
            <textarea
              rows={4}
              value={composerText}
              onChange={(e) => setComposerText(e.target.value)}
              placeholder="Write your Telegram message or announcement…"
              className="w-full rounded-xl border border-zinc-200 bg-zinc-50 p-3 text-xs focus:border-zinc-900 focus:bg-white focus:outline-none"
            />
          </div>

          <button
            type="submit"
            disabled={sending || !composerText.trim()}
            className="inline-flex w-full items-center justify-center gap-2 rounded-xl bg-sky-600 py-2.5 text-xs font-bold text-white hover:bg-sky-700 disabled:opacity-50"
          >
            <Send className="h-3.5 w-3.5" />
            {sending ? "Dispatching…" : `Send ${channelType} Telegram Message`}
          </button>
        </form>

        {/* Live Telegram Webhook Endpoint & Active-Member Gate Tester */}
        <form
          onSubmit={handleSimulateWebhook}
          className="space-y-4 rounded-2xl border border-zinc-200 bg-white p-5"
        >
          <div className="flex items-start justify-between gap-2">
            <div>
              <div className="flex items-center gap-1.5 text-xs font-bold text-emerald-700">
                <Radio className="h-3.5 w-3.5" /> Live Telegram Bot Webhook
              </div>
              <h3 className="mt-0.5 text-base font-bold text-zinc-900">
                <code>POST {telegramConfig.webhookPath}</code> ({telegramConfig.botUsername})
              </h3>
              <p className="text-xs text-zinc-500">
                Test the real webhook endpoint below — verify that <strong>Active Members</strong>{" "}
                get AI Supplier/Customer/Poster responses while <strong>Prospective</strong> &amp;{" "}
                <strong>Lead Members</strong> are blocked.
              </p>
            </div>
          </div>

          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <div>
              <label className="mb-1 block text-xs font-semibold text-zinc-700">
                Simulate Incoming Telegram User
              </label>
              <select
                value={simHandle}
                onChange={(e) => setSimHandle(e.target.value)}
                className="w-full rounded-xl border border-zinc-200 bg-zinc-50 px-3 py-2 text-xs"
              >
                {members.map((m) => (
                  <option key={m.id} value={m.telegramHandle}>
                    {m.telegramHandle} — {m.contactPerson} ({m.category})
                  </option>
                ))}
                <option value="@random_stranger">@random_stranger (Unregistered User)</option>
              </select>
            </div>
            <div>
              <label className="mb-1 block text-xs font-semibold text-zinc-700">
                Telegram Command / Query
              </label>
              <input
                value={simCommand}
                onChange={(e) => setSimCommand(e.target.value)}
                className="w-full rounded-xl border border-zinc-200 bg-zinc-50 px-3 py-2 text-xs"
              />
            </div>
          </div>

          <div className="flex flex-wrap gap-1.5">
            {[
              "/suppliers solar rooftop",
              "/customers cold-chain freight",
              "/matches",
              "/poster Create a business spotlight",
            ].map((cmd) => (
              <button
                key={cmd}
                type="button"
                onClick={() => setSimCommand(cmd)}
                className="rounded-md bg-zinc-100 px-2 py-1 text-[11px] font-medium text-zinc-700 hover:bg-zinc-200"
              >
                {cmd}
              </button>
            ))}
          </div>

          <button
            type="submit"
            disabled={simRunning}
            className="inline-flex w-full items-center justify-center gap-2 rounded-xl bg-zinc-900 py-2.5 text-xs font-bold text-white hover:bg-zinc-800"
          >
            <Zap className="h-3.5 w-3.5 text-[#FFD100]" />
            {simRunning ? "Sending Webhook Update…" : "Test Live /api/telegram/webhook"}
          </button>

          <div className="rounded-xl border border-sky-200 bg-sky-50/60 p-3 text-[11px] text-sky-950">
            <div className="font-bold text-sky-900">
              📱 Telegram Mini App URL (for @BotFather /setmenubutton)
            </div>
            <div className="mt-1 font-mono text-[11px] text-sky-800">
              https://corporate-connections.vercel.app/tg-mini-app
            </div>
            <p className="mt-1 text-zinc-600">
              Users sending <code>/app</code> or <code>/start</code> to your bot also receive an
              inline <strong>Open CC Cambodia Mini App</strong> button automatically.
            </p>
          </div>

          {simResult && (
            <div
              className={`rounded-xl border p-3.5 text-xs ${
                simResult.accessGranted
                  ? "border-emerald-200 bg-emerald-50 text-emerald-950"
                  : "border-rose-200 bg-rose-50 text-rose-950"
              }`}
            >
              <div className="flex items-center gap-1.5 font-bold">
                {simResult.accessGranted ? (
                  <>
                    <ShieldCheck className="h-4 w-4 text-emerald-600" /> ACCESS GRANTED (Active
                    Member Verified)
                  </>
                ) : (
                  <>
                    <Lock className="h-4 w-4 text-rose-600" /> ACCESS BLOCKED (Active Member Only)
                  </>
                )}
              </div>
              <p className="mt-1.5 whitespace-pre-line leading-relaxed">{simResult.replyText}</p>
            </div>
          )}
        </form>
      </div>

      {/* Row 2: Automations + Webhook Event Log + Outreach History */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
        {/* Automation Rules */}
        <div className="rounded-2xl border border-zinc-200 bg-white p-5">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <h3 className="text-sm font-bold text-zinc-900">
                Scheduled Telegram Automations (Vercel Cron)
              </h3>
              <p className="text-[11px] text-zinc-500">
                Auto-runs Mondays 08:30 ICT via <code>/api/cron/automations</code>
              </p>
            </div>
            <div className="flex items-center gap-2">
              <span className="rounded-full bg-emerald-50 px-2.5 py-0.5 text-[11px] font-bold text-emerald-700">
                {automations.filter((a) => a.enabled).length} enabled
              </span>
              <button
                type="button"
                disabled={runningCronId !== null}
                onClick={() => handleRunCronNow()}
                className="inline-flex items-center gap-1 rounded-lg bg-zinc-900 px-2.5 py-1 text-[11px] font-bold text-[#FFD100] hover:bg-zinc-800 disabled:opacity-50"
              >
                <Play className="h-3 w-3" />
                {runningCronId === "all" ? "Running…" : "Run Enabled Now"}
              </button>
            </div>
          </div>
          <div className="mt-4 space-y-3">
            {automations.map((rule) => (
              <div
                key={rule.id}
                className="flex items-start justify-between gap-3 rounded-xl border border-zinc-200 bg-zinc-50/50 p-3.5"
              >
                <div className="text-xs">
                  <div className="font-bold text-zinc-900">{rule.name}</div>
                  <div className="mt-0.5 text-[11px] text-zinc-500">
                    {rule.trigger} • {rule.channelType} • Target: {rule.targetCategory}
                  </div>
                  <p className="mt-1.5 text-[11px] text-zinc-600">{rule.template}</p>
                </div>
                <div className="flex shrink-0 flex-col items-end gap-1.5">
                  <button
                    type="button"
                    onClick={() => handleToggleAutomation(rule)}
                    className={`rounded-full px-3 py-1 text-[11px] font-bold transition ${
                      rule.enabled
                        ? "bg-emerald-600 text-white"
                        : "bg-zinc-200 text-zinc-700 hover:bg-zinc-300"
                    }`}
                  >
                    {rule.enabled ? "Enabled" : "Paused"}
                  </button>
                  <button
                    type="button"
                    disabled={runningCronId !== null}
                    onClick={() => handleRunCronNow(rule.id)}
                    className="inline-flex items-center gap-1 rounded-md bg-white px-2 py-0.5 text-[10px] font-semibold text-zinc-700 ring-1 ring-zinc-200 hover:bg-zinc-100"
                  >
                    <Play className="h-2.5 w-2.5" />
                    {runningCronId === rule.id ? "Running…" : "Run Now"}
                  </button>
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* Webhook Traffic & Outreach History */}
        <div className="space-y-4 rounded-2xl border border-zinc-200 bg-white p-5">
          <h3 className="text-sm font-bold text-zinc-900">
            Recent Webhook Events ({webhookLogs.length})
          </h3>
          <div className="max-h-56 space-y-2 overflow-y-auto">
            {webhookLogs.slice(0, 8).map((ev) => (
              <div
                key={ev.id}
                className="rounded-xl border border-zinc-100 bg-zinc-50 p-3 text-xs"
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="font-bold text-zinc-900">
                    {ev.telegramUsername}{" "}
                    <span className="font-normal text-zinc-500">
                      ({ev.matchedCategory || "Unregistered"})
                    </span>
                  </span>
                  <span
                    className={`rounded-full px-2 py-0.5 text-[10px] font-bold ${
                      ev.accessGranted
                        ? "bg-emerald-100 text-emerald-800"
                        : "bg-rose-100 text-rose-800"
                    }`}
                  >
                    {ev.accessGranted ? "Allowed" : "Blocked"}
                  </span>
                </div>
                <div className="mt-1 font-mono text-[11px] text-zinc-700">
                  &gt; {ev.incomingText}
                </div>
                <div className="mt-1 line-clamp-2 text-[11px] text-zinc-500">
                  {ev.replyPreview}
                </div>
              </div>
            ))}
          </div>

          <div className="border-t border-zinc-100 pt-3">
            <h4 className="text-xs font-bold tracking-wide text-zinc-500 uppercase">
              Recent Dispatched Outreach ({outreachLogs.length})
            </h4>
            <div className="mt-2 max-h-44 space-y-2 overflow-y-auto">
              {outreachLogs.slice(0, 5).map((log) => (
                <div key={log.id} className="rounded-lg bg-zinc-50 px-3 py-2 text-[11px]">
                  <div className="flex items-center justify-between font-semibold text-zinc-900">
                    <span>
                      {log.channelType}: {log.recipientLabel}
                    </span>
                    <span className="text-zinc-500">by {log.sentBy}</span>
                  </div>
                  <p className="mt-0.5 line-clamp-1 text-zinc-600">{log.message}</p>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
