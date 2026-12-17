export type Region = { id: string; name: string; house: string; color: string; video: string; quizAt: number; q: string; options: string[]; answer: number };
const r = (id: string, name: string, house: string, color: string, q: string, options: string[], answer: number): Region =>
  ({ id, name, house, color, q, options, answer, video: `/videos/${id}.mp4`, quizAt: 20 }); // quizAt = detik kuis muncul

// Urutan = nomor slot reader 0..5
export const REGIONS: Region[] = [
  r("jateng", "Jawa Tengah", "Joglo", "#8a4b20", "Apa nama empat tiang utama rumah Joglo?", ["Soko guru", "Tongkonan", "Gapura"], 0),
  r("jakarta", "Jakarta", "Rumah Kebaya", "#1f7a5c", "Rumah Kebaya adalah rumah adat suku apa?", ["Minang", "Betawi", "Dayak"], 1),
  r("bali", "Bali", "Rumah adat Bali", "#b3392f", "Apa nama pedoman tata ruang bangunan tradisional Bali?", ["Subak", "Ngaben", "Asta Kosala Kosali"], 2),
  r("batak", "Batak", "Rumah Bolon", "#5b2a3c", "Rumah adat Batak Toba disebut…", ["Rumah Bolon", "Rumah Gadang", "Rumah Limas"], 0),
  r("papua", "Papua", "Honai", "#7a6320", "Mengapa Honai dibuat kecil dan hampir tanpa jendela?", ["Agar terang", "Agar tetap hangat", "Agar mudah dipindah"], 1),
  r("aceh", "Aceh", "Rumoh Aceh", "#245a78", "Rumoh Aceh berbentuk rumah…", ["Apung", "Bawah tanah", "Panggung"], 2),
];
