import { useMemo, useState } from "react";
import { useLocation, useNavigate } from "react-router-dom";
import { ArrowRight, FileText, Printer, Eye, X } from "lucide-react";
import { toast } from "sonner";

const katalogSukuCadang = [
  {
    sku: "KMP-002",
    nama: "Kampas Rem Depan Vario",
    stokSaatIni: 5,
    satuan: "Set",
    supplierDefault: "PT Suku Cadang Utama",
  },
  {
    sku: "OLI-001",
    nama: "Oli MPX2 0.8L",
    stokSaatIni: 8,
    satuan: "Btl",
    supplierDefault: "PT Nusantara Oli",
  },
  {
    sku: "BSI-003",
    nama: "Busi NGK",
    stokSaatIni: 12,
    satuan: "Set",
    supplierDefault: "CV Sukses Jaya",
  },
  {
    sku: "BSI-002",
    nama: "Busi",
    stokSaatIni: 10,
    satuan: "Set",
    supplierDefault: "CV Sukses Jaya",
  },
  {
    sku: "VBL-004",
    nama: "V-Belt Vario",
    stokSaatIni: 6,
    satuan: "Set",
    supplierDefault: "CV Motor Mandiri",
  },
];

const daftarSupplier = [
  "PT Suku Cadang Utama",
  "CV Sukses Jaya",
  "PT Nusantara Oli",
  "CV Motor Mandiri",
];

const initialTransaksiRows = [
  {
    id: 1,
    noReferensi: "TRX-IN-20261201-01",
    jenis: "Masuk",
    tanggal: "2026-12-01",
    itemQty: "Kampas Rem Depan Vario",
    detailItem: "KMP-002 • +25 Set",
    supplier: "PT Suku Cadang Utama",
    catatan: "Restock Bulanan dari supplier",
    petugas: "Rifa",
  },
  {
    id: 2,
    noReferensi: "TRX-OUT-20261130-02",
    jenis: "Keluar",
    tanggal: "2026-11-30",
    itemQty: "Oli MPX2 0.8L",
    detailItem: "OLI-001 • -6 Btl",
    supplier: "Penjualan Bengkel",
    catatan: "Pengeluaran unit rutin harian",
    petugas: "Rifa",
  },
  {
    id: 3,
    noReferensi: "TRX-IN-20261130-01",
    jenis: "Masuk",
    tanggal: "2026-11-30",
    itemQty: "Busi NGK",
    detailItem: "BSI-003 • +20 Set",
    supplier: "CV Sukses Jaya",
    catatan: "Restock mingguan busi",
    petugas: "Rifa",
  },
  {
    id: 4,
    noReferensi: "TRX-OUT-20261103-01",
    jenis: "Keluar",
    tanggal: "2026-11-03",
    itemQty: "Oli MPX2 0.8L",
    detailItem: "OLI-001 • -4 Btl",
    supplier: "Penjualan Bengkel",
    catatan: "Transaksi suku cadang matic",
    petugas: "Rifa",
  },
];

const initialPreviewList = [
  {
    id: "p-1",
    summary: "KMP-002 - PT Suku Cadang Utama • +25 Set",
  },
  {
    id: "p-2",
    summary: "BSI-003 - CV Sukses Jaya • +20 Set",
  },
  {
    id: "p-3",
    summary: "OLI-001 - PT Nusantara Oli • +15 Btl",
  },
];

