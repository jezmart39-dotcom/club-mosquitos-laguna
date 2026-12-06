-- Club Mosquitos Laguna — Supabase Reference Schema (PostgreSQL, Auth, RLS & Storage)
-- Replace 'admin@clubmosquitos.com' with your configured ADMIN_EMAIL before running in production.

create extension if not exists "pgcrypto";

-- =============================================================================
-- Enums
-- =============================================================================
do $$
begin
  if not exists (select 1 from pg_type where typname = 'match_status') then
    create type public.match_status as enum ('scheduled', 'finished');
  end if;
  if not exists (select 1 from pg_type where typname = 'subscription_tier') then
    create type public.subscription_tier as enum ('gold', 'silver', 'standard');
  end if;
  if not exists (select 1 from pg_type where typname = 'billing_interval') then
    create type public.billing_interval as enum ('monthly', 'semiannual');
  end if;
  if not exists (select 1 from pg_type where typname = 'subscription_status') then
    create type public.subscription_status as enum ('active', 'canceled', 'past_due', 'expired');
  end if;
  if not exists (select 1 from pg_type where typname = 'ticket_claim_type') then
    create type public.ticket_claim_type as enum ('paid', 'subscriber_free');
  end if;
end $$;

-- =============================================================================
-- Helper Functions
-- =============================================================================
create or replace function public.is_admin()
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select coalesce(
    lower(auth.jwt() ->> 'email') = lower('admin@clubmosquitos.com'),
    false
  );
$$;

create or replace function public.set_updated_at()
returns trigger
language plpgsql
as $$
begin
  new.updated_at = timezone('utc', now());
  return new;
end;
$$;

-- =============================================================================
-- Tables
-- =============================================================================

-- 1. Profiles (1:1 with auth.users)
create table if not exists public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  email text not null unique,
  full_name text,
  avatar_url text,
  created_at timestamptz not null default timezone('utc', now()),
  updated_at timestamptz not null default timezone('utc', now())
);

-- 2. Matches (Partidos próximos, cuenta regresiva y partidos anteriores)
create table if not exists public.matches (
  id uuid primary key default gen_random_uuid(),
  matchday integer,
  matchday_label text,
  opponent text not null,
  opponent_logo_url text,
  is_home boolean not null default true,
  stadium text not null default 'Estadio Territorio Santos Mosquitos',
  kickoff_at timestamptz not null,
  status public.match_status not null default 'scheduled',
  is_featured_countdown boolean not null default false,
  home_score integer,
  away_score integer,
  summary text,
  ticket_price_mxn integer not null default 5,
  created_at timestamptz not null default timezone('utc', now()),
  updated_at timestamptz not null default timezone('utc', now())
);

create index if not exists matches_status_kickoff_idx
  on public.matches (status, kickoff_at);

-- 3. Standings (Tabla general sin diferencia de goles + V/E/D del club)
create table if not exists public.standings (
  id uuid primary key default gen_random_uuid(),
  position integer not null,
  team_name text not null unique,
  is_our_club boolean not null default false,
  goals_for integer not null default 0,
  points integer not null default 0,
  wins integer not null default 0,
  draws integer not null default 0,
  losses integer not null default 0,
  updated_at timestamptz not null default timezone('utc', now())
);

create index if not exists standings_position_idx
  on public.standings (position asc);

-- 4. Players (Plantilla oficial y dorsales)
create table if not exists public.players (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  jersey_number integer not null,
  position text,
  jersey_image_url text,
  is_active boolean not null default true,
  sort_order integer not null default 0,
  created_at timestamptz not null default timezone('utc', now())
);

create index if not exists players_sort_order_idx
  on public.players (sort_order asc, jersey_number asc);

-- 5. Gallery Photos (Galería del equipo)
create table if not exists public.gallery_photos (
  id uuid primary key default gen_random_uuid(),
  image_url text not null,
  caption text,
  sort_order integer not null default 0,
  created_at timestamptz not null default timezone('utc', now())
);

