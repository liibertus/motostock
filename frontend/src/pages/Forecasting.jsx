import { useMemo, useState } from "react";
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
import { ShoppingCart } from "lucide-react";
import { toast } from "sonner";
import { useInventory } from "../context/useInventory";

const INITIAL_PROYEKSI_DATA = [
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

const MOV_AVG_BY_SKU = {
  "KMP-002": 2.5,
  "OLI-001": 2.0,
  "BSI-003": 2.4,
  "BSI-002": 2.5,
  "OLI-004": 2.2,
  "RNT-001": 1.8,
  "KMP-005": 2.0,
  "FLT-002": 1.6,
};

const getEstBadgeClass = (urgency) => {
  if (urgency === "critical") {
    return "bg-red-50 text-red-700 ring-1 ring-red-200";
  }
  return "bg-orange-50 text-[#d9620c] ring-1 ring-orange-200";
};

export default function Forecasting() {
  const navigate = useNavigate();
  const { barangList } = useInventory();
  const [selectedSku, setSelectedSku] = useState(null);
  const [proyeksiData] = useState(INITIAL_PROYEKSI_DATA);

  const tabelPrediksiRows = useMemo(() => {
    return barangList.slice(0, 4).map((item) => {
      const movAvgNum = MOV_AVG_BY_SKU[item.sku] ?? 2.0;
      const estHariAngka = Math.max(
        1,
        Math.round((Number(item.stokLayak) || 0) / movAvgNum),
      );
      const estUrgency = estHariAngka <= 2 ? "critical" : "warning";
      const targetRestock = Math.max(
        15,
        (Number(item.batasMin) || 5) * 6 + Math.round(movAvgNum * 5),
      );

      return {
        sku: item.sku,
        nama: item.nama,
        stokLayak: `${item.stokLayak} ${item.satuan}`,
        movAvg: `${movAvgNum.toFixed(1)} Unit`,
        estHabis: `${estHariAngka} Hari`,
        estHariAngka,
        estUrgency,
        saranRestock: `+${targetRestock} ${item.satuan}`,
      };
    });
  }, [barangList]);

  const prioritasRestock = useMemo(() => {
    return [...tabelPrediksiRows]
      .sort((a, b) => a.estHariAngka - b.estHariAngka)
      .slice(0, 3)
      .map((row, idx) => {
        const isCritical = idx === 0 || row.estHariAngka <= 2;
        return {
          sku: row.sku,
          nama: row.nama.split(" ").slice(0, 2).join(" "),
          sisaHari: `${row.estHariAngka} Hari Lagi`,
          persenBar: Math.min(95, Math.max(20, row.estHariAngka * 14)),
          barColor: isCritical ? "bg-red-500" : "bg-[#FF7A1A]",
          textColor: isCritical ? "text-red-600" : "text-[#FF7A1A]",
        };
      });
  }, [tabelPrediksiRows]);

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
                <div className="flex items-center justify-between gap-2 text-xs sm:text-sm mb-1.5">
                  <div className="flex items-center gap-2 min-w-0">
                    <span className="font-bold text-[#04132B] truncate">
                      {item.nama}
                    </span>
                    <span className="text-[11px] font-semibold text-slate-400 shrink-0">
                      {item.sku}
                    </span>
                  </div>
                  <span
                    className={`font-bold text-xs shrink-0 ${item.textColor}`}
                  >
                    {item.sisaHari}
                  </span>
                </div>
                <div className="w-full h-2.5 rounded-full bg-slate-200/80 overflow-hidden">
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
        <div className="flex items-center justify-between gap-3 mb-3.5">
          <h2 className="text-sm sm:text-base font-bold text-[#04132B]">
            Tabel Prediksi Kebutuhan Stok & Rekomendasi Restock
          </h2>
          <span className="text-xs text-slate-500">
            {tabelPrediksiRows.length} SKU terpantau
          </span>
        </div>

        <div className="overflow-x-auto rounded-xl border border-slate-200/70">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="bg-slate-50/90 border-b border-slate-200/70 text-[11px] font-bold uppercase tracking-wider text-slate-600">
                <th className="py-3 px-4">Kode SKU</th>
                <th className="py-3 px-4">Nama Barang</th>
                <th className="py-3 px-4 text-center">Stok Layak</th>
                <th className="py-3 px-4 text-center">Mov. Avg/Hari</th>
                <th className="py-3 px-4 text-center">Est. Habis</th>
                <th className="py-3 px-4 text-center">Saran Restock</th>
                <th className="py-3 px-4 text-center">Aksi</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 text-xs sm:text-sm text-slate-700">
              {tabelPrediksiRows.map((row) => {
                const isSelected = selectedSku === row.sku;
                return (
                  <tr
                    key={row.sku}
                    className={`transition-colors ${
                      isSelected ? "bg-orange-50/70" : "hover:bg-slate-50/90"
                    }`}
                  >
                    <td className="py-3 px-4 whitespace-nowrap">
                      <span className="inline-block px-2.5 py-0.5 rounded-md bg-slate-100 text-xs font-bold text-[#04132B]">
                        {row.sku}
                      </span>
                    </td>
                    <td className="py-3 px-4 font-semibold text-[#04132B]">
                      {row.nama}
                    </td>
                    <td className="py-3 px-4 text-center font-bold text-[#04132B] whitespace-nowrap">
                      {row.stokLayak}
                    </td>
                    <td className="py-3 px-4 text-center text-slate-600 whitespace-nowrap">
                      {row.movAvg}
                    </td>
                    <td className="py-3 px-4 text-center whitespace-nowrap">
                      <span
                        className={`inline-block min-w-[68px] px-3 py-1 rounded-full text-xs font-bold ${getEstBadgeClass(
                          row.estUrgency,
                        )}`}
                      >
                        {row.estHabis}
                      </span>
                    </td>
                    <td className="py-3 px-4 text-center whitespace-nowrap">
                      <span className="inline-block px-2.5 py-0.5 rounded-lg bg-[#04132B]/5 text-xs font-extrabold text-[#04132B]">
                        {row.saranRestock}
                      </span>
                    </td>
                    <td className="py-3 px-4 text-right whitespace-nowrap">
                      <button
                        type="button"
                        onClick={() => handleBuatOrder(row)}
                        className="inline-flex items-center gap-1.5 bg-[#FF7A1A] hover:bg-[#e5680e] active:scale-[0.99] text-white font-semibold text-xs px-3.5 py-1.5 rounded-xl shadow-2xs transition cursor-pointer"
                      >
                        <ShoppingCart className="w-3.5 h-3.5" />
                        <span>Buat Order</span>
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
