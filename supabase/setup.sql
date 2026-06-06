-- Run this in Supabase Dashboard > SQL Editor

create table habits (
  id bigint generated always as identity primary key,
  device_id text not null,
  name text not null,
  rule_text text not null default '',
  threshold_value numeric,
  threshold_unit text,
  colour text not null default '#e74c3c',
  created_at timestamptz not null default now(),
  archived boolean not null default false,
  updated_at timestamptz not null default now()
);

create table entries (
  id bigint generated always as identity primary key,
  device_id text not null,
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
create index idx_habits_device on habits(device_id);
create index idx_entries_device on entries(device_id);

-- Row-level security: allow all for now (anon key), we'll lock it down with auth later
alter table habits enable row level security;
alter table entries enable row level security;

create policy "Allow all access to habits" on habits for all using (true) with check (true);
create policy "Allow all access to entries" on entries for all using (true) with check (true);
