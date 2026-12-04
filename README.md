# AGL Smart Finance — Ayam Gunting Ledang

Aplikasi kewangan peribadi (PWA) untuk menguruskan jualan, modal, belanja dan tabung perniagaan Ayam Gunting Ledang.
Semua rekod disimpan **dalam telefon sahaja**. Tiada data dihantar ke mana-mana pelayan, tiada analitik dan tiada AI.

**Penggunaan harian:** Buka aplikasi → taip jualan hari ini → **Simpan**. Hari tidak berniaga → tekan **Cuti**. Semua pengiraan lain dibuat secara automatik.

Alamat aplikasi: **https://agl-bbt.github.io/agl/**

---

## 1. Fail dalam repository ini

| Fail | Fungsi |
|---|---|
| `index.html` | Halaman utama aplikasi |
| `style.css` | Reka bentuk (merah pekat, kuning keemasan, krim; mod cerah & gelap) |
| `app.js` | Paparan aplikasi, sandaran, PIN, eksport |
| `finance.js` | Enjin pengiraan kewangan (semua wang dikira dalam sen, tiada ralat bundar) |
| `db.js` | Storan dalam telefon (IndexedDB) |
| `charts.js` | Carta (berfungsi tanpa internet) |
| `sw.js` | Membolehkan aplikasi berfungsi tanpa internet & kemas kini selamat |
| `manifest.webmanifest`, fail ikon `.png` | Pemasangan di skrin utama & ikon AGL |

---

## 2. Pasang di telefon Android

1. Buka **Google Chrome** di telefon dan pergi ke **https://agl-bbt.github.io/agl/**
2. Chrome akan tunjuk **"Install app"** atau **"Add to Home screen"**. Jika tidak muncul, tekan **⋮ (menu) → Install app / Add to Home screen**.
3. Tekan **Install**. Ikon merah **AGL** akan muncul di skrin utama.
4. Buka dari ikon tersebut. Aplikasi dibuka skrin penuh tanpa perlu buka Chrome, dan berfungsi **tanpa internet** selepas dibuka sekali.
5. Kali pertama, buka semasa ada internet supaya aplikasi dapat menyimpan dirinya untuk kegunaan luar talian.

---

## 3. Mula guna dengan rekod sebenar

1. **Kali pertama buka → Persediaan:** masukkan
   - *Modal perniagaan permulaan*: wang tunai untuk berniaga.
   - *Baki Tabung AGL / Subuh / Salam sedia ada*: jumlah wang dalam setiap tabung sekarang.
   - *Modal minimum untuk minggu depan*: contohnya, anggaran belian stok seminggu.
   - *Sasaran Tabung Salam* (pilihan).

   *Modal permulaan* dan *Baki Tabung AGL* **kedua-duanya dimasukkan** ke Tabung AGL. Jangan isi jumlah yang sama dua kali.
2. *(Pilihan)* Cuba dahulu dengan **"Cuba dahulu dengan data demo"**. Sebelum guna sebenar, pergi ke **Tetapan → Kosongkan data demo**.
3. **Setiap hari berniaga:** Utama → taip jualan → **Simpan**. **Hari cuti:** tekan **Cuti**.
4. **Bila beli barang:** **+ Rekod Modal/Kos** → jumlah → kategori jika mahu (Ayam, Tepung…) → **Simpan**. Semua belian dibayar daripada Tabung AGL.
   - **Senarai item (satu persatu):** dalam Rekod Modal/Kos, tekan **📋 Senarai item**. Isi setiap baris: item, RM, kuantiti & unit (pilihan), dan kategori (diisi automatik jika nama sama). Tekan **+ Tambah item** untuk baris seterusnya. Jumlah keseluruhan dikira automatik. Boleh isi nama kedai.
   - Laporan bulanan menunjukkan **Item belian**: jumlah setiap item dan harga seunit (cth. RM 9.50/kg), sesuai untuk pantau harga ayam.
