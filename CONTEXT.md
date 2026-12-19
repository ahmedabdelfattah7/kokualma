# Start here

Read this first, then `AGENTS.md` (rules), `PROGRESS.md` (history), `HANDOVER.md` and `GOING_LIVE.md` (owner and launch steps).
Written 2026-12-19. Check it against the code and `git log` before relying on it.

## What this is

KUKO ALMA: a perfume shop for Egypt with cash on delivery, built to replace the old WordPress site at kukoalma.com.
One Next.js 16 app with a Hono API, on Cloudflare Workers, D1 and KV. See `AGENTS.md` for the stack and commands.

## Where things stand

- `main` holds everything up to pull request #2 (merge commit `aed57fe`): shop, checkout, dashboard, Arabic and English, Shop All hero, production preparation.
- Staging is live: https://kukoalma-staging.kukoalma.workers.dev (hidden from search engines). Migrations `0000` to `0005` are applied there.
- Production is **not** created. `wrangler.jsonc` still has `REPLACE_WITH_` ids. It needs the owner's written approval, as do DNS and anything on the live WordPress site.
- The "Current phase" and "Blockers" parts of `PROGRESS.md` are out of date; this file is newer.

## How the owner likes to work

- Short, simple messages. Show the result (link or screenshot) and ask before deploying, pushing or merging unless they already asked.
- Arabic must be easy, everyday wording for Egyptian shoppers, never a literal translation. Use نسائي (not حريمي), رجالي, للجنسين, عطورنا الفاخرة.
- Design: classy and warm; near-black, burgundy, antique gold, cream. Phone view matters most.

## Things that are easy to get wrong

- Shop pages are not prerendered at build. Each renders on its first visit from that environment's database, then is cached. A dashboard save refreshes them; a direct database change needs a redeploy.
- Deploy to staging: `pnpm deploy:staging`. Apply new migrations first: `pnpm exec wrangler d1 migrations apply DB --env staging --remote`. Back up before that: `pnpm db:backup staging` (the file holds customer data, keep it out of git).
- English is at plain URLs, Arabic under `/ar`. Shop wording lives in `src/lib/store-i18n.ts`; catalogue Arabic in `*_ar` database columns.
- "CHAMPANGE" is spelled that way on the real bottle label.
- `next dev` may already be running on port 3000.

## Still open

- Owner to review the Arabic wording, including product descriptions and policy pages.
- Order and contact emails are English only.
- Playwright end-to-end tests have not been run.
- Possible next step: a video for the Shop All hero (the owner was trying Muse AI). Category pages use `src/components/store/video-hero.tsx`; the still image is `public/shop/all-*.webp`.
- Real business data still to confirm: see `TODO(owner)` in `PROGRESS.md`.
