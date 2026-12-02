// Episode podcast otomatis (README bagian "Episode otomatis"). Dijalankan workflow
// .github/workflows/episode-youtube.yml sekali sehari pukul 21.10 WIB.
//
//   node otomasi/episode.mjs                  perbarui data/episodes.json
//   node otomasi/episode.mjs --kering         tidak menulis apa pun, hanya laporan
//   node otomasi/episode.mjs --kering --bandingkan
//        ditambah: cocokkan tab Videos dan isian AI dengan 52 episode yang dimasukkan tangan
//        (16 Sep-1 Des 2026). Memanggil AI sekali per episode itu.
//   --keluaran <folder>                       simpan laporan.md dan laporan.json
//
// Rahasia: YOUTUBE_API_KEY (wajib) dan OPENROUTER_API_KEY (hanya bila ada episode baru atau
// --bandingkan). Keduanya tidak pernah dicetak.
import { readFileSync, writeFileSync, mkdirSync, appendFileSync } from 'node:fs';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
import { channel } from '../data/episodes.mjs';
import { slugEpisode } from '../src/slug.mjs';
import { daftarTabVideos, detailVideo } from './lib/youtube-api.mjs';
import { buatPengisiAi } from './lib/episode-ai.mjs';
import {
  calonBaru, nilaiVideo, barisBaru, perbaruiLama, sisipkan, slugTerpakai, teksJsonEpisode,
  tanggalTerbaru, tanggalWib, detikIso, bersihkanJudul, gabungNama, DIKECUALIKAN, DURASI_MIN_DETIK,
  MUNDUR_HARI, barisBicara,
} from './lib/episode.mjs';
import { log, sejajar, wib } from './lib/alat.mjs';

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..');
const BERKAS = join(ROOT, 'data', 'episodes.json');
const argv = process.argv.slice(2);
const ada = (f) => argv.includes(f);
const nilai = (f) => { const i = argv.indexOf(f); return i >= 0 ? argv[i + 1] || '' : ''; };
const KERING = ada('--kering') || process.env.KERING === '1';
const BANDINGKAN = ada('--bandingkan') || process.env.BANDINGKAN === '1';
const KELUARAN = nilai('--keluaran');
// 52 episode yang dimasukkan tangan 2 Des 2026: pembanding uji kering pertama.
const BANDING = { dari: '2026-09-15', sampai: '2026-12-01' };

const menit = (detik) => `${Math.round(detik / 60)} menit`;
const sel = (s) => String(s ?? '').replace(/\|/g, '/').replace(/\s+/g, ' ').trim();

