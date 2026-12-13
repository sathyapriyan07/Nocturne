alter table movies
  add column if not exists production_companies jsonb not null default '[]'::jsonb;
