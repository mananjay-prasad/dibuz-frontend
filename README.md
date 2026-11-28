# DIBUZZ Digital

React and Vite site backed by Supabase.

## Run locally

1. Set `VITE_SUPABASE_URL` and `VITE_SUPABASE_ANON_KEY` in `.env`.
2. Install dependencies with `npm install`.
3. Start the development server with `npm run dev`.

## Deploy

- **Vercel / Netlify:** use `npm run build` as the build command and `dist` as the output directory. Set `VITE_SUPABASE_URL` and `VITE_SUPABASE_ANON_KEY` in the host's environment-variable settings, then redeploy.
- **GitHub Pages:** the included Actions workflow builds and deploys the site from `main` at `https://mananjay-prasad.github.io/dibuzz-digital/`. Add repository Actions secrets named `VITE_SUPABASE_URL` and `VITE_SUPABASE_ANON_KEY` before the build runs.

Use only Supabase's public/anon key in browser builds. Never add the service-role key to frontend environment variables.

## Supabase setup

Create the owner account in Supabase Authentication first, using `mananjayprasad7@gmail.com`, then run `supabase_setup.sql` in the Supabase SQL Editor. The script keeps existing course and internship rows, links Auth users to profiles, removes the legacy plaintext profile password column, and adds role-based row security. It grants the existing owner account the trusted admin role. If you create that Auth user later, run the SQL script again to promote it.

User invites and account disabling belong in Supabase Authentication. Admin status is stored in trusted Auth app metadata, not in a client-editable profile field.

## Payment status

Checkout currently runs as a demo flow. It does not connect to a payment provider and does not collect money. Revenue shown in the admin panel is demo checkout data.
