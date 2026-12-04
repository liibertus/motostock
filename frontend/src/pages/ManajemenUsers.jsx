import { useEffect, useMemo, useState } from "react";
import {
  Search,
  UserPlus,
  Edit3,
  Trash2,
  ShieldCheck,
  Power,
  X,
  ChevronLeft,
  ChevronRight,
  Lock,
} from "lucide-react";
import { toast } from "sonner";
import api from "../api/axios";
import { useAuth } from "../context/AuthContext";
import { useSettings } from "../context/useSettings";
import { formatTanggalWib } from "../utils/dateWib";

const ITEMS_PER_PAGE = 10;

const emptyForm = {
  full_name: "",
  username: "",
  email: "",
  phone_number: "",
  password: "",
  role: "warehouse",
  branch_name: "Gudang Utama MotoStock",
  active_location: "Padang",
  status: "Aktif",
};

export default function ManajemenUsers() {
  const { user: currentUser } = useAuth();
  const { settings } = useSettings();

  const isEnglish = settings?.system_language?.startsWith("English");
  const L = (id, en) => (isEnglish ? en : id);

  const isAdmin = currentUser?.role === "admin";
  const currentUserId = Number(currentUser?.user_id || currentUser?.id || 0);

  const [users, setUsers] = useState([]);
  const [loading, setLoading] = useState(() => isAdmin);
  const [searchQuery, setSearchQuery] = useState("");
  const [roleFilter, setRoleFilter] = useState("ALL");
  const [currentPage, setCurrentPage] = useState(1);

  const [showModal, setShowModal] = useState(false);
  const [editingUser, setEditingUser] = useState(null);
  const [form, setForm] = useState(emptyForm);
  const [saving, setSaving] = useState(false);

  const [deleteTarget, setDeleteTarget] = useState(null);
  const [deleting, setDeleting] = useState(false);

  const reloadUsers = async () => {
    try {
      const res = await api.get("/users");
      setUsers(res.data?.data || []);
    } catch (error) {
      toast.error(
        error.response?.data?.message ||
          L("Gagal memuat daftar user.", "Failed to load user list."),
      );
    }
  };

  useEffect(() => {
    if (!isAdmin) return;
    const loadInitial = async () => {
      try {
        const res = await api.get("/users");
        setUsers(res.data?.data || []);
      } catch (error) {
        toast.error(
          error.response?.data?.message ||
            (settings?.system_language?.startsWith("English")
              ? "Failed to load user list."
              : "Gagal memuat daftar user."),
        );
      } finally {
        setLoading(false);
      }
    };
    loadInitial();
  }, [isAdmin, settings?.system_language]);

  const stats = useMemo(() => {
    const total = users.length;
    const admin = users.filter((u) => u.role === "admin").length;
    const warehouse = users.filter((u) => u.role === "warehouse").length;
    const cashier = users.filter((u) => u.role === "cashier").length;
    const inactive = users.filter((u) => u.status === "Nonaktif").length;
    return { total, admin, warehouse, cashier, inactive };
  }, [users]);

  const filteredUsers = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return users.filter((u) => {
      const matchRole =
        roleFilter === "ALL"
          ? true
          : roleFilter === "NONAKTIF"
            ? u.status === "Nonaktif"
            : u.role === roleFilter;
      const matchSearch =
        !q ||
        u.full_name.toLowerCase().includes(q) ||
        u.username.toLowerCase().includes(q) ||
        (u.email || "").toLowerCase().includes(q) ||
        (u.branch_name || "").toLowerCase().includes(q);
      return matchRole && matchSearch;
    });
  }, [users, searchQuery, roleFilter]);

  const totalPages = Math.max(
    1,
    Math.ceil(filteredUsers.length / ITEMS_PER_PAGE),
  );
  const safePage = Math.min(currentPage, totalPages);
  const paginatedUsers = useMemo(() => {
    const start = (safePage - 1) * ITEMS_PER_PAGE;
    return filteredUsers.slice(start, start + ITEMS_PER_PAGE);
  }, [filteredUsers, safePage]);

  const getRoleBadge = (role) => {
    if (role === "admin") {
      return {
        label: L("Admin Utama", "Super Admin"),
        cls: "bg-[#04132B] text-white",
      };
    }
    if (role === "cashier") {
      return {
        label: L("Kasir Operasional", "Operational Cashier"),
        cls: "bg-sky-50 text-sky-700 ring-1 ring-sky-200",
      };
    }
    return {
      label: L("Admin Gudang", "Warehouse Admin"),
      cls: "bg-orange-50 text-[#d9620c] ring-1 ring-orange-200",
    };
  };

  const handleOpenAdd = () => {
    setEditingUser(null);
    setForm(emptyForm);
    setShowModal(true);
  };

  const handleOpenEdit = (u) => {
    setEditingUser(u);
    setForm({
      full_name: u.full_name || "",
      username: u.username || "",
      email: u.email || "",
      phone_number: u.phone_number || "",
      password: "",
      role: u.role || "warehouse",
      branch_name: u.branch_name || "Gudang Utama MotoStock",
      active_location: u.active_location || "Padang",
      status: u.status || "Aktif",
    });
    setShowModal(true);
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!form.full_name.trim()) {
      toast.error(L("Nama lengkap wajib diisi.", "Full name is required."));
      return;
    }
    if (!editingUser && form.username.trim().length < 3) {
      toast.error(
        L("Username minimal 3 karakter.", "Username must be at least 3 characters."),
      );
      return;
    }
    if (!editingUser && form.password.length < 6) {
      toast.error(
        L("Password minimal 6 karakter.", "Password must be at least 6 characters."),
      );
      return;
    }

    setSaving(true);
    try {
      if (editingUser) {
        await api.put(`/users/${editingUser.user_id}`, {
          full_name: form.full_name.trim(),
          email: form.email.trim(),
          phone_number: form.phone_number.trim(),
          password: form.password,
          role: form.role,
          branch_name: form.branch_name.trim(),
          active_location: form.active_location.trim(),
          status: form.status,
        });
        toast.success(
          L(
            `Akun ${form.full_name} berhasil diperbarui.`,
            `Account ${form.full_name} updated successfully.`,
          ),
        );
      } else {
        await api.post("/users", {
          full_name: form.full_name.trim(),
          username: form.username.trim(),
          email: form.email.trim(),
          phone_number: form.phone_number.trim(),
          password: form.password,
          role: form.role,
          branch_name: form.branch_name.trim(),
          active_location: form.active_location.trim(),
          status: form.status,
        });
        toast.success(
          L(
            `User ${form.full_name} berhasil ditambahkan.`,
            `User ${form.full_name} created successfully.`,
          ),
        );
      }

      setShowModal(false);
      await reloadUsers();
    } catch (error) {
      toast.error(
        error.response?.data?.message ||
          L("Gagal menyimpan data user.", "Failed to save user data."),
      );
    } finally {
      setSaving(false);
    }
  };

  const handleToggleStatus = async (u) => {
    try {
      const res = await api.patch(`/users/${u.user_id}/status`);
      toast.success(
        res.data?.message ||
          L("Status user diperbarui.", "User status updated."),
      );
      await reloadUsers();
    } catch (error) {
      toast.error(
        error.response?.data?.message ||
          L("Gagal mengubah status user.", "Failed to change user status."),
      );
    }
  };

  const handleConfirmDelete = async () => {
    if (!deleteTarget) return;
    setDeleting(true);
    try {
      await api.delete(`/users/${deleteTarget.user_id}`);
      toast.success(
        L(
          `User ${deleteTarget.full_name} berhasil dihapus.`,
          `User ${deleteTarget.full_name} deleted successfully.`,
        ),
      );
      setDeleteTarget(null);
      await reloadUsers();
    } catch (error) {
      toast.error(
        error.response?.data?.message ||
          L("Gagal menghapus user.", "Failed to delete user."),
      );
    } finally {
      setDeleting(false);
    }
  };

  if (!isAdmin) {
    return (
      <div className="bg-white rounded-2xl p-8 shadow-sm border border-slate-200/70 text-center max-w-lg mx-auto mt-8">
        <div className="w-12 h-12 rounded-2xl bg-red-50 text-red-600 flex items-center justify-center mx-auto mb-3">
          <Lock className="w-6 h-6" />
        </div>
        <h2 className="text-base font-bold text-[#04132B]">
          {L("Akses Terbatas", "Restricted Access")}
        </h2>
        <p className="text-xs sm:text-sm text-slate-500 mt-1">
          {L(
            "Halaman Manajemen Users hanya dapat diakses oleh Admin Utama.",
            "User Management page can only be accessed by Super Admin.",
          )}
        </p>
      </div>
    );
  }

  return (
    <div className="space-y-4">
      {/* Baris Filter & Tombol Tambah */}
      <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-3">
        <div className="flex flex-wrap items-center gap-2">
          <div className="relative w-full sm:w-64">
            <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => {
                setSearchQuery(e.target.value);
                setCurrentPage(1);
              }}
              placeholder={L(
                "Cari nama, username, email...",
                "Search name, username, email...",
              )}
              className="w-full pl-9 pr-4 py-1.5 rounded-full bg-white border border-slate-300 text-xs sm:text-sm text-slate-700 placeholder-slate-400 shadow-2xs focus:outline-none focus:border-[#FF7A1A]"
            />
          </div>

          {[
            { key: "ALL", label: `${L("Semua", "All")} (${stats.total})` },
            { key: "admin", label: `${L("Admin Utama", "Super Admin")} (${stats.admin})` },
            { key: "warehouse", label: `${L("Admin Gudang", "Warehouse")} (${stats.warehouse})` },
            { key: "cashier", label: `${L("Kasir", "Cashier")} (${stats.cashier})` },
            { key: "NONAKTIF", label: `${L("Nonaktif", "Inactive")} (${stats.inactive})` },
          ].map((tab) => (
            <button
              key={tab.key}
              type="button"
              onClick={() => {
                setRoleFilter(tab.key);
                setCurrentPage(1);
              }}
              className={`px-3.5 py-1.5 rounded-full text-xs font-semibold transition cursor-pointer ${
                roleFilter === tab.key
                  ? "bg-[#04132B] text-white shadow-2xs"
                  : "bg-white text-[#04132B] border border-slate-200 hover:bg-slate-50"
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>

        <button
          type="button"
          onClick={handleOpenAdd}
          className="inline-flex items-center justify-center gap-1.5 bg-[#FF7A1A] hover:bg-[#e5680e] active:scale-[0.99] text-white font-semibold text-xs sm:text-sm px-5 py-2 rounded-xl shadow-xs transition cursor-pointer shrink-0 whitespace-nowrap self-start lg:self-auto"
        >
          <UserPlus className="w-4 h-4" />
          <span>{L("Tambah User", "Add User")}</span>
        </button>
      </div>

      {/* Tabel Manajemen Users */}
      <div className="bg-white rounded-2xl p-5 shadow-sm border border-slate-200/70">
        <div className="flex items-center justify-between gap-3 mb-3.5">
          <div className="flex items-center gap-2">
            <ShieldCheck className="w-5 h-5 text-[#FF7A1A]" />
            <h2 className="text-sm sm:text-base font-bold text-[#04132B]">
              {L("Daftar Akun & Hak Akses Pengguna", "User Accounts & Roles")}
            </h2>
          </div>
          <span className="text-xs text-slate-500">
            {L("Menampilkan", "Showing")} {paginatedUsers.length}{" "}
            {L("dari", "of")} {filteredUsers.length} {L("user", "users")}
          </span>
        </div>

        <div className="overflow-x-auto rounded-xl border border-slate-200/70">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="bg-slate-50/90 border-b border-slate-200/70 text-[11px] font-bold uppercase tracking-wider text-slate-600">
                <th className="py-3 px-4">{L("Pengguna", "User")}</th>
                <th className="py-3 px-4">{L("Kontak", "Contact")}</th>
                <th className="py-3 px-4">{L("Cabang", "Branch")}</th>
                <th className="py-3 px-4 text-center">{L("Peran", "Role")}</th>
                <th className="py-3 px-4 text-center">Status</th>
                <th className="py-3 px-4 text-center">
                  {L("Terdaftar", "Joined")}
                </th>
                <th className="py-3 px-4 text-center">
                  {L("Aksi", "Actions")}
                </th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 text-xs sm:text-sm text-slate-700">
              {loading ? (
                <tr>
                  <td
                    colSpan={7}
                    className="py-8 text-center text-xs sm:text-sm text-slate-500"
                  >
                    {L("Memuat data user...", "Loading users...")}
                  </td>
                </tr>
              ) : paginatedUsers.length === 0 ? (
                <tr>
                  <td
                    colSpan={7}
                    className="py-8 text-center text-xs sm:text-sm text-slate-500"
                  >
                    {L(
                      "Tidak ada user yang cocok dengan filter.",
                      "No users match the filter.",
                    )}
                  </td>
                </tr>
              ) : (
                paginatedUsers.map((u) => {
                  const roleBadge = getRoleBadge(u.role);
                  const isSelf = Number(u.user_id) === currentUserId;
                  return (
                    <tr
                      key={u.user_id}
                      className="hover:bg-slate-50/90 transition-colors"
                    >
                      <td className="py-3 px-4">
                        <div className="font-bold text-[#04132B] flex items-center gap-1.5">
                          <span>{u.full_name}</span>
                          {isSelf && (
                            <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-slate-200 text-[#04132B]">
                              {L("Anda", "You")}
                            </span>
                          )}
                        </div>
                        <div className="text-[11px] text-slate-500">
                          @{u.username}
                        </div>
                      </td>

                      <td className="py-3 px-4">
                        <div className="text-xs font-medium text-slate-700">
                          {u.email || "-"}
                        </div>
                        <div className="text-[11px] text-slate-500">
                          {u.phone_number || "-"}
                        </div>
                      </td>

                      <td className="py-3 px-4 text-xs text-slate-600">
                        <div className="font-semibold text-[#04132B]">
                          {u.branch_name || "-"}
                        </div>
                        <div className="text-[11px] text-slate-500">
                          {u.active_location || "Padang"}
                        </div>
                      </td>

                      <td className="py-3 px-4 text-center whitespace-nowrap">
                        <span
                          className={`inline-block px-3 py-0.5 rounded-full text-[11px] font-bold ${roleBadge.cls}`}
                        >
                          {roleBadge.label}
                        </span>
                      </td>

                      <td className="py-3 px-4 text-center whitespace-nowrap">
                        <span
                          className={`inline-block px-3 py-0.5 rounded-full text-[11px] font-bold ${
                            u.status === "Aktif"
                              ? "bg-emerald-50 text-emerald-700 ring-1 ring-emerald-200"
                              : "bg-red-50 text-red-700 ring-1 ring-red-200"
                          }`}
                        >
                          {u.status === "Aktif"
                            ? L("Aktif", "Active")
                            : L("Nonaktif", "Inactive")}
                        </span>
                      </td>

                      <td className="py-3 px-4 text-center text-xs text-slate-500 whitespace-nowrap">
                        {formatTanggalWib(u.created_at)}
                      </td>

                      <td className="py-3 px-4 text-center whitespace-nowrap">
                        <div className="inline-flex items-center gap-1.5">
                          <button
                            type="button"
                            onClick={() => handleOpenEdit(u)}
                            className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-emerald-50 hover:bg-emerald-600 text-emerald-700 hover:text-white font-semibold text-xs transition cursor-pointer"
                            title={L("Edit User", "Edit User")}
                          >
                            <Edit3 className="w-3.5 h-3.5" />
                            <span>Edit</span>
                          </button>

                          {!isSelf && (
                            <>
                              <button
                                type="button"
                                onClick={() => handleToggleStatus(u)}
                                className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-lg font-semibold text-xs transition cursor-pointer ${
                                  u.status === "Aktif"
                                    ? "bg-amber-50 hover:bg-amber-600 text-amber-700 hover:text-white"
                                    : "bg-sky-50 hover:bg-sky-600 text-sky-700 hover:text-white"
                                }`}
                                title={
                                  u.status === "Aktif"
                                    ? L("Nonaktifkan", "Deactivate")
                                    : L("Aktifkan", "Activate")
                                }
                              >
                                <Power className="w-3.5 h-3.5" />
                              </button>

                              <button
                                type="button"
                                onClick={() => setDeleteTarget(u)}
                                className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-red-50 hover:bg-red-600 text-red-600 hover:text-white font-semibold text-xs transition cursor-pointer"
                                title={L("Hapus User", "Delete User")}
                              >
                                <Trash2 className="w-3.5 h-3.5" />
                              </button>
                            </>
                          )}
                        </div>
                      </td>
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
                className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg border border-slate-200 bg-white hover:bg-slate-50 disabled:opacity-40 cursor-pointer font-semibold"
              >
                <ChevronLeft className="w-3.5 h-3.5" />
                <span>{L("Sebelumnya", "Previous")}</span>
              </button>
              <button
                type="button"
                disabled={safePage >= totalPages}
                onClick={() =>
                  setCurrentPage((p) => Math.min(totalPages, p + 1))
                }
                className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg border border-slate-200 bg-white hover:bg-slate-50 disabled:opacity-40 cursor-pointer font-semibold"
              >
                <span>{L("Berikutnya", "Next")}</span>
                <ChevronRight className="w-3.5 h-3.5" />
              </button>
            </div>
          </div>
        )}
      </div>

      {/* Modal Tambah / Edit User */}
      {showModal && (
        <div
          onClick={() => setShowModal(false)}
          className="!mt-0 fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/40"
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="bg-white rounded-2xl w-full max-w-lg p-5 shadow-xl border border-slate-200 max-h-[90vh] overflow-y-auto"
          >
            <div className="flex items-center justify-between pb-3 border-b border-slate-100">
              <h3 className="text-base font-bold text-[#04132B]">
                {editingUser
                  ? L("Edit Akun Pengguna", "Edit User Account")
                  : L("Tambah Pengguna Baru", "Add New User")}
              </h3>
              <button
                type="button"
                onClick={() => setShowModal(false)}
                className="p-1.5 rounded-lg text-slate-400 hover:text-slate-700 hover:bg-slate-100 cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <form onSubmit={handleSubmit} className="mt-4 space-y-3.5">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                <div>
                  <label className="block text-xs font-bold text-[#04132B] mb-1">
                    {L("Nama Lengkap", "Full Name")}
                  </label>
                  <input
                    type="text"
                    required
                    value={form.full_name}
                    onChange={(e) =>
                      setForm({ ...form, full_name: e.target.value })
                    }
                    className="w-full px-3.5 py-2 rounded-lg border border-slate-300 text-xs sm:text-sm focus:outline-none focus:border-[#FF7A1A]"
                  />
                </div>

                <div>
                  <label className="block text-xs font-bold text-[#04132B] mb-1">
                    Username
                  </label>
                  <input
                    type="text"
                    required
                    disabled={Boolean(editingUser)}
                    value={form.username}
                    onChange={(e) =>
                      setForm({ ...form, username: e.target.value })
                    }
                    className="w-full px-3.5 py-2 rounded-lg border border-slate-300 text-xs sm:text-sm focus:outline-none focus:border-[#FF7A1A] disabled:bg-slate-100 disabled:text-slate-500"
                  />
                </div>

                <div>
                  <label className="block text-xs font-bold text-[#04132B] mb-1">
                    Email
                  </label>
                  <input
                    type="email"
                    value={form.email}
                    onChange={(e) =>
                      setForm({ ...form, email: e.target.value })
                    }
                    className="w-full px-3.5 py-2 rounded-lg border border-slate-300 text-xs sm:text-sm focus:outline-none focus:border-[#FF7A1A]"
                  />
                </div>

                <div>
                  <label className="block text-xs font-bold text-[#04132B] mb-1">
                    {L("No. HP / WhatsApp", "Phone / WhatsApp")}
                  </label>
                  <input
                    type="text"
                    value={form.phone_number}
                    onChange={(e) =>
                      setForm({ ...form, phone_number: e.target.value })
                    }
                    className="w-full px-3.5 py-2 rounded-lg border border-slate-300 text-xs sm:text-sm focus:outline-none focus:border-[#FF7A1A]"
                  />
                </div>

                <div>
                  <label className="block text-xs font-bold text-[#04132B] mb-1">
                    {L("Peran (Role)", "User Role")}
                  </label>
                  <select
                    value={form.role}
                    onChange={(e) => setForm({ ...form, role: e.target.value })}
                    className="w-full px-3.5 py-2 rounded-lg border border-slate-300 text-xs sm:text-sm font-semibold text-[#04132B] focus:outline-none focus:border-[#FF7A1A]"
                  >
                    <option value="admin">
                      {L("Admin Utama (Super Admin)", "Super Admin (admin)")}
                    </option>
                    <option value="warehouse">
                      {L("Admin Gudang (warehouse)", "Warehouse Admin (warehouse)")}
                    </option>
                    <option value="cashier">
                      {L("Kasir Operasional (cashier)", "Operational Cashier (cashier)")}
                    </option>
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-bold text-[#04132B] mb-1">
                    Status
                  </label>
                  <select
                    value={form.status}
                    onChange={(e) =>
                      setForm({ ...form, status: e.target.value })
                    }
                    className="w-full px-3.5 py-2 rounded-lg border border-slate-300 text-xs sm:text-sm font-semibold text-[#04132B] focus:outline-none focus:border-[#FF7A1A]"
                  >
                    <option value="Aktif">{L("Aktif", "Active")}</option>
                    <option value="Nonaktif">
                      {L("Nonaktif", "Inactive")}
                    </option>
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-bold text-[#04132B] mb-1">
                    {L("Cabang / Gudang", "Branch / Warehouse")}
                  </label>
                  <input
                    type="text"
                    value={form.branch_name}
                    onChange={(e) =>
                      setForm({ ...form, branch_name: e.target.value })
                    }
                    className="w-full px-3.5 py-2 rounded-lg border border-slate-300 text-xs sm:text-sm focus:outline-none focus:border-[#FF7A1A]"
                  />
                </div>

                <div>
                  <label className="block text-xs font-bold text-[#04132B] mb-1">
                    {L("Lokasi", "Location")}
                  </label>
                  <input
                    type="text"
                    value={form.active_location}
                    onChange={(e) =>
                      setForm({ ...form, active_location: e.target.value })
                    }
                    className="w-full px-3.5 py-2 rounded-lg border border-slate-300 text-xs sm:text-sm focus:outline-none focus:border-[#FF7A1A]"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-bold text-[#04132B] mb-1">
                  {editingUser
                    ? L(
                        "Password Baru (kosongkan jika tidak ingin mengubah)",
                        "New Password (leave blank to keep current)",
                      )
                    : L("Password", "Password")}
                </label>
                <input
                  type="password"
                  required={!editingUser}
                  minLength={editingUser ? undefined : 6}
                  value={form.password}
                  onChange={(e) =>
                    setForm({ ...form, password: e.target.value })
                  }
                  placeholder={editingUser ? "••••••" : ""}
                  className="w-full px-3.5 py-2 rounded-lg border border-slate-300 text-xs sm:text-sm focus:outline-none focus:border-[#FF7A1A]"
                />
              </div>

              <div className="pt-2 flex items-center justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setShowModal(false)}
                  className="px-4 py-2 rounded-xl border border-slate-200 text-slate-600 font-semibold text-xs hover:bg-slate-50 cursor-pointer"
                >
                  {L("Batal", "Cancel")}
                </button>
                <button
                  type="submit"
                  disabled={saving}
                  className="px-5 py-2 rounded-xl bg-[#FF7A1A] hover:bg-[#e5680e] text-white font-semibold text-xs cursor-pointer disabled:opacity-60"
                >
                  {saving
                    ? L("Menyimpan...", "Saving...")
                    : L("Simpan User", "Save User")}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Modal Konfirmasi Hapus */}
      {deleteTarget && (
        <div
          onClick={() => setDeleteTarget(null)}
          className="!mt-0 fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/40"
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="bg-white rounded-2xl w-full max-w-sm p-5 shadow-xl border border-slate-200"
          >
            <h3 className="text-base font-bold text-[#04132B]">
              {L("Hapus Akun User?", "Delete User Account?")}
            </h3>
            <p className="text-xs sm:text-sm text-slate-600 mt-2">
              {L(
                `Anda yakin ingin menghapus akun ${deleteTarget.full_name} (@${deleteTarget.username})? Jika user sudah memiliki riwayat transaksi, nonaktifkan saja akunnya.`,
                `Are you sure you want to delete ${deleteTarget.full_name} (@${deleteTarget.username})? If this user has transaction history, deactivate the account instead.`,
              )}
            </p>
            <div className="mt-4 flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setDeleteTarget(null)}
                className="px-4 py-2 rounded-xl border border-slate-200 text-slate-600 font-semibold text-xs hover:bg-slate-50 cursor-pointer"
              >
                {L("Batal", "Cancel")}
              </button>
              <button
                type="button"
                disabled={deleting}
                onClick={handleConfirmDelete}
                className="px-4 py-2 rounded-xl bg-red-600 hover:bg-red-700 text-white font-semibold text-xs cursor-pointer disabled:opacity-60"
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