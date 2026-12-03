# Open-source setup and deployment

Private credentials belong in Lovable's environment settings, never in application code or the public repository. Lovable currently requires its generated `.env` file to remain tracked for published builds; it contains public connection settings, not private API credentials, and is not an empty placeholder. Do not edit that generated file or copy uploaded environment values into the source.

## Running on Lovable

Lovable Cloud manages the connection settings for this deployment. You do not need to create a local environment file to run the app on Lovable. Configure OpenSea and Printify credentials in Project Settings → Secrets, and publish after environment changes to update the live deployment.

The browser necessarily receives the public backend URL and publishable key. Those values identify the backend; database policies enforce access. Private API keys and privileged backend credentials must remain server-only in Lovable's managed environment.

## Local development

1. Install [Bun](https://bun.sh/) and run `bun install`.
2. For independent development outside Lovable, supply your own settings through your environment. An ignored `.env.local` based on the empty `.env.example` is optional, not required on Lovable.
3. Use a backend project you own or are authorized to use. The application needs `VITE_SUPABASE_URL` and `VITE_SUPABASE_PUBLISHABLE_KEY` for browser access. The project ID is optional for app runtime unless a specific deployment integration requires it.
4. Start the app with `bun run dev`.

The Supabase URL, project ID, and publishable/anon key are public client configuration, not authorization secrets. Access control must be enforced by Supabase Row Level Security and backend policies. Never use a service-role key or other privileged credential in a `VITE_*` variable or browser code.

## Deployment and optional integrations

Set only the variables required by the features and hosting environment you choose. Configure private values in your hosting provider's secret/environment-variable settings, not in Git. Server-side integrations may require `SUPABASE_SERVICE_ROLE_KEY`, `OPENSEA_API_KEY`, or `PRINTIFY_API_TOKEN`; do not provide these unless you operate the corresponding trusted server-side functionality. Never expose those values to client bundles.

Lovable-managed databases, secrets, and connectors should be configured through Lovable. Do not add or modify database migrations as part of this setup. If you deploy independently, you must supply and secure your own backend and integration configuration; a public repository does not include access to the original project's services.

## Before publishing

- Leave Lovable's generated public connection configuration managed by the platform. Never add private credentials to it.
- Keep `.env.local` and provider secret files out of Git; do not modify platform-managed ignore rules.
- Review the repository and deployment settings for credentials before making it public.
- Removing a value from the current files does not remove it from existing Git history. Do not rewrite published history for this Lovable-connected project. If an actual private credential was ever committed, revoke/rotate it with its provider and review GitHub's secret-scanning alerts.