async function utama() {
  if (BANDINGKAN && !KERING) throw new Error('--bandingkan hanya boleh bersama --kering');
  const kunciYt = process.env.YOUTUBE_API_KEY || '';
  if (!kunciYt) throw new Error('YOUTUBE_API_KEY belum diisi (secret repo).');
  const kunciAi = process.env.OPENROUTER_API_KEY || '';

  const lama = JSON.parse(readFileSync(BERKAS, 'utf8')).episodes;
  const terbaru = tanggalTerbaru(lama);

  // 1. Tab Videos (playlist UULF), terbaru dulu. Putaran biasa cukup sampai sehari lewat dari
  //    jendela calon (MUNDUR_HARI); mode bandingkan sampai awal rentang 52 episode.
  const sampai = BANDINGKAN
    ? `${BANDING.dari}T00:00:00+07:00`
    : new Date(Date.parse(`${terbaru}T00:00:00+07:00`) - (MUNDUR_HARI + 1) * 86400e3).toISOString();
  const daftar = await daftarTabVideos(channel.id, { kunci: kunciYt, sampai, maksHalaman: BANDINGKAN ? 10 : 3 });
  log(`Tab Videos: ${daftar.length} video dibaca (episode terbaru di data: ${terbaru})`);

  // 2. Calon episode baru dan detail semua video yang perlu.
  const { calon, dilewati } = calonBaru(lama, daftar);
  const dalamBanding = (v) => v.terbit && tanggalWib(v.terbit) >= BANDING.dari && tanggalWib(v.terbit) <= BANDING.sampai;
  const idBanding = BANDINGKAN ? daftar.filter(dalamBanding).map((v) => v.id) : [];
  const detail = await detailVideo([...lama.map((e) => e.id), ...calon.map((c) => c.id), ...idBanding], { kunci: kunciYt });
  log(`Detail: ${detail.size} video dari API`);

  // 3. Tayangan semua episode (dan judul episode otomatis).
  const pl = perbaruiLama(lama, detail);

  // 4. Episode baru: syarat, alamat unik, lalu kanal dan narasumber dari AI.
  const ai = kunciAi ? buatPengisiAi(kunciAi) : null;
  const tidakMasuk = [...dilewati];
  const tertunda = [];
  const baru = [];
  for (const c of calon) {
    const v = detail.get(c.id);
    const n = nilaiVideo(v);
    if (!n.lolos) { tidakMasuk.push({ id: c.id, judul: v?.snippet?.title || '', alasan: n.alasan }); continue; }
    const judul = bersihkanJudul(v.snippet.title);
    const slug = slugEpisode(judul);
    if (slugTerpakai([...pl.episodes, ...baru.map((b) => b.baris)], slug)) {
      tertunda.push({ id: c.id, judul, alasan: `alamat /podcast/${slug} sudah dipakai episode lain; perlu ditangani tangan` });
      continue;
    }
    if (!ai) { tertunda.push({ id: c.id, judul, alasan: 'OPENROUTER_API_KEY belum diisi' }); continue; }
    try {
      const isi = await ai.isi({ judul: v.snippet.title, deskripsi: v.snippet.description || '' });
      baru.push({ baris: barisBaru(v, isi), ditolakNama: isi.ditolak, model: isi.model, sumberNama: isi.sumberNama });
      log(`Baru: ${judul} | kanal ${isi.kanal} | ${gabungNama(isi.narasumber) || 'tanpa narasumber'}`);
    } catch (e) {
      tertunda.push({ id: c.id, judul, alasan: `${e.message}; dicoba lagi di putaran berikutnya` });
    }
  }
  const episodes = sisipkan(pl.episodes, baru.map((b) => b.baris));

  // 5. Uji kering: bandingkan dengan isian tangan.
  const banding = BANDINGKAN ? await bandingkan({ lama, daftar, detail, ai, dalamBanding }) : null;

  // 6. Tulis hanya kalau ada yang berubah.
  const berubah = baru.length > 0 || pl.tayanganBerubah > 0 || pl.judulBerubah.length > 0;
  if (!KERING && berubah) {
    writeFileSync(BERKAS, teksJsonEpisode({ diperbarui: new Date().toISOString(), episodes }));
    log(`Ditulis: data/episodes.json (${episodes.length} episode)`);
  } else {
    log(KERING ? 'Uji kering: tidak ada yang ditulis.' : 'Tidak ada perubahan.');
  }

  const laporan = { kering: KERING, daftarDibaca: daftar.length, jumlahEpisode: episodes.length, tayanganBerubah: pl.tayanganBerubah,
    baru: baru.map((b) => ({ ...b.baris, ditolakNama: b.ditolakNama, model: b.model, sumberNama: b.sumberNama })), tertunda, tidakMasuk,
    hilang: pl.hilang, judulBerubah: pl.judulBerubah, biayaAiUsd: ai?.biayaUsd || 0, banding };
  tulisLaporan(laporan);
  for (const id of pl.hilang) console.log(`::warning::Video ${id} tidak ditemukan di YouTube API (privat atau dihapus). Kebijakan YouTube API: data video yang dihapus harus diperbarui atau dihapus dalam 30 hari.`);
  for (const t of tertunda) console.log(`::warning::Episode ${t.id} ditunda: ${t.alasan}`);
}

// ------------------------------------------------------------------ pembanding uji kering

