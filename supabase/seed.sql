-- How to grant Admin access to your first user:
-- 1. Open your Supabase Dashboard -> Authentication -> Users -> Add User (email + password).
-- 2. Copy the created User UUID from the table.
-- 3. Run the following SQL in the Supabase SQL Editor (replacing the placeholder UUID):
--
-- insert into admins (user_id)
-- values ('00000000-0000-0000-0000-000000000000')
-- on conflict do nothing;

-- Optional starter TMDB genres so homepage rails can be toggled immediately:
insert into genres (id, name, sort_order, show_on_home) values
  (28, 'Action', 1, true),
  (12, 'Adventure', 2, false),
  (16, 'Animation', 3, true),
  (35, 'Comedy', 4, true),
  (80, 'Crime', 5, false),
  (99, 'Documentary', 6, false),
  (18, 'Drama', 7, true),
  (10751, 'Family', 8, false),
  (14, 'Fantasy', 9, false),
  (36, 'History', 10, false),
  (27, 'Horror', 11, false),
  (10402, 'Music', 12, false),
  (9648, 'Mystery', 13, false),
  (10749, 'Romance', 14, false),
  (878, 'Science Fiction', 15, true),
  (53, 'Thriller', 16, true),
  (10752, 'War', 17, false),
  (37, 'Western', 18, false)
on conflict (id) do nothing;
