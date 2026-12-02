// Uji otomasi episode YouTube: judul, durasi, saringan, narasumber, penggabungan, berkas JSON,
// klien API (tanpa jaringan), dan pemeriksa jawaban AI.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import {
  bersihkanJudul, detikIso, tanggalWib, programDariJudul, saringNarasumber, gabungNama,
  calonBaru, nilaiVideo, barisBaru, perbaruiLama, sisipkan, slugTerpakai, teksJsonEpisode,
  DIKECUALIKAN, DURASI_MIN_DETIK, MUNDUR_HARI, geserTanggal, barisBicara, namaDariBaris, rapikanNama,
} from '../lib/episode.mjs';
import { daftarTabVideos, detailVideo, playlistTabVideos } from '../lib/youtube-api.mjs';
import { periksaJawaban, buatPengisiAi } from '../lib/episode-ai.mjs';
import { slugEpisode } from '../../src/slug.mjs';
import { kanal as KANAL } from '../../src/ui.mjs';
import { programs } from '../../data/site.mjs';
import { episodes } from '../../data/episodes.mjs';

test('judul: hanya emoji yang dibuang', () => {
  assert.equal(
    bersihkanJudul('Mau Otot Gede Malah Kena Penyakit⁉️ Bongkar Rahasia Bangun Massa Otot Alami Tanpa Steroid‼️'),
    'Mau Otot Gede Malah Kena Penyakit? Bongkar Rahasia Bangun Massa Otot Alami Tanpa Steroid!',
  );
  assert.equal(bersihkanJudul('🔥 Cuan Besar 💰💰 dari Konten?!'), 'Cuan Besar dari Konten?!');
  assert.equal(bersihkanJudul('Uang💰Banyak'), 'Uang Banyak');
  assert.equal(bersihkanJudul('Kaya💰? Tanpa Utang'), 'Kaya? Tanpa Utang');
  assert.equal(bersihkanJudul('👨‍👩‍👧 Keluarga 🇮🇩 Indonesia 👍🏽'), 'Keluarga Indonesia');
  assert.equal(bersihkanJudul('Top 1️⃣0️⃣ Ide Usaha'), 'Top 10 Ide Usaha');
  assert.equal(bersihkanJudul('Merek Kopi™ Lokal ©2026 ®'), 'Merek Kopi™ Lokal ©2026 ®');
  // Kata tidak baku, huruf besar, tanda baca asli, dan "&" tidak disentuh.
  const asli = 'GAK Perlu Modal Gede, Kalo Mau Cuan & Sukses "Kata Dia" !';
  assert.equal(bersihkanJudul(asli), asli);
  assert.equal(bersihkanJudul('🔥🔥'), '');
});

test('durasi ISO 8601 dan tanggal WIB', () => {
  assert.equal(detikIso('PT1H15M8S'), 4508);
  assert.equal(detikIso('PT59M'), 3540);
  assert.equal(detikIso('PT45S'), 45);
  assert.equal(detikIso('P1DT2H'), 93600);
  assert.equal(detikIso('P0D'), 0);
  assert.ok(Number.isNaN(detikIso('')));
  assert.ok(Number.isNaN(detikIso('1:15:08')));
  assert.equal(tanggalWib('2026-12-01T13:00:05Z'), '2026-12-01');
  assert.equal(tanggalWib('2026-12-01T18:30:00Z'), '2026-12-02'); // 01.30 WIB keesokan hari
});

test('program dari judul, bawaan Kasisolusi Podcast', () => {
  assert.equal(programDariJudul('Talkjil: Obrolan Santai'), 'talkjil');
  assert.equal(programDariJudul('KASIMONOLOG - Satu Ide'), 'kasimonolog');
  assert.equal(programDariJudul('#CoachKasisolusi Arus Kas'), 'coach-kasisolusi');
  assert.equal(programDariJudul('Gaji Besar tetapi Tidak Kaya?'), 'kasisolusi-podcast');
  const slugProgram = new Set(programs.map((p) => p.slug));
  for (const j of ['Talkjil', 'Kasimonolog', 'Coach Kasisolusi', 'lain']) assert.ok(slugProgram.has(programDariJudul(j)));
});

