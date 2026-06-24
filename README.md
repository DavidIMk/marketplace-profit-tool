# Marketplace Margin Checker

[![Next.js](https://img.shields.io/badge/Next.js-16-black?logo=next.js)](https://nextjs.org)
[![TypeScript](https://img.shields.io/badge/TypeScript-5-3178C6?logo=typescript&logoColor=white)](https://www.typescriptlang.org)

A free, privacy-friendly **profit & margin calculator** for Indonesian online
sellers on **Shopee**, **Tokopedia**, and **TikTok Shop**. Enter your selling
price and costs to instantly see marketplace fees, net profit, profit margin,
break-even ad spend / ROAS, and the minimum price needed to hit a target margin
— all in Rupiah. All calculations run entirely in the browser; nothing is sent
to a server.

## Features

- **Per-marketplace fee models** — Shopee (admin fee per category, Gratis Ongkir
  XTRA class A–H, Promo/Live XTRA, pre-order, flat order-processing fee) and the
  unified Tokopedia / TikTok Shop model (Platform Commission + Dynamic Commission
  with a Rp650.000 cap, Mall payment fee, Growth Xtra).
- **Seller tiers** — e.g. Shopee Non-Star Baru (admin & order fee waived),
  Non-Star, Star/Star+, Mall.
- **Key metrics** — net profit, profit margin, total cost, break-even ad spend,
  break-even ROAS vs. current ROAS, and suggested minimum price for a target
  margin.
- **Copy summary** to clipboard, IDR formatting, input validation, responsive
  UI with animations, and Vercel Web Analytics for anonymous usage insights.

## Tech stack

- [Next.js](https://nextjs.org) (App Router) + TypeScript
- Tailwind CSS v4
- [Vitest](https://vitest.dev) for unit tests
- [Vercel Analytics](https://vercel.com/analytics)

## Project structure

```
src/
  app/
    layout.tsx     # metadata, fonts, analytics
    page.tsx       # UI (client component)
    robots.ts      # /robots.txt
    sitemap.ts     # /sitemap.xml
    globals.css    # theme + keyframe animations
  lib/
    types.ts       # shared domain types
    format.ts      # Rupiah / percent / multiplier formatters
    marketplaces.ts# marketplace fee configuration & defaults
    calc.ts        # fee + profit calculation logic
    calc.test.ts   # unit tests for the calculation engine
```

## Getting started

```bash
npm install
npm run dev
```

Open [http://localhost:3000](http://localhost:3000).

### Scripts

| Command                | Description                       |
| ---------------------- | --------------------------------- |
| `npm run dev`          | Start the dev server              |
| `npm run build`        | Production build                  |
| `npm run start`        | Run the production build          |
| `npm run lint`         | Lint with ESLint                  |
| `npm run typecheck`    | Type-check with `tsc --noEmit`    |
| `npm run format`       | Format the codebase with Prettier |
| `npm run format:check` | Verify formatting (used in CI)    |
| `npm test`             | Run unit tests once (Vitest)      |
| `npm run test:watch`   | Run tests in watch mode           |

> Requires Node.js 20.9+ (see [`.nvmrc`](./.nvmrc)). Run `nvm use` to match.

### Environment variables

| Variable               | Default                                         | Description                                                                        |
| ---------------------- | ----------------------------------------------- | ---------------------------------------------------------------------------------- |
| `NEXT_PUBLIC_SITE_URL` | `https://marketplace-margin-checker.vercel.app` | Canonical base URL used for metadata, Open Graph, `robots.txt`, and `sitemap.xml`. |

## How the calculation works

The pure calculation engine lives in [`src/lib/calc.ts`](./src/lib/calc.ts) and is
fully decoupled from the UI, which keeps it easy to test and reason about:

1. **Marketplace fees** (`computeFees`) sum the components relevant to the
   selected marketplace, category, and seller tier — base admin / platform
   commission, dynamic commission (capped at Rp650.000), mall payment fee,
   optional programs (each with its own rate and cap), and a flat
   order-processing fee.
2. **Profit & margin** — `netProfit = sellingPrice − (productCost +
marketplaceFee + adsCost + packingCost + otherCost)`, with margin as a
   percentage of the selling price.
3. **Break-even** — the maximum ad spend before profit hits zero, expressed both
   as Rupiah and as a break-even ROAS.
4. **Suggested minimum price** — solves `P = fixedCosts / (1 − feeRate −
targetMargin)` so percentage-based fees are accounted for at the new price,
   returning `null` when the target margin is mathematically unreachable.

The engine is covered by unit tests in
[`src/lib/calc.test.ts`](./src/lib/calc.test.ts).

## Testing

```bash
npm test          # run once
npm run test:watch
```

## Data sources

Fee structures are modeled from the official seller education materials and are
kept current to 2026:

- **Shopee** — [Pusat Edukasi Penjual Shopee](https://seller.shopee.co.id/edu/article/3489)
  (admin fees per category) and the
  [Gratis Ongkir XTRA fee classes A–H](https://seller.shopee.co.id/edu/article/24877).
- **Tokopedia & TikTok Shop** — [Tokopedia / TikTok Shop Seller Academy](https://seller-id.tokopedia.com/university/essay?knowledge_id=5411650459305729).
  Since 18 May 2026 both platforms share one fee structure (Platform Commission +
  Dynamic Commission).

## Disclaimer

This tool provides **estimates only**. Per-category rates — especially the
Tokopedia/TikTok Shop figures — are representative approximations and may not
match every sub-category or promotion. Marketplace fees change over time. Always
verify the latest rates for your specific store, category, and seller tier using
the official sources above before making pricing decisions.

## Deployment

The app is a static-friendly Next.js project and deploys to
[Vercel](https://vercel.com) with zero configuration. Set the
`NEXT_PUBLIC_SITE_URL` environment variable to your production domain so
metadata, `robots.txt`, and `sitemap.xml` use the correct canonical URL.

## Contributing

Issues and pull requests are welcome. Before opening a PR, please make sure the
full verification suite passes:

```bash
npm run format:check && npm run lint && npm run typecheck && npm test && npm run build
```
