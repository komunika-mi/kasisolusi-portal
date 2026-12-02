// Kanal dan narasumber episode baru, diisi model OpenRouter yang sama dengan penulis artikel
// (variabel repo OPENROUTER_MODEL, cadangan MODEL_BAWAAN). Keputusan pemilik 2 Des 2026.
// Jawaban AI tidak dipercaya begitu saja: kanal wajib salah satu dari enam kanal situs, dan
// nama narasumber wajib tertulis di judul atau deskripsi (saringNarasumber).
import { daftarModel } from './konfigurasi.mjs';
import { uraiJson } from './penulis.mjs';
import { kanal as KANAL } from '../../src/ui.mjs';
import { satuBaris, log } from './alat.mjs';
import { saringNarasumber } from './episode.mjs';

// Pembagian kanal mengikuti pengisian tangan 52 episode 16 Sep-1 Des 2026.
const PROMPT_SISTEM = `Kamu mengisi data episode podcast Kasisolusi, kanal YouTube bisnis berbahasa Indonesia.
Dari JUDUL dan DESKRIPSI video, tentukan dua hal.

1. kanal: tepat satu kode dari daftar ini.
- bisnis: membangun dan menjalankan usaha, kisah pengusaha, kewirausahaan, pengembangan diri, hukum untuk usaha.
- keuangan: uang pribadi dan usaha, gaji, utang, investasi, emas, warisan, judi online.
- marketing: pemasaran, penjualan, merek, afiliasi, KOL.
- kreatif: kreator konten, film, musik, hiburan, artis.
- ekonomi: kebijakan pemerintah, politik, pejabat, kondisi ekonomi, peristiwa nasional.
- gayahidup: kesehatan fisik dan mental, keluarga, perempuan, kebiasaan sehari-hari.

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

/** Periksa jawaban model. Kanal di luar daftar = galat (dicoba ulang); nama tak tertulis = dibuang. */
export function periksaJawaban(j, { judul, deskripsi }) {
  const kanal = String(j?.kanal ?? '').trim().toLowerCase();
  if (!KANAL[kanal]) return { galat: `kanal tidak dikenal: ${kanal || '(kosong)'}` };
  const { lolos, ditolak } = saringNarasumber(j?.narasumber, `${judul}\n${deskripsi}`);
  return { kanal, narasumber: lolos, ditolak };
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
      max_tokens: 4000,
      response_format: { type: 'json_object' },
      provider: { require_parameters: true },
    }),
    signal: AbortSignal.timeout(90000),
  });
  const j = await r.json().catch(() => ({}));
  if (!r.ok || j.error) throw new Error(`OpenRouter ${r.status}: ${satuBaris(j?.error?.message || JSON.stringify(j).slice(0, 160))}`);
  const pilihan = j.choices?.[0];
  if (pilihan?.finish_reason === 'length') throw new Error('OpenRouter: balasan terpotong');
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
    /** @returns {Promise<{kanal: string, narasumber: string[], ditolak: object[], model: string}>} */
    async isi({ judul, deskripsi }) {
      let terakhir = '';
      for (let coba = 1; coba <= 2; coba++) {
        try {
          const hasil = await panggil(pesanKlasifikasi({ judul, deskripsi }), { kunci, models, fetchFn });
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
