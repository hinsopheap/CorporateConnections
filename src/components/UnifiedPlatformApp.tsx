"use client";

import { useCallback, useEffect, useState } from "react";
import {
  LayoutDashboard,
  Users,
  Handshake,
  Bot,
  MessageSquare,
  UserCircle,
  Shield,
  Compass,
  Database,
  Radio,
  Menu,
  X,
  CheckCircle2,
  Send,
  Bell,
  DollarSign,
  Calendar,
  LogIn,
} from "lucide-react";
import {
  Administrator,
  Member,
  PosterSpec,
  StoreState,
  SupplierCustomerMatch,
} from "@/lib/types";
import { CategoryBadge } from "./CategoryBadge";
import { MemberDetailDrawer } from "./MemberDetailDrawer";
import {
  MemberChatbotAndPosterView,
  MemberDirectoryView,
  MemberMessagesView,
  MemberOverviewView,
  MatchmakerView,
  MyProfileView,
} from "./MemberPortalViews";
import {
  AdminAgentView,
  AdminDatabaseView,
  AdminLeadDiscoveryView,
  AdminStripBanner,
  AdminTelegramAndAutomationsView,
} from "./AdminPanelViews";
import {
  AdminTelegramInterface,
  MemberTelegramInterface,
} from "./TelegramBotInterfaces";
import {
  AuthLoginModal,
  ChapterEventsView,
  DealsPipelineView,
} from "./DealsAndEventsViews";

interface HydratedState extends StoreState {
  matches: SupplierCustomerMatch[];
  telegramGroups: Array<{
    id: string;
    name: string;
    handle: string;
    type: "Group" | "Channel";
    memberCount: number;
    categoryScope: string;
  }>;
  telegramConfig: {
    isLiveConfigured: boolean;
    botUsername: string;
    webhookPath: string;
  };
}

type WorkspaceMode = "member" | "admin";

