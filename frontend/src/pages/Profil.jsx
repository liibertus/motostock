import { useState } from "react";
import {
  User,
  Mail,
  Phone,
  MapPin,
  ShieldCheck,
  Save,
  KeyRound,
  Activity,
  CheckCircle2,
  PackageCheck,
  LogIn,
  Clock,
} from "lucide-react";
import { toast } from "sonner";
import defaultMotoLogo from "../assets/logo-motostock.jpg";

const INITIAL_PROFILE = {
  fullName: "Rifa Febria Rahma",
  username: "rifa_febria",
  email: "rifafebria152@gmail.com",
  phone: "082312341234",
  warehouse: "Gudang Utama MotoStock",
  role: "Admin Gudang",
  status: "Aktif",
  location: "Padang",
};

const QUICK_STATS = [
  { label: "Transaksi Dicatat", value: "142", accent: "text-[#04132B]" },
  { label: "Return Diproses", value: "18", accent: "text-[#FF7A1A]" },
  { label: "Sesi Aktif", value: "Padang", accent: "text-emerald-700" },
];

const RECENT_ACTIVITIES = [
  {
    id: 1,
    icon: LogIn,
    title: "Login sukses dari Padang (WIB)",
    meta: "Hari ini, 08.30 WIB",
  },
  {
    id: 2,
    icon: PackageCheck,
    title: "Mencatat Transaksi Keluar TRX-OUT-20261201-12",
    meta: "Hari ini, 09.15 WIB",
  },
  {
    id: 3,
    icon: CheckCircle2,
    title: "Memperbarui data barang KMP-002",
    meta: "Kemarin, 14.20 WIB",
  },
];

