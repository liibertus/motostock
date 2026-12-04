import { useEffect, useMemo, useState } from "react";
import {
  Search,
  Printer,
  Download,
  Calendar,
  ArrowDownLeft,
  ArrowUpRight,
  TrendingUp,
  Wallet,
  Package,
  Eye,
  X,
} from "lucide-react";
import { toast } from "sonner";
import api from "../api/axios";
import { useInventory } from "../context/useInventory";
import { useSettings } from "../context/useSettings";
import { formatTanggalWib, toWibDateInput } from "../utils/dateWib";
import BarcodeSvg from "../components/common/BarcodeSvg";

const formatRupiah = (val) =>
  `Rp ${Math.round(Number(val || 0)).toLocaleString("id-ID")}`;

const getPresetRange = (preset) => {
  const now = new Date();
  const end = toWibDateInput(now);
  if (preset === "daily") {
    return { start: end, end };
  }
  if (preset === "weekly") {
    const d = new Date(now);
    d.setDate(d.getDate() - 6);
    return { start: toWibDateInput(d), end };
  }
  if (preset === "monthly") {
    const d = new Date(now);
    d.setDate(d.getDate() - 29);
    return { start: toWibDateInput(d), end };
  }
  if (preset === "yearly") {
    const d = new Date(now);
    d.setFullYear(d.getFullYear() - 1);
    return { start: toWibDateInput(d), end };
  }
  return { start: "", end: "" };
};

