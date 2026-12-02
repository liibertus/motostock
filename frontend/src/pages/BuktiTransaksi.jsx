import { useMemo, useState } from "react";
import { Download, Printer, Search, Wrench } from "lucide-react";
import { toast } from "sonner";

const buktiTransaksiList = [
  {
    id: "bkt-1",
    noTransaksi: "TRX-OUT-20261201-12",
    tipe: "Keluar",
    ringkasanJenis: "Keluar • Penjualan Langsung",
    waktuSingkat: "01 Des 2026, 09:15 WIB",
    footerSingkat: "1 Item (4 Unit) • Rp 380.000",
    judulDokumen: "BUKTI TRANSAKSI KELUAR",
    tanggalWaktuLengkap: "01 Desember 2026, 09:15 WIB",
    pihakTerkait: "Bengkel Jaya Motor",
    jenisTransaksiLengkap: "Keluar (Penjualan / Pengambilan)",
    petugas: "Rifa (Admin Gudang)",
    items: [
      {
        no: 1,
        sku: "KMP-002",
        nama: "Kampas Rem Depan Vario",
        tipeMotor: "Vario 125/150",
        qty: "4 Set",
        kondisi: "Baru / Layak",
      },
    ],
    totalLabel: "Total: 4 Set",
    kondisiAkhir: "Lengkap & Segel Baik",
    nominal: "Rp 380.000",
  },
  {
    id: "bkt-2",
    noTransaksi: "TRX-IN-20261201-01",
    tipe: "Masuk",
    ringkasanJenis: "Masuk • Restock Supplier",
    waktuSingkat: "01 Des 2026, 08:30 WIB",
    footerSingkat: "2 Item (75 Unit) • Rp 5.625.000",
    judulDokumen: "BUKTI TRANSAKSI MASUK",
    tanggalWaktuLengkap: "01 Desember 2026, 08:30 WIB",
    pihakTerkait: "PT Suku Cadang Utama",
    jenisTransaksiLengkap: "Masuk (Pembelian / Restock)",
    petugas: "Rifa (Admin Gudang)",
    items: [
      {
        no: 1,
        sku: "OLI-001",
        nama: "Oli MPX2 0.8L",
        tipeMotor: "All Matic",
        qty: "50 Btl",
        kondisi: "Baru / Layak",
      },
      {
        no: 2,
        sku: "BSI-003",
        nama: "Busi NGK",
        tipeMotor: "Supra X 125",
        qty: "25 Set",
        kondisi: "Baru / Layak",
      },
    ],
    totalLabel: "Total: 75 Unit",
    kondisiAkhir: "Terverifikasi Gudang",
    nominal: "Rp 5.625.000",
  },
  {
    id: "bkt-3",
    noTransaksi: "RTN-20261201-04",
    tipe: "Return",
    ringkasanJenis: "Return • Karantina / Retur",
    waktuSingkat: "01 Des 2026, 08:05 WIB",
    footerSingkat: "1 Item (1 Unit) • Barang Rusak",
    judulDokumen: "BUKTI RETURN BARANG",
    tanggalWaktuLengkap: "01 Desember 2026, 08:05 WIB",
    pihakTerkait: "CV Sukses Jaya",
    jenisTransaksiLengkap: "Return (Pengembalian Barang)",
    petugas: "Rifa (Admin Gudang)",
    items: [
      {
        no: 1,
        sku: "VBL-004",
        nama: "V-Belt Vario",
        tipeMotor: "Vario 125/150",
        qty: "1 Set",
        kondisi: "Rusak / Cacat",
      },
    ],
    totalLabel: "Total: 1 Set",
    kondisiAkhir: "Dipisah ke Kategori Rusak",
    nominal: "Barang Rusak",
  },
  {
    id: "bkt-4",
    noTransaksi: "TRX-IN-20261130-01",
    tipe: "Masuk",
    ringkasanJenis: "Masuk • Restock Supplier",
    waktuSingkat: "30 Nov 2026, 14:20 WIB",
    footerSingkat: "2 Item (75 Unit) • Rp 5.625.000",
    judulDokumen: "BUKTI TRANSAKSI MASUK",
    tanggalWaktuLengkap: "30 November 2026, 14:20 WIB",
    pihakTerkait: "PT Nusantara Oli",
    jenisTransaksiLengkap: "Masuk (Pembelian / Restock)",
    petugas: "Rifa (Admin Gudang)",
    items: [
      {
        no: 1,
        sku: "OLI-001",
        nama: "Oli MPX2 0.8L",
        tipeMotor: "All Matic",
        qty: "45 Btl",
        kondisi: "Baru / Layak",
      },
      {
        no: 2,
        sku: "KMP-002",
        nama: "Kampas Rem Depan Vario",
        tipeMotor: "Vario 125/150",
        qty: "30 Set",
        kondisi: "Baru / Layak",
      },
    ],
    totalLabel: "Total: 75 Unit",
    kondisiAkhir: "Lengkap & Segel Baik",
    nominal: "Rp 5.625.000",
  },
];

