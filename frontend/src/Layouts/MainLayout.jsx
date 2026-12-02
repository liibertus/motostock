import { useState } from "react";
<<<<<<< HEAD
import { Outlet } from "react-router-dom";
import Sidebar from "../components/layout/Sidebar";
import Header from "../components/layout/Header";
import Footer from "../components/layout/Footer";
=======
import {
  Link,
  NavLink,
  Outlet,
  useLocation,
  useNavigate,
} from "react-router-dom";
import { toast } from "sonner";
import {
  ArrowDownToLine,
  ArrowUpFromLine,
  ChevronDown,
  FileText,
  LayoutGrid,
  LogOut,
  Menu,
  Package,
  Receipt,
  Repeat,
  Settings,
  ShoppingBag,
  TrendingUp,
  UserCircle2,
  Users,
  Wrench,
  X,
} from "lucide-react";
import { useAuth } from "../context/AuthContext";
import logoMotoStock from "../assets/logo-motostock.jpg";

const navLinkClass = ({ isActive }) =>
  `flex items-center gap-3 px-3.5 py-2.5 rounded-xl text-sm font-medium transition duration-200 ${
    isActive
      ? "bg-slate-600/75 text-white shadow-sm"
      : "text-slate-200 hover:bg-white/10 hover:text-white"
  }`;

const subLinkClass = ({ isActive }) =>
  `group flex items-center justify-between pl-4 pr-3 py-2 rounded-xl text-sm transition duration-200 ${
    isActive
      ? "bg-[#FF7A1A]/20 text-white font-semibold border-l-2 border-[#FF7A1A]"
      : "text-slate-300 hover:bg-white/10 hover:text-white"
  }`;

const PAGE_META = {
  "/dashboard": {
    title: "Dashboard",
    subtitle: "Ringkasan Stok & Prediksi Suku Cadang Motor",
  },
  "/forecasting": {
    title: "Forecasting",
    subtitle: "Prediksi Kebutuhan Stok & Rekomendasi Restock (Moving Average)",
  },
  "/data-barang": {
    title: "Data Barang",
    subtitle: "Manajemen SKU & Stok Suku Cadang",
  },
  "/data-supplier": {
    title: "Data Supplier",
    subtitle: "Daftar Pemasok Suku Cadang Motor",
  },
  "/transaksi/pembelian": {
    title: "Pembelian",
    subtitle: "Pencatatan Restock & Barang Masuk",
  },
  "/transaksi/penjualan": {
    title: "Penjualan",
    subtitle: "Pencatatan Barang Keluar & Transaksi",
  },
  "/return-barang": {
    title: "Return Barang",
    subtitle: "Pengembalian & Pengecekan Barang Rusak",
  },
  "/laporan/pembelian": {
    title: "Laporan Pembelian",
    subtitle: "Rekapitulasi Transaksi Pembelian",
  },
  "/laporan/penjualan": {
    title: "Laporan Penjualan",
    subtitle: "Rekapitulasi Transaksi Penjualan",
  },
  "/bukti-transaksi": {
    title: "Bukti Transaksi",
    subtitle: "Arsip Nota & Struk Transaksi",
  },
  "/pengaturan": {
    title: "Pengaturan",
    subtitle: "Preferensi Antarmuka, Tema & Konfigurasi Sistem",
  },
  "/profil": {
    title: "Profil",
    subtitle: "Informasi Akun, Hak Akses & Aktivitas Terbaru",
  },
};

const TODAY_LABEL = new Intl.DateTimeFormat("id-ID", {
  weekday: "long",
  day: "numeric",
  month: "long",
  year: "numeric",
}).format(new Date());

function BrandLogo({ size = "lg" }) {
  const boxClass =
    size === "lg" ? "w-11 h-11 text-white shadow-sm" : "w-10 h-10 text-white";
  const iconClass =
    size === "lg" ? "w-5 h-5 text-[#FF7A1A]" : "w-4 h-4 text-[#FF7A1A]";

  return (
    <div
      className={`${boxClass} rounded-full bg-[#04132B] flex items-center justify-center overflow-hidden shrink-0 ring-1 ring-white/15`}
    >
      {logoMotoStock ? (
        <img
          src={logoMotoStock}
          alt="Logo MotoStock"
          className="w-full h-full object-cover"
        />
      ) : (
        <Wrench className={iconClass} />
      )}
    </div>
  );
}

