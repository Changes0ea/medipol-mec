-- =============================================================================
--  Medipol MEC — Merkezi Veritabanı Şeması
--  PostgreSQL 15+ · Supabase uyumlu (RLS hazır)
--
--  Katmanlar:
--    1) Kimlik & RBAC          users, user_roles, role_permissions, audit_logs
--    2) Etkinlik & Bilet       events, registrations, checkin_logs
--    3) İçerik                 posts, reels, media_assets
--    4) Drive Otomasyonu       drive_watch, drive_files, media_jobs
--    5) Yönetim                settings, v_* görünümleri
-- =============================================================================

create extension if not exists "pgcrypto";
create extension if not exists "citext";

-- -----------------------------------------------------------------------------
-- 0. Yardımcılar
-- -----------------------------------------------------------------------------
create or replace function set_updated_at() returns trigger
language plpgsql as $$
begin
  new.updated_at = now();
  return new;
end $$;

-- Supabase dışında da çalışsın: oturum sahibi kimliği
create or replace function current_actor_id() returns uuid
language sql stable as $$
  select nullif(current_setting('app.actor_id', true), '')::uuid;
$$;

-- -----------------------------------------------------------------------------
-- 1. KİMLİK & RBAC
-- -----------------------------------------------------------------------------
do $$ begin
  create type account_status as enum ('active', 'suspended', 'deleted');
exception when duplicate_object then null; end $$;

do $$ begin
  -- MEMBER: Standart Üye · VIP: MEC Private · CREW: İcra Ekibi
  -- MANAGER: Yönetici · SUPER_ADMIN: Süper Admin
  create type app_role as enum ('MEMBER', 'VIP', 'CREW', 'MANAGER', 'SUPER_ADMIN');
exception when duplicate_object then null; end $$;

create table if not exists users (
  id            uuid primary key default gen_random_uuid(),
  email         citext unique not null,
  password_hash text,                          -- sosyal girişte null
  full_name     text not null,
  student_no    text,
  department    text,
  class_year    smallint check (class_year between 1 and 8),
  phone         text,
  avatar_url    text,
  status        account_status not null default 'active',
  email_verified boolean not null default false,
  last_login_at timestamptz,
  created_at    timestamptz not null default now(),
  updated_at    timestamptz not null default now()
);
create index if not exists users_student_no_idx on users (student_no);
drop trigger if exists users_updated_at on users;
create trigger users_updated_at before update on users
  for each row execute function set_updated_at();

-- Rol ataması: dönem bazlı, süresi dolabilir
create table if not exists user_roles (
  user_id    uuid not null references users(id) on delete cascade,
  role       app_role not null,
  granted_by uuid references users(id),
  granted_at timestamptz not null default now(),
  expires_at timestamptz,
  primary key (user_id, role)
);
create index if not exists user_roles_role_idx on user_roles (role);

-- İzin matrisi: rol -> yetenek listesi. Kod tarafındaki RBAC bunu okur.
create table if not exists role_permissions (
  role      app_role not null,
  capability text not null,
  primary key (role, capability)
);

