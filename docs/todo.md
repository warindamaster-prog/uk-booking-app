# To do (not started)

Notes written 21 Nov 2026. Nothing here has been done yet unless it says so.

## Keep the system running reliably

- [x] **Reliable scheduler (done 23 Nov 2026: cron-job.org calls `/api/cron/reminders` every 10 minutes with the secret in an Authorization header; test run returned 200; CRON_SECRET was rotated that day). Still to check: the `/api/health` job every 3 days, and the job history after a few days.** Original note: reliable scheduler. GitHub's scheduled run fired only about every 3 to 8 hours (6 runs in 2 days), not every 15 minutes. Trial emails and reminders can arrive hours late. Plan: cron-job.org calls `/api/cron/reminders` every 5 minutes with the `CRON_SECRET` header (the owner types the secret into cron-job.org, never in chat). Keep GitHub as the backup. Not started: the owner said "not yet".
- [ ] **Klean Me "trial ended" email** was never sent in the 21 Nov test because of the scheduler gap above. The trial has since been restored (ends 19 Jan 2027), so this only needs re-testing with a test shop whose trial is set to end soon.
- [x] **Keep Supabase from pausing (done 21 Nov 2026: `/api/health` and `.github/workflows/keepalive.yml`; see `docs/backup.md`; still to check: that the first keepalive runs are green).** Original note: keep Supabase from pausing (Free plan pauses after about 1 week of no activity).** The cron already reads the database, which probably counts. To be sure, add a light `/api/health` endpoint (one trivial query, creates no data) and have the scheduler call it every 6 days. Do not use test bookings: they create fake customers and may send emails.
- [x] **Weekly database backup (set up 23 Nov 2026 on the owner's Windows computer: Task Scheduler job "uk-booking backup", Sundays 20:00, files in `D:\backups\uk-booking`, test run created a second file; database password reset that day. Still to do: one restore test into a throwaway Supabase project, tick "run as soon as possible after a missed start", and copy the files to a second safe place now and then).** Older note (scripts written 21 Nov 2026 in `scripts/backup.ps1` and `scripts/backup.sh`; steps in `docs/backup.md`; still to do by the owner: install pg_dump, set up the Task Scheduler job, test one restore).** Original note, now changed: do not use GitHub artifacts because the repo is public. Weekly database backup (no automatic backups on Free).** A GitHub Actions workflow every 7 days runs `pg_dump`, encrypts the file (it holds customer personal data) and stores it as a private artifact. Download a copy to the owner's computer now and then. The database password goes into GitHub Secrets, entered by the owner. Alternative: Windows Task Scheduler running `pg_dump` on the owner's computer.
- [ ] **Supabase stays on Free for now (decided 21 Nov 2026).** The pause is covered by the `/api/health` call and the cron, and data loss by the weekly encrypted backup. Revisit when about 3 shops pay, or when losing up to 7 days of data (the gap between backups) is no longer acceptable. Pro would add daily backups and one-click restore.
- [ ] **Vercel Pro: buy when the first customer pays (decided 21 Nov 2026).** The Hobby plan is for non-commercial use. Before then, stay on Hobby.

## Money

- [x] Deposit and refund tested again in Stripe **test mode** and passed (owner, 23 Nov 2026). Live is still not tested; the Klean Me Live Connect account still lacks phone, website, bank account and terms, so decided to test Live with the first real shop instead.
- [ ] **Test deposit and refund in Live.** Sandbox is already proven: two £10 refunds succeeded on the test shop "nailed-it". Live is not tested. Needs a shop with its own Stripe account (not the platform account), connected on the Payments page, then a £1 deposit with a real card, then cancel and refund both ways (customer cancels in time, owner presses Refund deposit). Check the Live Connect webhook has the refund events.
- [ ] **Real £18 subscription test** (set `BILLING_SKIP_TRIAL` temporarily, then turn it off).
- [ ] Put the VAT number in Stripe settings (invoices), and check customer portal and email settings.
- [ ] First friendly shop to test Connect and a £1 deposit.

## Email

- [ ] Check SPF, DKIM and DMARC of system emails (use "Show original" in desktop Gmail, or mail-tester).
- [ ] Set `SUPPORT_EMAIL` (support messages) and use a non-WP sender address; consider Resend.

## 3-year prepaid package

- [x] Code written and tested. Migration 0019 applied to the live database and the plan switched ON on 21 Nov 2026 (owner approved). See `docs/three-year-plan.md`.
- [ ] Still to do: test a real payment (3 staff = £533.52 incl. VAT, then refund), legal and accounting check of the terms, show the 3-year price on the landing page.
- [ ] Phase 2: top-up when adding staff during the term; let existing monthly or yearly shops switch to it.

## Product and design

- [x] **Shop colours** are live (21 Nov 2026): migration `0020_shop_colour.sql` applied and `SHOP_COLORS_ENABLED=true`. Still to check by hand: choose a colour in Settings, see the dashboard and the booking page change. See `docs/shop-colours.md`.

- [ ] **Customer booking page, shop's own look** (hero text, accent colour). Needs two new columns, `description` and `accent_color`, which have not been approved. Write the migration for review first.
- [ ] Optional: Thai for the customer booking pages and emails (only the owner side is Thai now).
- [ ] Optional: skip the "choose a service" step when a shop has just one service; show-password toggle on login.
- [ ] Decide whether to remove the Schedule page from the menu (kept for now: it has week view, staff filter and days off).
- [x] Brand name is now "Get It Book" (logo and page titles; done 21 Nov 2026).

## Brand and domain

- [ ] **Google:** site basics done (robots, sitemap, share card, JSON-LD) and Search Console verified. Owner: submit `sitemap.xml` and request indexing for the home page. Later: allow shop booking pages once real shops want to be found; add more pages (business-type pages, FAQ, blog). See `docs/seo.md`.

- [x] **Shop sub-domains** (`shop.getitbook.com`) are live and tested (21 Nov 2026). DNS is now managed at Vercel (nameservers `ns1/ns2.vercel-dns.com`); the domain is still registered and renewed at Namecheap. See `docs/shop-subdomains.md`.

- [x] Domain `getitbook.com` bought at Namecheap (21 Nov 2026), DNS points to Vercel, `NEXT_PUBLIC_SITE_URL`, Supabase URLs, Stripe Connect redirect URI and both Live webhooks, and the GitHub `APP_URL` secret all moved to it.
- [x] Old domain `book.wpprecisionsystems.co.uk`: no redirect set up (decided 21 Nov 2026: no real shop uses it yet). It still points at the same site, so old links keep working. Revisit if a real shop ever gets customers on old links.
- [ ] **Domain renewal (manual, by the owner's choice):** `getitbook.com` expires 21 Nov 2027 and Auto-Renew is OFF on purpose (the owner will renew by hand with a discount code). Renew in Oct 2027 at the latest, and renew the WithheldforPrivacy protection with it. If it lapses, the whole site goes offline. A reminder is scheduled in the assistant session for 4 Oct 2027; also put one in your own calendar (4 Oct and 1 Nov 2027).
- [x] ICANN email verification done (status ACTIVE, 21 Nov 2026). Auto-Renew was found switched off on 21 Nov: switch it on. Original note: confirm the ICANN email verification for the domain at Namecheap (the yellow ALERT), keep Auto-Renew on and 2-step verification on the Namecheap account.

- [ ] Choose the brand and domain (getitbook.com at Vercel was the recommendation). Then migrate: `NEXT_PUBLIC_SITE_URL`, Supabase redirect URLs, Stripe webhook and Connect redirect URIs, GitHub `APP_URL`, email sender. Per-shop subdomains later.
- [ ] Selling outside the UK needs accountant input (VAT and tax).

## Next week: let Google index each shop's booking page (<shop>.getitbook.com)
- Currently shop booking pages are `noindex` and the sub-domains are not in the sitemap.
- To do: remove noindex on `/b/<shop>` pages (maybe only for shops that opt in), host-aware robots.ts/sitemap for sub-domains (each sub-domain serves its own sitemap), unique title/description per shop, LocalBusiness JSON-LD, canonical to the sub-domain; keep /book/*, /booking/* (cancel/confirm pages) noindex. Add a shop-level "show on Google" switch in Settings.

## Shop front page (built, waiting for migration 0021 + switch)
- Code is pushed with `SHOP_PAGE_ENABLED` off: `<shop>.getitbook.com/` still goes straight to the service list (now at `/services`).
- Each shop ticks what to show in Settings → Booking page (tab B); nothing ticked = straight to the service list.
- To switch on: apply `0021_shop_page.sql` (after approval), set `SHOP_PAGE_ENABLED=true` in Vercel, redeploy. Owners then edit it at Settings → Shop page.

## 3-year payment test, done 23 Nov 2026
- Real card payment of the 3-year plan tested on Klean Me with a test price of £1 + VAT (env `PREPAID_TEST_BUSINESS_ID` / `PREPAID_TEST_NET_PENCE`, code in `prepaidNetPence`). Payment succeeded, the webhook started the term, the Billing page showed it and the invoice link. Refunded in full the same day (£1.20; Stripe keeps its £0.22 fee). Klean Me was put back on the monthly trial and `PREPAID_TEST_BUSINESS_ID` was set to `off` (delete both `PREPAID_TEST_*` variables in Vercel when convenient).
- Findings: (1) a refund done in the Stripe dashboard does NOT stop the plan in our database (it stayed "active"), and no credit note was created: both are manual for now. A refund inside 14 days therefore needs: refund in Stripe, create a credit note for the invoice if needed for VAT, and set the shop's billing back by hand. Worth building a small "refund the 3-year plan" action later. (2) The first invoice had no company VAT number because the number was added to Stripe afterwards; check the next invoice. (3) Invoice PDF shows "Amount due" although the invoice is paid (Stripe Checkout behaviour); the receipt shows it as paid. (4) Receipt emails need Stripe Settings > Business > Customer emails > Successful payments and Refunds (switched on 23 Nov 2026).

## Refunding a 3-year plan by hand (decided 23 Nov 2026: no refund button in the app)
A shop asks for its money back within 14 days (contact@wpprecisionsystems.co.uk). Steps:
1. Stripe (Live) > Invoices > the shop's invoice > "Issue credit note" > credit the whole invoice and choose "Refund to the original payment method". This refunds the card and creates the credit note for VAT. (Refunding from Payments instead refunds the card but creates no credit note.)
2. Put the shop's billing back by hand in Supabase (`business_billing`): `status` = 'trialing' (if its trial has not ended) or 'canceled', `current_period_end` = null, `paid_this_period_pence` = 0, and `prepaid_payment_intent_id`, `prepaid_paid_at`, `prepaid_notice_sent_at` = null. The plan choice and team size can stay. Ask the assistant to do this; it needs no code.
3. Tell the shop. Stripe keeps its own fee.
Note: a credit note with a refund on a Checkout-created invoice has not been tried yet in Live.

## Promotion codes (30 Nov 2026)
- Codes live in the Vercel setting `TRIAL_CODES`, format `CODE:trial days:last day:plan` (comma between codes). Set on 30 Nov 2026: `EMCHAMBER:90:2027-11-30:year` (East Midlands Chamber members: 90-day trial, yearly plan only).
- One use per email: migration 0025 adds `promo_redemptions` (unique email, server-only). At sign-up the sign-in email and the contact email are both recorded (Gmail dots and +tags ignored, see `promoEmailKey`); a repeat is refused with "This email address has already used a promotion code." If creating the shop fails, the record is taken back.
- To let someone use a code again (support request): `delete from promo_redemptions where email = '<normalised email>'`.
- Not covered: a different email address (cannot be prevented).

## Deleting an account (no button: customers ask through Support, topic "Delete my account", 10 Dec 2026)
Do this by hand, then email the customer to confirm. After it they cannot log in. Take a Stripe look first (cancel any subscription, refund if the 14-day promise applies).
1. Find the business and its owner: `select b.id, b.name, m.user_id from businesses b join business_members m on m.business_id = b.id where b.slug = '<slug>' and m.role = 'owner';`
2. Delete the shop's data, then the person: delete the business (`delete from businesses where id = '<id>'` cascades services, staff, bookings, customers, billing, photos rows), remove its files in the storage buckets `logos` and `shop-photos` under `<business id>/`, then `delete from auth.users where id = '<user id>'`.
3. Promotion codes: when the customer wants ALL their data gone, also run `delete from promo_redemptions where email in ('<login email>', '<contact email>')` (use the normalised form: lower case; Gmail without dots and +tag). Nothing then remembers that the address once used a code, so it could use a code again. That is the accepted trade-off. If they do not ask for everything to be removed, leave the row.
4. Keep what the law requires (invoices in Stripe).

## Known gap, left for later: promotion code and a different email (noted 10 Dec 2026)
The "one use per email" rule (`promo_redemptions`, migration 0025) only stops the SAME address (login or contact email; Gmail dots and +tags ignored). A shop that signs up again with another email address can use a code again. Decided on 10 Dec 2026 NOT to do anything about it for now: wait until there are many real customers and abuse is actually seen. Ideas for then (none chosen): also compare phone number, shop name or web address; ask for a card at sign-up for code users; limit a code by the number of uses (the "new shop" alert email already shows which code each sign-up used, so abuse can be spotted by hand first).
