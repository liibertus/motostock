import { useMemo } from "react";
import { Link } from "react-router-dom";
import {
  ResponsiveContainer,
  ComposedChart,
  Bar,
  Line,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  PieChart,
  Pie,
  Cell,
} from "recharts";
import { ArrowUpRight } from "lucide-react";
import { useInventory } from "../context/useInventory";
import { useSettings } from "../context/useSettings";

const getStatusBadge = (status) => {
  switch (status) {
    case "Kritis":
      return "bg-red-50 text-red-700 ring-1 ring-red-200";
    case "Menipis":
      return "bg-amber-50 text-amber-800 ring-1 ring-amber-200";
    default:
      return "bg-slate-100 text-[#04132B] ring-1 ring-slate-200";
  }
};

const getStatusLabel = (stokLayak, batasMin) => {
  if (stokLayak <= batasMin) return "Kritis";
  if (stokLayak <= batasMin + 3) return "Menipis";
  return "Aman";
};

export default function Dashboard() {
  const { barangList, returnHistory, weeklyTrend, metrics } = useInventory();
  const { settings, t, isEnglish } = useSettings();

  const trenLegends = useMemo(
    () => [
      { label: isEnglish ? "Incoming" : "Barang Masuk", color: "#FF7A1A", type: "bar" },
      { label: isEnglish ? "Outgoing" : "Barang Keluar", color: "#04132B", type: "bar" },
      { label: isEnglish ? "End Stock" : "Stok Akhir", color: "#FACC15", type: "bar" },
      { label: isEnglish ? "Forecast A" : "Prediksi A", color: "#0F172A", type: "line" },
      { label: isEnglish ? "Forecast B" : "Prediksi B", color: "#EA580C", type: "line" },
    ],
    [isEnglish],
  );

  const statusStokData = useMemo(() => {
    const amanCount = Math.max(
      0,
      metrics.totalSku - metrics.kritisCount - metrics.menipisCount,
    );
    return [
      { name: t("dashCritical"), value: metrics.kritisCount, color: "#EF4444" },
      { name: t("dashWarning"), value: metrics.menipisCount, color: "#FF7A1A" },
      { name: t("dashSafe"), value: amanCount, color: "#1E293B" },
    ];
  }, [metrics, t]);

  const stokKritisRows = useMemo(() => {
    return [...barangList]
      .sort((a, b) => a.stokLayak - b.stokLayak)
      .map((item) => ({
        sku: item.sku,
        nama: item.nama,
        tipeMotor: item.tipeMotor,
        stokLayak: item.stokLayak,
        stokRusak: item.stokRusak,
        status: getStatusLabel(item.stokLayak, item.batasMin),
      }));
  }, [barangList]);

  const translateStatus = (status) => {
    if (status === "Kritis") return t("dashCritical");
    if (status === "Menipis") return t("dashWarning");
    return t("dashSafe");
  };

  const totalSku = metrics.totalSku;
  const kritisCount = metrics.kritisCount;
  const menipisCount = metrics.menipisCount;
  const amanCount = Math.max(0, totalSku - kritisCount - menipisCount);

  const totalBarangMasuk = metrics.barangMasuk30d;
  const totalBarangKeluar = metrics.barangKeluar30d;

  return (
    <div className="space-y-4">
      {/* Baris 1: 4 Kartu Metrik Utama */}
      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
        <div className="bg-[#04132B] text-white rounded-2xl p-5 shadow-sm flex flex-col justify-between min-h-[124px]">
          <p className="text-xs font-medium text-slate-200">
            {t("dashTotalParts")}
          </p>
          <p className="text-3xl font-extrabold tracking-tight my-1.5">
            {totalSku} SKU
          </p>
          <p className="text-xs text-slate-300">
            {metrics.totalUnitLayak} {t("dashReadyUnit")}
          </p>
        </div>

        <div className="bg-[#FF7A1A] text-white rounded-2xl p-5 shadow-sm flex flex-col justify-between min-h-[124px]">
          <p className="text-xs font-medium text-white/95">
            {t("dashLowStock")}
          </p>
          <p className="text-3xl font-extrabold tracking-tight my-1.5">
            {metrics.perhatianCount} Item
          </p>
          <p className="text-xs text-white/90">
            {kritisCount} {t("dashCritical")} • {menipisCount} {t("dashWarning")}
          </p>
        </div>

        <div className="bg-[#DCDFE4] text-[#04132B] rounded-2xl p-5 shadow-sm flex flex-col justify-between min-h-[124px]">
          <p className="text-xs font-medium text-slate-700">
            {t("dashIn30d")}
          </p>
          <p className="text-3xl font-extrabold tracking-tight my-1.5">
            {totalBarangMasuk} Unit
          </p>
          <p className="text-xs text-slate-600">
            {t("dashDamagedStock")}: {metrics.totalUnitRusak} Unit
          </p>
        </div>

        <div className="bg-white text-[#04132B] rounded-2xl p-5 shadow-sm flex flex-col justify-between min-h-[124px]">
          <p className="text-xs font-medium text-slate-700">
            {t("dashOut30d")}
          </p>
          <p className="text-3xl font-extrabold tracking-tight my-1.5">
            {totalBarangKeluar} Unit
          </p>
          <p className="text-xs text-slate-600">
            {metrics.totalReturnUnit} Unit ({returnHistory.length} Return)
          </p>
        </div>
      </div>

      {/* Baris 2: Grafik Tren Arus Barang & Donut Status Stok */}
      {settings.showDashboardChart && (
        <div className="grid grid-cols-1 xl:grid-cols-12 gap-4">
          <div className="xl:col-span-8 bg-white rounded-2xl p-5 shadow-sm border border-slate-200/70 flex flex-col justify-between">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 mb-3">
              <h2 className="text-sm sm:text-base font-bold text-[#04132B]">
                {t("dashTrendTitle")}
              </h2>

              <div className="flex flex-wrap items-center gap-3 text-[11px] text-slate-600">
                {trenLegends.map((item) => (
                  <span
                    key={item.label}
                    className="inline-flex items-center gap-1.5"
                  >
                    {item.type === "bar" ? (
                      <span
                        className="w-2.5 h-2.5 rounded-xs shrink-0"
                        style={{ backgroundColor: item.color }}
                      />
                    ) : (
                      <span
                        className="w-3 h-0.5 rounded-full shrink-0"
                        style={{ backgroundColor: item.color }}
                      />
                    )}
                    <span>{item.label}</span>
                  </span>
                ))}
              </div>
            </div>

            <div className="h-56 w-full">
              <ResponsiveContainer width="100%" height="100%">
                <ComposedChart
                  data={weeklyTrend}
                  margin={{ top: 10, right: 12, left: -18, bottom: 0 }}
                >
                  <CartesianGrid
                    strokeDasharray="3 3"
                    vertical={false}
                    stroke="#E2E8F0"
                  />
                  <XAxis
                    dataKey="minggu"
                    tick={{ fill: "#0F172A", fontSize: 12, fontWeight: 600 }}
                    axisLine={false}
                    tickLine={false}
                  />
                  <YAxis
                    tick={{ fill: "#64748B", fontSize: 11 }}
                    axisLine={false}
                    tickLine={false}
                  />
                  <Tooltip
                    contentStyle={{
                      borderRadius: "12px",
                      border: "1px solid #E2E8F0",
                      fontSize: "12px",
                    }}
                  />
                  <Bar
                    dataKey="masuk"
                    name={isEnglish ? "Incoming" : "Barang Masuk"}
                    fill="#FF7A1A"
                    radius={[4, 4, 0, 0]}
                    barSize={16}
                  />
                  <Bar
                    dataKey="keluar"
                    name={isEnglish ? "Outgoing" : "Barang Keluar"}
                    fill="#04132B"
                    radius={[4, 4, 0, 0]}
                    barSize={16}
                  />
                  <Bar
                    dataKey="stok"
                    name={isEnglish ? "End Stock" : "Stok Akhir"}
                    fill="#FACC15"
                    radius={[4, 4, 0, 0]}
                    barSize={16}
                  />
                  <Line
                    type="linear"
                    dataKey="forecastA"
                    name={isEnglish ? "Forecast A" : "Prediksi A"}
                    stroke="#0F172A"
                    strokeWidth={2}
                    dot={{ r: 3, fill: "#0F172A" }}
                  />
                  <Line
                    type="linear"
                    dataKey="forecastB"
                    name={isEnglish ? "Forecast B" : "Prediksi B"}
                    stroke="#EA580C"
                    strokeWidth={1.75}
                    dot={{ r: 2.5, fill: "#EA580C" }}
                  />
                </ComposedChart>
              </ResponsiveContainer>
            </div>
          </div>

          <div className="xl:col-span-4 bg-white rounded-2xl p-5 shadow-sm border border-slate-200/70 flex flex-col justify-between">
            <h2 className="text-sm sm:text-base font-bold text-[#04132B]">
              {t("dashStockStatus")}
            </h2>

            <div className="relative h-44 w-full flex items-center justify-center">
              <ResponsiveContainer width="100%" height="100%">
                <PieChart>
                  <Pie
                    data={statusStokData}
                    dataKey="value"
                    nameKey="name"
                    cx="50%"
                    cy="50%"
                    innerRadius={48}
                    outerRadius={68}
                    strokeWidth={0}
                  >
                    {statusStokData.map((entry) => (
                      <Cell key={entry.name} fill={entry.color} />
                    ))}
                  </Pie>
                  <Tooltip
                    contentStyle={{
                      borderRadius: "10px",
                      border: "1px solid #E2E8F0",
                      fontSize: "12px",
                    }}
                  />
                </PieChart>
              </ResponsiveContainer>

              <div className="absolute inset-0 flex flex-col items-center justify-center pointer-events-none text-center">
                <span className="text-[10px] text-slate-500">Total SKUs</span>
                <span className="text-xl font-extrabold text-[#04132B] leading-tight">
                  {totalSku}
                </span>
                <span className="text-[10px] text-slate-400">Status</span>
              </div>
            </div>

            <div className="flex items-center justify-center gap-3 text-[11px] text-slate-600 pt-1">
              <span className="inline-flex items-center gap-1">
                <span className="w-2 h-2 rounded-full bg-red-500" />
                {t("dashCritical")} ({kritisCount})
              </span>
              <span className="inline-flex items-center gap-1">
                <span className="w-2 h-2 rounded-full bg-[#FF7A1A]" />
                {t("dashWarning")} ({menipisCount})
              </span>
              <span className="inline-flex items-center gap-1">
                <span className="w-2 h-2 rounded-full bg-[#1E293B]" />
                {t("dashSafe")} ({amanCount})
              </span>
            </div>
          </div>
        </div>
      )}

      {/* Baris 3: Tabel Ringkasan Stok Kritis */}
      <div className="bg-white rounded-2xl p-5 shadow-sm border border-slate-200/70">
        <div className="flex items-center justify-between gap-3 mb-3.5">
          <h2 className="text-sm sm:text-base font-bold text-[#04132B]">
            {t("dashCriticalTableTitle")}
          </h2>

          <Link
            to="/data-barang"
            className="inline-flex items-center gap-1 text-xs font-semibold text-[#FF7A1A] hover:text-[#d9620c] transition"
          >
            <span>{t("dashSeeAll")}</span>
            <ArrowUpRight className="w-3.5 h-3.5" />
          </Link>
        </div>

        <div className="overflow-x-auto rounded-xl border border-slate-200/70">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="bg-slate-50/90 border-b border-slate-200/70 text-[11px] font-bold uppercase tracking-wider text-slate-600">
                <th className="py-3 px-4">{t("colSku")}</th>
                <th className="py-3 px-4">{t("colName")}</th>
                <th className="py-3 px-4">{t("colVehicleType")}</th>
                <th className="py-3 px-4 text-center">{t("colReadyStock")}</th>
                <th className="py-3 px-4 text-center">{t("colDamagedStock")}</th>
                <th className="py-3 px-4 text-right">{t("colStatus")}</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 text-xs sm:text-sm text-slate-700">
              {stokKritisRows.slice(0, 5).map((row) => (
                <tr
                  key={row.sku}
                  className="hover:bg-slate-50/90 transition-colors"
                >
                  <td className="py-3 px-4 whitespace-nowrap">
                    <span className="inline-block px-2.5 py-0.5 rounded-md bg-slate-100 text-xs font-bold text-[#04132B]">
                      {row.sku}
                    </span>
                  </td>
                  <td className="py-3 px-4 font-semibold text-[#04132B]">
                    {row.nama}
                  </td>
                  <td className="py-3 px-4 text-slate-600 whitespace-nowrap">
                    {row.tipeMotor}
                  </td>
                  <td className="py-3 px-4 text-center font-bold text-[#04132B]">
                    {row.stokLayak}
                  </td>
                  <td className="py-3 px-4 text-center">
                    <span
                      className={`font-semibold ${
                        row.stokRusak > 0 ? "text-red-600" : "text-slate-400"
                      }`}
                    >
                      {row.stokRusak}
                    </span>
                  </td>
                  <td className="py-3 px-4 text-right whitespace-nowrap">
                    <span
                      className={`inline-block px-3.5 py-1 rounded-full text-xs font-bold ${getStatusBadge(
                        row.status,
                      )}`}
                    >
                      {translateStatus(row.status)}
                    </span>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}