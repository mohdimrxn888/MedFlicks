-- ============================================================================
-- MedFlicks Tracker — ambassador & influencer accounts, countries, reels, chat
-- Safe to re-run.
--
-- Roles after this migration
--   admin       : full control (approves admin requests, edits everything)
--   viewer      : manager — reads everything, changes nothing
--   ambassador  : campus ambassador / influencer / both — sees own data,
--                 announcements, Originals sessions and the discussion chat
--   pending     : waiting for approval (e.g. someone who asked for admin)
--
-- Sign-up rules (handle_new_user)
--   first account ever                → admin
--   signs up as ambassador/influencer → ambassador, active immediately
--   signs up asking for admin         → pending until an admin approves
-- ============================================================================

-- ---------------------------------------------------------------------------
-- Profiles
-- ---------------------------------------------------------------------------
alter table public.profiles drop constraint if exists profiles_role_check;
alter table public.profiles
  add constraint profiles_role_check check (role in ('admin', 'viewer', 'ambassador', 'pending'));
alter table public.profiles add column if not exists requested_role text;

-- ---------------------------------------------------------------------------
-- Ambassadors: link to an account, country of study, ambassador/influencer
-- ---------------------------------------------------------------------------
alter table public.ambassadors add column if not exists user_id uuid unique references auth.users (id) on delete set null;
alter table public.ambassadors add column if not exists country text not null default 'IN';
alter table public.ambassadors add column if not exists kind text not null default 'ambassador';
alter table public.ambassadors drop constraint if exists ambassadors_kind_check;
alter table public.ambassadors
  add constraint ambassadors_kind_check check (kind in ('ambassador', 'influencer', 'both'));
create index if not exists ambassadors_country_idx on public.ambassadors (country);

-- Originals sessions happen on Google Meet
alter table public.originals_sessions add column if not exists meet_link text;

-- ---------------------------------------------------------------------------
-- Reels (by influencers, and reels cut from Originals sessions)
-- ---------------------------------------------------------------------------
create table if not exists public.reels (
  id          uuid primary key default gen_random_uuid(),
  member_id   uuid references public.ambassadors (id) on delete cascade,
  session_id  uuid references public.originals_sessions (id) on delete set null,
  posted_on   date not null default current_date,
  title       text not null,
  url         text,
  platform    text not null default 'instagram' check (platform in ('instagram', 'youtube', 'other')),
  views       integer check (views >= 0),
  created_at  timestamptz not null default now(),
  updated_at  timestamptz not null default now()
);
create index if not exists reels_member_idx on public.reels (member_id);
create index if not exists reels_session_idx on public.reels (session_id);
create index if not exists reels_date_idx on public.reels (posted_on);

-- ---------------------------------------------------------------------------
-- Discussion chat
-- ---------------------------------------------------------------------------
create table if not exists public.messages (
  id           uuid primary key default gen_random_uuid(),
  channel      text not null default 'general',
  author_id    uuid not null default auth.uid() references auth.users (id) on delete cascade,
  author_name  text not null default '',
  author_role  text not null default '',
  body         text not null check (char_length(body) between 1 and 4000),
  created_at   timestamptz not null default now()
);
create index if not exists messages_channel_created_idx on public.messages (channel, created_at desc);

-- ---------------------------------------------------------------------------
-- Helper functions
-- ---------------------------------------------------------------------------
create or replace function public.is_staff()
returns boolean language sql stable security definer set search_path = ''
as $$ select exists (select 1 from public.profiles where id = auth.uid() and role in ('admin', 'viewer')); $$;

-- kept for backwards compatibility: same meaning as is_staff()
create or replace function public.is_member()
returns boolean language sql stable security definer set search_path = ''
as $$ select exists (select 1 from public.profiles where id = auth.uid() and role in ('admin', 'viewer')); $$;

create or replace function public.is_participant()
returns boolean language sql stable security definer set search_path = ''
as $$ select exists (select 1 from public.profiles where id = auth.uid() and role in ('admin', 'viewer', 'ambassador')); $$;

create or replace function public.my_ambassador_id()
returns uuid language sql stable security definer set search_path = ''
as $$
  select a.id
  from public.ambassadors a
  join public.profiles p on p.id = a.user_id
  where a.user_id = auth.uid() and p.role = 'ambassador'
  limit 1;
$$;

-- ---------------------------------------------------------------------------
-- New sign-ups
-- ---------------------------------------------------------------------------
create or replace function public.handle_new_user()
returns trigger
language plpgsql security definer
set search_path = ''
as $$
declare
  meta      jsonb := coalesce(new.raw_user_meta_data, '{}'::jsonb);
  signup_as text  := meta ->> 'signup_as';
  new_role  text;
  name      text  := left(coalesce(nullif(trim(meta ->> 'full_name'), ''), split_part(coalesce(new.email, ''), '@', 1)), 120);