function NavIcon({ icon: Icon, isMobile }) {
  if (isMobile) {
    return <Icon className="w-4 h-4 text-[#FF7A1A] shrink-0" />;
  }
  return (
    <span className="w-7 h-7 rounded-lg bg-[#FF7A1A] flex items-center justify-center text-white shrink-0">
      <Icon className="w-4 h-4" />
    </span>
  );
}

function DropdownPanel({ isOpen, children }) {
  return (
    <div
      className={`grid transition-all duration-300 ease-out ${
        isOpen
          ? "grid-rows-[1fr] opacity-100 mt-1"
          : "grid-rows-[0fr] opacity-0"
      }`}
    >
      <div className="overflow-hidden">
        <div className="ml-6 pl-2.5 border-l border-white/15 space-y-1 py-0.5">
          {children}
        </div>
      </div>
    </div>
  );
}
>>>>>>> 6044c4a298e44241f38e743f942cdad071c6b09e

function SidebarNav({
  isMobile = false,
  onNavigate,
  isTransaksiRoute,
  isLaporanRoute,
  isTransaksiOpen,
  isLaporanOpen,
  toggleMenu,
}) {
  return (
    <nav className="space-y-1">
      <NavLink to="/dashboard" onClick={onNavigate} className={navLinkClass}>
        <NavIcon icon={LayoutGrid} isMobile={isMobile} />
        <span>Dashboard</span>
      </NavLink>

      <NavLink to="/forecasting" onClick={onNavigate} className={navLinkClass}>
        <NavIcon icon={TrendingUp} isMobile={isMobile} />
        <span>Forecasting</span>
      </NavLink>

      <NavLink to="/data-barang" onClick={onNavigate} className={navLinkClass}>
        <NavIcon icon={Package} isMobile={isMobile} />
        <span>Data Barang</span>
      </NavLink>

      <NavLink to="/data-supplier" onClick={onNavigate} className={navLinkClass}>
        <NavIcon icon={Users} isMobile={isMobile} />
        <span>Data Supplier</span>
      </NavLink>

      {/* Dropdown Transaksi */}
      <div className="pt-0.5">
        <button
          type="button"
          onClick={() => toggleMenu("transaksi")}
          aria-expanded={isTransaksiOpen}
          className={`w-full flex items-center justify-between px-3.5 py-2.5 rounded-xl text-sm font-medium transition duration-200 cursor-pointer ${
            isTransaksiRoute
              ? "bg-white/10 text-white"
              : "text-slate-200 hover:bg-white/10 hover:text-white"
          }`}
        >
          <span className="flex items-center gap-3">
            <NavIcon icon={ShoppingBag} isMobile={isMobile} />
            <span>Transaksi</span>
          </span>
          <ChevronDown
            className={`w-4 h-4 text-slate-300 transition-transform duration-300 ${
              isTransaksiOpen ? "rotate-180 text-[#FF7A1A]" : ""
            }`}
          />
        </button>

        <DropdownPanel isOpen={isTransaksiOpen}>
          <NavLink
            to="/transaksi/pembelian"
            onClick={onNavigate}
            className={subLinkClass}
          >
            {({ isActive }) => (
              <>
                <span className="flex items-center gap-2.5">
                  {!isMobile && (
                    <span className="w-6 h-6 rounded-md bg-[#FF7A1A] flex items-center justify-center text-white shrink-0">
                      <ArrowDownToLine className="w-3.5 h-3.5" />
                    </span>
                  )}
                  <span>Pembelian</span>
                </span>
                {!isMobile && isActive && (
                  <span className="w-1.5 h-1.5 rounded-full bg-[#FF7A1A]" />
                )}
              </>
            )}
          </NavLink>

          <NavLink
            to="/transaksi/penjualan"
            onClick={onNavigate}
            className={subLinkClass}
          >
            {({ isActive }) => (
              <>
                <span className="flex items-center gap-2.5">
                  {!isMobile && (
                    <span className="w-6 h-6 rounded-md bg-[#FF7A1A] flex items-center justify-center text-white shrink-0">
                      <ArrowUpFromLine className="w-3.5 h-3.5" />
                    </span>
                  )}
                  <span>Penjualan</span>
                </span>
                {!isMobile && isActive && (
                  <span className="w-1.5 h-1.5 rounded-full bg-[#FF7A1A]" />
                )}
              </>
            )}
          </NavLink>
        </DropdownPanel>
      </div>

      <NavLink to="/return-barang" onClick={onNavigate} className={navLinkClass}>
        <NavIcon icon={Repeat} isMobile={isMobile} />
        <span>Return Barang</span>
      </NavLink>

      {/* Dropdown Laporan */}
      <div className="pt-0.5">
        <button
          type="button"
          onClick={() => toggleMenu("laporan")}
          aria-expanded={isLaporanOpen}
          className={`w-full flex items-center justify-between px-3.5 py-2.5 rounded-xl text-sm font-medium transition duration-200 cursor-pointer ${
            isLaporanRoute
              ? "bg-white/10 text-white"
              : "text-slate-200 hover:bg-white/10 hover:text-white"
          }`}
        >
          <span className="flex items-center gap-3">
            <NavIcon icon={FileText} isMobile={isMobile} />
            <span>Laporan</span>
          </span>
          <ChevronDown
            className={`w-4 h-4 text-slate-300 transition-transform duration-300 ${
              isLaporanOpen ? "rotate-180 text-[#FF7A1A]" : ""
            }`}
          />
        </button>

        <DropdownPanel isOpen={isLaporanOpen}>
          <NavLink
            to="/laporan/pembelian"
            onClick={onNavigate}
            className={subLinkClass}
          >
            {({ isActive }) => (
              <>
                <span className="flex items-center gap-2.5">
                  {!isMobile && (
                    <span className="w-6 h-6 rounded-md bg-[#FF7A1A] flex items-center justify-center text-white shrink-0">
                      <FileText className="w-3.5 h-3.5" />
                    </span>
                  )}
                  <span>Laporan Pembelian</span>
                </span>
                {!isMobile && isActive && (
                  <span className="w-1.5 h-1.5 rounded-full bg-[#FF7A1A]" />
                )}
              </>
            )}
          </NavLink>

          <NavLink
            to="/laporan/penjualan"
            onClick={onNavigate}
            className={subLinkClass}
          >
            {({ isActive }) => (
              <>
                <span className="flex items-center gap-2.5">
                  {!isMobile && (
                    <span className="w-6 h-6 rounded-md bg-[#FF7A1A] flex items-center justify-center text-white shrink-0">
                      <FileText className="w-3.5 h-3.5" />
                    </span>
                  )}
                  <span>Laporan Penjualan</span>
                </span>
                {!isMobile && isActive && (
                  <span className="w-1.5 h-1.5 rounded-full bg-[#FF7A1A]" />
                )}
              </>
            )}
          </NavLink>
        </DropdownPanel>
      </div>

      <NavLink
        to="/bukti-transaksi"
        onClick={onNavigate}
        className={navLinkClass}
      >
        <NavIcon icon={Receipt} isMobile={isMobile} />
        <span>Bukti Transaksi</span>
      </NavLink>

      <NavLink to="/pengaturan" onClick={onNavigate} className={navLinkClass}>
        <NavIcon icon={Settings} isMobile={isMobile} />
        <span>Pengaturan</span>
      </NavLink>
    </nav>
  );
}