test('narasumber: hanya nama yang tertulis di sumber, ejaan sumber', () => {
  const sumber = 'Ngobrol bareng dr. Gifara Ramadhan dan Prof. MUCHTARIDI, S.Si.\nHost: Deryansha Azhary';
  const { lolos, ditolak } = saringNarasumber(['dr. Gifara Ramadhan,', 'prof. muchtaridi, s.si.', 'Budi Karya', 'Deryansha Azhary', 'dr. gifara ramadhan', ''], sumber);
  assert.deepEqual(lolos, ['dr. Gifara Ramadhan', 'Prof. MUCHTARIDI, S.Si.']);
  assert.deepEqual(ditolak.map((x) => x.alasan), ['tidak tertulis di judul atau deskripsi', 'pemandu acara']);
  assert.deepEqual(saringNarasumber('bukan daftar', sumber), { lolos: [], ditolak: [] });
  assert.equal(saringNarasumber(['x'.repeat(81)], 'x'.repeat(100)).ditolak[0].alasan, 'terlalu panjang');
  // Spasi ganda di sumber tidak menggagalkan pencocokan.
  assert.deepEqual(saringNarasumber(['Salim Dower'], 'bersama  Salim   Dower').lolos, ['Salim Dower']);
});

test('baris 🗣️: baris pertama yang berisi, dengan atau tanpa titik dua', () => {
  assert.equal(barisBicara('🗣️: Alvain Iman\n\nIsi lain'), 'Alvain Iman');
  assert.equal(barisBicara('Pembuka\r\n🗣️ Iwan, Founder Konsep Karnus\r\nIsi'), 'Iwan, Founder Konsep Karnus');
  assert.equal(barisBicara('🗣:  Reinat Fuad  &  Coach Rene'), 'Reinat Fuad & Coach Rene'); // tanpa FE0F
  assert.equal(barisBicara('🗣️:\n🗣️: Budi Santoso'), 'Budi Santoso');
  assert.equal(barisBicara('Bersama 🗣️: bukan di awal baris'), '');
  assert.equal(barisBicara('tanpa baris'), '');
  assert.equal(barisBicara(undefined), '');
});

test('nama dari baris 🗣️: gaya data tangan', () => {
  // Baris asli dari deskripsi YouTube Kasisolusi, Sep-Des 2026.
  const kasus = [
    ['Reinat Fuad & Coach Rene', ['Reinat Fuad', 'Coach Rene']],
    ['Mamat Alkatiri, Anggi Arfiansyah, drg. Rahmat Hidayat, MMRS, Sp.Pros.', ['Mamat Alkatiri', 'Anggi Arfiansyah', 'drg. Rahmat Hidayat']],
    ['Athalla Naufal, dr. Razak Husin, Sp.An, Subsp.M.N.(K) & dr. Jaka Fatria Yudhistira, Sp.OT, Subsp.P.L.(K) AIFO-K', ['Athalla Naufal', 'dr. Razak Husin', 'dr. Jaka Fatria Yudhistira']],
    ['Iwan, Founder Konsep Karnus & Prof.apt. Muchtaridi, PhD. Beliau merupakan:', ['Iwan (Konsep Karnus)', 'Prof. Muchtaridi']],
    ['Iwan, Founder Konsep Karnus & dr. Edy Subagiyo MR', ['Iwan (Konsep Karnus)', 'dr. Edy Subagiyo']],
    ['Bpk Damianus Renjaan - Kuasa hukum & Dr. Asep Iwan Iriawan, S.H., M.H. - Ahli hukum pidana dan hukum islam.', ['Damianus Renjaan', 'Asep Iwan Iriawan']],
    ['dr. Jefry Albari Tribowo, Sp.And, FECSM', ['dr. Jefry Albari Tribowo']],
    ['Dr. Faizal Hafied S.H., M.H.', ['Faizal Hafied']],
    ['dr. Isa Multazam Noor, Sp.KJ, Subsp.AR(K), M.Sc.', ['dr. Isa Multazam Noor']],
    ['Iwan Benny Purwowidodo, STP', ['Iwan Benny Purwowidodo']],
    ['Bapak Novriansyah & Bapak Fitrah Bukhari', ['Novriansyah', 'Fitrah Bukhari']],
    ['Rendra (Dosen Affiliate) dan Agus Yulianto', ['Rendra', 'Agus Yulianto']],
    // Kurniawanto tidak terbaca: jabatannya menyambung tanpa pemisah, jadi terlalu panjang untuk nama.
    ['Putra Candra Buana sebagai Direktur Utama & Kurniawanto Business Development Manager dari Titik Terang Kreatif', ['Putra Candra Buana']],
  ];
  for (const [baris, harapan] of kasus) assert.deepEqual(namaDariBaris(baris), harapan, baris);
  // Pemandu acara dibuang, nama kembar dihapus, peran setelah koma bukan nama.
  assert.deepEqual(namaDariBaris('Deryansha & Budi Santoso'), ['Budi Santoso']);
  assert.deepEqual(namaDariBaris('Budi Santoso & budi santoso'), ['Budi Santoso']);
  assert.deepEqual(namaDariBaris('Sari Dewi, Psikolog Klinis'), ['Sari Dewi']);
  // "dan" hanya pemisah kalau huruf kecil dan di luar keterangan peran.
  assert.deepEqual(namaDariBaris('Dan Satriana dan Budi Santoso'), ['Dan Satriana', 'Budi Santoso']);
  assert.deepEqual(namaDariBaris('Iwan, Founder Konsep Karnus dan dr. Edy Subagiyo'), ['Iwan (Konsep Karnus)', 'dr. Edy Subagiyo']);
  assert.deepEqual(namaDariBaris('Rina Sebagai Pemandu'), ['Rina']);
  assert.deepEqual(namaDariBaris(''), []);
});

