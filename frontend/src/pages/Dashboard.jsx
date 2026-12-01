import {
  ResponsiveContainer,
  ComposedChart,
  Bar,
  Line,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  PieChart,
  Pie,
  Cell,
} from "recharts";

const trenData = [
  {
    minggu: "Minggu 1",
    masuk: 44,
    keluar: 36,
    stok: 42,
    forecastA: 34,
    forecastB: 41,
  },
  {
    minggu: "Minggu 2",
    masuk: 62,
    keluar: 46,
    stok: 56,
    forecastA: 64,
    forecastB: 40,
  },
  {
    minggu: "Minggu 3",
    masuk: 68,
    keluar: 49,
    stok: 58,
    forecastA: 36,
    forecastB: 63,
  },
  {
    minggu: "Minggu 4",
    masuk: 76,
    keluar: 64,
    stok: 70,
    forecastA: 72,
    forecastB: 43,
  },
];

const statusStokData = [
  { name: "Kritis", value: 2, color: "#EF4444" },
  { name: "Menipis", value: 4, color: "#FF7A1A" },
  { name: "Aman", value: 122, color: "#1E293B" },
];

const stokKritisRows = [
  {
    sku: "KMP-002",
    nama: "Kampas Rem Depan Vario",
    tipeMotor: "Vario 125/150",
    stokLayak: 5,
    stokRusak: 0,
    status: "Kritis",
  },
  {
    sku: "OLI-001",
    nama: "Oli MPX2 0.8L",
    tipeMotor: "All Matic",
    stokLayak: 8,
    stokRusak: 1,
    status: "Menipis",
  },
  {
    sku: "BSI-003",
    nama: "Busi NGK",
    tipeMotor: "Supra X 125",
    stokLayak: 12,
    stokRusak: 2,
    status: "Aman",
  },
];

const getStatusBadge = (status) => {
  switch (status) {
    case "Kritis":
      return "bg-red-500 text-white";
    case "Menipis":
      return "bg-amber-400 text-slate-900";
    default:
      return "bg-[#04132B] text-white";
  }
};

