# README

## Supabase setup

1. Start Docker
2. cd apps/site && npx supabase start

## Local authentication

Use magic email login and go to `localhost:54324` to login.

## Stripe

Refer to `./stripe-docs.md` for more information.

## Local environment

Keep service credentials in the ignored `.env.local` file. Get the Supabase URL
and keys from the project's API settings and Stripe keys from the developers
dashboard. Use a test webhook secret for local Stripe events.

```dotenv
NEXT_PUBLIC_SUPABASE_URL=
NEXT_PUBLIC_SUPABASE_ANON_KEY=
SUPABASE_SERVICE_ROLE_KEY=
NEXT_PUBLIC_STRIPE_PUBLISHABLE_KEY=
STRIPE_SECRET_KEY=
STRIPE_WEBHOOK_SECRET=
GITHUB_TOKEN=
STUDIO_JWT_SECRET=
```
