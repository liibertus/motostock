import { BrowserRouter, Routes, Route, Navigate } from "react-router-dom";
import MainLayout from "./Layouts/MainLayout";
import Dashboard from "./pages/Dashboard";
import Login from "./pages/Login";
import Register from "./pages/Register";

function PlaceholderPage({ title }) {
  return (
    <div className="bg-white rounded-2xl p-6 shadow-sm border border-slate-200/70">
      <h2 className="text-lg font-bold text-[#04132B]">{title}</h2>
      <p className="text-sm text-slate-500 mt-1">
        Halaman {title} sedang disiapkan untuk modul MotoStock.
      </p>
    </div>
  );
}

export default function App() {
  return (
    <BrowserRouter>
      <Routes>
        <Route path="/" element={<Navigate to="/dashboard" replace />} />
        <Route
          path="/Dashboard"
          element={<Navigate to="/dashboard" replace />}
        />

        {/* Halaman Auth (harus pakai tag <Route>) */}
        <Route path="/login" element={<Login />} />
        <Route path="/register" element={<Register />} />

        {/* Halaman Utama (di dalam MainLayout) */}
        <Route element={<MainLayout />}>
          <Route path="/dashboard" element={<Dashboard />} />
          <Route
            path="/forecasting"
            element={<PlaceholderPage title="Forecasting" />}
          />
          <Route
            path="/data-barang"
            element={<PlaceholderPage title="Data Barang" />}
          />
          <Route
            path="/data-supplier"
            element={<PlaceholderPage title="Data Supplier" />}
          />
          <Route
            path="/transaksi/pembelian"
            element={<PlaceholderPage title="Pembelian" />}
          />
          <Route
            path="/transaksi/penjualan"
            element={<PlaceholderPage title="Penjualan" />}
          />
          <Route
            path="/return-barang"
            element={<PlaceholderPage title="Return Barang" />}
          />
          <Route
            path="/laporan/pembelian"
            element={<PlaceholderPage title="Laporan Pembelian" />}
          />
          <Route
            path="/laporan/penjualan"
            element={<PlaceholderPage title="Laporan Penjualan" />}
          />
          <Route
            path="/bukti-transaksi"
            element={<PlaceholderPage title="Bukti Transaksi" />}
          />
        </Route>

        <Route path="*" element={<Navigate to="/dashboard" replace />} />
      </Routes>
    </BrowserRouter>
  );
}
