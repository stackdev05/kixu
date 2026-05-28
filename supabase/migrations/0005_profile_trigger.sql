-- Auto-create a public.profiles row whenever a new auth.users row is inserted.
-- security definer so the trigger can write to public.profiles regardless of
-- the inserting role; search_path is pinned to defeat hijacking.

create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  insert into public.profiles (id, display_name, avatar_url)
  values (
    new.id,
    coalesce(split_part(new.email, '@', 1), 'Player'),
    null
  )
  on conflict (id) do nothing;
  return new;
end;
$$;

create trigger on_auth_user_created
after insert on auth.users
for each row
execute function public.handle_new_user();
