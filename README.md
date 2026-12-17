# Diorama Rumah Adat Nusantara

Alur: RC522 -> ESP32 -> broker MQTT (TCP 1883) -> website (WSS 8884). Vercel hanya meng-host web, tanpa backend.

## Struktur
app/ (tampilan), lib/regions.ts (video, waktu kuis, soal), public/videos/, firmware/diorama/

## Pinout

| Sinyal | ESP32 38-pin | Tujuan |
|---|---|---|
| SCK | GPIO18 | SCK ke-6 RC522 |
| MOSI | GPIO23 | MOSI ke-6 RC522 |
| MISO | GPIO19 | MISO ke-6 RC522 |
| RST | GPIO22 | RST ke-6 RC522 |
| A / B / C | GPIO25 / 26 / 27 | 74HC138 pin 1 / 2 / 3 |
| Enable | GPIO21 | 74HC138 pin 4 (/G2A), pull-up 10k ke 3V3 |

74HC138: pin 16 = 3V3, pin 8 = GND, pin 5 (/G2B) = GND, pin 6 (G1) = 3V3.

| Reader | Daerah | Output 74HC138 -> SDA(CS) |
|---|---|---|
| 0 | Jawa Tengah | Y0, pin 15 |
| 1 | Jakarta | Y1, pin 14 |
| 2 | Bali | Y2, pin 13 |
| 3 | Batak | Y3, pin 12 |
| 4 | Papua | Y4, pin 11 |
| 5 | Aceh | Y5, pin 10 |

IRQ tidak disambung.

```mermaid
flowchart LR
  E[ESP32 38-pin] -- SCK, MOSI, MISO, RST --> R[6x RC522]
  E -- A, B, C, Enable --> D[74HC138]
  D -- CS Y0..Y5 --> R
  P[Regulator 3V3] --> R
  P --> D
```

## Kelistrikan
- RC522 hanya 3.3V. Pakai regulator 3.3V terpisah minimal 1.5 A (mis. buck dari adaptor 5V 2A). Jangan dari pin 3V3 ESP32.
- Semua GND disatukan (ESP32, regulator, 74HC138, semua reader). ESP32 diberi daya lewat USB/5V.
- Tiap reader: kapasitor 100nF + 10-47uF di dekat VCC-GND. 74HC138: 100nF.
- Usahakan kabel SPI di bawah 30 cm, ESP32 di tengah papan, pasangkan SCK dengan kabel GND. Resistor seri 33-100 ohm di SCK/MOSI membantu meredam noise.
- Jika pembacaan tidak stabil, turunkan MFRC522_SPICLOCK di MFRC522.h menjadi 1000000u.
- Sebagian modul RC522 murah tidak melepas MISO dengan baik. Uji satu reader, lalu tambah satu per satu.
- Jarak antarantena minimal sekitar 10 cm, jangan ada logam di depan atau belakang antena.

## Deploy
1. Salin .env.example, ganti NEXT_PUBLIC_TOPIC dengan kode unik. Coba lokal: `npm install && npm run dev`.
2. Masukkan 6 video MP4 (H.264) ke public/videos. Atur quizAt (detik) di lib/regions.ts. File besar sebaiknya di-host terpisah, lalu isi URL-nya di field video.
3. Push ke GitHub, lalu Vercel: Add New > Project > Import. Isi dua environment variable, Deploy.

## Hubungkan ESP32
1. Isi WiFi dan TOPIC di diorama.ino, upload, buka Serial Monitor 115200. Semua reader harus OK.
2. Buka web di tablet, tekan "Mulai belajar"; status ESP32 harus online.
3. Tempel kartu daerah, buka Pengaturan, tekan "Pakai UID terakhir" pada daerahnya. Ulangi untuk 6 kartu. (Lakukan saat panel terbuka.)

Payload topik `<TOPIC>/scan`: {"slot":"bali","uid":"A1B2C3D4","device_id":"diorama-esp32-38pin-01"}

Catatan: broker publik tidak terotentikasi, cocok untuk pameran/kelas. Untuk pemakaian tetap, pakai broker berpassword (mis. HiveMQ Cloud) dengan TLS.
