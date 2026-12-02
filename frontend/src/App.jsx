import { useEffect } from "react";
import { BrowserRouter, Routes, Route, Navigate, useLocation } from "react-router-dom";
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
import ReturnBarang from "./pages/ReturnBarang";
import LaporanPembelian from "./pages/LaporanPembelian";
import LaporanPenjualan from "./pages/LaporanPenjualan";
import BuktiTransaksi from "./pages/BuktiTransaksi";
import Login from "./pages/Login";

import { AuthProvider } from "./context/AuthContext";
import ProtectedRoute from "./routes/ProtectedRoute";
import Register from "./pages/Register";
import Pengaturan from "./pages/Pengaturan";
import Profil from "./pages/Profil";

const PAGE_TITLES = {
  "/login": "Login",
  "/register": "Register",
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

function TitleUpdater() {
  const { pathname } = useLocation();

  useEffect(() => {
    const pageTitle = PAGE_TITLES[pathname];
    document.title = pageTitle ? `${pageTitle} | MotoStock` : "MotoStock";
  }, [pathname]);

  return null;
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
                  <Route path="/dashboard" element={<Dashboard />} />
                  <Route path="/forecasting" element={<Forecasting />} />
                  <Route path="/data-barang" element={<DataBarang />} />
                  <Route path="/data-supplier" element={<DataSupplier />} />
                  <Route path="/transaksi/pembelian" element={<TransaksiPembelian />} />
                  <Route path="/transaksi/penjualan" element={<TransaksiPenjualan />} />
                  <Route path="/return-barang" element={<ReturnBarang />} />
                  <Route path="/laporan/pembelian" element={<LaporanPembelian />} />
                  <Route path="/laporan/penjualan" element={<LaporanPenjualan />} />
                  <Route path="/bukti-transaksi" element={<BuktiTransaksi />} />
                  <Route path="/pengaturan" element={<Pengaturan />} />
                  <Route path="/profil" element={<Profil />} />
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