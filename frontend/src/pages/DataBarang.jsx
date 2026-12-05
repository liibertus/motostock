import { useEffect, useMemo, useState } from "react";
import { useSearchParams } from "react-router-dom";
import {
  Search,
  X,
  Pencil,
  Trash2,
  AlertTriangle,
  ChevronLeft,
  ChevronRight,
  Tags,
  Check,
} from "lucide-react";
import { toast } from "sonner";
import api from "../api/axios";
import { useAuth } from "../context/AuthContext";
import { useInventory } from "../context/useInventory";
import { useSettings } from "../context/useSettings";

const defaultTipeOptions = ["Matic", "Bebek", "Sport", "Universal"];
const ITEMS_PER_PAGE = 10;

const emptyBarangForm = {
  id: null,
  sku: "",
  nama: "",
  category_id: "",
  supplier_id: "",
  tipeMotor: "Matic",
  motorKompatibel: "",
  hargaBeli: 0,
  hargaJual: 0,
  stokLayak: 0,
  stokRusak: 0,
  batasMin: 5,
  satuan: "Pcs",
};

const getTipeBadge = (tipe) => {
  switch (tipe) {
    case "Matic":
      return "bg-orange-50 text-[#d9620c] ring-1 ring-orange-200";
    case "Bebek":
      return "bg-emerald-50 text-emerald-700 ring-1 ring-emerald-200";
    case "Sport":
      return "bg-slate-100 text-[#04132B] ring-1 ring-slate-200";
    case "Universal":
      return "bg-sky-50 text-sky-700 ring-1 ring-sky-200";
    default:
      return "bg-violet-50 text-violet-700 ring-1 ring-violet-200";
  }
};

const getStokStatus = (stokLayak, batasMin) => {
  if (stokLayak <= batasMin) {
    return {
      key: "critical",
      badgeClass: "bg-red-50 text-red-700 ring-1 ring-red-200",
      textClass: "text-red-600",
    };
  }
  if (stokLayak <= batasMin + 3) {
    return {
      key: "warning",
      badgeClass: "bg-amber-50 text-amber-800 ring-1 ring-amber-200",
      textClass: "text-amber-700",
    };
  }
  return {
    key: "safe",
    badgeClass: "bg-emerald-50 text-emerald-700 ring-1 ring-emerald-200",
    textClass: "text-[#04132B]",
  };
};

