-- Nesvir — esquema mínimo (sección 5 de CLAUDE.md)
-- Correr en el SQL Editor de Supabase (Project → SQL Editor → New query).
-- Seguro para re-ejecutar: borra las tablas si ya existen antes de crearlas.

create extension if not exists pgcrypto;

drop table if exists attachments cascade;
drop table if exists step_edges cascade;
drop table if exists steps cascade;
drop table if exists processes cascade;
drop table if exists users cascade;
drop table if exists organizations cascade;

create table organizations (
  id uuid primary key default gen_random_uuid(),
  name text not null
);

create table users (
  id uuid primary key default gen_random_uuid(),
  org_id uuid not null references organizations (id) on delete cascade,
  name text not null,
  email text not null unique
);

create table processes (
  id uuid primary key default gen_random_uuid(),
  org_id uuid not null references organizations (id) on delete cascade,
  name text not null,
  description text not null default '',
  objective text not null default '',
  owner text not null default '',
  observations text not null default '',
  position integer not null default 0
);

create table steps (
  id uuid primary key default gen_random_uuid(),
  process_id uuid not null references processes (id) on delete cascade,
  kind text not null default 'action' check (
    kind in (
      'action', 'owner', 'condition', 'goto', 'tag',
      'note', 'delay', 'notification', 'attachment', 'end'
    )
  ),
  text text not null,
  is_done boolean not null default false,
  config jsonb not null default '{}'::jsonb
);

create table step_edges (
  id uuid primary key default gen_random_uuid(),
  process_id uuid not null references processes (id) on delete cascade,
  source_step_id uuid not null references steps (id) on delete cascade,
  target_step_id uuid not null references steps (id) on delete cascade,
  label text not null default ''
);

create table attachments (
  id uuid primary key default gen_random_uuid(),
  process_id uuid not null references processes (id) on delete cascade,
  type text not null check (type in ('file', 'link', 'video', 'template')),
  url text not null,
  name text not null
);

-- PoC de un solo tenant: sin roles ni multi-tenant real todavía (fuera de
-- alcance según CLAUDE.md), así que se habilita RLS con una política
-- abierta para que el publishable key pueda leer y escribir directamente.
alter table organizations enable row level security;
alter table users enable row level security;
alter table processes enable row level security;
alter table steps enable row level security;
alter table step_edges enable row level security;
alter table attachments enable row level security;

create policy "poc allow all" on organizations for all using (true) with check (true);
create policy "poc allow all" on users for all using (true) with check (true);
create policy "poc allow all" on processes for all using (true) with check (true);
create policy "poc allow all" on steps for all using (true) with check (true);
create policy "poc allow all" on step_edges for all using (true) with check (true);
create policy "poc allow all" on attachments for all using (true) with check (true);

-- RLS solo controla filas; el rol también necesita el permiso base sobre la
-- tabla, o Postgres rechaza con "permission denied" antes de evaluar RLS.
grant usage on schema public to anon, authenticated;
grant select, insert, update, delete on organizations to anon, authenticated;
grant select, insert, update, delete on users to anon, authenticated;
grant select, insert, update, delete on processes to anon, authenticated;
grant select, insert, update, delete on steps to anon, authenticated;
grant select, insert, update, delete on step_edges to anon, authenticated;
grant select, insert, update, delete on attachments to anon, authenticated;

-- Organización única hardcodeada (sección 5: "podés hardcodear 1 organización para el PoC").
insert into organizations (id, name)
values ('00000000-0000-0000-0000-000000000001', 'Mi Empresa');