export default function Profil() {
  const [profile, setProfile] = useState(INITIAL_PROFILE);
  const [showPasswordBox, setShowPasswordBox] = useState(false);
  const [passwordForm, setPasswordForm] = useState({
    currentPassword: "",
    newPassword: "",
    confirmPassword: "",
  });

  const handleChange = (key, value) => {
    setProfile((prev) => ({ ...prev, [key]: value }));
  };

  const handleSaveProfile = (e) => {
    e.preventDefault();
    if (!profile.fullName.trim() || !profile.username.trim()) {
      toast.error("Nama lengkap dan username wajib diisi.");
      return;
    }
    toast.success("Perubahan profil berhasil disimpan.");
  };

  const handlePasswordSubmit = (e) => {
    e.preventDefault();
    if (
      !passwordForm.currentPassword ||
      !passwordForm.newPassword ||
      !passwordForm.confirmPassword
    ) {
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

    setPasswordForm({
      currentPassword: "",
      newPassword: "",
      confirmPassword: "",
    });
    setShowPasswordBox(false);
    toast.success("Kata sandi berhasil diperbarui.");
  };

  return (
    <div className="space-y-4 pb-2">
      <div className="grid grid-cols-1 xl:grid-cols-12 gap-4 xl:items-stretch">
        {/* Kolom Kiri: Kartu Identitas, Quick Stats & Info Sesi */}
        <aside className="xl:col-span-4 bg-white rounded-2xl shadow-sm border border-slate-200/80 overflow-hidden flex flex-col justify-between">
          <div>
            <div className="h-24 bg-[#04132B] relative z-0">
              <div className="absolute inset-x-0 bottom-0 h-1 bg-[#FF7A1A]" />
            </div>

            <div className="relative z-10 px-5 -mt-12 flex flex-col items-center text-center">
              <div className="w-24 h-24 rounded-full bg-[#04132B] p-1 ring-4 ring-white shadow-md overflow-hidden">
                <img
                  src={defaultMotoLogo}
                  alt={profile.fullName}
                  className="w-full h-full rounded-full object-cover"
                />
              </div>

              <h2 className="mt-3 text-lg font-extrabold text-[#04132B]">
                {profile.fullName}
              </h2>
              <p className="text-xs font-medium text-slate-500">
                @{profile.username}
              </p>

              <div className="mt-3 flex flex-wrap items-center justify-center gap-2">
                <span className="px-3.5 py-1 rounded-full bg-[#FF7A1A] text-white text-xs font-bold shadow-2xs">
                  {profile.role}
                </span>
                <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-emerald-50 text-emerald-700 border border-emerald-200 text-xs font-bold">
                  <span className="w-1.5 h-1.5 rounded-full bg-emerald-500" />
                  {profile.status}
                </span>
              </div>

              <div className="w-full mt-4 pt-4 border-t border-slate-100 space-y-2 text-xs text-slate-600 text-left">
                <div className="flex items-center gap-2.5">
                  <Mail className="w-4 h-4 text-[#FF7A1A] shrink-0" />
                  <span className="truncate">{profile.email}</span>
                </div>
                <div className="flex items-center gap-2.5">
                  <Phone className="w-4 h-4 text-[#FF7A1A] shrink-0" />
                  <span>+62 {profile.phone.replace(/^0/, "")}</span>
                </div>
                <div className="flex items-center gap-2.5">
                  <MapPin className="w-4 h-4 text-[#FF7A1A] shrink-0" />
                  <span className="truncate">
                    {profile.warehouse} · {profile.location}
                  </span>
                </div>
              </div>

              {/* Quick Stats */}
              <div className="w-full mt-5 pt-4 border-t border-slate-100 text-left">
                <p className="text-xs font-extrabold uppercase tracking-wider text-slate-400 mb-3">
                  Quick Stats
                </p>

                <div className="grid grid-cols-3 gap-2">
                  {QUICK_STATS.map((stat) => (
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

          {/* Blok Bawah Kartu Kiri agar Penuh & Seimbang */}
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

        {/* Kolom Kanan: Form Informasi Pribadi & Keamanan */}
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
                <label
                  htmlFor="full-name"
                  className="block text-xs font-bold text-[#04132B] mb-1.5"
                >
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
                <label
                  htmlFor="username"
                  className="block text-xs font-bold text-[#04132B] mb-1.5"
                >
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
                <label
                  htmlFor="email"
                  className="block text-xs font-bold text-[#04132B] mb-1.5"
                >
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
                <label
                  htmlFor="phone"
                  className="block text-xs font-bold text-[#04132B] mb-1.5"
                >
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
                <label
                  htmlFor="warehouse"
                  className="block text-xs font-bold text-[#04132B] mb-1.5"
                >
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
                <label
                  htmlFor="role"
                  className="block text-xs font-bold text-[#04132B] mb-1.5"
                >
                  Role / Hak Akses
                </label>
                <select
                  id="role"
                  value={profile.role}
                  onChange={(e) => handleChange("role", e.target.value)}
                  className="w-full px-3.5 py-2 rounded-xl border border-slate-300 bg-white text-xs sm:text-sm font-semibold text-[#04132B] focus:outline-none focus:border-[#FF7A1A] cursor-pointer"
                >
                  <option value="Admin Gudang">Admin Gudang</option>
                  <option value="Supervisor Gudang">Supervisor Gudang</option>
                  <option value="Staff Operasional">Staff Operasional</option>
                </select>
              </div>
            </div>

            <div className="pt-2 flex items-center justify-end">
              <button
                type="submit"
                className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-[#FF7A1A] hover:bg-[#e5680e] text-white text-xs sm:text-sm font-bold shadow-2xs transition cursor-pointer"
              >
                <Save className="w-4 h-4" />
                <span>Simpan Perubahan</span>
              </button>
            </div>
          </form>

          {/* Keamanan & Aktivitas Terbaru */}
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
                  <label
                    htmlFor="current-password"
                    className="block text-xs font-bold text-[#04132B] mb-1"
                  >
                    Kata Sandi Saat Ini
                  </label>
                  <input
                    id="current-password"
                    type="password"
                    value={passwordForm.currentPassword}
                    onChange={(e) =>
                      setPasswordForm((prev) => ({
                        ...prev,
                        currentPassword: e.target.value,
                      }))
                    }
                    className="w-full px-3 py-2 rounded-xl border border-slate-300 bg-white text-xs sm:text-sm focus:outline-none focus:border-[#FF7A1A]"
                  />
                </div>
                <div>
                  <label
                    htmlFor="new-password"
                    className="block text-xs font-bold text-[#04132B] mb-1"
                  >
                    Kata Sandi Baru
                  </label>
                  <input
                    id="new-password"
                    type="password"
                    value={passwordForm.newPassword}
                    onChange={(e) =>
                      setPasswordForm((prev) => ({
                        ...prev,
                        newPassword: e.target.value,
                      }))
                    }
                    className="w-full px-3 py-2 rounded-xl border border-slate-300 bg-white text-xs sm:text-sm focus:outline-none focus:border-[#FF7A1A]"
                  />
                </div>
                <div className="flex flex-col justify-between gap-2">
                  <div>
                    <label
                      htmlFor="confirm-password"
                      className="block text-xs font-bold text-[#04132B] mb-1"
                    >
                      Konfirmasi Sandi Baru
                    </label>
                    <input
                      id="confirm-password"
                      type="password"
                      value={passwordForm.confirmPassword}
                      onChange={(e) =>
                        setPasswordForm((prev) => ({
                          ...prev,
                          confirmPassword: e.target.value,
                        }))
                      }
                      className="w-full px-3 py-2 rounded-xl border border-slate-300 bg-white text-xs sm:text-sm focus:outline-none focus:border-[#FF7A1A]"
                    />
                  </div>
                  <button
                    type="submit"
                    className="self-end px-4 py-1.5 rounded-xl bg-[#FF7A1A] hover:bg-[#e5680e] text-white text-xs font-bold transition cursor-pointer"
                  >
                    Perbarui Sandi
                  </button>
                </div>
              </form>
            )}

            <div className="space-y-2.5">
              {RECENT_ACTIVITIES.map((item) => {
                const IconComp = item.icon || Activity;
                return (
                  <div
                    key={item.id}
                    className="px-3.5 py-2.5 rounded-xl bg-slate-50/80 border border-slate-200/60 flex flex-col sm:flex-row sm:items-center justify-between gap-1.5 text-xs"
                  >
                    <div className="flex items-center gap-2.5 text-[#04132B] font-medium">
                      <IconComp className="w-4 h-4 text-[#FF7A1A] shrink-0" />
                      <span>{item.title}</span>
                    </div>
                    <span className="text-slate-500 pl-6 sm:pl-0 shrink-0">
                      {item.meta}
                    </span>
                  </div>
                );
              })}
            </div>
          </section>
        </div>
      </div>
    </div>
  );
}
