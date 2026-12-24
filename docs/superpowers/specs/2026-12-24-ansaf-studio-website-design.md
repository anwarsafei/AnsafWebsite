# Ansaf Studio website: design

Date: 24 December 2026
Status: approved by Ansaf Studio on 24 December 2026

Items marked **(my call)** were chosen by Claude, not by Ansaf Studio. Change any of them.

## What this is and why

A company profile website for Ansaf Studio, a VR and AR studio in Yogyakarta. Today the studio's public face is an Instagram profile and a Google Drive folder. Neither shows a new client quickly what the studio does or who it has worked for.

The site should make a visitor think "these people can build the learning app I need" and then start a WhatsApp chat.

**Main audience (confirmed):** schools and universities: teachers, lecturers and researchers who need a VR or AR learning app. Industry, government and brands come second.

**Why clients choose the studio (confirmed):** everything is made in-house, the work is hands-on simulation, and the studio is affordable and flexible. These three points appear on the homepage and About page, without prices or comparisons. Product facts live in `PRODUCT.md`.

### What Ansaf Studio asked for

- Focus on VR and AR. Mobile apps, websites and AI integration are also offered.
- English and Indonesian, with English as the main language.
- Vector-style illustrations about VR and technology.
- A simple list of clients, with logos where possible.
- Direction A, "the doorway".

### Goals

1. Within five seconds, a visitor knows the studio makes VR and AR.
2. Real projects are one click from the homepage.
3. WhatsApp is reachable from every screen.
4. It works well on an ordinary Android phone on mobile data.

### Not included

Blog, online shop, prices, login, an admin panel, a contact form, and in-browser VR or 3D. The doorway is flat vector art, not a 3D scene.

### What would make it a failure

- It looks like any other tech company: dark background, neon glow, stock headset photos.
- The illustration is lovely but the real work is hard to find.
- It claims clients, numbers or results nobody has confirmed.

## Approaches considered

| Approach | Trade-off |
|---|---|
| **A. The doorway (chosen)** | The logo's "A" is an entrance to VR worlds. Unique to this logo, credible and light. Less playful, with one main picture. |
| B. The project map | Clickable isometric tiles. Shows range, but needs the most drawing and is cramped on phones. |
| C. Inside the headset | Says "VR" fastest, but many VR companies use the idea and it leaves little room for text. |

Ansaf Studio chose A.

## The look

Reference: `assets/homepage-sketch-a.svg`. It is a rough sketch: keep its idea, palette and composition, and draw the final art with more care.

### The doorway

The large "A" stands on the right side of the homepage opening. A scene shows through the opening under the A. A person in a headset stands inside, reaching for the logo's small triangle, which floats like a virtual object.

There are four scenes **(my call)**. Each one is also a way into a real project:

| Scene | What is drawn | Opens |
|---|---|---|
| Learning | Classroom desk with a large floating brain (first scene shown) | AR Brain |
| Heritage | Mount Merapi and the Tugu monument, as in the sketch | Jogja World Heritage |
| Training | Workshop, tool wall, padlocked power panel | VR LOTO training |
| Underwater | Diver, reef, bubbles | VR Diving |

Behaviour:

- Four small labelled buttons under the doorway pick the scene. The scene's caption links to its project.
- Scenes change every 6 seconds until the visitor picks one or presses pause. A pause button is always visible beside the labels.
- Between scenes, the triangle grows to fill the opening, then shrinks to reveal the next world.
- On scroll, the doorway grows slightly, as if you are walking in. Scrolling is never blocked or slowed.
- Visitors who ask their device for less motion get still scenes: no automatic change and no zoom.
- On phones, the headline comes first and the doorway sits below it at full width.

### Logo

Source: `assets/ansaf-logo-original.png`. It is a bitmap, so it must be redrawn as a vector. Corner points measured from the image, in its own pixels:

- Large A: `464,42 751,532 742,747 467,300 162,888 148,652`
- Small triangle: `463,415 556,614 371,614`

The tiny notch at the tip of the A looks like a drawing slip, so it is left out **(my call)**. The "ANSAF" wordmark is traced from the image, not retyped in a similar font. The normal logo stays black and grey. Only inside the doorway does the triangle turn coral.

