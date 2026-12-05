import { useEffect, useMemo, useState } from "react";
import { Link } from "react-router-dom";
import {
  CheckCircle2,
  AlertTriangle,
  RefreshCw,
  Banknote,
  History,
  Printer,
  X,
  Search,
  ScanBarcode,
  Receipt,
} from "lucide-react";
import { toast } from "sonner";
import api from "../api/axios";
import { useAuth } from "../context/AuthContext";
import { useInventory } from "../context/useInventory";
import { useSettings } from "../context/useSettings";
import { formatTanggalWib, getTodayWib } from "../utils/dateWib";

const formatRupiah = (val) =>
  `Rp ${Math.round(Number(val || 0)).toLocaleString("id-ID")}`;

export default function ReturnBarang() {
  const { user } = useAuth();
  const { refreshInventory } = useInventory();
  const { settings } = useSettings();

  const isEnglish = settings?.system_language?.startsWith("English");
  const L = (id, en) => (isEnglish ? en : id);
  const isCashier = user?.role === "cashier";

  const [returnSource, setReturnSource] = useState("sale"); // "sale" | "purchase"
  const [resolutionType, setResolutionType] = useState("refund"); // "refund" | "replace"
  const [transactions, setTransactions] = useState([]);
  const [purchases, setPurchases] = useState([]);

  const [scanInput, setScanInput] = useState("");
  const [selectedTrxId, setSelectedTrxId] = useState("");
  const [selectedPurchaseId, setSelectedPurchaseId] = useState("");
  const [showNotaModal, setShowNotaModal] = useState(false);
  const [notaSearch, setNotaSearch] = useState("");

  // Map product_id -> { checked, qty, condition }
  const [itemSelections, setItemSelections] = useState({});

  const [tanggal, setTanggal] = useState(() => getTodayWib());
  const [catatan, setCatatan] = useState("Pengembalian suku cadang");
  const [saving, setSaving] = useState(false);
  const [activeBukti, setActiveBukti] = useState(null);

  useEffect(() => {
    const loadSources = async () => {
      try {
        const [trxRes, purRes] = await Promise.all([
          api.get("/transactions"),
          isCashier
            ? Promise.resolve({ data: { data: [] } })
            : api.get("/purchases"),
        ]);
        const trxList = trxRes.data?.data || [];
        const purList = purRes.data?.data || [];
        setTransactions(trxList);
        setPurchases(purList);
        if (trxList.length > 0) setSelectedTrxId(String(trxList[0].transaction_id));
        if (purList.length > 0) setSelectedPurchaseId(String(purList[0].purchase_id));
      } catch (error) {
        toast.error(
          error.response?.data?.message ||
            (settings?.system_language?.startsWith("English")
              ? "Failed to load reference transactions."
              : "Gagal memuat data transaksi referensi."),
        );
      }
    };
    loadSources();
  }, [settings?.system_language, isCashier]);

  const activeNota = useMemo(() => {
    if (returnSource === "sale") {
      const found = transactions.find(
        (t) => String(t.transaction_id) === String(selectedTrxId),
      );
      if (!found) return null;
      return {
        id: found.transaction_id,
        refNo: found.invoice_number,
        tanggal: formatTanggalWib(found.transaction_date, true),
        pihakTerkait:
          found.customers?.customer_name ||
          (isEnglish ? "Walk-in Customer" : "Pelanggan Umum"),
        items: (found.transaction_details || []).map((d) => ({
          product_id: d.product_id,
          sku: d.products?.sku_code || "-",
          nama: d.products?.product_name || "-",
          satuan: d.products?.unit || "Unit",
          maxQty: Number(d.quantity || 1),
          unitPrice: Number(d.unit_price_at_sale || 0),
        })),
      };
    }

    const found = purchases.find(
      (p) => String(p.purchase_id) === String(selectedPurchaseId),
    );
    if (!found) return null;
    return {
      id: found.purchase_id,
      refNo: found.po_number,
      tanggal: formatTanggalWib(found.purchase_date, true),
      pihakTerkait: found.suppliers?.supplier_name || "-",
      items: (found.purchase_details || []).map((d) => ({
        product_id: d.product_id,
        sku: d.products?.sku_code || "-",
        nama: d.products?.product_name || "-",
        satuan: d.products?.unit || "Unit",
        maxQty: Number(d.quantity_in || 1),
        unitPrice: Number(d.unit_purchase_price || 0),
      })),
    };
  }, [returnSource, transactions, purchases, selectedTrxId, selectedPurchaseId, isEnglish]);

  const selectNotaByRecord = (recordId) => {
    if (returnSource === "sale") {
      setSelectedTrxId(String(recordId));
    } else {
      setSelectedPurchaseId(String(recordId));
    }
    setItemSelections({});
    setShowNotaModal(false);
  };

  const handleScanNota = (e) => {
    if (e.key !== "Enter") return;
    e.preventDefault();
    const q = scanInput.trim().toLowerCase();
    if (!q) return;

    if (returnSource === "sale") {
      const match = transactions.find(
        (t) => t.invoice_number.toLowerCase() === q || t.invoice_number.toLowerCase().includes(q),
      );
      if (match) {
        selectNotaByRecord(match.transaction_id);
        toast.success(`${L("Nota ditemukan:", "Receipt found:")} ${match.invoice_number}`);
        setScanInput("");
      } else {
        toast.error(L("Nomor Invoice tidak ditemukan.", "Invoice number not found."));
      }
    } else {
      const match = purchases.find(
        (p) => p.po_number.toLowerCase() === q || p.po_number.toLowerCase().includes(q),
      );
      if (match) {
        selectNotaByRecord(match.purchase_id);
        toast.success(`${L("Nota PO ditemukan:", "PO found:")} ${match.po_number}`);
        setScanInput("");
      } else {
        toast.error(L("Nomor PO tidak ditemukan.", "PO number not found."));
      }
    }
  };

  const toggleItem = (item) => {
    setItemSelections((prev) => {
      const curr = prev[item.product_id];
      if (curr?.checked) {
        return { ...prev, [item.product_id]: { ...curr, checked: false } };
      }
      return {
        ...prev,
        [item.product_id]: {
          checked: true,
          qty: curr?.qty || 1,
          condition: curr?.condition || "good",
        },
      };
    });
  };

  const updateItemField = (productId, field, value, maxQty) => {
    setItemSelections((prev) => {
      const curr = prev[productId] || { checked: true, qty: 1, condition: "good" };
      let nextVal = value;
      if (field === "qty") {
        const num = Math.max(1, Number(value) || 1);
        nextVal = Math.min(num, maxQty);
      }
      return {
        ...prev,
        [productId]: { ...curr, checked: true, [field]: nextVal },
      };
    });
  };

  const selectedItems = useMemo(() => {
    if (!activeNota) return [];
    return activeNota.items
      .filter((item) => itemSelections[item.product_id]?.checked)
      .map((item) => {
        const sel = itemSelections[item.product_id];
        const qty = Math.min(item.maxQty, Math.max(1, Number(sel.qty) || 1));
        return {
          ...item,
          qty,
          condition: sel.condition || "good",
          subtotal: qty * item.unitPrice,
        };
      });
  }, [activeNota, itemSelections]);

  const totalQtyRetur = selectedItems.reduce((s, i) => s + i.qty, 0);
  const estimasiNilai = selectedItems.reduce((s, i) => s + i.subtotal, 0);

  const modalNotaList = useMemo(() => {
    const q = notaSearch.trim().toLowerCase();
    if (returnSource === "sale") {
      return transactions
        .filter(
          (t) =>
            !q ||
            t.invoice_number.toLowerCase().includes(q) ||
            (t.customers?.customer_name || "").toLowerCase().includes(q),
        )
        .map((t) => ({
          id: t.transaction_id,
          refNo: t.invoice_number,
          party:
            t.customers?.customer_name ||
            (isEnglish ? "Walk-in Customer" : "Pelanggan Umum"),
          date: formatTanggalWib(t.transaction_date, true),
          itemCount: (t.transaction_details || []).length,
          total: Number(t.total_amount || 0),
        }));
    }
    return purchases
      .filter(
        (p) =>
          !q ||
          p.po_number.toLowerCase().includes(q) ||
          (p.suppliers?.supplier_name || "").toLowerCase().includes(q),
      )
      .map((p) => ({
        id: p.purchase_id,
        refNo: p.po_number,
        party: p.suppliers?.supplier_name || "-",
        date: formatTanggalWib(p.purchase_date, true),
        itemCount: (p.purchase_details || []).length,
        total: Number(p.total_cost || 0),
      }));
  }, [returnSource, transactions, purchases, notaSearch, isEnglish]);

  const handleProsesReturn = async (e) => {
    e.preventDefault();
    if (!activeNota) {
      toast.error(L("Pilih nota transaksi terlebih dahulu.", "Select a receipt first."));
      return;
    }
    if (selectedItems.length === 0) {
      toast.error(
        L(
          "Centang minimal 1 barang dari daftar nota untuk diretur.",
          "Check at least 1 item from the receipt list to return.",
        ),
      );
      return;
    }

    setSaving(true);
    try {
      const res = await api.post("/returns", {
        return_source: returnSource,
        resolution_type: resolutionType,
        transaction_id: returnSource === "sale" ? Number(activeNota.id) : null,
        purchase_id: returnSource === "purchase" ? Number(activeNota.id) : null,
        return_reason: catatan.trim() || "Pengembalian suku cadang",
        items: selectedItems.map((i) => ({
          product_id: i.product_id,
          quantity_returned: i.qty,
          item_condition: i.condition,
        })),
      });

      const created = res.data?.data;
      await refreshInventory();

      setActiveBukti({
        noReturn: created?.return_number || "RTN-BARU",
        refNo: activeNota.refNo,
        returnSource,
        resolutionType,
        pihakTerkait: activeNota.pihakTerkait,
        tanggal: formatTanggalWib(created?.return_date || new Date(), true),
        items: selectedItems,
        totalQty: totalQtyRetur,
        estimasiNilai,
        alasan: catatan.trim() || "-",
        petugas: user?.full_name || user?.username || "-",
      });

      setItemSelections({});
      toast.success(
        L("Return barang berhasil diproses!", "Item return processed successfully!"),
      );
    } catch (error) {
      toast.error(
        error.response?.data?.message ||
          L("Gagal memproses return barang.", "Failed to process item return."),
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
            {L("Form Return Barang (Berbasis Nota)", "Item Return Form (Receipt-Based)")}
          </h2>
          <p className="text-xs text-slate-500">
            {L(
              "Scan barcode nota atau klik Cari Nota untuk memilih produk yang pernah dibeli/dijual.",
              "Scan receipt barcode or click Find Receipt to pick items from that transaction.",
            )}
          </p>
        </div>

        <Link
          to="/return-barang/riwayat"
          className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-white border border-slate-200 hover:border-[#FF7A1A] text-xs font-semibold text-[#04132B] shadow-2xs transition"
        >
          <History className="w-4 h-4 text-[#FF7A1A]" />
          <span>{L("Lihat Riwayat Return", "View Return History")}</span>
        </Link>
      </div>

      <div className="grid grid-cols-1 xl:grid-cols-12 gap-4 items-start">
        {/* Kiri: Form Return Berbasis Nota */}
        <form
          onSubmit={handleProsesReturn}
          className="xl:col-span-8 bg-white rounded-2xl p-5 shadow-sm border border-slate-200/70 space-y-4"
        >
          {/* Jenis Retur */}
          <div>
            <label className="block text-xs font-bold text-[#04132B] mb-1.5">
              {L("Jenis Transaksi Return", "Return Source Type")}
            </label>
            <div className={`grid gap-2.5 ${isCashier ? "grid-cols-1" : "grid-cols-2"}`}>
              <button
                type="button"
                onClick={() => {
                  setReturnSource("sale");
                  setItemSelections({});
                }}
                className={`py-2 px-3 rounded-xl text-xs font-bold border transition cursor-pointer ${
                  returnSource === "sale"
                    ? "bg-[#04132B] text-white border-[#04132B]"
                    : "bg-slate-50 text-slate-700 border-slate-200 hover:bg-slate-100"
                }`}
              >
                {L("Retur Penjualan (Dari Pelanggan)", "Sales Return (From Customer)")}
              </button>
              {!isCashier && (
                <button
                  type="button"
                  onClick={() => {
                    setReturnSource("purchase");
                    setItemSelections({});
                  }}
                  className={`py-2 px-3 rounded-xl text-xs font-bold border transition cursor-pointer ${
                    returnSource === "purchase"
                      ? "bg-[#FF7A1A] text-white border-[#FF7A1A]"
                      : "bg-slate-50 text-slate-700 border-slate-200 hover:bg-slate-100"
                  }`}
                >
                  {L("Retur Pembelian (Ke Supplier)", "Purchase Return (To Supplier)")}
                </button>
              )}
            </div>
          </div>

          {/* Scan Barcode Nota + Tombol Cari Nota */}
          <div className="grid grid-cols-1 sm:grid-cols-12 gap-2.5 items-end">
            <div className="sm:col-span-8">
              <label className="block text-xs font-bold text-[#04132B] mb-1.5">
                {L(
                  "Scan Barcode Nota / Ketik No. Transaksi lalu Enter",
                  "Scan Receipt Barcode / Type Trx No. & Press Enter",
                )}
              </label>
              <div className="relative">
                <ScanBarcode className="w-4 h-4 text-[#FF7A1A] absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                <input
                  type="text"
                  value={scanInput}
                  onChange={(e) => setScanInput(e.target.value)}
                  onKeyDown={handleScanNota}
                  placeholder={
                    returnSource === "sale"
                      ? "Scan / ketik INV-2026... lalu Enter"
                      : "Scan / ketik PO-2026... lalu Enter"
                  }
                  className="w-full pl-9 pr-4 py-2 rounded-xl bg-slate-50 border border-slate-300 text-xs sm:text-sm font-semibold text-[#04132B] focus:outline-none focus:border-[#FF7A1A]"
                />
              </div>
            </div>

            <div className="sm:col-span-4">
              <button
                type="button"
                onClick={() => {
                  setNotaSearch("");
                  setShowNotaModal(true);
                }}
                className="w-full inline-flex items-center justify-center gap-2 py-2 px-4 rounded-xl bg-[#04132B] hover:bg-[#0b234d] text-white text-xs sm:text-sm font-semibold cursor-pointer transition"
              >
                <Search className="w-4 h-4 text-[#FF7A1A]" />
                <span>{L("Cari Nota", "Find Receipt")}</span>
              </button>
            </div>
          </div>

          {/* Info Nota Aktif */}
          {activeNota && (
            <div className="rounded-xl border border-slate-200 bg-slate-50/80 p-3.5 space-y-3">
              <div className="flex flex-wrap items-center justify-between gap-2 pb-2.5 border-b border-slate-200">
                <div className="flex items-center gap-2">
                  <Receipt className="w-4 h-4 text-[#FF7A1A]" />
                  <div>
                    <p className="text-xs font-extrabold text-[#04132B]">
                      {activeNota.refNo} — {activeNota.pihakTerkait}
                    </p>
                    <p className="text-[11px] text-slate-500">
                      {activeNota.tanggal} • {activeNota.items.length}{" "}
                      {L("item pada nota ini", "items on this receipt")}
                    </p>
                  </div>
                </div>
              </div>

              {/* Daftar Barang pada Nota Ini (Checklist) */}
              <div className="space-y-2">
                <p className="text-[11px] font-bold uppercase tracking-wider text-slate-500">
                  {L(
                    "Pilih Barang yang Akan Diretur dari Nota Ini:",
                    "Select Items to Return from This Receipt:",
                  )}
                </p>

                {activeNota.items.length === 0 ? (
                  <p className="text-xs text-slate-400 py-3 text-center">
                    {L("Nota ini tidak memiliki rincian barang.", "No item details on this receipt.")}
                  </p>
                ) : (
                  activeNota.items.map((item) => {
                    const sel = itemSelections[item.product_id] || {};
                    const isChecked = Boolean(sel.checked);
                    return (
                      <div
                        key={item.product_id}
                        className={`rounded-xl border p-3 transition ${
                          isChecked
                            ? "border-[#FF7A1A] bg-white shadow-2xs"
                            : "border-slate-200 bg-white/70 hover:bg-white"
                        }`}
                      >
                        <div className="flex flex-wrap items-center justify-between gap-2">
                          <label className="flex items-center gap-2.5 cursor-pointer">
                            <input
                              type="checkbox"
                              checked={isChecked}
                              onChange={() => toggleItem(item)}
                              className="w-4 h-4 accent-[#FF7A1A] cursor-pointer"
                            />
                            <div>
                              <p className="text-xs font-bold text-[#04132B]">
                                {item.nama}
                              </p>
                              <p className="text-[11px] text-slate-500">
                                {item.sku} • {L("Qty Nota:", "Receipt Qty:")}{" "}
                                <strong>
                                  {item.maxQty} {item.satuan}
                                </strong>{" "}
                                • {formatRupiah(item.unitPrice)}
                              </p>
                            </div>
                          </label>

                          {isChecked && (
                            <div className="flex flex-wrap items-center gap-2">
                              <div className="flex items-center gap-1">
                                <span className="text-[11px] text-slate-500">Qty:</span>
                                <input
                                  type="number"
                                  min="1"
                                  max={item.maxQty}
                                  value={sel.qty || 1}
                                  onChange={(e) =>
                                    updateItemField(
                                      item.product_id,
                                      "qty",
                                      e.target.value,
                                      item.maxQty,
                                    )
                                  }
                                  className="w-14 px-2 py-1 rounded-lg border border-slate-300 text-xs font-bold text-center text-[#04132B]"
                                />
                              </div>

                              <select
                                value={sel.condition || "good"}
                                onChange={(e) =>
                                  updateItemField(
                                    item.product_id,
                                    "condition",
                                    e.target.value,
                                    item.maxQty,
                                  )
                                }
                                className="px-2.5 py-1 rounded-lg border border-slate-300 bg-white text-xs font-semibold text-[#04132B]"
                              >
                                <option value="good">{L("Layak Jual", "Sellable")}</option>
                                <option value="damaged">{L("Rusak", "Damaged")}</option>
                                <option value="defective">{L("Cacat Pabrik", "Defective")}</option>
                              </select>
                            </div>
                          )}
                        </div>
                      </div>
                    );
                  })
                )}
              </div>
            </div>
          )}

          {/* Resolusi Retur */}
          <div>
            <label className="block text-xs font-bold text-[#04132B] mb-1.5">
              {L("Analisis & Resolusi Penyelesaian Retur", "Return Resolution")}
            </label>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <label
                className={`flex items-start gap-2.5 p-3 rounded-xl border cursor-pointer transition ${
                  resolutionType === "refund"
                    ? "border-[#FF7A1A] bg-orange-50/50"
                    : "border-slate-200 hover:bg-slate-50"
                }`}
              >
                <input
                  type="radio"
                  name="resType"
                  checked={resolutionType === "refund"}
                  onChange={() => setResolutionType("refund")}
                  className="mt-0.5 accent-[#FF7A1A]"
                />
                <div>
                  <p className="text-xs font-bold text-[#04132B] flex items-center gap-1.5">
                    <Banknote className="w-3.5 h-3.5 text-[#FF7A1A]" />
                    <span>{L("Pengembalian Dana (Refund)", "Cash Refund")}</span>
                  </p>
                  <p className="text-[11px] text-slate-500 mt-0.5">
                    {L(
                      `Nilai pengembalian: ${formatRupiah(estimasiNilai)}`,
                      `Refund value: ${formatRupiah(estimasiNilai)}`,
                    )}
                  </p>
                </div>
              </label>

              <label
                className={`flex items-start gap-2.5 p-3 rounded-xl border cursor-pointer transition ${
                  resolutionType === "replace"
                    ? "border-[#04132B] bg-slate-50"
                    : "border-slate-200 hover:bg-slate-50"
                }`}
              >
                <input
                  type="radio"
                  name="resType"
                  checked={resolutionType === "replace"}
                  onChange={() => setResolutionType("replace")}
                  className="mt-0.5 accent-[#04132B]"
                />
                <div>
                  <p className="text-xs font-bold text-[#04132B] flex items-center gap-1.5">
                    <RefreshCw className="w-3.5 h-3.5 text-[#04132B]" />
                    <span>{L("Ganti Barang Baru (Sesuai Harga)", "Replace with New Item")}</span>
                  </p>
                  <p className="text-[11px] text-slate-500 mt-0.5">
                    {L(
                      `Tukar unit baru senilai ${formatRupiah(estimasiNilai)}`,
                      `Exchange new unit worth ${formatRupiah(estimasiNilai)}`,
                    )}
                  </p>
                </div>
              </label>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-bold text-[#04132B] mb-1">
                {L("Alasan / Catatan Return", "Return Reason / Notes")}
              </label>
              <input
                type="text"
                required
                value={catatan}
                onChange={(e) => setCatatan(e.target.value)}
                className="w-full px-3.5 py-2 rounded-lg bg-white border border-slate-300 text-xs sm:text-sm text-[#04132B] focus:outline-none focus:border-[#FF7A1A]"
              />
            </div>

            <div>
              <label className="block text-xs font-bold text-[#04132B] mb-1">
                {L("Tanggal Return (WIB)", "Return Date (WIB)")}
              </label>
              <input
                type="date"
                value={tanggal}
                onChange={(e) => setTanggal(e.target.value)}
                className="w-full px-3.5 py-2 rounded-lg bg-white border border-slate-300 text-xs sm:text-sm font-semibold text-[#04132B] focus:outline-none focus:border-[#FF7A1A]"
              />
            </div>
          </div>

          <div className="pt-1 flex justify-end">
            <button
              type="submit"
              disabled={saving || selectedItems.length === 0}
              className="w-full sm:w-auto px-8 py-2.5 rounded-xl bg-[#FF7A1A] hover:bg-[#e5680e] text-white font-bold text-xs sm:text-sm shadow-xs transition cursor-pointer disabled:opacity-50"
            >
              {saving
                ? L("Memproses...", "Processing...")
                : L(
                    `Proses Return (${selectedItems.length} Item)`,
                    `Process Return (${selectedItems.length} Items)`,
                  )}
            </button>
          </div>
        </form>

        {/* Kanan: Ringkasan Analisis */}
        <div className="xl:col-span-4 bg-white rounded-2xl p-5 shadow-sm border border-slate-200/70 space-y-3.5">
          <h3 className="text-sm sm:text-base font-bold text-[#04132B]">
            {L("Ringkasan Analisis Return", "Return Impact Analysis")}
          </h3>

          <div className="rounded-xl border border-emerald-200 bg-emerald-50/70 p-3.5 space-y-1">
            <div className="flex items-center gap-2 text-xs font-bold text-emerald-800">
              <CheckCircle2 className="w-4 h-4" />
              <span>{L("Kondisi: Layak Jual", "Condition: Sellable")}</span>
            </div>
            <p className="text-[11px] text-emerald-700 leading-relaxed">
              {returnSource === "sale"
                ? L(
                    "Jika Refund: stok siap jual bertambah. Jika Ganti Baru: stok net tetap aman.",
                    "If Refund: sellable stock increases. If Replace: net stock unchanged.",
                  )
                : L(
                    "Barang layak dikembalikan ke supplier untuk refund atau tukar barang.",
                    "Sellable item returned to supplier for refund or replacement.",
                  )}
            </p>
          </div>

          <div className="rounded-xl border border-rose-200 bg-rose-50/70 p-3.5 space-y-1">
            <div className="flex items-center gap-2 text-xs font-bold text-rose-800">
              <AlertTriangle className="w-4 h-4" />
              <span>{L("Kondisi: Rusak / Cacat", "Condition: Damaged / Defective")}</span>
            </div>
            <p className="text-[11px] text-rose-700 leading-relaxed">
              {L(
                "Barang rusak dipisahkan ke Stok Karantina tanpa merusak prediksi forecasting.",
                "Damaged items are isolated in Quarantine Stock without skewing forecasting.",
              )}
            </p>
          </div>

          <div className="rounded-xl bg-[#04132B] text-white p-4 space-y-1.5 text-xs">
            <div className="flex justify-between text-slate-300">
              <span>{L("Total Item Dipilih", "Selected Items")}</span>
              <span className="font-bold text-white">
                {selectedItems.length} ({totalQtyRetur} Unit)
              </span>
            </div>
            <div className="flex justify-between text-slate-300">
              <span>{L("Total Nilai Retur", "Total Return Value")}</span>
              <span className="font-bold text-[#FF7A1A]">{formatRupiah(estimasiNilai)}</span>
            </div>
            <div className="flex justify-between text-slate-300">
              <span>{L("Resolusi", "Resolution")}</span>
              <span className="font-bold text-white">
                {resolutionType === "replace"
                  ? L("Ganti Barang Baru", "Item Replacement")
                  : L("Pengembalian Dana", "Cash Refund")}
              </span>
            </div>
          </div>
        </div>
      </div>

      {/* Pop-up Daftar Nota Transaksi */}
      {showNotaModal && (
        <div
          onClick={() => setShowNotaModal(false)}
          className="!mt-0 fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/40"
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="bg-white rounded-2xl w-full max-w-2xl p-5 shadow-xl border border-slate-200 max-h-[85vh] flex flex-col"
          >
            <div className="flex items-center justify-between pb-3 border-b border-slate-100">
              <div>
                <h3 className="text-base font-bold text-[#04132B]">
                  {returnSource === "sale"
                    ? L("Pilih Nota Penjualan (Invoice)", "Select Sales Receipt (Invoice)")
                    : L("Pilih Nota Pembelian (PO Supplier)", "Select Purchase Order (PO)")}
                </h3>
                <p className="text-xs text-slate-500">
                  {L(
                    "Klik salah satu nota untuk menampilkan daftar barangnya.",
                    "Click any receipt to load its purchased/sold items.",
                  )}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setShowNotaModal(false)}
                className="p-1.5 rounded-lg text-slate-400 hover:text-slate-700 hover:bg-slate-100 cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="relative my-3">
              <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
              <input
                type="text"
                value={notaSearch}
                onChange={(e) => setNotaSearch(e.target.value)}
                placeholder={L(
                  "Cari nomor nota atau nama pelanggan/supplier...",
                  "Search receipt number or customer/supplier name...",
                )}
                className="w-full pl-9 pr-4 py-2 rounded-xl bg-slate-50 border border-slate-200 text-xs sm:text-sm focus:outline-none focus:border-[#FF7A1A]"
              />
            </div>

            <div className="flex-1 overflow-y-auto space-y-2 pr-1">
              {modalNotaList.length === 0 ? (
                <p className="text-xs text-slate-400 text-center py-8">
                  {L("Nota tidak ditemukan.", "No receipts found.")}
                </p>
              ) : (
                modalNotaList.map((nota) => (
                  <div
                    key={nota.id}
                    onClick={() => selectNotaByRecord(nota.id)}
                    className="flex items-center justify-between gap-3 p-3 rounded-xl border border-slate-200 hover:border-[#FF7A1A] hover:bg-orange-50/40 cursor-pointer transition"
                  >
                    <div>
                      <p className="text-xs sm:text-sm font-extrabold text-[#04132B]">
                        {nota.refNo}{" "}
                        <span className="font-semibold text-slate-600">
                          • {nota.party}
                        </span>
                      </p>
                      <p className="text-[11px] text-slate-500">
                        {nota.date} • {nota.itemCount} {L("item", "items")}
                      </p>
                    </div>
                    <div className="text-right shrink-0">
                      <p className="text-xs font-extrabold text-[#04132B]">
                        {formatRupiah(nota.total)}
                      </p>
                      <span className="inline-block mt-0.5 text-[11px] font-bold text-[#FF7A1A]">
                        {L("Pilih Nota →", "Select →")}
                      </span>
                    </div>
                  </div>
                ))
              )}
            </div>
          </div>
        </div>
      )}

      {/* Modal Bukti Return Resmi */}
      {activeBukti && (
        <div
          onClick={() => setActiveBukti(null)}
          className="!mt-0 fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/40"
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="printable-receipt bg-white rounded-2xl w-full max-w-md p-5 shadow-xl border border-slate-200 max-h-[90vh] overflow-y-auto"
          >
            <div className="text-center pb-3 border-b border-dashed border-slate-300 relative">
              <button
                type="button"
                onClick={() => setActiveBukti(null)}
                className="no-print absolute right-0 top-0 p-1 rounded-lg text-slate-400 hover:text-slate-700 cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
              <p className="text-sm font-extrabold text-[#04132B] tracking-wide uppercase">
                MotoStock Spare Parts
              </p>
              <p className="text-[11px] text-slate-500">
                {activeBukti.returnSource === "sale"
                  ? L("BUKTI RETUR PENJUALAN", "SALES RETURN NOTE")
                  : L("BUKTI RETUR PEMBELIAN (SUPPLIER)", "PURCHASE RETURN NOTE")}
              </p>
              <p className="text-xs font-bold text-[#FF7A1A] mt-0.5">
                {activeBukti.noReturn}
              </p>
            </div>

            <div className="mt-3 space-y-1.5 text-xs">
              <div className="flex justify-between">
                <span className="text-slate-500">{L("Referensi Nota", "Reference")}</span>
                <span className="font-bold text-[#04132B]">{activeBukti.refNo}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-slate-500">
                  {activeBukti.returnSource === "sale" ? L("Pelanggan", "Customer") : "Supplier"}
                </span>
                <span className="font-semibold text-slate-800">{activeBukti.pihakTerkait}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-slate-500">{L("Tanggal", "Date")}</span>
                <span className="font-semibold text-slate-800">{activeBukti.tanggal}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-slate-500">{L("Resolusi", "Resolution")}</span>
                <span className="font-bold text-[#04132B]">
                  {activeBukti.resolutionType === "replace"
                    ? L("Ganti Barang Baru", "Item Replacement")
                    : L("Pengembalian Dana (Refund)", "Cash Refund")}
                </span>
              </div>
            </div>

            <div className="mt-3 pt-2.5 border-t border-dashed border-slate-300 space-y-2 text-xs">
              {activeBukti.items.map((item) => (
                <div key={item.product_id} className="flex justify-between gap-2">
                  <div>
                    <p className="font-bold text-[#04132B]">{item.nama}</p>
                    <p className="text-[11px] text-slate-500">
                      {item.qty} {item.satuan} x {formatRupiah(item.unitPrice)} ({item.condition})
                    </p>
                  </div>
                  <span className="font-bold text-[#04132B] whitespace-nowrap">
                    {formatRupiah(item.subtotal)}
                  </span>
                </div>
              ))}
            </div>

            <div className="mt-3 pt-2.5 border-t border-dashed border-slate-300 flex justify-between font-extrabold text-sm text-[#04132B]">
              <span>
                {activeBukti.resolutionType === "replace"
                  ? L("Nilai Tukar", "Exchange Value")
                  : L("Total Refund", "Total Refund")}{" "}
                ({activeBukti.totalQty} Unit)
              </span>
              <span>{formatRupiah(activeBukti.estimasiNilai)}</span>
            </div>

            <div className="mt-4 pt-3 border-t border-slate-200 grid grid-cols-2 gap-4 text-center text-[10px] text-slate-500">
              <div>
                <p>{L("Petugas Gudang", "Warehouse Staff")}</p>
                <p className="mt-6 font-bold text-[#04132B]">({activeBukti.petugas})</p>
              </div>
              <div>
                <p>{L("Penerima / Pihak Terkait", "Recipient")}</p>
                <p className="mt-6 font-bold text-[#04132B]">({activeBukti.pihakTerkait})</p>
              </div>
            </div>

            <div className="no-print mt-4 flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setActiveBukti(null)}
                className="px-4 py-2 rounded-xl border border-slate-200 text-xs font-semibold text-slate-600 cursor-pointer"
              >
                {L("Tutup", "Close")}
              </button>
              <button
                type="button"
                onClick={() => window.print()}
                className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-[#FF7A1A] hover:bg-[#e5680e] text-white text-xs font-semibold cursor-pointer"
              >
                <Printer className="w-3.5 h-3.5" />
                <span>{L("Cetak Bukti", "Print Note")}</span>
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}