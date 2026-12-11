"use client";

import { useState } from "react";
import {
  Search,
  Sparkles,
  Send,
  ArrowRight,
  Lock,
  ShieldCheck,
  Handshake,
  Image as ImageIcon,
  Building2,
  Users,
  Check,
  Bot,
  MessageSquare,
  Plus,
  TrendingUp,
} from "lucide-react";
import {
  Industry,
  LeadSource,
  Member,
  MemberCategory,
  OutreachLog,
  PosterSpec,
  SupplierCustomerMatch,
  TelegramAlert,
} from "@/lib/types";
import { matchesPairQuery, searchMembersByRole } from "@/lib/matching";
import { CAMBODIA_CITIES } from "@/lib/seed-data";
import { CategoryBadge, SourceBadge } from "./CategoryBadge";
import { PosterCanvasCard } from "./PosterCanvasCard";

export interface MemberChatMessage {
  id: string;
  role: "user" | "assistant";
  text: string;
  matchedMembers?: Array<{
    id: string;
    companyName: string;
    contactPerson: string;
    roleTitle: string;
    category: MemberCategory;
    industry: Industry;
    city: string;
    telegramHandle: string;
    matchedOn: string[];
    productsServices: string[];
    supplierNeeds: string[];
  }>;
  matches?: SupplierCustomerMatch[];
  poster?: PosterSpec;
}

const CAMBODIA_LEADERS = [
  { name: "Bo Samnang", role: "National Director", chapter: "CC Cambodia" },
  { name: "Samdy Smith Lok", role: "National Director", chapter: "CC Cambodia" },
  { name: "Seu Sopheak", role: "National Director", chapter: "CC Cambodia" },
  { name: "Sov Sachak Sambath", role: "Chapter Director", chapter: "CC Phnom Penh" },
  { name: "Bun Chea", role: "Chapter Director", chapter: "CC Phnom Penh" },
];

