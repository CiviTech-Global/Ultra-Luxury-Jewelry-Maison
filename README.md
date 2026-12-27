# ÉLÉVÉ

An online jewelry maison: 28 pieces in six collections, a ring atelier in real-time 3D, private commissions, and a complete shop behind it.

**Live copy:** https://civitech-global.github.io/Ultra-Luxury-Jewelry-Maison/
GitHub Pages can only serve files, so the live copy is for looking. It has the whole collection, the 3D and the ring atelier, but no checkout, accounts or enquiries, and it says so where it matters. Run the full site with Docker, below.

## Run it

```bash
cp .env.example .env        # set POSTGRES_PASSWORD
docker compose up --build   # http://localhost:8787
```

New items start with no stock. Set `SEED_STOCK=1` for a first look, or enter real counts at `/admin`. To make someone staff, let them create an account, then:

```bash
docker compose exec site node apps/api/src/make-admin.ts you@example.com
```

For development (Node 24 or later): `npm install`, then `npm run dev:api` and `npm run dev` in two terminals. The API keeps its own embedded database in `.data/`, so nothing else is needed.

## What is in it

| Folder | What it does |
|---|---|
| `packages/atelier` | The drawings. Every cut and every piece as exact geometry, in millimetres |
| `packages/shared` | Catalogue, prices, terms and validation, used by both the site and the API |
| `apps/web` | The site: Next.js, exported as static files, with Three.js for the 3D |
| `apps/api` | Orders, payments, stock, accounts, returns, enquiries: Hono, Drizzle, PostgreSQL, Stripe |
| `studio` | Blender scenes that turn the drawings into pictures |
| `e2e` | Browser tests |

## Check it

```bash
npm run typecheck
npm test                    # drawings, rules, API, search
npm run build:e2e && npx playwright install chromium && npm run e2e
```

Every push to `main` runs all of this, builds the Docker image, publishes to GitHub Pages and then checks the live address. If any step fails, the live site stays as it was.

## Before taking real orders

Prices, delivery terms, returns and warranty are drafts. Read [docs/before-selling.md](docs/before-selling.md). [docs/architecture.md](docs/architecture.md) explains how the parts fit together, and [docs/design.md](docs/design.md) explains why it looks the way it does.
