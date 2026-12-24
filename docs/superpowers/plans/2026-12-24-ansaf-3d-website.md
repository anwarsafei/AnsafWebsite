# Rencana Pembangunan Situs 3D Ansaf Studio

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Tujuan:** Mengubah situs Ansaf Studio di branch `ansaf-3d` menjadi versi sinematik gelap, dengan panggung 3D interaktif dan latihan LOTO di beranda.

**Arsitektur:** Situs Astro yang ada tetap dipakai. Beranda mendapat komponen `Stage` yang tampil sebagai gambar diam dan tautan biasa, lalu ditingkatkan oleh Three.js. Aturan panggung, latihan dan mutu ada di fungsi murni yang diuji sendiri. Model dibuat oleh skrip Node dan disimpan sebagai GLB.

**Teknologi:** Astro 7.5, TypeScript 6, Three.js 0.188 (`three`, `@types/three`). Khusus pembangunan: `@gltf-transform/core`, `/extensions`, `/functions` 4.5 dan `meshoptimizer` 1.3. Yang sudah ada: Vitest 5, Playwright 1.66, axe, Lighthouse 13.9, sharp.

**Spec:** `docs/superpowers/specs/2026-12-24-ansaf-3d-website-design.md`, yang melanjutkan `2026-12-24-ansaf-studio-website-design.md`. Fakta produk: `PRODUCT.md`.

## Batasan umum

- Kerja di branch `ansaf-3d`. Jangan menyentuh `main`, `ansaf-vector` atau `build-site`. Jangan push atau menerbitkan.
- Warna: latar `#05080A`, permukaan `#0B1215`, garis `#5E747C`, teks `#EEF3F3`, teks sekunder `#B7C6C9`, aksen `#FF7A4D` dengan teks `#140702`. Satu tema gelap. Huruf Sora, disimpan bersama situs.
- Tanpa neon, partikel, garis bercahaya, logo Meta, atau klaim kemitraan. Teks yang terlihat tidak menyebut Quest 3.
- Halaman sebelum 3D di bawah 1 MB. 3D untuk tampilan pertama, termasuk Three.js, di bawah 2,5 MB. Semua model di bawah 5 MB.
- Segitiga tampil: paling banyak 250.000 di desktop dan 120.000 di ponsel.
- Lighthouse ponsel minimal 90 untuk performa dan aksesibilitas. WCAG AA. Tidak ada gulir ke samping di lebar 320 px.
- Semua fungsi 3D bisa dipakai dengan keyboard. `prefers-reduced-motion`: kamera langsung berpindah dan tidak ada yang bergerak sendiri.
- Tanpa WebGL2, saat hemat data, saat gagal dimuat, atau di perangkat terlalu lambat: gambar diam dan tautan ke halaman proyek tetap berfungsi.
- Dua bahasa selalu lengkap. Jangan mengarang klien, tahun, hasil, angka atau fakta tim. Jangan menyebut proyek terapi autisme.
- Three.js dan model dilayani dari situs sendiri, bukan CDN.
- Sebelum langkah tampilan, baca `reference/craft-floor.md` dari skill `impeccable:impeccable`. Tampilan di spec lebih menentukan daripada selera skill.
- Astro 7 menghapus baris baru di antara elemen sebaris. Tulis `{' '}` kalau perlu spasi.
- Akhiri pesan commit dengan `Co-Authored-By: Claude Opus 5.6 <noreply@anthropic.com>`.

## Fokus tinjauan

1. Pengunjung menekan beberapa benda dengan cepat, atau menekan Kembali saat kamera masih bergerak: benda terakhir yang diminta yang tampil, tanpa panel ganda. (Tugas 4)
2. Pengunjung ponsel menggulir halaman dengan jari di atas panggung: halaman tetap bergulir. (Tugas 4)
3. Konteks WebGL hilang, misalnya karena ponsel kekurangan memori: gambar diam dan tautan kembali muncul. (Tugas 2)
4. Gembok dilepas di tempat yang salah, atau jari keluar dari layar saat menyeret: gembok kembali ke tempatnya dan latihan bisa dilanjutkan. (Tugas 5)
5. Layar diputar atau jendela diubah ukurannya saat sebuah benda terbuka: benda tetap di tempat yang benar dan label mengikuti. (Tugas 6)

## Susunan file

```
scripts/models/kit.mjs            bentuk dasar: kotak, silinder, loft, pita
scripts/models/<id>.mjs           satu file per model: headset loto brain tugu excavator diving phone
scripts/models/build.mjs          menulis public/models/<id>.glb  (npm run models)
scripts/stills/                   halaman dan skrip pembuat gambar diam (npm run stills)
public/models/  public/stills/    hasil kedua skrip, ikut disimpan di Git
src/stage/exhibits.ts             data tiap benda: proyek, bagian, label, kamera
src/stage/stage-state.ts          benda mana yang tampil (murni)
src/stage/loto-state.ts           aturan latihan (murni)
src/stage/quality.ts              tingkat mutu (murni)
src/stage/materials.ts            bahan, dicari berdasarkan nama
src/stage/models.ts               memuat GLB
src/stage/renderer.ts             lampu, lantai, gambar yang mengendap
src/stage/stage.ts                menghubungkan halaman dengan 3D
src/stage/loto.ts                 tuas, gembok dan tombol dalam 3D
src/components/stage/             Stage.astro, ExhibitPanel.astro, LotoPanel.astro
```

Dihapus pada akhirnya: `src/components/doorway/`, `src/components/art/`, `VrDevelopment.astro`, `src/scripts/doorway*.ts` beserta pengujiannya.

---

### Tugas 1: Pembuat model, headset, dan mesin LOTO

