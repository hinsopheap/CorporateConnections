"use client";

import { useState } from "react";
import {
  X,
  Send,
  Globe,
  Phone,
  Mail,
  MapPin,
  Building2,
  ShieldCheck,
  Lock,
  ExternalLink,
  Check,
} from "lucide-react";
import { Industry, Member, MemberCategory } from "@/lib/types";
import { CategoryBadge, SourceBadge } from "./CategoryBadge";

const INDUSTRIES: Industry[] = [
  "Logistics",
  "Technology",
  "Construction",
  "Food & Beverage",
  "Professional Services",
  "Retail",
  "Manufacturing",
  "Agriculture",
  "Finance",
  "Hospitality",
  "Healthcare",
  "Education",
  "Unclassified",
];

const CATEGORIES: MemberCategory[] = [
  "Active Member",
  "Prospective Member",
  "Lead Member",
];

export function MemberDetailDrawer({
  member,
  isAdminMode,
  activeAdminId,
  onClose,
  onUpdated,
  onSendTelegram,
}: {
  member: Member | null;
  isAdminMode: boolean;
  activeAdminId: string;
  onClose: () => void;
  onUpdated: () => Promise<void>;
  onSendTelegram: (recipientLabel: string, handle: string, message: string) => Promise<void>;
}) {
  const [category, setCategory] = useState<MemberCategory>(member?.category || "Active Member");
  const [industry, setIndustry] = useState<Industry>(member?.industry || "Unclassified");
  const [saving, setSaving] = useState(false);
  const [savedNotice, setSavedNotice] = useState(false);
  const [quickMessage, setQuickMessage] = useState("");
  const [sendingMsg, setSendingMsg] = useState(false);
  const [sentNotice, setSentNotice] = useState(false);

  if (!member) return null;

  const handleSaveAdminChanges = async () => {
    setSaving(true);
    try {
      await fetch(`/api/members/${member.id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          category,
          industry,
          adminId: activeAdminId,
        }),
      });
      await onUpdated();
      setSavedNotice(true);
      setTimeout(() => setSavedNotice(false), 2500);
    } finally {
      setSaving(false);
    }
  };

  const handleSendQuickMsg = async () => {
    if (!quickMessage.trim()) return;
    setSendingMsg(true);
    try {
      await onSendTelegram(
        `${member.contactPerson} (${member.companyName})`,
        member.telegramHandle,
        quickMessage.trim()
      );
      setQuickMessage("");
      setSentNotice(true);
      setTimeout(() => setSentNotice(false), 2500);
    } finally {
      setSendingMsg(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex justify-end bg-black/45 backdrop-blur-[2px]">
      <div className="flex h-full w-full max-w-xl flex-col bg-white shadow-2xl">
        {/* Header */}
        <div className="flex items-start justify-between border-b border-zinc-200 px-6 py-5">
          <div>
            <div className="flex flex-wrap items-center gap-2">
              <CategoryBadge category={member.category} />
              <span className="rounded-md bg-zinc-100 px-2 py-0.5 text-xs font-medium text-zinc-700">
                {member.industry}
              </span>
              {member.category === "Active Member" ? (
                <span className="inline-flex items-center gap-1 rounded-md bg-emerald-50 px-2 py-0.5 text-[11px] font-medium text-emerald-700">
                  <ShieldCheck className="h-3 w-3" /> Telegram AI Unlocked
                </span>
              ) : (
                <span className="inline-flex items-center gap-1 rounded-md bg-zinc-100 px-2 py-0.5 text-[11px] font-medium text-zinc-500">
                  <Lock className="h-3 w-3" /> Bot Locked (Active Only)
                </span>
              )}
            </div>
            <h2 className="mt-2 font-serif text-xl font-bold text-zinc-900">
              {member.companyName}
            </h2>
            <p className="text-sm text-zinc-600">
              {member.contactPerson} • {member.roleTitle}
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="rounded-lg p-1.5 text-zinc-500 hover:bg-zinc-100 hover:text-zinc-900"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        {/* Body */}
        <div className="flex-1 space-y-6 overflow-y-auto px-6 py-5">
          <p className="text-sm leading-relaxed text-zinc-700">{member.bio}</p>

          {/* Contact Grid */}
          <div className="grid grid-cols-1 gap-3 rounded-xl border border-zinc-200 bg-zinc-50/70 p-4 text-xs sm:grid-cols-2">
            <div className="flex items-center gap-2 text-zinc-700">
              <Send className="h-3.5 w-3.5 text-sky-600" />
              <span className="font-semibold text-zinc-900">{member.telegramHandle}</span>
            </div>
            <div className="flex items-center gap-2 text-zinc-700">
              <MapPin className="h-3.5 w-3.5 text-zinc-500" />
              <span>
                {member.city} • {member.chapter}
              </span>
            </div>
            <div className="flex items-center gap-2 text-zinc-700">
              <Phone className="h-3.5 w-3.5 text-zinc-500" />
              <span>{member.phone}</span>
            </div>
            <div className="flex items-center gap-2 text-zinc-700">
              <Mail className="h-3.5 w-3.5 text-zinc-500" />
              <span className="truncate">{member.email || "—"}</span>
            </div>
            {member.website && (
              <div className="flex items-center gap-2 text-zinc-700">
                <Globe className="h-3.5 w-3.5 text-zinc-500" />
                <a
                  href={member.website}
                  target="_blank"
                  rel="noreferrer"
                  className="inline-flex items-center gap-1 text-zinc-900 underline decoration-zinc-300 hover:decoration-zinc-900"
                >
                  Website <ExternalLink className="h-3 w-3" />
                </a>
              </div>
            )}
            {member.annualRevenueBand && (
              <div className="flex items-center gap-2 text-zinc-700">
                <Building2 className="h-3.5 w-3.5 text-zinc-500" />
                <span>Revenue: {member.annualRevenueBand}</span>
              </div>
            )}
          </div>

          {/* Sources */}
          <div>
            <div className="mb-2 text-xs font-semibold tracking-wide text-zinc-500 uppercase">
              Discovery & Social Sources
            </div>
            <div className="flex flex-wrap gap-1.5">
              {member.sources.map((src) => (
                <SourceBadge key={src} source={src} />
              ))}
            </div>
          </div>

          {/* B2B Supply / Demand */}
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div className="rounded-xl border border-emerald-200/80 bg-emerald-50/40 p-4">
              <div className="text-xs font-bold tracking-wide text-emerald-900 uppercase">
                Products & Services (Supplies)
              </div>
              <ul className="mt-2 space-y-1.5 text-xs text-zinc-700">
                {member.productsServices.length > 0 ? (
                  member.productsServices.map((item, i) => (
                    <li key={i} className="flex items-start gap-1.5">
                      <span className="mt-1 h-1.5 w-1.5 shrink-0 rounded-full bg-emerald-500" />
                      {item}
                    </li>
                  ))
                ) : (
                  <li className="text-zinc-400">None listed yet</li>
                )}
              </ul>
            </div>

            <div className="rounded-xl border border-amber-200/80 bg-amber-50/40 p-4">
              <div className="text-xs font-bold tracking-wide text-amber-900 uppercase">
                Supplier Needs (Looking to Buy)
              </div>
              <ul className="mt-2 space-y-1.5 text-xs text-zinc-700">
                {member.supplierNeeds.length > 0 ? (
                  member.supplierNeeds.map((item, i) => (
                    <li key={i} className="flex items-start gap-1.5">
                      <span className="mt-1 h-1.5 w-1.5 shrink-0 rounded-full bg-amber-500" />
                      {item}
                    </li>
                  ))
                ) : (
                  <li className="text-zinc-400">None listed yet</li>
                )}
              </ul>
            </div>
          </div>

          {/* Admin Category & Classification Controls */}
          {isAdminMode && (
            <div className="rounded-xl border border-zinc-900/15 bg-zinc-950/[0.03] p-4">
              <div className="text-xs font-bold tracking-wide text-zinc-900 uppercase">
                Admin Controls — Category & Classification
              </div>
              <p className="mt-1 text-xs text-zinc-600">
                Promoting to <strong>Active Member</strong> automatically unlocks the Telegram AI
                Supplier/Customer Bot & Poster Studio for {member.contactPerson}.
              </p>
              <div className="mt-3 grid grid-cols-1 gap-3 sm:grid-cols-2">
                <div>
                  <label className="mb-1 block text-[11px] font-semibold text-zinc-600">
                    Member Category (3 Tiers)
                  </label>
                  <select
                    value={category}
                    onChange={(e) => setCategory(e.target.value as MemberCategory)}
                    className="w-full rounded-lg border border-zinc-300 bg-white px-3 py-2 text-xs font-medium text-zinc-900"
                  >
                    {CATEGORIES.map((c) => (
                      <option key={c} value={c}>
                        {c}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="mb-1 block text-[11px] font-semibold text-zinc-600">
                    Industry Classification
                  </label>
                  <select
                    value={industry}
                    onChange={(e) => setIndustry(e.target.value as Industry)}
                    className="w-full rounded-lg border border-zinc-300 bg-white px-3 py-2 text-xs font-medium text-zinc-900"
                  >
                    {INDUSTRIES.map((ind) => (
                      <option key={ind} value={ind}>
                        {ind}
                      </option>
                    ))}
                  </select>
                </div>
              </div>
              <button
                type="button"
                onClick={handleSaveAdminChanges}
                disabled={saving}
                className="mt-3 inline-flex items-center gap-1.5 rounded-lg bg-zinc-900 px-3.5 py-2 text-xs font-semibold text-white transition hover:bg-zinc-800 disabled:opacity-60"
              >
                {savedNotice ? (
                  <>
                    <Check className="h-3.5 w-3.5 text-emerald-400" />
                    Saved to Member Database
                  </>
                ) : saving ? (
                  "Saving…"
                ) : (
                  "Save Category & Classification"
                )}
              </button>
            </div>
          )}

          {/* Direct Telegram Message */}
          <div className="rounded-xl border border-zinc-200 p-4">
            <div className="text-xs font-bold tracking-wide text-zinc-800 uppercase">
              Direct Telegram Message to {member.telegramHandle}
            </div>
            <textarea
              rows={3}
              value={quickMessage}
              onChange={(e) => setQuickMessage(e.target.value)}
              placeholder={`Write a direct Telegram message to ${member.contactPerson}…`}
              className="mt-2 w-full rounded-lg border border-zinc-200 bg-zinc-50 px-3 py-2 text-xs text-zinc-900 focus:border-zinc-900 focus:bg-white focus:outline-none"
            />
            <div className="mt-2 flex items-center justify-between">
              <span className="text-[11px] text-zinc-500">
                Dispatches via Telegram Bot integration
              </span>
              <button
                type="button"
                onClick={handleSendQuickMsg}
                disabled={sendingMsg || !quickMessage.trim()}
                className="inline-flex items-center gap-1.5 rounded-lg bg-sky-600 px-3.5 py-1.5 text-xs font-semibold text-white transition hover:bg-sky-700 disabled:opacity-50"
              >
                {sentNotice ? (
                  <>
                    <Check className="h-3.5 w-3.5" />
                    Sent!
                  </>
                ) : (
                  <>
                    <Send className="h-3.5 w-3.5" />
                    {sendingMsg ? "Sending…" : "Send via Telegram"}
                  </>
                )}
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
