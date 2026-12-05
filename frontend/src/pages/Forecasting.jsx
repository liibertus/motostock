import { useEffect, useMemo, useState } from "react";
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
import {
  ShoppingCart,
  Search,
  ChevronLeft,
  ChevronRight,
} from "lucide-react";
import { toast } from "sonner";
import api from "../api/axios";
import { useInventory } from "../context/useInventory";
import { useSettings } from "../context/useSettings";

const ITEMS_PER_PAGE = 10;

const getEstBadgeClass = (priority) => {
  if (priority === "Segera") {
    return "bg-red-50 text-red-700 ring-1 ring-red-200";
  }
  if (priority === "Pantau") {
    return "bg-orange-50 text-[#d9620c] ring-1 ring-orange-200";
  }
  return "bg-emerald-50 text-emerald-700 ring-1 ring-emerald-200";
};

export default function Forecasting() {
  const navigate = useNavigate();
  const { weeklyTrend } = useInventory();
  const { isEnglish } = useSettings();
  const L = (id, en) => (isEnglish ? en : id);

  const [forecastRows, setForecastRows] = useState([]);
  const [salesList, setSalesList] = useState([]);
  const [selectedSku, setSelectedSku] = useState(null);
  const [searchQuery, setSearchQuery] = useState("");
  const [currentPage, setCurrentPage] = useState(1);

  useEffect(() => {
    const loadForecasting = async () => {
      try {
        const [forecastRes, trxRes] = await Promise.all([
          api.get("/dashboard/forecasting"),
          api.get("/transactions").catch(() => ({ data: { data: [] } })),
        ]);
        setForecastRows(forecastRes.data?.data || []);
        setSalesList(trxRes.data?.data || []);
      } catch (error) {
        toast.error(
          error.response?.data?.message || "Gagal memuat data forecasting.",
        );
      }
    };
    loadForecasting();
  }, []);

  const proyeksiData = useMemo(() => {
    const totalMinStock = forecastRows.reduce(
      (sum, item) => sum + Number(item.minimum_stock || 0),
      0,
    );
    const safetyLine = Math.max(10, Math.round(totalMinStock / 3));

    if (salesList.length > 0) {
      const now = new Date();
      const buckets = [0, 0, 0, 0];

      salesList.forEach((trx) => {
        const trxDate = new Date(trx.transaction_date);
        const diffDays = Math.floor((now - trxDate) / (1000 * 60 * 60 * 24));
        if (diffDays >= 0 && diffDays < 28) {
          const qty = (trx.transaction_details || []).reduce(
            (sum, d) => sum + Number(d.quantity || 0),
            0,
          );
          const weekIndex = Math.min(
            3,
            Math.max(0, 3 - Math.floor(diffDays / 7)),
          );
          buckets[weekIndex] += qty;
        }
      });

      return buckets.map((qty, idx) => ({
        hari: isEnglish ? `Week ${idx + 1}` : `Minggu ${idx + 1}`,
        demand: qty,
        safetyStock: safetyLine,
      }));
    }

    if (weeklyTrend && weeklyTrend.length > 0) {
      return weeklyTrend.map((w, idx) => ({
        hari:
          w.minggu || (isEnglish ? `Week ${idx + 1}` : `Minggu ${idx + 1}`),
        demand: Number(w.keluar || 0),
        safetyStock: safetyLine,
      }));
    }

    return [
      {
        hari: isEnglish ? "Week 1" : "Minggu 1",
        demand: 0,
        safetyStock: safetyLine,
      },
      {
        hari: isEnglish ? "Week 2" : "Minggu 2",
        demand: 0,
        safetyStock: safetyLine,
      },
      {
        hari: isEnglish ? "Week 3" : "Minggu 3",
        demand: 0,
        safetyStock: safetyLine,
      },
      {
        hari: isEnglish ? "Week 4" : "Minggu 4",
        demand: 0,
        safetyStock: safetyLine,
      },
    ];
  }, [weeklyTrend, forecastRows, salesList, isEnglish]);

  const tabelPrediksiRows = useMemo(() => {
    return forecastRows.map((item) => {
      const estHariAngka = Number(item.estimated_days_left ?? 999);
      const unit = item.unit || "Unit";
      const daysWord = isEnglish ? "Days" : "Hari";
      return {
        sku: item.sku_code,
        nama: item.product_name,
        stokLayak: `${item.current_stock} ${unit}`,
        movAvg: `${Number(item.moving_avg_daily || 0).toFixed(2)} ${unit}`,
        estHabis:
          estHariAngka >= 999
            ? `> 90 ${daysWord}`
            : `${estHariAngka} ${daysWord}`,
        estHariAngka,
        priority: item.priority || "Aman",
        saranRestock: `+${Number(item.suggested_reorder_qty || 0)} ${unit}`,
        suggestedQty: Number(item.suggested_reorder_qty || 0),
      };
    });
  }, [forecastRows, isEnglish]);

  const filteredRows = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    if (!q) return tabelPrediksiRows;
    return tabelPrediksiRows.filter(
      (row) =>
        row.sku.toLowerCase().includes(q) ||
        row.nama.toLowerCase().includes(q) ||
        row.priority.toLowerCase().includes(q),
    );
  }, [tabelPrediksiRows, searchQuery]);

  const totalPages = Math.max(
    1,
    Math.ceil(filteredRows.length / ITEMS_PER_PAGE),
  );
  const safePage = Math.min(currentPage, totalPages);
  const paginatedRows = useMemo(() => {
    const start = (safePage - 1) * ITEMS_PER_PAGE;
    return filteredRows.slice(start, start + ITEMS_PER_PAGE);
  }, [filteredRows, safePage]);

  const prioritasRestock = useMemo(() => {
    return tabelPrediksiRows.slice(0, 3).map((row, idx) => {
      const isCritical = idx === 0 || row.priority === "Segera";
      const daysClamped = Math.min(30, Math.max(1, row.estHariAngka));
      return {
        sku: row.sku,
        nama: row.nama.split(" ").slice(0, 2).join(" "),
        sisaHari:
          row.estHabis.startsWith("> 90")
            ? isEnglish
              ? "Safe"
              : "Aman"
            : `${row.estHabis} ${isEnglish ? "Left" : "Lagi"}`,
        persenBar: Math.min(95, Math.max(18, daysClamped * 5)),
        barColor: isCritical ? "bg-red-500" : "bg-[#FF7A1A]",
        textColor: isCritical ? "text-red-600" : "text-[#FF7A1A]",
      };
    });
  }, [tabelPrediksiRows, isEnglish]);

  const handleBuatOrder = (row) => {
    setSelectedSku(row.sku);
    toast.success(
      isEnglish
        ? `Restock recommendation ${row.sku} (${row.saranRestock}) prepared for purchase.`
        : `Rekomendasi restock ${row.sku} (${row.saranRestock}) disiapkan untuk pembelian.`,
    );
    navigate("/transaksi/pembelian", {
      state: {
        prefillSku: row.sku,
        prefillNama: row.nama,
        prefillQty: row.suggestedQty > 0 ? row.suggestedQty : 10,
      },
    });
  };

  return (
    <div className="space-y-4">
      {/* Baris Atas: Tren Pemakaian & Proyeksi Stok + Prioritas Restock Segera */}
      <div className="grid grid-cols-1 xl:grid-cols-12 gap-4">
        <div className="xl:col-span-8 bg-white rounded-2xl p-5 shadow-sm border border-slate-200/70">
          <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2 mb-3">
            <h2 className="text-sm sm:text-base font-bold text-[#04132B]">
              {L(
                "Tren Pemakaian & Proyeksi Stok",
                "Usage Trend & Stock Projection",
              )}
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

                {proyeksiData.length >= 2 && (
                  <ReferenceArea
                    x1={proyeksiData[Math.max(0, proyeksiData.length - 2)].hari}
                    x2={proyeksiData[proyeksiData.length - 1].hari}
                    fill="#FDE8D3"
                    fillOpacity={0.65}
                  />
                )}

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

        <div className="xl:col-span-4 bg-white rounded-2xl p-5 shadow-sm border border-slate-200/70 flex flex-col justify-between">
          <h2 className="text-sm sm:text-base font-bold text-[#04132B] mb-3">
            {L("Prioritas Restock Segera", "Urgent Restock Priority")}
          </h2>

          <div className="space-y-4 flex-1 flex flex-col justify-center">
            {prioritasRestock.length === 0 ? (
              <p className="text-xs text-slate-400 text-center">
                {L(
                  "Belum ada data prioritas restock.",
                  "No restock priority data yet.",
                )}
              </p>
            ) : (
              prioritasRestock.map((item) => (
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
              ))
            )}
          </div>
        </div>
      </div>

      {/* Tabel Prediksi */}
      <div className="bg-white rounded-2xl p-5 shadow-sm border border-slate-200/70">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 mb-3.5">
          <div>
            <h2 className="text-sm sm:text-base font-bold text-[#04132B]">
              {L(
                "Tabel Prediksi Kebutuhan Stok & Rekomendasi Restock",
                "Stock Demand Forecast & Restock Recommendations",
              )}
            </h2>
            <span className="text-xs text-slate-500">
              {filteredRows.length} {L("SKU terpantau", "SKUs monitored")}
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
                "Cari SKU, barang, atau prioritas...",
                "Search SKU, item, or priority...",
              )}
              className="w-full pl-9 pr-4 py-1.5 rounded-full bg-slate-50 border border-slate-200 text-xs sm:text-sm text-slate-700 placeholder-slate-400 focus:outline-none focus:border-[#FF7A1A]"
            />
          </div>
        </div>

        <div className="overflow-x-auto rounded-xl border border-slate-200/70">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="bg-slate-50/90 border-b border-slate-200/70 text-[11px] font-bold uppercase tracking-wider text-slate-600">
                <th className="py-3 px-4">{L("Kode SKU", "SKU Code")}</th>
                <th className="py-3 px-4">{L("Nama Barang", "Item Name")}</th>
                <th className="py-3 px-4 text-center">
                  {L("Stok Layak", "Ready Stock")}
                </th>
                <th className="py-3 px-4 text-center">
                  {L("Mov. Avg/Hari", "Mov. Avg/Day")}
                </th>
                <th className="py-3 px-4 text-center">
                  {L("Est. Habis", "Est. Runout")}
                </th>
                <th className="py-3 px-4 text-center">
                  {L("Saran Restock", "Suggested Restock")}
                </th>
                <th className="py-3 px-4 text-center">{L("Aksi", "Action")}</th>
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
                      "Tidak ada data prediksi yang cocok.",
                      "No matching forecast data.",
                    )}
                  </td>
                </tr>
              ) : (
                paginatedRows.map((row) => {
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
                            row.priority,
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
                          <span>{L("Buat Order", "Create Order")}</span>
                        </button>
                      </td>
                    </tr>
                  );
                })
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