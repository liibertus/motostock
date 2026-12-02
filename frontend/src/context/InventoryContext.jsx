import { useCallback, useEffect, useMemo, useState } from "react";
import { toast } from "sonner";
import api from "../api/axios";
import { useAuth } from "./AuthContext";
import { InventoryContext } from "./useInventory";

const formatTanggalIndo = (isoOrDate) => {
  if (!isoOrDate) return "-";
  const d = new Date(isoOrDate);
  if (Number.isNaN(d.getTime())) return String(isoOrDate);
  return d.toLocaleDateString("id-ID", {
    day: "numeric",
    month: "short",
    year: "numeric",
  });
};

const mapProductToBarang = (p) => ({
  id: p.product_id,
  product_id: p.product_id,
  sku: p.sku_code,
  nama: p.product_name,
  tipeMotor: p.vehicle_type || "Universal",
  motorKompatibel: p.compatible_motor || "-",
  category_id: p.category_id,
  kategori: p.categories?.category_name || "-",
  supplier_id: p.supplier_id,
  supplier: p.suppliers?.supplier_name || "-",
  leadTimeDays: p.suppliers?.lead_time_days ?? 3,
  hargaBeli: Number(p.purchase_price || 0),
  hargaJual: Number(p.selling_price || 0),
  stokLayak: Number(p.current_stock ?? 0),
  stokRusak: Number(p.damaged_stock ?? 0),
  batasMin: Number(p.minimum_stock ?? 5),
  satuan: p.unit || "Pcs",
  movingAvgDaily: Number(p.moving_avg_daily || 0),
  stockStatus: p.stock_status || "Aman",
});

const mapReturnsToHistory = (returnsList = []) => {
  const rows = [];
  for (const ret of returnsList) {
    const details = Array.isArray(ret.return_details) ? ret.return_details : [];
    const isoDate = ret.return_date
      ? new Date(ret.return_date).toISOString().slice(0, 10)
      : "";

    for (const det of details) {
      const isGood = det.item_condition === "good";
      const satuan = det.products?.unit || "Pcs";
      rows.push({
        id: `${ret.return_id}-${det.return_detail_id}`,
        return_id: ret.return_id,
        kodeReturn: ret.return_number,
        noReferensi:
          ret.transactions?.invoice_number || `TRX-${ret.transaction_id}`,
        sku: det.products?.sku_code || "-",
        item: det.products?.product_name || "-",
        pihakTerkait: ret.users?.full_name || "Pelanggan",
        qtyAngka: det.quantity_returned,
        satuan,
        qty: `${det.quantity_returned} ${satuan}`,
        kondisi: isGood ? "Layak Jual" : "Rusak/Cacat",
        tanggalIso: isoDate,
        tanggal: formatTanggalIndo(ret.return_date),
        catatan: ret.return_reason || "-",
        status: isGood ? "Berhasil" : "Diproses",
      });
    }
  }
  return rows;
};

