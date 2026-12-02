import { useState } from "react";
import { useNavigate } from "react-router-dom";
import {
  ResponsiveContainer,
  ComposedChart,
  Area,
  Line,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ReferenceArea,
} from "recharts";
import { toast } from "sonner";

const proyeksiData = [
  { hari: "1", demand: 122, safetyStock: 50 },
  { hari: "3", demand: 110, safetyStock: 50 },
  { hari: "5", demand: 114, safetyStock: 50 },
  { hari: "7", demand: 150, safetyStock: 50 },
  { hari: "9", demand: 79, safetyStock: 50 },
  { hari: "11", demand: 130, safetyStock: 50 },
  { hari: "13", demand: 94, safetyStock: 50 },
  { hari: "18", demand: 100, safetyStock: 50 },
  { hari: "27", demand: 112, safetyStock: 50 },
  { hari: "34", demand: 91, safetyStock: 50 },
];

const prioritasRestock = [
  {
    sku: "KMP-002",
    nama: "Kampas Rem",
    sisaHari: "2 Hari Lagi",
    persenBar: 24,
    barColor: "bg-red-500",
    textColor: "text-red-500",
  },
  {
    sku: "OLI-001",
    nama: "Oli Mesin Matic",
    sisaHari: "4 Hari Lagi",
    persenBar: 56,
    barColor: "bg-[#FF7A1A]",
    textColor: "text-[#FF7A1A]",
  },
  {
    sku: "VBL-004",
    nama: "V-Belt Vario",
    sisaHari: "5 Hari Lagi",
    persenBar: 68,
    barColor: "bg-[#FF7A1A]",
    textColor: "text-[#FF7A1A]",
  },
];

const tabelPrediksiRows = [
  {
    sku: "KMP-002",
    nama: "Kampas Rem Depan Vario",
    stokLayak: "5 Set",
    movAvg: "2.5 Unit",
    estHabis: "2 Hari",
    estUrgency: "critical",
    saranRestock: "+40 Set",
  },
  {
    sku: "OLI-001",
    nama: "Oli MPX2 0.8L",
    stokLayak: "8 Btl",
    movAvg: "2.0 Unit",
    estHabis: "4 Hari",
    estUrgency: "warning",
    saranRestock: "+35 Btl",
  },
  {
    sku: "BSI-003",
    nama: "Busi NGK",
    stokLayak: "12 Set",
    movAvg: "2.4 Unit",
    estHabis: "5 Hari",
    estUrgency: "warning",
    saranRestock: "+30 Set",
  },
  {
    sku: "BSI-002",
    nama: "Busi",
    stokLayak: "10 Set",
    movAvg: "2.5 Unit",
    estHabis: "2 Hari",
    estUrgency: "warning",
    saranRestock: "+35 Set",
  },
];

const getEstBadgeClass = (urgency) => {
  if (urgency === "critical") {
    return "bg-red-500 text-white";
  }
  return "bg-[#FF7A1A] text-white";
};

