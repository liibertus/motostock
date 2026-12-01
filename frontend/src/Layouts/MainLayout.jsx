import { useState } from "react";
import { NavLink, Outlet, useNavigate, useLocation } from "react-router-dom";
import {
  LayoutGrid,
  TrendingUp,
  Package,
  Users,
  ShoppingBag,
  ArrowDownToLine,
  ArrowUpFromLine,
  Repeat,
  FileText,
  Receipt,
  LogOut,
  UserCircle2,
  Wrench,
  Menu,
  X,
} from "lucide-react";

const navLinkClass = ({ isActive }) =>
  `flex items-center gap-3 px-3.5 py-2.5 rounded-xl text-sm font-medium transition ${
    isActive
      ? "bg-slate-600/75 text-white shadow-sm"
      : "text-slate-200 hover:bg-white/10 hover:text-white"
  }`;

const subLinkClass = ({ isActive }) =>
  `flex items-center gap-3 pl-9 pr-3.5 py-2 rounded-xl text-sm transition ${
    isActive
      ? "bg-slate-600/65 text-white font-medium"
      : "text-slate-300 hover:bg-white/10 hover:text-white"
  }`;

const pageMeta = {
  "/dashboard": {
    title: "Dashboard",
    subtitle:
      "Selasa, 1 Desember 2026 | Ringkasan Stok & Prediksi Suku Cadang Motor",
  },
  "/forecasting": {
    title: "Forecasting",
    subtitle: "Selasa, 1 Desember 2026 | Prediksi Kebutuhan Stok Suku Cadang",
  },
  "/data-barang": {
    title: "Data Barang",
    subtitle: "Selasa, 1 Desember 2026 | Manajemen SKU & Stok Suku Cadang",
  },
  "/data-supplier": {
    title: "Data Supplier",
    subtitle: "Selasa, 1 Desember 2026 | Daftar Pemasok Suku Cadang Motor",
  },
  "/transaksi/pembelian": {
    title: "Pembelian",
    subtitle: "Selasa, 1 Desember 2026 | Pencatatan Restock & Barang Masuk",
  },
  "/transaksi/penjualan": {
    title: "Penjualan",
    subtitle: "Selasa, 1 Desember 2026 | Pencatatan Barang Keluar & Transaksi",
  },
  "/return-barang": {
    title: "Return Barang",
    subtitle:
      "Selasa, 1 Desember 2026 | Pengembalian & Pengecekan Barang Rusak",
  },
  "/laporan/pembelian": {
    title: "Laporan Pembelian",
    subtitle: "Selasa, 1 Desember 2026 | Rekapitulasi Transaksi Pembelian",
  },
  "/laporan/penjualan": {
    title: "Laporan Penjualan",
    subtitle: "Selasa, 1 Desember 2026 | Rekapitulasi Transaksi Penjualan",
  },
  "/bukti-transaksi": {
    title: "Bukti Transaksi",
    subtitle: "Selasa, 1 Desember 2026 | Arsip Nota & Struk Transaksi",
  },
};