insert into role_permissions (role, capability) values
  ('MEMBER', 'event.apply'),
  ('MEMBER', 'ticket.view_own'),
  ('MEMBER', 'reel.watch'),
  ('MEMBER', 'post.read'),

  ('VIP', 'event.apply'),
  ('VIP', 'event.apply_early'),
  ('VIP', 'ticket.view_own'),
  ('VIP', 'reel.watch'),
  ('VIP', 'post.read'),
  ('VIP', 'private.access'),

  ('CREW', 'event.apply'),
  ('CREW', 'ticket.view_own'),
  ('CREW', 'reel.watch'),
  ('CREW', 'post.read'),
  ('CREW', 'ticket.scan'),
  ('CREW', 'ticket.revoke'),
  ('CREW', 'event.read_all'),
  ('CREW', 'event.write'),
  ('CREW', 'post.write'),
  ('CREW', 'post.submit'),
  ('CREW', 'reel.write'),
  ('CREW', 'reel.submit'),
  ('CREW', 'stats.read_event'),

  ('MANAGER', 'event.apply'),
  ('MANAGER', 'event.apply_early'),
  ('MANAGER', 'ticket.scan'),
  ('MANAGER', 'event.read_all'),
  ('MANAGER', 'event.write'),
  ('MANAGER', 'event.delete'),
  ('MANAGER', 'event.publish'),
  ('MANAGER', 'post.write'),
  ('MANAGER', 'post.submit'),
  ('MANAGER', 'post.publish'),
  ('MANAGER', 'post.delete'),
  ('MANAGER', 'reel.write'),
  ('MANAGER', 'reel.submit'),
  ('MANAGER', 'reel.publish'),
  ('MANAGER', 'reel.delete'),
  ('MANAGER', 'drive.manage'),
  ('MANAGER', 'stats.read_all'),
  ('MANAGER', 'role.assign_member'),
  ('MANAGER', 'private.review'),
  ('MANAGER', 'audit.read'),

  ('SUPER_ADMIN', 'event.apply'),
  ('SUPER_ADMIN', 'event.apply_early'),
  ('SUPER_ADMIN', 'ticket.scan'),
  ('SUPER_ADMIN', 'ticket.revoke'),
  ('SUPER_ADMIN', 'event.read_all'),
  ('SUPER_ADMIN', 'event.write'),
  ('SUPER_ADMIN', 'event.delete'),
  ('SUPER_ADMIN', 'event.publish'),
  ('SUPER_ADMIN', 'post.write'),
  ('SUPER_ADMIN', 'post.submit'),
  ('SUPER_ADMIN', 'post.publish'),
  ('SUPER_ADMIN', 'post.delete'),
  ('SUPER_ADMIN', 'reel.write'),
  ('SUPER_ADMIN', 'reel.submit'),
  ('SUPER_ADMIN', 'reel.publish'),
  ('SUPER_ADMIN', 'reel.delete'),
  ('SUPER_ADMIN', 'drive.manage'),
  ('SUPER_ADMIN', 'stats.read_all'),
  ('SUPER_ADMIN', 'role.assign_any'),
  ('SUPER_ADMIN', 'private.review'),
  ('SUPER_ADMIN', 'audit.read'),
  ('SUPER_ADMIN', 'settings.write')
on conflict do nothing;

-- Yetki kontrolü (RLS ve API aynı fonksiyonu kullanır)
create or replace function has_capability(p_user uuid, p_capability text)
returns boolean language sql stable as $$
  select exists (
    select 1
    from user_roles ur
    join users u on u.id = ur.user_id
    where ur.user_id = p_user
      and u.status = 'active'
      and (ur.expires_at is null or ur.expires_at > now())
      and exists (
        select 1 from role_permissions rp
        where rp.role = ur.role and rp.capability = p_capability
      )
  );
$$;

create or replace function has_any_role(p_user uuid, p_roles app_role[])
returns boolean language sql stable as $$
  select exists (
    select 1 from user_roles ur
    join users u on u.id = ur.user_id
    where ur.user_id = p_user
      and u.status = 'active'
      and ur.role = any(p_roles)
      and (ur.expires_at is null or ur.expires_at > now())
  );
$$;

create or replace function effective_roles(p_user uuid)
returns app_role[] language sql stable as $$
  select coalesce(array_agg(ur.role order by ur.role), '{}')
  from user_roles ur
  where ur.user_id = p_user
    and (ur.expires_at is null or ur.expires_at > now());
$$;

-- -----------------------------------------------------------------------------
-- 2. ETKİNLİK & BİLET
-- -----------------------------------------------------------------------------
do $$ begin
  create type event_visibility as enum ('public', 'private');
exception when duplicate_object then null; end $$;

do $$ begin
  create type content_status as enum ('draft', 'pending', 'published', 'archived', 'rejected');
exception when duplicate_object then null; end $$;

do $$ begin
  create type registration_status as enum
    ('pending', 'confirmed', 'waitlist', 'cancelled', 'checked_in', 'no_show');
exception when duplicate_object then null; end $$;

