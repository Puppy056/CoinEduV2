# CoinEdu (`coinedu.in`)

CoinEdu is a full-stack financial education and learning platform built with React, TypeScript, Tailwind CSS, Express, and PostgreSQL.

## Platform Portals

1. **Public Portal** (`/`, `/courses`, `/courses/:slug`, `/tools`, `/resources`, `/about`, `/login`, `/register`, `/forgot-password`, `/reset-password`)
   - Course catalog with search and category filtering
   - Interactive financial calculators (Compound Interest, SIP, Savings Goal, Loan EMI, Budget 50/30/20)
   - Financial articles, guides, glossary, and scheduled live learning events
2. **Student Portal** (`/student`, `/student/courses/:courseId`)
   - Enrolment, saved courses, lesson progress tracking, and course completion metrics
   - Course player with safe Markdown rendering, timed interactive quizzes, and 3D flip flashcards with recall mastery tracking
   - Activity dashboard, community Q&A discussions, and username/profile management
3. **Admin Portal** (`/admin`, `/admin/bootstrap`)
   - Role-based access control (`SUPER_ADMIN` and permission-scoped `ADMIN`)
   - Full CRUD management for categories, courses, chapters, lesson content, quizzes & questions, flashcards, educational resources, glossary terms, live learning events, students, community moderation reports, and administrator permissions
   - Secure one-time password reset link generation for account recovery

## Requirements

- **Node.js**: `>= 20.0.0`
- **npm**: `>= 9.0.0`
- **PostgreSQL**: `>= 13` (required in production via `DATABASE_URL`)

## Local Development

```bash
npm install
cp .env.example .env
# Optional: set DATABASE_URL in .env to connect to local PostgreSQL
npm run dev
```

The development server runs on `http://localhost:3000`.

## Production Build & Startup

```bash
npm install
npm run build
NODE_ENV=production npm start
```

- `npm run build` compiles:
  - Frontend React SPA + PWA bundle into `dist/`
  - Backend Express + PostgreSQL server into `dist-server/server.js`
- `app.js` is provided at the repository root as a ready-to-use startup file for **cPanel / Phusion Passenger** (such as Domain India App Developer hosting).

## Testing & Verification

```bash
npm run lint   # TypeScript type checking
npm test       # Automated unit & integration tests
```

## Security & Data Hygiene

- Local development fallback data (`data/*.json`), build outputs (`dist/`, `dist-server/`, `dev-dist/`), and `.env*` files are excluded from Git via `.gitignore`.
- Never commit real `.env` files, `SESSION_SECRET`, `DATABASE_URL`, or Google OAuth secrets.
- See [DEPLOYMENT.md](./DEPLOYMENT.md) for step-by-step Domain India App Developer hosting setup instructions.
