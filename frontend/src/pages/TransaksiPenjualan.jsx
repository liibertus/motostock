import { useEffect, useMemo, useState } from "react";
import { useNavigate } from "react-router-dom";
import {
  ArrowRight,
  FileText,
  Printer,
  Eye,
  X,
  Search,
  ChevronLeft,
  ChevronRight,
} from "lucide-react";
import { toast } from "sonner";
import api from "../api/axios";
import { useAuth } from "../context/AuthContext";
import { useInventory } from "../context/useInventory";
import { formatTanggalWib, getTodayWib } from "../utils/dateWib";

const ITEMS_PER_PAGE = 10;

export default function TransaksiPenjualan() {
  const navigate = useNavigate();
  const { user } = useAuth();
  const { barangList, refreshInventory } = useInventory();

  const [customers, setCustomers] = useState([]);
  const [customerId, setCustomerId] = useState("");
  const [tanggal, setTanggal] = useState(() => getTodayWib());
  const [selectedSku, setSelectedSku] = useState("");
  const [jumlahKeluar, setJumlahKeluar] = useState(1);
  const [catatan, setCatatan] = useState("Pengeluaran unit penjualan harian");

  const [transaksiRows, setTransaksiRows] = useState([]);
  const [previewList, setPreviewList] = useState([]);
  const [activeBukti, setActiveBukti] = useState(null);
  const [saving, setSaving] = useState(false);
  const [searchQuery, setSearchQuery] = useState("");
  const [currentPage, setCurrentPage] = useState(1);

  const mapTransactions = (transactions = []) => {
    const keluarRows = transactions.map((t) => {
      const firstDetail = t.transaction_details?.[0];
      const totalQty = (t.transaction_details || []).reduce(
        (sum, d) => sum + Number(d.quantity || 0),
        0,
      );
      const satuan = firstDetail?.products?.unit || "Unit";
      const sku = firstDetail?.products?.sku_code || "-";
      const namaItem =
        t.transaction_details?.length > 1
          ? `${firstDetail?.products?.product_name} (+${t.transaction_details.length - 1} lainnya)`
          : firstDetail?.products?.product_name || "-";

      return {
        id: `out-${t.transaction_id}`,
        noReferensi: t.invoice_number,
        jenis: "Keluar",
        tanggal: formatTanggalWib(t.transaction_date, true),
        itemQty: namaItem,
        detailItem: `${sku} • -${totalQty} ${satuan}`,
        pihakTerkait: t.customers?.customer_name || "Pelanggan Umum",
        catatan: t.notes || "Transaksi penjualan",
        petugas: t.users?.full_name || t.users?.username || "-",
      };
    });

    setTransaksiRows(keluarRows);
    setPreviewList(
      keluarRows.slice(0, 3).map((row) => ({
        id: row.id,
        summary: `${row.detailItem.split(" • ")[0]} - ${row.pihakTerkait} • ${row.detailItem.split(" • ")[1] || ""}`,
      })),
    );
  };

  const reloadRiwayat = async () => {
    try {
      const trxRes = await api.get("/transactions");
      mapTransactions(trxRes.data?.data || []);
    } catch (error) {
      toast.error(
        error.response?.data?.message || "Gagal memuat riwayat penjualan.",
      );
    }
  };

  useEffect(() => {
    const loadInitial = async () => {
      try {
        const [custRes, trxRes] = await Promise.all([
          api.get("/customers"),
          api.get("/transactions"),
        ]);
        setCustomers(custRes.data?.data || []);
        mapTransactions(trxRes.data?.data || []);
      } catch (error) {
        toast.error(
          error.response?.data?.message || "Gagal memuat data penjualan.",
        );
      }
    };
    loadInitial();
  }, []);

  useEffect(() => {
    if (!activeBukti) return;
    const handleKeyDown = (e) => {
      if (e.key === "Escape") setActiveBukti(null);
    };
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [activeBukti]);

  const activeSku = selectedSku || barangList[0]?.sku || "";

  const selectedBarang = useMemo(() => {
    if (!barangList.length) return null;
    return barangList.find((item) => item.sku === activeSku) || barangList[0];
  }, [barangList, activeSku]);

  const activeCustomerId = customerId || customers[0]?.customer_id || "";
  const activeCustomer = customers.find(
    (c) => String(c.customer_id) === String(activeCustomerId),
  );

  const stokSekarang = selectedBarang?.stokLayak ?? 0;
  const qtyAngka = Math.max(0, Number(jumlahKeluar) || 0);
  const stokBaru = Math.max(0, stokSekarang - qtyAngka);
  const melebihiStok = qtyAngka > stokSekarang;

  const filteredRows = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    if (!q) return transaksiRows;
    return transaksiRows.filter(
      (row) =>
        row.noReferensi.toLowerCase().includes(q) ||
        row.itemQty.toLowerCase().includes(q) ||
        row.detailItem.toLowerCase().includes(q) ||
        row.pihakTerkait.toLowerCase().includes(q) ||
        row.petugas.toLowerCase().includes(q),
    );
  }, [transaksiRows, searchQuery]);

  const totalPages = Math.max(
    1,
    Math.ceil(filteredRows.length / ITEMS_PER_PAGE),
  );
  const safePage = Math.min(currentPage, totalPages);
  const paginatedRows = useMemo(() => {
    const start = (safePage - 1) * ITEMS_PER_PAGE;
    return filteredRows.slice(start, start + ITEMS_PER_PAGE);
  }, [filteredRows, safePage]);

  const handleSimpanDanCetak = async (e) => {
    e.preventDefault();
    if (!selectedBarang) {
      toast.error("Data barang belum tersedia.");
      return;
    }
    if (!activeCustomerId) {
      toast.error("Tujuan / pelanggan wajib dipilih.");
      return;
    }
    if (qtyAngka <= 0) {
      toast.error("Jumlah keluar harus lebih dari 0.");
      return;
    }
    if (melebihiStok) {
      toast.error(
        `Stok layak ${selectedBarang.nama} hanya tersisa ${stokSekarang} ${selectedBarang.satuan}.`,
      );
      return;
    }

    setSaving(true);
    try {
      const res = await api.post("/transactions", {
        customer_id: Number(activeCustomerId),
        payment_method: "cash",
        notes: catatan.trim() || "Pengeluaran unit penjualan harian",
        items: [
          {
            product_id: selectedBarang.product_id,
            quantity: qtyAngka,
          },
        ],
      });

      const created = res.data?.data;
      await Promise.all([refreshInventory(), reloadRiwayat()]);

      setActiveBukti({
        noReferensi: created?.invoice_number || "INV-BARU",
        jenis: "Keluar",
        tanggal: formatTanggalWib(created?.transaction_date || new Date(), true),
        itemQty: selectedBarang.nama,
        detailItem: `${selectedBarang.sku} • -${qtyAngka} ${selectedBarang.satuan}`,
        pihakTerkait:
          created?.customers?.customer_name ||
          activeCustomer?.customer_name ||
          "Pelanggan",
        catatan: catatan.trim() || "Pengeluaran unit penjualan harian",
        petugas:
          created?.users?.full_name ||
          user?.full_name ||
          user?.username ||
          "-",
      });

      toast.success(
        `Penjualan ${selectedBarang.nama} (-${qtyAngka} ${selectedBarang.satuan}) tersimpan ke database!`,
      );
    } catch (error) {
      toast.error(
        error.response?.data?.message || "Gagal mencatat transaksi penjualan.",
      );
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="space-y-4">
      {/* Tab Switcher: Barang Pembelian | Barang Penjualan */}
      <div className="inline-flex items-center rounded-full bg-slate-200/80 p-0.5">
        <button
          type="button"
          onClick={() => navigate("/transaksi/pembelian")}
          className="px-4 py-1.5 rounded-full text-xs font-semibold text-[#04132B] hover:bg-white/60 transition cursor-pointer"
        >
          Barang Pembelian
        </button>
        <button
          type="button"
          className="px-4 py-1.5 rounded-full text-xs font-semibold bg-[#FF7A1A] text-white shadow-2xs cursor-pointer"
        >
          Barang Penjualan
        </button>
      </div>

      {/* Baris Atas: Form Barang Keluar + Ringkasan Stok Terdampak & Pratinjau Keluar Terbaru */}
      <div className="grid grid-cols-1 xl:grid-cols-12 gap-4">
        <div className="xl:col-span-8 bg-white rounded-2xl p-5 shadow-sm border border-slate-200/70">
          <h2 className="text-sm sm:text-base font-bold text-[#04132B] mb-4">
            Form Barang Keluar
          </h2>

          <form onSubmit={handleSimpanDanCetak} className="space-y-4">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-bold text-[#04132B] mb-1.5">
                  No. Transaksi
                </label>
                <input
                  type="text"
                  readOnly
                  value="Otomatis oleh Sistem (INV-...)"
                  className="w-full px-3.5 py-2 rounded-lg bg-[#D5D8DE] border border-slate-300 text-xs sm:text-sm font-semibold text-[#04132B] focus:outline-none"
                />
              </div>

              <div>
                <label className="block text-xs font-bold text-[#04132B] mb-1.5">
                  Tujuan / Pelanggan
                </label>
                <select
                  value={activeCustomerId}
                  onChange={(e) => setCustomerId(e.target.value)}
                  className="w-full px-3.5 py-2 rounded-lg bg-white border border-slate-300 text-xs sm:text-sm font-semibold text-[#04132B] focus:outline-none focus:border-[#FF7A1A]"
                >
                  <option value="">-- Pilih Pelanggan --</option>
                  {customers.map((cust) => (
                    <option key={cust.customer_id} value={cust.customer_id}>
                      {cust.customer_name} ({cust.customer_code})
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-xs font-bold text-[#04132B] mb-1.5">
                  Tanggal (WIB)
                </label>
                <input
                  type="date"
                  value={tanggal}
                  onChange={(e) => setTanggal(e.target.value)}
                  className="w-full px-3.5 py-2 rounded-lg bg-white border border-slate-300 text-xs sm:text-sm font-semibold text-[#04132B] focus:outline-none focus:border-[#FF7A1A]"
                />
              </div>

              <div>
                <label className="block text-xs font-bold text-[#04132B] mb-1.5">
                  Pilih Suku Cadang
                </label>
                <select
                  value={activeSku}
                  onChange={(e) => setSelectedSku(e.target.value)}
                  className="w-full px-3.5 py-2 rounded-lg bg-white border border-slate-300 text-xs sm:text-sm font-semibold text-[#04132B] focus:outline-none focus:border-[#FF7A1A]"
                >
                  <option value="">-- Pilih Suku Cadang --</option>
                  {barangList.map((item) => (
                    <option key={item.product_id} value={item.sku}>
                      {item.nama} ({item.sku})
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-xs font-bold text-[#04132B] mb-1.5">
                  Jumlah Keluar
                </label>
                <input
                  type="number"
                  min="1"
                  value={jumlahKeluar}
                  onChange={(e) => setJumlahKeluar(e.target.value)}
                  className={`w-full px-3.5 py-2 rounded-lg bg-white border text-xs sm:text-sm font-bold text-[#04132B] focus:outline-none ${
                    melebihiStok
                      ? "border-red-500 focus:border-red-500"
                      : "border-slate-300 focus:border-[#FF7A1A]"
                  }`}
                />
                {melebihiStok && selectedBarang && (
                  <p className="mt-1 text-[11px] font-medium text-red-600">
                    Melebihi stok layak ({stokSekarang} {selectedBarang.satuan})
                  </p>
                )}
              </div>

              <div>
                <label className="block text-xs font-bold text-[#04132B] mb-1.5">
                  Catatan
                </label>
                <input
                  type="text"
                  value={catatan}
                  onChange={(e) => setCatatan(e.target.value)}
                  className="w-full px-3.5 py-2 rounded-lg bg-white border border-slate-300 text-xs sm:text-sm font-medium text-[#04132B] focus:outline-none focus:border-[#FF7A1A]"
                />
              </div>
            </div>

            <div className="pt-2">
              <button
                type="submit"
                disabled={saving}
                className="w-full bg-[#FF7A1A] hover:bg-[#e5680e] active:scale-[0.995] text-white font-bold text-xs sm:text-sm py-2.5 px-5 rounded-xl shadow-xs transition cursor-pointer disabled:opacity-60"
              >
                {saving ? "Menyimpan..." : "Simpan & Cetak Bukti"}
              </button>
            </div>
          </form>
        </div>

        <div className="xl:col-span-4 bg-white rounded-2xl p-5 shadow-sm border border-slate-200/70 flex flex-col justify-between gap-4">
          <div>
            <h2 className="text-sm sm:text-base font-bold text-[#04132B] mb-2.5">
              Ringkasan Stok Terdampak
            </h2>

            <div className="rounded-xl bg-[#D9DCE2] p-3.5 text-[#04132B]">
              <p className="text-xs font-bold text-[#04132B] mb-2">
                {selectedBarang
                  ? `${selectedBarang.nama} (${selectedBarang.sku})`
                  : "Memuat data barang..."}
              </p>

              <div className="flex items-center justify-between gap-2 text-xs">
                <div>
                  <p className="text-[11px] text-slate-600">Stok Sekarang:</p>
                  <p className="font-bold text-[#04132B]">
                    {stokSekarang} {selectedBarang?.satuan || "Unit"}
                  </p>
                </div>

                <ArrowRight className="w-4 h-4 text-[#FF7A1A] shrink-0" />

                <div className="text-right">
                  <p className="text-[11px] font-bold text-[#04132B]">
                    Stok Baru:
                  </p>
                  <p className="font-bold text-[#04132B]">
                    {stokBaru} {selectedBarang?.satuan || "Unit"} (-{qtyAngka})
                  </p>
                </div>
              </div>
            </div>
          </div>

          <div>
            <h3 className="text-xs sm:text-sm font-bold text-[#04132B] mb-2">
              Pratinjau Keluar Terbaru
            </h3>

            <div className="flex items-start gap-2.5 rounded-xl border border-slate-100 bg-slate-50/70 p-2.5">
              <div className="w-8 h-10 rounded-md bg-white border border-slate-200 flex items-center justify-center text-slate-400 shrink-0 mt-0.5">
                <FileText className="w-4 h-4" />
              </div>

              <div className="min-w-0 flex-1 space-y-1">
                {previewList.length === 0 ? (
                  <p className="text-[11px] text-slate-400">
                    Belum ada transaksi penjualan.
                  </p>
                ) : (
                  previewList.map((item) => (
                    <p
                      key={item.id}
                      className="text-[11px] font-semibold text-[#04132B] truncate"
                    >
                      {item.summary}
                    </p>
                  ))
                )}
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Baris Bawah: Riwayat Transaksi Penjualan */}
      <div className="bg-white rounded-2xl p-5 shadow-sm border border-slate-200/70">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 mb-3.5">
          <div>
            <h2 className="text-sm sm:text-base font-bold text-[#04132B]">
              Riwayat Transaksi Penjualan
            </h2>
            <span className="text-xs text-slate-500">
              {filteredRows.length} transaksi penjualan tercatat
            </span>
          </div>

          <div className="relative w-full sm:w-64">
            <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => {
                setSearchQuery(e.target.value);
                setCurrentPage(1);
              }}
              placeholder="Cari invoice, barang, pelanggan..."
              className="w-full pl-9 pr-4 py-1.5 rounded-full bg-slate-50 border border-slate-200 text-xs sm:text-sm text-slate-700 placeholder-slate-400 focus:outline-none focus:border-[#FF7A1A]"
            />
          </div>
        </div>

        <div className="overflow-x-auto rounded-xl border border-slate-200/70">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="bg-slate-50/90 border-b border-slate-200/70 text-[11px] font-bold uppercase tracking-wider text-slate-600">
                <th className="py-3 px-4">No. Referensi</th>
                <th className="py-3 px-4 text-center">Jenis</th>
                <th className="py-3 px-4 text-center">Tanggal (WIB)</th>
                <th className="py-3 px-4">Item & Qty</th>
                <th className="py-3 px-4">Pelanggan</th>
                <th className="py-3 px-4 text-center">Petugas</th>
                <th className="py-3 px-4 text-center">Bukti</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 text-xs sm:text-sm text-slate-700">
              {paginatedRows.length === 0 ? (
                <tr>
                  <td
                    colSpan={7}
                    className="py-8 text-center text-xs sm:text-sm text-slate-500"
                  >
                    Tidak ada transaksi penjualan yang cocok.
                  </td>
                </tr>
              ) : (
                paginatedRows.map((row) => (
                  <tr
                    key={row.id}
                    className="hover:bg-slate-50/90 transition-colors"
                  >
                    <td className="py-3 px-4 whitespace-nowrap">
                      <span className="inline-block px-2.5 py-0.5 rounded-md bg-slate-100 text-xs font-bold text-[#04132B]">
                        {row.noReferensi}
                      </span>
                    </td>
                    <td className="py-3 px-4 text-center whitespace-nowrap">
                      <span className="inline-block min-w-[70px] px-3 py-0.5 rounded-full text-xs font-bold bg-red-50 text-red-700 ring-1 ring-red-200">
                        {row.jenis}
                      </span>
                    </td>
                    <td className="py-3 px-4 text-center text-slate-600 whitespace-nowrap">
                      {row.tanggal}
                    </td>
                    <td className="py-3 px-4">
                      <div className="font-semibold text-[#04132B]">
                        {row.itemQty}
                      </div>
                      <div className="text-[11px] text-slate-500">
                        {row.detailItem}
                      </div>
                    </td>
                    <td className="py-3 px-4 text-slate-600 whitespace-nowrap">
                      {row.pihakTerkait}
                    </td>
                    <td className="py-3 px-4 text-center font-semibold text-[#04132B] whitespace-nowrap">
                      {row.petugas}
                    </td>
                    <td className="py-3 px-4 text-center whitespace-nowrap">
                      <button
                        type="button"
                        onClick={() => setActiveBukti(row)}
                        className="inline-flex items-center gap-1.5 px-3 py-1 rounded-lg text-xs font-semibold transition cursor-pointer bg-slate-50 hover:bg-[#04132B] text-[#04132B] hover:text-white ring-1 ring-slate-200"
                      >
                        <Eye className="w-3.5 h-3.5" />
                        <span>Lihat Bukti</span>
                      </button>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>

        {totalPages > 1 && (
          <div className="mt-4 flex flex-col sm:flex-row items-center justify-between gap-3 text-xs text-slate-600">
            <span>
              Halaman <strong className="text-[#04132B]">{safePage}</strong>{" "}
              dari <strong className="text-[#04132B]">{totalPages}</strong>
            </span>
            <div className="flex items-center gap-1.5">
              <button
                type="button"
                disabled={safePage <= 1}
                onClick={() => setCurrentPage((p) => Math.max(1, p - 1))}
                className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg border border-slate-200 bg-white hover:bg-slate-50 disabled:opacity-40 cursor-pointer font-semibold"
              >
                <ChevronLeft className="w-3.5 h-3.5" />
                <span>Sebelumnya</span>
              </button>
              {Array.from({ length: totalPages }, (_, idx) => idx + 1).map(
                (page) => (
                  <button
                    key={page}
                    type="button"
                    onClick={() => setCurrentPage(page)}
                    className={`w-8 h-8 rounded-lg font-bold transition cursor-pointer ${
                      page === safePage
                        ? "bg-[#04132B] text-white"
                        : "bg-white border border-slate-200 text-slate-700 hover:bg-slate-50"
                    }`}
                  >
                    {page}
                  </button>
                ),
              )}
              <button
                type="button"
                disabled={safePage >= totalPages}
                onClick={() =>
                  setCurrentPage((p) => Math.min(totalPages, p + 1))
                }
                className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg border border-slate-200 bg-white hover:bg-slate-50 disabled:opacity-40 cursor-pointer font-semibold"
              >
                <span>Berikutnya</span>
                <ChevronRight className="w-3.5 h-3.5" />
              </button>
            </div>
          </div>
        )}
      </div>

      {/* Modal Pratinjau & Cetak Struk Bukti Transaksi */}
      {activeBukti && (
        <div
          onClick={() => setActiveBukti(null)}
          className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/40"
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="printable-receipt bg-white rounded-2xl w-full max-w-sm p-5 shadow-xl border border-slate-200"
          >
            <div className="flex items-center justify-between pb-3 border-b border-dashed border-slate-300">
              <div>
                <h3 className="text-base font-bold text-[#04132B]">
                  MotoStock • Nota Penjualan
                </h3>
                <p className="text-xs font-semibold text-slate-600">
                  {activeBukti.noReferensi}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setActiveBukti(null)}
                className="no-print p-1.5 rounded-lg text-slate-400 hover:text-slate-700 hover:bg-slate-100 cursor-pointer"
                aria-label="Tutup Bukti"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="mt-3.5 space-y-2 text-xs bg-slate-50 rounded-xl p-3.5 border border-slate-100">
              <div className="flex justify-between gap-2">
                <span className="text-slate-500">Jenis</span>
                <span className="font-bold text-[#04132B]">
                  {activeBukti.jenis}
                </span>
              </div>
              <div className="flex justify-between gap-2">
                <span className="text-slate-500">Tanggal</span>
                <span className="font-semibold text-slate-800 text-right">
                  {activeBukti.tanggal}
                </span>
              </div>
              <div className="flex justify-between gap-2">
                <span className="text-slate-500">Barang</span>
                <span className="font-semibold text-slate-800 text-right">
                  {activeBukti.itemQty}
                </span>
              </div>
              <div className="flex justify-between gap-2">
                <span className="text-slate-500">Rincian</span>
                <span className="font-semibold text-slate-800 text-right">
                  {activeBukti.detailItem}
                </span>
              </div>
              <div className="flex justify-between gap-2">
                <span className="text-slate-500">Pelanggan</span>
                <span className="font-semibold text-slate-800 text-right">
                  {activeBukti.pihakTerkait}
                </span>
              </div>
              <div className="flex justify-between gap-2">
                <span className="text-slate-500">Petugas</span>
                <span className="font-semibold text-slate-800 text-right">
                  {activeBukti.petugas}
                </span>
              </div>
              <div className="pt-1.5 border-t border-dashed border-slate-300">
                <span className="text-slate-500 block">Catatan</span>
                <span className="font-medium text-slate-700">
                  {activeBukti.catatan}
                </span>
              </div>
            </div>

            <p className="mt-3 text-center text-[10px] text-slate-400">
              Terima kasih telah berbelanja di MotoStock
            </p>

            <div className="no-print mt-4 flex items-center justify-end gap-2">
              <button
                type="button"
                onClick={() => setActiveBukti(null)}
                className="px-4 py-2 rounded-xl border border-slate-200 text-slate-600 font-semibold text-xs hover:bg-slate-50 cursor-pointer"
              >
                Tutup
              </button>
              <button
                type="button"
                onClick={() => window.print()}
                className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-[#FF7A1A] hover:bg-[#e5680e] text-white font-semibold text-xs cursor-pointer"
              >
                <Printer className="w-3.5 h-3.5" />
                <span>Cetak Struk</span>
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}