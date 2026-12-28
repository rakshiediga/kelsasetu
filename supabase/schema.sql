-- ============================================================
-- KelsaSetu (ಕೆಲಸಸೇತು) — Supabase Free Tier Database Schema
-- Paste this into Supabase → SQL Editor → New Query → Run
-- ============================================================

-- 1. Service Categories
create table if not exists public.categories (
  id text primary key,
  name text not null,
  kannada_name text not null,
  description text not null default '',
  icon text not null default 'wrench',
  base_rate integer not null default 299,
  active boolean not null default true,
  created_at timestamptz not null default now()
);

-- 2. Workers (with KYC, Aadhaar, Addresses & Live Status)
create table if not exists public.workers (
  id text primary key,
  name text not null,
  phone text not null,
  email text not null,
  password text not null default '1234',
  category_id text not null references public.categories(id),
  custom_service_name text,
  location text not null,
  city text not null,
  current_address text,
  permanent_address text,
  photo_url text,
  aadhaar_number text,
  aadhaar_image_url text,
  experience_years integer not null default 0,
  base_rate integer not null default 299,
  bio text not null default '',
  skills text[] not null default '{}',
  is_active boolean not null default true,
  is_verified boolean not null default false,
  is_suspended boolean not null default false,
  rating numeric(3,2) not null default 5.0,
  review_count integer not null default 0,
  completed_jobs integer not null default 0,
  joined_date text not null,
  availability_hours text not null default '8:00 AM – 8:00 PM',
  avatar_bg text not null default 'from-teal-500 to-cyan-600',
  portfolio jsonb not null default '[]'::jsonb,
  reviews jsonb not null default '[]'::jsonb,
  lat double precision,
  lng double precision,
  created_at timestamptz not null default now()
);

-- 3. Customers
create table if not exists public.customers (
  id text primary key,
  name text not null,
  phone text not null,
  email text not null,
  password text not null default '1234',
  location text not null,
  city text not null,
  joined_date text not null,
  created_at timestamptz not null default now()
);

-- 4. Bookings & Online Payments
create table if not exists public.bookings (
  id text primary key,
  customer_id text not null,
  customer_name text not null,
  customer_phone text not null,
  worker_id text not null references public.workers(id) on delete cascade,
  worker_name text not null,
  category_id text not null,
  service_title text not null,
  address text not null,
  location text not null,
  scheduled_date text not null,
  scheduled_time text not null,
  notes text not null default '',
  base_amount integer not null,
  platform_fee integer not null,
  total_amount integer not null,
  payment_method text not null,
  payment_status text not null default 'pending',
  transaction_id text,
  status text not null default 'pending',
  rated boolean not null default false,
  rating integer,
  review_comment text,
  created_at timestamptz not null default now()
);

-- 5. Realtime updates for workers & bookings
alter publication supabase_realtime add table public.workers;
alter publication supabase_realtime add table public.bookings;

-- 6. Storage bucket for Profile, Aadhaar & Service photos
insert into storage.buckets (id, name, public)
values ('kelsasetu-uploads', 'kelsasetu-uploads', true)
on conflict (id) do nothing;

-- NOTE: Open policies below are for fast MVP prototyping.
-- Tighten with Supabase Auth (auth.uid()) before scaling to production.
alter table public.categories enable row level security;
alter table public.workers enable row level security;
alter table public.customers enable row level security;
alter table public.bookings enable row level security;

create policy "Allow public read/write categories" on public.categories for all using (true) with check (true);
create policy "Allow public read/write workers" on public.workers for all using (true) with check (true);
create policy "Allow public read/write customers" on public.customers for all using (true) with check (true);
create policy "Allow public read/write bookings" on public.bookings for all using (true) with check (true);

create policy "Allow public uploads to kelsasetu-uploads"
on storage.objects for all
using (bucket_id = 'kelsasetu-uploads')
with check (bucket_id = 'kelsasetu-uploads');

-- 7. Booking Chat Messages (Text, Photo, Video, Voice)
create table if not exists public.messages (
  id text primary key,
  booking_id text not null references public.bookings(id) on delete cascade,
  sender_role text not null,
  sender_name text not null,
  text text not null default '',
  media_type text not null default 'text',
  media_url text,
  created_at timestamptz not null default now()
);

alter publication supabase_realtime add table public.messages;
alter table public.messages enable row level security;
create policy "Allow public read/write messages" on public.messages for all using (true) with check (true);

-- 8. Explicit table grants required for Supabase publishable/anon keys
grant usage on schema public to anon, authenticated;
grant all on table public.categories to anon, authenticated;
grant all on table public.workers to anon, authenticated;
grant all on table public.customers to anon, authenticated;
grant all on table public.bookings to anon, authenticated;
grant all on table public.messages to anon, authenticated;
