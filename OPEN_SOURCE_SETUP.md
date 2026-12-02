# Open-source setup and deployment

This repository intentionally contains no backend credentials. The committed `.env` file is a safe placeholder only. Do not commit `.env.local`, provider-specific secret files, or credentials.

## Local development

1. Install [Bun](https://bun.sh/) and run `bun install`.
2. Copy `.env.example` to `.env.local`.
3. Configure the Supabase values for a backend project you own or are authorized to use. The application needs `VITE_SUPABASE_URL` and `VITE_SUPABASE_PUBLISHABLE_KEY` for browser access. The project ID is optional for app runtime unless a specific deployment integration requires it.
4. Start the app with `bun run dev`.

The Supabase URL, project ID, and publishable/anon key are public client configuration, not authorization secrets. Access control must be enforced by Supabase Row Level Security and backend policies. Never use a service-role key or other privileged credential in a `VITE_*` variable or browser code.

## Deployment and optional integrations

Set only the variables required by the features and hosting environment you choose. Configure private values in your hosting provider's secret/environment-variable settings, not in Git. Server-side integrations may require `SUPABASE_SERVICE_ROLE_KEY`, `OPENSEA_API_KEY`, or `PRINTIFY_API_TOKEN`; do not provide these unless you operate the corresponding trusted server-side functionality. Never expose those values to client bundles.

Lovable-managed databases, secrets, and connectors should be configured through Lovable. Do not add or modify database migrations as part of this setup. If you deploy independently, you must supply and secure your own backend and integration configuration; a public repository does not include access to the original project's services.

## Before publishing

- Confirm `.env`, `.env.local`, and all provider secret files are ignored by Git.
- Review the repository and deployment settings for credentials before making it public.
- Removing a value from the current files does not remove it from existing Git history. Do not rewrite published history for this Lovable-connected project. If an actual private credential was ever committed, revoke/rotate it with its provider and review GitHub's secret-scanning alerts.