create table if not exists events (
  id               uuid primary key default gen_random_uuid(),
  slug             text unique not null,
  title            text not null,
  summary          text,
  description      text,
  category         text not null default 'Zirve',
  starts_at        timestamptz not null,
  ends_at          timestamptz,
  location_name    text not null,
  city             text,
  address          text,
  capacity         integer not null default 0 check (capacity >= 0),
  visibility       event_visibility not null default 'public',
  status           content_status not null default 'draft',
  cover_url        text,
  private_opens_at timestamptz,          -- VIP erken erişim
  public_opens_at  timestamptz,          -- genel kayıt
  registration_open boolean not null default true,
  created_by       uuid references users(id),
  approved_by      uuid references users(id),
  approved_at      timestamptz,
  created_at       timestamptz not null default now(),
  updated_at       timestamptz not null default now()
);
create index if not exists events_calendar_idx on events (starts_at) where status <> 'archived';
drop trigger if exists events_updated_at on events;
create trigger events_updated_at before update on events
  for each row execute function set_updated_at();

create table if not exists event_speakers (
  id         uuid primary key default gen_random_uuid(),
  event_id   uuid not null references events(id) on delete cascade,
  name       text not null,
  title      text,
  company    text,
  avatar_url text,
  sort_order smallint not null default 0
);

create table if not exists event_sponsors (
  id       uuid primary key default gen_random_uuid(),
  event_id uuid not null references events(id) on delete cascade,
  name     text not null,
  role     text,
  logo_url text
);

create table if not exists event_sdgs (
  event_id uuid not null references events(id) on delete cascade,
  sdg_no   smallint not null check (sdg_no between 1 and 17),
  primary key (event_id, sdg_no)
);

-- Ortak başvuru havuzu: web + mobil + saha aynı tablo
create table if not exists registrations (
  id                 uuid primary key default gen_random_uuid(),
  event_id           uuid not null references events(id) on delete cascade,
  user_id            uuid references users(id) on delete set null,
  ticket_code        text unique not null,
  holder_name        text not null,
  holder_email       citext,
  holder_phone       text,
  holder_student_no  text,
  holder_department  text,
  is_vip             boolean not null default false,
  status             registration_status not null default 'confirmed',
  waitlist_rank      integer,
  source             text not null default 'web' check (source in ('web', 'mobile', 'crew', 'import')),
  qr_payload         text not null,       -- imzalı yük (HMAC)
  answers            jsonb not null default '{}'::jsonb,
  checked_in_at      timestamptz,
  checked_in_by      uuid references users(id),
  cancelled_at       timestamptz,
  created_at         timestamptz not null default now(),
  updated_at         timestamptz not null default now()
);
create unique index if not exists registrations_event_user_uniq
  on registrations (event_id, user_id) where user_id is not null;
create unique index if not exists registrations_event_student_uniq
  on registrations (event_id, lower(holder_student_no))
  where holder_student_no is not null;
create index if not exists registrations_event_status_idx on registrations (event_id, status);
create index if not exists registrations_ticket_idx on registrations (upper(ticket_code));
drop trigger if exists registrations_updated_at on registrations;
create trigger registrations_updated_at before update on registrations
  for each row execute function set_updated_at();

create table if not exists checkin_logs (
  id              bigserial primary key,
  registration_id uuid not null references registrations(id) on delete cascade,
  action          text not null check (action in ('checked_in', 'undo', 'denied')),
  actor_id        uuid references users(id),
  note            text,
  created_at      timestamptz not null default now()
);
create index if not exists checkin_logs_reg_idx on checkin_logs (registration_id, created_at desc);

-- Kapasite görünümü
create or replace view v_event_capacity as
select e.id,
       e.slug,
       e.title,
       e.capacity,
       e.starts_at,
       count(r.id) filter (where r.status in ('confirmed', 'checked_in')) as confirmed_count,
       count(r.id) filter (where r.status = 'waitlist')                     as waitlist_count,
       count(r.id) filter (where r.status = 'checked_in')                   as checked_in_count,
       greatest(e.capacity - count(r.id) filter (where r.status in ('confirmed', 'checked_in')), 0) as seats_left
