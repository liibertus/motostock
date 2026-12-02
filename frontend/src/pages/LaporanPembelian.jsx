import { useMemo, useState } from "react";
import {
  ResponsiveContainer,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
} from "recharts";
import { Disc, Droplets, Gauge, Search, Eye, X } from "lucide-react";
import { toast } from "sonner";

const trenPengeluaranData = [
  { periode: "Minggu 1", utama: 230000, tambahan: 145000 },
  { periode: "Minggu 2", utama: 280000, tambahan: 248000 },
  { periode: "Minggu 3", utama: 230000, tambahan: 350000 },
  { periode: "Minggu 4", utama: 325000, tambahan: 132000 },
];

const kategoriTerlaris = [
  {
    id: "matic",
    nama: "Matic",
    ringkasan: "Total 428 Unit",
    icon: Disc,
  },
  {
    id: "bebek",
    nama: "Bebek",
    ringkasan: "Total 124 Unit",
    icon: Droplets,
  },
  {
    id: "sport",
    nama: "Sport",
    ringkasan: "Total 524 Unit",
    icon: Gauge,
  },
];

const initialRiwayatPembelian = [
  {
    id: 1,
    noInvoice: "100000023",
    tanggal: "01/11/2026",
    supplier: "CV Sukses Jaya",
    totalItem: 38,
    totalNominal: "Rp 45.280.000",
    nominalAngka: 45280000,
    status: "Lunas",
    items: [
      {
        kode: "KMP-002",
        nama: "Kampas Rem Depan Vario",
        qty: "20 Set",
        subtotal: "Rp 18.500.000",
      },
      {
        kode: "BSI-003",
        nama: "Busi NGK",
        qty: "18 Set",
        subtotal: "Rp 26.780.000",
      },
    ],
  },
  {
    id: 2,
    noInvoice: "100000024",
    tanggal: "08/11/2026",
    supplier: "PT Nusantara Oli",
    totalItem: 24,
    totalNominal: "Rp 14.800.000",
    nominalAngka: 14800000,
    status: "Lunas",
    items: [
      {
        kode: "OLI-001",
        nama: "Oli MPX2 0.8L",
        qty: "24 Btl",
        subtotal: "Rp 14.800.000",
      },
    ],
  },
  {
    id: 3,
    noInvoice: "100000025",
    tanggal: "15/11/2026",
    supplier: "UD Bintang Part",
    totalItem: 16,
    totalNominal: "Rp 8.500.000",
    nominalAngka: 8500000,
    status: "Tempo",
    items: [
      {
        kode: "VBL-004",
        nama: "V-Belt Vario",
        qty: "16 Set",
        subtotal: "Rp 8.500.000",
      },
    ],
  },
];

const getStatusBadgeStyle = (status) => {
  if (status === "Lunas") {
    return "bg-emerald-50 text-emerald-700 ring-1 ring-emerald-200";
  }
  return "bg-amber-50 text-amber-800 ring-1 ring-amber-200";
};

