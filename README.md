<div align="center">

# ☄️ DOOMSDAY

**Twelve heroes. Three waves. One falling sky.**

*An original 3D hero-arena browser game for desktop and mobile.*

[![React](https://img.shields.io/badge/React-19-61DAFB?logo=react&logoColor=0b0922)](https://react.dev/)
[![TypeScript](https://img.shields.io/badge/TypeScript-7-3178C6?logo=typescript&logoColor=white)](https://www.typescriptlang.org/)
[![Vite](https://img.shields.io/badge/Vite-8-646CFF?logo=vite&logoColor=white)](https://vite.dev/)
[![Three.js](https://img.shields.io/badge/Three.js-187-000000?logo=three.js&logoColor=white)](https://threejs.org/)
[![Web Audio](https://img.shields.io/badge/Web%20Audio-synthesized-83e9ff)](https://developer.mozilla.org/docs/Web/API/Web_Audio_API)
[![Tests](https://img.shields.io/badge/tests-40%20passing-7ef0d1)](#-testing)
[![License: MIT](https://img.shields.io/badge/license-MIT-ffcf72.svg)](LICENSE)

[**▶ Play DOOMSDAY live**](https://theprabhanshu-dev.github.io/doomsday/)

</div>

---

## 🌐 Live game

**➜ [https://theprabhanshu-dev.github.io/doomsday/](https://theprabhanshu-dev.github.io/doomsday/)**

The game is a static build hosted on GitHub Pages from the `gh-pages` branch.

---

## 📸 Screenshots

| Main menu | Choose your champion |
|---|---|
| ![DOOMSDAY main menu](docs/screenshots/menu.png) | ![Twelve-hero roster](docs/screenshots/roster.png) |

| Gameplay | Doomsday Core boss wave |
|---|---|
| ![Arena gameplay](docs/screenshots/gameplay.png) | ![Boss fight](docs/screenshots/boss.png) |

| Field manual | Result card |
|---|---|
| ![How to play](docs/screenshots/how-to.png) | ![Victory result card](docs/screenshots/result.png) |

| Pause | Mobile menu | Mobile gameplay |
|---|---|---|
| ![Pause card](docs/screenshots/pause.png) | ![Mobile menu](docs/screenshots/mobile-menu.png) | ![Mobile touch controls](docs/screenshots/mobile-gameplay.png) |

---

## ✨ About the game

A red moon has cracked open above **Nova Bastion**. The **Doomsday Core** is awake, and it is pulling the city into the dark. Twelve original heroes answer the call. Pick one, step onto a floating arena above a lava sea, survive three waves of the Core's army, and break the Core before the sky falls.

DOOMSDAY is a complete, fast top-down 3D arena game with auto-aiming attacks, a different ultimate for every hero, a combo multiplier, grades from S to D, and local best-score saves. Every model, portrait, arena effect and sound is generated in code. There are no image, video, model or audio files to download.

### Highlights

- **Twelve playable original heroes**, each with their own 3D low-poly model, portrait, stats, basic attack, ultimate, lore and colours.
- **Three waves** — *First Impact*, *Skyfall*, and the *Doomsday* boss wave against the Core itself.
- **Six ultimate archetypes** — nova bursts, storms, volleys, dashes, rifts and time warps.
- **Combo multiplier up to ×5** — chain kills to raise it. A hit resets it.
- **S / A / B / C / D grades**, per-hero best scores, times and win counts saved in `localStorage`.
- **A full 3D stage** built with Three.js — a floating arena, falling-sky shader, cracked moon, lava sea, pillars, chains, meteors, debris, embers and particle bursts.
- **Procedural audio** — the menu, battle and boss music and every sound effect are synthesized at runtime with the Web Audio API.
- **Desktop and touch controls** — keyboard, an on-screen joystick, and attack and ultimate buttons on phones.
- **Responsive layout** from small phones to wide desktops, with safe-area insets, reduced-motion support and auto-pause when the tab is hidden.

---

## 🎮 How to play

Your basic attack fires automatically at the nearest enemy. You move, dodge red enemy orbs, and choose when to use your ultimate.

| Action | Desktop | Touch |
|---|---|---|
| Move | `W` `A` `S` `D` or arrow keys | Left joystick |
| Attack | Hold `Space` or `J` | Hold **Attack** |
| Ultimate | `E`, `Q` or `Shift` | Tap **Ultimate** |
| Pause / resume | `Esc` or `P` | Pause button in the HUD |
| Sound on / off | `M` | Speaker button in the HUD or pause card |
| Close guide / back / change hero | `Esc` | On-screen buttons |

### The arena

| Element | What it does |
|---|---|
| 🔵 **Your hero** | Blue ring. Your attack auto-aims at the nearest threat. |
| 🟠 **Enemy orbs** | Red circles mean danger. Step through the gaps. |
| 🔴 **Doomsday Core** | The boss. It fires rings of twelve orbs and summons adds. |
| 🔥 **Ultimate** | Charges over time. It is ready when the bar fills and turns gold. |

### Waves

| # | Wave | Threats |
|---|---|---|
| 01 | **First Impact** | Rift Crawlers and Hover Wraiths |
| 02 | **Skyfall** | Crawlers, Wraiths and heavy Ash Brutes |
| 03 | **Doomsday** | The Doomsday Core boss and its summoned adds |

### Combo and grades

- Every kill adds to your combo. Every **four links** raises the score multiplier by one, up to **×5**.
- Taking a hit resets the combo and grants a short moment of invulnerability. Some heroes can heal or raise a shield.
- **Rank S** — destroy the Core with at most one hit taken and a clear time of 2:45 or less.
- **Rank A** — destroy the Core with at most four hits taken.
- **Rank B** — destroy the Core.
- **Rank C / D** — the run ended in defeat; C if you reached the boss wave, D otherwise.
- All twelve heroes are unlocked from the start. Every hero keeps their own best score, best grade, best time and wins.

---

## 🦸 The roster

| Hero | Role | Basic attack | Ultimate |
|---|---|---|---|
| **Copper Sentinel** | Furnace Vanguard | Rivet Volley | Pressure Release |
| **Wayfinder** | Compass Guardian | Comet Disc | Orbit Ring |
| **Volt Howler** | Storm Striker | Arc Snap | Thunder Cage |
| **Cinderpeak** | Magma Colossus | Quake Fists | Caldera Slam |
| **Tetherjack** | Grapple Trickster | Tether Shots | Slipstream |
| **Cinder Silk** | Flame Mystic | Lantern Orb | Firebird Waltz |
| **Rimeveil** | Frost Ascetic | Hail Spike | White Hush |
| **Vesper** | Shadow Fencer | Crescent Flurry | Night Step |
| **Inkwright** | Rune Scholar | Glyph Bolt | Inkwell Rift |
| **Rook Wilder** | Salvage Pilot | Rivet Repeaters | Blast Swarm |
| **Brine** | Tide Marksman | Barbed Tide Arrow | Riptide Volley |
| **Lumen Moth** | Moth Skirmisher | Pollen Fan | Moth Cyclone |

All twelve heroes, their names, designs, powers, lore and the world of Nova Bastion are original creations for this game. None is based on a licensed character.

---

## 🛠 Tech stack

| Layer | Choice |
|---|---|
| UI | **React 19** with function components and hooks |
| Language | **TypeScript 7** in strict mode |
| Build tool | **Vite 8** with `base: './'` for portable static hosting |
| 3D rendering | **Three.js** with procedural geometry, canvas textures, shaders and particles |
| Rules | Pure, deterministic TypeScript simulation (`DoomRun`) driven by fixed 1/60 s substeps |
| Audio | **Web Audio API** — runtime synthesis for music and SFX, no audio assets |
| Styling | Hand-written CSS with custom properties, glass surfaces, responsive breakpoints and reduced-motion support |
| Fonts | Self-hosted variable fonts via `@fontsource-variable/unbounded` and `@fontsource-variable/dm-sans` |
| Tests | **Vitest 5** |
| Hosting | **GitHub Pages** (`gh-pages` branch) |

No game engine, physics library, sprite sheet or audio file is used. The production bundle is roughly **915 kB of JS (≈249 kB gzipped)** plus **45 kB of CSS (≈12 kB gzipped)** and the two variable font families.

---

## 🧭 Project structure

```text
doomsday/
├─ docs/screenshots/              # README screenshots
├─ public/                        # Favicon and .nojekyll
├─ scripts/smoke.mjs              # Headless Chrome smoke pass (DevTools protocol)
├─ src/
│  ├─ components/
│  │  ├─ HeroArt.tsx              # SVG portraits for all twelve heroes
│  │  ├─ Icons.tsx                # Icon set and DoomMark logo
│  │  ├─ MenuScreen.tsx           # Title screen
│  │  ├─ Modals.tsx               # How-to, pause and result modals
│  │  ├─ RosterScreen.tsx         # Hero grid, detail panel and launch button
│  │  └─ RunScreen.tsx            # Canvas, HUD, callouts, countdown, touch controls
│  ├─ game/
│  │  ├─ audio.ts                 # Synthesized music scheduler and SFX
│  │  ├─ autopilot.ts             # Kiting/dodging bot used by tests and smoke pass
│  │  ├─ core.ts                  # Deterministic rules: movement, attacks, enemies, waves, scoring
│  │  ├─ engine.ts                # Loop, input controller, events, finish delivery
│  │  ├─ heroes.ts                # Twelve hero definitions, enemy defs and wave plans
│  │  ├─ heroModels.ts            # Procedural low-poly 3D rig for every hero
│  │  ├─ rng.ts                   # Seeded PRNG and hashing
│  │  ├─ scene.ts                 # Stage, arena, sky, VFX, GameScene and AttractScene
│  │  └─ types.ts                 # Shared types
│  ├─ lib/
│  │  ├─ format.ts                # Score and time formatting
│  │  └─ save.ts                  # Safe localStorage load, sanitize and record keeping
│  ├─ test/
│  │  ├─ core.test.ts             # 24 rules, wave, grade and autopilot tests
│  │  ├─ heroes.test.ts           # 8 roster and balance-integrity tests
│  │  └─ save.test.ts             # 8 save-data tests
│  ├─ App.tsx                     # Screen flow, keyboard input, persistence, meltdown of audio errors
│  ├─ main.tsx                    # React entry point and font imports
│  └─ styles.css                  # Full responsive visual system
├─ index.html
├─ package.json
├─ tsconfig.json
└─ vite.config.ts
```

### Architecture notes

- **Rules are separate from presentation.** `DoomRun` is a deterministic, render-free simulation. `GameEngine` feeds it input on a fixed 1/60 s step and turns its events into 3D effects, sound and HUD changes. The same rules are tested in Node.
- **React never renders per frame.** The HUD is updated through refs by the engine's event and HUD callbacks, so gameplay does not re-render React.
- **The stage is procedural.** Hero rigs, enemies, projectiles, arena geometry, textures, the cracked moon and sky shader are built in code with Three.js.
- **Seeded runs.** Each run gets a seed from the hero id and run counter. The same seed and inputs give the same result.
- **Sound cannot break the UI.** Audio methods catch their own errors, so blocked or missing audio never stops a button from working.
- **Safe saves.** `loadSave` validates untrusted `localStorage` data and falls back to defaults if storage is blocked or throws.

---

## 🚀 Getting started

### Requirements

- **Node.js 20.19+ or 22.12+** (Node 22 LTS recommended)
- npm 10+ (bundled with Node)
- A modern browser with WebGL 2, such as current Chrome, Edge, Firefox or Safari

### Install and run locally

```bash
git clone https://github.com/ThePrabhanshu-dev/doomsday.git
cd doomsday
npm install
npm run dev
```

Open **http://127.0.0.1:5190/** in a browser. The dev server binds to loopback only.

### Available scripts

| Command | What it does |
|---|---|
| `npm run dev` | Start the Vite dev server on `127.0.0.1:5190` |
| `npm run build` | Type-check with `tsc --noEmit`, then build the production bundle into `dist/` |
| `npm run preview` | Serve the production build locally on `127.0.0.1:4190` |
| `npm test` | Run the Vitest suite once |
| `npm run test:watch` | Run Vitest in watch mode |
| `npm run typecheck` | Run the TypeScript checker without emitting files |

### Production build

```bash
npm run build
npm run preview
```

The build is fully static and uses relative asset paths, so `dist/` can be hosted at a domain root or in a subfolder such as GitHub Pages.

---

## 🧪 Testing

```bash
npm test
```

**40 unit tests pass** across three suites:

- **`src/test/core.test.ts` (24 tests)** — run setup and movement, arena bounds, deterministic replays, auto-aim attacks, all six ultimate kinds, shield and heal behaviour, enemy contact and projectile rules, wave transitions, boss behaviour, combo and multiplier rules, scoring, grades, defeat handling, and autopilot clears for the roster.
- **`src/test/heroes.test.ts` (8 tests)** — roster size, unique ids, required fields, sane balance ranges, enemy definitions, wave plans and the boss wave.
- **`src/test/save.test.ts` (8 tests)** — defaults, hostile or broken storage, sanitizing, round-trip persistence, new-best detection, first-win tracking, loss handling and totals.

`npm run build` runs the TypeScript strict check and the Vite production build. A headless Chrome smoke pass (`scripts/smoke.mjs`) covers the menu, how-to guide, roster, countdown, live gameplay with the autopilot, pause/resume, wave two, the boss wave, the result card and the return to the roster.

---

## ⚡ Performance, accessibility and compatibility

- **Fast start** — no external media, model or audio downloads; only the JS, CSS, favicon and self-hosted font subsets are requested.
- **Smooth HUD** — HUD text, bars and counters are written directly through refs, with no per-frame React state updates.
- **Responsive** — dedicated layouts for desktop, tablet, phone and short landscape screens; safe-area padding for notched devices.
- **Touch-friendly** — large joystick, Attack and Ultimate targets with pointer capture, plus `touch-action: none` on gameplay surfaces.
- **Accessible** — semantic buttons, dialog roles, labelled controls, visible focus rings, full keyboard operation, and a `prefers-reduced-motion` mode that removes decorative motion.
- **Resilient** — auto-pauses when the tab is hidden, handles blocked audio or storage, and shows a clear message if WebGL cannot start.
- **Browser support** — current Chrome, Edge, Firefox and Safari on desktop and mobile. Requires WebGL, ES2022 modules and (for sound) the Web Audio API.

---

## 📦 Deployment

The live site is served by GitHub Pages from the `gh-pages` branch. That branch contains only the production build (`dist/` plus `.nojekyll`), while `main` holds the full source.

To publish a new build:

1. Install dependencies with `npm ci`.
2. Run the unit tests with `npm test`.
3. Build the production bundle with `npm run build`.
4. Publish the contents of `dist/` to the `gh-pages` branch.

On a fork, open **Settings → Pages** and set **Source** to **Deploy from a branch**, then choose `gh-pages` and `/ (root)`.

Because the Vite config uses `base: './'`, the same build works from a project subpath such as `https://<user>.github.io/doomsday/` without extra configuration.

---

## 🎨 Originality and credits

DOOMSDAY is an original game. Its arena-survival concept is inspired at a high level by classic comic team-ups; **no code, assets, audio, names, characters, logos, storylines or designs from any existing comic publisher, film or game are used or copied.** All twelve heroes, the Doomsday Core, Nova Bastion, every model, portrait, visual effect, sound and line of music were created for this project.

- **Design, code and art direction:** Prabhanshu Shukla ([ThePrabhanshu-dev](https://github.com/ThePrabhanshu-dev))
- **Fonts:** [Unbounded](https://fonts.google.com/specimen/Unbounded) and [DM Sans](https://fonts.google.com/specimen/DM+Sans), self-hosted via Fontsource under the SIL Open Font License.
- **Built with:** React, TypeScript, Vite, Vitest, Three.js and the Web Audio API.

---

## 📄 License

Released under the [MIT License](LICENSE). © 2026 Prabhanshu Shukla.
