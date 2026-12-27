-- SAY BOUTIQUE — accounts with two-step sign-in (password + SMS code).
--
-- Paste this whole file into Supabase → SQL Editor → Run (once).
--
-- Design:
--   * Supabase Auth keeps e-mails and password hashes. This file adds the customer profile, the SMS codes,
--     the rate limits and the list of sessions that passed the SMS step.
--   * Every table that holds customer data is readable only by a session that passed the SMS step
--     (public.app_is_verified()). A password alone opens nothing.
--   * Codes, limits and verified sessions live in the "private" schema, which the public API cannot reach.
--     Only the sms-auth Edge Function (service role) calls the functions that touch them.
--   * Codes are stored as salted SHA-256 hashes, are valid for 10 minutes and lock after 5 wrong tries.
--   * SMS spend is capped: per phone, per IP address and per day for the whole site.
--   * Customers may tick "remember this device": the next sign-in there needs only the password (no SMS) for
--     90 days, and a verified customer sign-in lasts 30 days. Staff always need password + code; theirs lasts 8 hours.

create schema if not exists private;
revoke all on schema private from public;
grant usage on schema private to service_role;

-- ---------- Settings (change in the Table Editor or with SQL) ----------
create table if not exists private.settings (
  key text primary key,
  value text not null
);
insert into private.settings (key, value) values
  ('sms_daily_cap', '300'),          -- the most SMS the whole site may send in one day (Israel time)
  ('session_hours', '8'),            -- staff: how long a verified sign-in lasts before password + code are needed again
  ('customer_session_days', '30'),   -- customers: how long a verified sign-in lasts on their device
  ('device_days', '90')              -- customers: how long "remember this device" skips the SMS code
on conflict (key) do nothing;

create or replace function private.setting(p_key text, p_default numeric)
returns numeric language sql stable set search_path = '' as $$
  select coalesce((select value::numeric from private.settings where key = p_key), p_default);
$$;

-- ---------- Profiles ----------
create table if not exists public.profiles (
  id uuid primary key references auth.users (id) on delete cascade,
  email text not null unique check (email = lower(email) and char_length(email) <= 120),
  phone text not null unique check (phone ~ '^05[0-9]{8}$'),
  username text unique check (username ~ '^[a-z0-9._-]{3,32}$'),
  name text not null default '' check (char_length(name) <= 80),
  role text not null default 'customer' check (role in ('customer', 'admin', 'orders', 'products', 'courier')),
  birthday date,
  birthday_set_at timestamptz,
  newsletter boolean not null default false,
  addresses jsonb not null default '[]'::jsonb
    check (jsonb_typeof(addresses) = 'array' and jsonb_array_length(addresses) <= 8 and pg_column_size(addresses) <= 8000),
  blocked boolean not null default false,
  created_at timestamptz not null default now()
);
alter table public.profiles enable row level security;

-- A birthday can be changed at most once in 300 days (it unlocks a birthday gift).
create or replace function private.profiles_guard()
returns trigger language plpgsql set search_path = '' as $$
begin
  if new.birthday is distinct from old.birthday then
    if old.birthday is not null and old.birthday_set_at is not null and old.birthday_set_at > now() - interval '300 days' then
      new.birthday := old.birthday;
    else
      new.birthday_set_at := now();
    end if;
  end if;
  return new;
end $$;
drop trigger if exists profiles_guard on public.profiles;
create trigger profiles_guard before update on public.profiles for each row execute function private.profiles_guard();

-- ---------- SMS codes, send log, password-failure counters, verified sessions ----------
create table if not exists private.sms_codes (
  purpose text not null check (purpose in ('signup', 'login', 'reset')),
  key text not null,                         -- phone (signup/reset) or session id (login)
  phone text not null,
  user_id uuid,
  salt text not null default '',
  code_hash text not null default '',
  expires_at timestamptz not null default now(),
  tries int not null default 0,
  locked_until timestamptz,
  primary key (purpose, key)
);
create table if not exists private.sms_log (
  id bigint generated always as identity primary key,
  purpose text not null,
  phone text not null,
  ip text not null default '',
  sent boolean not null default true,
  created_at timestamptz not null default now()
);
create index if not exists sms_log_phone on private.sms_log (phone, created_at);
create index if not exists sms_log_ip on private.sms_log (ip, created_at);
create index if not exists sms_log_day on private.sms_log (created_at) where sent;

