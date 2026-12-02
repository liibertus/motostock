import { useMemo, useRef } from "react";
import {
  Palette,
  Globe,
  Image as ImageIcon,
  RotateCcw,
  Save,
  Upload,
} from "lucide-react";
import { toast } from "sonner";
import defaultMotoLogo from "../assets/logo-motostock.jpg";
import { ACCENT_COLOR_MAP } from "../context/settingsConstants";
import { useSettings } from "../context/useSettings";

const ACCENT_OPTIONS = Object.entries(ACCENT_COLOR_MAP).map(
  ([label, config]) => ({
    label,
    swatch: config.primary,
  }),
);

function getSystemLanguageLabel() {
  const lang = navigator.language || navigator.userLanguage || "id-ID";
  const lower = lang.toLowerCase();
  if (lower.startsWith("id")) return `Indonesia (${lang})`;
  if (lower.startsWith("en")) return `English (${lang})`;
  return lang;
}

function ToggleSwitch({ checked, onChange, label }) {
  return (
    <button
      type="button"
      role="switch"
      aria-checked={checked}
      aria-label={label}
      onClick={() => onChange(!checked)}
      className={`relative inline-flex h-6 w-11 shrink-0 items-center rounded-full transition-colors duration-200 cursor-pointer ${
        checked ? "bg-[#FF7A1A]" : "bg-slate-300"
      }`}
    >
      <span
        className={`inline-block h-4 w-4 transform rounded-full bg-white shadow-xs transition-transform duration-200 ${
          checked ? "translate-x-6" : "translate-x-1"
        }`}
      />
    </button>
  );
}

