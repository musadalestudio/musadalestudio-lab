# musadale studio · lab

The studio's behind-the-scenes workshop: forms and surveys now, metrics and
marketing tools later. A website (not an app).

## Stack

- Vite + React + TypeScript
- Supabase (lab project) for sign-in and data
- Deploys as a static site (Vercel later; `vercel.json` sends every route to the app)

## Run it

```bash
cp .env.example .env.local   # Supabase URL + publishable key (safe to ship)
npm install
npm run dev                  # http://localhost:5173
```

Before calling something done: `npm run lint` and `npm run build`.

## What's here

- `src/pages/Home.tsx`: hero with the office doodle (`src/components/OfficeDoodle.tsx`)
- `src/pages/AuthPages.tsx`: log in (email, password) and new account (name, email, password)
- `src/pages/Tabs.tsx`: the Forms and Placeholder tabs (members only)
- `src/index.css`: every color and size in one place

## Database

Changes go in as migrations in `supabase/migrations/`, one file per change,
and are applied to the lab project in the same order.

- `profiles`: one row per lab account (name). Made by a trigger when someone
  signs up. Row Level Security: you can read and update only your own row.

## How we ship

feature branch → pull request into `staging` → pull request into `main` when
we say ship it. `main` is what people see.