5. **Bila masukkan duit sendiri ke dalam perniagaan:** **+ Rekod Modal/Kos → Tambah Modal**. Ini **bukan** jualan atau keuntungan.
6. **Keluarkan duit daripada tabung:** **Pengeluaran**. Tabung Salam dikunci. Pengeluaran kecemasan mesti dibenarkan dahulu dalam Tetapan, dan memerlukan sebab serta pengesahan bertaip.
7. **Setiap Ahad (atau selepasnya):** **Tabung → Semak & Sahkan Agihan**. Aplikasi akan:
   1. memulangkan modal yang digunakan minggu itu (termasuk modal yang belum pulih dari minggu sebelumnya) ke Tabung AGL;
   2. menambah Tabung AGL sehingga cukup modal minimum;
   3. membahagikan hanya baki tunai yang positif mengikut peratus, contohnya **50% Subuh / 30% Salam / 20% AGL**.

   Selepas sahkan, **pindahkan wang sebenar sendiri**. Aplikasi tidak menyentuh akaun bank. Setiap minggu hanya boleh disahkan sekali.
8. **Tambah tabung baharu (Tetapan → Senarai Tabung → + Tambah Tabung):** isi nama, tujuan, warna, baki sedia ada dan sasaran (pilihan). Boleh juga dikunci seperti Tabung Salam.
   - Tabung baharu bermula dengan **0%**. Laraskan **Peratus agihan tabung** supaya jumlahnya **100%** semula.
   - Tabung boleh ditukar nama atau warna, dikunci/dibuka, ditambah wang sendiri (**+ Tambah Simpanan**), atau diarkibkan (baki mesti RM 0 dahulu).
   - Tabung AGL ialah tabung modal perniagaan dan tidak boleh dikunci atau diarkibkan.
9. **Kaunter (POS):** Tetapan → **Kaunter (POS) & Menu** → **+ Tambah item menu** (nama, harga, kategori). Selepas ada menu, skrin Utama menunjukkan **🧾 Buka Kaunter**.
   - Sentuh item untuk tambah ke troli → **Bayar** → pilih Tunai / QR / Lain-lain → untuk tunai, masukkan wang diterima dan aplikasi kira **baki**.
   - Jumlah semua pesanan dimasukkan **automatik** ke Jualan Hari Ini. Tidak perlu taip jumlah harian lagi.
   - Jika jumlah manual sudah direkod lebih awal hari itu, ia disimpan sebagai pesanan #0 supaya tidak hilang atau dikira dua kali.
   - Pesanan yang salah: Kaunter → **Pesanan hari ini** → pilih pesanan → **Batalkan pesanan** (perlu sebab). Rekod kekal untuk semakan, tetapi tidak dikira dalam jualan.
   - **Kongsi resit** dihantar sebagai teks melalui WhatsApp.
   - Laporan bulanan menunjukkan **item terlaris** dan jualan **Tunai vs QR**. Laporan → **Pesanan Kaunter (CSV)** untuk Excel.
   - **Item terlaris ikut hari:** dalam Laporan → bahagian Kaunter, sentuh butang tarikh (*Sebulan · 4 Dis · 3 Dis…*) untuk lihat item terjual pada hari itu sahaja.
   - **Kaunter → tab Pesanan** menunjukkan *Item terjual hari ini*. Di **Kalendar**, sentuh mana-mana tarikh untuk lihat item terjual hari itu.
   - Tukar harga hanya memberi kesan kepada pesanan baharu.
10. **Add-on (cheese, sos extra):** tambah sebagai item menu dalam kategori **"Tambahan"**, cth. *Cheese RM1.00*. Sentuh hanya jika pelanggan mahu. Ia muncul sebagai baris berasingan dalam resit dan laporan.
11. **Pendapatan Sampingan** (cth. jual minyak terpakai): **+ Rekod Modal/Kos → Pendapatan Lain**, atau tab Rekod → **+ Pendapatan sampingan**. Pilih atau taip sumber, isi jumlah dan Simpan.
    - Dicatat **berasingan** daripada jualan makanan, jadi purata jualan harian kekal tepat.
    - Termasuk dalam **Lebihan Tunai** dan **agihan mingguan** (dibahagi ke tabung seperti jualan).
    - Laporan bulanan menunjukkan jumlah ikut sumber, dan CSV ringkasan bulanan ada lajur *Pendapatan Sampingan*.