**File:**
- Buat: `scripts/models/kit.mjs`, `headset.mjs`, `loto.mjs`, `build.mjs`, `public/models/headset.glb`, `public/models/loto.glb`
- Ubah: `package.json` (dependensi, skrip `models`), `.gitignore` tidak berubah
- Uji: `tests/unit/models.test.ts`

**Antarmuka (menghasilkan):**
- Setiap `scripts/models/<id>.mjs` mengekspor `default function build(): THREE.Group`. Anak langsung grup itu adalah bagian bernama. Nama bahan ada di `mesh.material.name`.
- `writeModel(id: string, group: THREE.Group, out?: string): Promise<{ triangles: number; bytes: number }>` dari `build.mjs`
- Nama bagian `headset`: `plate`, `cameras`, `body`, `lenses`, `pad`, `strap`
- Nama bagian `loto`: `machine`, `fan`, `panel`, `lever`, `padlock`, `tag`, `start`, `lamp`
- Nama bahan yang sah: `white glass lens lens2 ring bezel seam shell foam cloth blue grey steel dark yellow red green stone cream gold tissue tissue2 rubber screen`

- [ ] **Langkah 1: Pasang alat**

Run: `npm install three@^0.188.0 && npm install -D @types/three@^0.188.0 @gltf-transform/core@^4.5.1 @gltf-transform/extensions@^4.5.1 @gltf-transform/functions@^4.5.1 meshoptimizer@^1.3.0`
Expected: selesai tanpa galat.

- [ ] **Langkah 2: Tulis pengujian yang gagal**

```ts
const LIMITS = { headset: 60_000, loto: 35_000 } as const;
const PARTS = {
  headset: ['plate', 'cameras', 'body', 'lenses', 'pad', 'strap'],
  loto: ['machine', 'fan', 'panel', 'lever', 'padlock', 'tag', 'start', 'lamp'],
};
// `read(id)` membuka public/models/<id>.glb dengan NodeIO + MeshoptDecoder.
test.each(Object.keys(LIMITS))('%s has its named parts and stays light', async (id) => {
  const { parts, triangles, materials, bytes } = await read(id);
  expect(parts).toEqual(expect.arrayContaining(PARTS[id]));
  expect(triangles).toBeLessThanOrEqual(LIMITS[id]);
  expect(bytes).toBeLessThan(600_000);
  for (const name of materials) expect(MATERIAL_NAMES).toContain(name);
});
test('every part is centred on its own turning point', async () => {
  // lever, start and padlock move on their own, so their origin is the hinge, not the model centre
  const { origin } = await read('loto');
  expect(origin('lever')).not.toEqual([0, 0, 0]);
});
```

`MATERIAL_NAMES` berada di `scripts/models/kit.mjs` untuk saat ini. Tugas 2 mencocokkannya dengan `materials.ts`.

- [ ] **Langkah 3: Jalankan dan lihat gagal**

Run: `npx vitest run tests/unit/models.test.ts`
Expected: FAIL, `public/models/headset.glb` tidak ada.

- [ ] **Langkah 4: Pindahkan bentuk dasar dan model**

Pindahkan `M box cyl cx lathe loft stad ribbon` dan `headset()` dari `docs/superpowers/specs/assets/quest-3d.html` ke `kit.mjs` dan `headset.mjs`. `pump()` menjadi mesin di `loto.mjs`. Ubah:
- headset: slot volume rata dengan permukaan; dua tonjolan hidung menjadi satu lekukan; pisahkan menjadi enam bagian di atas.
- loto: kipas di balik kisi motor menjadi bagian `fan`. Tambahkan kotak panel listrik berdiri di samping pompa dengan tuas merah, tombol start hijau, lampu, lubang gembok, gembok merah tergantung di sisi panel, dan label.

- [ ] **Langkah 5: Tulis `build.mjs`**

Urutan gltf-transform per bagian: `weld`, `join`, `weld`, `simplify({ simplifier: MeshoptSimplifier, error: 0.0004, ratio: 0.4 })`, `prune`, `dedup`, `meshopt({ encoder: MeshoptEncoder, level: 'high' })`. Simpan UV hanya untuk `cloth`. Kalau `media-source/models/<id>.glb` ada, file milik studio itu yang dikompresi, tanpa `simplify`, sebagai pengganti model dari kode. `npm run models -- headset` membuat satu model saja. Skrip berhenti dengan galat kalau bagian wajib hilang.

- [ ] **Langkah 6: Buat model dan jalankan pengujian**

Run: `npm run models && npx vitest run tests/unit/models.test.ts`
Expected: setiap model mencetak jumlah segitiga dan ukuran, lalu PASS.

- [ ] **Langkah 7: Commit** `feat: build the headset and lockout models as GLB files`

---

### Tugas 2: Penampil 3D dengan gambar diam sebagai dasar

**File:**
- Buat: `src/stage/quality.ts`, `materials.ts`, `models.ts`, `renderer.ts`, `stage.ts`, `src/components/stage/Stage.astro`
- Ubah: `src/pages/[...locale]/index.astro` (bagian hero memakai `Stage`), `src/i18n/ui.ts`, `tests/e2e/home.spec.ts` (pengujian headset di layar pertama dan jumlah baris judul)
- Hapus: `Doorway.astro`, `doorway/scenes.ts`, `src/scripts/doorway.ts`, `doorway-state.ts`, `tests/e2e/doorway.spec.ts`, `tests/unit/doorway-state.test.ts`. Gambar adegan tetap ada sampai Tugas 7 karena dipakai halaman lain.
- Uji: `tests/unit/quality.test.ts`, `tests/unit/models.test.ts`, `tests/e2e/stage.spec.ts`

