# Kasisolusi — media ekosistem

Redesain home.kasisolusi.co.id. Struktur dan tampilan beranda mengikuti mockup
yang disetujui (Sep 2026), direvisi sesuai tracker klien 23 Sep 2026: berita terbaru
sebagai hero, "Ramai Dibicarakan", podcast, cuplikan Shorts, Kasisolusi Business
Institute (KBI), dan produk pilihan dari toko Lynk.id Kasisolusi.

Revisi 13 Okt 2026 (tracker "Task_Revisi_Website_Kasisolusi_KBI" dan folder Drive
"Website KS" dari klien): halaman KBI disusun ulang menjadi 10 Schools, Program Terdekat
KBI, dan Produk Edukasi Kasisolusi; ada halaman detail kelas Strategi Investasi 2027;
section KBI di beranda disamakan; dan `/wellness` kembali menjadi halaman, berisi landing
page D.V.N yang dipasang persis panduan klien. Revisi putaran 2 (15 Okt 2026) memasang
materi PIC: Instagram 10 school, tautan Lynk.id kelas dan checkout, poster Mini MBA baru,
isi resmi detail kelas, produk tambahan, dan tempat video jualan.
Situs statis, tanpa dependensi saat build.

## Menjalankan

```bash
node build.mjs     # membangun ke dist/ (jumlah halaman ikut jumlah berita; /wellness hanya bila WELLNESS_TAYANG)
node server.mjs    # server lokal di http://localhost:4321
node audit.mjs     # audit tautan mati, meta, JSON-LD, gambar, sitemap
```

Tidak ada `npm install`. Build hanya memakai Node bawaan. Dependensi npm hanya ada di
`otomasi/` (pipeline berita otomatis, lihat bagian "Berita otomatis").

## Isi

| Berkas | Isi |
|---|---|
| `data/site.mjs` | fakta perusahaan, copy hero, menu, sosial media, program, pilar topik |
| `data/ekosistem.mjs` | founder, Shorts, identitas KBI, produk Lynk.id beranda, menu Bantuan |
| `data/kbi.mjs` | halaman KBI: 10 school, 3 program, produk edukasi, detail kelas, standar UTM |
| `data/episodes.json` | semua episode kanal YouTube @kasisolusi (121 per 2 Des 2026), diperbarui otomasi episode |
| `data/episodes.mjs` | pemuat `data/episodes.json`, ekspornya tetap `episodes` dan `channel` |
| `src/slug.mjs` | pembuat alamat halaman episode, dipakai build dan otomasi episode |
| `data/news.mjs` | berita tulisan tangan (opsional), digabung dengan berita otomatis; kosong sejak 15 Nov 2026 |
| `data/berita/*.json` | berita dan tips otomatis, satu berkas per artikel (`<tanggal>-<slug>.json`), plus `_status.json` |
| `src/berita-otomatis.mjs` | pembaca dan pemeriksa bentuk berita otomatis (dipakai build dan pipeline) |
| `otomasi/` | pipeline berita otomatis (`jalan.mjs`) dan episode otomatis (`episode.mjs`), `lib/`, uji di `uji/`, `pasang-secrets.ps1` |
| `.github/workflows/berita-otomatis.yml` | jadwal GitHub Actions pipeline berita otomatis |
| `.github/workflows/episode-youtube.yml` | jadwal GitHub Actions episode otomatis |
| `data/articles.mjs` | 24 artikel rangkuman editorial (urut tanggal terbaru) |
| `src/seo.mjs` | head, Open Graph, Twitter Card, JSON-LD |
| `src/ui.mjs` | header, footer, kartu, ikon |
| `src/kbi.mjs` | komponen halaman KBI, section KBI beranda, dan detail kelas |
| `src/wellness.mjs` | landing page D.V.N (dokumen berdiri sendiri, mengikuti panduan klien). **Tidak ada di repo publik**, lihat bagian Wellness |
| `src/styles.css` | sistem desain (navy + biru, Plus Jakarta Sans) |
| `src/app.js` | menu seluler, pemutar, filter, pencarian, event klik keluar KBI, pilihan paket |
| `build.mjs` | perakit halaman |
| `tools/clean-frames.py` | hapus timecode rekaman dari frame video (tidak dipakai lagi sejak 13 Okt 2026) |
| `tools/olah-aset-kbi.py` | logo school, poster kelas, dan foto mentor dari materi klien menjadi aset siap tayang |
| `tools/olah-testimoni.py` | foto peserta dari tangkapan layar kartu testimoni menjadi `testimoni-<nama>.webp` 2:1, dan tangkapan layar hasil trading menjadi `hasil-<nama>.webp` utuh |
| `tools/olah-aset-wellness.py` | gambar dan font panduan Wellness menjadi aset siap tayang (tidak ada di repo publik) |
| `tools/olah-sampul-berita.py` | gambar unggahan/thumbnail menjadi sampul berita 16:9 di `public/assets/berita/` |
| `tools/make-og.mjs` | pembuat kartu OG 1200x630 (sekali jalan, butuh `sharp`) |

## Sumber data

- **Episode**: judul, tanggal, durasi, dan tayangan dari kanal YouTube `@kasisolusi`
  (channel `UC5rEjJFYx03lhODA9uH9zew`). Kartu memakai thumbnail resmi YouTube. 121 episode sampai
  1 Des 2026 dimasukkan tangan. Sejak 2 Des 2026 episode baru dan jumlah tayangan diambil lewat
  YouTube Data API (lihat "Episode otomatis").
