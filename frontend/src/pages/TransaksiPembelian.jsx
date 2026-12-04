import { useEffect, useMemo, useRef, useState } from "react";
import { Link, useLocation } from "react-router-dom";
import {
  Search,
  Plus,
  Minus,
  Trash2,
  ShoppingCart,
  Printer,
  X,
  History,
  PackagePlus,
  ChevronDown,
  ScanBarcode,
} from "lucide-react";
import { toast } from "sonner";
import api from "../api/axios";
import { useAuth } from "../context/AuthContext";
import { useInventory } from "../context/useInventory";
import { useSettings } from "../context/useSettings";
import { formatTanggalWib, getTodayWib } from "../utils/dateWib";
import BarcodeSvg from "../components/common/BarcodeSvg";

const CATALOG_BATCH = 9;
const formatRupiah = (val) =>
  `Rp ${Math.round(Number(val || 0)).toLocaleString("id-ID")}`;

export default function TransaksiPembelian() {
  const location = useLocation();
  const prefill = location.state || {};
  const { user } = useAuth();
  const { barangList, refreshInventory } = useInventory();
  const { settings } = useSettings();
  const scanInputRef = useRef(null);

  const isEnglish = settings?.system_language?.startsWith("English");
  const L = (id, en) => (isEnglish ? en : id);

  const [suppliers, setSuppliers] = useState([]);
  const [supplierId, setSupplierId] = useState("");
  const [tanggal, setTanggal] = useState(() => getTodayWib());
  const [paymentType, setPaymentType] = useState("cash");
  const [dpAmount, setDpAmount] = useState(0);
  const [tenorMonths, setTenorMonths] = useState(12);
  const [catatan, setCatatan] = useState("Restock barang dari supplier");

  const [searchQuery, setSearchQuery] = useState("");
  const [selectedType, setSelectedType] = useState("ALL");
  const [visibleCount, setVisibleCount] = useState(CATALOG_BATCH);
  const [cart, setCart] = useState(() => {
    if (!prefill.prefillSku) return [];
    const parsedQty = prefill.prefillQty
      ? parseInt(String(prefill.prefillQty).replace(/\D/g, ""), 10)
      : 10;
    return [
      {
        sku: prefill.prefillSku,
        qty: Number.isFinite(parsedQty) && parsedQty > 0 ? parsedQty : 10,
      },
    ];
  });

  const [saving, setSaving] = useState(false);
  const [activeBukti, setActiveBukti] = useState(null);

  useEffect(() => {
    const loadSuppliers = async () => {
      try {
        const res = await api.get("/suppliers");
        setSuppliers(res.data?.data || []);
      } catch (error) {
        toast.error(
          error.response?.data?.message ||
            (settings?.system_language?.startsWith("English")
              ? "Failed to load suppliers."
              : "Gagal memuat data supplier."),
        );
      }
    };
    loadSuppliers();
  }, [settings?.system_language]);

  useEffect(() => {
    if (!activeBukti) return;
    const handleKeyDown = (e) => {
      if (e.key === "Escape") setActiveBukti(null);
    };
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [activeBukti]);

  const typeOptions = useMemo(() => {
    const unique = Array.from(
      new Set(barangList.map((b) => b.tipeMotor).filter(Boolean)),
    );
    return ["ALL", ...unique];
  }, [barangList]);

  const filteredCatalog = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return barangList.filter((item) => {
      const matchType =
        selectedType === "ALL" || item.tipeMotor === selectedType;
      const matchQuery =
        !q ||
        item.nama.toLowerCase().includes(q) ||
        item.sku.toLowerCase().includes(q) ||
        (item.supplier || "").toLowerCase().includes(q);
      return matchType && matchQuery;
    });
  }, [barangList, searchQuery, selectedType]);

  const visibleCatalog = useMemo(
    () => filteredCatalog.slice(0, visibleCount),
    [filteredCatalog, visibleCount],
  );
  const remainingCount = Math.max(
    0,
    filteredCatalog.length - visibleCatalog.length,
  );

  const resolvedCart = useMemo(() => {
    return cart
      .map((c) => {
        const prod =
          barangList.find((b) => b.product_id === c.product_id) ||
          barangList.find((b) => b.sku === c.sku);
        if (!prod) return null;
        const unitPrice =
          c.unitPrice !== undefined
            ? Number(c.unitPrice)
            : Number(prod.hargaBeli || 0);
        return {
          product_id: prod.product_id,
          sku: prod.sku,
          nama: prod.nama,
          satuan: prod.satuan || "Unit",
          stokSekarang: prod.stokLayak ?? 0,
          qty: c.qty,
          unitPrice,
          subtotal: unitPrice * c.qty,
        };
      })
      .filter(Boolean);
  }, [cart, barangList]);

  const addToCart = (item, addQty = 1) => {
    setCart((prev) => {
      const idx = prev.findIndex(
        (c) => c.product_id === item.product_id || c.sku === item.sku,
      );
      if (idx >= 0) {
        return prev.map((c, i) =>
          i === idx ? { ...c, qty: c.qty + addQty } : c,
        );
      }
      return [
        ...prev,
        {
          product_id: item.product_id,
          sku: item.sku,
          qty: addQty,
          unitPrice: Number(item.hargaBeli || 0),
        },
      ];
    });
  };

  const updateCartQty = (productId, nextQty) => {
    const qtyNum = Math.max(1, Number(nextQty) || 1);
    setCart((prev) =>
      prev.map((c) =>
        c.product_id === productId ? { ...c, qty: qtyNum } : c,
      ),
    );
  };

  const updateCartPrice = (productId, nextPrice) => {
    const priceNum = Math.max(0, Number(nextPrice) || 0);
    setCart((prev) =>
      prev.map((c) =>
        c.product_id === productId ? { ...c, unitPrice: priceNum } : c,
      ),
    );
  };

  const removeFromCart = (productId) => {
    setCart((prev) => prev.filter((c) => c.product_id !== productId));
  };

  const handleSearchKeyDown = (e) => {
    if (e.key !== "Enter") return;
    e.preventDefault();
    const q = searchQuery.trim().toLowerCase();
    if (!q) return;
    const exactSku = barangList.find((b) => b.sku.toLowerCase() === q);
    if (exactSku) {
      addToCart(exactSku, 1);
      toast.success(`${exactSku.nama} (+1)`);
      setSearchQuery("");
      setVisibleCount(CATALOG_BATCH);
    } else {
      toast.error(L("Kode SKU tidak ditemukan.", "SKU code not found."));
    }
  };

  const activeSupplierId = supplierId || suppliers[0]?.supplier_id || "";
  const totalQty = resolvedCart.reduce((s, item) => s + item.qty, 0);
  const totalCost = resolvedCart.reduce((s, item) => s + item.subtotal, 0);

  const isCredit = paymentType === "credit";
  const dpNum = Math.max(0, Number(dpAmount) || 0);
  const tenorNum = Math.max(2, Number(tenorMonths) || 2);
  const sisaHutang = isCredit ? Math.max(0, totalCost - dpNum) : 0;
  const cicilanPerBulan = isCredit
    ? Math.ceil(sisaHutang / Math.max(1, tenorNum - 1))
    : 0;

  const handleSimpanDanCetak = async (e) => {
    e.preventDefault();
    if (!activeSupplierId) {
      toast.error(L("Supplier wajib dipilih.", "Supplier is required."));
      return;
    }
    if (resolvedCart.length === 0) {
      toast.error(
        L(
          "Pilih minimal 1 barang ke keranjang pembelian.",
          "Add at least 1 item to the purchase cart.",
        ),
      );
      return;
    }
    if (isCredit) {
      if (dpNum <= 0) {
        toast.error(
          L(
            "Pembelian kredit wajib mengisi DP (terhitung bulan ke-1).",
            "Credit purchase requires Down Payment (Month 1).",
          ),
        );
        return;
      }
      if (dpNum >= totalCost) {
        toast.error(
          L(
            "DP kredit harus lebih kecil dari total pembelian. Gunakan Lunas jika bayar penuh.",
            "Credit DP must be less than total purchase. Use Paid in Full otherwise.",
          ),
        );
        return;
      }
    }

    setSaving(true);
    try {
      const res = await api.post("/purchases", {
        supplier_id: Number(activeSupplierId),
        payment_type: paymentType,
        dp_amount: isCredit ? dpNum : 0,
        tenor_months: isCredit ? tenorNum : 0,
        notes: catatan.trim() || "Restock barang dari supplier",
        items: resolvedCart.map((item) => ({
          product_id: item.product_id,
          quantity_in: item.qty,
          unit_purchase_price: item.unitPrice,
        })),
      });

      const created = res.data?.data;
      await refreshInventory();

      setActiveBukti({
        noReferensi: created?.po_number || "PO-BARU",
        tanggal: formatTanggalWib(created?.purchase_date || new Date(), true),
        supplier:
          created?.suppliers?.supplier_name ||
          suppliers.find(
            (s) => String(s.supplier_id) === String(activeSupplierId),
          )?.supplier_name ||
          "-",
        petugas: user?.full_name || user?.username || "-",
        catatan: catatan.trim() || "Restock barang dari supplier",
        paymentType,
        dpNum: isCredit ? dpNum : totalCost,
        sisaHutang,
        tenorNum: isCredit ? tenorNum : 0,
        dueDate: created?.due_date ? formatTanggalWib(created.due_date) : null,
        items: resolvedCart.map((i) => ({ ...i })),
        totalQty,
        totalCost,
      });

      setCart([]);
      setDpAmount(0);
      toast.success(
        L(
          `Transaksi pembelian (${resolvedCart.length} item, +${totalQty} unit) tersimpan!`,
          `Purchase transaction (${resolvedCart.length} items, +${totalQty} units) saved!`,
        ),
      );
    } catch (error) {
      toast.error(
        error.response?.data?.message ||
          L(
            "Gagal mencatat transaksi pembelian.",
            "Failed to record purchase transaction.",
          ),
      );
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="text-sm sm:text-base font-bold text-[#04132B]">
            {L(
              "Point-of-Sale Pembelian (Restock Supplier)",
              "Purchase Point-of-Sale (Supplier Restock)",
            )}
          </h2>
          <p className="text-xs text-slate-500">
            {L(
              "Scan barcode SKU atau pilih beberapa suku cadang sekaligus ke dalam 1 Purchase Order.",
              "Scan SKU barcode or pick multiple spare parts into a single Purchase Order.",
            )}
          </p>
        </div>

        <Link
          to="/transaksi/riwayat-pembelian"
          className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-white border border-slate-200 hover:border-[#FF7A1A] text-xs font-semibold text-[#04132B] shadow-2xs transition"
        >
          <History className="w-4 h-4 text-[#FF7A1A]" />
          <span>{L("Lihat Riwayat Pembelian", "View Purchase History")}</span>
        </Link>
      </div>

      <div className="grid grid-cols-1 xl:grid-cols-12 gap-4 items-start">
        {/* Kiri: Katalog Produk dengan Scan Barcode & Load More */}
        <div className="xl:col-span-7 bg-white rounded-2xl p-4 sm:p-5 shadow-sm border border-slate-200/70 space-y-4">
          <div className="flex items-center gap-2">
            <div className="relative flex-1">
              <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
              <input
                ref={scanInputRef}
                type="text"
                value={searchQuery}
                onChange={(e) => {
                  setSearchQuery(e.target.value);
                  setVisibleCount(CATALOG_BATCH);
                }}
                onKeyDown={handleSearchKeyDown}
                placeholder={L(
                  "Scan barcode SKU atau ketik nama barang lalu Enter...",
                  "Scan SKU barcode or type item name & press Enter...",
                )}
                className="w-full pl-9 pr-4 py-2 rounded-xl bg-slate-50 border border-slate-200 text-xs sm:text-sm text-slate-700 placeholder-slate-400 focus:outline-none focus:border-[#FF7A1A]"
              />
            </div>
            <button
              type="button"
              onClick={() => scanInputRef.current?.focus()}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-[#04132B] hover:bg-[#0b234d] text-white text-xs font-semibold shrink-0 cursor-pointer transition"
            >
              <ScanBarcode className="w-4 h-4 text-[#FF7A1A]" />
              <span>Scan</span>
            </button>
          </div>

          <div className="flex flex-wrap items-center gap-1.5">
            {typeOptions.map((tp) => (
              <button
                key={tp}
                type="button"
                onClick={() => {
                  setSelectedType(tp);
                  setVisibleCount(CATALOG_BATCH);
                }}
                className={`px-3 py-1 rounded-full text-xs font-semibold transition cursor-pointer ${
                  selectedType === tp
                    ? "bg-[#04132B] text-white"
                    : "bg-slate-100 text-slate-700 hover:bg-slate-200"
                }`}
              >
                {tp === "ALL" ? L("Semua Tipe", "All Types") : tp}
              </button>
            ))}
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3 max-h-[480px] overflow-y-auto pr-1">
            {visibleCatalog.length === 0 ? (
              <div className="col-span-full py-10 text-center text-xs sm:text-sm text-slate-400">
                {L("Barang tidak ditemukan.", "No matching spare parts found.")}
              </div>
            ) : (
              visibleCatalog.map((item) => {
                const inCart = resolvedCart.find(
                  (c) => c.product_id === item.product_id,
                );
                return (
                  <div
                    key={item.product_id}
                    className={`rounded-xl border p-3 flex flex-col justify-between gap-2.5 transition ${
                      inCart
                        ? "border-[#FF7A1A] bg-orange-50/40"
                        : "border-slate-200 bg-white hover:border-slate-300"
                    }`}
                  >
                    <div>
                      <div className="flex items-center justify-between gap-1 mb-1">
                        <span className="px-2 py-0.5 rounded bg-slate-100 text-[10px] font-bold text-[#04132B]">
                          {item.sku}
                        </span>
                        <span className="text-[10px] font-semibold text-slate-500">
                          {item.tipeMotor}
                        </span>
                      </div>
                      <p className="text-xs font-bold text-[#04132B] line-clamp-2 leading-snug">
                        {item.nama}
                      </p>
                      <p className="text-[11px] text-slate-500 mt-1">
                        {L("Stok:", "Stock:")}{" "}
                        <strong className="text-[#04132B]">
                          {item.stokLayak} {item.satuan}
                        </strong>
                      </p>
                    </div>

                    <div className="pt-2 border-t border-slate-100 flex items-center justify-between gap-2">
                      <span className="text-xs font-extrabold text-[#04132B]">
                        {formatRupiah(item.hargaBeli)}
                      </span>
                      <button
                        type="button"
                        onClick={() => addToCart(item, 1)}
                        className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-[#FF7A1A] hover:bg-[#e5680e] text-white text-[11px] font-bold cursor-pointer transition"
                      >
                        <Plus className="w-3.5 h-3.5" />
                        <span>
                          {inCart ? `(${inCart.qty})` : L("Tambah", "Add")}
                        </span>
                      </button>
                    </div>
                  </div>
                );
              })
            )}
          </div>

          {remainingCount > 0 && (
            <div className="pt-1 flex justify-center">
              <button
                type="button"
                onClick={() => setVisibleCount((c) => c + CATALOG_BATCH)}
                className="inline-flex items-center gap-1.5 px-5 py-2 rounded-xl border border-slate-200 bg-slate-50 hover:bg-slate-100 text-xs font-bold text-[#04132B] cursor-pointer transition"
              >
                <ChevronDown className="w-4 h-4 text-[#FF7A1A]" />
                <span>
                  {L(
                    `Muat Lebih Banyak (${remainingCount} barang tersisa)`,
                    `Load More (${remainingCount} items remaining)`,
                  )}
                </span>
              </button>
            </div>
          )}
        </div>

        {/* Kanan: Keranjang & Pengaturan Kredit/Hutang */}
        <form
          onSubmit={handleSimpanDanCetak}
          className="xl:col-span-5 bg-white rounded-2xl p-4 sm:p-5 shadow-sm border border-slate-200/70 space-y-3.5"
        >
          <div className="flex items-center justify-between pb-3 border-b border-slate-100">
            <div className="flex items-center gap-2">
              <PackagePlus className="w-5 h-5 text-[#FF7A1A]" />
              <h3 className="text-sm sm:text-base font-bold text-[#04132B]">
                {L("Keranjang Pembelian", "Purchase Cart")}
              </h3>
            </div>
            <span className="px-2.5 py-0.5 rounded-full bg-slate-100 text-xs font-bold text-[#04132B]">
              {resolvedCart.length} {L("Item", "Items")}
            </span>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block text-[11px] font-bold text-[#04132B] mb-1">
                Supplier
              </label>
              <select
                value={activeSupplierId}
                onChange={(e) => setSupplierId(e.target.value)}
                className="w-full px-3 py-2 rounded-lg bg-white border border-slate-300 text-xs font-semibold text-[#04132B] focus:outline-none focus:border-[#FF7A1A]"
              >
                <option value="">
                  {L("-- Pilih Supplier --", "-- Select Supplier --")}
                </option>
                {suppliers.map((sup) => (
                  <option key={sup.supplier_id} value={sup.supplier_id}>
                    {sup.supplier_name} ({sup.supplier_code})
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-[11px] font-bold text-[#04132B] mb-1">
                {L("Tanggal (WIB)", "Date (WIB)")}
              </label>
              <input
                type="date"
                value={tanggal}
                onChange={(e) => setTanggal(e.target.value)}
                className="w-full px-3 py-2 rounded-lg bg-white border border-slate-300 text-xs font-semibold text-[#04132B] focus:outline-none focus:border-[#FF7A1A]"
              />
            </div>
          </div>

          {/* Daftar Item di Keranjang */}
          <div className="space-y-2.5 max-h-[240px] overflow-y-auto pr-1">
            {resolvedCart.length === 0 ? (
              <div className="rounded-xl border border-dashed border-slate-200 p-5 text-center text-xs text-slate-400">
                <ShoppingCart className="w-6 h-6 mx-auto mb-1.5 text-slate-300" />
                {L(
                  "Belum ada barang di keranjang. Scan barcode atau klik + Tambah.",
                  "Cart is empty. Scan barcode or click + Add.",
                )}
              </div>
            ) : (
              resolvedCart.map((item) => (
                <div
                  key={item.product_id}
                  className="rounded-xl border border-slate-200 bg-slate-50/70 p-2.5 space-y-2"
                >
                  <div className="flex items-start justify-between gap-2">
                    <div className="min-w-0">
                      <p className="text-xs font-bold text-[#04132B] truncate">
                        {item.nama}
                      </p>
                      <p className="text-[11px] text-slate-500">{item.sku}</p>
                    </div>
                    <button
                      type="button"
                      onClick={() => removeFromCart(item.product_id)}
                      className="p-1 rounded text-slate-400 hover:text-red-600 hover:bg-red-50 cursor-pointer"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>

                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="flex items-center gap-1">
                      <button
                        type="button"
                        onClick={() =>
                          updateCartQty(item.product_id, item.qty - 1)
                        }
                        className="w-6 h-6 rounded-md bg-white border border-slate-300 flex items-center justify-center hover:bg-slate-100 cursor-pointer"
                      >
                        <Minus className="w-3 h-3" />
                      </button>
                      <input
                        type="number"
                        min="1"
                        value={item.qty}
                        onChange={(e) =>
                          updateCartQty(item.product_id, e.target.value)
                        }
                        className="w-12 text-center py-0.5 rounded-md border border-slate-300 bg-white text-xs font-bold text-[#04132B]"
                      />
                      <button
                        type="button"
                        onClick={() =>
                          updateCartQty(item.product_id, item.qty + 1)
                        }
                        className="w-6 h-6 rounded-md bg-white border border-slate-300 flex items-center justify-center hover:bg-slate-100 cursor-pointer"
                      >
                        <Plus className="w-3 h-3" />
                      </button>
                    </div>

                    <div className="flex items-center gap-1.5">
                      <span className="text-[10px] text-slate-500">@Rp</span>
                      <input
                        type="number"
                        min="0"
                        value={item.unitPrice}
                        onChange={(e) =>
                          updateCartPrice(item.product_id, e.target.value)
                        }
                        className="w-24 text-right px-2 py-0.5 rounded-md border border-slate-300 bg-white text-xs font-semibold text-[#04132B]"
                      />
                    </div>
                  </div>

                  <div className="flex justify-between text-[11px] pt-1 border-t border-slate-200/70">
                    <span className="text-slate-500">Subtotal</span>
                    <span className="font-bold text-[#04132B]">
                      {formatRupiah(item.subtotal)}
                    </span>
                  </div>
                </div>
              ))
            )}
          </div>

          {/* Skema Pembayaran: Lunas vs Kredit/Tempo */}
          <div className="rounded-xl border border-slate-200 bg-slate-50/70 p-3 space-y-2.5">
            <label className="block text-[11px] font-bold text-[#04132B]">
              {L("Skema Pembayaran ke Supplier", "Supplier Payment Scheme")}
            </label>
            <div className="grid grid-cols-2 gap-2">
              <button
                type="button"
                onClick={() => setPaymentType("cash")}
                className={`py-1.5 rounded-lg text-xs font-bold border transition cursor-pointer ${
                  paymentType === "cash"
                    ? "bg-[#04132B] text-white border-[#04132B]"
                    : "bg-white text-slate-600 border-slate-300 hover:bg-slate-100"
                }`}
              >
                {L("Lunas (Langsung)", "Paid in Full")}
              </button>
              <button
                type="button"
                onClick={() => setPaymentType("credit")}
                className={`py-1.5 rounded-lg text-xs font-bold border transition cursor-pointer ${
                  paymentType === "credit"
                    ? "bg-[#FF7A1A] text-white border-[#FF7A1A]"
                    : "bg-white text-slate-600 border-slate-300 hover:bg-slate-100"
                }`}
              >
                {L("Kredit / Tempo (Hutang)", "Credit / Debt")}
              </button>
            </div>

            {isCredit && (
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 pt-1">
                <div>
                  <label className="block text-[11px] font-semibold text-slate-600 mb-1">
                    {L("DP Bulan ke-1 (Rp) *", "Month-1 DP (Rp) *")}
                  </label>
                  <input
                    type="number"
                    min="1"
                    required
                    value={dpAmount}
                    onChange={(e) => setDpAmount(e.target.value)}
                    className="w-full px-3 py-1.5 rounded-lg bg-white border border-slate-300 text-xs font-bold text-[#04132B] focus:outline-none focus:border-[#FF7A1A]"
                  />
                </div>
                <div>
                  <label className="block text-[11px] font-semibold text-slate-600 mb-1">
                    {L("Tenor (Bulan)", "Tenor (Months)")}
                  </label>
                  <select
                    value={tenorMonths}
                    onChange={(e) => setTenorMonths(Number(e.target.value))}
                    className="w-full px-3 py-1.5 rounded-lg bg-white border border-slate-300 text-xs font-bold text-[#04132B] focus:outline-none focus:border-[#FF7A1A]"
                  >
                    {[2, 3, 6, 12, 24].map((m) => (
                      <option key={m} value={m}>
                        {m} {L("Bulan", "Months")}
                      </option>
                    ))}
                  </select>
                </div>

                <div className="sm:col-span-2 rounded-lg bg-amber-50 border border-amber-200 px-3 py-2 text-[11px] text-amber-900 space-y-0.5">
                  <div className="flex justify-between font-bold">
                    <span>{L("Sisa Hutang ke Supplier:", "Remaining Debt:")}</span>
                    <span>{formatRupiah(sisaHutang)}</span>
                  </div>
                  <div className="flex justify-between text-amber-800">
                    <span>
                      {L("Estimasi Cicilan / Bulan:", "Est. Monthly Installment:")}
                    </span>
                    <span className="font-semibold">
                      {formatRupiah(cicilanPerBulan)} / {L("bln", "mo")}
                    </span>
                  </div>
                </div>
              </div>
            )}
          </div>

          <div>
            <label className="block text-[11px] font-bold text-[#04132B] mb-1">
              {L("Catatan", "Notes")}
            </label>
            <input
              type="text"
              value={catatan}
              onChange={(e) => setCatatan(e.target.value)}
              className="w-full px-3 py-2 rounded-lg bg-white border border-slate-300 text-xs text-[#04132B] focus:outline-none focus:border-[#FF7A1A]"
            />
          </div>

          <div className="rounded-xl bg-[#04132B] text-white p-3.5 space-y-1.5">
            <div className="flex justify-between text-xs text-slate-300">
              <span>{L("Total Kuantitas", "Total Quantity")}</span>
              <span className="font-bold text-white">
                +{totalQty} {L("Unit", "Units")}
              </span>
            </div>
            <div className="flex justify-between text-sm font-extrabold">
              <span>{L("Total Pembelian", "Total Purchase")}</span>
              <span className="text-[#FF7A1A]">{formatRupiah(totalCost)}</span>
            </div>
          </div>

          <button
            type="submit"
            disabled={saving || resolvedCart.length === 0}
            className="w-full bg-[#FF7A1A] hover:bg-[#e5680e] active:scale-[0.995] text-white font-bold text-xs sm:text-sm py-2.5 px-5 rounded-xl shadow-xs transition cursor-pointer disabled:opacity-50"
          >
            {saving
              ? L("Menyimpan...", "Saving...")
              : L("Simpan & Cetak Bukti PO", "Save & Print PO Receipt")}
          </button>
        </form>
      </div>

      {/* Modal Struk Bukti Pembelian + Barcode PO */}
      {activeBukti && (
        <div
          onClick={() => setActiveBukti(null)}
          className="!mt-0 fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/40"
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="printable-receipt bg-white rounded-2xl w-full max-w-sm p-5 shadow-xl border border-slate-200 max-h-[90vh] overflow-y-auto"
          >
            <div className="text-center pb-3 border-b border-dashed border-slate-300 relative">
              <button
                type="button"
                onClick={() => setActiveBukti(null)}
                className="no-print absolute right-0 top-0 p-1 rounded-lg text-slate-400 hover:text-slate-700 cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
              <p className="text-sm font-extrabold text-[#04132B] uppercase">
                MotoStock Spare Parts
              </p>
              <p className="text-[11px] text-slate-500">
                {L("BUKTI PEMBELIAN (PURCHASE ORDER)", "PURCHASE ORDER RECEIPT")}
              </p>
              <p className="text-xs font-bold text-[#FF7A1A] mt-0.5">
                {activeBukti.noReferensi}
              </p>
            </div>

            <div className="mt-3 space-y-1.5 text-xs">
              <div className="flex justify-between">
                <span className="text-slate-500">{L("Tanggal", "Date")}</span>
                <span className="font-semibold text-slate-800">
                  {activeBukti.tanggal}
                </span>
              </div>
              <div className="flex justify-between">
                <span className="text-slate-500">Supplier</span>
                <span className="font-semibold text-slate-800">
                  {activeBukti.supplier}
                </span>
              </div>
              <div className="flex justify-between">
                <span className="text-slate-500">{L("Status", "Status")}</span>
                <span className="font-bold text-[#04132B]">
                  {activeBukti.paymentType === "credit"
                    ? L(
                        `Kredit (${activeBukti.tenorNum} Bln)`,
                        `Credit (${activeBukti.tenorNum} Mos)`,
                      )
                    : L("Lunas", "Paid")}
                </span>
              </div>
              <div className="flex justify-between">
                <span className="text-slate-500">{L("Petugas", "Staff")}</span>
                <span className="font-semibold text-slate-800">
                  {activeBukti.petugas}
                </span>
              </div>
            </div>

            <div className="mt-3 pt-2.5 border-t border-dashed border-slate-300 space-y-2 text-xs">
              {activeBukti.items.map((item) => (
                <div key={item.product_id} className="flex justify-between gap-2">
                  <div>
                    <p className="font-bold text-[#04132B]">{item.nama}</p>
                    <p className="text-[11px] text-slate-500">
                      {item.qty} {item.satuan} x {formatRupiah(item.unitPrice)}
                    </p>
                  </div>
                  <span className="font-bold text-[#04132B] whitespace-nowrap">
                    {formatRupiah(item.subtotal)}
                  </span>
                </div>
              ))}
            </div>

            <div className="mt-3 pt-2.5 border-t border-dashed border-slate-300 space-y-1 text-xs">
              <div className="flex justify-between font-extrabold text-sm text-[#04132B]">
                <span>Total ({activeBukti.totalQty} Unit)</span>
                <span>{formatRupiah(activeBukti.totalCost)}</span>
              </div>
              {activeBukti.paymentType === "credit" && (
                <>
                  <div className="flex justify-between text-slate-600">
                    <span>DP</span>
                    <span>{formatRupiah(activeBukti.dpNum)}</span>
                  </div>
                  <div className="flex justify-between font-bold text-amber-700">
                    <span>{L("Sisa Hutang", "Remaining Debt")}</span>
                    <span>{formatRupiah(activeBukti.sisaHutang)}</span>
                  </div>
                  {activeBukti.dueDate && (
                    <div className="flex justify-between text-slate-500">
                      <span>{L("Jatuh Tempo", "Due Date")}</span>
                      <span>{activeBukti.dueDate}</span>
                    </div>
                  )}
                </>
              )}
            </div>

            <div className="mt-3 pt-2.5 border-t border-dashed border-slate-300 flex justify-center">
              <BarcodeSvg value={activeBukti.noReferensi} height={36} />
            </div>

            <div className="no-print mt-4 flex items-center justify-end gap-2">
              <button
                type="button"
                onClick={() => setActiveBukti(null)}
                className="px-4 py-2 rounded-xl border border-slate-200 text-slate-600 font-semibold text-xs hover:bg-slate-50 cursor-pointer"
              >
                {L("Tutup", "Close")}
              </button>
              <button
                type="button"
                onClick={() => window.print()}
                className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-[#FF7A1A] hover:bg-[#e5680e] text-white font-semibold text-xs cursor-pointer"
              >
                <Printer className="w-3.5 h-3.5" />
                <span>{L("Cetak Struk", "Print Receipt")}</span>
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}