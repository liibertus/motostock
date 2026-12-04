import { useState } from "react";
import { NavLink, useNavigate, useLocation } from "react-router-dom";
import { toast } from "sonner";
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
  UserCog,
  Settings,
  LogOut,
  Wrench,
  X,
  ChevronDown,
} from "lucide-react";
import logoMotoStock from "../../assets/logo-motostock.jpg";
import { useAuth } from "../../context/AuthContext";
import { useSettings } from "../../context/useSettings";

const navLinkClass = ({ isActive }) =>
  `flex items-center gap-3 px-3.5 py-2 rounded-xl text-sm font-medium transition duration-200 ${
    isActive
      ? "bg-slate-600/75 text-white shadow-sm"
      : "text-slate-200 hover:bg-white/10 hover:text-white"
  }`;

const subLinkClass = ({ isActive }) =>
  `group flex items-center justify-between px-3 py-1.5 rounded-xl text-[13px] whitespace-nowrap transition duration-200 ${
    isActive
      ? "bg-[#FF7A1A]/20 text-white font-semibold"
      : "text-slate-300 hover:bg-white/10 hover:text-white"
  }`;

function SectionLabel({ label }) {
  return (
    <p className="px-3.5 pt-3 pb-1 text-[10px] font-bold uppercase tracking-wider text-slate-400/90 select-none">
      {label}
    </p>
  );
}

function BrandLogo({ size = "lg" }) {
  const { settings } = useSettings();
  const activeLogo = settings.logoUrl || logoMotoStock;
  const boxClass =
    size === "lg" ? "w-11 h-11 text-white shadow-sm" : "w-10 h-10 text-white";
  const iconClass =
    size === "lg" ? "w-5 h-5 text-[#FF7A1A]" : "w-4 h-4 text-[#FF7A1A]";

  return (
    <div
      className={`${boxClass} rounded-full bg-[#04132B] flex items-center justify-center overflow-hidden shrink-0 ring-1 ring-white/15`}
    >
      {activeLogo ? (
        <img
          src={activeLogo}
          alt="Logo MotoStock"
          className="w-full h-full object-cover"
        />
      ) : (
        <Wrench className={iconClass} />
      )}
    </div>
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
        <div className="pl-2 space-y-1 py-0.5">{children}</div>
      </div>
    </div>
  );
}

