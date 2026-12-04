import { useEffect, useRef, useState } from "react";
import {
  User,
  Mail,
  Phone,
  MapPin,
  ShieldCheck,
  Save,
  KeyRound,
  Activity,
  LogIn,
  Clock,
  Camera,
  Trash2,
} from "lucide-react";
import { toast } from "sonner";
import api from "../api/axios";
import { useAuth } from "../context/AuthContext";
import { useSettings } from "../context/useSettings";

const ROLE_OPTIONS = [
  { value: "admin", label: "Admin Utama" },
  { value: "warehouse", label: "Admin Gudang" },
  { value: "cashier", label: "Kasir Operasional" },
];

const formatActivityTime = (isoString) => {
  if (!isoString) return "";
  return (
    new Intl.DateTimeFormat("id-ID", {
      timeZone: "Asia/Jakarta",
      day: "2-digit",
      month: "short",
      hour: "2-digit",
      minute: "2-digit",
    }).format(new Date(isoString)) + " WIB"
  );
};

export default function Profil() {
  const { user, updateUser } = useAuth();
  const { settings } = useSettings();
  const fileInputRef = useRef(null);

  const isEnglish = settings?.system_language?.startsWith("English");
  const L = (id, en) => (isEnglish ? en : id);

  const [isSaving, setIsSaving] = useState(false);
  const [isUpdatingPassword, setIsUpdatingPassword] = useState(false);
  const [showPasswordBox, setShowPasswordBox] = useState(false);

  const [profile, setProfile] = useState({
    fullName: user?.full_name || "",
    username: user?.username || "",
    email: user?.email || "",
    phone: user?.phone_number || "",
    warehouse: user?.branch_name || "Gudang Utama MotoStock",
    role: user?.role || "warehouse",
    roleLabel: user?.role_label || "Admin Gudang",
    status: user?.status || "Aktif",
    location: user?.active_location || "Padang",
    avatarUrl: user?.avatar_url || "",
  });

  const [stats, setStats] = useState({
    transactions_count: 0,
    returns_count: 0,
    active_location: user?.active_location || "Padang",
  });

  const [activities, setActivities] = useState([]);

  const [passwordForm, setPasswordForm] = useState({
    currentPassword: "",
    newPassword: "",
    confirmPassword: "",
  });

  const refreshProfile = async () => {
    try {
      const res = await api.get("/auth/me");
      const data = res.data.data;
      if (data) {
        setProfile({
          fullName: data.full_name || "",
          username: data.username || "",
          email: data.email || "",
          phone: data.phone_number || "",
          warehouse: data.branch_name || "Gudang Utama MotoStock",
          role: data.role || "warehouse",
          roleLabel: data.role_label || "Admin Gudang",
          status: data.status || "Aktif",
          location: data.active_location || "Padang",
          avatarUrl: data.avatar_url || "",
        });
        updateUser(data);
        if (data.quick_stats) setStats(data.quick_stats);
        if (data.recent_activities) setActivities(data.recent_activities);
      }
    } catch {
      // fallback ke AuthContext
    }
  };

  useEffect(() => {
    const loadMe = async () => {
      try {
        const res = await api.get("/auth/me");
        const data = res.data.data;
        if (data) {
          setProfile({
            fullName: data.full_name || "",
            username: data.username || "",
            email: data.email || "",
            phone: data.phone_number || "",
            warehouse: data.branch_name || "Gudang Utama MotoStock",
            role: data.role || "warehouse",
            roleLabel: data.role_label || "Admin Gudang",
            status: data.status || "Aktif",
            location: data.active_location || "Padang",
            avatarUrl: data.avatar_url || "",
          });
          if (data.quick_stats) setStats(data.quick_stats);
          if (data.recent_activities) setActivities(data.recent_activities);
        }
      } catch {
        // ignore
      }
    };
    loadMe();
  }, []);

  const handleChange = (key, value) => {
    if (key === "role" && user?.role !== "admin") return;
    setProfile((prev) => {
      if (key === "role") {
        const found = ROLE_OPTIONS.find((r) => r.value === value);
        return { ...prev, role: value, roleLabel: found ? found.label : prev.roleLabel };
      }
      return { ...prev, [key]: value };
    });
  };

  const handleAvatarUpload = (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (!file.type.startsWith("image/")) {
      toast.error(L("Pilih file gambar (JPG, PNG, WEBP).", "Please select an image file."));
      return;
    }
    if (file.size > 5 * 1024 * 1024) {
      toast.error(L("Ukuran foto maksimal 5 MB.", "Max photo size is 5 MB."));
      return;
    }

    const reader = new FileReader();
    reader.onload = () => {
      const img = new Image();
      img.onload = async () => {
        const maxSize = 300;
        let { width, height } = img;
        if (width > height && width > maxSize) {
          height = Math.round((height * maxSize) / width);
          width = maxSize;
        } else if (height > maxSize) {
          width = Math.round((width * maxSize) / height);
          height = maxSize;
        }

        const canvas = document.createElement("canvas");
        canvas.width = width;
        canvas.height = height;
        const ctx = canvas.getContext("2d");
        ctx.drawImage(img, 0, 0, width, height);

        const dataUrl = canvas.toDataURL("image/jpeg", 0.82);
        setProfile((prev) => ({ ...prev, avatarUrl: dataUrl }));

        try {
          const res = await api.put("/auth/profile", {
            full_name: profile.fullName.trim() || user?.full_name || "Pengguna",
            username: profile.username.trim() || user?.username || "user",
            email: profile.email.trim(),
            phone_number: profile.phone.trim(),
            branch_name: profile.warehouse.trim() || "Gudang Utama MotoStock",
            role: profile.role,
            avatar_url: dataUrl,
          });
          updateUser(res.data.data);
          toast.success(L("Foto profil berhasil diperbarui!", "Profile photo updated!"));
          refreshProfile();
        } catch (error) {
          toast.error(
            error.response?.data?.message ||
              L("Gagal menyimpan foto profil.", "Failed to save profile photo."),
          );
        }
      };
      img.onerror = () => {
        toast.error(L("Gagal membaca file gambar.", "Failed to read image file."));
      };
      img.src = String(reader.result || "");
    };
    reader.readAsDataURL(file);
    e.target.value = "";
  };

  const handleRemoveAvatar = async () => {
    setProfile((prev) => ({ ...prev, avatarUrl: "" }));
    try {
      const res = await api.put("/auth/profile", {
        full_name: profile.fullName.trim() || user?.full_name || "Pengguna",
        username: profile.username.trim() || user?.username || "user",
        email: profile.email.trim(),
        phone_number: profile.phone.trim(),
        branch_name: profile.warehouse.trim() || "Gudang Utama MotoStock",
        role: profile.role,
        avatar_url: null,
      });
      updateUser(res.data.data);
      toast.success(L("Foto profil dihapus.", "Profile photo removed."));
    } catch {
      toast.error(L("Gagal menghapus foto profil.", "Failed to remove profile photo."));
    }
  };

  const handleSaveProfile = async (e) => {
    e.preventDefault();
    if (!profile.fullName.trim() || !profile.username.trim()) {
      toast.error(
        L("Nama lengkap dan username wajib diisi.", "Full name and username are required."),
      );
      return;
    }

    setIsSaving(true);
    try {
      const res = await api.put("/auth/profile", {
        full_name: profile.fullName.trim(),
        username: profile.username.trim(),
        email: profile.email.trim(),
        phone_number: profile.phone.trim(),
        branch_name: profile.warehouse.trim(),
        role: profile.role,
        avatar_url: profile.avatarUrl || null,
      });

      updateUser(res.data.data);
      toast.success(res.data.message || L("Perubahan profil berhasil disimpan.", "Profile saved."));
      refreshProfile();
    } catch (error) {
      toast.error(error.response?.data?.message || L("Gagal menyimpan profil.", "Failed to save profile."));
    } finally {
      setIsSaving(false);
    }
  };

  const handlePasswordSubmit = async (e) => {
    e.preventDefault();
    if (!passwordForm.currentPassword || !passwordForm.newPassword || !passwordForm.confirmPassword) {
      toast.error(L("Lengkapi semua kolom kata sandi.", "Fill in all password fields."));
      return;
    }
    if (passwordForm.newPassword.length < 6) {
      toast.error(L("Kata sandi baru minimal 6 karakter.", "New password min 6 characters."));
      return;
    }
    if (passwordForm.newPassword !== passwordForm.confirmPassword) {
      toast.error(L("Konfirmasi kata sandi baru tidak cocok.", "Password confirmation does not match."));
      return;
    }

    setIsUpdatingPassword(true);
    try {
      const res = await api.put("/auth/password", {
        current_password: passwordForm.currentPassword,
        new_password: passwordForm.newPassword,
      });
      setPasswordForm({ currentPassword: "", newPassword: "", confirmPassword: "" });
      setShowPasswordBox(false);
      toast.success(res.data.message || L("Kata sandi berhasil diperbarui.", "Password updated."));
      refreshProfile();
    } catch (error) {
      toast.error(error.response?.data?.message || L("Gagal memperbarui kata sandi.", "Failed to update password."));
    } finally {
      setIsUpdatingPassword(false);
    }
  };

  const quickStats = [
    { label: L("Transaksi Dicatat", "Transactions"), value: String(stats.transactions_count), accent: "text-[#04132B]" },
    { label: L("Return Diproses", "Returns"), value: String(stats.returns_count), accent: "text-[#FF7A1A]" },
    { label: L("Sesi Aktif", "Location"), value: stats.active_location || "Padang", accent: "text-emerald-700" },
  ];

  return (
    <div className="space-y-4 pb-2">
      <div className="grid grid-cols-1 xl:grid-cols-12 gap-4 xl:items-stretch">
        <aside className="xl:col-span-4 bg-white rounded-2xl shadow-sm border border-slate-200/80 overflow-hidden flex flex-col justify-between">
          <div>
            <div className="h-24 bg-[#04132B] relative z-0">
              <div className="absolute inset-x-0 bottom-0 h-1 bg-[#FF7A1A]" />
            </div>

            <div className="relative z-10 px-5 -mt-12 flex flex-col items-center text-center">
              <div className="relative">
                <div className="w-24 h-24 rounded-full bg-[#04132B] p-1 ring-4 ring-white shadow-md overflow-hidden flex items-center justify-center">
                  {profile.avatarUrl ? (
                    <img
                      src={profile.avatarUrl}
                      alt={profile.fullName}
                      className="w-full h-full rounded-full object-cover"
                    />
                  ) : (
                    <User className="w-11 h-11 text-[#FF7A1A]" />
                  )}
                </div>

                <button
                  type="button"
                  onClick={() => fileInputRef.current?.click()}
                  title={L("Ubah Foto Profil", "Change Profile Photo")}
                  className="absolute bottom-0 right-0 w-8 h-8 rounded-full bg-[#FF7A1A] hover:bg-[#e5680e] text-white flex items-center justify-center shadow-md ring-2 ring-white cursor-pointer transition"
                >
                  <Camera className="w-4 h-4" />
                </button>
                <input
                  ref={fileInputRef}
                  type="file"
                  accept="image/*"
                  onChange={handleAvatarUpload}
                  className="hidden"
                />
              </div>

              {profile.avatarUrl && (
                <button
                  type="button"
                  onClick={handleRemoveAvatar}
                  className="mt-2 inline-flex items-center gap-1 text-[11px] font-semibold text-red-600 hover:underline cursor-pointer"
                >
                  <Trash2 className="w-3 h-3" />
                  <span>{L("Hapus Foto", "Remove Photo")}</span>
                </button>
              )}

              <h2 className="mt-2.5 text-lg font-extrabold text-[#04132B]">
                {profile.fullName || L("Pengguna", "User")}
              </h2>
              <p className="text-xs font-medium text-slate-500">@{profile.username}</p>

              <div className="mt-3 flex flex-wrap items-center justify-center gap-2">
                <span className="px-3.5 py-1 rounded-full bg-[#FF7A1A] text-white text-xs font-bold shadow-2xs">
                  {profile.roleLabel}
                </span>
                <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-emerald-50 text-emerald-700 border border-emerald-200 text-xs font-bold">
                  <span className="w-1.5 h-1.5 rounded-full bg-emerald-500" />
                  {profile.status}
                </span>
              </div>

              <div className="w-full mt-4 pt-4 border-t border-slate-100 space-y-2 text-xs text-slate-600 text-left">
                <div className="flex items-center gap-2.5">
                  <Mail className="w-4 h-4 text-[#FF7A1A] shrink-0" />
                  <span className="truncate">{profile.email || "-"}</span>
                </div>
                <div className="flex items-center gap-2.5">
                  <Phone className="w-4 h-4 text-[#FF7A1A] shrink-0" />
                  <span>{profile.phone ? `+62 ${profile.phone.replace(/^0/, "")}` : "-"}</span>
                </div>
                <div className="flex items-center gap-2.5">
                  <MapPin className="w-4 h-4 text-[#FF7A1A] shrink-0" />
                  <span className="truncate">
                    {profile.warehouse} · {profile.location}
                  </span>
                </div>
              </div>

              <div className="w-full mt-5 pt-4 border-t border-slate-100 text-left">
                <p className="text-xs font-extrabold uppercase tracking-wider text-slate-400 mb-3">
                  Quick Stats
                </p>

                <div className="grid grid-cols-3 gap-2">
                  {quickStats.map((stat) => (
                    <div
                      key={stat.label}
                      className="p-2.5 rounded-xl bg-slate-50 border border-slate-200/70 text-center"
                    >
                      <p className={`text-sm font-extrabold ${stat.accent}`}>{stat.value}</p>
                      <p className="text-[11px] text-slate-500 mt-0.5 leading-snug">{stat.label}</p>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          </div>

          <div className="px-5 pb-5 pt-4 mt-5 border-t border-slate-100">
            <div className="p-3.5 rounded-xl bg-[#04132B] text-white space-y-2">
              <div className="flex items-center justify-between text-xs">
                <span className="text-slate-300 font-medium">{L("Unit Kerja", "Branch")}</span>
                <span className="font-bold text-[#FF7A1A]">{profile.warehouse}</span>
              </div>
              <div className="flex items-center justify-between text-xs">
                <span className="text-slate-300 font-medium flex items-center gap-1.5">
                  <Clock className="w-3.5 h-3.5 text-[#FF7A1A]" />
                  <span>{L("Zona Waktu", "Timezone")}</span>
                </span>
                <span className="font-semibold text-white">WIB (UTC+7)</span>
              </div>
            </div>
          </div>
        </aside>

        <div className="xl:col-span-8 flex flex-col gap-4">
          <form
            onSubmit={handleSaveProfile}
            className="bg-white rounded-2xl p-5 sm:p-6 shadow-sm border border-slate-200/80 space-y-5"
          >
            <div className="flex items-center gap-2.5 border-b border-slate-100 pb-3.5">
              <span className="w-8 h-8 rounded-xl bg-[#04132B] text-[#FF7A1A] flex items-center justify-center shrink-0">
                <User className="w-4 h-4" />
              </span>
              <div>
                <h2 className="text-base sm:text-lg font-extrabold text-[#04132B]">
                  {L("Informasi Pribadi & Akun", "Personal & Account Information")}
                </h2>
                <p className="text-xs text-slate-500">
                  {L(
                    "Kelola identitas pengguna, kontak, dan hak akses operasional",
                    "Manage user identity, contact details, and operational access",
                  )}
                </p>
              </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div>
                <label htmlFor="full-name" className="block text-xs font-bold text-[#04132B] mb-1.5">
                  {L("Nama Lengkap", "Full Name")}
                </label>
                <input
                  id="full-name"
                  type="text"
                  value={profile.fullName}
                  onChange={(e) => handleChange("fullName", e.target.value)}
                  className="w-full px-3.5 py-2 rounded-xl border border-slate-300 text-xs sm:text-sm font-medium text-[#04132B] focus:outline-none focus:border-[#FF7A1A]"
                />
              </div>

              <div>
                <label htmlFor="username" className="block text-xs font-bold text-[#04132B] mb-1.5">
                  Username
                </label>
                <input
                  id="username"
                  type="text"
                  value={profile.username}
                  onChange={(e) => handleChange("username", e.target.value)}
                  className="w-full px-3.5 py-2 rounded-xl border border-slate-300 text-xs sm:text-sm font-medium text-[#04132B] focus:outline-none focus:border-[#FF7A1A]"
                />
              </div>

              <div>
                <label htmlFor="email" className="block text-xs font-bold text-[#04132B] mb-1.5">
                  Email
                </label>
                <input
                  id="email"
                  type="email"
                  value={profile.email}
                  onChange={(e) => handleChange("email", e.target.value)}
                  className="w-full px-3.5 py-2 rounded-xl border border-slate-300 text-xs sm:text-sm font-medium text-[#04132B] focus:outline-none focus:border-[#FF7A1A]"
                />
              </div>

              <div>
                <label htmlFor="phone" className="block text-xs font-bold text-[#04132B] mb-1.5">
                  {L("No. HP", "Phone Number")}
                </label>
                <input
                  id="phone"
                  type="text"
                  value={profile.phone}
                  onChange={(e) => handleChange("phone", e.target.value)}
                  className="w-full px-3.5 py-2 rounded-xl border border-slate-300 text-xs sm:text-sm font-medium text-[#04132B] focus:outline-none focus:border-[#FF7A1A]"
                />
              </div>

              <div>
                <label htmlFor="warehouse" className="block text-xs font-bold text-[#04132B] mb-1.5">
                  {L("Cabang / Gudang", "Branch / Warehouse")}
                </label>
                <input
                  id="warehouse"
                  type="text"
                  value={profile.warehouse}
                  onChange={(e) => handleChange("warehouse", e.target.value)}
                  className="w-full px-3.5 py-2 rounded-xl border border-slate-300 text-xs sm:text-sm font-medium text-[#04132B] focus:outline-none focus:border-[#FF7A1A]"
                />
              </div>

              <div>
                <label htmlFor="role" className="block text-xs font-bold text-[#04132B] mb-1.5">
                  {L("Role / Hak Akses", "Role / Access")}
                </label>
                <select
                  id="role"
                  value={profile.role}
                  disabled={user?.role !== "admin"}
                  onChange={(e) => handleChange("role", e.target.value)}
                  className={`w-full px-3.5 py-2 rounded-xl border border-slate-300 text-xs sm:text-sm font-semibold focus:outline-none focus:border-[#FF7A1A] ${
                    user?.role !== "admin"
                      ? "bg-slate-100 text-slate-500 cursor-not-allowed"
                      : "bg-white text-[#04132B] cursor-pointer"
                  }`}
                >
                  {ROLE_OPTIONS.map((opt) => (
                    <option key={opt.value} value={opt.value}>
                      {opt.label}
                    </option>
                  ))}
                </select>
                {user?.role !== "admin" && (
                  <p className="text-[11px] text-slate-400 mt-1">
                    {L(
                      "Hanya Admin Utama yang dapat mengubah hak akses.",
                      "Only Super Admin can change user roles.",
                    )}
                  </p>
                )}
              </div>
            </div>

            <div className="pt-2 flex items-center justify-end">
              <button
                type="submit"
                disabled={isSaving}
                className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-[#FF7A1A] hover:bg-[#e5680e] disabled:opacity-60 text-white text-xs sm:text-sm font-bold shadow-2xs transition cursor-pointer"
              >
                <Save className="w-4 h-4" />
                <span>
                  {isSaving
                    ? L("Menyimpan...", "Saving...")
                    : L("Simpan Perubahan", "Save Changes")}
                </span>
              </button>
            </div>
          </form>

          <section className="flex-1 bg-white rounded-2xl p-5 sm:p-6 shadow-sm border border-slate-200/80 space-y-4">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-slate-100 pb-3.5">
              <div className="flex items-center gap-2.5">
                <span className="w-8 h-8 rounded-xl bg-[#04132B] text-[#FF7A1A] flex items-center justify-center shrink-0">
                  <ShieldCheck className="w-4 h-4" />
                </span>
                <div>
                  <h2 className="text-base font-extrabold text-[#04132B]">
                    {L("Keamanan & Aktivitas Terbaru", "Security & Recent Activity")}
                  </h2>
                  <p className="text-xs text-slate-500">
                    {L(
                      "Riwayat sesi masuk dan pembaruan kredensial akun",
                      "Login session history and credential updates",
                    )}
                  </p>
                </div>
              </div>

              <button
                type="button"
                onClick={() => setShowPasswordBox((prev) => !prev)}
                className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-[#04132B] hover:bg-[#0b234d] text-white text-xs font-bold transition shrink-0 cursor-pointer"
              >
                <KeyRound className="w-3.5 h-3.5 text-[#FF7A1A]" />
                <span>
                  {showPasswordBox
                    ? L("Tutup Form Sandi", "Close Password Form")
                    : L("Ubah Kata Sandi", "Change Password")}
                </span>
              </button>
            </div>

            {showPasswordBox && (
              <form
                onSubmit={handlePasswordSubmit}
                className="p-4 rounded-xl bg-slate-50 border border-slate-200/80 grid grid-cols-1 md:grid-cols-3 gap-3"
              >
                <div>
                  <label htmlFor="current-password" className="block text-xs font-bold text-[#04132B] mb-1">
                    {L("Kata Sandi Saat Ini", "Current Password")}
                  </label>
                  <input
                    id="current-password"
                    type="password"
                    value={passwordForm.currentPassword}
                    onChange={(e) => setPasswordForm((prev) => ({ ...prev, currentPassword: e.target.value }))}
                    className="w-full px-3 py-2 rounded-xl border border-slate-300 bg-white text-xs sm:text-sm focus:outline-none focus:border-[#FF7A1A]"
                  />
                </div>
                <div>
                  <label htmlFor="new-password" className="block text-xs font-bold text-[#04132B] mb-1">
                    {L("Kata Sandi Baru", "New Password")}
                  </label>
                  <input
                    id="new-password"
                    type="password"
                    value={passwordForm.newPassword}
                    onChange={(e) => setPasswordForm((prev) => ({ ...prev, newPassword: e.target.value }))}
                    className="w-full px-3 py-2 rounded-xl border border-slate-300 bg-white text-xs sm:text-sm focus:outline-none focus:border-[#FF7A1A]"
                  />
                </div>
                <div className="flex flex-col justify-between gap-2">
                  <div>
                    <label htmlFor="confirm-password" className="block text-xs font-bold text-[#04132B] mb-1">
                      {L("Konfirmasi Sandi Baru", "Confirm New Password")}
                    </label>
                    <input
                      id="confirm-password"
                      type="password"
                      value={passwordForm.confirmPassword}
                      onChange={(e) => setPasswordForm((prev) => ({ ...prev, confirmPassword: e.target.value }))}
                      className="w-full px-3 py-2 rounded-xl border border-slate-300 bg-white text-xs sm:text-sm focus:outline-none focus:border-[#FF7A1A]"
                    />
                  </div>
                  <button
                    type="submit"
                    disabled={isUpdatingPassword}
                    className="self-end px-4 py-1.5 rounded-xl bg-[#FF7A1A] hover:bg-[#e5680e] disabled:opacity-60 text-white text-xs font-bold transition cursor-pointer"
                  >
                    {isUpdatingPassword ? L("Menyimpan...", "Saving...") : L("Perbarui Sandi", "Update Password")}
                  </button>
                </div>
              </form>
            )}

            <div className="space-y-2.5">
              {activities.length === 0 ? (
                <p className="text-xs text-slate-400 text-center py-4">
                  {L("Belum ada aktivitas tercatat.", "No activity recorded yet.")}
                </p>
              ) : (
                activities.map((item) => (
                  <div
                    key={item.activity_id}
                    className="px-3.5 py-2.5 rounded-xl bg-slate-50/80 border border-slate-200/60 flex flex-col sm:flex-row sm:items-center justify-between gap-1.5 text-xs"
                  >
                    <div className="flex items-center gap-2.5 text-[#04132B] font-medium">
                      {item.activity_type === "login" ? (
                        <LogIn className="w-4 h-4 text-[#FF7A1A] shrink-0" />
                      ) : (
                        <Activity className="w-4 h-4 text-[#FF7A1A] shrink-0" />
                      )}
                      <span>{item.description}</span>
                    </div>
                    <span className="text-slate-500 pl-6 sm:pl-0 shrink-0">
                      {formatActivityTime(item.created_at)}
                    </span>
                  </div>
                ))
              )}
            </div>
          </section>
        </div>
      </div>
    </div>
  );
}