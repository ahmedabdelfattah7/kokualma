# KUKO ALMA: GEO plan

GEO (generative engine optimization) means helping AI assistants such as ChatGPT, Gemini,
Claude and Perplexity find, understand and recommend the store. Nothing here guarantees a
mention. It makes the facts easy to read and easy to check.

## Goal

Be a correct, citable answer to questions such as:

- "Perfume similar to Dior Sauvage in Egypt"
- "Long-lasting extrait de parfum in Cairo with cash on delivery"
- "Egyptian perfume brands for women"
- "What is KUKO ALMA?"
- The same questions in Arabic

## Where the store stands

- Product pages are server-rendered and carry Product structured data, titles and canonical links.
- Each product has an "Inspired by" line, notes where known, price and stock state.
- Missing: sitemap, robots.txt, organization data, policy pages, an About page, FAQ, Arabic
  content. The new store is not live yet.

## Stage 1: before launch (build)

| Task                                                                                                                                              | Who                                   |
| ------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------- |
| Sitemap, robots.txt and old-URL redirects                                                                                                         | Backend agent (its task 2)            |
| Let AI search crawlers in: OAI-SearchBot, GPTBot, ClaudeBot, PerplexityBot, Google-Extended. Check that Cloudflare bot settings do not block them | Backend agent, then verify on staging |
| Organization and WebSite structured data (name, logo, social links, contact)                                                                      | Storefront                            |
| Breadcrumb and collection structured data                                                                                                         | Storefront                            |
| About page and FAQ answering real questions in plain sentences: what extrait de parfum is, how long it lasts, delivery times, payment, returns    | Storefront, owner approves the facts  |
| Shipping, returns and privacy pages                                                                                                               | Storefront, owner approves            |

## Stage 2: product content (needs the owner)

For each of the 20 perfumes, confirm: notes, bottle size, concentration, how long it lasts,
the season and occasion it suits, and two or three honest sentences comparing it with the
scent that inspired it. Say "inspired by" and never suggest a link with the other brand.

Then add:

- A short guide page per popular search, for example "Alternatives to Sauvage", listing only
  products that really match.
- A comparison table of the collection: scent family, season, price.

## Stage 3: Arabic

Many Egyptian buyers ask in Arabic. Add Arabic product, FAQ and policy pages with
right-to-left layout and language links. This is outside version 1 and needs its own decision
and a native writer or reviewer.

## Stage 4: outside the website (owner)

AI answers lean on what other sites say.

- Google Business Profile, if you have a real address or service area.
- The same name, description, phone and links on Instagram, TikTok and Facebook.
- Real customer reviews. Never write or buy fake ones.
- Honest coverage by Egyptian perfume reviewers and pages; label paid posts.
- Google Search Console and Bing Webmaster Tools, with the sitemap submitted. Several
  assistants rely on these search indexes.

## Measure

Once a month, ask ChatGPT, Gemini and Perplexity the same 20 questions in English and Arabic.
Record whether KUKO ALMA appears, whether the price and facts are right, and which sources are
cited. Fix wrong facts at their source. Also watch visits from AI sites in analytics.

## Optional

An `llms.txt` file is cheap to add, but assistants are not known to depend on it. Do it last.

## Owner decisions

1. Confirm product facts (Stage 2).
2. Is Arabic in scope, and who reviews it?
3. Allow AI companies to use the site for training (GPTBot, ClaudeBot, Google-Extended), or
   only for search answers (OAI-SearchBot, PerplexityBot)?
