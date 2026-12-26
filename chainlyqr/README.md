# ChainlyQR — Generator QRIS Statis & Dinamis UMKM (Demo)

Demo fiktif di https://zmsg.my.id/chainlyqr/ — buat QRIS statis untuk standee kasir atau QRIS dinamis nominal terkunci per transaksi.

- Payload QRIS EMVCo + CRC16-CCITT (pola ChainlyBank), QR dapat dipindai
- Kategori MCC, MPAN & Merchant ID demo, referensi, kedaluwarsa QR dinamis
- Standee siap cetak, unduh PNG, bagikan WhatsApp, pustaka QR tersimpan
- Validasi payload (TLV + CRC) dan konversi statis → dinamis
- Simulasi pembayaran masuk via PIN Chainly Secure, riwayat + grafik garis 7 hari
- Satu akun ChainlySSO, badge ChainlyVerify, ID/EN, tema gelap/terang
- Terhubung ChainlySplit QR & ChainlyBank

Bukan penerbit QRIS resmi. Merchant, MPAN, dan dana bersifat simulasi — jangan pakai untuk uang nyata. Data hanya di localStorage browser.
