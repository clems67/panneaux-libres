# Panneaux Libres

A French-language web app that maps the free public notice boards ("panneaux d'affichage libres") of
a city, so people can find one to put up a poster and mark it occupied once it is used. Signed-in
users see the boards of their own city on a map and toggle their status; access is granted by
invitation.

Built with SvelteKit (Svelte 5, Tailwind CSS) and Supabase (Postgres, auth, RLS). Deployment to GCP
Cloud Run happens automatically on merge to `main`, so locally you only ever need the dev server.

## Getting started

Requires Node 26, npm and Docker.

```sh
npm install
npx supabase start        # local Postgres / Auth / Studio in Docker
npx supabase db reset     # apply the migrations in supabase/migrations
npm run dev               # http://localhost:5173
```

Create a `.env` file with the three variables the app reads (values are printed by
`npx supabase start`):

```sh
PUBLIC_SUPABASE_URL=http://127.0.0.1:54321
PUBLIC_SUPABASE_PUBLISHABLE_KEY=<publishable key>
PUBLIC_SITE_URL=http://localhost:5173
```

To generate invitation links you need an admin. After signing up in the app, grant yourself the role
in Studio (<http://127.0.0.1:54323>):

```sql
insert into public.profiles (id, role, city_id)
values ('<your auth.users id>', 'admin', 1);
```

## Before pushing

`npm run check` must report 0 errors. Schema changes belong in a new file under
`supabase/migrations/`; never edit a migration that already shipped.
