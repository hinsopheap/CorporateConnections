"use client";

import { LeadSource, MemberCategory } from "@/lib/types";

export function CategoryBadge({
  category,
  size = "sm",
}: {
  category: MemberCategory;
  size?: "xs" | "sm";
}) {
  const styles: Record<MemberCategory, { wrap: string; dot: string }> = {
    "Active Member": {
      wrap: "bg-emerald-50 text-emerald-800 ring-1 ring-emerald-600/20",
      dot: "bg-emerald-500",
    },
    "Prospective Member": {
      wrap: "bg-amber-50 text-amber-800 ring-1 ring-amber-600/20",
      dot: "bg-amber-500",
    },
    "Lead Member": {
      wrap: "bg-indigo-50 text-indigo-800 ring-1 ring-indigo-600/20",
      dot: "bg-indigo-500",
    },
  };

  const s = styles[category];
  return (
    <span
      className={`inline-flex items-center gap-1.5 rounded-full font-medium whitespace-nowrap ${
        size === "xs" ? "px-2 py-0.5 text-[11px]" : "px-2.5 py-1 text-xs"
      } ${s.wrap}`}
    >
      <span className={`h-1.5 w-1.5 rounded-full ${s.dot}`} />
      {category}
    </span>
  );
}

export function SourceBadge({ source }: { source: LeadSource }) {
  const styles: Record<LeadSource, string> = {
    Telegram: "bg-sky-50 text-sky-700 ring-1 ring-sky-600/15",
    LinkedIn: "bg-blue-50 text-blue-700 ring-1 ring-blue-600/15",
    Facebook: "bg-indigo-50 text-indigo-700 ring-1 ring-indigo-600/15",
    "Online Community": "bg-violet-50 text-violet-700 ring-1 ring-violet-600/15",
    "Chapter Referral": "bg-amber-50 text-amber-800 ring-1 ring-amber-600/15",
  };
  return (
    <span
      className={`inline-flex items-center rounded-md px-2 py-0.5 text-[11px] font-medium ${styles[source]}`}
    >
      {source}
    </span>
  );
}
