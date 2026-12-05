import { useEffect, useMemo, useState } from "react";
import { Link } from "react-router-dom";
import {
  ResponsiveContainer,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  PieChart,
  Pie,
  Cell,
  Legend,
} from "recharts";
import {
  ArrowUpRight,
  Package,
  Users,
  ShoppingBag,
  Repeat,
  TrendingUp,
  History,
} from "lucide-react";
import api from "../api/axios";
import { useInventory } from "../context/useInventory";
import { useSettings } from "../context/useSettings";
import { formatTanggalWib } from "../utils/dateWib";

const formatRupiah = (val) =>
  `Rp ${Math.round(Number(val || 0)).toLocaleString("id-ID")}`;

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
  if (stokLayak <= Math.floor(batasMin / 2) || stokLayak === 0) return "Kritis";
  if (stokLayak <= batasMin) return "Menipis";
  return "Aman";
};

export default function Dashboard() {
  const {
    barangList,
    returnHistory,
    transactionsList,
    purchasesList,
    metrics,
  } = useInventory();
  const { settings } = useSettings();

  const isEnglish = settings?.system_language?.startsWith("English");
  const L = (id, en) => (isEnglish ? en : id);

  const [summary, setSummary] = useState(null);
  const [suppliersCount, setSuppliersCount] = useState(0);
  const [stockLogs, setStockLogs] = useState([]);
  const [activeSegment, setActiveSegment] = useState("ALL");
  const [trendMode, setTrendMode] = useState("type"); // "type" | "sold" | "purchased"

  useEffect(() => {
    const loadSummary = async () => {
      try {
        const [sumRes, supRes, logRes] = await Promise.all([
          api.get("/dashboard/summary").catch(() => ({ data: { data: null } })),
          api.get("/suppliers").catch(() => ({ data: { data: [] } })),
          api.get("/dashboard/stock-logs").catch(() => ({ data: { data: [] } })),
        ]);
        if (sumRes.data?.data) setSummary(sumRes.data.data);
        setSuppliersCount((supRes.data?.data || []).length);
        setStockLogs((logRes.data?.data || []).slice(0, 6));
      } catch {
        // Fallback ke metrics InventoryContext jika endpoint belum merespons
      }
    };
    loadSummary();
  }, []);

  const computed30d = useMemo(() => {
    const thirtyDaysAgo = new Date();
    thirtyDaysAgo.setDate(thirtyDaysAgo.getDate() - 30);

    const productById = {};
    for (const b of barangList) {
      productById[b.product_id] = b;
    }

    const recentSales = transactionsList.filter(
      (t) => new Date(t.transaction_date) >= thirtyDaysAgo,
    );
    const recentPurchases = purchasesList.filter(
      (p) => new Date(p.purchase_date) >= thirtyDaysAgo,
    );

    const typeMap = {};
    const soldMap = {};
    const purchasedMap = {};

    let qtyKeluar = 0;
    let totalRevenue = 0;

    for (const trx of recentSales) {
      totalRevenue += Number(trx.total_amount || 0);
      for (const d of trx.transaction_details || []) {
        const qty = Number(d.quantity || 0);
        qtyKeluar += qty;
        const prod = productById[d.product_id];
        const vType =
          d.products?.vehicle_type || prod?.tipeMotor || "Universal";
        const pName =
          d.products?.product_name || prod?.nama || `SKU-${d.product_id}`;
        const sku = d.products?.sku_code || prod?.sku || "-";

        if (!typeMap[vType]) {
          typeMap[vType] = { type: vType, terbeli: 0, terjual: 0 };
        }
        typeMap[vType].terjual += qty;

        if (!soldMap[d.product_id]) {
          soldMap[d.product_id] = {
            product_name: pName,
            sku_code: sku,
            qty_sold: 0,
          };
        }
        soldMap[d.product_id].qty_sold += qty;
      }
    }

    let qtyMasuk = 0;
    let totalCost = 0;

    for (const po of recentPurchases) {
      totalCost += Number(po.total_cost || 0);
      for (const d of po.purchase_details || []) {
        const qty = Number(d.quantity_in || 0);
        qtyMasuk += qty;
        const prod = productById[d.product_id];
        const vType =
          d.products?.vehicle_type || prod?.tipeMotor || "Universal";
        const pName =
          d.products?.product_name || prod?.nama || `SKU-${d.product_id}`;
        const sku = d.products?.sku_code || prod?.sku || "-";

        if (!typeMap[vType]) {
          typeMap[vType] = { type: vType, terbeli: 0, terjual: 0 };
        }
        typeMap[vType].terbeli += qty;

        if (!purchasedMap[d.product_id]) {
          purchasedMap[d.product_id] = {
            product_name: pName,
            sku_code: sku,
            qty_purchased: 0,
          };
        }
        purchasedMap[d.product_id].qty_purchased += qty;
      }
    }

    return {
      qtyMasuk,
      qtyKeluar,
      totalCost,
      totalRevenue,
      salesCount: recentSales.length,
      purchasesCount: recentPurchases.length,
      trendingByType: Object.values(typeMap).sort(
        (a, b) => b.terjual + b.terbeli - (a.terjual + a.terbeli),
      ),
      topSold: Object.values(soldMap)
        .sort((a, b) => b.qty_sold - a.qty_sold)
        .slice(0, 6),
      topPurchased: Object.values(purchasedMap)
        .sort((a, b) => b.qty_purchased - a.qty_purchased)
        .slice(0, 6),
    };
  }, [transactionsList, purchasesList, barangList]);

  const cards = summary?.cards || {};
  const totalSku = cards.total_sku ?? metrics.totalSku;
  const totalLayakJual = cards.total_layak_jual ?? metrics.totalUnitLayak;
  const kritisCount = cards.kritis_count ?? metrics.kritisCount;
  const menipisCount = cards.menipis_count ?? metrics.menipisCount;
  const amanCount =
    cards.aman_count ?? Math.max(0, totalSku - kritisCount - menipisCount);

  const totalMasuk30d =
    Number(cards.barang_masuk_30d || 0) > 0
      ? Number(cards.barang_masuk_30d)
      : computed30d.qtyMasuk || metrics.barangMasuk30d;

  const totalKeluar30d =
    Number(cards.barang_keluar_30d || 0) > 0
      ? Number(cards.barang_keluar_30d)
      : computed30d.qtyKeluar || metrics.barangKeluar30d;

  const totalDamagedStock = cards.total_damaged_stock ?? metrics.totalUnitRusak;
  const totalReturnCount = cards.total_return_count ?? returnHistory.length;

  const totalSuppliersDisplay = cards.total_suppliers ?? suppliersCount;
  const totalRestockTrxDisplay =
    Number(cards.total_restock_trx || 0) > 0
      ? Number(cards.total_restock_trx)
      : computed30d.purchasesCount;
  const totalPurchaseCostDisplay =
    Number(cards.total_purchase_cost_30d || 0) > 0
      ? Number(cards.total_purchase_cost_30d)
      : computed30d.totalCost;
  const totalSalesTrxDisplay =
    Number(cards.total_sales_trx || 0) > 0
      ? Number(cards.total_sales_trx)
      : computed30d.salesCount;
  const totalSalesRevDisplay =
    Number(cards.total_sales_revenue_30d || 0) > 0
      ? Number(cards.total_sales_revenue_30d)
      : computed30d.totalRevenue;

  const statusStokData = useMemo(
    () => [
      { name: L("Kritis", "Critical"), value: kritisCount, color: "#EF4444" },
      { name: L("Menipis", "Low"), value: menipisCount, color: "#FF7A1A" },
      { name: L("Aman", "Safe"), value: amanCount, color: "#1E293B" },
    ],
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [kritisCount, menipisCount, amanCount, isEnglish],
  );

  const trendingByType = useMemo(() => {
    if (summary?.trending_by_type?.length > 0) {
      return summary.trending_by_type;
    }
    return computed30d.trendingByType;
  }, [summary, computed30d]);

  const topSoldProducts = useMemo(() => {
    const src =
      summary?.top_sold_products?.length > 0
        ? summary.top_sold_products
        : computed30d.topSold;
    return src.map((p) => ({
      label:
        p.product_name.length > 18
          ? `${p.product_name.slice(0, 18)}…`
          : p.product_name,
      fullName: `${p.product_name} (${p.sku_code})`,
      terjual: p.qty_sold,
    }));
  }, [summary, computed30d]);

  const topPurchasedProducts = useMemo(() => {
    const src =
      summary?.top_purchased_products?.length > 0
        ? summary.top_purchased_products
        : computed30d.topPurchased;
    return src.map((p) => ({
      label:
        p.product_name.length > 18
          ? `${p.product_name.slice(0, 18)}…`
          : p.product_name,
      fullName: `${p.product_name} (${p.sku_code})`,
      terbeli: p.qty_purchased,
    }));
  }, [summary, computed30d]);

  const stokKritisRows = useMemo(() => {
    const source = summary?.low_stock_alerts?.length
      ? summary.low_stock_alerts.map((item) => ({
          sku: item.sku_code,
          nama: item.product_name,
          tipeMotor: item.vehicle_type,
          stokLayak: item.current_stock,
          stokRusak: item.damaged_stock,
          status: item.status,
        }))
      : barangList
          .map((item) => ({
            sku: item.sku,
            nama: item.nama,
            tipeMotor: item.tipeMotor,
            stokLayak: item.stokLayak,
            stokRusak: item.stokRusak,
            status: getStatusLabel(item.stokLayak, item.batasMin),
          }))
          .filter((item) => item.status !== "Aman");
    return source;
  }, [summary, barangList]);

  const recentLogs =
    summary?.recent_stock_logs?.length > 0
      ? summary.recent_stock_logs
      : stockLogs;
  const showCharts = settings?.show_dashboard_charts !== false;

  const segments = [
    { key: "ALL", label: L("Semua Overview", "All Overview") },
    { key: "TREN", label: L("Tren Barang & Supplier", "Trending Items & Supply") },
    { key: "MODUL", label: L("Segmentasi Modul", "Module Segments") },
    { key: "STOK", label: L("Stok Kritis & Log", "Critical Stock & Logs") },
  ];

  const showSection = (key) =>
    activeSegment === "ALL" || activeSegment === key;

  return (
    <div className="space-y-4">
      {/* Segmentasi Tab Overview */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-2">
          {segments.map((seg) => (
            <button
              key={seg.key}
              type="button"
              onClick={() => setActiveSegment(seg.key)}
              className={`px-4 py-1.5 rounded-full text-xs font-semibold transition cursor-pointer ${
                activeSegment === seg.key
                  ? "bg-[#04132B] text-white shadow-2xs"
                  : "bg-white text-[#04132B] border border-slate-200 hover:bg-slate-50"
              }`}
            >
              {seg.label}
            </button>
          ))}
        </div>

        <span className="text-xs text-slate-500">
          {L(
            "Ringkasan operasional real-time MotoStock (30 hari terakhir)",
            "MotoStock real-time operational overview (last 30 days)",
          )}
        </span>
      </div>

      {/* Baris 1: 4 Kartu Metrik Utama */}
      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
        <div className="bg-[#04132B] text-white rounded-2xl p-5 shadow-sm flex flex-col justify-between min-h-[124px]">
          <p className="text-xs font-medium text-slate-200">
            {L("Total Suku Cadang", "Total Spare Parts")}
          </p>
          <p className="text-3xl font-extrabold tracking-tight my-1.5">
            {totalSku} SKU
          </p>
          <p className="text-xs text-slate-300">
            {totalLayakJual} {L("Unit Layak Jual", "Sellable Units")}
          </p>
        </div>

        <div className="bg-[#FF7A1A] text-white rounded-2xl p-5 shadow-sm flex flex-col justify-between min-h-[124px]">
          <p className="text-xs font-medium text-white/95">
            {L("Stok Kritis & Menipis", "Critical & Low Stock")}
          </p>
          <p className="text-3xl font-extrabold tracking-tight my-1.5">
            {kritisCount + menipisCount} Item
          </p>
          <p className="text-xs text-white/90">
            {kritisCount} {L("Kritis", "Critical")} • {menipisCount}{" "}
            {L("Menipis", "Low")}
          </p>
        </div>

        <div className="bg-[#DCDFE4] text-[#04132B] rounded-2xl p-5 shadow-sm flex flex-col justify-between min-h-[124px]">
          <p className="text-xs font-medium text-slate-700">
            {L("Barang Masuk (30 Hari)", "Inbound Stock (30 Days)")}
          </p>
          <p className="text-3xl font-extrabold tracking-tight my-1.5">
            {totalMasuk30d} {L("Unit", "Units")}
          </p>
          <p className="text-xs text-slate-600">
            {L("Stok Rusak:", "Damaged Stock:")} {totalDamagedStock}{" "}
            {L("Unit", "Units")}
          </p>
        </div>

        <div className="bg-white text-[#04132B] rounded-2xl p-5 shadow-sm border border-slate-200/70 flex flex-col justify-between min-h-[124px]">
          <p className="text-xs font-medium text-slate-700">
            {L("Barang Keluar (30 Hari)", "Outbound Stock (30 Days)")}
          </p>
          <p className="text-3xl font-extrabold tracking-tight my-1.5">
            {totalKeluar30d} {L("Unit", "Units")}
          </p>
          <p className="text-xs text-slate-600">
            {totalReturnCount} {L("Return Tercatat", "Returns Recorded")}
          </p>
        </div>
      </div>

      {/* Segmen 2: Diagram Tren Barang Terjual & Terbeli + Donut Status Stok */}
      {showCharts && showSection("TREN") && (
        <div className="grid grid-cols-1 xl:grid-cols-12 gap-4">
          <div className="xl:col-span-8 bg-white rounded-2xl p-5 shadow-sm border border-slate-200/70 flex flex-col justify-between">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 mb-3">
              <div>
                <h2 className="text-sm sm:text-base font-bold text-[#04132B] flex items-center gap-2">
                  <TrendingUp className="w-4 h-4 text-[#FF7A1A]" />
                  <span>
                    {L(
                      "Tren Barang Terjual & Terbeli dari Supplier",
                      "Trending Sold & Purchased Spare Parts",
                    )}
                  </span>
                </h2>
                <p className="text-[11px] text-slate-500">
                  {L(
                    "Menampilkan jenis dan item suku cadang dengan pergerakan tertinggi (30 hari)",
                    "Showing highest-moving spare part types and items (30 days)",
                  )}
                </p>
              </div>

              <div className="inline-flex items-center rounded-full bg-slate-100 p-0.5 self-start sm:self-auto">
                {[
                  { key: "type", label: L("Per Jenis", "By Type") },
                  { key: "sold", label: L("Terlaris", "Top Sold") },
                  { key: "purchased", label: L("Terbeli", "Top Purchased") },
                ].map((m) => (
                  <button
                    key={m.key}
                    type="button"
                    onClick={() => setTrendMode(m.key)}
                    className={`px-3 py-1 rounded-full text-[11px] font-semibold transition cursor-pointer ${
                      trendMode === m.key
                        ? "bg-[#FF7A1A] text-white shadow-2xs"
                        : "text-slate-600 hover:text-[#04132B]"
                    }`}
                  >
                    {m.label}
                  </button>
                ))}
              </div>
            </div>

            <div className="h-60 w-full">
              {trendMode === "type" && trendingByType.length === 0 ? (
                <div className="h-full flex items-center justify-center text-xs text-slate-400">
                  {L(
                    "Belum ada data transaksi penjualan atau pembelian dalam 30 hari terakhir.",
                    "No sales or purchase transactions in the last 30 days.",
                  )}
                </div>
              ) : (
                <ResponsiveContainer width="100%" height="100%">
                  {trendMode === "type" ? (
                    <BarChart
                      data={trendingByType}
                      margin={{ top: 10, right: 12, left: -16, bottom: 0 }}
                      barGap={6}
                    >
                      <CartesianGrid
                        strokeDasharray="3 3"
                        vertical={false}
                        stroke="#E2E8F0"
                      />
                      <XAxis
                        dataKey="type"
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
                      <Legend wrapperStyle={{ fontSize: "12px" }} />
                      <Bar
                        dataKey="terbeli"
                        name={L("Sering Terbeli (Supplier)", "Purchased (Supplier)")}
                        fill="#FF7A1A"
                        radius={[4, 4, 0, 0]}
                        barSize={20}
                      />
                      <Bar
                        dataKey="terjual"
                        name={L("Sering Terjual (Keluar)", "Sold (Outbound)")}
                        fill="#04132B"
                        radius={[4, 4, 0, 0]}
                        barSize={20}
                      />
                    </BarChart>
                  ) : trendMode === "sold" ? (
                    <BarChart
                      data={topSoldProducts}
                      margin={{ top: 10, right: 12, left: -16, bottom: 0 }}
                    >
                      <CartesianGrid
                        strokeDasharray="3 3"
                        vertical={false}
                        stroke="#E2E8F0"
                      />
                      <XAxis
                        dataKey="label"
                        tick={{ fill: "#0F172A", fontSize: 11, fontWeight: 600 }}
                        axisLine={false}
                        tickLine={false}
                      />
                      <YAxis
                        tick={{ fill: "#64748B", fontSize: 11 }}
                        axisLine={false}
                        tickLine={false}
                      />
                      <Tooltip
                        labelFormatter={(_, payload) =>
                          payload?.[0]?.payload?.fullName || ""
                        }
                        contentStyle={{
                          borderRadius: "12px",
                          border: "1px solid #E2E8F0",
                          fontSize: "12px",
                        }}
                      />
                      <Bar
                        dataKey="terjual"
                        name={L("Qty Terjual", "Qty Sold")}
                        fill="#04132B"
                        radius={[4, 4, 0, 0]}
                        barSize={26}
                      />
                    </BarChart>
                  ) : (
                    <BarChart
                      data={topPurchasedProducts}
                      margin={{ top: 10, right: 12, left: -16, bottom: 0 }}
                    >
                      <CartesianGrid
                        strokeDasharray="3 3"
                        vertical={false}
                        stroke="#E2E8F0"
                      />
                      <XAxis
                        dataKey="label"
                        tick={{ fill: "#0F172A", fontSize: 11, fontWeight: 600 }}
                        axisLine={false}
                        tickLine={false}
                      />
                      <YAxis
                        tick={{ fill: "#64748B", fontSize: 11 }}
                        axisLine={false}
                        tickLine={false}
                      />
                      <Tooltip
                        labelFormatter={(_, payload) =>
                          payload?.[0]?.payload?.fullName || ""
                        }
                        contentStyle={{
                          borderRadius: "12px",
                          border: "1px solid #E2E8F0",
                          fontSize: "12px",
                        }}
                      />
                      <Bar
                        dataKey="terbeli"
                        name={L("Qty Terbeli dari Supplier", "Qty Purchased")}
                        fill="#FF7A1A"
                        radius={[4, 4, 0, 0]}
                        barSize={26}
                      />
                    </BarChart>
                  )}
                </ResponsiveContainer>
              )}
            </div>
          </div>

          <div className="xl:col-span-4 bg-white rounded-2xl p-5 shadow-sm border border-slate-200/70 flex flex-col justify-between">
            <h2 className="text-sm sm:text-base font-bold text-[#04132B]">
              {L("Status Stok", "Stock Status")}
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
                {L("Kritis", "Critical")} ({kritisCount})
              </span>
              <span className="inline-flex items-center gap-1">
                <span className="w-2 h-2 rounded-full bg-[#FF7A1A]" />
                {L("Menipis", "Low")} ({menipisCount})
              </span>
              <span className="inline-flex items-center gap-1">
                <span className="w-2 h-2 rounded-full bg-[#1E293B]" />
                {L("Aman", "Safe")} ({amanCount})
              </span>
            </div>
          </div>
        </div>
      )}

      {/* Segmen 3: Overview Segmentasi Modul MotoStock */}
      {showSection("MODUL") && (
        <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
          <Link
            to="/data-barang"
            className="group bg-white rounded-2xl p-4 shadow-sm border border-slate-200/70 hover:border-[#FF7A1A] transition flex flex-col justify-between gap-2"
          >
            <div className="flex items-center justify-between">
              <span className="w-8 h-8 rounded-lg bg-orange-50 text-[#FF7A1A] flex items-center justify-center">
                <Package className="w-4 h-4" />
              </span>
              <ArrowUpRight className="w-4 h-4 text-slate-400 group-hover:text-[#FF7A1A]" />
            </div>
            <div>
              <p className="text-xs font-bold text-[#04132B]">
                {L("Inventori & Gudang", "Inventory & Warehouse")}
              </p>
              <p className="text-[11px] text-slate-500 mt-0.5">
                {totalSku} SKU • {totalLayakJual} {L("unit siap jual", "sellable units")}
              </p>
            </div>
          </Link>

          <Link
            to="/laporan"
            className="group bg-white rounded-2xl p-4 shadow-sm border border-slate-200/70 hover:border-[#FF7A1A] transition flex flex-col justify-between gap-2"
          >
            <div className="flex items-center justify-between">
              <span className="w-8 h-8 rounded-lg bg-slate-100 text-[#04132B] flex items-center justify-center">
                <Users className="w-4 h-4" />
              </span>
              <ArrowUpRight className="w-4 h-4 text-slate-400 group-hover:text-[#FF7A1A]" />
            </div>
            <div>
              <p className="text-xs font-bold text-[#04132B]">
                {L("Supplier & Pembelian", "Suppliers & Purchasing")}
              </p>
              <p className="text-[11px] text-slate-500 mt-0.5">
                {totalSuppliersDisplay} Supplier •{" "}
                {totalRestockTrxDisplay} PO (
                {formatRupiah(totalPurchaseCostDisplay)})
              </p>
            </div>
          </Link>

          <Link
            to="/laporan"
            className="group bg-white rounded-2xl p-4 shadow-sm border border-slate-200/70 hover:border-[#FF7A1A] transition flex flex-col justify-between gap-2"
          >
            <div className="flex items-center justify-between">
              <span className="w-8 h-8 rounded-lg bg-emerald-50 text-emerald-700 flex items-center justify-center">
                <ShoppingBag className="w-4 h-4" />
              </span>
              <ArrowUpRight className="w-4 h-4 text-slate-400 group-hover:text-[#FF7A1A]" />
            </div>
            <div>
              <p className="text-xs font-bold text-[#04132B]">
                {L("Penjualan & Omzet", "Sales & Revenue")}
              </p>
              <p className="text-[11px] text-slate-500 mt-0.5">
                {totalSalesTrxDisplay} {L("faktur", "invoices")} •{" "}
                {formatRupiah(totalSalesRevDisplay)}
              </p>
            </div>
          </Link>

          <Link
            to="/return-barang"
            className="group bg-white rounded-2xl p-4 shadow-sm border border-slate-200/70 hover:border-[#FF7A1A] transition flex flex-col justify-between gap-2"
          >
            <div className="flex items-center justify-between">
              <span className="w-8 h-8 rounded-lg bg-rose-50 text-rose-700 flex items-center justify-center">
                <Repeat className="w-4 h-4" />
              </span>
              <ArrowUpRight className="w-4 h-4 text-slate-400 group-hover:text-[#FF7A1A]" />
            </div>
            <div>
              <p className="text-xs font-bold text-[#04132B]">
                {L("Return & Karantina", "Returns & Quarantine")}
              </p>
              <p className="text-[11px] text-slate-500 mt-0.5">
                {totalReturnCount} {L("dokumen return", "return docs")} •{" "}
                {totalDamagedStock} {L("unit rusak", "damaged units")}
              </p>
            </div>
          </Link>
        </div>
      )}

      {/* Segmen 4: Tabel Stok Kritis & Log Aktivitas Stok Terbaru */}
      {showSection("STOK") && (
        <div className="grid grid-cols-1 xl:grid-cols-12 gap-4">
          <div className="xl:col-span-7 bg-white rounded-2xl p-5 shadow-sm border border-slate-200/70">
            <div className="flex items-center justify-between gap-3 mb-3.5">
              <h2 className="text-sm sm:text-base font-bold text-[#04132B]">
                {L(
                  "Ringkasan Stok Kritis & Menipis",
                  "Critical & Low Stock Summary",
                )}
              </h2>

              <Link
                to="/data-barang"
                className="inline-flex items-center gap-1 text-xs font-semibold text-[#FF7A1A] hover:text-[#d9620c] transition"
              >
                <span>{L("Lihat Semua", "View All")}</span>
                <ArrowUpRight className="w-3.5 h-3.5" />
              </Link>
            </div>

            <div className="overflow-x-auto rounded-xl border border-slate-200/70">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="bg-slate-50/90 border-b border-slate-200/70 text-[11px] font-bold uppercase tracking-wider text-slate-600">
                    <th className="py-3 px-4">{L("Kode SKU", "SKU Code")}</th>
                    <th className="py-3 px-4">{L("Nama Barang", "Item Name")}</th>
                    <th className="py-3 px-4 text-center">
                      {L("Stok Layak", "Sellable")}
                    </th>
                    <th className="py-3 px-4 text-right">Status</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 text-xs sm:text-sm text-slate-700">
                  {stokKritisRows.length === 0 ? (
                    <tr>
                      <td
                        colSpan={4}
                        className="py-6 text-center text-xs text-slate-500"
                      >
                        {L(
                          "Semua stok barang dalam kondisi aman.",
                          "All spare part stocks are in safe condition.",
                        )}
                      </td>
                    </tr>
                  ) : (
                    stokKritisRows.slice(0, 5).map((row) => (
                      <tr
                        key={row.sku}
                        className="hover:bg-slate-50/90 transition-colors"
                      >
                        <td className="py-2.5 px-4 whitespace-nowrap">
                          <span className="inline-block px-2 py-0.5 rounded-md bg-slate-100 text-xs font-bold text-[#04132B]">
                            {row.sku}
                          </span>
                        </td>
                        <td className="py-2.5 px-4 font-semibold text-[#04132B]">
                          <div>{row.nama}</div>
                          <div className="text-[11px] text-slate-500 font-normal">
                            {row.tipeMotor}
                          </div>
                        </td>
                        <td className="py-2.5 px-4 text-center font-bold text-[#04132B]">
                          {row.stokLayak}
                        </td>
                        <td className="py-2.5 px-4 text-right whitespace-nowrap">
                          <span
                            className={`inline-block px-3 py-0.5 rounded-full text-xs font-bold ${getStatusBadge(
                              row.status,
                            )}`}
                          >
                            {row.status === "Kritis"
                              ? L("Kritis", "Critical")
                              : row.status === "Menipis"
                                ? L("Menipis", "Low")
                                : L("Aman", "Safe")}
                          </span>
                        </td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>
          </div>

          <div className="xl:col-span-5 bg-white rounded-2xl p-5 shadow-sm border border-slate-200/70">
            <div className="flex items-center justify-between gap-2 mb-3.5">
              <h2 className="text-sm sm:text-base font-bold text-[#04132B] flex items-center gap-2">
                <History className="w-4 h-4 text-[#FF7A1A]" />
                <span>{L("Aktivitas Mutasi Stok", "Recent Stock Logs")}</span>
              </h2>
              <Link
                to="/history"
                className="inline-flex items-center gap-1 text-xs font-semibold text-[#FF7A1A] hover:text-[#d9620c] transition"
              >
                <span>{L("Riwayat", "History")}</span>
                <ArrowUpRight className="w-3.5 h-3.5" />
              </Link>
            </div>

            <div className="space-y-2.5">
              {recentLogs.length === 0 ? (
                <p className="text-xs text-slate-400 py-6 text-center">
                  {L("Belum ada mutasi stok tercatat.", "No stock logs yet.")}
                </p>
              ) : (
                recentLogs.map((log) => {
                  const isPlus = Number(log.quantity_change) > 0;
                  return (
                    <div
                      key={log.stock_log_id}
                      className="flex items-center justify-between gap-3 rounded-xl border border-slate-100 bg-slate-50/70 px-3.5 py-2.5"
                    >
                      <div className="min-w-0">
                        <p className="text-xs font-bold text-[#04132B] truncate">
                          {log.products?.product_name || "-"} (
                          {log.products?.sku_code || "-"})
                        </p>
                        <p className="text-[11px] text-slate-500">
                          {log.reference_code} •{" "}
                          {formatTanggalWib(log.created_at, true)}
                        </p>
                      </div>
                      <span
                        className={`px-2.5 py-0.5 rounded-full text-xs font-bold shrink-0 ${
                          isPlus
                            ? "bg-emerald-50 text-emerald-700"
                            : "bg-red-50 text-red-700"
                        }`}
                      >
                        {isPlus ? `+${log.quantity_change}` : log.quantity_change}{" "}
                        {log.products?.unit || "Unit"}
                      </span>
                    </div>
                  );
                })
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}