export default function Pengaturan() {
  const {
    settings,
    activeAccent,
    hasUnsavedChanges,
    updateSetting,
    saveSettings,
    resetSettings,
  } = useSettings();
  const fileInputRef = useRef(null);
  const systemLanguageLabel = useMemo(() => getSystemLanguageLabel(), []);

  const handleLogoChange = (e) => {
    const file = e.target.files?.[0];
    if (!file) return;

    if (!file.type.startsWith("image/")) {
      toast.error("Pilih file gambar (JPG, PNG, atau WEBP).");
      return;
    }

    if (file.size > 2 * 1024 * 1024) {
      toast.error("Ukuran logo maksimal 2 MB.");
      return;
    }

    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === "string") {
        updateSetting("logoUrl", reader.result);
        toast.success("Logo diperbarui. Klik Simpan Pengaturan.");
      }
    };
    reader.readAsDataURL(file);
  };

  const handleSave = async (e) => {
    e.preventDefault();
    const ok = await saveSettings(settings);
    if (ok) {
      toast.success("Pengaturan berhasil disimpan ke database.");
    } else {
      toast.error("Gagal menyimpan pengaturan.");
    }
  };

  const handleReset = async () => {
    await resetSettings();
    toast.success("Pengaturan dikembalikan ke bawaan.");
  };

  return (
    <form onSubmit={handleSave} className="space-y-4 pb-2">
      {/* 1. Tampilan & Tema */}
      <section className="bg-white rounded-2xl p-5 sm:p-6 shadow-sm border border-slate-200/80 space-y-4">
        <div className="flex items-center gap-2.5 border-b border-slate-100 pb-3">
          <span className="w-8 h-8 rounded-xl bg-[#04132B] text-[#FF7A1A] flex items-center justify-center shrink-0">
            <Palette className="w-4 h-4" />
          </span>
          <div>
            <h2 className="text-base font-extrabold text-[#04132B]">
              Tampilan & Tema
            </h2>
            <p className="text-xs text-slate-500">
              Atur tema warna dan tampilan ringkasan Dashboard
            </p>
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div className="p-3.5 rounded-xl bg-slate-50/80 border border-slate-200/70 flex items-center justify-between gap-3">
            <span className="text-xs sm:text-sm font-bold text-[#04132B]">
              Mode Tampilan
            </span>
            <div className="inline-flex rounded-xl bg-slate-200/80 p-1">
              {[
                { id: "terang", label: "Terang" },
                { id: "gelap", label: "Gelap" },
              ].map((mode) => (
                <button
                  key={mode.id}
                  type="button"
                  onClick={() => updateSetting("themeMode", mode.id)}
                  className={`px-3 py-1 rounded-lg text-xs font-bold transition cursor-pointer ${
                    settings.themeMode === mode.id
                      ? "bg-[#04132B] text-white"
                      : "text-slate-600 hover:text-[#04132B]"
                  }`}
                >
                  {mode.label}
                </button>
              ))}
            </div>
          </div>

          <div className="p-3.5 rounded-xl bg-slate-50/80 border border-slate-200/70 flex items-center justify-between gap-3">
            <div className="flex items-center gap-2">
              <span
                className="w-4 h-4 rounded-full ring-2 ring-slate-200 shrink-0"
                style={{ backgroundColor: activeAccent.primary }}
              />
              <label
                htmlFor="accent-color"
                className="text-xs sm:text-sm font-bold text-[#04132B]"
              >
                Aksen Warna
              </label>
            </div>
            <select
              id="accent-color"
              value={settings.accentColor}
              onChange={(e) => updateSetting("accentColor", e.target.value)}
              className="px-3 py-1.5 rounded-xl border border-slate-300 bg-white text-xs sm:text-sm font-semibold text-[#04132B] focus:outline-none focus:border-[#FF7A1A] cursor-pointer"
            >
              {ACCENT_OPTIONS.map((opt) => (
                <option key={opt.label} value={opt.label}>
                  {opt.label}
                </option>
              ))}
            </select>
          </div>
        </div>

        <div className="p-3.5 rounded-xl bg-slate-50/80 border border-slate-200/70 flex items-center justify-between gap-4">
          <span className="text-xs sm:text-sm font-bold text-[#04132B]">
            Tampilkan Grafik Ringkasan di Dashboard
          </span>
          <ToggleSwitch
            checked={settings.showDashboardChart}
            onChange={(val) => updateSetting("showDashboardChart", val)}
            label="Tampilkan Grafik Ringkasan di Dashboard"
          />
        </div>
      </section>

      {/* 2. Bahasa & Format */}
      <section className="bg-white rounded-2xl p-5 sm:p-6 shadow-sm border border-slate-200/80 space-y-4">
        <div className="flex items-center gap-2.5 border-b border-slate-100 pb-3">
          <span className="w-8 h-8 rounded-xl bg-[#04132B] text-[#FF7A1A] flex items-center justify-center shrink-0">
            <Globe className="w-4 h-4" />
          </span>
          <div>
            <h2 className="text-base font-extrabold text-[#04132B]">
              Bahasa & Format
            </h2>
            <p className="text-xs text-slate-500">
              Bahasa sistem mengikuti perangkat Anda serta format tanggal dan
              waktu
            </p>
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
          <div>
            <span className="block text-xs font-bold text-[#04132B] mb-1.5">
              Bahasa Sistem (Perangkat)
            </span>
            <div className="w-full px-3 py-2 rounded-xl border border-slate-200 bg-slate-50 text-xs sm:text-sm font-semibold text-[#04132B]">
              {systemLanguageLabel}
            </div>
          </div>

          <div>
            <label
              htmlFor="date-format"
              className="block text-xs font-bold text-[#04132B] mb-1.5"
            >
              Format Tanggal
            </label>
            <select
              id="date-format"
              value={settings.dateFormat}
              onChange={(e) => updateSetting("dateFormat", e.target.value)}
              className="w-full px-3 py-2 rounded-xl border border-slate-300 bg-white text-xs sm:text-sm font-semibold text-[#04132B] focus:outline-none focus:border-[#FF7A1A] cursor-pointer"
            >
              <option value="DD/MM/YYYY">DD/MM/YYYY</option>
              <option value="YYYY-MM-DD">YYYY-MM-DD</option>
            </select>
          </div>

          <div>
            <label
              htmlFor="time-format"
              className="block text-xs font-bold text-[#04132B] mb-1.5"
            >
              Format Waktu
            </label>
            <select
              id="time-format"
              value={settings.timeFormat}
              onChange={(e) => updateSetting("timeFormat", e.target.value)}
              className="w-full px-3 py-2 rounded-xl border border-slate-300 bg-white text-xs sm:text-sm font-semibold text-[#04132B] focus:outline-none focus:border-[#FF7A1A] cursor-pointer"
            >
              <option value="24 Jam">24 Jam</option>
              <option value="12 Jam (AM/PM)">12 Jam (AM/PM)</option>
            </select>
          </div>
        </div>
      </section>

      {/* 3. Logo & Simpan */}
      <section className="bg-white rounded-2xl p-5 sm:p-6 shadow-sm border border-slate-200/80 space-y-4">
        <div className="flex items-center justify-between gap-2.5 border-b border-slate-100 pb-3">
          <div className="flex items-center gap-2.5">
            <span className="w-8 h-8 rounded-xl bg-[#04132B] text-[#FF7A1A] flex items-center justify-center shrink-0">
              <ImageIcon className="w-4 h-4" />
            </span>
            <div>
              <h2 className="text-base font-extrabold text-[#04132B]">
                Identitas & Penyimpanan
              </h2>
              <p className="text-xs text-slate-500">
                Ganti logo aplikasi di seluruh halaman dan simpan ke database
              </p>
            </div>
          </div>

          {hasUnsavedChanges && (
            <span className="px-2.5 py-0.5 rounded-full text-[11px] font-bold bg-amber-50 text-amber-800 ring-1 ring-amber-200">
              Belum disimpan
            </span>
          )}
        </div>

        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="flex items-center gap-3.5">
            <img
              src={settings.logoUrl || defaultMotoLogo}
              alt="Logo MotoStock"
              className="w-12 h-12 rounded-full object-cover bg-[#04132B] ring-2 ring-slate-200 shrink-0"
            />
            <div>
              <p className="text-sm font-extrabold text-[#04132B]">MotoStock</p>
              <p className="text-[11px] text-slate-500">
                JPG, PNG, atau WEBP • Maks. 2 MB
              </p>
              <input
                ref={fileInputRef}
                type="file"
                accept="image/*"
                onChange={handleLogoChange}
                className="hidden"
              />
              <button
                type="button"
                onClick={() => fileInputRef.current?.click()}
                className="mt-1.5 inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-slate-300 hover:bg-slate-50 text-xs font-bold text-[#04132B] transition cursor-pointer"
              >
                <Upload className="w-3.5 h-3.5" />
                <span>Ubah Logo</span>
              </button>
            </div>
          </div>

          <div className="flex items-center gap-2.5 self-end sm:self-center">
            <button
              type="submit"
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-[#04132B] hover:bg-[#0b234d] text-white text-xs sm:text-sm font-bold transition cursor-pointer"
            >
              <Save className="w-4 h-4" />
              <span>Simpan Pengaturan</span>
            </button>

            <button
              type="button"
              onClick={handleReset}
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl border border-slate-300 bg-white hover:bg-slate-50 text-slate-700 text-xs sm:text-sm font-bold transition cursor-pointer"
            >
              <RotateCcw className="w-4 h-4" />
              <span>Reset ke Default</span>
            </button>
          </div>
        </div>
      </section>
    </form>
  );
}