# Ansaf Studio Website Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Build the bilingual Ansaf Studio profile site with the "doorway" homepage, ready to view locally, with drawn placeholders until the real clips arrive.

**Architecture:** A static Astro site. One set of page templates under `src/pages/[...locale]/` produces both `/` (English) and `/id/` (Indonesian). Projects and clients are content files; interface text is one typed dictionary. The doorway is inline SVG driven by a small pure state function plus a thin DOM script.

**Tech Stack:** Astro 7.5, TypeScript 6, Vitest 5, Playwright 1.66 with `@axe-core/playwright` 4.14, `@fontsource-variable/sora` 5.3. Dev only: `@astrojs/check` 0.9, `sharp` 0.35, `lighthouse` 13.9, `ffmpeg-static` 5.3.

**Spec:** `docs/superpowers/specs/2026-12-24-ansaf-studio-website-design.md`. Product facts: `PRODUCT.md`.

## Global Constraints

- Node `>=22.23.4`. TypeScript must stay `^6`, because `@astrojs/check` does not accept 7.
- No UI framework, 3D library, analytics, cookies, contact form, email address or prices.
- English at `/`, Indonesian at `/id/`, same pages in both. Never switch language automatically.
- WhatsApp number `6285728657822`. Instagram `https://www.instagram.com/ansaf.studio/`.
- Colours: ink `#0B0B0B`, mist `#EDF3F4`, white, slate `#3B474B`, sky `#A9DDD8`, teal `#3C8F93`, deep teal `#14505C`, coral `#FF6A45`, amber `#FFC23D`. No coral or amber text on light backgrounds. Darker or lighter tones of the scene colours are allowed inside illustrations only.
- Font: Sora, self-hosted. One light theme.
- Illustrations: flat shapes, no outlines, no gradients, two or three tones per object.
- Never invent clients, years, results, testimonials, numbers or team facts. Never mention the autism therapy project. Leave out fields that are unknown.
- Homepage under 1 MB before any clip plays; each clip under 2 MB, loaded only when needed.
- Works by keyboard, meets WCAG AA contrast, honours `prefers-reduced-motion`, has no sideways scrolling at 360 px.
- Astro 7 removes line breaks between inline elements. Where a space is needed there, write `{' '}`.
- Before any UI step, load the `impeccable:impeccable` skill and read its `reference/craft-floor.md`. The spec's look wins over the skill's taste.
- Work on branch `build-site`. End commit messages with `Co-Authored-By: Claude Opus 5.6 <noreply@anthropic.com>`.

## Review Focus

1. A visitor clicks several scene buttons quickly: the last one clicked is the one shown. (Task 6)
2. A visitor filters the work, opens a project and presses Back: the filter is still on. (Task 7)
3. JavaScript is off or fails: the first scene, its project link and every project are still there. (Tasks 6 and 7)
4. A project title contains `&`, `#` or quotes: the whole title reaches the WhatsApp message. (Task 1)
5. Longer Indonesian text on a 360 px phone: nothing is cut off or scrolls sideways. (Task 11)

## File Structure

```
astro.config.mjs  playwright.config.ts  vitest.config.ts  tsconfig.json
src/content.config.ts            schemas for projects and clients
src/content/projects/<slug>.yaml one file per project, both languages
src/content/clients.json         client names, logos, show/hide
src/i18n/routes.ts               language paths
src/i18n/ui.ts                   all interface text
src/lib/whatsapp.ts              chat links
src/lib/projects.ts              sorting and selecting projects
src/layouts/Base.astro           head, header, footer, phone WhatsApp bar
src/components/                  Logo, Header, Footer, ClientList, ProjectCard,
                                 ProjectPlaceholder, WhyUs, ServiceBlocks, Process, ContactBand
src/components/doorway/          Doorway.astro and four scene files
src/scripts/                     doorway-state.ts, doorway.ts, work-filter.ts, card-clips.ts
src/styles/global.css            colours, type, base rules
src/pages/[...locale]/           index, work/index, work/[slug], services, about
src/pages/404.astro
scripts/make-clip.mjs  scripts/launch-check.mjs
tests/unit/  tests/e2e/
```

---

### Task 1: Project setup, languages and WhatsApp links