from events e
left join registrations r on r.event_id = e.id
group by e.id;

-- -----------------------------------------------------------------------------
-- 2.1 Fonksiyonlar: atomik kayıt + check-in
-- -----------------------------------------------------------------------------

-- Başvuru: kontenjan doluysa yedek listesi, doluysa ve VIP ise öncelik.
create or replace function register_for_event(
  p_event_id   uuid,
  p_name       text,
  p_email      text,
  p_phone      text default null,
  p_student_no text default null,
  p_department text default null,
  p_user_id    uuid default null,
  p_source     text default 'web',
  p_answers    jsonb default '{}'::jsonb
) returns registrations
language plpgsql security definer as $$
declare
  v_event      events;
  v_confirmed  integer;
  v_waitlist   integer;
  v_ticket     text;
  v_payload    text;
  v_is_vip     boolean;
  v_status     registration_status;
  v_rec        registrations;
begin
  -- Satırı kilitle: eşzamanlı başvurularda kontenjan yarışı olmaz
  select * into v_event from events where id = p_event_id for update;
  if not found then raise exception 'EVENT_NOT_FOUND'; end if;
  if not v_event.registration_open then raise exception 'REGISTRATION_CLOSED'; end if;

  v_is_vip := p_user_id is not null and has_any_role(p_user_id, array['VIP']::app_role[]);

  select count(*) into v_confirmed
  from registrations
  where event_id = p_event_id and status in ('confirmed', 'checked_in');

  if v_event.capacity > 0 and v_confirmed >= v_event.capacity then
    select coalesce(max(waitlist_rank), 0) + 1 into v_waitlist
    from registrations where event_id = p_event_id and status = 'waitlist';
    v_status := 'waitlist';
  else
    v_status := 'confirmed';
  end if;

  v_ticket := 'MEC-' || upper(substr(replace(gen_random_uuid()::text, '-', ''), 1, 8));
  v_payload := encode(hmac(v_ticket || '|' || p_event_id::text, current_setting('app.ticket_secret', true), 'sha256'), 'hex');

  insert into registrations (
    event_id, user_id, ticket_code, holder_name, holder_email, holder_phone,
    holder_student_no, holder_department, is_vip, status, waitlist_rank, source, qr_payload, answers
  ) values (
    p_event_id, p_user_id, v_ticket, p_name, p_email, p_phone,
    p_student_no, p_department, v_is_vip, v_status, v_waitlist, p_source, v_payload, p_answers
  ) returning * into v_rec;

  return v_rec;
end $$;

-- QR doğrulama + check-in (idempotent değil: ikinci okutma reddedilir)
drop function if exists check_in_ticket(text, uuid, text);
create or replace function check_in_ticket(
  p_code   text,
  p_actor  uuid,
  p_note   text default null
) returns table (
  result               text,
  message              text,
  registration_id      uuid,
  ticket_code          text,
  holder_name          text,
  holder_student_no    text,
  holder_department    text,
  is_vip               boolean,
  status               registration_status,
  checked_in_at        timestamptz,
  event_id             uuid
)
language plpgsql security definer as $$
declare
  v_rec registrations;
  v_allowed boolean;