begin
  new_role := case
    when not exists (select 1 from public.profiles where role = 'admin') then 'admin'
    when signup_as in ('ambassador', 'influencer', 'both') then 'ambassador'
    else 'pending'
  end;

  insert into public.profiles (id, email, full_name, role, requested_role)
  values (
    new.id, coalesce(new.email, ''), name, new_role,
    case when signup_as in ('admin', 'ambassador', 'influencer', 'both') then signup_as end
  )
  on conflict (id) do nothing;

  if new_role = 'ambassador' then
    -- Always a new record: matching an existing one by email would let anyone
    -- claim someone else's record (email confirmation is off).
    insert into public.ambassadors
      (user_id, full_name, email, phone, country, college_name, college_city, year_of_study, instagram, kind, status, joined_on)
    values (
      new.id, name, new.email,
      left(nullif(trim(meta ->> 'phone'), ''), 40),
      left(coalesce(nullif(trim(meta ->> 'country'), ''), 'IN'), 8),
      left(coalesce(nullif(trim(meta ->> 'college_name'), ''), '—'), 200),
      left(nullif(trim(meta ->> 'college_city'), ''), 120),
      left(nullif(trim(meta ->> 'year_of_study'), ''), 40),
      left(nullif(trim(meta ->> 'instagram'), ''), 200),
      signup_as, 'active', current_date
    )
    on conflict (user_id) do nothing;
  end if;
  return new;
end;
$$;

-- Ambassadors edit their own details through this function (they cannot touch
-- admin-only fields such as status, rating or notes).
create or replace function public.save_my_details(
  p_full_name text, p_phone text, p_country text, p_college_name text,
  p_college_city text, p_year_of_study text, p_instagram text, p_kind text
)
returns public.ambassadors
language plpgsql security definer
set search_path = ''
as $$
declare
  r public.ambassadors;
  k text := case when p_kind in ('ambassador', 'influencer', 'both') then p_kind else 'ambassador' end;
begin
  if not exists (select 1 from public.profiles where id = auth.uid() and role = 'ambassador') then
    raise exception 'Only ambassadors can update these details' using errcode = '42501';
  end if;
  if coalesce(trim(p_full_name), '') = '' or coalesce(trim(p_country), '') = '' or coalesce(trim(p_college_name), '') = '' then
    raise exception 'Name, country and college are required' using errcode = '22023';
  end if;

  insert into public.ambassadors
    (user_id, full_name, email, phone, country, college_name, college_city, year_of_study, instagram, kind, status, joined_on)
  values (
    auth.uid(), left(trim(p_full_name), 120), (select email from auth.users where id = auth.uid()),
    left(nullif(trim(p_phone), ''), 40), left(trim(p_country), 8), left(trim(p_college_name), 200),
    left(nullif(trim(p_college_city), ''), 120), left(nullif(trim(p_year_of_study), ''), 40),
    left(nullif(trim(p_instagram), ''), 200), k, 'active', current_date
  )
  on conflict (user_id) do update set
    full_name = excluded.full_name, phone = excluded.phone, country = excluded.country,
    college_name = excluded.college_name, college_city = excluded.college_city,
    year_of_study = excluded.year_of_study, instagram = excluded.instagram, kind = excluded.kind
  returning * into r;

  update public.profiles set full_name = r.full_name where id = auth.uid();
  return r;
end;
$$;

revoke all on function public.save_my_details(text, text, text, text, text, text, text, text) from public, anon;
grant execute on function public.save_my_details(text, text, text, text, text, text, text, text) to authenticated;

-- Chat authorship is always taken from the signed-in user, never from the client.
create or replace function public.set_message_author()
returns trigger
language plpgsql security definer
set search_path = ''
as $$
declare
  p record;
begin
  select full_name, email, role into p from public.profiles where id = auth.uid();
  new.author_id := auth.uid();
  new.author_name := coalesce(nullif(p.full_name, ''), split_part(coalesce(p.email, ''), '@', 1), 'Member');
  new.author_role := coalesce(p.role, '');
  if p.role = 'ambassador' then
    -- show "Influencer", "Campus Ambassador" or both next to the name
    new.author_role := coalesce((select kind from public.ambassadors where user_id = auth.uid() limit 1), 'ambassador');
  end if;
  new.created_at := now();
  return new;
end;
$$;

drop trigger if exists set_message_author on public.messages;
create trigger set_message_author
  before insert on public.messages
  for each row execute function public.set_message_author();

drop trigger if exists set_updated_at on public.reels;
create trigger set_updated_at before update on public.reels
  for each row execute function public.set_updated_at();

-- ---------------------------------------------------------------------------
-- Row level security (rebuilt for the new roles)
-- ---------------------------------------------------------------------------
alter table public.reels enable row level security;
alter table public.messages enable row level security;

grant select, insert, update, delete on public.reels to authenticated;
grant select, insert, delete on public.messages to authenticated;
revoke all on public.reels from anon;
revoke all on public.messages from anon;

do $$
declare
  t text;
  p text;
