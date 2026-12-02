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
import { Disc, Droplets, Gauge, Search, X } from "lucide-react";
import { toast } from "sonner";

const trenPenjualanData = [
  { periode: "Buek 1", utama: 230000, tambahan: 145000 },
  { periode: "Buek 2", utama: 280000, tambahan: 248000 },
  { periode: "Buek 3", utama: 230000, tambahan: 350000 },
  { periode: "Buek 4", utama: 325000, tambahan: 132000 },
];

const supplierTeraktifList = [
  {
    id: "sup-1",
    nama: "CV Sukses Jaya",
    ringkasan: "Total 45.280.000",
    icon: Disc,
  },
  {
    id: "sup-2",
    nama: "PT Nusantara Oli",
    ringkasan: "Total 1.240.000",
    icon: Droplets,
  },
  {
    id: "sup-3",
    nama: "UD Bintang Part",
    ringkasan: "Total 8.500.000",
    icon: Gauge,
  },
];

const kategoriOptions = ["Semua Kategori", "Matic", "Bebek", "Sport"];

const initialRiwayatPenjualan = [
  {
    id: 1,
    noFaktur: "100000023",
    tanggal: "01/11/2026",
    supplier: "CV Sukses Jaya",
    kategori: "Matic",
    totalItem: 38,
    totalNominal: "Rp 45.280.000",
    statuses: ["Lunas", "Tempo"],
    items: [
      {
        kode: "KMP-002",
        nama: "Kampas Rem Depan Vario",
        qty: "20 Set",
        subtotal: "Rp 24.000.000",
      },
      {
        kode: "OLI-001",
        nama: "Oli MPX2 0.8L",
        qty: "18 Btl",
        subtotal: "Rp 21.280.000",
      },
    ],
  },
  {
    id: 2,
    noFaktur: "100000024",
    tanggal: "09/11/2026",
    supplier: "PT Nusantara Oli",
    kategori: "Bebek",
    totalItem: 16,
    totalNominal: "Rp 11.440.000",
    statuses: ["Lunas"],
    items: [
      {
        kode: "BSI-003",
        nama: "Busi NGK Supra",
        qty: "16 Set",
        subtotal: "Rp 11.440.000",
      },
    ],
  },
  {
    id: 3,
    noFaktur: "100000025",
    tanggal: "18/11/2026",
    supplier: "UD Bintang Part",
    kategori: "Sport",
    totalItem: 10,
    totalNominal: "Rp 7.600.000",
    statuses: ["Lunas"],
    items: [
      {
        kode: "RNT-001",
        nama: "Rantai & Gear Set Sport",
        qty: "10 Set",
        subtotal: "Rp 7.600.000",
      },
    ],
  },
];

const getStatusBadgeStyle = (status) => {
  if (status === "Lunas") {
    return "bg-emerald-500 text-white";
  }
  return "bg-lime-300 text-[#04132B]";
};

