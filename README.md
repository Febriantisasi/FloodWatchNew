# FloodWatch — Dashboard Monitoring Banjir IoT

Dashboard statis untuk GitHub Pages. Data dibaca langsung dari ThingSpeak Channel **3610695**.

## Fitur
- Menampilkan jarak sensor ke permukaan air.
- Menghitung estimasi ketinggian air dari jarak sensor.
- Kategori Aman, Waspada, dan Bahaya.
- Grafik tren ketinggian air.
- Menghitung laju perubahan air (cm/menit).
- Menampilkan ringkasan jumlah status dan 15 data terakhir.
- Memuat ulang data otomatis setiap 15 detik.\n- Notifikasi browser saat status berubah menjadi Waspada atau Bahaya (halaman harus terbuka dan izin notifikasi diberikan).

## Penting: sesuaikan konfigurasi sebelum dipakai
Buka `script.js`, lalu periksa objek `CONFIG`:
- `fieldDistance: "field1"` — diasumsikan ESP8266 mengirim jarak dalam cm ke Field 1.
- `referenceDepthCm: 60` — contoh jarak sensor ke titik nol/dasar. Ganti dengan hasil pengukuran instalasi sebenarnya.
- `safeMaxCm: 2` dan `warningMaxCm: 50` — ambang kategori tinggi air. Sesuaikan dengan ketentuan tugas dan kondisi lokasi.

**Perhitungan:** tinggi air = kedalaman acuan − jarak sensor ke permukaan air. Jika jarak sensor 45 cm dan kedalaman acuan 60 cm, tinggi air diperkirakan 15 cm.

Kategori default:
- Aman: tinggi air ≤ 2 cm
- Waspada: tinggi air > 2 cm dan ≤ 50 cm
- Bahaya: tinggi air > 50 cm

Ambang tersebut adalah konfigurasi awal, bukan standar peringatan banjir resmi. Pastikan acuan kedalaman dan batas status sesuai kondisi prototipe.

## Pengaturan ThingSpeak
Dashboard mengambil feed dari endpoint publik:
`https://api.thingspeak.com/channels/3610695/feeds.json?results=100`

Agar dashboard dapat membaca data tanpa menaruh Read API Key di kode publik, ubah pengaturan channel ThingSpeak menjadi **Public View**. Write API Key hanya digunakan pada ESP8266 untuk mengirim data; jangan unggah Write API Key ke repository GitHub.

## Cara unggah ke GitHub Pages
1. Buat repository baru di GitHub, misalnya `dashboard-monitoring-banjir`.
2. Pilih **Add file → Upload files**.
3. Unggah `index.html`, `style.css`, `script.js`, dan `README.md` (atau unggah seluruh isi folder ini).
4. Tekan **Commit changes**.
5. Buka **Settings → Pages**.
6. Pada **Build and deployment**, pilih **Deploy from a branch**.
7. Pilih branch `main`, folder `/ (root)`, lalu **Save**.
8. Tunggu proses selesai. Alamat dashboard akan tampil di bagian GitHub Pages.

## Batasan
- Notifikasi browser hanya berjalan ketika dashboard terbuka dan izin notifikasi sudah diberikan; notifikasi tidak berjalan ketika halaman ditutup.
- GitHub Pages hanya meng-host halaman; ThingSpeak tetap menjadi sumber penyimpanan dan feed data.
- Untuk channel Private, perlu Read API Key. Jangan masukkan Write API Key ke kode frontend.
