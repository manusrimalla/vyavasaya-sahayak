create type public.app_role as enum ('admin', 'rbk_staff', 'farmer');
create type public.soil_request_status as enum ('submitted', 'assigned', 'sample_collected', 'in_lab', 'report_ready');

-- profiles
create table public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  full_name text not null default '',
  mobile text not null default '',
  village text not null default '',
  mandal text not null default '',
  district text not null default '',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
grant select, update on public.profiles to authenticated;
grant all on public.profiles to service_role;
alter table public.profiles enable row level security;

-- roles
create table public.user_roles (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  role public.app_role not null,
  unique (user_id, role)
);
grant select, insert, delete on public.user_roles to authenticated;
grant all on public.user_roles to service_role;
alter table public.user_roles enable row level security;

create or replace function public.has_role(_user_id uuid, _role public.app_role)
returns boolean language sql stable security definer set search_path = public as $$
  select exists (select 1 from public.user_roles where user_id = _user_id and role = _role)
$$;
revoke execute on function public.has_role(uuid, public.app_role) from public, anon;
grant execute on function public.has_role(uuid, public.app_role) to authenticated, service_role;

-- centres and staff
create table public.rbk_centres (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  village text not null default '',
  mandal text not null default '',
  district text not null default '',
  phone text not null default '',
  created_at timestamptz not null default now()
);
grant select, insert, update, delete on public.rbk_centres to authenticated;
grant all on public.rbk_centres to service_role;
alter table public.rbk_centres enable row level security;

create table public.rbk_staff (
  user_id uuid primary key references public.profiles(id) on delete cascade,
  centre_id uuid not null references public.rbk_centres(id) on delete cascade,
  created_at timestamptz not null default now()
);
create index rbk_staff_centre_id_idx on public.rbk_staff (centre_id);
grant select, insert, update, delete on public.rbk_staff to authenticated;
grant all on public.rbk_staff to service_role;
alter table public.rbk_staff enable row level security;

create or replace function public.my_centre_id()
returns uuid language sql stable security definer set search_path = public as $$
  select centre_id from public.rbk_staff where user_id = auth.uid()
$$;
revoke execute on function public.my_centre_id() from public, anon;
grant execute on function public.my_centre_id() to authenticated, service_role;

-- soil requests
create sequence public.soil_request_seq;
grant usage, select on sequence public.soil_request_seq to authenticated, service_role;

