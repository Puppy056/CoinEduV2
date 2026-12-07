# CoinEdu (`coinedu.in`) — Domain India App Platform Deployment Guide

This guide documents the complete production deployment procedure for **CoinEdu** on **Domain India App Platform (PaaS)** connected to **GitHub**, **Domain India Managed PostgreSQL**, and the **`https://coinedu.in`** custom domain.

---

## 1. Deployment Architecture

```text
GitHub repository (https://github.com/Puppy056/CoinEduV2)
→ Domain India App Platform (Node.js PaaS)
→ Node.js Express + React application (npm run build → npm start)
→ Domain India PostgreSQL (managed DATABASE_URL)
→ coinedu.in custom domain (with automatic SSL)
```

- **Repository**: `https://github.com/Puppy056/CoinEduV2`
- **Branch**: `main`
- **Node.js Runtime Requirement**: `>=22.12.0` (`package.json` `engines.node`)
- **Package Manager**: `npm@10.9.9` (`package-lock.json` is committed; `npm ci` is supported)
- **Production Build Script**: `npm run build`
  - Builds the React + TypeScript + Vite frontend into `dist/`
  - Bundles the Express + TypeScript backend into `dist-server/server.js`
- **Production Start Script**: `npm start` (`node dist-server/server.js`)
  - Reads `process.env.PORT` and binds to `0.0.0.0`
  - Serves `dist/` static assets and SPA routes when `NODE_ENV=production`

---

## 2. Environment Variables on Domain India App Platform

### System-Provided Variables (Provided Automatically by Domain India)

Do **not** manually set or override these in the Domain India App Platform dashboard:

| Variable | Source | Purpose |
| :--- | :--- | :--- |
| `PORT` | Automatically injected by Domain India App Platform | HTTP port the Express server binds to on `0.0.0.0`. |
| `DATABASE_URL` | Automatically injected when Domain India Managed PostgreSQL is attached | Full PostgreSQL connection string consumed by `src/server/pgAdapter.ts`. |

### Required Variables (Configure in Domain India App Platform Dashboard)

Configure the following variables in your application's **Environment Variables** section on Domain India App Platform:

| Variable | Required | Value / Instructions |
| :--- | :--- | :--- |
| `NODE_ENV` | **Required** | Set to `production`. Enables production static bundle serving (`dist/`), enforces PostgreSQL persistence, and activates production security validations. |
| `APP_URL` | **Required** | Must match your active public origin (no trailing slash). During initial testing before connecting your custom domain, set this to your temporary Domain India App Platform URL; update it to `https://coinedu.in` once the custom domain is active. |
| `SESSION_SECRET` | **Required** | High-entropy random string of **at least 32 characters** used to sign and verify session tokens. In production, startup fails immediately if `SESSION_SECRET` is missing or shorter than 32 characters. Generate with: `node -e "console.log(require('crypto').randomBytes(32).toString('hex'))"` |
| `INITIAL_ADMIN_BOOTSTRAP_SECRET` | **Required for initial setup** | One-time secret of **at least 32 characters** required to claim the initial Super Administrator account at `/admin/bootstrap` in production. **Remove this variable from Domain India's environment variables immediately after creating the first Super Admin.** |
| `INITIAL_ADMIN_EMAIL` | Recommended | Optional email restriction for `/admin/bootstrap` (e.g. your administrator email address). When set, only this email can claim the initial Super Admin account. |

### Optional Variables (Google OAuth 2.0 & Database TLS)

| Variable | Required | Value / Instructions |
| :--- | :--- | :--- |
| `GOOGLE_CLIENT_ID` | Optional | Google OAuth 2.0 Web Client ID. If omitted, email/password sign-in remains active and Google Sign-In disables gracefully. |
| `GOOGLE_CLIENT_SECRET` | Optional | Google OAuth 2.0 Web Client Secret. |
| `GOOGLE_REDIRECT_URI` | Optional | Defaults to `${APP_URL}/api/auth/google/callback` (`https://coinedu.in/api/auth/google/callback`). If enabling Google OAuth in Google Cloud Console, register `https://coinedu.in` as an Authorized JavaScript Origin and `https://coinedu.in/api/auth/google/callback` as an Authorized Redirect URI. |
| `DATABASE_SSL` | Optional | Leave **unset** by default. `pgAdapter.ts` automatically respects `?sslmode=require` in `DATABASE_URL`. Only set `DATABASE_SSL=true` or `DATABASE_SSL=false` if your PostgreSQL instance explicitly requires overriding TLS detection. |

---

## 3. Step-by-Step Deployment on Domain India App Platform

1. **Create a New Application**
   - Log in to your **Domain India App Platform** dashboard and create a new Node.js application, attaching your Domain India Managed PostgreSQL database so `DATABASE_URL` is provisioned automatically.
2. **Open the GitHub Configuration**
   - Navigate to the **GitHub** integration tab inside your Domain India App Platform application.
3. **Connect Repository**
   - Repository URL: `https://github.com/Puppy056/CoinEduV2`
4. **Select Branch**
   - Branch: `main`
5. **Save & Connect the Repository**
   - Confirm the repository and branch binding.
