create extension if not exists pgcrypto;

create table users (
  id uuid primary key default gen_random_uuid(),
  handle text unique not null,
  email text unique not null,
  pw_hash text not null,
  created_at timestamptz not null default now()
);

create table projects (
  id uuid primary key default gen_random_uuid(),
  owner_id uuid references users(id) on delete cascade,
  slug text unique not null,
  title text not null,
  body text not null,
  tags text[] not null default '{}',
  created_at timestamptz not null default now()
);

create table scans (
  id uuid primary key default gen_random_uuid(),
  cidr text not null,
  status text not null default 'queued',
  results jsonb,
  started_at timestamptz not null default now()
  );
