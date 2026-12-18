# BlueFlow — Personal Finance Tracker

Aplikasi web pengelola keuangan pribadi modern bergaya **Blue Liquid Glass** (iOS glassmorphism) yang dibangun dengan Next.js (App Router), TypeScript, Tailwind CSS, Lucide Icons, Recharts, dan Supabase (dengan fallback otomatis ke `localStorage` untuk Mode Preview).

## Fitur Utama

- **Blue Liquid Glass UI & PWA**: Desain mobile-first responsif dengan font **DM Sans**, format Rupiah Indonesia (`Rp 1.000.000`), bottom navigation bar glassmorphism, dan `manifest.json` untuk *Add to Home Screen*.
- **Dual Storage Layer**:
  - **Supabase Cloud**: Auth Email/Password dan PostgreSQL dengan Row Level Security (RLS).
  - **Local Preview Fallback**: Jika variabel `.env` Supabase belum diisi, aplikasi otomatis berjalan menggunakan `localStorage` beserta opsi **Coba Mode Demo** tanpa error.
- **Tanpa Data Dummy (Empty State)**: User baru langsung memulai dengan daftar Akun, Transaksi, dan Budget yang kosong, lengkap dengan empty state yang rapi dan arahan penambahan akun pertama.
- **Manajemen Akun & Investasi**:
  - Dukung tipe akun `Bank`, `E-Wallet`, `Cash`, dan `Investasi`.
  - Total Balance (Net Worth) dengan toggle sembunyikan saldo, rincian **Uang Likuid** vs **Aset Investasi**.
  - Fitur **Update Nilai Saat Ini** pada akun `Investasi` untuk menghitung Gain/Loss (Untung/Rugi) secara otomatis.
- **Catat Cepat Transaksi & Riwayat Lengkap**:
  - Tab `Pemasukan`, `Pengeluaran` (dengan pilihan metode `QRIS`, `Transfer`, `Cash`, `Lainnya`), dan `Transfer / Top-Up` (tidak mengganggu perhitungan pengeluaran bulanan).
  - Filter jenis transaksi, filter lanjutan (akun, kategori, metode bayar, bulan), pengelompokan tanggal, edit & hapus transaksi, serta **Export CSV**.
- **Anggaran Bulanan (Budget)**:
  - Ringkasan `Monthly Budget` dan progress bar per kategori (berubah warna oranye/merah saat mendekati atau melewati 100%).

---

## Menjalankan Secara Lokal

1. Salin `.env.example` menjadi `.env.local` (opsional — jika dilewati, aplikasi otomatis berjalan dalam **Mode Preview localStorage**):
   ```bash
   cp .env.example .env.local
   ```
2. Install dependensi dan jalankan server development:
   ```bash
   npm install
   npm run dev
   ```
3. Buka [http://localhost:3000](http://localhost:3000) di browser.

---

## Setup Supabase (Opsional untuk Mode Cloud)

1. Buat project baru di [Supabase](https://supabase.com).
2. Buka **SQL Editor** di dashboard Supabase, lalu salin dan jalankan seluruh isi file [`supabase-schema.sql`](./supabase-schema.sql).
3. Buka **Project Settings → API**, salin **Project URL** dan **anon public key**.
4. Isi ke `.env.local`:
   ```env
   NEXT_PUBLIC_SUPABASE_URL=https://xxxx.supabase.co
   NEXT_PUBLIC_SUPABASE_ANON_KEY=your-anon-key
   ```

---

## Langkah Push ke GitHub & Deploy ke Vercel

### 1. Push ke GitHub
```bash
git init
git add .
git commit -m "feat: initial BlueFlow personal finance tracker"
git branch -M main
git remote add origin https://github.com/<username>/<repo-name>.git
git push -u origin main
```

### 2. Deploy ke Vercel
1. Login ke [Vercel](https://vercel.com) dan klik **Add New → Project**.
2. Pilih repository GitHub yang baru saja di-push.
3. Pada bagian **Environment Variables**, tambahkan (jika menggunakan Supabase):
   - `NEXT_PUBLIC_SUPABASE_URL`
   - `NEXT_PUBLIC_SUPABASE_ANON_KEY`
   *(Jika belum diisi, aplikasi tetap berjalan lancar menggunakan Mode Preview `localStorage`).*
4. Klik **Deploy** — Vercel akan otomatis menjalankan `next build` dan menayangkan aplikasi Anda.
