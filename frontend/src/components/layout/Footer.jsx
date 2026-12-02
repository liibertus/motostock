export default function Footer() {
  const tahunSekarang = new Date().getFullYear();

  return (
    <footer className="bg-white rounded-2xl px-5 sm:px-7 py-3 shadow-sm border border-slate-200/70 flex flex-col sm:flex-row items-center justify-between gap-2 text-xs text-slate-500">
      <span>
        {tahunSekarang} MotoStock - Sistem Manajemen Stok & Prediksi Suku Cadang
        Motor
      </span>
      <span>Admin Gudang - Kota Padang</span>
    </footer>
  );
}