6. **Configure Required Environment Variables**
   - Open the **Environment Variables** section and set `NODE_ENV=production`, `APP_URL` (your temporary App Platform URL initially, or `https://coinedu.in`), `SESSION_SECRET` (32+ characters), `INITIAL_ADMIN_BOOTSTRAP_SECRET` (32+ characters), and optionally `INITIAL_ADMIN_EMAIL`.
   - Do **not** manually add `PORT` or `DATABASE_URL`.
7. **Click "Deploy Now"**
   - In the Domain India GitHub tab, click **Deploy Now** to trigger the build (`npm ci` / `npm install` → `npm run build`) and launch the server (`npm start`).
   - **Important Note on Redeployments**: Pushing new commits to GitHub alone does **not** automatically redeploy the application unless a deploy-token CI workflow is configured. Whenever you push updates to `main`, open the Domain India GitHub tab and click **Deploy Now** (do not commit a deploy token inside the repository).
8. **Watch the Deployment Logs**
   - Monitor the build and runtime logs in the dashboard. Confirm that:
     - `vite build` creates `dist/index.html` and client assets.
     - `esbuild` creates `dist-server/server.js`.
     - PostgreSQL connects (`CoinEdu PostgreSQL connected via DATABASE_URL (...)`).
     - Express logs: `CoinEdu platform server listening on http://0.0.0.0:<PORT>`.
9. **Verify Application Startup & PostgreSQL Health**
   - Open `https://<your-app-url>/api/health` in your browser or run:
     ```bash
     curl -i https://<your-app-url>/api/health
     ```
   - Verify it returns **HTTP 200** with:
     ```json
     {
       "status": "ok",
       "database": {
         "provider": "postgresql",
         "connected": true,
         "configured": true
       }
     }
     ```
   - If PostgreSQL is disconnected in production, `/api/health` returns **HTTP 503** with `"status": "degraded"`.
10. **Provision the Initial Super Administrator (`/admin/bootstrap`)**
    - Visit `https://<your-app-url>/admin/bootstrap`.
    - Enter your Administrator Full Name, Administrator Email (matching `INITIAL_ADMIN_EMAIL` if configured), a strong password (8+ characters), and your 32+ character `INITIAL_ADMIN_BOOTSTRAP_SECRET`.
    - Submit the form to create the primary `SUPER_ADMIN` account.
    - Once created, `/api/auth/bootstrap-admin` is **permanently locked**.
    - **Security Cleanup**: Remove `INITIAL_ADMIN_BOOTSTRAP_SECRET` from Domain India's Environment Variables after bootstrap succeeds.
11. **Test Student Registration, Login, and Both Portals**
    - Register a student account at `/register` and test login at `/login`.
    - Verify the **Student Portal** (`/student`): course enrolment, lesson player, quizzes, flashcards, and community Q&A.
    - Verify the **Admin Portal** (`/admin`): dashboard metrics, course/chapter/lesson/quiz/flashcard management, resources/glossary/events management, community moderation queue, student management, and account recovery link generation.

---

## 4. PostgreSQL Migration & Data Persistence Behavior

- On startup (`dbEngine.initialize()`), `src/server/pgAdapter.ts` reads `process.env.DATABASE_URL` and idempotently executes `migrations/001_initial_schema.sql` using `CREATE TABLE IF NOT EXISTS` and non-destructive `ALTER TABLE ... ADD COLUMN IF NOT EXISTS`.
- **Zero Destructive Operations**: No `DROP TABLE`, `TRUNCATE`, or automatic schema resets ever run. Existing user accounts, administrator permissions, courses, chapters, lessons, quizzes, flashcards, student progress, and community discussions are always preserved across restarts and redeployments.
- **No Production JSON Fallback**: In `NODE_ENV=production`, PostgreSQL is mandatory. The server will fail fast on startup rather than silently falling back to local JSON storage if `DATABASE_URL` is missing or unreachable.

---

## 5. Connecting the Custom Domain (`https://coinedu.in`)

After verifying that your initial deployment on Domain India App Platform is healthy:

1. **Open the Domains Section in Domain India App Platform**
   - In your application dashboard, open the **Domains** tab and add `coinedu.in` (and `www.coinedu.in` if desired) to the application first.
2. **Copy the Exact TXT Verification Record**
   - Domain India's dashboard will display a domain ownership **TXT verification record**. Copy the exact host/name and value from the dashboard and add it to your DNS zone for `coinedu.in`.
3. **Copy the Exact Traffic-Routing DNS Records**
   - Copy the exact traffic-routing records displayed in your Domain India App Platform dashboard:
     - For the root domain (`coinedu.in`), use the exact **A** record(s) (or ALIAS/ANAME record) provided by the dashboard.
     - For `www.coinedu.in`, use the additional **CNAME** or **A** record provided by the dashboard.
   - Never guess or reuse placeholder IP addresses—always use the exact values shown in your Domain India dashboard.
4. **Verify Domain & Automatic SSL Provisioning**
   - Click verify in the Domain India Domains tab once DNS propagates.
   - Domain India automatically provisions and renews the SSL/TLS certificate for `https://coinedu.in` after domain verification succeeds.
5. **Finalize `APP_URL`**
   - Ensure `APP_URL=https://coinedu.in` is set in your Domain India Environment Variables and trigger a redeploy if `APP_URL` was previously set to the temporary App Platform hostname.
