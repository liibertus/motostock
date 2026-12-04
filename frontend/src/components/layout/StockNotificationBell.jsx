import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { useLocation, useNavigate } from "react-router-dom";
import {
  Bell,
  XCircle,
  AlertTriangle,
  TrendingDown,
  CheckCheck,
  ArrowRight,
  ShoppingCart,
} from "lucide-react";
import api from "../../api/axios";

const READ_STORAGE_KEY = "motostock_read_stock_notifs";

function getReadIds() {
  try {
    const raw = localStorage.getItem(READ_STORAGE_KEY);
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

export default function StockNotificationBell() {
  const [open, setOpen] = useState(false);
  const [filter, setFilter] = useState("all");
  const [items, setItems] = useState([]);
  const [readIds, setReadIds] = useState(() => getReadIds());
  const dropdownRef = useRef(null);
  const navigate = useNavigate();
  const location = useLocation();

  const fetchNotifications = useCallback(async () => {
    try {
      const [prodRes, dashRes] = await Promise.allSettled([
        api.get("/products"),
        api.get("/dashboard/summary"),
      ]);

      const productsRaw =
        prodRes.status === "fulfilled"
          ? prodRes.value?.data?.data?.products ||
            prodRes.value?.data?.data ||
            prodRes.value?.data ||
            []
          : [];
      const products = Array.isArray(productsRaw) ? productsRaw : [];

      const logsRaw =
        dashRes.status === "fulfilled"
          ? dashRes.value?.data?.data?.recent_stock_logs || []
          : [];
      const logs = Array.isArray(logsRaw) ? logsRaw : [];

      const nextItems = [];

      for (const p of products) {
        const stock = Number(p.current_stock ?? p.stock ?? 0);
        const minStock = Number(p.min_stock ?? p.minimum_stock ?? 5);
        const name = p.product_name || p.name || "Produk";
        const sku = p.sku_code || p.sku || p.product_code || "";
        const searchKey = sku || name;

        if (stock <= 0) {
          nextItems.push({
            id: `out-${p.product_id || p.id || searchKey}`,
            type: "out",
            title: name,
            searchKey,
            message: "Stok habis (0 unit). Segera lakukan restock.",
            timeLabel: "Prioritas Tinggi",
          });
        } else if (stock <= minStock) {
          nextItems.push({
            id: `low-${p.product_id || p.id || searchKey}`,
            type: "low",
            title: name,
            searchKey,
            message: `Stok menipis (${stock} / min ${minStock} unit).`,
            timeLabel: "Perlu Restock",
          });
        }
      }

      for (const log of logs) {
        const change = Number(log.change_qty ?? log.qty_change ?? 0);
        if (change < 0) {
          const name = log.product_name || log.products?.product_name || "Produk";
          const sku = log.sku_code || log.sku || log.products?.sku_code || "";
          const searchKey = sku || name;
          nextItems.push({
            id: `dec-${log.log_id || log.id || searchKey}-${Math.abs(change)}`,
            type: "decreased",
            title: name,
            searchKey,
            message: `Stok berkurang ${Math.abs(change)} unit (${log.notes || log.reference_type || "Mutasi keluar"}).`,
            timeLabel: log.created_at
              ? new Date(log.created_at).toLocaleTimeString("id-ID", {
                  hour: "2-digit",
                  minute: "2-digit",
                }) + " WIB"
              : "Terbaru",
          });
        }
      }

      setItems(nextItems);
    } catch {
      // Abaikan error jaringan sementara agar header tetap stabil
    }
  }, []);

  useEffect(() => {
    const timer = setTimeout(() => {
      fetchNotifications();
    }, 0);
    const interval = setInterval(fetchNotifications, 45000);
    return () => {
      clearTimeout(timer);
      clearInterval(interval);
    };
  }, [fetchNotifications, location.pathname]);

  useEffect(() => {
    function handleOutsideClick(e) {
      if (dropdownRef.current && !dropdownRef.current.contains(e.target)) {
        setOpen(false);
      }
    }
    document.addEventListener("mousedown", handleOutsideClick);
    return () => document.removeEventListener("mousedown", handleOutsideClick);
  }, []);

  const counts = useMemo(() => {
    return {
      all: items.length,
      out: items.filter((i) => i.type === "out").length,
      low: items.filter((i) => i.type === "low").length,
      decreased: items.filter((i) => i.type === "decreased").length,
    };
  }, [items]);

  const unreadCount = useMemo(() => {
    return items.filter((i) => !readIds.includes(i.id)).length;
  }, [items, readIds]);

  const filteredItems = useMemo(() => {
    if (filter === "all") return items;
    return items.filter((i) => i.type === filter);
  }, [items, filter]);

  const markAsRead = (id) => {
    if (readIds.includes(id)) return;
    const updated = [...readIds, id].slice(-100);
    setReadIds(updated);
    localStorage.setItem(READ_STORAGE_KEY, JSON.stringify(updated));
  };

  const markAllAsRead = () => {
    const allIds = items.map((i) => i.id).slice(-100);
    setReadIds(allIds);
    localStorage.setItem(READ_STORAGE_KEY, JSON.stringify(allIds));
  };

  const handleItemClick = (item) => {
    markAsRead(item.id);
    setOpen(false);
    navigate(`/data-barang?search=${encodeURIComponent(item.searchKey)}`);
  };

  const renderBadgeIcon = (type) => {
    if (type === "out") {
      return (
        <div className="w-8 h-8 rounded-lg bg-red-100 text-red-600 flex items-center justify-center shrink-0">
          <XCircle className="w-4 h-4" />
        </div>
      );
    }
    if (type === "low") {
      return (
        <div className="w-8 h-8 rounded-lg bg-amber-100 text-amber-600 flex items-center justify-center shrink-0">
          <AlertTriangle className="w-4 h-4" />
        </div>
      );
    }
    return (
      <div className="w-8 h-8 rounded-lg bg-sky-100 text-sky-600 flex items-center justify-center shrink-0">
        <TrendingDown className="w-4 h-4" />
      </div>
    );
  };

  return (
    <div className="relative" ref={dropdownRef}>
      <button
        type="button"
        onClick={() => setOpen((prev) => !prev)}
        title="Notifikasi Stok"
        className="relative p-2.5 rounded-xl border border-slate-200/80 bg-slate-50/70 text-slate-700 hover:bg-slate-100 hover:text-[#04132B] transition cursor-pointer"
      >
        <Bell className="w-5 h-5" />
        {unreadCount > 0 && (
          <span
            className={`absolute -top-1.5 -right-1.5 min-w-[20px] h-5 px-1 rounded-full text-[10px] font-bold text-white flex items-center justify-center shadow-sm ${
              counts.out > 0 ? "bg-red-600 animate-pulse" : "bg-[#FF7A1A]"
            }`}
          >
            {unreadCount > 99 ? "99+" : unreadCount}
          </span>
        )}
      </button>

      {open && (
        <div className="absolute right-0 mt-2.5 w-80 sm:w-96 bg-white rounded-2xl shadow-xl border border-slate-200 z-50 overflow-hidden">
          <div className="px-4 py-3 bg-[#04132B] text-white flex items-center justify-between">
            <div>
              <h3 className="text-sm font-bold">Notifikasi Stok</h3>
              <p className="text-[11px] text-slate-300">
                {counts.out} habis · {counts.low} menipis · {counts.decreased} berkurang
              </p>
            </div>
            {unreadCount > 0 && (
              <button
                type="button"
                onClick={markAllAsRead}
                className="text-[11px] flex items-center gap-1 px-2 py-1 rounded-lg bg-white/10 hover:bg-white/20 text-white transition cursor-pointer"
              >
                <CheckCheck className="w-3.5 h-3.5" />
                Tandai dibaca
              </button>
            )}
          </div>

          <div className="px-3 py-2 border-b border-slate-100 flex items-center gap-1.5 overflow-x-auto bg-slate-50/60">
            {[
              { key: "all", label: `Semua (${counts.all})` },
              { key: "out", label: `Habis (${counts.out})` },
              { key: "low", label: `Menipis (${counts.low})` },
              { key: "decreased", label: `Berkurang (${counts.decreased})` },
            ].map((tab) => (
              <button
                key={tab.key}
                type="button"
                onClick={() => setFilter(tab.key)}
                className={`px-2.5 py-1 rounded-lg text-[11px] font-medium whitespace-nowrap transition cursor-pointer ${
                  filter === tab.key
                    ? "bg-[#04132B] text-white"
                    : "bg-white text-slate-600 border border-slate-200 hover:bg-slate-100"
                }`}
              >
                {tab.label}
              </button>
            ))}
          </div>

          <div className="max-h-80 overflow-y-auto divide-y divide-slate-100">
            {filteredItems.length === 0 ? (
              <div className="py-8 px-4 text-center text-xs text-slate-500">
                Tidak ada peringatan stok untuk kategori ini.
              </div>
            ) : (
              filteredItems.map((item) => {
                const isRead = readIds.includes(item.id);
                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => handleItemClick(item)}
                    className={`w-full text-left px-4 py-3 flex items-start gap-3 hover:bg-slate-50 transition cursor-pointer ${
                      isRead ? "opacity-70" : "bg-orange-50/25"
                    }`}
                  >
                    {renderBadgeIcon(item.type)}
                    <div className="min-w-0 flex-1">
                      <div className="flex items-center justify-between gap-2">
                        <p className="text-xs font-semibold text-slate-800 truncate">
                          {item.title}
                        </p>
                        <span className="text-[10px] text-slate-400 shrink-0">
                          {item.timeLabel}
                        </span>
                      </div>
                      <p className="text-[11px] text-slate-600 mt-0.5 leading-snug">
                        {item.message}
                      </p>
                      <span className="inline-flex items-center gap-1 text-[10px] font-semibold text-[#FF7A1A] mt-1">
                        Lihat di Data Barang
                        <ArrowRight className="w-3 h-3" />
                      </span>
                    </div>
                  </button>
                );
              })
            )}
          </div>

          <div className="px-4 py-2.5 bg-slate-50 border-t border-slate-100 flex items-center justify-between gap-2">
            <button
              type="button"
              onClick={() => {
                setOpen(false);
                navigate("/data-barang");
              }}
              className="text-xs font-semibold text-[#04132B] hover:underline cursor-pointer"
            >
              Buka Data Barang
            </button>
            <button
              type="button"
              onClick={() => {
                setOpen(false);
                navigate("/transaksi/pembelian");
              }}
              className="inline-flex items-center gap-1 text-xs font-semibold text-[#FF7A1A] hover:underline cursor-pointer"
            >
              <ShoppingCart className="w-3.5 h-3.5" />
              Restock Barang
            </button>
          </div>
        </div>
      )}
    </div>
  );
}