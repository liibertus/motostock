import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { User, Lock, Eye, EyeOff, ArrowRight } from "lucide-react";
import { toast } from "sonner";
import logoMotoStock from "../assets/logo-motostock.jpg";
import usePageTitle from "../utils/usePageTitle";
import { useAuth } from "../context/AuthContext";
import { useSettings } from "../context/useSettings";

const REMEMBER_KEY = "motostock_remember_credentials";

export default function Login() {
  usePageTitle("Login");
  const navigate = useNavigate();
  const { login } = useAuth();
  const { settings } = useSettings();
  const [showPassword, setShowPassword] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);

  const [formData, setFormData] = useState(() => {
    try {
      const saved = localStorage.getItem(REMEMBER_KEY);
      if (saved) {
        const parsed = JSON.parse(saved);
        return {
          username: parsed.username || "",
          password: parsed.password ? atob(parsed.password) : "",
          remember: true,
        };
      }
    } catch {
      // abaikan jika data tersimpan tidak valid
    }
    return { username: "", password: "", remember: false };
  });

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!formData.username.trim() || !formData.password) {
      toast.error("Username atau email dan password wajib diisi!");
      return;
    }

    setIsSubmitting(true);
    try {
      const res = await login(formData.username.trim(), formData.password);

      if (formData.remember) {
        localStorage.setItem(
          REMEMBER_KEY,
          JSON.stringify({
            username: formData.username.trim(),
            password: btoa(formData.password),
          })
        );
      } else {
        localStorage.removeItem(REMEMBER_KEY);
      }

      toast.success(res.message || "Login berhasil! Selamat datang di MotoStock.");
      navigate("/dashboard");
    } catch (error) {
      toast.error(error.response?.data?.message || "Gagal login. Periksa kembali akunmu.");
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="min-h-screen lg:h-screen lg:overflow-hidden w-full grid grid-cols-1 lg:grid-cols-2 bg-white">
      <div className="flex flex-col justify-center px-6 sm:px-10 lg:px-14 xl:px-20 py-8 bg-white">
        <div className="w-full max-w-lg mx-auto">
          <p className="text-xs font-semibold uppercase tracking-[0.2em] text-[#FF7A1A] mb-1.5">
            MotoStock Inventory System
          </p>
          <h1 className="text-3xl sm:text-4xl font-bold tracking-tight text-[#04132B] mb-1.5">
            Login Here!
          </h1>
          <p className="text-sm text-slate-500 mb-7">
            Masuk untuk mengelola stok suku cadang, transaksi, dan prediksi kebutuhan.
          </p>

          <form onSubmit={handleSubmit} className="space-y-4">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-full bg-slate-100 flex items-center justify-center text-[#04132B] shrink-0">
                <User className="w-4 h-4" />
              </div>
              <input
                type="text"
                autoComplete="username"
                placeholder="Username atau Email"
                value={formData.username}
                onChange={(e) => setFormData({ ...formData, username: e.target.value })}
                className="w-full px-5 py-3 rounded-full bg-slate-50/80 border border-slate-200 text-sm text-slate-800 placeholder-slate-400 focus:bg-white focus:outline-none focus:border-[#FF7A1A] focus:ring-4 focus:ring-[#FF7A1A]/10 transition"
              />
            </div>

            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-full bg-slate-100 flex items-center justify-center text-[#04132B] shrink-0">
                <Lock className="w-4 h-4" />
              </div>
              <div className="relative w-full">
                <input
                  type={showPassword ? "text" : "password"}
                  autoComplete="current-password"
                  placeholder="Password"
                  value={formData.password}
                  onChange={(e) => setFormData({ ...formData, password: e.target.value })}
                  className="w-full px-5 py-3 pr-12 rounded-full bg-slate-50/80 border border-slate-200 text-sm text-slate-800 placeholder-slate-400 focus:bg-white focus:outline-none focus:border-[#FF7A1A] focus:ring-4 focus:ring-[#FF7A1A]/10 transition"
                />
                <button
                  type="button"
                  onClick={() => setShowPassword(!showPassword)}
                  aria-label={showPassword ? "Sembunyikan password" : "Lihat password"}
                  className="absolute right-4 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-700 transition cursor-pointer"
                >
                  {showPassword ? <Eye className="w-4 h-4" /> : <EyeOff className="w-4 h-4" />}
                </button>
              </div>
            </div>

            <div className="pl-[52px] flex items-center justify-between pt-0.5">
              <label className="inline-flex items-center gap-2 text-xs text-slate-600 cursor-pointer select-none">
                <input
                  type="checkbox"
                  checked={formData.remember}
                  onChange={(e) => setFormData({ ...formData, remember: e.target.checked })}
                  className="w-4 h-4 rounded border-slate-300 text-[#FF7A1A] focus:ring-[#FF7A1A] cursor-pointer"
                />
                Remember Password
              </label>
            </div>

            <div className="flex justify-end pt-2">
              <button
                type="submit"
                disabled={isSubmitting}
                className="inline-flex items-center gap-2.5 bg-[#FF7A1A] hover:bg-[#e5680e] disabled:opacity-60 active:scale-[0.99] text-white font-semibold text-sm px-8 py-3 rounded-full shadow-md shadow-[#FF7A1A]/25 hover:shadow-lg transition cursor-pointer"
              >
                {isSubmitting ? "MEMPROSES..." : "LOGIN"}
                <ArrowRight className="w-4 h-4" />
              </button>
            </div>
          </form>

          <div className="mt-7 pt-5 border-t border-slate-100 text-center text-sm text-slate-500">
            Belum punya akun?{" "}
            <Link to="/register" className="font-semibold text-[#FF7A1A] hover:underline">
              Register di sini
            </Link>
          </div>
        </div>
      </div>

      <div className="relative hidden lg:flex flex-col items-center justify-center bg-[#04132B] px-10 py-8 overflow-hidden">
        <div className="absolute -top-24 -right-24 w-80 h-80 rounded-full bg-[#FF7A1A]/10 blur-3xl pointer-events-none" />
        <div className="absolute -bottom-24 -left-24 w-80 h-80 rounded-full bg-sky-400/10 blur-3xl pointer-events-none" />

        <div className="relative z-10 flex flex-col items-center text-center max-w-md">
          <img
            src={settings.logoUrl || logoMotoStock}
            alt="MotoStock Logo"
            className="w-60 xl:w-72 aspect-square object-cover rounded-3xl shadow-2xl ring-1 ring-white/10 mb-5"
          />
          <h2 className="text-2xl font-bold tracking-tight text-white">
            Manajemen Stok Lebih Terukur
          </h2>
          <p className="mt-1.5 text-sm leading-relaxed text-slate-300">
            Pantau ketersediaan suku cadang motor, riwayat keluar-masuk barang, dan rekomendasi restock dalam satu dasbor terpusat.
          </p>
        </div>
      </div>
    </div>
  );
}