export function MemberOverviewView({
  currentMember,
  members,
  matches,
  outreachLogs,
  memberAlerts,
  onNavigate,
  onSelectMember,
  onSendTelegram,
  onRefresh,
}: {
  currentMember: Member;
  members: Member[];
  matches: SupplierCustomerMatch[];
  outreachLogs: OutreachLog[];
  memberAlerts: TelegramAlert[];
  onNavigate: (tab: string) => void;
  onSelectMember: (member: Member) => void;
  onSendTelegram: (
    recipientLabel: string,
    handle: string,
    message: string,
    channelType?: "Individual" | "Group" | "Channel"
  ) => Promise<void>;
  onRefresh: () => Promise<void>;
}) {
  const [showInviteForm, setShowInviteForm] = useState(false);
  const [inviteName, setInviteName] = useState("");
  const [inviteCompany, setInviteCompany] = useState("");
  const [inviteTelegram, setInviteTelegram] = useState("");
  const [inviteCity, setInviteCity] = useState<string>("Phnom Penh");
  const [inviteIndustry, setInviteIndustry] = useState<Industry>("Technology");
  const [submittingInvite, setSubmittingInvite] = useState(false);

  const activeCount = members.filter((m) => m.category === "Active Member").length;
  const prospectiveCount = members.filter((m) => m.category === "Prospective Member").length;
  const leadCount = members.filter((m) => m.category === "Lead Member").length;
  const myMatches = matches.filter(
    (m) => m.supplierId === currentMember.id || m.customerId === currentMember.id
  );

  const handleSubmitInquiry = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!inviteName.trim() || !inviteCompany.trim()) return;
    setSubmittingInvite(true);
    try {
      await fetch("/api/members", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          contactPerson: inviteName.trim(),
          companyName: inviteCompany.trim(),
          telegramHandle: inviteTelegram.trim(),
          city: inviteCity,
          industry: inviteIndustry,
          category: "Prospective Member",
          sources: ["Chapter Referral"],
          bio: `Referred by ${currentMember.contactPerson} (${currentMember.companyName}) via CC Cambodia Hub.`,
        }),
      });
      setInviteName("");
      setInviteCompany("");
      setInviteTelegram("");
      setShowInviteForm(false);
      await onRefresh();
    } finally {
      setSubmittingInvite(false);
    }
  };

  return (
    <div className="space-y-6">
      {/* Executive Cambodia Hero Banner */}
      <div className="relative overflow-hidden rounded-2xl bg-gradient-to-br from-[#111315] via-[#1B1F23] to-[#0E241C] p-6 text-white shadow-sm sm:p-8">
        <div className="pointer-events-none absolute -top-20 -right-16 h-64 w-64 rounded-full border border-[#FFD100]/20" />
        <div className="pointer-events-none absolute -top-10 -right-6 h-44 w-44 rounded-full border border-[#FFD100]/15" />

        <div className="relative flex flex-col gap-5 lg:flex-row lg:items-end lg:justify-between">
          <div className="max-w-2xl">
            <div className="inline-flex items-center gap-2 rounded-full bg-[#FFD100]/15 px-3 py-1 text-[11px] font-bold tracking-widest text-[#FFD100] uppercase">
              CorporateConnections® Cambodia • Cambodia Members Only
            </div>
            <h1 className="mt-3 font-serif text-2xl font-bold tracking-tight sm:text-3xl">
              Good to see you, {currentMember.contactPerson}.
            </h1>
            <p className="mt-2 text-sm leading-relaxed text-zinc-300">
              Your unified AI executive network linking Cambodia&apos;s verified business owners,
              Customer–Supplier matching, and Telegram Bot collaboration in one workspace.
            </p>
            <div className="mt-4 flex flex-wrap items-center gap-2.5">
              <button
                type="button"
                onClick={() => onNavigate("telegram-bot")}
                className="inline-flex items-center gap-2 rounded-xl bg-[#2AABEE] px-4 py-2.5 text-xs font-bold text-white transition hover:bg-[#1e98d8]"
              >
                <Send className="h-4 w-4" />
                Open Telegram Bot UI
              </button>
              <button
                type="button"
                onClick={() => onNavigate("chatbot")}
                className="inline-flex items-center gap-2 rounded-xl bg-[#FFD100] px-4 py-2.5 text-xs font-bold text-zinc-950 transition hover:bg-[#f4c900]"
              >
                <Sparkles className="h-4 w-4" />
                AI Chatbot &amp; Poster Studio
              </button>
              <button
                type="button"
                onClick={() => onNavigate("matches")}
                className="inline-flex items-center gap-2 rounded-xl bg-white/10 px-4 py-2.5 text-xs font-semibold text-white ring-1 ring-white/15 transition hover:bg-white/15"
              >
                <Handshake className="h-4 w-4 text-emerald-300" />
                View My Matches ({myMatches.length})
              </button>
              <button
                type="button"
                onClick={() => setShowInviteForm((v) => !v)}
                className="inline-flex items-center gap-1.5 rounded-xl bg-white/5 px-3.5 py-2.5 text-xs font-medium text-zinc-200 ring-1 ring-white/10 transition hover:bg-white/10"
              >
                <Plus className="h-3.5 w-3.5" />
                Refer Prospective Executive
              </button>
            </div>
          </div>

          <div className="rounded-xl border border-white/10 bg-white/5 p-4 backdrop-blur-sm lg:w-72">
            <div className="text-[11px] font-semibold tracking-wider text-zinc-400 uppercase">
              Your Membership Tier
            </div>
            <div className="mt-2 flex items-center justify-between">
              <CategoryBadge category={currentMember.category} />
              <span className="text-xs text-zinc-300">{currentMember.telegramHandle}</span>
            </div>
            <p className="mt-2 text-[11px] leading-relaxed text-zinc-300">
              {currentMember.category === "Active Member"
                ? "Telegram AI Bot (@CCCambodiaAIBot), Supplier/Customer search & Poster Creator are unlocked."
                : "Upgrade to Active Member to unlock the Telegram AI Bot & Poster Studio."}
            </p>
          </div>
        </div>
      </div>

      {/* Inline Refer Prospective Member Form */}
      {showInviteForm && (
        <form
          onSubmit={handleSubmitInquiry}
          className="rounded-2xl border border-amber-200 bg-amber-50/50 p-5"
        >
          <div className="flex items-center justify-between">
            <div>
              <h3 className="text-sm font-bold text-zinc-900">
                Refer a Prospective Executive to CorporateConnections Cambodia
              </h3>
              <p className="text-xs text-zinc-600">
                Adds them immediately to the Member Database under{" "}
                <strong>Prospective Member</strong> for Chapter Director follow-up.
              </p>
            </div>
            <button
              type="button"
              onClick={() => setShowInviteForm(false)}
              className="text-xs font-medium text-zinc-500 hover:text-zinc-900"
            >
              Cancel
            </button>
          </div>
          <div className="mt-4 grid grid-cols-1 gap-3 sm:grid-cols-5">
            <input
              required
              value={inviteName}
              onChange={(e) => setInviteName(e.target.value)}
              placeholder="Executive full name"
              className="rounded-lg border border-zinc-300 bg-white px-3 py-2 text-xs"
            />
            <input
              required
              value={inviteCompany}
              onChange={(e) => setInviteCompany(e.target.value)}
              placeholder="Cambodia company name"
              className="rounded-lg border border-zinc-300 bg-white px-3 py-2 text-xs"
            />
            <input
              value={inviteTelegram}
              onChange={(e) => setInviteTelegram(e.target.value)}
              placeholder="Telegram handle (e.g. @leader)"
              className="rounded-lg border border-zinc-300 bg-white px-3 py-2 text-xs"
            />
            <select
              value={inviteCity}
              onChange={(e) => setInviteCity(e.target.value)}
              className="rounded-lg border border-zinc-300 bg-white px-2.5 py-2 text-xs"
            >
              {CAMBODIA_CITIES.map((c) => (
                <option key={c} value={c}>
                  {c}, Cambodia
                </option>
              ))}
            </select>
            <div className="flex gap-2">
              <select
                value={inviteIndustry}
                onChange={(e) => setInviteIndustry(e.target.value as Industry)}
                className="flex-1 rounded-lg border border-zinc-300 bg-white px-2.5 py-2 text-xs"
              >
                <option value="Technology">Technology</option>
                <option value="Logistics">Logistics</option>
                <option value="Construction">Construction</option>
                <option value="Agriculture">Agriculture</option>
                <option value="Manufacturing">Manufacturing</option>
                <option value="Food & Beverage">Food & Beverage</option>
                <option value="Hospitality">Hospitality</option>
                <option value="Finance">Finance</option>
              </select>
              <button
                type="submit"
                disabled={submittingInvite}
                className="rounded-lg bg-zinc-900 px-4 py-2 text-xs font-semibold text-white hover:bg-zinc-800"
              >
                {submittingInvite ? "Adding…" : "Submit"}
              </button>
            </div>
          </div>
        </form>
      )}

      {/* New Member Joining Telegram Alert Strip */}
      {memberAlerts.length > 0 && (
        <div className="rounded-2xl border border-sky-200 bg-gradient-to-r from-sky-50 via-white to-emerald-50/70 p-4 shadow-2xs">
          <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
            <div className="flex items-start gap-3">
              <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-[#2AABEE] text-white">
                <Send className="h-4 w-4" />
              </div>
              <div>
                <div className="flex flex-wrap items-center gap-2">
                  <span className="text-[10px] font-bold tracking-wider text-sky-700 uppercase">
                    Telegram Member Alert • New Member Joined
                  </span>
                  <span className="rounded-full bg-emerald-100 px-2 py-0.5 text-[10px] font-bold text-emerald-800">
                    {memberAlerts.length} Recent
                  </span>
                </div>
                <p className="mt-1 text-xs font-medium text-zinc-800">
                  {memberAlerts[0].message}
                </p>
              </div>
            </div>
            <div className="flex shrink-0 gap-2">
              <button
                type="button"
                onClick={() => onNavigate("telegram-bot")}
                className="rounded-xl bg-[#2AABEE] px-3.5 py-2 text-xs font-bold text-white hover:bg-[#1e98d8]"
              >
                View in Telegram
              </button>
            </div>
          </div>
        </div>
      )}

      {/* KPI Grid (3 Categories + Matches) */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <div className="rounded-2xl border border-zinc-200 bg-white p-5">
          <div className="flex items-center justify-between text-xs font-medium text-zinc-500">
            <span>Active Members</span>
            <span className="h-2 w-2 rounded-full bg-emerald-500" />
          </div>
          <div className="mt-2 text-3xl font-bold text-zinc-900">{activeCount}</div>
          <div className="mt-1 text-xs text-emerald-700">
            Telegram AI Bot & Poster Studio unlocked
          </div>
        </div>
        <div className="rounded-2xl border border-zinc-200 bg-white p-5">
          <div className="flex items-center justify-between text-xs font-medium text-zinc-500">
            <span>Prospective Members</span>
            <span className="h-2 w-2 rounded-full bg-amber-500" />
          </div>
          <div className="mt-2 text-3xl font-bold text-zinc-900">{prospectiveCount}</div>
          <div className="mt-1 text-xs text-amber-700">Chapter visitors & evaluating CEOs</div>
        </div>
        <div className="rounded-2xl border border-zinc-200 bg-white p-5">
          <div className="flex items-center justify-between text-xs font-medium text-zinc-500">
            <span>Lead Members</span>
            <span className="h-2 w-2 rounded-full bg-indigo-500" />
          </div>
          <div className="mt-2 text-3xl font-bold text-zinc-900">{leadCount}</div>
          <div className="mt-1 text-xs text-indigo-700">
            Sourced via LinkedIn, Facebook & Communities
          </div>
        </div>
        <div className="rounded-2xl border border-zinc-200 bg-white p-5">
          <div className="flex items-center justify-between text-xs font-medium text-zinc-500">
            <span>AI Supplier–Customer Matches</span>
            <TrendingUp className="h-4 w-4 text-emerald-600" />
          </div>
          <div className="mt-2 text-3xl font-bold text-zinc-900">{matches.length}</div>
          <div className="mt-1 text-xs text-zinc-500">
            {myMatches.length} tailored for {currentMember.companyName.split(" ")[0]}
          </div>
        </div>
      </div>

      {/* Main 2-Column Overview Grid */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
        {/* Top Customer-Supplier Matches */}
        <div className="rounded-2xl border border-zinc-200 bg-white p-5 lg:col-span-2">
          <div className="flex items-center justify-between">
            <div>
              <h2 className="text-base font-bold text-zinc-900">
                AI Customer–Supplier Match Spotlight
              </h2>
              <p className="text-xs text-zinc-500">
                Automatically matched from member offerings & active supplier requirements
              </p>
            </div>
            <button
              type="button"
              onClick={() => onNavigate("matches")}
              className="inline-flex items-center gap-1 text-xs font-semibold text-zinc-900 hover:underline"
            >
              View all <ArrowRight className="h-3.5 w-3.5" />
            </button>
          </div>

          <div className="mt-4 space-y-3">
            {(myMatches.length > 0 ? myMatches : matches).slice(0, 4).map((m) => (
              <div
                key={m.id}
                className="rounded-xl border border-zinc-200/80 bg-zinc-50/50 p-4 transition hover:border-zinc-300 hover:bg-white"
              >
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex flex-wrap items-center gap-2 text-xs font-bold text-zinc-900">
                    <span>{m.supplierCompany}</span>
                    <ArrowRight className="h-3.5 w-3.5 text-emerald-600" />
                    <span>{m.customerCompany}</span>
                  </div>
                  <span className="rounded-full bg-emerald-100 px-2.5 py-0.5 text-[11px] font-bold text-emerald-800">
                    {m.score}% Match
                  </span>
                </div>
                <p className="mt-1.5 text-xs text-zinc-600">{m.rationale}</p>
                <div className="mt-3 flex flex-wrap items-center justify-between gap-2">
                  <div className="flex flex-wrap gap-1.5 text-[11px] text-zinc-500">
                    <span>Supplier: {m.supplierTelegram}</span>
                    <span>•</span>
                    <span>Customer: {m.customerTelegram}</span>
                  </div>
                  <button
                    type="button"
                    onClick={() =>
                      onSendTelegram(
                        `${m.supplierContact} ↔ ${m.customerContact}`,
                        m.supplierTelegram,
                        m.suggestedIntro,
                        "Individual"
                      )
                    }
                    className="inline-flex items-center gap-1 rounded-lg bg-zinc-900 px-3 py-1.5 text-[11px] font-semibold text-white hover:bg-zinc-800"
                  >
                    <Send className="h-3 w-3" /> Send Telegram Intro
                  </button>
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* Right Column: Leadership & Recent Telegram Activity */}
        <div className="space-y-6">
          <div className="rounded-2xl border border-zinc-200 bg-white p-5">
            <h2 className="text-sm font-bold text-zinc-900">Recent Telegram Activity</h2>
            <div className="mt-3 space-y-3">
              {outreachLogs.slice(0, 4).map((log) => (
                <div key={log.id} className="border-b border-zinc-100 pb-3 last:border-0 last:pb-0">
                  <div className="flex items-center justify-between text-[11px]">
                    <span className="font-semibold text-zinc-900">{log.recipientLabel}</span>
                    <span className="rounded bg-sky-50 px-1.5 py-0.5 text-[10px] font-medium text-sky-700">
                      {log.channelType}
                    </span>
                  </div>
                  <p className="mt-1 line-clamp-2 text-xs text-zinc-600">{log.message}</p>
                  <div className="mt-1 text-[10px] text-zinc-400">
                    By {log.sentBy} • {log.mode}
                  </div>
                </div>
              ))}
            </div>
          </div>

          <div className="rounded-2xl border border-zinc-200 bg-white p-5">
            <div className="text-[10px] font-bold tracking-widest text-amber-700 uppercase">
              CorporateConnections® Cambodia
            </div>
            <h2 className="mt-1 font-serif text-base font-bold text-zinc-900">
              National & Chapter Leadership
            </h2>
            <div className="mt-3 space-y-2.5">
              {CAMBODIA_LEADERS.map((l) => (
                <div
                  key={l.name}
                  className="flex items-center justify-between rounded-lg bg-zinc-50 px-3 py-2 text-xs"
                >
                  <div>
                    <div className="font-semibold text-zinc-900">{l.name}</div>
                    <div className="text-[11px] text-zinc-500">{l.role}</div>
                  </div>
                  <span className="rounded bg-amber-100/70 px-2 py-0.5 text-[10px] font-semibold text-amber-900">
                    {l.chapter}
                  </span>
                </div>
              ))}
            </div>
            <button
              type="button"
              onClick={() => {
                const first = members[0];
                if (first) onSelectMember(first);
              }}
              className="mt-3 w-full rounded-lg border border-zinc-200 py-2 text-xs font-semibold text-zinc-700 hover:bg-zinc-50"
            >
              Browse Full Member Directory
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}

export function MemberDirectoryView({
  members,
  onSelectMember,
}: {
  members: Member[];
  onSelectMember: (m: Member) => void;
}) {
  const [query, setQuery] = useState("");
  const [categoryFilter, setCategoryFilter] = useState<"All" | MemberCategory>("All");
  const [industryFilter, setIndustryFilter] = useState<string>("All");
  const [sourceFilter, setSourceFilter] = useState<"All" | LeadSource>("All");
  const [viewStyle, setViewStyle] = useState<"companies" | "leaders">("companies");

  const industries = Array.from(new Set(members.map((m) => m.industry))).sort();

  const filtered = members.filter((m) => {
    if (categoryFilter !== "All" && m.category !== categoryFilter) return false;
    if (industryFilter !== "All" && m.industry !== industryFilter) return false;
    if (sourceFilter !== "All" && !m.sources.includes(sourceFilter)) return false;
    if (query.trim()) {
      const q = query.toLowerCase();
      const hay = `${m.companyName} ${m.contactPerson} ${m.roleTitle} ${m.industry} ${m.city} ${m.telegramHandle} ${m.productsServices.join(" ")} ${m.supplierNeeds.join(" ")}`.toLowerCase();
      if (!hay.includes(q)) return false;
    }
    return true;
  });

  const counts = {
    All: members.length,
    "Active Member": members.filter((m) => m.category === "Active Member").length,
    "Prospective Member": members.filter((m) => m.category === "Prospective Member").length,
    "Lead Member": members.filter((m) => m.category === "Lead Member").length,
  };

  return (
    <div className="space-y-5">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h1 className="font-serif text-2xl font-bold text-zinc-900">
            Unified Member Directory
          </h1>
          <p className="text-xs text-zinc-500">
            All 3 Member Categories integrated in one searchable Cambodia executive database
          </p>
        </div>

        <div className="inline-flex rounded-xl border border-zinc-200 bg-white p-1 text-xs">
          <button
            type="button"
            onClick={() => setViewStyle("companies")}
            className={`inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 font-semibold transition ${
              viewStyle === "companies" ? "bg-zinc-900 text-white" : "text-zinc-600 hover:text-zinc-900"
            }`}
          >
            <Building2 className="h-3.5 w-3.5" /> Companies
          </button>
          <button
            type="button"
            onClick={() => setViewStyle("leaders")}
            className={`inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 font-semibold transition ${
              viewStyle === "leaders" ? "bg-zinc-900 text-white" : "text-zinc-600 hover:text-zinc-900"
            }`}
          >
            <Users className="h-3.5 w-3.5" /> Executive Leaders
          </button>
        </div>
      </div>

      {/* 3 Member Category Tabs */}
      <div className="flex flex-wrap gap-2">
        {(["All", "Active Member", "Prospective Member", "Lead Member"] as const).map((cat) => (
          <button
            key={cat}
            type="button"
            onClick={() => setCategoryFilter(cat)}
            className={`inline-flex items-center gap-2 rounded-xl px-3.5 py-2 text-xs font-semibold transition ${
              categoryFilter === cat
                ? "bg-zinc-900 text-white shadow-sm"
                : "bg-white text-zinc-700 ring-1 ring-zinc-200 hover:bg-zinc-50"
            }`}
          >
            <span>{cat}</span>
            <span
              className={`rounded-full px-1.5 py-0.5 text-[10px] ${
                categoryFilter === cat ? "bg-white/20 text-white" : "bg-zinc-100 text-zinc-600"
              }`}
            >
              {counts[cat]}
            </span>
          </button>
        ))}
      </div>

      {/* Filters Row */}
      <div className="grid grid-cols-1 gap-3 rounded-2xl border border-zinc-200 bg-white p-4 sm:grid-cols-4">
        <div className="relative sm:col-span-2">
          <Search className="pointer-events-none absolute top-2.5 left-3 h-4 w-4 text-zinc-400" />
          <input
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search company, leader, product, supplier need, or @telegram…"
            className="w-full rounded-xl border border-zinc-200 bg-zinc-50 py-2 pr-3 pl-9 text-xs text-zinc-900 focus:border-zinc-900 focus:bg-white focus:outline-none"
          />
        </div>
        <select
          value={industryFilter}
          onChange={(e) => setIndustryFilter(e.target.value)}
          className="rounded-xl border border-zinc-200 bg-zinc-50 px-3 py-2 text-xs text-zinc-800"
        >
          <option value="All">All Industries</option>
          {industries.map((ind) => (
            <option key={ind} value={ind}>
              {ind}
            </option>
          ))}
        </select>
        <select
          value={sourceFilter}
          onChange={(e) => setSourceFilter(e.target.value as "All" | LeadSource)}
          className="rounded-xl border border-zinc-200 bg-zinc-50 px-3 py-2 text-xs text-zinc-800"
        >
          <option value="All">All Sources</option>
          <option value="Telegram">Telegram</option>
          <option value="LinkedIn">LinkedIn</option>
          <option value="Facebook">Facebook</option>
          <option value="Online Community">Online Community</option>
          <option value="Chapter Referral">Chapter Referral</option>
        </select>
      </div>

      {/* Directory Cards Grid */}
      <div className="grid grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-3">
        {filtered.map((m) => (
          <div
            key={m.id}
            onClick={() => onSelectMember(m)}
            className="group flex cursor-pointer flex-col justify-between rounded-2xl border border-zinc-200 bg-white p-5 transition hover:border-zinc-400 hover:shadow-md"
          >
            <div>
              <div className="flex items-start justify-between gap-2">
                <CategoryBadge category={m.category} size="xs" />
                <span className="rounded-md bg-zinc-100 px-2 py-0.5 text-[11px] font-medium text-zinc-600">
                  {m.industry}
                </span>
              </div>

              <h3 className="mt-3 text-base font-bold text-zinc-900 group-hover:text-emerald-800">
                {viewStyle === "companies" ? m.companyName : m.contactPerson}
              </h3>
              <p className="text-xs text-zinc-500">
                {viewStyle === "companies"
                  ? `${m.contactPerson} • ${m.roleTitle}`
                  : `${m.roleTitle} at ${m.companyName}`}
              </p>

              <p className="mt-2.5 line-clamp-2 text-xs leading-relaxed text-zinc-600">{m.bio}</p>

              {m.productsServices.length > 0 && (
                <div className="mt-3">
                  <div className="text-[10px] font-bold tracking-wider text-emerald-700 uppercase">
                    Supplies
                  </div>
                  <div className="mt-1 text-xs text-zinc-700">
                    {m.productsServices.slice(0, 2).join(" • ")}
                  </div>
                </div>
              )}

              {m.supplierNeeds.length > 0 && (
                <div className="mt-2">
                  <div className="text-[10px] font-bold tracking-wider text-amber-700 uppercase">
                    Seeking Suppliers
                  </div>
                  <div className="mt-1 text-xs text-zinc-700">
                    {m.supplierNeeds.slice(0, 2).join(" • ")}
                  </div>
                </div>
              )}
            </div>

            <div className="mt-4 flex items-center justify-between border-t border-zinc-100 pt-3">
              <div className="flex flex-wrap gap-1">
                {m.sources.slice(0, 2).map((s) => (
                  <SourceBadge key={s} source={s} />
                ))}
              </div>
              <span className="text-xs font-semibold text-sky-700">{m.telegramHandle}</span>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}

export function MatchmakerView({
  currentMember,
  members,
  matches,
  onSelectMember,
  onSendTelegram,
  onTrackDeal,
  onTrackPartnerDeal,
}: {
  currentMember: Member;
  members: Member[];
  matches: SupplierCustomerMatch[];
  onSelectMember: (m: Member) => void;
  onSendTelegram: (
    recipientLabel: string,
    handle: string,
    message: string,
    channelType?: "Individual" | "Group" | "Channel"
  ) => Promise<void>;
  onTrackDeal?: (match: SupplierCustomerMatch) => Promise<void>;
  onTrackPartnerDeal?: (
    targetMember: Member,
    targetRole: "supplier" | "customer",
    topic: string
  ) => Promise<void>;
}) {
  const [finderMode, setFinderMode] = useState<"suppliers" | "customers" | "pairs">("suppliers");
  const [scope, setScope] = useState<"all" | "mine">("all");
  const [categoryFilter, setCategoryFilter] = useState<"All" | MemberCategory>("All");
  const [search, setSearch] = useState("");
  const [sentIds, setSentIds] = useState<Record<string, boolean>>({});
  const [broadcastSent, setBroadcastSent] = useState(false);

  const otherMembers = members.filter((m) => {
    if (m.id === currentMember.id) return false;
    if (categoryFilter !== "All" && m.category !== categoryFilter) return false;
    return true;
  });

  // Mode 1 & 2: Find Suppliers (Buy) or Find Customers (Sell) with fuzzy typo + synonym matching
  const effectiveQuery =
    search.trim() ||
    (finderMode === "suppliers"
      ? currentMember.supplierNeeds.join(" ")
      : currentMember.productsServices.join(" "));

  const partnerResults =
    finderMode === "pairs"
      ? []
      : search.trim()
        ? searchMembersByRole(
            otherMembers,
            search.trim(),
            finderMode === "suppliers" ? "supplier" : "customer"
          )
        : effectiveQuery
          ? searchMembersByRole(
              otherMembers,
              effectiveQuery,
              finderMode === "suppliers" ? "supplier" : "customer"
            )
          : otherMembers.map((m) => ({
              member: m,
              score: 10,
              matchPercent: 75,
              matchedOn:
                finderMode === "suppliers"
                  ? m.productsServices.slice(0, 2).map((s) => `Supplies: ${s}`)
                  : m.supplierNeeds.slice(0, 2).map((n) => `Actively Needs: ${n}`),
              correctedTerms: [],
            }));

  const correctedTerms = Array.from(
    new Set(partnerResults.flatMap((r) => r.correctedTerms))
  );

  // Mode 3: AI Pairwise Matches (also fuzzy + synonym aware!)
  const visibleMatches = matches.filter((m) => {
    if (
      scope === "mine" &&
      m.supplierId !== currentMember.id &&
      m.customerId !== currentMember.id
    ) {
      return false;
    }
    if (
      categoryFilter !== "All" &&
      m.supplierCategory !== categoryFilter &&
      m.customerCategory !== categoryFilter
    ) {
      return false;
    }
    return matchesPairQuery(m, search);
  });

  const handleIntro = async (match: SupplierCustomerMatch) => {
    await onSendTelegram(
      `${match.supplierContact} ↔ ${match.customerContact}`,
      match.supplierTelegram,
      match.suggestedIntro,
      "Individual"
    );
    setSentIds((prev) => ({ ...prev, [match.id]: true }));
  };

  const handlePartnerIntro = async (target: Member, role: "supplier" | "customer", reason: string) => {
    const msg =
      role === "supplier"
        ? `Hi ${target.contactPerson} (${target.telegramHandle}), I found ${target.companyName} in CorporateConnections Cambodia while searching for suppliers (${search.trim() || reason}). I am ${currentMember.contactPerson} from ${currentMember.companyName} — could we discuss your services?`
        : `Hi ${target.contactPerson} (${target.telegramHandle}), I saw ${target.companyName} has a need matching our offerings (${search.trim() || currentMember.productsServices[0] || "B2B services"}). I am ${currentMember.contactPerson} from ${currentMember.companyName} via CorporateConnections Cambodia — would love to share how we can help!`;
    await onSendTelegram(
      `${target.contactPerson} (${target.companyName})`,
      target.telegramHandle,
      msg,
      "Individual"
    );
    setSentIds((prev) => ({ ...prev, [`${role}-${target.id}`]: true }));
  };

  const supplierChips = [
    "Tax consultation service",
    "Bookkeeping & accounting",
    "Digital & AI solutions",
    "Cold-chain logistics",
    "Solar rooftop power",
    "Export packaging",
  ];

  const customerChips = [
    "Digital solutions",
    "AI solutions & automation",
    "Bookkeeping & ERP software",
    "Tax consultation & legal",
    "Cold-chain freight",
    "Solar rooftop EPC",
  ];

  return (
    <div className="space-y-5">
      <div className="flex flex-col gap-3 lg:flex-row lg:items-end lg:justify-between">
        <div>
          <h1 className="font-serif text-2xl font-bold text-zinc-900">
            Find Suppliers, Customers &amp; AI Matches
          </h1>
          <p className="text-xs text-zinc-500">
            Search Cambodia members by what you need to <strong>buy (Suppliers)</strong> or who
            needs what you <strong>sell (Customers)</strong> — with typo tolerance &amp; B2B
            synonym matching.
          </p>
        </div>

        {/* 3 Clear Finder Modes */}
        <div className="inline-flex flex-wrap rounded-xl border border-zinc-200 bg-white p-1 text-xs shadow-2xs">
          <button
            type="button"
            onClick={() => {
              setFinderMode("suppliers");
              setBroadcastSent(false);
            }}
            className={`rounded-lg px-3.5 py-2 font-bold transition ${
              finderMode === "suppliers"
                ? "bg-emerald-700 text-white"
                : "text-zinc-600 hover:text-zinc-900"
            }`}
          >
            Find Suppliers (Buy)
          </button>
          <button
            type="button"
            onClick={() => {
              setFinderMode("customers");
              setBroadcastSent(false);
            }}
            className={`rounded-lg px-3.5 py-2 font-bold transition ${
              finderMode === "customers"
                ? "bg-amber-600 text-white"
                : "text-zinc-600 hover:text-zinc-900"
            }`}
          >
            Find Customers (Sell)
          </button>
          <button
            type="button"
            onClick={() => {
              setFinderMode("pairs");
              setBroadcastSent(false);
            }}
            className={`rounded-lg px-3.5 py-2 font-bold transition ${
              finderMode === "pairs"
                ? "bg-zinc-900 text-[#FFD100]"
                : "text-zinc-600 hover:text-zinc-900"
            }`}
          >
            AI Auto-Matches ({matches.length})
          </button>
        </div>
      </div>

      {/* Smart Search Bar + Filters + Quick Chips */}
      <div className="space-y-3 rounded-2xl border border-zinc-200 bg-white p-4 shadow-2xs">
        <div className="flex flex-col gap-2.5 sm:flex-row">
          <div className="relative flex-1">
            <Search className="pointer-events-none absolute top-2.5 left-3.5 h-4 w-4 text-zinc-400" />
            <input
              value={search}
              onChange={(e) => {
                setSearch(e.target.value);
                setBroadcastSent(false);
              }}
              placeholder={
                finderMode === "suppliers"
                  ? 'What supplier do you need? e.g. "Tax consultation", "Bookkeeping", "Solar rooftop", "Packaging"…'
                  : finderMode === "customers"
                    ? 'What solution do you sell? e.g. "Digital solutions", "Bookkeeping", "AI solutions", "Cold-chain"…'
                    : 'Filter Supplier → Customer pairs e.g. "Digital solution", "Tax", "Logistics", "Solar"…'
              }
              className="w-full rounded-xl border border-zinc-200 bg-zinc-50 py-2.5 pr-4 pl-10 text-xs text-zinc-900 focus:border-zinc-900 focus:bg-white focus:outline-none"
            />
          </div>

          <select
            value={categoryFilter}
            onChange={(e) => setCategoryFilter(e.target.value as "All" | MemberCategory)}
            className="rounded-xl border border-zinc-200 bg-zinc-50 px-3 py-2 text-xs font-semibold text-zinc-800"
          >
            <option value="All">All Categories</option>
            <option value="Active Member">Active Members Only</option>
            <option value="Prospective Member">Prospective Members</option>
            <option value="Lead Member">Lead Members</option>
          </select>

          {finderMode === "pairs" ? (
            <div className="inline-flex rounded-xl border border-zinc-200 bg-zinc-50 p-1 text-xs">
              <button
                type="button"
                onClick={() => setScope("all")}
                className={`rounded-lg px-3 py-1 font-semibold ${
                  scope === "all" ? "bg-zinc-900 text-white" : "text-zinc-600"
                }`}
              >
                All Network
              </button>
              <button
                type="button"
                onClick={() => setScope("mine")}
                className={`rounded-lg px-3 py-1 font-semibold ${
                  scope === "mine" ? "bg-zinc-900 text-white" : "text-zinc-600"
                }`}
              >
                For {currentMember.companyName.split(" ")[0]}
              </button>
            </div>
          ) : (
            <button
              type="button"
              onClick={() => setSearch("")}
              className="rounded-xl border border-zinc-200 bg-zinc-50 px-3 py-2 text-xs font-semibold text-zinc-700 hover:bg-zinc-100"
              title="Match using your company's profile"
            >
              Match My Profile
            </button>
          )}
        </div>

        {/* Example Search Chips */}
        <div className="flex flex-wrap items-center gap-1.5">
          <span className="text-[11px] font-semibold text-zinc-400">
            {finderMode === "suppliers"
              ? "Popular supplier searches:"
              : finderMode === "customers"
                ? "Find buyers needing:"
                : "Filter pairs:"}
          </span>
          {(finderMode === "customers" ? customerChips : supplierChips).map((chip) => (
            <button
              key={chip}
              type="button"
              onClick={() => setSearch(chip)}
              className={`rounded-full px-2.5 py-1 text-[11px] font-medium transition ${
                search.toLowerCase() === chip.toLowerCase()
                  ? "bg-zinc-900 text-white"
                  : "bg-zinc-100 text-zinc-700 hover:bg-zinc-200"
              }`}
            >
              {chip}
            </button>
          ))}
        </div>

        {/* Smart Context / Typo Correction Banner */}
        {finderMode !== "pairs" && (
          <div className="flex flex-wrap items-center justify-between gap-2 border-t border-zinc-100 pt-2.5 text-[11px] text-zinc-500">
            <div>
              {search.trim() ? (
                <>
                  Showing <strong>{partnerResults.length}</strong>{" "}
                  {finderMode === "suppliers" ? "supplier(s)" : "potential customer(s)"} matching{" "}
                  <span className="font-semibold text-zinc-900">&ldquo;{search.trim()}&rdquo;</span>
                </>
              ) : (
                <>
                  Auto-matched for <strong>{currentMember.companyName}</strong> based on your{" "}
                  {finderMode === "suppliers" ? "Supplier Needs" : "Products & Services"} (
                  <strong>{partnerResults.length}</strong> results)
                </>
              )}
            </div>
            {correctedTerms.length > 0 && (
              <span className="inline-flex items-center gap-1 rounded-full bg-indigo-50 px-2.5 py-0.5 text-[11px] font-semibold text-indigo-700">
                <Sparkles className="h-3 w-3" /> Smart typo match: {correctedTerms.join(", ")}
              </span>
            )}
          </div>
        )}
      </div>

      {/* MODE 1 & 2 RESULTS: SUPPLIERS OR CUSTOMERS */}
      {finderMode !== "pairs" ? (
        partnerResults.length > 0 ? (
          <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
            {partnerResults.map(({ member: m, matchPercent, matchedOn }) => {
              const roleKey = finderMode === "suppliers" ? "supplier" : "customer";
              const isSent = sentIds[`${roleKey}-${m.id}`];
              return (
                <div
                  key={m.id}
                  className="flex flex-col justify-between rounded-2xl border border-zinc-200 bg-white p-5 shadow-2xs transition hover:border-zinc-300"
                >
                  <div>
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <div className="flex items-center gap-2">
                        <span
                          className={`inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-[11px] font-bold ${
                            finderMode === "suppliers"
                              ? "bg-emerald-50 text-emerald-800 ring-1 ring-emerald-600/20"
                              : "bg-amber-50 text-amber-800 ring-1 ring-amber-600/20"
                          }`}
                        >
                          {matchPercent}% {finderMode === "suppliers" ? "Supplier Fit" : "Customer Fit"}
                        </span>
                        <CategoryBadge category={m.category} size="xs" />
                      </div>
                      <span className="text-[11px] font-medium text-zinc-500">
                        {m.industry} • {m.city}
                      </span>
                    </div>

                    <div
                      onClick={() => onSelectMember(m)}
                      className="mt-3 cursor-pointer"
                    >
                      <h3 className="text-base font-bold text-zinc-900 hover:text-emerald-800">
                        {m.companyName}
                      </h3>
                      <p className="text-xs text-zinc-600">
                        {m.contactPerson} • {m.roleTitle} •{" "}
                        <span className="font-semibold text-sky-700">{m.telegramHandle}</span>
                      </p>
                    </div>

                    {/* Why They Match Box */}
                    <div
                      className={`mt-3 rounded-xl border p-3 text-xs ${
                        finderMode === "suppliers"
                          ? "border-emerald-200/80 bg-emerald-50/40"
                          : "border-amber-200/80 bg-amber-50/40"
                      }`}
                    >
                      <div
                        className={`text-[10px] font-bold tracking-wider uppercase ${
                          finderMode === "suppliers" ? "text-emerald-800" : "text-amber-800"
                        }`}
                      >
                        {finderMode === "suppliers"
                          ? "Why This Supplier Matches"
                          : "Why This Company Needs Your Solution"}
                      </div>
                      <ul className="mt-1.5 space-y-1 text-zinc-800">
                        {matchedOn.map((reason, i) => (
                          <li key={i} className="flex items-start gap-1.5 text-[11px] font-medium">
                            <span
                              className={`mt-1 h-1.5 w-1.5 shrink-0 rounded-full ${
                                finderMode === "suppliers" ? "bg-emerald-600" : "bg-amber-600"
                              }`}
                            />
                            {reason}
                          </li>
                        ))}
                      </ul>
                    </div>

                    {/* Secondary Info */}
                    <div className="mt-3 text-[11px] text-zinc-500">
                      {finderMode === "suppliers" ? (
                        <span>
                          <strong>Also supplies:</strong>{" "}
                          {m.productsServices.slice(0, 3).join(" • ") || m.bio}
                        </span>
                      ) : (
                        <span>
                          <strong>Their business:</strong> {m.bio}
                        </span>
                      )}
                    </div>
                  </div>

                  <div className="mt-4 flex flex-wrap items-center justify-between gap-2 border-t border-zinc-100 pt-3">
                    <button
                      type="button"
                      onClick={() => onSelectMember(m)}
                      className="rounded-lg border border-zinc-200 px-3 py-1.5 text-xs font-semibold text-zinc-700 hover:bg-zinc-50"
                    >
                      View Profile
                    </button>
                    <div className="flex flex-wrap gap-2">
                      {onTrackPartnerDeal && (
                        <button
                          type="button"
                          onClick={() =>
                            onTrackPartnerDeal(
                              m,
                              roleKey,
                              search.trim() || matchedOn[0] || m.industry
                            )
                          }
                          className="rounded-lg border border-emerald-200 bg-emerald-50 px-3 py-1.5 text-xs font-bold text-emerald-800 hover:bg-emerald-100"
                        >
                          + Track Deal ($)
                        </button>
                      )}
                      <button
                        type="button"
                        onClick={() =>
                          handlePartnerIntro(m, roleKey, matchedOn[0] || m.industry)
                        }
                        className="inline-flex items-center gap-1.5 rounded-lg bg-zinc-900 px-3.5 py-1.5 text-xs font-semibold text-white hover:bg-zinc-800"
                      >
                        {isSent ? (
                          <>
                            <Check className="h-3.5 w-3.5 text-emerald-400" />
                            Sent on Telegram
                          </>
                        ) : (
                          <>
                            <Send className="h-3.5 w-3.5" />
                            {finderMode === "suppliers" ? "Request Quote" : "Pitch on Telegram"}
                          </>
                        )}
                      </button>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        ) : (
          /* Helpful Zero-Result Fallback with 1-Click Deal Room Broadcast */
          <div className="rounded-2xl border border-zinc-200 bg-white p-8 text-center">
            <h3 className="font-serif text-lg font-bold text-zinc-900">
              No direct {finderMode === "suppliers" ? "supplier" : "customer"} match found for
              &ldquo;{search}&rdquo;
            </h3>
            <p className="mx-auto mt-1.5 max-w-md text-xs text-zinc-600">
              Try a broader term (like <strong>tax consultation</strong>,{" "}
              <strong>bookkeeping</strong>, <strong>digital solutions</strong>, or{" "}
              <strong>AI solutions</strong>), or broadcast your request straight to the Cambodia
              Deal Room on Telegram.
            </p>
            <div className="mt-4 flex flex-wrap justify-center gap-2">
              <button
                type="button"
                onClick={() => setSearch("")}
                className="rounded-xl border border-zinc-200 px-4 py-2 text-xs font-semibold text-zinc-700 hover:bg-zinc-50"
              >
                Reset Search
              </button>
              <button
                type="button"
                disabled={broadcastSent}
                onClick={async () => {
                  await onSendTelegram(
                    "CC Cambodia — Supplier & Deal Room",
                    "@cc_cambodia_deals",
                    `📢 Member ${finderMode === "suppliers" ? "Supplier Request" : "Customer Offer"} from ${currentMember.contactPerson} (${currentMember.companyName}, ${currentMember.telegramHandle}): Looking for ${finderMode === "suppliers" ? "a trusted Cambodia supplier for" : "Cambodia customers who need"} "${search}". Please DM ${currentMember.telegramHandle}!`,
                    "Group"
                  );
                  setBroadcastSent(true);
                }}
                className="inline-flex items-center gap-1.5 rounded-xl bg-[#2AABEE] px-4 py-2 text-xs font-bold text-white hover:bg-[#1e98d8] disabled:bg-emerald-600"
              >
                <Send className="h-3.5 w-3.5" />
                {broadcastSent
                  ? "Posted to Telegram Deal Room!"
                  : "Post Request to Telegram Deal Room"}
              </button>
            </div>
          </div>
        )
      ) : (
        /* MODE 3: AI PAIRWISE AUTO-MATCHES */
        <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
          {visibleMatches.map((m) => {
            const supplierObj = members.find((x) => x.id === m.supplierId);
            const customerObj = members.find((x) => x.id === m.customerId);
            return (
              <div
                key={m.id}
                className="flex flex-col justify-between rounded-2xl border border-zinc-200 bg-white p-5 shadow-xs"
              >
                <div>
                  <div className="flex items-center justify-between gap-2">
                    <span className="inline-flex items-center gap-1.5 rounded-full bg-emerald-50 px-3 py-1 text-xs font-bold text-emerald-800 ring-1 ring-emerald-600/20">
                      <Handshake className="h-3.5 w-3.5" />
                      {m.score}% Synergy Score
                    </span>
                    <span className="text-[11px] font-medium text-zinc-500">
                      {m.supplierIndustry} → {m.customerIndustry}
                    </span>
                  </div>

                  <div className="mt-4 grid grid-cols-1 gap-3 sm:grid-cols-2">
                    <div
                      onClick={() => supplierObj && onSelectMember(supplierObj)}
                      className="cursor-pointer rounded-xl border border-emerald-200/70 bg-emerald-50/40 p-3 transition hover:bg-emerald-50"
                    >
                      <div className="text-[10px] font-bold tracking-wider text-emerald-700 uppercase">
                        Supplier
                      </div>
                      <div className="mt-1 text-xs font-bold text-zinc-900">
                        {m.supplierCompany}
                      </div>
                      <div className="text-[11px] text-zinc-600">
                        {m.supplierContact} ({m.supplierTelegram})
                      </div>
                      <div className="mt-2 text-[11px] font-medium text-emerald-900">
                        Supplies: {m.matchedOfferings.join(", ")}
                      </div>
                    </div>

                    <div
                      onClick={() => customerObj && onSelectMember(customerObj)}
                      className="cursor-pointer rounded-xl border border-amber-200/70 bg-amber-50/40 p-3 transition hover:bg-amber-50"
                    >
                      <div className="text-[10px] font-bold tracking-wider text-amber-800 uppercase">
                        Customer / Buyer
                      </div>
                      <div className="mt-1 text-xs font-bold text-zinc-900">
                        {m.customerCompany}
                      </div>
                      <div className="text-[11px] text-zinc-600">
                        {m.customerContact} ({m.customerTelegram})
                      </div>
                      <div className="mt-2 text-[11px] font-medium text-amber-900">
                        Needs: {m.matchedNeeds.join(", ")}
                      </div>
                    </div>
                  </div>

                  <p className="mt-3 text-xs leading-relaxed text-zinc-600">{m.rationale}</p>
                </div>

                <div className="mt-4 flex flex-wrap items-center justify-between gap-2 border-t border-zinc-100 pt-3">
                  <CategoryBadge category={m.supplierCategory} size="xs" />
                  <div className="flex flex-wrap gap-2">
                    {onTrackDeal && (
                      <button
                        type="button"
                        onClick={() => onTrackDeal(m)}
                        className="inline-flex items-center gap-1 rounded-lg border border-emerald-200 bg-emerald-50 px-3 py-2 text-xs font-bold text-emerald-800 hover:bg-emerald-100"
                      >
                        + Track Deal ($)
                      </button>
                    )}
                    <button
                      type="button"
                      onClick={() => handleIntro(m)}
                      className="inline-flex items-center gap-1.5 rounded-lg bg-zinc-900 px-3.5 py-2 text-xs font-semibold text-white transition hover:bg-zinc-800"
                    >
                      {sentIds[m.id] ? (
                        <>
                          <Check className="h-3.5 w-3.5 text-emerald-400" />
                          Telegram Intro Sent
                        </>
                      ) : (
                        <>
                          <Send className="h-3.5 w-3.5" />
                          Introduce via Telegram
                        </>
                      )}
                    </button>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}

export function MemberChatbotAndPosterView({
  currentMember,
  posters,
  onSwitchToActiveDemo,
  onSelectMemberById,
  onSharePosterTelegram,
  onSendTelegram,
  onRefresh,
}: {
  currentMember: Member;
  posters: PosterSpec[];
  onSwitchToActiveDemo: () => void;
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
  onRefresh: () => Promise<void>;
}) {
  const [subTab, setSubTab] = useState<"chat" | "posters">("chat");
  const [input, setInput] = useState("");
  const [loading, setLoading] = useState(false);
  const [messages, setMessages] = useState<MemberChatMessage[]>([
    {
      id: "welcome",
      role: "assistant",
      text: `Hello ${currentMember.contactPerson}! I am the CorporateConnections Cambodia AI Business Agent (synced with Telegram @CCCambodiaAIBot). Ask me to search for Suppliers or Customers in our Member Database, compute your top Customer–Supplier matches, or create a shareable promotional poster for your friends & Telegram groups.`,
    },
  ]);

  // Active-Member-Only Gate!
  if (currentMember.category !== "Active Member") {
    return (
      <div className="mx-auto max-w-2xl rounded-2xl border border-amber-200 bg-white p-8 text-center shadow-sm">
        <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-amber-50 text-amber-700 ring-1 ring-amber-200">
          <Lock className="h-7 w-7" />
        </div>
        <div className="mt-4 flex justify-center">
          <CategoryBadge category={currentMember.category} />
        </div>
        <h2 className="mt-3 font-serif text-2xl font-bold text-zinc-900">
          Active Member Access Required
        </h2>
        <p className="mx-auto mt-2 max-w-lg text-sm leading-relaxed text-zinc-600">
          Only <strong>Active Members</strong> of CorporateConnections Cambodia can use the AI
          Chatbot &amp; Telegram Webhook Bot (<code>@CCCambodiaAIBot</code>) to search Suppliers
          and Customers in the Member Database or generate promotional posters.
        </p>
        <div className="mt-6 rounded-xl border border-zinc-200 bg-zinc-50 p-4 text-left text-xs text-zinc-600">
          <div className="font-bold text-zinc-900">Your Current Account:</div>
          <div className="mt-1">
            {currentMember.contactPerson} • {currentMember.companyName} (
            {currentMember.telegramHandle})
          </div>
          <div className="mt-1 text-amber-800">
            Status: <strong>{currentMember.category}</strong> — Ask one of the 3 Administrators to
            promote your account to <strong>Active Member</strong> to unlock full AI &amp; Telegram
            access.
          </div>
        </div>
        <div className="mt-6 flex flex-wrap justify-center gap-3">
          <button
            type="button"
            onClick={onSwitchToActiveDemo}
            className="inline-flex items-center gap-2 rounded-xl bg-zinc-900 px-5 py-2.5 text-xs font-bold text-white hover:bg-zinc-800"
          >
            <ShieldCheck className="h-4 w-4 text-emerald-400" />
            Switch Persona to Active Member (Sokha Chan)
          </button>
        </div>
      </div>
    );
  }

  const sendPrompt = async (promptText: string) => {
    const trimmed = promptText.trim();
    if (!trimmed || loading) return;

    const userMsg: MemberChatMessage = {
      id: `u-${Date.now()}`,
      role: "user",
      text: trimmed,
    };
    setMessages((prev) => [...prev, userMsg]);
    setInput("");
    setLoading(true);

    try {
      const res = await fetch("/api/member-agent", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          memberId: currentMember.id,
          message: trimmed,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setMessages((prev) => [
          ...prev,
          {
            id: `e-${Date.now()}`,
            role: "assistant",
            text: data.message || data.error || "Access denied.",
          },
        ]);
      } else {
        setMessages((prev) => [
          ...prev,
          {
            id: `a-${Date.now()}`,
            role: "assistant",
            text: data.reply,
            matchedMembers: data.matchedMembers,
            matches: data.matches,
            poster: data.poster,
          },
        ]);
        if (data.poster) {
          await onRefresh();
        }
      }
    } finally {
      setLoading(false);
    }
  };

  const quickPrompts = [
    "Find suppliers for solar rooftop power or packaging",
    "Find customers who need cold-chain logistics or export",
    "Show my best customer–supplier matches",
    "Create a promotional business poster for my Telegram group",
    "Create a chapter invitation poster to send to my friends",
  ];

  return (
    <div className="space-y-5">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <div className="flex items-center gap-2">
            <h1 className="font-serif text-2xl font-bold text-zinc-900">
              AI Business Chatbot &amp; Poster Studio
            </h1>
            <span className="inline-flex items-center gap-1 rounded-full bg-emerald-50 px-2.5 py-0.5 text-[11px] font-bold text-emerald-700 ring-1 ring-emerald-600/20">
              <ShieldCheck className="h-3.5 w-3.5" /> Active Member Verified
            </span>
          </div>
          <p className="text-xs text-zinc-500">
            Synced with Telegram Webhook <code>@CCCambodiaAIBot</code> — search Suppliers &amp;
            Customers or create share-ready posters for friends &amp; groups.
          </p>
        </div>

        <div className="inline-flex rounded-xl border border-zinc-200 bg-white p-1 text-xs">
          <button
            type="button"
            onClick={() => setSubTab("chat")}
            className={`inline-flex items-center gap-1.5 rounded-lg px-3.5 py-1.5 font-semibold ${
              subTab === "chat" ? "bg-zinc-900 text-white" : "text-zinc-600"
            }`}
          >
            <Bot className="h-3.5 w-3.5" /> AI Chatbot
          </button>
          <button
            type="button"
            onClick={() => setSubTab("posters")}
            className={`inline-flex items-center gap-1.5 rounded-lg px-3.5 py-1.5 font-semibold ${
              subTab === "posters" ? "bg-zinc-900 text-white" : "text-zinc-600"
            }`}
          >
            <ImageIcon className="h-3.5 w-3.5" /> Saved Posters ({posters.length})
          </button>
        </div>
      </div>

      {subTab === "chat" ? (
        <div className="flex h-[calc(100vh-240px)] min-h-[560px] flex-col overflow-hidden rounded-2xl border border-zinc-200 bg-white shadow-sm">
          {/* Quick Prompts */}
          <div className="flex flex-wrap gap-2 border-b border-zinc-100 bg-zinc-50/80 px-4 py-3">
            {quickPrompts.map((qp) => (
              <button
                key={qp}
                type="button"
                onClick={() => sendPrompt(qp)}
                className="rounded-full bg-white px-3 py-1 text-[11px] font-medium text-zinc-700 ring-1 ring-zinc-200 transition hover:bg-zinc-900 hover:text-white"
              >
                {qp}
              </button>
            ))}
          </div>

          {/* Messages Feed */}
          <div className="flex-1 space-y-4 overflow-y-auto p-5">
            {messages.map((msg) => (
              <div
                key={msg.id}
                className={`flex ${msg.role === "user" ? "justify-end" : "justify-start"}`}
              >
                <div
                  className={`max-w-3xl space-y-3 rounded-2xl px-4 py-3 text-sm ${
                    msg.role === "user"
                      ? "bg-zinc-900 text-white"
                      : "border border-zinc-200 bg-zinc-50 text-zinc-800"
                  }`}
                >
                  <div className="whitespace-pre-line leading-relaxed">
                    {msg.text.replace(/\*\*/g, "")}
                  </div>

                  {/* Matched Suppliers/Customers */}
                  {msg.matchedMembers && msg.matchedMembers.length > 0 && (
                    <div className="grid grid-cols-1 gap-2.5 pt-1 sm:grid-cols-2">
                      {msg.matchedMembers.map((mm) => (
                        <div
                          key={mm.id}
                          className="rounded-xl border border-zinc-200 bg-white p-3 text-xs shadow-2xs"
                        >
                          <div className="flex items-center justify-between gap-1">
                            <CategoryBadge category={mm.category} size="xs" />
                            <span className="text-[11px] text-zinc-500">{mm.city}</span>
                          </div>
                          <div className="mt-2 font-bold text-zinc-900">{mm.companyName}</div>
                          <div className="text-[11px] text-zinc-600">
                            {mm.contactPerson} • {mm.telegramHandle}
                          </div>
                          <div className="mt-1.5 text-[11px] text-emerald-700">
                            {mm.matchedOn[0]}
                          </div>
                          <div className="mt-2.5 flex gap-2">
                            <button
                              type="button"
                              onClick={() => onSelectMemberById(mm.id)}
                              className="flex-1 rounded-lg border border-zinc-200 py-1 text-[11px] font-semibold text-zinc-700 hover:bg-zinc-50"
                            >
                              View Profile
                            </button>
                            <button
                              type="button"
                              onClick={() =>
                                onSendTelegram(
                                  `${mm.contactPerson} (${mm.companyName})`,
                                  mm.telegramHandle,
                                  `Hi ${mm.contactPerson}, I found ${mm.companyName} via CorporateConnections Cambodia AI Bot. I am ${currentMember.contactPerson} from ${currentMember.companyName} — would love to discuss a B2B partnership!`,
                                  "Individual"
                                )
                              }
                              className="flex-1 rounded-lg bg-sky-600 py-1 text-[11px] font-semibold text-white hover:bg-sky-700"
                            >
                              Telegram Intro
                            </button>
                          </div>
                        </div>
                      ))}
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
                        </div>
                      ))}
                    </div>
                  )}

                  {/* Generated Interactive Poster */}
                  {msg.poster && (
                    <div className="pt-2">
                      <PosterCanvasCard
                        poster={msg.poster}
                        onShareTelegram={onSharePosterTelegram}
                        compact
                      />
                    </div>
                  )}
                </div>
              </div>
            ))}
            {loading && (
              <div className="text-xs font-medium text-zinc-500">
                AI Agent is searching Member Database / designing poster…
              </div>
            )}
          </div>

          {/* Input Bar */}
          <form
            onSubmit={(e) => {
              e.preventDefault();
              sendPrompt(input);
            }}
            className="flex items-center gap-2 border-t border-zinc-200 bg-white p-3"
          >
            <input
              value={input}
              onChange={(e) => setInput(e.target.value)}
              placeholder='Ask e.g. "Find solar suppliers", "Who needs cold-chain freight?", or "Create a poster for my Telegram group"…'
              className="flex-1 rounded-xl border border-zinc-200 bg-zinc-50 px-4 py-2.5 text-xs text-zinc-900 focus:border-zinc-900 focus:bg-white focus:outline-none"
            />
            <button
              type="submit"
              disabled={loading || !input.trim()}
              className="inline-flex items-center gap-1.5 rounded-xl bg-zinc-900 px-4 py-2.5 text-xs font-bold text-white hover:bg-zinc-800 disabled:opacity-50"
            >
              <Send className="h-3.5 w-3.5" /> Send
            </button>
          </form>
        </div>
      ) : (
        <div className="space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-zinc-200 bg-white p-4">
            <div>
              <div className="text-sm font-bold text-zinc-900">Quick Generate a New Poster</div>
              <div className="text-xs text-zinc-500">
                Instantly generates a branded CC Cambodia poster for {currentMember.companyName}
              </div>
            </div>
            <div className="flex flex-wrap gap-2">
              <button
                type="button"
                onClick={() => {
                  setSubTab("chat");
                  sendPrompt("Create a promotional spotlight poster for my company");
                }}
                className="rounded-lg bg-zinc-900 px-3 py-2 text-xs font-semibold text-white hover:bg-zinc-800"
              >
                + Business Spotlight
              </button>
              <button
                type="button"
                onClick={() => {
                  setSubTab("chat");
                  sendPrompt("Create a poster looking for suppliers and partners");
                }}
                className="rounded-lg bg-emerald-700 px-3 py-2 text-xs font-semibold text-white hover:bg-emerald-800"
              >
                + Seeking Suppliers
              </button>
              <button
                type="button"
                onClick={() => {
                  setSubTab("chat");
                  sendPrompt("Create an executive chapter invitation poster for my friends");
                }}
                className="rounded-lg bg-amber-600 px-3 py-2 text-xs font-semibold text-white hover:bg-amber-700"
              >
                + Friend Invitation
              </button>
            </div>
          </div>

          <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
            {posters.map((p) => (
              <PosterCanvasCard
                key={p.id}
                poster={p}
                onShareTelegram={onSharePosterTelegram}
              />
            ))}
          </div>
        </div>
      )}
    </div>
  );
}

export function MemberMessagesView({
  currentMember,
  members,
  outreachLogs,
  onSendTelegram,
}: {
  currentMember: Member;
  members: Member[];
  outreachLogs: OutreachLog[];
  onSendTelegram: (
    recipientLabel: string,
    handle: string,
    message: string,
    channelType?: "Individual" | "Group" | "Channel"
  ) => Promise<void>;
}) {
  const [selectedId, setSelectedId] = useState(
    members.find((m) => m.id !== currentMember.id)?.id || members[0]?.id || ""
  );
  const [text, setText] = useState("");
  const [sending, setSending] = useState(false);

  const selected = members.find((m) => m.id === selectedId);

  const handleSend = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selected || !text.trim()) return;
    setSending(true);
    try {
      await onSendTelegram(
        `${selected.contactPerson} (${selected.companyName})`,
        selected.telegramHandle,
        text.trim(),
        "Individual"
      );
      setText("");
    } finally {
      setSending(false);
    }
  };

  return (
    <div className="grid grid-cols-1 gap-5 lg:grid-cols-3">
      <div className="rounded-2xl border border-zinc-200 bg-white p-4">
        <h2 className="text-sm font-bold text-zinc-900">Member Telegram Contacts</h2>
        <div className="mt-3 max-h-[540px] space-y-1.5 overflow-y-auto">
          {members
            .filter((m) => m.id !== currentMember.id)
            .map((m) => (
              <button
                key={m.id}
                type="button"
                onClick={() => setSelectedId(m.id)}
                className={`w-full rounded-xl p-3 text-left transition ${
                  selectedId === m.id
                    ? "bg-zinc-900 text-white"
                    : "bg-zinc-50 text-zinc-800 hover:bg-zinc-100"
                }`}
              >
                <div className="flex items-center justify-between text-xs font-bold">
                  <span>{m.contactPerson}</span>
                  <span
                    className={`text-[10px] ${
                      selectedId === m.id ? "text-amber-300" : "text-sky-700"
                    }`}
                  >
                    {m.telegramHandle}
                  </span>
                </div>
                <div
                  className={`mt-0.5 text-[11px] ${
                    selectedId === m.id ? "text-zinc-300" : "text-zinc-500"
                  }`}
                >
                  {m.companyName}
                </div>
              </button>
            ))}
        </div>
      </div>

      <div className="flex flex-col rounded-2xl border border-zinc-200 bg-white lg:col-span-2">
        <div className="flex items-center justify-between border-b border-zinc-200 px-5 py-4">
          <div>
            <div className="text-sm font-bold text-zinc-900">
              {selected ? `${selected.contactPerson} • ${selected.companyName}` : "Select Member"}
            </div>
            <div className="text-xs text-sky-700">{selected?.telegramHandle}</div>
          </div>
          {selected && <CategoryBadge category={selected.category} size="xs" />}
        </div>

        <div className="flex-1 space-y-3 overflow-y-auto p-5" style={{ maxHeight: 420 }}>
          {outreachLogs.map((log) => (
            <div
              key={log.id}
              className="rounded-xl border border-zinc-200 bg-zinc-50/70 p-3.5 text-xs"
            >
              <div className="flex items-center justify-between text-[11px]">
                <span className="font-bold text-zinc-900">
                  {log.sentBy} → {log.recipientLabel} ({log.recipientHandleOrId})
                </span>
                <span className="rounded bg-sky-100 px-2 py-0.5 text-[10px] font-semibold text-sky-800">
                  {log.channelType} • {log.mode}
                </span>
              </div>
              <p className="mt-1.5 whitespace-pre-line text-zinc-700">{log.message}</p>
            </div>
          ))}
        </div>

        <form
          onSubmit={handleSend}
          className="flex items-center gap-2 border-t border-zinc-200 p-4"
        >
          <MessageSquare className="h-4 w-4 text-zinc-400" />
          <input
            value={text}
            onChange={(e) => setText(e.target.value)}
            placeholder={`Send a Telegram message to ${selected?.contactPerson || "member"}…`}
            className="flex-1 rounded-xl border border-zinc-200 bg-zinc-50 px-3.5 py-2 text-xs focus:border-zinc-900 focus:bg-white focus:outline-none"
          />
          <button
            type="submit"
            disabled={sending || !text.trim()}
            className="inline-flex items-center gap-1.5 rounded-xl bg-sky-600 px-4 py-2 text-xs font-bold text-white hover:bg-sky-700 disabled:opacity-50"
          >
            <Send className="h-3.5 w-3.5" /> Send
          </button>
        </form>
      </div>
    </div>
  );
}

export function MyProfileView({
  member,
  onSaved,
}: {
  member: Member;
  onSaved: () => Promise<void>;
}) {
  const [companyName, setCompanyName] = useState(member.companyName);
  const [contactPerson, setContactPerson] = useState(member.contactPerson);
  const [telegramHandle, setTelegramHandle] = useState(member.telegramHandle);
  const [phone, setPhone] = useState(member.phone);
  const [bio, setBio] = useState(member.bio);
  const [suppliesText, setSuppliesText] = useState(member.productsServices.join(", "));
  const [needsText, setNeedsText] = useState(member.supplierNeeds.join(", "));
  const [saving, setSaving] = useState(false);
  const [saved, setSaved] = useState(false);

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    try {
      await fetch(`/api/members/${member.id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          companyName,
          contactPerson,
          telegramHandle,
          phone,
          bio,
          productsServices: suppliesText
            .split(",")
            .map((s) => s.trim())
            .filter(Boolean),
          supplierNeeds: needsText
            .split(",")
            .map((s) => s.trim())
            .filter(Boolean),
        }),
      });
      await onSaved();
      setSaved(true);
      setTimeout(() => setSaved(false), 2500);
    } finally {
      setSaving(false);
    }
  };

  return (
    <form
      onSubmit={handleSave}
      className="mx-auto max-w-3xl space-y-5 rounded-2xl border border-zinc-200 bg-white p-6"
    >
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-zinc-100 pb-4">
        <div>
          <h1 className="font-serif text-xl font-bold text-zinc-900">My Business Profile</h1>
          <p className="text-xs text-zinc-500">
            Powers the AI Supplier–Customer Matchmaker &amp; Telegram Bot lookup
          </p>
        </div>
        <CategoryBadge category={member.category} />
      </div>

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
        <div>
          <label className="mb-1 block text-xs font-semibold text-zinc-700">Company Name</label>
          <input
            value={companyName}
            onChange={(e) => setCompanyName(e.target.value)}
            className="w-full rounded-xl border border-zinc-200 px-3 py-2 text-xs"
          />
        </div>
        <div>
          <label className="mb-1 block text-xs font-semibold text-zinc-700">Contact Person</label>
          <input
            value={contactPerson}
            onChange={(e) => setContactPerson(e.target.value)}
            className="w-full rounded-xl border border-zinc-200 px-3 py-2 text-xs"
          />
        </div>
        <div>
          <label className="mb-1 block text-xs font-semibold text-zinc-700">Telegram Handle</label>
          <input
            value={telegramHandle}
            onChange={(e) => setTelegramHandle(e.target.value)}
            className="w-full rounded-xl border border-zinc-200 px-3 py-2 text-xs"
          />
        </div>
        <div>
          <label className="mb-1 block text-xs font-semibold text-zinc-700">Phone</label>
          <input
            value={phone}
            onChange={(e) => setPhone(e.target.value)}
            className="w-full rounded-xl border border-zinc-200 px-3 py-2 text-xs"
          />
        </div>
      </div>

      <div>
        <label className="mb-1 block text-xs font-semibold text-zinc-700">Company Summary</label>
        <textarea
          rows={3}
          value={bio}
          onChange={(e) => setBio(e.target.value)}
          className="w-full rounded-xl border border-zinc-200 px-3 py-2 text-xs"
        />
      </div>

      <div>
        <label className="mb-1 block text-xs font-semibold text-emerald-800">
          Products &amp; Services We Supply (comma-separated)
        </label>
        <textarea
          rows={2}
          value={suppliesText}
          onChange={(e) => setSuppliesText(e.target.value)}
          className="w-full rounded-xl border border-emerald-200 bg-emerald-50/30 px-3 py-2 text-xs"
        />
      </div>

      <div>
        <label className="mb-1 block text-xs font-semibold text-amber-800">
          Suppliers We Need (comma-separated)
        </label>
        <textarea
          rows={2}
          value={needsText}
          onChange={(e) => setNeedsText(e.target.value)}
          className="w-full rounded-xl border border-amber-200 bg-amber-50/30 px-3 py-2 text-xs"
        />
      </div>

      <div className="flex justify-end">
        <button
          type="submit"
          disabled={saving}
          className="inline-flex items-center gap-1.5 rounded-xl bg-zinc-900 px-5 py-2.5 text-xs font-bold text-white hover:bg-zinc-800"
        >
          {saved ? (
            <>
              <Check className="h-4 w-4 text-emerald-400" /> Profile Saved &amp; Re-matched!
            </>
          ) : saving ? (
            "Saving…"
          ) : (
            "Save Business Profile"
          )}
        </button>
      </div>
    </form>
  );
}
