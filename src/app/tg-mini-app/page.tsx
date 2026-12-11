import type { Metadata } from "next";
import Script from "next/script";
import { TelegramMiniAppClient } from "@/components/TelegramMiniAppClient";

export const metadata: Metadata = {
  title: "CC Cambodia — Telegram Mini App",
  description:
    "Mobile-first Telegram Mini App for CorporateConnections Cambodia: Find Suppliers & Customers, Daily 6 AM Opportunities, AI Posters, and Chapter Events inside Telegram.",
};

export default function TelegramMiniAppPage() {
  return (
    <>
      <Script
        src="https://telegram.org/js/telegram-web-app.js"
        strategy="beforeInteractive"
      />
      <TelegramMiniAppClient />
    </>
  );
}
