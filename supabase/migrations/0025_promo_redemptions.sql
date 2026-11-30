-- A promotion code (a longer free trial) can be used once per email address. This table remembers which addresses have used one.
-- Only our server (service role) reads or writes it: row level security is on and there is no policy for anyone else.
-- email is stored lower-case and normalised by the app (a Gmail address without dots and "+tag"). unique (email) is the rule.
create table public.promo_redemptions (
  id uuid primary key default gen_random_uuid(),
  email text not null check (email = lower(email) and char_length(email) between 3 and 254),
  code text not null check (char_length(code) between 2 and 40),
  business_id uuid references public.businesses(id) on delete set null,
  created_at timestamptz not null default now(),
  unique (email)
);
alter table public.promo_redemptions enable row level security;
revoke all on public.promo_redemptions from anon, authenticated;
