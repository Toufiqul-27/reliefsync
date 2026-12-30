-- ReliefSync: initial database schema and fictional hackathon demo records.
-- Run in a dedicated ReliefSync project. Existing records are preserved.
begin;
create table if not exists public.organizations (
  id uuid primary key default gen_random_uuid(), name text not null,
  type text not null, transport_type text not null, created_at timestamptz default now()
);
create table if not exists public.villages (
  id uuid primary key default gen_random_uuid(), name text not null unique,
  latitude double precision not null, longitude double precision not null,
  road_status text not null check (road_status in ('open','blocked')),
  created_at timestamptz default now()
);
alter table public.organizations add column if not exists place text,
  add column if not exists latitude double precision,
  add column if not exists longitude double precision,
  add column if not exists is_demo boolean not null default false;
alter table public.villages add column if not exists is_demo boolean not null default false;
create table if not exists public.resources (
  id uuid primary key default gen_random_uuid(),
  organization_id uuid not null references public.organizations(id),
  resource_type text not null check (resource_type in ('Food','Water','Medicine','Transport')),
  quantity integer not null check (quantity >= 0),
  is_demo boolean not null default false, created_at timestamptz not null default now(),
  unique (organization_id, resource_type)
);
comment on column public.resources.quantity is 'Unallocated inventory; existing planned allocations are tracked separately.';
create table if not exists public.needs (
  id uuid primary key default gen_random_uuid(),
  village_id uuid not null references public.villages(id),
  resource_type text not null check (resource_type in ('Food','Water','Medicine','Transport')),
  required_quantity integer not null check (required_quantity > 0),
  priority text not null check (priority in ('Normal','High','Critical')),
  access text not null check (access in ('Road','Boat required','Limited road access')),
  is_demo boolean not null default false, created_at timestamptz not null default now(),
  unique (village_id, resource_type)
);
create table if not exists public.allocations (
  id uuid primary key default gen_random_uuid(), organization_id uuid not null,
  village_id uuid not null, resource_type text not null,
  quantity integer not null check (quantity > 0),
  status text not null default 'planned' check (status in ('planned','dispatched','delivered')),
  is_demo boolean not null default false, created_at timestamptz not null default now(),
  foreign key (organization_id, resource_type) references public.resources(organization_id, resource_type),
  foreign key (village_id, resource_type) references public.needs(village_id, resource_type),
  unique (organization_id, village_id, resource_type)
);
insert into public.organizations (id,name,type,transport_type,place,latitude,longitude,is_demo) values
 ('a0000000-0000-4000-8000-000000000001','Surma Relief Collective','NGO','Truck','Sunamganj',25.07,91.4,true),
 ('a0000000-0000-4000-8000-000000000002','Haor Boat Network','Volunteer','Boat','Tahirpur',25.09,91.18,true),
 ('a0000000-0000-4000-8000-000000000003','Kushiyara Health Team','NGO','Boat','Sylhet',24.91,91.86,true) on conflict (id) do nothing;
insert into public.villages (id,name,latitude,longitude,road_status,is_demo) values
 ('b0000000-0000-4000-8000-000000000001','Lakshmipur',25.12,91.34,'open',true),
 ('b0000000-0000-4000-8000-000000000002','Joypur',25.04,91.23,'blocked',true),
 ('b0000000-0000-4000-8000-000000000003','Islampur',25.08,91.55,'open',true),
 ('b0000000-0000-4000-8000-000000000004','Rajnagar',24.99,91.46,'blocked',true) on conflict (id) do nothing;
insert into public.resources (organization_id,resource_type,quantity,is_demo) values
 ('a0000000-0000-4000-8000-000000000001','Food',100,true),
 ('a0000000-0000-4000-8000-000000000001','Water',240,true),
 ('a0000000-0000-4000-8000-000000000002','Transport',12,true),
 ('a0000000-0000-4000-8000-000000000003','Medicine',65,true) on conflict (organization_id,resource_type) do nothing;
insert into public.needs (village_id,resource_type,required_quantity,priority,access,is_demo) values
 ('b0000000-0000-4000-8000-000000000001','Food',80,'Normal','Road',true),
 ('b0000000-0000-4000-8000-000000000002','Food',90,'Critical','Boat required',true),
 ('b0000000-0000-4000-8000-000000000003','Water',420,'High','Road',true),
 ('b0000000-0000-4000-8000-000000000004','Medicine',60,'Critical','Boat required',true) on conflict (village_id,resource_type) do nothing;
-- Deliberate uneven baseline for demonstrating duplicate and unmet-need detection.
insert into public.allocations (organization_id,village_id,resource_type,quantity,is_demo) values
 ('a0000000-0000-4000-8000-000000000001','b0000000-0000-4000-8000-000000000001','Food',110,true),
 ('a0000000-0000-4000-8000-000000000001','b0000000-0000-4000-8000-000000000002','Food',20,true),
 ('a0000000-0000-4000-8000-000000000001','b0000000-0000-4000-8000-000000000003','Water',220,true) on conflict (organization_id,village_id,resource_type) do nothing;
-- Anonymous judges may read demo rows, but cannot modify any rows.
grant usage on schema public to anon, authenticated;
do $$
declare t text;
begin
  foreach t in array array['organizations','villages','resources','needs','allocations'] loop
    execute format('alter table public.%I enable row level security',t);
    execute format('revoke all privileges on table public.%I from anon, authenticated',t);
    execute format('grant select on table public.%I to anon, authenticated',t);
    if not exists (select 1 from pg_policies where schemaname='public' and tablename=t and policyname='read_demo_only') then
      execute format('create policy read_demo_only on public.%I for select to anon, authenticated using (is_demo)',t);
    end if;
  end loop;
end $$;
commit;