**Files:**
- Create: `package.json`, `.gitignore`, `astro.config.mjs`, `tsconfig.json`, `vitest.config.ts`, `playwright.config.ts`, `src/i18n/routes.ts`, `src/i18n/ui.ts`, `src/lib/whatsapp.ts`, `src/pages/[...locale]/index.astro` (heading only)
- Test: `tests/unit/routes.test.ts`, `tests/unit/whatsapp.test.ts`, `tests/unit/ui.test.ts`

**Interfaces (produces):**
- `type Locale = 'en' | 'id'`; `const LOCALES: readonly Locale[]`
- `localePath(locale: Locale, path: string): string`
- `switchLocalePath(pathname: string, to: Locale): string`
- `localeStaticPaths(): { params: { locale: string | undefined }; props: { locale: Locale } }[]`
- `t(locale: Locale, key: UiKey): string`; `ui: Record<Locale, Record<UiKey, string>>`
- `whatsappUrl(locale: Locale, projectTitle?: string): string`

- [ ] **Step 1: Start version control.** `git init -b main`; ignore `node_modules`, `dist`, `.astro`, `media-source`, `test-results`, `playwright-report`, `.impeccable/config.local.json`, `.impeccable/hook.cache.json`; commit the existing docs, `PRODUCT.md` and `.impeccable/config.json`; then `git switch -c build-site`.

- [ ] **Step 2: Install.** Use the versions in Tech Stack. Scripts: `dev`, `build` (`astro check && astro build`), `preview`, `test:unit` (`vitest run`), `test:e2e` (`playwright test`). In `astro.config.mjs` set `site: process.env.SITE_URL ?? 'http://localhost:4321'` and `trailingSlash: 'always'`. Playwright: `fullyParallel: true`, builds and serves `astro preview`, with nine projects named `<engine>-<width>`: chromium, firefox and webkit, each at 360, 768 and 1440. Run `npx playwright install chromium firefox webkit`.

- [ ] **Step 3: Write the failing tests**

```ts
// routes.test.ts
expect(localePath('en', '/work/')).toBe('/work/');
expect(localePath('id', '/work/')).toBe('/id/work/');
expect(localePath('id', '/')).toBe('/id/');
expect(switchLocalePath('/work/ar-brain/', 'id')).toBe('/id/work/ar-brain/');
expect(switchLocalePath('/id/work/ar-brain/', 'en')).toBe('/work/ar-brain/');
expect(switchLocalePath('/id/', 'en')).toBe('/');
expect(switchLocalePath('/id/work/', 'id')).toBe('/id/work/');

// whatsapp.test.ts
const text = (u: string) => new URL(u).searchParams.get('text');
expect(whatsappUrl('en')).toMatch(/^https:\/\/wa\.me\/6285728657822\?text=/);
expect(text(whatsappUrl('en'))).toBe("Hello Ansaf Studio, I'd like to talk about a VR or AR project.");
expect(text(whatsappUrl('id'))).toBe('Halo Ansaf Studio, saya ingin berdiskusi tentang proyek VR atau AR.');
expect(text(whatsappUrl('en', 'Tools & "Bolts" #1'))).toBe('Hello Ansaf Studio, I saw Tools & "Bolts" #1 on your website and would like to discuss something similar.');
expect(text(whatsappUrl('id', 'AR Otak'))).toBe('Halo Ansaf Studio, saya melihat AR Otak di website Anda dan ingin berdiskusi tentang proyek serupa.');

// ui.test.ts
expect(Object.keys(ui.id).sort()).toEqual(Object.keys(ui.en).sort());
for (const l of LOCALES) for (const v of Object.values(ui[l])) expect(v.trim()).not.toBe('');
```

- [ ] **Step 4: Run `npm run test:unit`.** Expected: FAIL, modules not found.

- [ ] **Step 5: Implement the three modules.** `ui.ts` starts with this fixed copy; later tasks add keys in both languages.

| Key | en | id |
|---|---|---|
| `nav.work` / `nav.services` / `nav.about` | Work / Services / About | Karya / Layanan / Tentang |
| `hero.title` | Step inside what we build. | Masuk ke dunia yang kami bangun. |
| `hero.lead` | Hands-on VR and AR for schools and universities. | VR dan AR interaktif untuk sekolah dan universitas. |
| `cta.work` | See our work | Lihat karya kami |
| `cta.whatsapp` | WhatsApp us | WhatsApp kami |

