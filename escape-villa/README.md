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
- Kontrol sentuh: joystick kiri, swipe kanan untuk kamera, tombol Ambil / Lari / Senter / Sembunyi
- Desktop: WASD + mouse (pointer lock), E interaksi, Shift lari, F senter, C sembunyi

## Jalankan lokal
```sh
npm run dev
```

## Mood visual
Villa Bali malam dari referensi foto Zico (kolam hijau lampu oranye, kolam merah berkabut, kolam panjang dengan pohon merah & patung): kolam panjang refleksi hijau, lampu oranye/merah, pohon kamboja, patung, gazebo, kabut melayang. Foto referensi tidak disalin sebagai asset publik; mood-nya digambar ulang prosedural.

## Assets & lisensi
Semua visual (tekstur dinding/pintu/gerbang/kolam, sprite emoji sistem) dan suara dibuat prosedural/orisinal di kode — tidak ada file asset eksternal, jadi tidak ada kewajiban atribusi pihak ketiga. Referensi lisensi bebas yang diverifikasi saat riset: three.js (MIT, https://github.com/mrdoob/three.js) dan katalog asset CC0 di GitHub; asset eksternal tidak dipakai di rilis ini karena unduhan asset tidak disetujui saat build.
