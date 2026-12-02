// Episode podcast otomatis dari YouTube Data API v3 (README, bagian "Episode otomatis").
// Isi berkas ini fungsi murni tanpa jaringan supaya bisa diuji: membersihkan judul, menyaring
// video, menyaring nama narasumber, menggabungkan data, dan menulis data/episodes.json.
//
// Keputusan pemilik (2 Des 2026):
// - judul = judul asli YouTube, HANYA emoji dibuang;
// - kanal diisi AI; narasumber dari baris "🗣️" di deskripsi (diubah setelah uji banding pertama:
//   AI melewatkan nama dan menyalin gelar). AI hanya cadangan kalau baris itu tidak ada, dan
//   namanya wajib tertulis di judul atau deskripsi;
// - dicek sekali sehari pukul 21.10 WIB;
// - video di bawah 20 menit tidak dimasukkan (episode terpendek dari 121 episode: 32 menit,
//   profil merek Mykonos 12 menit).
import { slugEpisode } from '../../src/slug.mjs';
import { kanal as KANAL } from '../../src/ui.mjs';
import { wib } from './alat.mjs';

export const DURASI_MIN_DETIK = 20 * 60;

// Video panjang di tab Videos yang bukan episode podcast. Tambahkan id di sini untuk
// mengeluarkannya; episode yang sudah tayang juga harus dihapus dari data/episodes.json.
export const DIKECUALIKAN = new Map([
  ['tmbDV7EAZ64', 'profil merek Mykonos (12 menit), bukan episode podcast'],
]);

// Pendiri Kasisolusi memandu acara; namanya bukan narasumber.
const BUKAN_NARASUMBER = [/\bderyansha\b/i];

// ------------------------------------------------------------------ judul

// Emoji yang berfungsi sebagai tanda baca diganti tanda baca biasa, supaya kalimatnya tidak
// menempel ("Penyakit⁉️ Bongkar" menjadi "Penyakit? Bongkar", bukan "Penyakit Bongkar").
const TANDA_BACA_EMOJI = { '⁉': '?', '‼': '!', '❗': '!', '❕': '!', '❓': '?', '❔': '?' };
// © ® ™ termasuk Extended_Pictographic di Unicode, tetapi bukan emoji di judul: dipertahankan.
const BUKAN_EMOJI = new Set(['©', '®', '™']);
const DEKORASI = /[︎️⃣‍\u{1F3FB}-\u{1F3FF}]/gu;
const URUTAN_EMOJI = /(?:\p{Extended_Pictographic}|[\u{1F1E6}-\u{1F1FF}])(?:[︎️⃣\u{1F3FB}-\u{1F3FF}]|‍(?:\p{Extended_Pictographic}|[\u{1F1E6}-\u{1F1FF}]))*/gu;
const HURUF = /[\p{L}\p{N}]/u;

/** Judul YouTube apa adanya, hanya emoji yang dibuang. Spasi tidak dikoreksi selain yang ditinggalkan emoji. */
export function bersihkanJudul(judul) {
  let s = String(judul ?? '').replace(/[⁉‼❗❕❓❔]️?/gu, (m) => TANDA_BACA_EMOJI[m[0]]);
  s = s.replace(URUTAN_EMOJI, (m) => {
    const inti = m.replace(DEKORASI, '');
    return BUKAN_EMOJI.has(inti) ? inti : '\u0000';
  });
  s = s.replace(DEKORASI, '');
  // Emoji di antara dua kata menjadi spasi; di samping spasi, tanda baca, atau ujung: hilang.
  s = s.replace(/\u0000+/g, (m, i, asal) => {
    const kiri = asal[i - 1];
    const kanan = asal[i + m.length];
    return kiri && kanan && HURUF.test(kiri) && HURUF.test(kanan) ? ' ' : '';
  });
  return s.replace(/\s+/g, ' ').trim();
}

// ------------------------------------------------------------------ waktu dan durasi