- [ ] **Step 6: Add the page.** `[...locale]/index.astro` uses `localeStaticPaths()` and prints `hero.title` in an `h1`. Run `npm run test:unit` (PASS) and `npm run build`. Expected: `dist/index.html` and `dist/id/index.html` exist.

- [ ] **Step 7: Commit** `feat: set up Astro site with English and Indonesian`.

### Task 2: Projects and clients

**Files:**
- Create: `src/content.config.ts`, `src/content/projects/*.yaml` (18 files), `src/content/clients.json`, `src/lib/projects.ts`
- Test: `tests/unit/projects.test.ts`, `tests/unit/content.test.ts`

**Interfaces (produces):**
- `const CATEGORIES = ['education','training','heritage','property-retail','campaigns'] as const`
- Project data: `title`, `summary`, `body` as `{ en: string; id: string }`; `tech: ('VR'|'AR')[]`; `category`; `client?: string`; `clientApproved: boolean` (default `false`); `year?: number`; `featuredOrder?: number`; `placeholder: PlaceholderKind`; `media: { poster?: string; clip?: string; stills: { src: string; alt: {en,id} }[] }` (stills max 4); `posterAlt: {en,id}`; `needsReview: boolean` (default `true`)
- Client data: `{ id: string; name: string; logo?: string; show: boolean }`
- `featured(projects)`: only those with `featuredOrder`, in that order
- `sortForWork(projects)`: featured first, then the table order below, stored as `order: number`
- `visibleClient(project): string | undefined`: the client only when `clientApproved` is true

- [ ] **Step 1: Write the failing tests**

```ts
// projects.test.ts, using small fixture objects
expect(featured([b2, none, a1]).map(p => p.id)).toEqual(['a1', 'b2']);
expect(visibleClient({ data: { client: 'PT SGM', clientApproved: false } })).toBeUndefined();
expect(visibleClient({ data: { client: 'PT SGM', clientApproved: true } })).toBe('PT SGM');

// content.test.ts, reading the YAML and JSON files from disk
expect(files).toHaveLength(18);
expect(featuredSlugs).toEqual(['ar-brain','ar-molecule-geometry','virtual-engineering-lab','jogja-world-heritage','vr-diving','vr-loto-training']);
expect(allText).not.toMatch(/autis/i);
expect(clients.map(c => c.name)).toEqual(['UST Jogja','PT SGM','POLRI','Polda Metro Jaya','KOMINFO','Grand Indonesia','Nasmoco']);
```

- [ ] **Step 2: Run `npm run test:unit`.** Expected: FAIL.

- [ ] **Step 3: Implement the schema and helpers,** using `glob()` for projects, `file()` for clients (both from `astro/loaders`) and `z` from `astro/zod`.

- [ ] **Step 4: Write the 18 project files** in this order. Summaries are one sentence; bodies are two or three sentences on what the user does. Use only what the title, file name and thumbnail support, and leave `needsReview: true`.

| Slug | Title en / id | Tech | Category | Client | Placeholder |
|---|---|---|---|---|---|
| `ar-brain` | AR Brain / AR Otak | AR | education | | brain |
| `ar-molecule-geometry` | AR Molecule Geometry / AR Geometri Molekul | AR | education | | molecule |
| `virtual-engineering-lab` | Virtual Engineering Lab / Lab Teknik Virtual | VR | education | | tools |
| `jogja-world-heritage` | Jogja World Heritage / Warisan Dunia Jogja | VR, AR | heritage | | monument |
| `vr-diving` | VR Diving / VR Menyelam | VR | training | | diver |
| `vr-loto-training` | VR LOTO Training / Pelatihan VR LOTO | VR | training | PT SGM | lock |
| `tandola` | Tandola | AR | education | UST Jogja | book |
| `svarga-edugame` | Svarga EduGame | AR | education | | book |
| `vr-workshop` | VR Workshop / VR Bengkel | VR | training | | tools |
| `vr-excavator` | VR Excavator / VR Ekskavator | VR | training | | machine |
| `ar-generator-guide` | AR Generator Guide / Panduan Genset AR | AR | training | PT SGM | machine |
| `vr-fueling` | VR Fueling / VR Pengisian BBM | VR | training | | machine |
| `vr-cashier` | VR Cashier / VR Kasir | VR | training | | shop |
| `ar-property` | AR Property / AR Properti | AR | property-retail | | house |
| `vr-architecture` | VR Architecture Walkthrough / VR Arsitektur | VR | property-retail | | house |
| `vr-nasmoco` | VR Office Walkthrough / VR Tur Kantor | VR | property-retail | Nasmoco | house |
| `ar-musrenbang` | AR Musrenbang 2021 | AR | campaigns | POLRI | phone |
| `mall-instagram-filter` | Instagram Filter / Filter Instagram | AR | campaigns | Grand Indonesia | phone |

