-- Docket cloud schema. Run in the Supabase SQL editor.
-- Safe to re-run on an existing project: every statement is idempotent.

create table if not exists public.datarooms (
  id uuid primary key,
  owner_id uuid not null default auth.uid() references auth.users (id) on delete cascade,
  name text not null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.nodes (
  id uuid primary key,
  owner_id uuid not null default auth.uid() references auth.users (id) on delete cascade,
  dataroom_id uuid not null references public.datarooms (id) on delete cascade,
  parent_id uuid null references public.nodes (id) on delete cascade,
  type text not null check (type in ('folder', 'file')),
  name text not null,
  mime_type text null,
  size bigint null,
  blob_key text null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists nodes_dataroom_id_idx on public.nodes (dataroom_id);
create index if not exists nodes_parent_id_idx on public.nodes (parent_id);

-- A share is a capability token bound to one node. Holding the token grants
-- read access to that node and everything below it, and to nothing else.
create table if not exists public.shares (
  token text primary key,
  node_id uuid not null unique references public.nodes (id) on delete cascade,
  owner_id uuid not null default auth.uid() references auth.users (id) on delete cascade,
  created_at timestamptz not null default now()
);

alter table public.datarooms enable row level security;
alter table public.nodes enable row level security;
alter table public.shares enable row level security;

drop policy if exists "own datarooms" on public.datarooms;
create policy "own datarooms" on public.datarooms
  for all using (owner_id = auth.uid()) with check (owner_id = auth.uid());

drop policy if exists "own nodes" on public.nodes;
create policy "own nodes" on public.nodes
  for all using (owner_id = auth.uid()) with check (owner_id = auth.uid());

-- There is deliberately no anonymous select policy on shares: tokens must not
-- be enumerable. Visitors reach shared data only through the security definer
-- functions below.
drop policy if exists "own shares" on public.shares;
create policy "own shares" on public.shares
  for all using (owner_id = auth.uid()) with check (owner_id = auth.uid());

-- ---------------------------------------------------------------------------
-- Anonymous read path
-- ---------------------------------------------------------------------------

-- Is p_node_id inside the subtree the token was issued for? Walks parent_id
-- upward from the node and looks for the token on any ancestor.
create or replace function public.share_contains(p_token text, p_node_id uuid)
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  with recursive ancestors as (
    select id, parent_id from public.nodes where id = p_node_id
    union all
    select n.id, n.parent_id from public.nodes n join ancestors a on n.id = a.parent_id
  )
  select exists (
    select 1 from ancestors a join public.shares s on s.node_id = a.id where s.token = p_token
  );
$$;

-- Strips the columns a visitor has no business seeing off a node row.
create or replace function public.share_node_json(p_row jsonb)
returns jsonb
language sql
immutable
as $$
  select p_row - 'owner_id' - 'blob_key';
$$;

-- One screen in one round trip: the shared root, the node being viewed, the
-- breadcrumb path (truncated at the root, so ancestors above the share never
-- leak) and the node's direct children. Returns null for an unknown token or a
-- node outside its subtree, which the client renders as a dead link.
create or replace function public.share_view(p_token text, p_node_id uuid default null)
returns jsonb
language plpgsql
stable
security definer
set search_path = public
as $$
declare
  v_root public.nodes%rowtype;
  v_node public.nodes%rowtype;
  v_path jsonb;
  v_children jsonb;
begin
  select n.* into v_root
    from public.shares s
    join public.nodes n on n.id = s.node_id
   where s.token = p_token;

  if not found then
    return null;
  end if;

  if p_node_id is null then
    v_node := v_root;
  else
    if not public.share_contains(p_token, p_node_id) then
      return null;
    end if;
    select n.* into v_node from public.nodes n where n.id = p_node_id;
    if not found then
      return null;
    end if;
  end if;

  with recursive up as (
    select n.*, 0 as depth from public.nodes n where n.id = v_node.id
    union all
    select n.*, up.depth + 1 from public.nodes n
      join up on n.id = up.parent_id
     where up.id <> v_root.id
  )
  select coalesce(
           jsonb_agg(public.share_node_json(to_jsonb(t) - 'depth') order by t.depth desc),
           '[]'::jsonb
         )
    into v_path
    from up t;

  select coalesce(jsonb_agg(public.share_node_json(to_jsonb(c))), '[]'::jsonb)
    into v_children
    from public.nodes c
   where c.parent_id = v_node.id;

  return jsonb_build_object(
    'root', public.share_node_json(to_jsonb(v_root)),
    'node', public.share_node_json(to_jsonb(v_node)),
    'path', v_path,
    'children', v_children
  );
end;
$$;

-- Storage path of a shared file, so the visitor can download the blob. Null
-- when the token does not cover the node.
create or replace function public.share_file(p_token text, p_node_id uuid)
returns text
language sql
stable
security definer
set search_path = public
as $$
  select n.owner_id::text || '/' || n.blob_key
    from public.nodes n
   where n.id = p_node_id
     and n.type = 'file'
     and n.blob_key is not null
     and public.share_contains(p_token, p_node_id);
$$;

-- Backs the storage policy below: does this blob belong to a node that sits
-- inside some active share?
create or replace function public.node_is_shared(p_owner uuid, p_blob_key text)
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  with recursive ancestors as (
    select n.id, n.parent_id from public.nodes n
     where n.owner_id = p_owner and n.blob_key = p_blob_key
    union all
    select n.id, n.parent_id from public.nodes n join ancestors a on n.id = a.parent_id
  )
  select exists (select 1 from ancestors a join public.shares s on s.node_id = a.id);
$$;

grant execute on function public.share_contains(text, uuid) to anon, authenticated;
grant execute on function public.share_view(text, uuid) to anon, authenticated;
grant execute on function public.share_file(text, uuid) to anon, authenticated;
grant execute on function public.node_is_shared(uuid, text) to anon, authenticated;

-- ---------------------------------------------------------------------------
-- Storage
-- ---------------------------------------------------------------------------

insert into storage.buckets (id, name, public)
values ('pdfs', 'pdfs', false)
on conflict (id) do nothing;

drop policy if exists "own pdf objects" on storage.objects;
create policy "own pdf objects" on storage.objects
  for all using (
    bucket_id = 'pdfs' and (storage.foldername(name))[1] = auth.uid()::text
  )
  with check (
    bucket_id = 'pdfs' and (storage.foldername(name))[1] = auth.uid()::text
  );

-- Objects live at "<owner uuid>/<blob uuid>". This grants read on any object
-- inside an active share rather than inside the specific share whose token was
-- presented, because the storage client cannot carry the token. A visitor only
-- learns the path from a valid share_view response, so the reachable set is the
-- same in practice.
drop policy if exists "shared pdf objects" on storage.objects;
create policy "shared pdf objects" on storage.objects
  for select using (
    bucket_id = 'pdfs'
    and name ~ '^[0-9a-fA-F-]{36}/.+$'
    and public.node_is_shared(split_part(name, '/', 1)::uuid, split_part(name, '/', 2))
  );
