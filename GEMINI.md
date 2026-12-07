# Coding Principles & Guidelines

Ragnarök Defense (`ragnarok-defense`) is a **100% local-first, zero-backend** Norse mythology tower defense web game built with **TypeScript 6**, **Vite 8 (Rolldown)**, **Three.js**, **HTML5 Canvas 2D**, **Procedural Web Audio API**, self-hosted **`@fontsource/cinzel`** & **`@fontsource/outfit`**, and modular **Less** stylesheets.

---

## 1. DRY Principle (Don't Repeat Yourself)

**CRITICAL RULE:** Before writing ANY new code, verify whether similar functionality already exists in the codebase.

### Pre-Implementation Checklist

- [ ] **Search existing code** — Use grep/codebase search before writing new utilities, renderers, or UI controls
- [ ] **Check config & persistence** — Inspect `src/config/` (`app-config.ts`, `difficulty-config.ts`, `level-config.ts`, `foreign-units-config.ts`, `progression-config.ts`, `display-config.ts`) before adding new settings or `localStorage` keys
- [ ] **Check static domain data** — Inspect `src/data/` (`worlds.ts`, `currencies.ts`, `categories.ts`, `defenders.ts`, `defender-icons.ts`, `defender-queries.ts`, `locations.ts`) before defining realm, unit, or stronghold metadata
- [ ] **Check shared utilities & types** — Inspect `src/utils/` (`storage.ts`, `dom.ts`, `squad-synergy.ts`) and `src/types/` (`game.ts`, `window.ts`)
- [ ] **Check existing translation keys** — Search `src/i18n/types.ts` and `src/i18n/locales/en.ts` before adding duplicate keys

### Shared Code Locations

- `src/config/` — App configuration constants, difficulty profiles, level rules, foreign-units policies, and display helpers
- `src/data/` — Static Nine Realms datasets, currencies, defender registries, SVG icon definitions, and campaign stronghold metadata
- `src/engine/` — Core game loop, wave director, combat & rendering systems, menus, 3D world (`world3d/`), sprite cache, grid, particles, and Web Audio synthesizer (`audio/`)
- `src/entities/` — Abstract entity base classes (`Entity`, `Defender`, `Attacker`, `Projectile`, `Resource`, `SnowProjectile`)
- `src/i18n/` — Typed flat translation keys, lazy-loaded locale bundles, locale metadata, and Ratatoskr quotes
- `src/styles/` — Modular Less stylesheets separated by domain and imported by `src/styles/index.less`
- `src/templates/` — Modal HTML partials (`settings-modal.html`, `defender-modal.html`, `warning-modal.html`, `foreign-worlds-modal.html`) inlined into `index.html` by Vite at build time
- `src/test/` — Vitest global test setup (`setup.ts`), HTML-partial-expanding DOM fixture (`dom-fixture.ts`), and canvas/audio mocks
- `src/types/` — Shared TypeScript interfaces, game context contracts, and typed global window bridge
- `src/ui/` — DOM modal and settings controllers (`settings-modal`, `defender-selection/`, `foreign-worlds-modal`)
- `src/units/` — Concrete defender, attacker, and projectile implementations (`defenders/`, `attackers/`, `projectiles/`)
- `src/utils/` — Pure helper functions (safe storage, DOM helpers, squad synergy scoring, loadout persistence)

### Refactoring Triggers

Stop and extract a shared abstraction whenever you see:

1. Identical or near-identical rendering, collision, or state logic in 2+ places
2. Duplicated `localStorage` read/write/caching blocks outside `src/utils/storage.ts`
3. Repeated modal open/close, keyboard escape, or badge-updating logic across UI controllers
4. Repeated Less variables or mixin patterns that belong in `src/styles/tokens.less`

---

## 2. Project Structure & Modular Architecture

### Folder Organization

