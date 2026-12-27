# Before selling

The software is ready to take orders. These business decisions were filled in with drafts so the site could be built, and somebody has to make them properly.

| What | Where | Draft |
|---|---|---|
| Prices | `packages/shared/src/catalog.ts`, then `/admin` | Estimates, not costed |
| Delivery | `policy.ts` | Insured courier included, priority €60 |
| Returns | `policy.ts` | 30 days, not for engraved pieces |
| Warranty | `policy.ts` | 2 years on workmanship |
| Countries and VAT | `policy.ts` | Seven EU countries with standard rates, four others with tax on arrival |
| Privacy text | `apps/web/src/app/help/page.tsx` | Describes what the software does. Not legal advice |

**Must be true before launch**

- [ ] Each design has been checked by a goldsmith. The drawings are to scale, but nobody has made them yet.
- [ ] Metal is hallmarked as the site says: 950 platinum, 18 ct gold.
- [ ] Diamonds come with the paperwork that applies where you sell, including Kimberley Process and sanctions rules.
- [ ] A person answers enquiries, and appointments have a place to happen.
- [ ] Gift wrapping, handwritten cards and engraving are really offered.
- [ ] Company name, address, tax number and terms of sale are on the site, as EU law requires.
- [ ] VAT registration covers each country you ship to.

**Must be set up**

- [ ] API and PostgreSQL hosted, with daily backups.
- [ ] Stripe keys and webhook, or `BANK_DETAILS`, or both.
- [ ] SMTP. Without it nobody gets confirmations or password resets.
- [ ] Real stock counts. Everything starts at zero.

**Left out on purpose**

- Gift cards. They need rules for expiry, refunds and VAT that only the business can set.
- Reviews and "sold" counts. There are no customers yet.
- White gold in the shop. It is offered only in the ring atelier.
- The pictures are renderings, and the footer says so. Replace them with photographs once pieces exist.
