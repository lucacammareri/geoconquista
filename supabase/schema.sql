-- GeoConquista EN VIVO — pegar completo en Supabase > SQL Editor > Run
-- Las tablas son de solo lectura para el cliente (RLS); todo se escribe vía funciones RPC.

create extension if not exists pgcrypto;

drop table if exists public.sabotages cascade;
drop table if exists public.territories cascade;
drop table if exists public.players cascade;
drop table if exists public.rooms cascade;

create table public.rooms (
  code text primary key,
  status text not null default 'lobby' check (status in ('lobby','playing','finished')),
  host_id uuid,
  duration_sec int not null default 240,
  started_at timestamptz,
  ends_at timestamptz,
  event_key text,            -- eurozona | orografica | globalizacion
  event_until timestamptz,
  next_event_at timestamptz,
  created_at timestamptz not null default now()
);

create table public.players (
  id uuid primary key default gen_random_uuid(),
  room_code text not null references public.rooms(code) on delete cascade,
  name text not null,
  color text not null,
  energy int not null default 0,
  streak int not null default 0,
  correct_count int not null default 0,
  frozen_until timestamptz,
  scramble_until timestamptz,
  cards text[] not null default '{}',
  joined_at timestamptz not null default now()
);
create index players_room_idx on public.players(room_code);

create table public.territories (
  room_code text not null references public.rooms(code) on delete cascade,
  country_id text not null,
  owner_id uuid references public.players(id) on delete set null,
  weakened_until timestamptz,
  primary key (room_code, country_id)
);

create table public.sabotages (
  id bigint generated always as identity primary key,
  room_code text not null references public.rooms(code) on delete cascade,
  from_player uuid references public.players(id) on delete cascade,
  to_player uuid references public.players(id) on delete cascade,
  kind text not null,        -- offshoring | aduanas | demagogia | subduccion
  target_country text,
  created_at timestamptz not null default now()
);
create index sabotages_room_idx on public.sabotages(room_code);

-- RLS: solo lectura pública
alter table public.rooms enable row level security;
alter table public.players enable row level security;
alter table public.territories enable row level security;
alter table public.sabotages enable row level security;

create policy "read rooms" on public.rooms for select using (true);
create policy "read players" on public.players for select using (true);
create policy "read territories" on public.territories for select using (true);
create policy "read sabotages" on public.sabotages for select using (true);

-- Realtime
alter table public.rooms replica identity full;
alter table public.players replica identity full;
alter table public.territories replica identity full;
alter table public.sabotages replica identity full;

alter publication supabase_realtime add table public.rooms;
alter publication supabase_realtime add table public.players;
alter publication supabase_realtime add table public.territories;
alter publication supabase_realtime add table public.sabotages;

-- ============ Funciones ============

create or replace function public.server_time()
returns timestamptz language sql stable as $$ select now(); $$;

create or replace function public.create_room(p_name text, p_color text, p_duration int default 240)
returns json language plpgsql security definer set search_path = public as $$
declare
  v_code text;
  v_pid uuid;
  tries int := 0;
begin
  if length(trim(coalesce(p_name,''))) < 1 then raise exception 'name_required'; end if;
  delete from rooms where created_at < now() - interval '12 hours';
  loop
    v_code := 'GEO-' || (case when tries < 30
      then (10 + floor(random()*90))::int::text
      else (1000 + floor(random()*9000))::int::text end);
    exit when not exists (select 1 from rooms where code = v_code);
    tries := tries + 1;
  end loop;
  insert into rooms(code, duration_sec) values (v_code, greatest(60, least(coalesce(p_duration,240), 600)));
  insert into players(room_code, name, color) values (v_code, left(trim(p_name),16), p_color) returning id into v_pid;
  update rooms set host_id = v_pid where code = v_code;
  return json_build_object('code', v_code, 'player_id', v_pid);
end $$;

create or replace function public.join_room(p_code text, p_name text, p_color text)
returns json language plpgsql security definer set search_path = public as $$
declare
  v_code text := upper(trim(p_code));
  r rooms;
  v_pid uuid;
begin
  select * into r from rooms where code = v_code;
  if not found then raise exception 'room_not_found'; end if;
  if r.status = 'finished' then raise exception 'room_finished'; end if;
  if length(trim(coalesce(p_name,''))) < 1 then raise exception 'name_required'; end if;
  if (select count(*) from players where room_code = v_code) >= 40 then raise exception 'room_full'; end if;
  if exists (select 1 from players where room_code = v_code and color = p_color) then raise exception 'color_taken'; end if;
  insert into players(room_code, name, color) values (v_code, left(trim(p_name),16), p_color) returning id into v_pid;
  return json_build_object('code', v_code, 'player_id', v_pid);
