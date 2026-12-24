# Ansaf Studio website

A static website in English (`/`) and Indonesian (`/id/`), built with [Astro](https://astro.build). There is no admin panel: projects, clients and texts are files in this folder.

## Run it

You need Node.js 22.23.4 or newer.

```
npm install
npm run dev
```

Open http://localhost:4321.

## Add or change a project

Each project is one file in `src/content/projects/`. The file name becomes the web address: `vr-diving.yaml` is `/work/vr-diving/`. Copy an existing file and edit it.

- Write `title`, `summary`, `body` and `posterAlt` in both `en` and `id`. The build stops if one is missing.
- `category` is `education`, `training`, `heritage`, `property-retail` or `campaigns`.
- `order` sets its place on the Work page. Only the homepage projects have `featuredOrder`.
- `placeholder` is the drawing shown until there is a clip. The choices are in `src/lib/projects.ts`.
- `client` appears on the page only with `clientApproved: true`.
- Set `needsReview: false` once the text has been checked.

The tests in `tests/unit/content.test.ts` list the agreed homepage projects and the full client list. Update them when you change either one.

## Add a clip

Put the original in `media-source/`, which Git ignores. Choose 6 to 10 seconds without headset menus, personal accounts or recognisable people, then run:

```
npm run make-clip -- --in media-source/diving.mp4 --slug vr-diving --start 12 --duration 8
```

It makes a silent clip under 2 MB and a still, and prints the lines to add to the project file.

## Clients

Clients are in `src/content/clients.json`.

- **Hide a client:** set `"show": false`.
- **Permission received:** add `"confirmed": true`.
- **Add a logo:** put the file in `public/clients/` and add `"logo": "/clients/name.svg"`.

## Other texts

Menus, headings and page texts are in `src/i18n/ui.ts`, in both languages. The WhatsApp number is in `src/lib/whatsapp.ts`.

## Check it

```
npm run test:unit
npm run test:e2e
npm run lighthouse
```

`test:e2e` needs its browsers once: `npx playwright install`. Run `npm run build` before `lighthouse`.

## Before going public

```
npm run launch-check
```

It lists every project without a clip or with unchecked text, every client without permission, and whether the web address is set. Set the address when you check and when you build. In PowerShell:

```
$env:SITE_URL = "https://your-domain.com"
npm run launch-check
npm run build
```

The finished site is the `dist` folder. Any host for static files can serve it.
