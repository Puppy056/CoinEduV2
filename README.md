# CoinEdu (`coinedu.in`)

**CoinEdu** is a full-stack financial education and learning platform built with **React 19**, **TypeScript**, **Vite 8**, **Tailwind CSS 4**, **Node.js**, **Express**, and **PostgreSQL**.

- **Production Domain**: `https://coinedu.in`
- **GitHub Repository**: `https://github.com/Puppy056/CoinEduV2`
- **Target Hosting Platform**: Domain India App Platform (Node.js PaaS) + Domain India Managed PostgreSQL

---

## 1. Architecture Overview

```text
GitHub repository (https://github.com/Puppy056/CoinEduV2)
→ Domain India App Platform
→ Node.js Express + React application
→ Domain India PostgreSQL
→ coinedu.in custom domain
```

- **Public Portal (`/`, `/courses`, `/tools`, `/resources`, `/about`, `/login`, `/register`, `/forgot-password`, `/reset-password`)**:
  - Course catalogue across 5 core categories (Personal Finance, Investing Fundamentals, Business & Economics, Financial Markets, Financial Literacy)
  - 9 interactive mathematical financial calculators (Percentage, Profit & Loss, Simple Interest, Compound Interest, EMI, SIP, Investment Return / CAGR, Inflation, Currency Converter)
  - Educational articles, financial glossary, and live learning events schedule
- **Student Portal (`/student`, `/student/courses/:courseId`)**:
  - Course enrolment, structured chapter & lesson player (safe Markdown rendering), interactive quizzes with instant explanations, spaced-repetition flashcards, progress tracking, and student community Q&A
- **Admin Portal (`/admin`, `/admin/bootstrap`)**:
  - Role-based access control (`SUPER_ADMIN` and granular `ADMIN` permissions: `canManageCourses`, `canManageQuizzes`, `canManageStudents`, `canManageAdmins`, `canManageResources`)
  - Full CRUD for categories, courses, chapters, lesson content, quizzes, questions, flashcards, live events, educational articles, and glossary terms
  - Community report moderation queue and single-use 30-minute password reset link generator

---

## 2. Runtime & Package Management Requirements

- **Node.js**: `>=22.12.0` (compatible with Vite 8 and native TypeScript test runner support)
- **Package Manager**: `npm@10.9.9`
- **Lockfile**: Standardized on `package-lock.json` (`npm ci` supported for deterministic builds)

Install dependencies cleanly:

```bash
npm ci
```

---

## 3. Build, Start, and Verification Commands

| Command | Description |
| :--- | :--- |
| `npm run dev` | Starts the development server (`tsx server.ts`) with Vite middleware on `http://localhost:3000`. |
| `npm run build` | Runs `npm run build:client` (`vite build` → `dist/`) and `npm run build:server` (`esbuild` → `dist-server/server.js`). |
| `npm start` | Starts the compiled production server (`node dist-server/server.js`), binding to `0.0.0.0` on `process.env.PORT` (default `3000`). |
| `npm run lint` | Runs TypeScript type-checking (`tsc --noEmit`). |
| `npm test` | Runs the automated unit and isolated integration test suites (`pgConfig`, `pgAdapter`, `security`, `api.integration`, `financialCalculators`, `usernameValidation`). |

---

## 4. Database & Environment Configuration

Copy `.env.example` to `.env` for local configuration (never commit `.env`):

```bash
cp .env.example .env
```

### Production Environment Variables (Domain India App Platform)

- **Automatically Provided by Domain India**:
  - `PORT` — Injected automatically by the App Platform container runtime.
  - `DATABASE_URL` — Injected automatically by Domain India Managed PostgreSQL.
- **Configured by Application Owner in Domain India Dashboard**:
  - `NODE_ENV=production`
  - `APP_URL=https://coinedu.in` (use temporary App Platform URL during initial testing before custom domain attachment)
  - `SESSION_SECRET` — Mandatory in production; must be at least 32 characters.
  - `INITIAL_ADMIN_BOOTSTRAP_SECRET` — Mandatory in production for one-time Super Admin creation at `/admin/bootstrap` (minimum 32 characters; remove after claiming the initial Super Admin account).
  - `INITIAL_ADMIN_EMAIL` — Optional email restriction for `/admin/bootstrap`.
- **Optional Google OAuth 2.0**:
  - `GOOGLE_CLIENT_ID`, `GOOGLE_CLIENT_SECRET`, `GOOGLE_REDIRECT_URI` (`https://coinedu.in/api/auth/google/callback`).

### Non-Destructive PostgreSQL Initialization & Health Check

- On startup, `src/server/pgAdapter.ts` connects via `process.env.DATABASE_URL` and applies `migrations/001_initial_schema.sql` non-destructively (`CREATE TABLE IF NOT EXISTS` / `ALTER TABLE ... ADD COLUMN IF NOT EXISTS`). Existing records are never overwritten or dropped.
- In `NODE_ENV=production`, PostgreSQL is mandatory (no silent local JSON fallback).
- Health check endpoint: `GET /api/health` returns HTTP `200` (`{"status":"ok","database":{"provider":"postgresql","connected":true,"configured":true}}`) when PostgreSQL is connected, or HTTP `503` (`"status":"degraded"`) if disconnected in production.

---

## 5. Deployment to Domain India App Platform

See **[DEPLOYMENT.md](./DEPLOYMENT.md)** for the complete step-by-step guide covering:
1. Connecting `https://github.com/Puppy056/CoinEduV2` (`main` branch) in Domain India App Platform
2. Configuring environment variables and using **Deploy Now**
3. Verifying `/api/health` and completing one-time Super Admin setup at `/admin/bootstrap`
4. Attaching and verifying the `https://coinedu.in` custom domain with automatic SSL
