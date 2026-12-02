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

export default function LaporanPenjualan() {
  const { barangList } = useInventory();
  const [transactions, setTransactions] = useState([]);
  const [selectedKategori, setSelectedKategori] = useState("Semua Kategori");
  const [searchQuery, setSearchQuery] = useState("");
  const [detailFaktur, setDetailFaktur] = useState(null);
  const [currentPage, setCurrentPage] = useState(1);

  useEffect(() => {
    const loadTransactions = async () => {
      try {
        const res = await api.get("/transactions");
        setTransactions(res.data?.data || []);
      } catch (error) {
        toast.error(
          error.response?.data?.message || "Gagal memuat laporan penjualan.",
        );
      }
    };
    loadTransactions();
  }, []);

  useEffect(() => {
    if (!detailFaktur) return;
    const handleKeyDown = (e) => {
      if (e.key === "Escape") setDetailFaktur(null);
    };
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [detailFaktur]);

  const productMetaBySku = useMemo(() => {
    const map = {};
    for (const b of barangList) {
      map[b.sku] = {
        tipeMotor: b.tipeMotor || "Universal",
        hargaBeli: Number(b.hargaBeli || 0),
      };
    }
    return map;
  }, [barangList]);

  const kategoriOptions = useMemo(() => {
    const tipes = Array.from(
      new Set(barangList.map((b) => b.tipeMotor).filter(Boolean)),
    );
    return ["Semua Kategori", ...tipes];
  }, [barangList]);

  const riwayatRows = useMemo(() => {
    return transactions.map((t) => {
      const details = t.transaction_details || [];
      const totalItem = details.reduce(
        (s, d) => s + Number(d.quantity || 0),
        0,
      );
      const nominalAngka = Number(t.total_amount || 0);
      const firstSku = details[0]?.products?.sku_code;
      const kategoriUtama = productMetaBySku[firstSku]?.tipeMotor || "Universal";

      let marginEst = 0;
      for (const d of details) {
        const modal = productMetaBySku[d.products?.sku_code]?.hargaBeli || 0;
        const jual = Number(d.unit_price_at_sale || 0);
        marginEst += Math.max(0, jual - modal) * Number(d.quantity || 0);
      }

      return {
        id: t.transaction_id,
        rawDate: t.transaction_date,
        noFaktur: t.invoice_number,
        tanggal: formatTanggalWib(t.transaction_date),
        pelanggan: t.customers?.customer_name || "Pelanggan Umum",
        petugas: t.users?.full_name || t.users?.username || "-",
        kategori: kategoriUtama,
        totalItem,
        nominalAngka,
        marginEst,
        totalNominal: formatRupiah(nominalAngka),
        status: t.status === "completed" ? "Lunas" : "Tempo",
        items: details.map((d) => ({
          kode: d.products?.sku_code || "-",
          nama: d.products?.product_name || "-",
          qty: `${d.quantity} ${d.products?.unit || "Unit"}`,
          subtotal: formatRupiah(d.subtotal),
        })),
      };
    });
  }, [transactions, productMetaBySku]);

  const filteredRows = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return riwayatRows.filter((row) => {
      const matchKategori =
        selectedKategori === "Semua Kategori" ||
        row.kategori.toLowerCase() === selectedKategori.toLowerCase();
      const matchSearch =
        !q ||
        row.noFaktur.toLowerCase().includes(q) ||
        row.pelanggan.toLowerCase().includes(q) ||
        row.tanggal.toLowerCase().includes(q) ||
        row.totalNominal.toLowerCase().includes(q) ||
        row.status.toLowerCase().includes(q);
      return matchKategori && matchSearch;
    });
  }, [riwayatRows, selectedKategori, searchQuery]);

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
    const totalOmzet = filteredRows.reduce((s, r) => s + r.nominalAngka, 0);
    const totalVolume = filteredRows.reduce((s, r) => s + r.totalItem, 0);
    const avgPenjualan =
      filteredRows.length > 0 ? totalOmzet / filteredRows.length : 0;
    const totalMargin = filteredRows.reduce((s, r) => s + r.marginEst, 0);
    return {
      totalOmzet,
      totalVolume,
      avgPenjualan,
      totalMargin,
    };
  }, [filteredRows]);

  const trenPenjualanData = useMemo(() => {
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
      const utama = inRange.reduce((s, r) => s + r.nominalAngka, 0);
      const tambahan = inRange.reduce((s, r) => s + r.marginEst, 0);

      return {
        periode: `Minggu ${idx + 1}`,
        utama,
        tambahan,
      };
    });
  }, [filteredRows]);

  const pelangganTeraktifList = useMemo(() => {
    const map = {};
    for (const row of filteredRows) {
      map[row.pelanggan] = (map[row.pelanggan] || 0) + row.nominalAngka;
    }
    const icons = [Disc, Droplets, Gauge];
    return Object.entries(map)
      .sort((a, b) => b[1] - a[1])
      .slice(0, 3)
      .map(([nama, total], idx) => ({
        id: nama,
        nama,
        ringkasan: `Total ${formatRupiah(total)}`,
        icon: icons[idx % icons.length],
      }));
  }, [filteredRows]);

  const handleEksporLaporan = () => {
    const headers = [
      "No. Faktur",
      "Tanggal (WIB)",
      "Pelanggan / Tujuan",
      "Total Item",
      "Total Nominal",
      "Status",
    ];
    const lines = [
      headers.join(","),
      ...filteredRows.map((row) =>
        [
          `"${row.noFaktur}"`,
          `"${row.tanggal}"`,
          `"${row.pelanggan}"`,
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
    link.download = "laporan-penjualan-motostock.csv";
    link.click();
    URL.revokeObjectURL(url);
    toast.success("Laporan penjualan berhasil diekspor ke CSV.");
  };

  return (
    <div className="space-y-4">
      {/* Baris Filter & Tombol Ekspor */}
      <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-3">
        <div className="flex flex-wrap items-center gap-2.5">
          <div className="inline-flex items-center gap-1.5 text-xs font-bold text-[#04132B]">
            <span>Kategori</span>
            <select
              value={selectedKategori}
              onChange={(e) => {
                setSelectedKategori(e.target.value);
                setCurrentPage(1);
              }}
              aria-label="Filter Kategori"
              className="px-3.5 py-1.5 rounded-full bg-white border border-slate-300 text-xs font-semibold text-[#04132B] shadow-2xs focus:outline-none focus:border-[#FF7A1A] cursor-pointer"
            >
              {kategoriOptions.map((kat) => (
                <option key={kat} value={kat}>
                  {kat}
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
              placeholder="Cari faktur / pelanggan..."
              aria-label="Cari no faktur atau pelanggan"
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

      {/* Baris 1: 4 Kartu Metrik Penjualan */}
      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
        <div className="bg-[#04132B] text-white rounded-2xl p-5 shadow-sm flex flex-col justify-between min-h-[124px]">
          <p className="text-xs font-semibold text-slate-200">
            Total Omzet Penjualan
          </p>
          <p className="text-2xl sm:text-3xl font-extrabold tracking-tight my-1.5">
            {formatRupiah(summary.totalOmzet)}
          </p>
          <p className="text-xs text-slate-300">
            {filteredRows.length} transaksi
          </p>
        </div>

        <div className="bg-[#FF7A1A] text-white rounded-2xl p-5 shadow-sm flex flex-col justify-between min-h-[124px]">
          <p className="text-xs font-semibold text-white/95">
            Volume Penjualan
          </p>
          <p className="text-2xl sm:text-3xl font-extrabold tracking-tight my-1.5">
            {summary.totalVolume.toLocaleString("id-ID")} Unit
          </p>
          <p className="text-xs text-white/90">Suku cadang keluar</p>
        </div>

        <div className="bg-[#DCDFE4] text-[#04132B] rounded-2xl p-5 shadow-sm flex flex-col justify-between min-h-[124px]">
          <p className="text-xs font-semibold text-slate-800">
            Rata-rata Penjualan
          </p>
          <p className="text-2xl sm:text-3xl font-extrabold tracking-tight my-1.5">
            {formatRupiah(summary.avgPenjualan)}
          </p>
          <p className="text-xs text-slate-700">per transaksi</p>
        </div>

        <div className="bg-white text-[#04132B] rounded-2xl p-5 shadow-sm border border-slate-200/70 flex flex-col justify-between min-h-[124px]">
          <p className="text-xs font-semibold text-slate-800">
            Margin Kotor (Est.)
          </p>
          <p className="text-2xl sm:text-3xl font-extrabold tracking-tight my-1.5">
            {formatRupiah(summary.totalMargin)}
          </p>
          <p className="text-xs text-slate-600">Selisih jual & modal</p>
        </div>
      </div>

      {/* Baris 2: Grafik & Pelanggan Teraktif */}
      <div className="grid grid-cols-1 xl:grid-cols-12 gap-4">
        <div className="xl:col-span-8 bg-white rounded-2xl p-5 shadow-sm border border-slate-200/70">
          <h2 className="text-sm sm:text-base font-bold text-[#04132B] mb-3">
            Tren Omzet & Margin Penjualan (30 Hari Terakhir)
          </h2>

          <div className="h-56 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart
                data={trenPenjualanData}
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
                  name="Omzet Penjualan"
                  fill="#04132B"
                  barSize={18}
                  radius={[4, 4, 0, 0]}
                />
                <Bar
                  dataKey="tambahan"
                  name="Estimasi Margin"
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
            Pelanggan Teraktif
          </h2>

          <div className="space-y-3.5 my-auto">
            {pelangganTeraktifList.length === 0 ? (
              <p className="text-xs text-slate-400">Belum ada data penjualan.</p>
            ) : (
              pelangganTeraktifList.map((pel) => {
                const IconComponent = pel.icon;
                return (
                  <div key={pel.id} className="flex items-center gap-3.5 py-1">
                    <div className="w-11 h-11 rounded-full bg-slate-100 text-slate-600 flex items-center justify-center shrink-0">
                      <IconComponent className="w-5 h-5" />
                    </div>
                    <div>
                      <p className="text-sm font-bold text-[#04132B] leading-tight">
                        {pel.nama}
                      </p>
                      <p className="text-xs font-semibold text-slate-600 mt-0.5">
                        {pel.ringkasan}
                      </p>
                    </div>
                  </div>
                );
              })
            )}
          </div>
        </div>
      </div>

      {/* Baris 3: Tabel Riwayat Faktur Penjualan */}
      <div className="bg-white rounded-2xl p-5 shadow-sm border border-slate-200/70">
        <div className="flex items-center justify-between gap-3 mb-3.5">
          <h2 className="text-sm sm:text-base font-bold text-[#04132B]">
            Riwayat Faktur Penjualan
          </h2>
          <span className="text-xs text-slate-500">
            Menampilkan {paginatedRows.length} dari {filteredRows.length} faktur
          </span>
        </div>

        <div className="overflow-x-auto rounded-xl border border-slate-200/70">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="bg-slate-50/90 border-b border-slate-200/70 text-[11px] font-bold uppercase tracking-wider text-slate-600">
                <th className="py-3 px-4">No. Faktur</th>
                <th className="py-3 px-4 text-center">Tanggal (WIB)</th>
                <th className="py-3 px-4">Pelanggan / Tujuan</th>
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
                    Tidak ada riwayat penjualan yang sesuai dengan filter.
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
                        {row.noFaktur}
                      </span>
                    </td>
                    <td className="py-3 px-4 text-center text-slate-600 whitespace-nowrap">
                      {row.tanggal}
                    </td>
                    <td className="py-3 px-4 font-semibold text-[#04132B]">
                      {row.pelanggan}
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
                        onClick={() => setDetailFaktur(row)}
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

      {/* Modal Detail Faktur Penjualan */}
      {detailFaktur && (
        <div
          onClick={() => setDetailFaktur(null)}
          className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/40"
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="bg-white rounded-2xl w-full max-w-md p-5 shadow-xl border border-slate-200"
          >
            <div className="flex items-center justify-between pb-3 border-b border-slate-100">
              <div>
                <h3 className="text-base font-bold text-[#04132B]">
                  Detail Faktur {detailFaktur.noFaktur}
                </h3>
                <p className="text-xs text-slate-500">
                  {detailFaktur.pelanggan} • {detailFaktur.tanggal} • Petugas:{" "}
                  {detailFaktur.petugas}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setDetailFaktur(null)}
                className="p-1.5 rounded-lg text-slate-400 hover:text-slate-700 hover:bg-slate-100 cursor-pointer"
                aria-label="Tutup Detail"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="mt-4 space-y-2.5 text-xs sm:text-sm">
              {detailFaktur.items.map((item, idx) => (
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
                <span>{detailFaktur.totalNominal}</span>
              </div>
            </div>

            <div className="mt-4 flex justify-end">
              <button
                type="button"
                onClick={() => setDetailFaktur(null)}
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