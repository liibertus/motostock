import { useEffect, useMemo, useState } from "react";
import {
  Search,
  X,
  Pencil,
  Trash2,
  AlertTriangle,
  ChevronLeft,
  ChevronRight,
} from "lucide-react";
import { toast } from "sonner";
import api from "../api/axios";
import { useAuth } from "../context/AuthContext";
import { useInventory } from "../context/useInventory";

const wilayahFilters = ["Semua Wilayah", "Lokal", "Luar Daerah"];
const ITEMS_PER_PAGE = 10;

const emptySupplierForm = {
  id: null,
  kode: "",
  nama: "",
  contactPerson: "",
  kontak: "",
  email: "",
  alamat: "",
  wilayah: "Lokal",
  itemUtama: "",
};

const mapSupplierRow = (s) => ({
  id: s.supplier_id,
  kode: s.supplier_code,
  nama: s.supplier_name,
  contactPerson: s.contact_person || "-",
  kontak: s.phone_number || "-",
  email: s.email || "",
  alamat: s.address || "-",
  wilayah: s.region_type || "Lokal",
  itemUtama: s.main_items || "-",
  totalPurchases: Number(s._count?.purchases || 0),
});

export default function DataSupplier() {
  const { user } = useAuth();
  const { refreshInventory } = useInventory();
  const isAdmin = user?.role === "admin";

  const [supplierRows, setSupplierRows] = useState([]);
  const [searchQuery, setSearchQuery] = useState("");
  const [selectedWilayah, setSelectedWilayah] = useState("Semua Wilayah");
  const [currentPage, setCurrentPage] = useState(1);

  const [modalMode, setModalMode] = useState(null); // "add" | "edit" | null
  const [formSupplier, setFormSupplier] = useState(emptySupplierForm);
  const [saving, setSaving] = useState(false);
  const [deleteTarget, setDeleteTarget] = useState(null);
  const [deleting, setDeleting] = useState(false);

  const reloadSuppliers = async () => {
    try {
      const { data } = await api.get("/suppliers");
      setSupplierRows((data?.data || []).map(mapSupplierRow));
    } catch (error) {
      toast.error(
        error.response?.data?.message || "Gagal memuat data supplier.",
      );
    }
  };

  useEffect(() => {
    const loadInitial = async () => {
      try {
        const { data } = await api.get("/suppliers");
        setSupplierRows((data?.data || []).map(mapSupplierRow));
      } catch (error) {
        toast.error(
          error.response?.data?.message || "Gagal memuat data supplier.",
        );
      }
    };
    loadInitial();
  }, []);

  useEffect(() => {
    if (!modalMode && !deleteTarget) return;
    const handleKeyDown = (e) => {
      if (e.key === "Escape") {
        setModalMode(null);
        setFormSupplier(emptySupplierForm);
        setDeleteTarget(null);
      }
    };
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [modalMode, deleteTarget]);

  const filteredRows = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return supplierRows.filter((item) => {
      const matchWilayah =
        selectedWilayah === "Semua Wilayah" ||
        item.wilayah.replace("_", " ").toLowerCase() ===
          selectedWilayah.toLowerCase();
      const matchQuery =
        !q ||
        item.kode.toLowerCase().includes(q) ||
        item.nama.toLowerCase().includes(q) ||
        item.contactPerson.toLowerCase().includes(q) ||
        item.alamat.toLowerCase().includes(q) ||
        item.itemUtama.toLowerCase().includes(q) ||
        item.kontak.toLowerCase().includes(q) ||
        item.email.toLowerCase().includes(q);
      return matchWilayah && matchQuery;
    });
  }, [supplierRows, searchQuery, selectedWilayah]);

  const totalPages = Math.max(
    1,
    Math.ceil(filteredRows.length / ITEMS_PER_PAGE),
  );
  const safePage = Math.min(currentPage, totalPages);

  const paginatedRows = useMemo(() => {
    const startIdx = (safePage - 1) * ITEMS_PER_PAGE;
    return filteredRows.slice(startIdx, startIdx + ITEMS_PER_PAGE);
  }, [filteredRows, safePage]);

  const supplierSummary = useMemo(() => {
    const totalPengiriman = supplierRows.reduce(
      (sum, row) => sum + (row.totalPurchases || 0),
      0,
    );
    const lokalCount = supplierRows.filter(
      (row) => row.wilayah.toLowerCase() === "lokal",
    ).length;
    const luarDaerahCount = supplierRows.length - lokalCount;
    const mitraAktifCount = supplierRows.filter(
      (row) => row.totalPurchases > 0,
    ).length;

    return {
      totalPengiriman,
      lokalCount,
      luarDaerahCount,
      mitraAktifCount,
    };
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
    setFormSupplier({
      ...item,
      contactPerson: item.contactPerson === "-" ? "" : item.contactPerson,
      email: item.email || "",
      alamat: item.alamat === "-" ? "" : item.alamat,
    });
    setModalMode("edit");
  };

  const handleCloseModal = () => {
    setModalMode(null);
    setFormSupplier(emptySupplierForm);
  };

  const handleSubmitSupplier = async (e) => {
    e.preventDefault();
    if (!formSupplier.nama.trim() || !formSupplier.itemUtama.trim()) {
      toast.error("Nama supplier dan item utama wajib diisi.");
      return;
    }

    const payload = {
      supplier_code: formSupplier.kode.trim() || "SPL-NEW",
      supplier_name: formSupplier.nama.trim(),
      contact_person: formSupplier.contactPerson.trim() || "-",
      phone_number: formSupplier.kontak.trim() || "-",
      email: formSupplier.email.trim(),
      address: formSupplier.alamat.trim() || "-",
      region_type: formSupplier.wilayah,
      main_items: formSupplier.itemUtama.trim(),
    };

    setSaving(true);
    try {
      if (modalMode === "add") {
        await api.post("/suppliers", payload);
        toast.success(`Supplier ${payload.supplier_name} berhasil ditambahkan.`);
      } else if (modalMode === "edit") {
        await api.put(`/suppliers/${formSupplier.id}`, payload);
        toast.success(
          `Data supplier ${payload.supplier_code} berhasil diperbarui.`,
        );
      }

      await Promise.all([reloadSuppliers(), refreshInventory()]);
      handleCloseModal();
    } catch (error) {
      toast.error(
        error.response?.data?.message || "Gagal menyimpan data supplier.",
      );
    } finally {
      setSaving(false);
    }
  };

  const handleConfirmDelete = async () => {
    if (!deleteTarget) return;
    setDeleting(true);
    try {
      await api.delete(`/suppliers/${deleteTarget.id}`);
      toast.success(`Supplier ${deleteTarget.nama} berhasil dihapus.`);
      setDeleteTarget(null);
      await Promise.all([reloadSuppliers(), refreshInventory()]);
    } catch (error) {
      toast.error(
        error.response?.data?.message || "Gagal menghapus supplier.",
      );
    } finally {
      setDeleting(false);
    }
  };

  const startItem =
    filteredRows.length === 0 ? 0 : (safePage - 1) * ITEMS_PER_PAGE + 1;
  const endItem = Math.min(safePage * ITEMS_PER_PAGE, filteredRows.length);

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
              onChange={(e) => {
                setSearchQuery(e.target.value);
                setCurrentPage(1);
              }}
              placeholder="Cari supplier, PIC, atau item..."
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
                onClick={() => {
                  setSelectedWilayah(wilayah);
                  setCurrentPage(1);
                }}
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
            {supplierSummary.totalPengiriman} Pengiriman
          </p>
          <div className="flex items-center gap-4 text-xs text-white/95">
            <span>{supplierSummary.lokalCount} Lokal</span>
            <span>{supplierSummary.luarDaerahCount} Luar Daerah</span>
          </div>
        </div>

        <div className="bg-[#DCDFE4] text-[#04132B] rounded-2xl p-5 shadow-sm flex flex-col justify-between min-h-[124px]">
          <p className="text-xs font-semibold text-slate-800">Supplier Lokal</p>
          <p className="text-2xl sm:text-3xl font-extrabold tracking-tight my-1.5">
            {supplierSummary.lokalCount} Supplier
          </p>
          <p className="text-xs text-slate-700">Area Padang & sekitarnya</p>
        </div>

        <div className="bg-white text-[#04132B] rounded-2xl p-5 shadow-sm border border-slate-200/70 flex flex-col justify-between min-h-[124px]">
          <p className="text-xs font-semibold text-slate-800">Mitra Utama</p>
          <p className="text-2xl sm:text-3xl font-extrabold tracking-tight my-1.5">
            {supplierSummary.mitraAktifCount} Supplier
          </p>
          <p className="text-xs text-slate-600">Memiliki riwayat restock</p>
        </div>
      </div>

      {/* Baris 2: Tabel Daftar Mitra Supplier */}
      <div className="bg-white rounded-2xl p-5 shadow-sm border border-slate-200/70">
        <div className="flex items-center justify-between gap-3 mb-3.5">
          <h2 className="text-sm sm:text-base font-bold text-[#04132B]">
            Daftar Mitra Supplier (Pemasok)
          </h2>
          <span className="text-xs text-slate-500">
            Menampilkan {startItem}–{endItem} dari {filteredRows.length}{" "}
            supplier
          </span>
        </div>

        <div className="overflow-x-auto rounded-xl border border-slate-200/70">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="bg-slate-50/90 border-b border-slate-200/70 text-[11px] font-bold uppercase tracking-wider text-slate-600">
                <th className="py-3 px-4">Kode Spl</th>
                <th className="py-3 px-4">Nama Supplier</th>
                <th className="py-3 px-4">Contact Person</th>
                <th className="py-3 px-4">Kontak & Email</th>
                <th className="py-3 px-4">Alamat Lengkap</th>
                <th className="py-3 px-4">Item Utama</th>
                <th className="py-3 px-4 text-center">Aksi</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 text-xs sm:text-sm text-slate-700">
              {paginatedRows.length === 0 ? (
                <tr>
                  <td
                    colSpan={7}
                    className="py-8 text-center text-xs sm:text-sm text-slate-500"
                  >
                    Tidak ada data supplier yang sesuai dengan filter saat ini.
                  </td>
                </tr>
              ) : (
                paginatedRows.map((row) => (
                  <tr
                    key={row.id}
                    className="hover:bg-slate-50/90 transition-colors"
                  >
                    <td className="py-3 px-4 whitespace-nowrap">
                      <span className="inline-block px-2.5 py-0.5 rounded-md bg-slate-100 text-xs font-bold text-[#04132B]">
                        {row.kode}
                      </span>
                    </td>
                    <td className="py-3 px-4">
                      <p className="font-semibold text-[#04132B]">{row.nama}</p>
                      <span className="text-[11px] text-slate-500">
                        {row.wilayah.replace("_", " ")}
                      </span>
                    </td>
                    <td className="py-3 px-4 font-medium text-slate-700 whitespace-nowrap">
                      {row.contactPerson}
                    </td>
                    <td className="py-3 px-4 whitespace-nowrap">
                      <p className="font-medium text-slate-700">{row.kontak}</p>
                      {row.email && (
                        <p className="text-[11px] text-slate-500">
                          {row.email}
                        </p>
                      )}
                    </td>
                    <td className="py-3 px-4 text-slate-600 max-w-xs">
                      {row.alamat}
                    </td>
                    <td className="py-3 px-4 text-slate-600 whitespace-nowrap">
                      {row.itemUtama}
                    </td>
                    <td className="py-3 px-4 text-center whitespace-nowrap">
                      <div className="inline-flex items-center gap-1.5">
                        <button
                          type="button"
                          onClick={() => handleOpenEdit(row)}
                          className="inline-flex items-center gap-1 px-3 py-1 rounded-lg bg-orange-50 hover:bg-[#FF7A1A] text-[#d9620c] hover:text-white font-semibold text-xs transition cursor-pointer"
                        >
                          <Pencil className="w-3 h-3" />
                          <span>Edit</span>
                        </button>
                        {isAdmin && (
                          <button
                            type="button"
                            onClick={() => setDeleteTarget(row)}
                            className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-red-50 hover:bg-red-600 text-red-600 hover:text-white font-semibold text-xs transition cursor-pointer"
                            title="Hapus Supplier (Admin Utama)"
                          >
                            <Trash2 className="w-3 h-3" />
                            <span>Hapus</span>
                          </button>
                        )}
                      </div>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>

        {/* Pagination */}
        {totalPages > 1 && (
          <div className="mt-4 flex flex-col sm:flex-row items-center justify-between gap-3 text-xs text-slate-600">
            <span>
              Halaman <strong className="text-[#04132B]">{safePage}</strong>{" "}
              dari <strong className="text-[#04132B]">{totalPages}</strong>
            </span>

            <div className="flex items-center gap-1.5">
              <button
                type="button"
                disabled={safePage <= 1}
                onClick={() => setCurrentPage((p) => Math.max(1, p - 1))}
                className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg border border-slate-200 bg-white hover:bg-slate-50 disabled:opacity-40 disabled:cursor-not-allowed cursor-pointer font-semibold"
              >
                <ChevronLeft className="w-3.5 h-3.5" />
                <span>Sebelumnya</span>
              </button>

              {Array.from({ length: totalPages }, (_, idx) => idx + 1).map(
                (page) => (
                  <button
                    key={page}
                    type="button"
                    onClick={() => setCurrentPage(page)}
                    className={`w-8 h-8 rounded-lg font-bold transition cursor-pointer ${
                      page === safePage
                        ? "bg-[#04132B] text-white"
                        : "bg-white border border-slate-200 text-slate-700 hover:bg-slate-50"
                    }`}
                  >
                    {page}
                  </button>
                ),
              )}

              <button
                type="button"
                disabled={safePage >= totalPages}
                onClick={() =>
                  setCurrentPage((p) => Math.min(totalPages, p + 1))
                }
                className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg border border-slate-200 bg-white hover:bg-slate-50 disabled:opacity-40 disabled:cursor-not-allowed cursor-pointer font-semibold"
              >
                <span>Berikutnya</span>
                <ChevronRight className="w-3.5 h-3.5" />
              </button>
            </div>
          </div>
        )}
      </div>

      {/* Modal Tambah / Edit Supplier */}
      {modalMode && (
        <div
          onClick={handleCloseModal}
          className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/40 backdrop-blur-[1px]"
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="bg-white rounded-2xl w-full max-w-lg p-5 shadow-xl border border-slate-200"
          >
            <div className="flex items-center justify-between pb-3 border-b border-slate-100">
              <div>
                <h3 className="text-base font-bold text-[#04132B]">
                  {modalMode === "add"
                    ? "Tambah Supplier Baru"
                    : `Edit Supplier (${formSupplier.kode})`}
                </h3>
                <p className="text-xs text-slate-500">
                  Lengkapi identitas supplier, contact person, alamat detail, dan
                  item utama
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
                    Contact Person (PIC)
                  </label>
                  <input
                    type="text"
                    placeholder="Contoh: Bpk. Hendra"
                    value={formSupplier.contactPerson}
                    onChange={(e) =>
                      setFormSupplier({
                        ...formSupplier,
                        contactPerson: e.target.value,
                      })
                    }
                    className="w-full px-3.5 py-2 rounded-xl border border-slate-200 text-slate-800 focus:outline-none focus:border-[#FF7A1A]"
                  />
                </div>
                <div>
                  <label className="block font-medium text-slate-700 mb-1">
                    No. HP / WhatsApp
                  </label>
                  <input
                    type="text"
                    placeholder="0812-3456-7890"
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
              </div>

              <div className="grid grid-cols-2 gap-2.5">
                <div>
                  <label className="block font-medium text-slate-700 mb-1">
                    Email Supplier (Opsional)
                  </label>
                  <input
                    type="email"
                    placeholder="sales@supplier.co.id"
                    value={formSupplier.email}
                    onChange={(e) =>
                      setFormSupplier({
                        ...formSupplier,
                        email: e.target.value,
                      })
                    }
                    className="w-full px-3.5 py-2 rounded-xl border border-slate-200 text-slate-800 focus:outline-none focus:border-[#FF7A1A]"
                  />
                </div>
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
                    <option value="Luar_Daerah">Luar Daerah</option>
                  </select>
                </div>
              </div>

              <div>
                <label className="block font-medium text-slate-700 mb-1">
                  Alamat Lengkap
                </label>
                <textarea
                  rows={2}
                  placeholder="Contoh: Jl. Khatib Sulaiman No. 45, Kec. Padang Utara, Kota Padang"
                  value={formSupplier.alamat}
                  onChange={(e) =>
                    setFormSupplier({
                      ...formSupplier,
                      alamat: e.target.value,
                    })
                  }
                  className="w-full px-3.5 py-2 rounded-xl border border-slate-200 text-slate-800 focus:outline-none focus:border-[#FF7A1A] resize-none"
                />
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
                  disabled={saving}
                  className="px-4 py-2 rounded-xl bg-[#FF7A1A] hover:bg-[#e5680e] text-white font-semibold text-xs cursor-pointer disabled:opacity-60"
                >
                  {saving
                    ? "Menyimpan..."
                    : modalMode === "add"
                      ? "Simpan Supplier"
                      : "Simpan Perubahan"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Modal Konfirmasi Hapus Supplier */}
      {deleteTarget && (
        <div
          onClick={() => !deleting && setDeleteTarget(null)}
          className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/45 backdrop-blur-[1px]"
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="bg-white rounded-2xl w-full max-w-sm p-6 shadow-2xl border border-slate-200 text-center"
          >
            <div className="mx-auto w-12 h-12 rounded-full bg-red-50 flex items-center justify-center mb-3.5">
              <AlertTriangle className="w-6 h-6 text-red-600" />
            </div>

            <h3 className="text-base font-bold text-[#04132B]">
              Hapus Data Supplier?
            </h3>
            <p className="text-xs sm:text-sm text-slate-600 mt-1.5 leading-relaxed">
              Anda akan menghapus{" "}
              <span className="font-bold text-[#04132B]">
                {deleteTarget.nama}
              </span>{" "}
              <span className="inline-block px-1.5 py-0.5 rounded bg-slate-100 text-[11px] font-bold text-[#04132B]">
                {deleteTarget.kode}
              </span>
              . Tindakan ini tidak dapat dibatalkan.
            </p>

            <div className="mt-5 flex items-center justify-center gap-2.5">
              <button
                type="button"
                disabled={deleting}
                onClick={() => setDeleteTarget(null)}
                className="flex-1 px-4 py-2.5 rounded-xl border border-slate-200 text-slate-700 font-semibold text-xs hover:bg-slate-50 transition cursor-pointer disabled:opacity-60"
              >
                Batal
              </button>
              <button
                type="button"
                disabled={deleting}
                onClick={handleConfirmDelete}
                className="flex-1 px-4 py-2.5 rounded-xl bg-red-600 hover:bg-red-700 text-white font-semibold text-xs shadow-xs transition cursor-pointer disabled:opacity-60"
              >
                {deleting ? "Menghapus..." : "Ya, Hapus"}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}