-- When a business owner ticked "I agree to the Terms of Service and have read the Privacy notice" while setting up the business,
-- and which version of the Terms was on the site then (the "last updated" date shown on /terms).
-- Written only by our server. Shops set up before this existed have no record (null).
alter table public.businesses
  add column terms_accepted_at timestamptz,
  add column terms_version text check (terms_version is null or char_length(terms_version) <= 40);