12. **Giliran (ganti buku order):** bila pelanggan order bertubi-tubi:
    - Sentuh item → tekan **Order (bayar nanti)** di bar bawah. Pesanan dapat nombor **#1, #2, #3…** dan terus masuk giliran. Terus ambil order pelanggan seterusnya.
    - Jika pelanggan bayar terus → tekan **Bayar**. Pesanan tetap masuk giliran untuk disiapkan.
    - Tab **Giliran** di Kaunter: pesanan paling lama di atas, dengan item, minit menunggu dan status **Belum bayar / Sudah bayar**. Pesanan lebih 15 minit ditanda merah.
    - Selepas siap → **✔ Selesai** (atau **Bayar & Selesai** jika belum bayar). Pesanan hilang dari giliran tetapi kekal dalam rekod.
    - Catatan pesanan (cth. *tak pedas*, *bungkus*): sentuh troli → isi **Catatan pesanan**.
    - **Hanya pesanan yang sudah dibayar dikira sebagai jualan.** Pesanan "bayar nanti" yang belum dibayar dari hari sebelumnya akan diberi amaran di skrin Utama.
    - Boleh dimatikan di Tetapan → Kaunter (POS) & Menu jika tidak diperlukan.
13. **Pilihan cepat (Pedas, Extra pedas, Tak pedas, Tak gunting, Bungkus):** di skrin Kaunter, sentuh item kemudian sentuh pilihan. Pilihan melekat pada item yang baru ditekan, tanpa menaip dan tanpa harga.
    - Contoh 2 ayam berbeza: *Ayam Besar → Extra pedas*, kemudian *Ayam Besar → Tak pedas*. Ia jadi dua baris berasingan.
    - Hanya satu tahap pedas setiap item. Sentuh pilihan sekali lagi untuk buang.
    - Giliran, resit dan senarai pesanan menunjukkan pilihan dengan jelas.
    - Tambah atau buang pilihan di **Tetapan → Kaunter (POS) & Menu → Pilihan cepat**.
    - Item menu boleh berharga **RM0.00** jika perlu (cth. sos percuma).
14. **Kalendar (tab Rekod):** hijau = Berniaga, kelabu = Cuti, oren = Belum direkod, biru = Pembelian stok. Sentuh mana-mana tarikh untuk rekod, edit atau lihat butiran.

**Contoh pengiraan:** jualan RM2,000, belanja RM800 → Subuh RM600, Salam RM360, simpanan tambahan AGL RM240, pemulihan modal RM800, jumlah ke Tabung AGL RM1,040. Jumlah keseluruhan RM2,000 ✔

---

## 4. Sandaran data (buat setiap minggu)

Tetapan → **💾 Buat sandaran** → pilih **Kongsi** dan simpan fail `.json` di **Google Drive**, atau hantar kepada diri sendiri melalui **WhatsApp**/e-mel. Aplikasi akan memberi peringatan selepas 7 hari.

- **Kenapa penting:** rekod disimpan dalam storan Chrome di telefon ini. Rekod akan **hilang** jika anda *Clear storage/data* Chrome atau laman ini, nyahpasang Chrome, reset telefon, atau telefon hilang.
- **Pulihkan / tukar telefon:** pasang aplikasi di telefon baharu (alamat yang sama) → lengkapkan persediaan (apa-apa nombor) → Tetapan → **📂 Pulihkan** → pilih fail `.json` → taip `PULIH`. Fail akan disemak dahulu sebelum data diganti.
- **Eksport:** Laporan → fail CSV (boleh dibuka terus dengan Excel atau Google Sheets). Laporan → **Cetak** untuk ringkasan bulanan (boleh disimpan sebagai PDF).

