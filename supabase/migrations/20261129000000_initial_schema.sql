-- ============================================================================
-- MedFlicks Tracker — initial database schema
-- Applied automatically by the Supabase GitHub integration on push to main.
-- Also safe to paste into the SQL Editor and re-run: tables are created only
-- if missing and policies are dropped and recreated.
--
-- Access model
--   admin   : the business developer — can add, edit and delete everything
--   viewer  : MedFlicks team — can read everything, change nothing
--   pending : signed up but not yet approved — sees nothing
-- The FIRST account that signs up becomes admin automatically; everyone after
-- that starts as pending until the admin approves them on the Team page.
-- ============================================================================

-- ---------------------------------------------------------------------------
-- Profiles & roles
-- ---------------------------------------------------------------------------
create table if not exists public.profiles (
  id          uuid primary key references auth.users (id) on delete cascade,
  email       text not null,
  full_name   text not null default '',
  title       text not null default '',
  role        text not null default 'pending' check (role in ('admin', 'viewer', 'pending')),
  created_at  timestamptz not null default now()
);

create or replace function public.is_admin()
returns boolean
language sql stable security definer
set search_path = ''
as $$
  select exists (select 1 from public.profiles where id = auth.uid() and role = 'admin');
$$;

create or replace function public.is_member()
returns boolean
language sql stable security definer
set search_path = ''
as $$
  select exists (select 1 from public.profiles where id = auth.uid() and role in ('admin', 'viewer'));
$$;

create or replace function public.handle_new_user()
returns trigger
language plpgsql security definer
set search_path = ''
as $$
begin
  insert into public.profiles (id, email, full_name, role)
  values (
    new.id,
    coalesce(new.email, ''),
    coalesce(new.raw_user_meta_data ->> 'full_name', ''),
    case when exists (select 1 from public.profiles where role = 'admin') then 'pending' else 'admin' end
  )
  on conflict (id) do nothing;
  return new;
end;
$$;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function public.handle_new_user();

create or replace function public.set_updated_at()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

-- ---------------------------------------------------------------------------
-- 1. College Ambassador Management
-- ---------------------------------------------------------------------------
create table if not exists public.ambassadors (
  id                 uuid primary key default gen_random_uuid(),
  full_name          text not null,
  phone              text,
  email              text,
  instagram          text,
  college_name       text not null,
  college_city       text,
  college_state      text,
  university         text,
  course             text default 'MBBS',
  year_of_study      text,
  status             text not null default 'prospect'
                     check (status in ('prospect', 'contacted', 'onboarding', 'active', 'inactive', 'dropped')),
  referral_code      text unique,
  joined_on          date,
  last_contacted_on  date,
  quality_rating     smallint check (quality_rating between 1 and 5),
  engagement         text check (engagement in ('high', 'medium', 'low')),
  notes              text,
  created_at         timestamptz not null default now(),
  updated_at         timestamptz not null default now()
);

-- Work done by / with an ambassador (outreach, onboarding, promotions, ...)
create table if not exists public.ambassador_activities (
  id                uuid primary key default gen_random_uuid(),
  ambassador_id     uuid not null references public.ambassadors (id) on delete cascade,
  activity_date     date not null default current_date,
  kind              text not null default 'promotion'
                    check (kind in ('outreach', 'onboarding', 'support', 'promotion', 'campaign', 'review', 'other')),
  title             text not null,
  details           text,
  students_reached  integer check (students_reached >= 0),
  link              text,
  created_at        timestamptz not null default now(),
  updated_at        timestamptz not null default now()
);

-- Sales attributed to an ambassador
create table if not exists public.ambassador_sales (
  id             uuid primary key default gen_random_uuid(),
  ambassador_id  uuid not null references public.ambassadors (id) on delete cascade,
  sale_date      date not null default current_date,
  product        text,
  quantity       integer not null default 1 check (quantity > 0),
  amount         numeric(12, 2) not null default 0 check (amount >= 0),
  referral_code  text,
  notes          text,
  created_at     timestamptz not null default now(),
  updated_at     timestamptz not null default now()
);

-- Offers, campaign instructions and updates communicated to ambassadors
create table if not exists public.ambassador_updates (
  id          uuid primary key default gen_random_uuid(),
  sent_on     date not null default current_date,
  kind        text not null default 'update' check (kind in ('offer', 'campaign', 'instruction', 'update')),
  title       text not null,
  message     text,
  audience    text default 'All ambassadors',
  recipients  integer check (recipients >= 0),
  created_at  timestamptz not null default now(),
  updated_at  timestamptz not null default now()
);

-- Feedback collected from ambassadors / students
create table if not exists public.feedback (
  id                uuid primary key default gen_random_uuid(),
  received_on       date not null default current_date,
  source            text not null default 'ambassador' check (source in ('ambassador', 'student', 'other')),
  ambassador_id     uuid references public.ambassadors (id) on delete set null,
  college           text,
  category          text not null default 'product'
                    check (category in ('product', 'content', 'pricing', 'app', 'campaign', 'other')),
  summary           text not null,
  shared_with_team  boolean not null default false,
  action_taken      text,
  created_at        timestamptz not null default now(),
  updated_at        timestamptz not null default now()
);