export default function LaporanPembelian() {
  const [periodeRange, setPeriodeRange] = useState("01/11/2026 - 30/11/2026");
  const [selectedSupplier, setSelectedSupplier] = useState("Semua Supplier");
  const [searchQuery, setSearchQuery] = useState("");
  const [detailInvoice, setDetailInvoice] = useState(null);

  const supplierOptions = useMemo(() => {
    const unique = Array.from(
      new Set(initialRiwayatPembelian.map((row) => row.supplier)),
    );
    return ["Semua Supplier", ...unique];
  }, []);

  const filteredRows = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return initialRiwayatPembelian.filter((row) => {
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
  }, [selectedSupplier, searchQuery]);

  const handleEksporLaporan = () => {
    const headers = [
      "No. Invoice",
      "Tanggal",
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
          <input
            type="text"
            value={periodeRange}
            onChange={(e) => setPeriodeRange(e.target.value)}
            aria-label="Rentang Tanggal"
            className="w-44 sm:w-48 px-3.5 py-1.5 rounded-full bg-white border border-slate-300 text-xs font-semibold text-[#04132B] shadow-2xs focus:outline-none focus:border-[#FF7A1A]"
          />

          <div className="inline-flex items-center gap-1.5 text-xs font-bold text-[#04132B]">
            <span>Supplier</span>
            <select
              value={selectedSupplier}
              onChange={(e) => setSelectedSupplier(e.target.value)}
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
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Cari invoice / supplier..."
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
            Rp 45.280.000
          </p>
          <p className="text-xs text-slate-300">38 transaksi</p>
        </div>

        <div className="bg-[#FF7A1A] text-white rounded-2xl p-5 shadow-sm flex flex-col justify-between min-h-[124px]">
          <p className="text-xs font-semibold text-white/95">Total Kuantitas</p>
          <p className="text-2xl sm:text-3xl font-extrabold tracking-tight my-1.5">
            1.240 Unit
          </p>
          <p className="text-xs text-white/90">Suku cadang masuk</p>
        </div>

        <div className="bg-[#DCDFE4] text-[#04132B] rounded-2xl p-5 shadow-sm flex flex-col justify-between min-h-[124px]">
          <p className="text-xs font-semibold text-slate-800">
            Rata-rata Order
          </p>
          <p className="text-2xl sm:text-3xl font-extrabold tracking-tight my-1.5">
            Rp 1.191.500
          </p>
          <p className="text-xs text-slate-700">per transaksi</p>
        </div>

        <div className="bg-white text-[#04132B] rounded-2xl p-5 shadow-sm border border-slate-200/70 flex flex-col justify-between min-h-[124px]">
          <p className="text-xs font-semibold text-slate-800">
            Utang Dagang Aktif
          </p>
          <p className="text-2xl sm:text-3xl font-extrabold tracking-tight my-1.5">
            Rp 8.500.000
          </p>
          <p className="text-xs text-slate-600">3 supplier</p>
        </div>
      </div>

      {/* Baris 2: Grafik Tren Pengeluaran Pembelian + Kategori Suku Cadang Terlaris */}
      <div className="grid grid-cols-1 xl:grid-cols-12 gap-4">
        <div className="xl:col-span-8 bg-white rounded-2xl p-5 shadow-sm border border-slate-200/70">
          <h2 className="text-sm sm:text-base font-bold text-[#04132B] mb-3">
            Tren Pengeluaran Pembelian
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
                  domain={[0, 400000]}
                  ticks={[0, 100000, 200000, 300000, 400000]}
                  tickFormatter={(val) =>
                    val === 0 ? "0" : val.toLocaleString("id-ID")
                  }
                  tick={{ fill: "#04132B", fontSize: 11, fontWeight: 600 }}
                  axisLine={{ stroke: "#CBD5E1" }}
                  tickLine={false}
                />
                <Tooltip
                  formatter={(value) =>
                    `Rp ${Number(value).toLocaleString("id-ID")}`
                  }
                  contentStyle={{
                    borderRadius: "12px",
                    border: "1px solid #E2E8F0",
                    fontSize: "12px",
                  }}
                />
                <Bar
                  dataKey="utama"
                  name="Pembelian Utama"
                  fill="#04132B"
                  barSize={18}
                  radius={[4, 4, 0, 0]}
                />
                <Bar
                  dataKey="tambahan"
                  name="Pembelian Tambahan"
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
            Kategori Suku Cadang Terlaris
          </h2>

          <div className="space-y-3.5 my-auto">
            {kategoriTerlaris.map((kat) => {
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
            })}
          </div>
        </div>
      </div>

      {/* Baris 3: Tabel Riwayat Transaksi / Pembelian */}
      <div className="bg-white rounded-2xl p-5 shadow-sm border border-slate-200/70">
        <div className="flex items-center justify-between gap-3 mb-3.5">
          <h2 className="text-sm sm:text-base font-bold text-[#04132B]">
            Tabel Riwayat Transaksi Suku Cadang
          </h2>
          <span className="text-xs text-slate-500">
            Menampilkan {filteredRows.length} dari{" "}
            {initialRiwayatPembelian.length} invoice
          </span>
        </div>

        <div className="overflow-x-auto rounded-xl border border-slate-200/70">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="bg-slate-50/90 border-b border-slate-200/70 text-[11px] font-bold uppercase tracking-wider text-slate-600">
                <th className="py-3 px-4">No. Invoice</th>
                <th className="py-3 px-4 text-center">Tanggal</th>
                <th className="py-3 px-4">Pelanggan / Supplier</th>
                <th className="py-3 px-4 text-center">Total Item</th>
                <th className="py-3 px-4 text-right">Total Nominal</th>
                <th className="py-3 px-4 text-center">Status</th>
                <th className="py-3 px-4 text-center">Aksi</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 text-xs sm:text-sm text-slate-700">
              {filteredRows.length === 0 ? (
                <tr>
                  <td
                    colSpan={7}
                    className="py-8 text-center text-xs sm:text-sm text-slate-500"
                  >
                    Tidak ada riwayat pembelian yang sesuai dengan filter.
                  </td>
                </tr>
              ) : (
                filteredRows.map((row) => (
                  <tr
                    key={row.id}
                    className="hover:bg-slate-50/90 transition-colors"
                  >
                    <td className="py-3 px-4 whitespace-nowrap">
                      <span className="inline-block px-2.5 py-0.5 rounded-md bg-slate-100 text-xs font-bold text-[#04132B]">
                        #{row.noInvoice}
                      </span>
                    </td>
                    <td className="py-3 px-4 text-center text-slate-600 whitespace-nowrap">
                      {row.tanggal}
                    </td>
                    <td className="py-3 px-4 font-semibold text-[#04132B]">
                      {row.supplier}
                    </td>
                    <td className="py-3 px-4 text-center font-bold text-[#04132B] whitespace-nowrap">
                      {row.totalItem} Item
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
      </div>

      {/* Modal Detail Invoice Pembelian */}
      {detailInvoice && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/40">
          <div className="bg-white rounded-2xl w-full max-w-md p-5 shadow-xl border border-slate-200">
            <div className="flex items-center justify-between pb-3 border-b border-slate-100">
              <div>
                <h3 className="text-base font-bold text-[#04132B]">
                  Detail Invoice #{detailInvoice.noInvoice}
                </h3>
                <p className="text-xs text-slate-500">
                  {detailInvoice.supplier} • {detailInvoice.tanggal}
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
              {detailInvoice.items.map((item) => (
                <div
                  key={item.kode}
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