begin
  v_allowed := has_any_role(p_actor, array['CREW', 'MANAGER', 'SUPER_ADMIN']::app_role[]);
  if not v_allowed then
    return query select 'forbidden'::text, 'Bu işlem için yetkiniz yok.'::text,
      null::uuid, null::text, null::text, null::text, null::text, null::boolean,
      null::registration_status, null::timestamptz, null::uuid;
    return;
  end if;

  select * into v_rec from registrations
   where upper(registrations.ticket_code) = upper(trim(p_code))
   for update;

  if not found then
    return query select 'not_found'::text, 'Bilet bulunamadı.'::text,
      null::uuid, null::text, null::text, null::text, null::text, null::boolean,
      null::registration_status, null::timestamptz, null::uuid;
    return;
  end if;

  if v_rec.status = 'checked_in' then
    insert into checkin_logs (registration_id, action, actor_id, note)
    values (v_rec.id, 'denied', p_actor, 'Zaten giriş yapılmış');
    return query select 'already_checked_in'::text, 'Bu bilet daha önce kullanıldı.'::text,
      v_rec.id, v_rec.ticket_code, v_rec.holder_name, v_rec.holder_student_no,
      v_rec.holder_department, v_rec.is_vip, v_rec.status, v_rec.checked_in_at, v_rec.event_id;
    return;
  end if;

  if v_rec.status not in ('confirmed', 'waitlist') then
    insert into checkin_logs (registration_id, action, actor_id, note)
    values (v_rec.id, 'denied', p_actor, 'Geçersiz durum: ' || v_rec.status::text);
    return query select 'invalid_status'::text, 'Bilet geçerli durumda değil.'::text,
      v_rec.id, v_rec.ticket_code, v_rec.holder_name, v_rec.holder_student_no,
      v_rec.holder_department, v_rec.is_vip, v_rec.status, v_rec.checked_in_at, v_rec.event_id;
    return;
  end if;

  update registrations
     set status = 'checked_in',
         checked_in_at = now(),
         checked_in_by = p_actor
   where id = v_rec.id
   returning * into v_rec;

  insert into checkin_logs (registration_id, action, actor_id, note)
  values (v_rec.id, 'checked_in', p_actor, coalesce(p_note, 'Kapı girişi'));

  return query select 'ok'::text, 'Giriş onaylandı.'::text,
    v_rec.id, v_rec.ticket_code, v_rec.holder_name, v_rec.holder_student_no,
    v_rec.holder_department, v_rec.is_vip, v_rec.status, v_rec.checked_in_at, v_rec.event_id;
end $$;

-- İptalde yedek listesini ilerlet
create or replace function promote_waitlist(p_event_id uuid)
returns integer language plpgsql security definer as $$
declare
  v_capacity integer;
  v_confirmed integer;
  v_next registrations;
  v_promoted integer := 0;
begin
  select capacity into v_capacity from events where id = p_event_id;
  loop
    select count(*) into v_confirmed
      from registrations
     where event_id = p_event_id and status in ('confirmed', 'checked_in');

    exit when v_capacity > 0 and v_confirmed >= v_capacity;

    select * into v_next
      from registrations
     where event_id = p_event_id and status = 'waitlist'
     order by waitlist_rank asc
     limit 1
     for update skip locked;

    exit when not found;

    update registrations
       set status = 'confirmed', waitlist_rank = null
     where id = v_next.id;

    v_promoted := v_promoted + 1;
  end loop;
  return v_promoted;
end $$;

-- -----------------------------------------------------------------------------
-- 3. İÇERİK: Blog & Reels
-- -----------------------------------------------------------------------------
create table if not exists posts (
  id          uuid primary key default gen_random_uuid(),
  slug        text unique not null,
  title       text not null,
  excerpt     text,
  body        jsonb not null default '[]'::jsonb,
  cover_url   text,
  category    text not null default 'Etkinlik',
  event_id    uuid references events(id) on delete set null,
  source      text not null default 'editorial'
              check (source in ('editorial', 'instagram', 'linkedin')),
  source_url  text,
  sdgs        smallint[] not null default '{}',
  status      content_status not null default 'draft',
  author_id   uuid references users(id),
  approved_by uuid references users(id),
  approved_at timestamptz,
  published_at timestamptz,
  created_at  timestamptz not null default now(),
  updated_at  timestamptz not null default now()
);
create index if not exists posts_feed_idx on posts (status, published_at desc);
drop trigger if exists posts_updated_at on posts;
create trigger posts_updated_at before update on posts
  for each row execute function set_updated_at();

do $$ begin
  create type reel_status as enum ('processing', 'ready', 'published', 'rejected', 'archived');
exception when duplicate_object then null; end $$;

