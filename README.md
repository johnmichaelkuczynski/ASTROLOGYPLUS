# 🔥 Personality Insights

*An AI-Powered Astrological & Personality Assessment Platform — From Big Five to True Flame Compatibility*

---

## 🧠 Overview

Personality Insights is a full-stack, single-user-ready web application that delivers deep personality and compatibility assessments powered by OpenAI GPT-4. Users sign in with Google, choose from 12 distinct test types, and receive real-time AI-generated analysis tailored to their responses.

Tests range from classic psychological frameworks (Big Five, MBTI, Enneagram, DISC, 16PF) to astrological profiling, career aptitude (Holland Code, CPI, Clifton Strengths), and the flagship **True Flame** romantic compatibility assessment.

---

## 🌟 What It Does

- **12 Personality Test Types** — Big Five, MBTI, Enneagram, DISC, 16PF, Holland Code, CPI, Clifton Strengths, Temperament Theory, Astrological, Comprehensive, and True Flame
- **Flexible Test Lengths** — Mini (1 question), Short (5), Medium (10), Long (25), and Comprehensive (50) modes
- **Live AI Question Generation** — GPT-4 generates contextually adaptive questions based on all prior responses in the session
- **Per-Response AI Analysis** — Every answer receives trait analysis, evidence quotes, and an overall summary
- **True Flame Compatibility** — Dedicated romantic profile assessment including ideal partner traits, complementary qualities, growth areas, and compatibility reasoning
- **Google OAuth Login** — Secure, passwordless sign-in via Google account
- **Persistent Results** — All test completions stored in Neon PostgreSQL; results accessible from the home dashboard
- **Astrological Profile** — Birthday-based zodiac/sun/moon/ascendant info stored per user
- **Email Preferences** — Configurable immediate, daily, and weekly result delivery settings
- **Planetary Chart Visualization** — Visual astrological chart component on the results dashboard

---

## ⚙️ Technical Features

- **GPT-4 Adaptive Engine** — Each question is generated with full prior-response context, ensuring no two test sessions are alike and that follow-up questions probe deeper based on what the user has already revealed
- **Drizzle ORM + Neon Postgres** — Type-safe schema defined once in `shared/schema.ts` and shared between frontend and backend; no schema drift
- **Google OAuth via Passport.js** — `passport-google-oauth20` strategy; session-persisted with `express-session` backed by `memorystore`; no passwords stored
- **TanStack Query v5** — All frontend data fetching uses React Query with strongly typed query keys; mutations auto-invalidate relevant caches
- **Zod Validation** — All API request bodies validated with `drizzle-zod`-derived schemas before touching storage
- **Wouter Routing** — Lightweight client-side routing with protected route guards; unauthenticated users are redirected to `/auth`
- **shadcn/ui + Tailwind CSS** — Component library with full theming via `theme.json`; responsive grid layout for mobile, tablet, and desktop
- **Shared Schema** — `shared/schema.ts` defines all Drizzle table definitions, insert schemas, and TypeScript types consumed by both `server/` and `client/`

---

## 🔐 Required Secrets

- `DATABASE_URL` — Neon PostgreSQL connection string for persistent test result and user storage
- `OPENAI_API_KEY` — Required at boot; powers adaptive question generation and per-response trait analysis via GPT-4
- `GOOGLE_CLIENT_ID` — OAuth 2.0 client ID from Google Cloud Console; required for the Sign in with Google button
- `GOOGLE_CLIENT_SECRET` — OAuth 2.0 client secret; paired with `GOOGLE_CLIENT_ID` for server-side token exchange
- `SESSION_SECRET` — (optional) Signed-session cookie secret; auto-generated from `randomBytes` if not provided

---

## 🎯 Designed For

- **Self-explorers** — Anyone curious about their personality type, attachment style, or relational strengths
- **Astrology enthusiasts** — Users who want AI-enriched astrological profiling beyond static sun-sign descriptions
- **Couples & singles** — The True Flame assessment surfaces romantic compatibility insights, ideal partner traits, and growth areas
- **Developers & researchers** — Clean architecture with a shared schema, thin route layer, and pluggable storage interface makes the codebase easy to extend with new test types or analysis dimensions

---

## 🗂️ Project Structure

- `shared/schema.ts` — Single source of truth for all data models (users, test results), Zod schemas, and TypeScript types
- `server/auth.ts` — Google OAuth setup, Passport.js strategy, session configuration, `/api/user` and `/api/logout` endpoints
- `server/routes.ts` — Thin API layer for test question generation, response analysis, result submission, and email delivery
- `server/openai.ts` — GPT-4 prompt construction, question generation, and response analysis logic
- `server/storage.ts` — `IStorage` interface + `DatabaseStorage` implementation backed by Neon Postgres via Drizzle
- `server/db.ts` — Neon serverless connection and Drizzle instance
- `client/src/pages/` — `auth-page.tsx` (Google login), `home-page.tsx` (dashboard + results), `test-page.tsx` (active test)
- `client/src/components/test-interface.tsx` — Core test-taking UI: question display, response capture, progress tracking, auto-submit on final question

---

## 🚀 Google OAuth Setup

After deploying, add the following **Authorized Redirect URI** in Google Cloud Console → APIs & Services → Credentials → your OAuth 2.0 Client ID:

```
https://<your-replit-domain>/auth/google/callback
```

Also add your domain to **Authorized JavaScript Origins**:

```
https://<your-replit-domain>
```
