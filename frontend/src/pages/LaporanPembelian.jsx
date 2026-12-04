import { useEffect, useMemo, useState } from "react";
import {
  ResponsiveContainer,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
} from "recharts";
import {
  Disc,
  Droplets,
  Gauge,
  Search,
  Eye,
  X,
  ChevronLeft,
  ChevronRight,
} from "lucide-react";
import { toast } from "sonner";
import api from "../api/axios";
import { useInventory } from "../context/useInventory";
import { useSettings } from "../context/useSettings";
import { formatTanggalWib } from "../utils/dateWib";

const ITEMS_PER_PAGE = 10;
const formatRupiah = (val) =>
  `Rp ${Math.round(Number(val || 0)).toLocaleString("id-ID")}`;

const getStatusBadgeStyle = (status) => {
  if (status === "Lunas") {
    return "bg-emerald-50 text-emerald-700 ring-1 ring-emerald-200";
  }
  return "bg-amber-50 text-amber-800 ring-1 ring-amber-200";
};

export default function LaporanPembelian() {
  const { barangList } = useInventory();
  const { settings } = useSettings();

  const isEnglish = settings?.system_language?.startsWith("English");
  const L = (id, en) => (isEnglish ? en : id);

  const [purchases, setPurchases] = useState([]);
  const [selectedSupplier, setSelectedSupplier] = useState("Semua Supplier");
  const [searchQuery, setSearchQuery] = useState("");
  const [detailInvoice, setDetailInvoice] = useState(null);
  const [currentPage, setCurrentPage] = useState(1);

  useEffect(() => {
    const loadPurchases = async () => {
      try {
        const res = await api.get("/purchases");
        setPurchases(res.data?.data || []);
      } catch (error) {
        toast.error(
          error.response?.data?.message ||
            (settings?.system_language?.startsWith("English")
              ? "Failed to load purchase report."
              : "Gagal memuat laporan pembelian."),
        );
      }
    };
    loadPurchases();
  }, [settings?.system_language]);

  useEffect(() => {
    if (!detailInvoice) return;
    const handleKeyDown = (e) => {
      if (e.key === "Escape") setDetailInvoice(null);
    };
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [detailInvoice]);

  const tipeBySku = useMemo(() => {
    const map = {};
    for (const b of barangList) {
      map[b.sku] = b.tipeMotor || "Universal";
    }
    return map;
  }, [barangList]);

  const riwayatRows = useMemo(() => {
    return purchases.map((p) => {
      const details = p.purchase_details || [];
      const totalItem = details.reduce(
        (s, d) => s + Number(d.quantity_in || 0),
        0,
      );
      const nominalAngka = Number(p.total_cost || 0);
      const isLunas = p.status === "completed";
      return {
        id: p.purchase_id,
        rawDate: p.purchase_date,
        noInvoice: p.po_number,
        tanggal: formatTanggalWib(p.purchase_date),
        supplier: p.suppliers?.supplier_name || "-",
        petugas: p.users?.full_name || p.users?.username || "-",
        totalItem,
        totalNominal: formatRupiah(nominalAngka),
        nominalAngka,
        status: isLunas ? "Lunas" : "Tempo",
        items: details.map((d) => ({
          kode: d.products?.sku_code || "-",
          nama: d.products?.product_name || "-",
          qty: `${d.quantity_in} ${d.products?.unit || "Unit"}`,
          qtyAngka: Number(d.quantity_in || 0),
          subtotal: formatRupiah(d.subtotal_cost),
        })),
      };
    });
  }, [purchases]);

  const supplierOptions = useMemo(() => {
    const unique = Array.from(new Set(riwayatRows.map((row) => row.supplier)));
    return ["Semua Supplier", ...unique];
  }, [riwayatRows]);

  const filteredRows = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return riwayatRows.filter((row) => {
      const matchSupplier =
        selectedSupplier === "Semua Supplier" ||
        row.supplier === selectedSupplier;
      const matchSearch =
        !q ||
        row.noInvoice.toLowerCase().includes(q) ||
        row.supplier.toLowerCase().includes(q) ||
        row.tanggal.toLowerCase().includes(q) ||
        row.totalNominal.toLowerCase().includes(q) ||
        row.status.toLowerCase().includes(q);
      return matchSupplier && matchSearch;
    });
  }, [riwayatRows, selectedSupplier, searchQuery]);

  const totalPages = Math.max(
    1,
    Math.ceil(filteredRows.length / ITEMS_PER_PAGE),
  );
  const safePage = Math.min(currentPage, totalPages);
  const paginatedRows = useMemo(() => {
    const start = (safePage - 1) * ITEMS_PER_PAGE;
    return filteredRows.slice(start, start + ITEMS_PER_PAGE);
  }, [filteredRows, safePage]);

  const summary = useMemo(() => {
    const totalNominal = filteredRows.reduce(
      (s, r) => s + r.nominalAngka,
      0,
    );
    const totalQty = filteredRows.reduce((s, r) => s + r.totalItem, 0);
    const avgOrder =
      filteredRows.length > 0 ? totalNominal / filteredRows.length : 0;
    const utangRows = filteredRows.filter((r) => r.status !== "Lunas");
    const totalUtang = utangRows.reduce((s, r) => s + r.nominalAngka, 0);
    const uniqueSuppliers = new Set(utangRows.map((r) => r.supplier)).size;
    return {
      totalNominal,
      totalQty,
      avgOrder,
      totalUtang,
      uniqueSuppliers,
    };
  }, [filteredRows]);

  const trenPengeluaranData = useMemo(() => {
    const now = new Date();
    return [0, 1, 2, 3].map((idx) => {
      const end = new Date(now);
      end.setDate(now.getDate() - (3 - idx) * 7);
      const start = new Date(now);
      start.setDate(now.getDate() - (4 - idx) * 7);

      const inRange = filteredRows.filter((r) => {
        const d = new Date(r.rawDate);
        return d >= start && d <= end;
      });
      const utama = inRange
        .filter((r) => r.status === "Lunas")
        .reduce((s, r) => s + r.nominalAngka, 0);
      const tambahan = inRange
        .filter((r) => r.status !== "Lunas")
        .reduce((s, r) => s + r.nominalAngka, 0);

      return {
        periode: `${isEnglish ? "Week" : "Minggu"} ${idx + 1}`,
        utama,
        tambahan,
      };
    });
  }, [filteredRows, isEnglish]);

  const kategoriTerlaris = useMemo(() => {
    const counts = {};
    for (const row of filteredRows) {
      for (const item of row.items) {
        const tipe = tipeBySku[item.kode] || "Universal";
        counts[tipe] = (counts[tipe] || 0) + item.qtyAngka;
      }
    }
    const icons = [Disc, Droplets, Gauge];
    return Object.entries(counts)
      .sort((a, b) => b[1] - a[1])
      .slice(0, 3)
      .map(([nama, total], idx) => ({
        id: nama,
        nama,
        ringkasan: `Total ${total} ${isEnglish ? "Units" : "Unit"}`,
        icon: icons[idx % icons.length],
      }));
  }, [filteredRows, tipeBySku, isEnglish]);

  const handleEksporLaporan = () => {
    const headers = [
      L("No. Invoice", "Invoice No."),
      L("Tanggal (WIB)", "Date (WIB)"),
      "Supplier",
      L("Total Item", "Total Items"),
      L("Total Nominal", "Total Amount"),
      "Status",
    ];
    const lines = [
      headers.join(","),
      ...filteredRows.map((row) =>
        [
          `"${row.noInvoice}"`,
          `"${row.tanggal}"`,
          `"${row.supplier}"`,
          row.totalItem,
          `"${row.totalNominal}"`,
          `"${row.status === "Lunas" ? L("Lunas", "Paid") : L("Tempo", "Credit / Due")}"`,
        ].join(","),
      ),
    ];

    const blob = new Blob([lines.join("\n")], {
      type: "text/csv;charset=utf-8;",
    });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = "laporan-pembelian-motostock.csv";
    link.click();
    URL.revokeObjectURL(url);
    toast.success(
      L(
        "Laporan pembelian berhasil diekspor ke CSV.",
        "Purchase report successfully exported to CSV.",
      ),
    );
  };

  return (
    <div className="space-y-4">
      {/* Baris Filter & Tombol Ekspor */}
      <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-3">
        <div className="flex flex-wrap items-center gap-2.5">
          <div className="inline-flex items-center gap-1.5 text-xs font-bold text-[#04132B]">
            <span>Supplier</span>
            <select
              value={selectedSupplier}
              onChange={(e) => {
                setSelectedSupplier(e.target.value);
                setCurrentPage(1);
              }}
              aria-label={L("Filter Supplier", "Supplier Filter")}
              className="px-3.5 py-1.5 rounded-full bg-white border border-slate-300 text-xs font-semibold text-[#04132B] shadow-2xs focus:outline-none focus:border-[#FF7A1A] cursor-pointer"
            >
              {supplierOptions.map((sup) => (
                <option key={sup} value={sup}>
                  {sup === "Semua Supplier"
                    ? L("Semua Supplier", "All Suppliers")
                    : sup}
                </option>
              ))}
            </select>
          </div>

          <div className="relative w-48 sm:w-56">
            <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => {
                setSearchQuery(e.target.value);
                setCurrentPage(1);
              }}
              placeholder={L("Cari PO / supplier...", "Search PO / supplier...")}
              aria-label={L(
                "Cari invoice atau supplier",
                "Search invoice or supplier",
              )}
              className="w-full pl-9 pr-4 py-1.5 rounded-full bg-white border border-slate-300 text-xs text-slate-700 placeholder-slate-400 shadow-2xs focus:outline-none focus:border-[#FF7A1A]"
            />
          </div>
        </div>

        <button
          type="button"
          onClick={handleEksporLaporan}
          className="inline-flex items-center justify-center bg-[#FF7A1A] hover:bg-[#e5680e] active:scale-[0.99] text-white font-semibold text-xs sm:text-sm px-6 py-2 rounded-xl shadow-xs transition cursor-pointer self-start lg:self-auto"
        >
          {L("Ekspor Laporan", "Export Report")}
        </button>
      </div>

      {/* Baris 1: 4 Kartu Ringkasan Pembelian */}
      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
        <div className="bg-[#04132B] text-white rounded-2xl p-5 shadow-sm flex flex-col justify-between min-h-[124px]">
          <p className="text-xs font-semibold text-slate-200">
            {L("Total Pembelian", "Total Purchases")}
          </p>
          <p className="text-2xl sm:text-3xl font-extrabold tracking-tight my-1.5">
            {formatRupiah(summary.totalNominal)}
          </p>
          <p className="text-xs text-slate-300">
            {filteredRows.length} {L("transaksi", "transactions")}
          </p>
        </div>

        <div className="bg-[#FF7A1A] text-white rounded-2xl p-5 shadow-sm flex flex-col justify-between min-h-[124px]">
          <p className="text-xs font-semibold text-white/95">
            {L("Total Kuantitas", "Total Quantity")}
          </p>
          <p className="text-2xl sm:text-3xl font-extrabold tracking-tight my-1.5">
            {summary.totalQty.toLocaleString("id-ID")} {L("Unit", "Units")}
          </p>
          <p className="text-xs text-white/90">
            {L("Suku cadang masuk", "Inbound spare parts")}
          </p>
        </div>

        <div className="bg-[#DCDFE4] text-[#04132B] rounded-2xl p-5 shadow-sm flex flex-col justify-between min-h-[124px]">
          <p className="text-xs font-semibold text-slate-800">
            {L("Rata-rata Order", "Average Order")}
          </p>
          <p className="text-2xl sm:text-3xl font-extrabold tracking-tight my-1.5">
            {formatRupiah(summary.avgOrder)}
          </p>
          <p className="text-xs text-slate-700">
            {L("per transaksi", "per transaction")}
          </p>
        </div>

        <div className="bg-white text-[#04132B] rounded-2xl p-5 shadow-sm border border-slate-200/70 flex flex-col justify-between min-h-[124px]">
          <p className="text-xs font-semibold text-slate-800">
            {L("Utang Dagang Aktif", "Active Accounts Payable")}
          </p>
          <p className="text-2xl sm:text-3xl font-extrabold tracking-tight my-1.5">
            {formatRupiah(summary.totalUtang)}
          </p>
          <p className="text-xs text-slate-600">
            {summary.uniqueSuppliers} {L("supplier tempo", "credit suppliers")}
          </p>
        </div>
      </div>

      {/* Baris 2: Grafik & Kategori */}
      <div className="grid grid-cols-1 xl:grid-cols-12 gap-4">
        <div className="xl:col-span-8 bg-white rounded-2xl p-5 shadow-sm border border-slate-200/70">
          <h2 className="text-sm sm:text-base font-bold text-[#04132B] mb-3">
            {L(
              "Tren Pengeluaran Pembelian (30 Hari Terakhir)",
              "Purchase Spending Trend (Last 30 Days)",
            )}
          </h2>

          <div className="h-56 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart
                data={trenPengeluaranData}
                margin={{ top: 10, right: 12, left: 4, bottom: 0 }}
                barGap={6}
              >
                <CartesianGrid
                  strokeDasharray="2 2"
                  vertical={false}
                  stroke="#CBD5E1"
                />
                <XAxis
                  dataKey="periode"
                  tick={{ fill: "#04132B", fontSize: 12, fontWeight: 700 }}
                  axisLine={{ stroke: "#CBD5E1" }}
                  tickLine={false}
                />
                <YAxis
                  tickFormatter={(val) =>
                    val === 0 ? "0" : Number(val).toLocaleString("id-ID")
                  }
                  tick={{ fill: "#04132B", fontSize: 11, fontWeight: 600 }}
                  axisLine={{ stroke: "#CBD5E1" }}
                  tickLine={false}
                />
                <Tooltip
                  formatter={(value) => formatRupiah(value)}
                  contentStyle={{
                    borderRadius: "12px",
                    border: "1px solid #E2E8F0",
                    fontSize: "12px",
                  }}
                />
                <Bar
                  dataKey="utama"
                  name={L("Pembelian Lunas", "Paid Purchases")}
                  fill="#04132B"
                  barSize={18}
                  radius={[4, 4, 0, 0]}
                />
                <Bar
                  dataKey="tambahan"
                  name={L("Pembelian Tempo", "Credit Purchases")}
                  fill="#FF7A1A"
                  barSize={18}
                  radius={[4, 4, 0, 0]}
                />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

        <div className="xl:col-span-4 bg-white rounded-2xl p-5 shadow-sm border border-slate-200/70 flex flex-col justify-between">
          <h2 className="text-sm sm:text-base font-bold text-[#04132B] mb-2">
            {L("Kategori Suku Cadang Terbanyak", "Top Spare Part Categories")}
          </h2>

          <div className="space-y-3.5 my-auto">
            {kategoriTerlaris.length === 0 ? (
              <p className="text-xs text-slate-400">
                {L("Belum ada data pembelian.", "No purchase data yet.")}
              </p>
            ) : (
              kategoriTerlaris.map((kat) => {
                const IconComponent = kat.icon;
                return (
                  <div key={kat.id} className="flex items-center gap-3.5 py-1">
                    <div className="w-11 h-11 rounded-full bg-slate-100 text-slate-600 flex items-center justify-center shrink-0">
                      <IconComponent className="w-5 h-5" />
                    </div>
                    <div>
                      <p className="text-sm font-bold text-[#04132B] leading-tight">
                        {kat.nama}
                      </p>
                      <p className="text-xs font-semibold text-slate-600 mt-0.5">
                        {kat.ringkasan}
                      </p>
                    </div>
                  </div>
                );
              })
            )}
          </div>
        </div>
      </div>

      {/* Baris 3: Tabel Riwayat Pembelian */}
      <div className="bg-white rounded-2xl p-5 shadow-sm border border-slate-200/70">
        <div className="flex items-center justify-between gap-3 mb-3.5">
          <h2 className="text-sm sm:text-base font-bold text-[#04132B]">
            {L(
              "Tabel Riwayat Pembelian Suku Cadang",
              "Spare Part Purchase History Table",
            )}
          </h2>
          <span className="text-xs text-slate-500">
            {L("Menampilkan", "Showing")} {paginatedRows.length}{" "}
            {L("dari", "of")} {filteredRows.length} PO
          </span>
        </div>

        <div className="overflow-x-auto rounded-xl border border-slate-200/70">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="bg-slate-50/90 border-b border-slate-200/70 text-[11px] font-bold uppercase tracking-wider text-slate-600">
                <th className="py-3 px-4">{L("No. PO", "PO No.")}</th>
                <th className="py-3 px-4 text-center">
                  {L("Tanggal (WIB)", "Date (WIB)")}
                </th>
                <th className="py-3 px-4">Supplier</th>
                <th className="py-3 px-4 text-center">
                  {L("Total Item", "Total Items")}
                </th>
                <th className="py-3 px-4 text-right">
                  {L("Total Nominal", "Total Amount")}
                </th>
                <th className="py-3 px-4 text-center">Status</th>
                <th className="py-3 px-4 text-center">
                  {L("Aksi", "Action")}
                </th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 text-xs sm:text-sm text-slate-700">
              {paginatedRows.length === 0 ? (
                <tr>
                  <td
                    colSpan={7}
                    className="py-8 text-center text-xs sm:text-sm text-slate-500"
                  >
                    {L(
                      "Tidak ada riwayat pembelian yang sesuai dengan filter.",
                      "No purchase history matches the filter.",
                    )}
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
                        {row.noInvoice}
                      </span>
                    </td>
                    <td className="py-3 px-4 text-center text-slate-600 whitespace-nowrap">
                      {row.tanggal}
                    </td>
                    <td className="py-3 px-4 font-semibold text-[#04132B]">
                      {row.supplier}
                    </td>
                    <td className="py-3 px-4 text-center font-bold text-[#04132B] whitespace-nowrap">
                      {row.totalItem} {L("Unit", "Units")}
                    </td>
                    <td className="py-3 px-4 text-right font-bold text-[#04132B] whitespace-nowrap">
                      {row.totalNominal}
                    </td>
                    <td className="py-3 px-4 text-center whitespace-nowrap">
                      <span
                        className={`inline-block px-3 py-0.5 rounded-full text-[11px] font-bold ${getStatusBadgeStyle(
                          row.status,
                        )}`}
                      >
                        {row.status === "Lunas"
                          ? L("Lunas", "Paid")
                          : L("Tempo", "Credit / Due")}
                      </span>
                    </td>
                    <td className="py-3 px-4 text-center whitespace-nowrap">
                      <button
                        type="button"
                        onClick={() => setDetailInvoice(row)}
                        className="inline-flex items-center gap-1.5 px-3 py-1 rounded-lg bg-orange-50 hover:bg-[#FF7A1A] text-[#d9620c] hover:text-white font-semibold text-xs transition cursor-pointer"
                      >
                        <Eye className="w-3.5 h-3.5" />
                        <span>{L("Detail", "Details")}</span>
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

      {/* Modal Detail Invoice Pembelian */}
      {detailInvoice && (
        <div
          onClick={() => setDetailInvoice(null)}
          className="!mt-0 fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/40"
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="bg-white rounded-2xl w-full max-w-md p-5 shadow-xl border border-slate-200"
          >
            <div className="flex items-center justify-between pb-3 border-b border-slate-100">
              <div>
                <h3 className="text-base font-bold text-[#04132B]">
                  {L("Detail PO", "PO Details")} {detailInvoice.noInvoice}
                </h3>
                <p className="text-xs text-slate-500">
                  {detailInvoice.supplier} • {detailInvoice.tanggal} •{" "}
                  {L("Petugas:", "Staff:")} {detailInvoice.petugas}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setDetailInvoice(null)}
                className="p-1.5 rounded-lg text-slate-400 hover:text-slate-700 hover:bg-slate-100 cursor-pointer"
                aria-label={L("Tutup Detail", "Close Details")}
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="mt-4 space-y-2.5 text-xs sm:text-sm">
              {detailInvoice.items.map((item, idx) => (
                <div
                  key={`${item.kode}-${idx}`}
                  className="flex items-center justify-between bg-slate-50 rounded-xl px-3.5 py-2.5 border border-slate-100"
                >
                  <div>
                    <p className="font-bold text-[#04132B]">{item.nama}</p>
                    <p className="text-xs text-slate-500">
                      {item.kode} • {item.qty}
                    </p>
                  </div>
                  <span className="font-bold text-[#04132B]">
                    {item.subtotal}
                  </span>
                </div>
              ))}

              <div className="pt-2 border-t border-slate-200 flex items-center justify-between font-bold text-[#04132B]">
                <span>{L("Total Nominal", "Total Amount")}</span>
                <span>{detailInvoice.totalNominal}</span>
              </div>
            </div>

            <div className="mt-4 flex justify-end">
              <button
                type="button"
                onClick={() => setDetailInvoice(null)}
                className="px-4 py-2 rounded-xl bg-[#FF7A1A] hover:bg-[#e5680e] text-white font-semibold text-xs cursor-pointer"
              >
                {L("Tutup", "Close")}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}