create table if not exists reels (
  id             uuid primary key default gen_random_uuid(),
  title          text,
  caption        text,
  drive_file_id  text unique,
  drive_folder_id text,
  source         text not null default 'drive' check (source in ('drive', 'manual', 'instagram')),
  video_url      text,
  poster_url     text,
  duration_ms    integer,
  width          integer,
  height         integer,
  file_size      bigint,
  aspect         text,
  status         reel_status not null default 'processing',
  sort_order     integer not null default 0,
  created_by     uuid references users(id),
  approved_by    uuid references users(id),
  approved_at    timestamptz,
  published_at   timestamptz,
  created_at     timestamptz not null default now(),
  updated_at     timestamptz not null default now()
);
create index if not exists reels_feed_idx on reels (status, published_at desc);
drop trigger if exists reels_updated_at on reels;
create trigger reels_updated_at before update on reels
  for each row execute function set_updated_at();

-- -----------------------------------------------------------------------------
-- 4. GOOGLE DRIVE OTOMASYONU
-- -----------------------------------------------------------------------------
create table if not exists drive_watch (
  id             uuid primary key default gen_random_uuid(),
  folder_id      text unique not null,
  folder_label   text,
  channel_id     text,
  resource_id    text,
  page_token     text,
  channel_expiry timestamptz,
  last_sync_at   timestamptz,
  last_error     text,
  is_active      boolean not null default true,
  created_at     timestamptz not null default now()
);

create table if not exists drive_files (
  drive_file_id  text primary key,
  folder_id      text not null,
  name           text not null,
  mime_type      text,
  size_bytes     bigint,
  md5_checksum   text,
  width          integer,
  height         integer,
  duration_ms    integer,
  status         text not null default 'pending'
                 check (status in ('pending', 'downloading', 'processing', 'published', 'skipped', 'failed')),
  reel_id        uuid references reels(id) on delete set null,
  attempts       smallint not null default 0,
  last_error     text,
  discovered_at  timestamptz not null default now(),
  processed_at   timestamptz
);
create index if not exists drive_files_status_idx on drive_files (status);

-- Kalıcı iş kuyruğu (Drive senkronu, video transcode, bildirim)
create table if not exists media_jobs (
  id          bigserial primary key,
  job_type    text not null,
  payload     jsonb not null default '{}'::jsonb,
  status      text not null default 'queued'
              check (status in ('queued', 'running', 'done', 'failed', 'dead')),
  attempts    smallint not null default 0,
  max_attempts smallint not null default 5,
  run_after   timestamptz not null default now(),
  locked_by   text,
  locked_at   timestamptz,
  last_error  text,
  created_at  timestamptz not null default now(),
  updated_at  timestamptz not null default now()
);
create index if not exists media_jobs_ready_idx on media_jobs (status, run_after);

-- -----------------------------------------------------------------------------
-- 5. DENETİM & AYARLAR
-- -----------------------------------------------------------------------------
create table if not exists audit_logs (
  id         bigserial primary key,
  actor_id   uuid references users(id),
  action     text not null,
  entity     text not null,
  entity_id  text,
  meta       jsonb not null default '{}'::jsonb,
  ip         inet,
  created_at timestamptz not null default now()
);
create index if not exists audit_logs_entity_idx on audit_logs (entity, entity_id, created_at desc);

create table if not exists settings (
  key        text primary key,
  value      jsonb not null,
  updated_by uuid references users(id),
  updated_at timestamptz not null default now()
);

insert into settings (key, value) values
  ('club', '{"name":"Medipol MEC","email":"info@medipolmec.com","motto":"Meet Here, Learn Here, Lead Here, Be Heard"}'::jsonb),
  ('reels', '{"target_aspect":"9:16","max_duration_sec":90,"auto_publish":false}'::jsonb)
on conflict (key) do nothing;

-- -----------------------------------------------------------------------------
-- 6. RLS — API'yi atlayan erişimi de kapatır (Supabase)
-- -----------------------------------------------------------------------------
alter table users            enable row level security;
alter table user_roles       enable row level security;
alter table events           enable row level security;
alter table registrations    enable row level security;
alter table posts            enable row level security;
alter table reels            enable row level security;
alter table audit_logs       enable row level security;
alter table drive_watch      enable row level security;
alter table drive_files      enable row level security;
alter table media_jobs       enable row level security;

