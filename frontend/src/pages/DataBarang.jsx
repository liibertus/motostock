import { useEffect, useMemo, useState } from "react";
import { Search, X, Pencil } from "lucide-react";
import { toast } from "sonner";

const initialBarangRows = [
  {
    id: 1,
    sku: "KMP-002",
    nama: "Kampas Rem Depan Vario",
    tipeMotor: "Matic",
    supplier: "PT Astra Otoparts",
    stokLayak: 5,
    stokRusak: 0,
    batasMin: 5,
    satuan: "Set",
  },
  {
    id: 2,
    sku: "OLI-001",
    nama: "Oli MPX2 0.8L",
    tipeMotor: "Matic",
    supplier: "PT AHM Oil",
    stokLayak: 8,
    stokRusak: 1,
    batasMin: 5,
    satuan: "Btl",
  },
  {
    id: 3,
    sku: "BSI-003",
    nama: "Busi NGK",
    tipeMotor: "Universal",
    supplier: "PT NGK Busi Indonesia",
    stokLayak: 12,
    stokRusak: 2,
    batasMin: 5,
    satuan: "Set",
  },
  {
    id: 4,
    sku: "BSI-002",
    nama: "Busi",
    tipeMotor: "Universal",
    supplier: "PT Denso Sales",
    stokLayak: 10,
    stokRusak: 0,
    batasMin: 5,
    satuan: "Set",
  },
  {
    id: 5,
    sku: "OLI-004",
    nama: "Oli Gardan Gear Matic",
    tipeMotor: "Matic",
    supplier: "PT AHM Oil",
    stokLayak: 10,
    stokRusak: 3,
    batasMin: 5,
    satuan: "Btl",
  },
  {
    id: 6,
    sku: "RNT-001",
    nama: "Rantai & Gear Set Sport",
    tipeMotor: "Sport",
    supplier: "PT Indoprima Gemilang",
    stokLayak: 10,
    stokRusak: 1,
    batasMin: 5,
    satuan: "Set",
  },
  {
    id: 7,
    sku: "KMP-005",
    nama: "Kampas Rem Belakang Bebek",
    tipeMotor: "Bebek",
    supplier: "PT Astra Otoparts",
    stokLayak: 10,
    stokRusak: 4,
    batasMin: 5,
    satuan: "Set",
  },
  {
    id: 8,
    sku: "FLT-002",
    nama: "Filter Udara Racing",
    tipeMotor: "Sport",
    supplier: "PT Sakura Filter",
    stokLayak: 10,
    stokRusak: 2,
    batasMin: 5,
    satuan: "Pcs",
  },
];

const tipeOptions = ["Matic", "Bebek", "Sport", "Universal"];
const tipeFilters = ["Semua Tipe", ...tipeOptions];

const getTipeBadge = (tipe) => {
  switch (tipe) {
    case "Matic":
      return "bg-orange-50 text-[#d9620c] ring-1 ring-orange-200";
    case "Bebek":
      return "bg-emerald-50 text-emerald-700 ring-1 ring-emerald-200";
    case "Sport":
      return "bg-slate-100 text-[#04132B] ring-1 ring-slate-200";
    default:
      return "bg-sky-50 text-sky-700 ring-1 ring-sky-200";
  }
};

const getStokStatus = (stokLayak, batasMin) => {
  if (stokLayak <= batasMin) {
    return {
      label: "Kritis",
      badgeClass: "bg-red-50 text-red-700 ring-1 ring-red-200",
      textClass: "text-red-600",
    };
  }
  if (stokLayak <= batasMin + 3) {
    return {
      label: "Menipis",
      badgeClass: "bg-amber-50 text-amber-800 ring-1 ring-amber-200",
      textClass: "text-amber-700",
    };
  }
  return {
    label: "Aman",
    badgeClass: "bg-emerald-50 text-emerald-700 ring-1 ring-emerald-200",
    textClass: "text-[#04132B]",
  };
};

