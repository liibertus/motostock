import { useMemo, useState } from "react";
import { AlertTriangle, CheckCircle2 } from "lucide-react";
import { toast } from "sonner";

const katalogBarangReturn = [
  {
    sku: "KMP-002",
    nama: "Kampas Rem",
    satuan: "Set",
    pihakDefault: "PT Suku cadang utama",
  },
  {
    sku: "OLI-001",
    nama: "Oli Mesin Matic",
    satuan: "Btl",
    pihakDefault: "PT Nusantara Oli",
  },
  {
    sku: "VBL-004",
    nama: "V-Belt",
    satuan: "Set",
    pihakDefault: "CV Motor Mandiri",
  },
  {
    sku: "BSI-003",
    nama: "Busi NGK",
    satuan: "Set",
    pihakDefault: "CV Sukses Jaya",
  },
];

const daftarPihakReturn = [
  "PT Suku cadang utama",
  "CV Sukses Jaya",
  "PT Nusantara Oli",
  "CV Motor Mandiri",
];

const initialRiwayatReturn = [
  {
    id: 1,
    kodeReturn: "RTN-20261130-01",
    item: "Kampas Rem",
    qty: "1 Set",
    kondisi: "Layak Jual",
    tanggal: "30 Nov 2026",
    status: "Berhasil",
  },
  {
    id: 2,
    kodeReturn: "RTN-20261130-02",
    item: "Oli Mesin Matic",
    qty: "2 Btl",
    kondisi: "Rusak/Cacat",
    tanggal: "30 Nov 2026",
    status: "Diproses",
  },
  {
    id: 3,
    kodeReturn: "RTN-20261130-03",
    item: "Kampas Rem",
    qty: "3 Set",
    kondisi: "Layak Jual",
    tanggal: "30 Nov 2026",
    status: "Berhasil",
  },
  {
    id: 4,
    kodeReturn: "RTN-20261130-04",
    item: "V-Belt",
    qty: "1 Set",
    kondisi: "Layak Jual",
    tanggal: "30 Nov 2026",
    status: "Berhasil",
  },
];

const formatTanggalIndo = (isoDate) => {
  if (!isoDate) return "30 Nov 2026";
  const parts = isoDate.split("-");
  if (parts.length !== 3) return isoDate;
  const bulanMap = {
    "01": "Jan",
    "02": "Feb",
    "03": "Mar",
    "04": "Apr",
    "05": "Mei",
    "06": "Jun",
    "07": "Jul",
    "08": "Agu",
    "09": "Sep",
    10: "Okt",
    11: "Nov",
    12: "Des",
  };
  const tahun = parts[0];
  const bulan = bulanMap[parts[1]] || parts[1];
  const hari = String(Number(parts[2]) || parts[2]);
  return `${hari} ${bulan} ${tahun}`;
};

const getKondisiBadgeClass = (kondisi) => {
  if (kondisi === "Rusak/Cacat") {
    return "bg-red-500 text-white";
  }
  return "bg-emerald-500 text-white";
};

const getStatusBadgeClass = (status) => {
  if (status === "Diproses") {
    return "bg-[#FF7A1A] text-white";
  }
  return "bg-emerald-500 text-white";
};