-- 6. Subscriptions (Abonos Gold, Silver, Estándar y checklist admin de premios)
create table if not exists public.subscriptions (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles(id) on delete cascade,
  tier public.subscription_tier not null,
  billing_interval public.billing_interval not null,
  status public.subscription_status not null default 'active',
  cancel_at_period_end boolean not null default false,
  current_period_end timestamptz,
  stripe_customer_id text,
  stripe_subscription_id text unique,
  reward_delivered boolean not null default false,
  reward_notes text,
  created_at timestamptz not null default timezone('utc', now()),
  updated_at timestamptz not null default timezone('utc', now())
);

create index if not exists subscriptions_user_id_idx
  on public.subscriptions (user_id);

-- 7. Tickets (Boletos digitales QR generados para aficionados y abonados)
create table if not exists public.tickets (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles(id) on delete cascade,
  match_id uuid not null references public.matches(id) on delete cascade,
  ticket_code text not null unique,
  zone text not null default 'ACCESO GENERAL',
  claim_type public.ticket_claim_type not null default 'paid',
  amount_paid_mxn integer not null default 5,
  stripe_payment_intent_id text unique,
  qr_payload text not null,
  purchased_at timestamptz not null default timezone('utc', now())
);

create index if not exists tickets_user_id_idx
  on public.tickets (user_id);
create index if not exists tickets_match_id_idx
  on public.tickets (match_id);

-- =============================================================================
-- Triggers
-- =============================================================================
drop trigger if exists profiles_set_updated_at on public.profiles;
create trigger profiles_set_updated_at
  before update on public.profiles
  for each row execute function public.set_updated_at();

drop trigger if exists matches_set_updated_at on public.matches;
create trigger matches_set_updated_at
  before update on public.matches
  for each row execute function public.set_updated_at();

drop trigger if exists standings_set_updated_at on public.standings;
create trigger standings_set_updated_at
  before update on public.standings
  for each row execute function public.set_updated_at();

drop trigger if exists subscriptions_set_updated_at on public.subscriptions;
create trigger subscriptions_set_updated_at
  before update on public.subscriptions
  for each row execute function public.set_updated_at();

create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  insert into public.profiles (id, email, full_name, avatar_url)
  values (
    new.id,
    coalesce(new.email, ''),
    coalesce(new.raw_user_meta_data ->> 'full_name', new.raw_user_meta_data ->> 'name'),
    new.raw_user_meta_data ->> 'avatar_url'
  )
  on conflict (id) do update
    set email = excluded.email;
  return new;
end;
$$;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function public.handle_new_user();

-- =============================================================================
-- Row Level Security (RLS)
-- =============================================================================
alter table public.profiles enable row level security;
alter table public.matches enable row level security;
alter table public.standings enable row level security;
alter table public.players enable row level security;
alter table public.gallery_photos enable row level security;
alter table public.subscriptions enable row level security;
alter table public.tickets enable row level security;

-- Profiles policies
drop policy if exists "Users can view own profile" on public.profiles;
create policy "Users can view own profile"
  on public.profiles for select
  using (auth.uid() = id or public.is_admin());

drop policy if exists "Users can update own profile" on public.profiles;
create policy "Users can update own profile"
  on public.profiles for update
  using (auth.uid() = id)
  with check (auth.uid() = id);

-- Matches policies
drop policy if exists "Public can view matches" on public.matches;
create policy "Public can view matches"
  on public.matches for select
  using (true);

drop policy if exists "Admin can manage matches" on public.matches;
create policy "Admin can manage matches"
  on public.matches for all
  using (public.is_admin())
  with check (public.is_admin());

-- Standings policies
drop policy if exists "Public can view standings" on public.standings;
create policy "Public can view standings"
  on public.standings for select
  using (true);

