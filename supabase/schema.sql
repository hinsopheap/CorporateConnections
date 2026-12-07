-- CorporateConnections® Cambodia AI Hub — Supabase / Postgres Production Schema
-- Run this SQL in Supabase SQL Editor when promoting from local JSON store to Postgres.

create table if not exists members (
  id text primary key,
  company_name text not null,
  contact_person text not null,
  role_title text not null default 'Executive',
  category text not null check (category in ('Active Member', 'Prospective Member', 'Lead Member')),
  industry text not null default 'Unclassified',
  city text not null default 'Phnom Penh',
  chapter text not null default 'CC Phnom Penh',
  phone text,
  email text,
  telegram_handle text unique,
  telegram_chat_id text,
  website text,
  linkedin_url text,
  facebook_page text,
  annual_revenue_band text,
  sources jsonb not null default '[]'::jsonb,
  bio text,
  products_services jsonb not null default '[]'::jsonb,
  supplier_needs jsonb not null default '[]'::jsonb,
  target_customers jsonb not null default '[]'::jsonb,
  partnership_interests jsonb not null default '[]'::jsonb,
  verified_telegram_bot boolean not null default false,
  added_by_admin_id text,
  last_active_at timestamptz not null default now(),
  created_at timestamptz not null default now()
);

create table if not exists administrators (
  id text primary key,
  name text not null,
  title text not null,
  email text unique not null,
  telegram_handle text unique not null,
  chapter text not null,
  role_level text not null,
  active boolean not null default true
);

create table if not exists deals (
  id text primary key,
  title text not null,
  supplier_id text references members(id) on delete set null,
  supplier_company text not null,
  supplier_contact text not null,
  customer_id text references members(id) on delete set null,
  customer_company text not null,
  customer_contact text not null,
  stage text not null check (stage in ('Intro Sent', 'Meeting Scheduled', 'Proposal', 'Closed Won', 'Paused')),
  value_usd numeric(12, 2) not null default 0,
  notes text,
  referred_by text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists chapter_events (
  id text primary key,
  title text not null,
  chapter text not null,
  city text not null,
  venue text not null,
  date_iso text not null,
  time_label text not null,
  description text,
  capacity integer not null default 40,
  host_admin_name text not null,
  rsvps jsonb not null default '[]'::jsonb,
  created_at timestamptz not null default now()
);

create table if not exists telegram_alerts (
  id text primary key,
  audience text not null check (audience in ('admin', 'member')),
  alert_type text not null,
  title text not null,
  message text not null,
  telegram_channel text not null,
  related_member_id text,
  delivery_mode text not null,
  read boolean not null default false,
  created_at timestamptz not null default now()
);

create index if not exists idx_members_category on members(category);
create index if not exists idx_members_telegram on members(telegram_handle);
create index if not exists idx_deals_stage on deals(stage);
create index if not exists idx_alerts_audience on telegram_alerts(audience, read);
