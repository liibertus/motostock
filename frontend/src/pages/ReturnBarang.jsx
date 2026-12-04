import { useEffect, useMemo, useState } from "react";
import {
  AlertTriangle,
  CheckCircle2,
  Search,
  ChevronLeft,
  ChevronRight,
} from "lucide-react";
import { toast } from "sonner";
import api from "../api/axios";
import { useInventory } from "../context/useInventory";
import { useSettings } from "../context/useSettings";
import { formatTanggalWib, getTodayWib } from "../utils/dateWib";

const ITEMS_PER_PAGE = 10;

const getKondisiBadgeClass = (kondisi) => {
  if (kondisi === "Rusak/Cacat") {
    return "bg-red-50 text-red-700 ring-1 ring-red-200";
  }
  return "bg-emerald-50 text-emerald-700 ring-1 ring-emerald-200";
};

const getStatusBadgeClass = (status) => {
  if (status === "Diproses") {
    return "bg-orange-50 text-[#d9620c] ring-1 ring-orange-200";
  }
  return "bg-emerald-50 text-emerald-700 ring-1 ring-emerald-200";
};

export default function ReturnBarang() {
  const { barangList, returnHistory, prosesReturnBarang } = useInventory();
  const { isEnglish } = useSettings();
  const L = (id, en) => (isEnglish ? en : id);

  const [transactions, setTransactions] = useState([]);
  const [noReferensi, setNoReferensi] = useState("");
  const [pihakTerkait, setPihakTerkait] = useState("");
  const [tanggal, setTanggal] = useState(() => getTodayWib());
  const [selectedSku, setSelectedSku] = useState("");
  const [kondisiBarang, setKondisiBarang] = useState("Layak Jual");
  const [jumlahReturn, setJumlahReturn] = useState(1);
  const [catatan, setCatatan] = useState("Pengembalian suku cadang");
  const [saving, setSaving] = useState(false);

  const [searchQuery, setSearchQuery] = useState("");
  const [currentPage, setCurrentPage] = useState(1);

  useEffect(() => {
    const loadTransactions = async () => {
      try {
        const res = await api.get("/transactions");
        const list = res.data?.data || [];
        setTransactions(list);
        if (list.length > 0) {
          setNoReferensi((prev) => prev || list[0].invoice_number);
          setPihakTerkait(
            (prev) => prev || list[0].customers?.customer_name || "Pelanggan",
          );
        }
      } catch {
        // Abaikan
      }
    };
    loadTransactions();
  }, []);

  const activeSku = selectedSku || barangList[0]?.sku || "";

  const selectedBarang = useMemo(
    () =>
      barangList.find((item) => item.sku === activeSku) ||
      barangList[0] || {
        sku: "-",
        nama: "Memuat data barang...",
        satuan: "Unit",
        stokLayak: 0,
        stokRusak: 0,
      },
    [barangList, activeSku],
  );

  const filteredHistory = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    if (!q) return returnHistory;
    return returnHistory.filter(
      (row) =>
        row.kodeReturn.toLowerCase().includes(q) ||
        row.noReferensi.toLowerCase().includes(q) ||
        row.item.toLowerCase().includes(q) ||
        row.sku.toLowerCase().includes(q) ||
        row.kondisi.toLowerCase().includes(q),
    );
  }, [returnHistory, searchQuery]);

  const totalPages = Math.max(
    1,
    Math.ceil(filteredHistory.length / ITEMS_PER_PAGE),
  );
  const safePage = Math.min(currentPage, totalPages);
  const paginatedHistory = useMemo(() => {
    const start = (safePage - 1) * ITEMS_PER_PAGE;
    return filteredHistory.slice(start, start + ITEMS_PER_PAGE);
  }, [filteredHistory, safePage]);

  const handleProsesReturn = async (e) => {
    e.preventDefault();
    const qtyAngka = Math.max(0, Number(jumlahReturn) || 0);
    if (qtyAngka <= 0) {
      toast.error(
        L(
          "Jumlah barang return harus lebih dari 0.",
          "Return quantity must be greater than 0.",
        ),
      );
      return;
    }

    setSaving(true);
    try {
      const hasilReturn = await prosesReturnBarang({
        noReferensi,
        pihakTerkait,
        tanggal,
        sku: selectedBarang.sku,
        kondisiBarang,
        jumlahReturn: qtyAngka,
        catatan,
      });

      if (!hasilReturn) return;

      const kode = hasilReturn.return_number || hasilReturn.kodeReturn || "RTN";
      const isLayak = kondisiBarang === "Layak Jual";
      toast.success(
        isLayak
          ? L(
              `Return ${kode} (${selectedBarang.nama} +${qtyAngka} ${selectedBarang.satuan}) dicatat ke stok layak jual.`,
              `Return ${kode} (${selectedBarang.nama} +${qtyAngka} ${selectedBarang.satuan}) added to sellable stock.`,
            )
          : L(
              `Return ${kode} (${selectedBarang.nama} ${qtyAngka} ${selectedBarang.satuan}) dipisahkan ke kategori rusak/karantina.`,
              `Return ${kode} (${selectedBarang.nama} ${qtyAngka} ${selectedBarang.satuan}) isolated to damaged stock.`,
            ),
      );
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="space-y-4">
      <div className="grid grid-cols-1 xl:grid-cols-12 gap-4">
        <div className="xl:col-span-8 bg-white rounded-2xl p-5 shadow-sm border border-slate-200/70">
          <h2 className="text-sm sm:text-base font-bold text-[#04132B] mb-4">
            {L("Form Return Barang", "Item Return Form")}
          </h2>

          <form onSubmit={handleProsesReturn} className="space-y-4">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-bold text-[#04132B] mb-1.5">
                  {L("No. Referensi Transaksi", "Reference Transaction No.")}
                </label>
                <select
                  value={noReferensi}
                  onChange={(e) => {
                    const inv = e.target.value;
                    setNoReferensi(inv);
                    const found = transactions.find(
                      (t) => t.invoice_number === inv,
                    );
                    if (found?.customers?.customer_name) {
                      setPihakTerkait(found.customers.customer_name);
                    }
                  }}
                  className="w-full px-3.5 py-2 rounded-lg bg-white border border-slate-300 text-xs sm:text-sm font-semibold text-[#04132B] focus:outline-none focus:border-[#FF7A1A]"
                >
                  <option value="">
                    {L("-- Pilih Transaksi Asal --", "-- Select Transaction --")}
                  </option>
                  {transactions.map((trx) => (
                    <option key={trx.transaction_id} value={trx.invoice_number}>
                      {trx.invoice_number} —{" "}
                      {trx.customers?.customer_name || "Pelanggan"}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-xs font-bold text-[#04132B] mb-1.5">
                  {L("Pelanggan / Pihak Terkait", "Customer / Related Party")}
                </label>
                <input
                  type="text"
                  value={pihakTerkait}
                  onChange={(e) => setPihakTerkait(e.target.value)}
                  className="w-full px-3.5 py-2 rounded-lg bg-white border border-slate-300 text-xs sm:text-sm font-semibold text-[#04132B] focus:outline-none focus:border-[#FF7A1A]"
                />
              </div>

              <div>
                <label className="block text-xs font-bold text-[#04132B] mb-1.5">
                  {L("Pilih Suku Cadang", "Select Spare Part")}
                </label>
                <select
                  value={activeSku}
                  onChange={(e) => setSelectedSku(e.target.value)}
                  className="w-full px-3.5 py-2 rounded-lg bg-white border border-slate-300 text-xs sm:text-sm font-semibold text-[#04132B] focus:outline-none focus:border-[#FF7A1A]"
                >
                  <option value="">
                    {L("-- Pilih Suku Cadang --", "-- Select Spare Part --")}
                  </option>
                  {barangList.map((item) => (
                    <option key={item.product_id} value={item.sku}>
                      {item.nama} ({item.sku})
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-xs font-bold text-[#04132B] mb-1.5">
                  {L("Kondisi Barang", "Item Condition")}
                </label>
                <select
                  value={kondisiBarang}
                  onChange={(e) => setKondisiBarang(e.target.value)}
                  className="w-full px-3.5 py-2 rounded-lg bg-white border border-slate-300 text-xs sm:text-sm font-semibold text-[#04132B] focus:outline-none focus:border-[#FF7A1A]"
                >
                  <option value="Layak Jual">
                    {L("Layak Jual", "Sellable / Good")}
                  </option>
                  <option value="Rusak / Cacat">
                    {L("Rusak / Cacat", "Damaged / Defective")}
                  </option>
                </select>
              </div>

              <div>
                <label className="block text-xs font-bold text-[#04132B] mb-1.5">
                  {L("Jumlah Return", "Return Qty")}
                </label>
                <input
                  type="number"
                  min="1"
                  value={jumlahReturn}
                  onChange={(e) => setJumlahReturn(e.target.value)}
                  className="w-full px-3.5 py-2 rounded-lg bg-white border border-slate-300 text-xs sm:text-sm font-bold text-[#04132B] focus:outline-none focus:border-[#FF7A1A]"
                />
              </div>

              <div>
                <label className="block text-xs font-bold text-[#04132B] mb-1.5">
                  {L("Tanggal (WIB)", "Date (WIB)")}
                </label>
                <input
                  type="date"
                  value={tanggal}
                  onChange={(e) => setTanggal(e.target.value)}
                  className="w-full px-3.5 py-2 rounded-lg bg-white border border-slate-300 text-xs sm:text-sm font-semibold text-[#04132B] focus:outline-none focus:border-[#FF7A1A]"
                />
              </div>

              <div className="md:col-span-2">
                <label className="block text-xs font-bold text-[#04132B] mb-1.5">
                  {L("Catatan", "Notes")}
                </label>
                <input
                  type="text"
                  value={catatan}
                  onChange={(e) => setCatatan(e.target.value)}
                  className="w-full px-3.5 py-2 rounded-lg bg-white border border-slate-300 text-xs sm:text-sm font-medium text-[#04132B] focus:outline-none focus:border-[#FF7A1A]"
                />
              </div>
            </div>

            <div className="pt-2 flex justify-end">
              <button
                type="submit"
                disabled={saving}
                className="bg-[#FF7A1A] hover:bg-[#e5680e] active:scale-[0.995] text-white font-bold text-xs sm:text-sm px-6 py-2.5 rounded-xl shadow-xs transition cursor-pointer disabled:opacity-60"
              >
                {saving
                  ? L("Memproses...", "Processing...")
                  : L("Proses Return", "Process Return")}
              </button>
            </div>
          </form>
        </div>

        <div className="xl:col-span-4 bg-white rounded-2xl p-5 shadow-sm border border-slate-200/70 flex flex-col justify-between gap-4">
          <div className="space-y-3.5">
            <h2 className="text-sm sm:text-base font-bold text-[#04132B]">
              {L("Ringkasan Stok Terdampak", "Affected Stock Summary")}
            </h2>

            <p className="text-xs font-bold text-[#04132B]">
              {L("Dampak Kondisi Stok", "Stock Condition Impact")}
            </p>

            <div
              className={`rounded-xl p-3 border transition ${
                kondisiBarang === "Layak Jual"
                  ? "bg-emerald-50/70 border-emerald-200"
                  : "bg-slate-50/70 border-slate-100"
              }`}
            >
              <div className="flex items-center justify-between gap-2 mb-2">
                <span className="text-xs font-semibold text-slate-800">
                  {L("Kondisi:", "Condition:")}{" "}
                  <strong className="font-bold">
                    {L("Layak Jual", "Sellable")}
                  </strong>
                </span>
                <span className="px-2.5 py-0.5 rounded-full text-[10px] font-semibold bg-emerald-100 text-emerald-700">
                  {L("Inbound/Penambahan", "Inbound/Addition")}
                </span>
              </div>

              <div className="flex items-start gap-2.5">
                <div className="w-9 h-9 rounded-lg bg-emerald-100 text-emerald-600 flex items-center justify-center shrink-0">
                  <CheckCircle2 className="w-5 h-5" />
                </div>
                <div className="text-[11px] leading-snug">
                  <p className="font-bold text-[#04132B]">
                    {L("Menambah Stok Siap Jual.", "Adds to Sellable Stock.")}
                  </p>
                  <p className="text-slate-600 mt-0.5">
                    {L(
                      "Jumlah stok yang dapat dijual akan bertambah secara otomatis.",
                      "Available stock for sale will increase automatically.",
                    )}
                  </p>
                </div>
              </div>
            </div>

            <div
              className={`rounded-xl p-3 border transition ${
                kondisiBarang === "Rusak / Cacat"
                  ? "bg-red-50/70 border-red-200"
                  : "bg-slate-50/70 border-slate-100"
              }`}
            >
              <div className="flex items-center justify-between gap-2 mb-2">
                <span className="text-xs font-semibold text-slate-800">
                  {L("Kondisi:", "Condition:")}{" "}
                  <strong className="font-bold">
                    {L("Rusak / Cacat", "Damaged")}
                  </strong>
                </span>
                <span className="px-2.5 py-0.5 rounded-full text-[10px] font-semibold bg-red-100 text-red-600">
                  {L("Isolation/Karantina", "Quarantine")}
                </span>
              </div>

              <div className="flex items-start gap-2.5">
                <div className="w-9 h-9 rounded-lg bg-red-100 text-red-500 flex items-center justify-center shrink-0">
                  <AlertTriangle className="w-5 h-5" />
                </div>
                <div className="text-[11px] leading-snug">
                  <p className="font-bold text-[#04132B]">
                    {L(
                      "Dipisah ke Kategori Rusak.",
                      "Isolated to Damaged Category.",
                    )}
                  </p>
                  <p className="text-slate-600 mt-0.5">
                    {L(
                      "Barang ditempatkan terpisah tanpa merusak prediksi forecasting.",
                      "Items are separated without skewing forecasting accuracy.",
                    )}
                  </p>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Riwayat Return */}
      <div className="bg-white rounded-2xl p-5 shadow-sm border border-slate-200/70">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 mb-3.5">
          <div>
            <h2 className="text-sm sm:text-base font-bold text-[#04132B]">
              {L("Riwayat Return Barang", "Item Return History")}
            </h2>
            <span className="text-xs text-slate-500">
              {filteredHistory.length}{" "}
              {L("return tercatat", "returns recorded")}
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
              placeholder={L(
                "Cari kode return, SKU, atau item...",
                "Search return code, SKU, or item...",
              )}
              className="w-full pl-9 pr-4 py-1.5 rounded-full bg-slate-50 border border-slate-200 text-xs sm:text-sm text-slate-700 placeholder-slate-400 focus:outline-none focus:border-[#FF7A1A]"
            />
          </div>
        </div>

        <div className="overflow-x-auto rounded-xl border border-slate-200/70">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="bg-slate-50/90 border-b border-slate-200/70 text-[11px] font-bold uppercase tracking-wider text-slate-600">
                <th className="py-3 px-4">
                  {L("Kode Return", "Return Code")}
                </th>
                <th className="py-3 px-4">{L("Item", "Item")}</th>
                <th className="py-3 px-4 text-center">{L("Qty", "Qty")}</th>
                <th className="py-3 px-4 text-center">
                  {L("Kondisi", "Condition")}
                </th>
                <th className="py-3 px-4 text-center">
                  {L("Tanggal (WIB)", "Date (WIB)")}
                </th>
                <th className="py-3 px-4 text-center">
                  {L("Status", "Status")}
                </th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 text-xs sm:text-sm text-slate-700">
              {paginatedHistory.length === 0 ? (
                <tr>
                  <td
                    colSpan={6}
                    className="py-8 text-center text-xs sm:text-sm text-slate-500"
                  >
                    {L(
                      "Belum ada riwayat return yang cocok.",
                      "No matching return history.",
                    )}
                  </td>
                </tr>
              ) : (
                paginatedHistory.map((row) => (
                  <tr
                    key={row.id}
                    className="hover:bg-slate-50/90 transition-colors"
                  >
                    <td className="py-3 px-4 whitespace-nowrap">
                      <span className="inline-block px-2.5 py-0.5 rounded-md bg-slate-100 text-xs font-bold text-[#04132B]">
                        {row.kodeReturn}
                      </span>
                    </td>
                    <td className="py-3 px-4 font-semibold text-[#04132B]">
                      {row.item}
                    </td>
                    <td className="py-3 px-4 text-center font-bold text-[#04132B] whitespace-nowrap">
                      {row.qty}
                    </td>
                    <td className="py-3 px-4 text-center whitespace-nowrap">
                      <span
                        className={`inline-block min-w-[86px] px-3 py-0.5 rounded-full text-xs font-bold ${getKondisiBadgeClass(
                          row.kondisi,
                        )}`}
                      >
                        {row.kondisi === "Layak Jual"
                          ? L("Layak Jual", "Sellable")
                          : L("Rusak/Cacat", "Damaged")}
                      </span>
                    </td>
                    <td className="py-3 px-4 text-center text-slate-600 whitespace-nowrap">
                      {row.tanggalIso
                        ? formatTanggalWib(row.tanggalIso)
                        : row.tanggal}
                    </td>
                    <td className="py-3 px-4 text-center whitespace-nowrap">
                      <span
                        className={`inline-block min-w-[78px] px-3 py-0.5 rounded-full text-xs font-bold ${getStatusBadgeClass(
                          row.status,
                        )}`}
                      >
                        {row.status === "Berhasil"
                          ? L("Berhasil", "Completed")
                          : L("Diproses", "Processed")}
                      </span>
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
              {L("Halaman", "Page")}{" "}
              <strong className="text-[#04132B]">{safePage}</strong>{" "}
              {L("dari", "of")}{" "}
              <strong className="text-[#04132B]">{totalPages}</strong>
            </span>
            <div className="flex items-center gap-1.5">
              <button
                type="button"
                disabled={safePage <= 1}
                onClick={() => setCurrentPage((p) => Math.max(1, p - 1))}
                className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg border border-slate-200 bg-white hover:bg-slate-50 disabled:opacity-40 cursor-pointer font-semibold"
              >
                <ChevronLeft className="w-3.5 h-3.5" />
                <span>{L("Sebelumnya", "Previous")}</span>
              </button>
              <button
                type="button"
                disabled={safePage >= totalPages}
                onClick={() =>
                  setCurrentPage((p) => Math.min(totalPages, p + 1))
                }
                className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg border border-slate-200 bg-white hover:bg-slate-50 disabled:opacity-40 cursor-pointer font-semibold"
              >
                <span>{L("Berikutnya", "Next")}</span>
                <ChevronRight className="w-3.5 h-3.5" />
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}