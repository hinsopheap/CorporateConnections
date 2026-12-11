export type MemberCategory = "Active Member" | "Prospective Member" | "Lead Member";

export type LeadSource =
  | "Telegram"
  | "LinkedIn"
  | "Facebook"
  | "Online Community"
  | "Chapter Referral";

export type Industry =
  | "Logistics"
  | "Technology"
  | "Construction"
  | "Food & Beverage"
  | "Professional Services"
  | "Retail"
  | "Manufacturing"
  | "Agriculture"
  | "Finance"
  | "Hospitality"
  | "Healthcare"
  | "Education"
  | "Unclassified";

export interface Member {
  id: string;
  companyName: string;
  contactPerson: string;
  roleTitle: string;
  category: MemberCategory;
  industry: Industry;
  city: string;
  chapter: string;
  phone: string;
  email: string;
  telegramHandle: string; // e.g. "@sokha_chan"
  telegramChatId?: string;
  website?: string;
  linkedinUrl?: string;
  facebookPage?: string;
  yearEstablished?: number;
  annualRevenueBand?: string;
  sources: LeadSource[];
  bio: string;
  productsServices: string[]; // What they supply/sell
  supplierNeeds: string[]; // What suppliers they are looking for
  targetCustomers: string[]; // Who their ideal customers are
  partnershipInterests: string[];
  verifiedTelegramBot: boolean;
  lastActiveAt: string;
  createdAt: string;
  addedByAdminId?: string;
}

export interface Administrator {
  id: "admin-1" | "admin-2" | "admin-3";
  name: string;
  title: string;
  email: string;
  telegramHandle: string;
  chapter: string;
  avatarInitials: string;
  roleLevel: "Lead Administrator" | "National Director Admin" | "Chapter Operations Admin";
  active: boolean;
}

export interface DiscoveredLead {
  id: string;
  fullName: string;
  roleTitle: string;
  companyName: string;
  industry: Industry;
  city: string;
  source: "LinkedIn" | "Facebook" | "Online Community";
  communityName: string;
  profileUrl: string;
  telegramHandle?: string;
  phone?: string;
  email?: string;
  summary: string;
  productsServices: string[];
  supplierNeeds: string[];
  targetCustomers: string[];
  confidenceScore: number; // 0-100
  annualRevenueEstimate: string;
  importedMemberId?: string;
}

export interface SupplierCustomerMatch {
  id: string;
  supplierId: string;
  supplierCompany: string;
  supplierContact: string;
  supplierTelegram: string;
  supplierIndustry: Industry;
  supplierCategory: MemberCategory;
  customerId: string;
  customerCompany: string;
  customerContact: string;
  customerTelegram: string;
  customerIndustry: Industry;
  customerCategory: MemberCategory;
  score: number; // 0-100
  matchedOfferings: string[];
  matchedNeeds: string[];
  rationale: string;
  suggestedIntro: string;
}

export interface PosterSpec {
  id: string;
  template: "spotlight" | "supplier-call" | "event-invite" | "product-launch";
  theme: "obsidian-gold" | "emerald-exec" | "royal-indigo" | "ivory-prestige";
  badge: string;
  headline: string;
  subheadline: string;
  highlights: string[];
  ctaText: string;
  companyName: string;
  contactName: string;
  telegramHandle: string;
  phone?: string;
  chapter: string;
  createdAt: string;
}

export interface OutreachLog {
  id: string;
  channelType: "Individual" | "Group" | "Channel";
  recipientLabel: string;
  recipientHandleOrId: string;
  message: string;
  sentBy: string; // Admin name or Member name or "Automation"
  sentByRole: "Admin" | "Active Member" | "Automation" | "Telegram Bot";
  mode: "Live Telegram API" | "Telegram Simulation";
  status: "Delivered" | "Queued" | "Failed";
  createdAt: string;
  posterId?: string;
  photoPreviewUrl?: string;
}

