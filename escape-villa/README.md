# Escape the Villa 👻

Game horror true 3D di browser (Three.js, modular JS, ringan di HP). Kumpulkan tiga benda ritual — 🗡️ Keris Pusaka, 🪔 Kemenyan, 🌺 Bunga Tujuh Rupa — sambil menghindari hantu penunggu villa, lalu buka gerbang sebelum pukul 03.00.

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

## v2.0.0 — True 3D
Renderer diganti dari raycasting ke **Three.js** (MIT, `src/vendor/three.module.min.js`, lisensi di header file).
Villa dibangun sebagai mesh 3D prosedural orisinal (`src/scene3d.js`): dinding berpanel kayu (wainscot),
pintu berengsel beranimasi + handle kuningan + plat nomor kamar, jendela kaca bingkai bercahaya,
kolam renang air beriak + refleksi lampu, kamar tidur, ruang tamu, ruang makan, ruang billiard,
tangga, dan **hallway lantai 2 ala hotel** (karpet merah, sconce, lukisan, pintu kamar).
Model Sketchfab "hotel upstairs hallway" hanya referensi mood — modelnya tidak dipakai
(itu rip dari game lain); semua mesh dibuat sendiri, tekstur CC0 (lihat `assets/LICENSES.md`).


## v2.1.1 Ringan
Optimasi HP: kualitas Rendah/Sedang (default Rendah di HP), resolusi adaptif otomatis saat FPS rendah, material Lambert, 2 point light zona, culling per lantai, hujan ringan.
Lobby punya tombol **About App**: versi, cara main, kredit asset CC0, dan developer.

## v2.2.0 — Blood Spirit
Hantu diganti jadi perempuan berambut hitam panjang menutup wajah, jubah putih
noda/cipratan darah, tangan pucat berjari panjang, melayang dengan hem
compang-camping, plus jumpscare close-up wajah berdarah (SVG orisinal).
Referensi mood dari Sketchfab "Horror Ghost Character - Blood Stained Spirit"
oleh adhamasalah — modelnya **tidak disalin/diunduh** (197,9k segitiga, terlalu
berat untuk HP); hantu ini mesh + tekstur canvas prosedural orisinal <3k segitiga
agar tetap ringan.

## v2.3.0 — Welcome Entrance
Respawn di depan **pintu masuk utama** villa: papan **WELCOME TO VILLA**
bercahaya di atas pintu dobel kayu yang bisa **dibuka dan ditutup lagi**
(tombol Ambil / E), teras berkanopi + pilar + karpet merah ke gerbang.
Halaman gerbang jadi **parkiran berisi 4 mobil 3D** prosedural ringan
(bodi, kabin kaca, roda, lampu, plat nomor; ikut merge statis + tabrakan),
garis parkir, dan minimap menampilkan pintu masuk (emas) + mobil.

Jumpscare sound v2.3.0: jeritan realistis **sintesis prosedural orisinal** WebAudio (formant scream + sub-boom + sting disonan + reverb sintetis) — bukan audio YouTube dan bukan sample berhak cipta.
Hantu v2.3.0 anti-stuck: pathfinding BFS di grid villa, patroli jauh keliling
seluruh villa (gerbang/parkiran, kolam, ruang-ruang lantai 1, hallway &
kamar lantai 2 via tangga), chase memakai path ke pemain, dan bila nyaris
tidak bergerak ±2 detik hantu teleport/respawn ke titik patroli terjauh.

Mode Explore di lobby: bebas keliling villa (lantai 1/2, kolam, parkiran) tanpa hantu mengejar, tanpa timer 03.00, tanpa ending; Mode Story tetap seperti semula.

## v2.3.1 — Pilih Mode

Tombol **Start** di lobby membuka pilihan **Explore** atau **Survival** (Survival adalah Mode Story lama: 3 benda ritual, hantu, gerbang sebelum 03.00), dengan tombol Kembali.