**Antarmuka:**
- Memakai: `public/models/<id>.glb` dan nama bahan dari Tugas 1.
- Menghasilkan:
  - `interface Quality { dpr: number; shadows: 4 | 2 | 1; mirror: boolean }`; `const LEVELS: readonly Quality[]`
  - `nextLevel(level: number, frameMs: readonly number[]): number`; `tooSlow(frameMs: readonly number[]): boolean`
  - `material(name: string): THREE.Material | undefined`; `const MATERIAL_NAMES: readonly string[]`
  - `loadModel(id: string): Promise<THREE.Group>`; bahan dengan nama tak dikenal tetap memakai bahan dari file
  - `createRenderer(canvas: HTMLCanvasElement, options: { level: number; onLost(): void }): StageRenderer`
  - `interface StageRenderer { scene: THREE.Scene; camera: THREE.PerspectiveCamera; setView(v: { eye: THREE.Vector3; look: THREE.Vector3; shift: [number, number] }): void; invalidate(): void; setBusy(busy: boolean): void; setLevel(level: number): void; resize(): void; dispose(): void }`
  - Pada elemen `[data-stage]`: `data-state="still" | "loading" | "live"` dan `data-settled="true"` saat gambar selesai mengendap

- [ ] **Langkah 1: Uji aturan mutu lebih dulu**

```ts
test('levels lower sharpness first, then shadow lights, then the reflection', () => {
  expect(LEVELS).toEqual([
    { dpr: 2, shadows: 4, mirror: true },
    { dpr: 1.5, shadows: 4, mirror: true },
    { dpr: 1, shadows: 4, mirror: true },
    { dpr: 1, shadows: 2, mirror: true },
    { dpr: 1, shadows: 1, mirror: false },
  ]);
});
test('a level drops only when the middle of 20 moving frames is over 33 ms', () => {
  expect(nextLevel(1, Array(20).fill(40))).toBe(2);
  expect(nextLevel(1, [...Array(18).fill(16), 200, 200])).toBe(1);
  expect(nextLevel(1, Array(19).fill(40))).toBe(1);
  expect(nextLevel(4, Array(20).fill(40))).toBe(4);
});
test('a device is too slow when its first five frames mostly take over 150 ms', () => {
  expect(tooSlow([400, 160, 170, 180, 160])).toBe(true);
  expect(tooSlow([400, 30, 30, 30, 30])).toBe(false);
  expect(tooSlow([400, 400])).toBe(false);
});
```

Run: `npx vitest run tests/unit/quality.test.ts`. Expected: FAIL lalu, setelah `quality.ts` ditulis, PASS.

- [ ] **Langkah 2: Uji halaman tanpa dan dengan 3D**

```ts
test('without WebGL the still picture and the project links stay', async ({ page }) => {
  await page.addInitScript(() => { HTMLCanvasElement.prototype.getContext = () => null; });
  await page.goto('/');
  await expect(page.locator('[data-stage]')).toHaveAttribute('data-state', 'still');
  await expect(page.locator('[data-stage] img')).toBeVisible();
});
test('no 3D is downloaded in data-saving mode', …)      // navigator.connection.saveData = true: tidak ada permintaan ke /models/
test('a failed model download leaves the still picture', …) // page.route('**/models/**', abort): data-state tetap "still"
test('the 3D stage replaces the picture without moving the page', …) // ?3d=always: data-state "live", kotak h1 sama sebelum dan sesudah
test('losing the graphics context brings the picture back', …) // WEBGL_lose_context.loseContext(): data-state "still"
test('drawing stops once the picture has settled', …) // setelah data-settled, jumlah gambar tidak bertambah selama 500 ms
test('the headline is one line on desktops and two at most on tablets', …)
```

Run: `npx playwright test stage.spec.ts --project=chromium-1440`. Expected: FAIL, `[data-stage]` tidak ada.

- [ ] **Langkah 3: Tulis bahan, pemuat dan penampil**

Ambil nilai lampu, dinding, lantai, tone mapping dan cara mengendap dari `docs/superpowers/specs/assets/beranda-3d-gelap.html`. Mengendap: saat diam, tambahkan 96 gambar bergeser halus di desktop dan 48 di ponsel, lalu berhenti merender. `setBusy(true)` menahan pengendapan selama ada benda bergerak. Hanya impor nama yang dipakai dari `three`, dan muat `stage.ts` dengan `import()` agar tidak masuk ke halaman lain. Warna `body` kanvas sama dengan latar situs.

- [ ] **Langkah 4: Tulis `Stage.astro` dan aturan mulai**

Isi server: `<picture>` gambar diam (sementara dipotong dari `beranda-sinematik.jpg`, diganti pada Tugas 7), `h1`, lead, tombol WhatsApp. 3D mulai pada interaksi pertama pengunjung (gerakan penunjuk, sentuhan, gulir atau tombol) atau 3 detik setelah halaman selesai dimuat, mana yang lebih dulu, dan hanya kalau panggung terlihat. Parameter `?3d=always` langsung memulai dan mematikan pemeriksaan `tooSlow`. Parameter `?fps` menampilkan waktu gambar dan tingkat mutu di sudut. Tingkat awal: 0 di desktop, 1 di layar di bawah 768 px. Kalau `tooSlow`, buang 3D dan kembali ke gambar diam.

- [ ] **Langkah 5: Jalankan di tiga mesin**

Run: `npx vitest run && npx playwright test stage.spec.ts`
Expected: PASS. Kalau WebKit atau Firefox versi Playwright di Windows tidak menyediakan WebGL2, pengujian 3D dilewati di sana dengan alasan tertulis, dan pengujian gambar diam tetap wajib lulus. Catat mesin mana yang dilewati untuk laporan akhir.

- [ ] **Langkah 6: Commit** `feat: show a live 3D headset over a still picture`

- [ ] **Langkah 7: Uji di ponsel sungguhan**

