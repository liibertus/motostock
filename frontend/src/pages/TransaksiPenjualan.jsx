import { useEffect, useMemo, useRef, useState } from "react";
import { Link } from "react-router-dom";
import {
  Search,
  Plus,
  Minus,
  Trash2,
  ShoppingCart,
  Printer,
  X,
  History,
  ShoppingBag,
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

export default function TransaksiPenjualan() {
  const { user } = useAuth();
  const { barangList, refreshInventory } = useInventory();
  const { settings } = useSettings();
  const scanInputRef = useRef(null);

  const isEnglish = settings?.system_language?.startsWith("English");
  const L = (id, en) => (isEnglish ? en : id);

  const [customers, setCustomers] = useState([]);
  const [customerId, setCustomerId] = useState("");
  const [custName, setCustName] = useState("");
  const [custPhone, setCustPhone] = useState("");
  const [custAddress, setCustAddress] = useState("");

  const [paymentType, setPaymentType] = useState("cash");
  const [paymentMethod, setPaymentMethod] = useState("cash");
  const [amountPaid, setAmountPaid] = useState("");
  const [dpAmount, setDpAmount] = useState(0);
  const [tenorMonths, setTenorMonths] = useState(6);
  const [tanggal, setTanggal] = useState(() => getTodayWib());
  const [catatan, setCatatan] = useState("Pengeluaran unit penjualan harian");

  const [searchQuery, setSearchQuery] = useState("");
  const [selectedType, setSelectedType] = useState("ALL");
  const [visibleCount, setVisibleCount] = useState(CATALOG_BATCH);
  const [cart, setCart] = useState([]);

  const [saving, setSaving] = useState(false);
  const [activeBukti, setActiveBukti] = useState(null);

  const reloadCustomers = async () => {
    try {
      const res = await api.get("/customers");
      setCustomers(res.data?.data || []);
    } catch {
      // ignore
    }
  };

  useEffect(() => {
    const loadCustomers = async () => {
      try {
        const res = await api.get("/customers");
        setCustomers(res.data?.data || []);
      } catch (error) {
        toast.error(
          error.response?.data?.message ||
            (settings?.system_language?.startsWith("English")
              ? "Failed to load customers."
              : "Gagal memuat data pelanggan."),
        );
      }
    };
    loadCustomers();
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
        item.sku.toLowerCase().includes(q);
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
        const prod = barangList.find((b) => b.product_id === c.product_id);
        if (!prod) return null;
        const unitPrice = Number(prod.hargaJual || 0);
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

  const addToCart = (item) => {
    const stok = item.stokLayak ?? 0;
    if (stok <= 0) {
      toast.error(
        L(
          `Stok ${item.nama} sedang kosong.`,
          `${item.nama} is currently out of stock.`,
        ),
      );
      return;
    }

    const existing = cart.find((c) => c.product_id === item.product_id);
    if (existing && existing.qty >= stok) {
      toast.error(
        L(
          `Maksimal stok layak ${item.nama} adalah ${stok} ${item.satuan}.`,
          `Maximum sellable stock for ${item.nama} is ${stok} ${item.satuan}.`,
        ),
      );
      return;
    }

    setCart((prev) => {
      if (existing) {
        return prev.map((c) =>
          c.product_id === item.product_id ? { ...c, qty: c.qty + 1 } : c,
        );
      }
      return [...prev, { product_id: item.product_id, qty: 1 }];
    });
  };

  const updateCartQty = (productId, nextQty, maxStock) => {
    const num = Math.max(1, Number(nextQty) || 1);
    const capped = Math.min(num, maxStock);
    if (num > maxStock) {
      toast.error(
        L(`Stok hanya tersisa ${maxStock}.`, `Only ${maxStock} left in stock.`),
      );
    }
    setCart((prev) =>
      prev.map((c) =>
        c.product_id === productId ? { ...c, qty: capped } : c,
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
      addToCart(exactSku);
      toast.success(`${exactSku.nama} (+1)`);
      setSearchQuery("");
      setVisibleCount(CATALOG_BATCH);
    } else {
      toast.error(L("Kode SKU tidak ditemukan.", "SKU code not found."));
    }
  };

  const handleSelectCustomer = (val) => {
    setCustomerId(val);
    if (!val) {
      setCustName("");
      setCustPhone("");
      setCustAddress("");
      return;
    }
    const found = customers.find((c) => String(c.customer_id) === String(val));
    if (found) {
      setCustName(found.customer_name || "");
      setCustPhone(found.phone_number || "");
      setCustAddress(found.address || "");
    }
  };

  const isCredit = paymentType === "credit";
  const totalQty = resolvedCart.reduce((s, item) => s + item.qty, 0);
  const totalAmount = resolvedCart.reduce((s, item) => s + item.subtotal, 0);
  const paidNum =
    amountPaid === "" ? totalAmount : Math.max(0, Number(amountPaid) || 0);
  const changeAmount = Math.max(0, paidNum - totalAmount);

  const dpNum = Math.max(0, Number(dpAmount) || 0);
  const tenorNum = Math.max(2, Number(tenorMonths) || 2);
  const sisaPiutang = isCredit ? Math.max(0, totalAmount - dpNum) : 0;
  const cicilanPerBulan = isCredit
    ? Math.ceil(sisaPiutang / Math.max(1, tenorNum - 1))
    : 0;

  const handleSimpanDanCetak = async (e) => {
    e.preventDefault();
    if (resolvedCart.length === 0) {
      toast.error(
        L(
          "Pilih minimal 1 barang ke keranjang penjualan.",
          "Add at least 1 item to the sales cart.",
        ),
      );
      return;
    }

    if (isCredit) {
      if (
        !custName.trim() ||
        custName.trim().toLowerCase() === "pelanggan umum" ||
        !custPhone.trim() ||
        !custAddress.trim()
      ) {
        toast.error(
          L(
            "Untuk transaksi kredit, Nama, No. HP, dan Alamat pelanggan wajib diisi lengkap.",
            "For credit sales, Customer Name, Phone, and Address are required.",
          ),
        );
        return;
      }
      if (dpNum <= 0) {
        toast.error(
          L(
            "Transaksi kredit wajib mengisi DP (terhitung bulan ke-1).",
            "Credit sale requires Down Payment (Month 1).",
          ),
        );
        return;
      }
      if (dpNum >= totalAmount) {
        toast.error(
          L(
            "DP kredit harus lebih kecil dari total tagihan. Gunakan Lunas jika bayar penuh.",
            "Credit DP must be less than total bill. Use Paid in Full otherwise.",
          ),
        );
        return;
      }
    } else if (paidNum < totalAmount) {
      toast.error(
        L(
          "Nominal bayar kurang dari total tagihan.",
          "Payment amount is less than total bill.",
        ),
      );
      return;
    }

    setSaving(true);
    try {
      const payload = {
        customer_id: customerId ? Number(customerId) : null,
        customer_info: isCredit
          ? {
              customer_name: custName.trim(),
              phone_number: custPhone.trim(),
              address: custAddress.trim(),
            }
          : undefined,
        payment_type: paymentType,
        payment_method: isCredit ? "cash" : paymentMethod,
        amount_paid: isCredit ? dpNum : paidNum,
        dp_amount: isCredit ? dpNum : 0,
        tenor_months: isCredit ? tenorNum : 0,
        notes: catatan.trim() || "Pengeluaran unit penjualan harian",
        items: resolvedCart.map((item) => ({
          product_id: item.product_id,
          quantity: item.qty,
        })),
      };

      const res = await api.post("/transactions", payload);
      const created = res.data?.data;
      await Promise.all([refreshInventory(), reloadCustomers()]);

      setActiveBukti({
        noReferensi: created?.invoice_number || "INV-BARU",
        tanggal: formatTanggalWib(created?.transaction_date || new Date(), true),
        pelanggan:
          created?.customers?.customer_name ||
          custName.trim() ||
          L("Pelanggan Umum", "Walk-in Customer"),
        paymentType,
        paymentMethod: isCredit
          ? L(`Kredit (${tenorNum} Bln)`, `Credit (${tenorNum} Mos)`)
          : paymentMethod.toUpperCase(),
        petugas: user?.full_name || user?.username || "-",
        items: resolvedCart.map((i) => ({ ...i })),
        totalQty,
        totalAmount,
        paidNum: isCredit ? dpNum : paidNum,
        changeAmount: isCredit ? 0 : changeAmount,
        sisaPiutang,
        dueDate: created?.due_date ? formatTanggalWib(created.due_date) : null,
      });

      setCart([]);
      setAmountPaid("");
      setDpAmount(0);
      toast.success(
        L(
          `Penjualan (${resolvedCart.length} item, -${totalQty} unit) tersimpan!`,
          `Sale (${resolvedCart.length} items, -${totalQty} units) saved!`,
        ),
      );
    } catch (error) {
      toast.error(
        error.response?.data?.message ||
          L(
            "Gagal mencatat transaksi penjualan.",
            "Failed to record sales transaction.",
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
              "Point-of-Sale Penjualan (Kasir)",
              "Sales Point-of-Sale (Cashier)",
            )}
          </h2>
          <p className="text-xs text-slate-500">
            {L(
              "Scan barcode SKU atau pilih produk. Pelanggan bayar Lunas data opsional; Kredit wajib data lengkap.",
              "Scan SKU barcode or pick items. Customer data optional for Cash; required for Credit.",
            )}
          </p>
        </div>

        <Link
          to="/transaksi/riwayat-penjualan"
          className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-white border border-slate-200 hover:border-[#FF7A1A] text-xs font-semibold text-[#04132B] shadow-2xs transition"
        >
          <History className="w-4 h-4 text-[#FF7A1A]" />
          <span>{L("Lihat Riwayat Penjualan", "View Sales History")}</span>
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
                const outOfStock = (item.stokLayak ?? 0) <= 0;
                return (
                  <div
                    key={item.product_id}
                    className={`rounded-xl border p-3 flex flex-col justify-between gap-2.5 transition ${
                      outOfStock
                        ? "border-slate-200 bg-slate-50 opacity-60"
                        : inCart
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
                        <strong
                          className={
                            outOfStock ? "text-red-600" : "text-[#04132B]"
                          }
                        >
                          {item.stokLayak} {item.satuan}
                        </strong>
                      </p>
                    </div>

                    <div className="pt-2 border-t border-slate-100 flex items-center justify-between gap-2">
                      <span className="text-xs font-extrabold text-[#04132B]">
                        {formatRupiah(item.hargaJual)}
                      </span>
                      <button
                        type="button"
                        disabled={outOfStock}
                        onClick={() => addToCart(item)}
                        className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-[#FF7A1A] hover:bg-[#e5680e] text-white text-[11px] font-bold cursor-pointer disabled:bg-slate-300 disabled:cursor-not-allowed transition"
                      >
                        <Plus className="w-3.5 h-3.5" />
                        <span>
                          {outOfStock
                            ? L("Habis", "Empty")
                            : inCart
                              ? `(${inCart.qty})`
                              : L("Tambah", "Add")}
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

        {/* Kanan: Keranjang & Skema Lunas/Kredit */}
        <form
          onSubmit={handleSimpanDanCetak}
          className="xl:col-span-5 bg-white rounded-2xl p-4 sm:p-5 shadow-sm border border-slate-200/70 space-y-3.5"
        >
          <div className="flex items-center justify-between pb-3 border-b border-slate-100">
            <div className="flex items-center gap-2">
              <ShoppingBag className="w-5 h-5 text-[#FF7A1A]" />
              <h3 className="text-sm sm:text-base font-bold text-[#04132B]">
                {L("Keranjang Penjualan", "Sales Cart")}
              </h3>
            </div>
            <span className="px-2.5 py-0.5 rounded-full bg-slate-100 text-xs font-bold text-[#04132B]">
              {resolvedCart.length} {L("Item", "Items")}
            </span>
          </div>

          <div className="space-y-2.5 max-h-[220px] overflow-y-auto pr-1">
            {resolvedCart.length === 0 ? (
              <div className="rounded-xl border border-dashed border-slate-200 p-5 text-center text-xs text-slate-400">
                <ShoppingCart className="w-6 h-6 mx-auto mb-1.5 text-slate-300" />
                {L(
                  "Keranjang kosong. Scan barcode atau klik + Tambah.",
                  "Cart is empty. Scan barcode or click + Add.",
                )}
              </div>
            ) : (
              resolvedCart.map((item) => (
                <div
                  key={item.product_id}
                  className="rounded-xl border border-slate-200 bg-slate-50/70 p-2.5 space-y-1.5"
                >
                  <div className="flex items-start justify-between gap-2">
                    <div className="min-w-0">
                      <p className="text-xs font-bold text-[#04132B] truncate">
                        {item.nama}
                      </p>
                      <p className="text-[11px] text-slate-500">
                        {item.sku} • {formatRupiah(item.unitPrice)} /{" "}
                        {item.satuan}
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={() => removeFromCart(item.product_id)}
                      className="p-1 rounded text-slate-400 hover:text-red-600 hover:bg-red-50 cursor-pointer"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>

                  <div className="flex items-center justify-between gap-2">
                    <div className="flex items-center gap-1">
                      <button
                        type="button"
                        onClick={() =>
                          updateCartQty(
                            item.product_id,
                            item.qty - 1,
                            item.stokSekarang,
                          )
                        }
                        className="w-6 h-6 rounded-md bg-white border border-slate-300 flex items-center justify-center hover:bg-slate-100 cursor-pointer"
                      >
                        <Minus className="w-3 h-3" />
                      </button>
                      <input
                        type="number"
                        min="1"
                        max={item.stokSekarang}
                        value={item.qty}
                        onChange={(e) =>
                          updateCartQty(
                            item.product_id,
                            e.target.value,
                            item.stokSekarang,
                          )
                        }
                        className="w-12 text-center py-0.5 rounded-md border border-slate-300 bg-white text-xs font-bold text-[#04132B]"
                      />
                      <button
                        type="button"
                        onClick={() =>
                          updateCartQty(
                            item.product_id,
                            item.qty + 1,
                            item.stokSekarang,
                          )
                        }
                        className="w-6 h-6 rounded-md bg-white border border-slate-300 flex items-center justify-center hover:bg-slate-100 cursor-pointer"
                      >
                        <Plus className="w-3 h-3" />
                      </button>
                    </div>

                    <span className="text-xs font-extrabold text-[#04132B]">
                      {formatRupiah(item.subtotal)}
                    </span>
                  </div>
                </div>
              ))
            )}
          </div>

          <div className="rounded-xl border border-slate-200 bg-slate-50/70 p-3 space-y-2.5">
            <label className="block text-[11px] font-bold text-[#04132B]">
              {L("Skema Pembayaran Pelanggan", "Customer Payment Scheme")}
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
                {L("Kredit / Tempo (Piutang)", "Credit / Receivable")}
              </button>
            </div>

            {!isCredit ? (
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 pt-1">
                <div>
                  <label className="block text-[11px] font-semibold text-slate-600 mb-1">
                    {L("Pelanggan (Opsional)", "Customer (Optional)")}
                  </label>
                  <select
                    value={customerId}
                    onChange={(e) => handleSelectCustomer(e.target.value)}
                    className="w-full px-2.5 py-1.5 rounded-lg bg-white border border-slate-300 text-xs font-semibold text-[#04132B]"
                  >
                    <option value="">
                      {L("Pelanggan Umum", "Walk-in Customer")}
                    </option>
                    {customers.map((cust) => (
                      <option key={cust.customer_id} value={cust.customer_id}>
                        {cust.customer_name}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block text-[11px] font-semibold text-slate-600 mb-1">
                    {L("Metode Bayar", "Payment Method")}
                  </label>
                  <select
                    value={paymentMethod}
                    onChange={(e) => setPaymentMethod(e.target.value)}
                    className="w-full px-2.5 py-1.5 rounded-lg bg-white border border-slate-300 text-xs font-semibold text-[#04132B]"
                  >
                    <option value="cash">{L("Tunai (Cash)", "Cash")}</option>
                    <option value="transfer">Transfer Bank</option>
                    <option value="qris">QRIS</option>
                  </select>
                </div>

                <div>
                  <label className="block text-[11px] font-semibold text-slate-600 mb-1">
                    {L("Tanggal (WIB)", "Date (WIB)")}
                  </label>
                  <input
                    type="date"
                    value={tanggal}
                    onChange={(e) => setTanggal(e.target.value)}
                    className="w-full px-2.5 py-1.5 rounded-lg bg-white border border-slate-300 text-xs font-semibold text-[#04132B]"
                  />
                </div>

                <div>
                  <label className="block text-[11px] font-semibold text-slate-600 mb-1">
                    {L("Uang Dibayar", "Amount Paid")}
                  </label>
                  <input
                    type="number"
                    min="0"
                    value={amountPaid}
                    onChange={(e) => setAmountPaid(e.target.value)}
                    placeholder={String(totalAmount)}
                    className="w-full px-2.5 py-1.5 rounded-lg bg-white border border-slate-300 text-xs font-bold text-[#04132B]"
                  />
                </div>
              </div>
            ) : (
              <div className="space-y-2.5 pt-1">
                <div>
                  <label className="block text-[11px] font-semibold text-slate-600 mb-1">
                    {L(
                      "Pilih Pelanggan Terdaftar / Isi Baru (Wajib Lengkap)",
                      "Select Existing or Enter New Customer (Required)",
                    )}
                  </label>
                  <select
                    value={customerId}
                    onChange={(e) => handleSelectCustomer(e.target.value)}
                    className="w-full px-2.5 py-1.5 rounded-lg bg-white border border-slate-300 text-xs font-semibold text-[#04132B]"
                  >
                    <option value="">
                      {L("+ Pelanggan Kredit Baru", "+ New Credit Customer")}
                    </option>
                    {customers
                      .filter(
                        (c) =>
                          c.customer_name?.toLowerCase() !== "pelanggan umum",
                      )
                      .map((cust) => (
                        <option key={cust.customer_id} value={cust.customer_id}>
                          {cust.customer_name} ({cust.phone_number || "-"})
                        </option>
                      ))}
                  </select>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                  <input
                    type="text"
                    required
                    value={custName}
                    onChange={(e) => setCustName(e.target.value)}
                    placeholder={L("Nama Pelanggan *", "Customer Name *")}
                    className="w-full px-2.5 py-1.5 rounded-lg bg-white border border-slate-300 text-xs font-semibold text-[#04132B]"
                  />
                  <input
                    type="text"
                    required
                    value={custPhone}
                    onChange={(e) => setCustPhone(e.target.value)}
                    placeholder={L("No. HP / WA *", "Phone / WA *")}
                    className="w-full px-2.5 py-1.5 rounded-lg bg-white border border-slate-300 text-xs font-semibold text-[#04132B]"
                  />
                  <input
                    type="text"
                    required
                    value={custAddress}
                    onChange={(e) => setCustAddress(e.target.value)}
                    placeholder={L("Alamat Lengkap *", "Full Address *")}
                    className="sm:col-span-2 w-full px-2.5 py-1.5 rounded-lg bg-white border border-slate-300 text-xs text-[#04132B]"
                  />
                </div>

                <div className="grid grid-cols-2 gap-2">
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
                      className="w-full px-2.5 py-1.5 rounded-lg bg-white border border-slate-300 text-xs font-bold text-[#04132B]"
                    />
                  </div>
                  <div>
                    <label className="block text-[11px] font-semibold text-slate-600 mb-1">
                      {L("Tenor (Bulan)", "Tenor (Months)")}
                    </label>
                    <select
                      value={tenorMonths}
                      onChange={(e) => setTenorMonths(Number(e.target.value))}
                      className="w-full px-2.5 py-1.5 rounded-lg bg-white border border-slate-300 text-xs font-bold text-[#04132B]"
                    >
                      {[2, 3, 6, 12].map((m) => (
                        <option key={m} value={m}>
                          {m} {L("Bulan", "Months")}
                        </option>
                      ))}
                    </select>
                  </div>
                </div>

                <div className="rounded-lg bg-amber-50 border border-amber-200 px-3 py-2 text-[11px] text-amber-900 space-y-0.5">
                  <div className="flex justify-between font-bold">
                    <span>{L("Sisa Piutang Pelanggan:", "Remaining Receivable:")}</span>
                    <span>{formatRupiah(sisaPiutang)}</span>
                  </div>
                  <div className="flex justify-between text-amber-800">
                    <span>{L("Cicilan / Bulan:", "Monthly Installment:")}</span>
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
              <span>{L("Total Unit", "Total Units")}</span>
              <span className="font-bold text-white">
                {totalQty} {L("Unit", "Units")}
              </span>
            </div>
            <div className="flex justify-between text-sm font-extrabold">
              <span>{L("Total Tagihan", "Total Bill")}</span>
              <span className="text-[#FF7A1A]">
                {formatRupiah(totalAmount)}
              </span>
            </div>
            {!isCredit && amountPaid !== "" && (
              <div className="flex justify-between text-xs text-emerald-300 pt-1 border-t border-white/10">
                <span>{L("Kembalian", "Change")}</span>
                <span className="font-bold">{formatRupiah(changeAmount)}</span>
              </div>
            )}
          </div>

          <button
            type="submit"
            disabled={saving || resolvedCart.length === 0}
            className="w-full bg-[#FF7A1A] hover:bg-[#e5680e] active:scale-[0.995] text-white font-bold text-xs sm:text-sm py-2.5 px-5 rounded-xl shadow-xs transition cursor-pointer disabled:opacity-50"
          >
            {saving
              ? L("Menyimpan...", "Saving...")
              : L("Simpan & Cetak Nota", "Save & Print Receipt")}
          </button>
        </form>
      </div>

      {/* Modal Struk Nota Penjualan + Kebijakan Retur + Barcode */}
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
                {L("NOTA PENJUALAN RESMI", "OFFICIAL SALES RECEIPT")}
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
                <span className="text-slate-500">
                  {L("Pelanggan", "Customer")}
                </span>
                <span className="font-semibold text-slate-800">
                  {activeBukti.pelanggan}
                </span>
              </div>
              <div className="flex justify-between">
                <span className="text-slate-500">
                  {L("Pembayaran", "Payment")}
                </span>
                <span className="font-bold text-[#04132B]">
                  {activeBukti.paymentMethod}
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
                <span>{formatRupiah(activeBukti.totalAmount)}</span>
              </div>
              <div className="flex justify-between text-slate-600">
                <span>
                  {activeBukti.paymentType === "credit"
                    ? "DP"
                    : L("Dibayar", "Paid")}
                </span>
                <span>{formatRupiah(activeBukti.paidNum)}</span>
              </div>
              {activeBukti.paymentType === "credit" ? (
                <>
                  <div className="flex justify-between font-bold text-amber-700">
                    <span>{L("Sisa Piutang", "Remaining Receivable")}</span>
                    <span>{formatRupiah(activeBukti.sisaPiutang)}</span>
                  </div>
                  {activeBukti.dueDate && (
                    <div className="flex justify-between text-slate-500">
                      <span>{L("Jatuh Tempo", "Due Date")}</span>
                      <span>{activeBukti.dueDate}</span>
                    </div>
                  )}
                </>
              ) : (
                <div className="flex justify-between text-slate-600">
                  <span>{L("Kembalian", "Change")}</span>
                  <span>{formatRupiah(activeBukti.changeAmount)}</span>
                </div>
              )}
            </div>

            <div className="mt-3 rounded-lg bg-slate-100 border border-slate-200 px-3 py-2 text-center text-[10px] font-bold text-[#04132B]">
              {L(
                "PERHATIAN: Barang yang sudah dibeli TIDAK dapat dikembalikan (kecuali garansi cacat pabrik saat serah terima).",
                "NOTICE: Purchased items CANNOT be returned (except factory defect warranty at handover).",
              )}
            </div>

            <div className="mt-3 flex justify-center">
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