test('rapikan nama: sapaan, gelar doktor, gelar di belakang, kurung', () => {
  assert.equal(rapikanNama('Prof.apt. Muchtaridi, PhD.'), 'Prof. Muchtaridi');
  assert.equal(rapikanNama('Prof. Dr. Ir. Budi Santoso, M.Sc.'), 'Prof. Budi Santoso');
  assert.equal(rapikanNama('Bapak Dr. Novriansyah (Ketua)'), 'Novriansyah');
  assert.equal(rapikanNama('Alvain Iman.'), 'Alvain Iman');
  // Inisial, gelar dokter, dan sapaan yang bukan gelar tidak disentuh.
  assert.equal(rapikanNama('A. Fuadi'), 'A. Fuadi');
  assert.equal(rapikanNama('dr. Tirta'), 'dr. Tirta');
  assert.equal(rapikanNama('Coach Rene'), 'Coach Rene');
  assert.equal(rapikanNama('Dr.'), '');
});

test('gabung nama mengikuti pola field guest', () => {
  assert.equal(gabungNama([]), '');
  assert.equal(gabungNama(['A']), 'A');
  assert.equal(gabungNama(['A', 'B']), 'A & B');
  assert.equal(gabungNama(['A', 'B', 'C']), 'A, B & C');
});

const ep = (id, date, extra = {}) => ({ id, title: `Judul ${id}`, date, seconds: 3600, views: 10, kanal: 'bisnis', program: 'kasisolusi-podcast', ...extra });
const video = (id, { judul = `Video ${id}`, terbit = '2026-12-02T13:00:00Z', durasi = 'PT1H', tayangan = '500', siaran = 'none', deskripsi = '' } = {}) => ({
  id, snippet: { title: judul, publishedAt: terbit, liveBroadcastContent: siaran, description: deskripsi },
  contentDetails: { duration: durasi }, statistics: { viewCount: tayangan },
});

test('geser tanggal kalender', () => {
  assert.equal(geserTanggal('2026-12-01', -MUNDUR_HARI), '2026-11-24');
  assert.equal(geserTanggal('2026-03-01', -1), '2026-02-28');
  assert.equal(geserTanggal('2026-12-31', 1), '2027-01-01');
  assert.equal(geserTanggal('', -7), '');
});

