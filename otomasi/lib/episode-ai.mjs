// Kanal episode baru diisi model OpenRouter yang sama dengan penulis artikel (variabel repo
// OPENROUTER_MODEL, cadangan MODEL_BAWAAN). Keputusan pemilik 2 Des 2026. Jawaban AI tidak
// dipercaya begitu saja: kanal wajib salah satu dari enam kanal situs. Narasumber diambil dari
// baris 🗣️ di deskripsi (namaDariBaris); nama dari AI hanya cadangan kalau baris itu tidak ada,
// dan wajib tertulis di judul atau deskripsi (saringNarasumber).
import { daftarModel } from './konfigurasi.mjs';
import { uraiJson } from './penulis.mjs';
import { kanal as KANAL } from '../../src/ui.mjs';
import { satuBaris, log } from './alat.mjs';
import { saringNarasumber, barisBicara, namaDariBaris, rapikanNama } from './episode.mjs';

// Pembagian kanal mengikuti pengisian tangan 52 episode 16 Sep-1 Des 2026. Definisi dipertegas
// setelah uji banding pertama (43 dari 52 sama): pengembangan diri masuk bisnis, kisah kreator
// dan penulis masuk kreatif, utang usaha masuk keuangan, menjual produk digital masuk bisnis.
const PROMPT_SISTEM = `Kamu mengisi data episode podcast Kasisolusi, kanal YouTube bisnis berbahasa Indonesia.
Dari JUDUL dan DESKRIPSI video, tentukan dua hal.

1. kanal: tepat satu kode dari daftar ini.
- bisnis: membangun dan menjalankan usaha, kisah pengusaha, kewirausahaan, menjual produk digital atau keahlian, hukum untuk usaha, dan pengembangan diri (pola pikir, overthinking, cara berkomunikasi, hubungan dengan orang lain, mencari pengakuan, motivasi, karier).
- keuangan: uang pribadi dan usaha, gaji, utang (termasuk utang usaha), investasi, emas, warisan, judi online.
- marketing: pemasaran, iklan, penjualan, merek, afiliasi, KOL, influencer.
- kreatif: kreator konten, penulis, film, musik, hiburan, artis. Kisah karier atau usaha seorang kreator konten, penulis, atau pekerja hiburan tetap masuk kreatif.
- ekonomi: kebijakan pemerintah, politik, pejabat, kondisi ekonomi, peristiwa nasional.
- gayahidup: kesehatan fisik dan mental yang dibahas dokter atau tenaga kesehatan, keluarga, perempuan, kebiasaan sehari-hari.

2. narasumber: nama tamu yang diwawancarai di episode itu.
- Salin nama PERSIS seperti tertulis di judul atau deskripsi, termasuk gelar (dr., Prof., S.H.) kalau tertulis.
- Jangan masukkan host, pemandu acara, atau tim Kasisolusi.
- Jangan menebak. Kalau tidak ada nama tamu yang tertulis jelas, isi dengan daftar kosong.

Keluarkan JSON saja: {"kanal": "<kode>", "narasumber": ["<nama>", ...]}`;

/** Deskripsi YouTube Kasisolusi panjang (promosi, tautan); 4.000 karakter pertama sudah memuat nama tamu. */
export function pesanKlasifikasi({ judul, deskripsi }) {
  return [
    { role: 'system', content: PROMPT_SISTEM },
    { role: 'user', content: `JUDUL: ${satuBaris(judul)}\n\nDESKRIPSI:\n${String(deskripsi || '').slice(0, 4000)}` },
  ];
}

/**
 * Periksa jawaban model. Kanal di luar daftar = galat (dicoba ulang). Narasumber dari baris 🗣️
 * di deskripsi; tanpa baris itu dipakai nama dari AI yang tertulis di sumber, lalu dirapikan.
 */
export function periksaJawaban(j, { judul, deskripsi }) {
  const kanal = String(j?.kanal ?? '').trim().toLowerCase();
  if (!KANAL[kanal]) return { galat: `kanal tidak dikenal: ${kanal || '(kosong)'}` };
  const dariBaris = namaDariBaris(barisBicara(deskripsi));
  if (dariBaris.length) return { kanal, narasumber: dariBaris, ditolak: [], sumberNama: 'baris' };
  const { lolos, ditolak } = saringNarasumber(j?.narasumber, `${judul}\n${deskripsi}`);
  const rapi = lolos.map(rapikanNama);
  const narasumber = rapi.filter((n, i) => n && rapi.findIndex((x) => x.toLowerCase() === n.toLowerCase()) === i);
  return { kanal, narasumber, ditolak, sumberNama: 'ai' };
}

async function panggil(pesan, { kunci, models, fetchFn }) {
  const r = await fetchFn('https://openrouter.ai/api/v1/chat/completions', {
    method: 'POST',
    headers: { Authorization: `Bearer ${kunci}`, 'Content-Type': 'application/json' },
    body: JSON.stringify({
      models,
      messages: pesan,
      temperature: 0,
      // Sama dengan penulis: glm-5.3-flash wajib berpikir, "low" diterima ketiga model bawaan.
      reasoning: { effort: 'low' },
      // Token berpikir ikut dihitung. Dengan 4.000, 2 dari 52 percobaan pertama di uji banding
      // 2 Des 2026 terpotong. Biaya hanya bertambah kalau tokennya benar-benar terpakai.
      max_tokens: 8000,
      response_format: { type: 'json_object' },
      provider: { require_parameters: true },
    }),
    signal: AbortSignal.timeout(90000),
  });
  const j = await r.json().catch(() => ({}));
  if (!r.ok || j.error) throw new Error(`OpenRouter ${r.status}: ${satuBaris(j?.error?.message || JSON.stringify(j).slice(0, 160))}`);
  const pilihan = j.choices?.[0];
  if (pilihan?.finish_reason === 'length') throw new Error(`OpenRouter: balasan terpotong (${j.model || models[0]})`);
  const isi = pilihan?.message?.content;
  if (typeof isi !== 'string' || !isi.trim()) throw new Error('OpenRouter: balasan kosong');
  return { teks: isi, model: j.model || models[0], biayaUsd: Number(j.usage?.cost) || 0 };
}

/** Pengisi sungguhan; mencatat biaya total untuk laporan putaran. */
export function buatPengisiAi(kunci, { fetchFn = fetch } = {}) {
  const models = daftarModel();
  let biayaUsd = 0;
  return {
    get biayaUsd() { return biayaUsd; },
    /** @returns {Promise<{kanal: string, narasumber: string[], ditolak: object[], sumberNama: 'baris' | 'ai', model: string}>} */
    async isi({ judul, deskripsi }) {
      let terakhir = '';
      for (let coba = 1; coba <= 2; coba++) {
        // Percobaan kedua mendahulukan model berikutnya: dengan temperature 0, jawaban yang
        // terpotong atau tidak sah dari model yang sama cenderung berulang.
        const urutan = coba === 1 ? models : [...models.slice(1), models[0]];
        try {
          const hasil = await panggil(pesanKlasifikasi({ judul, deskripsi }), { kunci, models: urutan, fetchFn });
          biayaUsd += hasil.biayaUsd;
          const p = periksaJawaban(uraiJson(hasil.teks), { judul, deskripsi });
          if (!p.galat) return { ...p, model: hasil.model };
          terakhir = p.galat;
        } catch (e) {
          terakhir = e.message;
        }
        log(`  AI percobaan ${coba} gagal: ${terakhir}`);
      }
      throw new Error(`AI gagal mengisi kanal: ${terakhir}`);
    },
  };
}