create table public.soil_requests (
  id uuid primary key default gen_random_uuid(),
  request_code text not null unique default ('VS-' || to_char(now(), 'YYYY') || '-' || lpad(nextval('public.soil_request_seq')::text, 5, '0')),
  farmer_id uuid not null default auth.uid() references public.profiles(id) on delete cascade,
  centre_id uuid references public.rbk_centres(id) on delete set null,
  village text not null,
  mandal text not null default '',
  district text not null default '',
  survey_number text not null default '',
  land_area_acres numeric,
  current_crop text not null default '',
  soil_type text not null default '',
  irrigation text not null default '',
  notes text not null default '',
  existing_report_path text,
  status public.soil_request_status not null default 'submitted',
  staff_note text not null default '',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index soil_requests_farmer_idx on public.soil_requests (farmer_id, created_at desc);
create index soil_requests_centre_idx on public.soil_requests (centre_id, created_at desc);
grant select, insert, update, delete on public.soil_requests to authenticated;
grant all on public.soil_requests to service_role;
alter table public.soil_requests enable row level security;

create table public.soil_request_updates (
  id uuid primary key default gen_random_uuid(),
  request_id uuid not null references public.soil_requests(id) on delete cascade,
  status public.soil_request_status not null,
  note text not null default '',
  created_by uuid,
  created_at timestamptz not null default now()
);
create index soil_request_updates_request_idx on public.soil_request_updates (request_id, created_at);
create index soil_request_updates_created_idx on public.soil_request_updates (created_at desc);
grant select on public.soil_request_updates to authenticated;
grant all on public.soil_request_updates to service_role;
alter table public.soil_request_updates enable row level security;

create table public.soil_reports (
  id uuid primary key default gen_random_uuid(),
  request_id uuid not null unique references public.soil_requests(id) on delete cascade,
  ph numeric not null,
  nitrogen_kg_ha numeric not null,
  phosphorus_kg_ha numeric not null,
  potassium_kg_ha numeric not null,
  organic_carbon_pct numeric,
  ec_ds_m numeric,
  report_file_path text,
  remarks text not null default '',
  uploaded_by uuid default auth.uid(),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
grant select, insert, update on public.soil_reports to authenticated;
grant all on public.soil_reports to service_role;
alter table public.soil_reports enable row level security;

-- policies
create policy "Read own profile, centre farmers, or all as admin" on public.profiles for select to authenticated
using (
  id = (select auth.uid())
  or (select public.has_role((select auth.uid()), 'admin'))
  or id in (select farmer_id from public.soil_requests where centre_id = (select public.my_centre_id()))
);
create policy "Update own profile or any as admin" on public.profiles for update to authenticated
using (id = (select auth.uid()) or (select public.has_role((select auth.uid()), 'admin')))
with check (id = (select auth.uid()) or (select public.has_role((select auth.uid()), 'admin')));

create policy "Read own roles or all as admin" on public.user_roles for select to authenticated
using (user_id = (select auth.uid()) or (select public.has_role((select auth.uid()), 'admin')));
create policy "Admins add roles" on public.user_roles for insert to authenticated
with check ((select public.has_role((select auth.uid()), 'admin')));
create policy "Admins remove roles" on public.user_roles for delete to authenticated
using ((select public.has_role((select auth.uid()), 'admin')));

create policy "Signed-in users read centres" on public.rbk_centres for select to authenticated using (true);
create policy "Admins add centres" on public.rbk_centres for insert to authenticated
with check ((select public.has_role((select auth.uid()), 'admin')));
create policy "Admins edit centres" on public.rbk_centres for update to authenticated
using ((select public.has_role((select auth.uid()), 'admin')))
with check ((select public.has_role((select auth.uid()), 'admin')));
create policy "Admins remove centres" on public.rbk_centres for delete to authenticated
using ((select public.has_role((select auth.uid()), 'admin')));

create policy "Read own staff row or all as admin" on public.rbk_staff for select to authenticated
using (user_id = (select auth.uid()) or (select public.has_role((select auth.uid()), 'admin')));
create policy "Admins add staff" on public.rbk_staff for insert to authenticated
with check ((select public.has_role((select auth.uid()), 'admin')));
create policy "Admins edit staff" on public.rbk_staff for update to authenticated
using ((select public.has_role((select auth.uid()), 'admin')))
with check ((select public.has_role((select auth.uid()), 'admin')));
create policy "Admins remove staff" on public.rbk_staff for delete to authenticated
using ((select public.has_role((select auth.uid()), 'admin')));

create policy "Read own, centre or all requests" on public.soil_requests for select to authenticated
using (
  farmer_id = (select auth.uid())
  or centre_id = (select public.my_centre_id())
  or (select public.has_role((select auth.uid()), 'admin'))
);
create policy "Farmers create own requests" on public.soil_requests for insert to authenticated
with check (farmer_id = (select auth.uid()));
create policy "Centre staff and admins update requests" on public.soil_requests for update to authenticated
using (centre_id = (select public.my_centre_id()) or (select public.has_role((select auth.uid()), 'admin')))
with check (centre_id = (select public.my_centre_id()) or (select public.has_role((select auth.uid()), 'admin')));
create policy "Admins delete requests" on public.soil_requests for delete to authenticated
using ((select public.has_role((select auth.uid()), 'admin')));

create policy "Read updates of visible requests" on public.soil_request_updates for select to authenticated
using (request_id in (select id from public.soil_requests));

create policy "Read reports of visible requests" on public.soil_reports for select to authenticated
using (request_id in (select id from public.soil_requests));
create policy "Centre staff and admins add reports" on public.soil_reports for insert to authenticated
with check (
  (select public.has_role((select auth.uid()), 'admin'))
  or request_id in (select id from public.soil_requests where centre_id = (select public.my_centre_id()))
);
create policy "Centre staff and admins edit reports" on public.soil_reports for update to authenticated
using (
  (select public.has_role((select auth.uid()), 'admin'))
  or request_id in (select id from public.soil_requests where centre_id = (select public.my_centre_id()))
)
with check (
  (select public.has_role((select auth.uid()), 'admin'))
  or request_id in (select id from public.soil_requests where centre_id = (select public.my_centre_id()))
);

-- triggers
create or replace function public.soil_request_before_insert()
returns trigger language plpgsql set search_path = public as $$
begin
  new.status := case when new.centre_id is null then 'submitted' else 'assigned' end;
  new.staff_note := '';
  return new;
end $$;
create trigger soil_request_before_insert before insert on public.soil_requests
for each row execute function public.soil_request_before_insert();

create or replace function public.soil_request_before_update()
returns trigger language plpgsql set search_path = public as $$
begin
  new.farmer_id := old.farmer_id;
  new.request_code := old.request_code;
  new.updated_at := now();
  if old.centre_id is null and new.centre_id is not null and new.status = 'submitted' then
    new.status := 'assigned';
  end if;
  return new;
end $$;
create trigger soil_request_before_update before update on public.soil_requests
for each row execute function public.soil_request_before_update();

create or replace function public.log_soil_request_status()
returns trigger language plpgsql security definer set search_path = public as $$
begin
  if tg_op = 'INSERT' or new.status is distinct from old.status or new.staff_note is distinct from old.staff_note then
    insert into public.soil_request_updates (request_id, status, note, created_by)
    values (new.id, new.status, new.staff_note, auth.uid());
  end if;
  return new;
end $$;
revoke execute on function public.log_soil_request_status() from public, anon, authenticated;
create trigger log_soil_request_status after insert or update on public.soil_requests
for each row execute function public.log_soil_request_status();

create or replace function public.soil_report_after_insert()
returns trigger language plpgsql security definer set search_path = public as $$
begin
  update public.soil_requests set status = 'report_ready' where id = new.request_id and status <> 'report_ready';
  return new;
end $$;
revoke execute on function public.soil_report_after_insert() from public, anon, authenticated;
create trigger soil_report_after_insert after insert on public.soil_reports
for each row execute function public.soil_report_after_insert();

create or replace function public.handle_new_user()
returns trigger language plpgsql security definer set search_path = public as $$
begin
  insert into public.profiles (id, full_name, mobile, village, mandal, district)
  values (
    new.id,
    left(coalesce(new.raw_user_meta_data ->> 'full_name', ''), 100),
    left(coalesce(new.raw_user_meta_data ->> 'mobile', ''), 20),
    left(coalesce(new.raw_user_meta_data ->> 'village', ''), 100),
    left(coalesce(new.raw_user_meta_data ->> 'mandal', ''), 100),
    left(coalesce(new.raw_user_meta_data ->> 'district', ''), 100)
  );
  insert into public.user_roles (user_id, role) values (new.id, 'farmer');
  return new;
end $$;
revoke execute on function public.handle_new_user() from public, anon, authenticated;
create trigger on_auth_user_created after insert on auth.users
for each row execute function public.handle_new_user();

-- file access for the soil-reports bucket: first folder is the farmer's id
create policy "Soil files: read own, centre or all" on storage.objects for select to authenticated
using (
  bucket_id = 'soil-reports' and (
    (storage.foldername(name))[1] = (select auth.uid())::text
    or (select public.has_role((select auth.uid()), 'admin'))
    or (storage.foldername(name))[1] in (select farmer_id::text from public.soil_requests where centre_id = (select public.my_centre_id()))
  )
);
create policy "Soil files: add own, centre or all" on storage.objects for insert to authenticated
with check (
  bucket_id = 'soil-reports' and (
    (storage.foldername(name))[1] = (select auth.uid())::text
    or (select public.has_role((select auth.uid()), 'admin'))
    or (storage.foldername(name))[1] in (select farmer_id::text from public.soil_requests where centre_id = (select public.my_centre_id()))
  )
);

insert into public.rbk_centres (name, village, mandal, district) values
  ('RBK Kolakaluru', 'Kolakaluru', 'Tenali', 'Guntur'),
  ('RBK Vuyyuru', 'Vuyyuru', 'Vuyyuru', 'Krishna'),
  ('RBK Pentapadu', 'Pentapadu', 'Tadepalligudem', 'West Godavari'),
  ('RBK Dharmavaram', 'Dharmavaram', 'Dharmavaram', 'Anantapur'),
  ('RBK Nandyal', 'Nandyal', 'Nandyal', 'Kurnool');