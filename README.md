# MedFlicks Tracker

An internal dashboard where the MedFlicks team can see, week by week and month by month, the work done across the three business-development roles:

| Role | What gets tracked |
|---|---|
| **College Ambassador Management** | Ambassador roster (college, city/state, university, course, year, phone, email, Instagram, referral code, status pipeline, rating, engagement, last contacted), one-tap **WhatsApp** / call, works done, students reached, sales & revenue attribution, updates/offers sent, feedback collected |
| **Content & Growth Support** | Hooks, formats, trend concepts, trending audio, creator feedback, comment-to-DM automation ideas, CTA and growth suggestions — with status (submitted → accepted → implemented) and outcome |
| **MedFlicks Originals** | Fortnightly session cadence, topic & clip selection, guests (with WhatsApp), MedFlicks editorial approval, recording/published links, views, ambassadors engaged, new leads |

Plus an **Overview** (period totals, deltas vs previous period, weekly/monthly chart, top ambassadors, follow-ups), a printable **Report** with a one-click WhatsApp-ready summary, and **Team access** management.

## Access model

- **Admin** (the business developer) — adds and edits everything. The **first account to sign up becomes admin**.
- **Team viewer** (MedFlicks team) — signs up, is approved by the admin on *Team access*, then sees everything read-only.
- **Pending** — signed up, not yet approved; sees nothing.

These rules are enforced in the database with Postgres row-level security, not just hidden in the UI. Admins can use *Preview as team* from the profile menu to see the read-only view.

## Stack

Vite + React + TypeScript + Tailwind CSS v4, Supabase (Auth + Postgres), deployed on Vercel.

## Setup

1. **Create a Supabase project** at [supabase.com](https://supabase.com) (region: Mumbai is closest for India).
2. **Create the tables:** the schema lives in [`supabase/migrations/`](supabase/migrations). With the Supabase GitHub integration connected and *Deploy to production* enabled (Project Settings → Integrations), every push to `main` applies new migrations automatically. Without the integration, paste the migration file into Supabase → *SQL Editor* → *Run* (it is safe to re-run).
3. **Keys:** Supabase → *Project Settings* → *API* → copy the Project URL and the `anon` (publishable) key into `.env.local`:
   ```
   VITE_SUPABASE_URL=https://xxxx.supabase.co
   VITE_SUPABASE_ANON_KEY=...
   ```
4. **Auth URLs:** Supabase → *Authentication* → *URL Configuration* → set *Site URL* to the deployed URL and add `http://localhost:5173` to *Redirect URLs*.
   Optional: *Authentication → Providers → Email* → turn off “Confirm email” if you don’t want teammates to confirm by email (Supabase’s built-in mailer is heavily rate-limited).
5. **Sign up first** in the deployed app with your own account — you become the admin.

## Develop

```bash
npm install
npm run dev        # http://localhost:5173
npm run build      # type-check + production build
```

Without `.env.local`, `npm run dev` runs in **demo mode** with sample data stored only in your browser (never in production builds).

## Deploy (Vercel)

Import the GitHub repo in Vercel (framework: Vite), add `VITE_SUPABASE_URL` and `VITE_SUPABASE_ANON_KEY` as environment variables, and deploy. `vercel.json` handles client-side routes. Every push to `main` redeploys.
