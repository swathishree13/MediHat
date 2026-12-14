# Medi Hat
Healthcare within your reach. See `docs/DEVELOPMENT_STATUS.md` for progress.

    npm install
    cp .env.example .env
    npm run dev:web     # http://localhost:5173
    npm run dev:api     # http://localhost:4000/api/v1/health

Apply `supabase/migrations/*.sql` in the Supabase SQL editor (or the Supabase CLI).

The web app and API are in `apps/web` and `apps/api`. Apply all four Supabase migrations in order. See `docs/DEVELOPMENT_STATUS.md` for the implemented workflows, setup notes and integrations that still need credentials or implementation.
