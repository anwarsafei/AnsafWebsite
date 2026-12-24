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
- `placeholder` is the 3D object shown until there is a clip or picture of the project itself. The choices are in `src/lib/projects.ts`.
- `year` is optional, for example `year: 2025`. It appears on the project page.
- `media.stills` is optional: up to four extra pictures under the text. Put the files in `public/` and give each one a description in both languages:

  ```yaml
  media:
    stills:
      - src: /work/vr-diving-2.jpg
        alt:
          en: A diver checks the pressure gauge
          id: Penyelam memeriksa pengukur tekanan
  ```

- `client` appears on the page only with `clientApproved: true`.
- Set `needsReview: false` once the text has been checked.

The tests in `tests/unit/content.test.ts` list the agreed homepage projects and the full client list. Update them when you change either one.

## Add a clip

Put the original in `media-source/`, which Git ignores. Choose 6 to 10 seconds without headset menus, personal accounts or recognisable people, then run:

```
npm run make-clip -- --in media-source/diving.mp4 --slug vr-diving --start 12 --duration 8
```

It makes a silent clip under 2 MB and a still, and prints the lines to add to the project file.

## The 3D stage

The homepage opens with a stage of 3D objects. Its code is in `src/stage/`, and the objects are listed in `src/stage/exhibits.ts`. Visitors without 3D, or in data-saving mode, see a still picture and plain links instead.

### Use a studio model

Save the model as `media-source/models/<id>.glb`, then run:

```
npm run models -- <id>
npm run stills
```

The studio model then replaces the one made with code. Each model needs nodes with these names, because the website moves them:

| Model | Named parts |
|---|---|
| `headset` | `plate`, `cameras`, `body`, `lenses`, `pad`, `strap` |
| `loto` | `machine`, `fan`, `panel`, `lever`, `padlock`, `tag`, `start`, `lamp` |
| `controller` | `controller` |
| `brain` | `frontal`, `parietal`, `temporal`, `occipital`, `cerebellum`, `stem` |
| `tugu` | `base`, `body`, `spire` |
| `excavator` | `body`, `boom`, `stick`, `bucket`, and a `ram` and `rod` for each cylinder: `boom1`, `boom2`, `stick`, `bucket` (for example `boom1ram`, `boom1rod`) |
| `diving` | `tank`, `regulator`, `mask` |
| `phone` | `phone` (only for still pictures) |

- Any unit and any origin will do: the website scales the model to its place and stands it in the middle. It needs Y up and its front towards +Z.
- The origin of a part is its turning point. `boom`, `stick` and `bucket` turn around their own Z axis, `fan` and `lever` around their own X axis. Each `ram` and `rod` points along its own +Z axis.
- The lockout machine also needs these places, measured in widths of the whole machine. `lever`, `padlock` and `start` must have the same parent.
  - `lever`: origin at the hinge, pointing up while the power is on. The handle is 7% above the hinge, the hole for the padlock 11%.
  - `padlock`: origin at the top of its shackle, with the body 7% below.
  - `start`: origin in the middle of the button's face. `tag`: origin at its hook, with the printed side 5% below.
  - The control panel stands at the right end. On phones the camera moves in on it, so check that view.
- To move the parts of another model further or less far, change `move` in `src/stage/exhibits.ts`.
- Give the materials the names in `src/stage/materials.ts`. The website replaces a material with one of those names by its own; it leaves any other material as it is in the file.
- Keep all models together under 5 MB. `tests/unit/models.test.ts` checks the parts and the size.

`npm run stills` makes the pictures in `public/stills/` and `public/og.png`, the picture for shared links. Name one to make only that one: `npm run stills -- brain`.

### Look at it closely

Add these to the address of the homepage:

- `?3d=always` starts the 3D at once, even on a slow device.
- `?fps` shows the time per picture and the quality level (0 is the best, 4 the lightest). 17 ms is 60 pictures a second.
- `?level=0` to `?level=4` keeps one quality level.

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

### GitHub Pages

Do not push this repository to a public one: its documents and history hold private notes and links. Send only the finished site instead.

1. On GitHub, make an empty public repository called `NAME.github.io`, where `NAME` is the name of the account or organisation. Another name does not work, because the site needs the root of its address.
2. Run this. It builds the site for that address and sends it. The first time, Git asks you to sign in to GitHub.

   ```
   npm run release -- https://github.com/NAME/NAME.github.io.git
   ```

3. In that repository, open Settings, then Pages, and check that the source is "Deploy from a branch", with `main` and `/ (root)`.

Run the same command again after every change. After you set your own domain in Settings, Pages, the next release uses it by itself.