export default function Forecasting() {
  const navigate = useNavigate();
  const [selectedSku, setSelectedSku] = useState(null);

  const handleBuatOrder = (row) => {
    setSelectedSku(row.sku);
    toast.success(
      `Rekomendasi restock ${row.sku} (${row.saranRestock}) disiapkan untuk pembelian.`,
    );
    navigate("/transaksi/pembelian", {
      state: {
        prefillSku: row.sku,
        prefillNama: row.nama,
        prefillQty: row.saranRestock,
      },
    });
  };

  return (
    <div className="space-y-4">
      {/* Baris Atas: Tren Pemakaian & Proyeksi Stok + Prioritas Restock Segera */}
      <div className="grid grid-cols-1 xl:grid-cols-12 gap-4">
        {/* Kiri: Grafik Area & Garis Demand + Safety Stock + Forecast Zone */}
        <div className="xl:col-span-8 bg-white rounded-2xl p-5 shadow-sm border border-slate-200/70">
          <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2 mb-3">
            <h2 className="text-sm sm:text-base font-bold text-[#04132B]">
              Tren Pemakaian & Proyeksi Stok
            </h2>

            <div className="flex flex-wrap items-center gap-4 text-xs text-slate-700">
              <span className="inline-flex items-center gap-1.5 font-medium">
                <span className="w-4 h-0.5 bg-[#E07A1F] inline-block" />
                Demand
              </span>
              <span className="inline-flex items-center gap-1.5 font-medium">
                <span className="w-4 border-t-2 border-dotted border-[#04132B] inline-block" />
                Safety Stock
              </span>
              <span className="inline-flex items-center gap-1.5 font-medium">
                <span className="w-3.5 h-3.5 rounded-xs bg-[#FDE5CC] inline-block" />
                Forecast Zone
              </span>
            </div>
          </div>

          <div className="h-60 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <ComposedChart
                data={proyeksiData}
                margin={{ top: 10, right: 12, left: -18, bottom: 0 }}
              >
                <defs>
                  <linearGradient
                    id="demandAreaGrad"
                    x1="0"
                    y1="0"
                    x2="0"
                    y2="1"
                  >
                    <stop offset="0%" stopColor="#FF7A1A" stopOpacity={0.22} />
                    <stop
                      offset="100%"
                      stopColor="#FF7A1A"
                      stopOpacity={0.02}
                    />
                  </linearGradient>
                </defs>

                <CartesianGrid
                  strokeDasharray="2 2"
                  vertical={false}
                  stroke="#E2E8F0"
                />
                <XAxis
                  dataKey="hari"
                  tick={{ fill: "#1E293B", fontSize: 11, fontWeight: 500 }}
                  axisLine={{ stroke: "#CBD5E1" }}
                  tickLine={false}
                />
                <YAxis
                  domain={[0, 200]}
                  ticks={[0, 50, 100, 150, 200]}
                  tick={{ fill: "#1E293B", fontSize: 11, fontWeight: 500 }}
                  axisLine={{ stroke: "#CBD5E1" }}
                  tickLine={false}
                />
                <Tooltip
                  contentStyle={{
                    borderRadius: "12px",
                    border: "1px solid #E2E8F0",
                    fontSize: "12px",
                  }}
                />

                <ReferenceArea
                  x1="13"
                  x2="34"
                  fill="#FDE8D3"
                  fillOpacity={0.65}
                />

                <Area
                  type="natural"
                  dataKey="demand"
                  name="Demand"
                  stroke="#E07A1F"
                  strokeWidth={2.5}
                  fill="url(#demandAreaGrad)"
                  dot={false}
                  activeDot={{ r: 4, fill: "#E07A1F" }}
                />

                <Line
                  type="monotone"
                  dataKey="safetyStock"
                  name="Safety Stock"
                  stroke="#04132B"
                  strokeWidth={2.2}
                  strokeDasharray="1.5 5"
                  dot={false}
                />
              </ComposedChart>
            </ResponsiveContainer>
          </div>
        </div>

        {/* Kanan: Prioritas Restock Segera */}
        <div className="xl:col-span-4 bg-white rounded-2xl p-5 shadow-sm border border-slate-200/70 flex flex-col justify-between">
          <h2 className="text-sm sm:text-base font-bold text-[#04132B] mb-3">
            Prioritas Restock Segera
          </h2>

          <div className="space-y-4 flex-1 flex flex-col justify-center">
            {prioritasRestock.map((item) => (
              <div
                key={item.sku}
                className="pb-3 border-b border-slate-100 last:border-b-0 last:pb-0"
              >
                <div className="flex items-center justify-between text-xs sm:text-sm mb-1.5">
                  <span className="font-bold text-[#04132B]">{item.nama}</span>
                  <span className={`font-semibold ${item.textColor}`}>
                    {item.sisaHari}
                  </span>
                </div>
                <div className="w-full h-2.5 rounded-full bg-slate-200 overflow-hidden">
                  <div
                    className={`h-full rounded-full ${item.barColor} transition-all duration-300`}
                    style={{ width: `${item.persenBar}%` }}
                  />
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* Baris Bawah: Tabel Prediksi Kebutuhan Stok & Rekomendasi Restock */}
      <div className="bg-white rounded-2xl p-5 shadow-sm border border-slate-200/70">
        <h2 className="text-sm sm:text-base font-bold text-[#04132B] mb-3">
          Tabel Prediksi Kebutuhan Stok & Rekomendasi Restock
        </h2>

        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="border-b border-slate-200 text-xs font-bold text-[#04132B]">
                <th className="py-2.5 pr-4">Kode SKU</th>
                <th className="py-2.5 px-4">Nama Barang</th>
                <th className="py-2.5 px-4 text-center">Stok Layak</th>
                <th className="py-2.5 px-4 text-center">Mov. Avg/Hari</th>
                <th className="py-2.5 px-4 text-center">Est. Habis</th>
                <th className="py-2.5 px-4 text-center">Saran Restock</th>
                <th className="py-2.5 pl-4 text-right">Aksi</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 text-xs sm:text-sm text-slate-700">
              {tabelPrediksiRows.map((row) => {
                const isSelected = selectedSku === row.sku;
                return (
                  <tr
                    key={row.sku}
                    className={`transition ${
                      isSelected ? "bg-orange-50/60" : "hover:bg-slate-50/80"
                    }`}
                  >
                    <td className="py-3 pr-4 font-bold text-[#04132B]">
                      {row.sku}
                    </td>
                    <td className="py-3 px-4 font-medium text-slate-800">
                      {row.nama}
                    </td>
                    <td className="py-3 px-4 text-center font-semibold text-[#04132B]">
                      {row.stokLayak}
                    </td>
                    <td className="py-3 px-4 text-center text-slate-700">
                      {row.movAvg}
                    </td>
                    <td className="py-3 px-4 text-center">
                      <span
                        className={`inline-block min-w-[64px] px-3 py-1 rounded-full text-xs font-semibold ${getEstBadgeClass(
                          row.estUrgency,
                        )}`}
                      >
                        {row.estHabis}
                      </span>
                    </td>
                    <td className="py-3 px-4 text-center font-bold text-[#04132B]">
                      {row.saranRestock}
                    </td>
                    <td className="py-3 pl-4 text-right">
                      <button
                        type="button"
                        onClick={() => handleBuatOrder(row)}
                        className="bg-[#FF7A1A] hover:bg-[#e5680e] active:scale-[0.99] text-white font-semibold text-xs px-4 py-1.5 rounded-lg shadow-xs transition cursor-pointer"
                      >
                        Buat Order
                      </button>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
