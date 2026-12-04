import { useEffect, useMemo, useState } from "react";
import {
  Download,
  Printer,
  Search,
  Wrench,
  ChevronLeft,
  ChevronRight,
} from "lucide-react";
import { toast } from "sonner";
import api from "../api/axios";
import { useInventory } from "../context/useInventory";
import { useSettings } from "../context/useSettings";
import { formatTanggalWib } from "../utils/dateWib";

const typeFilters = ["Semua", "Masuk", "Keluar", "Return"];
const ITEMS_PER_PAGE = 6;

const formatRupiah = (val) =>
  `Rp ${Number(val || 0).toLocaleString("id-ID")}`;

const getCardBadgeClass = (tipeKey) => {
  switch (tipeKey) {
    case "Masuk":
      return "bg-emerald-50 text-emerald-700 ring-1 ring-emerald-200";
    case "Keluar":
      return "bg-sky-50 text-sky-700 ring-1 ring-sky-200";
    default:
      return "bg-rose-50 text-rose-700 ring-1 ring-rose-200";
  }
};

const getKondisiBadgeClass = (kondisi) => {
  const lower = kondisi.toLowerCase();
  if (lower.includes("rusak") || lower.includes("damaged")) {
    return "bg-red-50 text-red-700 ring-1 ring-red-200";
  }
  return "bg-emerald-50 text-emerald-700 ring-1 ring-emerald-200";
};

