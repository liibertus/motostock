import { useEffect, useMemo, useState } from "react";
import { InventoryContext } from "./useInventory";

const STORAGE_KEY = "motostock_inventory_sync_v1";

const initialBarangList = [
  {
    id: 1,
    sku: "KMP-002",
    nama: "Kampas Rem Depan Vario",
    tipeMotor: "Matic",
    supplier: "PT Astra Otoparts",
    stokLayak: 5,
    stokRusak: 0,
    batasMin: 5,
    satuan: "Set",
  },
  {
    id: 2,
    sku: "OLI-001",
    nama: "Oli MPX2 0.8L",
    tipeMotor: "Matic",
    supplier: "PT AHM Oil",
    stokLayak: 8,
    stokRusak: 1,
    batasMin: 5,
    satuan: "Btl",
  },
  {
    id: 3,
    sku: "BSI-003",
    nama: "Busi NGK",
    tipeMotor: "Universal",
    supplier: "PT NGK Busi Indonesia",
    stokLayak: 12,
    stokRusak: 2,
    batasMin: 5,
    satuan: "Set",
  },
  {
    id: 4,
    sku: "BSI-002",
    nama: "Busi",
    tipeMotor: "Universal",
    supplier: "PT Denso Sales",
    stokLayak: 10,
    stokRusak: 0,
    batasMin: 5,
    satuan: "Set",
  },
  {
    id: 5,
    sku: "OLI-004",
    nama: "Oli Gardan Gear Matic",
    tipeMotor: "Matic",
    supplier: "PT AHM Oil",
    stokLayak: 10,
    stokRusak: 3,
    batasMin: 5,
    satuan: "Btl",
  },
  {
    id: 6,
    sku: "RNT-001",
    nama: "Rantai & Gear Set Sport",
    tipeMotor: "Sport",
    supplier: "PT Indoprima Gemilang",
    stokLayak: 10,
    stokRusak: 1,
    batasMin: 5,
    satuan: "Set",
  },
  {
    id: 7,
    sku: "KMP-005",
    nama: "Kampas Rem Belakang Bebek",
    tipeMotor: "Bebek",
    supplier: "PT Astra Otoparts",
    stokLayak: 10,
    stokRusak: 4,
    batasMin: 5,
    satuan: "Set",
  },
  {
    id: 8,
    sku: "FLT-002",
    nama: "Filter Udara Racing",
    tipeMotor: "Sport",
    supplier: "PT Sakura Filter",
    stokLayak: 10,
    stokRusak: 2,
    batasMin: 5,
    satuan: "Pcs",
  },
];

const initialReturnHistory = [
  {
    id: 1,
    kodeReturn: "RTN-20261130-01",
    noReferensi: "TRX-IN-20261130-01",
    sku: "KMP-002",
    item: "Kampas Rem Depan Vario",
    pihakTerkait: "PT Astra Otoparts",
    qtyAngka: 1,
    satuan: "Set",
    qty: "1 Set",
    kondisi: "Layak Jual",
    tanggalIso: "2026-11-30",
    tanggal: "30 Nov 2026",
    catatan: "Retur barang layak",
    status: "Berhasil",
  },
  {
    id: 2,
    kodeReturn: "RTN-20261130-02",
    noReferensi: "TRX-IN-20261130-02",
    sku: "OLI-001",
    item: "Oli MPX2 0.8L",
    pihakTerkait: "PT AHM Oil",
    qtyAngka: 1,
    satuan: "Btl",
    qty: "1 Btl",
    kondisi: "Rusak/Cacat",
    tanggalIso: "2026-11-30",
    tanggal: "30 Nov 2026",
    catatan: "Kemasan penyok saat pengiriman",
    status: "Diproses",
  },
];

const formatTanggalIndo = (isoDate) => {
  if (!isoDate) return "2 Des 2026";
  const parts = isoDate.split("-");
  if (parts.length !== 3) return isoDate;
  const bulanMap = {
    "01": "Jan",
    "02": "Feb",
    "03": "Mar",
    "04": "Apr",
    "05": "Mei",
    "06": "Jun",
    "07": "Jul",
    "08": "Agu",
    "09": "Sep",
    10: "Okt",
    11: "Nov",
    12: "Des",
  };
  const tahun = parts[0];
  const bulan = bulanMap[parts[1]] || parts[1];
  const hari = String(Number(parts[2]) || parts[2]);
  return `${hari} ${bulan} ${tahun}`;
};

