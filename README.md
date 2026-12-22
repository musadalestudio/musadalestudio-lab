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
- `src/pages/Home.tsx`: also holds the Forms and Placeholder tabs once you're logged in
- `src/pages/forms/`: the forms builder (list, editor, responses, and the public fill-in page at `/f/:id`)
- `src/lib/forms.ts`: every database call for forms, in one place
- `src/index.css`: every color and size in one place

## Database

Changes go in as migrations in `supabase/migrations/`, one file per change,
and are applied to the lab project in the same order.

- `lab_access`: who can be in the lab: one owner, plus emails the owner
  invites. Only the owner can read or change it.
- `profiles`: one row per lab account (name). Made by a trigger when someone
  signs up. Row Level Security: you can read and update only your own row.
- `forms`: title, description, questions (a JSON list), draft or published.
  Each form has a short link code and an access level: anyone with the link,
  or only added emails. Only the owner sees and edits their forms. People
  filling in a form never read the table: they open and submit it through two
  database functions (`open_form`, `submit_form`) that check the access level
  and show only the questions.
- `form_responses`: answers sent to a form, with the person's email on
  invite-only forms. Only the form's owner can read or delete them.

## Shared forms

A published form opens at `/f/<code>` on the same site. That page shows only
the form: no lab header, no other forms, no responses.

The lab's front door is at `/studio` (set in `src/lib/door.ts`). Anyone
without a lab account sees a blank white page everywhere else. See `DEPLOY.md` for
putting the site online.

## How we ship

feature branch → pull request into `staging` → pull request into `main` when
we say ship it. `main` is what people see.