async function bandingkan({ lama, daftar, detail, ai, dalamBanding }) {
  const tangan = lama.filter((e) => e.date >= BANDING.dari && e.date <= BANDING.sampai);
  const api = daftar.filter(dalamBanding);
  const idApi = new Set(api.map((v) => v.id));
  const idTangan = new Set(tangan.map((e) => e.id));
  const kurang = tangan.filter((e) => !idApi.has(e.id)).map((e) => ({ id: e.id, judul: e.title, tanggal: e.date }));
  const lebih = api.filter((v) => !idTangan.has(v.id)).map((v) => {
    const d = detail.get(v.id);
    const n = nilaiVideo(d);
    const disaring = DIKECUALIKAN.get(v.id) || (n.lolos ? '' : n.alasan);
    return { id: v.id, judul: d?.snippet?.title || '', tanggal: tanggalWib(v.terbit), disaring };
  });
  const bedaTanggal = [];
  const bedaDurasi = [];
  for (const e of tangan) {
    const d = detail.get(e.id);
    if (!d) continue;
    const t = tanggalWib(d.snippet.publishedAt);
    if (t !== e.date) bedaTanggal.push({ id: e.id, tangan: e.date, api: t });
    const s = detikIso(d.contentDetails.duration);
    if (s !== e.seconds) bedaDurasi.push({ id: e.id, tangan: e.seconds, api: s });
  }
  let kanalSama = 0;
  const ringkasNama = { sama: 0, sebagian: 0, kosong: 0, beda: 0 };
  const sumberNama = { baris: 0, ai: 0 };
  const rincian = [];
  // Baris 🗣️ semua episode pembanding ikut disimpan (artifact 14 hari), supaya aturan nama bisa
  // diuji ulang di laptop tanpa memanggil AI lagi.
  const nama = [];
  if (ai) {
    const hasil = await sejajar(tangan, 3, async (e) => {
      const d = detail.get(e.id);
      if (!d) return { e, baris: '', galat: 'tidak ada di API' };
      const baris = barisBicara(d.snippet.description || '');
      try {
        return { e, baris, isi: await ai.isi({ judul: d.snippet.title, deskripsi: d.snippet.description || '' }) };
      } catch (err) {
        return { e, baris, galat: err.message };
      }
    });
    for (const { e, baris, isi, galat } of hasil) {
      nama.push({ id: e.id, baris, sumber: isi?.sumberNama || '', otomatis: isi ? gabungNama(isi.narasumber) : '', tangan: e.guest || '' });
      if (galat) { rincian.push({ id: e.id, judul: e.title, galat }); continue; }
      if (isi.kanal === e.kanal) kanalSama++;
      sumberNama[isi.sumberNama]++;
      const namaAi = gabungNama(isi.narasumber);
      const kecil = (s) => String(s || '').toLowerCase();
      let nilaiNama = 'beda';
      if (!isi.narasumber.length) nilaiNama = e.guest ? 'kosong' : 'sama';
      else if (kecil(namaAi) === kecil(e.guest)) nilaiNama = 'sama';
      else if (e.guest && isi.narasumber.every((n) => kecil(e.guest).includes(kecil(n)) || kecil(n).includes(kecil(e.guest)))) nilaiNama = 'sebagian';
      ringkasNama[nilaiNama]++;
      if (isi.kanal !== e.kanal || nilaiNama !== 'sama') {
        rincian.push({ id: e.id, judul: e.title, kanalTangan: e.kanal, kanalAi: isi.kanal, namaTangan: e.guest || '', namaAi, nilaiNama, sumberNama: isi.sumberNama, namaDibuang: isi.ditolak });
      }
    }
  }
  return { jumlahTangan: tangan.length, jumlahApi: api.length, kurang, lebih, bedaTanggal, bedaDurasi,
    aiDijalankan: Boolean(ai), kanalSama, ringkasNama, sumberNama, rincian, nama };
}

// ------------------------------------------------------------------ laporan

