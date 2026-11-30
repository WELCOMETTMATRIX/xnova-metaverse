<!-- LOVABLE:BEGIN -->
> [!IMPORTANT]
> This project is connected to [Lovable](https://lovable.dev). Avoid rewriting
> published git history — force pushing, or rebasing/amending/squashing commits
> that are already pushed — as it rewrites history on Lovable's side and the
> user will likely lose their project history.
>
> Commits you push to the connected branch sync back to Lovable and show up in
> the editor, so keep the branch in a working state.

## What Lovable manages

Rules outside this block are the project's own. Change the pieces below in
Lovable, not by hand. With the [Lovable MCP](https://mcp.lovable.dev)
connected, `send_message` asks Lovable to do it; otherwise ask the user to
use the editor.

- **Database.** Do not add or edit `supabase/migrations/` or `drizzle/`.
  Ask Lovable to change the schema.
- **Generated files.** Do not edit a file whose header says it is automatically
  generated.
- **AI gateway.** Keep model calls on Lovable's gateway, and keep
  `LOVABLE_API_KEY` out of browser code.
- **Connectors.** Lovable provides native connectors. `list_connectors` shows
  which are enabled; `add_connector` only returns the dashboard link. When a
  connector is enabled, calls go through the connector gateway and need
  `LOVABLE_API_KEY`. When Lovable does not provide one, users can bring their
  own key and store it in Secrets.
- **Secrets.** Lovable manages them. Do not put secret values in the repo.
<!-- LOVABLE:END -->

## XNOVA metaverse
- 3D is React Three Fiber in src/game; game routes use ssr:false because Canvas and input are browser-only.
- Movement (sim.ts) and minigame rules (rooms.ts) are pure TS with vitest tests so feel and rules stay testable.
- City layout (city.ts) and room objects feed one Solid list used by both rendering and collision, to avoid mismatches.
- Rooms live in the public.rooms table; browser client + RLS (owner writes, published rows public) — no server functions needed.
- App directories live in apps.ts and memexcorp.ts; phone reads them rather than duplicating URLs.
- SessionProvider in __root is the only auth listener.
- Friends/messages: profiles (auto-created by signup trigger), friendships, messages tables; messages only insertable between accepted friends (RLS). Phone polls threads (3s) instead of realtime to keep it simple.
- Plaza portals are generated only from published rooms (portalLayout); never render empty slots.
- Multiplayer uses one Broadcast/Presence channel per plaza or published room, up to eight admitted clients and four change-only updates/second; interpolate remote state rather than sending per frame to bound Cloud usage.
- Citizen appearance lives in profiles; profile photos use private storage with signed URLs so guests cannot read personal photos.
- Movement is gated by active text/iframe focus, not persistent browser focus handlers; this prevents a removed app from leaving controls disabled.
- The shared phone store lets app windows return to the phone; tabs stay mounted when switching or minimizing, with bounded resizing, full-screen and four-view groups.
- NFT lookups run only in nft.functions.ts with the OpenSea secret; room JSON stores public item/model metadata, never API credentials. Featured user-supplied GLBs use optimized hosted copies; GLTFLoader uses local Meshopt and cloned, normalized scenes with proximity loading.
- Remote avatars and name buttons open CitizenActions; friendship writes and recipient acceptance persist through existing owner-scoped database policies.
- Nitro selects the Vercel preset only with VERCEL=1; independent hosting still requires OAuth and asset proxy endpoints that Lovable normally supplies.
- DEV-only window.__game exposes the live city player, input, network roster/targets and teleport for movement and two-client tests; never import fresh game modules from browser checks.
- Citizens are the procedural robot in src/game/robot (ported from the user's example) with keyframed clips; emotes are pure in emotes.ts and synced via the multiplayer packet.
- Calls: each user has a number in public.phone_numbers (visible only to self/accepted friends via RLS); CallManager in __root signals over one Realtime broadcast inbox per user and media is peer-to-peer WebRTC (STUN only), ringing only for accepted friends.
- The plaza NFT gallery is built from local featured data (mergeGallery) so it never empties when OpenSea fails; NFT meshes disable frustum culling because rescaled skinned bounds are stale.
- Lighting/graphics are personal view-preferences.ts (localStorage); never broadcast or save them to rooms. Rooms show the creator's theme unless the player picks "My lighting".
- Memexcorp museum is ported under src/game/museum and served at /museum (ssr:false); the Games phone app links to it and templates.ts has a museum room template.
- Plaza store products come from printify.functions.ts via the udc_printify connector gateway (storefront shop); products open the real store in a new tab because the store refuses iframes.
- App tabs call checkEmbed (embed.functions.ts) and show an open-in-new-tab card when X-Frame-Options/CSP frame-ancestors block embedding; the check only fetches public https hosts.
- Remixes can drop the auth.users → handle_new_user trigger; verify it exists after a remix.

## Merged shopping districts (HoloMall + Boutique)
- Humans are primary (default "boy"), robot secondary; city NPC walkers are 2/3 humans in varied clothes. Human GLBs are preloaded to avoid blank frames on switch. Playable characters are robot | boy | girl (CitizenLook.character); choice lives in character-store (localStorage, mirrored to profiles.character) and syncs via the multiplayer look packet, so peers see it without extra channels.
- Avatar.tsx is the single body switch (RobotAvatar / HumanAvatar) and owns the transform burst (TransformFx + PopIn); add new characters there, not at call sites.
- HoloMall (/mall) and the Boutique (/boutique) are both templates stocked from the project's live catalog (catalogQuery, PRINTIFY_API_TOKEN server-side); no token UI in shops. Boutique maps it with fromCatalog.
- Shops show only ShopNav (Main area, Men, Women, Accessories, Back to the city, Your bag) and share the Bag/cart; visitors walk as their own citizen via game Avatar.
- Human outfit colours live in outfit-store (localStorage), edited only in the phone Robot screen; HumanAvatar tints its own cloned materials.
- Room webviews render a live iframe (WebviewPanel, drei Html transform) and fall back to an open-in-tab card when checkEmbed says framing is blocked.
- Canvases render at real devicePixelRatio (capped 2) with MSAA on high quality; avoid half-res post effects, they blur.
- Shop pages are styled by the scoped .theme-atelier class (gold/obsidian tokens + Cinzel/Jost) so the city theme stays untouched; fonts flow through --app-font-* vars.
- Plaza shop doors (ShopPortals.tsx) are walk-through (no solids) and use the same E-to-enter Near flow as the Creator Hub.
- 3D asset pointers must belong to this project; re-upload with lovable-assets when importing code from another project.
- Character transform is only in the phone's Robot screen (CitizenEditor); no city HUD switcher or hotkey, per user request.
- Hats/glasses live in the phone Character screen (GearPicker in CitizenEditor); Avatar applies the local outfit store only to your own body or previews, never to NPCs or peers.
- Museum is third-person with the player's chosen Avatar so games use the citizen's character.
- Gamepad reads are wrapped in try/catch: embedded previews forbid getGamepads and a throw in useFrame blanks the scene.