/** Durasi ISO 8601 dari YouTube (PT1H15M8S, P1DT2H) dalam detik; NaN kalau tidak terbaca. */
export function detikIso(d) {
  const m = /^P(?:(\d+)D)?(?:T(?:(\d+)H)?(?:(\d+)M)?(?:(\d+)S)?)?$/.exec(String(d || ''));
  if (!m || d === 'P' || d === 'PT') return Number.NaN;
  const [, hari, jam, menit, detik] = m.map((x) => Number(x) || 0);
  return hari * 86400 + jam * 3600 + menit * 60 + detik;
}

/** Tanggal tayang menurut WIB (YYYY-MM-DD) dari waktu ISO YouTube. */
export const tanggalWib = (iso) => wib(new Date(iso)).tanggal;

// ------------------------------------------------------------------ program dan narasumber

/** Program dari nama yang tertulis di judul; selain itu Kasisolusi Podcast (seperti 52 episode 16 Sep-1 Des). */
export function programDariJudul(judul) {
  const j = String(judul || '');
  if (/talkjil/i.test(j)) return 'talkjil';
  if (/kasimonolog/i.test(j)) return 'kasimonolog';
  if (/coach\s*kasisolusi/i.test(j)) return 'coach-kasisolusi';
  return 'kasisolusi-podcast';
}

const rapat = (s) => String(s ?? '').replace(/\s+/g, ' ').trim();

/**
 * Nama dari AI hanya dipakai kalau tertulis di judul atau deskripsi (tanpa membedakan huruf
 * besar-kecil). Ejaan yang dipakai adalah ejaan di sumber, bukan ejaan AI.
 * @returns {{lolos: string[], ditolak: {nama: string, alasan: string}[]}}
 */
export function saringNarasumber(daftar, teksSumber) {
  const sumber = rapat(teksSumber);
  const sumberKecil = sumber.toLowerCase();
  const lolos = [];
  const ditolak = [];
  for (const mentah of Array.isArray(daftar) ? daftar : []) {
    // Titik di ujung dipertahankan (gelar seperti "S.H."); koma dan titik dua sisa daftar dibuang.
    const nama = rapat(mentah).replace(/[\s,;:]+$/, '');
    if (!nama) continue;
    if (nama.length > 80) { ditolak.push({ nama, alasan: 'terlalu panjang' }); continue; }
    if (BUKAN_NARASUMBER.some((re) => re.test(nama))) { ditolak.push({ nama, alasan: 'pemandu acara' }); continue; }
    const i = sumberKecil.indexOf(nama.toLowerCase());
    if (i < 0) { ditolak.push({ nama, alasan: 'tidak tertulis di judul atau deskripsi' }); continue; }
    const asli = sumber.slice(i, i + nama.length);
    if (!lolos.some((x) => x.toLowerCase() === asli.toLowerCase())) lolos.push(asli);
  }
  return { lolos, ditolak };
}

/** "A", "A & B", "A, B & C" (pola field guest yang sudah ada). */
export function gabungNama(nama) {
  const n = nama.filter(Boolean);
  if (n.length <= 1) return n[0] || '';
  return `${n.slice(0, -1).join(', ')} & ${n[n.length - 1]}`;
}

// ------------------------------------------------------------------ nama dari baris 🗣️