export default function BuktiTransaksi() {
  const { barangList } = useInventory();
  const { settings } = useSettings();

  const isEnglish = settings?.system_language?.startsWith("English");
  const L = (id, en) => (isEnglish ? en : id);

  const [rawData, setRawData] = useState({
    purchases: [],
    sales: [],
    returns: [],
  });
  const [searchQuery, setSearchQuery] = useState("");
  const [selectedType, setSelectedType] = useState("Semua");
  const [selectedId, setSelectedId] = useState("");
  const [currentPage, setCurrentPage] = useState(1);

  const tipeBySku = useMemo(() => {
    const map = {};
    for (const b of barangList) {
      map[b.sku] = b.tipeMotor || "Universal";
    }
    return map;
  }, [barangList]);

  useEffect(() => {
    const loadAllBukti = async () => {
      try {
        const [purRes, trxRes, retRes] = await Promise.all([
          api.get("/purchases"),
          api.get("/transactions"),
          api.get("/returns"),
        ]);
        setRawData({
          purchases: purRes.data?.data || [],
          sales: trxRes.data?.data || [],
          returns: retRes.data?.data || [],
        });
      } catch (error) {
        toast.error(
          error.response?.data?.message ||
            (settings?.system_language?.startsWith("English")
              ? "Failed to load transaction receipts."
              : "Gagal memuat bukti transaksi."),
        );
      }
    };
    loadAllBukti();
  }, [settings?.system_language]);

  const docs = useMemo(() => {
    const purchases = rawData.purchases.map((p) => {
      const details = p.purchase_details || [];
      const totalQty = details.reduce(
        (s, d) => s + Number(d.quantity_in || 0),
        0,
      );
      const waktu = formatTanggalWib(p.purchase_date, true);
      return {
        id: `in-${p.purchase_id}`,
        sortTime: new Date(p.purchase_date).getTime(),
        noTransaksi: p.po_number,
        tipeKey: "Masuk",
        tipeLabel: isEnglish ? "Inbound" : "Masuk",
        ringkasanJenis: isEnglish
          ? "Inbound • Supplier Restock"
          : "Masuk • Restock Supplier",
        waktuSingkat: waktu,
        footerSingkat: `${details.length} ${isEnglish ? "Items" : "Item"} (${totalQty} ${isEnglish ? "Units" : "Unit"}) • ${formatRupiah(p.total_cost)}`,
        judulDokumen: isEnglish
          ? "INBOUND TRANSACTION RECEIPT"
          : "BUKTI TRANSAKSI MASUK",
        tanggalWaktuLengkap: waktu,
        pihakTerkait: p.suppliers?.supplier_name || "-",
        jenisTransaksiLengkap: isEnglish
          ? "Inbound (Purchase / Restock)"
          : "Masuk (Pembelian / Restock)",
        petugas: p.users?.full_name || p.users?.username || "-",
        items: details.map((d, idx) => ({
          no: idx + 1,
          sku: d.products?.sku_code || "-",
          nama: d.products?.product_name || "-",
          tipeMotor:
            tipeBySku[d.products?.sku_code] ||
            (isEnglish ? "Spare Part" : "Suku Cadang"),
          qty: `${d.quantity_in} ${d.products?.unit || "Unit"}`,
          kondisi: isEnglish ? "New / Sellable" : "Baru / Layak",
        })),
        totalLabel: `Total: ${totalQty} ${isEnglish ? "Units" : "Unit"} (${formatRupiah(p.total_cost)})`,
        kondisiAkhir: isEnglish
          ? "Warehouse Verified"
          : "Terverifikasi Gudang",
      };
    });

    const sales = rawData.sales.map((t) => {
      const details = t.transaction_details || [];
      const totalQty = details.reduce(
        (s, d) => s + Number(d.quantity || 0),
        0,
      );
      const waktu = formatTanggalWib(t.transaction_date, true);
      return {
        id: `out-${t.transaction_id}`,
        sortTime: new Date(t.transaction_date).getTime(),
        noTransaksi: t.invoice_number,
        tipeKey: "Keluar",
        tipeLabel: isEnglish ? "Outbound" : "Keluar",
        ringkasanJenis: isEnglish
          ? "Outbound • Direct Sale"
          : "Keluar • Penjualan Langsung",
        waktuSingkat: waktu,
        footerSingkat: `${details.length} ${isEnglish ? "Items" : "Item"} (${totalQty} ${isEnglish ? "Units" : "Unit"}) • ${formatRupiah(t.total_amount)}`,
        judulDokumen: isEnglish
          ? "OUTBOUND TRANSACTION RECEIPT"
          : "BUKTI TRANSAKSI KELUAR",
        tanggalWaktuLengkap: waktu,
        pihakTerkait:
          t.customers?.customer_name ||
          (isEnglish ? "Walk-in Customer" : "Pelanggan Umum"),
        jenisTransaksiLengkap: isEnglish
          ? "Outbound (Sales / Dispatch)"
          : "Keluar (Penjualan / Pengambilan)",
        petugas: t.users?.full_name || t.users?.username || "-",
        items: details.map((d, idx) => ({
          no: idx + 1,
          sku: d.products?.sku_code || "-",
          nama: d.products?.product_name || "-",
          tipeMotor:
            tipeBySku[d.products?.sku_code] ||
            (isEnglish ? "Spare Part" : "Suku Cadang"),
          qty: `${d.quantity} ${d.products?.unit || "Unit"}`,
          kondisi: isEnglish ? "New / Sellable" : "Baru / Layak",
        })),
        totalLabel: `Total: ${totalQty} ${isEnglish ? "Units" : "Unit"} (${formatRupiah(t.total_amount)})`,
        kondisiAkhir: isEnglish
          ? "Complete & Sealed"
          : "Lengkap & Segel Baik",
      };
    });

    const returns = rawData.returns.map((r) => {
      const details = r.return_details || [];
      const totalQty = details.reduce(
        (s, d) => s + Number(d.quantity_returned || 0),
        0,
      );
      const hasDamaged = details.some((d) => d.item_condition !== "good");
      const waktu = formatTanggalWib(r.return_date, true);
      return {
        id: `rtn-${r.return_id}`,
        sortTime: new Date(r.return_date).getTime(),
        noTransaksi: r.return_number,
        tipeKey: "Return",
        tipeLabel: "Return",
        ringkasanJenis: hasDamaged
          ? isEnglish
            ? "Return • Quarantine / Damaged"
            : "Return • Karantina / Rusak"
          : isEnglish
            ? "Return • Sellable"
            : "Return • Layak Jual",
        waktuSingkat: waktu,
        footerSingkat: `${details.length} ${isEnglish ? "Items" : "Item"} (${totalQty} ${isEnglish ? "Units" : "Unit"}) • ${
          hasDamaged
            ? isEnglish
              ? "Damaged Item"
              : "Barang Rusak"
            : isEnglish
              ? "Sellable"
              : "Layak Jual"
        }`,
        judulDokumen: isEnglish
          ? "ITEM RETURN RECEIPT"
          : "BUKTI RETURN BARANG",
        tanggalWaktuLengkap: waktu,
        pihakTerkait:
          r.transactions?.invoice_number || `TRX-${r.transaction_id}`,
        jenisTransaksiLengkap: isEnglish
          ? "Return (Item Return)"
          : "Return (Pengembalian Barang)",
        petugas: r.users?.full_name || "-",
        items: details.map((d, idx) => ({
          no: idx + 1,
          sku: d.products?.sku_code || "-",
          nama: d.products?.product_name || "-",
          tipeMotor:
            tipeBySku[d.products?.sku_code] ||
            (isEnglish ? "Spare Part" : "Suku Cadang"),
          qty: `${d.quantity_returned} ${d.products?.unit || "Unit"}`,
          kondisi:
            d.item_condition === "good"
              ? isEnglish
                ? "Sellable"
                : "Layak Jual"
              : isEnglish
                ? "Damaged / Defective"
                : "Rusak / Cacat",
        })),
        totalLabel: `Total: ${totalQty} ${isEnglish ? "Units" : "Unit"}`,
        kondisiAkhir: hasDamaged
          ? isEnglish
            ? "Separated to Damaged Category"
            : "Dipisah ke Kategori Rusak"
          : isEnglish
            ? "Returned to Sellable Stock"
            : "Masuk ke Stok Layak Jual",
      };
    });

    return [...purchases, ...sales, ...returns].sort(
      (a, b) => b.sortTime - a.sortTime,
    );
  }, [rawData, tipeBySku, isEnglish]);

  const filteredList = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return docs.filter((item) => {
      const matchType =
        selectedType === "Semua" ||
        item.tipeKey.toLowerCase() === selectedType.toLowerCase();
      const matchQuery =
        !q ||
        item.noTransaksi.toLowerCase().includes(q) ||
        item.pihakTerkait.toLowerCase().includes(q) ||
        item.petugas.toLowerCase().includes(q) ||
        item.items.some(
          (brg) =>
            brg.nama.toLowerCase().includes(q) ||
            brg.sku.toLowerCase().includes(q),
        );
      return matchType && matchQuery;
    });
  }, [docs, searchQuery, selectedType]);

  const totalPages = Math.max(
    1,
    Math.ceil(filteredList.length / ITEMS_PER_PAGE),
  );
  const safePage = Math.min(currentPage, totalPages);
  const paginatedList = useMemo(() => {
    const start = (safePage - 1) * ITEMS_PER_PAGE;
    return filteredList.slice(start, start + ITEMS_PER_PAGE);
  }, [filteredList, safePage]);

  const activeBukti = useMemo(() => {
    if (filteredList.length === 0) return null;
    return (
      filteredList.find((item) => item.id === selectedId) || filteredList[0]
    );
  }, [filteredList, selectedId]);

  const handlePrintBukti = () => {
    if (!activeBukti) {
      toast.error(
        L(
          "Pilih bukti transaksi terlebih dahulu.",
          "Please select a transaction receipt first.",
        ),
      );
      return;
    }
    window.print();
  };

  const handleDownloadPdf = () => {
    if (!activeBukti) {
      toast.error(
        L(
          "Pilih bukti transaksi terlebih dahulu.",
          "Please select a transaction receipt first.",
        ),
      );
      return;
    }
    toast.success(
      L(
        `Menyiapkan dokumen bukti ${activeBukti.noTransaksi} untuk dicetak / disimpan sebagai PDF.`,
        `Preparing receipt document ${activeBukti.noTransaksi} to print / save as PDF.`,
      ),
    );
    window.print();
  };

  const getTypeFilterLabel = (type) => {
    if (type === "Semua") return L("Semua", "All");
    if (type === "Masuk") return L("Masuk", "Inbound");
    if (type === "Keluar") return L("Keluar", "Outbound");
    return "Return";
  };

  return (
    <div className="space-y-4">
      {/* Baris Filter Atas */}
      <div className="flex flex-col xl:flex-row xl:items-center xl:justify-between gap-3">
        <div className="flex flex-wrap items-center gap-2.5">
          <div className="relative w-52 sm:w-64">
            <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => {
                setSearchQuery(e.target.value);
                setCurrentPage(1);
              }}
              placeholder={L(
                "Cari no. transaksi, SKU, petugas...",
                "Search trx no., SKU, staff...",
              )}
              aria-label={L(
                "Cari nomor transaksi",
                "Search transaction number",
              )}
              className="w-full pl-9 pr-4 py-1.5 rounded-full bg-white border border-slate-300 text-xs text-slate-700 placeholder-slate-400 shadow-2xs focus:outline-none focus:border-[#FF7A1A]"
            />
          </div>

          <span className="text-xs font-bold text-[#04132B] ml-1">
            {L("Filter Tipe:", "Type Filter:")}
          </span>

          {typeFilters.map((type) => {
            const isActive = selectedType === type;
            return (
              <button
                key={type}
                type="button"
                onClick={() => {
                  setSelectedType(type);
                  setCurrentPage(1);
                }}
                className={`px-4 py-1.5 rounded-full text-xs font-semibold transition cursor-pointer ${
                  isActive
                    ? "bg-[#FF7A1A] text-white shadow-2xs"
                    : "bg-white text-[#04132B] border border-slate-200 hover:bg-slate-50"
                }`}
              >
                {getTypeFilterLabel(type)}
              </button>
            );
          })}
        </div>

        <button
          type="button"
          onClick={handleDownloadPdf}
          className="inline-flex items-center justify-center bg-[#04132B] hover:bg-[#0b234d] text-white font-semibold text-xs px-5 py-2 rounded-xl shadow-xs transition cursor-pointer self-start xl:self-auto"
        >
          {L("Cetak / Unduh PDF", "Print / Download PDF")}
        </button>
      </div>

      {/* Konten Utama 2 Kolom */}
      <div className="grid grid-cols-1 xl:grid-cols-12 gap-4">
        {/* Kiri: Daftar Bukti Transaksi */}
        <div className="xl:col-span-5 bg-white rounded-2xl p-4 sm:p-5 shadow-sm border border-slate-200/70 space-y-3">
          <div className="flex items-center justify-between gap-2 mb-1">
            <h2 className="text-sm sm:text-base font-bold text-[#04132B]">
              {L("Daftar Bukti Transaksi", "Transaction Receipts List")}
            </h2>
            <span className="text-xs text-slate-500">
              {filteredList.length} {L("dokumen", "documents")}
            </span>
          </div>

          {paginatedList.length === 0 ? (
            <div className="rounded-xl border border-dashed border-slate-200 p-6 text-center text-xs sm:text-sm text-slate-500">
              {L(
                "Tidak ada bukti transaksi yang cocok dengan pencarian atau filter.",
                "No transaction receipts match your search or filter.",
              )}
            </div>
          ) : (
            <div className="space-y-3">
              {paginatedList.map((item) => {
                const isSelected = activeBukti?.id === item.id;
                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => setSelectedId(item.id)}
                    className={`w-full text-left rounded-xl p-3.5 border transition cursor-pointer ${
                      isSelected
                        ? "bg-[#FDEFE4] border-[#FF7A1A] shadow-2xs"
                        : "bg-white border-slate-200 hover:bg-slate-50/90"
                    }`}
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-xs sm:text-sm font-extrabold text-[#04132B]">
                        {item.noTransaksi}
                      </span>
                      <span
                        className={`px-2.5 py-0.5 rounded-full text-[11px] font-bold ${getCardBadgeClass(
                          item.tipeKey,
                        )}`}
                      >
                        {item.tipeLabel}
                      </span>
                    </div>

                    <p className="text-[11px] font-medium text-slate-600 mt-1">
                      {item.ringkasanJenis}
                    </p>
                    <p className="text-[11px] text-slate-500">
                      {item.waktuSingkat}
                    </p>

                    <div className="mt-2.5 pt-2 border-t border-slate-200/70 flex items-center justify-between text-[11px] font-semibold text-slate-700">
                      <span>{item.footerSingkat}</span>
                    </div>
                  </button>
                );
              })}
            </div>
          )}

          {totalPages > 1 && (
            <div className="pt-2 flex items-center justify-between text-xs text-slate-600">
              <span>
                {L("Hal.", "Page")}{" "}
                <strong className="text-[#04132B]">{safePage}</strong> /{" "}
                {totalPages}
              </span>
              <div className="flex items-center gap-1.5">
                <button
                  type="button"
                  disabled={safePage <= 1}
                  onClick={() => setCurrentPage((p) => Math.max(1, p - 1))}
                  className="p-1.5 rounded-lg border border-slate-200 hover:bg-slate-50 disabled:opacity-40 cursor-pointer"
                >
                  <ChevronLeft className="w-3.5 h-3.5" />
                </button>
                <button
                  type="button"
                  disabled={safePage >= totalPages}
                  onClick={() =>
                    setCurrentPage((p) => Math.min(totalPages, p + 1))
                  }
                  className="p-1.5 rounded-lg border border-slate-200 hover:bg-slate-50 disabled:opacity-40 cursor-pointer"
                >
                  <ChevronRight className="w-3.5 h-3.5" />
                </button>
              </div>
            </div>
          )}
        </div>

        {/* Kanan: Pratinjau Bukti Transaksi */}
        <div className="xl:col-span-7 bg-white rounded-2xl p-4 sm:p-5 shadow-sm border border-slate-200/70 flex flex-col justify-between">
          <div>
            <h2 className="text-sm sm:text-base font-bold text-[#04132B] mb-3">
              {L("Pratinjau Bukti Transaksi", "Transaction Receipt Preview")}
            </h2>

            {activeBukti ? (
              <div className="printable-doc rounded-xl border border-slate-200 bg-[#FAFAFB] p-4 sm:p-5 space-y-4">
                <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 pb-3.5 border-b border-slate-200">
                  <div className="flex items-center gap-3">
                    <div className="w-11 h-11 rounded-full bg-[#04132B] text-[#FF7A1A] flex items-center justify-center shrink-0">
                      <Wrench className="w-5 h-5" />
                    </div>
                    <div>
                      <p className="text-sm font-extrabold text-[#04132B] leading-tight">
                        MotoStock
                      </p>
                      <p className="text-[11px] text-slate-500">
                        {L(
                          "Sistem Manajemen Stok Suku Cadang",
                          "Spare Parts Inventory Management System",
                        )}
                      </p>
                    </div>
                  </div>

                  <div className="sm:text-right">
                    <p className="text-[10px] font-bold uppercase tracking-wider text-slate-500">
                      {activeBukti.judulDokumen}
                    </p>
                    <p className="text-sm sm:text-base font-extrabold text-[#04132B]">
                      {activeBukti.noTransaksi}
                    </p>
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-x-6 gap-y-2 text-xs bg-white rounded-lg p-3 border border-slate-200/70">
                  <div>
                    <span className="text-slate-500 block text-[11px]">
                      {L("Tanggal & Waktu (WIB)", "Date & Time (WIB)")}
                    </span>
                    <span className="font-bold text-[#04132B]">
                      {activeBukti.tanggalWaktuLengkap}
                    </span>
                  </div>

                  <div>
                    <span className="text-slate-500 block text-[11px]">
                      {L(
                        "Pihak Terkait / Referensi",
                        "Related Party / Reference",
                      )}
                    </span>
                    <span className="font-bold text-[#04132B]">
                      {activeBukti.pihakTerkait}
                    </span>
                  </div>

                  <div>
                    <span className="text-slate-500 block text-[11px]">
                      {L("Jenis Transaksi", "Transaction Type")}
                    </span>
                    <span className="font-bold text-[#04132B]">
                      {activeBukti.jenisTransaksiLengkap}
                    </span>
                  </div>

                  <div>
                    <span className="text-slate-500 block text-[11px]">
                      {L("Petugas", "Staff")}
                    </span>
                    <span className="font-bold text-[#04132B]">
                      {activeBukti.petugas}
                    </span>
                  </div>
                </div>

                <div className="overflow-x-auto rounded-lg border border-slate-200/80 bg-white">
                  <table className="w-full text-left border-collapse">
                    <thead>
                      <tr className="bg-slate-50/90 border-b border-slate-200/80 text-[10px] font-bold uppercase tracking-wider text-slate-600">
                        <th className="py-2.5 px-3 text-center">No</th>
                        <th className="py-2.5 px-3">SKU</th>
                        <th className="py-2.5 px-3">
                          {L("Nama Suku Cadang", "Spare Part Name")}
                        </th>
                        <th className="py-2.5 px-3">
                          {L("Tipe Motor", "Vehicle Type")}
                        </th>
                        <th className="py-2.5 px-3 text-center">Qty</th>
                        <th className="py-2.5 px-3 text-center">
                          {L("Kondisi / Keterangan", "Condition / Notes")}
                        </th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100 text-xs text-slate-700">
                      {activeBukti.items.map((brg) => (
                        <tr
                          key={`${activeBukti.id}-${brg.no}`}
                          className="hover:bg-slate-50/80 transition-colors"
                        >
                          <td className="py-2.5 px-3 text-center font-medium text-slate-500">
                            {brg.no}
                          </td>
                          <td className="py-2.5 px-3 whitespace-nowrap">
                            <span className="inline-block px-2 py-0.5 rounded bg-slate-100 text-[11px] font-bold text-[#04132B]">
                              {brg.sku}
                            </span>
                          </td>
                          <td className="py-2.5 px-3 font-semibold text-[#04132B]">
                            {brg.nama}
                          </td>
                          <td className="py-2.5 px-3 text-slate-600 whitespace-nowrap">
                            {brg.tipeMotor}
                          </td>
                          <td className="py-2.5 px-3 text-center font-bold text-[#04132B] whitespace-nowrap">
                            {brg.qty}
                          </td>
                          <td className="py-2.5 px-3 text-center whitespace-nowrap">
                            <span
                              className={`inline-block px-2.5 py-0.5 rounded-full text-[11px] font-semibold ${getKondisiBadgeClass(
                                brg.kondisi,
                              )}`}
                            >
                              {brg.kondisi}
                            </span>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>

                <div className="flex flex-col items-end text-right pt-1">
                  <p className="text-sm font-extrabold text-[#04132B]">
                    {activeBukti.totalLabel}
                  </p>
                  <p className="text-xs text-slate-600 mt-0.5">
                    {L("Kondisi:", "Condition:")}{" "}
                    <strong className="font-bold text-[#04132B]">
                      {activeBukti.kondisiAkhir}
                    </strong>
                  </p>
                </div>
              </div>
            ) : (
              <div className="rounded-xl border border-dashed border-slate-200 p-8 text-center text-xs sm:text-sm text-slate-500">
                {L(
                  "Tidak ada bukti transaksi yang dipilih.",
                  "No transaction receipt selected.",
                )}
              </div>
            )}
          </div>

          <div className="no-print mt-4 flex flex-wrap items-center justify-end gap-3">
            <button
              type="button"
              onClick={handlePrintBukti}
              className="inline-flex items-center gap-2 bg-[#FF7A1A] hover:bg-[#e5680e] text-white font-semibold text-xs px-5 py-2.5 rounded-xl shadow-xs transition cursor-pointer"
            >
              <Printer className="w-4 h-4" />
              <span>{L("Cetak Bukti", "Print Receipt")}</span>
            </button>

            <button
              type="button"
              onClick={handleDownloadPdf}
              className="inline-flex items-center gap-2 bg-[#04132B] hover:bg-[#0b234d] text-white font-semibold text-xs px-5 py-2.5 rounded-xl shadow-xs transition cursor-pointer"
            >
              <Download className="w-4 h-4" />
              <span>{L("Unduh PDF", "Download PDF")}</span>
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}