- [ ] **Step 5: Run `npm run test:unit` and `npm run build`.** Expected: PASS, and the build accepts every file.

- [ ] **Step 6: Commit** `feat: add project and client content`.

### Task 3: Vector logo

**Files:**
- Create: `src/components/Logo.astro`, `src/assets/logo/mark.svg`, `src/assets/logo/logo-full.svg`, `public/favicon.svg`
- Test: `tests/unit/logo.test.ts`

**Interfaces (produces):** `<Logo variant="mark" | "full" height={number} />`, with accessible name "Ansaf Studio".

- [ ] **Step 1: Write the failing test.** With `sharp`, render `logo-full.svg` at the size of `docs/superpowers/specs/assets/ansaf-logo-original.png`, threshold both to ink or not ink at 50% luminance, ignore the tip area `x 455–475, y 35–75`, and assert fewer than 1.5% of pixels differ. Also assert that `mark.svg` contains both point lists below.

- [ ] **Step 2: Run it.** Expected: FAIL, files missing.

- [ ] **Step 3: Draw the logo** in the source image's own coordinates.
  - Large A, ink: `464,42 751,532 742,747 467,300 162,888 148,652`
  - Small triangle, `#636466`: `463,415 556,614 371,614`
  - Wordmark: crop about `x 200–776, y 788–894` and trace it once with the `potrace` npm package, installed in a temporary folder outside the project. Simplify the result to clean corners and curves.

- [ ] **Step 4: Run it.** Expected: PASS. Look at both files at 32 px and 400 px high.

- [ ] **Step 5: Commit** `feat: redraw the logo as vector`.

### Task 4: Shared page frame

**Files:**
- Create: `src/styles/global.css`, `src/layouts/Base.astro`, `src/components/{Header,Footer,ClientList}.astro`
- Modify: `src/pages/[...locale]/index.astro`, `src/i18n/ui.ts`
- Test: `tests/e2e/frame.spec.ts`

**Interfaces:**
- Consumes: Tasks 1 to 3.
- Produces: `<Base locale title description projectTitle?>`. `projectTitle` is passed to every WhatsApp link in the frame. `<ClientList />` shows a logo when there is one, otherwise the name.

- [ ] **Step 1: Write the failing tests**

```ts
await page.goto('/id/');
await expect(page.locator('html')).toHaveAttribute('lang', 'id');
await page.getByRole('link', { name: 'EN', exact: true }).click();
await expect(page).toHaveURL(/\/$/);
await expect(page.locator('html')).toHaveAttribute('lang', 'en');
await expect(page.locator('link[rel=alternate][hreflang=id]')).toHaveAttribute('href', /\/id\/$/);
await expect(page.getByRole('contentinfo').getByText('UST Jogja')).toBeVisible();
// 360 px projects only: after scrolling to the middle of the page
await expect(page.getByTestId('whatsapp-bar')).toBeInViewport();
// first Tab focuses the skip link, and Enter moves focus to <main>
```

- [ ] **Step 2: Run `npx playwright test frame`.** Expected: FAIL.

- [ ] **Step 3: Implement.** The current language is marked with `aria-current="true"`. No hamburger menu: below 480 px the three nav links sit on a second row. The WhatsApp bar shows below 768 px and never covers the footer's last line. `Base` writes title, description, canonical, `hreflang` links for both languages plus `x-default` (English), and Open Graph tags. The only preloaded font is Sora's Latin file.

- [ ] **Step 4: Run it.** Expected: PASS. **Step 5: Commit** `feat: add header, footer and language switch`.

### Task 5: The doorway artwork

