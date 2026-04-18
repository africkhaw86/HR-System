-- Enable phone auth in Supabase Dashboard → Authentication → Providers → Phone

-- Profiles (extends auth.users)
create table if not exists public.profiles (
  id uuid references auth.users on delete cascade primary key,
  full_name text not null,
  phone text unique not null,
  role text not null check (role in ('driver', 'admin')),
  base_salary numeric(10,2) not null default 0,
  per_trip_rate numeric(6,2) not null default 0,
  ic_number text,
  bank_name text,
  bank_account text,
  joined_date date,
  is_active boolean not null default true,
  created_at timestamptz not null default now()
);

-- Clock events
create table if not exists public.clock_events (
  id uuid primary key default gen_random_uuid(),
  user_id uuid references public.profiles on delete cascade not null,
  type text not null check (type in ('clock_in', 'clock_out')),
  timestamp timestamptz not null default now(),
  lat numeric(10,7),
  lng numeric(10,7),
  accuracy numeric
);

-- Trips
create table if not exists public.trips (
  id uuid primary key default gen_random_uuid(),
  user_id uuid references public.profiles on delete cascade not null,
  trip_date date not null,
  destination text not null,
  notes text,
  created_at timestamptz not null default now()
);

-- Claims
create table if not exists public.claims (
  id uuid primary key default gen_random_uuid(),
  user_id uuid references public.profiles on delete cascade not null,
  claim_type text not null check (claim_type in ('meal', 'toll', 'overnight')),
  amount numeric(8,2) not null,
  claim_date date not null,
  notes text,
  receipt_url text,
  status text not null check (status in ('pending', 'approved', 'rejected')) default 'pending',
  reviewed_by uuid references public.profiles,
  reviewed_at timestamptz,
  rejection_reason text,
  created_at timestamptz not null default now()
);

-- Indexes
create index on public.clock_events (user_id, timestamp);
create index on public.trips (user_id, trip_date);
create index on public.claims (user_id, status);
create index on public.claims (status);

-- RLS
alter table public.profiles enable row level security;
alter table public.clock_events enable row level security;
alter table public.trips enable row level security;
alter table public.claims enable row level security;

-- Profiles policies
create policy "Users see own profile" on public.profiles
  for select using (auth.uid() = id);
create policy "Admins see all profiles" on public.profiles
  for select using (
    exists (select 1 from public.profiles where id = auth.uid() and role = 'admin')
  );
create policy "Admins manage profiles" on public.profiles
  for all using (
    exists (select 1 from public.profiles where id = auth.uid() and role = 'admin')
  );
create policy "Users update own profile" on public.profiles
  for update using (auth.uid() = id);

-- Clock events policies
create policy "Users manage own clock events" on public.clock_events
  for all using (auth.uid() = user_id);
create policy "Admins see all clock events" on public.clock_events
  for select using (
    exists (select 1 from public.profiles where id = auth.uid() and role = 'admin')
  );

-- Trips policies
create policy "Users manage own trips" on public.trips
  for all using (auth.uid() = user_id);
create policy "Admins see all trips" on public.trips
  for select using (
    exists (select 1 from public.profiles where id = auth.uid() and role = 'admin')
  );

-- Claims policies
create policy "Users manage own claims" on public.claims
  for all using (auth.uid() = user_id);
create policy "Admins see all claims" on public.claims
  for select using (
    exists (select 1 from public.profiles where id = auth.uid() and role = 'admin')
  );
create policy "Admins update claims" on public.claims
  for update using (
    exists (select 1 from public.profiles where id = auth.uid() and role = 'admin')
  );

-- Auto-create profile on signup
create or replace function public.handle_new_user()
returns trigger language plpgsql security definer set search_path = '' as $$
begin
  insert into public.profiles (id, full_name, phone, role)
  values (
    new.id,
    coalesce(new.raw_user_meta_data->>'full_name', 'Driver'),
    coalesce(new.phone, new.email, ''),
    coalesce(new.raw_user_meta_data->>'role', 'driver')
  );
  return new;
end;
$$;

create or replace trigger on_auth_user_created
  after insert on auth.users
  for each row execute procedure public.handle_new_user();