Jalankan `npm run dev -- --host`, lalu minta Ansaf Studio membuka `http://<alamat komputer>:4321/?3d=always&fps` di ponsel yang terhubung ke Wi-Fi yang sama, memutar headset 10 detik, dan mengirim angka yang tampil. Lulus kalau waktunya 33 ms atau kurang. Tugas 3 sampai 5 boleh berjalan sambil menunggu. **Tugas 6 baru dimulai setelah angkanya ada.** Kalau masih lebih dari 33 ms pada tingkat 4, `build.mjs` juga membuat `<id>-lite.glb` (`error: 0.001`, `ratio: 0.15`, sekitar separuh segitiganya) dan ponsel memuat versi itu.

---

### Tugas 3: Tema gelap di seluruh situs

**File:**
- Ubah: `src/styles/global.css`, `src/layouts/Base.astro`, semua komponen dan halaman yang memakai warna, `public/favicon.svg`
- Uji: `tests/unit/theme.test.ts`, `tests/e2e/site.spec.ts` (sudah ada)

**Antarmuka (menghasilkan):** variabel CSS `--bg --surface --line --text --muted --accent --accent-hover (#FF9068) --accent-ink`.

- [ ] **Langkah 1: Tulis pengujian yang gagal**

```ts
test('the dark palette is the agreed one', () => {
  for (const line of ['--bg: #05080a', '--surface: #0b1215', '--line: #5e747c', '--text: #eef3f3', '--muted: #b7c6c9', '--accent: #ff7a4d', '--accent-ink: #140702'])
    expect(css.toLowerCase()).toContain(line);
});
test('no colour from the light version is left', () => {
  // membaca semua .astro dan .css di src, kecuali src/components/art, doorway dan ProjectPlaceholder (dihapus di Tugas 7)
  expect(offenders(/var\(--(ink|mist|white|slate|sky|teal|deep|coral|amber)\)/)).toEqual([]);
});
```

Run: `npx vitest run tests/unit/theme.test.ts`. Expected: FAIL.

- [ ] **Langkah 2: Ganti warna**

`color-scheme: dark`, `theme-color` `#05080A`. Tombol utama: aksen dengan `--accent-ink`. Tombol kedua: `--surface` dengan garis `--line`. Fokus: garis 3 px `#FFC27A`. Logo: putih, segitiga aksen. Bagian halaman dibedakan dengan jarak dan garis tipis, bukan kartu bersudut di mana-mana. Huruf minimal 14 px.

- [ ] **Langkah 3: Jalankan**

Run: `npx vitest run && npx playwright test site.spec.ts pages.spec.ts frame.spec.ts --project=chromium-360 --project=chromium-1440`
Expected: PASS, termasuk kontras axe di setiap halaman.

- [ ] **Langkah 4: Lihat hasilnya** di 360, 768 dan 1440 px untuk beranda, Work, satu proyek, Services dan About, lalu perbaiki yang janggal.

- [ ] **Langkah 5: Commit** `feat: dark cinematic theme across the site`

---

### Tugas 4: Memilih, membuka dan memutar benda

**File:**
- Buat: `src/stage/exhibits.ts`, `src/stage/stage-state.ts`, `src/components/stage/ExhibitPanel.astro`
- Ubah: `src/components/stage/Stage.astro`, `src/stage/stage.ts`, `src/i18n/ui.ts`
- Uji: `tests/unit/stage-state.test.ts`, `tests/unit/exhibits.test.ts`, `tests/e2e/stage.spec.ts`

**Antarmuka (menghasilkan):**
- `type ExhibitId = 'headset' | 'loto' | 'brain' | 'tugu' | 'excavator' | 'diving'`; `type View = 'all' | ExhibitId`
- `interface Exhibit { id: ExhibitId; slug?: string; angle: number; action: 'apart' | 'arm' | 'loto'; parts: { node: string; move: [number, number, number]; label: UiKey }[]; view: { eye: [number, number, number]; look: [number, number, number] } }`; `const EXHIBITS: readonly Exhibit[]`
- `viewFromHash(hash: string): View`; `hashFor(view: View): string` (`all` menjadi `#all`)
- `visibleExhibits(view: View, phone: boolean): ExhibitId[]`
- `clampTurn(view: View, turn: number): number` (tampilan `all` boleh berputar penuh, benda terbuka dibatasi ±0,9 rad)

| id | slug | sudut di panggung | action |
|---|---|---|---|
| `headset` | tidak ada | tengah | `apart` |
| `loto` | `vr-loto-training` | −50° | `loto` |
| `tugu` | `jogja-world-heritage` | 50° | `apart` |
| `brain` | `ar-brain` | 122° | `apart` |
| `diving` | `vr-diving` | 180° | `apart` |
| `excavator` | `vr-excavator` | 238° | `arm` |

- [ ] **Langkah 1: Uji aturan murni**

```ts
test('an unknown or empty address shows the whole stage', () => {
  for (const hash of ['', '#', '#all', '#main', '#LOTO?', '#constructor']) expect(viewFromHash(hash)).toBe('all');
  expect(viewFromHash('#loto')).toBe('loto');
});
test('phones show one object, desktops the whole ring', () => {
  expect(visibleExhibits('all', true)).toEqual(['headset']);
  expect(visibleExhibits('all', false)).toHaveLength(6);
  expect(visibleExhibits('brain', false)).toEqual(['brain']);
});
test('every exhibit except the headset leads to a real project', …) // slug ada di src/content/projects
```

Run: `npx vitest run tests/unit/stage-state.test.ts tests/unit/exhibits.test.ts`. Expected: FAIL, lalu PASS setelah kedua file ditulis.

- [ ] **Langkah 2: Uji perilaku di browser**