### Colour and type (my call)

| Use | Colour |
|---|---|
| Text, logo, main buttons | Ink `#0B0B0B` |
| Page background | Mist `#EDF3F4`, with white sections |
| Secondary text | Slate `#3B474B` |
| Scene colours | Sky `#A9DDD8`, teal `#3C8F93`, deep teal `#14505C` |
| Highlights in the art | Coral `#FF6A45`, amber `#FFC23D` |

Coral and amber are for illustration and small marks, not for text on light backgrounds, where they are hard to read. Font: Sora for headings and body, hosted with the site. One light theme only.

All illustrations share one style: flat shapes, no outlines, no gradients, two or three tones per object.

## Pages

Every page has the same header (logo, Work, Services, About, EN / ID) and a footer with WhatsApp, Instagram and the client list. On phones, the WhatsApp button stays at the bottom of the screen.

### Home

```
+--------------------------------------------------+
| ANSAF   Work  Services  About            EN / ID |
|                                       /\         |
|  Step inside                         /  \        |
|  what we build.                     / /\ \       |
|  Hands-on VR and AR for            / /  \ \      |
|  schools and universities.        / /scene\ \    |
|  [See our work]  WhatsApp us     / /   o   \/    |
|                       Learning Heritage Train... |
+--------------------------------------------------+
| Clients: names or logos in one row               |
+--------------------------------------------------+
| Selected work: 6 projects, short silent clips    |
+--------------------------------------------------+
| Why us: in-house | hands-on | affordable, flexible |
+--------------------------------------------------+
| VR and AR (large)  | Apps, web, AI (smaller)     |
+--------------------------------------------------+
| How a project runs: talk > prototype > build >   |
| handover                                         |
+--------------------------------------------------+
| Have a project in mind?  [Chat on WhatsApp]      |
+--------------------------------------------------+
```

The four-step process is **my call** and needs confirming, as it describes how the studio works.

### Work

A grid of projects with filters: All, Education, Training, Heritage, Property and retail, Campaigns. Each card has a still image, the project name, and a VR or AR label. The clip plays silently on hover, and on tap the card opens the project.

### Project page

Name, one-sentence summary, VR or AR, client (if approved), year (if known), a clip, up to four stills, two or three sentences on what the user does in it, and a WhatsApp button that mentions the project. Empty fields are hidden, never filled with guesses.

### Services

1. **Virtual reality** and **Augmented reality**, large, each with an illustration and links to related projects.
2. **Mobile apps, websites, AI integration**, smaller, one short paragraph each. No example projects until there are some.
3. **3D modelling, 3D animation, Instagram filters**, as a one-line list, since Instagram advertises them. **(my call)**

### About

Who the studio is, where it is (Yogyakarta), and how to get in touch. It uses only confirmed facts. No team photos or company history until Ansaf Studio provides them.

## Projects

First six on the homepage **(my call)**, with learning projects first:

| Project | Type | Source file in Drive |
|---|---|---|
| AR Brain | AR, Education | `AR-Otak.mp4` |
| AR Molecule Geometry | AR, Education | `AR Kimia.mp4` |
| Virtual Engineering Lab (power and hand tools) | VR, Education | `PowerHandTools_1.mp4` |
| Jogja World Heritage | VR and AR, Heritage | `VR Fordasi Jogja`, `AR Jogja World Heritage.mp4` |
| VR Diving | VR, Training | `VRDiving_preview-3.mp4` |
| VR LOTO training (lockout/tagout safety) | VR, Training | `VR_Loto_PT_SGM.mp4`, `VR-LotoNew.mp4` |

Also on the Work page at launch: Tandola (`TANDOLA - UST Jogja` folder), Svarga EduGame (`Svarga Edugame.mp4`), workshop (`Bengkel.mp4`), excavator (`Excav_Screen.mp4`), generator switching guide (`AR_SGM.mp4`), fueling (`VR_Fueling.mp4`), cashier (`VR_Indomarmar.mp4`), AR property (`AR Property`), architecture walkthrough (`VR_Arsitek_Preview_001.mp4`), Nasmoco walkthrough (`VR-Nasmoco...mp4`), Musrenbang Polri 2021 (`Polri Musrenbang` folder), Grand Indonesia filter (`FilterIG Grand Indonesia.mp4`).