// Deskripsi video Kasisolusi dibuka dengan baris "🗣️: nama tamu" (8 dari 8 video yang dicek
// 2 Des 2026; kadang tanpa titik dua). Baris itu sumber utama nama narasumber. Gaya penulisan
// mengikuti 52 episode yang dimasukkan tangan: tanpa sapaan (Bpk, Bapak, Ibu), tanpa gelar
// doktor "Dr." dan gelar di belakang nama; dr., drg., Prof., dan Coach tetap.
const BICARA = /^\s*\u{1F5E3}️?\s*:?\s*(.*)$/u;
// Gelar di belakang nama: S.H., M.Sc., Sp.KJ, Subsp.AR, PhD, MMRS, AIFO-K, MR.
const GELAR = /^(?:(?:\p{Lu}\.){2,}|\p{Lu}\p{Ll}?\.\p{Lu}\p{L}{0,3}\.?|(?:Sub)?[Ss]p\.\S+|Ph\.?D\.?|\p{Lu}{2,6}(?:-\p{Lu}{1,3})?\.?|(?:Lc|Ak|Jr)\.)$/u;
// "Dr." huruf besar = gelar doktor (dibuang); "dr." = dokter (tetap).
const SAPAAN = /^(?:(?:Bpk|BPK|Bapak|Pak|Ibu|Bu|Sdr|Sdri)\.?\s+|(?:Dr|Drs|Dra|Ir|apt)\.\s*)/u;
const PENDIRI = /^(?:Co-?founder|Founder|Pendiri|CEO|Owner)\s+(?:(?:of|dari)\s+)?(.+)$/iu;
const PERAN = /^(?:Ketua|Kepala|Direktur|Dosen|Pakar|Ahli|Kuasa|Psikolog|Psikiater|Praktisi|Konsultan|Pengacara|Advokat|Notaris|Menteri|Wakil|Manajer|Manager|Komisaris|Anggota|Staf|Penulis|Kreator|Influencer|Spesialis|Peneliti|Pengamat|Analis)\b/iu;
const PEMISAH_PERAN = /\s+[-–—|]\s+/u;
// "Putra Candra Buana sebagai Direktur Utama": jabatan sesudah "sebagai" dibuang.
const SEBAGAI = /\s+sebagai\s[\s\S]*$/iu;
// "Rendra dan Agus Yulianto". Huruf kecil saja: "Dan" bisa nama orang.
const DAN = /\s+dan\s+/u;
const tanpaKurung = (s) => String(s ?? '').replace(/\s*\([^)]*\)/g, '');
const semuaGelar = (s) => s.split(' ').every((t) => GELAR.test(t));

/** Isi baris "🗣️: ..." pertama di deskripsi, tanpa emoji dan titik dua; '' kalau tidak ada. */
export function barisBicara(deskripsi) {
  for (const b of String(deskripsi ?? '').split(/\r?\n/)) {
    const m = BICARA.exec(b);
    if (m && m[1].trim()) return rapat(m[1]);
  }
  return '';
}

/** Satu nama bergaya data tangan: sapaan, gelar doktor, keterangan dalam kurung, dan gelar di belakang nama dibuang. */
export function rapikanNama(nama) {
  let s = rapat(tanpaKurung(rapat(nama))).replace(/^Prof\.\s*(?:(?:Dr|Drs|Ir|apt)\.\s*)+/u, 'Prof. ');
  for (let sebelum = ''; sebelum !== s;) { sebelum = s; s = s.replace(SAPAAN, ''); }
  const t = s.split(' ').filter(Boolean);
  while (t.length > 1 && GELAR.test(t[t.length - 1].replace(/[,;:]+$/, ''))) t.pop();
  return t.join(' ').replace(/[\s,;:]+$/, '').replace(/(\p{L}{3,})\.$/u, '$1');
}

function namaSah(n) {
  const inti = n.replace(/^(?:(?:dr|drg|Prof)\.\s*|Coach\s+)+/u, '');
  return n.length <= 60 && /^(?:\p{Lu}|drg?\.)/u.test(n) && /\p{L}{2,}/u.test(inti) && !/https?:|www\.|@/iu.test(n);
}

/**
 * Nama narasumber dari isi baris 🗣️. Nama dipisah "&", "dan", dan koma. Keterangan setelah
 * " - ", " | ", atau "sebagai", keterangan dalam kurung, dan kalimat sesudah nama ("PhD. Beliau
 * merupakan:") dibuang. Bagian berupa gelar (S.H., Sp.KJ) atau jabatan (Kuasa hukum) dibuang;
 * "Founder X" menjadi "(X)" di belakang nama sebelumnya. Pemandu acara (Deryansha) tidak
 * dihitung. Keterangan dibuang sebelum dipecah pada "dan", supaya "dan" di dalam keterangan
 * ("Ahli hukum pidana dan hukum islam") tidak dianggap pemisah nama.
 */
