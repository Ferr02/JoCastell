-- Per a una base de dades creada abans dels torns: executa schema.sql només des de
-- "create or replace function public.make_move" fins al final, i després això:
alter table public.games drop column if exists ready1, drop column if exists ready2;