const typeFilters = ["Semua", "Masuk", "Keluar", "Return"];

const getCardBadgeClass = (tipe) => {
  switch (tipe) {
    case "Masuk":
      return "bg-emerald-50 text-emerald-700 ring-1 ring-emerald-200";
    case "Keluar":
      return "bg-sky-50 text-sky-700 ring-1 ring-sky-200";
    default:
      return "bg-rose-50 text-rose-700 ring-1 ring-rose-200";
  }
};

const getKondisiBadgeClass = (kondisi) => {
  if (kondisi.toLowerCase().includes("rusak")) {
    return "bg-red-50 text-red-700 ring-1 ring-red-200";
  }
  return "bg-emerald-50 text-emerald-700 ring-1 ring-emerald-200";
};

export default function BuktiTransaksi() {
  const [searchQuery, setSearchQuery] = useState("");
  const [selectedType, setSelectedType] = useState("Semua");
  const [selectedId, setSelectedId] = useState(buktiTransaksiList[0].id);

  const filteredList = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return buktiTransaksiList.filter((item) => {
      const matchType =
        selectedType === "Semua" ||
        item.tipe.toLowerCase() === selectedType.toLowerCase();
      const matchQuery =
        !q ||
        item.noTransaksi.toLowerCase().includes(q) ||
        item.pihakTerkait.toLowerCase().includes(q) ||
        item.items.some(
          (brg) =>
            brg.nama.toLowerCase().includes(q) ||
            brg.sku.toLowerCase().includes(q),
        );
      return matchType && matchQuery;
    });
  }, [searchQuery, selectedType]);

  const activeBukti = useMemo(() => {
    if (filteredList.length === 0) return null;
    return (
      filteredList.find((item) => item.id === selectedId) || filteredList[0]
    );
  }, [filteredList, selectedId]);

  const handlePrintBukti = () => {
    if (!activeBukti) {
      toast.error("Pilih bukti transaksi terlebih dahulu.");
      return;
    }
    window.print();
  };

  const handleDownloadPdf = () => {
    if (!activeBukti) {
      toast.error("Pilih bukti transaksi terlebih dahulu.");
      return;
    }
    toast.success(
      `Menyiapkan dokumen bukti ${activeBukti.noTransaksi} untuk dicetak / disimpan sebagai PDF.`,
    );
    window.print();
  };

  return (
    <div className="space-y-4">
      {/* Baris Filter Atas: Search + Type Filter + Cetak / Unduh PDF */}
      <div className="flex flex-col xl:flex-row xl:items-center xl:justify-between gap-3">
        <div className="flex flex-wrap items-center gap-2.5">
          <div className="relative w-52 sm:w-64">
            <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Cari no. transaksi..."
              aria-label="Cari nomor transaksi"
              className="w-full pl-9 pr-4 py-1.5 rounded-full bg-white border border-slate-300 text-xs text-slate-700 placeholder-slate-400 shadow-2xs focus:outline-none focus:border-[#FF7A1A]"
            />
          </div>

          <span className="text-xs font-bold text-[#04132B] ml-1">
            Type Filter:
          </span>

          {typeFilters.map((type) => {
            const isActive = selectedType === type;
            return (
              <button
                key={type}
                type="button"
                onClick={() => setSelectedType(type)}
                className={`px-4 py-1.5 rounded-full text-xs font-semibold transition cursor-pointer ${
                  isActive
                    ? "bg-[#FF7A1A] text-white shadow-2xs"
                    : "bg-white text-[#04132B] border border-slate-200 hover:bg-slate-50"
                }`}
              >
                {type}
              </button>
            );
          })}
        </div>

        <button
          type="button"
          onClick={handleDownloadPdf}
          className="inline-flex items-center justify-center bg-[#04132B] hover:bg-[#0b234d] text-white font-semibold text-xs px-5 py-2 rounded-xl shadow-xs transition cursor-pointer self-start xl:self-auto"
        >
          Cetak / Unduh PDF
        </button>
      </div>

      {/* Konten Utama 2 Kolom: Daftar Bukti Transaksi + Pratinjau Bukti Transaksi */}
      <div className="grid grid-cols-1 xl:grid-cols-12 gap-4">
        {/* Kiri: Daftar Bukti Transaksi */}
        <div className="xl:col-span-5 bg-white rounded-2xl p-4 sm:p-5 shadow-sm border border-slate-200/70 space-y-3">
          <div className="flex items-center justify-between gap-2 mb-1">
            <h2 className="text-sm sm:text-base font-bold text-[#04132B]">
              Daftar Bukti Transaksi
            </h2>
            <span className="text-xs text-slate-500">
              {filteredList.length} dokumen
            </span>
          </div>

          {filteredList.length === 0 ? (
            <div className="rounded-xl border border-dashed border-slate-200 p-6 text-center text-xs sm:text-sm text-slate-500">
              Tidak ada bukti transaksi yang cocok dengan pencarian atau filter.
            </div>
          ) : (
            <div className="space-y-3">
              {filteredList.map((item) => {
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
                          item.tipe,
                        )}`}
                      >
                        {item.tipe}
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
        </div>

        {/* Kanan: Pratinjau Bukti Transaksi */}
        <div className="xl:col-span-7 bg-white rounded-2xl p-4 sm:p-5 shadow-sm border border-slate-200/70 flex flex-col justify-between">
          <div>
            <h2 className="text-sm sm:text-base font-bold text-[#04132B] mb-3">
              Pratinjau Bukti Transaksi
            </h2>

            {activeBukti ? (
              <div className="rounded-xl border border-slate-200 bg-[#FAFAFB] p-4 sm:p-5 space-y-4">
                {/* Kop Dokumen */}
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
                        Sistem Manajemen Stok Suku Cadang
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

                {/* Metadata Transaksi */}
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-x-6 gap-y-2 text-xs bg-white rounded-lg p-3 border border-slate-200/70">
                  <div>
                    <span className="text-slate-500 block text-[11px]">
                      Tanggal & Waktu
                    </span>
                    <span className="font-bold text-[#04132B]">
                      {activeBukti.tanggalWaktuLengkap}
                    </span>
                  </div>

                  <div>
                    <span className="text-slate-500 block text-[11px]">
                      Pihak Terkait
                    </span>
                    <span className="font-bold text-[#04132B]">
                      {activeBukti.pihakTerkait}
                    </span>
                  </div>

                  <div>
                    <span className="text-slate-500 block text-[11px]">
                      Jenis Transaksi
                    </span>
                    <span className="font-bold text-[#04132B]">
                      {activeBukti.jenisTransaksiLengkap}
                    </span>
                  </div>

                  <div>
                    <span className="text-slate-500 block text-[11px]">
                      Petugas
                    </span>
                    <span className="font-bold text-[#04132B]">
                      {activeBukti.petugas}
                    </span>
                  </div>
                </div>

                {/* Tabel Item Bukti */}
                <div className="overflow-x-auto rounded-lg border border-slate-200/80 bg-white">
                  <table className="w-full text-left border-collapse">
                    <thead>
                      <tr className="bg-slate-50/90 border-b border-slate-200/80 text-[10px] font-bold uppercase tracking-wider text-slate-600">
                        <th className="py-2.5 px-3 text-center">No</th>
                        <th className="py-2.5 px-3">SKU</th>
                        <th className="py-2.5 px-3">Nama Suku Cadang</th>
                        <th className="py-2.5 px-3">Tipe Motor</th>
                        <th className="py-2.5 px-3 text-center">Qty</th>
                        <th className="py-2.5 px-3 text-center">
                          Kondisi / Keterangan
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

                {/* Ringkasan Total & Kondisi */}
                <div className="flex flex-col items-end text-right pt-1">
                  <p className="text-sm font-extrabold text-[#04132B]">
                    {activeBukti.totalLabel}
                  </p>
                  <p className="text-xs text-slate-600 mt-0.5">
                    Kondisi:{" "}
                    <strong className="font-bold text-[#04132B]">
                      {activeBukti.kondisiAkhir}
                    </strong>
                  </p>
                </div>
              </div>
            ) : (
              <div className="rounded-xl border border-dashed border-slate-200 p-8 text-center text-xs sm:text-sm text-slate-500">
                Tidak ada bukti transaksi yang dipilih.
              </div>
            )}
          </div>

          {/* Tombol Aksi Cetak Bukti & Unduh PDF */}
          <div className="mt-4 flex flex-wrap items-center justify-end gap-3">
            <button
              type="button"
              onClick={handlePrintBukti}
              className="inline-flex items-center gap-2 bg-[#FF7A1A] hover:bg-[#e5680e] text-white font-semibold text-xs px-5 py-2.5 rounded-xl shadow-xs transition cursor-pointer"
            >
              <Printer className="w-4 h-4" />
              <span>Cetak Bukti</span>
            </button>

            <button
              type="button"
              onClick={handleDownloadPdf}
              className="inline-flex items-center gap-2 bg-[#04132B] hover:bg-[#0b234d] text-white font-semibold text-xs px-5 py-2.5 rounded-xl shadow-xs transition cursor-pointer"
            >
              <Download className="w-4 h-4" />
              <span>Unduh PDF</span>
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
