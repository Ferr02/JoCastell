-- Tropes: connexió. Executa-ho sencer en Supabase > SQL Editor (projecte nou).

-- ===== TAULES =====
create table public.profiles (
  id uuid primary key references auth.users on delete cascade,
  username text not null,
  wins int not null default 0
);

create table public.games (
  id uuid primary key default gen_random_uuid(),
  player1 uuid not null references public.profiles,   -- blau (1)
  player2 uuid references public.profiles,            -- roig (2)
  status text not null default 'waiting' check (status in ('waiting','playing','finished')),
  winner uuid references public.profiles,
  seq int not null default 0,                          -- número de l'última jugada
  ready1 timestamptz not null default now(),           -- quan pot tornar a llançar cadascú
  ready2 timestamptz not null default now(),
  created_at timestamptz not null default now()
);
-- cada usuari només pot tindre una partida esperant
create unique index one_waiting_game on public.games (player1) where status = 'waiting';

-- el tauler: una fila per casella, idx = fila * 9 + columna
create table public.cells (
  game_id uuid not null references public.games on delete cascade,
  idx smallint not null check (idx between 0 and 80),
  owner smallint not null default 0 check (owner in (0,1,2)),  -- 0 = buida
  primary key (game_id, idx)
);

-- ===== PERMISOS: els clients només lligen =====
alter table public.profiles enable row level security;
alter table public.games enable row level security;
alter table public.cells enable row level security;
create policy "lectura" on public.profiles for select to authenticated using (true);
create policy "lectura" on public.games for select to authenticated using (true);
create policy "lectura" on public.cells for select to authenticated using (true);
revoke all on public.profiles, public.games, public.cells from anon, authenticated;
grant select on public.profiles, public.games, public.cells to authenticated;

-- ===== PERFIL AUTOMÀTIC EN REGISTRAR-SE =====
create function public.handle_new_user() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  insert into public.profiles (id, username)
  values (new.id, coalesce(nullif(new.raw_user_meta_data->>'username', ''), split_part(new.email, '@', 1)));
  return new;
end $$;
create trigger on_auth_user_created after insert on auth.users
  for each row execute function public.handle_new_user();

-- ===== CREAR I UNIR-SE =====
create function public.create_game() returns uuid
language plpgsql security definer set search_path = '' as $$
declare v_id uuid;
begin
  if auth.uid() is null then raise exception 'no autenticat'; end if;
  insert into public.games (player1) values (auth.uid()) returning id into v_id;
  insert into public.cells (game_id, idx) select v_id, g from generate_series(0, 80) g;
  perform realtime.send(jsonb_build_object('game', v_id), 'changed', 'lobby', false);
  return v_id;
end $$;

create function public.join_game(p_game uuid) returns void
language plpgsql security definer set search_path = '' as $$
begin
  if auth.uid() is null then raise exception 'no autenticat'; end if;
  update public.games set player2 = auth.uid(), status = 'playing'
   where id = p_game and status = 'waiting' and player1 <> auth.uid();
  if not found then raise exception 'partida no disponible'; end if;
  perform realtime.send(jsonb_build_object('game', p_game), 'start', 'game:' || p_game, false);
  perform realtime.send(jsonb_build_object('game', p_game), 'changed', 'lobby', false);
end $$;

-- ===== REGLES =====
-- Hi ha cadena (sense diagonals) de la fila de baix a la de dalt?  b[idx + 1]
create function public.connected(b smallint[], p int) returns boolean
language plpgsql immutable set search_path = '' as $$
declare
  seen boolean[] := array_fill(false, array[81]);
  pending int[] := '{}';
  k int; n int;
begin
  for k in 72..80 loop
    if b[k + 1] = p then seen[k + 1] := true; pending := pending || k; end if;
  end loop;
  while cardinality(pending) > 0 loop
    k := pending[1];
    pending := pending[2:];
    if k < 9 then return true; end if;
    foreach n in array array[k - 9, k + 9,
                             case when k % 9 > 0 then k - 1 end,
                             case when k % 9 < 8 then k + 1 end] loop
      if n between 0 and 80 and not seen[n + 1] and b[n + 1] = p then
        seen[n + 1] := true;
        pending := pending || n;
      end if;
    end loop;
  end loop;
  return false;
end $$;

-- p_entry: 0-8 des de dalt, 9-17 des de baix, 18-26 des de l'esquerra, 27-35 des de la dreta
create function public.make_move(p_game uuid, p_entry int) returns jsonb
language plpgsql security definer set search_path = '' as $$
declare
  g public.games;
  me int; winner_n int;
  b smallint[]; old smallint[];
  i int; k int; step int; n int; j int;
  changes jsonb; msg jsonb;
begin
  -- "for update": si arriben dos jugades alhora, la segona espera la primera
  select * into g from public.games where id = p_game for update;
  if g.status is distinct from 'playing' then raise exception 'la partida no està en joc'; end if;
  me := case auth.uid() when g.player1 then 1 when g.player2 then 2 end;
  if me is null then raise exception 'no eres jugador'; end if;
  if clock_timestamp() < (case me when 1 then g.ready1 else g.ready2 end) then
    raise exception 'encara estàs recarregant';
  end if;
  if p_entry is null or p_entry not between 0 and 35 then raise exception 'entrada no vàlida'; end if;

  select array_agg(owner order by idx) into b from public.cells where game_id = p_game;
  old := b;

  i := p_entry % 9;
  case p_entry / 9
    when 0 then k := i;          step := 9;
    when 1 then k := 72 + i;     step := -9;
    when 2 then k := i * 9;      step := 1;
    else        k := i * 9 + 8;  step := -1;
  end case;

  if b[k + 1] = 0 then
    -- llisca fins al final o fins a una altra tropa
    n := 1;
    while n < 9 and b[k + step + 1] = 0 loop k := k + step; n := n + 1; end loop;
  else
    -- espenta el bloc una casella, si hi ha algun forat
    n := 1;
    while n < 9 and b[k + n * step + 1] <> 0 loop n := n + 1; end loop;
    if n = 9 then raise exception 'línia plena'; end if;
    for j in reverse n..1 loop b[k + j * step + 1] := b[k + (j - 1) * step + 1]; end loop;
  end if;
  b[k + 1] := me;

  -- només s'escriuen les caselles que han canviat
  with changed as (
    update public.cells set owner = b[idx + 1]
     where game_id = p_game and b[idx + 1] <> old[idx + 1]
    returning idx, owner
  )
  select jsonb_agg(jsonb_build_array(idx, owner)) into changes from changed;

  winner_n := case when public.connected(b, me) then me
                   when public.connected(b, 3 - me) then 3 - me end;

  update public.games set
    seq = g.seq + 1,
    ready1 = case when me = 1 then clock_timestamp() + interval '1.5 seconds' else ready1 end,
    ready2 = case when me = 2 then clock_timestamp() + interval '1.5 seconds' else ready2 end,
    status = case when winner_n is not null or 0 <> all(b) then 'finished' else status end,
    winner = case winner_n when 1 then g.player1 when 2 then g.player2 end
  where id = p_game
  returning * into g;

  if g.winner is not null then
    update public.profiles set wins = wins + 1 where id = g.winner;
  end if;

  msg := jsonb_build_object('seq', g.seq, 'cells', changes, 'status', g.status, 'winner', g.winner);
  perform realtime.send(msg, 'move', 'game:' || p_game, false);
  return msg;
end $$;

-- només els usuaris registrats poden cridar les funcions
revoke execute on all functions in schema public from public, anon;
grant execute on function public.create_game(), public.join_game(uuid), public.make_move(uuid, int) to authenticated;
