# CoinEdu (`coinedu.in`) — Domain India App Developer Hosting Deployment Guide

This guide describes how to deploy **CoinEdu** as a unified full-stack Node.js + Express + React + PostgreSQL application on **Domain India App Developer (cPanel / Phusion Passenger)** hosting.

---

## 1. Architecture Overview

- **Single Compiled Node.js Application**:
  - `npm run build` builds the React frontend (`dist/`) and bundles the TypeScript backend into plain ESM JavaScript (`dist-server/server.js`).
  - `app.js` at the repository root boots `dist-server/server.js` cleanly under **Phusion Passenger** without requiring `tsx` or TypeScript runtime compilation in production.
- **PostgreSQL Persistence via `DATABASE_URL`**:
  - Connects via `pg.Pool` using `process.env.DATABASE_URL`.
  - Applies `migrations/001_initial_schema.sql` idempotently (`CREATE TABLE IF NOT EXISTS`, `ALTER TABLE ... ADD COLUMN IF NOT EXISTS`) on startup without dropping or overwriting existing records.
  - Uses PostgreSQL transactional advisory locks (`pg_advisory_xact_lock`), version checks across workers, and awaited writes so multiple Phusion Passenger workers stay consistent and never lose committed changes.
  - In production (`NODE_ENV=production`), CoinEdu fails fast if `DATABASE_URL` is missing or unreachable instead of silently falling back to a local JSON file (unless `ALLOW_LOCAL_FALLBACK=true` is explicitly set).

---

## 2. Step-by-Step Domain India cPanel Setup

### Step A — Create the PostgreSQL Database
1. Open **cPanel → PostgreSQL Databases**.
2. Create a database (e.g., `cpaneluser_coinedu`) and a database user with a strong password.
3. Add the user to the database with **ALL PRIVILEGES**.
4. Construct your `DATABASE_URL`:
   ```text
   postgresql://<db_user>:<url_encoded_password>@localhost:5432/<db_name>
   ```
   *(If the password contains special characters like `@`, `#`, `%`, or `/`, URL-encode them first.)*

### Step B — Import from GitHub
1. In **cPanel → Git™ Version Control** (or via SSH), clone your GitHub repository into your application directory (for example `/home/<cpaneluser>/coinedu`).
2. Confirm no `.env` or `data/*.json` files were committed.

### Step C — Configure Node.js App in cPanel (Phusion Passenger)
1. Open **cPanel → Setup Node.js App → Create Application**.
2. Configure:
   - **Node.js version**: `20.x` or `22.x`
   - **Application mode**: `Production`
   - **Application root**: your cloned directory (e.g., `coinedu`)
   - **Application URL**: `coinedu.in`
   - **Application startup file**: `app.js` (or `dist-server/server.js`)
3. Add these **Environment Variables** in the cPanel Node.js panel:

```env
NODE_ENV=production
APP_URL=https://coinedu.in
DATABASE_URL=postgresql://<db_user>:<password>@localhost:5432/<db_name>
DATABASE_SSL=false
SESSION_SECRET=<generate-a-64-character-random-hex-string>

# Optional: First-time Super Admin setup restriction (remove INITIAL_ADMIN_BOOTSTRAP_SECRET after setup)
INITIAL_ADMIN_EMAIL=admin@coinedu.in
INITIAL_ADMIN_BOOTSTRAP_SECRET=<generate-a-32-character-one-time-secret>

# Optional: Enable "Continue with Google" OAuth 2.0
# Add Authorized Redirect URI in Google Cloud Console: https://coinedu.in/api/auth/google/callback
GOOGLE_CLIENT_ID=<your-google-client-id>
GOOGLE_CLIENT_SECRET=<your-google-client-secret>
GOOGLE_REDIRECT_URI=https://coinedu.in/api/auth/google/callback
```

> **Note:** Leave `PORT` managed by Phusion Passenger/cPanel (CoinEdu reads `process.env.PORT` automatically). If your PostgreSQL database is hosted externally with TLS required, set `DATABASE_SSL=true`.

### Step D — Install Dependencies & Build
Run inside your application root (via cPanel **Run NPM Install** + SSH terminal, using the Node virtual environment path shown in cPanel):

```bash
npm install
npm run build
```

Then click **Restart** in cPanel → *Setup Node.js App*.

---

## 3. Initial Super Admin Setup (One-Time)

1. Visit `https://coinedu.in/admin/bootstrap`.
2. Enter your administrator full name, email (matching `INITIAL_ADMIN_EMAIL` if set), strong password (minimum 8 characters), and `INITIAL_ADMIN_BOOTSTRAP_SECRET` (if configured).
3. Submit to create your `SUPER_ADMIN` account.
4. Once a `SUPER_ADMIN` exists, `/api/auth/bootstrap-admin` is **permanently locked**. Remove `INITIAL_ADMIN_BOOTSTRAP_SECRET` from cPanel environment variables after completing setup.

---

## 4. Post-Deployment Verification Checklist

1. **HTTPS / SSL**: Ensure AutoSSL / Let's Encrypt is active on `https://coinedu.in` (required for `Secure` session cookies and Google OAuth).
2. **PostgreSQL Health Check**: Open `https://coinedu.in/api/health` and confirm:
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
3. **Auth & Persistence Smoke Test**:
   - Register a test student account, enrol in a course, restart the Node.js app in cPanel, and confirm the account and enrolment persist in PostgreSQL.
   - Sign in as `SUPER_ADMIN` at `/admin` and verify course/quiz/event/resource management and permissions.
4. **Google OAuth Check** (if configured):
   - Test **Continue with Google** on `/login` and confirm redirect back to `https://coinedu.in/api/auth/google/callback` completes cleanly.