```text
public/                 # Static assets served at root (/assets, /flags, 404.html, apple-touch-icon.png, favicon.svg, robots.txt, site.webmanifest)
scripts/                # Node CLI scripts (Lighthouse flows, security orchestration, OSV summaries, secret checks)
src/
├── config/             # App version, difficulty profiles, level parameters, foreign-unit rules, progression
├── data/               # Realms, currencies, categories, defender definitions, SVG icons, campaign locations
├── engine/             # Core battle engine, menus, 3D Svartalfheim world, audio synthesizer, sprite cache, grid, particles
├── entities/           # Abstract base classes (Entity, Defender, Attacker, Projectile, Resource, SnowProjectile)
├── i18n/               # Typed flat translations, lazy loader, locale metadata, locales/ (en, de, id, bs, pl, sr-Cyrl)
├── styles/             # Modular Less partials split by feature/domain + index.less entry
├── templates/          # Modal HTML partials inlined into index.html by Vite at build time
├── test/               # Vitest global test setup (setup.ts), DOM fixture (dom-fixture.ts) & test mocks
├── types/              # Shared TypeScript interfaces & typed window bridge
├── ui/                 # Settings modal, sound/theme/language controls, defender selection & foreign worlds modals
├── units/              # Concrete defenders/, attackers/, and projectiles/
├── utils/              # Pure utilities (storage, DOM sanitization, SVG scoping, squad synergy, loadouts)
└── main.ts             # Root application shell, view orchestration & idle chunk prewarming
```

### Styling Architecture (No Inline Styles)

**CRITICAL RULE:** Separate all styling into modular Less partials under `src/styles/` imported by `src/styles/index.less`. Inline `style="..."` attributes in HTML templates are forbidden (dynamic CSS custom properties like `--vol-percent` or `--world-color` via `element.style.setProperty(...)` are permitted for theme tokens).

### File Size & Extraction Limits

Keep files small and focused on a single responsibility. ESLint enforces hard ceilings in `eslint.config.js`:

- **Engine, Entities & Units** (`src/{engine,entities,units}/**/*.ts`): Target `< 350` lines, hard max **`500` lines** (`max-lines-per-function: 420`)
- **Config, UI & Utils** (`src/{config,ui,utils}/**/*.ts`): Target `< 250` lines, hard max **`400` lines** (`max-lines-per-function: 350`)
- **Scripts** (`scripts/**/*.{js,mjs}`): Hard max **`400` lines** (`max-lines-per-function: 80`, `complexity: 15`)
- **Stylesheet Partials** (`src/styles/*.less`): Keep focused per UI feature or realm theme

Extract sub-modules, renderers, or pure helpers early—do not wait until a file hits the ESLint ceiling.

### Naming Conventions

| Artifact              | Convention                            | Example                                         |
| --------------------- | ------------------------------------- | ----------------------------------------------- |
| Classes / Entities    | `PascalCase`                          | `SoundManager.ts`, `DefenderSelectionModal.ts`  |
| Utility / config / UI | `kebab-case`                          | `wave-director.ts`, `squad-synergy.ts`          |
| Functions & variables | `camelCase`                           | `computeOrdnanceDamage`, `getDifficultyProfile` |
| Constants             | `SCREAMING_SNAKE_CASE`                | `DIFFICULTY_PROFILES`, `SECURITY_HEADERS`       |
| Booleans              | Prefixed `is`, `has`, `can`, `should` | `isSlowed`, `isUnlocked`, `shouldPauseMenus`    |

---

## 3. State, Navigation & Performance (Local-First)

### Local-First Persistence

- **Zero Backend:** Ragnarök Defense runs entirely in the browser with no backend server, remote fonts, or external API calls. Do **not** introduce telemetry SDKs, external CDN scripts, or backend service layers.
- **Centralized Storage:** Read and mutate persistent preferences (`localStorage`) exclusively through `src/utils/storage.ts` and `src/config/`—never scatter unchecked `localStorage` calls across renderers or units.

### View & Chunk Lazy Loading

- The root shell (`src/main.ts`) orchestrates transitions across the Yggdrasil Main Menu, 3D Svartalfheim Map Menu, Defender Selection Modal, and Active Battle Canvas.
- Heavy modules (`Three.js` 3D map, `Game` engine, `DefenderSelectionModal`, non-English locales) are dynamically imported on demand and warmed during browser idle time (`requestIdleCallback`).

### Rendering & Memory Performance

- Cap canvas backing DPR via `getEffectiveDpr()` (`<= 2.0`) and animated entity sprite rasterization via `EntitySpriteCache` (`<= 1.5x` with LRU eviction) to avoid GPU fill-rate penalties on HiDPI screens.
- Use pooled particles (`ParticleSystem`), pre-baked offscreen canvas caches, and automatic pause on `document.hidden` / modal open so idle CPU/GPU usage drops to zero.
- Always clean up `requestAnimationFrame` handles, timers, Web Audio nodes, Three.js geometries/materials/renderers, and DOM listeners on `stop()` / `dispose()`.