create table if not exists private.login_fails (
  key text primary key,                      -- 'u:<username>' or 'ip:<address>'
  n int not null default 0,
  window_start timestamptz not null default now(),
  locked_until timestamptz
);
create table if not exists private.verified_sessions (
  session_id uuid primary key,
  user_id uuid not null references auth.users (id) on delete cascade,
  verified_at timestamptz not null default now()
);
create index if not exists verified_sessions_user on private.verified_sessions (user_id);
-- Devices a customer chose to remember (only a hash of the device's random token is kept).
create table if not exists private.trusted_devices (
  token_hash text primary key,
  user_id uuid not null references auth.users (id) on delete cascade,
  created_at timestamptz not null default now(),
  last_used_at timestamptz not null default now(),
  expires_at timestamptz not null
);
create index if not exists trusted_devices_user on private.trusted_devices (user_id);
create table if not exists private.reset_tickets (
  token_hash text primary key,
  user_id uuid not null references auth.users (id) on delete cascade,
  expires_at timestamptz not null
);

-- ---------- The SMS gate used by every policy ----------
-- True only for a signed-in session that passed the SMS step (or a remembered device) recently enough:
-- customers 30 days, staff 8 hours (see private.settings).
create or replace function public.app_is_verified()
returns boolean language sql stable security definer set search_path = '' as $$
  select exists (
    select 1 from private.verified_sessions v
    join public.profiles p on p.id = v.user_id
    where v.session_id = nullif(auth.jwt() ->> 'session_id', '')::uuid
      and v.user_id = auth.uid()
      and not p.blocked
      and v.verified_at > now() - case when p.role = 'customer'
        then make_interval(days => private.setting('customer_session_days', 30)::int)
        else make_interval(hours => private.setting('session_hours', 8)::int) end
  );
$$;
revoke all on function public.app_is_verified() from public;
grant execute on function public.app_is_verified() to authenticated, service_role;

-- The signed-in, verified user's role ('customer', 'admin', ...), for staff policies in later stages.
create or replace function public.app_role()
returns text language sql stable security definer set search_path = '' as $$
  select case when public.app_is_verified() then (select role from public.profiles where id = auth.uid()) end;
$$;
revoke all on function public.app_role() from public;
grant execute on function public.app_role() to authenticated, service_role;

-- ---------- Profile access: own row only, and only after the SMS step ----------
drop policy if exists "profiles: read own after SMS" on public.profiles;
create policy "profiles: read own after SMS" on public.profiles for select to authenticated
  using (id = (select auth.uid()) and (select public.app_is_verified()));
drop policy if exists "profiles: admin reads all" on public.profiles;
create policy "profiles: admin reads all" on public.profiles for select to authenticated
  using ((select public.app_role()) = 'admin');
drop policy if exists "profiles: update own after SMS" on public.profiles;
create policy "profiles: update own after SMS" on public.profiles for update to authenticated
  using (id = (select auth.uid()) and (select public.app_is_verified()))
  with check (id = (select auth.uid()));

revoke all on public.profiles from anon, authenticated;
grant select on public.profiles to authenticated;
-- Customers may change only these columns. Phone, e-mail, role and blocked are changed by the shop.
grant update (name, birthday, newsletter, addresses) on public.profiles to authenticated;

-- ---------- Functions for the sms-auth Edge Function (service role only) ----------

-- Issue a 6-digit code after checking every limit. Returns {"status":"ok","code":"123456"} or {"status":"<reason>"}.
-- p_dry = true checks and counts the request without creating a code (used when a phone is not registered,
-- so an attacker cannot tell registered numbers apart and no SMS is paid for).
create or replace function public.sms_issue(p_purpose text, p_key text, p_phone text, p_ip text, p_user uuid default null, p_dry boolean default false)
returns jsonb language plpgsql security definer set search_path = '' as $$
declare
  r private.sms_codes%rowtype;
  v_code text; v_salt text;
  v_day_start timestamptz := (date_trunc('day', now() at time zone 'Asia/Jerusalem')) at time zone 'Asia/Jerusalem';
begin
  if p_purpose not in ('signup', 'login', 'reset') or p_phone !~ '^05[0-9]{8}$' then
    return jsonb_build_object('status', 'badPhone');
  end if;
  perform pg_advisory_xact_lock(hashtext('sms:' || p_phone));

  select * into r from private.sms_codes where purpose = p_purpose and key = p_key for update;
  if found and r.locked_until > now() then return jsonb_build_object('status', 'locked'); end if;

  -- Per phone: 5 in 15 minutes, 10 a day. Per IP (sign-up and recovery; a sign-in code already needs the right
  -- password): 6 an hour, 20 a day. Whole site: the daily cap.
  if (select count(*) from private.sms_log where phone = p_phone and created_at > now() - interval '15 minutes') >= 5
     or (select count(*) from private.sms_log where phone = p_phone and created_at > now() - interval '24 hours') >= 10 then
    return jsonb_build_object('status', 'tooMany');
  end if;
  if p_purpose <> 'login' and coalesce(p_ip, '') <> '' and (
       (select count(*) from private.sms_log where ip = p_ip and created_at > now() - interval '1 hour') >= 6
    or (select count(*) from private.sms_log where ip = p_ip and created_at > now() - interval '24 hours') >= 20) then
    return jsonb_build_object('status', 'tooMany');
  end if;
  if not p_dry and (select count(*) from private.sms_log where sent and created_at >= v_day_start) >= private.setting('sms_daily_cap', 300) then
    return jsonb_build_object('status', 'dailyCap');
  end if;

  insert into private.sms_log (purpose, phone, ip, sent) values (p_purpose, p_phone, coalesce(p_ip, ''), not p_dry);
  if p_dry then return jsonb_build_object('status', 'ok'); end if;

  v_code := lpad(((('x' || substr(replace(gen_random_uuid()::text, '-', ''), 1, 8))::bit(32)::bigint) % 1000000)::text, 6, '0');
  v_salt := gen_random_uuid()::text;
  insert into private.sms_codes as c (purpose, key, phone, user_id, salt, code_hash, expires_at, tries, locked_until)
  values (p_purpose, p_key, p_phone, p_user, v_salt, encode(sha256(convert_to(v_salt || v_code, 'UTF8')), 'hex'), now() + interval '10 minutes', 0, null)
  on conflict (purpose, key) do update
    set phone = excluded.phone, user_id = excluded.user_id, salt = excluded.salt, code_hash = excluded.code_hash,
        expires_at = excluded.expires_at, tries = 0, locked_until = null;
  return jsonb_build_object('status', 'ok', 'code', v_code);
end $$;

-- Check a code. Returns {"status":"ok","user_id":...,"phone":...} or {"status":"badCode"|"expired"|"locked"}.
-- 5 wrong codes lock the key for 15 minutes. A used code is deleted.
create or replace function public.sms_check(p_purpose text, p_key text, p_code text)
returns jsonb language plpgsql security definer set search_path = '' as $$
declare r private.sms_codes%rowtype;
begin
  select * into r from private.sms_codes where purpose = p_purpose and key = p_key for update;
  if not found then return jsonb_build_object('status', case when p_purpose = 'reset' then 'badCode' else 'expired' end); end if;
  if r.locked_until > now() then return jsonb_build_object('status', 'locked'); end if;
  if r.code_hash = '' or r.expires_at < now() then return jsonb_build_object('status', 'expired'); end if;
  if coalesce(p_code, '') !~ '^[0-9]{6}$' or encode(sha256(convert_to(r.salt || p_code, 'UTF8')), 'hex') <> r.code_hash then
    update private.sms_codes set tries = tries + 1,
      locked_until = case when tries + 1 >= 5 then now() + interval '15 minutes' end,
      code_hash = case when tries + 1 >= 5 then '' else code_hash end
    where purpose = p_purpose and key = p_key;
    return jsonb_build_object('status', case when r.tries + 1 >= 5 then 'locked' else 'badCode' end);
  end if;
  delete from private.sms_codes where purpose = p_purpose and key = p_key;
  return jsonb_build_object('status', 'ok', 'user_id', r.user_id, 'phone', r.phone);
end $$;

-- Password attempts: 5 wrong passwords for one username lock it for 5 minutes; 30 from one IP in 15 minutes lock the IP.
create or replace function public.login_gate(p_user_key text, p_ip text)
returns boolean language sql stable security definer set search_path = '' as $$
  select not exists (select 1 from private.login_fails where key in ('u:' || p_user_key, 'ip:' || coalesce(p_ip, '')) and locked_until > now());
$$;
create or replace function public.login_result(p_user_key text, p_ip text, p_ok boolean)
returns void language plpgsql security definer set search_path = '' as $$
begin
  if p_ok then delete from private.login_fails where key = 'u:' || p_user_key; return; end if;
  insert into private.login_fails as f (key, n, window_start) values ('u:' || p_user_key, 1, now())
  on conflict (key) do update set
    n = case when f.window_start < now() - interval '15 minutes' then 1 else f.n + 1 end,
    window_start = case when f.window_start < now() - interval '15 minutes' then now() else f.window_start end;
  update private.login_fails set locked_until = now() + interval '5 minutes', n = 0, window_start = now() where key = 'u:' || p_user_key and n >= 5;
  if coalesce(p_ip, '') <> '' then
    insert into private.login_fails as f (key, n, window_start) values ('ip:' || p_ip, 1, now())
    on conflict (key) do update set
      n = case when f.window_start < now() - interval '15 minutes' then 1 else f.n + 1 end,
      window_start = case when f.window_start < now() - interval '15 minutes' then now() else f.window_start end;
    update private.login_fails set locked_until = now() + interval '15 minutes', n = 0, window_start = now() where key = 'ip:' || p_ip and n >= 30;
  end if;
end $$;

-- Find the account for what the customer typed as "username": e-mail, phone number or staff username.
create or replace function public.resolve_login(p_ident text)
returns table (user_id uuid, email text, phone text, blocked boolean) language sql stable security definer set search_path = '' as $$
  select p.id, p.email, p.phone, p.blocked from public.profiles p
  where p.email = lower(trim(p_ident)) or p.phone = p_ident or p.username = lower(trim(p_ident))
  limit 1;
$$;

create or replace function public.mark_verified(p_session uuid, p_user uuid)
returns void language sql security definer set search_path = '' as $$
  delete from private.verified_sessions where verified_at < now() - make_interval(days => private.setting('customer_session_days', 30)::int + 1);
  insert into private.verified_sessions (session_id, user_id) values (p_session, p_user)
  on conflict (session_id) do update set verified_at = now(), user_id = excluded.user_id;
$$;

create or replace function public.reset_ticket_issue(p_user uuid, p_token_hash text)
returns void language sql security definer set search_path = '' as $$
  delete from private.reset_tickets where expires_at < now();
  insert into private.reset_tickets (token_hash, user_id, expires_at) values (p_token_hash, p_user, now() + interval '10 minutes');
$$;
create or replace function public.reset_ticket_take(p_token_hash text)
returns uuid language sql security definer set search_path = '' as $$
  delete from private.reset_tickets where token_hash = p_token_hash and expires_at > now() returning user_id;
$$;

-- Remember a device for a customer (staff are never remembered). Keeps the 5 newest devices per customer.
create or replace function public.device_issue(p_user uuid, p_token_hash text)
returns boolean language plpgsql security definer set search_path = '' as $$
begin
  if not exists (select 1 from public.profiles where id = p_user and role = 'customer' and not blocked) then return false; end if;
  delete from private.trusted_devices where expires_at < now();
  insert into private.trusted_devices (token_hash, user_id, expires_at)
  values (p_token_hash, p_user, now() + make_interval(days => private.setting('device_days', 90)::int));
  delete from private.trusted_devices where user_id = p_user and token_hash not in
    (select token_hash from private.trusted_devices where user_id = p_user order by created_at desc limit 5);
  return true;
end $$;
-- Is this a remembered device of this customer? (Checked only after the right password.)
create or replace function public.device_check(p_user uuid, p_token_hash text)
returns boolean language plpgsql security definer set search_path = '' as $$
begin
  update private.trusted_devices d set last_used_at = now()
  where d.token_hash = p_token_hash and d.user_id = p_user and d.expires_at > now()
    and exists (select 1 from public.profiles p where p.id = p_user and p.role = 'customer' and not p.blocked);
  return found;
end $$;
-- Forget every remembered device of a user (after password recovery, or when the shop blocks an account).
create or replace function public.devices_forget(p_user uuid)
returns void language sql security definer set search_path = '' as $$
  delete from private.trusted_devices where user_id = p_user;
$$;

-- Housekeeping (old log rows are kept 30 days for the daily statistics).
create or replace function public.sms_housekeeping()
returns void language sql security definer set search_path = '' as $$
  delete from private.sms_log where created_at < now() - interval '30 days';
  delete from private.sms_codes where expires_at < now() - interval '1 day' and (locked_until is null or locked_until < now());
  delete from private.login_fails where window_start < now() - interval '1 day' and (locked_until is null or locked_until < now());
  delete from private.trusted_devices where expires_at < now();
$$;

-- How many SMS were sent today and in the last 30 days (for the shop owner; run in the SQL Editor).
create or replace view private.sms_stats as
  select (created_at at time zone 'Asia/Jerusalem')::date as day, purpose, count(*) filter (where sent) as sent, count(*) filter (where not sent) as not_sent
  from private.sms_log group by 1, 2 order by 1 desc, 2;

do $$
declare f text;
begin
  foreach f in array array[
    'public.sms_issue(text, text, text, text, uuid, boolean)', 'public.sms_check(text, text, text)',
    'public.login_gate(text, text)', 'public.login_result(text, text, boolean)', 'public.resolve_login(text)',
    'public.mark_verified(uuid, uuid)', 'public.reset_ticket_issue(uuid, text)', 'public.reset_ticket_take(text)',
    'public.device_issue(uuid, text)', 'public.device_check(uuid, text)', 'public.devices_forget(uuid)',
    'public.sms_housekeeping()'] loop
    execute format('revoke all on function %s from public, anon, authenticated', f);
    execute format('grant execute on function %s to service_role', f);
  end loop;
end $$;
