-- Run this in Supabase Dashboard > SQL Editor

create table habits (
  id bigint generated always as identity primary key,
  user_id uuid not null references auth.users(id),
  name text not null,
  rule_text text not null default '',
  threshold_value numeric,
  threshold_unit text,
  colour text not null default '#e74c3c',
  created_at timestamptz not null default now(),
  archived boolean not null default false,
  archived_at timestamptz,
  updated_at timestamptz not null default now()
);

create table entries (
  id bigint generated always as identity primary key,
  user_id uuid not null references auth.users(id),
  habit_id bigint not null references habits(id) on delete cascade,
  date date not null,
  value numeric,
  qualified boolean not null default false,
  comment text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (habit_id, date)
);

create index idx_entries_habit_date on entries(habit_id, date);
create index idx_habits_user on habits(user_id);
create index idx_entries_user on entries(user_id);

-- Row-level security: users can only access their own data
alter table habits enable row level security;
alter table entries enable row level security;

create policy "Users access own habits" on habits
  for all using (auth.uid() = user_id)
  with check (auth.uid() = user_id);

create policy "Users access own entries" on entries
  for all using (auth.uid() = user_id)
  with check (auth.uid() = user_id);
