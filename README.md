# Welcome to your Lovable project

This project was built with [Lovable](https://lovable.dev).

## Build with Lovable

Open your project in the [Lovable editor](https://lovable.dev) and keep building.

- **Ship faster**: describe what you want to build and Lovable handles the code.
- **Stay in sync**: connect the project to GitHub and every change made in Lovable is committed straight to your repository.
- **Full ownership**: this code is yours. Push to your repository and your changes sync back into Lovable, ready for your next prompt.

## Development

Prefer working locally? You need Node.js and npm — [install with nvm](https://github.com/nvm-sh/nvm#installing-and-updating).

```sh
git clone <this-repository-url>
cd <repository-name>
npm i
npm run dev
```

## Built with

- TanStack Start
- TypeScript
- React
- Tailwind CSS

## Hosting XNOVA

### Lovable
Use **Publish → Publish changes** to deploy the current app, server functions and asset pointers. Database data is shared between preview and published versions.

### Vercel
Connect this repository to Vercel, choose **Other**, and use `bun run build`. Nitro selects the Vercel preset when Vercel sets `VERCEL=1`, producing `.vercel/output`; do not configure SPA rewrites or a static-only output directory. For a local Vercel deployment build, also set `VERCEL=1`.

Set the existing public `VITE_SUPABASE_URL`, `VITE_SUPABASE_PUBLISHABLE_KEY` and `VITE_SUPABASE_PROJECT_ID` values in Vercel, and server-only `SUPABASE_URL`, `SUPABASE_PUBLISHABLE_KEY`, and `OPENSEA_API_KEY`. Never prefix the OpenSea secret with `VITE_`. The app uses owner-scoped access and does not need a service-role key. Add the Vercel origin ending in `/**` under Lovable Cloud **Users → Auth settings → Advanced → Redirect URLs**.

Managed Lovable/Google OAuth uses `/~oauth/initiate`, which Lovable hosts rather than this application. A separate Vercel deployment needs a supported OAuth broker/proxy arrangement for those paths; enabling the provider alone does not provide that endpoint on Vercel. Email/password, rooms, models and app windows can use the shared backend on Vercel once configured. For working managed social sign-in without additional hosting work, publish through Lovable or connect your custom domain to Lovable. Vercel deployment and its OAuth callback are not verified from this sandbox.

Asset pointers under `/__l5e/assets-v1/` also require the Lovable asset proxy. On an independently hosted deployment, serve those paths through the existing Lovable deployment or migrate the assets to a CDN you control and update the pointers. Do not assume a relative Lovable asset URL will resolve on Vercel.