export default function DataBarang() {
  const { user } = useAuth();
  const { barangList: barangRows, metrics, refreshInventory } = useInventory();
  const { isEnglish } = useSettings();
  const L = (id, en) => (isEnglish ? en : id);
  const isAdmin = user?.role === "admin";
  const canManage = user?.role === "admin" || user?.role === "warehouse";

  const [categories, setCategories] = useState([]);
  const [suppliers, setSuppliers] = useState([]);
  const [searchParams] = useSearchParams();
  const [searchQuery, setSearchQuery] = useState(
    () => searchParams.get("search") || "",
  );
  const [selectedTipe, setSelectedTipe] = useState("Semua Tipe");
  const [currentPage, setCurrentPage] = useState(1);

  useEffect(() => {
    const q = searchParams.get("search");
    if (q === null) return;
    const timer = setTimeout(() => {
      setSearchQuery(q);
      setCurrentPage(1);
    }, 0);
    return () => clearTimeout(timer);
  }, [searchParams]);

  const [modalMode, setModalMode] = useState(null);
  const [formBarang, setFormBarang] = useState(emptyBarangForm);
  const [saving, setSaving] = useState(false);

  const [deleteTarget, setDeleteTarget] = useState(null);
  const [deleting, setDeleting] = useState(false);

  const [showCategoryModal, setShowCategoryModal] = useState(false);
  const [newCategoryName, setNewCategoryName] = useState("");
  const [editingCatId, setEditingCatId] = useState(null);
  const [editingCatName, setEditingCatName] = useState("");
  const [catLoading, setCatLoading] = useState(false);

  const reloadCategories = async () => {
    try {
      const { data } = await api.get("/products/categories");
      setCategories(data?.data || []);
    } catch {
      // Abaikan
    }
  };

  useEffect(() => {
    const loadDropdowns = async () => {
      try {
        const [catRes, supRes] = await Promise.all([
          api.get("/products/categories"),
          api.get("/suppliers"),
        ]);
        setCategories(catRes.data?.data || []);
        setSuppliers(supRes.data?.data || []);
      } catch {
        // Abaikan
      }
    };
    loadDropdowns();
  }, []);

  useEffect(() => {
    if (!modalMode && !deleteTarget && !showCategoryModal) return;
    const handleKeyDown = (e) => {
      if (e.key === "Escape") {
        setModalMode(null);
        setFormBarang(emptyBarangForm);
        setDeleteTarget(null);
        setShowCategoryModal(false);
        setEditingCatId(null);
      }
    };
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [modalMode, deleteTarget, showCategoryModal]);

  const tipeOptions = useMemo(() => {
    const existing = barangRows
      .map((item) => item.tipeMotor)
      .filter((t) => t && !defaultTipeOptions.includes(t));
    return Array.from(new Set([...defaultTipeOptions, ...existing]));
  }, [barangRows]);

  const tipeFilters = useMemo(
    () => ["Semua Tipe", ...tipeOptions],
    [tipeOptions],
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
        item.supplier.toLowerCase().includes(q) ||
        (item.kategori || "").toLowerCase().includes(q);
      return matchTipe && matchQuery;
    });
  }, [barangRows, searchQuery, selectedTipe]);

  const totalPages = Math.max(
    1,
    Math.ceil(filteredRows.length / ITEMS_PER_PAGE),
  );
  const safePage = Math.min(currentPage, totalPages);

  const paginatedRows = useMemo(() => {
    const startIdx = (safePage - 1) * ITEMS_PER_PAGE;
    return filteredRows.slice(startIdx, startIdx + ITEMS_PER_PAGE);
  }, [filteredRows, safePage]);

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

  const handleOpenAdd = () => {
    setFormBarang({
      ...emptyBarangForm,
      category_id: categories[0]?.category_id || "",
      supplier_id: suppliers[0]?.supplier_id || "",
    });
    setModalMode("add");
  };

  const handleOpenEdit = (item) => {
    setFormBarang({
      id: item.id,
      sku: item.sku,
      nama: item.nama,
      category_id: item.category_id || categories[0]?.category_id || "",
      supplier_id: item.supplier_id || suppliers[0]?.supplier_id || "",
      tipeMotor: item.tipeMotor || "Matic",
      motorKompatibel:
        item.motorKompatibel && item.motorKompatibel !== "-"
          ? item.motorKompatibel
          : "",
      hargaBeli: item.hargaBeli ?? 0,
      hargaJual: item.hargaJual ?? 0,
      stokLayak: item.stokLayak ?? 0,
      stokRusak: item.stokRusak ?? 0,
      batasMin: item.batasMin ?? 5,
      satuan: item.satuan || "Pcs",
    });
    setModalMode("edit");
  };

  const handleCloseModal = () => {
    setModalMode(null);
    setFormBarang(emptyBarangForm);
  };

  const handleSaveBarang = async (e) => {
    e.preventDefault();
    if (!formBarang.sku.trim() || !formBarang.nama.trim()) {
      toast.error(
        L("Kode SKU dan nama barang wajib diisi.", "SKU code and item name are required."),
      );
      return;
    }
    if (!formBarang.category_id || !formBarang.supplier_id) {
      toast.error(
        L("Kategori dan supplier wajib dipilih.", "Category and supplier are required."),
      );
      return;
    }

    const payload = {
      sku_code: formBarang.sku.trim(),
      product_name: formBarang.nama.trim(),
      category_id: Number(formBarang.category_id),
      supplier_id: Number(formBarang.supplier_id),
      vehicle_type: formBarang.tipeMotor.trim() || "Universal",
      compatible_motor: formBarang.motorKompatibel.trim() || "-",
      purchase_price: Math.max(0, Number(formBarang.hargaBeli) || 0),
      selling_price: Math.max(0, Number(formBarang.hargaJual) || 0),
      current_stock: Math.max(0, Number(formBarang.stokLayak) || 0),
      damaged_stock: Math.max(0, Number(formBarang.stokRusak) || 0),
      minimum_stock: Math.max(0, Number(formBarang.batasMin) || 0),
      unit: formBarang.satuan.trim() || "Pcs",
    };

    setSaving(true);
    try {
      if (modalMode === "add") {
        await api.post("/products", payload);
        toast.success(
          L(
            `Barang ${payload.product_name} berhasil ditambahkan.`,
            `Item ${payload.product_name} added successfully.`,
          ),
        );
      } else if (modalMode === "edit") {
        await api.put(`/products/${formBarang.id}`, payload);
        toast.success(
          L(
            `Data barang ${payload.sku_code} berhasil diperbarui.`,
            `Item ${payload.sku_code} updated successfully.`,
          ),
        );
      }
      await refreshInventory();
      handleCloseModal();
    } catch (error) {
      toast.error(
        error.response?.data?.message ||
          L("Gagal menyimpan data barang.", "Failed to save item data."),
      );
    } finally {
      setSaving(false);
    }
  };

  const handleConfirmDelete = async () => {
    if (!deleteTarget) return;
    setDeleting(true);
    try {
      await api.delete(`/products/${deleteTarget.id}`);
      toast.success(
        L(
          `Barang ${deleteTarget.nama} berhasil dihapus.`,
          `Item ${deleteTarget.nama} deleted successfully.`,
        ),
      );
      setDeleteTarget(null);
      await refreshInventory();
    } catch (error) {
      toast.error(
        error.response?.data?.message ||
          L("Gagal menghapus barang.", "Failed to delete item."),
      );
    } finally {
      setDeleting(false);
    }
  };

  const handleAddCategory = async (e) => {
    e.preventDefault();
    if (!newCategoryName.trim()) {
      toast.error(L("Nama kategori wajib diisi.", "Category name is required."));
      return;
    }
    setCatLoading(true);
    try {
      await api.post("/products/categories", {
        category_name: newCategoryName.trim(),
      });
      toast.success(
        L(
          `Kategori "${newCategoryName.trim()}" ditambahkan.`,
          `Category "${newCategoryName.trim()}" added.`,
        ),
      );
      setNewCategoryName("");
      await reloadCategories();
    } catch (error) {
      toast.error(
        error.response?.data?.message ||
          L("Gagal menambahkan kategori.", "Failed to add category."),
      );
    } finally {
      setCatLoading(false);
    }
  };

  const handleSaveCategoryEdit = async (catId) => {
    if (!editingCatName.trim()) {
      toast.error(
        L("Nama kategori tidak boleh kosong.", "Category name cannot be empty."),
      );
      return;
    }
    setCatLoading(true);
    try {
      await api.put(`/products/categories/${catId}`, {
        category_name: editingCatName.trim(),
      });
      toast.success(L("Kategori berhasil diperbarui.", "Category updated."));
      setEditingCatId(null);
      setEditingCatName("");
      await Promise.all([reloadCategories(), refreshInventory()]);
    } catch (error) {
      toast.error(
        error.response?.data?.message ||
          L("Gagal memperbarui kategori.", "Failed to update category."),
      );
    } finally {
      setCatLoading(false);
    }
  };

  const handleDeleteCategory = async (cat) => {
    setCatLoading(true);
    try {
      await api.delete(`/products/categories/${cat.category_id}`);
      toast.success(
        L(
          `Kategori "${cat.category_name}" dihapus.`,
          `Category "${cat.category_name}" deleted.`,
        ),
      );
      await reloadCategories();
    } catch (error) {
      toast.error(
        error.response?.data?.message ||
          L("Gagal menghapus kategori.", "Failed to delete category."),
      );
    } finally {
      setCatLoading(false);
    }
  };

  const startItem =
    filteredRows.length === 0 ? 0 : (safePage - 1) * ITEMS_PER_PAGE + 1;
  const endItem = Math.min(safePage * ITEMS_PER_PAGE, filteredRows.length);

  const statusLabel = (key) => {
    if (key === "critical") return L("Kritis", "Critical");
    if (key === "warning") return L("Menipis", "Low");
    return L("Aman", "Safe");
  };

  return (
    <div className="space-y-4">
      <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-3">
        <div className="flex flex-wrap items-center gap-2">
          <div className="relative w-full sm:w-52">
            <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => {
                setSearchQuery(e.target.value);
                setCurrentPage(1);
              }}
              placeholder={L(
                "Cari SKU, nama, atau supplier...",
                "Search SKU, name, or supplier...",
              )}
              aria-label={L("Cari barang atau SKU", "Search item or SKU")}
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
                  onClick={() => {
                    setSelectedTipe(tipe);
                    setCurrentPage(1);
                  }}
                  className={`px-4 py-1.5 rounded-full text-xs font-semibold transition cursor-pointer ${
                    isActive
                      ? "bg-[#04132B] text-white shadow-2xs"
                      : "bg-white text-[#04132B] border border-slate-200 hover:bg-slate-50"
                  }`}
                >
                  {tipe === "Semua Tipe" ? L("Semua Tipe", "All Types") : tipe}
                </button>
              );
            })}
          </div>
        </div>

        {canManage && (
          <div className="flex items-center gap-2 shrink-0 whitespace-nowrap self-start lg:self-auto">
            <button
              type="button"
              onClick={() => setShowCategoryModal(true)}
              className="inline-flex items-center gap-1.5 bg-white hover:bg-slate-50 text-[#04132B] border border-slate-200 font-semibold text-xs sm:text-sm px-4 py-2 rounded-xl shadow-2xs transition cursor-pointer"
            >
              <Tags className="w-4 h-4 text-[#FF7A1A]" />
              <span>{L("Kelola Kategori", "Manage Categories")}</span>
            </button>

            <button
              type="button"
              onClick={handleOpenAdd}
              className="inline-flex items-center justify-center bg-[#FF7A1A] hover:bg-[#e5680e] active:scale-[0.99] text-white font-semibold text-xs sm:text-sm px-5 py-2 rounded-xl shadow-xs transition cursor-pointer"
            >
              {L("+ Tambah Barang", "+ Add Item")}
            </button>
          </div>
        )}
      </div>

      {/* 4 Kartu Metrik */}
      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
        <div className="bg-[#04132B] text-white rounded-2xl p-5 shadow-sm flex flex-col justify-between min-h-[120px]">
          <p className="text-xs font-medium text-slate-200">
            {L("Total Suku Cadang", "Total Spare Parts")}
          </p>
          <p className="text-3xl font-extrabold tracking-tight my-1.5">
            {summary.totalSku} SKU
          </p>
          <p className="text-xs text-slate-300">
            {summary.totalUnitLayak} {L("Unit Layak Jual", "Sellable Units")}
          </p>
        </div>

        <div className="bg-[#FF7A1A] text-white rounded-2xl p-5 shadow-sm flex flex-col justify-between min-h-[120px]">
          <p className="text-xs font-medium text-white/95">
            {L("Stok Kritis & Menipis", "Critical & Low Stock")}
          </p>
          <p className="text-3xl font-extrabold tracking-tight my-1.5">
            {summary.perhatianCount} Item
          </p>
          <p className="text-xs text-white/90">
            {summary.kritisCount} {L("Kritis", "Critical")} •{" "}
            {summary.menipisCount} {L("Menipis", "Low")}
          </p>
        </div>

        <div className="bg-[#DCDFE4] text-[#04132B] rounded-2xl p-5 shadow-sm flex flex-col justify-between min-h-[120px]">
          <p className="text-xs font-medium text-slate-700">
            {L("Barang Masuk (30 Hari)", "Incoming Goods (30 Days)")}
          </p>
          <p className="text-3xl font-extrabold tracking-tight my-1.5">
            {metrics.barangMasuk30d} Unit
          </p>
          <p className="text-xs text-slate-600">
            {metrics.totalRestockTrx}{" "}
            {L("Transaksi Restock", "Restock Transactions")}
          </p>
        </div>

        <div className="bg-white text-[#04132B] rounded-2xl p-5 shadow-sm flex flex-col justify-between min-h-[120px]">
          <p className="text-xs font-medium text-slate-700">
            {L("Barang Keluar (30 Hari)", "Outgoing Goods (30 Days)")}
          </p>
          <p className="text-3xl font-extrabold tracking-tight my-1.5">
            {metrics.barangKeluar30d} Unit
          </p>
          <p className="text-xs text-slate-600">
            {metrics.totalReturnTransaksi} {L("Return Tercatat", "Returns Logged")}
          </p>
        </div>
      </div>

      {/* Tabel Data Barang */}
      <div className="bg-white rounded-2xl p-5 shadow-sm border border-slate-200/70">
        <div className="flex items-center justify-between gap-3 mb-3.5">
          <h2 className="text-sm sm:text-base font-bold text-[#04132B]">
            {L("Daftar Data Suku Cadang", "Spare Parts Inventory List")}
          </h2>
          <span className="text-xs text-slate-500">
            {L("Menampilkan", "Showing")} {startItem}–{endItem}{" "}
            {L("dari", "of")} {filteredRows.length} SKU
          </span>
        </div>

        <div className="overflow-x-auto rounded-xl border border-slate-200/70">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="bg-slate-50/90 border-b border-slate-200/70 text-[11px] font-bold uppercase tracking-wider text-slate-600">
                <th className="py-3 px-4">{L("Kode SKU", "SKU Code")}</th>
                <th className="py-3 px-4">{L("Nama Barang", "Item Name")}</th>
                <th className="py-3 px-4 text-center">
                  {L("Tipe Motor", "Vehicle Type")}
                </th>
                <th className="py-3 px-4">{L("Supplier", "Supplier")}</th>
                <th className="py-3 px-4 text-center">
                  {L("Stok Layak", "Ready Stock")}
                </th>
                <th className="py-3 px-4 text-center">
                  {L("Stok Rusak", "Damaged")}
                </th>
                <th className="py-3 px-4 text-center">
                  {L("Batas Min", "Min Limit")}
                </th>
                {canManage && (
                  <th className="py-3 px-4 text-center">{L("Aksi", "Action")}</th>
                )}
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 text-xs sm:text-sm text-slate-700">
              {paginatedRows.length === 0 ? (
                <tr>
                  <td
                    colSpan={canManage ? 8 : 7}
                    className="py-8 text-center text-xs sm:text-sm text-slate-500"
                  >
                    {L(
                      "Tidak ada data barang yang cocok dengan filter saat ini.",
                      "No items match the current filter.",
                    )}
                  </td>
                </tr>
              ) : (
                paginatedRows.map((row) => {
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
                      <td className="py-3 px-4">
                        <p className="font-semibold text-[#04132B]">
                          {row.nama}
                        </p>
                        {row.kategori && row.kategori !== "-" && (
                          <span className="text-[11px] text-slate-500">
                            {row.kategori}
                          </span>
                        )}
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
                            {statusLabel(stokStatus.key)}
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
                      {canManage && (
                        <td className="py-3 px-4 text-center whitespace-nowrap">
                          <div className="inline-flex items-center gap-1.5">
                            <button
                              type="button"
                              onClick={() => handleOpenEdit(row)}
                              className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg bg-orange-50 hover:bg-[#FF7A1A] text-[#d9620c] hover:text-white font-semibold text-xs transition cursor-pointer"
                            >
                              <Pencil className="w-3 h-3" />
                              <span>{L("Edit", "Edit")}</span>
                            </button>
                            {isAdmin && (
                              <button
                                type="button"
                                onClick={() => setDeleteTarget(row)}
                                className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-red-50 hover:bg-red-600 text-red-600 hover:text-white font-semibold text-xs transition cursor-pointer"
                              >
                                <Trash2 className="w-3 h-3" />
                                <span>{L("Hapus", "Delete")}</span>
                              </button>
                            )}
                          </div>
                        </td>
                      )}
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>

        {totalPages > 1 && (
          <div className="mt-4 flex flex-col sm:flex-row items-center justify-between gap-3 text-xs text-slate-600">
            <span>
              {L("Halaman", "Page")}{" "}
              <strong className="text-[#04132B]">{safePage}</strong>{" "}
              {L("dari", "of")}{" "}
              <strong className="text-[#04132B]">{totalPages}</strong>
            </span>

            <div className="flex items-center gap-1.5">
              <button
                type="button"
                disabled={safePage <= 1}
                onClick={() => setCurrentPage((p) => Math.max(1, p - 1))}
                className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg border border-slate-200 bg-white hover:bg-slate-50 disabled:opacity-40 disabled:cursor-not-allowed cursor-pointer font-semibold"
              >
                <ChevronLeft className="w-3.5 h-3.5" />
                <span>{L("Sebelumnya", "Previous")}</span>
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
                <span>{L("Berikutnya", "Next")}</span>
                <ChevronRight className="w-3.5 h-3.5" />
              </button>
            </div>
          </div>
        )}
      </div>

      {/* Modal Tambah / Edit Barang */}
      {modalMode && (
        <div
          onClick={handleCloseModal}
          className="!mt-0 fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/45 backdrop-blur-[1px]"
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="bg-white rounded-2xl w-full max-w-lg p-5 shadow-xl border border-slate-200 max-h-[90vh] overflow-y-auto"
          >
            <div className="flex items-center justify-between pb-3 border-b border-slate-100">
              <div>
                <h3 className="text-base font-bold text-[#04132B]">
                  {modalMode === "add"
                    ? L("Tambah Barang Baru", "Add New Item")
                    : `${L("Edit Barang", "Edit Item")} (${formBarang.sku})`}
                </h3>
                <p className="text-xs text-slate-500">
                  {L(
                    "Lengkapi detail suku cadang, kategori, supplier, harga, dan stok",
                    "Fill in spare part details, category, supplier, price, and stock",
                  )}
                </p>
              </div>
              <button
                type="button"
                onClick={handleCloseModal}
                className="p-1.5 rounded-lg text-slate-400 hover:text-slate-700 hover:bg-slate-100 cursor-pointer"
                aria-label="Close"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <form
              onSubmit={handleSaveBarang}
              className="mt-4 space-y-3 text-xs sm:text-sm"
            >
              <div className="grid grid-cols-3 gap-2.5">
                <div>
                  <label className="block font-semibold text-[#04132B] mb-1">
                    {L("Kode SKU", "SKU Code")}
                  </label>
                  <input
                    type="text"
                    placeholder="KMP-001"
                    value={formBarang.sku}
                    onChange={(e) =>
                      setFormBarang({ ...formBarang, sku: e.target.value })
                    }
                    className="w-full px-3 py-2 rounded-xl border border-slate-300 text-slate-800 focus:outline-none focus:border-[#FF7A1A]"
                  />
                </div>
                <div className="col-span-2">
                  <label className="block font-semibold text-[#04132B] mb-1">
                    {L("Nama Barang", "Item Name")}
                  </label>
                  <input
                    type="text"
                    value={formBarang.nama}
                    onChange={(e) =>
                      setFormBarang({ ...formBarang, nama: e.target.value })
                    }
                    className="w-full px-3.5 py-2 rounded-xl border border-slate-300 text-slate-800 focus:outline-none focus:border-[#FF7A1A]"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block font-semibold text-[#04132B] mb-1">
                    {L("Kategori", "Category")}
                  </label>
                  <select
                    value={formBarang.category_id}
                    onChange={(e) =>
                      setFormBarang({
                        ...formBarang,
                        category_id: e.target.value,
                      })
                    }
                    className="w-full px-3.5 py-2 rounded-xl border border-slate-300 text-slate-800 bg-white focus:outline-none focus:border-[#FF7A1A]"
                  >
                    <option value="">
                      {L("-- Pilih Kategori --", "-- Select Category --")}
                    </option>
                    {categories.map((cat) => (
                      <option key={cat.category_id} value={cat.category_id}>
                        {cat.category_name}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block font-semibold text-[#04132B] mb-1">
                    {L("Supplier", "Supplier")}
                  </label>
                  <select
                    value={formBarang.supplier_id}
                    onChange={(e) =>
                      setFormBarang({
                        ...formBarang,
                        supplier_id: e.target.value,
                      })
                    }
                    className="w-full px-3.5 py-2 rounded-xl border border-slate-300 text-slate-800 bg-white focus:outline-none focus:border-[#FF7A1A]"
                  >
                    <option value="">
                      {L("-- Pilih Supplier --", "-- Select Supplier --")}
                    </option>
                    {suppliers.map((sup) => (
                      <option key={sup.supplier_id} value={sup.supplier_id}>
                        {sup.supplier_name}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
                <div>
                  <label className="block font-semibold text-[#04132B] mb-1">
                    {L("Tipe Motor / Alat", "Vehicle / Tool Type")}
                  </label>
                  <input
                    type="text"
                    list="tipe-motor-options"
                    value={formBarang.tipeMotor}
                    onChange={(e) =>
                      setFormBarang({
                        ...formBarang,
                        tipeMotor: e.target.value,
                      })
                    }
                    className="w-full px-3 py-2 rounded-xl border border-slate-300 text-slate-800 bg-white focus:outline-none focus:border-[#FF7A1A]"
                  />
                  <datalist id="tipe-motor-options">
                    {tipeOptions.map((tipe) => (
                      <option key={tipe} value={tipe} />
                    ))}
                  </datalist>
                </div>

                <div>
                  <label className="block font-semibold text-[#04132B] mb-1">
                    {L("Motor Kompatibel", "Compatible Bike")}
                  </label>
                  <input
                    type="text"
                    value={formBarang.motorKompatibel}
                    onChange={(e) =>
                      setFormBarang({
                        ...formBarang,
                        motorKompatibel: e.target.value,
                      })
                    }
                    className="w-full px-3 py-2 rounded-xl border border-slate-300 text-slate-800 focus:outline-none focus:border-[#FF7A1A]"
                  />
                </div>

                <div>
                  <label className="block font-semibold text-[#04132B] mb-1">
                    {L("Satuan", "Unit")}
                  </label>
                  <input
                    type="text"
                    value={formBarang.satuan}
                    onChange={(e) =>
                      setFormBarang({ ...formBarang, satuan: e.target.value })
                    }
                    className="w-full px-3 py-2 rounded-xl border border-slate-300 text-slate-800 focus:outline-none focus:border-[#FF7A1A]"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-2.5">
                <div>
                  <label className="block font-semibold text-[#04132B] mb-1">
                    {L("Harga Beli (Rp)", "Purchase Price (Rp)")}
                  </label>
                  <input
                    type="number"
                    min="0"
                    value={formBarang.hargaBeli}
                    onChange={(e) =>
                      setFormBarang({
                        ...formBarang,
                        hargaBeli: e.target.value,
                      })
                    }
                    className="w-full px-3 py-2 rounded-xl border border-slate-300 text-slate-800 focus:outline-none focus:border-[#FF7A1A]"
                  />
                </div>
                <div>
                  <label className="block font-semibold text-[#04132B] mb-1">
                    {L("Harga Jual (Rp)", "Selling Price (Rp)")}
                  </label>
                  <input
                    type="number"
                    min="0"
                    value={formBarang.hargaJual}
                    onChange={(e) =>
                      setFormBarang({
                        ...formBarang,
                        hargaJual: e.target.value,
                      })
                    }
                    className="w-full px-3 py-2 rounded-xl border border-slate-300 text-slate-800 focus:outline-none focus:border-[#FF7A1A]"
                  />
                </div>
              </div>

              <div className="grid grid-cols-3 gap-2.5">
                <div>
                  <label className="block font-semibold text-[#04132B] mb-1">
                    {L("Stok Layak", "Ready Stock")}
                  </label>
                  <input
                    type="number"
                    min="0"
                    value={formBarang.stokLayak}
                    onChange={(e) =>
                      setFormBarang({
                        ...formBarang,
                        stokLayak: e.target.value,
                      })
                    }
                    className="w-full px-3 py-2 rounded-xl border border-slate-300 text-slate-800 focus:outline-none focus:border-[#FF7A1A]"
                  />
                </div>
                <div>
                  <label className="block font-semibold text-[#04132B] mb-1">
                    {L("Stok Rusak", "Damaged Stock")}
                  </label>
                  <input
                    type="number"
                    min="0"
                    value={formBarang.stokRusak}
                    onChange={(e) =>
                      setFormBarang({
                        ...formBarang,
                        stokRusak: e.target.value,
                      })
                    }
                    className="w-full px-3 py-2 rounded-xl border border-slate-300 text-slate-800 focus:outline-none focus:border-[#FF7A1A]"
                  />
                </div>
                <div>
                  <label className="block font-semibold text-[#04132B] mb-1">
                    {L("Batas Min", "Min Limit")}
                  </label>
                  <input
                    type="number"
                    min="0"
                    value={formBarang.batasMin}
                    onChange={(e) =>
                      setFormBarang({
                        ...formBarang,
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
                  onClick={handleCloseModal}
                  className="px-4 py-2 rounded-xl border border-slate-200 text-slate-600 font-semibold text-xs hover:bg-slate-50 cursor-pointer"
                >
                  {L("Batal", "Cancel")}
                </button>
                <button
                  type="submit"
                  disabled={saving}
                  className="px-4 py-2 rounded-xl bg-[#FF7A1A] hover:bg-[#e5680e] text-white font-semibold text-xs cursor-pointer disabled:opacity-60"
                >
                  {saving
                    ? L("Menyimpan...", "Saving...")
                    : modalMode === "add"
                      ? L("Simpan Barang", "Save Item")
                      : L("Simpan Perubahan", "Save Changes")}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Modal Kelola Kategori */}
      {showCategoryModal && (
        <div
          onClick={() => {
            setShowCategoryModal(false);
            setEditingCatId(null);
          }}
          className="!mt-0 fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/45 backdrop-blur-[1px]"
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="bg-white rounded-2xl w-full max-w-md p-5 shadow-xl border border-slate-200"
          >
            <div className="flex items-center justify-between pb-3 border-b border-slate-100">
              <div>
                <h3 className="text-base font-bold text-[#04132B]">
                  {L("Kelola Kategori Barang", "Manage Item Categories")}
                </h3>
                <p className="text-xs text-slate-500">
                  {L(
                    "Tambah, ubah nama, atau hapus kategori suku cadang",
                    "Add, rename, or delete spare part categories",
                  )}
                </p>
              </div>
              <button
                type="button"
                onClick={() => {
                  setShowCategoryModal(false);
                  setEditingCatId(null);
                }}
                className="p-1.5 rounded-lg text-slate-400 hover:text-slate-700 hover:bg-slate-100 cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <form onSubmit={handleAddCategory} className="mt-4 flex gap-2">
              <input
                type="text"
                placeholder={L("Nama kategori baru...", "New category name...")}
                value={newCategoryName}
                onChange={(e) => setNewCategoryName(e.target.value)}
                className="flex-1 px-3.5 py-2 rounded-xl border border-slate-300 text-xs sm:text-sm text-slate-800 focus:outline-none focus:border-[#FF7A1A]"
              />
              <button
                type="submit"
                disabled={catLoading}
                className="px-4 py-2 rounded-xl bg-[#FF7A1A] hover:bg-[#e5680e] text-white font-semibold text-xs cursor-pointer disabled:opacity-60"
              >
                {L("Tambah", "Add")}
              </button>
            </form>

            <div className="mt-4 max-h-64 overflow-y-auto divide-y divide-slate-100 border border-slate-200/70 rounded-xl">
              {categories.length === 0 ? (
                <p className="py-6 text-center text-xs text-slate-500">
                  {L("Belum ada kategori.", "No categories yet.")}
                </p>
              ) : (
                categories.map((cat) => (
                  <div
                    key={cat.category_id}
                    className="flex items-center justify-between gap-2 px-3.5 py-2.5 text-xs sm:text-sm"
                  >
                    {editingCatId === cat.category_id ? (
                      <input
                        type="text"
                        value={editingCatName}
                        onChange={(e) => setEditingCatName(e.target.value)}
                        className="flex-1 px-2.5 py-1 rounded-lg border border-[#FF7A1A] text-slate-800 focus:outline-none"
                      />
                    ) : (
                      <span className="font-medium text-[#04132B]">
                        {cat.category_name}
                      </span>
                    )}

                    <div className="flex items-center gap-1.5 shrink-0">
                      {editingCatId === cat.category_id ? (
                        <>
                          <button
                            type="button"
                            disabled={catLoading}
                            onClick={() =>
                              handleSaveCategoryEdit(cat.category_id)
                            }
                            className="p-1.5 rounded-lg bg-emerald-50 text-emerald-700 hover:bg-emerald-600 hover:text-white cursor-pointer"
                          >
                            <Check className="w-3.5 h-3.5" />
                          </button>
                          <button
                            type="button"
                            onClick={() => {
                              setEditingCatId(null);
                              setEditingCatName("");
                            }}
                            className="p-1.5 rounded-lg bg-slate-100 text-slate-600 hover:bg-slate-200 cursor-pointer"
                          >
                            <X className="w-3.5 h-3.5" />
                          </button>
                        </>
                      ) : (
                        <>
                          <button
                            type="button"
                            onClick={() => {
                              setEditingCatId(cat.category_id);
                              setEditingCatName(cat.category_name);
                            }}
                            className="p-1.5 rounded-lg bg-orange-50 text-[#d9620c] hover:bg-[#FF7A1A] hover:text-white cursor-pointer"
                          >
                            <Pencil className="w-3.5 h-3.5" />
                          </button>
                          {isAdmin && (
                            <button
                              type="button"
                              disabled={catLoading}
                              onClick={() => handleDeleteCategory(cat)}
                              className="p-1.5 rounded-lg bg-red-50 text-red-600 hover:bg-red-600 hover:text-white cursor-pointer"
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                            </button>
                          )}
                        </>
                      )}
                    </div>
                  </div>
                ))
              )}
            </div>
          </div>
        </div>
      )}

      {/* Modal Konfirmasi Hapus Barang */}
      {deleteTarget && (
        <div
          onClick={() => !deleting && setDeleteTarget(null)}
          className="!mt-0 fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/45 backdrop-blur-[1px]"
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="bg-white rounded-2xl w-full max-w-sm p-6 shadow-2xl border border-slate-200 text-center"
          >
            <div className="mx-auto w-12 h-12 rounded-full bg-red-50 flex items-center justify-center mb-3.5">
              <AlertTriangle className="w-6 h-6 text-red-600" />
            </div>

            <h3 className="text-base font-bold text-[#04132B]">
              {L("Hapus Data Barang?", "Delete Item Data?")}
            </h3>
            <p className="text-xs sm:text-sm text-slate-600 mt-1.5 leading-relaxed">
              {L("Anda akan menghapus", "You are about to delete")}{" "}
              <span className="font-bold text-[#04132B]">
                {deleteTarget.nama}
              </span>{" "}
              <span className="inline-block px-1.5 py-0.5 rounded bg-slate-100 text-[11px] font-bold text-[#04132B]">
                {deleteTarget.sku}
              </span>
              .{" "}
              {L(
                "Tindakan ini tidak dapat dibatalkan.",
                "This action cannot be undone.",
              )}
            </p>

            <div className="mt-5 flex items-center justify-center gap-2.5">
              <button
                type="button"
                disabled={deleting}
                onClick={() => setDeleteTarget(null)}
                className="flex-1 px-4 py-2.5 rounded-xl border border-slate-200 text-slate-700 font-semibold text-xs hover:bg-slate-50 transition cursor-pointer disabled:opacity-60"
              >
                {L("Batal", "Cancel")}
              </button>
              <button
                type="button"
                disabled={deleting}
                onClick={handleConfirmDelete}
                className="flex-1 px-4 py-2.5 rounded-xl bg-red-600 hover:bg-red-700 text-white font-semibold text-xs shadow-xs transition cursor-pointer disabled:opacity-60"
              >
                {deleting
                  ? L("Menghapus...", "Deleting...")
                  : L("Ya, Hapus", "Yes, Delete")}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}