export default function MainLayout() {
<<<<<<< HEAD
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  return (
    <div className="min-h-screen lg:h-screen w-full bg-[#ECEEF2] p-3 sm:p-4 flex flex-col lg:flex-row gap-4 lg:overflow-hidden">
      <div className="lg:h-full shrink-0 flex">
        <Sidebar
          mobileMenuOpen={mobileMenuOpen}
          onCloseMobileMenu={() => setMobileMenuOpen(false)}
        />
      </div>

      <div className="flex-1 min-w-0 lg:h-full flex flex-col gap-4 lg:overflow-y-auto pr-0 lg:pr-1">
        <Header onOpenMobileMenu={() => setMobileMenuOpen(true)} />
=======
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [manualOpenMenus, setManualOpenMenus] = useState({
    transaksi: false,
    laporan: false,
  });

  const isTransaksiRoute = location.pathname.startsWith("/transaksi");
  const isLaporanRoute = location.pathname.startsWith("/laporan");
  const isTransaksiOpen = isTransaksiRoute || manualOpenMenus.transaksi;
  const isLaporanOpen = isLaporanRoute || manualOpenMenus.laporan;

  const toggleMenu = (key) => {
    if (key === "transaksi" && isTransaksiRoute) return;
    if (key === "laporan" && isLaporanRoute) return;
    setManualOpenMenus((prev) => ({ ...prev, [key]: !prev[key] }));
  };

  const currentMeta = PAGE_META[location.pathname] || PAGE_META["/dashboard"];

  const handleLogout = () => {
    logout();
    toast.success("Berhasil logout dari MotoStock.");
    navigate("/login", { replace: true });
  };

  const navProps = {
    isTransaksiRoute,
    isLaporanRoute,
    isTransaksiOpen,
    isLaporanOpen,
    toggleMenu,
  };

  return (
    <div className="min-h-screen w-full bg-[#ECEEF2] p-3 sm:p-4 flex flex-col lg:flex-row gap-4">
      {/* Sidebar Desktop */}
      <aside className="hidden lg:flex w-64 shrink-0 bg-[#04132B] text-white rounded-3xl p-4 flex-col justify-between shadow-lg">
        <div className="space-y-4">
          <div className="flex items-center gap-3 pb-3.5 border-b border-white/15">
            <BrandLogo size="lg" />
            <span className="text-xl font-extrabold tracking-tight text-white">
              MotoStock
            </span>
          </div>
          <SidebarNav {...navProps} />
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

      {/* Sidebar Mobile */}
      {mobileMenuOpen && (
        <div className="fixed inset-0 z-50 lg:hidden flex">
          <div
            className="fixed inset-0 bg-black/40"
            onClick={() => setMobileMenuOpen(false)}
          />
          <aside className="relative z-10 w-64 max-w-[80vw] h-full bg-[#04132B] text-white rounded-r-3xl p-4 flex flex-col justify-between shadow-2xl overflow-y-auto">
            <div className="space-y-4">
              <div className="flex items-center justify-between pb-3.5 border-b border-white/15">
                <div className="flex items-center gap-2.5">
                  <BrandLogo size="sm" />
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
              <SidebarNav
                {...navProps}
                isMobile
                onNavigate={() => setMobileMenuOpen(false)}
              />
            </div>

            <button
              type="button"
              onClick={handleLogout}
              className="w-full flex items-center justify-center gap-2 bg-[#FF7A1A] hover:bg-[#e5680e] text-white font-semibold text-sm py-2.5 px-4 rounded-xl shadow transition cursor-pointer mt-4"
            >
              <LogOut className="w-4 h-4" />
              <span>Logout</span>
            </button>
          </aside>
        </div>
      )}

      {/* Konten Utama */}
      <div className="flex-1 min-w-0 flex flex-col gap-4">
        <header className="sticky top-3 z-20 bg-white rounded-2xl px-5 sm:px-7 py-4 shadow-sm border border-slate-200/70 flex items-center justify-between gap-4">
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
                {TODAY_LABEL} | {currentMeta.subtitle}
              </p>
            </div>
          </div>

          <Link
            to="/profil"
            title="Buka Halaman Profil"
            className="flex items-center gap-2 px-3 py-1.5 rounded-xl text-xs sm:text-sm font-medium text-slate-700 hover:bg-slate-100/80 transition shrink-0 cursor-pointer"
          >
            <UserCircle2 className="w-5 h-5 text-[#FF7A1A]" />
            <span>{user?.full_name || "Pengguna"}</span>
            <span className="text-slate-400">|</span>
            <span className="text-slate-600 hidden sm:inline">
              {user?.role_label || "Admin Gudang"}
            </span>
          </Link>
        </header>
>>>>>>> 6044c4a298e44241f38e743f942cdad071c6b09e

        <main className="flex-1 min-w-0">
          <Outlet />
        </main>

<<<<<<< HEAD
        <Footer />
=======
        <footer className="bg-white rounded-2xl px-5 sm:px-7 py-3 shadow-sm border border-slate-200/70 flex flex-col sm:flex-row items-center justify-between gap-2 text-xs text-slate-500">
          <span>
            2026 MotoStock - Sistem Manajemen Stok & Prediksi Suku Cadang Motor
          </span>
          <span>{user?.role_label || "Admin Gudang"} - Kota Padang</span>
        </footer>
>>>>>>> 6044c4a298e44241f38e743f942cdad071c6b09e
      </div>
    </div>
  );
}