- **Berita** (sejak 25 Okt 2026): unggahan Instagram @kasisolusi yang bertema UMKM atau
  evergreen (dibaca lewat jev lalu dipanjangkan), ditambah berita UMKM dari media nasional dan
  laman resmi lembaga (detikcom, Kompas.com, Kontan, Koran Jakarta/Antara, investortrust.id,
  BPJPH, DJP). Fakta hanya dari sumber yang dicantumkan, dicocokkan dengan teks aslinya; klaim
  narasumber ditulis sebagai pengakuan. Foto dari sumbernya dengan kredit (field `foto`).
  Sejak 26 Okt 2026 News (beranda, /berita, /berita/kanal/*) HANYA berisi berita. Rangkuman
  podcast tampil di halaman Podcast (bagian "Rangkuman Episode", /podcast#rangkuman); alamatnya
  tetap /berita/<slug>, tetapi remah roti, menu aktif, dan bacaan lanjutannya ikut Podcast.
  Sejak pipeline otomatis dipasang (15 Nov 2026), berita dan tips baru ditulis otomatis ke
  `data/berita/` (lihat "Berita otomatis"); `data/news.mjs` tetap dibaca dan digabung urut waktu.
  12 berita contoh 25 Okt 2026 dihapus saat otomasi mulai; arsipnya (beserta foto milik media
  sumber) hanya ada di laptop pengembang, tidak di repo.
- **Profil, program, pilar topik**: home.kasisolusi.co.id beserta subhalamannya.
- **KBI**: folder Drive "Website KS" dari klien (8 Okt 2026) dan materi PIC di tracker
  (14 Okt 2026). Logo resmi 10 school (Branding School masuk, Media School keluar),
  akun Instagram tiap school, poster Affiliate Blueprint, Strategi Investasi 2027, dan
  poster master Mini MBA for Entrepreneur. Poster portrait ditampilkan utuh di kanvas 1:1
  (`poster-*-1x1.webp`), tanpa memotong isinya. Tautan kelas dan checkout per paket dari
  PIC (Lynk.id); batas pendaftaran Mini MBA dari SG Academy (/course/detail/42 online,
  /35 offline). Isi detail kelas Investment dari poster, slide deskripsi halaman kelas
  di Lynk.id, dan dokumen PIC 19 Okt 2026 (fasilitas paket apa adanya, cocok untuk siapa,
  prasyarat, jam, perkiraan susunan kelas, FAQ, bio Deryansha); foto mentor dipotong dari
  poster. Sejak 15 Nov 2026 fasilitas paket = benefit kiriman tim KBI, dan susunan Produk
  Edukasi ikut kiriman tim KBI (dua produk pindah ke toko Lynk.id KBI, satu dari toko Adli
  Hibatul); sampul produk baru diambil dari gambar produk Lynk.id. Video jualan = dua reels Instagram (`detailInvestment.video`, tautan reel
  Instagram atau YouTube; daftar kosong = section tidak tampil).
  Sejak 23 Nov 2026 detail kelas punya section **Testimoni Peserta** (`detailInvestment.testimoni`,
  permintaan tim Kasisolusi: tiap kelas ada testimoni). Bahannya folder Drive "TESTIMONIAL STEVEN
  ANDERSON": kutipan, nama, dan pekerjaan diketik ulang persis dari kartu testimoni, fotonya
  dipotong lewat `tools/olah-testimoni.py`. Kelas lain cukup diberi `testimoni` sendiri; tanpa
  `items` section tidak tampil. Di ponsel kartu testimoni jadi satu deret yang digeser mendatar.
  Empat tangkapan layar angka profit di folder yang sama tampil di section terpisah **Hasil
  Trading** (`detailInvestment.hasilTrading`, persetujuan tim Kasisolusi 23 Nov 2026: "bagian
  terpisah dan tetap tergantung pada kondisi market"). Gambarnya utuh, hanya diperkecil. Catatan
  kondisi market wajib ada: tanpa `catatan`, build berhenti.
- **Wellness**: artifact Claude "Landing Page D.V.N — Wireframe" dari klien. Teks, warna,
  font, dan gambar disalin apa adanya; daftar penyimpangan ada di kepala `src/wellness.mjs`.
  Formulir belum membuka WhatsApp sampai `WA_CS` diisi. Halaman ini noindex dan tidak
  masuk sitemap karena panduannya sendiri menyebut isinya masih draft. Font Canela Text
  dan Neue Haas Grotesk Display Pro adalah font berlisensi: pastikan klien punya lisensi web.
  **Repo ini publik**, jadi `src/wellness.mjs`, `public/assets/wellness/` (gambar dan font
  berlisensi), dan `tools/olah-aset-wellness.py` sengaja tidak di-commit (lihat `.gitignore`) dan
  hanya ada di laptop pengembang. Selama `WELLNESS_TAYANG = false`, build tidak membutuhkannya.
  Menayangkan lagi dari repo butuh jalan lain untuk fontnya, karena font berlisensi tidak boleh
  masuk repo publik.
  **Sejak 25 Okt 2026 disembunyikan sementara:** `WELLNESS_TAYANG = false` di
  `data/site.mjs` (menu hilang, `wellness.html` tidak dibangun) dan redirect sementara
  `/wellness` ke `/` di `vercel.json`. Menayangkan lagi = ubah flag ke `true` dan hapus redirect itu.
- **Sosial media**: linktree resmi home.kasisolusi.co.id/welcome (Spotify, TikTok),
  indeks Google (Instagram @kasisolusi, LinkedIn).

Yang **sengaja tidak dipasang** karena tidak ada sumbernya: kerja sama Cyber
University, angka "50K+ Community", handle @kbi.*, halaman Kontak dan Media Kit.

- **Produk**: 8 produk pilihan dari https://lynk.id/kasisolusi (diperiksa 23 Sep 2026),
  tanpa harga karena harga dan promo di Lynk.id berubah-ubah. Sampul disimpan di
  `public/assets/produk/`. Satu produk (Rumus Anti Nganggur) adalah tautan afiliasi
  Lynk yang dipajang di toko Kasisolusi.

Artikel di `/berita` adalah **rangkuman editorial** dari episode nyata, bukan
laporan peristiwa. Tidak ada kutipan narasumber yang dikarang.

## Struktur halaman

```
/                          beranda
/podcast                   indeks episode, saring per kanal
/podcast/<slug>            satu halaman per episode
/berita                    News & Insights, saring per kanal
/berita/kanal/<kanal>      6 halaman kanal
/berita/<slug>             24 rangkuman podcast + berita (data/news.mjs dan data/berita/*.json)
/kelas                     KBI: 10 Schools, Program Terdekat KBI, Produk Edukasi
/kelas/strategi-investasi-2027   detail kelas Investment School
/wellness                  landing page D.V.N (noindex, di luar sitemap)
/program                   indeks program
/program/<slug>            4 halaman program
/tentang                   profil
/cari                      pencarian sisi klien
/404
sitemap.xml  robots.txt  rss.xml  search-index.json
```

## Deploy

Vercel, tanpa framework. `vercel.json` mengatur `buildCommand`, `cleanUrls`, dan
header cache. Domain kanonik diambil otomatis dari `VERCEL_PROJECT_PRODUCTION_URL`.
Untuk domain sendiri, isi env `SITE_ORIGIN` (sekarang `https://www.kasisolusi.co.id`).

**Domain www.kasisolusi.co.id (pindah 30 Nov 2026).** Alamat utama `www.kasisolusi.co.id`;
`kasisolusi.co.id` 308 ke `www` (diatur di domain proyek Vercel). Kedua domain terverifikasi di
proyek `kasisolusi-portal` lewat dua TXT `_vercel.kasisolusi.co.id` (`vc-domain-verify=...`) yang
diisi pengelola DNS di cPanel Niagahoster. DNS lama (A 76.76.21.21, CNAME cname.vercel-dns.com)
masih diterima Vercel; nilai anjurannya A 216.150.1.1 + 216.150.16.1 dan CNAME
`9b2b4225300c3f94.vercel-dns-017.com`. Env `SITE_ORIGIN` (Production) wajib tetap
`https://www.kasisolusi.co.id`: tanpa itu `VERCEL_PROJECT_PRODUCTION_URL` memilih domain kustom
terpendek (`kasisolusi.co.id`, yang hanya redirect). `kasisolusi-portal.vercel.app` tetap melayani
situs yang sama. MX dan rekaman email jangan disentuh. Tautan produk etalase lama `/343` sampai
`/399` dialihkan permanen ke `/#produk`. `/welcome` (dulu dibagikan di Threads dan WhatsApp) dialihkan
sementara ke `https://home.kasisolusi.co.id/welcome/`.

### Google Analytics

Dipasang 17 Des 2026 di semua halaman lewat `gaTag` di `build.mjs`, pengaturannya `site.ga` di
`data/site.mjs`. `audit.mjs` menolak build yang punya halaman tanpa tag atau dengan tag ganda.

- Properti GA4-nya milik klien. Di sana dua stream (`G-XB5CTDDTEW` dan `G-QFRJ60SGTW`) digabung
  dalam satu Google tag, jadi pemasangan biasa mencatat setiap tayangan dua kali.
- Di situs ini stream `G-QFRJ60SGTW` dimatikan dengan `ga-disable-<ID>`, jadi setiap tayangan
  tercatat sekali.
- Jangan memuat tag dengan `G-QFRJ60SGTW`: `gtag/js?id=G-QFRJ60SGTW` menjawab 404 dan tidak ada yang
  tercatat.
- Data hanya dikirim dari `www.kasisolusi.co.id`.

**Setelah berita otomatis menyala, situs HANYA boleh berubah lewat repo** (commit ke GitHub,
lalu Vercel membangun dari Git). Jangan lagi `vercel deploy` dari folder lokal: folder lokal
tidak punya berita yang ditulis otomasi di repo, jadi deploy manual akan menimpa situs hidup
dengan versi tanpa berita-berita itu sampai commit otomatis berikutnya. Sebelum menyunting
apa pun di laptop, `git pull` dulu.

## Berita otomatis

Keputusan pemilik 15 Nov 2026: berita dan tips terbit **otomatis tanpa review**, paling banyak
**12 berita UMKM + 3 tips per hari WIB** (kurang tidak apa-apa). Sejak 23 Nov 2026 ditambah
**3 artikel evergreen per hari** (panduan resmi pemerintah dan episode arsip Podcast Kasisolusi,
lihat bagian Evergreen). Fokus isi: berita UMKM, tips dan trik, solusi. Judul boleh memancing
tetapi jujur. Penulis: model murah lewat OpenRouter. Sampul:
ilustrasi AI (OpenAI `gpt-image-2.6-flare` kualitas low; `gpt-image-1` sudah dimatikan OpenAI
23 Okt 2026). Cadangan Pollinations mati bawaan sejak 15 Nov 2026, lihat bagian Gambar.

### Alur satu putaran

GitHub Actions (`.github/workflows/berita-otomatis.yml`) jalan tiap jam 06.13-22.13 WIB lalu:

1. **Cek kuota dan jam** (`node otomasi/jalan.mjs --cek`, tanpa `npm ci`). Kalau kuota hari ini
   penuh atau belum waktunya, job selesai dalam hitungan detik.
2. **Kumpulkan kandidat** dari sumber resmi dan YouTube Kasisolusi (RSS media dimatikan sejak
   23 Nov 2026, lihat Sumber), ditambah laman panduan resmi bila jatah evergreen putaran ini ada
   (lihat Evergreen). Urutan pengerjaan: berita, tips, lalu evergreen.
3. **Saring**: kunci sumber yang sudah diproses (14 hari), judul yang mirip dengan yang sudah
   terbit, relevansi UMKM, umur bahan, dan topik yang dihindari (kriminal, kekerasan, kematian,
   asusila, judi, perkara hukum, politik praktis; bencana hanya bila soal pemulihan usaha).
4. **Ambil teks sumber** (Readability), dengan robots.txt dihormati.
5. **Tulis** lewat OpenRouter (keluaran JSON terstruktur), lalu **penjaga** di kode. Gagal =
   diulang sekali dengan daftar masalahnya; gagal lagi = dilewati dan alasannya dicatat.
6. **Ilustrasi** 1280x720 WebP, lalu tulis `data/berita/<tanggal>-<slug>.json` dan
   `public/assets/berita/<slug>.webp`, perbarui `data/berita/_status.json`.
7. **Gerbang**: `node build.mjs` dan `node audit.mjs` harus lolos. Kalau gagal, tidak ada yang
   di-commit (Vercel tetap menayangkan versi terakhir).
8. **Commit hanya** `data/berita/` dan `public/assets/berita/` (tidak pernah `git add -A`),
   push dengan `pull --rebase` sampai 5 kali. Bentrok rebase = berhenti, tidak menimpa apa pun.
9. **Kabar Telegram** (kalau secrets-nya ada): artikel yang terbit, yang dilewati, biaya, galat.

### Sumber

| Prioritas | Sumber | Catatan |
|---|---|---|
| 1 | DJP, Kemenko Perekonomian, Bank Indonesia, Kemendag, Kemenperin, BPJPH, DJKI, BPOM, PNM, Kementerian Ekraf | bahan paling lama 7 hari; Kemenperin dilewati di runner (memblokir IP pusat data) |
| 1 | umkm.go.id | hanya radar judul: isi artikelnya dimuat lewat API bertoken, halamannya cuma judul + 160 karakter |
| MATI | detikFinance, CNBC Indonesia (News, Entrepreneur), Liputan6 Bisnis, Republika, ANTARA | **dimatikan 23 Nov 2026 (keputusan pemilik: berita tidak boleh diambil dari situs media; siaran pers lembaga dianggap aman)**: `SUMBER_MEDIA = false` di `otomasi/lib/konfigurasi.mjs`. 10 berita bersumber media (3 detikFinance, 3 CNBC Indonesia, 4 Liputan6) diturunkan hari itu; alamatnya kini 404. Kodenya (`lib/sumber-media.mjs`) dibiarkan karena radar umkm.go.id ada di sana |
| tips | YouTube @kasisolusi: RSS kanal (episode baru) dan RSS playlist Sales, Finance, Branding, Marketing School, #CoachKasisolusi, Titik Arah | bahan hanya judul + deskripsi resmi episode; Shorts, siaran langsung, deskripsi tipis, topik investasi/medis, dan materi yang terikat tahun lewat dilewati |

Tidak dipakai: bisnis.com (403, proteksi bot tidak diakali), Google News RSS (robots.txt menutup
`/rss/`), OJK (WAF menolak), SMESCO (tanpa halaman daftar, isinya kiriman ulang media), RSS Tempo
(basi), indonesia.go.id dan Shopee Seller Education (kerangka JavaScript), kemenkop.go.id dan
halal.go.id (tidak terjangkau). Pola dan jebakan sumber resmi sebagian diwarisi dari The Signal
(`scripts/fetch-gov.mjs`): garis miring di ujung `asal` DJP, `/index.php` DJP dibuang, ekon.go.id
butuh `curl -k` di runner.

Sejak 23 Nov 2026 situs DJP dan BPJPH berbasis Next.js. Daftar siaran pers DJP pindah ke
`/id/siaran-pers` (yang lama `/id/siaran-pers-page` HTTP 404). Halaman `/berita` BPJPH tidak lagi
memuat tautan `<a>` ke artikel: slug delapan berita terbaru dibaca dari data JSON yang ikut tersaji
di halaman itu, dan artikelnya dibuka di `/read/<slug>`. Uji: `otomasi/uji/sumber-lembaga.test.mjs`.

### Evergreen

Keputusan pemilik 23 Nov 2026 ("A+B, memancing tapi jujur, 3 per hari"): artikel panduan atau
pelajaran usaha yang tetap berguna berbulan-bulan, bukan kabar baru. Di situs tampil sama dengan
tips (daftar berita, label kanal); `jenis` di data `evergreen`. Sampulnya selalu ilustrasi AI
berlogo, foto dari laman panduan tidak dipakai.

- **A. Panduan resmi pemerintah** (`otomasi/lib/sumber-evergreen.mjs`), misalnya cara mengurus
  NIB, syarat KUR, sertifikasi halal gratis, pendaftaran merek, pajak UMKM. Dua jalur:
  - `PANDUAN`: daftar kurasi. Setiap laman diperiksa tangan sebelum dimasukkan (isi terbaca
    Readability, robots.txt mengizinkan, tidak ada larangan AI di halaman, isinya masih berlaku,
    bukan pendapat pribadi atau berita) dan tanggal periksanya dicatat di `diperiksa`. Laman kurasi
    tidak disaring kata kunci UMKM. Judul kurasi (`judul`) menggantikan judul halaman, yang di
    banyak laman lembaga generik (DJKI selalu "Kementerian Hukum R.I."); uji di
    `otomasi/uji/lain.test.mjs` menolak dua judul kurasi yang dianggap kembar. Isi 23 Nov 2026:
    33 laman dari DJKI, DJP, BI, BPJS Ketenagakerjaan, Bea Cukai, dan LPDB (cukup untuk sekitar
    11 hari pada 3 artikel per hari). Enam laman DJP berasal dari panduan "Wajib Pajak Orang
    Pribadi Usaha" yang muncul saat pajak.go.id berganti struktur pada 23 Nov siang; laman PKP lama
    dan 28 artikel pegawai DJP (berpenafian pendapat pribadi) sejak itu HTTP 404. Laman yang
    sengaja tidak dimasukkan beserta alasannya tercatat di atas `PANDUAN`, termasuk OJK Sikapi
    Uangmu (HTTP 403 dari runner) dan laman SEHATI 2026 BPJPH (kuotanya habis 15 Oktober 2026;
    artikelnya sempat terbit lalu diturunkan). Laman program tahunan, kuota, atau periode
    pendaftaran hanya dimasukkan sesudah status programnya dicek masih berjalan.
  - Langkah bernomor yang memuat alamat situs ("1) Login pada laman https://merek.dgip.go.id/")
    tidak lagi terbuang sebagai baris kontak (`rapikan` di `otomasi/lib/ekstrak.mjs`). Pada 23 Nov
    perbaikan ini mengembalikan 5 langkah di laman merek, hak cipta, dan desain industri DJKI,
    serta QRIS BI.
  - Perbaikan ekstraksi 23 Nov sore (temuan uji kering): tag sebaris (`<strong>`, `<span>`, `<a>`,
    dan sejenisnya) tidak lagi diganti spasi (`polos` di `otomasi/lib/alat.mjs`), jadi "5 7 juta"
    di laman QRIS BI terbaca "57 juta" dan spasi sebelum tanda baca hilang. Cadangan paragraf
    (`isiDariParagraf` di `ekstrak.mjs`) kini ikut membaca butir daftar `<li>` yang terletak di
    antara paragraf isi, sehingga kanal pendaftaran dan daftar dokumen di laman BPJS
    Ketenagakerjaan masuk bahan; butir yang lebih dari separuhnya teks tautan dianggap navigasi.
    Laman QRIS dan pendaftaran BPJS Ketenagakerjaan ditahan (dikomentari di `PANDUAN`) sampai
    perbaikan ini tayang. Dibandingkan dengan ekstraksi lama pada 33 laman kurasi dan 59 laman
    sumber jalur berita: 57 identik, sisanya perbaikan spasi atau butir daftar yang kembali, tidak
    ada tanggal terbit yang berubah. Uji: `otomasi/uji/ekstrak.test.mjs`.
  - `DAFTAR_PANDUAN`: halaman daftar artikel edukasi resmi. Tautan barunya disaring seperti berita
    (relevansi UMKM, topik yang dihindari, judul kembar) dan wajib bertanggal, karena ekstraksi
    hanya membaca tanggal 400 hari terakhir sehingga laman lama tampak tak bertanggal. Saat ini
    kosong.
  - Laman yang bertanggal lebih dari 3 tahun dilewati (`UMUR_MAKS_HARI_PANDUAN`). Satu laman hanya
    menjadi satu artikel (kuncinya alamat laman). Kalau daftarnya habis, jalur A berhenti sendiri
    sampai daftarnya ditambah.
  - Penulis menerima `TANGGAL HALAMAN` dan `DIAKSES`, menyebut lembaga sumbernya di paragraf
    pertama, dan menutup dengan anjuran mengecek ketentuan terbaru di laman resmi lembaga itu.
    Bila laman bertanggal dan isinya terikat waktu (tahun di judul, atau menyebut kuota), penjaga
    mewajibkan tanggal halaman disebut di dek atau paragraf pertama, supaya kuota program tahun itu
    tidak terbaca sebagai keadaan sekarang (kasus kuota SEHATI 2026 dari laman 5 Januari 2026).
- **B. Episode arsip Podcast Kasisolusi**: episode dari RSS kanal dan playlist tips yang sudah
  lewat 7 hari, belum pernah dipakai artikel otomatis, dan belum punya artikel rangkuman di
  `data/articles.mjs`. Penyaringannya sama dengan tips. Playlist School didahulukan, lalu tayangan
  terbanyak. Episode yang judulnya sudah dibahas dilewati tanpa dicatat, supaya jalur tips tidak
  ikut terblokir. Cek 23 Nov 2026: hanya 4 episode memenuhi syarat dan keempatnya sudah ditolak di
  jalur tips, jadi B praktis kosong; RSS YouTube hanya memuat 15 episode terbaru per umpan.
- **Giliran**: A dan B bergantian per artikel (dihitung dari tanggal dan jumlah evergreen yang
  sudah terbit hari itu). Kalau satu jalur kosong, jalur lain dipakai. Paling banyak 8 laman A
  diambil per putaran.
- **Judul** boleh lebih memancing daripada berita, tetapi jujur: pola jumlah butir ("5 Syarat
  Mengajukan KUR ..."), "Ternyata ...", "Jarang Diketahui, ...", pertanyaan pembaca, atau hal yang
  perlu dihindari, masing-masing hanya bila isinya memang menjawab. Aturannya ditegakkan di
  penjaga (lihat di bawah). Pembanding judul kembar untuk evergreen: semua artikel evergreen yang
  pernah terbit, ditambah judul 14 hari terakhir.

### Kuota dan laju

- Per putaran paling banyak 3 berita + 1 tips + 2 evergreen; per hari 12 + 3 + 3
  (`otomasi/lib/konfigurasi.mjs`).
- Batas kumulatif naik tiap jam dari 06.00 dan penuh paling lambat pukul 19.00 WIB (berita: 06=1,
  08=3, 10=5, 12=6, 14=8, 16=10, 18=12; tips dan evergreen masing-masing: 06=1, 10=2, 15=3);
  sesudahnya sampai 22.59 jadi waktu kejar.
- **Jadwal GitHub yang teramati 16-23 Nov 2026 hanya sekitar 3 putaran per hari**, kira-kira
  pukul 10-12, 18-21, dan 02-06 WIB. Yang dini hari di luar jendela, jadi efektif dua putaran.
  Karena itu evergreen 2 per putaran: pada pola ini tetap 3 per hari. Berita paling banyak 6 dan
  tips paling banyak 2 per hari, karena batas per putaran keduanya keputusan pemilik dan tidak
  diubah. Simulasi di `otomasi/uji/lain.test.mjs` memeriksa pola teramati itu, juga pola 50%
  jadwal hilang (rata-rata 11,9 berita, 3 tips, dan 3 evergreen per hari).
- Penghitung harian dan kunci sumber ada di `data/berita/_status.json`. Jangan disunting tangan
  selagi otomasi aktif.

### Penjaga (ditegakkan di kode, `otomasi/lib/penjaga.mjs`)

- **Angka**: setiap nominal, persen, jumlah, tanggal, dan nomor aturan harus ada di bahan, dicocokkan
  sebagai NILAI beserta satuannya (Rp2 miliar = Rp2.000.000.000), tanpa cadangan "asal digitnya ada".
- **Superlatif** dari daftar eksplisit (paling sering/banyak/..., terbesar/tertinggi/..., mayoritas,
  kebanyakan, sebagian besar, pada umumnya, rata-rata) dan jumlah samar (ribuan, ratusan, ...) harus
  ada di bahan.
- **Tanda pisah panjang** diganti koma; **"Prabowo"** telanjang di luar kutipan menjadi "Presiden
  Prabowo"; kutipan langsung tidak disunting dan harus ada persis di bahan.
- Kata tidak baku (nunggu, dikasih, nanya, biar, buat, cuma, bikin, ...), judul (25-70 karakter,
  tanpa tanda seru, tidak kapital semua, tidak sensasional, wajib menyebut pokok soal), panjang isi
  (berita 300-800 kata, tips 200-650), bagian penutup "Apa artinya bagi pelaku usaha", kanal sah,
  tanpa tautan/markdown/emoji/tanda `< >`, tidak menyalin kalimat bahan, dan judul tidak kembar
  dengan yang terbit 14 hari terakhir.
- **Evergreen** (tambahan 23 Nov 2026):
  - Panjang isi: laman resmi 350-900 kata, episode podcast 200-650.
  - Subjudul butir ditulis "1. ...", "2. ..." dan urut dari 1 ("1)" atau "1:" diseragamkan
    otomatis). Angka jumlah di judul ("5 Syarat ...", "Tujuh Kesalahan ...", "Ini 4 Langkahnya")
    wajib sama dengan jumlah subjudul bernomor. Hanya jumlah butir itu yang boleh tidak tertulis
    di bahan; angka lain tetap harus ada di bahan.
  - Judul tidak boleh memakai rahasia, dijamin, pasti, jitu, ampuh, ajaib, instan, atau terbaru.
  - Bukan kabar: "hari ini", "kemarin", "pekan ini", "minggu ini", "baru saja", dan "barusan"
    dilarang di judul, dek, dan paragraf pertama (di luar kutipan).
  - Dari laman resmi: subjudul terakhir bagian praktis tanpa nomor, dan paragraf penutupnya wajib
    menganjurkan mengecek ketentuan terbaru di laman resmi lembaga.
- Kredit: `sumber` berisi tautan asli; `foto` berisi `"Dok. <lembaga>"` untuk foto rilis atau
  `"Ilustrasi AI"`.

### Gambar

**Foto rilis dulu** (keputusan pemilik 16 Nov 2026, pola The Signal): berita dari siaran pers
lembaga memakai foto dari halaman rilisnya, dikreditkan `Dok. <lembaga>` (misalnya Dok. Kemendag),
alamat aslinya disimpan di `fotoSumber`. Pemilihnya `otomasi/lib/foto-rilis.mjs`, yang memindah utuh
`cariFotoUtama` The Signal (og:image satu domain induk, lalu jalur penyimpanan foto berita, lalu nama
yang dekat dengan URL sumber; tanpa tingkat "gambar pertama apa pun" karena itu selalu logo atau
spanduk). Tambahan di sini: bucket awan milik lembaga sendiri (Ekraf di storage.googleapis.com),
og:image BI yang http dan turunan web SharePoint-nya. Foto harus mendatar, minimal 800x450, dan
belum pernah dipakai; kalau tidak, artikel memakai ilustrasi AI. Foto MEDIA (detik, CNBC, Liputan6)
tidak pernah diambil karena hak ciptanya sering milik kantor berita; berita media dan tips tetap
ilustrasi AI. Uji langsung 16 Nov 2026 dari laptop: DJP, Kemenko Perekonomian, BI, Kemendag,
Kemenperin, BPJPH, DJKI, Ekraf berfoto; PNM (og:image = favicon) dan BPOM jatuh ke ilustrasi.
Ganti sampul artikel yang sudah terbit: `node otomasi/ganti-foto-rilis.mjs <slug>`.

**Ilustrasi AI** (cadangan, dan untuk berita media, tips, serta evergreen): prompt hanya benda atau suasana, ditambah "no text, no lettering, no numbers, no logos, no faces,
no people". Objek yang pada dasarnya bertulisan atau berorang (dokumen, papan nama, uang, layar,
orang, bangunan terkenal) diganti objek cadangan per kanal sebelum dikirim. Sidik SHA-256 gambar
disimpan 180 hari; gambar kembar dibuat ulang dengan variasi prompt. Paling banyak 6 gambar per putaran.

**Logo di sampul ilustrasi** (permintaan tim Kasisolusi 23 Nov 2026, pilihan pengguna: pojok KIRI
ATAS, HANYA ilustrasi AI): `jadikanSampul(buf, { logo: true })` menempel logo putih situs
(`public/assets/logo-white.png`, lebar 210 px) di atas kapsul navy 80%, 32 px dari tepi kanvas
1280x720. Foto rilis lembaga tidak dicap karena fotonya milik lembaga dan sudah berkredit "Dok. ...".
Logo ditempel sesudah gambar jadi, bukan diminta ke model. Sampul yang dicap membawa penanda EXIF
(`ImageDescription` = "Logo Kasisolusi"), jadi `node otomasi/cap-logo-sampul.mjs` (tambahkan
`--kering` untuk melihat daftar saja) aman diulang: ia hanya mengecap sampul ilustrasi yang belum
berlogo. 22 sampul ilustrasi yang terbit sebelum 23 Nov sudah dicap dengan skrip itu.

Model OpenAI dicoba berurutan (`gpt-image-2.6-flare`, lalu `gpt-image-2.5-flare`); model yang ditolak
karena tidak ada dilewati untuk sisa putaran. Token keluaran tiap gambar tercatat di log Actions.
**Pollinations mati bawaan**: uji kering 15 Nov 2026 menunjukkan jalur tanpa kuncinya menempelkan
watermark "pollinations.ai" walau diminta `nologo=true`, dan menjawab 402 sesudah tiga gambar.
Kalau semua penyedia gagal, artikel itu dilewati dan dicoba lagi di putaran berikutnya.

### Kill switch, secrets, variabel

| Nama | Jenis | Isi |
|---|---|---|
| `OTOMASI_BERITA` | variabel | `aktif` = menerbitkan; nilai lain = job tidak jalan (uji kering manual tetap bisa) |
| `OPENROUTER_API_KEY` | secret | wajib |
| `OPENAI_API_KEY` | secret | wajib untuk mode terbit (ilustrasi), kecuali Pollinations dinyalakan |
| `TELEGRAM_BOT_TOKEN`, `TELEGRAM_CHAT_ID` | secret | opsional, kabar tiap putaran |
| `OPENROUTER_MODEL` | variabel | opsional; bawaan `deepseek/deepseek-v4.1-flash`, cadangan `z-ai/glm-5.3-flash`, `qwen/qwen3.8-flash` |
| `OPENAI_IMAGE_MODEL` | variabel | opsional; bawaan `gpt-image-2.6-flare`, cadangan `gpt-image-2.5-flare` |
| `GAMBAR_POLLINATIONS` | variabel | `ya` = nyalakan cadangan Pollinations (bertanda air di jalur gratis); bawaan mati |
| `SITE_ORIGIN` | variabel | opsional; alamat situs untuk tautan di kabar Telegram |

Pasang dengan skrip yang dijalankan pemilik sendiri (kunci diketik tersembunyi, tidak masuk berkas):

```powershell
powershell -NoProfile -ExecutionPolicy Bypass -File otomasi\pasang-secrets.ps1 -Repo pemilik/nama-repo
# saklar saja, tanpa mengetik ulang kunci:
powershell -NoProfile -ExecutionPolicy Bypass -File otomasi\pasang-secrets.ps1 -Repo pemilik/nama-repo -HanyaVariabel -Status aktif
```

### Menjalankan di laptop

```bash
cd otomasi && npm ci && cd ..
node otomasi/jalan.mjs --kering            # uji kering; tanpa kunci memakai penulis dan gambar tiruan
node otomasi/jalan.mjs --kering --tiruan --pollinations   # tiruan, gambar sungguhan dari Pollinations (bertanda air)
node otomasi/jalan.mjs --kering --hanya evergreen         # satu jenis saja (berita, tips, evergreen), jatah sehari penuh
cd otomasi && npm test                     # uji penjaga, angka, laju, robots.txt, API tiruan
```

Hasil uji kering ada di `.scratch/kering/<waktu>/` (`ringkasan.md`, `kandidat.json`, artikel, gambar)
dan tidak menyentuh `data/` maupun `public/`. `--hanya` cuma berlaku di uji kering; di Actions
isiannya kolom "hanya" pada Run workflow (dengan "kering" dicentang). Mode terbit menolak jalan tanpa `OTOMASI_BERITA=aktif`
dan `OPENROUTER_API_KEY`, dan tidak pernah memakai penulis tiruan.

### Menarik artikel

Hapus `data/berita/<tanggal>-<slug>.json` dan gambarnya lewat commit. Kuncinya tetap tercatat di
`_status.json`, jadi sumber yang sama tidak ditulis ulang, dan slot kuota hari itu tidak terbuka lagi.

### Urutan go-live

1. Buat repo (publik) tanpa 12 berita contoh di `data/news.mjs` beserta gambarnya.
2. Pasang secrets dan variabel (`OTOMASI_BERITA=mati` dulu).
3. Actions > Berita otomatis > Run workflow dengan "kering" dicentang; periksa artifact-nya.
4. Nyalakan saklar (`-HanyaVariabel -Status aktif`), biarkan beberapa putaran mengisi `data/berita/`.
5. Baru sambungkan Vercel ke repo. Sejak itu, lihat peringatan di bagian Deploy.

Status: kelima langkah selesai 15 Nov 2026 (repo `komunika-mi/kasisolusi-portal`; dua uji kering
di runner; saklar `aktif` pukul 23.49 WIB; putaran pertama menerbitkan 3 berita + 1 tips; proyek
Vercel `kasisolusi-portal` tersambung ke repo). Sejak itu situs dibangun Vercel dari Git, termasuk
dari commit `github-actions[bot]`.

## Episode otomatis

Keputusan pemilik 2 Des 2026: episode baru kanal YouTube @kasisolusi masuk ke /podcast tanpa kerja
tangan, dan jumlah tayangan semua episode diperbarui sekali sehari. Datanya diambil lewat
**YouTube Data API v3** dengan kunci API resmi, bukan dengan membaca halaman YouTube. Skripnya
`otomasi/episode.mjs` (aturan di `otomasi/lib/episode.mjs`), jadwalnya
`.github/workflows/episode-youtube.yml`. Skrip ini hanya memakai modul bawaan Node, jadi
workflow-nya tidak menjalankan `npm ci`.

### Alur satu putaran

Sekali sehari pukul **21.10 WIB** (episode tayang pukul 20.00 WIB).

1. Membaca tab **Videos** kanal lewat playlist `UULF` (id kanal tanpa awalan `UC`). Tab ini hanya
   berisi video biasa; Shorts dan siaran langsung tidak ikut.
2. Calon episode: video yang belum ada di data, tanggal tayangnya tidak lebih dari 7 hari sebelum
   episode terbaru (`MUNDUR_HARI`), dan tidak tercantum di `DIKECUALIKAN`. Jendela 7 hari itu
   membuat episode yang ditunda tetap dicoba lagi walau episode yang lebih baru sudah masuk. Video
   yang lebih lama tidak diambil karena daftar episode sebelum 16 Sep 2026 hasil kurasi, bukan
   seluruh kanal.
3. Syarat masuk: sudah tayang (bukan jadwal tayang atau siaran yang sedang berjalan), durasi
   **minimal 20 menit**, dan judulnya tidak kosong setelah emoji dibuang.
4. **Judul** = judul asli YouTube, hanya emoji yang dibuang. Emoji tanda baca diganti tanda baca
   biasa: ⁉️ jadi ?, ‼️ jadi !, ❗ jadi !, ❓ jadi ?. Ejaan, huruf besar, dan kata tidak baku
   dibiarkan. ©, ®, dan ™ tetap.
5. **Program** dari kata di judul: TalkJil, KasiMonolog, Coach Kasisolusi. Selain itu Kasisolusi
   Podcast.
6. **Narasumber** diambil dari baris 🗣️ di awal deskripsi video, misalnya
   `🗣️: Reinat Fuad & Coach Rene`. Pemisah nama: `&`, koma, dan kata `dan` (huruf kecil). Yang
   dibuang: sapaan (Bapak, Bpk, Ibu), gelar Dr., Drs., dan Ir. di depan nama, gelar di belakang
   nama (S.H., M.H., Sp.KJ, PhD), keterangan dalam kurung, dan keterangan peran setelah tanda
   pisah (`- Kuasa hukum`) atau kata `sebagai` (`sebagai Direktur Utama`). Jabatan yang ditulis
   tanpa pemisah ("Kurniawanto Business Development Manager") belum terbaca; koreksi tangan.
   dr., drg., dan Prof. tetap ditulis. "Founder X" setelah koma ditulis `Nama (X)`. Pemandu
   acara (Deryansha) dibuang. Kalau baris 🗣️ tidak ada, nama diambil dari jawaban AI, hanya kalau
   tertulis di judul atau deskripsi, lalu dirapikan dengan aturan yang sama.
7. **Kanal** diisi AI (model OpenRouter yang sama dengan berita otomatis) dari judul dan deskripsi
   video, dan wajib salah satu dari enam kanal situs. Kalau jawaban AI terpotong atau tidak sah,
   percobaan kedua mendahulukan model berikutnya. Kalau dua kali gagal, episode itu **ditunda** ke
   putaran berikutnya dengan peringatan di log, tidak dimasukkan setengah jadi.
8. **Tayangan** semua episode diperbarui. Judul episode otomatis ikut berubah kalau judulnya di
   YouTube diganti, tetapi alamat halamannya tetap karena `slug` disimpan. Judul, tanggal, dan
   durasi episode yang dimasukkan tangan tidak diubah.
9. Video yang hilang dari API (dihapus atau dijadikan privat) hanya dicatat sebagai peringatan.
   Tidak ada episode yang dihapus otomatis.
10. `data/episodes.json` hanya ditulis kalau ada yang berubah. Sebelum commit, situs dibangun dan
    diaudit; kalau gagal, tidak ada yang di-commit. Yang di-commit hanya berkas itu, atas nama
    `github-actions[bot]`, lalu Vercel membangun situs dari commit tersebut.

Laporan tiap putaran (episode baru, nama dari AI yang dibuang, episode yang ditunda atau tidak
masuk, video yang hilang, biaya AI) ada di ringkasan run dan di artifact `episode-<run_id>` yang
disimpan 14 hari.

Kuota YouTube: satu putaran biasa memakai sekitar 4 unit dari jatah gratis 10.000 unit per hari
(1 unit per panggilan, paling banyak 50 video per panggilan). AI dipanggil sekali per episode
baru; biayanya tercatat di laporan.

### Data

Baris episode otomatis punya `slug` dan `otomatis: true`. Episode yang dimasukkan tangan tidak
punya `slug`; alamatnya dihitung dari judul saat build (`src/slug.mjs`), jadi judul episode lama
jangan diubah. `diperbarui` di kepala berkas = waktu putaran terakhir yang menulis.

- Mengoreksi kanal, narasumber, atau program: sunting barisnya di `data/episodes.json` lewat
  commit. Otomasi tidak menimpa ketiganya.
- Mengunci judul episode otomatis yang sudah dirapikan tangan: hapus `"otomatis": true` dari
  barisnya. `slug` tetap, dan sejak itu hanya tayangannya yang diperbarui.
- Video panjang yang bukan episode (misalnya profil merek): tambahkan id-nya ke `DIKECUALIKAN` di
  `otomasi/lib/episode.mjs` beserta alasannya.
- Menarik episode yang sudah masuk: hapus barisnya dari `data/episodes.json` **dan** tambahkan
  id-nya ke `DIKECUALIKAN`, dalam satu commit. Tanpa langkah kedua, episode itu bisa masuk lagi.

### Saklar, secrets, variabel episode

| Nama | Jenis | Isi |
|---|---|---|
| `OTOMASI_EPISODE` | variabel | `aktif` = jadwal harian berjalan dan commit; nilai lain atau kosong = jadwal tidak jalan (uji kering manual tetap bisa) |
| `YOUTUBE_API_KEY` | secret | wajib; kunci API Google Cloud untuk YouTube Data API v3 |
| `OPENROUTER_API_KEY` | secret | sama dengan berita otomatis; tanpa kunci ini episode baru ditunda, tayangan tetap diperbarui |
| `OPENROUTER_MODEL` | variabel | opsional, sama dengan berita otomatis |

Membuat kunci YouTube: di Google Cloud Console, buka APIs & Services > Library dan aktifkan
**YouTube Data API v3**, lalu Credentials > Create credentials > API key. Batasi kunci itu ke
YouTube Data API v3 saja (API restrictions). Pembatasan alamat IP tidak bisa dipakai karena alamat
runner GitHub berganti-ganti. Simpan di GitHub lewat Settings > Secrets and variables > Actions >
New repository secret dengan nama `YOUTUBE_API_KEY`, atau lewat terminal (kunci ditempel di isian
tersembunyi):

```powershell
gh secret set YOUTUBE_API_KEY --repo komunika-mi/kasisolusi-portal
```

Menyalakan dan mematikan jadwal:

```powershell
gh variable set OTOMASI_EPISODE --repo komunika-mi/kasisolusi-portal --body aktif
gh variable set OTOMASI_EPISODE --repo komunika-mi/kasisolusi-portal --body mati
```

### Uji kering episode

Actions > Episode YouTube > Run workflow. Kotak "kering" sudah tercentang: tidak ada yang ditulis,
hasilnya di ringkasan run dan artifact. Centang juga "bandingkan" untuk mencocokkan hasil otomasi
dengan 52 episode 16 Sep-1 Des 2026 yang dimasukkan tangan: daftar video, tanggal, durasi, kanal,
dan narasumber. Mode ini memanggil AI sekali per episode, jadi 52 kali. `laporan.json` mode ini
juga menyimpan baris 🗣️ setiap episode (`banding.nama`), jadi aturan nama bisa diuji ulang di
laptop tanpa memanggil AI lagi.

Di laptop, kunci diisi sebagai variabel lingkungan sesi terminal (jangan ditulis ke berkas di repo):

```bash
node otomasi/episode.mjs --kering
node otomasi/episode.mjs --kering --bandingkan --keluaran .scratch/episode
cd otomasi && npm test     # semua uji, termasuk uji/episode.test.mjs (butuh npm ci sekali untuk uji berita)
```

### Kebijakan YouTube API

- Kebijakan YouTube API Services: data yang diambil lewat API (judul, tayangan, durasi) harus
  disegarkan atau dihapus paling lambat 30 hari, dan video yang sudah dihapus pemiliknya harus ikut
  diperbarui atau dihapus dalam 30 hari. Jadwal harian memenuhi syarat pertama. Kalau jadwal
  dimatikan lebih dari 30 hari, data tayangan melewati batas itu.
- Video yang hilang muncul sebagai peringatan di run. Episodenya perlu ditarik tangan (lihat Data)
  paling lambat 30 hari. Pengecualian: dua video RANS yang kini privat (`7doCoP3KGVw`,
  `d1sfVRVwZ3o`) tetap di situs atas keputusan pemilik 2 Des 2026. Datanya dimasukkan tangan
  sebelum otomasi berjalan, bukan diambil lewat API. Peringatan untuk keduanya akan muncul di
  setiap putaran.
- Kebijakan yang sama mewajibkan situs punya kebijakan privasi yang menyebut pemakaian YouTube API
  Services dan menautkan Kebijakan Privasi Google. Per 2 Des 2026 situs belum punya halaman
  privasi; ini menunggu keputusan pemilik.

Status 2 Des 2026: kunci YouTube tersimpan. Uji banding pertama: kanal 43 dari 52 sama, narasumber
37 dari 52 sama atau hampir sama. Aturan nama dan definisi kanal sudah diperbaiki, dan jadwal
dinyalakan setelah uji banding ulang lolos. Status terkini: lihat isi variabel `OTOMASI_EPISODE`.

## Catatan

- YouTube dimuat dengan pola facade. Iframe baru dibuat setelah tombol putar
  ditekan, memakai `youtube-nocookie.com`.
- Animasi reveal hanya aktif bila JavaScript hidup. Tanpa JS isi halaman tetap
  terlihat penuh.
- Status "Jadwal terakhir" pada kelas KBI dihitung saat build dari `endDate`.
