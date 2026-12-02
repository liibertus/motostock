import { createContext, useContext } from "react";

export const InventoryContext = createContext(null);

export function useInventory() {
  const ctx = useContext(InventoryContext);
  if (!ctx) {
    throw new Error("useInventory harus digunakan di dalam InventoryProvider");
  }
  return ctx;
}
