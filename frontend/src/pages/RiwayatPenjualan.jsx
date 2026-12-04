import { useEffect, useMemo, useState } from "react";
import { Link } from "react-router-dom";
import {
  Eye,
  Printer,
  X,
  Search,
  ChevronLeft,
  ChevronRight,
  Plus,
  Wallet,
} from "lucide-react";
import { toast } from "sonner";
import api from "../api/axios";
import { useSettings } from "../context/useSettings";
import { formatTanggalWib } from "../utils/dateWib";

const ITEMS_PER_PAGE = 10;
const formatRupiah = (val) =>
  `Rp ${Math.round(Number(val || 0)).toLocaleString("id-ID")}`;

export default function RiwayatPenjualan() {
  const { settings } = useSettings();
  const isEnglish = settings?.system_language?.startsWith("English");
  const L = (id, en) => (isEnglish ? en : id);

  const [rawTransactions, setRawTransactions] = useState([]);
  const [searchQuery, setSearchQuery] = useState("");
  const [statusFilter, setStatusFilter] = useState("ALL");
  const [currentPage, setCurrentPage] = useState(1);
  const [activeBukti, setActiveBukti] = useState(null);
  const [payModal, setPayModal] = useState(null);
  const [payMode, setPayMode] = useState("installment");
  const [customPayAmount, setCustomPayAmount] = useState("");
  const [paying, setPaying] = useState(false);

  const reloadTransactions = async () => {
    try {
      const res = await api.get("/transactions");
      setRawTransactions(res.data?.data || []);
    } catch {
      // ignore
    }
  };

  useEffect(() => {
    const loadTransactions = async () => {
      try {
        const res = await api.get("/transactions");
        setRawTransactions(res.data?.data || []);
      } catch (error) {
        toast.error(
          error.response?.data?.message ||
            (settings?.system_language?.startsWith("English")
              ? "Failed to load sales history."
              : "Gagal memuat riwayat penjualan."),
        );
      }
    };
    loadTransactions();
  }, [settings?.system_language]);

  const rows = useMemo(() => {
    return rawTransactions.map((t) => {
      const details = t.transaction_details || [];
      const firstDetail = details[0];
      const totalQty = details.reduce(
        (sum, d) => sum + Number(d.quantity || 0),
        0,
      );
      const satuan = firstDetail?.products?.unit || "Unit";
      const namaItem =
        details.length > 1
          ? `${firstDetail?.products?.product_name} (+${details.length - 1} ${isEnglish ? "more" : "lainnya"})`
          : firstDetail?.products?.product_name || "-";

      const totalAmount = Number(t.total_amount || 0);
      const paidAmount =
        t.status === "completed" ? totalAmount : Number(t.amount_paid || 0);
      const sisaPiutang = Math.max(0, totalAmount - paidAmount);
      const tenorMonths = Math.max(1, Number(t.tenor_months || 1));
      const paidInstallments = Number(t.paid_installments || 0);
      const remainingMonths = Math.max(1, tenorMonths - paidInstallments);
      const nextInstallmentAmt =
        sisaPiutang > 0 ? Math.ceil(sisaPiutang / remainingMonths) : 0;

      return {
        id: t.transaction_id,
        noReferensi: t.invoice_number,
        tanggal: formatTanggalWib(t.transaction_date, true),
        dueDate: t.due_date ? formatTanggalWib(t.due_date) : "-",
        itemQty: namaItem,
        detailItem: `${details.length} ${isEnglish ? "items" : "item"} • -${totalQty} ${satuan}`,
        pelanggan:
          t.customers?.customer_name ||
          (isEnglish ? "Walk-in Customer" : "Pelanggan Umum"),
        pelangganPhone: t.customers?.phone_number || "",
        totalAmount,
        paidAmount,
        sisaPiutang,
        status: t.status,
        tenorMonths,
        paidInstallments,
        nextInstallmentNum: Math.min(tenorMonths, paidInstallments + 1),
        nextInstallmentAmt,
        paymentMethod: (t.payment_method || "cash").toUpperCase(),
        petugas: t.users?.full_name || t.users?.username || "-",
        items: details.map((d, idx) => ({
          id: d.transaction_detail_id || idx,
          nama: d.products?.product_name || "-",
          sku: d.products?.sku_code || "-",
          qty: d.quantity,
          satuan: d.products?.unit || "Unit",
          unitPrice: Number(d.unit_price_at_sale || 0),
          subtotal: Number(d.subtotal || 0),
        })),
        totalQty,
      };
    });
  }, [rawTransactions, isEnglish]);

  const filteredRows = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return rows.filter((r) => {
      const matchStatus =
        statusFilter === "ALL" || r.status === statusFilter;
      const matchQuery =
        !q ||
        r.noReferensi.toLowerCase().includes(q) ||
        r.itemQty.toLowerCase().includes(q) ||
        r.pelanggan.toLowerCase().includes(q) ||
        r.petugas.toLowerCase().includes(q);
      return matchStatus && matchQuery;
    });
  }, [rows, searchQuery, statusFilter]);

  const totalPages = Math.max(1, Math.ceil(filteredRows.length / ITEMS_PER_PAGE));
  const safePage = Math.min(currentPage, totalPages);
  const paginatedRows = useMemo(() => {
    const start = (safePage - 1) * ITEMS_PER_PAGE;
    return filteredRows.slice(start, start + ITEMS_PER_PAGE);
  }, [filteredRows, safePage]);

  const handleOpenPay = (row) => {
    setPayModal(row);
    const defaultMode = row.tenorMonths > 1 ? "installment" : "full";
    setPayMode(defaultMode);
    setCustomPayAmount(
      String(
        defaultMode === "installment" ? row.nextInstallmentAmt : row.sisaPiutang,
      ),
    );
  };

  const handleQuickAdd = (delta) => {
    if (!payModal) return;
    const current = Math.max(0, Number(customPayAmount) || 0);
    const next = Math.min(payModal.sisaPiutang, current + delta);
    setCustomPayAmount(String(next));
  };

  const handlePaySubmit = async (e) => {
    e.preventDefault();
    if (!payModal) return;
    const amount =
      payMode === "full"
        ? payModal.sisaPiutang
        : Math.min(payModal.sisaPiutang, Math.max(0, Number(customPayAmount) || 0));

    if (amount <= 0) {
      toast.error(
        L("Nominal pembayaran harus lebih dari 0.", "Payment amount must be > 0."),
      );
      return;
    }

    setPaying(true);
    try {
      const res = await api.patch(`/transactions/${payModal.id}/pay`, {
        mode: payMode,
        amount,
      });
      toast.success(
        res.data?.message || L("Pembayaran tercatat.", "Payment saved."),
      );
      setPayModal(null);
      await reloadTransactions();
    } catch (error) {
      toast.error(
        error.response?.data?.message ||
          L("Gagal mencatat pembayaran.", "Payment failed."),
      );
    } finally {
      setPaying(false);
    }
  };

  const previewPayAmt = payModal
    ? payMode === "full"
      ? payModal.sisaPiutang
      : Math.min(payModal.sisaPiutang, Math.max(0, Number(customPayAmount) || 0))
    : 0;
  const previewRemaining = payModal
    ? Math.max(0, payModal.sisaPiutang - previewPayAmt)
    : 0;

  return (
    <div className="space-y-4">
      <div className="bg-white rounded-2xl p-5 shadow-sm border border-slate-200/70">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3 mb-4">
          <div className="flex flex-wrap items-center gap-2">
            {[
              { key: "ALL", label: L("Semua", "All") },
              { key: "completed", label: L("Lunas", "Paid") },
              { key: "pending", label: L("Tempo / Piutang", "Credit / Receivable") },
            ].map((tab) => (
              <button
                key={tab.key}
                type="button"
                onClick={() => {
                  setStatusFilter(tab.key);
                  setCurrentPage(1);
                }}
                className={`px-3.5 py-1.5 rounded-full text-xs font-semibold transition cursor-pointer ${
                  statusFilter === tab.key
                    ? "bg-[#04132B] text-white"
                    : "bg-slate-100 text-slate-700 hover:bg-slate-200"
                }`}
              >
                {tab.label}
              </button>
            ))}
          </div>

          <div className="flex flex-wrap items-center gap-2.5">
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
                  "Cari invoice, barang, pelanggan...",
                  "Search invoice, item, customer...",
                )}
                className="w-full pl-9 pr-4 py-1.5 rounded-full bg-slate-50 border border-slate-200 text-xs sm:text-sm text-slate-700 placeholder-slate-400 focus:outline-none focus:border-[#FF7A1A]"
              />
            </div>

            <Link
              to="/transaksi/penjualan"
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-[#FF7A1A] hover:bg-[#e5680e] text-white text-xs font-semibold shadow-xs transition shrink-0"
            >
              <Plus className="w-4 h-4" />
              <span>{L("Penjualan Baru", "New Sale")}</span>
            </Link>
          </div>
        </div>

        <div className="overflow-x-auto rounded-xl border border-slate-200/70">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="bg-slate-50/90 border-b border-slate-200/70 text-[11px] font-bold uppercase tracking-wider text-slate-600">
                <th className="py-3 px-4">{L("No. Invoice", "Invoice No.")}</th>
                <th className="py-3 px-4">{L("Tanggal (WIB)", "Date (WIB)")}</th>
                <th className="py-3 px-4">Item & Qty</th>
                <th className="py-3 px-4">{L("Pelanggan", "Customer")}</th>
                <th className="py-3 px-4 text-right">Total</th>
                <th className="py-3 px-4 text-right">{L("Sisa Piutang", "Receivable")}</th>
                <th className="py-3 px-4 text-center">Status</th>
                <th className="py-3 px-4 text-center">{L("Aksi", "Action")}</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 text-xs sm:text-sm text-slate-700">
              {paginatedRows.length === 0 ? (
                <tr>
                  <td colSpan={8} className="py-8 text-center text-xs sm:text-sm text-slate-500">
                    {L("Tidak ada transaksi penjualan yang cocok.", "No matching sales transactions.")}
                  </td>
                </tr>
              ) : (
                paginatedRows.map((row) => (
                  <tr key={row.id} className="hover:bg-slate-50/90 transition-colors">
                    <td className="py-3 px-4 whitespace-nowrap">
                      <span className="inline-block px-2.5 py-0.5 rounded-md bg-slate-100 text-xs font-bold text-[#04132B]">
                        {row.noReferensi}
                      </span>
                    </td>
                    <td className="py-3 px-4 text-slate-600 whitespace-nowrap">
                      <div>{row.tanggal}</div>
                      {row.status === "pending" && (
                        <div className="text-[10px] text-amber-700">
                          {L("Jatuh tempo:", "Due:")} {row.dueDate}
                        </div>
                      )}
                    </td>
                    <td className="py-3 px-4">
                      <div className="font-semibold text-[#04132B]">{row.itemQty}</div>
                      <div className="text-[11px] text-slate-500">{row.detailItem}</div>
                    </td>
                    <td className="py-3 px-4 text-slate-600 whitespace-nowrap">
                      <div>{row.pelanggan}</div>
                      {row.pelangganPhone && (
                        <div className="text-[11px] text-slate-400">{row.pelangganPhone}</div>
                      )}
                    </td>
                    <td className="py-3 px-4 text-right font-bold text-[#04132B] whitespace-nowrap">
                      {formatRupiah(row.totalAmount)}
                    </td>
                    <td className="py-3 px-4 text-right font-bold whitespace-nowrap">
                      <span className={row.sisaPiutang > 0 ? "text-amber-700" : "text-slate-400"}>
                        {formatRupiah(row.sisaPiutang)}
                      </span>
                    </td>
                    <td className="py-3 px-4 text-center whitespace-nowrap">
                      {row.status === "completed" ? (
                        <span className="inline-block px-2.5 py-0.5 rounded-full text-[11px] font-bold bg-emerald-50 text-emerald-700 ring-1 ring-emerald-200">
                          {L("Lunas", "Paid")}
                        </span>
                      ) : (
                        <span className="inline-block px-2.5 py-0.5 rounded-full text-[11px] font-bold bg-amber-50 text-amber-800 ring-1 ring-amber-200">
                          {L("Cicilan", "Inst.")} {row.paidInstallments}/{row.tenorMonths}
                        </span>
                      )}
                    </td>
                    <td className="py-3 px-4 text-center whitespace-nowrap">
                      <div className="inline-flex items-center gap-1.5">
                        {row.status === "pending" && (
                          <button
                            type="button"
                            onClick={() => handleOpenPay(row)}
                            className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg text-xs font-semibold bg-[#FF7A1A] hover:bg-[#e5680e] text-white cursor-pointer"
                          >
                            <Wallet className="w-3.5 h-3.5" />
                            <span>{L("Bayar", "Pay")}</span>
                          </button>
                        )}
                        <button
                          type="button"
                          onClick={() => setActiveBukti(row)}
                          className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg text-xs font-semibold bg-slate-50 hover:bg-[#04132B] text-[#04132B] hover:text-white ring-1 ring-slate-200 cursor-pointer"
                        >
                          <Eye className="w-3.5 h-3.5" />
                          <span>{L("Bukti", "Receipt")}</span>
                        </button>
                      </div>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>

        {totalPages > 1 && (
          <div className="mt-4 flex flex-col sm:flex-row items-center justify-between gap-3 text-xs text-slate-600">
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

      {/* Modal Bayar Cicilan / Pelunasan Piutang */}
      {payModal && (
        <div
          onClick={() => setPayModal(null)}
          className="!mt-0 fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/40"
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="bg-white rounded-2xl w-full max-w-md p-5 shadow-xl border border-slate-200"
          >
            <h3 className="text-base font-bold text-[#04132B]">
              {L("Terima Cicilan / Pelunasan Piutang", "Receive Receivable Payment")}
            </h3>
            <p className="text-xs text-slate-500 mt-0.5">
              {payModal.noReferensi} • {payModal.pelanggan} ({L("Progres:", "Progress:")}{" "}
              {payModal.paidInstallments}/{payModal.tenorMonths} {L("bulan", "mos")})
            </p>

            <form onSubmit={handlePaySubmit} className="mt-4 space-y-3">
              <label
                className={`flex items-center justify-between p-3 rounded-xl border cursor-pointer transition ${
                  payMode === "installment"
                    ? "border-[#FF7A1A] bg-orange-50/50"
                    : "border-slate-200 hover:bg-slate-50"
                }`}
              >
                <div className="flex items-center gap-2.5">
                  <input
                    type="radio"
                    name="payModeSales"
                    checked={payMode === "installment"}
                    onChange={() => {
                      setPayMode("installment");
                      setCustomPayAmount(String(payModal.nextInstallmentAmt));
                    }}
                    className="accent-[#FF7A1A]"
                  />
                  <div>
                    <p className="text-xs font-bold text-[#04132B]">
                      {L(
                        `Terima Cicilan ke-${payModal.nextInstallmentNum} dari ${payModal.tenorMonths}`,
                        `Receive Installment ${payModal.nextInstallmentNum} of ${payModal.tenorMonths}`,
                      )}
                    </p>
                    <p className="text-[11px] text-slate-500">
                      {L("Estimasi:", "Suggested:")} {formatRupiah(payModal.nextInstallmentAmt)}
                    </p>
                  </div>
                </div>
              </label>

              {payMode === "installment" && (
                <div className="rounded-xl bg-slate-50 border border-slate-200 p-3 space-y-2">
                  <label className="block text-[11px] font-bold text-[#04132B]">
                    {L("Input Nominal Cicilan (Rp)", "Enter Installment Amount (Rp)")}
                  </label>
                  <input
                    type="number"
                    min="1"
                    max={payModal.sisaPiutang}
                    required
                    value={customPayAmount}
                    onChange={(e) => setCustomPayAmount(e.target.value)}
                    className="w-full px-3 py-2 rounded-lg bg-white border border-slate-300 text-sm font-bold text-[#04132B] focus:outline-none focus:border-[#FF7A1A]"
                  />
                  <div className="flex flex-wrap items-center gap-1.5">
                    {[
                      { label: "+10rb", val: 10000 },
                      { label: "+50rb", val: 50000 },
                      { label: "+100rb", val: 100000 },
                    ].map((btn) => (
                      <button
                        key={btn.label}
                        type="button"
                        onClick={() => handleQuickAdd(btn.val)}
                        className="px-2.5 py-1 rounded-lg bg-white border border-slate-300 hover:border-[#FF7A1A] text-[11px] font-bold text-[#04132B] cursor-pointer"
                      >
                        {btn.label}
                      </button>
                    ))}
                    <button
                      type="button"
                      onClick={() => setCustomPayAmount(String(payModal.nextInstallmentAmt))}
                      className="px-2.5 py-1 rounded-lg bg-slate-200 hover:bg-slate-300 text-[11px] font-semibold text-[#04132B] cursor-pointer ml-auto"
                    >
                      Reset
                    </button>
                  </div>
                </div>
              )}

              <label
                className={`flex items-center justify-between p-3 rounded-xl border cursor-pointer transition ${
                  payMode === "full"
                    ? "border-[#04132B] bg-slate-50"
                    : "border-slate-200 hover:bg-slate-50"
                }`}
              >
                <div className="flex items-center gap-2.5">
                  <input
                    type="radio"
                    name="payModeSales"
                    checked={payMode === "full"}
                    onChange={() => setPayMode("full")}
                    className="accent-[#04132B]"
                  />
                  <div>
                    <p className="text-xs font-bold text-[#04132B]">
                      {L("Lunasi Seluruh Sisa Piutang", "Pay Off Entire Receivable")}
                    </p>
                    <p className="text-[11px] text-slate-500">
                      {L("Langsung berstatus Lunas", "Immediately marks as Paid")}
                    </p>
                  </div>
                </div>
                <span className="text-xs font-extrabold text-amber-700">
                  {formatRupiah(payModal.sisaPiutang)}
                </span>
              </label>

              <div className="rounded-lg bg-amber-50 border border-amber-200 px-3 py-2 text-[11px] text-amber-900 flex justify-between font-bold">
                <span>{L("Sisa Piutang Setelah Bayar:", "Remaining After Payment:")}</span>
                <span>{formatRupiah(previewRemaining)}</span>
              </div>

              <div className="pt-1 flex justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setPayModal(null)}
                  className="px-4 py-2 rounded-xl border border-slate-200 text-xs font-semibold text-slate-600 cursor-pointer"
                >
                  {L("Batal", "Cancel")}
                </button>
                <button
                  type="submit"
                  disabled={paying}
                  className="px-4 py-2 rounded-xl bg-[#FF7A1A] hover:bg-[#e5680e] text-white text-xs font-semibold cursor-pointer disabled:opacity-60"
                >
                  {paying
                    ? L("Memproses...", "Processing...")
                    : L("Konfirmasi Pembayaran", "Confirm Payment")}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Modal Bukti */}
      {activeBukti && (
        <div
          onClick={() => setActiveBukti(null)}
          className="!mt-0 fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/40"
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="printable-receipt bg-white rounded-2xl w-full max-w-sm p-5 shadow-xl border border-slate-200 max-h-[90vh] overflow-y-auto"
          >
            <div className="flex items-center justify-between pb-3 border-b border-dashed border-slate-300">
              <div>
                <h3 className="text-base font-bold text-[#04132B]">
                  {L("MotoStock • Nota Penjualan", "MotoStock • Sales Receipt")}
                </h3>
                <p className="text-xs font-semibold text-slate-600">{activeBukti.noReferensi}</p>
              </div>
              <button
                type="button"
                onClick={() => setActiveBukti(null)}
                className="no-print p-1.5 rounded-lg text-slate-400 hover:text-slate-700 hover:bg-slate-100 cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <div className="mt-3 pt-2 space-y-2 text-xs">
              {activeBukti.items.map((item) => (
                <div key={item.id} className="flex justify-between gap-2">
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
            <div className="mt-3 pt-2.5 border-t border-dashed border-slate-300 text-xs space-y-1">
              <div className="flex justify-between font-extrabold text-sm text-[#04132B]">
                <span>Total ({activeBukti.totalQty} Unit)</span>
                <span>{formatRupiah(activeBukti.totalAmount)}</span>
              </div>
              <div className="flex justify-between text-slate-600">
                <span>{L("Terbayar", "Paid")}</span>
                <span>{formatRupiah(activeBukti.paidAmount)}</span>
              </div>
              {activeBukti.sisaPiutang > 0 && (
                <div className="flex justify-between font-bold text-amber-700">
                  <span>{L("Sisa Piutang", "Remaining Receivable")}</span>
                  <span>{formatRupiah(activeBukti.sisaPiutang)}</span>
                </div>
              )}
            </div>
            <div className="mt-3 rounded-lg bg-slate-100 border border-slate-200 px-3 py-2 text-center text-[10px] font-bold text-[#04132B]">PERHATIAN: Barang yang sudah dibeli TIDAK dapat dikembalikan (kecuali garansi cacat pabrik saat serah terima).</div>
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