import { useMemo, useState } from "react";
import { Search, X } from "lucide-react";
import { toast } from "sonner";

const initialBarangRows = [
  {
    id: 1,
    sku: "KMP-002",
    nama: "Kampas Rem Depan Vario",
    tipeMotor: "Matic",
    supplier: "2.5 Unit",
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
    supplier: "2.0 Unit",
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
    supplier: "2.4 Unit",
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
    supplier: "2.5 Unit",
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
    supplier: "2.2 Unit",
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
    supplier: "1.8 Unit",
    stokLayak: 10,
    stokRusak: 1,
    batasMin: 5,
    satuan: "Set",
  },
  {
    id: 7,
    sku: "KMP-005",
    nama: "Kampas Rem Belakang Sport",
    tipeMotor: "Sport",
    supplier: "2.1 Unit",
    stokLayak: 10,
    stokRusak: 4,
    batasMin: 5,
    satuan: "Btl",
  },
  {
    id: 8,
    sku: "FLT-002",
    nama: "Filter Udara Racing",
    tipeMotor: "Sport",
    supplier: "2.5 Unit",
    stokLayak: 10,
    stokRusak: 2,
    batasMin: 5,
    satuan: "Pcs",
  },
];

const tipeFilters = ["Semua Tipe", "Matic", "Sport"];

export default function DataBarang() {
  const [barangRows, setBarangRows] = useState(initialBarangRows);
  const [searchQuery, setSearchQuery] = useState("");
  const [selectedTipe, setSelectedTipe] = useState("Semua Tipe");
  const [editingItem, setEditingItem] = useState(null);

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

  const handleOpenEdit = (item) => {
    setEditingItem({ ...item });
  };

  const handleSaveEdit = (e) => {
    e.preventDefault();
    if (!editingItem) return;

    setBarangRows((prev) =>
      prev.map((row) =>
        row.id === editingItem.id
          ? {
              ...row,
              nama: editingItem.nama.trim() || row.nama,
              tipeMotor: editingItem.tipeMotor,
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
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
        <div className="relative w-full sm:w-64">
          <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Search"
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
                    ? "bg-[#CBD0D8] text-[#04132B] shadow-2xs"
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
            128 SKU
          </p>
          <p className="text-xs text-slate-300">1.420 Unit Layak Jual</p>
        </div>

        <div className="bg-[#FF7A1A] text-white rounded-2xl p-5 shadow-sm flex flex-col justify-between min-h-[120px]">
          <p className="text-xs font-medium text-white/95">
            Stok Kritis & Menipis
          </p>
          <p className="text-3xl font-extrabold tracking-tight my-1.5">
            6 Item
          </p>
          <p className="text-xs text-white/90">2 Kritis • 4 Menipis</p>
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

        <div className="bg-[#E5E7EB] text-[#04132B] rounded-2xl p-5 shadow-sm flex flex-col justify-between min-h-[120px]">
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
        <h2 className="text-sm sm:text-base font-bold text-[#04132B] mb-3">
          Tabel Prediksi Kebutuhan Stok & Rekomendasi restock
        </h2>

        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="border-b border-slate-200 text-xs font-bold text-[#04132B]">
                <th className="py-2.5 pr-4">Kode SKU</th>
                <th className="py-2.5 px-4">Nama Barang</th>
                <th className="py-2.5 px-4 text-center">Tipe Motor</th>
                <th className="py-2.5 px-4 text-center">Supplier</th>
                <th className="py-2.5 px-4 text-center">Stok Layak</th>
                <th className="py-2.5 px-4 text-center">Stok Rusak</th>
                <th className="py-2.5 px-4 text-center">Batas Min</th>
                <th className="py-2.5 pl-4 text-right">Aksi</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 text-xs sm:text-sm text-slate-700">
              {filteredRows.length === 0 ? (
                <tr>
                  <td
                    colSpan={8}
                    className="py-6 text-center text-xs sm:text-sm text-slate-500"
                  >
                    Tidak ada data barang yang cocok dengan filter saat ini.
                  </td>
                </tr>
              ) : (
                filteredRows.map((row) => (
                  <tr key={row.id} className="hover:bg-slate-50/80 transition">
                    <td className="py-3 pr-4 font-bold text-[#04132B]">
                      {row.sku}
                    </td>
                    <td className="py-3 px-4 font-medium text-slate-800">
                      {row.nama}
                    </td>
                    <td className="py-3 px-4 text-center font-semibold text-[#04132B]">
                      {row.tipeMotor}
                    </td>
                    <td className="py-3 px-4 text-center font-semibold text-[#04132B]">
                      {row.supplier}
                    </td>
                    <td className="py-3 px-4 text-center font-semibold text-[#04132B]">
                      {row.stokLayak} {row.satuan}
                    </td>
                    <td className="py-3 px-4 text-center text-slate-700">
                      {row.stokRusak > 0
                        ? `${row.stokRusak} ${row.satuan}`
                        : "0"}
                    </td>
                    <td className="py-3 px-4 text-center font-semibold text-[#04132B]">
                      {row.batasMin} {row.satuan}
                    </td>
                    <td className="py-3 pl-4 text-right">
                      <button
                        type="button"
                        onClick={() => handleOpenEdit(row)}
                        className="font-semibold text-[#FF7A1A] hover:text-[#e5680e] hover:underline transition cursor-pointer"
                      >
                        Edit
                      </button>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Modal Edit Barang */}
      {editingItem && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/40">
          <div className="bg-white rounded-2xl w-full max-w-md p-5 shadow-xl border border-slate-200">
            <div className="flex items-center justify-between pb-3 border-b border-slate-100">
              <div>
                <h3 className="text-base font-bold text-[#04132B]">
                  Edit Barang ({editingItem.sku})
                </h3>
                <p className="text-xs text-slate-500">
                  Perbarui stok layak, stok rusak, atau batas minimum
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
                <label className="block font-medium text-slate-700 mb-1">
                  Nama Barang
                </label>
                <input
                  type="text"
                  value={editingItem.nama}
                  onChange={(e) =>
                    setEditingItem({ ...editingItem, nama: e.target.value })
                  }
                  className="w-full px-3.5 py-2 rounded-xl border border-slate-200 text-slate-800 focus:outline-none focus:border-[#FF7A1A]"
                />
              </div>

              <div>
                <label className="block font-medium text-slate-700 mb-1">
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
                  className="w-full px-3.5 py-2 rounded-xl border border-slate-200 text-slate-800 bg-white focus:outline-none focus:border-[#FF7A1A]"
                >
                  <option value="Matic">Matic</option>
                  <option value="Sport">Sport</option>
                  <option value="Universal">Universal</option>
                </select>
              </div>

              <div className="grid grid-cols-3 gap-2.5">
                <div>
                  <label className="block font-medium text-slate-700 mb-1">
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
                    className="w-full px-3 py-2 rounded-xl border border-slate-200 text-slate-800 focus:outline-none focus:border-[#FF7A1A]"
                  />
                </div>
                <div>
                  <label className="block font-medium text-slate-700 mb-1">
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
                    className="w-full px-3 py-2 rounded-xl border border-slate-200 text-slate-800 focus:outline-none focus:border-[#FF7A1A]"
                  />
                </div>
                <div>
                  <label className="block font-medium text-slate-700 mb-1">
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
                    className="w-full px-3 py-2 rounded-xl border border-slate-200 text-slate-800 focus:outline-none focus:border-[#FF7A1A]"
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
