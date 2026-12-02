import { BrowserRouter, Routes, Route, Navigate } from "react-router-dom";
import MainLayout from "./Layouts/MainLayout";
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
import Register from "./pages/Register";
import Pengaturan from "./pages/Pengaturan";
import Profil from "./pages/Profil";

export default function App() {
  return (
    <BrowserRouter>
      <Routes>
        <Route path="/" element={<Navigate to="/login" replace />} />

        <Route path="/login" element={<Login />} />
        <Route path="/register" element={<Register />} />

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

        <Route path="*" element={<Navigate to="/dashboard" replace />} />
      </Routes>
    </BrowserRouter>
  );
}
