"use client";

import { useState } from "react";
import {
  Sunrise,
  Bell,
  BellOff,
  ExternalLink,
  Search,
  Sparkles,
  RefreshCw,
  Plus,
  Check,
  Send,
  MapPin,
  Clock,
  Globe,
} from "lucide-react";
import {
  BusinessOpportunity,
  Industry,
  Member,
  OpportunitySubscription,
  OpportunityType,
} from "@/lib/types";

const TYPE_STYLES: Record<OpportunityType, string> = {
  "Government Tender": "bg-sky-50 text-sky-800 ring-1 ring-sky-600/20",
  "Trade & Export": "bg-emerald-50 text-emerald-800 ring-1 ring-emerald-600/20",
  "Private RFP / B2B": "bg-amber-50 text-amber-800 ring-1 ring-amber-600/20",
  "Investment & Grant": "bg-violet-50 text-violet-800 ring-1 ring-violet-600/20",
  "Policy & Market Signal": "bg-zinc-100 text-zinc-800 ring-1 ring-zinc-300",
};

export function OpportunitiesTrackerView({
  opportunities,
  members,
  currentMember,
  subscription,
  totalSubscribers,
  lastScanAt,
  isAdminMode,
  activeAdminId,
  activeAdminName,
  onSendTelegram,
  onRefresh,
  onToast,
}: {
  opportunities: BusinessOpportunity[];
  members: Member[];
  currentMember: Member;
  subscription: OpportunitySubscription | null;
  totalSubscribers: number;
  lastScanAt: string;
  isAdminMode: boolean;
  activeAdminId: string;
  activeAdminName: string;
  onSendTelegram: (
    recipientLabel: string,
    handle: string,
    message: string,
    channelType?: "Individual" | "Group" | "Channel"
  ) => Promise<void>;
  onRefresh: () => Promise<void>;
  onToast: (msg: string) => void;
}) {
  // Sectors actually represented by Cambodia members + opportunities
  const activeSectors = Array.from(
    new Set([
      ...members.map((m) => m.industry).filter((i) => i !== "Unclassified"),
      ...opportunities.map((o) => o.sector),
    ])
  ).sort() as Industry[];

  const [selectedSector, setSelectedSector] = useState<"All" | Industry>("All");
  const [selectedType, setSelectedType] = useState<"All" | OpportunityType>("All");
  const [search, setSearch] = useState("");
  const [scanning, setScanning] = useState(false);

  // Per-member 6:00 AM ICT notification opt-in preferences
  const defaultSectors: Industry[] =
    subscription?.sectors?.length
      ? subscription.sectors
      : currentMember.industry !== "Unclassified"
        ? [currentMember.industry]
        : ["Technology", "Logistics"];

  const [notifyEnabled, setNotifyEnabled] = useState<boolean>(subscription?.enabled ?? false);
  const [notifySectors, setNotifySectors] = useState<Industry[]>(defaultSectors);
  const [notifyChannel, setNotifyChannel] = useState<"Telegram & Dashboard" | "Dashboard Only">(
    subscription?.channel || "Telegram & Dashboard"
  );
  const [showPrefDrawer, setShowPrefDrawer] = useState(false);
  const [savingPrefs, setSavingPrefs] = useState(false);
  const [sharedIds, setSharedIds] = useState<Record<string, boolean>>({});

  // Admin manual opportunity form
  const [showAddForm, setShowAddForm] = useState(false);
  const [newTitle, setNewTitle] = useState("");
  const [newSector, setNewSector] = useState<Industry>(activeSectors[0] || "Logistics");
  const [newType, setNewType] = useState<OpportunityType>("Private RFP / B2B");
  const [newProvince, setNewProvince] = useState("Phnom Penh");
  const [newBrief, setNewBrief] = useState("");
  const [newSourceName, setNewSourceName] = useState("");
  const [newSourceUrl, setNewSourceUrl] = useState("");
  const [publishing, setPublishing] = useState(false);

  const togglePrefSector = (sec: Industry) => {
    setNotifySectors((prev) =>
      prev.includes(sec)
        ? prev.length > 1
          ? prev.filter((s) => s !== sec)
          : prev
        : [...prev, sec]
    );
  };

  const handleSavePrefs = async (nextEnabled?: boolean) => {
    const finalEnabled = typeof nextEnabled === "boolean" ? nextEnabled : notifyEnabled;
    setNotifyEnabled(finalEnabled);
    setSavingPrefs(true);
    try {
      const res = await fetch("/api/opportunities", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          memberId: currentMember.id,
          enabled: finalEnabled,
          sectors: notifySectors,
          channel: notifyChannel,
        }),
      });
      if (res.ok) {
        await onRefresh();
        onToast(
          finalEnabled
            ? `Daily 6:00 AM ICT alerts ON for ${notifySectors.join(", ")} (${notifyChannel})`
            : "Daily 6:00 AM alerts paused — you can still browse opportunities anytime."
        );
      }
    } finally {
      setSavingPrefs(false);
    }
  };

  const handleRunScanNow = async () => {
    setScanning(true);
    try {
      const res = await fetch("/api/cron/opportunities", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          triggeredBy: isAdminMode
            ? `Admin Manual 6 AM Scan (${activeAdminName})`
            : `Member Manual Refresh (${currentMember.contactPerson})`,
        }),
      });
      const data = await res.json();
      if (res.ok) {
        await onRefresh();
        onToast(
          `AI 6:00 AM scan finished (${data.engine}): ${data.refreshedCount} brief(s) updated, ${data.notifiedMembersCount} opted-in member(s) notified!`
        );
      }
    } finally {
      setScanning(false);
    }
  };

  const handlePublishManual = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newTitle.trim() || !newBrief.trim() || !newSourceUrl.trim()) return;
    setPublishing(true);
    try {
      const res = await fetch("/api/opportunities", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          adminId: activeAdminId,
          sector: newSector,
          title: newTitle.trim(),
          brief: newBrief.trim(),
          opportunityType: newType,
          province: newProvince.trim() || "Phnom Penh",
          sourceName: newSourceName.trim() || "Cambodia Verified Source",
          sourceUrl: newSourceUrl.trim(),
          notifySubscribers: true,
        }),
      });
      if (res.ok) {
        setNewTitle("");
        setNewBrief("");
        setNewSourceName("");
        setNewSourceUrl("");
        setShowAddForm(false);
        await onRefresh();
        onToast(`Published [${newSector}] opportunity & notified Telegram group!`);
      }
    } finally {
      setPublishing(false);
    }
  };

  const filtered = opportunities.filter((o) => {
    if (selectedSector !== "All" && o.sector !== selectedSector) return false;
    if (selectedType !== "All" && o.opportunityType !== selectedType) return false;
    if (search.trim()) {
      const q = search.toLowerCase();
      return `${o.title} ${o.brief} ${o.sector} ${o.province} ${o.sourceName} ${o.aiRelevanceNote}`
        .toLowerCase()
        .includes(q);
    }
    return true;
  });

  const formattedLastScan = (() => {
    try {
      return new Date(lastScanAt).toLocaleString("en-US", {
        month: "short",
        day: "numeric",
        hour: "2-digit",
        minute: "2-digit",
      });
    } catch {
      return "Today 06:00 AM ICT";
    }
  })();

  return (
    <div className="space-y-5">
      {/* Executive Header Banner */}
      <div className="relative overflow-hidden rounded-2xl bg-gradient-to-br from-[#111315] via-[#1B222C] to-[#0F2A22] p-6 text-white shadow-sm">
        <div className="flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
          <div className="max-w-2xl">
            <div className="inline-flex items-center gap-2 rounded-full bg-[#FFD100]/15 px-3 py-1 text-[11px] font-bold tracking-widest text-[#FFD100] uppercase">
              <Sunrise className="h-3.5 w-3.5" />
              Daily 6:00 AM ICT • Cambodia AI Opportunities Tracker
            </div>
            <h1 className="mt-2.5 font-serif text-2xl font-bold sm:text-3xl">
              Cambodia Business Opportunities by Member Sector
            </h1>
            <p className="mt-1.5 text-xs leading-relaxed text-zinc-300 sm:text-sm">
              AI scans Cambodia tenders, trade missions, policy signals, and B2B RFPs every morning
              at <strong>6:00 AM ICT</strong> — summarized in brief by each member sector and
              linked directly to the captured source.
            </p>
            <div className="mt-3 flex flex-wrap items-center gap-3 text-[11px] text-zinc-300">
              <span className="inline-flex items-center gap-1">
                <Clock className="h-3.5 w-3.5 text-[#FFD100]" />
                Last AI Update: <strong>{formattedLastScan}</strong> (Daily 06:00 AM ICT)
              </span>
              <span>•</span>
              <span>
                <strong>{opportunities.length}</strong> Active Briefs across{" "}
                <strong>{activeSectors.length}</strong> Sectors
              </span>
              <span>•</span>
              <span>
                <strong>{totalSubscribers}</strong> Member(s) subscribed to 6 AM alerts
              </span>
            </div>
          </div>

          {/* Right Action Controls: Opt-in Alert Toggle & Admin Scan */}
          <div className="flex flex-col gap-2.5 lg:items-end">
            {!isAdminMode ? (
              <div className="flex flex-wrap items-center gap-2">
                <button
                  type="button"
                  disabled={savingPrefs}
                  onClick={() => handleSavePrefs(!notifyEnabled)}
                  className={`inline-flex items-center gap-2 rounded-xl px-4 py-2.5 text-xs font-bold transition ${
                    notifyEnabled
                      ? "bg-emerald-500 text-zinc-950 hover:bg-emerald-400"
                      : "bg-white/15 text-white ring-1 ring-white/25 hover:bg-white/25"
                  }`}
                >
                  {notifyEnabled ? (
                    <>
                      <Bell className="h-4 w-4" /> 6:00 AM Alerts: ON
                    </>
                  ) : (
                    <>
                      <BellOff className="h-4 w-4" /> Notify Me at 6:00 AM
                    </>
                  )}
                </button>
                <button
                  type="button"
                  onClick={() => setShowPrefDrawer((v) => !v)}
                  className="rounded-xl bg-white/10 px-3.5 py-2.5 text-xs font-semibold text-zinc-200 ring-1 ring-white/15 hover:bg-white/20"
                >
                  Choose My Sectors ({notifySectors.length})
                </button>
              </div>
            ) : (
              <div className="flex flex-wrap items-center gap-2">
                <button
                  type="button"
                  disabled={scanning}
                  onClick={handleRunScanNow}
                  className="inline-flex items-center gap-1.5 rounded-xl bg-[#FFD100] px-4 py-2.5 text-xs font-bold text-zinc-950 hover:bg-[#f4c900] disabled:opacity-60"
                >
                  <RefreshCw className={`h-3.5 w-3.5 ${scanning ? "animate-spin" : ""}`} />
                  {scanning ? "Running AI Scan…" : "Run 6:00 AM AI Scan Now"}
                </button>
                <button
                  type="button"
                  onClick={() => setShowAddForm((v) => !v)}
                  className="inline-flex items-center gap-1.5 rounded-xl bg-white/10 px-3.5 py-2.5 text-xs font-semibold text-white ring-1 ring-white/20 hover:bg-white/20"
                >
                  <Plus className="h-3.5 w-3.5" /> Add Curated Brief
                </button>
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Member Daily 6:00 AM Alert Preferences Drawer */}
      {!isAdminMode && showPrefDrawer && (
        <div className="space-y-3 rounded-2xl border border-emerald-200 bg-emerald-50/50 p-5">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <h3 className="text-sm font-bold text-zinc-900">
                Your Daily 6:00 AM ICT Opportunity Notification Preferences
              </h3>
              <p className="text-xs text-zinc-600">
                Choose whether to receive a concise 6:00 AM briefing via Telegram (
                <strong>{currentMember.telegramHandle}</strong>) or browse here whenever you log in.
              </p>
            </div>
            <select
              value={notifyChannel}
              onChange={(e) =>
                setNotifyChannel(e.target.value as "Telegram & Dashboard" | "Dashboard Only")
              }
              className="rounded-xl border border-zinc-300 bg-white px-3 py-1.5 text-xs font-semibold text-zinc-800"
            >
              <option value="Telegram & Dashboard">Notify via Telegram &amp; Dashboard</option>
              <option value="Dashboard Only">Dashboard Notification Only</option>
            </select>
          </div>

          <div>
            <div className="mb-1.5 text-[11px] font-bold tracking-wide text-zinc-600 uppercase">
              Select Cambodia Sectors to Track:
            </div>
            <div className="flex flex-wrap gap-1.5">
              {activeSectors.map((sec) => {
                const selected = notifySectors.includes(sec);
                return (
                  <button
                    key={sec}
                    type="button"
                    onClick={() => togglePrefSector(sec)}
                    className={`inline-flex items-center gap-1 rounded-full px-3 py-1 text-xs font-semibold transition ${
                      selected
                        ? "bg-emerald-700 text-white"
                        : "bg-white text-zinc-700 ring-1 ring-zinc-200 hover:bg-zinc-100"
                    }`}
                  >
                    {selected && <Check className="h-3 w-3" />}
                    {sec}
                  </button>
                );
              })}
            </div>
          </div>

          <div className="flex items-center justify-between pt-1">
            <button
              type="button"
              onClick={() => setShowPrefDrawer(false)}
              className="text-xs font-medium text-zinc-500 hover:text-zinc-900"
            >
              Close
            </button>
            <button
              type="button"
              disabled={savingPrefs}
              onClick={() => handleSavePrefs(true)}
              className="inline-flex items-center gap-1.5 rounded-xl bg-zinc-900 px-4 py-2 text-xs font-bold text-white hover:bg-zinc-800"
            >
              <Bell className="h-3.5 w-3.5 text-[#FFD100]" />
              {savingPrefs ? "Saving…" : "Save & Enable 6:00 AM Alerts"}
            </button>
          </div>
        </div>
      )}

      {/* Admin Add Curated Opportunity Form */}
      {isAdminMode && showAddForm && (
        <form
          onSubmit={handlePublishManual}
          className="space-y-3 rounded-2xl border border-zinc-200 bg-white p-5 shadow-2xs"
        >
          <div className="flex items-center justify-between">
            <h3 className="text-sm font-bold text-zinc-900">
              Publish Curated Cambodia Business Opportunity
            </h3>
            <button
              type="button"
              onClick={() => setShowAddForm(false)}
              className="text-xs text-zinc-500 hover:text-zinc-900"
            >
              Cancel
            </button>
          </div>
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4">
            <input
              required
              value={newTitle}
              onChange={(e) => setNewTitle(e.target.value)}
              placeholder="Opportunity headline"
              className="rounded-xl border border-zinc-200 bg-zinc-50 px-3 py-2 text-xs sm:col-span-2"
            />
            <select
              value={newSector}
              onChange={(e) => setNewSector(e.target.value as Industry)}
              className="rounded-xl border border-zinc-200 bg-zinc-50 px-3 py-2 text-xs"
            >
              {activeSectors.map((s) => (
                <option key={s} value={s}>
                  Sector: {s}
                </option>
              ))}
            </select>
            <select
              value={newType}
              onChange={(e) => setNewType(e.target.value as OpportunityType)}
              className="rounded-xl border border-zinc-200 bg-zinc-50 px-3 py-2 text-xs"
            >
              <option value="Government Tender">Government Tender</option>
              <option value="Trade & Export">Trade &amp; Export</option>
              <option value="Private RFP / B2B">Private RFP / B2B</option>
              <option value="Investment & Grant">Investment &amp; Grant</option>
              <option value="Policy & Market Signal">Policy &amp; Market Signal</option>
            </select>
            <input
              required
              value={newSourceName}
              onChange={(e) => setNewSourceName(e.target.value)}
              placeholder="Source name (e.g. EuroCham Cambodia)"
              className="rounded-xl border border-zinc-200 bg-zinc-50 px-3 py-2 text-xs"
            />
            <input
              required
              value={newSourceUrl}
              onChange={(e) => setNewSourceUrl(e.target.value)}
              placeholder="Source URL (https://…)"
              className="rounded-xl border border-zinc-200 bg-zinc-50 px-3 py-2 text-xs sm:col-span-2"
            />
            <input
              value={newProvince}
              onChange={(e) => setNewProvince(e.target.value)}
              placeholder="Cambodia location (e.g. Phnom Penh)"
              className="rounded-xl border border-zinc-200 bg-zinc-50 px-3 py-2 text-xs"
            />
          </div>
          <div className="flex flex-col gap-2 sm:flex-row">
            <input
              required
              value={newBrief}
              onChange={(e) => setNewBrief(e.target.value)}
              placeholder="2-sentence executive brief explaining the opportunity for Cambodia members…"
              className="flex-1 rounded-xl border border-zinc-200 bg-zinc-50 px-3 py-2 text-xs"
            />
            <button
              type="submit"
              disabled={publishing}
              className="rounded-xl bg-zinc-900 px-5 py-2 text-xs font-bold text-white hover:bg-zinc-800"
            >
              {publishing ? "Publishing…" : "Publish & Alert Members"}
            </button>
          </div>
        </form>
      )}

      {/* Sector Filter Pills (By Each Member Sector Herein) */}
      <div className="space-y-3 rounded-2xl border border-zinc-200 bg-white p-4 shadow-2xs">
        <div className="flex flex-wrap gap-1.5">
          <button
            type="button"
            onClick={() => setSelectedSector("All")}
            className={`rounded-xl px-3 py-1.5 text-xs font-bold transition ${
              selectedSector === "All"
                ? "bg-zinc-900 text-white"
                : "bg-zinc-100 text-zinc-700 hover:bg-zinc-200"
            }`}
          >
            All Sectors ({opportunities.length})
          </button>

          {!isAdminMode && currentMember.industry !== "Unclassified" && (
            <button
              type="button"
              onClick={() => setSelectedSector(currentMember.industry)}
              className={`inline-flex items-center gap-1 rounded-xl px-3 py-1.5 text-xs font-bold transition ${
                selectedSector === currentMember.industry
                  ? "bg-emerald-700 text-white"
                  : "bg-emerald-50 text-emerald-800 ring-1 ring-emerald-600/20 hover:bg-emerald-100"
              }`}
            >
              <Sparkles className="h-3 w-3" /> My Sector: {currentMember.industry}
            </button>
          )}

          {activeSectors
            .filter((s) => isAdminMode || s !== currentMember.industry)
            .map((sec) => {
              const count = opportunities.filter((o) => o.sector === sec).length;
              return (
                <button
                  key={sec}
                  type="button"
                  onClick={() => setSelectedSector(sec)}
                  className={`rounded-xl px-3 py-1.5 text-xs font-semibold transition ${
                    selectedSector === sec
                      ? "bg-zinc-900 text-white"
                      : "bg-zinc-50 text-zinc-700 ring-1 ring-zinc-200 hover:bg-zinc-100"
                  }`}
                >
                  {sec} ({count})
                </button>
              );
            })}
        </div>

        <div className="flex flex-col gap-2.5 sm:flex-row">
          <div className="relative flex-1">
            <Search className="pointer-events-none absolute top-2.5 left-3.5 h-4 w-4 text-zinc-400" />
            <input
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search Cambodia opportunities by keyword, sector, province, or source…"
              className="w-full rounded-xl border border-zinc-200 bg-zinc-50 py-2 pr-4 pl-10 text-xs focus:border-zinc-900 focus:bg-white focus:outline-none"
            />
          </div>
          <select
            value={selectedType}
            onChange={(e) => setSelectedType(e.target.value as "All" | OpportunityType)}
            className="rounded-xl border border-zinc-200 bg-zinc-50 px-3 py-2 text-xs font-semibold text-zinc-800"
          >
            <option value="All">All Opportunity Types</option>
            <option value="Government Tender">Government Tender</option>
            <option value="Trade & Export">Trade &amp; Export</option>
            <option value="Private RFP / B2B">Private RFP / B2B</option>
            <option value="Investment & Grant">Investment &amp; Grant</option>
            <option value="Policy & Market Signal">Policy &amp; Market Signal</option>
          </select>
        </div>
      </div>

      {/* Opportunities Brief Grid */}
      <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
        {filtered.map((opp) => {
          const sectorMemberCount = members.filter((m) => m.industry === opp.sector).length;
          return (
            <div
              key={opp.id}
              className="flex flex-col justify-between rounded-2xl border border-zinc-200 bg-white p-5 shadow-2xs transition hover:border-zinc-300 hover:shadow-sm"
            >
              <div>
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex flex-wrap items-center gap-1.5">
                    <span className="rounded-full bg-zinc-900 px-2.5 py-0.5 text-[11px] font-bold text-[#FFD100]">
                      {opp.sector}
                    </span>
                    <span
                      className={`rounded-full px-2.5 py-0.5 text-[11px] font-semibold ${
                        TYPE_STYLES[opp.opportunityType]
                      }`}
                    >
                      {opp.opportunityType}
                    </span>
                  </div>
                  <span className="inline-flex items-center gap-1 text-[11px] font-medium text-zinc-500">
                    <MapPin className="h-3 w-3" /> {opp.province}
                  </span>
                </div>

                <h3 className="mt-3 font-serif text-lg font-bold leading-snug text-zinc-900">
                  {opp.title}
                </h3>

                <p className="mt-2 text-xs leading-relaxed text-zinc-700">{opp.brief}</p>

                {/* AI Member Relevance Box */}
                <div className="mt-3 rounded-xl border border-emerald-200/70 bg-emerald-50/40 p-3 text-[11px] text-emerald-950">
                  <div className="flex items-center justify-between gap-2">
                    <span className="inline-flex items-center gap-1 font-bold text-emerald-800">
                      <Sparkles className="h-3 w-3" /> AI Sector Brief ({sectorMemberCount} CC
                      Cambodia member{sectorMemberCount === 1 ? "" : "s"})
                    </span>
                    <span className="font-semibold text-emerald-700">{opp.estimatedImpact}</span>
                  </div>
                  <p className="mt-1 text-zinc-700">{opp.aiRelevanceNote}</p>
                </div>
              </div>

              {/* Source Link & Telegram Share Footer */}
              <div className="mt-4 flex flex-wrap items-center justify-between gap-2 border-t border-zinc-100 pt-3">
                <a
                  href={opp.sourceUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1.5 rounded-lg bg-sky-50 px-3 py-1.5 text-xs font-bold text-sky-800 ring-1 ring-sky-600/20 transition hover:bg-sky-100"
                >
                  <Globe className="h-3.5 w-3.5" />
                  <span>{opp.sourceName}</span>
                  <ExternalLink className="h-3.5 w-3.5" />
                </a>

                <button
                  type="button"
                  onClick={async () => {
                    await onSendTelegram(
                      "CC Cambodia — Supplier & Deal Room",
                      "@cc_cambodia_deals",
                      `🌅 Cambodia Opportunity [${opp.sector}]\n\n${opp.title}\n${opp.brief}\n\n🔗 Source (${opp.sourceName}): ${opp.sourceUrl}`,
                      "Group"
                    );
                    setSharedIds((p) => ({ ...p, [opp.id]: true }));
                  }}
                  className="inline-flex items-center gap-1.5 rounded-lg border border-zinc-200 bg-white px-3 py-1.5 text-xs font-semibold text-zinc-700 hover:bg-zinc-900 hover:text-white"
                >
                  {sharedIds[opp.id] ? (
                    <>
                      <Check className="h-3.5 w-3.5 text-emerald-500" /> Shared to Telegram
                    </>
                  ) : (
                    <>
                      <Send className="h-3.5 w-3.5" /> Share to Group
                    </>
                  )}
                </button>
              </div>
            </div>
          );
        })}
      </div>

      {filtered.length === 0 && (
        <div className="rounded-2xl border border-zinc-200 bg-white p-8 text-center text-xs text-zinc-500">
          No Cambodia opportunities match your current filter. Click{" "}
          <button
            type="button"
            onClick={() => {
              setSelectedSector("All");
              setSelectedType("All");
              setSearch("");
            }}
            className="font-bold text-zinc-900 underline"
          >
            All Sectors
          </button>{" "}
          to view all daily briefs.
        </div>
      )}
    </div>
  );
}
