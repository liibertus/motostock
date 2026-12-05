# MotoStock

**MotoStock** adalah aplikasi web manajemen inventori suku cadang motor yang dilengkapi peringatan dini stok menipis (*Low-Stock Alert*), prediksi kebutuhan stok (*Forecasting*), pengelolaan retur barang, serta cetak bukti transaksi PDF.

## Preview Aplikasi

<p align="center">
  <img src="docs/dashboard.png" alt="Dashboard MotoStock" width="100%" />
</p>

<table>
  <tr>
    <td align="center"><strong>Forecasting</strong><br /><img src="docs/forecasting.png" alt="Forecasting" width="420" /></td>
    <td align="center"><strong>Data Barang</strong><br /><img src="docs/data-barang.png" alt="Data Barang" width="420" /></td>
  </tr>
  <tr>
    <td align="center"><strong>Transaksi POS</strong><br /><img src="docs/transaksi-pos.png" alt="Transaksi POS" width="420" /></td>
    <td align="center"><strong>Cetak Struk</strong><br /><img src="docs/struk.png" alt="Struk Transaksi" width="420" /></td>
  </tr>
  <tr>
    <td align="center"><strong>Return Barang</strong><br /><img src="docs/return-barang.png" alt="Return Barang" width="420" /></td>
    <td align="center"><strong>Laporan Keuangan</strong><br /><img src="docs/laporan-keuangan.png" alt="Laporan Keuangan" width="420" /></td>
  </tr>
</table>

## Tujuan Proyek

1. **Mencegah Kehabisan Stok (*Stock-Out*):** Memberikan peringatan otomatis saat stok suku cadang menyentuh batas minimum.
2. **Perencanaan *Restock* Terukur:** Memprediksi estimasi sisa hari stok bertahan dan rekomendasi jumlah pemesanan ulang.
3. **Akurasi Data & Auditabilitas:** Menjaga catatan arus barang masuk, keluar, dan retur bebas selisih lengkap dengan bukti transaksi bernomor referensi unik.

## Teknologi yang Digunakan

- **Frontend:** React.js, Vite, Tailwind CSS, React Router DOM, Axios, Recharts, Lucide React
- **Backend:** Node.js, Express.js, Prisma ORM, JWT, Zod
- **Database & Pengujian:** MySQL (XAMPP), Postman

## Panduan Instalasi & Menjalankan di Lokal

### Prasyarat
- Node.js & npm
- XAMPP (layanan MySQL aktif di port `3306`)
- Git

### 1. Clone Repositori
```bash
git clone [https://github.com/liibertus/motostock.git](https://github.com/liibertus/motostock.git)
cd motostock