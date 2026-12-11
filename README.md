# Assignment Booking Website

Responsive React + Vite website for assignment enquiries, with a per-sheet price estimator and WhatsApp booking links.

## Run locally

```sh
npm ci
npm run dev
```

Vite serves the site at `http://localhost:5173` by default. If that port is in use, Vite selects the next available port and prints its URL in the terminal.

Run the calculator tests and production build with:

```sh
npm test
npm run build
```

## Deploy to Vercel

Import the GitHub repository into Vercel and deploy. The included `vercel.json` uses `npm ci`, `npm run build`, and the `dist` output directory.

## Secure admin and live website settings

The admin page is available at `/admin`. It uses Supabase email/password authentication, a required authenticator-app verification step (TOTP), and database row-level security. The only permitted admin email is `jainatharv2006@gmail.com`. There is no public sign-up form, and admin data cannot be read or changed without that account completing MFA.

The admin can view anonymous visit counts and a 14-day chart; change regular and peak prices, urgent and priority fees, and peak-season months; add, publish, hide, or delete customer reviews and images; and temporarily show a closure notice to website visitors. The maintenance setting hides the public website UI; it is not an access-control mechanism for private content.

### One-time Supabase setup

1. Create a Supabase project and run [`supabase/setup.sql`](supabase/setup.sql) in its SQL Editor.
2. In **Authentication > Providers > Email**, disable new user sign-ups. Create and confirm exactly one user, `jainatharv2006@gmail.com`, using **Authentication > Users**. Use a unique password stored in a password manager; do not put it in this repository.
3. Sign in at `/admin` with that account. On first sign-in, scan the displayed QR code in an authenticator app and verify its current code. MFA is required by the database policies.
4. In Vercel, add `VITE_SUPABASE_URL` and `VITE_SUPABASE_ANON_KEY` as project environment variables, using the Supabase project URL and public anon/publishable key. Redeploy after setting them. The anon key is intended to be public; never add a Supabase service-role key to `VITE_*` variables or browser code.
5. In **Authentication > Settings**, enable leaked-password protection and set sensible password/rate limits. Keep recovery codes in a secure place. Restrict who can access the Supabase and Vercel project dashboards.

The SQL setup enables row-level security, restricts admin operations to the allowlisted email with an `aal2` MFA session, and allows anonymous users to insert only minimal page-visit events. Public visit counts are approximate and can be spoofed; they are not security or billing records. Review images are limited to JPG, PNG, and WebP files up to 5 MB.

If you already ran an earlier version of the SQL setup, rerun the current [`supabase/setup.sql`](supabase/setup.sql) after updating it. It recreates the admin settings update policy without deleting existing settings or reviews.

Without the Supabase environment variables, the existing static site continues to work with its built-in default prices, but admin sign-in and live management are unavailable. For local testing, copy [`.env.example`](.env.example) to an ignored `.env.local` file and fill in the same two public Supabase values.

## Deploy to GitHub Pages

1. Push the project to a GitHub repository on the `main` branch.
2. In the repository, open **Settings > Pages** and set the build and deployment source to **GitHub Actions**.
3. The included workflow builds and deploys the site on pushes to `main`. You can also start it manually from the **Actions** tab.

The Vite configuration automatically uses the repository subpath for project Pages sites and the root path for `username.github.io` sites. Set the optional `VITE_BASE_PATH` environment variable only if you need to override it.

The `/admin` history-route rewrite is configured for Vercel. GitHub Pages does not provide that rewrite by default, so use a static-host fallback or deploy to Vercel for direct `/admin` access.
