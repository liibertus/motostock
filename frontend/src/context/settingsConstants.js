import { createContext } from "react";
import defaultMotoLogo from "../assets/logo-motostock.jpg";

export const SETTINGS_STORAGE_KEY = "motostock_pengaturan_v1";

export const ACCENT_COLOR_MAP = {
  "Oranye MotoStock": {
    primary: "#FF7A1A",
    hover: "#e5680e",
    softBg: "rgba(255, 122, 26, 0.14)",
    softText: "#d9620c",
    ring: "rgba(255, 122, 26, 0.35)",
  },
  "Biru MotoStock": {
    primary: "#2563EB",
    hover: "#1D4ED8",
    softBg: "rgba(37, 99, 235, 0.14)",
    softText: "#1D4ED8",
    ring: "rgba(37, 99, 235, 0.35)",
  },
  "Hijau MotoStock": {
    primary: "#16A34A",
    hover: "#15803D",
    softBg: "rgba(22, 163, 74, 0.14)",
    softText: "#15803D",
    ring: "rgba(22, 163, 74, 0.35)",
  },
};

export const DEFAULT_SETTINGS = {
  themeMode: "terang",
  accentColor: "Oranye MotoStock",
  showDashboardChart: true,
  language: "Indonesia",
  dateFormat: "DD/MM/YYYY",
  timeFormat: "24 Jam",
  logoUrl: defaultMotoLogo,
};

export const SettingsContext = createContext(null);