test('calon baru: belum ada, paling lama 7 hari sebelum episode terbaru, bukan pengecualian', () => {
  assert.equal(MUNDUR_HARI, 7);
  const lama = [ep('a', '2026-12-01'), ep('b', '2026-11-30')];
  const daftar = [
    { id: 'baru1', terbit: '2026-12-02T13:00:00Z' },
    { id: 'a', terbit: '2026-12-01T13:00:00Z' },
    { id: 'samaHari', terbit: '2026-12-01T15:00:00Z' },
    // Ditunda di putaran lalu (AI gagal) padahal episode yang lebih baru sudah masuk: tetap calon.
    { id: 'tertunda', terbit: '2026-11-28T13:00:00Z' },
    // Batas jendela: 24 Nov pukul 00.30 WIB masih masuk, 23 Nov pukul 23.30 WIB tidak.
    { id: 'batasPas', terbit: '2026-11-23T17:30:00Z' },
    { id: 'luarBatas', terbit: '2026-11-23T16:30:00Z' },
    { id: 'tmbDV7EAZ64', terbit: '2026-12-02T01:00:00Z' },
    { id: 'tua', terbit: '2026-11-20T13:00:00Z' },
    { id: 'tanpaWaktu', terbit: '' },
    { id: 'baru1', terbit: '2026-12-02T13:00:00Z' },
  ];
  const { calon, dilewati } = calonBaru(lama, daftar);
  assert.deepEqual(calon.map((c) => c.id), ['baru1', 'samaHari', 'tertunda', 'batasPas']);
  assert.deepEqual(dilewati, [{ id: 'tmbDV7EAZ64', alasan: DIKECUALIKAN.get('tmbDV7EAZ64') }]);
  // Daftar episode masih kosong: semua video bertanggal jadi calon.
  assert.deepEqual(calonBaru([], [{ id: 'x', terbit: '2020-01-01T00:00:00Z' }]).calon.map((c) => c.id), ['x']);
});

test('syarat video: sudah tayang, minimal 20 menit, judul tidak kosong', () => {
  assert.equal(nilaiVideo(undefined).lolos, false);
  assert.match(nilaiVideo(video('x', { siaran: 'upcoming' })).alasan, /belum tayang/);
  assert.match(nilaiVideo(video('x', { durasi: 'PT12M30S' })).alasan, /13 menit, di bawah 20 menit/);
  assert.equal(nilaiVideo(video('x', { durasi: `PT${DURASI_MIN_DETIK}S` })).lolos, true);
  assert.match(nilaiVideo(video('x', { judul: '🔥🔥' })).alasan, /judul kosong/);
  assert.deepEqual(nilaiVideo(video('x')), { lolos: true, detik: 3600 });
});

test('baris baru: judul bersih, tanggal WIB, slug tersimpan, guest hanya kalau ada', () => {
  const v = video('baru1', { judul: 'Cuan dari Konten⁉️ Talkjil 🔥', terbit: '2026-12-02T18:00:00Z', durasi: 'PT1H2M3S', tayangan: '1234' });
  const b = barisBaru(v, { kanal: 'kreatif', narasumber: ['Leonico', 'Bintangkuri'] });
  assert.deepEqual(b, {
    id: 'baru1', title: 'Cuan dari Konten? Talkjil', date: '2026-12-03', seconds: 3723, views: 1234,
    kanal: 'kreatif', guest: 'Leonico & Bintangkuri', program: 'talkjil', slug: 'cuan-dari-konten-talkjil', otomatis: true,
  });
  assert.equal('guest' in barisBaru(v, { kanal: 'bisnis', narasumber: [] }), false);
  assert.throws(() => barisBaru(v, { kanal: 'olahraga', narasumber: [] }), /kanal tidak dikenal/);
});

