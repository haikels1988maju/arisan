-- ARISAN PERUMAHAN BESTARI
-- Jalankan seluruh skrip ini di Supabase > SQL Editor.
create extension if not exists pgcrypto;

create table if not exists public.members (
  id uuid primary key default gen_random_uuid(),
  member_no integer not null unique,
  name text not null,
  has_received boolean not null default false,
  is_active boolean not null default true,
  created_at timestamptz not null default now()
);

create table if not exists public.payments (
  id uuid primary key default gen_random_uuid(),
  member_id uuid not null references public.members(id) on delete cascade,
  month text not null, -- format YYYY-MM
  amount integer not null default 50000 check (amount >= 0),
  status text not null default 'pending' check (status in ('paid','pending')),
  method text check (method in ('CASH','ATM','TRANSFER') or method is null),
  paid_at date,
  notes text,
  created_at timestamptz not null default now(),
  unique(member_id, month)
);

create table if not exists public.admin_users (
  user_id uuid primary key references auth.users(id) on delete cascade,
  created_at timestamptz not null default now()
);

create or replace function public.is_arisan_admin()
returns boolean language sql stable security definer
set search_path = public
as $$
  select exists (select 1 from public.admin_users where user_id = auth.uid());
$$;

alter table public.members enable row level security;
alter table public.payments enable row level security;
alter table public.admin_users enable row level security;

-- Seluruh pengunjung boleh membaca data arisan.
drop policy if exists "public read members" on public.members;
create policy "public read members" on public.members for select using (true);
drop policy if exists "admin insert members" on public.members;
create policy "admin insert members" on public.members for insert with check (public.is_arisan_admin());
drop policy if exists "admin update members" on public.members;
create policy "admin update members" on public.members for update using (public.is_arisan_admin()) with check (public.is_arisan_admin());
drop policy if exists "admin delete members" on public.members;
create policy "admin delete members" on public.members for delete using (public.is_arisan_admin());

drop policy if exists "public read payments" on public.payments;
create policy "public read payments" on public.payments for select using (true);
drop policy if exists "admin insert payments" on public.payments;
create policy "admin insert payments" on public.payments for insert with check (public.is_arisan_admin());
drop policy if exists "admin update payments" on public.payments;
create policy "admin update payments" on public.payments for update using (public.is_arisan_admin()) with check (public.is_arisan_admin());
drop policy if exists "admin delete payments" on public.payments;
create policy "admin delete payments" on public.payments for delete using (public.is_arisan_admin());

-- Pengunjung tidak boleh membaca daftar admin.
drop policy if exists "admin read own admin row" on public.admin_users;
create policy "admin read own admin row" on public.admin_users for select using (user_id = auth.uid());

-- Data anggota dari lembar yang diberikan. Flag penerima mengikuti penandaan merah pada gambar.
insert into public.members (member_no, name, has_received) values
(1,'KAK ROSA 1',true),(2,'KAK ROSA 2',true),
(3,'BUK RITA 1',false),(4,'BUK RITA 2',false),
(5,'KAK YULI 1',false),(6,'KAK YULI 2',true),
(7,'NURI 1',false),(8,'NURI 2',false),
(9,'KAK AYU',false),(10,'VARISA',false),
(11,'KAK CICI 1',false),(12,'KAK CICI 2',false),
(13,'TIARA',false),(14,'SANUM',false),
(15,'MES 1',false),(16,'MES 2',false),
(17,'MES 3',true),(18,'NOVI',false),
(19,'GENDIS',false),(20,'IRMA',false),
(21,'SAKILA',true),(22,'VENI',false),
(23,'FANIA',false),(24,'ADEL',false),
(25,'YUVI',false),(26,'DIAN',false)
on conflict (member_no) do update set name=excluded.name, has_received=excluded.has_received;
