# Situs 3D Ansaf Studio: desain

Tanggal: 24 Desember 2026
Status: disetujui oleh Ansaf Studio pada 24 Desember 2026, dengan Tugu Jogja sebagai pengganti candi
Branch: `ansaf-3d`

Tanda **(pilihan saya)** berarti hal itu dipilih oleh Claude, bukan oleh Ansaf Studio. Semuanya boleh diubah.

Dokumen ini hanya menjelaskan apa yang berubah dari situs vektor. Isi, dua bahasa, tautan WhatsApp, data proyek dan daftar klien tetap mengikuti [desain pertama](2026-12-24-ansaf-studio-website-design.md). Kalau keduanya berbeda, dokumen ini yang berlaku untuk versi 3D.

## Apa ini dan mengapa

Versi baru situs Ansaf Studio, dengan 3D yang bisa disentuh pengunjung langsung di web. Situsnya sendiri menjadi bukti: pengunjung tidak hanya membaca bahwa Ansaf bisa membuat 3D interaktif dan simulasi, tetapi langsung mencobanya.

**Yang diminta Ansaf Studio**

- Gaya 3D, dengan VR tetap sebagai tema utama.
- Konsep B (dunia mini berisi proyek yang bisa diklik) ditambah latihan dari konsep C.
- Tidak terkesan untuk anak-anak. Target: akademisi, industri, wisata, dan lainnya. Ini menggantikan target desain pertama (sekolah dan universitas), dan `PRODUCT.md` di branch ini sudah mengikutinya.
- Gaya nomor 2, sinematik gelap.
- Headset yang mirip Meta Quest 3 asli.

**Tujuan**

1. Dalam lima detik, pengunjung tahu Ansaf membuat VR dan 3D interaktif.
2. Dalam satu menit, pengunjung sudah memutar, membuka atau menjalankan sesuatu dengan tangannya sendiri.
3. Setiap benda 3D mengarah ke proyek nyata, dan WhatsApp selalu dekat.
4. Tetap berguna di ponsel Android biasa, dan di perangkat yang tidak bisa menampilkan 3D.

**Di luar cakupan:** masuk ke mode VR dari browser, suara, akun, panel admin, dan model 3D untuk ke-18 proyek.

**Dianggap gagal kalau**

- terasa seperti mainan, atau seperti situs teknologi umum dengan cahaya neon;
- pengunjung harus menunggu 3D selesai dimuat sebelum bisa membaca atau menghubungi Ansaf;
- 3D-nya indah, tetapi karya aslinya sulit ditemukan.

## Pendekatan yang dipertimbangkan

Arah tampilannya dipilih Ansaf Studio: A (isi headset), B (dunia mini), C (coba sendiri), lalu diputuskan **B + C**.

Cara membuatnya **(pilihan saya)**:

| Cara | Kelebihan | Kekurangan |
|---|---|---|
| **3D langsung di browser dengan Three.js (dipilih)** | Benar-benar interaktif, ringan diunduh, menyatu dengan situs yang ada | Cahayanya harus dibuat hemat |
| Gambar yang dirender lebih dulu | Paling indah dan ringan bagi perangkat | Hanya terlihat 3D, jadi tidak membuktikan apa pun |
| Unity untuk web | Bisa memakai ulang aset proyek Unity | Unduhannya jauh lebih besar dan berat di ponsel |

## Tampilan

Acuan: `assets/beranda-3d-gelap.jpg`. Contoh yang bisa dicoba: `assets/beranda-3d-gelap.html`. Contoh ini hanya uji coba dan ditulis ulang saat pembangunan. Isinya baru tiga dari enam benda, dan latihannya belum ada. Candi pada gambar itu diganti Tugu Jogja.

- **Suasana:** ruang pamer gelap dengan lantai mengilap. Satu cahaya utama hangat, satu cahaya tepi sejuk. Tanpa neon, tanpa partikel, tanpa garis bercahaya.
- **Benda:** bahan nyata, seperti batu, logam, plastik dan kain, dengan ukuran serta detail yang masuk akal.
- **Gambar mengendap:** saat ada yang bergerak, setiap gambar dibuat sekali. Begitu diam, cahaya dan bayangannya dihaluskan dalam satu atau dua detik, lalu proses berhenti agar baterai hemat.
- **Headset:** mengikuti foto yang diberikan, dengan perbaikan pada tombol volume (dibuat rata) dan bagian hidung (satu lekukan). Tanpa logo Meta dan tanpa teks yang menyiratkan kemitraan.

**Warna (pilihan saya)**