function tulisLaporan(l) {
  const w = wib(new Date());
  const md = [];
  md.push(`## Episode YouTube, ${w.tanggal} ${String(w.jam).padStart(2, '0')}.${String(w.menit).padStart(2, '0')} WIB${l.kering ? ' (uji kering)' : ''}`);
  md.push('', `- Tab Videos dibaca: ${l.daftarDibaca} video`);
  md.push(`- Tayangan berubah: ${l.tayanganBerubah} dari ${l.jumlahEpisode - l.baru.length} episode`);
  md.push(`- Episode baru: ${l.baru.length}`);
  if (l.biayaAiUsd) md.push(`- Biaya AI: US$${l.biayaAiUsd.toFixed(4)}`);
  if (l.baru.length) {
    md.push('', '| Tanggal | Judul | Durasi | Kanal | Narasumber | Program |', '|---|---|---|---|---|---|');
    for (const b of l.baru) md.push(`| ${b.date} | ${sel(b.title)} | ${menit(b.seconds)} | ${b.kanal} | ${sel(b.guest) || '-'} | ${b.program} |`);
    const dibuang = l.baru.filter((b) => b.ditolakNama?.length);
    if (dibuang.length) {
      md.push('', 'Nama dari AI yang dibuang:');
      for (const b of dibuang) md.push(`- ${b.id}: ${b.ditolakNama.map((x) => `${x.nama} (${x.alasan})`).join('; ')}`);
    }
  }
  if (l.tertunda.length) {
    md.push('', '### Ditunda');
    for (const t of l.tertunda) md.push(`- ${t.id} ${sel(t.judul)}: ${t.alasan}`);
  }
  if (l.tidakMasuk.length) {
    md.push('', `### Tidak dimasukkan (syarat: sudah tayang, minimal ${DURASI_MIN_DETIK / 60} menit, bukan pengecualian)`);
    for (const t of l.tidakMasuk) md.push(`- ${t.id} ${sel(t.judul)}: ${t.alasan}`);
  }
  if (l.hilang.length) {
    md.push('', '### Tidak ditemukan di YouTube API (privat atau dihapus)');
    md.push('Kebijakan YouTube API: data video yang sudah dihapus harus diperbarui atau dihapus dalam 30 hari.');
    for (const id of l.hilang) md.push(`- ${id}`);
  }
  if (l.judulBerubah.length) {
    md.push('', '### Judul episode otomatis yang berubah di YouTube (alamat tetap)');
    for (const j of l.judulBerubah) md.push(`- ${j.id}: "${sel(j.dari)}" menjadi "${sel(j.ke)}"`);
  }
  const b = l.banding;
  if (b) {
    md.push('', `### Pembanding: ${b.jumlahTangan} episode yang dimasukkan tangan (${BANDING.dari} s/d ${BANDING.sampai})`);
    md.push(`- Tab Videos lewat API di rentang itu: ${b.jumlahApi} video`);
    md.push(`- Ada di data tangan, tidak ada di API: ${b.kurang.length}${b.kurang.length ? '' : ' (cocok)'}`);
    for (const x of b.kurang) md.push(`  - ${x.id} ${x.tanggal} ${sel(x.judul)}`);
    md.push(`- Ada di API, tidak ada di data tangan: ${b.lebih.length}`);
    for (const x of b.lebih) md.push(`  - ${x.id} ${x.tanggal} ${sel(x.judul)}${x.disaring ? ` (disaring otomatis: ${x.disaring})` : ' (AKAN MASUK kalau aturannya begini)'}`);
    md.push(`- Tanggal beda (WIB dari API vs data tangan): ${b.bedaTanggal.length}`);
    for (const x of b.bedaTanggal) md.push(`  - ${x.id}: tangan ${x.tangan}, API ${x.api}`);
    md.push(`- Durasi beda: ${b.bedaDurasi.length}`);
    for (const x of b.bedaDurasi) md.push(`  - ${x.id}: tangan ${x.tangan} detik, API ${x.api} detik`);
    if (b.aiDijalankan) {
      md.push(`- Kanal AI sama dengan isian tangan: ${b.kanalSama} dari ${b.jumlahTangan}`);
      md.push(`- Narasumber otomatis: sama persis ${b.ringkasNama.sama}, sebagian ${b.ringkasNama.sebagian}, kosong ${b.ringkasNama.kosong}, beda ${b.ringkasNama.beda}`);
      md.push(`- Sumber nama: baris 🗣️ ${b.sumberNama.baris}, AI ${b.sumberNama.ai}`);
      if (b.rincian.length) {
        md.push('', '| Id | Judul | Kanal tangan | Kanal AI | Narasumber tangan | Narasumber otomatis | Nilai |', '|---|---|---|---|---|---|---|');
        for (const r of b.rincian) {
          md.push(r.galat
            ? `| ${r.id} | ${sel(r.judul)} | | | | | galat: ${sel(r.galat)} |`
            : `| ${r.id} | ${sel(r.judul)} | ${r.kanalTangan} | ${r.kanalAi} | ${sel(r.namaTangan)} | ${sel(r.namaAi)} | ${r.nilaiNama} |`);
        }
      }
    } else {
      md.push('- AI tidak dijalankan (OPENROUTER_API_KEY tidak ada).');
    }
  }
  const teks = `${md.join('\n')}\n`;
  console.log(`\n${teks}`);
  if (process.env.GITHUB_STEP_SUMMARY) appendFileSync(process.env.GITHUB_STEP_SUMMARY, teks);
  if (KELUARAN) {
    mkdirSync(KELUARAN, { recursive: true });
    writeFileSync(join(KELUARAN, 'laporan.md'), teks);
    writeFileSync(join(KELUARAN, 'laporan.json'), `${JSON.stringify(l, null, 1)}\n`);
  }
}

utama().catch((e) => {
  console.error(`GAGAL: ${e.message}`);
  console.log(`::error::${e.message}`);
  process.exit(1);
});