end $$;

create or replace function public.start_room(p_code text, p_player uuid, p_countries text[])
returns void language plpgsql security definer set search_path = public as $$
declare r rooms;
begin
  select * into r from rooms where code = p_code for update;
  if not found then raise exception 'room_not_found'; end if;
  if r.host_id is distinct from p_player then raise exception 'not_host'; end if;
  if r.status <> 'lobby' then raise exception 'already_started'; end if;
  insert into territories(room_code, country_id)
    select p_code, unnest(p_countries) on conflict do nothing;
  update rooms set
    status = 'playing',
    started_at = now(),
    ends_at = now() + make_interval(secs => duration_sec),
    next_event_at = now() + make_interval(secs => 60 + floor(random()*31))
  where code = p_code;
end $$;

create or replace function public.answer_question(p_player uuid, p_correct boolean, p_difficulty int)
returns json language plpgsql security definer set search_path = public as $$
declare
  p players;
  r rooms;
  gain int;
  mult int := 1;
  new_streak int;
  v_card text := null;
  all_cards text[] := array['offshoring','aduanas','demagogia','subduccion'];
begin
  select * into p from players where id = p_player for update;
  if not found then raise exception 'player_not_found'; end if;
  select * into r from rooms where code = p.room_code;
  if r.status <> 'playing' or now() > r.ends_at then raise exception 'room_not_playing'; end if;

  if not p_correct then
    update players set streak = 0 where id = p_player;
    return json_build_object('gain', 0, 'streak', 0, 'card', null, 'multiplier', 1);
  end if;

  new_streak := p.streak + 1;
  if new_streak >= 3 then mult := 2; end if;  -- Revolución Tecnológica
  gain := (case p_difficulty when 1 then 10 when 2 then 15 else 25 end) * mult;

  if (p_difficulty >= 3 or new_streak % 3 = 0) and coalesce(array_length(p.cards, 1), 0) < 3 then
    v_card := all_cards[1 + floor(random()*4)::int];
  end if;

  update players set
    energy = energy + gain,
    streak = new_streak,
    correct_count = correct_count + 1,
    cards = case when v_card is null then cards else array_append(cards, v_card) end
  where id = p_player;

  return json_build_object('gain', gain, 'streak', new_streak, 'card', v_card, 'multiplier', mult);
end $$;

create or replace function public.conquer(p_player uuid, p_country text, p_cost int)
returns void language plpgsql security definer set search_path = public as $$
declare
  p players;
  r rooms;
  t territories;
begin
  select * into p from players where id = p_player for update;
  if not found then raise exception 'player_not_found'; end if;
  select * into r from rooms where code = p.room_code;
  if r.status <> 'playing' or now() > r.ends_at then raise exception 'room_not_playing'; end if;
  if p.frozen_until is not null and now() < p.frozen_until then raise exception 'frozen'; end if;
  select * into t from territories where room_code = p.room_code and country_id = p_country for update;
  if not found then raise exception 'country_not_found'; end if;
  if t.owner_id = p_player then raise exception 'already_yours'; end if;
  if p_cost < 5 or p.energy < p_cost then raise exception 'not_enough_energy'; end if;
  update players set energy = energy - p_cost where id = p_player;
  update territories set owner_id = p_player, weakened_until = null
    where room_code = p.room_code and country_id = p_country;
end $$;

create or replace function public.use_card(p_player uuid, p_kind text, p_target uuid, p_country text default null)
returns void language plpgsql security definer set search_path = public as $$
declare
  p players;
  r rooms;
  tp players;
  t territories;
  idx int;
  steal int;
begin
  select * into p from players where id = p_player for update;
  if not found then raise exception 'player_not_found'; end if;
  select * into r from rooms where code = p.room_code;
  if r.status <> 'playing' or now() > r.ends_at then raise exception 'room_not_playing'; end if;
  idx := array_position(p.cards, p_kind);
  if idx is null then raise exception 'no_card'; end if;

  if p_kind = 'subduccion' then
    select * into t from territories where room_code = p.room_code and country_id = p_country for update;
    if not found or t.owner_id is null or t.owner_id = p_player then raise exception 'bad_country'; end if;
    update territories set weakened_until = now() + interval '30 seconds'
      where room_code = p.room_code and country_id = p_country;
    p_target := t.owner_id;
  else
    select * into tp from players where id = p_target and room_code = p.room_code for update;
    if not found or tp.id = p_player then raise exception 'bad_target'; end if;
    if p_kind = 'offshoring' then
      steal := floor(tp.energy * 0.25)::int;
      update players set energy = energy - steal where id = p_target;
      update players set energy = energy + steal where id = p_player;
    elsif p_kind = 'aduanas' then
      update players set frozen_until = now() + interval '10 seconds' where id = p_target;
    elsif p_kind = 'demagogia' then
      update players set scramble_until = now() + interval '15 seconds' where id = p_target;
    else
      raise exception 'bad_card';
    end if;
  end if;

  update players set cards = p.cards[1:idx-1] || p.cards[idx+1:array_length(p.cards,1)] where id = p_player;
  insert into sabotages(room_code, from_player, to_player, kind, target_country)
    values (p.room_code, p_player, p_target, p_kind, p_country);