-- ---------------------------------------------------------------------------
-- 2. Content & Growth Support
-- ---------------------------------------------------------------------------
create table if not exists public.growth_contributions (
  id              uuid primary key default gen_random_uuid(),
  contributed_on  date not null default current_date,
  category        text not null default 'hook'
                  check (category in ('hook', 'format', 'trend', 'audio', 'creator_feedback', 'automation', 'cta', 'growth')),
  title           text not null,
  details         text,
  platform        text default 'instagram' check (platform in ('instagram', 'youtube', 'whatsapp', 'telegram', 'other')),
  link            text,
  creator_name    text,
  target_metric   text check (target_metric in ('retention', 'shares', 'saves', 'comments', 'traffic', 'conversion')),
  status          text not null default 'submitted'
                  check (status in ('submitted', 'in_review', 'accepted', 'implemented', 'declined')),
  outcome         text,
  created_at      timestamptz not null default now(),
  updated_at      timestamptz not null default now()
);

-- ---------------------------------------------------------------------------
-- 3. MedFlicks Originals
-- ---------------------------------------------------------------------------
create table if not exists public.originals_sessions (
  id                   uuid primary key default gen_random_uuid(),
  session_date         date not null,
  title                text not null,
  subject              text,
  topic                text,
  format               text,
  clips                text,
  status               text not null default 'planning'
                       check (status in ('planning', 'scheduled', 'held', 'published', 'cancelled')),
  approval             text not null default 'not_submitted'
                       check (approval in ('not_submitted', 'pending', 'approved', 'changes_requested')),
  recording_link       text,
  published_link       text,
  views                integer check (views >= 0),
  ambassadors_engaged  integer check (ambassadors_engaged >= 0),
  new_leads            integer check (new_leads >= 0),
  notes                text,
  created_at           timestamptz not null default now(),
  updated_at           timestamptz not null default now()
);

create table if not exists public.originals_guests (
  id          uuid primary key default gen_random_uuid(),
  session_id  uuid not null references public.originals_sessions (id) on delete cascade,
  name        text not null,
  designation text,
  college     text,
  phone       text,
  email       text,
  status      text not null default 'identified'
              check (status in ('identified', 'invited', 'confirmed', 'declined', 'appeared')),
  notes       text,
  created_at  timestamptz not null default now(),
  updated_at  timestamptz not null default now()
);

-- ---------------------------------------------------------------------------
-- Indexes
-- ---------------------------------------------------------------------------
create index if not exists ambassador_activities_ambassador_idx on public.ambassador_activities (ambassador_id);
create index if not exists ambassador_activities_date_idx       on public.ambassador_activities (activity_date);
create index if not exists ambassador_sales_ambassador_idx      on public.ambassador_sales (ambassador_id);
create index if not exists ambassador_sales_date_idx            on public.ambassador_sales (sale_date);
create index if not exists feedback_ambassador_idx              on public.feedback (ambassador_id);
create index if not exists feedback_date_idx                    on public.feedback (received_on);
create index if not exists ambassador_updates_date_idx          on public.ambassador_updates (sent_on);
create index if not exists growth_contributions_date_idx        on public.growth_contributions (contributed_on);
create index if not exists originals_sessions_date_idx          on public.originals_sessions (session_date);
create index if not exists originals_guests_session_idx         on public.originals_guests (session_id);

-- ---------------------------------------------------------------------------
-- Row level security
-- ---------------------------------------------------------------------------
alter table public.profiles enable row level security;

drop policy if exists "profiles: read own or as member" on public.profiles;
create policy "profiles: read own or as member" on public.profiles
  for select to authenticated
  using (id = (select auth.uid()) or (select public.is_member()));

drop policy if exists "profiles: admin updates" on public.profiles;
create policy "profiles: admin updates" on public.profiles
  for update to authenticated
  using ((select public.is_admin()))
  with check ((select public.is_admin()));

grant select, update on public.profiles to authenticated;
revoke all on public.profiles from anon;

-- Every data table: members read, only the admin writes.
do $$
declare
  t text;
begin
  foreach t in array array[
    'ambassadors', 'ambassador_activities', 'ambassador_sales', 'ambassador_updates',
    'feedback', 'growth_contributions', 'originals_sessions', 'originals_guests'
  ]
  loop
    execute format('alter table public.%I enable row level security', t);

    execute format('drop policy if exists "members read" on public.%I', t);
    execute format('create policy "members read" on public.%I for select to authenticated using ((select public.is_member()))', t);

    execute format('drop policy if exists "admin inserts" on public.%I', t);
    execute format('create policy "admin inserts" on public.%I for insert to authenticated with check ((select public.is_admin()))', t);

    execute format('drop policy if exists "admin updates" on public.%I', t);
    execute format('create policy "admin updates" on public.%I for update to authenticated using ((select public.is_admin())) with check ((select public.is_admin()))', t);

    execute format('drop policy if exists "admin deletes" on public.%I', t);
    execute format('create policy "admin deletes" on public.%I for delete to authenticated using ((select public.is_admin()))', t);

    execute format('grant select, insert, update, delete on public.%I to authenticated', t);
    execute format('revoke all on public.%I from anon', t);

    execute format('drop trigger if exists set_updated_at on public.%I', t);
    execute format('create trigger set_updated_at before update on public.%I for each row execute function public.set_updated_at()', t);
  end loop;
end;
$$;

-- Backfill profiles for any auth users that signed up before the trigger
-- existed (e.g. you created your account before running this script).
insert into public.profiles (id, email, full_name, role, created_at)
select u.id, coalesce(u.email, ''), coalesce(u.raw_user_meta_data ->> 'full_name', ''), 'pending', u.created_at
from auth.users u
where not exists (select 1 from public.profiles p where p.id = u.id);

-- Safety net: if there is still no admin, promote the oldest account.
update public.profiles
set role = 'admin'
where id = (select id from public.profiles order by created_at asc limit 1)
  and not exists (select 1 from public.profiles where role = 'admin');