```ts
test('an object opens by its button, by a click on the object, and closes with Escape', …)
test('the Back button returns to the whole stage', …)
test('quick choices end on the last one', …)      // tekan loto, brain, tugu berurutan: hanya panel tugu terlihat, alamat #tugu
test('/id/#loto opens the exhibit straight away', …)
test('every object can be opened with the keyboard and focus moves to its title', …)
test('dragging sideways turns the stage and does not open anything', …)
test('swiping up over the stage scrolls the page on phones', …) // touch-action: pan-y pada kanvas, tanpa preventDefault pada gulir
test('with reduced motion the camera jumps', …)   // view tercapai dalam satu gambar
test('without 3D each button is a link to its project', …) // headset menuju /services/
```

Run: `npx playwright test stage.spec.ts --project=chromium-1440 --project=chromium-360`. Expected: pengujian baru FAIL.

- [ ] **Langkah 3: Bangun pemilih dan panel**

Pemilih adalah daftar tautan. Dari server, `href` menuju halaman proyek. Saat 3D aktif, `href` menjadi `#<id>`, sehingga riwayat browser bekerja sendiri lewat `hashchange`. Susunannya satu baris di desktop dan tiga kolom di ponsel, di atas batang WhatsApp. Panel berisi judul proyek, ringkasan, tombol aksi, "View project" dan "Back to all". Panel headset memakai `vr.title`, `vr.text` dan `vr.button` ke WhatsApp. Kamera berpindah 1,1 detik dengan perlambatan `1 − (1 − t)⁴`, dan permintaan baru mulai dari posisi saat itu. Benda lain mengecil lalu hilang. Tandai benda aktif dengan `aria-current`.

- [ ] **Langkah 4: Tambahkan teks**

| Kunci | Inggris | Indonesia |
|---|---|---|
| `hero.lead` | Interactive 3D, VR and AR for universities, industry and tourism. | 3D interaktif, VR, dan AR untuk universitas, industri, dan wisata. |
| `stage.label` | Interactive 3D stage | Panggung 3D interaktif |
| `stage.pick` | Choose an object | Pilih benda |
| `stage.hint` | Drag to turn. Choose an object to open it. | Geser untuk memutar. Pilih benda untuk membukanya. |
| `stage.back` | Back to all | Kembali |
| `stage.project` | View project | Lihat proyek |
| `stage.in3d` | Open in 3D | Buka dalam 3D |
| `exhibit.headset` | VR headset | Headset VR |
| `exhibit.loto` | LOTO training | Latihan LOTO |
| `exhibit.brain` | Brain | Otak |
| `exhibit.tugu` | Tugu Jogja | Tugu Jogja |
| `exhibit.excavator` | Excavator | Ekskavator |
| `exhibit.diving` | Diving | Selam |

- [ ] **Langkah 5: Jalankan** pengujian dari Langkah 1 dan 2. Expected: PASS. Benda yang modelnya belum ada memakai balok sementara, yang dihapus di Tugas 6.

- [ ] **Langkah 6: Commit** `feat: choose, open and turn the objects on the stage`

---

### Tugas 5: Latihan LOTO

**File:**
- Buat: `src/stage/loto-state.ts`, `src/stage/loto.ts`, `src/components/stage/LotoPanel.astro`
- Ubah: `src/stage/stage.ts`, `src/components/stage/Stage.astro`, `src/i18n/ui.ts`
- Uji: `tests/unit/loto-state.test.ts`, `tests/e2e/loto.spec.ts`

**Antarmuka:**
- Memakai: bagian `fan lever padlock tag start lamp` dari `loto.glb`; `StageRenderer.setBusy`.
- Menghasilkan:
  - `type LotoStep = 'power' | 'lock' | 'test' | 'mistake' | 'done'`; `type LotoAction = 'pull-lever' | 'place-lock' | 'press-start' | 'restart'`
  - `interface LotoState { step: LotoStep; powered: boolean; locked: boolean }`; `const LOTO_START: LotoState`
  - `lotoNext(state: LotoState, action: LotoAction): LotoState`
  - Mesin berputar tepat saat `powered` bernilai benar. `data-loto-step` ada di panel.

- [ ] **Langkah 1: Uji aturannya**

```ts
const run = (...actions: LotoAction[]) => actions.reduce(lotoNext, LOTO_START);
test('the right order keeps the machine off', () => {
  expect(LOTO_START).toEqual({ step: 'power', powered: true, locked: false });
  expect(run('pull-lever')).toEqual({ step: 'lock', powered: false, locked: false });
  expect(run('pull-lever', 'place-lock')).toEqual({ step: 'test', powered: false, locked: true });
  expect(run('pull-lever', 'place-lock', 'press-start')).toEqual({ step: 'done', powered: false, locked: true });
});
test('pressing start before the lock turns the machine back on', () => {
  const mistake = run('pull-lever', 'press-start');
  expect(mistake).toEqual({ step: 'mistake', powered: true, locked: false });
  expect(lotoNext(mistake, 'pull-lever').step).toBe('lock');
});
test('actions that make no sense change nothing', () => {
  expect(run('place-lock')).toEqual(LOTO_START);
  expect(run('press-start')).toEqual(LOTO_START);
  expect(run('pull-lever', 'place-lock', 'pull-lever').step).toBe('test');
  expect(run('pull-lever', 'place-lock', 'press-start', 'press-start').step).toBe('done');
});
test('starting over resets everything', () => {
  expect(run('pull-lever', 'place-lock', 'press-start', 'restart')).toEqual(LOTO_START);
});
```

Run: `npx vitest run tests/unit/loto-state.test.ts`. Expected: FAIL, lalu PASS setelah `loto-state.ts` ditulis.

- [ ] **Langkah 2: Uji di browser**