### Tentang PIN (sila baca)
PIN hanya **menyembunyikan paparan aplikasi** daripada orang lain. Ia **tidak menyulitkan (encrypt)** data. Sesiapa yang ada akses penuh kepada telefon yang tidak berkunci masih boleh membaca rekod. Gunakan kunci skrin telefon untuk perlindungan sebenar. PIN tidak disimpan dalam sandaran. Jika lupa PIN, satu-satunya cara ialah kosongkan data laman ini dan pulihkan daripada fail sandaran.

---

## 5. Kemas kini aplikasi tanpa kehilangan rekod

Rekod disimpan berasingan daripada fail aplikasi, jadi kemas kini tidak memadam rekod.

1. **Buat sandaran dahulu** (sebagai langkah berjaga-jaga).
2. Dalam repository `agl`, pergi ke **Add file → Upload files**, seret masuk fail baharu, kemudian **Commit changes**. Fail dengan nama sama akan diganti secara automatik.
3. Tunggu 5–10 minit. Kali seterusnya aplikasi dibuka dengan internet, bar emas **"Versi baharu tersedia"** akan muncul. Tekan bar itu untuk tukar ke versi baharu. Data anda kekal.
4. **Jangan** tukar alamat laman dan **jangan** padam repository. Jika terpaksa berpindah, buat sandaran dahulu dan pulihkan di alamat baharu.
5. Semak versi di **Tetapan → bawah sekali** (versi semasa: **v1.7.0**).

---

## 6. Cara nombor dikira (rujukan)

- **Lebihan Tunai** = jualan + pendapatan sampingan − belanja tunai perniagaan. Ia bukan semestinya untung bersih perakaunan sebenar, kerana stok boleh berbaki ke minggu berikutnya.
- **Inventori (pilihan)** (Tetapan → Inventori): masukkan nilai stok akhir bulan. Laporan akan menunjukkan kos barang dijual (COGS) dan *anggaran* untung sebenar. Peralatan tidak ditolak kerana ia aset. Belian tanpa kategori dianggap stok.
- Semua wang dikira dalam sen, jadi tiada ralat bundar. Pembahagian peratus sentiasa tepat sama dengan jumlah asal.
- Jika rugi pada minggu tertentu, tiada wang diagih, dan modal yang belum pulih dibawa ke minggu berikutnya. Tabung Salam (dan tabung berkunci lain) **tidak pernah** digunakan secara automatik untuk menampung kerugian.
- Jika rekod minggu yang sudah disahkan diubah, aplikasi akan beri amaran di tab Tabung. Anda boleh **Batal** agihan terkini dan sahkan semula.
- Perubahan peratus hanya terpakai untuk agihan akan datang. Minggu yang sudah disahkan kekal dengan peratus asal.
- Seminggu = Isnin hingga Ahad, waktu Malaysia (Asia/Kuala_Lumpur). Hari tanpa rekod dikira "Belum direkod", bukan cuti, dan tidak dimasukkan dalam purata jualan sehari.
- Hari sebelum tarikh mula guna tidak dikira sebagai "Belum direkod".

---

## 7. Ujian yang telah dibuat

- **149 semakan pengiraan kewangan** (termasuk Kaunter, giliran, pendapatan sampingan dan senarai item belian): contoh dalam spesifikasi, kerugian, modal tidak mencukupi, modal belum pulih dibawa ke minggu depan, jualan RM0, hari cuti & hari niaga fleksibel, edit & padam, halangan agihan berganda, perubahan peratus, pengeluaran, modal pemilik, belanja bulanan tetap, inventori, pengesahan sandaran, rekod bertarikh lampau dan tabung tambahan.
- **147 semakan dalam pelayar** (termasuk Kaunter, naik taraf pangkalan data dari versi lama tanpa kehilangan rekod) pada saiz skrin telefon Android: persediaan, rekod jualan, belian, amaran rekod berganda, pengeluaran, kunci Tabung Salam, kalendar, sahkan/batal agihan, data kekal selepas aplikasi ditutup, **guna tanpa internet**, eksport CSV, sandaran → padam → pulih, sandaran rosak ditolak, kunci PIN, data demo, mod gelap, tambah/kunci/arkib tabung baharu, dan tiada ralat aplikasi.
