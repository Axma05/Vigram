-- Выполните один раз: Supabase -> SQL Editor -> вставить всё -> Run
create table public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  username text not null unique check (username ~ '^[a-z0-9_]{3,20}$'),
  name text not null check (char_length(name) between 1 and 50)
);

create table public.messages (
  id bigint generated always as identity primary key,
  sender uuid not null default auth.uid() references public.profiles(id) on delete cascade,
  recipient uuid not null references public.profiles(id) on delete cascade,
  body text not null check (char_length(body) between 1 and 4000),
  reply_to bigint references public.messages(id) on delete set null,
  created_at timestamptz not null default now(),
  edited_at timestamptz,
  read_at timestamptz
);
create index on public.messages (sender, created_at desc);
create index on public.messages (recipient, created_at desc);

-- профиль создаётся сам при регистрации
create function public.new_user() returns trigger language plpgsql security definer set search_path = '' as $$
begin
  insert into public.profiles (id, username, name)
  values (new.id, lower(new.raw_user_meta_data->>'username'), new.raw_user_meta_data->>'name');
  return new;
end $$;
create trigger on_signup after insert on auth.users for each row execute function public.new_user();

create function public.mark_edited() returns trigger language plpgsql as $$
begin
  if new.body is distinct from old.body then new.edited_at = now(); end if;
  return new;
end $$;
create trigger on_edit before update on public.messages for each row execute function public.mark_edited();

-- отметка "прочитано": только для сообщений, присланных мне
create function public.mark_read(peer uuid) returns void language sql security definer set search_path = '' as $$
  update public.messages set read_at = now()
  where recipient = auth.uid() and sender = peer and read_at is null;
$$;

-- защита: каждый видит только свою переписку
alter table public.profiles enable row level security;
alter table public.messages enable row level security;

create policy "profiles read" on public.profiles for select to authenticated using (true);
create policy "messages read" on public.messages for select to authenticated using (auth.uid() in (sender, recipient));
create policy "messages send" on public.messages for insert to authenticated with check (sender = auth.uid());
create policy "messages edit own" on public.messages for update to authenticated using (sender = auth.uid()) with check (sender = auth.uid());
create policy "messages delete own" on public.messages for delete to authenticated using (sender = auth.uid());

revoke all on public.profiles, public.messages from anon, authenticated;
grant select on public.profiles to authenticated;
grant select, delete on public.messages to authenticated;
grant insert (recipient, body, reply_to) on public.messages to authenticated;
grant update (body) on public.messages to authenticated;
revoke execute on function public.mark_read(uuid) from public, anon;
grant execute on function public.mark_read(uuid) to authenticated;

alter publication supabase_realtime add table public.messages;