export default function MainLayout() {
  const navigate = useNavigate();
  const location = useLocation();
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  const currentMeta = pageMeta[location.pathname] || {
    title: "Dashboard",
    subtitle:
      "Selasa, 1 Desember 2026 | Ringkasan Stok & Prediksi Suku Cadang Motor",
  };

  const handleLogout = () => {
    navigate("/login");
  };

  return (
    <div className="min-h-screen w-full bg-[#ECEEF2] p-3 sm:p-4 flex flex-col lg:flex-row gap-4">
      {/* Sidebar Desktop */}
      <aside className="hidden lg:flex w-64 shrink-0 bg-[#04132B] text-white rounded-3xl p-4 flex-col justify-between shadow-lg">
        <div className="space-y-4">
          <div className="flex items-center gap-3 pb-3.5 border-b border-white/15">
            <div className="w-10 h-10 rounded-full bg-[#FF7A1A] flex items-center justify-center text-white shrink-0">
              <Wrench className="w-5 h-5" />
            </div>
            <span className="text-xl font-extrabold tracking-tight text-white">
              MotoStock
            </span>
          </div>

          <nav className="space-y-1">
            <NavLink to="/dashboard" className={navLinkClass}>
              <span className="w-7 h-7 rounded-lg bg-[#FF7A1A] flex items-center justify-center text-white shrink-0">
                <LayoutGrid className="w-4 h-4" />
              </span>
              <span>Dashboard</span>
            </NavLink>

            <NavLink to="/forecasting" className={navLinkClass}>
              <span className="w-7 h-7 rounded-lg bg-[#FF7A1A] flex items-center justify-center text-white shrink-0">
                <TrendingUp className="w-4 h-4" />
              </span>
              <span>Forecasting</span>
            </NavLink>

            <NavLink to="/data-barang" className={navLinkClass}>
              <span className="w-7 h-7 rounded-lg bg-[#FF7A1A] flex items-center justify-center text-white shrink-0">
                <Package className="w-4 h-4" />
              </span>
              <span>Data Barang</span>
            </NavLink>

            <NavLink to="/data-supplier" className={navLinkClass}>
              <span className="w-7 h-7 rounded-lg bg-[#FF7A1A] flex items-center justify-center text-white shrink-0">
                <Users className="w-4 h-4" />
              </span>
              <span>Data Supplier</span>
            </NavLink>

            <div className="pt-1 space-y-1">
              <div className="flex items-center gap-3 px-3.5 py-2 rounded-xl text-sm font-medium text-slate-200">
                <span className="w-7 h-7 rounded-lg bg-[#FF7A1A] flex items-center justify-center text-white shrink-0">
                  <ShoppingBag className="w-4 h-4" />
                </span>
                <span>Transaksi</span>
              </div>

              <NavLink to="/transaksi/pembelian" className={subLinkClass}>
                <span className="w-6 h-6 rounded-md bg-[#FF7A1A] flex items-center justify-center text-white shrink-0">
                  <ArrowDownToLine className="w-3.5 h-3.5" />
                </span>
                <span>Pembelian</span>
              </NavLink>

              <NavLink to="/transaksi/penjualan" className={subLinkClass}>
                <span className="w-6 h-6 rounded-md bg-[#FF7A1A] flex items-center justify-center text-white shrink-0">
                  <ArrowUpFromLine className="w-3.5 h-3.5" />
                </span>
                <span>Penjualan</span>
              </NavLink>
            </div>

            <NavLink to="/return-barang" className={navLinkClass}>
              <span className="w-7 h-7 rounded-lg bg-[#FF7A1A] flex items-center justify-center text-white shrink-0">
                <Repeat className="w-4 h-4" />
              </span>
              <span>Return Barang</span>
            </NavLink>

            <div className="pt-1 space-y-1">
              <div className="flex items-center gap-3 px-3.5 py-2 rounded-xl text-sm font-medium text-slate-200">
                <span className="w-7 h-7 rounded-lg bg-[#FF7A1A] flex items-center justify-center text-white shrink-0">
                  <FileText className="w-4 h-4" />
                </span>
                <span>Laporan</span>
              </div>

              <NavLink to="/laporan/pembelian" className={subLinkClass}>
                <span className="w-6 h-6 rounded-md bg-[#FF7A1A] flex items-center justify-center text-white shrink-0">
                  <FileText className="w-3.5 h-3.5" />
                </span>
                <span>Laporan Pembelian</span>
              </NavLink>

              <NavLink to="/laporan/penjualan" className={subLinkClass}>
                <span className="w-6 h-6 rounded-md bg-[#FF7A1A] flex items-center justify-center text-white shrink-0">
                  <FileText className="w-3.5 h-3.5" />
                </span>
                <span>Laporan Penjualan</span>
              </NavLink>
            </div>

            <NavLink to="/bukti-transaksi" className={navLinkClass}>
              <span className="w-7 h-7 rounded-lg bg-[#FF7A1A] flex items-center justify-center text-white shrink-0">
                <Receipt className="w-4 h-4" />
              </span>
              <span>Bukti Transaksi</span>
            </NavLink>
          </nav>
        </div>

        <div className="pt-4 mt-4 border-t border-white/10">
          <button
            type="button"
            onClick={handleLogout}
            className="w-full flex items-center justify-center gap-2.5 bg-[#FF7A1A] hover:bg-[#e5680e] text-white font-semibold text-sm py-2.5 px-4 rounded-xl shadow transition cursor-pointer"
          >
            <LogOut className="w-4 h-4" />
            <span>Logout</span>
          </button>
        </div>
      </aside>

      {/* Drawer Sidebar Mobile */}
      {mobileMenuOpen && (
        <div className="fixed inset-0 z-50 lg:hidden flex">
          <div
            className="fixed inset-0 bg-black/40"
            onClick={() => setMobileMenuOpen(false)}
          />
          <aside className="relative z-10 w-64 max-w-[80vw] h-full bg-[#04132B] text-white rounded-r-3xl p-4 flex flex-col justify-between shadow-2xl">
            <div className="space-y-4">
              <div className="flex items-center justify-between pb-3.5 border-b border-white/15">
                <div className="flex items-center gap-2.5">
                  <div className="w-9 h-9 rounded-full bg-[#FF7A1A] flex items-center justify-center text-white">
                    <Wrench className="w-4 h-4" />
                  </div>
                  <span className="text-lg font-extrabold text-white">
                    MotoStock
                  </span>
                </div>
                <button
                  type="button"
                  onClick={() => setMobileMenuOpen(false)}
                  className="p-1.5 rounded-lg text-slate-300 hover:bg-white/10"
                  aria-label="Tutup Menu"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>

              <nav className="space-y-1">
                <NavLink
                  to="/dashboard"
                  onClick={() => setMobileMenuOpen(false)}
                  className={navLinkClass}
                >
                  <LayoutGrid className="w-4 h-4 text-[#FF7A1A]" />
                  <span>Dashboard</span>
                </NavLink>
                <NavLink
                  to="/forecasting"
                  onClick={() => setMobileMenuOpen(false)}
                  className={navLinkClass}
                >
                  <TrendingUp className="w-4 h-4 text-[#FF7A1A]" />
                  <span>Forecasting</span>
                </NavLink>
                <NavLink
                  to="/data-barang"
                  onClick={() => setMobileMenuOpen(false)}
                  className={navLinkClass}
                >
                  <Package className="w-4 h-4 text-[#FF7A1A]" />
                  <span>Data Barang</span>
                </NavLink>
                <NavLink
                  to="/data-supplier"
                  onClick={() => setMobileMenuOpen(false)}
                  className={navLinkClass}
                >
                  <Users className="w-4 h-4 text-[#FF7A1A]" />
                  <span>Data Supplier</span>
                </NavLink>
                <NavLink
                  to="/transaksi/pembelian"
                  onClick={() => setMobileMenuOpen(false)}
                  className={subLinkClass}
                >
                  <span>Pembelian</span>
                </NavLink>
                <NavLink
                  to="/transaksi/penjualan"
                  onClick={() => setMobileMenuOpen(false)}
                  className={subLinkClass}
                >
                  <span>Penjualan</span>
                </NavLink>
                <NavLink
                  to="/return-barang"
                  onClick={() => setMobileMenuOpen(false)}
                  className={navLinkClass}
                >
                  <Repeat className="w-4 h-4 text-[#FF7A1A]" />
                  <span>Return Barang</span>
                </NavLink>
                <NavLink
                  to="/laporan/pembelian"
                  onClick={() => setMobileMenuOpen(false)}
                  className={subLinkClass}
                >
                  <span>Laporan Pembelian</span>
                </NavLink>
                <NavLink
                  to="/laporan/penjualan"
                  onClick={() => setMobileMenuOpen(false)}
                  className={subLinkClass}
                >
                  <span>Laporan Penjualan</span>
                </NavLink>
                <NavLink
                  to="/bukti-transaksi"
                  onClick={() => setMobileMenuOpen(false)}
                  className={navLinkClass}
                >
                  <Receipt className="w-4 h-4 text-[#FF7A1A]" />
                  <span>Bukti Transaksi</span>
                </NavLink>
              </nav>
            </div>

            <button
              type="button"
              onClick={handleLogout}
              className="w-full flex items-center justify-center gap-2 bg-[#FF7A1A] hover:bg-[#e5680e] text-white font-semibold text-sm py-2.5 px-4 rounded-xl shadow transition cursor-pointer"
            >
              <LogOut className="w-4 h-4" />
              <span>Logout</span>
            </button>
          </aside>
        </div>
      )}

      {/* Area Kanan: Header, Konten Outlet, dan Footer */}
      <div className="flex-1 min-w-0 flex flex-col gap-4">
        <header className="bg-white rounded-2xl px-5 sm:px-7 py-4 shadow-sm border border-slate-200/70 flex items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={() => setMobileMenuOpen(true)}
              className="lg:hidden p-2 rounded-xl border border-slate-200 text-slate-700 hover:bg-slate-50"
              aria-label="Buka Menu"
            >
              <Menu className="w-5 h-5" />
            </button>

            <div>
              <h1 className="text-xl sm:text-2xl font-bold text-[#04132B] leading-tight">
                {currentMeta.title}
              </h1>
              <p className="text-xs text-slate-500 mt-0.5">
                {currentMeta.subtitle}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2 text-xs sm:text-sm font-medium text-slate-700 shrink-0">
            <UserCircle2 className="w-5 h-5 text-[#FF7A1A]" />
            <span>Rifa</span>
            <span className="text-slate-400">|</span>
            <span className="text-slate-600 hidden sm:inline">
              Admin Gudang
            </span>
          </div>
        </header>

        <main className="flex-1 min-w-0">
          <Outlet />
        </main>

        <footer className="bg-white rounded-2xl px-5 sm:px-7 py-3 shadow-sm border border-slate-200/70 flex flex-col sm:flex-row items-center justify-between gap-2 text-xs text-slate-500">
          <span>
            2026 MotoStock - Sistem Manajemen Stok & Prediksi Suku Cadang Motor
          </span>
          <span>Admin Gudang - Kota Padang</span>
        </footer>
      </div>
    </div>
  );
}
