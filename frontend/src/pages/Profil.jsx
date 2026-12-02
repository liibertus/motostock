import { useState } from "react";
import { CalendarCheck, CircleDot, Wrench, X } from "lucide-react";
import { toast } from "sonner";
import defaultAvatarLogo from "../assets/logo-motostock.jpg";

const initialProfileData = {
  namaLengkap: "Rifa Febria Rahma",
  usernameUtama: "rifa_febria",
  usernameAlternatif: "rifafebrr_",
  noHp: "082312341234",
  email: "rifafebria152@gmail.com",
  cabangGudang: "Gudang Utama MotoStock",
  role: "Admin Gudang",
  statusAkun: "Aktif",
  transaksiDicatat: 142,
  returnDiproses: 18,
  sesiAktif: "Padang",
};

const aktivitasTerbaru = [
  {
    id: "act-1",
    teks: "Login sukses dari Padang (WIB) - Hari ini, 08.30 WIB",
    iconType: "dot",
  },
  {
    id: "act-2",
    teks: "Mencatat Transaksi Keluar TRX-OUT-20261201-12 - Hari ini, 09:15 WIB",
    iconType: "calendar",
  },
  {
    id: "act-3",
    teks: "Memperbarui data barang KMP-002 - Kemarin, 14:20 WIB",
    iconType: "circle",
  },
];

function ActivityBulletIcon({ type }) {
  if (type === "calendar") {
    return (
      <CalendarCheck className="w-3.5 h-3.5 text-slate-600 shrink-0 mt-0.5" />
    );
  }
  if (type === "circle") {
    return <CircleDot className="w-3.5 h-3.5 text-slate-500 shrink-0 mt-0.5" />;
  }
  return <span className="w-2 h-2 rounded-full bg-[#04132B] shrink-0 mt-1.5" />;
}