**Files:**
- Create: `src/components/doorway/Doorway.astro`, `src/components/doorway/scenes/{Learning,Heritage,Training,Underwater}.astro`, `src/components/doorway/scenes.ts`
- Modify: `src/pages/[...locale]/index.astro`, `src/i18n/ui.ts`
- Test: `tests/e2e/doorway.spec.ts`

**Interfaces (produces):**
- `SCENES: { id: 'learning'|'heritage'|'training'|'underwater'; projectSlug: string }[]`, in this order, linked to `ar-brain`, `jogja-world-heritage`, `vr-loto-training`, `vr-diving`
- DOM: `[data-doorway]`; `[data-scene="<id>"]` groups; `[data-portal]` triangle; `[data-scene-button="<id>"]`; `[data-doorway-toggle]`; `[data-scene-caption]` link

- [ ] **Step 1: Write the failing test.** With JavaScript disabled, `/` shows the `learning` scene only, the caption links to `/work/ar-brain/`, and the scene buttons and toggle are hidden. At 360 px the `h1` is above the doorway; at 1440 px the doorway is to its right.

- [ ] **Step 2: Run `npx playwright test doorway`.** Expected: FAIL.

- [ ] **Step 3: Draw it.** Start from `docs/superpowers/specs/assets/homepage-sketch-a.svg`. Use the logo's coordinates: the A as in Task 3, scenes clipped to `467,300 742,747 162,888`, and the coral portal triangle at `500,440 566,585 434,585`. The same headset figure appears in all four scenes and always reaches for the triangle.
  - Learning: desk, bookshelf, large brain in two or three colours with label dots.
  - Heritage: Merapi, low city line, white-and-gold Tugu monument.
  - Training: tool wall, power panel, large padlock.
  - Underwater: reef, fish, bubbles; the figure wears fins and a tank.

- [ ] **Step 4: Run it, then look at it.** Expected: PASS. Screenshot each scene at 360 and 1440 px and check them side by side for matching scale, style and a clear silhouette. Redraw weak ones before moving on.

- [ ] **Step 5: Commit** `feat: draw the doorway and its four worlds`.

### Task 6: The doorway in motion

**Files:**
- Create: `src/scripts/doorway-state.ts`, `src/scripts/doorway.ts`
- Modify: `src/components/doorway/Doorway.astro`, `src/i18n/ui.ts`
- Test: `tests/unit/doorway-state.test.ts`, `tests/e2e/doorway.spec.ts`

**Interfaces (produces):**
- `type DoorwayState = { index: number; playing: boolean }`
- `type DoorwayEvent = { type: 'tick' } | { type: 'pick'; index: number } | { type: 'toggle' }`
- `reduce(state: DoorwayState, event: DoorwayEvent, count: number): DoorwayState`

- [ ] **Step 1: Write the failing tests**

```ts
expect(reduce({ index: 3, playing: true }, { type: 'tick' }, 4)).toEqual({ index: 0, playing: true });
expect(reduce({ index: 1, playing: false }, { type: 'tick' }, 4)).toEqual({ index: 1, playing: false });
expect(reduce({ index: 0, playing: true }, { type: 'pick', index: 2 }, 4)).toEqual({ index: 2, playing: false });
expect(reduce({ index: 2, playing: false }, { type: 'toggle' }, 4)).toEqual({ index: 2, playing: true });
```

End-to-end, using `page.clock` for time:
  - after 6 s the scene is `heritage`, and its caption links to `/work/jogja-world-heritage/`
  - after pressing Pause, 20 s later the scene has not changed
  - clicking Heritage, Training, Underwater with no wait ends on `underwater`, and it stays there
  - with `reducedMotion: 'reduce'`, nothing changes after 20 s, the toggle reads "Play", and picking a scene swaps it at once
  - while `document.hidden` is true no scenes advance, and returning does not trigger a burst of changes

- [ ] **Step 2: Run both suites.** Expected: FAIL.

- [ ] **Step 3: Implement.** Interval 6000 ms. Transition: the triangle scales up over 350 ms until it covers the opening, the scene swaps, then it scales down over 350 ms. Animate `transform` only. A pick during a transition replaces the target scene; it does not queue. The timer also stops while the doorway is off screen. Scene buttons use `aria-pressed`; automatic changes are not announced to screen readers. On scroll, the doorway grows from 1 to 1.08 with CSS `animation-timeline: view()` inside `@supports` and `prefers-reduced-motion: no-preference`; no scroll listener.