export interface AutomationRule {
  id: string;
  name: string;
  trigger: string;
  channelType: "Individual" | "Group" | "Channel";
  targetCategory: MemberCategory | "All";
  enabled: boolean;
  template: string;
  lastRunAt?: string;
}

export interface WebhookEventLog {
  id: string;
  receivedAt: string;
  telegramUsername: string;
  telegramChatId: string;
  incomingText: string;
  matchedMemberName?: string;
  matchedCategory?: MemberCategory | "Unregistered";
  accessGranted: boolean;
  intent: string;
  replyPreview: string;
  deliveryMode: "Live Telegram API" | "Webhook Simulation";
}

export interface AdminAuditEntry {
  id: string;
  adminId: string;
  adminName: string;
  action: string;
  detail: string;
  createdAt: string;
}

export interface TelegramAlert {
  id: string;
  audience: "admin" | "member";
  alertType:
    | "new_member_joined"
    | "member_promoted"
    | "lead_imported"
    | "bot_access_blocked"
    | "poster_shared"
    | "daily_opportunities_digest"
    | "admin_manual_alert";
  title: string;
  message: string;
  telegramChannel: string; // e.g. "@cc_cambodia_admins" or "@cc_phnompenh_active"
  relatedMemberId?: string;
  relatedMemberName?: string;
  relatedCompany?: string;
  relatedCategory?: MemberCategory;
  deliveryMode: "Live Telegram API" | "Telegram Simulation";
  read: boolean;
  createdAt: string;
}

export type DealStage =
  | "Intro Sent"
  | "Meeting Scheduled"
  | "Proposal"
  | "Closed Won"
  | "Paused";

export interface DealRecord {
  id: string;
  title: string;
  supplierId: string;
  supplierCompany: string;
  supplierContact: string;
  customerId: string;
  customerCompany: string;
  customerContact: string;
  stage: DealStage;
  valueUsd: number;
  notes: string;
  referredBy: string;
  createdAt: string;
  updatedAt: string;
}

export interface EventRsvp {
  memberId: string;
  memberName: string;
  companyName: string;
  telegramHandle: string;
  status: "Confirmed" | "Bringing Guest";
  guestName?: string;
  guestCompany?: string;
  respondedAt: string;
}

export interface ChapterEvent {
  id: string;
  title: string;
  chapter: string;
  city: string;
  venue: string;
  dateIso: string;
  timeLabel: string;
  description: string;
  capacity: number;
  hostAdminName: string;
  rsvps: EventRsvp[];
  createdAt: string;
}

export type OpportunityType =
  | "Government Tender"
  | "Trade & Export"
  | "Private RFP / B2B"
  | "Investment & Grant"
  | "Policy & Market Signal";

export interface BusinessOpportunity {
  id: string;
  sector: Industry;
  title: string;
  brief: string;
  opportunityType: OpportunityType;
  province: string;
  estimatedImpact: string;
  deadline?: string;
  sourceName: string;
  sourceUrl: string;
  aiRelevanceNote: string;
  capturedAt: string;
}

export interface OpportunitySubscription {
  memberId: string;
  enabled: boolean;
  sectors: Industry[];
  channel: "Telegram & Dashboard" | "Dashboard Only";
  updatedAt: string;
}

export interface StoreState {
  members: Member[];
  administrators: Administrator[];
  discoveredLeads: DiscoveredLead[];
  outreachLogs: OutreachLog[];
  automations: AutomationRule[];
  webhookLogs: WebhookEventLog[];
  adminAuditLog: AdminAuditEntry[];
  posters: PosterSpec[];
  telegramAlerts: TelegramAlert[];
  deals: DealRecord[];
  events: ChapterEvent[];
  opportunities: BusinessOpportunity[];
  opportunitySubscriptions: Record<string, OpportunitySubscription>;
  lastOpportunityScanAt: string;
}
