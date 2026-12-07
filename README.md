# Ragnarök Defense ⚔️

[![Quality Gate Status](https://sonarcloud.io/api/project_badges/measure?project=Memija_ragnarok-defense&metric=alert_status)](https://sonarcloud.io/summary/new_code?id=Memija_ragnarok-defense)
[![Coverage](https://sonarcloud.io/api/project_badges/measure?project=Memija_ragnarok-defense&metric=coverage)](https://sonarcloud.io/summary/new_code?id=Memija_ragnarok-defense)
[![Security Rating](https://sonarcloud.io/api/project_badges/measure?project=Memija_ragnarok-defense&metric=security_rating)](https://sonarcloud.io/summary/new_code?id=Memija_ragnarok-defense)
[![Maintainability Rating](https://sonarcloud.io/api/project_badges/measure?project=Memija_ragnarok-defense&metric=sqale_rating)](https://sonarcloud.io/summary/new_code?id=Memija_ragnarok-defense)
[![Vulnerabilities](https://sonarcloud.io/api/project_badges/measure?project=Memija_ragnarok-defense&metric=vulnerabilities)](https://sonarcloud.io/summary/new_code?id=Memija_ragnarok-defense)
[![TypeScript](https://img.shields.io/badge/TypeScript-6.0-3178c6.svg?logo=typescript)](https://www.typescriptlang.org/)
[![Vite](https://img.shields.io/badge/Vite-8-646cff.svg?logo=vite)](https://vite.dev)
[![Three.js](https://img.shields.io/badge/Three.js-0.187-000000.svg?logo=threedotjs)](https://threejs.org/)
[![Vitest](https://img.shields.io/badge/Vitest-4-6e9f18.svg?logo=vitest)](https://vitest.dev)
[![License: PolyForm Noncommercial 1.0.0](https://img.shields.io/badge/License-PolyForm%20Noncommercial%201.0.0-blue.svg)](./LICENSE)

An enterprise-grade, 100% local-first Norse mythology tower defense web game built with **TypeScript 6**, **Vite 8 (Rolldown)**, **Three.js**, **HTML5 Canvas 2D**, **Procedural Web Audio API**, and modular **Less**. Defend Yggdrasil and the Nine Realms against the endless Fimbulwinter onslaught with tactical squad synergies, interactive 3D realm exploration, procedural audio synthesis, and a defense-in-depth security and quality verification pipeline.

---

## ✨ Features

### 🌳 Yggdrasil World Tree & Interactive 3D Svartalfheim Map

- **Animated World Tree Menu**: Explore the Nine Realms suspended across the branches of Yggdrasil with interactive realm medallions, light/dark cosmic atmospheres, and Ratatoskr running along the trunk with localized lore quips.
- **3D Svartalfheim Stronghold Map (`Three.js`)**: Pan, zoom, and inspect subterranean dwarven strongholds—from Althjof's Wheel and Andvari's Falls to Sindri's Forge and the Royal Citadel of Nidavellir—built with instanced procedural terrain, waterwheels, lava channels, and dynamic lighting.

### 🛡️ Tactical Squad Builder & Synergy Engine

- **Realm-Native & Foreign Defenders**: Assemble squads from 12 distinct defender archetypes (economy generators per realm, ranged attackers, crowd-control frost sprites, stone rune bastions, fire-amplifying spires, dwarven catapults, subterranean mines, magma blasters, dragonfire lanes, and Asgardian Einherjar).
- **Real-Time Synergy Scoring & Presets**: Automatic tactical evaluation across Economy, Defense, Ranged Attack, Crowd Control, Area Blast, Flame Synergy, and Freeze & Stun combos, plus one-click presets (**Best Possible Mix**, **Heavy Firepower**, **Fortified Bastion**, **Balanced Squad**).
- **Configurable Foreign Realm Rules**: Control whether foreign defenders are **Disabled**, **Limited** (with per-realm selection), or **Allowed** when defending a host realm.

### ❄️ Adaptive Fimbulwinter Wave Director

- **Four Tunable Difficulty Profiles**: Choose between **Easy**, **Normal**, **Hard**, and **Extra Hard**, scaling wave onset, salvo pace, enemy vitality, and Fimbulwinter escalation.
- **Rich Norse Enemy Roster**: Face Draugr raiders, Conehead & Buckethead warriors, Shieldwall Draugr, Berserker Draugr, Fenrir Raiders, Small & Giant Trolls, Draugr Jarls, Jötunn Frostbreakers, Magma Juggernauts, and Flame Drakes.
- **Custom Level Rules**: Fine-tune starting currency (or **Infinite Resources**) and squad slot limits individually per level or across all levels in bulk.

### 🔊 Procedural Web Audio & 100% Local-First Experience

- **Zero External Audio or Font Assets**: All sound effects are synthesized procedurally via the Web Audio API with master volume slider, mute toggle (`M` shortcut), and automatic tab-visibility suspension. Fonts (`Cinzel` and `Outfit`) are self-hosted via `@fontsource`.
- **Zero Backend & Full Privacy**: All preferences, difficulty profiles, level overrides, and squad loadouts persist locally in `localStorage` with zero remote API calls or telemetry.
- **Dark, Light & System Themes**: Seamless high-contrast light and dark modes synced across the main game and the custom Niflheim glacial `404.html` page.

### 🌍 Multi-Language Internationalization (i18n)

- Complete localization across **6 languages** (see [Supported Languages](#-supported-languages)) with lazy-loaded translation chunks, localized defender lore, stronghold briefings, and Ratatoskr quotes.

---

## 🏗️ Architecture & Key Technical Decisions

The application follows clean-code principles, modular architecture, and strict static verification:

1. **TypeScript 6 Strict Mode & Incremental Project References**:
   - Strict compiler enforcement (`strict`, `noImplicitReturns`, `noImplicitOverride`, `allowUnreachableCode: false`, `allowUnusedLabels: false`, `verbatimModuleSyntax`, `erasableSyntaxOnly`, zero `any`) with incremental builds (`incremental: true`) and `ES2022` runtime-safe `lib` alignment across `tsconfig.json`, `tsconfig.app.json`, and `tsconfig.node.json` with `@/*` path aliasing.
2. **Vite 8 (Rolldown) & On-Demand Code Splitting**:
   - MPA routing with security-headed 404 post-hook middleware, LightningCSS minification, dedicated `three-vendor` chunk splitting, dev entry warmup, and lazy-loaded 3D realm map, battle engine, defender modal, and locale chunks warmed opportunistically on first user intent.
3. **High-Performance Canvas 2D & Three.js Pipelines**:
   - LRU-budgeted `EntitySpriteCache` (capped at `1.5x` rasterization DPR), DPR-capped canvases (`<= 2.0`), pooled `ParticleSystem`, offscreen static terrain/backdrop caches, and automatic pause on tab hide or modal open.
4. **Modular Separation of Concerns**:
   - Strict ESLint ceilings keep engine/entity/unit modules under 500 lines and config/UI/utility modules under 400 lines, with domain-split Less partials under `src/styles/`.
5. **Comprehensive Vitest 4 Suite**:
   - Separate `app` (`jsdom`) and `scripts` (`node`) Vitest projects covering config, data, i18n, utils, entities, units, engine systems, UI controllers, and CLI scripts, enforcing V8 coverage thresholds (`>= 80%` lines/statements/functions, `>= 70%` branches across `src/**/*.ts`) and SonarCloud XML reporting.

---

## 📁 Project Structure

```text
ragnarok-defense/
├── .github/
│   ├── ISSUE_TEMPLATE/         # Bug report and feature request templates
│   ├── workflows/              # GitHub Actions CI/CD security and quality workflows
│   ├── CODEOWNERS              # Repository code ownership rules
│   ├── dependabot.yml          # Automated weekly dependency updates
│   ├── PULL_REQUEST_TEMPLATE.md # Pull request checklist template
│   └── SECURITY.md             # Security vulnerability reporting policy
├── .husky/                     # Git hooks (pre-commit, commit-msg, pre-push)
├── .vscode/                    # Shared workspace formatter, debug, and task configs
├── .zap/                       # OWASP ZAP baseline DAST rules
├── public/                     # Static assets, flags, robots.txt, manifest, and 404.html
├── scripts/                    # Security, secret scanning, OSV, and Lighthouse flow scripts
├── src/
│   ├── config/                 # Difficulty, level rules, foreign-units, progression, display
│   ├── data/                   # Realms, currencies, categories, defenders, icons, locations
│   ├── engine/                 # Game loop, wave director, combat, renderers, menus, audio, world3d
│   ├── entities/               # Entity, Defender, Attacker, Projectile, Resource, SnowProjectile
│   ├── i18n/                   # Typed flat translations, lazy loader, locales (en, de, id, bs, pl, sr-Cyrl)
│   ├── styles/                 # Modular Less stylesheets split by domain + index.less
│   ├── templates/              # Modular modal HTML partials inlined into index.html at build time
│   ├── test/                   # Vitest global test setup and canvas/audio mocks
│   ├── types/                  # Shared TypeScript interfaces and typed window bridge
│   ├── ui/                     # Settings modal, sound/theme/lang controls, squad & foreign-worlds modals
│   ├── units/                  # Concrete defenders/, attackers/, and projectiles/
│   ├── utils/                  # Storage cache, DOM helpers, squad synergy, loadout persistence
│   └── main.ts                 # Root shell, route guard, navigation, and idle chunk prewarming
├── CLAUDE.md / GEMINI.md       # Engineering principles, ceilings, and checklists
├── CODE_OF_CONDUCT.md          # Community code of conduct
├── COMMERCIAL.md               # Commercial licensing terms (separate contract required)
├── CONTRIBUTING.md             # Contribution guidelines and workflow
├── LICENSE                     # PolyForm Noncommercial License 1.0.0
├── NOTICE                      # PolyForm required attribution notice
├── commitlint.config.js        # Conventional Commits lint configuration
├── eslint.config.js            # ESLint 9 flat config with TS, security, and size rules
├── firebase.json               # Firebase Hosting config and HTTP security headers
├── index.html                  # Application HTML shell & pre-paint theme/lang bootstrap (inlines src/templates/)
├── lighthouserc.json           # Lighthouse CI performance and accessibility budgets
├── package.json                # Dependencies, engine constraints, and operational scripts
├── sonar-project.properties    # SonarCloud static analysis and coverage configuration
├── tsconfig.json               # Shared base TypeScript compiler options & project references
├── tsconfig.app.json           # Application & Vitest TypeScript configuration
├── tsconfig.node.json          # Node/Vite tooling TypeScript configuration
└── vite.config.ts              # Vite 8 (Rolldown) bundler and Vitest 4 runner configuration
```

---

## 🎮 How to Play

1. **Choose a Realm on Yggdrasil**: Click **Svartalfheim** on the World Tree to enter the subterranean dwarven realm.
2. **Select a Stronghold on the 3D Map**: Inspect stronghold briefings on the interactive Three.js Svartalfheim map and launch defense of **Althjof's Wheel**.
3. **Assemble Your Battle Squad**: Pick defenders matching your level's slot capacity, review live **Squad Synergy** indicators, or apply a tactical preset.
4. **Defend Against Fimbulwinter**: Collect realm currency, deploy defenders onto the battlefield grid, demolish and reposition with the shovel tool, and customize difficulty or level rules at any time from **Settings**.
5. **Keyboard Shortcuts**: Press `1`–`9` / `0` to select squad slots `1`–`10`, `D` to toggle the shovel, `Esc` to cancel selection or close modals, and `M` to mute or unmute audio.

---

## 💻 Local Development

### 📋 Prerequisites

- **Node.js**: `v22.13.0` or later (Node `v22` / `v24` LTS recommended)
- **npm**: `v10.0.0` or later

### 🚀 Getting Started

1. **Clone the repository:**

   ```bash
   git clone https://github.com/Memija/ragnarok-defense.git
   cd ragnarok-defense
   ```

2. **Install dependencies:**

   ```bash
   npm install
   ```

3. **Start the local development server:**

   ```bash
   npm run dev
   ```

   Open `http://localhost:5173/` in your browser.

4. **Build for production:**

   ```bash
   npm run build
   ```

5. **Preview the production build locally:**

   ```bash
   npm run preview
   ```

   Serves the production bundle at `http://localhost:4173/`.

---

## 🛠️ Available Scripts

| Category         | Script                           | Description                                                                                               |
| :--------------- | :------------------------------- | :-------------------------------------------------------------------------------------------------------- |
| **Development**  | `npm run dev`                    | Launches local Vite development server on port `5173`                                                     |
|                  | `npm run watch`                  | Rebuilds production bundle continuously on file changes                                                   |
|                  | `npm run build`                  | Typechecks (`tsc -b`) and builds production bundle (`vite build`)                                         |
|                  | `npm run preview`                | Serves production build locally on port `4173` for verification                                           |
| **Code Quality** | `npm run typecheck`              | Validates TypeScript types across project references without emitting files                               |
|                  | `npm run lint`                   | Lints codebase via ESLint (`--max-warnings 0`, including `eslint-plugin-security`)                        |
|                  | `npm run lint:fix`               | Auto-fixes ESLint issues with zero-warning enforcement                                                    |
|                  | `npm run format`                 | Auto-formats files with Prettier                                                                          |
|                  | `npm run format:check`           | Verifies code formatting without modifying files                                                          |
|                  | `npm run sonar:scan`             | Executes `sonar-scanner-npm` against local codebase and coverage telemetry                                |
| **Testing**      | `npm test`                       | Starts Vitest in interactive watch mode                                                                   |
|                  | `npm run test:run`               | Executes all unit tests once and exits                                                                    |
|                  | `npm run test:coverage`          | Runs test suite with V8 code coverage and Sonar XML test execution report                                 |
| **Performance**  | `npm run lighthouse`             | Runs Lighthouse CI (`lhci autorun`) for both mobile and desktop presets                                   |
|                  | `npm run lighthouse:mobile`      | Runs Lighthouse CI mobile preset audit (`./.lighthouseci/mobile`)                                         |
|                  | `npm run lighthouse:desktop`     | Runs Lighthouse CI desktop preset audit (`./.lighthouseci/desktop`)                                       |
|                  | `npm run lighthouse:flows`       | Runs Lighthouse user flows (supports `-- --quick`, `--desktop`, `--mobile`, `--light`, `--dark`)          |
|                  | `npm run lighthouse:flows:quick` | Runs quick desktop dark-theme user-flow verification                                                      |
| **Security**     | `npm run security:all`           | Executes full local security scan suite (Trivy, OSV, Gitleaks, Zizmor, SBOM, etc.)                        |
|                  | `npm run security:audit`         | Audits dependencies for critical vulnerabilities (`npm audit`)                                            |
|                  | `npm run security:codeql`        | Runs local CodeQL database creation and static security analysis                                          |
|                  | `npm run security:dast`          | Runs local OWASP ZAP baseline DAST scan via Docker                                                        |
|                  | `npm run security:gitleaks`      | Scans git history and workspace for secrets with Gitleaks                                                 |
|                  | `npm run security:licenses`      | Validates production dependency licenses against approved open-source list                                |
|                  | `npm run security:osv`           | Identifies open-source vulnerabilities via Google OSV-Scanner                                             |
|                  | `npm run security:sbom`          | Generates a CycloneDX Software Bill of Materials (`cyclonedx.sbom.json`)                                  |
|                  | `npm run security:secrets`       | Scans git staged changes for accidentally committed credentials & keys                                    |
|                  | `npm run security:socket`        | Scans dependencies for supply-chain risks via Socket.dev CLI                                              |
|                  | `npm run security:trivy`         | Scans repository filesystem and dependencies for known CVEs via Aqua Trivy                                |
|                  | `npm run security:zizmor`        | Audits GitHub Actions workflows with Zizmor                                                               |
| **Pre-Flight**   | `npm run validate`               | Runs formatting, linting, typecheck, secret/vulnerability/license audits, build, coverage & Lighthouse CI |
| **Deployment**   | `npm run deploy`                 | Builds (`predeploy`) and deploys static bundle to Firebase Hosting                                        |

---

## 🛡️ Security & Quality Assurance Pipeline

This project employs a defense-in-depth security and performance pipeline enforced via GitHub Actions CI/CD:

- **SonarCloud**: Static analysis, quality gate enforcement, code coverage, duplication (CPD), and maintainability metrics.
- **CodeQL**: Semantic code analysis detecting security vulnerabilities, data leaks, and injection risks.
- **OWASP ZAP (DAST)**: Dynamic application security testing against the built web application and HTTP security headers.
- **Lighthouse CI**: Automated mobile, desktop, and interactive user-flow audits for performance, accessibility, best practices, and SEO.
- **Aqua Trivy**: Scans repository filesystem and dependencies for known CVEs.
- **Google OSV-Scanner**: Identifies open-source vulnerabilities via the Google OSV database.
- **Gitleaks**: Prevents hardcoded secrets, credentials, and API tokens from entering git history.
- **OpenSSF Scorecard**: Automated evaluation of supply-chain security and repository hygiene.
- **Socket.dev**: Detects malicious supply-chain package behavior and typosquatting.
- **Zizmor**: Static security audit and misconfiguration analyzer for GitHub Actions workflows.
- **CycloneDX & SPDX SBOM**: Automated generation of Software Bills of Materials for dependency transparency.
- **Husky, Lint-Staged & Commitlint**: Enforces pre-commit secret checks, zero-warning linting, Prettier formatting, and Conventional Commits.

---

## 🌐 Supported Languages

| Language      | Code      | Status   |
| :------------ | :-------- | :------- |
| 🇬🇧 English    | `en`      | Complete |
| 🇩🇪 German     | `de`      | Complete |
| 🇧🇦 Bosnian    | `bs`      | Complete |
| 🇷🇸 Serbian    | `sr-Cyrl` | Complete |
| 🇮🇩 Indonesian | `id`      | Complete |
| 🇵🇱 Polish     | `pl`      | Complete |

---

## 🤝 Contributing & Security

- **Contributions**: Please read [CONTRIBUTING.md](./CONTRIBUTING.md) and our [CODE_OF_CONDUCT.md](./CODE_OF_CONDUCT.md) before submitting pull requests.
- **Security Vulnerabilities**: Please follow the responsible disclosure instructions in [.github/SECURITY.md](./.github/SECURITY.md) rather than opening a public issue.

---

## 📄 License

- **Personal & Non-Commercial Use**: Licensed under the **PolyForm Noncommercial License 1.0.0** — see [LICENSE](./LICENSE) for full details.
- **Commercial Use**: Any commercial use requires signing a separate written contract negotiated on a specific, case-by-case basis with the Owner — see [COMMERCIAL.md](./COMMERCIAL.md).
- **Attribution Notice**: Downstream redistributions must preserve the required plain-text attribution in [NOTICE](./NOTICE).
