# LEONIDA — The GTA VI Experience

An unofficial, cinematic fan archive inspired by the world of Grand Theft Auto VI. Designed as an interactive editorial experience rather than a conventional game landing page.

**[Explore the live demo](https://gta6-fan-page.embarko.app)**

![Desktop hero](docs/screenshots/01-hero.jpg)

## Experience

| Section | What it demonstrates |
| --- | --- |
| Cinematic introduction | Full-bleed video, editorial typography, layered motion and responsive layout |
| Leonida explorer | Pan-and-zoom map, searchable places, geographic filters, region dossiers and visited-state tracking |
| Character archive | Visual profiles, artwork galleries, lightboxes and supporting-cast navigation |
| Machines | A staged 3D Gallardo turntable and an editorial vehicle gallery |
| Timeline | A structured history of announcements and fan commentary |
| Player estimates | An explicitly simulated player-count dashboard with charts, city rankings and methodology |

## Interface previews

| Interactive map | Character archive |
| --- | --- |
| ![Searchable map](docs/screenshots/02-map.jpg) | ![Character dossier](docs/screenshots/03-characters.jpg) |
| **Machines** | **Player estimates** |
| ![Vehicle showcase](docs/screenshots/04-machines.jpg) | ![Player estimate dashboard](docs/screenshots/05-players.jpg) |

### Mobile design

<img src="docs/screenshots/06-mobile.jpg" width="280" alt="Mobile hero layout">

## Technology

- **React 19 + TypeScript** — component architecture and typed content
- **Vite** — local development and production bundling
- **Three.js / React Three Fiber / Drei** — 3D presentation
- **GSAP / ScrollTrigger and Framer Motion** — scroll-linked storytelling
- **Responsive CSS** — adaptive layouts, custom typography and reduced-motion support

## Run locally

Requires Node.js and npm.

~~~bash
npm ci
npm run dev
~~~

Open the local URL printed by Vite (normally http://localhost:5173).

~~~bash
npm run typecheck
npm run build
npm run preview
~~~

## Project structure

~~~text
src/
  animations/     Scroll choreography
  components/     Page sections and interactive UI
  config/         Content, asset and animation definitions
  hooks/          Input, viewport and quality hooks
  scenes/         Three.js scenes
  styles/         Global typography and styling
public/           Optimized visual assets and silent video
docs/screenshots/ Portfolio screenshots
~~~

## Scope and credits

This repository is a privacy-reviewed portfolio edition of the deployed fan site. Personal contact information and the commercial soundtrack have been excluded. The underlying visual design and main interactions are retained; the live demo is the original deployment.

Grand Theft Auto VI and related trademarks and promotional artwork belong to Rockstar Games and Take-Two Interactive. This project is unofficial, non-commercial and not affiliated with or endorsed by either company. The map markers are fan-placed approximations; player figures are estimates, not live telemetry. Visual assets are retained as supplied for the fan archive, not relicensed. The source project credits the Gallardo model to a contributor using a BlendSwap CC BY model; see the in-site credits. No rights to third-party media are granted by this repository.