export default function TransaksiPembelian() {
  const navigate = useNavigate();
  const location = useLocation();
  const prefill = location.state || {};

  const initialBarang =
    katalogSukuCadang.find(
      (item) =>
        item.sku === prefill.prefillSku || item.nama === prefill.prefillNama,
    ) || katalogSukuCadang[0];

  const parsedPrefillQty = prefill.prefillQty
    ? parseInt(String(prefill.prefillQty).replace(/\D/g, ""), 10)
    : 25;

  const [stokMap, setStokMap] = useState(() =>
    katalogSukuCadang.reduce((acc, item) => {
      acc[item.sku] = item.stokSaatIni;
      return acc;
    }, {}),
  );

  const [noTransaksi, setNoTransaksi] = useState("TRX-IN-20261201-01");
  const [supplier, setSupplier] = useState(initialBarang.supplierDefault);
  const [tanggal, setTanggal] = useState("2026-12-01");
  const [selectedSku, setSelectedSku] = useState(initialBarang.sku);
  const [jumlahMasuk, setJumlahMasuk] = useState(
    Number.isFinite(parsedPrefillQty) && parsedPrefillQty > 0
      ? parsedPrefillQty
      : 25,
  );
  const [catatan, setCatatan] = useState("Restock Bulanan dari supplier");

  const [transaksiRows, setTransaksiRows] = useState(initialTransaksiRows);
  const [previewList, setPreviewList] = useState(initialPreviewList);
  const [activeBukti, setActiveBukti] = useState(null);

  const selectedBarang = useMemo(
    () =>
      katalogSukuCadang.find((item) => item.sku === selectedSku) ||
      katalogSukuCadang[0],
    [selectedSku],
  );

  const stokSekarang =
    stokMap[selectedBarang.sku] ?? selectedBarang.stokSaatIni;
  const qtyAngka = Math.max(0, Number(jumlahMasuk) || 0);
  const stokBaru = stokSekarang + qtyAngka;

  const handleSimpanDanCetak = (e) => {
    e.preventDefault();
    if (qtyAngka <= 0) {
      toast.error("Jumlah masuk harus lebih dari 0.");
      return;
    }

    const noRefFinal = noTransaksi.trim() || `TRX-IN-${Date.now()}`;
    const supplierFinal = supplier.trim() || "Supplier Utama";
    const tanggalFinal = tanggal || "2026-12-01";

    setStokMap((prev) => ({
      ...prev,
      [selectedBarang.sku]: stokBaru,
    }));

    const baruRow = {
      id: Date.now(),
      noReferensi: noRefFinal,
      jenis: "Masuk",
      tanggal: tanggalFinal,
      itemQty: selectedBarang.nama,
      detailItem: `${selectedBarang.sku} • +${qtyAngka} ${selectedBarang.satuan}`,
      supplier: supplierFinal,
      catatan: catatan.trim() || "Pencatatan barang masuk",
      petugas: "Rifa",
    };

    setTransaksiRows((prev) => [baruRow, ...prev]);

    setPreviewList((prev) => [
      {
        id: `p-${Date.now()}`,
        summary: `${selectedBarang.sku} - ${supplierFinal} • +${qtyAngka} ${selectedBarang.satuan}`,
      },
      ...prev.slice(0, 2),
    ]);

    setActiveBukti(baruRow);
    toast.success(
      `Barang masuk ${selectedBarang.nama} (+${qtyAngka} ${selectedBarang.satuan}) tersimpan.`,
    );
  };

  return (
    <div className="space-y-4">
      {/* Tab Switcher: Barang Pembelian | Barang Penjualan */}
      <div className="inline-flex items-center rounded-full bg-slate-200/80 p-0.5">
        <button
          type="button"
          className="px-4 py-1.5 rounded-full text-xs font-semibold bg-[#FF7A1A] text-white shadow-2xs cursor-pointer"
        >
          Barang Pembelian
        </button>
        <button
          type="button"
          onClick={() => navigate("/transaksi/penjualan")}
          className="px-4 py-1.5 rounded-full text-xs font-semibold text-[#04132B] hover:bg-white/60 transition cursor-pointer"
        >
          Barang Penjualan
        </button>
      </div>

      {/* Baris Atas: Form Barang Masuk + Ringkasan Stok Terdampak & Pratinjau Masuk Terbaru */}
      <div className="grid grid-cols-1 xl:grid-cols-12 gap-4">
        {/* Kiri: Form Barang Masuk */}
        <div className="xl:col-span-8 bg-white rounded-2xl p-5 shadow-sm border border-slate-200/70">
          <h2 className="text-sm sm:text-base font-bold text-[#04132B] mb-4">
            Form Barang Masuk
          </h2>

          <form onSubmit={handleSimpanDanCetak} className="space-y-4">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {/* No. Transaksi */}
              <div>
                <label className="block text-xs font-bold text-[#04132B] mb-1.5">
                  No. Transaksi
                </label>
                <input
                  type="text"
                  value={noTransaksi}
                  onChange={(e) => setNoTransaksi(e.target.value)}
                  className="w-full px-3.5 py-2 rounded-lg bg-[#D5D8DE] border border-slate-300 text-xs sm:text-sm font-semibold text-[#04132B] focus:outline-none focus:border-[#FF7A1A]"
                />
              </div>

              {/* Supplier */}
              <div>
                <label className="block text-xs font-bold text-[#04132B] mb-1.5">
                  Supplier
                </label>
                <input
                  type="text"
                  list="supplier-options"
                  value={supplier}
                  onChange={(e) => setSupplier(e.target.value)}
                  className="w-full px-3.5 py-2 rounded-lg bg-white border border-slate-300 text-xs sm:text-sm font-semibold text-[#04132B] focus:outline-none focus:border-[#FF7A1A]"
                />
                <datalist id="supplier-options">
                  {daftarSupplier.map((sup) => (
                    <option key={sup} value={sup} />
                  ))}
                </datalist>
              </div>

              {/* Tanggal */}
              <div>
                <label className="block text-xs font-bold text-[#04132B] mb-1.5">
                  Tanggal
                </label>
                <input
                  type="date"
                  value={tanggal}
                  onChange={(e) => setTanggal(e.target.value)}
                  className="w-full px-3.5 py-2 rounded-lg bg-white border border-slate-300 text-xs sm:text-sm font-semibold text-[#04132B] focus:outline-none focus:border-[#FF7A1A]"
                />
              </div>

              {/* Pilih Suku Cadang */}
              <div>
                <label className="block text-xs font-bold text-[#04132B] mb-1.5">
                  Pilih Suku Cadang
                </label>
                <select
                  value={selectedSku}
                  onChange={(e) => setSelectedSku(e.target.value)}
                  className="w-full px-3.5 py-2 rounded-lg bg-white border border-slate-300 text-xs sm:text-sm font-semibold text-[#04132B] focus:outline-none focus:border-[#FF7A1A]"
                >
                  {katalogSukuCadang.map((item) => (
                    <option key={item.sku} value={item.sku}>
                      {item.nama} ({item.sku})
                    </option>
                  ))}
                </select>
              </div>

              {/* Jumlah Masuk */}
              <div>
                <label className="block text-xs font-bold text-[#04132B] mb-1.5">
                  Jumlah Masuk
                </label>
                <input
                  type="number"
                  min="1"
                  value={jumlahMasuk}
                  onChange={(e) => setJumlahMasuk(e.target.value)}
                  className="w-full px-3.5 py-2 rounded-lg bg-white border border-slate-300 text-xs sm:text-sm font-bold text-[#04132B] focus:outline-none focus:border-[#FF7A1A]"
                />
              </div>

              {/* Catatan */}
              <div>
                <label className="block text-xs font-bold text-[#04132B] mb-1.5">
                  Catatan
                </label>
                <input
                  type="text"
                  value={catatan}
                  onChange={(e) => setCatatan(e.target.value)}
                  className="w-full px-3.5 py-2 rounded-lg bg-white border border-slate-300 text-xs sm:text-sm font-medium text-[#04132B] focus:outline-none focus:border-[#FF7A1A]"
                />
              </div>
            </div>

            <div className="pt-2">
              <button
                type="submit"
                className="w-full bg-[#FF7A1A] hover:bg-[#e5680e] active:scale-[0.995] text-white font-bold text-xs sm:text-sm py-2.5 px-5 rounded-xl shadow-xs transition cursor-pointer"
              >
                Simpan & Cetak Bukti
              </button>
            </div>
          </form>
        </div>

        {/* Kanan: Ringkasan Stok Terdampak & Pratinjau Masuk Terbaru */}
        <div className="xl:col-span-4 bg-white rounded-2xl p-5 shadow-sm border border-slate-200/70 flex flex-col justify-between gap-4">
          <div>
            <h2 className="text-sm sm:text-base font-bold text-[#04132B] mb-2.5">
              Ringkasan Stok Terdampak
            </h2>

            <div className="rounded-xl bg-[#D9DCE2] p-3.5 text-[#04132B]">
              <p className="text-xs font-bold text-[#04132B] mb-2">
                {selectedBarang.nama} ({selectedBarang.sku})
              </p>

              <div className="flex items-center justify-between gap-2 text-xs">
                <div>
                  <p className="text-[11px] text-slate-600">Stok Sekarang:</p>
                  <p className="font-bold text-[#04132B]">
                    {stokSekarang} {selectedBarang.satuan}
                  </p>
                </div>

                <ArrowRight className="w-4 h-4 text-[#FF7A1A] shrink-0" />

                <div className="text-right">
                  <p className="text-[11px] font-bold text-[#04132B]">
                    Stok Baru:
                  </p>
                  <p className="font-bold text-[#04132B]">
                    {stokBaru} {selectedBarang.satuan} (+{qtyAngka})
                  </p>
                </div>
              </div>
            </div>
          </div>

          <div>
            <h3 className="text-xs sm:text-sm font-bold text-[#04132B] mb-2">
              Pratinjau Masuk Terbaru
            </h3>

            <div className="flex items-start gap-2.5 rounded-xl border border-slate-100 bg-slate-50/70 p-2.5">
              <div className="w-8 h-10 rounded-md bg-white border border-slate-200 flex items-center justify-center text-slate-400 shrink-0 mt-0.5">
                <FileText className="w-4 h-4" />
              </div>

              <div className="min-w-0 flex-1 space-y-1">
                {previewList.map((item) => (
                  <p
                    key={item.id}
                    className="text-[11px] font-semibold text-[#04132B] truncate"
                  >
                    {item.summary}
                  </p>
                ))}
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Baris Bawah: Ringkasan Transaksi Terbaru */}
      <div className="bg-white rounded-2xl p-5 shadow-sm border border-slate-200/70">
        <div className="flex items-center justify-between gap-3 mb-3.5">
          <h2 className="text-sm sm:text-base font-bold text-[#04132B]">
            Ringkasan Transaksi Terbaru
          </h2>
          <span className="text-xs text-slate-500">
            {transaksiRows.length} transaksi tercatat
          </span>
        </div>

        <div className="overflow-x-auto rounded-xl border border-slate-200/70">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="bg-slate-50/90 border-b border-slate-200/70 text-[11px] font-bold uppercase tracking-wider text-slate-600">
                <th className="py-3 px-4">No. Referensi</th>
                <th className="py-3 px-4 text-center">Jenis</th>
                <th className="py-3 px-4 text-center">Tanggal</th>
                <th className="py-3 px-4">Item & Qty</th>
                <th className="py-3 px-4 text-center">Petugas</th>
                <th className="py-3 px-4 text-center">Bukti</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 text-xs sm:text-sm text-slate-700">
              {transaksiRows.map((row) => {
                const isMasuk = row.jenis === "Masuk";
                return (
                  <tr
                    key={row.id}
                    className="hover:bg-slate-50/90 transition-colors"
                  >
                    <td className="py-3 px-4 whitespace-nowrap">
                      <span className="inline-block px-2.5 py-0.5 rounded-md bg-slate-100 text-xs font-bold text-[#04132B]">
                        {row.noReferensi}
                      </span>
                    </td>
                    <td className="py-3 px-4 text-center whitespace-nowrap">
                      <span
                        className={`inline-block min-w-[70px] px-3 py-0.5 rounded-full text-xs font-bold ${
                          isMasuk
                            ? "bg-emerald-50 text-emerald-700 ring-1 ring-emerald-200"
                            : "bg-red-50 text-red-700 ring-1 ring-red-200"
                        }`}
                      >
                        {row.jenis}
                      </span>
                    </td>
                    <td className="py-3 px-4 text-center text-slate-600 whitespace-nowrap">
                      {row.tanggal}
                    </td>
                    <td className="py-3 px-4">
                      <div className="font-semibold text-[#04132B]">
                        {row.itemQty}
                      </div>
                      <div className="text-[11px] text-slate-500">
                        {row.detailItem}
                      </div>
                    </td>
                    <td className="py-3 px-4 text-center font-semibold text-[#04132B] whitespace-nowrap">
                      {row.petugas}
                    </td>
                    <td className="py-3 px-4 text-center whitespace-nowrap">
                      <button
                        type="button"
                        onClick={() => setActiveBukti(row)}
                        className="inline-flex items-center gap-1.5 px-3 py-1 rounded-lg text-xs font-semibold transition cursor-pointer bg-slate-50 hover:bg-[#04132B] text-[#04132B] hover:text-white ring-1 ring-slate-200"
                      >
                        <Eye className="w-3.5 h-3.5" />
                        <span>Lihat Bukti</span>
                      </button>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>

      {/* Modal Pratinjau Bukti Transaksi */}
      {activeBukti && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/40">
          <div className="bg-white rounded-2xl w-full max-w-md p-5 shadow-xl border border-slate-200">
            <div className="flex items-center justify-between pb-3 border-b border-slate-100">
              <div>
                <h3 className="text-base font-bold text-[#04132B]">
                  Bukti Transaksi ({activeBukti.noReferensi})
                </h3>
                <p className="text-xs text-slate-500">
                  MotoStock • Arsip Pencatatan Gudang
                </p>
              </div>
              <button
                type="button"
                onClick={() => setActiveBukti(null)}
                className="p-1.5 rounded-lg text-slate-400 hover:text-slate-700 hover:bg-slate-100 cursor-pointer"
                aria-label="Tutup Bukti"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="mt-4 space-y-2 text-xs sm:text-sm bg-slate-50 rounded-xl p-4 border border-slate-100">
              <div className="flex justify-between">
                <span className="text-slate-500">Jenis Transaksi</span>
                <span className="font-bold text-[#04132B]">
                  {activeBukti.jenis}
                </span>
              </div>
              <div className="flex justify-between">
                <span className="text-slate-500">Tanggal</span>
                <span className="font-semibold text-slate-800">
                  {activeBukti.tanggal}
                </span>
              </div>
              <div className="flex justify-between">
                <span className="text-slate-500">Barang</span>
                <span className="font-semibold text-slate-800">
                  {activeBukti.itemQty}
                </span>
              </div>
              <div className="flex justify-between">
                <span className="text-slate-500">Rincian</span>
                <span className="font-semibold text-slate-800">
                  {activeBukti.detailItem}
                </span>
              </div>
              <div className="flex justify-between">
                <span className="text-slate-500">Pihak Terkait</span>
                <span className="font-semibold text-slate-800">
                  {activeBukti.supplier}
                </span>
              </div>
              <div className="flex justify-between">
                <span className="text-slate-500">Petugas</span>
                <span className="font-semibold text-slate-800">
                  {activeBukti.petugas}
                </span>
              </div>
              <div className="pt-1 border-t border-slate-200/70">
                <span className="text-slate-500 block text-xs">Catatan</span>
                <span className="font-medium text-slate-700">
                  {activeBukti.catatan}
                </span>
              </div>
            </div>

            <div className="mt-4 flex items-center justify-end gap-2">
              <button
                type="button"
                onClick={() => setActiveBukti(null)}
                className="px-4 py-2 rounded-xl border border-slate-200 text-slate-600 font-semibold text-xs hover:bg-slate-50 cursor-pointer"
              >
                Tutup
              </button>
              <button
                type="button"
                onClick={() => {
                  window.print();
                }}
                className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-[#FF7A1A] hover:bg-[#e5680e] text-white font-semibold text-xs cursor-pointer"
              >
                <Printer className="w-3.5 h-3.5" />
                <span>Cetak</span>
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