export function InventoryProvider({ children }) {
  const { token } = useAuth();
  const [barangList, setBarangList] = useState([]);
  const [returnHistory, setReturnHistory] = useState([]);
  const [transactionsList, setTransactionsList] = useState([]);
  const [summaryData, setSummaryData] = useState({
    cards: {
      barang_masuk_30d: 0,
      total_restock_trx: 0,
      barang_keluar_30d: 0,
      total_return_count: 0,
    },
    weekly_trend: [],
  });
  const [loading, setLoading] = useState(false);

  const refreshInventory = useCallback(async () => {
    if (!token) {
      setBarangList([]);
      setReturnHistory([]);
      setTransactionsList([]);
      setSummaryData({
        cards: {
          barang_masuk_30d: 0,
          total_restock_trx: 0,
          barang_keluar_30d: 0,
          total_return_count: 0,
        },
        weekly_trend: [],
      });
      return;
    }

    setLoading(true);
    try {
      const [prodRes, retRes, trxRes, sumRes] = await Promise.all([
        api.get("/products"),
        api.get("/returns"),
        api.get("/transactions").catch(() => ({ data: { data: [] } })),
        api.get("/dashboard/summary").catch(() => ({ data: { data: null } })),
      ]);

      setBarangList((prodRes.data?.data || []).map(mapProductToBarang));
      setReturnHistory(mapReturnsToHistory(retRes.data?.data || []));
      setTransactionsList(trxRes.data?.data || []);
      if (sumRes.data?.data) {
        setSummaryData(sumRes.data.data);
      }
    } catch (error) {
      toast.error(
        error.response?.data?.message || "Gagal memuat data inventori dari server.",
      );
    } finally {
      setLoading(false);
    }
  }, [token]);

  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect
    refreshInventory();
  }, [refreshInventory]);

  const updateBarang = async (updatedItem) => {
    try {
      await api.put(`/products/${updatedItem.id}`, {
        product_name: updatedItem.nama?.trim(),
        vehicle_type: updatedItem.tipeMotor,
        current_stock: Math.max(0, Number(updatedItem.stokLayak) || 0),
        damaged_stock: Math.max(0, Number(updatedItem.stokRusak) || 0),
        minimum_stock: Math.max(0, Number(updatedItem.batasMin) || 0),
      });
      await refreshInventory();
      toast.success("Data barang berhasil diperbarui.");
    } catch (error) {
      toast.error(
        error.response?.data?.message || "Gagal memperbarui data barang.",
      );
    }
  };

  const prosesReturnBarang = async ({
    noReferensi,
    sku,
    kondisiBarang,
    jumlahReturn,
    catatan,
  }) => {
    const qtyAngka = Math.max(0, Number(jumlahReturn) || 0);
    const targetBarang = barangList.find((item) => item.sku === sku);
    if (!targetBarang || qtyAngka <= 0) return null;

    const refClean = (noReferensi || "").trim();
    const matchedTrx = transactionsList.find(
      (t) =>
        t.invoice_number?.toLowerCase() === refClean.toLowerCase() ||
        String(t.transaction_id) === refClean,
    );

    const transactionId =
      matchedTrx?.transaction_id || transactionsList[0]?.transaction_id;

    if (!transactionId) {
      toast.error(
        "Belum ada transaksi penjualan di database untuk dijadikan referensi retur.",
      );
      return null;
    }

    const isLayak = kondisiBarang === "Layak Jual";

    try {
      const res = await api.post("/returns", {
        transaction_id: transactionId,
        return_reason: catatan?.trim() || "Pengembalian barang",
        items: [
          {
            product_id: targetBarang.product_id,
            quantity_returned: qtyAngka,
            item_condition: isLayak ? "good" : "damaged",
          },
        ],
      });

      await refreshInventory();
      return res.data?.data || true;
    } catch (error) {
      toast.error(
        error.response?.data?.message || "Gagal memproses retur barang.",
      );
      return null;
    }
  };

  const metrics = useMemo(() => {
    const totalSku = barangList.length;
    const totalUnitLayak = barangList.reduce(
      (sum, item) => sum + item.stokLayak,
      0,
    );
    const totalUnitRusak = barangList.reduce(
      (sum, item) => sum + item.stokRusak,
      0,
    );
    const kritisList = barangList.filter(
      (item) => item.stokLayak <= item.batasMin,
    );
    const menipisList = barangList.filter(
      (item) =>
        item.stokLayak > item.batasMin && item.stokLayak <= item.batasMin + 3,
    );
    const totalReturnUnit = returnHistory.reduce(
      (sum, row) => sum + (Number(row.qtyAngka) || 0),
      0,
    );
    const cards = summaryData?.cards || {};

    return {
      totalSku,
      totalUnitLayak,
      totalUnitRusak,
      kritisCount: kritisList.length,
      menipisCount: menipisList.length,
      perhatianCount: kritisList.length + menipisList.length,
      totalReturnTransaksi: returnHistory.length,
      totalReturnUnit,
      stokKritisItems: [...kritisList, ...menipisList],
      barangMasuk30d: Number(cards.barang_masuk_30d || 0),
      totalRestockTrx: Number(cards.total_restock_trx || 0),
      barangKeluar30d: Number(cards.barang_keluar_30d || 0),
      totalReturnCount: Number(cards.total_return_count ?? returnHistory.length),
    };
  }, [barangList, returnHistory, summaryData]);

  return (
    <InventoryContext.Provider
      value={{
        barangList,
        returnHistory,
        weeklyTrend: summaryData?.weekly_trend || [],
        loading,
        metrics,
        refreshInventory,
        updateBarang,
        prosesReturnBarang,
      }}
    >
      {children}
    </InventoryContext.Provider>
  );
}