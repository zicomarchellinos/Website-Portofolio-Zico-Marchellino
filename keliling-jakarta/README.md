# Keliling Jakarta

Game nyetir 3D original di browser: keliling kota Jakarta versi mini, pilih kendaraan,
antar misi ke Monas, Sudirman, Thamrin, Kota Tua, Blok M, JIExpo Kemayoran, Ancol,
GBK Senayan, Kuningan, dan Cawang.

**Main:** https://zmsg.my.id/keliling-jakarta/

## Jalanin lokal

```bash
npm run dev
# buka http://localhost:5173
```

Tanpa build step. Three.js dimuat dari CDN (jsDelivr, fallback unpkg).

## Kontrol

- WASD / panah: nyetir, Spasi: rem tangan, H: klakson, C: kamera, M: peta
- R: derek/perbaiki, G: ganti kendaraan, J: misi baru, N: suara, Enter: chat
- HP: tombol GAS, REM, panah kiri/kanan di layar

## Fitur

- 5 kendaraan: motor matic, mobil kota, SUV, bus kota, truk paket
- Lalu lintas bot bernama (demo, bukan multiplayer asli), chat bot berlabel
- Misi antar penumpang/paket/dokumen dengan panah penunjuk, timer, hadiah poin Chainly
- Minimap + peta besar, nama kawasan, kualitas Otomatis/Ringan/Sedang/Berat
- Nama panggilan dari profil ChainlySSO (same-browser), poin masuk `chainly_points`

## Struktur

- `index.html` UI start screen, HUD, peta, chat
- `js/main.js` loop game, fisika arcade, misi, kontrol
- `js/city.js` kota, jalan, gedung instanced, landmark
- `js/vehicles.js` model kendaraan low-poly
- `js/audio.js` klakson/mesin prosedural WebAudio

Multiplayer asli belum aktif: pengemudi lain adalah bot. Arsitektur berikutnya bisa
memakai PeerJS/WebRTC untuk presence antar perangkat.
