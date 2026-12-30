


# 🌌 XNOVA CITY

### Open-Source 3D Metaverse • Interactive Virtual Worlds • Multiplayer • Digital Commerce

**Build your identity. Explore virtual worlds. Create experiences. Connect with the XNOVA universe.**

[![XNOVA City](https://img.shields.io/badge/XNOVA%20CITY-3D%20METAVERSE-7957FF)](https://github.com/WELCOMETTMATRIX/XNOVA-SOLANAX)
[![Multiplayer](https://img.shields.io/badge/Experience-Multiplayer-16A34A)](#-multiplayer-and-social-experience)
[![Open Source](https://img.shields.io/badge/Open%20Source-MIT-green.svg)](LICENSE)
[![Built With](https://img.shields.io/badge/Built%20With-Lovable-FF69B4)](https://lovable.dev/)

🌐 **Project:** XNOVA City


💻 **Source Code:** https://github.com/WELCOMETTMATRIX/xnovasolanax

---

# 🌠 ABOUT XNOVA CITY

**XNOVA City** is an open-source, browser-based 3D metaverse designed to bring interactive virtual worlds, customizable characters, multiplayer experiences, digital commerce, and Web3 integrations together in one environment.

Instead of navigating traditional websites and disconnected applications, users enter an interactive 3D city where their virtual identity can travel across connected environments.

XNOVA City introduces a shared citizen system, allowing players to maintain consistent characters, outfits, accessories, and equipment across the virtual universe.

From exploring the city plaza to visiting HoloMall, customizing characters in the Boutique, discovering digital collectibles in the Memexcorp Museum, or creating entirely new rooms, XNOVA City provides an expandable foundation for interactive digital experiences.

**One identity. Multiple worlds. Infinite possibilities.**

---

# 🎯 PROJECT VISION

XNOVA City aims to create an expandable digital universe where users can explore, interact, customize, socialize, and build their own experiences.

### Core objectives

- Create an immersive browser-based 3D metaverse.
- Establish a consistent shared avatar system.
- Support interactive virtual environments.
- Introduce customizable characters, outfits, and equipment.
- Enable multiplayer presence and remote citizen visualization.
- Build interconnected virtual shopping experiences.
- Integrate NFT discovery and digital collectibles.
- Allow users to create and publish custom rooms.
- Introduce social profiles, friendships, and messaging.
- Support independent customization through open-source development.
- Provide an expandable architecture for future virtual experiences.

---

# 🏙️ THE XNOVA UNIVERSE

XNOVA City connects multiple virtual environments through one shared player architecture.

## 1. XNOVA CITY — THE MAIN WORLD

<PROJECT_IMAGE_PLACEHOLDER />

The main environment serves as the central destination of the XNOVA universe.

Explore an interactive city containing:

- Central city plaza.
- Virtual citizens.
- Interactive vehicles.
- Help robot.
- NFT gallery.
- Shopping entrances.
- In-world smartphone interface.
- Access to connected virtual experiences.

The city acts as the central navigation environment for the platform.

## 2. HOLOMALL — VIRTUAL COMMERCE

Enter a virtual shopping environment designed to connect interactive 3D exploration with real-world product catalogs.

Features include:

- Flagship virtual shopping environment.
- Live Printify product catalog integration.
- Product discovery.
- Store-related experiences.
- External checkout handoff.
- Expandable commerce architecture.

Product availability and checkout depend on the configured external commerce provider.

## 3. BOUTIQUE — CHARACTER CUSTOMIZATION

Explore a dedicated environment for personalizing your virtual identity.

The shared character architecture supports:

- Character selection.
- Accessories.
- Appearance customization.
- Outfit options.
- Equipment selection.
- Reusable character components.

## 4. MEMEXCORP MUSEUM — DIGITAL ART AND NFT EXPLORATION

Discover digital collectibles through an integrated NFT gallery experience.

The museum provides a dedicated environment for NFT exploration and OpenSea data lookups.

Features include:

- NFT gallery experiences.
- Collection information.
- NFT data retrieval.
- Digital artwork exploration.
- OpenSea integration.

## 5. XNOVA STUDIO — CREATE YOUR WORLD

XNOVA City includes a room creation system designed to let users build and publish their own experiences.

Features include:

- Reusable room templates.
- Room creation.
- Room editing.
- Published room experiences.
- Owner-accessible rooms.
- Expandable game and environment templates.

Create an experience and make it part of the expanding XNOVA universe.

---

# 🧍 SHARED AVATAR SYSTEM

One of the central architectural components of XNOVA City is its shared player implementation.

The same player architecture is reused across the city and connected experiences.

### Character system

- Shared avatar selection.
- Human character models.
- Procedural robot characters.
- Character equipment.
- Accessories.
- Appearance customization.
- Animation playback.
- Movement and physics logic.
- Camera behavior.

### Character architecture

| File | Responsibility |
|---|---|
| `HumanAvatar.tsx` | Human character models and animation clips |
| `robot/` | Procedural robot geometry and animation |
| `Avatar.tsx` | Shared character selection and gear |
| `Accessories.tsx` | Character accessories |
| `accessories.ts` | Appearance options and validation |
| `CitizenEditor.tsx` | Character customization interface |
| `GearPicker.tsx` | Equipment selection |
| `sim.ts` | Movement and simulation logic |
| `input.ts` | Keyboard, touch, joystick, and gamepad input |
| `PlayerRig.tsx` | Player updates and follow-camera behavior |
| `Multiplayer.tsx` | Multiplayer presence and remote appearance data |

### Animation system

Character behavior and movement are implemented through project code.

Supported character models can use their animation clips, while procedural robot characters use geometry, materials, and keyframed animation.

Character and texture attribution: `src/assets/models/CREDITS.md`.

---

# 🎮 MOVEMENT AND CONTROLS

XNOVA City provides an interactive movement system designed for multiple input devices.

### Supported input systems

- Keyboard.
- Mouse.
- Touch input.
- Virtual joysticks.
- Gamepads.

### Player simulation

The movement architecture includes:

- Acceleration.
- Sprinting.
- Jumping.
- Collision handling.
- Ground detection.
- Camera following.
- Player input processing.

The shared movement implementation is located in `src/game/`.

---

# 🌐 MULTIPLAYER AND SOCIAL EXPERIENCE

XNOVA City includes shared presence infrastructure and social application features.

### Multiplayer

- Shared player presence.
- Remote citizen appearance data.
- Consistent avatar customization.
- Multiplayer character visualization.

### Social features

- User profiles.
- Messaging.
- Friendships.
- Calls.
- Community features.

Authentication supports email and configured Google/Lovable sign-in flows.

Actual multiplayer and social functionality depends on the configured backend services.

---

# 🛍️ DIGITAL COMMERCE AND WEB3 INTEGRATIONS

XNOVA City is designed with an extensible integration architecture.

### Printify integration

HoloMall and Boutique can connect to Printify for product catalog access and store-related experiences.

- Product catalog retrieval.
- Virtual commerce experiences.
- Product discovery.
- External checkout handoff.

### OpenSea integration

NFT experiences use OpenSea data lookups.

- NFT and collection information.
- Digital collectible discovery.
- NFT gallery experiences.

### Expandable commerce architecture

The commerce layer can be adapted to other providers, including Shopify.

However, alternative providers require their own implementation, credentials, server-side integration, and checkout configuration.

---

# 📱 IN-WORLD SMARTPHONE

The virtual smartphone provides access to important XNOVA applications and experiences.

Available application areas include:

- Character.
- Social.
- Shop.
- World.
- Studio.
- Map.
- Profile.
- Settings.
- XNOVA applications.

The phone functions as an in-world navigation interface connecting different platform features.

---

# 🗺️ APPLICATION ROUTES

| Route | Experience |
|---|---|
| `/` | Main XNOVA City |
| `/mall` | HoloMall flagship and product catalog |
| `/boutique` | Character and commerce experience |
| `/museum` | Memexcorp Museum |
| `/create` | Room and game template creation |
| `/create/$id` | Existing room editor |
| `/room/$id` | Published or owner-accessible room |
| `/auth` | Authentication |
| `/auth/callback` | Authentication callback |

---

# 🏗️ PLATFORM ARCHITECTURE

XNOVA City combines interactive 3D rendering, shared gameplay systems, full-stack application functionality, and backend integrations.

```text
XNOVA CITY
│
├── MAIN 3D WORLD
│   ├── City Environment
│   ├── Plaza
│   ├── Vehicles
│   ├── Interactive Objects
│   └── In-World Smartphone
│
├── SHARED PLAYER SYSTEM
│   ├── Human Avatars
│   ├── Procedural Robots
│   ├── Character Customization
│   ├── Accessories and Gear
│   ├── Animation System
│   └── Movement Simulation
│
├── MULTIPLAYER
│   ├── Shared Presence
│   ├── Remote Citizens
│   └── Appearance Synchronization
│
├── VIRTUAL EXPERIENCES
│   ├── XNOVA City
│   ├── HoloMall
│   ├── Boutique
│   ├── Memexcorp Museum
│   └── Published Rooms
│
├── ROOM CREATION
│   ├── Reusable Templates
│   ├── Room Creation
│   ├── Room Editing
│   └── Room Publishing
│
├── DIGITAL INTEGRATIONS
│   ├── OpenSea
│   ├── Printify
│   └── External Checkout
│
├── SOCIAL INFRASTRUCTURE
│   ├── Authentication
│   ├── Profiles
│   ├── Friendships
│   ├── Messaging
│   └── Calls
│
└── APPLICATION INFRASTRUCTURE
    ├── React 19
    ├── TanStack Start
    ├── React Three Fiber
    ├── Three.js
    ├── Supabase / Lovable Cloud
    ├── PostgreSQL
    └── Vercel / Lovable Deployment
```

---

# ⚙️ TECHNOLOGY STACK

| Technology | Purpose |
|---|---|
| React 19 | User interface |
| TypeScript | Application and gameplay logic |
| TanStack Start | Full-stack framework |
| TanStack Router | File-based routing |
| TanStack Query | Server-state management |
| React Three Fiber | React-based 3D rendering |
| Three.js | 3D graphics engine |
| Drei | 3D utilities |
| React Three Postprocessing | Visual effects |
| Tailwind CSS 4 | Styling |
| Radix UI | Accessible UI primitives |
| Zustand | Client-side state management |
| Supabase | Backend infrastructure |
| Lovable Cloud | Managed backend and authentication |
| Drizzle ORM | Database schema and tooling |
| PostgreSQL | Persistent database |
| Bun | Package management |
| Vitest | Automated testing |
| ESLint | Code quality |
| Prettier | Code formatting |
| GitHub | Version control |
| Vercel | Deployment |

---

# 🚀 GETTING STARTED

## Requirements

- Bun.
- Git.
- Supabase or Lovable Cloud configuration for backend-dependent functionality.

## 1. Clone the repository

```bash
git clone https://github.com/WELCOMETTMATRIX/xnovasolanax.git
cd xnovasolanax
```

## 2. Install dependencies

```bash
bun install
```

## 3. Configure the environment

For independent development, use the provided environment template:

```bash
cp .env.example .env.local
```

Configure the required backend and integration settings.

Lovable Cloud deployments use the managed connection environment.

## 4. Start the development server

```bash
bun run dev
```

The development server uses the port assigned by the environment.

---

# 📦 AVAILABLE SCRIPTS

| Command | Description |
|---|---|
| `bun run dev` | Start development server |
| `bun run build` | Create production build |
| `bun run build:vercel` | Build for Vercel deployment |
| `bun run preview` | Preview production build |
| `bun run test` | Run automated tests |
| `bun run lint` | Run code linting |
| `bun run format` | Format project files |

---

# 🔑 ENVIRONMENT CONFIGURATION

XNOVA City uses public application configuration and private server-side integration credentials.

| Variable | Visibility | Purpose |
|---|---|---|
| `VITE_SUPABASE_URL` | Public | Backend project URL |
| `VITE_SUPABASE_PUBLISHABLE_KEY` | Public | Publishable backend key |
| `VITE_SUPABASE_PROJECT_ID` | Public | Backend project identifier |
| `SUPABASE_URL` | Server | Backend connection |
| `SUPABASE_PUBLISHABLE_KEY` | Server configuration | Publishable backend key |
| `SUPABASE_PROJECT_ID` | Server configuration | Project identifier |
| `SUPABASE_SERVICE_ROLE_KEY` | Private | Privileged backend operations |
| `OPENSEA_API_KEY` | Private | OpenSea API access |
| `PRINTIFY_API_TOKEN` | Private | Printify catalog integration |

### Important security requirements

- Never expose private API credentials in client-side code.
- Never use `VITE_` variables for private credentials.
- Never commit private keys or tokens.
- Configure integration secrets through your hosting provider.
- Apply appropriate database policies and Row Level Security.
- Use credentials belonging to accounts you control or are authorized to use.

For Lovable deployments, configure private credentials through:

**Project Settings → Secrets**

See [`OPEN_SOURCE_SETUP.md`](OPEN_SOURCE_SETUP.md) for additional setup guidance.

---

# ☁️ DEPLOYMENT

XNOVA City supports deployment through Lovable Cloud and Vercel.

## Lovable deployment

1. Open the public XNOVA City Remix page.
2. Sign in to Lovable if required.
3. Select Remix.
4. Create your independent project copy.
5. Configure your backend and integrations.
6. Add private credentials through Project Settings → Secrets.
7. Publish through Lovable.

**Remix:** https://lovable.dev/projects/26310578-923a-458f-8aba-f1529638a62f/remix

## Vercel deployment

1. Push your project to GitHub.
2. Import the repository into Vercel.
3. Configure required environment variables.
4. Use Bun for dependency installation.
5. Set the production build command:

```bash
bun run build
```

For an explicit Vercel build outside the hosting environment:

```bash
bun run build:vercel
```

The generated deployment output is:

```text
.vercel/output
```

**Important:** XNOVA City is a full-stack application, not a static-only SPA. Preserve the configured Nitro output and routing behavior.

Review `vercel.json` before independent deployment, particularly the hosted Lovable model and texture asset rewrite.

---

# 🔐 SECURITY

XNOVA City uses a separation between public application configuration and private integration credentials.

Security considerations:

- Private API credentials belong on the server.
- Supabase service-role credentials must never enter browser bundles.
- Database permissions should use appropriate Row Level Security policies.
- OAuth configuration must be verified for independent deployments.
- External integrations should use server-side requests where credentials are required.
- Third-party model and texture assets must retain their required attribution.
- Committed secrets must be revoked or rotated with their respective providers.

Independent Remix deployments must configure their own authorized backend resources and integration credentials.

Security and deployment documentation:

[`OPEN_SOURCE_SETUP.md`](OPEN_SOURCE_SETUP.md)

---

# 🗺️ DEVELOPMENT ROADMAP

XNOVA City is designed to grow through additional worlds, interactive systems, and community-created experiences.

### Virtual universe

- [x] Main interactive 3D city.
- [x] Shared avatar architecture.
- [x] Human character models.
- [x] Procedural robot system.
- [x] Character customization.
- [x] Movement and camera systems.
- [x] HoloMall experience.
- [x] Boutique experience.
- [x] Memexcorp Museum.
- [x] In-world smartphone.

### Social and multiplayer

- [x] Shared presence infrastructure.
- [x] Remote citizen appearance data.
- [x] Profiles.
- [x] Friendships.
- [x] Messaging.
- [x] Calls.

### Creation and commerce

- [x] Room creation architecture.
- [x] Room editing.
- [x] Published room experiences.
- [x] Printify integration.
- [x] OpenSea integration.
- [ ] Expand virtual world environments.
- [ ] Introduce additional room templates.
- [ ] Expand character and equipment options.
- [ ] Expand social experiences.
- [ ] Support additional commerce providers.
- [ ] Expand Web3 integrations.

---

# 🤝 CONTRIBUTING

XNOVA City welcomes developers, designers, 3D artists, Web3 builders, and independent creators.

### Contribution workflow

1. Fork or Remix the project.
2. Create a dedicated development branch.
3. Implement your improvements.
4. Keep private credentials out of source control.
5. Test your changes.
6. Verify the production build.
7. Submit a pull request or maintain your own fork.

Contributors should preserve applicable license notices and third-party asset attribution.

---

# 📜 LICENSE

XNOVA City is intended to be distributed under the **MIT License**.

The MIT License applies to the project's licensed code.

Third-party character models, textures, fonts, and other assets remain subject to their respective licenses and attribution requirements.

Review:

- [`LICENSE`](LICENSE)
- [`src/assets/models/CREDITS.md`](src/assets/models/CREDITS.md)

---

# 🌌 BUILD YOUR OWN WORLD

XNOVA City is more than a virtual city. It is an open-source foundation for building interconnected digital environments, customizable identities, social experiences, and virtual commerce.

Explore the city. Visit the museum. Enter HoloMall. Customize your citizen. Create new rooms. Expand the universe.

**Your identity. Your experience. Your world.**

# 🌌 XNOVA CITY — BUILD YOUR OWN WORLD.
