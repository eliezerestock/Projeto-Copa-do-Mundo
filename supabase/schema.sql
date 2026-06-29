create extension if not exists "pgcrypto";

create table if not exists public.world_cups (
  id uuid primary key default gen_random_uuid(),
  year integer not null unique,
  host_country text not null,
  created_at timestamptz not null default now()
);

create table if not exists public.players (
  id uuid primary key default gen_random_uuid(),
  name text not null unique,
  image_url text not null,
  world_cup_id uuid not null references public.world_cups(id) on delete cascade,
  votes_count integer not null default 0 check (votes_count >= 0),
  created_at timestamptz not null default now()
);

create table if not exists public.votes (
  id uuid primary key default gen_random_uuid(),
  player_id uuid not null references public.players(id) on delete cascade,
  world_cup_id uuid not null references public.world_cups(id) on delete cascade,
  session_id text not null,
  created_at timestamptz not null default now(),
  unique (session_id, world_cup_id)
);

create index if not exists idx_players_world_cup_id on public.players(world_cup_id);
create index if not exists idx_players_ranking on public.players(votes_count desc, world_cup_id);
create index if not exists idx_votes_player_id on public.votes(player_id);
create index if not exists idx_votes_session_id on public.votes(session_id);

create or replace view public.historical_ranking as
select
  p.id,
  p.name,
  p.image_url,
  p.world_cup_id,
  p.votes_count,
  wc.year,
  wc.host_country
from public.players p
join public.world_cups wc on wc.id = p.world_cup_id
where p.votes_count > 0
order by p.votes_count desc, wc.year desc;

create or replace function public.cast_vote(
  p_player_id uuid,
  p_session_id text
)
returns public.players
language plpgsql
security definer
set search_path = public
as $$
declare
  v_world_cup_id uuid;
  v_player public.players;
begin
  if p_session_id is null or length(trim(p_session_id)) < 8 then
    raise exception 'invalid session id';
  end if;

  select world_cup_id
    into v_world_cup_id
  from public.players
  where id = p_player_id;

  if v_world_cup_id is null then
    raise exception 'player not found';
  end if;

  begin
    insert into public.votes (player_id, world_cup_id, session_id)
    values (p_player_id, v_world_cup_id, p_session_id);
  exception
    when unique_violation then
      raise exception 'already voted';
  end;

  update public.players
    set votes_count = votes_count + 1
  where id = p_player_id
  returning * into v_player;

  return v_player;
end;
$$;

alter table public.world_cups enable row level security;
alter table public.players enable row level security;
alter table public.votes enable row level security;

drop policy if exists "World cups are public" on public.world_cups;
create policy "World cups are public"
on public.world_cups for select
to anon, authenticated
using (true);

drop policy if exists "Players are public" on public.players;
create policy "Players are public"
on public.players for select
to anon, authenticated
using (true);

drop policy if exists "Votes are service-only readable" on public.votes;
create policy "Votes are service-only readable"
on public.votes for select
to service_role
using (true);

grant usage on schema public to anon, authenticated;
grant select on public.world_cups to anon, authenticated;
grant select on public.players to anon, authenticated;
grant select on public.historical_ranking to anon, authenticated;
grant execute on function public.cast_vote(uuid, text) to service_role;
