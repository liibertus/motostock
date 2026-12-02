import { useMemo, useState } from "react";
import { AlertTriangle, CheckCircle2 } from "lucide-react";
import { toast } from "sonner";
import { useInventory } from "../context/useInventory";

const daftarPihakReturn = [
  "PT Suku Cadang Utama",
  "CV Sukses Jaya",
  "PT Nusantara Oli",
  "CV Motor Mandiri",
];

const getKondisiBadgeClass = (kondisi) => {
  if (kondisi === "Rusak/Cacat") {
    return "bg-red-50 text-red-700 ring-1 ring-red-200";
  }
  return "bg-emerald-50 text-emerald-700 ring-1 ring-emerald-200";
};

const getStatusBadgeClass = (status) => {
  if (status === "Diproses") {
    return "bg-orange-50 text-[#d9620c] ring-1 ring-orange-200";
  }
  return "bg-emerald-50 text-emerald-700 ring-1 ring-emerald-200";
};

export default function ReturnBarang() {
  const { barangList, returnHistory, prosesReturnBarang } = useInventory();

  const [noReferensi, setNoReferensi] = useState("TRX-IN-20261201-01");
  const [pihakTerkait, setPihakTerkait] = useState("PT Suku Cadang Utama");
  const [tanggal, setTanggal] = useState("2026-12-01");
  const [selectedSku, setSelectedSku] = useState(
    barangList[0]?.sku || "KMP-002",
  );
  const [kondisiBarang, setKondisiBarang] = useState("Layak Jual");
  const [jumlahReturn, setJumlahReturn] = useState(2);
  const [catatan, setCatatan] = useState("Pengembalian suku cadang");

  const selectedBarang = useMemo(
    () =>
      barangList.find((item) => item.sku === selectedSku) ||
      barangList[0] || {
        sku: "KMP-002",
        nama: "Kampas Rem Depan Vario",
        satuan: "Set",
        stokLayak: 0,
        stokRusak: 0,
      },
    [barangList, selectedSku],
  );

  const handleProsesReturn = (e) => {
    e.preventDefault();
    const qtyAngka = Math.max(0, Number(jumlahReturn) || 0);
    if (qtyAngka <= 0) {
      toast.error("Jumlah barang return harus lebih dari 0.");
      return;
    }

    const hasilReturn = prosesReturnBarang({
      noReferensi,
      pihakTerkait,
      tanggal,
      sku: selectedBarang.sku,
      kondisiBarang,
      jumlahReturn: qtyAngka,
      catatan,
    });

    if (!hasilReturn) {
      toast.error("Data barang return tidak valid.");
      return;
    }

    const isLayak = kondisiBarang === "Layak Jual";
    toast.success(
      isLayak
        ? `Return ${hasilReturn.kodeReturn} (${selectedBarang.nama} +${qtyAngka} ${selectedBarang.satuan}) dicatat ke stok layak jual.`
        : `Return ${hasilReturn.kodeReturn} (${selectedBarang.nama} ${qtyAngka} ${selectedBarang.satuan}) dipisahkan ke kategori rusak/karantina.`,
    );
  };

  return (
    <div className="space-y-4">
      {/* Baris Atas: Form Return Barang + Ringkasan Stok Terdampak */}
      <div className="grid grid-cols-1 xl:grid-cols-12 gap-4">
        {/* Kiri: Form Return Barang */}
        <div className="xl:col-span-8 bg-white rounded-2xl p-5 shadow-sm border border-slate-200/70">
          <h2 className="text-sm sm:text-base font-bold text-[#04132B] mb-4">
            Form Return Barang
          </h2>

          <form onSubmit={handleProsesReturn} className="space-y-4">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {/* No. Referensi Transaksi */}
              <div>
                <label className="block text-xs font-bold text-[#04132B] mb-1.5">
                  No. Referensi Transaksi
                </label>
                <input
                  type="text"
                  value={noReferensi}
                  onChange={(e) => setNoReferensi(e.target.value)}
                  className="w-full px-3.5 py-2 rounded-lg bg-[#D5D8DE] border border-slate-300 text-xs sm:text-sm font-semibold text-[#04132B] focus:outline-none focus:border-[#FF7A1A]"
                />
              </div>

              {/* Supplier / Pihak Terkait */}
              <div>
                <label className="block text-xs font-bold text-[#04132B] mb-1.5">
                  Supplier / Pihak Terkait
                </label>
                <input
                  type="text"
                  list="return-supplier-options"
                  value={pihakTerkait}
                  onChange={(e) => setPihakTerkait(e.target.value)}
                  className="w-full px-3.5 py-2 rounded-lg bg-white border border-slate-300 text-xs sm:text-sm font-semibold text-[#04132B] focus:outline-none focus:border-[#FF7A1A]"
                />
                <datalist id="return-supplier-options">
                  {daftarPihakReturn.map((sup) => (
                    <option key={sup} value={sup} />
                  ))}
                </datalist>
              </div>

              {/* Pilih Suku Cadang */}
              <div>
                <label className="block text-xs font-bold text-[#04132B] mb-1.5">
                  Pilih Suku Cadang
                </label>
                <select
                  value={selectedBarang.sku}
                  onChange={(e) => setSelectedSku(e.target.value)}
                  className="w-full px-3.5 py-2 rounded-lg bg-white border border-slate-300 text-xs sm:text-sm font-semibold text-[#04132B] focus:outline-none focus:border-[#FF7A1A]"
                >
                  {barangList.map((item) => (
                    <option key={item.sku} value={item.sku}>
                      {item.nama} ({item.sku})
                    </option>
                  ))}
                </select>
              </div>

              {/* Kondisi Barang */}
              <div>
                <label className="block text-xs font-bold text-[#04132B] mb-1.5">
                  Kondisi Barang
                </label>
                <select
                  value={kondisiBarang}
                  onChange={(e) => setKondisiBarang(e.target.value)}
                  className="w-full px-3.5 py-2 rounded-lg bg-white border border-slate-300 text-xs sm:text-sm font-semibold text-[#04132B] focus:outline-none focus:border-[#FF7A1A]"
                >
                  <option value="Layak Jual">Layak Jual</option>
                  <option value="Rusak / Cacat">Rusak / Cacat</option>
                </select>
              </div>

              {/* Jumlah Return */}
              <div>
                <label className="block text-xs font-bold text-[#04132B] mb-1.5">
                  Jumlah Return
                </label>
                <input
                  type="number"
                  min="1"
                  value={jumlahReturn}
                  onChange={(e) => setJumlahReturn(e.target.value)}
                  className="w-full px-3.5 py-2 rounded-lg bg-white border border-slate-300 text-xs sm:text-sm font-bold text-[#04132B] focus:outline-none focus:border-[#FF7A1A]"
                />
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

              {/* Catatan */}
              <div className="md:col-span-2">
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

            <div className="pt-2 flex justify-end">
              <button
                type="submit"
                className="bg-[#FF7A1A] hover:bg-[#e5680e] active:scale-[0.995] text-white font-bold text-xs sm:text-sm px-6 py-2.5 rounded-xl shadow-xs transition cursor-pointer"
              >
                Proses Return
              </button>
            </div>
          </form>
        </div>

        {/* Kanan: Ringkasan Stok Terdampak & Dampak Kondisi Stok */}
        <div className="xl:col-span-4 bg-white rounded-2xl p-5 shadow-sm border border-slate-200/70 flex flex-col justify-between gap-4">
          <div className="space-y-3.5">
            <h2 className="text-sm sm:text-base font-bold text-[#04132B]">
              Ringkasan Stok Terdampak
            </h2>

            <p className="text-xs font-bold text-[#04132B]">
              Dampak Kondisi Stok
            </p>

            {/* Box Kondisi Layak Jual */}
            <div
              className={`rounded-xl p-3 border transition ${
                kondisiBarang === "Layak Jual"
                  ? "bg-emerald-50/70 border-emerald-200"
                  : "bg-slate-50/70 border-slate-100"
              }`}
            >
              <div className="flex items-center justify-between gap-2 mb-2">
                <span className="text-xs font-semibold text-slate-800">
                  Kondisi: <strong className="font-bold">Layak Jual</strong>
                </span>
                <span className="px-2.5 py-0.5 rounded-full text-[10px] font-semibold bg-emerald-100 text-emerald-700">
                  Inbound/Penambahan
                </span>
              </div>

              <div className="flex items-start gap-2.5">
                <div className="w-9 h-9 rounded-lg bg-emerald-100 text-emerald-600 flex items-center justify-center shrink-0">
                  <CheckCircle2 className="w-5 h-5" />
                </div>
                <div className="text-[11px] leading-snug">
                  <p className="font-bold text-[#04132B]">
                    Menambah Stok Siap Jual.
                  </p>
                  <p className="text-slate-600 mt-0.5">
                    Jumlah stok yang dapat dijual akan bertambah secara
                    otomatis.
                  </p>
                </div>
              </div>
            </div>

            {/* Box Kondisi Rusak / Cacat */}
            <div
              className={`rounded-xl p-3 border transition ${
                kondisiBarang === "Rusak / Cacat"
                  ? "bg-red-50/70 border-red-200"
                  : "bg-slate-50/70 border-slate-100"
              }`}
            >
              <div className="flex items-center justify-between gap-2 mb-2">
                <span className="text-xs font-semibold text-slate-800">
                  Kondisi: <strong className="font-bold">Rusak / Cacat</strong>
                </span>
                <span className="px-2.5 py-0.5 rounded-full text-[10px] font-semibold bg-red-100 text-red-600">
                  Isolation/Karantina
                </span>
              </div>

              <div className="flex items-start gap-2.5">
                <div className="w-9 h-9 rounded-lg bg-red-100 text-red-500 flex items-center justify-center shrink-0">
                  <AlertTriangle className="w-5 h-5" />
                </div>
                <div className="text-[11px] leading-snug">
                  <p className="font-bold text-[#04132B]">
                    Dipisah ke Kategori Rusak.
                  </p>
                  <p className="text-slate-600 mt-0.5">
                    Barang ditempatkan terpisah tanpa merusak prediksi
                    forecasting.
                  </p>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Baris Bawah: Riwayat Return Barang */}
      <div className="bg-white rounded-2xl p-5 shadow-sm border border-slate-200/70">
        <div className="flex items-center justify-between gap-3 mb-3.5">
          <h2 className="text-sm sm:text-base font-bold text-[#04132B]">
            Riwayat Return Barang
          </h2>
          <span className="text-xs text-slate-500">
            {returnHistory.length} return tercatat
          </span>
        </div>

        <div className="overflow-x-auto rounded-xl border border-slate-200/70">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="bg-slate-50/90 border-b border-slate-200/70 text-[11px] font-bold uppercase tracking-wider text-slate-600">
                <th className="py-3 px-4">Kode Return</th>
                <th className="py-3 px-4">Item</th>
                <th className="py-3 px-4 text-center">Qty</th>
                <th className="py-3 px-4 text-center">Kondisi</th>
                <th className="py-3 px-4 text-center">Tanggal</th>
                <th className="py-3 px-4 text-center">Status</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 text-xs sm:text-sm text-slate-700">
              {returnHistory.map((row) => (
                <tr
                  key={row.id}
                  className="hover:bg-slate-50/90 transition-colors"
                >
                  <td className="py-3 px-4 whitespace-nowrap">
                    <span className="inline-block px-2.5 py-0.5 rounded-md bg-slate-100 text-xs font-bold text-[#04132B]">
                      {row.kodeReturn}
                    </span>
                  </td>
                  <td className="py-3 px-4 font-semibold text-[#04132B]">
                    {row.item}
                  </td>
                  <td className="py-3 px-4 text-center font-bold text-[#04132B] whitespace-nowrap">
                    {row.qty}
                  </td>
                  <td className="py-3 px-4 text-center whitespace-nowrap">
                    <span
                      className={`inline-block min-w-[86px] px-3 py-0.5 rounded-full text-xs font-bold ${getKondisiBadgeClass(
                        row.kondisi,
                      )}`}
                    >
                      {row.kondisi}
                    </span>
                  </td>
                  <td className="py-3 px-4 text-center text-slate-600 whitespace-nowrap">
                    {row.tanggal}
                  </td>
                  <td className="py-3 px-4 text-center whitespace-nowrap">
                    <span
                      className={`inline-block min-w-[78px] px-3 py-0.5 rounded-full text-xs font-bold ${getStatusBadgeClass(
                        row.status,
                      )}`}
                    >
                      {row.status}
                    </span>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