export default function Laporan() {
  const { barangList } = useInventory();
  const { settings } = useSettings();
  const isEnglish = settings?.system_language?.startsWith("English");
  const L = (id, en) => (isEnglish ? en : id);

  const [transactions, setTransactions] = useState([]);
  const [purchases, setPurchases] = useState([]);
  const [returns, setReturns] = useState([]);
  const [loading, setLoading] = useState(true);

  const [activeTab, setActiveTab] = useState("mutasi"); // mutasi | labarugi | penjualan | pembelian | stok
  const [periodPreset, setPeriodPreset] = useState("monthly"); // daily | weekly | monthly | yearly | all
  const [startDate, setStartDate] = useState(() => getPresetRange("monthly").start);
  const [endDate, setEndDate] = useState(() => getPresetRange("monthly").end);
  const [searchQuery, setSearchQuery] = useState("");
  const [previewDoc, setPreviewDoc] = useState(null);

  useEffect(() => {
    const loadAll = async () => {
      try {
        const [trxRes, purRes, retRes] = await Promise.all([
          api.get("/transactions"),
          api.get("/purchases"),
          api.get("/returns"),
        ]);
        setTransactions(trxRes.data?.data || []);
        setPurchases(purRes.data?.data || []);
        setReturns(retRes.data?.data || []);
      } catch (error) {
        toast.error(
          error.response?.data?.message ||
            (settings?.system_language?.startsWith("English")
              ? "Failed to load report data."
              : "Gagal memuat data laporan."),
        );
      } finally {
        setLoading(false);
      }
    };
    loadAll();
  }, [settings?.system_language]);

  const handleSelectPreset = (preset) => {
    setPeriodPreset(preset);
    const range = getPresetRange(preset);
    setStartDate(range.start);
    setEndDate(range.end);
  };

  const inDateRange = (rawDate) => {
    if (!startDate && !endDate) return true;
    const wibDay = toWibDateInput(rawDate);
    if (startDate && wibDay < startDate) return false;
    if (endDate && wibDay > endDate) return false;
    return true;
  };

  const productCostBySku = useMemo(() => {
    const map = {};
    for (const b of barangList) {
      map[b.sku] = Number(b.hargaBeli || 0);
    }
    return map;
  }, [barangList]);

  const filteredSales = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return transactions.filter((t) => {
      if (!inDateRange(t.transaction_date)) return false;
      if (!q) return true;
      const cust = t.customers?.customer_name || "";
      const hasItem = (t.transaction_details || []).some(
        (d) =>
          (d.products?.product_name || "").toLowerCase().includes(q) ||
          (d.products?.sku_code || "").toLowerCase().includes(q),
      );
      return (
        t.invoice_number.toLowerCase().includes(q) ||
        cust.toLowerCase().includes(q) ||
        hasItem
      );
    });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [transactions, startDate, endDate, searchQuery]);

  const filteredPurchases = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return purchases.filter((p) => {
      if (!inDateRange(p.purchase_date)) return false;
      if (!q) return true;
      const sup = p.suppliers?.supplier_name || "";
      const hasItem = (p.purchase_details || []).some(
        (d) =>
          (d.products?.product_name || "").toLowerCase().includes(q) ||
          (d.products?.sku_code || "").toLowerCase().includes(q),
      );
      return (
        p.po_number.toLowerCase().includes(q) ||
        sup.toLowerCase().includes(q) ||
        hasItem
      );
    });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [purchases, startDate, endDate, searchQuery]);

  const filteredReturns = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return returns.filter((r) => {
      if (!inDateRange(r.return_date)) return false;
      if (!q) return true;
      return (
        r.return_number.toLowerCase().includes(q) ||
        (r.return_reason || "").toLowerCase().includes(q)
      );
    });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [returns, startDate, endDate, searchQuery]);

  // 1. Mutasi Keuangan & Arus Kas (Gaya Mutasi Bank)
  const mutasiRows = useMemo(() => {
    const entries = [];

    for (const t of filteredSales) {
      const cashIn =
        t.status === "completed"
          ? Number(t.total_amount || 0)
          : Number(t.amount_paid || 0);
      if (cashIn > 0) {
        entries.push({
          id: `sale-${t.transaction_id}`,
          time: new Date(t.transaction_date).getTime(),
          tanggal: formatTanggalWib(t.transaction_date, true),
          refNo: t.invoice_number,
          kategori: isEnglish ? "Sales Income" : "Pemasukan Penjualan",
          keterangan: `${t.customers?.customer_name || "Pelanggan Umum"} (${(t.payment_method || "cash").toUpperCase()})`,
          kredit: cashIn, // uang masuk
          debit: 0,
          rawDoc: { type: "sale", data: t },
        });
      }
    }

    for (const p of filteredPurchases) {
      const cashOut =
        p.status === "completed"
          ? Number(p.total_cost || 0)
          : Number(p.paid_amount || p.dp_amount || 0);
      if (cashOut > 0) {
        entries.push({
          id: `pur-${p.purchase_id}`,
          time: new Date(p.purchase_date).getTime(),
          tanggal: formatTanggalWib(p.purchase_date, true),
          refNo: p.po_number,
          kategori: isEnglish ? "Supplier Purchase" : "Pengeluaran Pembelian",
          keterangan: p.suppliers?.supplier_name || "-",
          kredit: 0,
          debit: cashOut, // uang keluar
          rawDoc: { type: "purchase", data: p },
        });
      }
    }

    for (const r of filteredReturns) {
      const refund = Number(r.total_refund || 0);
      if (refund > 0 && r.resolution_type !== "replace") {
        const isPurchaseRet = r.return_source === "purchase";
        entries.push({
          id: `ret-${r.return_id}`,
          time: new Date(r.return_date).getTime(),
          tanggal: formatTanggalWib(r.return_date, true),
          refNo: r.return_number,
          kategori: isPurchaseRet
            ? isEnglish
              ? "Supplier Refund"
              : "Refund dari Supplier"
            : isEnglish
              ? "Customer Refund"
              : "Refund Retur Penjualan",
          keterangan: r.return_reason || "-",
          kredit: isPurchaseRet ? refund : 0,
          debit: isPurchaseRet ? 0 : refund,
          rawDoc: null,
        });
      }
    }

    // Urutkan kronologis dari terlama ke terbaru untuk menghitung saldo berjalan
    entries.sort((a, b) => a.time - b.time);
    let runningBalance = 0;
    const withBalance = entries.map((e) => {
      runningBalance += e.kredit - e.debit;
      return { ...e, saldo: runningBalance };
    });

    // Tampilkan terbaru di atas
    return withBalance.reverse();
  }, [filteredSales, filteredPurchases, filteredReturns, isEnglish]);

  // 2. Ringkasan Keuangan & Laba Rugi
  const financeSummary = useMemo(() => {
    const omzetKotor = filteredSales.reduce(
      (s, t) => s + Number(t.total_amount || 0),
      0,
    );
    const totalReturJual = filteredReturns
      .filter((r) => (r.return_source || "sale") === "sale" && r.resolution_type !== "replace")
      .reduce((s, r) => s + Number(r.total_refund || 0), 0);
    const pendapatanBersih = Math.max(0, omzetKotor - totalReturJual);

    let totalHpp = 0;
    const paymentBreakdown = { cash: 0, transfer: 0, qris: 0, credit: 0 };
    let totalPiutang = 0;

    for (const t of filteredSales) {
      for (const d of t.transaction_details || []) {
        const modal = productCostBySku[d.products?.sku_code] || 0;
        totalHpp += modal * Number(d.quantity || 0);
      }
      const amt = Number(t.total_amount || 0);
      if (t.status !== "completed") {
        const paid = Number(t.amount_paid || 0);
        totalPiutang += Math.max(0, amt - paid);
        paymentBreakdown.credit += amt;
      } else {
        const m = t.payment_method || "cash";
        paymentBreakdown[m] = (paymentBreakdown[m] || 0) + amt;
      }
    }

    const labaKotor = pendapatanBersih - totalHpp;
    const marginPct =
      pendapatanBersih > 0 ? ((labaKotor / pendapatanBersih) * 100).toFixed(1) : "0.0";

    const totalPembelian = filteredPurchases.reduce(
      (s, p) => s + Number(p.total_cost || 0),
      0,
    );
    let totalUtang = 0;
    for (const p of filteredPurchases) {
      if (p.status !== "completed") {
        const paid = Number(p.paid_amount || p.dp_amount || 0);
        totalUtang += Math.max(0, Number(p.total_cost || 0) - paid);
      }
    }

    const totalUangMasuk = mutasiRows.reduce((s, r) => s + r.kredit, 0);
    const totalUangKeluar = mutasiRows.reduce((s, r) => s + r.debit, 0);

    return {
      omzetKotor,
      totalReturJual,
      pendapatanBersih,
      totalHpp,
      labaKotor,
      marginPct,
      paymentBreakdown,
      totalPiutang,
      totalPembelian,
      totalUtang,
      totalUangMasuk,
      totalUangKeluar,
      arusKasBersih: totalUangMasuk - totalUangKeluar,
    };
  }, [filteredSales, filteredPurchases, filteredReturns, productCostBySku, mutasiRows]);

  // 3. Valuasi Stok Gudang Saat Ini
  const stockValuation = useMemo(() => {
    let totalUnitLayak = 0;
    let totalUnitRusak = 0;
    let nilaiModal = 0;
    let estimasiJual = 0;
    const items = [];

    for (const b of barangList) {
      const layak = Number(b.stokLayak || 0);
      const rusak = Number(b.stokRusak || 0);
      const modal = layak * Number(b.hargaBeli || 0);
      const jual = layak * Number(b.hargaJual || 0);
      totalUnitLayak += layak;
      totalUnitRusak += rusak;
      nilaiModal += modal;
      estimasiJual += jual;
      items.push({ ...b, nilaiModal: modal, estimasiJual: jual });
    }

    return {
      totalUnitLayak,
      totalUnitRusak,
      nilaiModal,
      estimasiJual,
      potensiLaba: estimasiJual - nilaiModal,
      items,
    };
  }, [barangList]);

  const handleExportCsv = () => {
    const headers = [
      L("Tanggal (WIB)", "Date (WIB)"),
      L("No. Referensi", "Reference No."),
      L("Kategori", "Category"),
      L("Keterangan", "Description"),
      L("Uang Masuk (Kredit)", "Cash In"),
      L("Uang Keluar (Debit)", "Cash Out"),
      L("Saldo Berjalan", "Running Balance"),
    ];
    const lines = [
      headers.join(","),
      ...mutasiRows.map((r) =>
        [
          `"${r.tanggal}"`,
          `"${r.refNo}"`,
          `"${r.kategori}"`,
          `"${r.keterangan}"`,
          r.kredit,
          r.debit,
          r.saldo,
        ].join(","),
      ),
    ];
    const blob = new Blob([lines.join("\n")], {
      type: "text/csv;charset=utf-8;",
    });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = `laporan-keuangan-motostock-${startDate || "all"}.csv`;
    link.click();
    URL.revokeObjectURL(url);
    toast.success(L("Laporan CSV berhasil diunduh.", "CSV report downloaded."));
  };

  const openInvoicePreview = (type, data) => {
    if (type === "sale") {
      const details = data.transaction_details || [];
      setPreviewDoc({
        title: L("NOTA PENJUALAN RESMI", "OFFICIAL SALES RECEIPT"),
        refNo: data.invoice_number,
        date: formatTanggalWib(data.transaction_date, true),
        partyLabel: L("Pelanggan", "Customer"),
        party: data.customers?.customer_name || "Pelanggan Umum",
        staff: data.users?.full_name || data.users?.username || "-",
        total: Number(data.total_amount || 0),
        paid: Number(data.amount_paid || 0),
        status: data.status,
        isSale: true,
        items: details.map((d, idx) => ({
          id: idx,
          nama: d.products?.product_name || "-",
          qty: `${d.quantity} ${d.products?.unit || "Unit"}`,
          price: Number(d.unit_price_at_sale || 0),
          subtotal: Number(d.subtotal || 0),
        })),
      });
    } else if (type === "purchase") {
      const details = data.purchase_details || [];
      setPreviewDoc({
        title: L("BUKTI PEMBELIAN (PO)", "PURCHASE ORDER RECEIPT"),
        refNo: data.po_number,
        date: formatTanggalWib(data.purchase_date, true),
        partyLabel: "Supplier",
        party: data.suppliers?.supplier_name || "-",
        staff: data.users?.full_name || data.users?.username || "-",
        total: Number(data.total_cost || 0),
        paid:
          data.status === "completed"
            ? Number(data.total_cost || 0)
            : Number(data.paid_amount || data.dp_amount || 0),
        status: data.status,
        isSale: false,
        items: details.map((d, idx) => ({
          id: idx,
          nama: d.products?.product_name || "-",
          qty: `${d.quantity_in} ${d.products?.unit || "Unit"}`,
          price: Number(d.unit_purchase_price || 0),
          subtotal: Number(d.subtotal_cost || 0),
        })),
      });
    }
  };

  return (
    <div className="space-y-4">
      {/* Filter Periode & Aksi Cetak / Ekspor */}
      <div className="no-print bg-white rounded-2xl p-4 shadow-sm border border-slate-200/70 space-y-3">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3">
          <div className="flex flex-wrap items-center gap-1.5">
            {[
              { key: "daily", label: L("Harian", "Daily") },
              { key: "weekly", label: L("Mingguan (7 Hari)", "Weekly (7D)") },
              { key: "monthly", label: L("Bulanan (30 Hari)", "Monthly (30D)") },
              { key: "yearly", label: L("1 Tahun", "1 Year") },
              { key: "all", label: L("Semua Waktu", "All Time") },
            ].map((p) => (
              <button
                key={p.key}
                type="button"
                onClick={() => handleSelectPreset(p.key)}
                className={`px-3.5 py-1.5 rounded-full text-xs font-semibold transition cursor-pointer ${
                  periodPreset === p.key
                    ? "bg-[#04132B] text-white shadow-2xs"
                    : "bg-slate-100 text-slate-700 hover:bg-slate-200"
                }`}
              >
                {p.label}
              </button>
            ))}
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => window.print()}
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-[#04132B] hover:bg-[#0b234d] text-white text-xs font-semibold cursor-pointer transition"
            >
              <Printer className="w-4 h-4 text-[#FF7A1A]" />
              <span>{L("Cetak Laporan", "Print Report")}</span>
            </button>
            <button
              type="button"
              onClick={handleExportCsv}
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-[#FF7A1A] hover:bg-[#e5680e] text-white text-xs font-semibold cursor-pointer transition"
            >
              <Download className="w-4 h-4" />
              <span>{L("Ekspor CSV", "Export CSV")}</span>
            </button>
          </div>
        </div>

        <div className="flex flex-col sm:flex-row sm:items-center gap-2.5 pt-2 border-t border-slate-100">
          <div className="flex items-center gap-2 text-xs">
            <Calendar className="w-4 h-4 text-[#FF7A1A] shrink-0" />
            <input
              type="date"
              value={startDate}
              onChange={(e) => {
                setPeriodPreset("custom");
                setStartDate(e.target.value);
              }}
              className="px-3 py-1.5 rounded-lg border border-slate-300 text-xs font-semibold text-[#04132B]"
            />
            <span className="text-slate-400">—</span>
            <input
              type="date"
              value={endDate}
              onChange={(e) => {
                setPeriodPreset("custom");
                setEndDate(e.target.value);
              }}
              className="px-3 py-1.5 rounded-lg border border-slate-300 text-xs font-semibold text-[#04132B]"
            />
          </div>

          <div className="relative flex-1 sm:max-w-xs sm:ml-auto">
            <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder={L(
                "Cari INV, PO, pelanggan, supplier, barang...",
                "Search INV, PO, customer, supplier, item...",
              )}
              className="w-full pl-9 pr-4 py-1.5 rounded-full bg-slate-50 border border-slate-200 text-xs text-slate-700 focus:outline-none focus:border-[#FF7A1A]"
            />
          </div>
        </div>
      </div>

      {/* 4 Kartu Ringkasan Keuangan */}
      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
        <div className="bg-[#04132B] text-white rounded-2xl p-5 shadow-sm">
          <div className="flex items-center justify-between text-xs text-slate-300">
            <span>{L("Total Uang Masuk (Kas)", "Total Cash Inflow")}</span>
            <ArrowDownLeft className="w-4 h-4 text-emerald-400" />
          </div>
          <p className="text-2xl font-extrabold mt-1.5">
            {formatRupiah(financeSummary.totalUangMasuk)}
          </p>
          <p className="text-[11px] text-slate-300 mt-1">
            {L("Omzet Kotor:", "Gross Sales:")} {formatRupiah(financeSummary.omzetKotor)}
          </p>
        </div>

        <div className="bg-[#FF7A1A] text-white rounded-2xl p-5 shadow-sm">
          <div className="flex items-center justify-between text-xs text-white/90">
            <span>{L("Total Uang Keluar (Kas)", "Total Cash Outflow")}</span>
            <ArrowUpRight className="w-4 h-4 text-white" />
          </div>
          <p className="text-2xl font-extrabold mt-1.5">
            {formatRupiah(financeSummary.totalUangKeluar)}
          </p>
          <p className="text-[11px] text-white/90 mt-1">
            {L("Total Belanja PO:", "Total PO:")} {formatRupiah(financeSummary.totalPembelian)}
          </p>
        </div>

        <div className="bg-[#DCDFE4] text-[#04132B] rounded-2xl p-5 shadow-sm">
          <div className="flex items-center justify-between text-xs text-slate-700 font-semibold">
            <span>{L("Laba Kotor (Profit)", "Gross Profit")}</span>
            <TrendingUp className="w-4 h-4 text-[#04132B]" />
          </div>
          <p className="text-2xl font-extrabold mt-1.5">
            {formatRupiah(financeSummary.labaKotor)}
          </p>
          <p className="text-[11px] text-slate-700 mt-1">
            Margin: {financeSummary.marginPct}% • HPP: {formatRupiah(financeSummary.totalHpp)}
          </p>
        </div>

        <div className="bg-white text-[#04132B] rounded-2xl p-5 shadow-sm border border-slate-200/70">
          <div className="flex items-center justify-between text-xs text-slate-600 font-semibold">
            <span>{L("Hutang & Piutang Aktif", "Active Debt & Receivable")}</span>
            <Wallet className="w-4 h-4 text-[#FF7A1A]" />
          </div>
          <div className="mt-1.5 space-y-1">
            <p className="text-xs font-bold text-emerald-700 flex justify-between">
              <span>{L("Piutang Pelanggan:", "Receivable:")}</span>
              <span>{formatRupiah(financeSummary.totalPiutang)}</span>
            </p>
            <p className="text-xs font-bold text-rose-700 flex justify-between">
              <span>{L("Utang Supplier:", "Payable:")}</span>
              <span>{formatRupiah(financeSummary.totalUtang)}</span>
            </p>
          </div>
        </div>
      </div>

      {/* Navigasi 5 Tab Laporan */}
      <div className="no-print flex flex-wrap items-center gap-2">
        {[
          { key: "mutasi", label: L("Mutasi Keuangan & Arus Kas", "Cash Flow & Ledger") },
          { key: "labarugi", label: L("Laba Rugi (Profit & Loss)", "Profit & Loss") },
          { key: "penjualan", label: L("Penjualan & Piutang", "Sales & Receivables") },
          { key: "pembelian", label: L("Pembelian & Utang", "Purchases & Payables") },
          { key: "stok", label: L("Mutasi & Valuasi Stok", "Stock Valuation") },
        ].map((tab) => (
          <button
            key={tab.key}
            type="button"
            onClick={() => setActiveTab(tab.key)}
            className={`px-4 py-2 rounded-xl text-xs font-bold transition cursor-pointer ${
              activeTab === tab.key
                ? "bg-[#FF7A1A] text-white shadow-xs"
                : "bg-white text-[#04132B] border border-slate-200 hover:bg-slate-50"
            }`}
          >
            {tab.label}
          </button>
        ))}
      </div>

      {/* Konten Tab */}
      <div className="printable-doc bg-white rounded-2xl p-5 shadow-sm border border-slate-200/70">
        {loading ? (
          <p className="text-xs text-slate-400 py-8 text-center">
            {L("Memuat data laporan...", "Loading report data...")}
          </p>
        ) : activeTab === "mutasi" ? (
          <div className="space-y-3">
            <div className="flex items-center justify-between">
              <h3 className="text-sm sm:text-base font-bold text-[#04132B]">
                {L("Mutasi Keuangan & Arus Kas (Kredit / Debit / Saldo)", "Financial Ledger & Cash Flow")}
              </h3>
              <span className="text-xs font-bold text-[#04132B]">
                {L("Arus Kas Bersih:", "Net Cash Flow:")}{" "}
                <span className={financeSummary.arusKasBersih >= 0 ? "text-emerald-700" : "text-red-600"}>
                  {formatRupiah(financeSummary.arusKasBersih)}
                </span>
              </span>
            </div>

            <div className="overflow-x-auto rounded-xl border border-slate-200/70">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="bg-slate-50 border-b border-slate-200 text-[11px] font-bold uppercase text-slate-600">
                    <th className="py-3 px-4">{L("Tanggal (WIB)", "Date")}</th>
                    <th className="py-3 px-4">{L("No. Ref", "Ref No.")}</th>
                    <th className="py-3 px-4">{L("Kategori & Keterangan", "Category & Notes")}</th>
                    <th className="py-3 px-4 text-right text-emerald-700">{L("Masuk (Kredit)", "Cash In")}</th>
                    <th className="py-3 px-4 text-right text-rose-700">{L("Keluar (Debit)", "Cash Out")}</th>
                    <th className="py-3 px-4 text-right">{L("Saldo Berjalan", "Balance")}</th>
                    <th className="no-print py-3 px-4 text-center">{L("Nota", "Doc")}</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 text-xs">
                  {mutasiRows.length === 0 ? (
                    <tr>
                      <td colSpan={7} className="py-8 text-center text-slate-400">
                        {L("Tidak ada mutasi keuangan pada periode ini.", "No financial mutations in this period.")}
                      </td>
                    </tr>
                  ) : (
                    mutasiRows.map((row) => (
                      <tr key={row.id} className="hover:bg-slate-50/80">
                        <td className="py-2.5 px-4 whitespace-nowrap text-slate-600">{row.tanggal}</td>
                        <td className="py-2.5 px-4 whitespace-nowrap font-bold text-[#04132B]">{row.refNo}</td>
                        <td className="py-2.5 px-4">
                          <div className="font-bold text-[#04132B]">{row.kategori}</div>
                          <div className="text-[11px] text-slate-500">{row.keterangan}</div>
                        </td>
                        <td className="py-2.5 px-4 text-right font-bold text-emerald-700 whitespace-nowrap">
                          {row.kredit > 0 ? `+${formatRupiah(row.kredit)}` : "-"}
                        </td>
                        <td className="py-2.5 px-4 text-right font-bold text-rose-700 whitespace-nowrap">
                          {row.debit > 0 ? `-${formatRupiah(row.debit)}` : "-"}
                        </td>
                        <td className="py-2.5 px-4 text-right font-extrabold text-[#04132B] whitespace-nowrap">
                          {formatRupiah(row.saldo)}
                        </td>
                        <td className="no-print py-2.5 px-4 text-center">
                          {row.rawDoc && (
                            <button
                              type="button"
                              onClick={() => openInvoicePreview(row.rawDoc.type, row.rawDoc.data)}
                              className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-slate-100 hover:bg-[#04132B] text-[#04132B] hover:text-white text-[11px] font-semibold cursor-pointer"
                            >
                              <Eye className="w-3 h-3" />
                              <span>{L("Nota", "View")}</span>
                            </button>
                          )}
                        </td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>
          </div>
        ) : activeTab === "labarugi" ? (
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            <div className="space-y-3">
              <h3 className="text-sm sm:text-base font-bold text-[#04132B]">
                {L("Laporan Laba Rugi (Profit & Loss)", "Profit & Loss Statement")}
              </h3>
              <div className="rounded-xl border border-slate-200 divide-y divide-slate-100 text-xs sm:text-sm">
                <div className="flex justify-between p-3.5">
                  <span className="text-slate-600">{L("Omzet Penjualan Kotor", "Gross Sales Revenue")}</span>
                  <span className="font-bold text-[#04132B]">{formatRupiah(financeSummary.omzetKotor)}</span>
                </div>
                <div className="flex justify-between p-3.5 text-rose-700">
                  <span>{L("Potongan Retur Penjualan", "Sales Returns Deduction")}</span>
                  <span className="font-bold">-{formatRupiah(financeSummary.totalReturJual)}</span>
                </div>
                <div className="flex justify-between p-3.5 bg-slate-50 font-bold text-[#04132B]">
                  <span>{L("Pendapatan Bersih", "Net Revenue")}</span>
                  <span>{formatRupiah(financeSummary.pendapatanBersih)}</span>
                </div>
                <div className="flex justify-between p-3.5 text-slate-600">
                  <span>{L("Harga Pokok Penjualan (HPP / Modal)", "Cost of Goods Sold (COGS)")}</span>
                  <span className="font-bold">-{formatRupiah(financeSummary.totalHpp)}</span>
                </div>
                <div className="flex justify-between p-4 bg-[#04132B] text-white rounded-b-xl font-extrabold">
                  <span>{L(`Laba Kotor (${financeSummary.marginPct}%)`, `Gross Profit (${financeSummary.marginPct}%)`)}</span>
                  <span className="text-[#FF7A1A]">{formatRupiah(financeSummary.labaKotor)}</span>
                </div>
              </div>
            </div>

            <div className="space-y-3">
              <h3 className="text-sm sm:text-base font-bold text-[#04132B]">
                {L("Rekap Per Metode Pembayaran", "Breakdown by Payment Method")}
              </h3>
              <div className="rounded-xl border border-slate-200 divide-y divide-slate-100 text-xs sm:text-sm">
                <div className="flex justify-between p-3.5">
                  <span className="text-slate-600">{L("Tunai (Cash)", "Cash")}</span>
                  <span className="font-bold text-[#04132B]">{formatRupiah(financeSummary.paymentBreakdown.cash)}</span>
                </div>
                <div className="flex justify-between p-3.5">
                  <span className="text-slate-600">Transfer Bank</span>
                  <span className="font-bold text-[#04132B]">{formatRupiah(financeSummary.paymentBreakdown.transfer)}</span>
                </div>
                <div className="flex justify-between p-3.5">
                  <span className="text-slate-600">QRIS</span>
                  <span className="font-bold text-[#04132B]">{formatRupiah(financeSummary.paymentBreakdown.qris)}</span>
                </div>
                <div className="flex justify-between p-3.5 text-amber-800 bg-amber-50/60">
                  <span className="font-semibold">{L("Kredit / Tempo (Piutang)", "Credit / Receivable")}</span>
                  <span className="font-bold">{formatRupiah(financeSummary.paymentBreakdown.credit)}</span>
                </div>
              </div>
            </div>
          </div>
        ) : activeTab === "penjualan" ? (
          <div className="space-y-3">
            <h3 className="text-sm sm:text-base font-bold text-[#04132B]">
              {L("Laporan Penjualan & Piutang Pelanggan", "Sales & Customer Receivables Report")} ({filteredSales.length})
            </h3>
            <div className="overflow-x-auto rounded-xl border border-slate-200/70">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="bg-slate-50 border-b border-slate-200 text-[11px] font-bold uppercase text-slate-600">
                    <th className="py-3 px-4">Invoice</th>
                    <th className="py-3 px-4">{L("Tanggal", "Date")}</th>
                    <th className="py-3 px-4">{L("Pelanggan", "Customer")}</th>
                    <th className="py-3 px-4 text-right">Total</th>
                    <th className="py-3 px-4 text-right">{L("Sisa Piutang", "Receivable")}</th>
                    <th className="py-3 px-4 text-center">Status</th>
                    <th className="no-print py-3 px-4 text-center">{L("Cetak", "Print")}</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 text-xs">
                  {filteredSales.map((t) => {
                    const total = Number(t.total_amount || 0);
                    const paid = Number(t.amount_paid || 0);
                    const sisa = t.status === "completed" ? 0 : Math.max(0, total - paid);
                    return (
                      <tr key={t.transaction_id} className="hover:bg-slate-50/80">
                        <td className="py-2.5 px-4 font-bold text-[#04132B]">{t.invoice_number}</td>
                        <td className="py-2.5 px-4 text-slate-600">{formatTanggalWib(t.transaction_date, true)}</td>
                        <td className="py-2.5 px-4">{t.customers?.customer_name || "Pelanggan Umum"}</td>
                        <td className="py-2.5 px-4 text-right font-bold">{formatRupiah(total)}</td>
                        <td className="py-2.5 px-4 text-right font-bold text-amber-700">{formatRupiah(sisa)}</td>
                        <td className="py-2.5 px-4 text-center">
                          <span className={`px-2 py-0.5 rounded-full text-[10px] font-bold ${t.status === "completed" ? "bg-emerald-50 text-emerald-700" : "bg-amber-50 text-amber-800"}`}>
                            {t.status === "completed" ? L("Lunas", "Paid") : L("Tempo", "Credit")}
                          </span>
                        </td>
                        <td className="no-print py-2.5 px-4 text-center">
                          <button
                            type="button"
                            onClick={() => openInvoicePreview("sale", t)}
                            className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-slate-100 hover:bg-[#04132B] text-[#04132B] hover:text-white text-[11px] font-semibold cursor-pointer"
                          >
                            <Printer className="w-3 h-3" />
                            <span>Invoice</span>
                          </button>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </div>
        ) : activeTab === "pembelian" ? (
          <div className="space-y-3">
            <h3 className="text-sm sm:text-base font-bold text-[#04132B]">
              {L("Laporan Pembelian & Utang Dagang Supplier", "Purchases & Supplier Payables Report")} ({filteredPurchases.length})
            </h3>
            <div className="overflow-x-auto rounded-xl border border-slate-200/70">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="bg-slate-50 border-b border-slate-200 text-[11px] font-bold uppercase text-slate-600">
                    <th className="py-3 px-4">No. PO</th>
                    <th className="py-3 px-4">{L("Tanggal", "Date")}</th>
                    <th className="py-3 px-4">Supplier</th>
                    <th className="py-3 px-4 text-right">Total</th>
                    <th className="py-3 px-4 text-right">{L("Sisa Hutang", "Payable")}</th>
                    <th className="py-3 px-4 text-center">Status</th>
                    <th className="no-print py-3 px-4 text-center">{L("Cetak", "Print")}</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 text-xs">
                  {filteredPurchases.map((p) => {
                    const total = Number(p.total_cost || 0);
                    const paid = Number(p.paid_amount || p.dp_amount || 0);
                    const sisa = p.status === "completed" ? 0 : Math.max(0, total - paid);
                    return (
                      <tr key={p.purchase_id} className="hover:bg-slate-50/80">
                        <td className="py-2.5 px-4 font-bold text-[#04132B]">{p.po_number}</td>
                        <td className="py-2.5 px-4 text-slate-600">{formatTanggalWib(p.purchase_date, true)}</td>
                        <td className="py-2.5 px-4">{p.suppliers?.supplier_name || "-"}</td>
                        <td className="py-2.5 px-4 text-right font-bold">{formatRupiah(total)}</td>
                        <td className="py-2.5 px-4 text-right font-bold text-rose-700">{formatRupiah(sisa)}</td>
                        <td className="py-2.5 px-4 text-center">
                          <span className={`px-2 py-0.5 rounded-full text-[10px] font-bold ${p.status === "completed" ? "bg-emerald-50 text-emerald-700" : "bg-amber-50 text-amber-800"}`}>
                            {p.status === "completed" ? L("Lunas", "Paid") : L("Tempo", "Credit")}
                          </span>
                        </td>
                        <td className="no-print py-2.5 px-4 text-center">
                          <button
                            type="button"
                            onClick={() => openInvoicePreview("purchase", p)}
                            className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-slate-100 hover:bg-[#04132B] text-[#04132B] hover:text-white text-[11px] font-semibold cursor-pointer"
                          >
                            <Printer className="w-3 h-3" />
                            <span>PO</span>
                          </button>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </div>
        ) : (
          <div className="space-y-4">
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              <div className="rounded-xl bg-slate-50 border border-slate-200 p-3.5">
                <p className="text-[11px] text-slate-500 flex items-center gap-1">
                  <Package className="w-3.5 h-3.5 text-[#FF7A1A]" />
                  <span>{L("Total Nilai Aset Modal", "Total Cost Asset Value")}</span>
                </p>
                <p className="text-lg font-extrabold text-[#04132B] mt-1">
                  {formatRupiah(stockValuation.nilaiModal)}
                </p>
                <p className="text-[11px] text-slate-500">
                  {stockValuation.totalUnitLayak} {L("unit layak", "sellable units")} •{" "}
                  {stockValuation.totalUnitRusak} {L("rusak", "damaged")}
                </p>
              </div>

              <div className="rounded-xl bg-slate-50 border border-slate-200 p-3.5">
                <p className="text-[11px] text-slate-500">{L("Estimasi Nilai Jual Gudang", "Est. Selling Value")}</p>
                <p className="text-lg font-extrabold text-emerald-700 mt-1">
                  {formatRupiah(stockValuation.estimasiJual)}
                </p>
              </div>

              <div className="rounded-xl bg-[#04132B] text-white p-3.5">
                <p className="text-[11px] text-slate-300">{L("Potensi Margin Stok", "Potential Stock Margin")}</p>
                <p className="text-lg font-extrabold text-[#FF7A1A] mt-1">
                  {formatRupiah(stockValuation.potensiLaba)}
                </p>
              </div>
            </div>

            <div className="overflow-x-auto rounded-xl border border-slate-200/70">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="bg-slate-50 border-b border-slate-200 text-[11px] font-bold uppercase text-slate-600">
                    <th className="py-3 px-4">SKU</th>
                    <th className="py-3 px-4">{L("Nama Barang", "Item Name")}</th>
                    <th className="py-3 px-4 text-center">{L("Layak", "Sellable")}</th>
                    <th className="py-3 px-4 text-center">{L("Rusak", "Damaged")}</th>
                    <th className="py-3 px-4 text-right">{L("Nilai Modal", "Cost Value")}</th>
                    <th className="py-3 px-4 text-right">{L("Est. Nilai Jual", "Sell Value")}</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 text-xs">
                  {stockValuation.items.map((item) => (
                    <tr key={item.product_id} className="hover:bg-slate-50/80">
                      <td className="py-2.5 px-4 font-bold text-[#04132B]">{item.sku}</td>
                      <td className="py-2.5 px-4 font-semibold">{item.nama}</td>
                      <td className="py-2.5 px-4 text-center font-bold">{item.stokLayak} {item.satuan}</td>
                      <td className="py-2.5 px-4 text-center text-red-600">{item.stokRusak}</td>
                      <td className="py-2.5 px-4 text-right">{formatRupiah(item.nilaiModal)}</td>
                      <td className="py-2.5 px-4 text-right font-bold text-emerald-700">{formatRupiah(item.estimasiJual)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        )}
      </div>

      {/* Modal Preview & Cetak Invoice/PO */}
      {previewDoc && (
        <div
          onClick={() => setPreviewDoc(null)}
          className="!mt-0 fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/40"
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="printable-receipt bg-white rounded-2xl w-full max-w-sm p-5 shadow-xl border border-slate-200 max-h-[90vh] overflow-y-auto"
          >
            <div className="text-center pb-3 border-b border-dashed border-slate-300 relative">
              <button
                type="button"
                onClick={() => setPreviewDoc(null)}
                className="no-print absolute right-0 top-0 p-1 rounded-lg text-slate-400 hover:text-slate-700 cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
              <p className="text-sm font-extrabold text-[#04132B] uppercase">MotoStock Spare Parts</p>
              <p className="text-[11px] text-slate-500">{previewDoc.title}</p>
              <p className="text-xs font-bold text-[#FF7A1A] mt-0.5">{previewDoc.refNo}</p>
            </div>
            <div className="mt-3 space-y-1 text-xs">
              <div className="flex justify-between">
                <span className="text-slate-500">{L("Tanggal", "Date")}</span>
                <span className="font-semibold">{previewDoc.date}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-slate-500">{previewDoc.partyLabel}</span>
                <span className="font-semibold">{previewDoc.party}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-slate-500">{L("Petugas", "Staff")}</span>
                <span className="font-semibold">{previewDoc.staff}</span>
              </div>
            </div>
            <div className="mt-3 pt-2.5 border-t border-dashed border-slate-300 space-y-2 text-xs">
              {previewDoc.items.map((i) => (
                <div key={i.id} className="flex justify-between gap-2">
                  <div>
                    <p className="font-bold text-[#04132B]">{i.nama}</p>
                    <p className="text-[11px] text-slate-500">{i.qty} x {formatRupiah(i.price)}</p>
                  </div>
                  <span className="font-bold">{formatRupiah(i.subtotal)}</span>
                </div>
              ))}
            </div>
            <div className="mt-3 pt-2.5 border-t border-dashed border-slate-300 text-xs space-y-1">
              <div className="flex justify-between font-extrabold text-sm text-[#04132B]">
                <span>Total</span>
                <span>{formatRupiah(previewDoc.total)}</span>
              </div>
              <div className="flex justify-between text-slate-600">
                <span>{L("Terbayar", "Paid")}</span>
                <span>{formatRupiah(previewDoc.paid)}</span>
              </div>
            </div>
            {previewDoc.isSale && (
              <div className="mt-3 rounded-lg bg-slate-100 border border-slate-200 px-3 py-2 text-center text-[10px] font-bold text-[#04132B]">
                {L(
                  "PERHATIAN: Barang yang sudah dibeli TIDAK dapat dikembalikan.",
                  "NOTICE: Purchased items CANNOT be returned.",
                )}
              </div>
            )}
            <div className="mt-3 flex justify-center">
              <BarcodeSvg value={previewDoc.refNo} height={36} />
            </div>
            <div className="no-print mt-4 flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setPreviewDoc(null)}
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
                <span>{L("Cetak", "Print")}</span>
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}