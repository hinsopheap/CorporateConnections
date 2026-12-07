"use client";

import { useState } from "react";
import { Download, Send, Sparkles, Check, Share2 } from "lucide-react";
import { PosterSpec } from "@/lib/types";

const THEME_CONFIG: Record<
  PosterSpec["theme"],
  {
    label: string;
    bg: string;
    bgGradStart: string;
    bgGradEnd: string;
    accent: string;
    text: string;
    muted: string;
    pillBg: string;
    pillText: string;
    cardBg: string;
  }
> = {
  "obsidian-gold": {
    label: "Obsidian & Gold",
    bg: "from-[#111315] via-[#1A1D21] to-[#0D0F11] text-white",
    bgGradStart: "#111315",
    bgGradEnd: "#1F2227",
    accent: "#FFD100",
    text: "#FFFFFF",
    muted: "#D4D4D8",
    pillBg: "rgba(255, 209, 0, 0.16)",
    pillText: "#FFD100",
    cardBg: "rgba(255, 255, 255, 0.06)",
  },
  "emerald-exec": {
    label: "Emerald Executive",
    bg: "from-[#0C261D] via-[#12382B] to-[#091E17] text-white",
    bgGradStart: "#0C261D",
    bgGradEnd: "#154032",
    accent: "#6EE7B7",
    text: "#FFFFFF",
    muted: "#D1FAE5",
    pillBg: "rgba(110, 231, 183, 0.16)",
    pillText: "#6EE7B7",
    cardBg: "rgba(255, 255, 255, 0.07)",
  },
  "royal-indigo": {
    label: "Royal Indigo",
    bg: "from-[#1E1B4B] via-[#312E81] to-[#17153B] text-white",
    bgGradStart: "#1E1B4B",
    bgGradEnd: "#312E81",
    accent: "#FDE047",
    text: "#FFFFFF",
    muted: "#E0E7FF",
    pillBg: "rgba(253, 224, 71, 0.16)",
    pillText: "#FDE047",
    cardBg: "rgba(255, 255, 255, 0.08)",
  },
  "ivory-prestige": {
    label: "Ivory Prestige",
    bg: "from-[#FBF8F1] via-[#F4ECE0] to-[#EFE3C8] text-zinc-900",
    bgGradStart: "#FBF8F1",
    bgGradEnd: "#EFE3C8",
    accent: "#B45309",
    text: "#18181B",
    muted: "#52525B",
    pillBg: "rgba(180, 83, 9, 0.12)",
    pillText: "#92400E",
    cardBg: "rgba(24, 24, 27, 0.05)",
  },
};

function wrapCanvasText(
  ctx: CanvasRenderingContext2D,
  text: string,
  x: number,
  y: number,
  maxWidth: number,
  lineHeight: number,
  maxLines = 4
): number {
  const words = text.split(" ");
  let line = "";
  let currentY = y;
  let lineCount = 0;

  for (let i = 0; i < words.length; i++) {
    const testLine = line ? `${line} ${words[i]}` : words[i];
    if (ctx.measureText(testLine).width > maxWidth && line) {
      ctx.fillText(line, x, currentY);
      line = words[i];
      currentY += lineHeight;
      lineCount++;
      if (lineCount >= maxLines - 1) break;
    } else {
      line = testLine;
    }
  }
  if (line) {
    ctx.fillText(line, x, currentY);
    currentY += lineHeight;
  }
  return currentY;
}

