import { useEffect, useMemo, useState } from "react";
import { Search, X, Pencil } from "lucide-react";
import { toast } from "sonner";

const initialSupplierRows = [
  {
    id: 1,
    kode: "SPL-001",
    nama: "CV Sukses Jaya",
    kontak: "0812-345-6789",
    alamat: "Padang",
    wilayah: "Lokal",
    leadTime: "2 Hari",
    itemUtama: "Kampas, Busi",
    rating: "95%",
  },
  {
    id: 2,
    kode: "SPL-002",
    nama: "PT Nusantara Oli",
    kontak: "0812-345-6789",
    alamat: "Padang",
    wilayah: "Lokal",
    leadTime: "8 Hari",
    itemUtama: "Oli Mesin",
    rating: "89%",
  },
  {
    id: 3,
    kode: "SPL-003",
    nama: "UD Bintang Part",
    kontak: "0812-345-6789",
    alamat: "Padang",
    wilayah: "Lokal",
    leadTime: "1 Hari",
    itemUtama: "Gear",
    rating: "76%",
  },
  {
    id: 4,
    kode: "SPL-004",
    nama: "PT Astra",
    kontak: "0812-345-6789",
    alamat: "Pekanbaru",
    wilayah: "Luar Daerah",
    leadTime: "10 Hari",
    itemUtama: "Rantai",
    rating: "90%",
  },
  {
    id: 5,
    kode: "SPL-005",
    nama: "CV Motor Mandiri",
    kontak: "0812-345-6789",
    alamat: "Padang",
    wilayah: "Lokal",
    leadTime: "10 Hari",
    itemUtama: "Suku Cadang",
    rating: "80%",
  },
  {
    id: 6,
    kode: "SPL-006",
    nama: "CV Nusantara",
    kontak: "0812-345-6789",
    alamat: "Medan",
    wilayah: "Luar Daerah",
    leadTime: "10 Hari",
    itemUtama: "Aksesoris & Ban",
    rating: "85%",
  },
  {
    id: 7,
    kode: "SPL-007",
    nama: "CV Motor Kita",
    kontak: "0812-345-6789",
    alamat: "Padang",
    wilayah: "Lokal",
    leadTime: "10 Hari",
    itemUtama: "Kampas Rem",
    rating: "92%",
  },
  {
    id: 8,
    kode: "SPL-008",
    nama: "CV Astra",
    kontak: "0812-345-6789",
    alamat: "Padang",
    wilayah: "Lokal",
    leadTime: "10 Hari",
    itemUtama: "Rantai",
    rating: "99%",
  },
];

const wilayahFilters = ["Semua Wilayah", "Lokal", "Luar Daerah"];

const emptySupplierForm = {
  id: null,
  kode: "",
  nama: "",
  kontak: "",
  alamat: "Padang",
  wilayah: "Lokal",
  leadTime: "3 Hari",
  itemUtama: "",
  rating: "90%",
};

const parseLeadTimeDays = (leadTimeStr) => {
  const parsed = parseFloat(String(leadTimeStr || "").replace(/[^0-9.]/g, ""));
  return Number.isNaN(parsed) ? 0 : parsed;
};

const getLeadTimeStatus = (leadTimeStr) => {
  const hari = parseLeadTimeDays(leadTimeStr);
  if (hari <= 3) {
    return {
      label: "Aman",
      className: "bg-emerald-50 text-emerald-700 ring-1 ring-emerald-200",
    };
  }
  if (hari <= 7) {
    return {
      label: "Menipis",
      className: "bg-amber-50 text-amber-800 ring-1 ring-amber-200",
    };
  }
  return {
    label: "Kritis",
    className: "bg-red-50 text-red-700 ring-1 ring-red-200",
  };
};

const getRatingBadge = (ratingStr) => {
  const num = parseFloat(String(ratingStr).replace("%", "")) || 0;
  if (num >= 90) {
    return "bg-emerald-50 text-emerald-700 ring-1 ring-emerald-200";
  }
  if (num >= 80) {
    return "bg-amber-50 text-amber-800 ring-1 ring-amber-200";
  }
  return "bg-red-50 text-red-700 ring-1 ring-red-200";
};

