import { useEffect, useMemo, useState } from "react";
import {
  Activity,
  Search,
  ChevronLeft,
  ChevronRight,
  PackageCheck,
} from "lucide-react";
import { toast } from "sonner";
import api from "../api/axios";
import { useSettings } from "../context/useSettings";
import { formatTanggalWib } from "../utils/dateWib";

const ITEMS_PER_PAGE = 10;

export default function History() {
  const { settings } = useSettings();
  const isEnglish = settings?.system_language?.startsWith("English");
  const L = (id, en) => (isEnglish ? en : id);

  const [activeTab, setActiveTab] = useState("stock"); // "stock" | "activity"
  const [stockLogs, setStockLogs] = useState([]);
  const [activityLogs, setActivityLogs] = useState([]);
  const [loading, setLoading] = useState(true);

  const [typeFilter, setTypeFilter] = useState("ALL");
  const [searchQuery, setSearchQuery] = useState("");
  const [currentPage, setCurrentPage] = useState(1);

  useEffect(() => {
    const loadHistory = async () => {
      try {
        const [stockRes, actRes] = await Promise.all([
          api.get("/dashboard/stock-logs"),
          api.get("/dashboard/activity-logs"),
        ]);
        setStockLogs(stockRes.data?.data || []);
        setActivityLogs(actRes.data?.data || []);
      } catch (error) {
        toast.error(
          error.response?.data?.message ||
            (settings?.system_language?.startsWith("English")
              ? "Failed to load audit history."
              : "Gagal memuat riwayat aktivitas."),
        );
      } finally {
        setLoading(false);
      }
    };
    loadHistory();
  }, [settings?.system_language]);

  const filteredStock = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return stockLogs.filter((log) => {
      const matchType =
        typeFilter === "ALL" || log.movement_type === typeFilter;
      const matchQuery =
        !q ||
        (log.reference_code || "").toLowerCase().includes(q) ||
        (log.products?.product_name || "").toLowerCase().includes(q) ||
        (log.products?.sku_code || "").toLowerCase().includes(q) ||
        (log.notes || "").toLowerCase().includes(q) ||
        (log.users?.full_name || log.users?.username || "")
          .toLowerCase()
          .includes(q);
      return matchType && matchQuery;
    });
  }, [stockLogs, typeFilter, searchQuery]);

  const filteredActivity = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return activityLogs.filter((act) => {
      const matchType =
        typeFilter === "ALL" || act.activity_type === typeFilter;
      const matchQuery =
        !q ||
        (act.description || "").toLowerCase().includes(q) ||
        (act.location || "").toLowerCase().includes(q) ||
        (act.users?.full_name || act.users?.username || "")
          .toLowerCase()
          .includes(q);
      return matchType && matchQuery;
    });
  }, [activityLogs, typeFilter, searchQuery]);

  const activeList = activeTab === "stock" ? filteredStock : filteredActivity;
  const totalPages = Math.max(1, Math.ceil(activeList.length / ITEMS_PER_PAGE));
  const safePage = Math.min(currentPage, totalPages);
  const paginatedList = useMemo(() => {
    const start = (safePage - 1) * ITEMS_PER_PAGE;
    return activeList.slice(start, start + ITEMS_PER_PAGE);
  }, [activeList, safePage]);

  const getMovementBadge = (type) => {
    switch (type) {
      case "purchase":
        return {
          label: L("Masuk (PO)", "Inbound (PO)"),
          cls: "bg-emerald-50 text-emerald-700 ring-1 ring-emerald-200",
        };
      case "sale":
        return {
          label: L("Keluar (Jual)", "Outbound (Sale)"),
          cls: "bg-sky-50 text-sky-700 ring-1 ring-sky-200",
        };
      case "return":
        return {
          label: "Return",
          cls: "bg-rose-50 text-rose-700 ring-1 ring-rose-200",
        };
      default:
        return {
          label: L("Penyesuaian", "Adjustment"),
          cls: "bg-amber-50 text-amber-800 ring-1 ring-amber-200",
        };
    }
  };

  const stockFilters = [
    { key: "ALL", label: L("Semua", "All") },
    { key: "purchase", label: L("Pembelian", "Purchase") },
    { key: "sale", label: L("Penjualan", "Sale") },
    { key: "return", label: "Return" },
    { key: "adjustment", label: L("Penyesuaian", "Adjustment") },
  ];

  const activityFilters = [
    { key: "ALL", label: L("Semua", "All") },
    { key: "login", label: "Login" },
    { key: "transaction", label: L("Transaksi", "Transaction") },
    { key: "product", label: L("Produk", "Product") },
    { key: "return", label: "Return" },
    { key: "settings", label: L("Pengaturan", "Settings") },
    { key: "profile", label: L("Profil / User", "Profile / User") },
  ];

  const filters = activeTab === "stock" ? stockFilters : activityFilters;

  return (
    <div className="space-y-4">
      {/* Tab Switcher: Mutasi Stok | Aktivitas Pengguna */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="inline-flex items-center rounded-xl bg-white p-1 border border-slate-200 shadow-2xs">
          <button
            type="button"
            onClick={() => {
              setActiveTab("stock");
              setTypeFilter("ALL");
              setCurrentPage(1);
            }}
            className={`inline-flex items-center gap-2 px-4 py-2 rounded-lg text-xs font-bold transition cursor-pointer ${
              activeTab === "stock"
                ? "bg-[#04132B] text-white shadow-xs"
                : "text-slate-600 hover:text-[#04132B]"
            }`}
          >
            <PackageCheck className="w-4 h-4 text-[#FF7A1A]" />
            <span>{L("Audit Mutasi Stok", "Stock Mutation Audit")}</span>
          </button>

          <button
            type="button"
            onClick={() => {
              setActiveTab("activity");
              setTypeFilter("ALL");
              setCurrentPage(1);
            }}
            className={`inline-flex items-center gap-2 px-4 py-2 rounded-lg text-xs font-bold transition cursor-pointer ${
              activeTab === "activity"
                ? "bg-[#04132B] text-white shadow-xs"
                : "text-slate-600 hover:text-[#04132B]"
            }`}
          >
            <Activity className="w-4 h-4 text-[#FF7A1A]" />
            <span>{L("Aktivitas Pengguna", "User Activity Logs")}</span>
          </button>
        </div>

        <span className="text-xs text-slate-500">
          {activeList.length}{" "}
          {L("catatan audit ditemukan", "audit records found")}
        </span>
      </div>

      {/* Konten Audit */}
      <div className="bg-white rounded-2xl p-5 shadow-sm border border-slate-200/70 space-y-4">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3">
          <div className="flex flex-wrap items-center gap-1.5">
            {filters.map((f) => (
              <button
                key={f.key}
                type="button"
                onClick={() => {
                  setTypeFilter(f.key);
                  setCurrentPage(1);
                }}
                className={`px-3.5 py-1.5 rounded-full text-xs font-semibold transition cursor-pointer ${
                  typeFilter === f.key
                    ? "bg-[#FF7A1A] text-white"
                    : "bg-slate-100 text-slate-700 hover:bg-slate-200"
                }`}
              >
                {f.label}
              </button>
            ))}
          </div>

          <div className="relative w-full lg:w-72">
            <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => {
                setSearchQuery(e.target.value);
                setCurrentPage(1);
              }}
              placeholder={
                activeTab === "stock"
                  ? L(
                      "Cari SKU, barang, ref, petugas...",
                      "Search SKU, item, ref, staff...",
                    )
                  : L(
                      "Cari user, aktivitas, lokasi...",
                      "Search user, activity, location...",
                    )
              }
              className="w-full pl-9 pr-4 py-1.5 rounded-full bg-slate-50 border border-slate-200 text-xs sm:text-sm text-slate-700 placeholder-slate-400 focus:outline-none focus:border-[#FF7A1A]"
            />
          </div>
        </div>

        <div className="overflow-x-auto rounded-xl border border-slate-200/70">
          {loading ? (
            <p className="py-10 text-center text-xs text-slate-400">
              {L("Memuat riwayat audit...", "Loading audit history...")}
            </p>
          ) : activeTab === "stock" ? (
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="bg-slate-50 border-b border-slate-200 text-[11px] font-bold uppercase tracking-wider text-slate-600">
                  <th className="py-3 px-4">{L("Waktu (WIB)", "Time (WIB)")}</th>
                  <th className="py-3 px-4">{L("No. Referensi", "Ref No.")}</th>
                  <th className="py-3 px-4">{L("Barang & SKU", "Item & SKU")}</th>
                  <th className="py-3 px-4 text-center">{L("Jenis", "Type")}</th>
                  <th className="py-3 px-4 text-center">{L("Perubahan", "Change")}</th>
                  <th className="py-3 px-4 text-center">{L("Stok Akhir", "After")}</th>
                  <th className="py-3 px-4">{L("Petugas & Catatan", "Staff & Notes")}</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 text-xs">
                {paginatedList.length === 0 ? (
                  <tr>
                    <td colSpan={7} className="py-8 text-center text-slate-400">
                      {L("Belum ada log mutasi stok.", "No stock mutation logs.")}
                    </td>
                  </tr>
                ) : (
                  paginatedList.map((log) => {
                    const badge = getMovementBadge(log.movement_type);
                    const isPlus = Number(log.quantity_change) > 0;
                    return (
                      <tr key={log.stock_log_id} className="hover:bg-slate-50/80">
                        <td className="py-2.5 px-4 whitespace-nowrap text-slate-600">
                          {formatTanggalWib(log.created_at, true)}
                        </td>
                        <td className="py-2.5 px-4 whitespace-nowrap font-bold text-[#04132B]">
                          {log.reference_code}
                        </td>
                        <td className="py-2.5 px-4">
                          <div className="font-semibold text-[#04132B]">
                            {log.products?.product_name || "-"}
                          </div>
                          <div className="text-[11px] text-slate-500">
                            {log.products?.sku_code || "-"}
                          </div>
                        </td>
                        <td className="py-2.5 px-4 text-center whitespace-nowrap">
                          <span className={`px-2.5 py-0.5 rounded-full text-[11px] font-bold ${badge.cls}`}>
                            {badge.label}
                          </span>
                        </td>
                        <td className="py-2.5 px-4 text-center font-extrabold whitespace-nowrap">
                          <span className={isPlus ? "text-emerald-700" : "text-rose-700"}>
                            {isPlus ? `+${log.quantity_change}` : log.quantity_change}{" "}
                            {log.products?.unit || "Unit"}
                          </span>
                        </td>
                        <td className="py-2.5 px-4 text-center font-bold text-[#04132B] whitespace-nowrap">
                          {log.stock_after}
                        </td>
                        <td className="py-2.5 px-4">
                          <div className="font-semibold text-[#04132B]">
                            {log.users?.full_name || log.users?.username || "-"}
                          </div>
                          <div className="text-[11px] text-slate-500">{log.notes || "-"}</div>
                        </td>
                      </tr>
                    );
                  })
                )}
              </tbody>
            </table>
          ) : (
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="bg-slate-50 border-b border-slate-200 text-[11px] font-bold uppercase tracking-wider text-slate-600">
                  <th className="py-3 px-4">{L("Waktu (WIB)", "Time (WIB)")}</th>
                  <th className="py-3 px-4">{L("Pengguna", "User")}</th>
                  <th className="py-3 px-4 text-center">{L("Tipe", "Type")}</th>
                  <th className="py-3 px-4">{L("Deskripsi Aktivitas", "Activity Description")}</th>
                  <th className="py-3 px-4 text-center">{L("Lokasi", "Location")}</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 text-xs">
                {paginatedList.length === 0 ? (
                  <tr>
                    <td colSpan={5} className="py-8 text-center text-slate-400">
                      {L("Belum ada log aktivitas pengguna.", "No user activity logs.")}
                    </td>
                  </tr>
                ) : (
                  paginatedList.map((act) => (
                    <tr key={act.activity_id} className="hover:bg-slate-50/80">
                      <td className="py-2.5 px-4 whitespace-nowrap text-slate-600">
                        {formatTanggalWib(act.created_at, true)}
                      </td>
                      <td className="py-2.5 px-4 whitespace-nowrap">
                        <div className="font-bold text-[#04132B]">
                          {act.users?.full_name || act.users?.username || "-"}
                        </div>
                        <div className="text-[11px] text-slate-500">
                          {act.users?.role_label || ""}
                        </div>
                      </td>
                      <td className="py-2.5 px-4 text-center whitespace-nowrap">
                        <span className="px-2.5 py-0.5 rounded-full text-[11px] font-bold bg-slate-100 text-[#04132B] uppercase">
                          {act.activity_type}
                        </span>
                      </td>
                      <td className="py-2.5 px-4 text-slate-700">{act.description}</td>
                      <td className="py-2.5 px-4 text-center text-slate-500 whitespace-nowrap">
                        {act.location || "Padang (WIB)"}
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          )}
        </div>

        {totalPages > 1 && (
          <div className="flex flex-col sm:flex-row items-center justify-between gap-3 text-xs text-slate-600">
            <span>
              {L("Halaman", "Page")} <strong className="text-[#04132B]">{safePage}</strong>{" "}
              {L("dari", "of")} <strong className="text-[#04132B]">{totalPages}</strong>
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
                onClick={() => setCurrentPage((p) => Math.min(totalPages, p + 1))}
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