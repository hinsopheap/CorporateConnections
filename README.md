# CorporateConnections® Cambodia — AI Business Network & Telegram Hub

Unified Next.js full-stack platform integrating **Corporate Connection Cambodia Workspace** and **Memberlane** into one modern executive platform inspired by [CorporateConnections Cambodia](https://www.corporateconnections.com/cambodia/).

## Key Capabilities

1. **Unified Single App (Member Portal + Admin Panel)**
   - **3 Member Categories:** `Active Member`, `Prospective Member`, `Lead Member`.
   - **AI Customer–Supplier Matchmaker:** Automatically pairs member offerings (`productsServices`) against member requirements (`supplierNeeds` & `targetCustomers`) with scored rationale and 1-click Telegram introductions.
2. **Active-Member-Only AI Chatbot, Telegram Webhook & Poster Studio**
   - Strictly gated in both UI and backend (`/api/member-agent` and `/api/telegram/webhook`): **only `Active Member` accounts** can search Suppliers or Customers in the Member Database or create promotional posters.
   - **Poster Studio:** Generates customizable branded executive posters with high-resolution PNG export (`1080×1350`) and 1-click sharing to friends or Telegram groups.
3. **3-Administrator Panel & Admin AI Agent**
   - Authorized for **3 Administrators** (`Sopheap Hin`, `Bo Samnang`, `Sov Sachak Sambath`) with full action audit logging.
   - **Lead Discovery Agent:** Searches LinkedIn, Facebook, and Cambodia online business communities for executive leads and imports them into the Member Database under **`Lead Member`**.
   - **Telegram Outreach & Automations:** Draft and send Individual, Group, or Channel Telegram messages via Admin Agent or Composer, manage automated rules, and test `/api/telegram/webhook` live.

## Local Development

```bash
npm install
npm run dev
```

Open [http://localhost:3000](http://localhost:3000). Everything works immediately out of the box in interactive mode (no API keys required).

## Connecting a Live Telegram Bot Webhook

1. Create a bot with `@BotFather` on Telegram and copy your bot token.
2. Copy `.env.example` to `.env.local` (or add env vars in Vercel Project Settings):
   ```env
   TELEGRAM_BOT_TOKEN=your_bot_token
   TELEGRAM_WEBHOOK_SECRET=cc-cambodia-secret-2026
   TELEGRAM_BOT_USERNAME=@YourBotUsername
   ```
3. After deploying to Vercel (e.g. `https://your-app.vercel.app`), register the webhook:
   ```bash
   curl -X POST "https://api.telegram.org/bot<YOUR_BOT_TOKEN>/setWebhook" \
     -H "Content-Type: application/json" \
     -d '{"url":"https://your-app.vercel.app/api/telegram/webhook","secret_token":"cc-cambodia-secret-2026"}'
   ```
4. Supported Telegram Bot commands (Active Members only):
   - `/suppliers <query>` — Find verified suppliers in the Member Database
   - `/customers <query>` — Find potential customers/buyers
   - `/matches` — View personalized Customer–Supplier matches
   - `/poster <topic>` — Generate a branded promotional poster
