"use client";

import { useState } from "react";
import {
  Plus,
  Calendar,
  MapPin,
  Users,
  Check,
  UserPlus,
  Send,
  X,
  Lock,
  Shield,
  LogOut,
} from "lucide-react";
import { CAMBODIA_CITIES } from "@/lib/seed-data";
import {
  Administrator,
  ChapterEvent,
  Member,
} from "@/lib/types";

export function ChapterEventsView({
  events,
  currentMember,
  isAdminMode,
  activeAdminId,
  onRefresh,
  onToast,
}: {
  events: ChapterEvent[];
  currentMember: Member;
  isAdminMode: boolean;
  activeAdminId: string;
  onRefresh: () => Promise<void>;
  onToast: (msg: string) => void;
}) {
  const [showCreate, setShowCreate] = useState(false);
  const [evtTitle, setEvtTitle] = useState("");
  const [evtCity, setEvtCity] = useState("Phnom Penh");
  const [evtVenue, setEvtVenue] = useState("");
  const [evtDate, setEvtDate] = useState("2026-12-29");
  const [evtTime, setEvtTime] = useState("07:30 AM – 10:00 AM ICT");
  const [evtDesc, setEvtDesc] = useState("");
  const [creating, setCreating] = useState(false);

  const [guestModalEventId, setGuestModalEventId] = useState<string | null>(null);
  const [guestName, setGuestName] = useState("");
  const [guestCompany, setGuestCompany] = useState("");
  const [guestTelegram, setGuestTelegram] = useState("");
  const [rsvpingId, setRsvpingId] = useState<string | null>(null);

  const handleCreateEvent = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!evtTitle.trim() || !evtVenue.trim()) return;
    setCreating(true);
    try {
      const res = await fetch("/api/events", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          title: evtTitle.trim(),
          city: evtCity,
          venue: evtVenue.trim(),
          dateIso: evtDate,
          timeLabel: evtTime,
          description: evtDesc.trim(),
          adminId: activeAdminId,
          broadcastTelegram: true,
        }),
      });
      if (res.ok) {
        setEvtTitle("");
        setEvtVenue("");
        setEvtDesc("");
        setShowCreate(false);
        await onRefresh();
        onToast("Cambodia Chapter Event created & broadcast to Telegram group!");
      }
    } finally {
      setCreating(false);
    }
  };

  const handleRsvp = async (
    eventId: string,
    status: "Confirmed" | "Bringing Guest",
    guest?: { name: string; company: string; telegram: string }
  ) => {
    setRsvpingId(eventId);
    try {
      const res = await fetch(`/api/events/${eventId}/rsvp`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          memberId: currentMember.id,
          status,
          guestName: guest?.name,
          guestCompany: guest?.company,
          guestTelegram: guest?.telegram,
        }),
      });
      if (res.ok) {
        setGuestModalEventId(null);
        setGuestName("");
        setGuestCompany("");
        setGuestTelegram("");
        await onRefresh();
        onToast(
          status === "Bringing Guest"
            ? "Seat confirmed + Prospective Guest registered & Telegram alerted!"
            : "Seat confirmed & Admin Telegram alerted!"
        );
      }
    } finally {
      setRsvpingId(null);
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h1 className="font-serif text-2xl font-bold text-zinc-900">
            Cambodia Chapter Events &amp; Telegram RSVP
          </h1>
          <p className="text-xs text-zinc-500">
            Phnom Penh &amp; Siem Reap executive roundtables with 1-click seat confirmation and
            Prospective Guest auto-registration.
          </p>
        </div>
        {isAdminMode && (
          <button
            type="button"
            onClick={() => setShowCreate((v) => !v)}
            className="inline-flex items-center gap-1.5 rounded-xl bg-zinc-900 px-4 py-2.5 text-xs font-bold text-[#FFD100] hover:bg-zinc-800"
          >
            <Plus className="h-4 w-4" /> Create &amp; Broadcast Event
          </button>
        )}
      </div>

      {isAdminMode && showCreate && (
        <form
          onSubmit={handleCreateEvent}
          className="space-y-3 rounded-2xl border border-zinc-200 bg-white p-5"
        >
          <h3 className="text-sm font-bold text-zinc-900">
            Publish New Cambodia Chapter Event (Auto-Broadcasts to Telegram)
          </h3>
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4">
            <input
              required
              value={evtTitle}
              onChange={(e) => setEvtTitle(e.target.value)}
              placeholder="Event title"
              className="rounded-xl border border-zinc-200 bg-zinc-50 px-3 py-2 text-xs sm:col-span-2"
            />
            <select
              value={evtCity}
              onChange={(e) => setEvtCity(e.target.value)}
              className="rounded-xl border border-zinc-200 bg-zinc-50 px-3 py-2 text-xs"
            >
              {CAMBODIA_CITIES.map((c) => (
                <option key={c} value={c}>
                  {c}, Cambodia
                </option>
              ))}
            </select>
            <input
              type="date"
              required
              value={evtDate}
              onChange={(e) => setEvtDate(e.target.value)}
              className="rounded-xl border border-zinc-200 bg-zinc-50 px-3 py-2 text-xs"
            />
            <input
              required
              value={evtVenue}
              onChange={(e) => setEvtVenue(e.target.value)}
              placeholder="Venue (e.g. Rosewood Phnom Penh)"
              className="rounded-xl border border-zinc-200 bg-zinc-50 px-3 py-2 text-xs sm:col-span-2"
            />
            <input
              value={evtTime}
              onChange={(e) => setEvtTime(e.target.value)}
              placeholder="Time window"
              className="rounded-xl border border-zinc-200 bg-zinc-50 px-3 py-2 text-xs sm:col-span-2"
            />
          </div>
          <div className="flex flex-col gap-2 sm:flex-row">
            <input
              value={evtDesc}
              onChange={(e) => setEvtDesc(e.target.value)}
              placeholder="Event agenda & target industries…"
              className="flex-1 rounded-xl border border-zinc-200 bg-zinc-50 px-3 py-2 text-xs"
            />
            <button
              type="submit"
              disabled={creating}
              className="inline-flex items-center justify-center gap-1.5 rounded-xl bg-[#2AABEE] px-4 py-2 text-xs font-bold text-white hover:bg-[#1e98d8]"
            >
              <Send className="h-3.5 w-3.5" />
              {creating ? "Publishing…" : "Publish & Send Telegram Invite"}
            </button>
          </div>
        </form>
      )}

      <div className="grid grid-cols-1 gap-5 lg:grid-cols-2">
        {events.map((ev) => {
          const myRsvp = ev.rsvps.find((r) => r.memberId === currentMember.id);
          return (
            <div
              key={ev.id}
              className="flex flex-col justify-between rounded-2xl border border-zinc-200 bg-white p-5 shadow-2xs"
            >
              <div>
                <div className="flex items-center justify-between gap-2">
                  <span className="rounded-full bg-amber-100 px-2.5 py-0.5 text-[11px] font-bold text-amber-900">
                    {ev.chapter}
                  </span>
                  <span className="text-xs font-semibold text-zinc-500">
                    {ev.rsvps.length} / {ev.capacity} seats reserved
                  </span>
                </div>
                <h2 className="mt-3 font-serif text-xl font-bold text-zinc-900">{ev.title}</h2>
                <div className="mt-2 space-y-1 text-xs text-zinc-600">
                  <div className="flex items-center gap-1.5">
                    <Calendar className="h-3.5 w-3.5 text-zinc-400" />
                    <span>
                      {ev.dateIso} • {ev.timeLabel}
                    </span>
                  </div>
                  <div className="flex items-center gap-1.5">
                    <MapPin className="h-3.5 w-3.5 text-zinc-400" />
                    <span>
                      {ev.venue} ({ev.city}, Cambodia)
                    </span>
                  </div>
                </div>
                <p className="mt-3 text-xs leading-relaxed text-zinc-600">{ev.description}</p>

                {/* Confirmed Attendees */}
                <div className="mt-4 rounded-xl bg-zinc-50 p-3">
                  <div className="flex items-center gap-1.5 text-[11px] font-bold text-zinc-700">
                    <Users className="h-3.5 w-3.5" /> Confirmed Executives ({ev.rsvps.length})
                  </div>
                  <div className="mt-2 flex flex-wrap gap-1.5">
                    {ev.rsvps.length > 0 ? (
                      ev.rsvps.map((r) => (
                        <span
                          key={r.memberId}
                          className="rounded-lg bg-white px-2.5 py-1 text-[11px] text-zinc-700 ring-1 ring-zinc-200"
                        >
                          <strong>{r.memberName}</strong>
                          {r.guestName ? ` + Guest: ${r.guestName}` : ""}
                        </span>
                      ))
                    ) : (
                      <span className="text-[11px] text-zinc-400">No RSVPs yet</span>
                    )}
                  </div>
                </div>

                {/* Inline Bring Prospective Guest Form */}
                {guestModalEventId === ev.id && (
                  <div className="mt-3 space-y-2 rounded-xl border border-amber-200 bg-amber-50/70 p-3">
                    <div className="text-xs font-bold text-zinc-900">
                      Bring a Cambodia Prospective Executive Guest
                    </div>
                    <p className="text-[11px] text-zinc-600">
                      Automatically adds your guest to the Member Database under{" "}
                      <strong>Prospective Member</strong> and alerts the Chapter Directors on
                      Telegram.
                    </p>
                    <div className="grid grid-cols-1 gap-2 sm:grid-cols-3">
                      <input
                        value={guestName}
                        onChange={(e) => setGuestName(e.target.value)}
                        placeholder="Guest full name"
                        className="rounded-lg border border-zinc-300 bg-white px-2.5 py-1.5 text-xs"
                      />
                      <input
                        value={guestCompany}
                        onChange={(e) => setGuestCompany(e.target.value)}
                        placeholder="Guest company"
                        className="rounded-lg border border-zinc-300 bg-white px-2.5 py-1.5 text-xs"
                      />
                      <input
                        value={guestTelegram}
                        onChange={(e) => setGuestTelegram(e.target.value)}
                        placeholder="@guest_telegram"
                        className="rounded-lg border border-zinc-300 bg-white px-2.5 py-1.5 text-xs"
                      />
                    </div>
                    <div className="flex justify-end gap-2">
                      <button
                        type="button"
                        onClick={() => setGuestModalEventId(null)}
                        className="text-xs text-zinc-600"
                      >
                        Cancel
                      </button>
                      <button
                        type="button"
                        disabled={!guestName.trim() || !guestCompany.trim() || rsvpingId === ev.id}
                        onClick={() =>
                          handleRsvp(ev.id, "Bringing Guest", {
                            name: guestName,
                            company: guestCompany,
                            telegram: guestTelegram,
                          })
                        }
                        className="rounded-lg bg-zinc-900 px-3 py-1.5 text-xs font-bold text-white"
                      >
                        Confirm Seat + Register Guest
                      </button>
                    </div>
                  </div>
                )}
              </div>

              <div className="mt-4 flex flex-wrap items-center justify-between gap-2 border-t border-zinc-100 pt-3">
                <span className="text-[11px] text-zinc-400">Host: {ev.hostAdminName}</span>
                <div className="flex flex-wrap gap-2">
                  <button
                    type="button"
                    disabled={rsvpingId === ev.id}
                    onClick={() => handleRsvp(ev.id, "Confirmed")}
                    className={`inline-flex items-center gap-1.5 rounded-xl px-3.5 py-2 text-xs font-bold transition ${
                      myRsvp
                        ? "bg-emerald-50 text-emerald-800 ring-1 ring-emerald-200"
                        : "bg-zinc-900 text-white hover:bg-zinc-800"
                    }`}
                  >
                    <Check className="h-3.5 w-3.5" />
                    {myRsvp ? `Seat Confirmed (${myRsvp.status})` : "Confirm Seat"}
                  </button>
                  <button
                    type="button"
                    onClick={() =>
                      setGuestModalEventId(guestModalEventId === ev.id ? null : ev.id)
                    }
                    className="inline-flex items-center gap-1.5 rounded-xl bg-amber-500/15 px-3.5 py-2 text-xs font-bold text-amber-900 hover:bg-amber-500/25"
                  >
                    <UserPlus className="h-3.5 w-3.5" /> Bring Prospective Guest
                  </button>
                </div>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}

export function AuthLoginModal({
  open,
  session,
  administrators,
  onClose,
  onAuthenticated,
  onLoggedOut,
}: {
  open: boolean;
  session: { role: "admin" | "member"; id: string; name: string; telegramHandle: string } | null;
  administrators: Administrator[];
  onClose: () => void;
  onAuthenticated: (s: {
    role: "admin" | "member";
    id: string;
    name: string;
    telegramHandle: string;
  }) => void;
  onLoggedOut: () => void;
}) {
  const [role, setRole] = useState<"member" | "admin">("member");
  const [identifier, setIdentifier] = useState("@sokha_chan");
  const [passcode, setPasscode] = useState("cc-admin-2026");
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  if (!open) return null;

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setLoading(true);
    try {
      const res = await fetch("/api/auth", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          role,
          identifier: identifier.trim(),
          passcode: role === "admin" ? passcode : undefined,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || "Sign in failed.");
      } else {
        onAuthenticated(data.session);
        onClose();
      }
    } finally {
      setLoading(false);
    }
  };

  const handleLogout = async () => {
    await fetch("/api/auth", { method: "DELETE" });
    onLoggedOut();
    onClose();
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4 backdrop-blur-xs">
      <div className="w-full max-w-md overflow-hidden rounded-2xl border border-zinc-200 bg-white shadow-2xl">
        <div className="flex items-center justify-between bg-[#111315] px-5 py-4 text-white">
          <div className="flex items-center gap-2.5">
            <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-[#FFD100] text-zinc-950">
              <Lock className="h-4 w-4" />
            </div>
            <div>
              <div className="text-sm font-bold">Secure Session Sign-In</div>
              <div className="text-[11px] text-zinc-400">
                Signed HTTP-only Cookie • Cambodia RBAC
              </div>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="rounded-lg p-1 text-zinc-400 hover:bg-white/10"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="space-y-4 p-5">
          {session && (
            <div className="flex items-center justify-between rounded-xl border border-emerald-200 bg-emerald-50 p-3 text-xs">
              <div>
                <div className="font-bold text-emerald-950">
                  Signed in: {session.name} ({session.role.toUpperCase()})
                </div>
                <div className="text-[11px] text-emerald-700">{session.telegramHandle}</div>
              </div>
              <button
                type="button"
                onClick={handleLogout}
                className="inline-flex items-center gap-1 rounded-lg bg-white px-2.5 py-1.5 text-[11px] font-bold text-zinc-800 ring-1 ring-zinc-200 hover:bg-zinc-100"
              >
                <LogOut className="h-3.5 w-3.5" /> Sign Out
              </button>
            </div>
          )}

          <div className="grid grid-cols-2 gap-1 rounded-xl bg-zinc-100 p-1 text-xs">
            <button
              type="button"
              onClick={() => {
                setRole("member");
                setIdentifier("@sokha_chan");
                setError(null);
              }}
              className={`rounded-lg py-2 font-bold ${
                role === "member" ? "bg-white text-zinc-900 shadow-2xs" : "text-zinc-600"
              }`}
            >
              Cambodia Member
            </button>
            <button
              type="button"
              onClick={() => {
                setRole("admin");
                setIdentifier("@sopheap_hin");
                setError(null);
              }}
              className={`inline-flex items-center justify-center gap-1 rounded-lg py-2 font-bold ${
                role === "admin" ? "bg-zinc-900 text-[#FFD100]" : "text-zinc-600"
              }`}
            >
              <Shield className="h-3.5 w-3.5" /> 3 Administrators
            </button>
          </div>

          <form onSubmit={handleLogin} className="space-y-3">
            <div>
              <label className="mb-1 block text-xs font-semibold text-zinc-700">
                {role === "admin" ? "Admin Email or @Telegram Handle" : "Member Email or @Telegram Handle"}
              </label>
              <input
                required
                value={identifier}
                onChange={(e) => setIdentifier(e.target.value)}
                placeholder={role === "admin" ? "@sopheap_hin" : "@sokha_chan"}
                className="w-full rounded-xl border border-zinc-200 bg-zinc-50 px-3 py-2 text-xs focus:border-zinc-900 focus:bg-white focus:outline-none"
              />
            </div>

            {role === "admin" && (
              <>
                <div>
                  <label className="mb-1 block text-xs font-semibold text-zinc-700">
                    Admin Access Passcode
                  </label>
                  <input
                    type="password"
                    required
                    value={passcode}
                    onChange={(e) => setPasscode(e.target.value)}
                    className="w-full rounded-xl border border-zinc-200 bg-zinc-50 px-3 py-2 text-xs focus:border-zinc-900 focus:bg-white focus:outline-none"
                  />
                  <div className="mt-1 text-[10px] text-zinc-500">
                    Default MVP passcode: <code>cc-admin-2026</code> (override via{" "}
                    <code>ADMIN_ACCESS_PASSCODE</code> env var).
                  </div>
                </div>
                <div className="rounded-lg bg-zinc-50 p-2.5 text-[11px] text-zinc-600">
                  Authorized Handles:{" "}
                  {administrators.map((a) => a.telegramHandle).join(" • ")}
                </div>
              </>
            )}

            {error && (
              <div className="rounded-lg border border-rose-200 bg-rose-50 px-3 py-2 text-xs font-medium text-rose-800">
                {error}
              </div>
            )}

            <button
              type="submit"
              disabled={loading}
              className="w-full rounded-xl bg-zinc-900 py-2.5 text-xs font-bold text-white hover:bg-zinc-800 disabled:opacity-50"
            >
              {loading ? "Signing In…" : `Sign In as ${role === "admin" ? "Administrator" : "Member"}`}
            </button>
          </form>
        </div>
      </div>
    </div>
  );
}
