# MotoStock

**MotoStock** adalah aplikasi web manajemen inventori suku cadang motor yang dilengkapi peringatan dini stok menipis (*Low-Stock Alert*), prediksi kebutuhan stok (*Forecasting*), pengelolaan retur barang, serta cetak bukti transaksi PDF.

## Tujuan Proyek

1. **Mencegah Kehabisan Stok (*Stock-Out*):** Memberikan peringatan otomatis saat stok suku cadang menyentuh batas minimum.
2. **Perencanaan *Restock* Terukur:** Memprediksi estimasi sisa hari stok bertahan dan rekomendasi jumlah pemesanan ulang.
3. **Akurasi Data & Auditabilitas:** Menjaga catatan arus barang masuk, keluar, dan retur bebas selisih lengkap dengan bukti transaksi bernomor referensi unik.

## Teknologi yang Digunakan

* **Frontend:** React.js, Vite, Tailwind CSS, React Router DOM, Axios, Recharts, Lucide React
* **Backend:** Node.js, Express.js, Prisma ORM, JWT, Zod
* **Database & Pengujian:** MySQL (XAMPP), Postman

## Panduan Instalasi & Menjalankan di Lokal

### Prasyarat
* Node.js & npm
* XAMPP (layanan MySQL aktif di port `3306`)
* Git

### 1. Clone Repositori
```bash
git clone https://github.com/liibertus/motostock.git
cd motostock
```

### 2. Menjalankan Backend
```bash
cd backend
npm install
cp .env.example .env
```
Sesuaikan `DATABASE_URL` di file `backend/.env` dengan MySQL lokal, lalu jalankan:
```bash
npx prisma migrate dev --name init
node prisma/seed.js
npm run dev
```
Server Backend berjalan di `http://localhost:5000`.

### 3. Menjalankan Frontend
Buka terminal baru dari folder root `motostock/`:
```bash
cd frontend
npm install
cp .env.example .env
npm run dev
```
Aplikasi Frontend berjalan di `http://localhost:5173`.

## Tim Pengembang (Bug Hunters from Padang with Mentawai)

* **Libertus** — *Team Leader & Backend Developer*
* **Fatir Albar** — *Frontend & QA*
* **Rifa Febria Rahma** — *Frontend & UI/UX*