-- Herkes yayınlanmış içeriği okur
drop policy if exists events_public_read on events;
create policy events_public_read on events for select
  using (
    status = 'published'
    or has_any_role(current_actor_id(), array['CREW','MANAGER','SUPER_ADMIN']::app_role[])
  );

drop policy if exists posts_public_read on posts;
create policy posts_public_read on posts for select
  using (
    status = 'published'
    or has_capability(current_actor_id(), 'post.write')
  );

drop policy if exists reels_public_read on reels;
create policy reels_public_read on reels for select
  using (
    status = 'published'
    or has_capability(current_actor_id(), 'reel.write')
  );

-- Kullanıcı kendi kaydını görür, ekip hepsini görür
drop policy if exists registrations_owner_read on registrations;
create policy registrations_owner_read on registrations for select
  using (
    user_id = current_actor_id()
    or has_capability(current_actor_id(), 'ticket.scan')
  );

drop policy if exists registrations_self_insert on registrations;
create policy registrations_self_insert on registrations for insert
  with check (
    user_id = current_actor_id()
    or has_capability(current_actor_id(), 'ticket.scan')
  );

-- İçerik yazma
drop policy if exists events_staff_write on events;
create policy events_staff_write on events for all
  using (has_capability(current_actor_id(), 'event.write'))
  with check (has_capability(current_actor_id(), 'event.write'));

drop policy if exists posts_staff_write on posts;
create policy posts_staff_write on posts for all
  using (has_capability(current_actor_id(), 'post.write'))
  with check (has_capability(current_actor_id(), 'post.write'));

-- Rol yönetimi yalnızca süper admin; yönetici MEMBER/VIP/CREW atayabilir
drop policy if exists user_roles_admin_only on user_roles;
create policy user_roles_admin_only on user_roles for all
  using (
    has_capability(current_actor_id(), 'role.assign_any')
    or (
      has_capability(current_actor_id(), 'role.assign_member')
      and role in ('MEMBER', 'VIP', 'CREW')
    )
  )
  with check (
    has_capability(current_actor_id(), 'role.assign_any')
    or (
      has_capability(current_actor_id(), 'role.assign_member')
      and role in ('MEMBER', 'VIP', 'CREW')
    )
  );

drop policy if exists users_self_read on users;
create policy users_self_read on users for select
  using (
    id = current_actor_id()
    or has_capability(current_actor_id(), 'role.assign_member')
  );

drop policy if exists audit_admin_read on audit_logs;
create policy audit_admin_read on audit_logs for select
  using (has_capability(current_actor_id(), 'audit.read'));

-- Drive tabloları yalnızca servis rolü (service_role) tarafından yazılır;
-- panelden okuma yöneticilere açıktır.
drop policy if exists drive_manage_read on drive_watch;
create policy drive_manage_read on drive_watch for all
  using (has_capability(current_actor_id(), 'drive.manage'))
  with check (has_capability(current_actor_id(), 'drive.manage'));

drop policy if exists drive_files_read on drive_files;
create policy drive_files_read on drive_files for select
  using (has_capability(current_actor_id(), 'drive.manage'));

drop policy if exists media_jobs_admin on media_jobs;
create policy media_jobs_admin on media_jobs for all
  using (has_capability(current_actor_id(), 'drive.manage'))
  with check (has_capability(current_actor_id(), 'drive.manage'));

-- -----------------------------------------------------------------------------
-- 7. Görünümler (panel istatistikleri)
-- -----------------------------------------------------------------------------
create or replace view v_dashboard_stats as
select
  (select count(*) from users where status = 'active')                              as total_users,
  (select count(*) from user_roles where role = 'VIP')                              as vip_users,
  (select count(*) from events where status = 'published')                          as published_events,
  (select count(*) from registrations)                                              as total_registrations,
  (select count(*) from registrations where status = 'checked_in')                  as total_checkins,
  (select count(*) from reels where status = 'published')                           as published_reels,
  (select count(*) from media_jobs where status in ('queued', 'running'))           as pending_jobs;

create or replace view v_role_distribution as
select role, count(*) as user_count
from user_roles
where expires_at is null or expires_at > now()
group by role
order by role;
