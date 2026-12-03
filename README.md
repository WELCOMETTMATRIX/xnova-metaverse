REMIX THIS PROJECT 
https://lovable.dev/projects/26310578-923a-458f-8aba-f1529638a62f/remix

XNOVA City
A playable, open-source 3D metaverse experience with a shared avatar system, interactive spaces, social features, and a customizable commerce layer.

Created with Lovable. Built with code. Versioned on GitHub. Deployable with Vercel or Lovable Cloud.

Remix this project in Lovable

The Remix link lets you create your own copy of the project in Lovable and customize it independently.
Overview
XNOVA City is a browser-based 3D world. A consistent citizen, movement system, outfits, and gear are shared across the city and its connected experiences—including HoloMall, Boutique, published rooms, and the Memexcorp Museum.

The project was developed through Lovable, with source control and collaboration through GitHub, and deployment support for Vercel. Character behavior, movement, and animation logic are implemented in the project code.
Highlights
Area	What it includes
3D world	Interactive city and connected environments
Player system	Shared avatar selection, movement, camera, outfits, and equipment
Character animation	Code-driven animation and animation playback for supported character models
Customization	Character editor, accessories, colors, and gear
Multiplayer	Shared presence and remote-citizen appearance data
Commerce	Live Printify catalog integration and store checkout handoff
NFT features	OpenSea data lookups and NFT gallery experiences
Room creation	Create, edit, and publish room experiences from reusable templates
Social features	Profiles, messages, friendships, and community features
Authentication	Email and supported Google/Lovable sign-in flows


Technology stack
Technology	Role
Lovable	AI-assisted project creation and development workflow
TypeScript	Application and gameplay logic
React 19	UI and component architecture
TanStack Start	Full-stack application framework
TanStack Router	File-based routing and navigation
Vite	Development server and build tooling
React Three Fiber	React renderer for Three.js and 3D scenes
Three.js	3D rendering, models, and scene utilities
Drei	Helpers and abstractions for React Three Fiber
React Three Postprocessing	Visual effects
Tailwind CSS 4	Styling
Radix UI	Accessible UI primitives
Zustand	Client-side state management
TanStack Query	Server-state and data-fetching utilities
Supabase / Lovable Cloud	Backend, authentication, and application data
Drizzle ORM / PostgreSQL	Database schema and database tooling where configured
Bun	Package manager and project scripts
Vitest	Automated tests
ESLint / Prettier	Code quality and formatting
GitHub	Source control and project collaboration
Vercel	Full-stack deployment option


Project structure
src/
├── assets/           # Model and texture asset pointers, asset credits
├── game/             # Avatar, movement, input, animation, and player systems
├── routes/           # Application pages and route handlers
└── ...               # UI, server functions, and shared application modules

drizzle/              # Database schema and migrations
.env.example          # Environment variable template
OPEN_SOURCE_SETUP.md  # Open-source setup and deployment notes
README.md             # Project documentation
Shared player and animation architecture
The same player implementation is reused across the project's environments:
- src/game/HumanAvatar.tsx — loads and prepares human character models and plays their animation clips.
- src/game/robot/ — procedural robot geometry, materials, and keyframed animation.
- src/game/Avatar.tsx — shared character selection and gear integration.
- src/game/Accessories.tsx and src/game/accessories.ts — accessories, appearance options, and validation.
- src/game/CitizenEditor.tsx and src/game/GearPicker.tsx — character and equipment customization UI.
- src/game/sim.ts — movement, acceleration, sprint, jump, collision, and ground logic.
- src/game/input.ts — keyboard, touch, joystick, and gamepad input.
- src/game/PlayerRig.tsx — player update and follow-camera behavior.
- src/game/Multiplayer.tsx — presence and remote player appearance data.
Character models and textures use the project's committed Lovable asset references. Review src/assets/models/CREDITS.md for asset attribution and licensing.
Worlds and routes
Route	Experience
/	XNOVA City, plaza, vehicles, help robot, NFT gallery, shop entrances, and in-world phone
/mall	HoloMall flagship and live product catalog
/boutique	Reusable Boutique experience
/museum	Memexcorp Museum
/create	Room and game template creation
/create/$id	Editor for an existing room
/room/$id	Published or owner-accessible room
/auth	Sign-in
/auth/callback	Authentication callback