```ts
test('the task can be finished with buttons only', …)            // keyboard: Tab dan Enter sampai data-loto-step="done"
test('the task can be finished by dragging in 3D', …)            // tarik tuas, seret gembok, klik tombol start
test('a padlock dropped elsewhere goes back to its hook', …)     // lepas di sudut: langkah tetap "lock", lalu seret ulang berhasil
test('a cancelled drag also returns the padlock', …)             // kirim pointercancel di tengah seretan
test('starting too early explains the mistake', …)
test('leaving and returning starts the task afresh', …)
test('each step is announced', …)                                // teks langkah berada di role="status"
```

Agar pengujian menemukan benda di layar, `stage.ts` menulis posisi layar tuas, gembok, kaitan dan tombol ke `data-targets` pada kanvas (JSON) saat `?3d=always`.

Run: `npx playwright test loto.spec.ts --project=chromium-1440 --project=chromium-360`. Expected: FAIL.

- [ ] **Langkah 3: Bangun latihannya**

Sasaran sentuh di 3D minimal setara 44 px layar. Tuas mengikuti seretan dan mengunci di bawah setelah melewati 60 persen. Gembok menempel dalam jarak 60 px dari kaitan. Kipas melambat dalam 1,2 detik. Lampu hijau saat menyala, merah saat mati, dan selalu disertai teks. Dengan gerakan dikurangi, kipas tidak berputar dan hanya lampu serta teks yang berubah. Di desktop, kontroler VR mengikuti penunjuk selama latihan; bentuknya ditambahkan ke `scripts/models/loto.mjs` sebagai bagian `controller`, disembunyikan di ponsel dan saat memakai keyboard (tambahkan `controller` ke `PARTS.loto`). Teks label di model dibuat dengan kanvas dalam bahasa halaman.

- [ ] **Langkah 4: Tambahkan teks**

| Kunci | Inggris | Indonesia |
|---|---|---|
| `loto.try` | Try the lockout | Coba latihannya |
| `loto.note` | A short demo, not safety training. | Demo singkat, bukan pelatihan keselamatan. |
| `loto.power` | Turn off the power. Pull the lever down. | Matikan daya. Tarik tuas ke bawah. |
| `loto.power.do` | Turn off the power | Matikan daya |
| `loto.lock` | Lock it. Drag the red padlock onto the lever. | Kunci. Geser gembok merah ke tuas. |
| `loto.lock.do` | Attach the padlock | Pasang gembok |
| `loto.test` | Test it. Press start to check that the machine stays off. | Uji. Tekan tombol start untuk memastikan mesin tetap mati. |
| `loto.test.do` | Press start | Tekan start |
| `loto.mistake` | The machine started again. Without a lock, anyone can switch it back on. Begin again by turning off the power. | Mesin menyala lagi. Tanpa gembok, siapa pun bisa menyalakannya. Ulangi dengan mematikan daya. |
| `loto.done` | You just did it yourself. In VR, your team does it at full scale. | Anda baru saja mencobanya sendiri. Dalam VR, tim Anda melakukannya dalam ukuran sebenarnya. |
| `loto.again` | Try again | Coba lagi |
| `loto.tag` | Do not operate | Jangan dioperasikan |

Pada langkah `lock`, tombol "Press start" juga tersedia, sehingga pengguna keyboard bisa membuat dan belajar dari kesalahan yang sama.

- [ ] **Langkah 5: Jalankan** pengujian Langkah 1 dan 2. Expected: PASS.

- [ ] **Langkah 6: Commit** `feat: hands-on lockout task on the stage`

---

### Tugas 6: Empat benda lain dan cara membukanya

**File:**
- Buat: `scripts/models/brain.mjs`, `tugu.mjs`, `excavator.mjs`, `diving.mjs`, dan GLB-nya
- Ubah: `src/stage/exhibits.ts`, `src/stage/stage.ts`, `src/components/stage/ExhibitPanel.astro`, `src/i18n/ui.ts`
- Uji: `tests/unit/models.test.ts`, `tests/unit/exhibits.test.ts`, `tests/e2e/stage.spec.ts`

**Antarmuka:** memakai `EXHIBITS[].parts` dan `StageRenderer`. Menghasilkan elemen `[data-label]` di halaman dan `input[type=range][data-open]` di panel.

| Model | Bagian | Batas segitiga |
|---|---|---|
| `brain` | `frontal parietal temporal occipital cerebellum stem` | 45.000 |
| `tugu` | `base body spire` | 30.000 |
| `excavator` | `body boom stick bucket`, bersarang agar lengan bergerak dari engselnya | 45.000 |
| `diving` | `tank regulator mask` | 35.000 |

- [ ] **Langkah 1: Perluas pengujian**

Tambahkan keempat model ke `LIMITS` dan `PARTS`, dan hapus balok sementara. Lalu:

```ts
test('all models together stay within the agreed limits', async () => {
  expect(sum(triangles)).toBeLessThanOrEqual(250_000);
  expect(sum(bytes)).toBeLessThan(5_000_000);
});
test('every part in exhibits.ts exists in its model', …)
test('sliding takes an object apart and shows its labels', …)   // geser ke ujung: label bagian terlihat, di dalam layar, tidak saling menutupi
test('labels follow when the window changes size', …)           // 1440×900 menjadi 1024×768: jarak label ke titiknya tetap di bawah 80 px
test('the excavator arm moves with its slider', …)
```

Run: `npx vitest run tests/unit/models.test.ts tests/unit/exhibits.test.ts`. Expected: FAIL.

- [ ] **Langkah 2: Buat model satu per satu, masing-masing dibandingkan dengan foto acuan**