- [ ] **Step 4: Run both suites.** Expected: PASS. Watch one full cycle in the browser.

- [ ] **Step 5: Commit** `feat: bring the doorway to life`.

### Task 7: Work page

**Files:**
- Create: `src/components/{ProjectCard,ProjectPlaceholder}.astro`, `src/pages/[...locale]/work/index.astro`, `src/scripts/{work-filter,card-clips}.ts`
- Modify: `src/i18n/ui.ts`
- Test: `tests/e2e/work.spec.ts`

**Interfaces (produces):** `<ProjectCard project locale />`; `<ProjectPlaceholder kind={PlaceholderKind} />` for `brain, molecule, tools, monument, diver, lock, book, machine, shop, house, phone`. A card uses `media.poster` when present, otherwise the placeholder.

- [ ] **Step 1: Write the failing tests**
  - `/work/` shows 18 cards; choosing Training shows 7 and sets `?category=training`
  - opening a project from that view and going Back still shows 7, with Training pressed
  - `?category=nonsense` shows all 18
  - with JavaScript disabled, all 18 cards show and the filter is hidden
  - a card with a clip requests no `.mp4` until hover or keyboard focus, and then plays muted (use a test-only page or a routed fixture, not a fake project)

- [ ] **Step 2: Run `npx playwright test work`.** Expected: FAIL.

- [ ] **Step 3: Implement.** Filter labels: All, Education, Training, Heritage, Property and retail, Campaigns / Semua, Edukasi, Pelatihan, Warisan budaya, Properti dan ritel, Kampanye. The filter updates the address with `history.replaceState`, and a short live message gives the count. The whole card is one link. Clips never autoplay on touch devices or with reduced motion.

- [ ] **Step 4: Run it.** Expected: PASS. **Step 5: Commit** `feat: add the work page with filters`.

### Task 8: Project pages

**Files:**
- Create: `src/pages/[...locale]/work/[slug].astro`
- Modify: `src/i18n/ui.ts`
- Test: `tests/e2e/project.spec.ts`

- [ ] **Step 1: Write the failing tests**
  - `/work/ar-brain/` and `/id/work/ar-brain/` show their own title and body
  - every WhatsApp link on `/id/work/ar-brain/` has a message containing "AR Otak"
  - the page shows no "Client" or "Year" label, since neither is confirmed, and the text "PT SGM" is absent from the `main` of `/work/vr-loto-training/`
  - the language switch on a project page leads to the same project

- [ ] **Step 2: Run `npx playwright test project`.** Expected: FAIL.

- [ ] **Step 3: Implement.** Order: title and VR/AR label, clip or placeholder, summary, body, stills, client and year when allowed, WhatsApp button, next project. Clips use `controls muted playsinline preload="none"` with the poster.

- [ ] **Step 4: Run it.** Expected: PASS. **Step 5: Commit** `feat: add project pages`.

### Task 9: The rest of the homepage

**Files:**
- Create: `src/components/{WhyUs,ServiceBlocks,Process,ContactBand}.astro`
- Modify: `src/pages/[...locale]/index.astro`, `src/i18n/ui.ts`
- Test: `tests/e2e/home.spec.ts`

**Interfaces (produces):** `<ServiceBlocks locale detailed?: boolean />`, reused on Services; `<WhyUs locale />`, reused on About.

- [ ] **Step 1: Write the failing test.** `h2` sections appear in this order: clients, selected work, why us, services, process, contact. Selected work lists exactly the six featured titles in order. VR and AR come before mobile apps, websites and AI in the page order.

- [ ] **Step 2: Run `npx playwright test home`.** Expected: FAIL.

- [ ] **Step 3: Implement** with this copy (Indonesian equivalents go in `ui.ts`):
  - Why us: "Made in-house": 3D models, animation and apps come from one team. "Learn by doing": people practise each step, not just watch. "Affordable and flexible": we shape the project around your needs and budget.
  - Process: Talk, Prototype, Build, Handover, with one short line each.
  - Contact: "Have a project in mind?" / "Punya ide proyek?"

  Avoid a page of identical card rows: selected work gives AR Brain more space than the others, and why us is type-led, without icons.

- [ ] **Step 4: Run it.** Expected: PASS. **Step 5: Commit** `feat: complete the homepage`.

### Task 10: Services, About and the not-found page

