import { useRef, useState } from "react";
import { Wrench } from "lucide-react";
import { toast } from "sonner";
import defaultLogoMotoStock from "../assets/logo-motostock.jpg";

const STORAGE_KEY = "motostock_pengaturan_v1";

const defaultSettings = {
  darkMode: false,
  lightMode: true,
  aksenWarna: "Oranye MotoStock",
  posisiSidebar: "Kiri",
  kepadatanTabel: "Standar",
  tampilkanGrafikDashboard: false,
  bahasaSistem: "Indonesia",
  formatTanggal: "DD/MM/YYYY",
  formatWaktu: "24 Jam",
  namaBrand: "MotoStock",
  logoPreview: "",
  halamanDefault: "/dashboard",
};

function ToggleSwitch({ checked, onChange, ariaLabel }) {
  return (
    <button
      type="button"
      role="switch"
      aria-checked={checked}
      aria-label={ariaLabel}
      onClick={() => onChange(!checked)}
      className={`relative inline-flex h-5 w-10 shrink-0 items-center rounded-full transition cursor-pointer ${
        checked ? "bg-[#2563EB]" : "bg-[#CBD5E1]"
      }`}
    >
      <span
        className={`inline-block h-4 w-4 transform rounded-full bg-white shadow-2xs transition ${
          checked ? "translate-x-5" : "translate-x-0.5"
        }`}
      />
    </button>
  );
}