test('perbarui lama: tayangan semua episode, judul hanya episode otomatis, slug tetap', () => {
  const lama = [
    ep('lama', '2026-11-01', { title: 'Judul Rapi', views: 5 }),
    ep('oto', '2026-12-02', { title: 'Judul Awal', slug: 'judul-awal', otomatis: true, views: 7 }),
    ep('hilang', '2026-10-01'),
  ];
  const detail = new Map([
    ['lama', video('lama', { judul: 'Judul Gak Rapi 🔥', tayangan: '9' })],
    ['oto', video('oto', { judul: 'Judul Baru di YouTube 🔥', tayangan: '7' })],
  ]);
  const r = perbaruiLama(lama, detail);
  assert.deepEqual(r.episodes.map((e) => [e.id, e.title, e.views, e.slug]), [
    ['lama', 'Judul Rapi', 9, undefined],
    ['oto', 'Judul Baru di YouTube', 7, 'judul-awal'],
    ['hilang', 'Judul hilang', 10, undefined],
  ]);
  assert.equal(r.tayanganBerubah, 1);
  assert.deepEqual(r.hilang, ['hilang']);
  assert.deepEqual(r.judulBerubah, [{ id: 'oto', dari: 'Judul Awal', ke: 'Judul Baru di YouTube' }]);
  // Tayangan yang tidak dikirim API (disembunyikan pemilik) tidak menjadi 0.
  const tanpa = video('lama');
  delete tanpa.statistics.viewCount;
  assert.equal(perbaruiLama([ep('lama', '2026-11-01')], new Map([['lama', tanpa]])).episodes[0].views, 10);
});

test('sisipkan urut tanggal, episode baru di depan pada tanggal yang sama; slug terpakai terdeteksi', () => {
  const lama = [ep('a', '2026-12-01'), ep('b', '2026-11-30')];
  const hasil = sisipkan(lama, [ep('c', '2026-12-02'), ep('d', '2026-12-01')]);
  assert.deepEqual(hasil.map((e) => e.id), ['c', 'd', 'a', 'b']);
  assert.equal(slugTerpakai(lama, 'judul-a'), true);
  assert.equal(slugTerpakai([ep('x', '2026-12-01', { slug: 'alamat-tetap' })], 'alamat-tetap'), true);
  assert.equal(slugTerpakai(lama, 'judul-z'), false);
});

test('berkas JSON: satu episode per baris, urutan field tetap, bolak-balik sama', () => {
  const daftar = [{ program: 'kasisolusi-podcast', views: 3, id: 'z', title: 'Judul "kutip"', date: '2026-12-02', seconds: 3600, kanal: 'bisnis', otomatis: true, slug: 'judul-kutip' }];
  const teks = teksJsonEpisode({ diperbarui: '2026-12-02T14:10:00.000Z', episodes: daftar });
  assert.equal(teks, '{\n  "diperbarui": "2026-12-02T14:10:00.000Z",\n  "episodes": [\n    {"id":"z","title":"Judul \\"kutip\\"","date":"2026-12-02","seconds":3600,"views":3,"kanal":"bisnis","program":"kasisolusi-podcast","slug":"judul-kutip","otomatis":true}\n  ]\n}\n');
  assert.deepEqual(JSON.parse(teks).episodes, daftar);
});

test('data/episodes.json sah: kanal, program, slug unik, ditulis dengan format pembuatnya', () => {
  // Salinan kerja Windows (core.autocrlf) bisa ber-CRLF; isi di repo selalu LF.
  const teks = readFileSync(new URL('../../data/episodes.json', import.meta.url), 'utf8').replace(/\r\n/g, '\n');
  const berkas = JSON.parse(teks);
  assert.equal(teks, teksJsonEpisode(berkas));
  assert.ok(episodes.length >= 121);
  const slugProgram = new Set(programs.map((p) => p.slug));
  const slug = new Set();
  for (const e of episodes) {
    assert.match(e.id, /^[A-Za-z0-9_-]{11}$/);
    assert.ok(KANAL[e.kanal], `kanal ${e.id}`);
    assert.ok(slugProgram.has(e.program), `program ${e.id}`);
    assert.match(e.date, /^\d{4}-\d{2}-\d{2}$/);
    const s = e.slug || slugEpisode(e.title);
    assert.ok(!slug.has(s), `slug kembar ${s}`);
    slug.add(s);
  }
});