export default function ReturnBarang() {
  const [noReferensi, setNoReferensi] = useState("TRX-IN-20261201-01");
  const [pihakTerkait, setPihakTerkait] = useState("PT Suku cadang utama");
  const [tanggal, setTanggal] = useState("2026-12-01");
  const [selectedSku, setSelectedSku] = useState(katalogBarangReturn[0].sku);
  const [kondisiBarang, setKondisiBarang] = useState("Layak Jual");
  const [jumlahReturn, setJumlahReturn] = useState(25);
  const [catatan, setCatatan] = useState("Restock Bulanan dari supplier");
  const [riwayatRows, setRiwayatRows] = useState(initialRiwayatReturn);

  const selectedBarang = useMemo(
    () =>
      katalogBarangReturn.find((item) => item.sku === selectedSku) ||
      katalogBarangReturn[0],
    [selectedSku],
  );

  const handleProsesReturn = (e) => {
    e.preventDefault();
    const qtyAngka = Math.max(0, Number(jumlahReturn) || 0);
    if (qtyAngka <= 0) {
      toast.error("Jumlah barang return harus lebih dari 0.");
      return;
    }

    const nextSeq = String(riwayatRows.length + 1).padStart(2, "0");
    const tanggalCompact = (tanggal || "2026-12-01").replaceAll("-", "");
    const kodeBaru = `RTN-${tanggalCompact}-${nextSeq}`;
    const isLayak = kondisiBarang === "Layak Jual";

    const itemBaru = {
      id: Date.now(),
      kodeReturn: kodeBaru,
      item: selectedBarang.nama,
      qty: `${qtyAngka} ${selectedBarang.satuan}`,
      kondisi: isLayak ? "Layak Jual" : "Rusak/Cacat",
      tanggal: formatTanggalIndo(tanggal),
      status: isLayak ? "Berhasil" : "Diproses",
    };

    setRiwayatRows((prev) => [itemBaru, ...prev]);
    toast.success(
      isLayak
        ? `Return ${selectedBarang.nama} (+${qtyAngka} ${selectedBarang.satuan}) dicatat ke stok layak jual.`
        : `Return ${selectedBarang.nama} (${qtyAngka} ${selectedBarang.satuan}) dipisahkan ke kategori rusak/karantina.`,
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
              {/* No. Transaksi / Referensi */}
              <div>
                <label className="block text-xs font-bold text-[#04132B] mb-1.5">
                  No. Transaksi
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
                  value={selectedSku}
                  onChange={(e) => setSelectedSku(e.target.value)}
                  className="w-full px-3.5 py-2 rounded-lg bg-white border border-slate-300 text-xs sm:text-sm font-semibold text-[#04132B] focus:outline-none focus:border-[#FF7A1A]"
                >
                  {katalogBarangReturn.map((item) => (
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

              {/* Tanggal & Catatan */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-bold text-[#04132B] mb-1.5">
                    Tanggal
                  </label>
                  <input
                    type="date"
                    value={tanggal}
                    onChange={(e) => setTanggal(e.target.value)}
                    className="w-full px-2.5 py-2 rounded-lg bg-white border border-slate-300 text-xs font-semibold text-[#04132B] focus:outline-none focus:border-[#FF7A1A]"
                  />
                </div>

                <div>
                  <label className="block text-xs font-bold text-[#04132B] mb-1.5">
                    Catatan
                  </label>
                  <input
                    type="text"
                    value={catatan}
                    onChange={(e) => setCatatan(e.target.value)}
                    className="w-full px-3 py-2 rounded-lg bg-white border border-slate-300 text-xs sm:text-sm font-medium text-[#04132B] focus:outline-none focus:border-[#FF7A1A]"
                  />
                </div>
              </div>
            </div>

            <div className="pt-2 flex justify-end">
              <button
                type="submit"
                className="bg-[#FF7A1A] hover:bg-[#e5680e] active:scale-[0.995] text-white font-bold text-xs sm:text-sm px-6 py-2.5 rounded-lg shadow-xs transition cursor-pointer"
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
              Ringkasan Stok terdampak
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
        <h2 className="text-sm sm:text-base font-bold text-[#04132B] mb-3">
          Riwayat Return Barang
        </h2>

        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="border-b border-slate-200 text-xs font-bold text-[#04132B]">
                <th className="py-2.5 pr-3">Kode return</th>
                <th className="py-2.5 px-3 text-center">Item</th>
                <th className="py-2.5 px-3 text-center">Qty</th>
                <th className="py-2.5 px-3 text-center">Kondisi</th>
                <th className="py-2.5 px-3 text-center">Tanggal</th>
                <th className="py-2.5 pl-3 text-center">Status</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 text-xs sm:text-sm text-slate-700">
              {riwayatRows.map((row) => (
                <tr key={row.id} className="hover:bg-slate-50/80 transition">
                  <td className="py-3 pr-3 font-bold text-[#04132B] whitespace-nowrap">
                    {row.kodeReturn}
                  </td>
                  <td className="py-3 px-3 text-center font-medium text-slate-800">
                    {row.item}
                  </td>
                  <td className="py-3 px-3 text-center font-medium text-slate-700 whitespace-nowrap">
                    {row.qty}
                  </td>
                  <td className="py-3 px-3 text-center whitespace-nowrap">
                    <span
                      className={`inline-block min-w-[82px] px-3 py-0.5 rounded-full text-xs font-semibold ${getKondisiBadgeClass(
                        row.kondisi,
                      )}`}
                    >
                      {row.kondisi}
                    </span>
                  </td>
                  <td className="py-3 px-3 text-center font-medium text-slate-700 whitespace-nowrap">
                    {row.tanggal}
                  </td>
                  <td className="py-3 pl-3 text-center whitespace-nowrap">
                    <span
                      className={`inline-block min-w-[74px] px-3 py-0.5 rounded-full text-xs font-semibold ${getStatusBadgeClass(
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
