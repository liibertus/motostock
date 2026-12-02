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
          error.response?.data?.message || "Gagal memuat laporan pembelian.",
        );
      }
    };
    loadPurchases();
  }, []);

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
        periode: `Minggu ${idx + 1}`,
        utama,
        tambahan,
      };
    });
  }, [filteredRows]);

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
        ringkasan: `Total ${total} Unit`,
        icon: icons[idx % icons.length],
      }));
  }, [filteredRows, tipeBySku]);

  const handleEksporLaporan = () => {
    const headers = [
      "No. Invoice",
      "Tanggal (WIB)",
      "Supplier",
      "Total Item",
      "Total Nominal",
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
          `"${row.status}"`,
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
    toast.success("Laporan pembelian berhasil diekspor ke CSV.");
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
              aria-label="Filter Supplier"
              className="px-3.5 py-1.5 rounded-full bg-white border border-slate-300 text-xs font-semibold text-[#04132B] shadow-2xs focus:outline-none focus:border-[#FF7A1A] cursor-pointer"
            >
              {supplierOptions.map((sup) => (
                <option key={sup} value={sup}>
                  {sup}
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
              placeholder="Cari PO / supplier..."
              aria-label="Cari invoice atau supplier"
              className="w-full pl-9 pr-4 py-1.5 rounded-full bg-white border border-slate-300 text-xs text-slate-700 placeholder-slate-400 shadow-2xs focus:outline-none focus:border-[#FF7A1A]"
            />
          </div>
        </div>

        <button
          type="button"
          onClick={handleEksporLaporan}
          className="inline-flex items-center justify-center bg-[#FF7A1A] hover:bg-[#e5680e] active:scale-[0.99] text-white font-semibold text-xs sm:text-sm px-6 py-2 rounded-xl shadow-xs transition cursor-pointer self-start lg:self-auto"
        >
          Ekspor Laporan
        </button>
      </div>

      {/* Baris 1: 4 Kartu Ringkasan Pembelian */}
      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
        <div className="bg-[#04132B] text-white rounded-2xl p-5 shadow-sm flex flex-col justify-between min-h-[124px]">
          <p className="text-xs font-semibold text-slate-200">
            Total Pembelian
          </p>
          <p className="text-2xl sm:text-3xl font-extrabold tracking-tight my-1.5">
            {formatRupiah(summary.totalNominal)}
          </p>
          <p className="text-xs text-slate-300">
            {filteredRows.length} transaksi
          </p>
        </div>

        <div className="bg-[#FF7A1A] text-white rounded-2xl p-5 shadow-sm flex flex-col justify-between min-h-[124px]">
          <p className="text-xs font-semibold text-white/95">Total Kuantitas</p>
          <p className="text-2xl sm:text-3xl font-extrabold tracking-tight my-1.5">
            {summary.totalQty.toLocaleString("id-ID")} Unit
          </p>
          <p className="text-xs text-white/90">Suku cadang masuk</p>
        </div>

        <div className="bg-[#DCDFE4] text-[#04132B] rounded-2xl p-5 shadow-sm flex flex-col justify-between min-h-[124px]">
          <p className="text-xs font-semibold text-slate-800">
            Rata-rata Order
          </p>
          <p className="text-2xl sm:text-3xl font-extrabold tracking-tight my-1.5">
            {formatRupiah(summary.avgOrder)}
          </p>
          <p className="text-xs text-slate-700">per transaksi</p>
        </div>

        <div className="bg-white text-[#04132B] rounded-2xl p-5 shadow-sm border border-slate-200/70 flex flex-col justify-between min-h-[124px]">
          <p className="text-xs font-semibold text-slate-800">
            Utang Dagang Aktif
          </p>
          <p className="text-2xl sm:text-3xl font-extrabold tracking-tight my-1.5">
            {formatRupiah(summary.totalUtang)}
          </p>
          <p className="text-xs text-slate-600">
            {summary.uniqueSuppliers} supplier tempo
          </p>
        </div>
      </div>

      {/* Baris 2: Grafik & Kategori */}
      <div className="grid grid-cols-1 xl:grid-cols-12 gap-4">
        <div className="xl:col-span-8 bg-white rounded-2xl p-5 shadow-sm border border-slate-200/70">
          <h2 className="text-sm sm:text-base font-bold text-[#04132B] mb-3">
            Tren Pengeluaran Pembelian (30 Hari Terakhir)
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
                  name="Pembelian Lunas"
                  fill="#04132B"
                  barSize={18}
                  radius={[4, 4, 0, 0]}
                />
                <Bar
                  dataKey="tambahan"
                  name="Pembelian Tempo"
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
            Kategori Suku Cadang Terbanyak
          </h2>

          <div className="space-y-3.5 my-auto">
            {kategoriTerlaris.length === 0 ? (
              <p className="text-xs text-slate-400">Belum ada data pembelian.</p>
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
            Tabel Riwayat Pembelian Suku Cadang
          </h2>
          <span className="text-xs text-slate-500">
            Menampilkan {paginatedRows.length} dari {filteredRows.length} PO
          </span>
        </div>

        <div className="overflow-x-auto rounded-xl border border-slate-200/70">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="bg-slate-50/90 border-b border-slate-200/70 text-[11px] font-bold uppercase tracking-wider text-slate-600">
                <th className="py-3 px-4">No. PO</th>
                <th className="py-3 px-4 text-center">Tanggal (WIB)</th>
                <th className="py-3 px-4">Supplier</th>
                <th className="py-3 px-4 text-center">Total Item</th>
                <th className="py-3 px-4 text-right">Total Nominal</th>
                <th className="py-3 px-4 text-center">Status</th>
                <th className="py-3 px-4 text-center">Aksi</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 text-xs sm:text-sm text-slate-700">
              {paginatedRows.length === 0 ? (
                <tr>
                  <td
                    colSpan={7}
                    className="py-8 text-center text-xs sm:text-sm text-slate-500"
                  >
                    Tidak ada riwayat pembelian yang sesuai dengan filter.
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
                      {row.totalItem} Unit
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
                        {row.status}
                      </span>
                    </td>
                    <td className="py-3 px-4 text-center whitespace-nowrap">
                      <button
                        type="button"
                        onClick={() => setDetailInvoice(row)}
                        className="inline-flex items-center gap-1.5 px-3 py-1 rounded-lg bg-orange-50 hover:bg-[#FF7A1A] text-[#d9620c] hover:text-white font-semibold text-xs transition cursor-pointer"
                      >
                        <Eye className="w-3.5 h-3.5" />
                        <span>Detail</span>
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

      {/* Modal Detail Invoice Pembelian */}
      {detailInvoice && (
        <div
          onClick={() => setDetailInvoice(null)}
          className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/40"
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="bg-white rounded-2xl w-full max-w-md p-5 shadow-xl border border-slate-200"
          >
            <div className="flex items-center justify-between pb-3 border-b border-slate-100">
              <div>
                <h3 className="text-base font-bold text-[#04132B]">
                  Detail PO {detailInvoice.noInvoice}
                </h3>
                <p className="text-xs text-slate-500">
                  {detailInvoice.supplier} • {detailInvoice.tanggal} • Petugas:{" "}
                  {detailInvoice.petugas}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setDetailInvoice(null)}
                className="p-1.5 rounded-lg text-slate-400 hover:text-slate-700 hover:bg-slate-100 cursor-pointer"
                aria-label="Tutup Detail"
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
                <span>Total Nominal</span>
                <span>{detailInvoice.totalNominal}</span>
              </div>
            </div>

            <div className="mt-4 flex justify-end">
              <button
                type="button"
                onClick={() => setDetailInvoice(null)}
                className="px-4 py-2 rounded-xl bg-[#FF7A1A] hover:bg-[#e5680e] text-white font-semibold text-xs cursor-pointer"
              >
                Tutup
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}