**Files:**
- Create: `src/pages/[...locale]/services.astro`, `src/pages/[...locale]/about.astro`, `src/pages/404.astro`
- Modify: `src/i18n/ui.ts`
- Test: `tests/e2e/pages.spec.ts`

- [ ] **Step 1: Write the failing test.** Services shows VR and AR with at least three project links each; mobile apps, websites and AI integration have no project links; one line lists 3D modelling, 3D animation and Instagram filters. About mentions Yogyakarta and contains no four-digit year, `@gmail` or `mailto:`. An unknown address shows the 404 page with English and Indonesian text and links to both homepages.

- [ ] **Step 2: Run `npx playwright test pages`.** Expected: FAIL.

- [ ] **Step 3: Implement.** The VR and AR illustrations reuse the headset figure from Task 5. **Step 4: Run it.** Expected: PASS.

- [ ] **Step 5: Commit** `feat: add services, about and 404 pages`.

### Task 11: Whole-site quality checks

**Files:**
- Create: `tests/e2e/site.spec.ts`, `tests/e2e/weight.spec.ts`, `scripts/lighthouse.mjs`
- Modify: whatever the checks find

- [ ] **Step 1: Write the site tests,** run over every page found in `dist`:
  - each English page has an Indonesian twin, and the reverse
  - every internal link returns 200
  - every `wa.me` link has the right number and a non-empty message in the page's language
  - no axe violations at WCAG A and AA
  - `document.documentElement.scrollWidth <= innerWidth` at 360 px in both languages
  - every `img` and every meaningful `svg` has a text alternative
  - on `/`, all responses total under 1,000,000 bytes and none is an `.mp4`

- [ ] **Step 2: Run all nine browser projects.** `npm run test:e2e` runs them in parallel. Fix what fails, then run again until everything passes.

- [ ] **Step 3: Run Lighthouse,** mobile settings, on `/`, `/work/` and `/work/ar-brain/`, one at a time and not alongside other tests, since parallel runs distort the scores. Fail under 90 for performance or accessibility.

- [ ] **Step 4: Look at every page** at 360, 768 and 1440 px in both languages. Run the `impeccable:impeccable` skill's `audit`, fix material findings, and rerun the affected tests.

- [ ] **Step 5: Commit** `test: add site-wide quality checks`.

### Task 12: Clip preparation and launch checklist

**Files:**
- Create: `scripts/make-clip.mjs`, `scripts/launch-check.mjs`, `README.md`
- Test: `tests/unit/make-clip.test.ts`, `tests/unit/launch-check.test.ts`

**Interfaces (produces):**
- `node scripts/make-clip.mjs --in <file> --slug <slug> --start <s> --duration <6-10>` writes `public/media/<slug>.mp4` and `public/media/<slug>.webp`
- `launchIssues(input: { projects; clients; siteUrl?: string }): string[]`; `npm run launch-check` prints them and exits 1 if there are any

- [ ] **Step 1: Write the failing tests.** `make-clip`: a generated 12-second test video with sound becomes an H.264 file of the asked length, no wider than 1280 px, under 2,000,000 bytes, with no audio track; durations of 5 and 11 are refused; a missing input gives a clear message. `launch-check`: reports each project still using a placeholder, each `needsReview: true`, each shown client that is not confirmed, and a missing `SITE_URL`; returns `[]` when all is ready.

- [ ] **Step 2: Run `npm run test:unit`.** Expected: FAIL.

- [ ] **Step 3: Implement.** Add `confirmed: boolean` (default `false`) to the client schema for this check. If a clip is over 2 MB, encode again at lower quality, and stop with an error if it still does not fit. Originals live in `media-source/`, which Git ignores.

- [ ] **Step 4: Run it.** Expected: tests PASS; `npm run launch-check` lists what is still needed from Ansaf Studio.

- [ ] **Step 5: Write `README.md`:** how to run the site, add a project, add a client logo, hide a client, make a clip, and check launch readiness.

- [ ] **Step 6: Commit** `feat: add clip tool and launch checklist`.

---

## After this plan

When the original videos are in `media-source/`: watch each one, choose 6 to 10 seconds without menus, personal accounts or recognisable people, run the clip tool, and correct that project's text to match what the video shows. Publishing waits for a clean launch check and Ansaf Studio's go-ahead.