export default function Dashboard() {
  return (
    <div className="space-y-4">
      {/* Baris 1: 4 Kartu Metrik Utama */}
      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
        <div className="bg-[#04132B] text-white rounded-2xl p-5 shadow-sm flex flex-col justify-between min-h-[124px]">
          <p className="text-xs font-medium text-slate-200">
            Total Suku Cadang
          </p>
          <p className="text-3xl font-extrabold tracking-tight my-1.5">
            128 SKU
          </p>
          <p className="text-xs text-slate-300">1.420 Unit Layak Jual</p>
        </div>

        <div className="bg-[#FF7A1A] text-white rounded-2xl p-5 shadow-sm flex flex-col justify-between min-h-[124px]">
          <p className="text-xs font-medium text-white/95">
            Stok Kritis & Menipis
          </p>
          <p className="text-3xl font-extrabold tracking-tight my-1.5">
            6 Item
          </p>
          <p className="text-xs text-white/90">2 Kritis • 4 Menipis</p>
        </div>

        <div className="bg-[#DCDFE4] text-[#04132B] rounded-2xl p-5 shadow-sm flex flex-col justify-between min-h-[124px]">
          <p className="text-xs font-medium text-slate-700">
            Barang Masuk (30 Hari)
          </p>
          <p className="text-3xl font-extrabold tracking-tight my-1.5">
            340 Unit
          </p>
          <p className="text-xs text-slate-600">14 Transaksi Restock</p>
        </div>

        <div className="bg-[#E5E7EB] text-[#04132B] rounded-2xl p-5 shadow-sm flex flex-col justify-between min-h-[124px]">
          <p className="text-xs font-medium text-slate-700">
            Barang Keluar (30 Hari)
          </p>
          <p className="text-3xl font-extrabold tracking-tight my-1.5">
            285 Unit
          </p>
          <p className="text-xs text-slate-600">18 Return Tercatat</p>
        </div>
      </div>

      {/* Baris 2: Grafik Tren Arus Barang & Donut Status Stok */}
      <div className="grid grid-cols-1 xl:grid-cols-12 gap-4">
        <div className="xl:col-span-8 bg-white rounded-2xl p-5 shadow-sm border border-slate-200/70">
          <h2 className="text-sm sm:text-base font-bold text-[#04132B] mb-3">
            Tren Arus Barang & Forecasting (30 Hari Terakhir)
          </h2>

          <div className="h-56 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <ComposedChart
                data={trenData}
                margin={{ top: 10, right: 12, left: -18, bottom: 0 }}
              >
                <CartesianGrid
                  strokeDasharray="3 3"
                  vertical={false}
                  stroke="#E2E8F0"
                />
                <XAxis
                  dataKey="minggu"
                  tick={{ fill: "#0F172A", fontSize: 12, fontWeight: 600 }}
                  axisLine={false}
                  tickLine={false}
                />
                <YAxis
                  tick={{ fill: "#64748B", fontSize: 11 }}
                  axisLine={false}
                  tickLine={false}
                />
                <Tooltip
                  contentStyle={{
                    borderRadius: "12px",
                    border: "1px solid #E2E8F0",
                    fontSize: "12px",
                  }}
                />
                <Bar
                  dataKey="masuk"
                  name="Barang Masuk"
                  fill="#FF7A1A"
                  radius={[4, 4, 0, 0]}
                  barSize={16}
                />
                <Bar
                  dataKey="keluar"
                  name="Barang Keluar"
                  fill="#04132B"
                  radius={[4, 4, 0, 0]}
                  barSize={16}
                />
                <Bar
                  dataKey="stok"
                  name="Stok Akhir"
                  fill="#FACC15"
                  radius={[4, 4, 0, 0]}
                  barSize={16}
                />
                <Line
                  type="linear"
                  dataKey="forecastA"
                  name="Prediksi A"
                  stroke="#0F172A"
                  strokeWidth={2}
                  dot={{ r: 3, fill: "#0F172A" }}
                />
                <Line
                  type="linear"
                  dataKey="forecastB"
                  name="Prediksi B"
                  stroke="#EA580C"
                  strokeWidth={1.75}
                  dot={{ r: 2.5, fill: "#EA580C" }}
                />
              </ComposedChart>
            </ResponsiveContainer>
          </div>
        </div>

        <div className="xl:col-span-4 bg-white rounded-2xl p-5 shadow-sm border border-slate-200/70 flex flex-col justify-between">
          <h2 className="text-sm sm:text-base font-bold text-[#04132B]">
            Status Stok
          </h2>

          <div className="relative h-44 w-full flex items-center justify-center">
            <ResponsiveContainer width="100%" height="100%">
              <PieChart>
                <Pie
                  data={statusStokData}
                  dataKey="value"
                  nameKey="name"
                  cx="50%"
                  cy="50%"
                  innerRadius={48}
                  outerRadius={68}
                  strokeWidth={0}
                >
                  {statusStokData.map((entry) => (
                    <Cell key={entry.name} fill={entry.color} />
                  ))}
                </Pie>
                <Tooltip
                  contentStyle={{
                    borderRadius: "10px",
                    border: "1px solid #E2E8F0",
                    fontSize: "12px",
                  }}
                />
              </PieChart>
            </ResponsiveContainer>

            <div className="absolute inset-0 flex flex-col items-center justify-center pointer-events-none text-center">
              <span className="text-[10px] text-slate-500">Total SKUs</span>
              <span className="text-xl font-extrabold text-[#04132B] leading-tight">
                128
              </span>
              <span className="text-[10px] text-slate-400">Status</span>
            </div>
          </div>

          <div className="flex items-center justify-center gap-3 text-[11px] text-slate-600 pt-1">
            <span className="inline-flex items-center gap-1">
              <span className="w-2 h-2 rounded-full bg-red-500" />
              Kritis (2)
            </span>
            <span className="inline-flex items-center gap-1">
              <span className="w-2 h-2 rounded-full bg-[#FF7A1A]" />
              Menipis (4)
            </span>
            <span className="inline-flex items-center gap-1">
              <span className="w-2 h-2 rounded-full bg-[#1E293B]" />
              Aman (122)
            </span>
          </div>
        </div>
      </div>

      {/* Baris 3: Tabel Ringkasan Stok Kritis & Aktivitas Terbaru */}
      <div className="bg-white rounded-2xl p-5 shadow-sm border border-slate-200/70">
        <h2 className="text-sm sm:text-base font-bold text-[#04132B] mb-3">
          Ringkasan Stok Kritis & Aktivitas Terbaru
        </h2>

        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="border-b border-slate-100 text-xs font-bold text-[#04132B]">
                <th className="py-2.5 pr-4">Kode SKU</th>
                <th className="py-2.5 px-4">Nama Barang</th>
                <th className="py-2.5 px-4">Tipe Motor</th>
                <th className="py-2.5 px-4 text-center">Stok Layak</th>
                <th className="py-2.5 px-4 text-center">Stok Rusak</th>
                <th className="py-2.5 pl-4 text-right">Status</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 text-xs sm:text-sm text-slate-700">
              {stokKritisRows.map((row) => (
                <tr key={row.sku} className="hover:bg-slate-50/80 transition">
                  <td className="py-3 pr-4 font-bold text-[#04132B]">
                    {row.sku}
                  </td>
                  <td className="py-3 px-4">{row.nama}</td>
                  <td className="py-3 px-4 text-slate-600">{row.tipeMotor}</td>
                  <td className="py-3 px-4 text-center font-medium">
                    {row.stokLayak}
                  </td>
                  <td className="py-3 px-4 text-center font-medium">
                    {row.stokRusak}
                  </td>
                  <td className="py-3 pl-4 text-right">
                    <span
                      className={`inline-block px-3.5 py-1 rounded-full text-xs font-semibold ${getStatusBadge(
                        row.status,
                      )}`}
                    >
                      {row.status}
                    </span>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
