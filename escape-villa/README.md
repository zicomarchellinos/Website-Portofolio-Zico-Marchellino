# Escape the Villa 👻

Game horror 3D di browser (raycasting, modular JS, ringan di HP). Kumpulkan tiga benda ritual — 🗡️ Keris Pusaka, 🪔 Kemenyan, 🌺 Bunga Tujuh Rupa — sambil menghindari hantu penunggu villa, lalu buka gerbang sebelum pukul 03.00.

**Main:** https://zmsg.my.id/escape-villa/

## Fitur
- Villa 3D: ruang ritual, dapur, aula, lobi, kamar + cermin, WC, gudang, garasi, teras, kolam, gerbang
- Jumpscare saat membuka pintu, melihat cermin, dan mendekati kolam
- Hantu AI patroli waypoint + pengejaran (melihat cahaya senter), detak jantung saat dekat
- Senter dengan baterai terbatas + baterai cadangan
- Suara prosedural WebAudio: hujan, langkah kaki, bisikan, gamelan misterius, jeritan
- Stamina sprint, bersembunyi di lemari, dua ending (lolos / tertangkap atau pukul 03.00)
- Jam 23.00 → 03.00 (6 menit nyata)
- Fullscreen mobile (tombol ⛶, otomatis saat mulai), canvas 100dvh, portrait & landscape
- Kontrol sentuh: joystick kiri, swipe kanan untuk kamera, tombol Ambil / Lari / Lompat / Ngumpet / Senter / Sembunyi
- Desktop: WASD + mouse (pointer lock), E interaksi, Shift lari, F senter, C sembunyi

## Jalankan lokal
```sh
npm run dev
```

## Mood visual
Villa Bali malam dari referensi foto Zico (kolam hijau lampu oranye, kolam merah berkabut, kolam panjang dengan pohon merah & patung): kolam panjang refleksi hijau, lampu oranye/merah, pohon kamboja, patung, gazebo, kabut melayang. Foto referensi tidak disalin sebagai asset publik; mood-nya digambar ulang prosedural.

## Assets & lisensi
Asset rumah bebas dari GitHub (CC0 1.0, diverifikasi dari LICENSE repo sumber):
mirror `zuujis-cc0` — tekstur ambientCG (plester dinding, bata, lantai kayu, ubin kolam)
dan sprite furniture Poly Haven (sofa, tempat tidur, meja makan, lemari, rak, kursi goyang,
cermin, patung, pohon, tanaman, gerbang besi). Pintu kayu panel + handle, jendela kaca
bingkai bercahaya, gerbang, dan air kolam refleksi ubin tepi adalah turunan orisinal dari
tekstur CC0 tersebut; meja billiard digambar orisinal. Detail: `assets/LICENSES.md`.
Asset ter-embed sebagai data-URI di `src/assets-data.js` (total ±200 KB) agar ringan di HP
dan bisa di-push text-only; file sumbernya ada di `assets/`.
Suara prosedural orisinal WebAudio. Foto referensi Zico hanya mood, tidak disalin.
