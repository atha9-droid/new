# ZANFEST — Intelligent Technology Discovery, PC Builder & Price Comparison Platform

> **Discover. Compare. Build. Upgrade.**
> Your ultimate destination for smarter technology choices in India (`INR ₹`).

## Architecture Overview

ZanFest is a full-stack TypeScript application built with independently deployable frontend and backend layers:

- **Frontend**: React 19, TypeScript, Vite, Tailwind CSS v4, Framer Motion (`motion`), React Router, TanStack Query, Lucide Icons, and **Syne** (display headings & wordmark) + **Poppins** (body, navigation, forms, tables & UI controls) typography.
- **Backend**: Node.js, Express, TypeScript, Zod request validation, rate limiting, `bcryptjs` password hashing, HTTP-only signed session cookies (`SameSite=Lax`), CSRF header protection, persistent server-side account storage (`/server/data/zanfest-auth.json`), and server-side Gemini AI integration (`@google/genai`).
- **Persistence**:
  - Persistent user, saved product, saved PC build, and admin credential store in `/server/data/zanfest-auth.json`.
  - Complete **PostgreSQL + Prisma** schema in `/prisma/schema.prisma` ready for standalone Supabase / Neon PostgreSQL + Render deployments.
- **Background Sync Worker**: `/server/jobs/syncWorker.ts` (supports Render cron/worker deployment and manual trigger from `/admin`).

## Key Features

1. **26-Category Genuine Product Catalogue (`/products`)**: Covers Gaming, Student, Business & Creator Laptops, Desktop PCs, Intel & AMD Processors, NVIDIA & AMD Graphics Cards, Motherboards, DDR4 & DDR5 RAM, NVMe & SATA SSDs, HDDs, Power Supplies, Cabinets, CPU Coolers, Smartphones, Tablets, Gaming Monitors, Keyboards, Gaming Mice, Headphones, Speakers, and Networking — each paired with an individual verified product photograph or honest pending fallback.
2. **AI Tech Recommender (`/recommender`)**: Hybrid natural-language Gemini extraction paired with a deterministic hard-constraint filter (never overrides max budget) and configurable 6-factor scoring engine.
3. **Custom PC Builder (`/pc-builder`)**: 10 component slots drawing from split component categories with live compatibility validation covering CPU socket, motherboard chipset, DDR4/DDR5 RAM generation, GPU length vs cabinet clearance, cooler height/socket, PSU wattage + 12VHPWR checks, form factor, and storage interfaces.
4. **Exact-Variant Price Comparison (`/compare`)**: Compares exact models and variants across **Amazon India** and **Flipkart** without merging mismatched configurations. Opens clean direct retailer URLs (`View on Amazon` / `View on Flipkart`) with zero tracking parameters or intermediary redirects, flags stale listings (>6h), and marks unavailable or broken listings clearly.
5. **User Accounts & Profile (`/profile`)**: Full registration (`name`, `email`, `password`, `confirmPassword`), login, persistent HTTP-only cookie sessions across reloads, profile name updates, synced saved products, saved PC builds management, and token-revoking logout.
6. **Digital Tools (`/tools`)**: 12 hardware utilities transparently tagging **Measured Benchmark** vs **Algorithmic Estimate**.
7. **Protected Admin Dashboard (`/admin`)**: RBAC-gated operations dashboard for Catalogue CRUD, Retailer API enable/disable controls, Broken Links & Stale Listings monitoring, Manual Sync triggers & logs, and AI Scoring Weights configuration.

## Retailer Policy

- **Supported Retailers**: **Amazon India** (`www.amazon.in`) and **Flipkart** (`www.flipkart.com`).
- **Direct Universal Links**: Product links open the actual retailer listing directly with no tracking parameters or redirect intermediaries.
- **Truthful Data Labeling**: Unconfigured retailer APIs remain explicitly labeled `DISCONNECTED`, and development reference listings carry transparent data source badges and verification timestamps.

## Environment Variables

Copy `.env.example` and configure secrets via your deployment provider (never commit real secrets):

- `GEMINI_API_KEY`: Server-side Google Gemini API key for natural-language requirement parsing and explanations.
- `ADMIN_PASSCODE` (optional): Sets the initial Administrator login passcode for `admin@zanfest.in`. If omitted, the first-run inline **Initialize Admin Account** form at `/admin` allows securely setting a hashed admin password once, then permanently locks.
- `SESSION_SECRET`: HMAC signing key for backend session cookies and tokens.
- `AMAZON_CATALOG_ACCESS_KEY` / `AMAZON_CATALOG_SECRET_KEY`: Optional official Amazon India catalog API credentials.
- `FLIPKART_API_ID` / `FLIPKART_API_TOKEN`: Optional official Flipkart catalog API credentials.
- `DATABASE_URL`: PostgreSQL connection string (Supabase or Neon) when deploying with Prisma.

## Local Development & Verification

```bash
npm install
npm test            # Run backend unit & auth API integration tests (node:test)
npm run lint        # TypeScript check
npm run build       # Production frontend bundle
npm run dev         # Express + Vite middleware on port 3000
```

## REST API Endpoints

- `GET /api/health`
- `GET /api/products`, `GET /api/products/:id`, `GET /api/products/search`, `GET /api/products/categories`, `GET /api/products/brands`
- `POST /api/recommendations`
- `POST /api/pc-builder/validate`, `POST /api/pc-builder`, `GET /api/pc-builder/:id`
- `POST /api/compare`, `GET /api/prices/:productId`, `GET /api/prices/history/:id`, `GET /api/retailers`
- `GET /api/tools`, `POST /api/tools/:toolId/calculate`
- `POST /api/auth/register`, `POST /api/auth/login`, `POST /api/auth/logout`, `GET /api/auth/me`
- `PUT /api/user/profile`, `GET /api/user/saved`, `POST /api/user/saved`, `DELETE /api/user/saved/:id`, `GET /api/user/builds`, `DELETE /api/user/builds/:id`
- `POST /api/contact`
- `GET /api/admin/bootstrap-status`, `POST /api/admin/claim`
- `GET /api/admin/dashboard`, `POST /api/admin/products`, `PUT /api/admin/products/:id`, `DELETE /api/admin/products/:id`, `PUT /api/admin/retailers/:slug`, `POST /api/admin/sync`, `GET /api/admin/sync-logs`, `GET /api/admin/analytics`, `GET /api/admin/settings`, `PUT /api/admin/settings`
