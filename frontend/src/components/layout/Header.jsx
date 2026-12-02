import { useAuth } from "../../context/AuthContext";
import { Link, useLocation } from "react-router-dom";
import { Menu, UserCircle2 } from "lucide-react";

const pageTitles = {
  "/dashboard": "Dashboard",
  "/forecasting": "Forecasting",
  "/data-barang": "Data Barang",
  "/data-supplier": "Data Supplier",
  "/transaksi/pembelian": "Transaksi Pembelian",
  "/transaksi/penjualan": "Transaksi Penjualan",
  "/return-barang": "Return Barang",
  "/laporan/pembelian": "Laporan Pembelian",
  "/laporan/penjualan": "Laporan Penjualan",
  "/bukti-transaksi": "Bukti Transaksi",
  "/pengaturan": "Pengaturan",
  "/profil": "Profil",
};

const pageDescriptions = {
  "/dashboard": "Ringkasan Stok & Prediksi Suku Cadang Motor",
  "/forecasting":
    "Prediksi Kebutuhan Stok & Rekomendasi Restock (Moving Average)",
  "/data-barang": "Manajemen SKU & Stok Suku Cadang",
  "/data-supplier": "Daftar Pemasok Suku Cadang Motor",
  "/transaksi/pembelian": "Pencatatan Restock & Barang Masuk",
  "/transaksi/penjualan": "Pencatatan Barang Keluar & Transaksi",
  "/return-barang": "Pengembalian & Pengecekan Barang Rusak",
  "/laporan/pembelian": "Rekapitulasi Transaksi Pembelian",
  "/laporan/penjualan": "Rekapitulasi Transaksi Penjualan",
  "/bukti-transaksi": "Arsip Nota & Struk Transaksi",
  "/pengaturan": "Preferensi Tampilan & Sistem MotoStock",
  "/profil": "Informasi Akun & Aktivitas Pengguna",
};

function formatTanggalDinamis(date = new Date()) {
  const formatted = new Intl.DateTimeFormat("id-ID", {
    weekday: "long",
    day: "numeric",
    month: "long",
    year: "numeric",
  }).format(date);

  return formatted.charAt(0).toUpperCase() + formatted.slice(1);
}

export default function Header({ onOpenMobileMenu }) {
  const { user } = useAuth();
  const location = useLocation();

  const tanggalHariIni = formatTanggalDinamis();
  const title = pageTitles[location.pathname] || "Dashboard";
  const description =
    pageDescriptions[location.pathname] ||
    "Ringkasan Stok & Prediksi Suku Cadang Motor";
  const subtitle = `${tanggalHariIni} | ${description}`;

  return (
    <header className="shrink-0 bg-white rounded-2xl px-5 sm:px-7 py-4 shadow-sm border border-slate-200/70 flex items-center justify-between gap-4">
      <div className="flex items-center gap-3 min-w-0">
        <button
          type="button"
          onClick={onOpenMobileMenu}
          className="lg:hidden p-2 rounded-xl border border-slate-200 text-slate-700 hover:bg-slate-50 shrink-0"
          aria-label="Buka Menu"
        >
          <Menu className="w-5 h-5" />
        </button>

        <div className="min-w-0">
          <h1 className="text-xl sm:text-2xl font-bold text-[#04132B] leading-tight truncate">
            {title}
          </h1>
          <p className="text-xs text-slate-500 mt-0.5 truncate">{subtitle}</p>
        </div>
      </div>

      <Link
        to="/profil"
        title="Buka Halaman Profil"
        className="flex items-center gap-2 px-3 py-1.5 rounded-xl text-xs sm:text-sm font-medium text-slate-700 hover:bg-slate-100/80 transition shrink-0 cursor-pointer"
      >
        <UserCircle2 className="w-5 h-5 text-[#FF7A1A] shrink-0" />
        <span>{user?.full_name || "Pengguna"}</span>
        <span className="text-slate-400">|</span>
        <span className="text-slate-600 hidden sm:inline">{user?.role_label || "Admin Gudang"}</span>
      </Link>
    </header>
  );
}
