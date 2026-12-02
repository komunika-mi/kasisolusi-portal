// Slug halaman episode podcast: /podcast/<slug>. Dipakai build.mjs dan otomasi episode
// (otomasi/episode.mjs) supaya keduanya menghasilkan alamat yang sama.
// JANGAN diubah: alamat semua halaman episode lama diturunkan dari fungsi ini.
export const slugEpisode = (s) =>
  String(s).toLowerCase()
    .replace(/["'’“”]/g, '')
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 72)
    .replace(/-+$/g, '');
