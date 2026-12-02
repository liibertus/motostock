import { useContext } from "react";
import { SettingsContext } from "./settingsConstants";

export function useSettings() {
  const ctx = useContext(SettingsContext);
  if (!ctx) {
    throw new Error("useSettings harus digunakan di dalam SettingsProvider");
  }
  return ctx;
}
