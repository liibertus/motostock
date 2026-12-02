import { useEffect, useState } from "react";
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
} from "lucide-react";
import { toast } from "sonner";
import defaultMotoLogo from "../assets/logo-motostock.jpg";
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
  return new Intl.DateTimeFormat("id-ID", {
    day: "2-digit",
    month: "short",
    hour: "2-digit",
    minute: "2-digit",
  }).format(new Date(isoString)) + " WIB";
};

export default function Profil() {
  const { user, updateUser } = useAuth();
  const { settings } = useSettings();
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

  const fetchProfileData = async () => {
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
        });
        if (data.quick_stats) setStats(data.quick_stats);
        if (data.recent_activities) setActivities(data.recent_activities);
      }
    } catch {
      // gunakan data awal dari AuthContext jika gagal fetch
    }
  };

  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect
    fetchProfileData();
  }, []);

  const handleChange = (key, value) => {
    setProfile((prev) => {
      if (key === "role") {
        const found = ROLE_OPTIONS.find((r) => r.value === value);
        return { ...prev, role: value, roleLabel: found ? found.label : prev.roleLabel };
      }
      return { ...prev, [key]: value };
    });
  };

  const handleSaveProfile = async (e) => {
    e.preventDefault();
    if (!profile.fullName.trim() || !profile.username.trim()) {
      toast.error("Nama lengkap dan username wajib diisi.");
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
      });

      updateUser(res.data.data);
      toast.success(res.data.message || "Perubahan profil berhasil disimpan.");
      fetchProfileData();
    } catch (error) {
      toast.error(error.response?.data?.message || "Gagal menyimpan profil.");
    } finally {
      setIsSaving(false);
    }
  };

  const handlePasswordSubmit = async (e) => {
    e.preventDefault();
    if (!passwordForm.currentPassword || !passwordForm.newPassword || !passwordForm.confirmPassword) {
      toast.error("Lengkapi semua kolom kata sandi.");
      return;
    }
    if (passwordForm.newPassword.length < 6) {
      toast.error("Kata sandi baru minimal 6 karakter.");
      return;
    }
    if (passwordForm.newPassword !== passwordForm.confirmPassword) {
      toast.error("Konfirmasi kata sandi baru tidak cocok.");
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
      toast.success(res.data.message || "Kata sandi berhasil diperbarui.");
      fetchProfileData();
    } catch (error) {
      toast.error(error.response?.data?.message || "Gagal memperbarui kata sandi.");
    } finally {
      setIsUpdatingPassword(false);
    }
  };

  const quickStats = [
    { label: "Transaksi Dicatat", value: String(stats.transactions_count), accent: "text-[#04132B]" },
    { label: "Return Diproses", value: String(stats.returns_count), accent: "text-[#FF7A1A]" },
    { label: "Sesi Aktif", value: stats.active_location || "Padang", accent: "text-emerald-700" },
  ];

  return (
    <div className="space-y-4 pb-2">
      <div className="grid grid-cols-1 xl:grid-cols-12 gap-4 xl:items-stretch">
        {/* Kolom Kiri */}
        <aside className="xl:col-span-4 bg-white rounded-2xl shadow-sm border border-slate-200/80 overflow-hidden flex flex-col justify-between">
          <div>
            <div className="h-24 bg-[#04132B] relative z-0">
              <div className="absolute inset-x-0 bottom-0 h-1 bg-[#FF7A1A]" />
            </div>

            <div className="relative z-10 px-5 -mt-12 flex flex-col items-center text-center">
              <div className="w-24 h-24 rounded-full bg-[#04132B] p-1 ring-4 ring-white shadow-md overflow-hidden">
                <img
                  src={settings.logoUrl || defaultMotoLogo}
                  alt={profile.fullName}
                  className="w-full h-full rounded-full object-cover"
                />
              </div>

              <h2 className="mt-3 text-lg font-extrabold text-[#04132B]">
                {profile.fullName || "Pengguna"}
              </h2>
              <p className="text-xs font-medium text-slate-500">
                @{profile.username}
              </p>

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
                      <p className={`text-sm font-extrabold ${stat.accent}`}>
                        {stat.value}
                      </p>
                      <p className="text-[11px] text-slate-500 mt-0.5 leading-snug">
                        {stat.label}
                      </p>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          </div>

          <div className="px-5 pb-5 pt-4 mt-5 border-t border-slate-100">
            <div className="p-3.5 rounded-xl bg-[#04132B] text-white space-y-2">
              <div className="flex items-center justify-between text-xs">
                <span className="text-slate-300 font-medium">Unit Kerja</span>
                <span className="font-bold text-[#FF7A1A]">
                  {profile.warehouse}
                </span>
              </div>
              <div className="flex items-center justify-between text-xs">
                <span className="text-slate-300 font-medium flex items-center gap-1.5">
                  <Clock className="w-3.5 h-3.5 text-[#FF7A1A]" />
                  <span>Zona Waktu</span>
                </span>
                <span className="font-semibold text-white">WIB (UTC+7)</span>
              </div>
            </div>
          </div>
        </aside>

        {/* Kolom Kanan */}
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
                  Informasi Pribadi & Akun
                </h2>
                <p className="text-xs text-slate-500">
                  Kelola identitas pengguna, kontak, dan hak akses operasional
                </p>
              </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div>
                <label htmlFor="full-name" className="block text-xs font-bold text-[#04132B] mb-1.5">
                  Nama Lengkap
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
                  No. HP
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
                  Cabang / Gudang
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
                  Role / Hak Akses
                </label>
                <select
                  id="role"
                  value={profile.role}
                  onChange={(e) => handleChange("role", e.target.value)}
                  className="w-full px-3.5 py-2 rounded-xl border border-slate-300 bg-white text-xs sm:text-sm font-semibold text-[#04132B] focus:outline-none focus:border-[#FF7A1A] cursor-pointer"
                >
                  {ROLE_OPTIONS.map((opt) => (
                    <option key={opt.value} value={opt.value}>
                      {opt.label}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            <div className="pt-2 flex items-center justify-end">
              <button
                type="submit"
                disabled={isSaving}
                className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-[#FF7A1A] hover:bg-[#e5680e] disabled:opacity-60 text-white text-xs sm:text-sm font-bold shadow-2xs transition cursor-pointer"
              >
                <Save className="w-4 h-4" />
                <span>{isSaving ? "Menyimpan..." : "Simpan Perubahan"}</span>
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
                    Keamanan & Aktivitas Terbaru
                  </h2>
                  <p className="text-xs text-slate-500">
                    Riwayat sesi masuk dan pembaruan kredensial akun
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
                  {showPasswordBox ? "Tutup Form Sandi" : "Ubah Kata Sandi"}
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
                    Kata Sandi Saat Ini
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
                    Kata Sandi Baru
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
                      Konfirmasi Sandi Baru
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
                    {isUpdatingPassword ? "Menyimpan..." : "Perbarui Sandi"}
                  </button>
                </div>
              </form>
            )}

            <div className="space-y-2.5">
              {activities.length === 0 ? (
                <p className="text-xs text-slate-400 text-center py-4">
                  Belum ada aktivitas tercatat.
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