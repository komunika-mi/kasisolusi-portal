// YouTube Data API v3 dengan kunci API (data publik saja, tanpa login pemilik kanal).
// Kunci dikirim lewat header X-Goog-Api-Key, jadi tidak pernah masuk URL, log, atau pesan galat.
// Kuota: playlistItems.list dan videos.list masing-masing 1 unit per panggilan (maks 50 id),
// dari jatah gratis 10.000 unit per hari.
import { satuBaris } from './alat.mjs';

const DASAR = 'https://www.googleapis.com/youtube/v3';

export async function panggilApi(jalur, param, { kunci, fetchFn = fetch }) {
  if (!kunci) throw new Error('YOUTUBE_API_KEY belum diisi');
  const url = `${DASAR}/${jalur}?${new URLSearchParams(param)}`;
  const r = await fetchFn(url, {
    headers: { 'X-Goog-Api-Key': kunci, Accept: 'application/json' },
    signal: AbortSignal.timeout(30000),
  });
  const j = await r.json().catch(() => ({}));
  if (!r.ok || j.error) {
    const alasan = j?.error?.errors?.[0]?.reason || j?.error?.status || '';
    const pesan = satuBaris(j?.error?.message || '').slice(0, 200);
    throw new Error(`YouTube API ${jalur} ${r.status}${alasan ? ` ${alasan}` : ''}${pesan ? `: ${pesan}` : ''}`);
  }
  return j;
}

/**
 * Playlist isi tab Videos kanal: awalan UULF + id kanal tanpa "UC". Tab Videos tidak memuat
 * Shorts (UUSH) dan siaran langsung (UULV). Awalan ini tidak didokumentasikan Google; uji
 * kering pertama membandingkannya dengan 52 episode yang dimasukkan tangan.
 */
export const playlistTabVideos = (kanalId) => `UULF${String(kanalId).slice(2)}`;

/**
 * Isi tab Videos, terbaru dulu, sampai melewati waktu `sampai` (ISO) atau `maksHalaman`.
 * @returns {Promise<{id: string, terbit: string}[]>}
 */
export async function daftarTabVideos(kanalId, { kunci, sampai = '', maksHalaman = 10, fetchFn }) {
  const hasil = [];
  let pageToken = '';
  for (let h = 0; h < maksHalaman; h++) {
    const j = await panggilApi('playlistItems', {
      part: 'contentDetails',
      playlistId: playlistTabVideos(kanalId),
      maxResults: '50',
      ...(pageToken ? { pageToken } : {}),
    }, { kunci, fetchFn });
    const isi = (j.items || []).map((it) => ({ id: it.contentDetails?.videoId, terbit: it.contentDetails?.videoPublishedAt || '' }));
    hasil.push(...isi.filter((x) => x.id));
    pageToken = j.nextPageToken || '';
    const adaYangBaru = isi.some((x) => !sampai || !x.terbit || Date.parse(x.terbit) >= Date.parse(sampai));
    if (!pageToken || !adaYangBaru) break;
  }
  return hasil;
}

/** videos.list untuk banyak id sekaligus (per 50). Video privat atau terhapus tidak ikut kembali. */
export async function detailVideo(ids, { kunci, fetchFn }) {
  const keluar = new Map();
  const unik = [...new Set(ids)];
  for (let i = 0; i < unik.length; i += 50) {
    const j = await panggilApi('videos', {
      part: 'snippet,contentDetails,statistics',
      id: unik.slice(i, i + 50).join(','),
      maxResults: '50',
    }, { kunci, fetchFn });
    for (const v of j.items || []) keluar.set(v.id, v);
  }
  return keluar;
}
