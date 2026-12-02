// Episode Kasisolusi dari kanal YouTube @kasisolusi (channel UC5rEjJFYx03lhODA9uH9zew).
// Isinya di data/episodes.json; berkas ini hanya memuatnya supaya build.mjs dan otomasi tetap
// memakai `import { episodes } from './data/episodes.mjs'`.
//
// Asal data:
// - 121 episode sampai 1 Des 2026 dimasukkan tangan. Judul, tanggal, durasi, dan tayangan dari
//   halaman YouTube; tidak ada yang dikarang. Judulnya dirapikan (emoji dibuang, kata tidak baku
//   dibakukan) tanpa mengubah makna. Judul episode LAMA jangan diubah: alamat halamannya
//   diturunkan dari judul.
// - Sejak 2 Des 2026 workflow "Episode YouTube" (otomasi/episode.mjs, README bagian "Episode
//   otomatis") memperbarui tayangan semua episode sekali sehari lewat YouTube Data API, dan
//   menambah episode baru dari tab Videos. Episode otomatis memakai judul asli YouTube dengan
//   emoji dibuang, menyimpan alamatnya di field `slug`, dan ditandai `otomatis: true`.
// - Tidak dimasukkan: Shorts, siaran langsung di tab Live (pola daftar sejak awal), video di
//   bawah 20 menit, dan id di DIKECUALIKAN (otomasi/lib/episode.mjs), misalnya tmbDV7EAZ64
//   (profil merek Mykonos, 12 menit).
import { readFileSync } from 'node:fs';

export const channel = {
  id: 'UC5rEjJFYx03lhODA9uH9zew',
  handle: '@kasisolusi',
  url: 'https://www.youtube.com/@kasisolusi',
};

const berkas = JSON.parse(readFileSync(new URL('./episodes.json', import.meta.url), 'utf8'));

/** @type {{id:string,title:string,date:string,seconds:number,views:number,kanal:string,guest?:string,program:string,slug?:string,otomatis?:boolean}[]} */
export const episodes = berkas.episodes;
