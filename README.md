# XNOVA City

A playable 3D metaverse built with TanStack Start, React, React Three Fiber and Lovable Cloud. The same citizen, movement rules, outfits and gear work in the city, HoloMall, Boutique, published rooms and the Memexcorp Museum.

## Run and build

Use Bun so the committed lockfile and application build stay in sync:

```sh
bun install
bun run dev
```

The development server runs on the port provided by the environment. Do not hardcode a localhost address into application links.

```sh
oj typecheck -b --noEmit
bunx vitest run --maxWorkers=2
bun run build
```

`bun run build` creates the normal Lovable-compatible production build. Publish from the Lovable editor to deploy the application and its server functions.

## Vercel build

Connect the repository to Vercel and use:

```sh
bun run build
```

Vercel sets `VERCEL=1`, so `vite.config.ts` selects Nitro's Vercel output automatically. To reproduce that build outside Vercel:

```sh
bun run build:vercel
```

The output is `.vercel/output`; this is a full-stack deployment, not a static SPA. Do not add SPA rewrites or change the output directory.

Set `VITE_SUPABASE_URL`, `VITE_SUPABASE_PUBLISHABLE_KEY`, `VITE_SUPABASE_PROJECT_ID`, `SUPABASE_URL`, `SUPABASE_PUBLISHABLE_KEY`, `OPENSEA_API_KEY` and `PRINTIFY_API_TOKEN` in the deployment environment. The last two are server-only secrets and must never receive a `VITE_` prefix.

`vercel.json` forwards `/__l5e/assets-v1/*` model and texture requests to this project's Lovable deployment (`xnova-metaverse.lovable.app`), so Vercel can use the same hosted assets. Managed Google/Lovable OAuth still uses Lovable-hosted infrastructure and requires its corresponding OAuth proxy for independent Vercel deployments. For managed social sign-in without extra infrastructure, publish through Lovable. The in-phone Lovable/Vercel selector opens the external XNOVA apps; it does not switch this app's backend or hosting.

## Player, movement and shared world code

- `src/assets/models/player.glb.asset.json` — hosted boy GLB with the original idle, walk, sprint, jump and interaction clips.
- `src/assets/models/player-girl.glb.asset.json` — hosted girl GLB with the same clip contract.
- `src/game/HumanAvatar.tsx` — clones and normalizes the GLBs, owns per-citizen materials and plays their animations.
- `src/game/robot/` — procedural robot geometry, palette and keyframed animation clips.
- `src/game/Avatar.tsx` — the single character switch, transform effect and player-specific gear selection used by every world.
- `src/game/Accessories.tsx` and `src/game/accessories.ts` — hats, glasses, colors and validation.
- `src/game/CitizenEditor.tsx` and `src/game/GearPicker.tsx` — phone Character screen for character, clothes and gear.
- `src/game/sim.ts` — pure player acceleration, camera-relative movement, sprinting, jumping, collision and ground rules.
- `src/game/input.ts` — keyboard, joystick, touch drag and safe gamepad input.
- `src/game/PlayerRig.tsx` — advances movement and the follow camera.
- `src/game/Multiplayer.tsx` — shared presence and the same look packet for remote citizens.

Models and textures are loaded through committed Lovable asset pointers in `src/assets/`; no local model directory or manually copied public model files are required. Source and license notes are in `src/assets/models/CREDITS.md`.

## Routes and areas

- `/` — XNOVA City, multiplayer plaza, cars, NOVA help robot, NFT gallery, shop doors and phone.
- `/mall` — HoloMall flagship using the live store catalog.
- `/boutique` — reusable Boutique template using the same live catalog and player character.
- `/museum` — playable Memexcorp Museum.
- `/create` — room/game template creator, including HoloMall and Boutique templates.
- `/create/$id` — owner editor for an existing room.
- `/room/$id` — published or owner-accessible room player.
- `/auth` — Google, Lovable and email sign-in.
- `/auth/callback` — public OAuth completion route; it validates the returned user before entering the city.

The phone contains Character, Phone, Messages, Community, Games, Shops, Worlds, Studio, Map, XNOVA Apps, About, Profile and Settings. XNOVA Apps includes the supplied Lovable/Vercel deployment pairs; a platform with no supplied address is marked unavailable instead of redirecting to a mock page.

## Backend and external services

Lovable Cloud owns accounts, profiles, rooms, friendships, messages, calls and private profile photos. Server functions provide the live Printify catalog, OpenSea lookups and safe embed checks. Product checkout opens the real store. No API credentials are stored in room JSON or browser code.