Cari foto acuan di web hanya untuk dilihat, jangan disimpan di proyek. Render tiap model dalam gaya gelap dan perbaiki sampai terbaca jelas dan tidak seperti mainan.
- **Otak:** dua belahan dengan lipatan nyata, dibentuk dari bola yang digeser oleh gangguan berlipat, lalu dibagi menurut lobus. Warna alami yang tenang, tanpa darah.
- **Tugu Jogja:** bentuk sekarang, yaitu dasar persegi bertingkat, badan persegi dengan panel dan hiasan emas, lalu puncak kerucut berulir. Putih gading dengan emas.
- **Ekskavator:** rantai, kabin berkaca, selang dan silinder hidrolik. Tanpa merek.
- **Selam:** tabung dengan katup, regulator dengan selang, masker berkaca. Tanpa merek.

- [ ] **Langkah 3: Bangun penggeser dan label**

Penggeser bernilai 0 sampai 100. Bagian bergerak sejauh `move × nilai`. Label HTML muncul di atas 60 dengan garis tipis ke bagiannya, dihitung ulang setiap gambar dan saat ukuran berubah. Benda yang belum termuat tampil setelah siap, tanpa menahan yang lain. Muat `headset`, `loto` dan `tugu` lebih dulu.

- [ ] **Langkah 4: Tambahkan teks**

| Kunci | Inggris | Indonesia |
|---|---|---|
| `stage.apart` | Take it apart | Buka bagiannya |
| `stage.arm` | Move the arm | Gerakkan lengannya |
| `part.plate` / `part.cameras` | Front cover / Cameras | Penutup depan / Kamera |
| `part.lenses` / `part.pad` | Lenses / Face pad | Lensa / Bantalan wajah |
| `part.frontal` / `part.parietal` | Frontal lobe / Parietal lobe | Lobus frontal / Lobus parietal |
| `part.temporal` / `part.occipital` | Temporal lobe / Occipital lobe | Lobus temporal / Lobus oksipital |
| `part.cerebellum` / `part.stem` | Cerebellum / Brainstem | Otak kecil / Batang otak |
| `part.base` / `part.body` / `part.spire` | Base / Body / Spire | Dasar / Badan / Puncak |
| `part.tank` / `part.regulator` / `part.mask` | Tank / Regulator / Mask | Tabung / Regulator / Masker |

- [ ] **Langkah 5: Jalankan** `npm run models && npx vitest run && npx playwright test stage.spec.ts --project=chromium-1440 --project=chromium-360`. Expected: PASS.

- [ ] **Langkah 6: Commit** `feat: brain, Tugu, excavator and diving gear on the stage`

---

### Tugas 7: Gambar diam, gambar proyek, dan pembersihan

**File:**
- Buat: `scripts/models/phone.mjs`, `scripts/stills/index.html`, `scripts/stills/make.mjs`, `public/stills/*.jpg`, `src/components/ProjectStill.astro`
- Ubah: `package.json` (skrip `stills`), `src/lib/projects.ts`, semua `src/content/projects/*.yaml`, `ProjectCard.astro`, `work/[slug].astro`, `ServiceBlocks.astro`, `about.astro`, `Stage.astro`, `public/og.png`, `src/i18n/ui.ts`
- Hapus: `src/components/art/`, sisa `src/components/doorway/`, `ProjectPlaceholder.astro`, `VrDevelopment.astro`, kunci `doorway.*` di `ui.ts`
- Uji: `tests/unit/content.test.ts`, `tests/unit/stills.test.ts`, `tests/e2e/project.spec.ts`

**Antarmuka (menghasilkan):** `const PLACEHOLDERS = ['headset', 'loto', 'brain', 'tugu', 'excavator', 'diving', 'phone'] as const`; kunci `still.<jenis>` untuk deskripsi gambar.

- [ ] **Langkah 1: Uji pembagian gambarnya**

```ts
const STILLS = {
  brain: ['ar-brain'], loto: ['vr-loto-training'], tugu: ['jogja-world-heritage'], excavator: ['vr-excavator'], diving: ['vr-diving'],
  headset: ['virtual-engineering-lab', 'vr-workshop', 'vr-fueling', 'vr-cashier', 'vr-architecture', 'vr-office-walkthrough'],
  phone: ['ar-molecule-geometry', 'tandola', 'svarga-edugame', 'ar-generator-guide', 'ar-property', 'ar-musrenbang', 'mall-instagram-filter'],
};
test('each project uses the agreed still', …)
test('every still exists and is under 120 KB', …)          // headset dan phone punya dua sudut: <jenis>-1.jpg dan <jenis>-2.jpg
test('no still is described as a picture of the project', …) // deskripsi berasal dari still.<jenis>, bukan posterAlt
```

Run: `npx vitest run tests/unit/content.test.ts tests/unit/stills.test.ts`. Expected: FAIL.

- [ ] **Langkah 2: Buat model ponsel dan skrip gambar**

`npm run stills` menjalankan server Vite, membuka `scripts/stills/index.html?model=<jenis>&angle=1`, memakai `renderer.ts` dan `models.ts` yang sama, menunggu `data-settled`, lalu menyimpan JPEG lewat sharp. Hasil: gambar proyek 1280 × 960, panggung 1920 × 1080 dan 780 × 1400 sebagai AVIF dan JPEG, serta `og.png` 1200 × 630. Ponsel menampilkan Tugu kecil di layarnya.

- [ ] **Langkah 3: Pakai gambarnya dan hapus gambar vektor**

Services memakai `headset-1` dan `phone-1`; About memakai `tugu`. `posterAlt` tetap ada untuk video asli nanti.

| Kunci | Inggris | Indonesia |
|---|---|---|
| `still.headset` | A white VR headset | Headset VR putih |
| `still.loto` | An industrial pump with an electrical panel and a red padlock | Pompa industri dengan panel listrik dan gembok merah |
| `still.brain` | A 3D model of a brain | Model 3D otak |
| `still.tugu` | A 3D model of the Tugu Jogja monument | Model 3D Tugu Jogja |
| `still.excavator` | A 3D model of an excavator | Model 3D ekskavator |
| `still.diving` | A diving tank, regulator and mask | Tabung selam, regulator, dan masker |
| `still.phone` | A phone showing a 3D model | Ponsel yang menampilkan model 3D |
| `still.stage` | A dark stage with a VR headset, an industrial pump and the Tugu Jogja monument | Panggung gelap dengan headset VR, pompa industri, dan Tugu Jogja |

