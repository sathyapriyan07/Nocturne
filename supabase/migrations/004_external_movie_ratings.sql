alter table movies
  add column if not exists imdb_rating numeric(3, 1)
    check (imdb_rating is null or imdb_rating between 0 and 10),
  add column if not exists rotten_tomatoes_rating numeric(5, 2)
    check (rotten_tomatoes_rating is null or rotten_tomatoes_rating between 0 and 100),
  add column if not exists letterboxd_rating numeric(2, 1)
    check (letterboxd_rating is null or letterboxd_rating between 0 and 5);