export function namaDariBaris(baris) {
  const hasil = [];
  for (const bagian of rapat(baris).split(/\s*&\s*/)) {
    const isi = tanpaKurung(bagian).split(PEMISAH_PERAN)[0]
      .replace(SEBAGAI, '')
      .replace(/\.\s+(?=\p{Lu}\p{Ll}+\s+\p{Ll})[\s\S]*$/u, '.');
    for (const potongan of isi.split(DAN)) {
      let terakhir = -1;
      potongan.split(',').map(rapat).filter(Boolean).forEach((s, i) => {
        if (i > 0) {
          if (semuaGelar(s)) return;
          const p = PENDIRI.exec(s);
          if (p) {
            if (terakhir >= 0 && !hasil[terakhir].includes('(')) hasil[terakhir] += ` (${rapat(p[1]).replace(/[\s.,;:]+$/, '')})`;
            return;
          }
          if (PERAN.test(s)) return;
        }
        const n = rapikanNama(s);
        if (namaSah(n) && !BUKAN_NARASUMBER.some((re) => re.test(n))) {
          hasil.push(n);
          terakhir = hasil.length - 1;
        } else {
          terakhir = -1;
        }
      });
    }
  }
  return hasil.filter((n, i) => hasil.findIndex((x) => x.toLowerCase() === n.toLowerCase()) === i);
}

// ------------------------------------------------------------------ menyaring calon

/** Tanggal terbaru di daftar episode (YYYY-MM-DD). */
export const tanggalTerbaru = (episodes) => episodes.reduce((m, e) => (e.date > m ? e.date : m), '');

/**
 * Calon dicari sampai sekian hari sebelum episode terbaru. Tanpa jendela ini, episode yang
 * ditunda (AI gagal, alamat bentrok, belum tayang) tidak pernah dicoba lagi begitu episode
 * yang lebih baru masuk di putaran yang sama.
 */
export const MUNDUR_HARI = 7;

/** Tanggal kalender YYYY-MM-DD digeser sejumlah hari; '' tetap ''. */
export function geserTanggal(tanggal, hari) {
  if (!tanggal) return '';
  return new Date(Date.parse(`${tanggal}T00:00:00Z`) + hari * 86400e3).toISOString().slice(0, 10);
}

/**
 * Video tab Videos yang belum ada di daftar, tayang paling lama MUNDUR_HARI hari sebelum
 * episode terbaru, dan bukan pengecualian. Video yang lebih lama sengaja tidak diambil: daftar
 * episode sebelum 16 Sep 2026 hasil kurasi, bukan seluruh kanal.
 */
export function calonBaru(episodes, daftar) {
  const ada = new Set(episodes.map((e) => e.id));
  const batas = geserTanggal(tanggalTerbaru(episodes), -MUNDUR_HARI);
  const calon = [];
  const dilewati = [];
  for (const v of daftar) {
    if (ada.has(v.id) || calon.some((c) => c.id === v.id)) continue;
    if (!v.terbit || tanggalWib(v.terbit) < batas) continue;
    if (DIKECUALIKAN.has(v.id)) { dilewati.push({ id: v.id, alasan: DIKECUALIKAN.get(v.id) }); continue; }
    calon.push(v);
  }
  return { calon, dilewati };
}

/** Syarat episode: sudah tayang (bukan jadwal/siaran berjalan), minimal 20 menit, judul tidak kosong. */
export function nilaiVideo(v) {
  if (!v) return { lolos: false, alasan: 'tidak ditemukan di API (privat atau dihapus)' };
  const siaran = v.snippet?.liveBroadcastContent;
  if (siaran && siaran !== 'none') return { lolos: false, alasan: `belum tayang (${siaran})` };
  const detik = detikIso(v.contentDetails?.duration);
  if (!Number.isFinite(detik)) return { lolos: false, alasan: 'durasi tidak terbaca' };
  if (detik < DURASI_MIN_DETIK) return { lolos: false, alasan: `durasi ${Math.round(detik / 60)} menit, di bawah ${DURASI_MIN_DETIK / 60} menit` };
  if (!bersihkanJudul(v.snippet?.title)) return { lolos: false, alasan: 'judul kosong setelah emoji dibuang' };
  return { lolos: true, detik };
}

