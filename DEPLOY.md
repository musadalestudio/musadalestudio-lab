# Putting the lab online

One repo, two Vercel projects:

| Vercel project | What it is | Who sees it |
| --- | --- | --- |
| `musadale-lab` | The lab: log in, build forms, read responses | The team |
| a neutral name (your pick) | Only shared forms at `/f/<code>` | People filling in forms |

The forms site is built with `VITE_SITE=forms`, which leaves the lab out of
its code completely. Pick a name with nothing about musadale or the lab in it.

## 1. The lab

1. In Vercel: **Add New → Project**, import `musadalestudio/musadalestudio-lab`.
2. Name it `musadale-lab`. Framework: **Vite** (Vercel finds it).
3. Environment variables (copy from `.env.example`):
   - `VITE_SUPABASE_URL`
   - `VITE_SUPABASE_PUBLISHABLE_KEY`
   - `VITE_FORMS_URL` = the forms site's address from step 2, e.g. `https://your-neutral-name.vercel.app` (no slash at the end)
4. Deploy.

## 2. The forms site

1. **Add New → Project** again, import the same repo.
2. Give it the neutral name.
3. Environment variables: the same two Supabase ones, plus `VITE_SITE` = `forms`.
4. Deploy. Then go back to the lab project and make sure `VITE_FORMS_URL` matches this address, and redeploy the lab.

## 3. Tell Supabase about both addresses

Supabase dashboard → the lab project → **Authentication → URL Configuration**:

- **Site URL:** the lab's address, e.g. `https://musadale-lab.vercel.app`
- **Redirect URLs:** add both
  - `https://musadale-lab.vercel.app/**`
  - `https://your-neutral-name.vercel.app/**`

Without this, the email links (sign-up confirmations and invite-only forms) send people to the wrong place.

## 4. An email sender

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

## 5. Neutral email wording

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
