# Context of the app

**Project name** : Panneaux Libres
**Core Architecture** : A containerized (Docker) SvelteKit website deployed on GCP Cloud Run.
**Technologies used** : Svelte kit, Supabase, Docker, Terraform, Github Actions, GCP Cloud Run

French-language PWA: signed-in users see the "panneaux" of their own city on a Leaflet map and
toggle their status. Access to a city is granted by invitation only.

## Rules that are not obvious from the code

- **Env vars** are declared in `src/env.ts` and read from `$app/env/public`. Never use `$env/*` or
  `import.meta.env`.
- **There is no `svelte.config.js`** (SvelteKit 3): the adapter is configured in `vite.config.ts`.
- **Svelte 5 runes only** — `$state`, `$derived`, `$props`, `$effect`. No stores, no `export let`.
- **RLS is the authorization layer.** Never widen a policy or a grant to make a client query work —
  add a policy or a `SECURITY DEFINER` RPC in a new migration instead.
- **`invitations` has no SELECT policy on purpose.** It is read through the `check_invitation` and
  `claim_invitation` RPCs only; do not add a SELECT policy.
- **Profiles are created by `claim_invitation`, not by signup.** A user without a `profiles` row has
  no city and no access — that is not an error state.
- **New API routes** must be wrapped in `withAuth` (`#lib/auth.ts`) and query through
  `locals.supabase`, never a service-role client.
- **Schema changes** are new timestamped files in `supabase/migrations/`. Never edit a migration
  that already shipped: CI pushes them to production on merge to `main`.
- **UI copy is French, code/comments/identifiers are English.**

## Verify

`npm run check` (must stay at 0 errors) and `npx eslint .`. There is no test suite.

`npm run lint` fails on a Windows checkout even on untouched files: the working tree is CRLF while
Prettier expects LF. Do not reformat or re-save files to "fix" it.
