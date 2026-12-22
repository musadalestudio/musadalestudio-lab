# Putting the lab online

One repo, one Vercel project, named `md-lab`. Shared form links show the
name: `https://md-lab.vercel.app/f/<code>`.

Who sees what:

- `/studio`: the lab's front door (log in, new account). Bookmark it.
- `/` and every lab page: the lab, for people with a lab account. Anyone
  else gets a blank white page.
- `/f/<code>`: a shared form, for whoever the form allows.

The door's path is set in `src/lib/door.ts`.

## Who can get into the lab

The lab is invite-only. One owner account can add and remove people in the
**People** tab, and only emails on that list can make a lab account. The owner
is set once, by hand, in Supabase → **SQL Editor** (kept out of this public repo):

```sql
insert into public.lab_access (email, role) values ('<owner email>', 'owner');
```

Also set **Authentication → Providers → Email → Minimum password length** to 8,
to match the site.

## 1. Vercel

The repo is public (Vercel's free plan can't deploy a private organization
repo). That's safe: the only key in it is the publishable one, which only
allows what the database's security rules allow. Never commit `.env.local`.

1. In Vercel: **Add New → Project**, import `musadalestudio/musadalestudio-lab`.
2. Name it `md-lab`. Framework: **Vite** (Vercel finds it).
3. Environment variables (copy from `.env.example`):
   - `VITE_SUPABASE_URL`
   - `VITE_SUPABASE_PUBLISHABLE_KEY`
4. Deploy.

## 2. Tell Supabase the address

Supabase dashboard → the lab project → **Authentication → URL Configuration**:

- **Site URL:** `https://md-lab.vercel.app`
- **Redirect URLs:** add `https://md-lab.vercel.app/**`

Without this, the email links (sign-up confirmations and invite-only forms) send people to the wrong place.

## 3. An email sender

Supabase's built-in email only reaches your own team's addresses and a few
an hour, so invite-only forms need a sender of your own.

**Free option, no domain needed: a neutral Gmail account**

1. Make a new Gmail account with a neutral name (not musadale), so invitees don't see who's asking.
2. In that Google account: turn on **2-Step Verification**, then create an **App password** (Security → App passwords).
3. Supabase → **Authentication → Emails → SMTP Settings** → turn on custom SMTP:
   - Sender email: the new Gmail address
   - Sender name: something neutral, like `Forms`
   - Host `smtp.gmail.com`, port `465`
   - Username: the Gmail address
   - Password: the app password (you type this in yourself)
4. Gmail sends up to about 500 emails a day, plenty for now.

**Later option:** Resend (or similar) with a domain you own. Nicer sender address, but the domain costs money.

## 4. Neutral email wording

Supabase → **Authentication → Emails → Templates**. Put this in both
**Confirm signup** and **Magic link** (it fits lab sign-ups and invite-only forms):

- Subject: `Confirm your email`
- Body:

```html
<h2>Confirm your email</h2>
<p>Tap the link below to confirm your email and continue.</p>
<p><a href="{{ .ConfirmationURL }}">Confirm and continue</a></p>
<p>If you didn't ask for this, you can ignore this email.</p>
```