end $$;

-- Cualquier cliente la llama cuando cree que toca un evento o el fin; es idempotente.
create or replace function public.tick_room(p_code text)
returns void language plpgsql security definer set search_path = public as $$
declare
  r rooms;
  evs text[] := array['eurozona','orografica','globalizacion'];
begin
  select * into r from rooms where code = p_code for update;
  if not found or r.status <> 'playing' then return; end if;
  if now() >= r.ends_at then
    update rooms set status = 'finished' where code = p_code;
    return;
  end if;
  if r.next_event_at is not null and now() >= r.next_event_at then
    update rooms set
      event_key = evs[1 + floor(random()*3)::int],
      event_until = now() + interval '20 seconds',
      next_event_at = now() + make_interval(secs => 60 + floor(random()*31))
    where code = p_code;
  end if;
end $$;

-- Un jugador abandona la sala y libera su lugar
create or replace function public.leave_room(p_code text, p_player uuid)
returns void language plpgsql security definer set search_path = public as $$
declare
  r rooms;
begin
  select * into r from rooms where code = p_code;
  if not found then return; end if;
  delete from players where room_code = p_code and id = p_player;
  -- Si era el host y todavía hay jugadores, asignar host al primero por orden de ingreso
  if r.host_id = p_player then
    update rooms set host_id = (
      select id from players where room_code = p_code order by joined_at limit 1
    ) where code = p_code;
  end if;
end $$;

-- El host finaliza la partida (marca la sala como terminada)
create or replace function public.end_room(p_code text, p_player uuid)
returns void language plpgsql security definer set search_path = public as $$
declare
  r rooms;
begin
  select * into r from rooms where code = p_code;
  if not found then raise exception 'room_not_found'; end if;
  if r.host_id is distinct from p_player then raise exception 'not_host'; end if;
  update rooms set status = 'finished' where code = p_code;
end $$;

grant usage on schema public to anon, authenticated;
grant select on all tables in schema public to anon, authenticated;
grant execute on all functions in schema public to anon, authenticated;

-- ============ Perfiles de usuario (Supabase Auth) ============
create table if not exists public.profiles (
  id uuid references auth.users not null primary key,
  name text,
  email text,
  avatar_url text,
  wins int not null default 0,
  rank text not null default 'sin_rango',
  created_at timestamptz not null default now()
);

alter table public.profiles enable row level security;

create policy "profiles are viewable by everyone" on public.profiles for select using (true);
create policy "users can insert their own profile" on public.profiles for insert with check (auth.uid() = id);
create policy "users can update own profile" on public.profiles for update using (auth.uid() = id);

grant select on public.profiles to anon, authenticated;
grant insert on public.profiles to authenticated;
grant update on public.profiles to authenticated;

-- Función para registrar una victoria y calcular el rango
create or replace function public.record_win(p_user_id uuid)
returns void language plpgsql security definer set search_path = public as $$
declare
  v_wins int;
  v_rank text;
  v_user_name text;
  v_user_email text;
begin
  select raw_user_meta_data->>'name', raw_user_meta_data->>'email'
  into v_user_name, v_user_email
  from auth.users where id = p_user_id;

  insert into profiles (id, name, email, wins, rank)
  values (p_user_id, coalesce(v_user_name, 'Jugador'), v_user_email, 1, 'alumno')
  on conflict (id) do update set
    wins = profiles.wins + 1,
    name = coalesce(excluded.name, profiles.name),
    email = coalesce(excluded.email, profiles.email);

  select wins into v_wins from profiles where id = p_user_id;

  if v_wins >= 10 then
    v_rank := 'guardian_de_piso';
  elsif v_wins >= 5 then
    v_rank := 'auditor';
  elsif v_wins >= 1 then
    v_rank := 'alumno';
  else
    v_rank := 'sin_rango';
  end if;

  update profiles set rank = v_rank where id = p_user_id;
end $$;

grant execute on function public.record_win(uuid) to anon, authenticated;