export default function Profil() {
  const [profile, setProfile] = useState(initialProfileData);
  const [formState, setFormState] = useState(initialProfileData);
  const [passwordModalOpen, setPasswordModalOpen] = useState(false);
  const [passwordForm, setPasswordForm] = useState({
    kataSandiLama: "",
    kataSandiBaru: "",
    konfirmasiSandi: "",
  });

  const handleSimpanPerubahan = (e) => {
    e.preventDefault();
    if (!formState.namaLengkap.trim() || !formState.email.trim()) {
      toast.error("Nama lengkap dan email wajib diisi.");
      return;
    }

    const updated = {
      ...formState,
      namaLengkap: formState.namaLengkap.trim(),
      usernameUtama: formState.usernameUtama.trim(),
      usernameAlternatif: formState.usernameAlternatif.trim(),
      noHp: formState.noHp.trim(),
      email: formState.email.trim(),
      cabangGudang: formState.cabangGudang.trim(),
    };

    setProfile(updated);
    setFormState(updated);
    toast.success("Informasi profil berhasil diperbarui.");
  };

  const handleSubmitPassword = (e) => {
    e.preventDefault();
    if (!passwordForm.kataSandiLama || !passwordForm.kataSandiBaru) {
      toast.error("Lengkapi kata sandi saat ini dan kata sandi baru.");
      return;
    }
    if (passwordForm.kataSandiBaru.length < 6) {
      toast.error("Kata sandi baru minimal 6 karakter.");
      return;
    }
    if (passwordForm.kataSandiBaru !== passwordForm.konfirmasiSandi) {
      toast.error("Konfirmasi kata sandi baru tidak cocok.");
      return;
    }

    setPasswordForm({
      kataSandiLama: "",
      kataSandiBaru: "",
      konfirmasiSandi: "",
    });
    setPasswordModalOpen(false);
    toast.success("Kata sandi akun berhasil diperbarui.");
  };

  const formattedDisplayPhone = profile.noHp.startsWith("08")
    ? `+62 ${profile.noHp.slice(1, 4)}-${profile.noHp.slice(4, 8)}-${profile.noHp.slice(8)}`
    : profile.noHp;

  return (
    <div className="space-y-4">
      <div className="grid grid-cols-1 xl:grid-cols-12 gap-4 items-start">
        {/* Kolom Kiri: Kartu Ringkasan Profil & Quick Stats */}
        <div className="xl:col-span-4 bg-white rounded-2xl p-6 shadow-sm border border-slate-200/80 flex flex-col items-center text-center">
          <div className="w-28 h-28 rounded-full bg-[#04132B] text-[#FF7A1A] flex items-center justify-center overflow-hidden shadow-sm ring-2 ring-slate-100">
            {defaultAvatarLogo ? (
              <img
                src={defaultAvatarLogo}
                alt={profile.namaLengkap}
                className="w-full h-full object-cover"
              />
            ) : (
              <Wrench className="w-10 h-10" />
            )}
          </div>

          <h2 className="mt-4 text-base sm:text-lg font-extrabold text-[#04132B]">
            {profile.namaLengkap}
          </h2>

          <span className="mt-2.5 inline-block px-5 py-1.5 rounded-full bg-[#FF7A1A] text-white text-xs font-bold shadow-2xs">
            {profile.role}
          </span>

          <p className="mt-3 text-xs font-bold text-[#04132B] break-all">
            {profile.email}
          </p>

          <p className="mt-1 text-xs font-extrabold text-[#04132B]">
            {formattedDisplayPhone}
          </p>

          <span className="mt-3 inline-block px-5 py-1 rounded-full bg-[#22A32A] text-white text-xs font-bold shadow-2xs">
            {profile.statusAkun}
          </span>

          <div className="w-full border-t border-slate-200 my-5" />

          <div className="w-full text-left space-y-2.5">
            <h3 className="text-xs sm:text-sm font-extrabold text-[#04132B]">
              Quick Stats
            </h3>

            <div className="flex items-center justify-between text-xs">
              <span className="font-semibold text-[#04132B]">
                Transaksi Dicatat:
              </span>
              <span className="font-extrabold text-[#04132B]">
                {profile.transaksiDicatat}
              </span>
            </div>

            <div className="flex items-center justify-between text-xs">
              <span className="font-semibold text-[#04132B]">
                Return Diproses:
              </span>
              <span className="font-extrabold text-[#04132B]">
                {profile.returnDiproses}
              </span>
            </div>

            <div className="flex items-center justify-between text-xs">
              <span className="font-semibold text-[#04132B]">Sesi Aktif:</span>
              <span className="font-extrabold text-[#04132B]">
                {profile.sesiAktif}
              </span>
            </div>
          </div>
        </div>

        {/* Kolom Kanan: Informasi Pribadi & Akun + Keamanan & Aktivitas Terbaru */}
        <div className="xl:col-span-8 space-y-4">
          {/* Form Informasi Pribadi & Akun */}
          <form
            onSubmit={handleSimpanPerubahan}
            className="bg-white rounded-2xl p-5 sm:p-6 shadow-sm border border-slate-200/80 space-y-4"
          >
            <h2 className="text-base sm:text-lg font-extrabold text-[#04132B]">
              Informasi Pribadi & Akun
            </h2>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-x-5 gap-y-3.5">
              <div>
                <label
                  htmlFor="nama-lengkap"
                  className="block text-xs font-extrabold text-[#04132B] mb-1.5"
                >
                  Nama Lengkap
                </label>
                <input
                  id="nama-lengkap"
                  type="text"
                  value={formState.namaLengkap}
                  onChange={(e) =>
                    setFormState((prev) => ({
                      ...prev,
                      namaLengkap: e.target.value,
                    }))
                  }
                  className="w-full px-3.5 py-2 rounded-md border border-slate-300 bg-white text-xs sm:text-sm font-semibold text-[#04132B] focus:outline-none focus:border-[#FF7A1A]"
                />
              </div>

              <div>
                <label
                  htmlFor="username-utama"
                  className="block text-xs font-extrabold text-[#04132B] mb-1.5"
                >
                  Username
                </label>
                <input
                  id="username-utama"
                  type="text"
                  value={formState.usernameUtama}
                  onChange={(e) =>
                    setFormState((prev) => ({
                      ...prev,
                      usernameUtama: e.target.value,
                    }))
                  }
                  className="w-full px-3.5 py-2 rounded-md border border-slate-300 bg-white text-xs sm:text-sm font-semibold text-[#04132B] focus:outline-none focus:border-[#FF7A1A]"
                />
              </div>

              <div>
                <label
                  htmlFor="username-alternatif"
                  className="block text-xs font-extrabold text-[#04132B] mb-1.5"
                >
                  Username
                </label>
                <input
                  id="username-alternatif"
                  type="text"
                  value={formState.usernameAlternatif}
                  onChange={(e) =>
                    setFormState((prev) => ({
                      ...prev,
                      usernameAlternatif: e.target.value,
                    }))
                  }
                  className="w-full px-3.5 py-2 rounded-md border border-slate-300 bg-white text-xs sm:text-sm font-semibold text-[#04132B] focus:outline-none focus:border-[#FF7A1A]"
                />
              </div>

              <div>
                <label
                  htmlFor="no-hp"
                  className="block text-xs font-extrabold text-[#04132B] mb-1.5"
                >
                  No. HP
                </label>
                <input
                  id="no-hp"
                  type="text"
                  value={formState.noHp}
                  onChange={(e) =>
                    setFormState((prev) => ({
                      ...prev,
                      noHp: e.target.value,
                    }))
                  }
                  className="w-full px-3.5 py-2 rounded-md border border-slate-300 bg-white text-xs sm:text-sm font-bold text-[#04132B] focus:outline-none focus:border-[#FF7A1A]"
                />
              </div>

              <div>
                <label
                  htmlFor="email-akun"
                  className="block text-xs font-extrabold text-[#04132B] mb-1.5"
                >
                  Email
                </label>
                <input
                  id="email-akun"
                  type="email"
                  value={formState.email}
                  onChange={(e) =>
                    setFormState((prev) => ({
                      ...prev,
                      email: e.target.value,
                    }))
                  }
                  className="w-full px-3.5 py-2 rounded-md border border-slate-300 bg-white text-xs sm:text-sm font-semibold text-[#04132B] focus:outline-none focus:border-[#FF7A1A]"
                />
              </div>

              <div>
                <label
                  htmlFor="cabang-gudang"
                  className="block text-xs font-extrabold text-[#04132B] mb-1.5"
                >
                  Cabang / Gudang
                </label>
                <input
                  id="cabang-gudang"
                  type="text"
                  value={formState.cabangGudang}
                  onChange={(e) =>
                    setFormState((prev) => ({
                      ...prev,
                      cabangGudang: e.target.value,
                    }))
                  }
                  className="w-full px-3.5 py-2 rounded-md border border-slate-300 bg-white text-xs sm:text-sm font-semibold text-[#04132B] focus:outline-none focus:border-[#FF7A1A]"
                />
              </div>
            </div>

            <div className="pt-1 flex flex-col sm:flex-row sm:items-end justify-between gap-4">
              <div>
                <label
                  htmlFor="role-hak-akses"
                  className="block text-xs font-extrabold text-[#04132B] mb-1.5"
                >
                  Role / Hak Akses
                </label>
                <select
                  id="role-hak-akses"
                  value={formState.role}
                  onChange={(e) =>
                    setFormState((prev) => ({
                      ...prev,
                      role: e.target.value,
                    }))
                  }
                  className="px-3.5 py-1.5 rounded-md border border-slate-300 bg-white text-xs font-bold text-[#04132B] focus:outline-none focus:border-[#FF7A1A] cursor-pointer"
                >
                  <option value="Admin Gudang">Admin Gudang</option>
                  <option value="Supervisor Gudang">Supervisor Gudang</option>
                  <option value="Operator Stok">Operator Stok</option>
                </select>
              </div>

              <button
                type="submit"
                className="px-5 py-2 rounded-md bg-[#FF7A1A] hover:bg-[#e5680e] text-white text-xs sm:text-sm font-bold shadow-2xs transition cursor-pointer self-start sm:self-auto"
              >
                Simpan Perubahan
              </button>
            </div>
          </form>

          {/* Kartu Keamanan & Aktivitas Terbaru */}
          <div className="bg-white rounded-2xl p-5 sm:p-6 shadow-sm border border-slate-200/80 space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <h2 className="text-base sm:text-lg font-extrabold text-[#04132B]">
                Keamanan & Aktivitas Terbaru
              </h2>

              <button
                type="button"
                onClick={() => setPasswordModalOpen(true)}
                className="px-4 py-1.5 rounded-md bg-[#04132B] hover:bg-[#0b234d] text-white text-xs font-semibold shadow-2xs transition cursor-pointer"
              >
                Ubah Kata Sandi
              </button>
            </div>

            <ul className="space-y-2.5 text-xs sm:text-sm text-[#04132B]">
              {aktivitasTerbaru.map((act) => (
                <li
                  key={act.id}
                  className="flex items-start gap-2.5 font-medium"
                >
                  <ActivityBulletIcon type={act.iconType} />
                  <span>{act.teks}</span>
                </li>
              ))}
            </ul>
          </div>
        </div>
      </div>

      {/* Modal Ubah Kata Sandi */}
      {passwordModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/40">
          <div className="bg-white rounded-2xl w-full max-w-md p-5 shadow-xl border border-slate-200">
            <div className="flex items-center justify-between pb-3 border-b border-slate-100">
              <div>
                <h3 className="text-base font-bold text-[#04132B]">
                  Ubah Kata Sandi
                </h3>
                <p className="text-xs text-slate-500">
                  Perbarui kata sandi untuk akun {profile.usernameUtama}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setPasswordModalOpen(false)}
                className="p-1.5 rounded-lg text-slate-400 hover:text-slate-700 hover:bg-slate-100 cursor-pointer"
                aria-label="Tutup Modal"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <form
              onSubmit={handleSubmitPassword}
              className="mt-4 space-y-3 text-xs sm:text-sm"
            >
              <div>
                <label className="block font-semibold text-[#04132B] mb-1">
                  Kata Sandi Saat Ini
                </label>
                <input
                  type="password"
                  value={passwordForm.kataSandiLama}
                  onChange={(e) =>
                    setPasswordForm((prev) => ({
                      ...prev,
                      kataSandiLama: e.target.value,
                    }))
                  }
                  className="w-full px-3.5 py-2 rounded-xl border border-slate-300 text-slate-800 focus:outline-none focus:border-[#FF7A1A]"
                />
              </div>

              <div>
                <label className="block font-semibold text-[#04132B] mb-1">
                  Kata Sandi Baru
                </label>
                <input
                  type="password"
                  value={passwordForm.kataSandiBaru}
                  onChange={(e) =>
                    setPasswordForm((prev) => ({
                      ...prev,
                      kataSandiBaru: e.target.value,
                    }))
                  }
                  className="w-full px-3.5 py-2 rounded-xl border border-slate-300 text-slate-800 focus:outline-none focus:border-[#FF7A1A]"
                />
              </div>

              <div>
                <label className="block font-semibold text-[#04132B] mb-1">
                  Konfirmasi Kata Sandi Baru
                </label>
                <input
                  type="password"
                  value={passwordForm.konfirmasiSandi}
                  onChange={(e) =>
                    setPasswordForm((prev) => ({
                      ...prev,
                      konfirmasiSandi: e.target.value,
                    }))
                  }
                  className="w-full px-3.5 py-2 rounded-xl border border-slate-300 text-slate-800 focus:outline-none focus:border-[#FF7A1A]"
                />
              </div>

              <div className="pt-3 flex items-center justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setPasswordModalOpen(false)}
                  className="px-4 py-2 rounded-xl border border-slate-200 text-slate-600 font-semibold text-xs hover:bg-slate-50 cursor-pointer"
                >
                  Batal
                </button>
                <button
                  type="submit"
                  className="px-4 py-2 rounded-xl bg-[#04132B] hover:bg-[#0b234d] text-white font-semibold text-xs cursor-pointer"
                >
                  Simpan Sandi
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
