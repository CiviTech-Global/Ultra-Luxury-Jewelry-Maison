# How it fits together

```
packages/atelier  ──►  studio (Blender)  ──►  apps/web/public/media
        │
        ├──►  scripts/facts.mjs  ──►  packages/shared/src/facts.json
        │
        └──►  apps/web (3D viewer, ring atelier, diamond-cutting scene)

packages/shared   ──►  apps/web  ◄── HTTP ──►  apps/api  ──►  PostgreSQL, Stripe, SMTP
```

## One drawing for everything

A gemstone in `packages/atelier/src/cuts.ts` is a list of flat facets: a direction and a distance each. The stone is whatever space is left inside all of them. From that one list come the outline that claws and surrounds follow, the volume (so the carat weight), the mesh Blender renders, and the planes the browser traces light against.

`pieces.ts` places stones and metal. `scripts/facts.mjs` measures the result and writes `facts.json`: stone counts, carats and dimensions. The site prints those numbers, and a test fails if they no longer match the drawings. Nobody types a carat weight by hand.

After changing a drawing: `npm run facts`, `node studio/export.mjs`, render, `npm run pictures`.

## Pictures

```bash
node studio/export.mjs
blender -b --factory-startup -P studio/shots.py -- accent-ring     # any prefix; add --draft for a quick look
npm run pictures
```

Blender has no built-in dispersion, so `studio/kit.py` renders each picture three to seven times with the refractive index for a different wavelength and adds the results up. The opening picture is one ring rendered fourteen times while the lamp goes round it. The page blends between those frames as the pointer moves.

## 3D in the browser

`apps/web/src/three/gem.ts` follows light through each stone, up to seven internal reflections, testing against the real facets. At each one it applies the Fresnel equations, bends red, green and blue by their own amounts on the way out, and dims the light by the colour of the stone. The room is one small image drawn in code (`light.ts`), so there are no 3D files to download.

Two shortcuts: rays don't pass from one stone into another or see the metal, and small brilliants use a simpler cut. If a device draws slowly, resolution drops before smoothness does. Two necklaces have too many stones for this and show pictures only.

## API

All money is in whole cents. `packages/shared/src/pricing.ts` is the only place totals are worked out.

- **Placing an order** happens in one transaction: price it again from the database, compare with the total the buyer saw, take stock with a conditional update, save. Every request carries an `Idempotency-Key`, so a double click makes one order.
- **Cards** go through Stripe Checkout. An order is paid only when Stripe's signed webhook says so. Staff can't confirm a card order by hand. A job every few minutes catches missed webhooks and releases stock from abandoned payments.
- **Transfers** hold the pieces and wait. Staff confirm when the money has arrived.
- **Enquiries** have a stage, a conversation, an optional ring design, up to four pictures and a private link. Pictures are checked by their first bytes, stored in the database and served only to the client and staff.
- **Guests** follow orders and enquiries through a link with a secret key. The database stores only its hash.
- **Accounts** use scrypt for passwords and an HttpOnly cookie. Writes from other origins are refused, and sensitive routes are rate limited.

Two limits to know about: rate limits are kept in memory, so they are per server, and pictures in the database are fine for hundreds of enquiries but should move to object storage for many thousands.

## Hosting the API

The Docker image serves the site and the API from one address and needs PostgreSQL. Put HTTPS in front and set `SITE_URL` and `TRUST_PROXY=true`.

To keep the site on GitHub Pages and host only the API: set the repository variable `API_URL` to `https://your-api/api` and `WEB_ORIGINS` on the API to the Pages origin. Browsers that block third-party cookies won't keep people signed in across two unrelated domains, so one domain is better.