| Untuk | Warna |
|---|---|
| Latar | `#05080A` |
| Permukaan tombol dan kartu | `#0B1215`, garis tepi `#5E747C` |
| Teks utama dan sekunder | `#EEF3F3` dan `#B7C6C9` |
| Tombol utama dan segitiga logo | `#FF7A4D`, dengan teks `#140702` |

Huruf tetap Sora. Logo menjadi putih di atas latar gelap. Seluruh situs memakai satu tema gelap, termasuk halaman Work, Services dan About. Gambar vektor dan pintu "A" tidak dipakai di versi ini.

## Panggung di beranda

Judulnya tetap "Step inside the VR we build." / "Masuk ke dunia VR yang kami bangun." Baris di bawahnya menjadi "Interactive 3D, VR and AR for universities, industry and tourism." / "3D interaktif, VR, dan AR untuk universitas, industri, dan wisata."

Headset berada di tengah panggung bundar. Lima benda lain mengelilinginya. Panggung bisa diputar, sehingga benda di belakang datang ke depan. Pada tampilan awal, mesin pompa ada di kiri dan Tugu Jogja di kanan, dengan susunan seperti gambar acuan.

| Benda | Kalangan | Yang bisa dilakukan | Menuju |
|---|---|---|---|
| Headset VR | Semua | Membuka bagian-bagiannya: pelat, kamera, lensa | WhatsApp, pesan proyek VR |
| Pompa dan panel listrik | Industri | **Latihan LOTO** | VR LOTO Training |
| Otak | Akademisi | Membuka bagian-bagiannya, dengan nama tiap bagian | AR Brain |
| Tugu Jogja | Wisata, budaya | Membuka bagian-bagiannya: dasar, badan, puncak | Jogja World Heritage |
| Ekskavator | Industri | Menggerakkan lengannya | VR Excavator |
| Peralatan selam | Wisata, pelatihan | Membuka bagian-bagiannya: tabung, regulator, masker | VR Diving |

Pilihan lima proyek dan isi interaksinya adalah **pilihan saya**. "Membuka bagian-bagian" memakai satu mekanisme yang sama: sebuah penggeser memisahkan bagian, lalu label muncul.

**Perilaku**

- Menyeret ke samping memutar panggung. Klik atau ketuk sebuah benda untuk membukanya.
- Saat sebuah benda dibuka, kamera mendekat, benda lain menghilang, dan nama proyek, ringkasan serta tombolnya muncul di samping.
- Tombol "Back to all" / "Kembali" dan tombol Escape mengembalikan tampilan awal. Tombol Kembali di browser juga berfungsi.
- Setiap benda punya tombol teks di bawah panggung, jadi semuanya bisa dicapai dengan keyboard dan pembaca layar.
- Setiap benda punya alamat sendiri, misalnya `/#loto`. Halaman proyeknya memiliki tautan "Open in 3D" / "Buka dalam 3D" ke alamat itu.
- Gulir halaman tidak pernah ditahan. Di ponsel, geser ke samping memutar, geser ke atas atau bawah menggulir.
- Di ponsel, hanya satu benda yang tampil dalam satu waktu, dimulai dari headset.

### Latihan LOTO

Latihan singkat, sekitar 30 detik, di mesin pompa. Tulisan kecil menjelaskan bahwa ini demo, bukan pelatihan keselamatan.

1. **Matikan daya.** Tarik tuas panel ke bawah. Kipas motor melambat lalu berhenti.
2. **Kunci.** Geser gembok merah ke tuas. Label "Do not operate" / "Jangan dioperasikan" ikut terpasang.
3. **Uji.** Tekan tombol start. Mesin tetap mati, jadi aman dikerjakan.

- Kalau start ditekan sebelum gembok terpasang, mesin menyala lagi dan muncul penjelasan singkat. Pengunjung mengulang dari langkah pertama.
- Setiap langkah juga punya tombol biasa, jadi latihan bisa diselesaikan dengan keyboard atau tanpa menyeret.
- Di desktop, sebuah kontroler VR mengikuti kursor. Di ponsel tidak ada kontroler.
- Setelah selesai: "You just did it yourself. In VR, your team does it at full scale." / "Anda baru saja mencobanya sendiri. Dalam VR, tim Anda melakukannya dalam ukuran sebenarnya." Lalu tombol WhatsApp, "View project" dan "Try again".

## Bagian lain

