begin;

create table public.assistant_telegram_accounts (
  user_id uuid primary key references auth.users(id) on delete cascade,
  telegram_user_id text unique check (telegram_user_id ~ '^[1-9][0-9]{0,15}$'),
  pending_telegram_user_id text check (pending_telegram_user_id ~ '^[1-9][0-9]{0,15}$'),
  pending_account text check (char_length(pending_account) <= 64),
  challenge_hash text unique check (challenge_hash ~ '^[0-9a-f]{64}$'),
  expires_at timestamptz,
  timezone text not null default 'Asia/Jakarta' check (char_length(timezone) between 1 and 64),
  language text not null default 'id' check (language in ('id', 'en')),
  check (challenge_hash is null or (pending_telegram_user_id is null and expires_at is not null)),
  check (pending_telegram_user_id is null or (challenge_hash is null and expires_at is not null))
);

alter table public.assistant_telegram_accounts enable row level security;
revoke all on public.assistant_telegram_accounts from public, anon, authenticated;
grant select, insert, update, delete on public.assistant_telegram_accounts to service_role;

commit;
