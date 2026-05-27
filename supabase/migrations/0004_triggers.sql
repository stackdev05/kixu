-- Triggers wiring the helper functions from 0002_functions.sql onto tables.

-- game_plays insert -> bump games.play_count
create trigger game_plays_increment_play_count
after insert on public.game_plays
for each row
execute function public.increment_play_count();

-- games update -> stamp updated_at
create trigger games_set_updated_at
before update on public.games
for each row
execute function public.set_updated_at();

-- profiles update -> stamp updated_at
create trigger profiles_set_updated_at
before update on public.profiles
for each row
execute function public.set_updated_at();
