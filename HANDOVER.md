# KUKO ALMA: owner guide and launch checklist

## Running the store

Open `/admin` on your store address and sign in with your email. Use the button at the top to
switch between Arabic and English.

| Task                                          | Where                                                                     |
| --------------------------------------------- | ------------------------------------------------------------------------- |
| See new orders                                | Overview or Orders. Search by order number or phone                       |
| Vodafone Cash / InstaPay order                | Check the money arrived in your own app, then mark it confirmed           |
| Move an order along                           | Open it: confirmed, shipped, delivered                                    |
| Cancel an order                               | Open it, cancelled. Stock and discount code use are returned once         |
| Change price or stock                         | Products, open the product, Save. If it says someone changed it, reload   |
| Add a product                                 | Products, New product, save, then add images                              |
| Delivery fees                                 | Shipping: one price per area, or per governorate. Empty means no delivery |
| Discount codes                                | Coupons                                                                   |
| Order emails, free shipping, transfer numbers | Settings                                                                  |
| Who changed what                              | Activity                                                                  |

Revenue counts as collected only when an order is delivered.

## Before launch (only the owners can do these)

1. **Cloudflare account** with Workers, D1, KV and Turnstile (all have free allowances).
2. **Admin sign-in (Cloudflare Access):** create an application covering `/admin` and
   `/api/admin`, login method "One-time PIN", and allow only the admin emails. Set the Worker
   secrets `ACCESS_TEAM_DOMAIN`, `ACCESS_AUD` and `ADMIN_EMAILS`. Without them the dashboard
   stays closed. Each admin signs in with a code sent to their email: there is no password.
3. **Turnstile:** secrets `TURNSTILE_SITE_KEY` and `TURNSTILE_SECRET_KEY`, and set
   `NEXT_PUBLIC_TURNSTILE_SITE_KEY` when building. Orders are refused without the secret key, and
   the checkout page shows no check without the build value.
4. **Email (Resend):** verify the sending subdomain with the DNS records Resend shows, then set
   `RESEND_API_KEY`, `EMAIL_FROM`, `EMAIL_REPLY_TO`, `SITE_URL`.
5. **Real data:** delivery fees, stock, transfer numbers, order email addresses.
6. **Review the wording** of About, Questions, Shipping, Returns, Privacy and Terms.
7. **Confirm** the videos and photos are licensed for your shop, and that the "inspired by"
   names are acceptable to you.

Never run `pnpm db:fake-checkout:local` values on a real store.

## Staging test, then launch

1. Put the real D1 and KV ids in `wrangler.jsonc`, then `pnpm deploy:staging`. Staging is
   hidden from search engines.
2. On staging: place an order on a phone, check both emails reach a Gmail inbox, confirm and
   cancel an order in the dashboard, add a product photo from a phone, check old links such as
   `/?product=primal`.
3. Check the Worker CPU time of checkout stays within your plan's limit.
4. Production is created only after your written approval.

### Production commands (only after written approval)

Nothing here has been run. `wrangler.jsonc` has an `env.production` block with `REPLACE_WITH_`
ids: create the D1 database and both KV namespaces, then fill them in.

1. `pnpm exec wrangler d1 migrations apply DB --env production --remote`
2. `pnpm images:build`, then `pnpm images:upload:production --confirm kukoalma-production`
3. `pnpm db:seed:production --confirm kukoalma-production`. It refuses unless every table is
   empty. All stock starts at 0 and all delivery fees are empty until you set them.
4. Set the Worker secrets (step list above, plus `REVALIDATE_TOKEN`) with `--env production`.
5. Build and deploy, without `SITE_NOINDEX`:
   `pnpm exec opennextjs-cloudflare build` then
   `pnpm exec opennextjs-cloudflare deploy --env production`
6. **Right after every deploy**, call `POST /api/prototype/revalidate` with the
   `x-revalidate-token` header. Pages are prebuilt from the database on the build computer, so
   until then visitors can see test prices and stock.

Back up with `pnpm db:backup production`.

### Moving the domain

1. Back up WordPress files and database, including old orders.
2. Write down every DNS record (MX, SPF, DKIM, DMARC and the rest) and copy them to Cloudflare
   before changing nameservers. Keep the old nameservers written down.
3. Stop new WooCommerce orders and re-check prices and stock.
4. Switch, then place a real test order and submit `/sitemap.xml` to Google Search Console.
5. Keep the old hosting running for at least 7 days.

**If something goes wrong:** put the old nameservers or records back. The old site still works.

## Backups

```sh
pnpm db:backup staging
```

The file lands in `backups/` on your computer. It contains customer data: keep it private and
never put it in git. Do this weekly and before every change to the database.

To restore into an **empty** database:

```sh
pnpm exec wrangler d1 execute <DATABASE_NAME> --remote --file=backups/<file>.sql
```

Cloudflare D1 also keeps a short history (Time Travel); check how many days your plan keeps.
