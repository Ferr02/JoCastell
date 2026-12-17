-- Per a una base de dades creada abans del rellotge (1 minut per jugador, +1 s per jugada).
-- 1. Executa això:
alter table public.games
  drop column if exists ready1,
  drop column if exists ready2,
  add column if not exists clock1 int not null default 60000,
  add column if not exists clock2 int not null default 60000,
  add column if not exists turn_started timestamptz not null default now(),
  add column if not exists timeout boolean not null default false;
-- 2. Després executa schema.sql des de "-- ===== CREAR I UNIR-SE =====" fins al final:
--    totes les funcions són "create or replace" i se substituixen per les noves.