- [ ] **Langkah 4: Jalankan** `npm run stills && npx vitest run && npm run build`. Expected: PASS, dan `git grep -n "doorway\|components/art\|VrDevelopment" src tests` tidak menemukan apa pun.

- [ ] **Langkah 5: Commit** `feat: cinematic stills for every project and remove the vector art`

---

### Tugas 8: Isi halaman untuk target baru

**File:**
- Ubah: `src/pages/[...locale]/index.astro`, `ServiceBlocks.astro`, `work/[slug].astro`, `src/i18n/ui.ts`, enam YAML dengan `featuredOrder`
- Uji: `tests/unit/content.test.ts`, `tests/e2e/home.spec.ts`, `project.spec.ts`, `site.spec.ts`

- [ ] **Langkah 1: Perbarui pengujian**

```ts
// content.test.ts dan home.spec.ts, urutan featuredOrder 1–6
['ar-brain', 'vr-loto-training', 'jogja-world-heritage', 'vr-diving', 'vr-excavator', 'virtual-engineering-lab']
// home.spec.ts, judul h2 di luar panggung
['Clients', 'Selected work', 'Why choose us', 'What we make', 'How a project runs', 'Have a project in mind?']
test('projects with an object link to it in 3D, in the same language', …) // /id/work/vr-diving/ menuju /id/#diving; vr-cashier tidak punya tautan
test('services lists the six VR projects', …) // vr-loto-training, vr-excavator, virtual-engineering-lab, vr-workshop, vr-diving, vr-architecture
```

Pada `site.spec.ts`, pemeriksaan tautan membuang bagian `#...` sebelum mencari file. Bagian "VR development" lama dihapus dari `home.spec.ts`.

Run: `npx vitest run tests/unit/content.test.ts`. Expected: FAIL.

- [ ] **Langkah 2: Ubah urutan, tautan dan teks**

| Kunci | Inggris | Indonesia |
|---|---|---|
| `home.description` | Ansaf Studio in Yogyakarta makes interactive 3D, VR and AR for universities, industry and tourism, along with mobile apps, websites and AI integration. | Ansaf Studio di Yogyakarta membuat 3D interaktif, VR, dan AR untuk universitas, industri, dan wisata, juga aplikasi seluler, website, dan integrasi AI. |
| `about.range` | We work on learning apps, safety and equipment training, heritage and tourism, property and campaigns. We also build mobile apps, websites and AI integrations. | Kami mengerjakan aplikasi belajar, pelatihan keselamatan dan peralatan, warisan budaya dan wisata, properti, dan kampanye. Kami juga membuat aplikasi seluler, website, dan integrasi AI. |

`home.title` tetap. Hapus kunci `vr.alt`, `vr.training*`, `vr.labs*`, `vr.places*` dan `about.alt` yang tidak dipakai lagi.

- [ ] **Langkah 3: Jalankan** `npx vitest run && npx playwright test home.spec.ts project.spec.ts site.spec.ts --project=chromium-360 --project=chromium-1440`. Expected: PASS.

- [ ] **Langkah 4: Commit** `feat: content for universities, industry and tourism`

---

### Tugas 9: Pemeriksaan akhir

**File:**
- Ubah: `tests/e2e/weight.spec.ts`, `scripts/lighthouse.mjs`, `README.md`
- Uji: seluruh rangkaian

- [ ] **Langkah 1: Uji berat halaman**

```ts
test('the page stays under 1 MB before the 3D starts', …)               // semua respons sampai tepat sebelum potongan stage.ts
test('the first 3D view stays under 2.5 MB', …)                         // potongan three + stage + tiga GLB pertama + pembaca meshopt, ukuran di jaringan
test('leaving the stage and returning does not download models again', …)
```

Pratinjau Astro tidak memampatkan berkas, jadi ukuran JavaScript dihitung setelah gzip dan ukuran GLB apa adanya.

Run: `npx playwright test weight.spec.ts --project=chromium-1440`. Expected: PASS. Kalau gagal, periksa impor `three` lebih dulu.

- [ ] **Langkah 2: Seluruh rangkaian di tiga mesin**

Run: `npm run test:unit && npm run test:e2e`
Expected: semua lulus. Laporkan jumlah yang dilewati beserta alasannya.

- [ ] **Langkah 3: Lighthouse**

Tambahkan `/services/` ke `PAGES`. Run: `npm run build && npm run lighthouse`. Expected: performa dan aksesibilitas minimal 90 di setiap halaman.

- [ ] **Langkah 4: Ukur kelancaran** di komputer ini dengan `?3d=always&fps` pada 1440 × 900, untuk panggung penuh dan latihan. Expected: 16,7 ms atau kurang pada tingkat 0 atau 1. Catat angkanya.

- [ ] **Langkah 5: Lihat setiap tampilan** di 360, 768 dan 1440 px dalam dua bahasa: panggung, enam benda terbuka, setiap langkah LOTO, Work, satu proyek, Services dan About.

- [ ] **Langkah 6: Perbarui README** dalam bahasa Inggris seperti yang ada: `npm run models`, `npm run stills`, cara mengganti model dengan file studio di `media-source/models/<id>.glb`, tabel nama bagian per model, serta arti `?3d=always` dan `?fps`. Tambahkan juga penjelasan `year` dan `media.stills` yang belum ada.

- [ ] **Langkah 7: Commit** `test: check weight, speed and every view of the 3D site`