The in-world phone provides access to character, social, shop, world, studio, map, profile, settings, and XNOVA app features.
Remix and customize the project
You can use the public Lovable Remix link to create your own copy:
1. Open the XNOVA City Remix page.
2. Sign in to Lovable if prompted.
3. Select Remix and create your own project copy.
4. Customize the code, visual design, characters, worlds, integrations, or commerce features.
5. Connect your copy to your own GitHub repository for source control.
6. Configure your own backend and API credentials before deploying.
7. Publish through Lovable, or connect the repository to Vercel and configure its environment.
A Remix copy is a starting point for your own development. Do not assume it automatically transfers the original project's database, private credentials, OAuth configuration, API quotas, or hosted services. Set up resources under accounts you control or are authorized to use.
Getting started locally
Requirements
- Bun
- Git
- A Supabase/Lovable Cloud backend configuration for features that require it
Installation
git clone <your-github-repository-url>
cd <repository-folder>
bun install
On Lovable, the app uses Lovable Cloud's managed connection environment; no user-created local environment file is required. Private integration credentials belong in Project Settings → Secrets, never in source code.
For independent development outside Lovable, supply your own environment settings. An ignored `.env.local` based on the empty `.env.example` is optional. Then start the development server:
bun run dev
The development server uses the port assigned by the environment. Avoid hardcoding a local address into application links.
Useful scripts
bun run dev
bun run build
bun run build:vercel
bun run preview
bun run test
bun run lint
bun run format
The repository also documents type-checking and test commands in its project setup. Use the commands supported by the current checkout and lockfile.
Deployment
Lovable
The standard bun run build produces the Lovable-compatible production build. Publish from the Lovable editor to deploy the application and its server functions using the configured Lovable infrastructure.
Vercel
1. Push your project to GitHub.
2. Import the repository into Vercel.
3. Configure the required environment variables.
4. Use bun run build as the build command.
The project uses Nitro's Vercel output when VERCEL=1 is set. To run that build explicitly outside Vercel:
bun run build:vercel
The output is .vercel/output. This is a full-stack deployment, not a static single-page application. Keep the configured output and routing behavior; do not add generic SPA rewrites.

The current vercel.json includes a rewrite for hosted Lovable model and texture assets. If you fork or independently deploy the project, review that destination and update it to an asset host you control or have permission to use.

Managed Google/Lovable OAuth may rely on Lovable-hosted infrastructure and its OAuth proxy. Independent deployments may need their own OAuth setup. The in-app Lovable/Vercel selector links to external XNOVA applications; it does not change this project's backend or hosting provider.
Backend and API integrations
Service	Purpose	Configuration
Supabase / Lovable Cloud	Authentication, profiles, rooms, friendships, messages, calls, and application data	Project URL and publishable key; backend configuration as required
OpenSea	NFT and collection data lookups	OPENSEA_API_KEY for server-side features that require it
Printify	Product catalog integration for HoloMall/Boutique and store-related experiences	PRINTIFY_API_TOKEN for server-side catalog access
PostgreSQL	Persistent application data when configured through the backend	Configure through your own backend provider


OpenSea and Printify integrations are intended to be extended or replaced. You can adapt the commerce layer to Shopify or another store platform by implementing the appropriate API/server-side integration and updating the catalog and checkout flow. The repository provides a customizable codebase; a new provider is not automatically configured simply by changing its name.

Product checkout may hand off to the external store. API access, account permissions, rate limits, and commercial terms are controlled by each provider.
Environment variables and security
Lovable manages this deployment's environment. Its generated `.env` contains public connection settings and must remain tracked for Lovable publishing; it must never contain private API credentials. `.env.example` documents variable names without values for independent setups. The project may use these variables depending on the features and deployment you enable:
VITE_SUPABASE_URL=
VITE_SUPABASE_PUBLISHABLE_KEY=
VITE_SUPABASE_PROJECT_ID=

SUPABASE_URL=
SUPABASE_PUBLISHABLE_KEY=
SUPABASE_PROJECT_ID=
SUPABASE_SERVICE_ROLE_KEY=

OPENSEA_API_KEY=
PRINTIFY_API_TOKEN=
- VITE_* values are bundled for browser use. Only public URLs, project identifiers, and publishable keys belong there.
- SUPABASE_SERVICE_ROLE_KEY, OPENSEA_API_KEY, and PRINTIFY_API_TOKEN are private server-side credentials.
- Never add private keys to client code, room JSON, public repositories, or variables with a VITE_ prefix.
- Use your own credentials and backend for your Remix copy.
- Apply appropriate database policies and Row Level Security.
- If a secret was committed, revoke or rotate it with its provider; deleting it from the latest commit does not remove it from Git history.
See [OPEN_SOURCE_SETUP.md](OPEN_SOURCE_SETUP.md) for additional open-source deployment and security guidance.
Open source and license
XNOVA City is intended to be shared as an open-source project under the MIT License. See the LICENSE file for the license terms.

The MIT license applies to the project's licensed code. Third-party models, textures, fonts, and other assets remain subject to their respective licenses and attribution requirements. Review [CREDITS.md](src/assets/models/CREDITS.md) before redistributing assets.

Contributions, forks, and custom implementations are welcome. When publishing a modified version, document your changes and preserve applicable license notices.
Contributing
1. Fork or Remix the project.
2. Create a branch for your changes.
3. Keep secrets out of source control.
4. Test your changes and verify the production build.
5. Submit a pull request or maintain your own fork.
Roadmap
The project is designed to be extended with additional worlds, room templates, character options, social experiences, store providers, and Web3 integrations. Specific future milestones may change as development continues.
Credits
- Created and developed with Lovable.
- Source control and project collaboration through GitHub.
- Deployment support through Vercel and Lovable Cloud.
- Third-party model and texture credits are listed in src/assets/models/CREDITS.md.
XNOVA City — Build your own world.