export default function Sidebar({ mobileMenuOpen, onCloseMobileMenu }) {
  const navigate = useNavigate();
  const location = useLocation();
  const { user, logout } = useAuth() || {};
  const { settings, t } = useSettings();
  const isEnglish = settings?.system_language?.startsWith("English");

  const role = user?.role;
  const isAdmin = role === "admin";
  const isWarehouse = role === "warehouse";
  const isCashier = role === "cashier";

  const isTransaksiRoute = location.pathname.startsWith("/transaksi");
  const [manualOpenKey, setManualOpenKey] = useState(null);
  const isTransaksiOpen = isTransaksiRoute || manualOpenKey === "transaksi";

  const toggleMenu = (key) => {
    setManualOpenKey(isTransaksiOpen ? null : key);
  };

  const handleLogout = () => {
    logout?.();
    if (onCloseMobileMenu) {
      onCloseMobileMenu();
    }
    toast.success(t("logoutSuccess"));
    navigate("/login", { replace: true });
  };

  const navContent = (isMobile = false) => {
    const handleOtherNavClick = () => {
      setManualOpenKey(null);
      if (isMobile && onCloseMobileMenu) {
        onCloseMobileMenu();
      }
    };

    const handleSubNavClick = (groupKey) => {
      setManualOpenKey(groupKey);
      if (isMobile && onCloseMobileMenu) {
        onCloseMobileMenu();
      }
    };

    return (
      <nav className="space-y-0.5">
        <SectionLabel
          label={isEnglish ? "Overview & Analytics" : "Overview & Analitik"}
        />
        <NavLink to="/dashboard" onClick={handleOtherNavClick} className={navLinkClass}>
          <span className="w-7 h-7 rounded-lg bg-[#FF7A1A] flex items-center justify-center text-white shrink-0">
            <LayoutGrid className="w-4 h-4" />
          </span>
          <span>{t("navDashboard")}</span>
        </NavLink>

        {(isAdmin || isWarehouse) && (
          <NavLink to="/forecasting" onClick={handleOtherNavClick} className={navLinkClass}>
            <span className="w-7 h-7 rounded-lg bg-[#FF7A1A] flex items-center justify-center text-white shrink-0">
              <TrendingUp className="w-4 h-4" />
            </span>
            <span>{t("navForecasting")}</span>
          </NavLink>
        )}

        <SectionLabel label="Master Data" />
        <NavLink to="/data-barang" onClick={handleOtherNavClick} className={navLinkClass}>
          <span className="w-7 h-7 rounded-lg bg-[#FF7A1A] flex items-center justify-center text-white shrink-0">
            <Package className="w-4 h-4" />
          </span>
          <span>{t("navDataBarang")}</span>
        </NavLink>

        {(isAdmin || isWarehouse) && (
          <NavLink to="/data-supplier" onClick={handleOtherNavClick} className={navLinkClass}>
            <span className="w-7 h-7 rounded-lg bg-[#FF7A1A] flex items-center justify-center text-white shrink-0">
              <Users className="w-4 h-4" />
            </span>
            <span>{t("navDataSupplier")}</span>
          </NavLink>
        )}

        <SectionLabel
          label={isEnglish ? "Operations & Transactions" : "Operasional & Transaksi"}
        />
        <div>
          <button
            type="button"
            onClick={() => toggleMenu("transaksi")}
            aria-expanded={isTransaksiOpen}
            className={`w-full flex items-center justify-between px-3.5 py-2 rounded-xl text-sm font-medium transition duration-200 cursor-pointer ${
              isTransaksiRoute
                ? "bg-white/10 text-white"
                : "text-slate-200 hover:bg-white/10 hover:text-white"
            }`}
          >
            <span className="flex items-center gap-3">
              <span className="w-7 h-7 rounded-lg bg-[#FF7A1A] flex items-center justify-center text-white shrink-0">
                <ShoppingBag className="w-4 h-4" />
              </span>
              <span>{t("navTransaksi")}</span>
            </span>
            <ChevronDown
              className={`w-4 h-4 text-slate-300 transition-transform duration-300 ${
                isTransaksiOpen ? "rotate-180 text-[#FF7A1A]" : ""
              }`}
            />
          </button>

          <DropdownPanel isOpen={isTransaksiOpen}>
            {(isAdmin || isWarehouse) && (
              <NavLink
                to="/transaksi/pembelian"
                onClick={() => handleSubNavClick("transaksi")}
                className={subLinkClass}
              >
                {({ isActive }) => (
                  <>
                    <span className="flex items-center gap-2.5">
                      <span className="w-6 h-6 rounded-md bg-[#FF7A1A] flex items-center justify-center text-white shrink-0">
                        <ArrowDownToLine className="w-3.5 h-3.5" />
                      </span>
                      <span>{t("navTransaksiPembelian")}</span>
                    </span>
                    {isActive && <span className="w-1.5 h-1.5 rounded-full bg-[#FF7A1A] shrink-0" />}
                  </>
                )}
              </NavLink>
            )}

            {(isAdmin || isCashier) && (
              <NavLink
                to="/transaksi/penjualan"
                onClick={() => handleSubNavClick("transaksi")}
                className={subLinkClass}
              >
                {({ isActive }) => (
                  <>
                    <span className="flex items-center gap-2.5">
                      <span className="w-6 h-6 rounded-md bg-[#FF7A1A] flex items-center justify-center text-white shrink-0">
                        <ArrowUpFromLine className="w-3.5 h-3.5" />
                      </span>
                      <span>{t("navTransaksiPenjualan")}</span>
                    </span>
                    {isActive && <span className="w-1.5 h-1.5 rounded-full bg-[#FF7A1A] shrink-0" />}
                  </>
                )}
              </NavLink>
            )}

            {(isAdmin || isWarehouse) && (
              <NavLink
                to="/transaksi/riwayat-pembelian"
                onClick={() => handleSubNavClick("transaksi")}
                className={subLinkClass}
              >
                {({ isActive }) => (
                  <>
                    <span className="flex items-center gap-2.5">
                      <span className="w-6 h-6 rounded-md bg-[#FF7A1A] flex items-center justify-center text-white shrink-0">
                        <FileText className="w-3.5 h-3.5" />
                      </span>
                      <span>{isEnglish ? "Purchase History" : "Riwayat Pembelian"}</span>
                    </span>
                    {isActive && <span className="w-1.5 h-1.5 rounded-full bg-[#FF7A1A] shrink-0" />}
                  </>
                )}
              </NavLink>
            )}

            {(isAdmin || isCashier) && (
              <NavLink
                to="/transaksi/riwayat-penjualan"
                onClick={() => handleSubNavClick("transaksi")}
                className={subLinkClass}
              >
                {({ isActive }) => (
                  <>
                    <span className="flex items-center gap-2.5">
                      <span className="w-6 h-6 rounded-md bg-[#FF7A1A] flex items-center justify-center text-white shrink-0">
                        <FileText className="w-3.5 h-3.5" />
                      </span>
                      <span>{isEnglish ? "Sales History" : "Riwayat Penjualan"}</span>
                    </span>
                    {isActive && <span className="w-1.5 h-1.5 rounded-full bg-[#FF7A1A] shrink-0" />}
                  </>
                )}
              </NavLink>
            )}
          </DropdownPanel>
        </div>

        <NavLink to="/return-barang" onClick={handleOtherNavClick} className={navLinkClass}>
          <span className="w-7 h-7 rounded-lg bg-[#FF7A1A] flex items-center justify-center text-white shrink-0">
            <Repeat className="w-4 h-4" />
          </span>
          <span>{t("navReturnBarang")}</span>
        </NavLink>

        <SectionLabel
          label={isEnglish ? "Reports & Archives" : "Laporan & Arsip"}
        />
        {isAdmin && (
          <NavLink to="/laporan" onClick={handleOtherNavClick} className={navLinkClass}>
            <span className="w-7 h-7 rounded-lg bg-[#FF7A1A] flex items-center justify-center text-white shrink-0">
              <FileText className="w-4 h-4" />
            </span>
            <span>{t("navLaporan")}</span>
          </NavLink>
        )}

        <NavLink to="/history" onClick={handleOtherNavClick} className={navLinkClass}>
          <span className="w-7 h-7 rounded-lg bg-[#FF7A1A] flex items-center justify-center text-white shrink-0">
            <Receipt className="w-4 h-4" />
          </span>
          <span>{isEnglish ? "History & Audit" : "History"}</span>
        </NavLink>

        <SectionLabel label={isEnglish ? "System & Accounts" : "Sistem & Akun"} />
        {isAdmin && (
          <NavLink to="/manajemen-users" onClick={handleOtherNavClick} className={navLinkClass}>
            <span className="w-7 h-7 rounded-lg bg-[#FF7A1A] flex items-center justify-center text-white shrink-0">
              <UserCog className="w-4 h-4" />
            </span>
            <span>{isEnglish ? "User Management" : "Manajemen Users"}</span>
          </NavLink>
        )}

        <NavLink to="/pengaturan" onClick={handleOtherNavClick} className={navLinkClass}>
          <span className="w-7 h-7 rounded-lg bg-[#FF7A1A] flex items-center justify-center text-white shrink-0">
            <Settings className="w-4 h-4" />
          </span>
          <span>{t("navPengaturan")}</span>
        </NavLink>
      </nav>
    );
  };

  return (
    <>
      <aside className="hidden lg:flex w-64 h-full shrink-0 bg-[#04132B] text-white rounded-3xl p-4 flex-col justify-between shadow-lg overflow-hidden">
        <div className="flex items-center gap-3 pb-3.5 border-b border-white/15 shrink-0">
          <BrandLogo size="lg" />
          <span className="text-xl font-extrabold tracking-tight text-white">MotoStock</span>
        </div>

        <div className="flex-1 min-h-0 overflow-y-auto py-2 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
          {navContent(false)}
        </div>

        <div className="pt-4 border-t border-white/10 shrink-0">
          <button
            type="button"
            onClick={handleLogout}
            className="w-full flex items-center justify-center gap-2.5 bg-[#FF7A1A] hover:bg-[#e5680e] text-white font-semibold text-sm py-2.5 px-4 rounded-xl shadow transition cursor-pointer"
          >
            <LogOut className="w-4 h-4" />
            <span>{t("logout")}</span>
          </button>
        </div>
      </aside>

      {mobileMenuOpen && (
        <div className="fixed inset-0 z-50 lg:hidden flex">
          <div className="fixed inset-0 bg-black/40" onClick={onCloseMobileMenu} />
          <aside className="relative z-10 w-64 max-w-[80vw] h-full bg-[#04132B] text-white rounded-r-3xl p-4 flex flex-col justify-between shadow-2xl overflow-hidden">
            <div className="flex items-center justify-between pb-3.5 border-b border-white/15 shrink-0">
              <div className="flex items-center gap-2.5">
                <BrandLogo size="sm" />
                <span className="text-lg font-extrabold text-white">MotoStock</span>
              </div>
              <button
                type="button"
                onClick={onCloseMobileMenu}
                className="p-1.5 rounded-lg text-slate-300 hover:bg-white/10"
                aria-label="Tutup Menu"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="flex-1 min-h-0 overflow-y-auto py-2 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
              {navContent(true)}
            </div>

            <div className="pt-4 border-t border-white/10 shrink-0">
              <button
                type="button"
                onClick={handleLogout}
                className="w-full flex items-center justify-center gap-2 bg-[#FF7A1A] hover:bg-[#e5680e] text-white font-semibold text-sm py-2.5 px-4 rounded-xl shadow transition cursor-pointer"
              >
                <LogOut className="w-4 h-4" />
                <span>{t("logout")}</span>
              </button>
            </div>
          </aside>
        </div>
      )}
    </>
  );
}