export default function DataBarang() {
  const [barangRows, setBarangRows] = useState(initialBarangRows);
  const [searchQuery, setSearchQuery] = useState("");
  const [selectedTipe, setSelectedTipe] = useState("Semua Tipe");
  const [editingItem, setEditingItem] = useState(null);

  useEffect(() => {
    if (!editingItem) return;
    const handleKeyDown = (e) => {
      if (e.key === "Escape") {
        setEditingItem(null);
      }
    };
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [editingItem]);

  const supplierOptions = useMemo(
    () => Array.from(new Set(barangRows.map((item) => item.supplier))),
    [barangRows],
  );

  const filteredRows = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return barangRows.filter((item) => {
      const matchTipe =
        selectedTipe === "Semua Tipe" ||
        item.tipeMotor.toLowerCase() === selectedTipe.toLowerCase();
      const matchQuery =
        !q ||
        item.sku.toLowerCase().includes(q) ||
        item.nama.toLowerCase().includes(q) ||
        item.tipeMotor.toLowerCase().includes(q) ||
        item.supplier.toLowerCase().includes(q);
      return matchTipe && matchQuery;
    });
  }, [barangRows, searchQuery, selectedTipe]);

  const summary = useMemo(() => {
    const totalUnitLayak = barangRows.reduce(
      (sum, item) => sum + item.stokLayak,
      0,
    );
    const kritisCount = barangRows.filter(
      (item) => item.stokLayak <= item.batasMin,
    ).length;
    const menipisCount = barangRows.filter(
      (item) =>
        item.stokLayak > item.batasMin && item.stokLayak <= item.batasMin + 3,
    ).length;

    return {
      totalSku: barangRows.length,
      totalUnitLayak,
      kritisCount,
      menipisCount,
      perhatianCount: kritisCount + menipisCount,
    };
  }, [barangRows]);

  const handleOpenEdit = (item) => {
    setEditingItem({ ...item });
  };

  const handleSaveEdit = (e) => {
    e.preventDefault();
    if (!editingItem) return;

    const namaFinal = editingItem.nama.trim();
    if (!namaFinal) {
      toast.error("Nama barang tidak boleh kosong.");
      return;
    }

    setBarangRows((prev) =>
      prev.map((row) =>
        row.id === editingItem.id
          ? {
              ...row,
              nama: namaFinal,
              tipeMotor: editingItem.tipeMotor,
              supplier: editingItem.supplier.trim() || row.supplier,
              stokLayak: Math.max(0, Number(editingItem.stokLayak) || 0),
              stokRusak: Math.max(0, Number(editingItem.stokRusak) || 0),
              batasMin: Math.max(0, Number(editingItem.batasMin) || 0),
            }
          : row,
      ),
    );
    toast.success(`Data barang ${editingItem.sku} berhasil diperbarui.`);
    setEditingItem(null);
  };

  return (
    <div className="space-y-4">
      {/* Baris Filter: Pencarian + Tombol Tipe Motor */}
      <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-3">
        <div className="relative w-full sm:w-64">
          <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Cari SKU, nama, atau supplier..."
            aria-label="Cari barang atau SKU"
            className="w-full pl-9 pr-4 py-1.5 rounded-full bg-white border border-slate-200 text-xs sm:text-sm text-slate-700 placeholder-slate-400 shadow-2xs focus:outline-none focus:border-[#FF7A1A] focus:ring-3 focus:ring-[#FF7A1A]/15 transition"
          />
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {tipeFilters.map((tipe) => {
            const isActive = selectedTipe === tipe;
            return (
              <button
                key={tipe}
                type="button"
                onClick={() => setSelectedTipe(tipe)}
                className={`px-4 py-1.5 rounded-full text-xs font-semibold transition cursor-pointer ${
                  isActive
                    ? "bg-[#04132B] text-white shadow-2xs"
                    : "bg-white text-[#04132B] border border-slate-200 hover:bg-slate-50"
                }`}
              >
                {tipe}
              </button>
            );
          })}
        </div>
      </div>

      {/* Baris 1: 4 Kartu Metrik Utama */}
      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
        <div className="bg-[#04132B] text-white rounded-2xl p-5 shadow-sm flex flex-col justify-between min-h-[120px]">
          <p className="text-xs font-medium text-slate-200">
            Total Suku Cadang
          </p>
          <p className="text-3xl font-extrabold tracking-tight my-1.5">
            {summary.totalSku} SKU
          </p>
          <p className="text-xs text-slate-300">
            {summary.totalUnitLayak} Unit Layak Jual
          </p>
        </div>

        <div className="bg-[#FF7A1A] text-white rounded-2xl p-5 shadow-sm flex flex-col justify-between min-h-[120px]">
          <p className="text-xs font-medium text-white/95">
            Stok Kritis & Menipis
          </p>
          <p className="text-3xl font-extrabold tracking-tight my-1.5">
            {summary.perhatianCount} Item
          </p>
          <p className="text-xs text-white/90">
            {summary.kritisCount} Kritis • {summary.menipisCount} Menipis
          </p>
        </div>

        <div className="bg-[#DCDFE4] text-[#04132B] rounded-2xl p-5 shadow-sm flex flex-col justify-between min-h-[120px]">
          <p className="text-xs font-medium text-slate-700">
            Barang Masuk (30 Hari)
          </p>
          <p className="text-3xl font-extrabold tracking-tight my-1.5">
            340 Unit
          </p>
          <p className="text-xs text-slate-600">14 Transaksi Restock</p>
        </div>

        <div className="bg-white text-[#04132B] rounded-2xl p-5 shadow-sm flex flex-col justify-between min-h-[120px]">
          <p className="text-xs font-medium text-slate-700">
            Barang Keluar (30 Hari)
          </p>
          <p className="text-3xl font-extrabold tracking-tight my-1.5">
            285 Unit
          </p>
          <p className="text-xs text-slate-600">18 Return Tercatat</p>
        </div>
      </div>

      {/* Baris 2: Tabel Data Barang */}
      <div className="bg-white rounded-2xl p-5 shadow-sm border border-slate-200/70">
        <div className="flex items-center justify-between gap-3 mb-3.5">
          <h2 className="text-sm sm:text-base font-bold text-[#04132B]">
            Daftar Data Suku Cadang
          </h2>
          <span className="text-xs text-slate-500">
            Menampilkan {filteredRows.length} dari {barangRows.length} SKU
          </span>
        </div>

        <div className="overflow-x-auto rounded-xl border border-slate-200/70">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="bg-slate-50/90 border-b border-slate-200/70 text-[11px] font-bold uppercase tracking-wider text-slate-600">
                <th className="py-3 px-4">Kode SKU</th>
                <th className="py-3 px-4">Nama Barang</th>
                <th className="py-3 px-4 text-center">Tipe Motor</th>
                <th className="py-3 px-4">Supplier</th>
                <th className="py-3 px-4 text-center">Stok Layak</th>
                <th className="py-3 px-4 text-center">Stok Rusak</th>
                <th className="py-3 px-4 text-center">Batas Min</th>
                <th className="py-3 px-4 text-center">Aksi</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 text-xs sm:text-sm text-slate-700">
              {filteredRows.length === 0 ? (
                <tr>
                  <td
                    colSpan={8}
                    className="py-8 text-center text-xs sm:text-sm text-slate-500"
                  >
                    Tidak ada data barang yang cocok dengan filter saat ini.
                  </td>
                </tr>
              ) : (
                filteredRows.map((row) => {
                  const stokStatus = getStokStatus(row.stokLayak, row.batasMin);
                  return (
                    <tr
                      key={row.id}
                      className="hover:bg-slate-50/90 transition-colors"
                    >
                      <td className="py-3 px-4 whitespace-nowrap">
                        <span className="inline-block px-2.5 py-0.5 rounded-md bg-slate-100 text-xs font-bold text-[#04132B]">
                          {row.sku}
                        </span>
                      </td>
                      <td className="py-3 px-4 font-semibold text-[#04132B]">
                        {row.nama}
                      </td>
                      <td className="py-3 px-4 text-center whitespace-nowrap">
                        <span
                          className={`inline-block px-2.5 py-0.5 rounded-full text-xs font-semibold ${getTipeBadge(
                            row.tipeMotor,
                          )}`}
                        >
                          {row.tipeMotor}
                        </span>
                      </td>
                      <td className="py-3 px-4 text-slate-600 whitespace-nowrap">
                        {row.supplier}
                      </td>
                      <td className="py-3 px-4 text-center whitespace-nowrap">
                        <div className="inline-flex flex-col items-center gap-1">
                          <span className={`font-bold ${stokStatus.textClass}`}>
                            {row.stokLayak} {row.satuan}
                          </span>
                          <span
                            className={`px-2 py-0.2 rounded-full text-[10px] font-bold ${stokStatus.badgeClass}`}
                          >
                            {stokStatus.label}
                          </span>
                        </div>
                      </td>
                      <td className="py-3 px-4 text-center whitespace-nowrap">
                        <span
                          className={`font-semibold ${
                            row.stokRusak > 0
                              ? "text-amber-700"
                              : "text-slate-400"
                          }`}
                        >
                          {row.stokRusak > 0
                            ? `${row.stokRusak} ${row.satuan}`
                            : "0"}
                        </span>
                      </td>
                      <td className="py-3 px-4 text-center font-semibold text-slate-600 whitespace-nowrap">
                        {row.batasMin} {row.satuan}
                      </td>
                      <td className="py-3 px-4 text-center whitespace-nowrap">
                        <button
                          type="button"
                          onClick={() => handleOpenEdit(row)}
                          className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg bg-orange-50 hover:bg-[#FF7A1A] text-[#d9620c] hover:text-white font-semibold text-xs transition cursor-pointer"
                        >
                          <Pencil className="w-3 h-3" />
                          <span>Edit</span>
                        </button>
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Modal Edit Barang */}
      {editingItem && (
        <div
          onClick={() => setEditingItem(null)}
          className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/45 backdrop-blur-[1px]"
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="bg-white rounded-2xl w-full max-w-md p-5 shadow-xl border border-slate-200"
          >
            <div className="flex items-center justify-between pb-3 border-b border-slate-100">
              <div>
                <h3 className="text-base font-bold text-[#04132B]">
                  Edit Barang ({editingItem.sku})
                </h3>
                <p className="text-xs text-slate-500">
                  Perbarui detail barang, supplier, atau batas stok
                </p>
              </div>
              <button
                type="button"
                onClick={() => setEditingItem(null)}
                className="p-1.5 rounded-lg text-slate-400 hover:text-slate-700 hover:bg-slate-100 cursor-pointer"
                aria-label="Tutup Modal"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <form
              onSubmit={handleSaveEdit}
              className="mt-4 space-y-3 text-xs sm:text-sm"
            >
              <div>
                <label className="block font-semibold text-[#04132B] mb-1">
                  Nama Barang
                </label>
                <input
                  type="text"
                  value={editingItem.nama}
                  onChange={(e) =>
                    setEditingItem({ ...editingItem, nama: e.target.value })
                  }
                  className="w-full px-3.5 py-2 rounded-xl border border-slate-300 text-slate-800 focus:outline-none focus:border-[#FF7A1A]"
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block font-semibold text-[#04132B] mb-1">
                    Tipe Motor
                  </label>
                  <select
                    value={editingItem.tipeMotor}
                    onChange={(e) =>
                      setEditingItem({
                        ...editingItem,
                        tipeMotor: e.target.value,
                      })
                    }
                    className="w-full px-3.5 py-2 rounded-xl border border-slate-300 text-slate-800 bg-white focus:outline-none focus:border-[#FF7A1A]"
                  >
                    {tipeOptions.map((tipe) => (
                      <option key={tipe} value={tipe}>
                        {tipe}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block font-semibold text-[#04132B] mb-1">
                    Supplier
                  </label>
                  <input
                    type="text"
                    list="data-barang-supplier-options"
                    value={editingItem.supplier}
                    onChange={(e) =>
                      setEditingItem({
                        ...editingItem,
                        supplier: e.target.value,
                      })
                    }
                    className="w-full px-3.5 py-2 rounded-xl border border-slate-300 text-slate-800 focus:outline-none focus:border-[#FF7A1A]"
                  />
                  <datalist id="data-barang-supplier-options">
                    {supplierOptions.map((sup) => (
                      <option key={sup} value={sup} />
                    ))}
                  </datalist>
                </div>
              </div>

              <div className="grid grid-cols-3 gap-2.5">
                <div>
                  <label className="block font-semibold text-[#04132B] mb-1">
                    Stok Layak
                  </label>
                  <input
                    type="number"
                    min="0"
                    value={editingItem.stokLayak}
                    onChange={(e) =>
                      setEditingItem({
                        ...editingItem,
                        stokLayak: e.target.value,
                      })
                    }
                    className="w-full px-3 py-2 rounded-xl border border-slate-300 text-slate-800 focus:outline-none focus:border-[#FF7A1A]"
                  />
                </div>
                <div>
                  <label className="block font-semibold text-[#04132B] mb-1">
                    Stok Rusak
                  </label>
                  <input
                    type="number"
                    min="0"
                    value={editingItem.stokRusak}
                    onChange={(e) =>
                      setEditingItem({
                        ...editingItem,
                        stokRusak: e.target.value,
                      })
                    }
                    className="w-full px-3 py-2 rounded-xl border border-slate-300 text-slate-800 focus:outline-none focus:border-[#FF7A1A]"
                  />
                </div>
                <div>
                  <label className="block font-semibold text-[#04132B] mb-1">
                    Batas Min
                  </label>
                  <input
                    type="number"
                    min="0"
                    value={editingItem.batasMin}
                    onChange={(e) =>
                      setEditingItem({
                        ...editingItem,
                        batasMin: e.target.value,
                      })
                    }
                    className="w-full px-3 py-2 rounded-xl border border-slate-300 text-slate-800 focus:outline-none focus:border-[#FF7A1A]"
                  />
                </div>
              </div>

              <div className="pt-3 flex items-center justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setEditingItem(null)}
                  className="px-4 py-2 rounded-xl border border-slate-200 text-slate-600 font-semibold text-xs hover:bg-slate-50 cursor-pointer"
                >
                  Batal
                </button>
                <button
                  type="submit"
                  className="px-4 py-2 rounded-xl bg-[#FF7A1A] hover:bg-[#e5680e] text-white font-semibold text-xs cursor-pointer"
                >
                  Simpan Perubahan
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
