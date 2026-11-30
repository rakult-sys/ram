# LabTrack

LabTrack is a static laboratory equipment manager. Supabase provides its hosted
PostgreSQL database and authentication.

## Supabase setup

1. In Supabase, open **SQL Editor**, run [`supabase/schema.sql`](supabase/schema.sql).
2. In **Authentication → Sign In / Providers**, enable **Anonymous Sign-Ins**.
   This gives public visitors a private session so they can view only their own
   submitted reports.
3. In **Authentication → Users**, create an email/password user for the
   administrator.
4. In SQL Editor, allowlist that account's email:

   ```sql
   insert into public.admin_emails (email)
   values (lower('your-admin@example.com'))
   on conflict (email) do nothing;
   ```

5. Confirm the project URL and **publishable** key in
   [`supabase-config.js`](supabase-config.js). The provided project values are
   already configured. Publishable keys are intended for browser use. Never put
   a `service_role` key or database password in this file.

The schema enables row-level security: visitors can read equipment and submit
reports tied to their anonymous session; only allowlisted administrators can
change inventory or report statuses.

## Build, test, and deploy

```sh
npm test
npm run build
docker build -t labtrack .
```

GitHub Actions runs tests and builds the site and Docker image on pushes to
`main` and pull requests. Pushes to `main` deploy the built `dist/` site to
GitHub Pages. [`vercel.json`](vercel.json) configures the same build and output
directory for Vercel deployments connected to this repository.
