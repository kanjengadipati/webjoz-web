/**
 * Menentukan tampilan peta kontak. Pin hanya dipasang bila koordinat benar-benar
 * dipilih pemilik; titik default tidak boleh terlihat seperti lokasi bisnis.
 *
 *  1. Koordinat (maps_url)          -> zoom dekat, dengan pin
 *  2. Kota dikenali (alamat / area) -> berpusat di kota, tanpa pin
 *  3. Tidak ada data                -> peta Indonesia, tanpa pin
 */
export interface MapLocation {
  lat: number;
  lng: number;
  zoom: number;
  pinned: boolean;
  /** Nama kota untuk label "Melayani area ..." (hanya tingkat 2). */
  area: string | null;
}

export const DEFAULT_MAP_VIEW = { lat: -2.5, lng: 118, zoom: 4 };
const CITY_ZOOM = 12;

// Pusat kota perkiraan. Urutan penting: nama yang lebih spesifik lebih dulu.
const CITIES: ReadonlyArray<readonly [name: string, lat: number, lng: number]> = [
  ["Jakarta Selatan", -6.261, 106.81], ["Jakarta Pusat", -6.186, 106.834], ["Jakarta Barat", -6.168, 106.759],
  ["Jakarta Timur", -6.225, 106.9], ["Jakarta Utara", -6.138, 106.863], ["Jakarta", -6.2, 106.817],
  ["Tangerang Selatan", -6.289, 106.718], ["Tangerang", -6.178, 106.63], ["Bekasi", -6.238, 106.976],
  ["Depok", -6.403, 106.794], ["Bogor", -6.597, 106.806], ["Bandung", -6.917, 107.619],
  ["Cirebon", -6.732, 108.552], ["Sukabumi", -6.927, 106.93], ["Tasikmalaya", -7.327, 108.22],
  ["Semarang", -6.966, 110.417], ["Surakarta", -7.575, 110.824], ["Solo", -7.575, 110.824],
  ["Magelang", -7.47, 110.218], ["Purwokerto", -7.421, 109.234], ["Salatiga", -7.33, 110.508],
  ["Klaten", -7.705, 110.606], ["Sleman", -7.716, 110.356], ["Bantul", -7.888, 110.329],
  ["Kulon Progo", -7.827, 110.164], ["Gunungkidul", -7.965, 110.599], ["Yogyakarta", -7.796, 110.369],
  ["Jogja", -7.796, 110.369], ["Surabaya", -7.257, 112.752], ["Sidoarjo", -7.447, 112.718],
  ["Gresik", -7.156, 112.656], ["Malang", -7.977, 112.634], ["Kediri", -7.848, 112.017],
  ["Madiun", -7.63, 111.523], ["Jember", -8.172, 113.7], ["Banyuwangi", -8.219, 114.369],
  ["Serang", -6.12, 106.15], ["Cilegon", -6.017, 106.054], ["Denpasar", -8.65, 115.217],
  ["Badung", -8.582, 115.177], ["Ubud", -8.507, 115.262], ["Mataram", -8.583, 116.117],
  ["Kupang", -10.178, 123.607], ["Medan", 3.595, 98.672], ["Banda Aceh", 5.548, 95.324],
  ["Padang", -0.947, 100.417], ["Pekanbaru", 0.507, 101.448], ["Batam", 1.13, 104.053],
  ["Jambi", -1.61, 103.613], ["Palembang", -2.976, 104.775], ["Bengkulu", -3.8, 102.266],
  ["Bandar Lampung", -5.397, 105.266], ["Pontianak", -0.027, 109.342], ["Palangkaraya", -2.216, 113.914],
  ["Banjarmasin", -3.319, 114.59], ["Balikpapan", -1.265, 116.831], ["Samarinda", -0.502, 117.154],
  ["Makassar", -5.147, 119.432], ["Manado", 1.487, 124.846], ["Palu", -0.898, 119.871],
  ["Kendari", -3.998, 122.513], ["Gorontalo", 0.544, 123.059], ["Ambon", -3.695, 128.181],
  ["Jayapura", -2.533, 140.718], ["Sorong", -0.876, 131.256],
];

export function parseMapsCoords(url?: string | null): { lat: number; lng: number } | null {
  const m = url?.match(/@?(-?\d+\.\d+),(-?\d+\.\d+)/);
  return m ? { lat: parseFloat(m[1]), lng: parseFloat(m[2]) } : null;
}

export function findCity(...texts: Array<string | null | undefined>) {
  for (const text of texts) {
    if (!text) continue;
    // Alamat ditulis dari jalan ke kota: kecocokan paling belakang yang dipakai,
    // supaya "Jalan Solo, Sleman" tidak dianggap Solo.
    let best: { name: string; lat: number; lng: number } | null = null;
    let bestEnd = -1;
    for (const [name, lat, lng] of CITIES) {
      const re = new RegExp(`\\b${name}\\b`, "gi");
      let m: RegExpExecArray | null;
      while ((m = re.exec(text))) {
        const end = m.index + m[0].length;
        if (end > bestEnd) { bestEnd = end; best = { name, lat, lng }; }
      }
    }
    if (best) return best;
  }
  return null;
}

export function resolveMapLocation(input: {
  mapsUrl?: string | null;
  address?: string | null;
  serviceArea?: string | null;
}): MapLocation {
  const picked = parseMapsCoords(input.mapsUrl);
  if (picked) return { ...picked, zoom: 15, pinned: true, area: null };
  const city = findCity(input.address, input.serviceArea);
  if (city) return { lat: city.lat, lng: city.lng, zoom: CITY_ZOOM, pinned: false, area: city.name };
  return { ...DEFAULT_MAP_VIEW, pinned: false, area: null };
}