---

## 4. TypeScript, Code Quality & Formatting

### Strict TypeScript (`tsconfig.json`)

- `strict: true`, `noUnusedLocals: true`, `noUnusedParameters: true`, `noImplicitReturns: true`, `noImplicitOverride: true`, `noFallthroughCasesInSwitch: true`, `noUncheckedSideEffectImports: true`, `allowUnreachableCode: false`, `allowUnusedLabels: false`, and `incremental: true` (project references: `tsconfig.app.json` + `tsconfig.node.json`).
- `verbatimModuleSyntax: true` — Always use `import type { ... }` for type-only imports.
- `erasableSyntaxOnly: true` — Do **not** use TypeScript `enum`, runtime `namespace`, or constructor parameter properties; use union literal types (`type DifficultyLevel = 'easy' | 'normal' | 'hard' | 'extra_hard'`) or `as const` objects instead.
- `@/*` path alias maps to `./src/*` (`tsconfig.app.json` + Vite `tsconfigPaths: true`).

### Mandatory ESLint & Quality Rules (`eslint.config.js`)

- **No `any` (`@typescript-eslint/no-explicit-any`):** Use concrete interfaces, generics, or `unknown` with type guards. Global hooks on `window` MUST be declared in `src/types/window.ts`.
- **Curly braces always (`curly: ['error', 'all']`):** Every `if`, `else`, `for`, and `while` block MUST use `{ ... }`, even for a single line.
- **Strict equality (`eqeqeq`):** Always use `===` / `!==` (`== null` check is permitted).
- **Bounded complexity:** Max nesting depth `4` (`max-depth`), max function parameters `6` (`max-params` — group into an options object when > 4). Prefer early-return guard clauses.
- **No `console.log` in `src/`:** `no-console` permits only `console.warn`, `console.error`, and `console.debug` in application code.
- **No dead code:** Delete commented-out code and unused exports; extract magic numbers into named constants.

### Prettier Formatting (`.prettierrc`)

All files use Prettier (`npm run format`): **`semi: false`**, **`singleQuote: true`**, **`trailingComma: 'all'`**, **`printWidth: 100`**, **`tabWidth: 2`**, **`endOfLine: 'lf'`**.

### Import Sorting (`eslint-plugin-simple-import-sort`)

Imports are auto-sorted into **4 blank-line-separated groups** (`npm run lint:fix`):

```ts
// 1. Node built-ins and third-party packages
import * as THREE from 'three'

// 2. @/ aliased internal imports (when used)
import type { DifficultyProfile } from '@/config'

// 3. Relative internal imports
import { SoundManager } from '../audio'

// 4. Stylesheets
import './styles/index.less'
```

---

## 5. Error Handling, Security & Licensing

### Error Handling

- Guard storage (`localStorage`), Web Audio (`AudioContext`), and WebGL initialization against browser restrictions or unavailable contexts—never crash the game loop.
- Log unexpected technical errors with `console.warn` / `console.error` rather than silently swallowing critical failures.

### Security & Data Integrity

- **Untrusted Inputs:** Treat all `localStorage` values and URL query parameters as untrusted—validate types, enums, and numeric bounds before applying.
- **XSS Prevention:** Escape dynamic text before inserting into HTML templates or construct elements via `textContent` / safe DOM builders in `src/utils/dom.ts`.
- **Secrets & Environment Variables:** Prefix public Vite variables with `VITE_` and never store secrets or tokens in the repo (`npm run security:secrets` and `npm run security:gitleaks` must pass).

### Licensing & Author Privacy

- Licensed under **PolyForm Noncommercial License 1.0.0** (`PolyForm-Noncommercial-1.0.0` in `LICENSE`, attribution in `NOTICE`, commercial terms in `COMMERCIAL.md`).
- **Author Privacy Rule:** Never insert a personal author name into source files, documentation, or package metadata—always use `Owner` or `Repository Owner`.

---

## 6. Accessibility (A11y) & Lighthouse Gates (100% Rule)

**CRITICAL:** CI and local Lighthouse budgets (`lighthouserc.json` & `scripts/lighthouse-flow.mjs`) require **`100` (`1.0`)** on **Accessibility**, **Best Practices**, and **SEO** (`Performance >= 80`), **zero console errors**, **zero third-party network requests**, and Core Web Vitals limits (`CLS <= 0.1`, `TBT <= 300 ms`, `LCP <= 4000 ms`) across mobile, desktop, and user flows.

