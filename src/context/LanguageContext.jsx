"use client";

import { createContext, useContext, useState, useEffect, useCallback } from "react";
import { languages, defaultLanguage, languageList } from "@/i18n";

const LANG_STORAGE_KEY = "csa_language";

const LanguageContext = createContext(null);

export function LanguageProvider({ children }) {
  const [langCode, setLangCode] = useState(defaultLanguage);

  useEffect(() => {
    try {
      const saved = localStorage.getItem(LANG_STORAGE_KEY);
      if (saved && languages[saved]) setLangCode(saved);
    } catch {}
  }, []);

  const switchLanguage = useCallback((code) => {
    if (!languages[code]) return;
    setLangCode(code);
    try { localStorage.setItem(LANG_STORAGE_KEY, code); } catch {}
    document.documentElement.lang = code;
    document.documentElement.dir  = languages[code].dir;
  }, []);

  // Nested key accessor: t("auth.signIn")
  const t = useCallback((key) => {
    const parts = key.split(".");
    let val = languages[langCode];
    for (const part of parts) {
      val = val?.[part];
    }
    return val ?? key;
  }, [langCode]);

  return (
    <LanguageContext.Provider value={{ langCode, switchLanguage, t, languageList }}>
      {children}
    </LanguageContext.Provider>
  );
}

export function useLanguage() {
  const ctx = useContext(LanguageContext);
  if (!ctx) throw new Error("useLanguage must be used within LanguageProvider");
  return ctx;
}