export function UnifiedPlatformApp() {
  const [data, setData] = useState<HydratedState | null>(null);
  const [mode, setMode] = useState<WorkspaceMode>("member");
  const [memberTab, setMemberTab] = useState<string>("overview");
  const [adminTab, setAdminTab] = useState<string>("admin-agent");
  const [currentMemberId, setCurrentMemberId] = useState<string>("mem-01");
  const [activeAdminId, setActiveAdminId] = useState<Administrator["id"]>("admin-1");
  const [selectedDrawerMemberId, setSelectedDrawerMemberId] = useState<string | null>(null);
  const [mobileOpen, setMobileOpen] = useState(false);
  const [alertsDropdownOpen, setAlertsDropdownOpen] = useState(false);
  const [loginModalOpen, setLoginModalOpen] = useState(false);
  const [authSession, setAuthSession] = useState<{
    role: "admin" | "member";
    id: string;
    name: string;
    telegramHandle: string;
  } | null>(null);
  const [toast, setToast] = useState<string | null>(null);

  const showToast = (msg: string) => {
    setToast(msg);
    setTimeout(() => setToast(null), 3200);
  };

  const fetchState = useCallback(async () => {
    const res = await fetch("/api/state", { cache: "no-store" });
    if (res.ok) {
      const json = (await res.json()) as HydratedState;
      setData(json);
    }
  }, []);

  useEffect(() => {
    fetchState();
    fetch("/api/auth", { cache: "no-store" })
      .then((r) => (r.ok ? r.json() : null))
      .then((res) => {
        if (res?.authenticated && res.session) {
          setAuthSession(res.session);
          if (res.session.role === "admin") {
            setMode("admin");
            setActiveAdminId(res.session.id as Administrator["id"]);
          } else {
            setMode("member");
            setCurrentMemberId(res.session.id);
          }
        }
      })
      .catch(() => {});
  }, [fetchState]);

  if (!data) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-[#F7F8FA]">
        <div className="text-center">
          <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-2xl bg-[#111315] font-serif text-lg font-bold text-[#FFD100]">
            CC
          </div>
          <p className="mt-3 text-xs font-semibold tracking-wider text-zinc-500 uppercase">
            Loading CorporateConnections Cambodia AI Hub…
          </p>
        </div>
      </div>
    );
  }

  const currentMember: Member =
    data.members.find((m) => m.id === currentMemberId) || data.members[0];
  const activeAdmin: Administrator =
    data.administrators.find((a) => a.id === activeAdminId) || data.administrators[0];
  const drawerMember: Member | null = selectedDrawerMemberId
    ? data.members.find((m) => m.id === selectedDrawerMemberId) || null
    : null;

  const memberAlerts = (data.telegramAlerts || []).filter((a) => a.audience === "member");
  const adminAlerts = (data.telegramAlerts || []).filter((a) => a.audience === "admin");
  const unreadMemberAlerts = memberAlerts.filter((a) => !a.read).length;
  const unreadAdminAlerts = adminAlerts.filter((a) => !a.read).length;

  const handleMarkAlertsRead = async (audience: "admin" | "member") => {
    await fetch("/api/alerts", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ markAllForAudience: audience }),
    });
    await fetchState();
  };

  const handleSendTelegram = async (
    recipientLabel: string,
    handle: string,
    message: string,
    channelType: "Individual" | "Group" | "Channel" = "Individual"
  ) => {
    const res = await fetch("/api/telegram/send", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        channelType,
        recipientLabel,
        recipientHandleOrId: handle,
        message,
        sentBy: mode === "admin" ? activeAdmin.name : currentMember.contactPerson,
        sentByRole: mode === "admin" ? "Admin" : "Active Member",
        adminId: mode === "admin" ? activeAdmin.id : undefined,
      }),
    });
    if (res.ok) {
      await fetchState();
      showToast(`Telegram ${channelType} message sent to ${recipientLabel}`);
    }
  };

  const handleSharePosterTelegram = async (
    poster: PosterSpec,
    targetHandle: string,
    targetLabel: string,
    channelType: "Individual" | "Group",
    pngDataUrl?: string
  ) => {
    const caption = `🎨 [Poster] ${poster.headline}\n\n${poster.subheadline}\n\n${poster.highlights
      .map((h) => `✦ ${h}`)
      .join("\n")}\n\n${poster.ctaText}\n— ${poster.companyName} (${poster.telegramHandle})`;

    await fetch("/api/telegram/send-photo", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        channelType,
        recipientLabel: targetLabel,
        recipientHandleOrId: targetHandle,
        caption,
        pngDataUrl,
        sentBy: currentMember.contactPerson,
        posterId: poster.id,
      }),
    });
    await fetchState();
    showToast(`PNG Poster sent via Telegram sendPhoto to ${targetLabel}!`);
  };

  const handleTrackDealFromMatch = async (match: SupplierCustomerMatch) => {
    const res = await fetch("/api/deals", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        title: `${match.matchedOfferings[0] || "B2B Supply Partnership"} (${match.supplierCompany.split(" ")[0]} → ${match.customerCompany.split(" ")[0]})`,
        supplierId: match.supplierId,
        customerId: match.customerId,
        stage: "Intro Sent",
        valueUsd: 50000,
        notes: match.rationale,
        referredBy: mode === "admin" ? activeAdmin.name : currentMember.contactPerson,
      }),
    });
    if (res.ok) {
      await fetchState();
      showToast("Added match to Deal & ROI Tracker ($50,000 est.)!");
      if (mode === "member") setMemberTab("deals");
      else setAdminTab("admin-deals");
    }
  };

  const handleTrackPartnerDeal = async (
    targetMember: Member,
    targetRole: "supplier" | "customer",
    topic: string
  ) => {
    const supplierId = targetRole === "supplier" ? targetMember.id : currentMember.id;
    const customerId = targetRole === "supplier" ? currentMember.id : targetMember.id;
    const cleanTopic = topic.replace(/^(Supplies|Actively Needs|Sector|Overview|Seeking|Profile):\s*/i, "");
    const res = await fetch("/api/deals", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        title: `${cleanTopic.slice(0, 60)} (${targetMember.companyName.split(" ")[0]})`,
        supplierId,
        customerId,
        stage: "Intro Sent",
        valueUsd: 40000,
        notes: `Matched via Supplier & Customer Finder (${targetRole} search).`,
        referredBy: currentMember.contactPerson,
      }),
    });
    if (res.ok) {
      await fetchState();
      showToast(`Deal logged with ${targetMember.companyName} in Deals & ROI ($)!`);
      setMemberTab("deals");
    }
  };

  const handleImportLead = async (leadId: string) => {
    const res = await fetch("/api/leads", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        leadId,
        adminId: activeAdmin.id,
      }),
    });
    if (res.ok) {
      const json = await res.json();
      await fetchState();
      showToast(
        `Added ${json.member?.contactPerson || "Lead"} to Member Database under Lead Member!`
      );
    }
  };

  const memberNav = [
    { id: "overview", label: "Overview", icon: LayoutDashboard },
    {
      id: "telegram-bot",
      label: "Telegram Bot UI",
      icon: Send,
      badge: unreadMemberAlerts > 0 ? `${unreadMemberAlerts} New` : "Live Bot",
    },
    { id: "directory", label: "Member Directory", icon: Users },
    { id: "matches", label: "Find Suppliers & Customers", icon: Handshake },
    { id: "deals", label: "Deals & ROI ($)", icon: DollarSign },
    { id: "events", label: "Chapter Events", icon: Calendar },
    { id: "chatbot", label: "AI Chatbot & Posters", icon: Bot, badge: "Active Only" },
    { id: "messages", label: "Telegram Messages", icon: MessageSquare },
    { id: "profile", label: "My Profile", icon: UserCircle },
  ];

  const adminNav = [
    { id: "admin-agent", label: "Admin AI Agent", icon: Bot, badge: "3 Admins" },
    {
      id: "admin-telegram-bot",
      label: "Admin Telegram Bot",
      icon: Send,
      badge: unreadAdminAlerts > 0 ? `${unreadAdminAlerts} Alerts` : "Bot UI",
    },
    { id: "lead-discovery", label: "Lead Discovery", icon: Compass },
    { id: "admin-database", label: "Member DB & CSV", icon: Database },
    { id: "admin-deals", label: "Deals & ROI ($)", icon: DollarSign },
    { id: "admin-events", label: "Chapter Events", icon: Calendar },
    { id: "admin-telegram", label: "Outreach, Webhook & Cron", icon: Radio },
  ];

  // Quick persona choices so stakeholders can test Active vs Prospective vs Lead immediately
  const demoMemberPersonas = [
    data.members.find((m) => m.category === "Active Member"),
    data.members.find((m) => m.category === "Prospective Member"),
    data.members.find((m) => m.category === "Lead Member"),
  ].filter(Boolean) as Member[];

  const SidebarContent = (
    <div className="flex h-full flex-col bg-[#111315] text-zinc-200">
      {/* Brand Header */}
      <div className="flex items-center justify-between border-b border-white/10 px-5 py-5">
        <div className="flex items-center gap-3">
          <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-[#FFD100] font-serif text-base font-black text-zinc-950 shadow-sm">
            CC
          </div>
          <div>
            <div className="text-xs font-extrabold tracking-wide text-white">
              CC CAMBODIA HUB
            </div>
            <div className="text-[10px] font-medium text-zinc-400">
              AI Network • Telegram Bot
            </div>
          </div>
        </div>
        <button
          type="button"
          onClick={() => setMobileOpen(false)}
          className="rounded-lg p-1 text-zinc-400 hover:bg-white/10 lg:hidden"
        >
          <X className="h-5 w-5" />
        </button>
      </div>

      {/* Mode Switcher (Unified Single App: Member Portal + Admin Panel) */}
      <div className="p-4">
        <div className="grid grid-cols-2 gap-1 rounded-xl bg-white/5 p-1 text-xs">
          <button
            type="button"
            onClick={() => {
              setMode("member");
              setMobileOpen(false);
            }}
            className={`rounded-lg py-2 font-bold transition ${
              mode === "member"
                ? "bg-[#FFD100] text-zinc-950"
                : "text-zinc-400 hover:text-white"
            }`}
          >
            Member Portal
          </button>
          <button
            type="button"
            onClick={() => {
              setMode("admin");
              setMobileOpen(false);
            }}
            className={`inline-flex items-center justify-center gap-1 rounded-lg py-2 font-bold transition ${
              mode === "admin"
                ? "bg-[#FFD100] text-zinc-950"
                : "text-zinc-400 hover:text-white"
            }`}
          >
            <Shield className="h-3.5 w-3.5" /> Admin Panel
          </button>
        </div>
      </div>

      {/* Navigation */}
      <nav className="flex-1 space-y-1 overflow-y-auto px-3">
        <div className="px-3 pb-1 text-[10px] font-bold tracking-widest text-zinc-500 uppercase">
          {mode === "member" ? "Member Workspace" : "3-Admin Operations"}
        </div>

        {(mode === "member" ? memberNav : adminNav).map((item) => {
          const Icon = item.icon;
          const active = mode === "member" ? memberTab === item.id : adminTab === item.id;
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => {
                if (mode === "member") setMemberTab(item.id);
                else setAdminTab(item.id);
                setMobileOpen(false);
              }}
              className={`flex w-full items-center justify-between rounded-xl px-3 py-2.5 text-xs font-semibold transition ${
                active
                  ? "bg-white/12 text-white ring-1 ring-white/10"
                  : "text-zinc-400 hover:bg-white/5 hover:text-zinc-100"
              }`}
            >
              <span className="flex items-center gap-2.5">
                <Icon className={`h-4 w-4 ${active ? "text-[#FFD100]" : "text-zinc-500"}`} />
                {item.label}
              </span>
              {item.badge && (
                <span
                  className={`rounded-full px-2 py-0.5 text-[9px] font-bold uppercase ${
                    active
                      ? "bg-[#FFD100]/20 text-[#FFD100]"
                      : "bg-white/10 text-zinc-400"
                  }`}
                >
                  {item.badge}
                </span>
              )}
            </button>
          );
        })}
      </nav>

      {/* Active Persona / Admin Switcher Footer */}
      <div className="border-t border-white/10 p-4">
        {mode === "member" ? (
          <div className="space-y-2">
            <div className="text-[10px] font-bold tracking-wider text-zinc-500 uppercase">
              Switch Demo Member Tier
            </div>
            <select
              value={currentMember.id}
              onChange={(e) => setCurrentMemberId(e.target.value)}
              className="w-full rounded-xl border border-white/15 bg-white/5 px-2.5 py-2 text-xs font-medium text-white focus:border-[#FFD100] focus:outline-none"
            >
              {demoMemberPersonas.map((p) => (
                <option key={p.id} value={p.id} className="bg-zinc-900 text-white">
                  {p.contactPerson} ({p.category})
                </option>
              ))}
              <optgroup label="All Members" className="bg-zinc-900 text-zinc-400">
                {data.members.map((m) => (
                  <option key={m.id} value={m.id} className="bg-zinc-900 text-white">
                    {m.contactPerson} — {m.companyName} ({m.category})
                  </option>
                ))}
              </optgroup>
            </select>
            <div className="flex items-center justify-between pt-1">
              <CategoryBadge category={currentMember.category} size="xs" />
              <span className="text-[11px] text-zinc-400">{currentMember.telegramHandle}</span>
            </div>
          </div>
        ) : (
          <div className="space-y-2">
            <div className="text-[10px] font-bold tracking-wider text-zinc-500 uppercase">
              3 Authorized Administrators
            </div>
            <div className="space-y-1">
              {data.administrators.map((adm) => (
                <button
                  key={adm.id}
                  type="button"
                  onClick={() => setActiveAdminId(adm.id)}
                  className={`flex w-full items-center justify-between rounded-lg px-2.5 py-1.5 text-left text-[11px] transition ${
                    activeAdmin.id === adm.id
                      ? "bg-[#FFD100]/15 font-bold text-[#FFD100]"
                      : "text-zinc-400 hover:bg-white/5 hover:text-zinc-200"
                  }`}
                >
                  <span>{adm.name}</span>
                  <span className="text-[10px] opacity-75">{adm.avatarInitials}</span>
                </button>
              ))}
            </div>
          </div>
        )}
      </div>
    </div>
  );

  return (
    <div className="flex min-h-screen bg-[#F7F8FA]">
      {/* Desktop Sidebar */}
      <aside className="hidden w-68 shrink-0 lg:block">{SidebarContent}</aside>

      {/* Mobile Drawer Sidebar */}
      {mobileOpen && (
        <div className="fixed inset-0 z-50 flex lg:hidden">
          <div className="w-72">{SidebarContent}</div>
          <div
            className="flex-1 bg-black/50"
            onClick={() => setMobileOpen(false)}
          />
        </div>
      )}

      {/* Main Content Area */}
      <div className="flex min-w-0 flex-1 flex-col">
        {/* Top Bar */}
        <header className="sticky top-0 z-30 flex items-center justify-between border-b border-zinc-200 bg-white/90 px-4 py-3 backdrop-blur-md sm:px-6">
          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={() => setMobileOpen(true)}
              className="rounded-lg p-1.5 text-zinc-700 hover:bg-zinc-100 lg:hidden"
            >
              <Menu className="h-5 w-5" />
            </button>
            <div className="text-xs font-medium text-zinc-500">
              <span className="font-bold text-zinc-900">CorporateConnections® Cambodia</span>
              <span className="mx-2 text-zinc-300">/</span>
              <span>{mode === "member" ? "Member Portal" : "Admin Panel"}</span>
            </div>
          </div>

          <div className="relative flex items-center gap-3">
            <button
              type="button"
              onClick={() => setAlertsDropdownOpen((v) => !v)}
              className="relative inline-flex items-center gap-1.5 rounded-full bg-sky-50 px-3 py-1.5 text-[11px] font-semibold text-sky-800 ring-1 ring-sky-600/20 transition hover:bg-sky-100"
            >
              <Bell className="h-3.5 w-3.5 text-[#2AABEE]" />
              <span className="hidden sm:inline">
                {mode === "admin" ? "Admin Telegram Alerts" : "New Member Alerts"}
              </span>
              {(mode === "admin" ? unreadAdminAlerts : unreadMemberAlerts) > 0 && (
                <span className="inline-flex h-4 min-w-4 items-center justify-center rounded-full bg-rose-600 px-1 text-[10px] font-bold text-white">
                  {mode === "admin" ? unreadAdminAlerts : unreadMemberAlerts}
                </span>
              )}
            </button>

            {alertsDropdownOpen && (
              <div className="absolute top-11 right-0 z-50 w-88 overflow-hidden rounded-2xl border border-zinc-200 bg-white shadow-xl">
                <div className="flex items-center justify-between border-b border-zinc-100 bg-zinc-50 px-4 py-3">
                  <div className="text-xs font-bold text-zinc-900">
                    {mode === "admin"
                      ? "Admin Alerts via Telegram"
                      : "New Member Joining Alerts"}
                  </div>
                  <button
                    type="button"
                    onClick={() => handleMarkAlertsRead(mode)}
                    className="text-[11px] font-semibold text-sky-700 hover:underline"
                  >
                    Mark all read
                  </button>
                </div>
                <div className="max-h-80 divide-y divide-zinc-100 overflow-y-auto">
                  {(mode === "admin" ? adminAlerts : memberAlerts).slice(0, 6).map((al) => (
                    <div
                      key={al.id}
                      className={`p-3.5 text-xs ${al.read ? "bg-white" : "bg-sky-50/50"}`}
                    >
                      <div className="flex items-center justify-between gap-2">
                        <span className="font-bold text-zinc-900">{al.title}</span>
                        <span className="text-[10px] text-sky-700">{al.telegramChannel}</span>
                      </div>
                      <p className="mt-1 text-[11px] leading-relaxed text-zinc-600">
                        {al.message}
                      </p>
                    </div>
                  ))}
                </div>
                <div className="border-t border-zinc-100 bg-zinc-50 p-2.5 text-center">
                  <button
                    type="button"
                    onClick={() => {
                      setAlertsDropdownOpen(false);
                      if (mode === "admin") setAdminTab("admin-telegram-bot");
                      else setMemberTab("telegram-bot");
                    }}
                    className="text-xs font-bold text-[#1A8CD8] hover:underline"
                  >
                    Open Live Telegram Interface →
                  </button>
                </div>
              </div>
            )}

            <button
              type="button"
              onClick={() => setLoginModalOpen(true)}
              className={`inline-flex items-center gap-1.5 rounded-full px-3 py-1.5 text-[11px] font-bold transition ${
                authSession
                  ? "bg-emerald-50 text-emerald-800 ring-1 ring-emerald-600/20 hover:bg-emerald-100"
                  : "bg-zinc-100 text-zinc-800 hover:bg-zinc-200"
              }`}
            >
              <LogIn className="h-3.5 w-3.5" />
              <span className="hidden sm:inline">
                {authSession ? `Signed In: ${authSession.name}` : "Sign In"}
              </span>
            </button>

            {mode === "member" ? (
              <div className="flex items-center gap-2">
                <CategoryBadge category={currentMember.category} size="xs" />
                <span className="hidden text-xs font-semibold text-zinc-800 sm:inline">
                  {currentMember.contactPerson}
                </span>
              </div>
            ) : (
              <span className="inline-flex items-center gap-1.5 rounded-full bg-zinc-900 px-3 py-1 text-xs font-semibold text-[#FFD100]">
                <Shield className="h-3.5 w-3.5" /> {activeAdmin.name}
              </span>
            )}
          </div>
        </header>

        {/* Workspace Canvas */}
        <main className="mx-auto w-full max-w-7xl flex-1 p-4 sm:p-6">
          {mode === "member" ? (
            <>
              {memberTab === "overview" && (
                <MemberOverviewView
                  currentMember={currentMember}
                  members={data.members}
                  matches={data.matches}
                  outreachLogs={data.outreachLogs}
                  memberAlerts={memberAlerts}
                  onNavigate={setMemberTab}
                  onSelectMember={(m) => setSelectedDrawerMemberId(m.id)}
                  onSendTelegram={handleSendTelegram}
                  onRefresh={fetchState}
                />
              )}
              {memberTab === "telegram-bot" && (
                <MemberTelegramInterface
                  key={currentMember.id}
                  currentMember={currentMember}
                  memberAlerts={memberAlerts}
                  onSelectMemberById={(id) => setSelectedDrawerMemberId(id)}
                  onSharePosterTelegram={handleSharePosterTelegram}
                  onSendTelegram={handleSendTelegram}
                  onMarkAlertsRead={() => handleMarkAlertsRead("member")}
                  onSwitchToActiveDemo={() => setCurrentMemberId("mem-01")}
                  onRefresh={fetchState}
                />
              )}
              {memberTab === "directory" && (
                <MemberDirectoryView
                  members={data.members}
                  onSelectMember={(m) => setSelectedDrawerMemberId(m.id)}
                />
              )}
              {memberTab === "matches" && (
                <MatchmakerView
                  currentMember={currentMember}
                  members={data.members}
                  matches={data.matches}
                  onSelectMember={(m) => setSelectedDrawerMemberId(m.id)}
                  onSendTelegram={handleSendTelegram}
                  onTrackDeal={handleTrackDealFromMatch}
                  onTrackPartnerDeal={handleTrackPartnerDeal}
                />
              )}
              {memberTab === "deals" && (
                <DealsPipelineView
                  deals={data.deals || []}
                  members={data.members}
                  currentActorName={currentMember.contactPerson}
                  onRefresh={fetchState}
                  onToast={showToast}
                />
              )}
              {memberTab === "events" && (
                <ChapterEventsView
                  events={data.events || []}
                  currentMember={currentMember}
                  isAdminMode={false}
                  activeAdminId={activeAdmin.id}
                  onRefresh={fetchState}
                  onToast={showToast}
                />
              )}
              {memberTab === "chatbot" && (
                <MemberChatbotAndPosterView
                  currentMember={currentMember}
                  posters={data.posters}
                  onSwitchToActiveDemo={() => setCurrentMemberId("mem-01")}
                  onSelectMemberById={(id) => setSelectedDrawerMemberId(id)}
                  onSharePosterTelegram={handleSharePosterTelegram}
                  onSendTelegram={handleSendTelegram}
                  onRefresh={fetchState}
                />
              )}
              {memberTab === "messages" && (
                <MemberMessagesView
                  currentMember={currentMember}
                  members={data.members}
                  outreachLogs={data.outreachLogs}
                  onSendTelegram={handleSendTelegram}
                />
              )}
              {memberTab === "profile" && (
                <MyProfileView member={currentMember} onSaved={fetchState} />
              )}
            </>
          ) : (
            <div className="space-y-6">
              <AdminStripBanner
                administrators={data.administrators}
                activeAdmin={activeAdmin}
                adminAlerts={adminAlerts}
                onSelectAdmin={setActiveAdminId}
                onOpenAdminTelegram={() => setAdminTab("admin-telegram-bot")}
                onMarkAdminAlertsRead={() => handleMarkAlertsRead("admin")}
              />

              {adminTab === "admin-agent" && (
                <AdminAgentView
                  activeAdmin={activeAdmin}
                  discoveredLeads={data.discoveredLeads}
                  adminAuditLog={data.adminAuditLog}
                  onImportLead={handleImportLead}
                  onSendTelegram={handleSendTelegram}
                />
              )}
              {adminTab === "admin-telegram-bot" && (
                <AdminTelegramInterface
                  key={activeAdmin.id}
                  activeAdmin={activeAdmin}
                  adminAlerts={adminAlerts}
                  discoveredLeads={data.discoveredLeads}
                  onImportLead={handleImportLead}
                  onSendTelegram={handleSendTelegram}
                  onMarkAdminAlertsRead={() => handleMarkAlertsRead("admin")}
                  onRefresh={fetchState}
                />
              )}
              {adminTab === "lead-discovery" && (
                <AdminLeadDiscoveryView
                  leads={data.discoveredLeads}
                  onImportLead={handleImportLead}
                />
              )}
              {adminTab === "admin-database" && (
                <AdminDatabaseView
                  members={data.members}
                  activeAdminId={activeAdmin.id}
                  onSelectMember={(m) => setSelectedDrawerMemberId(m.id)}
                  onRefresh={fetchState}
                  onToast={showToast}
                />
              )}
              {adminTab === "admin-deals" && (
                <DealsPipelineView
                  deals={data.deals || []}
                  members={data.members}
                  currentActorName={activeAdmin.name}
                  onRefresh={fetchState}
                  onToast={showToast}
                />
              )}
              {adminTab === "admin-events" && (
                <ChapterEventsView
                  events={data.events || []}
                  currentMember={currentMember}
                  isAdminMode={true}
                  activeAdminId={activeAdmin.id}
                  onRefresh={fetchState}
                  onToast={showToast}
                />
              )}
              {adminTab === "admin-telegram" && (
                <AdminTelegramAndAutomationsView
                  members={data.members}
                  telegramGroups={data.telegramGroups}
                  outreachLogs={data.outreachLogs}
                  automations={data.automations}
                  webhookLogs={data.webhookLogs}
                  telegramConfig={data.telegramConfig}
                  activeAdminId={activeAdmin.id}
                  onSendTelegram={handleSendTelegram}
                  onRefresh={fetchState}
                />
              )}
            </div>
          )}
        </main>
      </div>

      {/* Member Slide-Over Profile Drawer */}
      <MemberDetailDrawer
        key={drawerMember?.id || "none"}
        member={drawerMember}
        isAdminMode={mode === "admin"}
        activeAdminId={activeAdmin.id}
        onClose={() => setSelectedDrawerMemberId(null)}
        onUpdated={fetchState}
        onSendTelegram={(label, handle, msg) =>
          handleSendTelegram(label, handle, msg, "Individual")
        }
      />

      {/* Secure Login / Session Modal */}
      <AuthLoginModal
        open={loginModalOpen}
        session={authSession}
        administrators={data.administrators}
        onClose={() => setLoginModalOpen(false)}
        onAuthenticated={(s) => {
          setAuthSession(s);
          if (s.role === "admin") {
            setMode("admin");
            setActiveAdminId(s.id as Administrator["id"]);
          } else {
            setMode("member");
            setCurrentMemberId(s.id);
          }
          showToast(`Signed in securely as ${s.name} (${s.role})`);
        }}
        onLoggedOut={() => {
          setAuthSession(null);
          showToast("Signed out of session.");
        }}
      />

      {/* Toast Notification */}
      {toast && (
        <div className="fixed right-5 bottom-5 z-50 flex items-center gap-2 rounded-xl bg-zinc-900 px-4 py-3 text-xs font-semibold text-white shadow-xl ring-1 ring-white/15">
          <CheckCircle2 className="h-4 w-4 text-emerald-400" />
          {toast}
        </div>
      )}
    </div>
  );
}