- **WCAG AA Color Contrast:** Every text/background pair must meet WCAG AA (`>= 4.5:1` normal text, `>= 3:1` large text & UI components) in **both** dark and light themes.
- **WCAG 2.5.3 Label in Name:** Never attach an `aria-label` that overrides or omits a button's visible text. Omit `aria-label` when visible text is already descriptive, or ensure `aria-label` contains the exact visible text string.
- **Sequential Heading Order:** Follow strict `<h1>` → `<h2>` → `<h3>` hierarchy without skipping levels.
- **Accessible Controls:** Icon-only buttons MUST have localized `aria-label` and `title`; images MUST have `alt` (`alt=""` if decorative); segmented radio groups MUST use `role="radiogroup"` + `role="radio"` + `aria-checked`; tabs MUST use `role="tablist"` + `role="tab"` + `role="tabpanel"`; all interactive elements MUST be keyboard operable.

---

## 7. Internationalization (i18n)

### Usage & Rules

Ragnarök Defense uses a typed lazy-loaded i18n system under `src/i18n/` (`en`, `de`, `id`, `bs`, `pl`, `sr-Cyrl`):

```ts
import { t } from '@/i18n'

const label = t('commence_defense')
```

- **Zero hardcoded UI strings:** Every user-facing label, `aria-label`, `title`, toast, and wave banner must come from `src/i18n/`.
- **Flat typed keys:** Maintain 100% key parity across all locales via `TranslationKey` / `TranslationDictionary` in `src/i18n/types.ts` (enforced by `src/i18n/i18n.test.ts`).
- **German compound words:** Always write complete compound words rather than hyphenated truncations.

### Adding a New Language Checklist

1. **Declare Locale:** Add the locale code to `SupportedLang` in `src/i18n/types.ts`.
2. **Metadata:** Register display label, order, and flag icon in `src/i18n/locale-meta.ts`.
3. **Translations:** Create `src/i18n/locales/<locale>.ts` exporting `dict: TranslationDictionary` and `quotes: string[]`.
4. **Loader:** Register the dynamic chunk loader in `src/i18n/locale-loader.ts`.
5. **HTML Bootstrap & 404 Page:** Add the locale code to `supportedLang` in `index.html`, the language selector dropdown in `src/templates/settings-modal.html`, and the `COPY` dictionary in `public/404.html`.
6. **Verify Parity:** Run `npm run test:run` (`src/i18n/i18n.test.ts` checks every locale against English keys and Ratatoskr quotes).

---

## 8. Testing, Validation & Commits

### Testing (`Vitest 4`: `app` in `jsdom` + `scripts` in `node`)

- Co-locate unit tests alongside source files (`src/**/*.test.ts`, running in `jsdom` with `src/test/setup.ts` and `src/test/dom-fixture.ts`) and script specs (`scripts/*.spec.{js,mjs}`, running in `node`).
- Maintain V8 coverage thresholds (`lines >= 80%`, `statements >= 80%`, `functions >= 80%`, `branches >= 70%`).
- Test configuration bounds, squad synergy calculations, wave director scaling, entity combat/collision mechanics, i18n parity, audio manager persistence, and DOM UI controller interactions.
- Add concise JSDoc (`@param`, `@returns`) on exported utilities, config APIs, and core engine methods.

### Quality Gate Commands

- `npm run format:check` / `npm run format` — Prettier check / write
- `npm run lint` — ESLint with `--max-warnings 0`
- `npm run typecheck` — TypeScript project-references check (`tsc -b --noEmit`)
- `npm run test:run` / `npm run test:coverage` — Vitest test suite & V8 coverage
- `npm run lighthouse` / `npm run lighthouse:flows:quick` — Mobile, desktop & user-flow Lighthouse audits
- `npm run validate` — Full gate (format, lint, typecheck, secrets, gitleaks, audit, licenses, build, coverage, Lighthouse)

### Conventional Commits (`commitlint.config.js` + Husky)

All commit messages are validated by Commitlint via Husky (`feat:`, `fix:`, `refactor:`, `perf:`, `test:`, `docs:`, `chore:`, `ci:`, `build:`, `style:`):

```text
feat(wave-director): add adaptive Fimbulwinter difficulty profiles
```