export default function LaporanPenjualan() {
  const [periodeRange, setPeriodeRange] = useState("01/11/2026 - 30/11/2026");
  const [selectedKategori, setSelectedKategori] = useState("Semua Kategori");
  const [searchQuery, setSearchQuery] = useState("");
  const [detailFaktur, setDetailFaktur] = useState(null);

  const filteredRows = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return initialRiwayatPenjualan.filter((row) => {
      const matchKategori =
        selectedKategori === "Semua Kategori" ||
        row.kategori.toLowerCase() === selectedKategori.toLowerCase();
      const matchSearch =
        !q ||
        row.noFaktur.toLowerCase().includes(q) ||
        row.supplier.toLowerCase().includes(q) ||
        row.tanggal.toLowerCase().includes(q) ||
        row.totalNominal.toLowerCase().includes(q);
      return matchKategori && matchSearch;
    });
  }, [selectedKategori, searchQuery]);

  const handleEksporLaporan = () => {
    const headers = [
      "No. Faktur",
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
          `"${row.noFaktur}"`,
          `"${row.tanggal}"`,
          `"${row.supplier}"`,
          row.totalItem,
          `"${row.totalNominal}"`,
          `"${row.statuses.join(" / ")}"`,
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
          <input
            type="text"
            value={periodeRange}
            onChange={(e) => setPeriodeRange(e.target.value)}
            aria-label="Rentang Tanggal"
            className="w-44 sm:w-48 px-3.5 py-1.5 rounded-full bg-white border border-slate-200 text-xs font-semibold text-[#04132B] shadow-2xs focus:outline-none focus:border-[#FF7A1A]"
          />

          <div className="inline-flex items-center gap-1.5 text-xs font-bold text-[#04132B]">
            <span>Supplier</span>
            <select
              value={selectedKategori}
              onChange={(e) => setSelectedKategori(e.target.value)}
              aria-label="Filter Kategori"
              className="px-3.5 py-1.5 rounded-full bg-white border border-slate-200 text-xs font-semibold text-[#04132B] shadow-2xs focus:outline-none focus:border-[#FF7A1A] cursor-pointer"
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
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search"
              aria-label="Cari no faktur atau supplier"
              className="w-full pl-9 pr-4 py-1.5 rounded-full bg-white border border-slate-200 text-xs text-slate-700 placeholder-slate-400 shadow-2xs focus:outline-none focus:border-[#FF7A1A]"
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
            Rp 64.320.000
          </p>
          <p className="text-xs text-slate-300">54 transaksi</p>
        </div>

        <div className="bg-[#FF7A1A] text-white rounded-2xl p-5 shadow-sm flex flex-col justify-between min-h-[124px]">
          <p className="text-xs font-semibold text-white/95">
            Volume Penjualan
          </p>
          <p className="text-2xl sm:text-3xl font-extrabold tracking-tight my-1.5">
            985 Unit
          </p>
          <p className="text-xs text-white/90">Suku cadang keluar</p>
        </div>

        <div className="bg-[#DCDFE4] text-[#04132B] rounded-2xl p-5 shadow-sm flex flex-col justify-between min-h-[124px]">
          <p className="text-xs font-semibold text-slate-800">
            Rata-rata Penjualan
          </p>
          <p className="text-2xl sm:text-3xl font-extrabold tracking-tight my-1.5">
            Rp 1.191.100
          </p>
          <p className="text-xs text-slate-700">per transaksi</p>
        </div>

        <div className="bg-white text-[#04132B] rounded-2xl p-5 shadow-sm border border-slate-200/70 flex flex-col justify-between min-h-[124px]">
          <p className="text-xs font-semibold text-slate-800">
            Margin Kotor (Est.)
          </p>
          <p className="text-2xl sm:text-3xl font-extrabold tracking-tight my-1.5">
            Rp 18.250.000
          </p>
          <p className="text-xs text-slate-600">30 hari terakhir</p>
        </div>
      </div>

      {/* Baris 2: Grafik Tren Pengeluaran Penjualan + Supplier Teraktif */}
      <div className="grid grid-cols-1 xl:grid-cols-12 gap-4">
        <div className="xl:col-span-8 bg-white rounded-2xl p-5 shadow-sm border border-slate-200/70">
          <h2 className="text-sm sm:text-base font-bold text-[#04132B] mb-3">
            Tren Pengeluaran Penjualan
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
                  name="Penjualan Utama"
                  fill="#04132B"
                  barSize={18}
                  radius={[2, 2, 0, 0]}
                />
                <Bar
                  dataKey="tambahan"
                  name="Penjualan Tambahan"
                  fill="#FF7A1A"
                  barSize={18}
                  radius={[2, 2, 0, 0]}
                />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

        <div className="xl:col-span-4 bg-white rounded-2xl p-5 shadow-sm border border-slate-200/70 flex flex-col justify-between">
          <h2 className="text-sm sm:text-base font-bold text-[#04132B] mb-2">
            Supplier Teraktif
          </h2>

          <div className="space-y-3.5 my-auto">
            {supplierTeraktifList.map((sup) => {
              const IconComponent = sup.icon;
              return (
                <div key={sup.id} className="flex items-center gap-3.5 py-1">
                  <div className="w-11 h-11 rounded-full bg-slate-200/80 text-slate-500 flex items-center justify-center shrink-0">
                    <IconComponent className="w-5 h-5" />
                  </div>
                  <div>
                    <p className="text-sm font-bold text-[#04132B] leading-tight">
                      {sup.nama}
                    </p>
                    <p className="text-xs font-semibold text-slate-600 mt-0.5">
                      {sup.ringkasan}
                    </p>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      </div>

      {/* Baris 3: Tabel Riwayat Penjualan */}
      <div className="bg-white rounded-2xl p-5 shadow-sm border border-slate-200/70">
        <h2 className="text-sm sm:text-base font-bold text-[#04132B] mb-3">
          Ringkasan Stok Kritis & Aktivitas Terbaru
        </h2>

        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="border-b border-slate-200 text-xs font-bold text-[#04132B]">
                <th className="py-2.5 pr-3">No. Faktur</th>
                <th className="py-2.5 px-3 text-center">Tanggal</th>
                <th className="py-2.5 px-3">Supplier</th>
                <th className="py-2.5 px-3 text-center">Total Item</th>
                <th className="py-2.5 px-3 text-center">Total Nominal</th>
                <th className="py-2.5 px-3 text-center">Status</th>
                <th className="py-2.5 pl-3 text-right">Aksi</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 text-xs sm:text-sm text-slate-700">
              {filteredRows.length === 0 ? (
                <tr>
                  <td
                    colSpan={7}
                    className="py-6 text-center text-xs sm:text-sm text-slate-500"
                  >
                    Tidak ada riwayat penjualan yang sesuai dengan filter.
                  </td>
                </tr>
              ) : (
                filteredRows.map((row) => (
                  <tr key={row.id} className="hover:bg-slate-50/80 transition">
                    <td className="py-3 pr-3 font-bold text-[#04132B] whitespace-nowrap">
                      {row.noFaktur}
                    </td>
                    <td className="py-3 px-3 text-center font-medium text-slate-700 whitespace-nowrap">
                      {row.tanggal}
                    </td>
                    <td className="py-3 px-3 font-medium text-slate-800">
                      {row.supplier}
                    </td>
                    <td className="py-3 px-3 text-center font-bold text-[#04132B] whitespace-nowrap">
                      {row.totalItem}
                    </td>
                    <td className="py-3 px-3 text-center font-bold text-[#04132B] whitespace-nowrap">
                      {row.totalNominal}
                    </td>
                    <td className="py-3 px-3 text-center whitespace-nowrap">
                      <div className="inline-flex items-center gap-1.5">
                        {row.statuses.map((st) => (
                          <span
                            key={st}
                            className={`px-2.5 py-0.5 rounded-full text-[11px] font-bold ${getStatusBadgeStyle(
                              st,
                            )}`}
                          >
                            {st}
                          </span>
                        ))}
                      </div>
                    </td>
                    <td className="py-3 pl-3 text-right whitespace-nowrap">
                      <button
                        type="button"
                        onClick={() => setDetailFaktur(row)}
                        className="font-semibold text-[#FF7A1A] hover:text-[#e5680e] hover:underline transition cursor-pointer"
                      >
                        Detail
                      </button>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Modal Detail Faktur Penjualan */}
      {detailFaktur && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/40">
          <div className="bg-white rounded-2xl w-full max-w-md p-5 shadow-xl border border-slate-200">
            <div className="flex items-center justify-between pb-3 border-b border-slate-100">
              <div>
                <h3 className="text-base font-bold text-[#04132B]">
                  Detail Faktur #{detailFaktur.noFaktur}
                </h3>
                <p className="text-xs text-slate-500">
                  {detailFaktur.supplier} • {detailFaktur.tanggal}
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
              {detailFaktur.items.map((item) => (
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