test('slug episode tidak berubah dari fungsi lama build.mjs', () => {
  const lamaBuild = (s) => s.toLowerCase().replace(/["'’“”]/g, '').replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '').slice(0, 72).replace(/-+$/g, '');
  for (const e of episodes) assert.equal(slugEpisode(e.title), lamaBuild(e.title));
  assert.equal(slugEpisode('Gaji "Besar" tetapi Kita Tidak Pernah Merasa Kaya?'), 'gaji-besar-tetapi-kita-tidak-pernah-merasa-kaya');
});

// ------------------------------------------------------------------ klien API tanpa jaringan

function fetchTiruan(jawaban) {
  const panggilan = [];
  const f = async (url, opsi) => {
    panggilan.push({ url, opsi });
    const j = jawaban(new URL(url), panggilan.length);
    return { ok: !j.error, status: j.error ? j.error.code : 200, json: async () => j };
  };
  f.panggilan = panggilan;
  return f;
}

test('API: kunci lewat header, tidak di URL; playlist UULF; berhenti di batas waktu', async () => {
  assert.equal(playlistTabVideos('UC5rEjJFYx03lhODA9uH9zew'), 'UULF5rEjJFYx03lhODA9uH9zew');
  const f = fetchTiruan((u, n) => (n === 1
    ? { items: [{ contentDetails: { videoId: 'v1', videoPublishedAt: '2026-12-02T13:00:00Z' } }], nextPageToken: 'h2' }
    : { items: [{ contentDetails: { videoId: 'v2', videoPublishedAt: '2026-11-01T13:00:00Z' } }], nextPageToken: 'h3' }));
  const hasil = await daftarTabVideos('UC5rEjJFYx03lhODA9uH9zew', { kunci: 'KUNCI-RAHASIA', sampai: '2026-11-20T00:00:00Z', fetchFn: f });
  assert.deepEqual(hasil.map((x) => x.id), ['v1', 'v2']);
  assert.equal(f.panggilan.length, 2, 'halaman ketiga tidak diminta karena halaman kedua sudah lewat batas');
  for (const p of f.panggilan) {
    assert.equal(p.url.includes('KUNCI-RAHASIA'), false);
    assert.equal(p.opsi.headers['X-Goog-Api-Key'], 'KUNCI-RAHASIA');
    assert.equal(new URL(p.url).searchParams.get('playlistId'), 'UULF5rEjJFYx03lhODA9uH9zew');
  }
  assert.equal(new URL(f.panggilan[1].url).searchParams.get('pageToken'), 'h2');
});

test('API: videos.list per 50 id, galat tanpa kunci di pesan', async () => {
  const f = fetchTiruan((u) => ({ items: u.searchParams.get('id').split(',').map((id) => ({ id })) }));
  const ids = Array.from({ length: 121 }, (_, i) => `id${String(i).padStart(9, '0')}`);
  const hasil = await detailVideo([...ids, ids[0]], { kunci: 'K', fetchFn: f });
  assert.equal(hasil.size, 121);
  assert.equal(f.panggilan.length, 3);
  const gagal = fetchTiruan(() => ({ error: { code: 403, message: 'The request cannot be completed because you have exceeded your quota.', errors: [{ reason: 'quotaExceeded' }] } }));
  await assert.rejects(detailVideo(['a'], { kunci: 'KUNCI-RAHASIA', fetchFn: gagal }), (e) => /403 quotaExceeded/.test(e.message) && !e.message.includes('KUNCI-RAHASIA'));
  await assert.rejects(detailVideo(['a'], { kunci: '', fetchFn: f }), /YOUTUBE_API_KEY belum diisi/);
});

// ------------------------------------------------------------------ AI

test('jawaban AI: kanal wajib sah, nama wajib tertulis', () => {
  const sumber = { judul: 'Tidur 2 Jam demi Cuan?', deskripsi: 'Bersama dr. Jefry Albari Tribowo.' };
  assert.deepEqual(periksaJawaban({ kanal: 'GayaHidup', narasumber: ['dr. Jefry Albari Tribowo', 'dr. Tirta'] }, sumber), {
    kanal: 'gayahidup', narasumber: ['dr. Jefry Albari Tribowo'], ditolak: [{ nama: 'dr. Tirta', alasan: 'tidak tertulis di judul atau deskripsi' }], sumberNama: 'ai',
  });
  assert.match(periksaJawaban({ kanal: 'kesehatan', narasumber: [] }, sumber).galat, /kanal tidak dikenal/);
  assert.match(periksaJawaban(null, sumber).galat, /kanal tidak dikenal/);
});

test('jawaban AI: nama dari baris 🗣️ menang; nama AI cadangan ikut dirapikan', () => {
  const dgnBaris = { judul: 'Utang Negara', deskripsi: '🗣️: Bapak Novriansyah & Bapak Fitrah Bukhari\n\nTonton sampai habis.' };
  assert.deepEqual(periksaJawaban({ kanal: 'ekonomi', narasumber: ['Bapak Novriansyah', 'Budi Karya'] }, dgnBaris), {
    kanal: 'ekonomi', narasumber: ['Novriansyah', 'Fitrah Bukhari'], ditolak: [], sumberNama: 'baris',
  });
  // Baris 🗣️ tanpa nama yang sah: kembali ke nama dari AI.
  const barisKosong = { judul: 'Ngobrol bareng Salim Dower', deskripsi: '🗣️: (menyusul)' };
  assert.deepEqual(periksaJawaban({ kanal: 'bisnis', narasumber: ['Salim Dower'] }, barisKosong).narasumber, ['Salim Dower']);
  const tanpaBaris = { judul: 'Hukum Waris', deskripsi: 'Bersama Dr. Faizal Hafied S.H., M.H. dan Bapak Novriansyah.' };
  assert.deepEqual(periksaJawaban({ kanal: 'keuangan', narasumber: ['Dr. Faizal Hafied S.H., M.H.', 'Bapak Novriansyah', 'Novriansyah'] }, tanpaBaris), {
    kanal: 'keuangan', narasumber: ['Faizal Hafied', 'Novriansyah'], ditolak: [], sumberNama: 'ai',
  });
});

test('pengisi AI: coba ulang sekali kalau jawaban tidak sah, lalu menyerah', async () => {
  const jawab = (isi, biaya = 0.0001) => ({ ok: true, status: 200, json: async () => ({ model: 'm', choices: [{ finish_reason: 'stop', message: { content: isi } }], usage: { cost: biaya } }) });
  let n = 0;
  const f1 = async () => (++n === 1 ? jawab('{"kanal":"olahraga","narasumber":[]}') : jawab('{"kanal":"bisnis","narasumber":["Taufiq Yusuf"]}'));
  const ai = buatPengisiAi('k', { fetchFn: f1 });
  const hasil = await ai.isi({ judul: 'Pak RT', deskripsi: 'Taufiq Yusuf bercerita.' });
  assert.equal(hasil.kanal, 'bisnis');
  assert.deepEqual(hasil.narasumber, ['Taufiq Yusuf']);
  assert.ok(Math.abs(ai.biayaUsd - 0.0002) < 1e-12);
  const f2 = async () => jawab('bukan json');
  await assert.rejects(buatPengisiAi('k', { fetchFn: f2 }).isi({ judul: 'x', deskripsi: '' }), /AI gagal mengisi kanal/);
});

test('pengisi AI: batas token 8000, percobaan kedua mendahulukan model berikutnya', async () => {
  const badan = [];
  const f = async (_url, opsi) => {
    badan.push(JSON.parse(opsi.body));
    const choices = badan.length === 1
      ? [{ finish_reason: 'length', message: { content: '' } }]
      : [{ finish_reason: 'stop', message: { content: '{"kanal":"bisnis","narasumber":["Reinat"]}' } }];
    return { ok: true, status: 200, json: async () => ({ model: 'm', choices, usage: { cost: 0 } }) };
  };
  const hasil = await buatPengisiAi('k', { fetchFn: f }).isi({ judul: 'People Pleaser', deskripsi: '🗣️: Reinat Fuad & Coach Rene' });
  assert.equal(badan.length, 2);
  assert.ok(badan.every((b) => b.max_tokens === 8000));
  assert.deepEqual(badan[1].models, [...badan[0].models.slice(1), badan[0].models[0]]);
  assert.notEqual(badan[1].models[0], badan[0].models[0]);
  assert.equal(hasil.kanal, 'bisnis');
  assert.deepEqual(hasil.narasumber, ['Reinat Fuad', 'Coach Rene']);
  assert.equal(hasil.sumberNama, 'baris');
});