function loadPersistedState() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) {
      return {
        barangList: initialBarangList,
        returnHistory: initialReturnHistory,
      };
    }
    const parsed = JSON.parse(raw);
    return {
      barangList:
        Array.isArray(parsed.barangList) && parsed.barangList.length > 0
          ? parsed.barangList
          : initialBarangList,
      returnHistory: Array.isArray(parsed.returnHistory)
        ? parsed.returnHistory
        : initialReturnHistory,
    };
  } catch {
    return {
      barangList: initialBarangList,
      returnHistory: initialReturnHistory,
    };
  }
}

export function InventoryProvider({ children }) {
  const initialData = useMemo(() => loadPersistedState(), []);
  const [barangList, setBarangList] = useState(initialData.barangList);
  const [returnHistory, setReturnHistory] = useState(initialData.returnHistory);

  useEffect(() => {
    try {
      localStorage.setItem(
        STORAGE_KEY,
        JSON.stringify({ barangList, returnHistory }),
      );
    } catch {
      // Abaikan jika storage penuh atau diblokir
    }
  }, [barangList, returnHistory]);

  const updateBarang = (updatedItem) => {
    setBarangList((prev) =>
      prev.map((row) =>
        row.id === updatedItem.id
          ? {
              ...row,
              nama: updatedItem.nama.trim() || row.nama,
              tipeMotor: updatedItem.tipeMotor,
              supplier: updatedItem.supplier.trim() || row.supplier,
              stokLayak: Math.max(0, Number(updatedItem.stokLayak) || 0),
              stokRusak: Math.max(0, Number(updatedItem.stokRusak) || 0),
              batasMin: Math.max(0, Number(updatedItem.batasMin) || 0),
            }
          : row,
      ),
    );
  };

  const prosesReturnBarang = ({
    noReferensi,
    pihakTerkait,
    tanggal,
    sku,
    kondisiBarang,
    jumlahReturn,
    catatan,
  }) => {
    const qtyAngka = Math.max(0, Number(jumlahReturn) || 0);
    const targetBarang = barangList.find((item) => item.sku === sku);
    if (!targetBarang || qtyAngka <= 0) return null;

    const isLayak = kondisiBarang === "Layak Jual";
    const tanggalIso = tanggal || "2026-12-02";
    const nextSeq = String(returnHistory.length + 1).padStart(2, "0");
    const kodeBaru = `RTN-${tanggalIso.replaceAll("-", "")}-${nextSeq}`;

    setBarangList((prev) =>
      prev.map((item) => {
        if (item.sku !== targetBarang.sku) return item;
        return {
          ...item,
          stokLayak: isLayak ? item.stokLayak + qtyAngka : item.stokLayak,
          stokRusak: !isLayak ? item.stokRusak + qtyAngka : item.stokRusak,
        };
      }),
    );

    const itemBaru = {
      id: Date.now(),
      kodeReturn: kodeBaru,
      noReferensi: noReferensi.trim() || "-",
      sku: targetBarang.sku,
      item: targetBarang.nama,
      pihakTerkait: pihakTerkait.trim() || targetBarang.supplier,
      qtyAngka,
      satuan: targetBarang.satuan,
      qty: `${qtyAngka} ${targetBarang.satuan}`,
      kondisi: isLayak ? "Layak Jual" : "Rusak/Cacat",
      tanggalIso,
      tanggal: formatTanggalIndo(tanggalIso),
      catatan: catatan.trim() || "Pengembalian barang",
      status: isLayak ? "Berhasil" : "Diproses",
    };

    setReturnHistory((prev) => [itemBaru, ...prev]);
    return itemBaru;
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
    };
  }, [barangList, returnHistory]);

  return (
    <InventoryContext.Provider
      value={{
        barangList,
        returnHistory,
        metrics,
        updateBarang,
        prosesReturnBarang,
      }}
    >
      {children}
    </InventoryContext.Provider>
  );
}