export default function Pengaturan() {
  const fileInputRef = useRef(null);

  const [settings, setSettings] = useState(() => {
    try {
      const saved = localStorage.getItem(STORAGE_KEY);
      if (saved) {
        return { ...defaultSettings, ...JSON.parse(saved) };
      }
    } catch {
      // Abaikan error akses localStorage dan gunakan nilai default
    }
    return defaultSettings;
  });

  const handleToggleDarkMode = (nextDark) => {
    setSettings((prev) => ({
      ...prev,
      darkMode: nextDark,
      lightMode: !nextDark,
    }));
  };

  const handleToggleLightMode = (nextLight) => {
    setSettings((prev) => ({
      ...prev,
      lightMode: nextLight,
      darkMode: !nextLight,
    }));
  };

  const handleFileChange = (e) => {
    const file = e.target.files?.[0];
    if (!file) return;

    if (!file.type.startsWith("image/")) {
      toast.error("Pilih file gambar (PNG, JPG, atau WEBP) untuk logo.");
      return;
    }

    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === "string") {
        setSettings((prev) => ({
          ...prev,
          logoPreview: reader.result,
        }));
        toast.success("Logo pratinjau berhasil diperbarui.");
      }
    };
    reader.readAsDataURL(file);
  };

  const handleSimpanPengaturan = (e) => {
    e.preventDefault();
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(settings));
      toast.success("Pengaturan MotoStock berhasil disimpan.");
    } catch {
      toast.error("Gagal menyimpan pengaturan ke penyimpanan lokal.");
    }
  };

  const handleResetDefault = () => {
    setSettings(defaultSettings);
    try {
      localStorage.removeItem(STORAGE_KEY);
    } catch {
      // Abaikan error hapus storage
    }
    toast.info("Pengaturan dikembalikan ke nilai default.");
  };

  const activeLogoSrc = settings.logoPreview || defaultLogoMotoStock;

  return (
    <form onSubmit={handleSimpanPengaturan} className="space-y-4">
      {/* Kartu Utama: Preferensi Antarmuka & Tema */}
      <div className="bg-white rounded-2xl p-5 sm:p-6 shadow-sm border border-slate-200/80 space-y-5">
        <h2 className="text-base sm:text-lg font-bold text-[#04132B]">
          Preferensi Antarmuka & Tema
        </h2>

        <div className="grid grid-cols-1 xl:grid-cols-12 gap-6">
          {/* Kolom Kiri: Tema & Warna */}
          <div className="xl:col-span-5 space-y-3.5">
            <h3 className="text-xs sm:text-sm font-bold text-[#04132B]">
              Tema & Warna
            </h3>

            <div className="flex items-center justify-between gap-4 py-1">
              <span className="text-xs sm:text-sm font-medium text-[#04132B]">
                Mode Gelap (Dark Mode)
              </span>
              <ToggleSwitch
                checked={settings.darkMode}
                onChange={handleToggleDarkMode}
                ariaLabel="Mode Gelap (Dark Mode)"
              />
            </div>

            <div className="flex items-center justify-between gap-4 py-1">
              <span className="text-xs sm:text-sm font-medium text-[#04132B]">
                Mode Terang (Light Mode)
              </span>
              <ToggleSwitch
                checked={settings.lightMode}
                onChange={handleToggleLightMode}
                ariaLabel="Mode Terang (Light Mode)"
              />
            </div>

            <div className="pt-1 flex items-start justify-between gap-3">
              <label
                htmlFor="aksen-warna"
                className="text-xs sm:text-sm font-medium text-[#04132B] pt-1.5 shrink-0"
              >
                Aksen Warna Utama
              </label>

              <div className="w-44 sm:w-48">
                <select
                  id="aksen-warna"
                  value={settings.aksenWarna}
                  onChange={(e) =>
                    setSettings((prev) => ({
                      ...prev,
                      aksenWarna: e.target.value,
                    }))
                  }
                  className="w-full px-3 py-1.5 rounded-md border border-slate-300 bg-white text-xs font-semibold text-[#04132B] focus:outline-none focus:border-[#FF7A1A] cursor-pointer"
                >
                  <option value="Oranye MotoStock">Oranye MotoStock</option>
                  <option value="Biru MotoStock">Biru MotoStock</option>
                  <option value="Hijau MotoStock">Hijau MotoStock</option>
                </select>

                <div className="mt-1.5 rounded-md border border-slate-200 overflow-hidden text-xs font-semibold">
                  <button
                    type="button"
                    onClick={() =>
                      setSettings((prev) => ({
                        ...prev,
                        aksenWarna: "Biru MotoStock",
                      }))
                    }
                    className={`w-full text-left px-3 py-1.5 transition cursor-pointer ${
                      settings.aksenWarna === "Biru MotoStock"
                        ? "bg-[#3B82F6] text-white"
                        : "bg-[#60A5FA]/85 text-white hover:bg-[#3B82F6]"
                    }`}
                  >
                    Biru MotoStock
                  </button>
                  <button
                    type="button"
                    onClick={() =>
                      setSettings((prev) => ({
                        ...prev,
                        aksenWarna: "Hijau MotoStock",
                      }))
                    }
                    className={`w-full text-left px-3 py-1.5 transition cursor-pointer ${
                      settings.aksenWarna === "Hijau MotoStock"
                        ? "bg-[#16A34A] text-white"
                        : "bg-[#22C55E]/85 text-white hover:bg-[#16A34A]"
                    }`}
                  >
                    Hijau MotoStock
                  </button>
                </div>
              </div>
            </div>
          </div>

          {/* Kolom Kanan: Tata Letak & Navigasi, Bahasa & Lokal, Logo & Branding */}
          <div className="xl:col-span-7 space-y-5">
            {/* Tata Letak & Navigasi */}
            <div className="space-y-3">
              <h3 className="text-xs sm:text-sm font-bold text-[#04132B]">
                Tata Letak & Navigasi
              </h3>

              <div className="flex flex-wrap items-center justify-between gap-2">
                <label
                  htmlFor="posisi-sidebar"
                  className="text-xs sm:text-sm font-medium text-[#04132B]"
                >
                  Posisi Sidebar
                </label>

                <div className="flex items-center gap-2">
                  <select
                    id="posisi-sidebar"
                    value={settings.posisiSidebar}
                    onChange={(e) =>
                      setSettings((prev) => ({
                        ...prev,
                        posisiSidebar: e.target.value,
                      }))
                    }
                    className="w-28 px-3 py-1 rounded-md border border-slate-300 bg-white text-xs font-semibold text-[#04132B] focus:outline-none focus:border-[#FF7A1A] cursor-pointer"
                  >
                    <option value="Kiri">Kiri</option>
                    <option value="Kanan">Kanan</option>
                  </select>

                  <button
                    type="button"
                    onClick={() =>
                      setSettings((prev) => ({
                        ...prev,
                        posisiSidebar: "Atas",
                      }))
                    }
                    className={`px-3.5 py-1 rounded-md text-xs font-semibold border transition cursor-pointer ${
                      settings.posisiSidebar === "Atas"
                        ? "bg-[#CBD5E1] text-[#04132B] border-slate-400"
                        : "bg-slate-100/80 text-slate-600 border-slate-200 hover:bg-slate-200/70"
                    }`}
                  >
                    Atas
                  </button>
                </div>
              </div>

              <div className="flex flex-wrap items-center justify-between gap-2">
                <label
                  htmlFor="kepadatan-tabel"
                  className="text-xs sm:text-sm font-medium text-[#04132B]"
                >
                  Kepadatan Data Tabel
                </label>

                <div className="flex items-center gap-2">
                  <select
                    id="kepadatan-tabel"
                    value={settings.kepadatanTabel}
                    onChange={(e) =>
                      setSettings((prev) => ({
                        ...prev,
                        kepadatanTabel: e.target.value,
                      }))
                    }
                    className="w-28 px-3 py-1 rounded-md border border-slate-300 bg-white text-xs font-semibold text-[#04132B] focus:outline-none focus:border-[#FF7A1A] cursor-pointer"
                  >
                    <option value="Renggang">Renggang</option>
                    <option value="Standar">Standar</option>
                    <option value="Padat">Padat</option>
                  </select>

                  <button
                    type="button"
                    onClick={() =>
                      setSettings((prev) => ({
                        ...prev,
                        kepadatanTabel: "Standar",
                      }))
                    }
                    className={`px-3.5 py-1 rounded-md text-xs font-semibold border transition cursor-pointer ${
                      settings.kepadatanTabel === "Standar"
                        ? "bg-[#CBD5E1] text-[#04132B] border-slate-400"
                        : "bg-slate-100/80 text-slate-600 border-slate-200 hover:bg-slate-200/70"
                    }`}
                  >
                    Standar
                  </button>

                  <button
                    type="button"
                    onClick={() =>
                      setSettings((prev) => ({
                        ...prev,
                        kepadatanTabel: "Padat",
                      }))
                    }
                    className={`px-3.5 py-1 rounded-md text-xs font-semibold border transition cursor-pointer ${
                      settings.kepadatanTabel === "Padat"
                        ? "bg-[#CBD5E1] text-[#04132B] border-slate-400"
                        : "bg-slate-100/80 text-slate-600 border-slate-200 hover:bg-slate-200/70"
                    }`}
                  >
                    Padat
                  </button>
                </div>
              </div>

              <div className="flex items-center justify-between gap-4 pt-0.5">
                <span className="text-xs sm:text-sm font-medium text-[#04132B]">
                  Tampilkan Ringkasan Grafik Dashboard
                </span>
                <ToggleSwitch
                  checked={settings.tampilkanGrafikDashboard}
                  onChange={(val) =>
                    setSettings((prev) => ({
                      ...prev,
                      tampilkanGrafikDashboard: val,
                    }))
                  }
                  ariaLabel="Tampilkan Ringkasan Grafik Dashboard"
                />
              </div>
            </div>

            {/* Bahasa & Lokal */}
            <div className="space-y-2.5">
              <h3 className="text-xs sm:text-sm font-bold text-[#04132B]">
                Bahasa & Lokal
              </h3>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <div>
                  <label
                    htmlFor="bahasa-sistem"
                    className="block text-[11px] font-semibold text-[#04132B] mb-1"
                  >
                    Bahasa Sistem
                  </label>
                  <select
                    id="bahasa-sistem"
                    value={settings.bahasaSistem}
                    onChange={(e) =>
                      setSettings((prev) => ({
                        ...prev,
                        bahasaSistem: e.target.value,
                      }))
                    }
                    className="w-full px-3 py-1.5 rounded-md border border-slate-300 bg-white text-xs font-semibold text-[#04132B] focus:outline-none focus:border-[#FF7A1A] cursor-pointer"
                  >
                    <option value="Indonesia">Indonesia</option>
                    <option value="English">English</option>
                  </select>
                </div>

                <div>
                  <label
                    htmlFor="format-tanggal"
                    className="block text-[11px] font-semibold text-[#04132B] mb-1"
                  >
                    Format Tanggal
                  </label>
                  <select
                    id="format-tanggal"
                    value={settings.formatTanggal}
                    onChange={(e) =>
                      setSettings((prev) => ({
                        ...prev,
                        formatTanggal: e.target.value,
                      }))
                    }
                    className="w-full px-3 py-1.5 rounded-md border border-slate-300 bg-white text-xs font-semibold text-[#04132B] focus:outline-none focus:border-[#FF7A1A] cursor-pointer"
                  >
                    <option value="DD/MM/YYYY">DD/MM/YYYY</option>
                    <option value="YYYY-MM-DD">YYYY-MM-DD</option>
                  </select>
                </div>

                <div>
                  <label
                    htmlFor="format-waktu"
                    className="block text-[11px] font-semibold text-[#04132B] mb-1"
                  >
                    Format Waktu
                  </label>
                  <select
                    id="format-waktu"
                    value={settings.formatWaktu}
                    onChange={(e) =>
                      setSettings((prev) => ({
                        ...prev,
                        formatWaktu: e.target.value,
                      }))
                    }
                    className="w-full px-3 py-1.5 rounded-md border border-slate-300 bg-white text-xs font-semibold text-[#04132B] focus:outline-none focus:border-[#FF7A1A] cursor-pointer"
                  >
                    <option value="24 Jam">24 Jam</option>
                    <option value="12 Jam (AM/PM)">12 Jam (AM/PM)</option>
                  </select>
                </div>
              </div>
            </div>

            {/* Logo & Branding */}
            <div className="space-y-2">
              <h3 className="text-xs sm:text-sm font-bold text-[#04132B]">
                Logo & Branding
              </h3>

              <div className="flex items-center justify-between gap-4 rounded-xl border border-slate-200 bg-[#F8FAFC] px-4 py-2.5">
                <div className="flex items-center gap-3 min-w-0">
                  <div className="w-10 h-10 rounded-full bg-[#04132B] text-[#FF7A1A] flex items-center justify-center overflow-hidden shrink-0 ring-1 ring-slate-200">
                    {activeLogoSrc ? (
                      <img
                        src={activeLogoSrc}
                        alt="Logo MotoStock"
                        className="w-full h-full object-cover"
                      />
                    ) : (
                      <Wrench className="w-4 h-4" />
                    )}
                  </div>
                  <span className="text-sm font-bold text-[#04132B] truncate">
                    {settings.namaBrand}
                  </span>
                </div>

                <input
                  ref={fileInputRef}
                  type="file"
                  accept="image/*"
                  onChange={handleFileChange}
                  className="hidden"
                />

                <button
                  type="button"
                  onClick={() => fileInputRef.current?.click()}
                  className="px-4 py-1.5 rounded-md bg-[#04132B] hover:bg-[#0b234d] text-white text-xs font-semibold shrink-0 transition cursor-pointer"
                >
                  Ubah Logo
                </button>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Kartu Bawah: Konfigurasi Halaman Default + Tombol Aksi */}
      <div className="bg-white rounded-2xl p-5 sm:p-6 shadow-sm border border-slate-200/80 space-y-5">
        <div className="max-w-lg space-y-2">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <h2 className="text-base font-bold text-[#04132B]">
                Konfigurasi Halaman Default
              </h2>
              <p className="text-xs text-slate-600 mt-0.5">
                Set initial landing page (Dashboard/Forecasting) after logging
                in.
              </p>
            </div>

            <select
              aria-label="Halaman Default Setelah Login"
              value={settings.halamanDefault}
              onChange={(e) =>
                setSettings((prev) => ({
                  ...prev,
                  halamanDefault: e.target.value,
                }))
              }
              className="px-3 py-1.5 rounded-md border border-slate-300 bg-white text-xs font-semibold text-[#04132B] focus:outline-none focus:border-[#FF7A1A] cursor-pointer"
            >
              <option value="/dashboard">Dashboard</option>
              <option value="/forecasting">Forecasting</option>
              <option value="/data-barang">Data Barang</option>
            </select>
          </div>
        </div>

        <div className="pt-2 flex flex-wrap items-center justify-end gap-3">
          <button
            type="submit"
            className="px-5 py-2 rounded-md bg-[#04132B] hover:bg-[#0b234d] text-white text-xs sm:text-sm font-semibold shadow-2xs transition cursor-pointer"
          >
            Simpan Pengaturan
          </button>

          <button
            type="button"
            onClick={handleResetDefault}
            className="px-5 py-2 rounded-md bg-white hover:bg-slate-50 text-[#04132B] border border-slate-300 text-xs sm:text-sm font-semibold transition cursor-pointer"
          >
            Reset ke Default
          </button>
        </div>
      </div>
    </form>
  );
}