Where a row lists two files, they are treated as one project **(my call)**: both LOTO recordings, and the VR and AR versions of Jogja World Heritage.

Hold back `VR Terapi Autis.mp4` until Ansaf Studio confirms no patient or child can be identified.

**Clips.** Only the file names and thumbnails have been reviewed so far. Several VR recordings start on the headset's own menu. Watch each file, cut the best 6 to 10 seconds, remove sound, and leave out frames that show menus, personal accounts or recognisable people. If a file has no usable moment, swap in another project and say so.

**Getting the files.** The first six projects alone are about 0.8 GB, too large to fetch through the Drive connection. Ansaf Studio puts the originals in a local folder. Until then, the site is built with a drawn placeholder for each project, which is replaced before launch.

Drive folder: https://drive.google.com/drive/folders/1OXc_kxEKTFnLV1Ajt3lB1wBhAclrK2Uk

## Clients

One plain row, no testimonials or claims: UST Jogja, PT SGM, POLRI, Polda Metro Jaya, KOMINFO, Grand Indonesia, Nasmoco. These names come from Instagram highlights and file names.

The site works with names as text. A logo replaces a name when Ansaf Studio supplies the file and confirms it may be shown. Logos are not to be copied from the web. Any client can be hidden with one setting.

## Languages

- English at `/`, Indonesian at `/id/`, with the same pages in both.
- The EN / ID switch keeps you on the same page. The site never switches language by itself.
- Claude drafts both languages. Ansaf Studio checks the Indonesian before launch.
- Homepage headline: "Step inside what we build." / "Masuk ke dunia yang kami bangun."

## Contact

WhatsApp only, at 0857-2865-7822 (`wa.me/6285728657822`), as published on Instagram. The chat opens with a short message in the visitor's language, which mentions the project when it is opened from a project page. Instagram is linked too. No email address is shown.

## How it is made

The owner confirmed the first point. The rest are **my call**.

- A static website built with Astro: fast, cheap to host, and no server, database or admin panel to look after.
- Projects, clients and page text live in content files, separate from the design. Adding a project means adding one file plus its images. Claude or a developer can do this.
- Illustrations are SVG in the page, animated with CSS and a small amount of JavaScript. No 3D library.
- Clips are stored with the site as MP4, not streamed from Drive.
- It can go on any static host. Choosing the domain and host, and publishing, come after Ansaf Studio has seen the finished site locally.
- No visitor tracking at launch, so no cookie banner.

## Quality bar

- Homepage loads under 1 MB before any clip plays. Each clip is under 2 MB and loads only when needed.
- Lighthouse mobile scores of at least 90 for performance and accessibility.
- Everything works by keyboard, has readable contrast, and has text descriptions for images in both languages.
- Checked at 360, 768 and 1440 pixels wide, in Chrome, Safari and Firefox engines.
- Automatic checks: every page exists in both languages, no broken links, no missing translations, and every WhatsApp link has the right number and message.

## Needed from Ansaf Studio before launch

None of this blocks building.

1. The original video files, in a local folder (at least the first six projects).
2. Approval to name each client, plus logo files.
3. The domain name.
4. Client, year and a correction of the short description for each project, and whether the paired files really are one project.
5. A check of the Indonesian text and the four-step process.
6. An OK for the autism therapy video, if it should be shown.

## Left to the builder

Exact spacing and type sizes, animation timing within the behaviour above, final drawing details, file layout, test tools, and wording drafts within the facts in this document.

## Change on 24 December 2026: VR more visible

Ansaf Studio asked for more VR, so that visitors know at once that the studio develops VR, using the Meta Quest 3 in the vector style.

- The headline is now "Step inside the VR we build." / "Masuk ke dunia VR yang kami bangun."
- A Quest 3 and its controllers stand in front of the doorway. On phones they sit under the headline, on the first screen.
- A "VR development" section follows the clients, with links to six VR projects.
- The person in every drawing wears a Quest 3. No Meta logo is used, and the text does not claim a partnership.