export default function DataSupplier() {
  const [supplierRows, setSupplierRows] = useState(initialSupplierRows);
  const [searchQuery, setSearchQuery] = useState("");
  const [selectedWilayah, setSelectedWilayah] = useState("Semua Wilayah");
  const [modalMode, setModalMode] = useState(null); // "add" | "edit" | null
  const [formSupplier, setFormSupplier] = useState(emptySupplierForm);

  useEffect(() => {
    if (!modalMode) return;
    const handleKeyDown = (e) => {
      if (e.key === "Escape") {
        setModalMode(null);
        setFormSupplier(emptySupplierForm);
      }
    };
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [modalMode]);

  const filteredRows = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return supplierRows.filter((item) => {
      const matchWilayah =
        selectedWilayah === "Semua Wilayah" ||
        item.wilayah.toLowerCase() === selectedWilayah.toLowerCase();
      const matchQuery =
        !q ||
        item.kode.toLowerCase().includes(q) ||
        item.nama.toLowerCase().includes(q) ||
        item.alamat.toLowerCase().includes(q) ||
        item.itemUtama.toLowerCase().includes(q) ||
        item.kontak.toLowerCase().includes(q);
      return matchWilayah && matchQuery;
    });
  }, [supplierRows, searchQuery, selectedWilayah]);

  const avgLeadTime = useMemo(() => {
    if (!supplierRows.length) return "0.0 Hari";
    const totalHari = supplierRows.reduce(
      (sum, row) => sum + parseLeadTimeDays(row.leadTime),
      0,
    );
    return `${(totalHari / supplierRows.length).toFixed(1)} Hari`;
  }, [supplierRows]);

  const handleOpenAdd = () => {
    const nextNumber = String(supplierRows.length + 1).padStart(3, "0");
    setFormSupplier({
      ...emptySupplierForm,
      kode: `SPL-${nextNumber}`,
    });
    setModalMode("add");
  };

  const handleOpenEdit = (item) => {
    setFormSupplier({ ...item });
    setModalMode("edit");
  };

  const handleCloseModal = () => {
    setModalMode(null);
    setFormSupplier(emptySupplierForm);
  };

  const handleSubmitSupplier = (e) => {
    e.preventDefault();
    if (!formSupplier.nama.trim() || !formSupplier.itemUtama.trim()) {
      toast.error("Nama supplier dan item utama wajib diisi.");
      return;
    }

    const formattedRating = formSupplier.rating.toString().includes("%")
      ? formSupplier.rating.toString().trim()
      : `${formSupplier.rating.toString().trim()}%`;

    const formattedLeadTime = formSupplier.leadTime
      .toString()
      .toLowerCase()
      .includes("hari")
      ? formSupplier.leadTime.toString().trim()
      : `${formSupplier.leadTime.toString().trim()} Hari`;

    if (modalMode === "add") {
      const newRow = {
        ...formSupplier,
        id: Date.now(),
        kode: formSupplier.kode.trim() || "SPL-NEW",
        nama: formSupplier.nama.trim(),
        kontak: formSupplier.kontak.trim() || "0812-345-6789",
        alamat: formSupplier.alamat.trim() || "Padang",
        leadTime: formattedLeadTime,
        itemUtama: formSupplier.itemUtama.trim(),
        rating: formattedRating,
      };
      setSupplierRows((prev) => [...prev, newRow]);
      toast.success(`Supplier ${newRow.nama} berhasil ditambahkan.`);
    } else if (modalMode === "edit") {
      setSupplierRows((prev) =>
        prev.map((row) =>
          row.id === formSupplier.id
            ? {
                ...row,
                kode: formSupplier.kode.trim() || row.kode,
                nama: formSupplier.nama.trim(),
                kontak: formSupplier.kontak.trim() || row.kontak,
                alamat: formSupplier.alamat.trim() || row.alamat,
                wilayah: formSupplier.wilayah,
                leadTime: formattedLeadTime,
                itemUtama: formSupplier.itemUtama.trim(),
                rating: formattedRating,
              }
            : row,
        ),
      );
      toast.success(`Data supplier ${formSupplier.kode} berhasil diperbarui.`);
    }

    handleCloseModal();
  };

  return (
    <div className="space-y-4">
      {/* Baris Filter: Search + Filter Wilayah + Tombol Tambah Supplier */}
      <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-3">
        <div className="flex flex-wrap items-center gap-2">
          <div className="relative w-52 sm:w-56">
            <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Cari supplier atau item..."
              aria-label="Cari supplier"
              className="w-full pl-9 pr-4 py-1.5 rounded-full bg-white border border-slate-200 text-xs sm:text-sm text-slate-700 placeholder-slate-400 shadow-2xs focus:outline-none focus:border-[#FF7A1A] focus:ring-3 focus:ring-[#FF7A1A]/15 transition"
            />
          </div>

          {wilayahFilters.map((wilayah) => {
            const isActive = selectedWilayah === wilayah;
            return (
              <button
                key={wilayah}
                type="button"
                onClick={() => setSelectedWilayah(wilayah)}
                className={`px-3.5 py-1.5 rounded-full text-xs font-semibold transition cursor-pointer ${
                  isActive
                    ? "bg-[#04132B] text-white shadow-2xs"
                    : "bg-white text-[#04132B] border border-slate-200 hover:bg-slate-50"
                }`}
              >
                {wilayah}
              </button>
            );
          })}
        </div>

        <button
          type="button"
          onClick={handleOpenAdd}
          className="inline-flex items-center justify-center bg-[#FF7A1A] hover:bg-[#e5680e] active:scale-[0.99] text-white font-semibold text-xs sm:text-sm px-5 py-2 rounded-xl shadow-xs transition cursor-pointer self-start md:self-auto"
        >
          + Tambah Supplier
        </button>
      </div>

      {/* Baris 1: 4 Kartu Ringkasan Supplier */}
      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
        <div className="bg-[#04132B] text-white rounded-2xl p-5 shadow-sm flex flex-col justify-between min-h-[124px]">
          <p className="text-xs font-semibold text-slate-200">Total Pemasok</p>
          <p className="text-2xl sm:text-3xl font-extrabold tracking-tight my-1.5">
            {supplierRows.length} Supplier
          </p>
          <p className="text-xs text-slate-300">Aktif & terverifikasi</p>
        </div>

        <div className="bg-[#FF7A1A] text-white rounded-2xl p-5 shadow-sm flex flex-col justify-between min-h-[124px]">
          <p className="text-xs font-semibold text-white/95">Pesanan Aktif</p>
          <p className="text-2xl sm:text-3xl font-extrabold tracking-tight my-1.5">
            14 Pengiriman
          </p>
          <div className="flex items-center gap-4 text-xs text-white/95">
            <span>2 Kritis</span>
            <span>4 Menipis</span>
          </div>
        </div>

        <div className="bg-[#DCDFE4] text-[#04132B] rounded-2xl p-5 shadow-sm flex flex-col justify-between min-h-[124px]">
          <p className="text-xs font-semibold text-slate-800">Avg. Lead Time</p>
          <p className="text-2xl sm:text-3xl font-extrabold tracking-tight my-1.5">
            {avgLeadTime}
          </p>
          <p className="text-xs text-slate-700">Waktu tunggu pengiriman</p>
        </div>

        <div className="bg-white text-[#04132B] rounded-2xl p-5 shadow-sm border border-slate-200/70 flex flex-col justify-between min-h-[124px]">
          <p className="text-xs font-semibold text-slate-800">Mitra Utama</p>
          <p className="text-2xl sm:text-3xl font-extrabold tracking-tight my-1.5">
            3 Supplier
          </p>
          <p className="text-xs text-slate-600">Paling sering digunakan</p>
        </div>
      </div>

      {/* Baris 2: Tabel Daftar Mitra Supplier */}
      <div className="bg-white rounded-2xl p-5 shadow-sm border border-slate-200/70">
        <div className="flex items-center justify-between gap-3 mb-3.5">
          <h2 className="text-sm sm:text-base font-bold text-[#04132B]">
            Daftar Mitra Supplier (Pemasok)
          </h2>
          <span className="text-xs text-slate-500">
            Menampilkan {filteredRows.length} dari {supplierRows.length}{" "}
            supplier
          </span>
        </div>

        <div className="overflow-x-auto rounded-xl border border-slate-200/70">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="bg-slate-50/90 border-b border-slate-200/70 text-[11px] font-bold uppercase tracking-wider text-slate-600">
                <th className="py-3 px-4">Kode Spl</th>
                <th className="py-3 px-4">Nama Supplier</th>
                <th className="py-3 px-4 text-center">Kontak / Hp</th>
                <th className="py-3 px-4 text-center">Alamat</th>
                <th className="py-3 px-4 text-center">Lead Time</th>
                <th className="py-3 px-4 text-center">Item Utama</th>
                <th className="py-3 px-4 text-center">Rating Kinerja</th>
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
                    Tidak ada data supplier yang sesuai dengan filter saat ini.
                  </td>
                </tr>
              ) : (
                filteredRows.map((row) => {
                  const leadStatus = getLeadTimeStatus(row.leadTime);
                  return (
                    <tr
                      key={row.id}
                      className="hover:bg-slate-50/90 transition-colors"
                    >
                      <td className="py-3 px-4 whitespace-nowrap">
                        <span className="inline-block px-2.5 py-0.5 rounded-md bg-slate-100 text-xs font-bold text-[#04132B]">
                          {row.kode}
                        </span>
                      </td>
                      <td className="py-3 px-4 font-semibold text-[#04132B]">
                        {row.nama}
                      </td>
                      <td className="py-3 px-4 text-center font-medium text-slate-700 whitespace-nowrap">
                        {row.kontak}
                      </td>
                      <td className="py-3 px-4 text-center font-medium text-slate-700 whitespace-nowrap">
                        {row.alamat}
                      </td>
                      <td className="py-3 px-4 text-center whitespace-nowrap">
                        <div className="inline-flex flex-col items-center gap-1">
                          <span className="font-bold text-[#04132B]">
                            {row.leadTime}
                          </span>
                          <span
                            className={`px-2 py-0.5 rounded-full text-[10px] font-bold ${leadStatus.className}`}
                          >
                            {leadStatus.label}
                          </span>
                        </div>
                      </td>
                      <td className="py-3 px-4 text-center text-slate-600 whitespace-nowrap">
                        {row.itemUtama}
                      </td>
                      <td className="py-3 px-4 text-center whitespace-nowrap">
                        <span
                          className={`inline-block px-2.5 py-0.5 rounded-full text-xs font-bold ${getRatingBadge(
                            row.rating,
                          )}`}
                        >
                          {row.rating}
                        </span>
                      </td>
                      <td className="py-3 px-4 text-center whitespace-nowrap">
                        <button
                          type="button"
                          onClick={() => handleOpenEdit(row)}
                          className="inline-flex items-center gap-1 px-3 py-1 rounded-lg bg-orange-50 hover:bg-[#FF7A1A] text-[#d9620c] hover:text-white font-semibold text-xs transition cursor-pointer"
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

      {/* Modal Tambah / Edit Supplier */}
      {modalMode && (
        <div
          onClick={handleCloseModal}
          className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/40"
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="bg-white rounded-2xl w-full max-w-md p-5 shadow-xl border border-slate-200"
          >
            <div className="flex items-center justify-between pb-3 border-b border-slate-100">
              <div>
                <h3 className="text-base font-bold text-[#04132B]">
                  {modalMode === "add"
                    ? "Tambah Supplier Baru"
                    : `Edit Supplier (${formSupplier.kode})`}
                </h3>
                <p className="text-xs text-slate-500">
                  Lengkapi informasi kontak, lead time, dan item utama pemasok
                </p>
              </div>
              <button
                type="button"
                onClick={handleCloseModal}
                className="p-1.5 rounded-lg text-slate-400 hover:text-slate-700 hover:bg-slate-100 cursor-pointer"
                aria-label="Tutup Modal"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <form
              onSubmit={handleSubmitSupplier}
              className="mt-4 space-y-3 text-xs sm:text-sm"
            >
              <div className="grid grid-cols-3 gap-2.5">
                <div>
                  <label className="block font-medium text-slate-700 mb-1">
                    Kode Spl
                  </label>
                  <input
                    type="text"
                    value={formSupplier.kode}
                    onChange={(e) =>
                      setFormSupplier({ ...formSupplier, kode: e.target.value })
                    }
                    className="w-full px-3 py-2 rounded-xl border border-slate-200 text-slate-800 focus:outline-none focus:border-[#FF7A1A]"
                  />
                </div>
                <div className="col-span-2">
                  <label className="block font-medium text-slate-700 mb-1">
                    Nama Supplier
                  </label>
                  <input
                    type="text"
                    placeholder="Contoh: CV Sukses Jaya"
                    value={formSupplier.nama}
                    onChange={(e) =>
                      setFormSupplier({ ...formSupplier, nama: e.target.value })
                    }
                    className="w-full px-3.5 py-2 rounded-xl border border-slate-200 text-slate-800 focus:outline-none focus:border-[#FF7A1A]"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-2.5">
                <div>
                  <label className="block font-medium text-slate-700 mb-1">
                    Kontak / Hp
                  </label>
                  <input
                    type="text"
                    placeholder="0812-345-6789"
                    value={formSupplier.kontak}
                    onChange={(e) =>
                      setFormSupplier({
                        ...formSupplier,
                        kontak: e.target.value,
                      })
                    }
                    className="w-full px-3.5 py-2 rounded-xl border border-slate-200 text-slate-800 focus:outline-none focus:border-[#FF7A1A]"
                  />
                </div>
                <div>
                  <label className="block font-medium text-slate-700 mb-1">
                    Alamat / Kota
                  </label>
                  <input
                    type="text"
                    placeholder="Padang"
                    value={formSupplier.alamat}
                    onChange={(e) =>
                      setFormSupplier({
                        ...formSupplier,
                        alamat: e.target.value,
                      })
                    }
                    className="w-full px-3.5 py-2 rounded-xl border border-slate-200 text-slate-800 focus:outline-none focus:border-[#FF7A1A]"
                  />
                </div>
              </div>

              <div className="grid grid-cols-3 gap-2.5">
                <div>
                  <label className="block font-medium text-slate-700 mb-1">
                    Wilayah
                  </label>
                  <select
                    value={formSupplier.wilayah}
                    onChange={(e) =>
                      setFormSupplier({
                        ...formSupplier,
                        wilayah: e.target.value,
                      })
                    }
                    className="w-full px-3 py-2 rounded-xl border border-slate-200 text-slate-800 bg-white focus:outline-none focus:border-[#FF7A1A]"
                  >
                    <option value="Lokal">Lokal</option>
                    <option value="Luar Daerah">Luar Daerah</option>
                  </select>
                </div>
                <div>
                  <label className="block font-medium text-slate-700 mb-1">
                    Lead Time
                  </label>
                  <input
                    type="text"
                    placeholder="2 Hari"
                    value={formSupplier.leadTime}
                    onChange={(e) =>
                      setFormSupplier({
                        ...formSupplier,
                        leadTime: e.target.value,
                      })
                    }
                    className="w-full px-3 py-2 rounded-xl border border-slate-200 text-slate-800 focus:outline-none focus:border-[#FF7A1A]"
                  />
                </div>
                <div>
                  <label className="block font-medium text-slate-700 mb-1">
                    Rating Kinerja
                  </label>
                  <input
                    type="text"
                    placeholder="95%"
                    value={formSupplier.rating}
                    onChange={(e) =>
                      setFormSupplier({
                        ...formSupplier,
                        rating: e.target.value,
                      })
                    }
                    className="w-full px-3 py-2 rounded-xl border border-slate-200 text-slate-800 focus:outline-none focus:border-[#FF7A1A]"
                  />
                </div>
              </div>

              <div>
                <label className="block font-medium text-slate-700 mb-1">
                  Item Utama
                </label>
                <input
                  type="text"
                  placeholder="Contoh: Kampas Rem, Busi"
                  value={formSupplier.itemUtama}
                  onChange={(e) =>
                    setFormSupplier({
                      ...formSupplier,
                      itemUtama: e.target.value,
                    })
                  }
                  className="w-full px-3.5 py-2 rounded-xl border border-slate-200 text-slate-800 focus:outline-none focus:border-[#FF7A1A]"
                />
              </div>

              <div className="pt-3 flex items-center justify-end gap-2">
                <button
                  type="button"
                  onClick={handleCloseModal}
                  className="px-4 py-2 rounded-xl border border-slate-200 text-slate-600 font-semibold text-xs hover:bg-slate-50 cursor-pointer"
                >
                  Batal
                </button>
                <button
                  type="submit"
                  className="px-4 py-2 rounded-xl bg-[#FF7A1A] hover:bg-[#e5680e] text-white font-semibold text-xs cursor-pointer"
                >
                  {modalMode === "add" ? "Simpan Supplier" : "Simpan Perubahan"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
