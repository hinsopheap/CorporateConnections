import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "CorporateConnections® Cambodia — AI Business Network & Telegram Hub",
  description:
    "Unified executive member platform for CorporateConnections Cambodia: 3-tier member directory, AI Supplier–Customer Matchmaker, Active-Member Telegram Chatbot & Poster Studio, and 3-Admin AI Lead & Outreach Console.",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en">
      <body className="min-h-screen bg-[#F7F8FA] font-sans text-zinc-900 antialiased">
        {children}
      </body>
    </html>
  );
}