- **Beranda di bawah panggung:** klien, enam proyek pilihan, alasan memilih Ansaf, layanan, cara kerja, kontak. Isinya sama, dengan tampilan gelap. Bagian "VR development" yang lama digantikan oleh headset di panggung, dan tautan ke enam proyek VR-nya pindah ke halaman Services.
- **Enam proyek pilihan:** AR Brain, VR LOTO Training, Jogja World Heritage, VR Diving, VR Excavator, Virtual Engineering Lab **(pilihan saya)**.
- **Work, halaman proyek, Services, About:** susunan dan isinya tetap, dengan tampilan gelap.
- **Gambar sementara proyek:** gambar diam dari enam model yang sama. Proyek VR lain memakai headset, dan proyek AR lain memakai gambar ponsel yang menampilkan benda 3D. Video asli tetap menggantikannya begitu tersedia. Halaman tidak menyebut gambar ini sebagai tangkapan layar proyek.
- **Gambar saat tautan dibagikan:** diganti dengan gambar panggung.

## Kalau 3D tidak bisa tampil

- Gambar diam panggung tampil lebih dulu bersama judul dan tombol. 3D dimuat setelahnya dan menggantikan gambar itu tanpa loncatan.
- Gambar diam tetap dipakai kalau browser tidak mendukung WebGL, mode hemat data aktif, atau 3D gagal dimuat. Hal yang sama berlaku kalau perangkat terlalu lambat. Tombol benda lalu langsung membuka halaman proyek, dan tombol headset membuka halaman Services.
- Pengunjung yang meminta gerakan dikurangi tetap bisa memakai 3D, tetapi kamera langsung berpindah tanpa terbang, dan tidak ada yang bergerak sendiri.

## Cara membuatnya (pilihan saya)

- Situs Astro yang sama, ditambah Three.js yang disimpan bersama situs, bukan dari layanan luar.
- Model dibuat dengan kode dan disimpan sebagai GLB, satu file per benda. Uji coba menunjukkan cara ini cukup: headset 383 KB dan pompa 104 KB. Bayangan lembut dihitung di browser saat gambar mengendap. **Model asli dari proyek Ansaf bisa menggantikan file mana pun** tanpa mengubah kode, asalkan nama bagian-bagiannya sama. Daftar nama itu ditulis di README.
- Yang dimuat pertama hanya headset, pompa dan Tugu. Benda lain menyusul.
- Logika panggung, latihan dan penurunan mutu dipisahkan dari gambar, supaya bisa diuji sendiri.

## Batas mutu

| Hal | Batas |
|---|---|
| Halaman sebelum 3D dimuat | di bawah 1 MB |
| 3D untuk tampilan pertama, termasuk Three.js | di bawah 2,5 MB |
| Semua model | di bawah 5 MB |
| Segitiga yang tampil sekaligus | 250 ribu di desktop, 120 ribu di ponsel |
| Kelancaran | 60 gambar per detik di laptop biasa, minimal 30 di ponsel kelas menengah |
| Lighthouse ponsel | minimal 90 untuk performa dan aksesibilitas |

Kalau perangkat tidak mencapai kelancaran itu, mutunya turun sendiri dengan urutan: ketajaman gambar, lalu jumlah lampu berbayang, lalu pantulan lantai.

Pemeriksaan otomatis yang ada tetap dijalankan di mesin Chrome, Firefox dan Safari. Tambahannya: setiap benda bisa dibuka dengan mouse, sentuhan dan keyboard; latihan LOTO selesai dengan dua cara; urutan yang salah ditangani; dan situs tetap utuh tanpa WebGL.

### Hasil uji coba sejauh ini

- Contoh dengan tiga benda memerlukan 13,7 ms per gambar pada 2160 × 1215 di GTX 1050 Ti, atau sekitar 70 gambar per detik. Modelnya sekitar 292 ribu segitiga, sedikit di atas batas untuk desktop, jadi perlu diringankan.
- Menyeret, mengklik benda, tombol dan Escape berfungsi di Chromium.
- **Belum diuji:** ponsel sungguhan, laptop tanpa kartu grafis, Firefox dan Safari. Ini risiko terbesar, jadi ponsel diuji pada langkah pertama pembangunan, sebelum semua model dibuat.

## Yang diperlukan dari Ansaf Studio

Tidak ada yang menghalangi pembangunan.

1. Model 3D asli (GLB, FBX atau file Blender), kalau ada dan boleh ditampilkan.
2. Pemeriksaan nama bagian otak, istilah LOTO dan teks Indonesia.
3. Apakah aplikasi Ansaf memang berjalan di Quest 3. Tanpa kepastian, situs tidak menyebutkannya.
4. Hal-hal dari desain pertama yang masih terbuka: video asli, izin dan logo klien, domain, detail proyek.

## Diserahkan kepada pembuat

Jarak dan ukuran huruf yang tepat, waktu gerakan, detail model, susunan file, dan alat uji.