begin
  -- remove every policy we created before, so this file fully defines access
  foreach t in array array[
    'ambassadors', 'ambassador_activities', 'ambassador_sales', 'ambassador_updates', 'feedback',
    'growth_contributions', 'originals_sessions', 'originals_guests', 'reels', 'messages'
  ]
  loop
    foreach p in array array['members read', 'admin inserts', 'admin updates', 'admin deletes', 'read', 'insert', 'update', 'delete']
    loop
      execute format('drop policy if exists %I on public.%I', p, t);
    end loop;
  end loop;

  -- staff read, admin writes
  foreach t in array array['growth_contributions', 'originals_guests']
  loop
    execute format('create policy "read" on public.%I for select to authenticated using ((select public.is_staff()))', t);
    execute format('create policy "insert" on public.%I for insert to authenticated with check ((select public.is_admin()))', t);
    execute format('create policy "update" on public.%I for update to authenticated using ((select public.is_admin())) with check ((select public.is_admin()))', t);
    execute format('create policy "delete" on public.%I for delete to authenticated using ((select public.is_admin()))', t);
  end loop;

  -- everyone in the app reads (announcements, sessions), admin writes
  foreach t in array array['ambassador_updates', 'originals_sessions']
  loop
    execute format('create policy "read" on public.%I for select to authenticated using ((select public.is_participant()))', t);
    execute format('create policy "insert" on public.%I for insert to authenticated with check ((select public.is_admin()))', t);
    execute format('create policy "update" on public.%I for update to authenticated using ((select public.is_admin())) with check ((select public.is_admin()))', t);
    execute format('create policy "delete" on public.%I for delete to authenticated using ((select public.is_admin()))', t);
  end loop;

  -- staff read all; an ambassador reads and manages their own rows
  foreach t in array array['ambassador_activities', 'feedback']
  loop
    execute format('create policy "read" on public.%I for select to authenticated using ((select public.is_staff()) or ambassador_id = (select public.my_ambassador_id()))', t);
    execute format('create policy "insert" on public.%I for insert to authenticated with check ((select public.is_admin()) or ambassador_id = (select public.my_ambassador_id()))', t);
    execute format('create policy "update" on public.%I for update to authenticated using ((select public.is_admin()) or ambassador_id = (select public.my_ambassador_id())) with check ((select public.is_admin()) or ambassador_id = (select public.my_ambassador_id()))', t);
    execute format('create policy "delete" on public.%I for delete to authenticated using ((select public.is_admin()) or ambassador_id = (select public.my_ambassador_id()))', t);
  end loop;
end;
$$;

-- ambassadors: staff read all, each ambassador reads their own record; only admin writes
create policy "read" on public.ambassadors for select to authenticated
  using ((select public.is_staff()) or user_id = (select auth.uid()));
create policy "insert" on public.ambassadors for insert to authenticated with check ((select public.is_admin()));
create policy "update" on public.ambassadors for update to authenticated
  using ((select public.is_admin())) with check ((select public.is_admin()));
create policy "delete" on public.ambassadors for delete to authenticated using ((select public.is_admin()));

-- sales: ambassadors can see their own, only admin records them
create policy "read" on public.ambassador_sales for select to authenticated
  using ((select public.is_staff()) or ambassador_id = (select public.my_ambassador_id()));
create policy "insert" on public.ambassador_sales for insert to authenticated with check ((select public.is_admin()));
create policy "update" on public.ambassador_sales for update to authenticated
  using ((select public.is_admin())) with check ((select public.is_admin()));
create policy "delete" on public.ambassador_sales for delete to authenticated using ((select public.is_admin()));

-- reels: staff read all; influencers add and manage their own; everyone sees reels cut from Originals sessions
create policy "read" on public.reels for select to authenticated
  using (
    (select public.is_staff())
    or member_id = (select public.my_ambassador_id())
    or (member_id is null and session_id is not null and (select public.is_participant()))
  );
create policy "insert" on public.reels for insert to authenticated
  with check ((select public.is_admin()) or member_id = (select public.my_ambassador_id()));
create policy "update" on public.reels for update to authenticated
  using ((select public.is_admin()) or member_id = (select public.my_ambassador_id()))
  with check ((select public.is_admin()) or member_id = (select public.my_ambassador_id()));
create policy "delete" on public.reels for delete to authenticated
  using ((select public.is_admin()) or member_id = (select public.my_ambassador_id()));

-- chat: everyone in the app reads and posts; you can delete your own, admin can delete any
create policy "read" on public.messages for select to authenticated using ((select public.is_participant()));
create policy "insert" on public.messages for insert to authenticated
  with check ((select public.is_participant()) and author_id = (select auth.uid()));
create policy "delete" on public.messages for delete to authenticated
  using ((select public.is_admin()) or author_id = (select auth.uid()));

-- profiles: own row, or everything for staff; only admin changes roles
drop policy if exists "profiles: read own or as member" on public.profiles;
drop policy if exists "profiles: read own or as staff" on public.profiles;
create policy "profiles: read own or as staff" on public.profiles
  for select to authenticated
  using (id = (select auth.uid()) or (select public.is_staff()));

-- Live chat updates
do $$
begin
  if exists (select 1 from pg_publication where pubname = 'supabase_realtime')
     and not exists (
       select 1 from pg_publication_tables
       where pubname = 'supabase_realtime' and schemaname = 'public' and tablename = 'messages'
     ) then
    alter publication supabase_realtime add table public.messages;
  end if;
end;
$$;
