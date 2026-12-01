import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { User, Mail, Lock, Eye, EyeOff, ArrowRight } from "lucide-react";
import { toast } from "sonner";
import logoMotoStock from "../assets/logo-motostock.jpg";

export default function Register() {
  const navigate = useNavigate();
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [formData, setFormData] = useState({
    namaLengkap: "",
    email: "",
    password: "",
    confirmPassword: "",
    remember: false,
  });

  const handleSubmit = (e) => {
    e.preventDefault();
    if (
      !formData.namaLengkap.trim() ||
      !formData.email.trim() ||
      !formData.password ||
      !formData.confirmPassword
    ) {
      toast.error("Semua kolom pendaftaran wajib diisi!");
      return;
    }

    if (formData.password.length < 6) {
      toast.error("Password minimal 6 karakter!");
      return;
    }

    if (formData.password !== formData.confirmPassword) {
      toast.error("Konfirmasi password tidak cocok!");
      return;
    }

    setIsSubmitting(true);
    setTimeout(() => {
      setIsSubmitting(false);
      toast.success("Registrasi berhasil! Silakan login ke akunmu.");
      navigate("/login");
    }, 300);
  };

  return (
    <div className="min-h-screen lg:h-screen lg:overflow-hidden w-full grid grid-cols-1 lg:grid-cols-2 bg-white">
      {/* Sisi Kiri: Form Register */}
      <div className="flex flex-col justify-center px-6 sm:px-10 lg:px-14 xl:px-20 py-6 bg-white">
        <div className="w-full max-w-lg mx-auto">
          <p className="text-xs font-semibold uppercase tracking-[0.2em] text-[#FF7A1A] mb-1">
            MotoStock Inventory System
          </p>
          <h1 className="text-3xl sm:text-4xl font-bold tracking-tight text-[#04132B] mb-1">
            Register Here!
          </h1>
          <p className="text-sm text-slate-500 mb-5">
            Buat akun baru untuk mulai mengelola stok dan transaksi suku cadang.
          </p>

          <form onSubmit={handleSubmit} className="space-y-3">
            {/* Nama Lengkap */}
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-full bg-slate-100 flex items-center justify-center text-[#04132B] shrink-0">
                <User className="w-4 h-4" />
              </div>
              <input
                type="text"
                autoComplete="name"
                placeholder="Nama Lengkap"
                value={formData.namaLengkap}
                onChange={(e) =>
                  setFormData({ ...formData, namaLengkap: e.target.value })
                }
                className="w-full px-5 py-2.5 rounded-full bg-slate-50/80 border border-slate-200 text-sm text-slate-800 placeholder-slate-400 focus:bg-white focus:outline-none focus:border-[#FF7A1A] focus:ring-4 focus:ring-[#FF7A1A]/10 transition"
              />
            </div>

            {/* Email */}
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-full bg-slate-100 flex items-center justify-center text-[#04132B] shrink-0">
                <Mail className="w-4 h-4" />
              </div>
              <input
                type="email"
                autoComplete="email"
                placeholder="Email"
                value={formData.email}
                onChange={(e) =>
                  setFormData({ ...formData, email: e.target.value })
                }
                className="w-full px-5 py-2.5 rounded-full bg-slate-50/80 border border-slate-200 text-sm text-slate-800 placeholder-slate-400 focus:bg-white focus:outline-none focus:border-[#FF7A1A] focus:ring-4 focus:ring-[#FF7A1A]/10 transition"
              />
            </div>

            {/* Password */}
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-full bg-slate-100 flex items-center justify-center text-[#04132B] shrink-0">
                <Lock className="w-4 h-4" />
              </div>
              <div className="relative w-full">
                <input
                  type={showPassword ? "text" : "password"}
                  autoComplete="new-password"
                  placeholder="Password"
                  value={formData.password}
                  onChange={(e) =>
                    setFormData({ ...formData, password: e.target.value })
                  }
                  className="w-full px-5 py-2.5 pr-12 rounded-full bg-slate-50/80 border border-slate-200 text-sm text-slate-800 placeholder-slate-400 focus:bg-white focus:outline-none focus:border-[#FF7A1A] focus:ring-4 focus:ring-[#FF7A1A]/10 transition"
                />
                <button
                  type="button"
                  onClick={() => setShowPassword(!showPassword)}
                  aria-label={
                    showPassword ? "Sembunyikan password" : "Lihat password"
                  }
                  className="absolute right-4 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-700 transition cursor-pointer"
                >
                  {showPassword ? (
                    <Eye className="w-4 h-4" />
                  ) : (
                    <EyeOff className="w-4 h-4" />
                  )}
                </button>
              </div>
            </div>

            {/* Confirm Password */}
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-full bg-slate-100 flex items-center justify-center text-[#04132B] shrink-0">
                <Lock className="w-4 h-4" />
              </div>
              <div className="relative w-full">
                <input
                  type={showConfirmPassword ? "text" : "password"}
                  autoComplete="new-password"
                  placeholder="Confirm Password"
                  value={formData.confirmPassword}
                  onChange={(e) =>
                    setFormData({
                      ...formData,
                      confirmPassword: e.target.value,
                    })
                  }
                  className="w-full px-5 py-2.5 pr-12 rounded-full bg-slate-50/80 border border-slate-200 text-sm text-slate-800 placeholder-slate-400 focus:bg-white focus:outline-none focus:border-[#FF7A1A] focus:ring-4 focus:ring-[#FF7A1A]/10 transition"
                />
                <button
                  type="button"
                  onClick={() => setShowConfirmPassword(!showConfirmPassword)}
                  aria-label={
                    showConfirmPassword
                      ? "Sembunyikan konfirmasi password"
                      : "Lihat konfirmasi password"
                  }
                  className="absolute right-4 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-700 transition cursor-pointer"
                >
                  {showConfirmPassword ? (
                    <Eye className="w-4 h-4" />
                  ) : (
                    <EyeOff className="w-4 h-4" />
                  )}
                </button>
              </div>
            </div>

            {/* Remember Password */}
            <div className="pl-[52px] flex items-center pt-0.5">
              <label className="inline-flex items-center gap-2 text-xs text-slate-600 cursor-pointer select-none">
                <input
                  type="checkbox"
                  checked={formData.remember}
                  onChange={(e) =>
                    setFormData({ ...formData, remember: e.target.checked })
                  }
                  className="w-4 h-4 rounded border-slate-300 text-[#FF7A1A] focus:ring-[#FF7A1A] cursor-pointer"
                />
                Remember Password
              </label>
            </div>

            {/* Tombol Submit */}
            <div className="flex justify-end pt-1.5">
              <button
                type="submit"
                disabled={isSubmitting}
                className="inline-flex items-center gap-2.5 bg-[#FF7A1A] hover:bg-[#e5680e] disabled:opacity-60 active:scale-[0.99] text-white font-semibold text-sm px-8 py-2.5 rounded-full shadow-md shadow-[#FF7A1A]/25 hover:shadow-lg transition cursor-pointer"
              >
                {isSubmitting ? "MEMPROSES..." : "REGISTER"}
                <ArrowRight className="w-4 h-4" />
              </button>
            </div>
          </form>

          {/* Navigasi ke Login */}
          <div className="mt-5 pt-4 border-t border-slate-100 text-center text-sm text-slate-500">
            Sudah punya akun?{" "}
            <Link
              to="/login"
              className="font-semibold text-[#FF7A1A] hover:underline"
            >
              Login di sini
            </Link>
          </div>
        </div>
      </div>

      {/* Sisi Kanan: Panel Branding Dark Navy Penuh & Elegan */}
      <div className="relative hidden lg:flex flex-col items-center justify-center bg-[#04132B] px-10 py-8 overflow-hidden">
        <div className="absolute -top-24 -right-24 w-80 h-80 rounded-full bg-[#FF7A1A]/10 blur-3xl pointer-events-none" />
        <div className="absolute -bottom-24 -left-24 w-80 h-80 rounded-full bg-sky-400/10 blur-3xl pointer-events-none" />

        <div className="relative z-10 flex flex-col items-center text-center max-w-md">
          <img
            src={logoMotoStock}
            alt="MotoStock Logo"
            className="w-60 xl:w-72 aspect-square object-cover rounded-3xl shadow-2xl ring-1 ring-white/10 mb-5"
          />
          <h2 className="text-2xl font-bold tracking-tight text-white">
            Manajemen Stok Lebih Terukur
          </h2>
          <p className="mt-1.5 text-sm leading-relaxed text-slate-300">
            Pantau ketersediaan suku cadang motor, riwayat keluar-masuk barang,
            dan rekomendasi restock dalam satu dasbor terpusat.
          </p>
        </div>
      </div>
    </div>
  );
}