/** Baris episode baru. `ai` = {kanal, narasumber[]} yang sudah disaring. */
export function barisBaru(v, ai) {
  if (!KANAL[ai?.kanal]) throw new Error(`kanal tidak dikenal: ${ai?.kanal}`);
  const title = bersihkanJudul(v.snippet.title);
  const guest = gabungNama(ai.narasumber || []);
  return {
    id: v.id,
    title,
    date: tanggalWib(v.snippet.publishedAt),
    seconds: detikIso(v.contentDetails.duration),
    views: Number(v.statistics?.viewCount) || 0,
    kanal: ai.kanal,
    ...(guest ? { guest } : {}),
    program: programDariJudul(title),
    slug: slugEpisode(title),
    otomatis: true,
  };
}

// ------------------------------------------------------------------ menggabungkan

/**
 * Perbarui baris yang sudah ada dari hasil videos.list: tayangan semua episode; judul hanya
 * untuk baris otomatis (alamatnya tersimpan di field slug, jadi tidak ikut berubah). Judul,
 * tanggal, dan durasi episode lama tidak disentuh.
 */
export function perbaruiLama(episodes, detail) {
  const hilang = [];
  let tayanganBerubah = 0;
  const judulBerubah = [];
  const hasil = episodes.map((e) => {
    const v = detail.get(e.id);
    if (!v) { hilang.push(e.id); return e; }
    const baru = { ...e };
    const views = Number(v.statistics?.viewCount);
    if (Number.isFinite(views) && v.statistics?.viewCount !== undefined && views !== e.views) {
      baru.views = views;
      tayanganBerubah++;
    }
    if (e.otomatis) {
      const t = bersihkanJudul(v.snippet?.title);
      if (t && t !== e.title) { judulBerubah.push({ id: e.id, dari: e.title, ke: t }); baru.title = t; }
    }
    return baru;
  });
  return { episodes: hasil, hilang, tayanganBerubah, judulBerubah };
}

/** Slug sudah dipakai episode lain? (build.mjs menolak slug kembar). */
export function slugTerpakai(episodes, slug) {
  return episodes.some((e) => (e.slug || slugEpisode(e.title)) === slug);
}

/** Sisipkan episode baru, urut tanggal terbaru dulu; yang baru di depan untuk tanggal yang sama. */
export function sisipkan(episodes, baru) {
  const semua = [...baru.map((e, i) => ({ e, k: 0, i })), ...episodes.map((e, i) => ({ e, k: 1, i }))];
  semua.sort((a, b) => (a.e.date === b.e.date ? a.k - b.k || a.i - b.i : a.e.date < b.e.date ? 1 : -1));
  return semua.map((x) => x.e);
}

// ------------------------------------------------------------------ berkas

const URUTAN_FIELD = ['id', 'title', 'date', 'seconds', 'views', 'kanal', 'guest', 'program', 'slug', 'otomatis'];

/** data/episodes.json: satu episode per baris supaya perubahan harian mudah dibaca di diff. */
export function teksJsonEpisode({ diperbarui = null, episodes }) {
  const baris = episodes.map((e) => {
    const urut = {};
    for (const k of URUTAN_FIELD) if (e[k] !== undefined) urut[k] = e[k];
    for (const k of Object.keys(e)) if (!(k in urut)) urut[k] = e[k];
    return `    ${JSON.stringify(urut)}`;
  });
  return `{\n  "diperbarui": ${JSON.stringify(diperbarui)},\n  "episodes": [\n${baris.join(',\n')}\n  ]\n}\n`;
}