export function PosterCanvasCard({
  poster: initialPoster,
  onShareTelegram,
  compact = false,
}: {
  poster: PosterSpec;
  onShareTelegram?: (
    poster: PosterSpec,
    targetHandle: string,
    targetLabel: string,
    channelType: "Individual" | "Group",
    pngDataUrl?: string
  ) => Promise<void>;
  compact?: boolean;
}) {
  const [poster, setPoster] = useState<PosterSpec>(initialPoster);
  const [sharing, setSharing] = useState(false);
  const [sharedOk, setSharedOk] = useState(false);
  const [shareTarget, setShareTarget] = useState<string>("@cc_phnompenh_active");

  const theme = THEME_CONFIG[poster.theme];

  const renderPosterDataUrl = (): string | undefined => {
    const canvas = document.createElement("canvas");
    canvas.width = 1080;
    canvas.height = 1350;
    const ctx = canvas.getContext("2d");
    if (!ctx) return undefined;

    // Background gradient
    const grad = ctx.createLinearGradient(0, 0, 1080, 1350);
    grad.addColorStop(0, theme.bgGradStart);
    grad.addColorStop(1, theme.bgGradEnd);
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, 1080, 1350);

    // Subtle geometric accent rings
    ctx.strokeStyle = theme.accent;
    ctx.globalAlpha = 0.14;
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.arc(920, 180, 240, 0, Math.PI * 2);
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(920, 180, 175, 0, Math.PI * 2);
    ctx.stroke();
    ctx.globalAlpha = 1;

    // Top border accent bar
    ctx.fillStyle = theme.accent;
    ctx.fillRect(72, 72, 936, 6);

    // Brand wordmark
    ctx.fillStyle = theme.accent;
    ctx.font = "700 24px sans-serif";
    ctx.fillText("CORPORATECONNECTIONS® CAMBODIA", 72, 134);
    ctx.fillStyle = theme.muted;
    ctx.font = "500 20px sans-serif";
    ctx.fillText("WHERE LEADERS CONNECT • " + poster.chapter.toUpperCase(), 72, 168);

    // Badge pill
    ctx.fillStyle = theme.pillBg;
    ctx.fillRect(72, 224, Math.min(820, poster.badge.length * 14 + 48), 48);
    ctx.fillStyle = theme.pillText;
    ctx.font = "700 20px sans-serif";
    ctx.fillText(poster.badge, 94, 255);

    // Headline
    ctx.fillStyle = theme.text;
    ctx.font = "700 64px Georgia, serif";
    let nextY = wrapCanvasText(ctx, poster.headline, 72, 368, 936, 78, 3);

    // Subheadline
    ctx.fillStyle = theme.muted;
    ctx.font = "400 30px sans-serif";
    nextY = wrapCanvasText(ctx, poster.subheadline, 72, nextY + 26, 936, 44, 3);

    // Highlights card
    const cardY = Math.max(nextY + 42, 690);
    ctx.fillStyle = theme.cardBg;
    ctx.fillRect(72, cardY, 936, 290);
    ctx.fillStyle = theme.accent;
    ctx.fillRect(72, cardY, 8, 290);

    ctx.font = "700 22px sans-serif";
    ctx.fillText("KEY HIGHLIGHTS", 112, cardY + 52);

    let itemY = cardY + 104;
    ctx.fillStyle = theme.text;
    ctx.font = "500 26px sans-serif";
    for (const h of poster.highlights.slice(0, 3)) {
      ctx.fillStyle = theme.accent;
      ctx.fillText("✦", 112, itemY);
      ctx.fillStyle = theme.text;
      itemY = wrapCanvasText(ctx, h, 148, itemY, 824, 36, 2) + 14;
    }

    // CTA button
    const ctaY = 1040;
    ctx.fillStyle = theme.accent;
    ctx.fillRect(72, ctaY, 936, 86);
    ctx.fillStyle = poster.theme === "ivory-prestige" ? "#FFFFFF" : "#111315";
    ctx.font = "700 28px sans-serif";
    ctx.fillText(poster.ctaText, 110, ctaY + 53);

    // Footer contact strip
    ctx.fillStyle = theme.text;
    ctx.font = "700 28px sans-serif";
    ctx.fillText(poster.companyName, 72, 1205);
    ctx.fillStyle = theme.muted;
    ctx.font = "500 22px sans-serif";
    ctx.fillText(
      `${poster.contactName}  •  Telegram: ${poster.telegramHandle}${poster.phone ? `  •  ${poster.phone}` : ""}`,
      72,
      1248
    );

    return canvas.toDataURL("image/png");
  };

  const handleDownloadPng = () => {
    const dataUrl = renderPosterDataUrl();
    if (!dataUrl) return;
    const link = document.createElement("a");
    link.download = `CC-Cambodia-Poster-${poster.companyName.toLowerCase().replace(/[^a-z0-9]+/g, "-")}.png`;
    link.href = dataUrl;
    link.click();
  };

  const handleShare = async () => {
    if (!onShareTelegram) return;
    setSharing(true);
    try {
      const label =
        shareTarget === "@cc_phnompenh_active"
          ? "CC Phnom Penh — Active Members Group"
          : shareTarget === "@cc_cambodia_deals"
            ? "CC Cambodia — Supplier & Deal Room"
            : `Friend / Direct (${shareTarget})`;
      const channelType = shareTarget.includes("cc_") ? "Group" : "Individual";
      const pngDataUrl = renderPosterDataUrl();
      await onShareTelegram(poster, shareTarget, label, channelType, pngDataUrl);
      setSharedOk(true);
      setTimeout(() => setSharedOk(false), 3000);
    } finally {
      setSharing(false);
    }
  };

  return (
    <div className="overflow-hidden rounded-2xl border border-zinc-200 bg-white shadow-sm">
      {/* Visual Poster Preview */}
      <div
        className={`relative overflow-hidden bg-gradient-to-br ${theme.bg} ${
          compact ? "p-5" : "p-7"
        }`}
      >
        {/* Decorative Concentric Emblem */}
        <div
          className="pointer-events-none absolute -top-12 -right-12 h-44 w-44 rounded-full border-2 opacity-15"
          style={{ borderColor: theme.accent }}
        />
        <div
          className="pointer-events-none absolute -top-6 -right-6 h-32 w-32 rounded-full border-2 opacity-15"
          style={{ borderColor: theme.accent }}
        />

        <div
          className="mb-4 h-1 w-full rounded-full"
          style={{ backgroundColor: theme.accent }}
        />

        <div className="flex items-center justify-between gap-2 text-[10px] font-semibold tracking-[0.18em] uppercase">
          <span style={{ color: theme.accent }}>CorporateConnections® Cambodia</span>
          <span className="opacity-70">{poster.chapter}</span>
        </div>

        <div
          className="mt-4 inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-[10px] font-bold tracking-wider uppercase"
          style={{ backgroundColor: theme.pillBg, color: theme.pillText }}
        >
          <Sparkles className="h-3 w-3" />
          {poster.badge}
        </div>

        <h3
          className={`mt-4 font-serif font-bold leading-tight ${
            compact ? "text-xl" : "text-2xl sm:text-3xl"
          }`}
        >
          {poster.headline}
        </h3>

        <p className="mt-2.5 text-sm leading-relaxed opacity-85">{poster.subheadline}</p>

        <div
          className="mt-5 rounded-xl border-l-4 p-4"
          style={{ backgroundColor: theme.cardBg, borderColor: theme.accent }}
        >
          <div
            className="text-[10px] font-bold tracking-widest uppercase"
            style={{ color: theme.accent }}
          >
            Key Highlights
          </div>
          <ul className="mt-2.5 space-y-1.5 text-xs sm:text-sm">
            {poster.highlights.map((h, i) => (
              <li key={i} className="flex items-start gap-2">
                <span style={{ color: theme.accent }}>✦</span>
                <span>{h}</span>
              </li>
            ))}
          </ul>
        </div>

        <div
          className="mt-5 rounded-xl px-4 py-3 text-center text-xs font-bold tracking-wide sm:text-sm"
          style={{
            backgroundColor: theme.accent,
            color: poster.theme === "ivory-prestige" ? "#FFFFFF" : "#111315",
          }}
        >
          {poster.ctaText}
        </div>

        <div className="mt-4 flex flex-wrap items-center justify-between gap-2 border-t border-white/10 pt-3 text-xs opacity-85">
          <div>
            <div className="font-semibold">{poster.companyName}</div>
            <div className="text-[11px] opacity-80">{poster.contactName}</div>
          </div>
          <div className="text-right text-[11px]">
            <div>Telegram: {poster.telegramHandle}</div>
            {poster.phone && <div className="opacity-75">{poster.phone}</div>}
          </div>
        </div>
      </div>

      {/* Controls Bar */}
      <div className="space-y-3 bg-zinc-50 p-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-1.5">
            <span className="text-[11px] font-medium text-zinc-500">Theme:</span>
            {(Object.keys(THEME_CONFIG) as PosterSpec["theme"][]).map((t) => (
              <button
                key={t}
                type="button"
                onClick={() => setPoster((prev) => ({ ...prev, theme: t }))}
                className={`rounded-md px-2 py-1 text-[11px] font-medium transition ${
                  poster.theme === t
                    ? "bg-zinc-900 text-white"
                    : "bg-white text-zinc-600 ring-1 ring-zinc-200 hover:bg-zinc-100"
                }`}
              >
                {THEME_CONFIG[t].label}
              </button>
            ))}
          </div>

          <button
            type="button"
            onClick={handleDownloadPng}
            className="inline-flex items-center gap-1.5 rounded-lg bg-zinc-900 px-3 py-1.5 text-xs font-semibold text-white transition hover:bg-zinc-800"
          >
            <Download className="h-3.5 w-3.5" />
            Download PNG (1080×1350)
          </button>
        </div>

        {onShareTelegram && (
          <div className="flex flex-col gap-2 border-t border-zinc-200/80 pt-3 sm:flex-row sm:items-center">
            <div className="flex items-center gap-1.5 text-xs font-medium text-zinc-600">
              <Share2 className="h-3.5 w-3.5 text-sky-600" />
              Share to Telegram:
            </div>
            <select
              value={shareTarget}
              onChange={(e) => setShareTarget(e.target.value)}
              className="flex-1 rounded-lg border border-zinc-200 bg-white px-2.5 py-1.5 text-xs text-zinc-800 focus:border-zinc-900 focus:outline-none"
            >
              <option value="@cc_phnompenh_active">Group: CC Phnom Penh — Active Members</option>
              <option value="@cc_cambodia_deals">Group: CC Cambodia — Supplier & Deal Room</option>
              <option value="@vannak_kampot">Friend: Vannak Chea (@vannak_kampot)</option>
              <option value="@lotus_digital">Friend: Rithy Phan (@lotus_digital)</option>
              <option value="@angkor_build">Friend: Sovannara Lim (@angkor_build)</option>
            </select>
            <button
              type="button"
              onClick={handleShare}
              disabled={sharing}
              className="inline-flex items-center justify-center gap-1.5 rounded-lg bg-sky-600 px-3 py-1.5 text-xs font-semibold text-white transition hover:bg-sky-700 disabled:opacity-60"
            >
              {sharedOk ? (
                <>
                  <Check className="h-3.5 w-3.5" />
                  Sent to Telegram!
                </>
              ) : (
                <>
                  <Send className="h-3.5 w-3.5" />
                  {sharing ? "Sending…" : "Send Poster"}
                </>
              )}
            </button>
          </div>
        )}
      </div>
    </div>
  );
}
