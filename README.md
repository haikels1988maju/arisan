# Arisan Perumahan Bestari

Website dashboard publik untuk menampilkan daftar anggota dan rekap pembayaran arisan. Admin login untuk mengelola anggota serta status pembayaran.

## Teknologi
- React + Vite
- Supabase Database dan Authentication
- GitHub untuk menyimpan source code
- Vercel untuk hosting/deployment

## 1. Siapkan Supabase
1. Buat project baru di https://supabase.com.
2. Buka **SQL Editor**, lalu jalankan seluruh isi `supabase/schema.sql`.
3. Buka **Project Settings → API**. Salin Project URL dan `anon` public key.
4. Buat admin melalui **Authentication → Users → Add user** (email dan password admin).
5. Salin UUID user admin tersebut, lalu jalankan SQL berikut (ganti UUID):
   ```sql
   insert into public.admin_users (user_id)
   values ('UUID-USER-ADMIN');
   ```
6. Jangan pernah memasukkan `service_role` key ke website atau GitHub. Website hanya menggunakan `anon` key; aturan RLS membatasi perubahan data hanya untuk admin.

## 2. Jalankan website di komputer
Pastikan Node.js versi 18 atau lebih baru sudah terpasang.

```bash
npm install
cp .env.example .env
```

Isi `.env`:
```env
VITE_SUPABASE_URL=https://PROJECT_ID.supabase.co
VITE_SUPABASE_ANON_KEY=ANON_PUBLIC_KEY
```

Kemudian:
```bash
npm run dev
```
Buka alamat lokal yang ditampilkan Vite, biasanya `http://localhost:5173`.

## 3. Upload ke GitHub
1. Buat repository baru, misalnya `arisan-perumahan-bestari`.
2. Upload seluruh isi folder project ini ke repository (jangan upload file `.env`).
3. Pastikan repository sudah berisi `package.json`, `src/`, dan `supabase/schema.sql`.

## 4. Deploy ke Vercel
1. Buka https://vercel.com dan pilih **Add New → Project**.
2. Import repository GitHub tadi.
3. Framework preset: **Vite**.
4. Tambahkan Environment Variables:
   - `VITE_SUPABASE_URL` = Project URL Supabase
   - `VITE_SUPABASE_ANON_KEY` = anon public key Supabase
5. Klik **Deploy**. Vercel akan memberikan alamat website publik.
6. Setiap perubahan yang di-push ke GitHub akan memicu deployment ulang.

## 5. Cara mengelola data
- Pengunjung dapat melihat daftar anggota, status penerima arisan, dan rekap pembayaran.
- Admin pilih **Login Admin** pada menu samping.
- Admin dapat menambah/mengedit/menghapus anggota dan mengatur status pembayaran per bulan.
- Ekspor rekap tersedia dalam format CSV yang dapat dibuka di Excel.

## Catatan penting tentang data awal
Nama 26 anggota dan penandaan penerima (baris berwarna merah pada gambar) dimasukkan sebagai data awal. Detail pembayaran September/Oktober, metode CASH/ATM, serta nilai kas yang pada gambar memakai sel gabungan tidak dimasukkan otomatis karena beberapa sel tidak dapat dipetakan secara pasti ke tiap anggota. Admin dapat mengisi dan memverifikasinya melalui halaman Pembayaran setelah website terhubung.

## Struktur folder
```text
arisan-bestari/
├── index.html
├── package.json
├── .env.example
├── README.md
├── src/
│   ├── main.jsx
│   └── style.css
└── supabase/
    └── schema.sql
```
