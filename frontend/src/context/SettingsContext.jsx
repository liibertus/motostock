import { useCallback, useEffect, useMemo, useState } from "react";
import api from "../api/axios";
import { TRANSLATIONS } from "../utils/i18n";
import { useAuth } from "./AuthContext";
import {
  ACCENT_COLOR_MAP,
  DEFAULT_SETTINGS,
  SETTINGS_STORAGE_KEY,
  SettingsContext,
} from "./settingsConstants";

function readSavedSettings() {
  try {
    const raw = localStorage.getItem(SETTINGS_STORAGE_KEY);
    if (!raw) return DEFAULT_SETTINGS;
    return { ...DEFAULT_SETTINGS, ...JSON.parse(raw) };
  } catch {
    return DEFAULT_SETTINGS;
  }
}

export function SettingsProvider({ children }) {
  const { token } = useAuth();
  const [settings, setSettings] = useState(readSavedSettings);
  const [savedSnapshot, setSavedSnapshot] = useState(() =>
    JSON.stringify(readSavedSettings()),
  );

  useEffect(() => {
    const root = document.documentElement;
    const isDark = settings.themeMode === "gelap";
    const accent =
      ACCENT_COLOR_MAP[settings.accentColor] ||
      ACCENT_COLOR_MAP["Oranye MotoStock"];

    root.classList.toggle("dark", isDark);
    root.dataset.theme = settings.themeMode;
    root.lang = settings.language === "English" ? "en" : "id";
    root.style.colorScheme = isDark ? "dark" : "light";
    root.style.setProperty("--accent-primary", accent.primary);
    root.style.setProperty("--accent-hover", accent.hover);
    root.style.setProperty("--accent-soft-bg", accent.softBg);
    root.style.setProperty("--accent-soft-text", accent.softText);
    root.style.setProperty("--accent-ring", accent.ring);

    try {
      localStorage.setItem(SETTINGS_STORAGE_KEY, JSON.stringify(settings));
    } catch {
      // Abaikan jika storage penuh atau diblokir
    }
  }, [settings]);

  useEffect(() => {
    const loadFromServer = async () => {
      try {
        if (token) {
          const res = await api.get("/settings");
          if (res.data?.data) {
            const merged = { ...DEFAULT_SETTINGS, ...res.data.data };
            setSettings(merged);
            setSavedSnapshot(JSON.stringify(merged));
          }
        } else {
          const res = await api.get("/settings/branding");
          if (res.data?.data?.logoUrl !== undefined) {
            setSettings((prev) => ({
              ...prev,
              logoUrl: res.data.data.logoUrl || "",
            }));
          }
        }
      } catch {
        // Gunakan fallback localStorage jika server belum merespons
      }
    };
    loadFromServer();
  }, [token]);

  const updateSetting = useCallback((key, value) => {
    setSettings((prev) => ({ ...prev, [key]: value }));
  }, []);

  const saveSettings = useCallback(
    async (nextSettings) => {
      const target = nextSettings
        ? { ...DEFAULT_SETTINGS, ...nextSettings }
        : settings;
      setSettings(target);
      const serialized = JSON.stringify(target);
      setSavedSnapshot(serialized);
      try {
        localStorage.setItem(SETTINGS_STORAGE_KEY, serialized);
      } catch {
        // Abaikan jika storage penuh
      }

      if (!token) return true;
      try {
        const res = await api.put("/settings", target);
        if (res.data?.data) {
          const synced = { ...DEFAULT_SETTINGS, ...res.data.data };
          setSettings(synced);
          setSavedSnapshot(JSON.stringify(synced));
        }
        return true;
      } catch {
        return false;
      }
    },
    [settings, token],
  );

  const resetSettings = useCallback(async () => {
    setSettings(DEFAULT_SETTINGS);
    const serialized = JSON.stringify(DEFAULT_SETTINGS);
    setSavedSnapshot(serialized);
    try {
      localStorage.setItem(SETTINGS_STORAGE_KEY, serialized);
    } catch {
      // Abaikan jika storage penuh
    }
    if (token) {
      try {
        await api.put("/settings", DEFAULT_SETTINGS);
      } catch {
        // Abaikan error jaringan
      }
    }
  }, [token]);

  const hasUnsavedChanges = useMemo(
    () => JSON.stringify(settings) !== savedSnapshot,
    [settings, savedSnapshot],
  );

  const activeAccent = useMemo(
    () =>
      ACCENT_COLOR_MAP[settings.accentColor] ||
      ACCENT_COLOR_MAP["Oranye MotoStock"],
    [settings.accentColor],
  );

  const t = useCallback(
    (key) => {
      const lang = settings.language === "English" ? "English" : "Indonesia";
      return TRANSLATIONS[lang]?.[key] || TRANSLATIONS.Indonesia[key] || key;
    },
    [settings.language],
  );

  const value = useMemo(
    () => ({
      settings,
      isDark: settings.themeMode === "gelap",
      isEnglish: settings.language === "English",
      activeAccent,
      hasUnsavedChanges,
      t,
      updateSetting,
      saveSettings,
      resetSettings,
    }),
    [
      settings,
      activeAccent,
      hasUnsavedChanges,
      t,
      updateSetting,
      saveSettings,
      resetSettings,
    ],
  );

  return (
    <SettingsContext.Provider value={value}>
      {children}
    </SettingsContext.Provider>
  );
}