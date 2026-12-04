import { useEffect, useMemo, useState } from "react";
import { Link } from "react-router-dom";
import {
  Search,
  Plus,
  Eye,
  Printer,
  X,
  ChevronLeft,
  ChevronRight,
} from "lucide-react";
import { toast } from "sonner";
import api from "../api/axios";
import { useSettings } from "../context/useSettings";
import { formatTanggalWib } from "../utils/dateWib";

const ITEMS_PER_PAGE = 10;
const formatRupiah = (val) =>
  `Rp ${Math.round(Number(val || 0)).toLocaleString("id-ID")}`;

export default function RiwayatReturn() {
  const { settings } = useSettings();
  const isEnglish = settings?.system_language?.startsWith("English");
  const L = (id, en) => (isEnglish ? en : id);

  const [rawReturns, setRawReturns] = useState([]);
  const [sourceFilter, setSourceFilter] = useState("ALL"); // ALL | sale | purchase
  const [searchQuery, setSearchQuery] = useState("");
  const [currentPage, setCurrentPage] = useState(1);
  const [activeBukti, setActiveBukti] = useState(null);

  useEffect(() => {
    const loadReturns = async () => {
      try {
        const res = await api.get("/returns");
        setRawReturns(res.data?.data || []);
      } catch (error) {
        toast.error(
          error.response?.data?.message ||
            (settings?.system_language?.startsWith("English")
              ? "Failed to load return history."
              : "Gagal memuat riwayat return."),
        );
      }
    };
    loadReturns();
  }, [settings?.system_language]);

  const rows = useMemo(() => {
    return rawReturns.map((r) => {
      const details = r.return_details || [];
      const first = details[0];
      const totalQty = details.reduce(
        (s, d) => s + Number(d.quantity_returned || 0),
        0,
      );
      const source = r.return_source || "sale";
      const refNo =
        source === "purchase"
          ? r.purchases?.po_number || "-"
          : r.transactions?.invoice_number || "-";
      const pihakTerkait =
        source === "purchase"
          ? r.purchases?.suppliers?.supplier_name || "-"
          : r.transactions?.customers?.customer_name ||
            (isEnglish ? "Walk-in Customer" : "Pelanggan Umum");

      return {
        id: r.return_id,
        noReturn: r.return_number,
        source,
        resolution: r.resolution_type || "refund",
        refNo,
        pihakTerkait,
        tanggal: formatTanggalWib(r.return_date, true),
        namaBarang: first?.products?.product_name || "-",
        sku: first?.products?.sku_code || "-",
        qty: `${totalQty} ${first?.products?.unit || "Unit"}`,
        kondisi: first?.item_condition || "good",
        totalRefund: Number(r.total_refund || 0),
        alasan: r.return_reason || "-",
        petugas: r.users?.full_name || r.users?.username || "-",
      };
    });
  }, [rawReturns, isEnglish]);

  const filteredRows = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return rows.filter((r) => {
      const matchSource = sourceFilter === "ALL" || r.source === sourceFilter;
      const matchQuery =
        !q ||
        r.noReturn.toLowerCase().includes(q) ||
        r.refNo.toLowerCase().includes(q) ||
        r.namaBarang.toLowerCase().includes(q) ||
        r.pihakTerkait.toLowerCase().includes(q);
      return matchSource && matchQuery;
    });
  }, [rows, sourceFilter, searchQuery]);

  const totalPages = Math.max(1, Math.ceil(filteredRows.length / ITEMS_PER_PAGE));
  const safePage = Math.min(currentPage, totalPages);
  const paginatedRows = useMemo(() => {
    const start = (safePage - 1) * ITEMS_PER_PAGE;
    return filteredRows.slice(start, start + ITEMS_PER_PAGE);
  }, [filteredRows, safePage]);

  return (
    <div className="space-y-4">
      <div className="bg-white rounded-2xl p-5 shadow-sm border border-slate-200/70">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3 mb-4">
          <div className="flex flex-wrap items-center gap-2">
            {[
              { key: "ALL", label: L("Semua Return", "All Returns") },
              { key: "sale", label: L("Retur Penjualan", "Sales Return") },
              { key: "purchase", label: L("Retur Pembelian", "Purchase Return") },
            ].map((tab) => (
              <button
                key={tab.key}
                type="button"
                onClick={() => {
                  setSourceFilter(tab.key);
                  setCurrentPage(1);
                }}
                className={`px-3.5 py-1.5 rounded-full text-xs font-semibold transition cursor-pointer ${
                  sourceFilter === tab.key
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
                  "Cari kode return, SKU, pihak terkait...",
                  "Search return no., SKU, party...",
                )}
                className="w-full pl-9 pr-4 py-1.5 rounded-full bg-slate-50 border border-slate-200 text-xs sm:text-sm text-slate-700 placeholder-slate-400 focus:outline-none focus:border-[#FF7A1A]"
              />
            </div>

            <Link
              to="/return-barang"
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-[#FF7A1A] hover:bg-[#e5680e] text-white text-xs font-semibold shadow-xs transition shrink-0"
            >
              <Plus className="w-4 h-4" />
              <span>{L("Form Return Baru", "New Return Form")}</span>
            </Link>
          </div>
        </div>

        <div className="overflow-x-auto rounded-xl border border-slate-200/70">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="bg-slate-50/90 border-b border-slate-200/70 text-[11px] font-bold uppercase tracking-wider text-slate-600">
                <th className="py-3 px-4">{L("Kode Return", "Return Code")}</th>
                <th className="py-3 px-4">{L("Jenis & Ref", "Type & Ref")}</th>
                <th className="py-3 px-4">{L("Barang", "Item")}</th>
                <th className="py-3 px-4 text-center">{L("Kondisi", "Condition")}</th>
                <th className="py-3 px-4 text-center">{L("Resolusi", "Resolution")}</th>
                <th className="py-3 px-4 text-center">{L("Tanggal (WIB)", "Date")}</th>
                <th className="py-3 px-4 text-center">{L("Bukti", "Note")}</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 text-xs sm:text-sm text-slate-700">
              {paginatedRows.length === 0 ? (
                <tr>
                  <td colSpan={7} className="py-8 text-center text-xs text-slate-500">
                    {L("Belum ada data return barang.", "No return records found.")}
                  </td>
                </tr>
              ) : (
                paginatedRows.map((row) => (
                  <tr key={row.id} className="hover:bg-slate-50/90 transition-colors">
                    <td className="py-3 px-4 whitespace-nowrap">
                      <span className="inline-block px-2.5 py-0.5 rounded-md bg-slate-100 text-xs font-bold text-[#04132B]">
                        {row.noReturn}
                      </span>
                    </td>
                    <td className="py-3 px-4 whitespace-nowrap">
                      <div className="text-xs font-bold text-[#04132B]">
                        {row.source === "purchase"
                          ? L("Retur Pembelian", "Purchase Return")
                          : L("Retur Penjualan", "Sales Return")}
                      </div>
                      <div className="text-[11px] text-slate-500">
                        {row.refNo} • {row.pihakTerkait}
                      </div>
                    </td>
                    <td className="py-3 px-4">
                      <div className="font-semibold text-[#04132B]">{row.namaBarang}</div>
                      <div className="text-[11px] text-slate-500">
                        {row.sku} • {row.qty}
                      </div>
                    </td>
                    <td className="py-3 px-4 text-center whitespace-nowrap">
                      <span
                        className={`inline-block px-2.5 py-0.5 rounded-full text-[11px] font-bold ${
                          row.kondisi === "good"
                            ? "bg-emerald-50 text-emerald-700 ring-1 ring-emerald-200"
                            : "bg-red-50 text-red-700 ring-1 ring-red-200"
                        }`}
                      >
                        {row.kondisi === "good"
                          ? L("Layak Jual", "Sellable")
                          : L("Rusak / Cacat", "Damaged")}
                      </span>
                    </td>
                    <td className="py-3 px-4 text-center whitespace-nowrap">
                      <span
                        className={`inline-block px-2.5 py-0.5 rounded-full text-[11px] font-bold ${
                          row.resolution === "replace"
                            ? "bg-sky-50 text-sky-700 ring-1 ring-sky-200"
                            : "bg-amber-50 text-amber-800 ring-1 ring-amber-200"
                        }`}
                      >
                        {row.resolution === "replace"
                          ? L("Ganti Barang", "Replaced")
                          : `Refund (${formatRupiah(row.totalRefund)})`}
                      </span>
                    </td>
                    <td className="py-3 px-4 text-center text-xs text-slate-600 whitespace-nowrap">
                      {row.tanggal}
                    </td>
                    <td className="py-3 px-4 text-center whitespace-nowrap">
                      <button
                        type="button"
                        onClick={() => setActiveBukti(row)}
                        className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg text-xs font-semibold bg-slate-50 hover:bg-[#04132B] text-[#04132B] hover:text-white ring-1 ring-slate-200 cursor-pointer"
                      >
                        <Eye className="w-3.5 h-3.5" />
                        <span>{L("Lihat", "View")}</span>
                      </button>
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

      {activeBukti && (
        <div
          onClick={() => setActiveBukti(null)}
          className="!mt-0 fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/40"
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="printable-receipt bg-white rounded-2xl w-full max-w-md p-5 shadow-xl border border-slate-200"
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
                {activeBukti.source === "purchase"
                  ? L("BUKTI RETUR PEMBELIAN", "PURCHASE RETURN NOTE")
                  : L("BUKTI RETUR PENJUALAN", "SALES RETURN NOTE")}
              </p>
              <p className="text-xs font-bold text-[#FF7A1A]">{activeBukti.noReturn}</p>
            </div>
            <div className="mt-3 space-y-1.5 text-xs">
              <div className="flex justify-between">
                <span className="text-slate-500">{L("Referensi", "Reference")}</span>
                <span className="font-bold text-[#04132B]">{activeBukti.refNo}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-slate-500">{L("Pihak Terkait", "Party")}</span>
                <span className="font-semibold text-slate-800">{activeBukti.pihakTerkait}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-slate-500">{L("Barang", "Item")}</span>
                <span className="font-semibold text-slate-800">
                  {activeBukti.namaBarang} ({activeBukti.qty})
                </span>
              </div>
              <div className="flex justify-between">
                <span className="text-slate-500">{L("Resolusi", "Resolution")}</span>
                <span className="font-bold text-[#04132B]">
                  {activeBukti.resolution === "replace"
                    ? L("Ganti Barang Baru", "Item Replacement")
                    : `Refund (${formatRupiah(activeBukti.totalRefund)})`}
                </span>
              </div>
              <div className="pt-1.5 border-t border-dashed border-slate-300">
                <span className="text-slate-500 block">{L("Alasan:", "Reason:")}</span>
                <span className="text-slate-700">{activeBukti.alasan}</span>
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
                <span>{L("Cetak", "Print")}</span>
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}