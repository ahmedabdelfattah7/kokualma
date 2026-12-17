# KUKO ALMA: going live, costs and what you need

As of 17 December 2026.

## The short answer

Plan on about **$5 a month, plus about $11 a year for the domain name**. You need a bank card or
PayPal to pay it.

The new store already runs as a private test version. It is not yet on kukoalma.com.

- **Domain:** kukoalma.com does not need to be transferred away from WordPress. It is already
  registered with Cloudflare, the same company that runs the new store.
- **Before launch:** you give us your real prices and numbers, set up sign-in and email, and
  approve the switch.

## What you need before launch

| Account    | What it does for you                                      | Where it stands |
| ---------- | --------------------------------------------------------- | --------------- |
| Cloudflare | Runs the store, keeps orders and photos, holds the domain | You have one    |
| Resend     | Sends order emails                                        | To create       |
| GitHub     | Keeps a safe copy of the store's program                  | You have one    |

**Information only you can give**

- [ ] Delivery price for Cairo and Giza
- [ ] Delivery price for the Delta, Alexandria and Canal cities
- [ ] Delivery price for Upper Egypt, Sinai and remote areas
- [ ] Order amount that gets free delivery, if any
- [ ] Real stock of each of the 20 perfumes
- [ ] Vodafone Cash number and InstaPay address
- [ ] Email addresses that receive new orders
- [ ] Terms of any discount code, including WELCOME15
- [ ] Approval of the wording: About, Shipping, Returns, Privacy, Terms, Questions
- [ ] Confirmation that you may use the photos and videos

**People**

- One owner who holds the accounts and the payment card.
- Someone who checks orders every day, confirms transfers and ships.
- A developer or AI assistant for changes and problems.

## What it costs

| Item                                       | Cost to start                                         | When you would pay more                                                   |
| ------------------------------------------ | ----------------------------------------------------- | ------------------------------------------------------------------------- |
| Cloudflare Workers Paid plan (recommended) | $5 a month                                            | Above 10 million page and data requests a month, or very heavy processing |
| Domain kukoalma.com                        | About $11 a year (estimate; check your renewal price) | Paid up until 14 May 2027                                                 |
| Order emails (Resend)                      | Free up to 3,000 a month and 100 a day                | $20 a month for 50,000                                                    |
| Dashboard sign-in (Cloudflare Access)      | Free for teams under 50, but asks for a card          | From the 50th person                                                      |
| Anti-bot check and code storage            | Free                                                  | Not expected                                                              |
| Taking payments                            | No fee from the store: cash, Vodafone Cash, InstaPay  | Your wallet or bank may charge its own fees                               |

**Why pay the $5:** the free plan allows very little processing time per request. In our tests,
ordinary pages fit but placing an order did not. Orders could fail when real customers arrive.

**Not included:** delivery company fees, perfume and packaging, advertising, accountant or legal
fees, and paid help with changes. Ask an accountant what registration and tax your business needs.

Sources, read on 17 December 2026:
[Cloudflare Workers prices](https://developers.cloudflare.com/workers/platform/pricing/),
[Resend prices](https://resend.com/pricing),
[Cloudflare sign-in setup](https://developers.cloudflare.com/cloudflare-one/setup/).

## Moving kukoalma.com from WordPress to the new store

You are not moving the domain to another company. You are changing where it points.

What the public records showed on 17 December 2026:

- kukoalma.com is registered with Cloudflare and uses Cloudflare's address book (DNS).
- It is paid until 14 May 2027.
- No email service is set up on it, so switching should not break any email.
- The address with "www" does not work today. We will add it.

**Steps**

1. **Find who controls the domain.** Sign in to your Cloudflare account and look for
   kukoalma.com. If it is not there, ask whoever built the WordPress site to move it to your
   account. The domain and the store must be in the same account.
2. **Save the old site.** Download the WordPress files and database, including past orders and
   customers. Keep this private.
3. **Write down the current settings.** Take screenshots of every DNS record.
4. **Finish and test the new store.** Place test orders on a phone and check the emails arrive.
5. **Stop orders on the old site** and copy the final prices and stock.
6. **Point kukoalma.com at the new store.** This usually takes minutes.
7. **Place one real order** and check it in the dashboard.
8. **Keep the old WordPress hosting for at least 7 days**, then cancel it.

**If something goes wrong:** put the saved DNS settings back, and the old site works again. This
only works while the old hosting is still paid.

## Running the store

| How often   | What to do                                                                                                |
| ----------- | --------------------------------------------------------------------------------------------------------- |
| Every day   | Check new orders. For transfers, check the money arrived before confirming. Update each order as it ships |
| Every week  | Check low stock. Save a backup of the orders                                                              |
| Every month | Check the Cloudflare and Resend usage pages                                                               |
| Every year  | Renew the domain                                                                                          |

**Not finished or not tested yet**

- The dashboard is not yet open online. It needs the sign-in set up.
- No order emails are sent yet.
- The phone layout was checked on a simulated phone, not a real one.
- The delivery prices and transfer numbers on the test version are fake.