drop policy if exists "Admin can manage standings" on public.standings;
create policy "Admin can manage standings"
  on public.standings for all
  using (public.is_admin())
  with check (public.is_admin());

-- Players policies
drop policy if exists "Public can view players" on public.players;
create policy "Public can view players"
  on public.players for select
  using (true);

drop policy if exists "Admin can manage players" on public.players;
create policy "Admin can manage players"
  on public.players for all
  using (public.is_admin())
  with check (public.is_admin());

-- Gallery photos policies
drop policy if exists "Public can view gallery photos" on public.gallery_photos;
create policy "Public can view gallery photos"
  on public.gallery_photos for select
  using (true);

drop policy if exists "Admin can manage gallery photos" on public.gallery_photos;
create policy "Admin can manage gallery photos"
  on public.gallery_photos for all
  using (public.is_admin())
  with check (public.is_admin());

-- Subscriptions policies
drop policy if exists "Users can view own subscriptions" on public.subscriptions;
create policy "Users can view own subscriptions"
  on public.subscriptions for select
  using (auth.uid() = user_id or public.is_admin());

drop policy if exists "Admin can manage subscriptions" on public.subscriptions;
create policy "Admin can manage subscriptions"
  on public.subscriptions for all
  using (public.is_admin())
  with check (public.is_admin());

-- Tickets policies
drop policy if exists "Users can view own tickets" on public.tickets;
create policy "Users can view own tickets"
  on public.tickets for select
  using (auth.uid() = user_id or public.is_admin());

drop policy if exists "Admin can manage tickets" on public.tickets;
create policy "Admin can manage tickets"
  on public.tickets for all
  using (public.is_admin())
  with check (public.is_admin());

-- =============================================================================
-- Storage Buckets & Policies
-- =============================================================================
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values
  ('avatars', 'avatars', true, 5242880, array['image/jpeg', 'image/png', 'image/webp']),
  ('gallery', 'gallery', true, 10485760, array['image/jpeg', 'image/png', 'image/webp']),
  ('club-assets', 'club-assets', true, 10485760, array['image/jpeg', 'image/png', 'image/webp', 'image/svg+xml']),
  ('club-media', 'club-media', true, 10485760, array['image/jpeg', 'image/png', 'image/webp', 'image/svg+xml'])
on conflict (id) do nothing;

-- Avatars bucket policies (owner folder: <user_id>/<filename>)
drop policy if exists "Public can view avatars" on storage.objects;
create policy "Public can view avatars"
  on storage.objects for select
  using (bucket_id = 'avatars');

drop policy if exists "Users can upload own avatar" on storage.objects;
create policy "Users can upload own avatar"
  on storage.objects for insert
  to authenticated
  with check (
    bucket_id = 'avatars'
    and (storage.foldername(name))[1] = auth.uid()::text
  );

drop policy if exists "Users can update own avatar" on storage.objects;
create policy "Users can update own avatar"
  on storage.objects for update
  to authenticated
  using (
    bucket_id = 'avatars'
    and (storage.foldername(name))[1] = auth.uid()::text
  );

drop policy if exists "Users can delete own avatar" on storage.objects;
create policy "Users can delete own avatar"
  on storage.objects for delete
  to authenticated
  using (
    bucket_id = 'avatars'
    and (storage.foldername(name))[1] = auth.uid()::text
  );

-- Gallery, club-assets & club-media bucket policies (public read, admin write)
drop policy if exists "Public can view club media" on storage.objects;
create policy "Public can view club media"
  on storage.objects for select
  using (bucket_id in ('gallery', 'club-assets', 'club-media'));

drop policy if exists "Admin can manage club media" on storage.objects;
create policy "Admin can manage club media"
  on storage.objects for all
  to authenticated
  using (bucket_id in ('gallery', 'club-assets', 'club-media') and public.is_admin())
  with check (bucket_id in ('gallery', 'club-assets', 'club-media') and public.is_admin());
