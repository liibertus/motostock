import { useEffect } from "react";
import {
  BrowserRouter,
  Routes,
  Route,
  Navigate,
  Outlet,
  useLocation,
} from "react-router-dom";
import { Toaster } from "sonner";
import MainLayout from "./Layouts/MainLayout";
import { InventoryProvider } from "./context/InventoryContext";
import { SettingsProvider } from "./context/SettingsContext";
import Dashboard from "./pages/Dashboard";
import Forecasting from "./pages/Forecasting";
import DataBarang from "./pages/DataBarang";
import DataSupplier from "./pages/DataSupplier";
import TransaksiPembelian from "./pages/TransaksiPembelian";
import TransaksiPenjualan from "./pages/TransaksiPenjualan";
import RiwayatPembelian from "./pages/RiwayatPembelian";
import RiwayatPenjualan from "./pages/RiwayatPenjualan";
import ReturnBarang from "./pages/ReturnBarang";
import RiwayatReturn from "./pages/RiwayatReturn";
import Laporan from "./pages/Laporan";
import History from "./pages/History";
import Login from "./pages/Login";

import { AuthProvider, useAuth } from "./context/AuthContext";
import ProtectedRoute from "./routes/ProtectedRoute";
import Register from "./pages/Register";
import Pengaturan from "./pages/Pengaturan";
import Profil from "./pages/Profil";
import ManajemenUsers from "./pages/ManajemenUsers";

const PAGE_TITLES = {
  "/login": "Login",
  "/register": "Register",
  "/dashboard": "Dashboard",
  "/forecasting": "Forecasting",
  "/data-barang": "Data Barang",
  "/data-supplier": "Data Supplier",
  "/transaksi/pembelian": "Transaksi Pembelian",
  "/transaksi/penjualan": "Transaksi Penjualan",
  "/transaksi/riwayat-pembelian": "Riwayat Pembelian",
  "/transaksi/riwayat-penjualan": "Riwayat Penjualan",
  "/return-barang": "Return Barang",
  "/return-barang/riwayat": "Riwayat Return",
  "/laporan": "Laporan Keuangan & Stok",
  "/history": "History & Audit Log",
  "/manajemen-users": "Manajemen Users",
  "/pengaturan": "Pengaturan",
  "/profil": "Profil",
};

function TitleUpdater() {
  const { pathname } = useLocation();

  useEffect(() => {
    const pageTitle = PAGE_TITLES[pathname];
    document.title = pageTitle ? `${pageTitle} | MotoStock` : "MotoStock";
  }, [pathname]);

  return null;
}

function RoleRoute({ allowedRoles }) {
  const { user } = useAuth();
  if (!user) return <Navigate to="/login" replace />;
  if (allowedRoles && !allowedRoles.includes(user.role)) {
    return <Navigate to="/dashboard" replace />;
  }
  return <Outlet />;
}

export default function App() {
  return (
    <AuthProvider>
      <SettingsProvider>
        <InventoryProvider>
          <BrowserRouter>
            <Toaster richColors closeButton position="top-right" />
            <TitleUpdater />
            <Routes>
              <Route path="/" element={<Navigate to="/login" replace />} />

              <Route path="/login" element={<Login />} />
              <Route path="/register" element={<Register />} />

              <Route element={<ProtectedRoute />}>
                <Route element={<MainLayout />}>
                  {/* Semua Role */}
                  <Route path="/dashboard" element={<Dashboard />} />
                  <Route path="/data-barang" element={<DataBarang />} />
                  <Route path="/return-barang" element={<ReturnBarang />} />
                  <Route path="/return-barang/riwayat" element={<RiwayatReturn />} />
                  <Route path="/history" element={<History />} />
                  <Route path="/bukti-transaksi" element={<Navigate to="/history" replace />} />
                  <Route path="/pengaturan" element={<Pengaturan />} />
                  <Route path="/profil" element={<Profil />} />

                  {/* Admin Utama & Admin Gudang */}
                  <Route element={<RoleRoute allowedRoles={["admin", "warehouse"]} />}>
                    <Route path="/forecasting" element={<Forecasting />} />
                    <Route path="/data-supplier" element={<DataSupplier />} />
                    <Route path="/transaksi/pembelian" element={<TransaksiPembelian />} />
                    <Route path="/transaksi/riwayat-pembelian" element={<RiwayatPembelian />} />
                  </Route>

                  {/* Admin Utama & Kasir */}
                  <Route element={<RoleRoute allowedRoles={["admin", "cashier"]} />}>
                    <Route path="/transaksi/penjualan" element={<TransaksiPenjualan />} />
                    <Route path="/transaksi/riwayat-penjualan" element={<RiwayatPenjualan />} />
                  </Route>

                  {/* Khusus Admin Utama */}
                  <Route element={<RoleRoute allowedRoles={["admin"]} />}>
                    <Route path="/laporan" element={<Laporan />} />
                    <Route path="/laporan/pembelian" element={<Navigate to="/laporan" replace />} />
                    <Route path="/laporan/penjualan" element={<Navigate to="/laporan" replace />} />
                    <Route path="/manajemen-users" element={<ManajemenUsers />} />
                  </Route>
                </Route>
              </Route>

              <Route path="*" element={<Navigate to="/dashboard" replace />} />
            </Routes>
          </BrowserRouter>
        </InventoryProvider>
      </SettingsProvider>
    </AuthProvider>
  );
}