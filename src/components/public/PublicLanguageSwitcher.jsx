"use client";

import React from "react";
import { useLanguage } from "@/context/LanguageContext";
import { Languages } from "lucide-react";

export default function PublicLanguageSwitcher() {
  const { langCode, switchLanguage, languageList } = useLanguage();

  return (
    <div style={{ display: "inline-flex", alignItems: "center", gap: "6px", backgroundColor: "#FFFFFF", border: "1px solid #E4E7EC", borderRadius: "10px", padding: "4px 8px", boxShadow: "0 1px 3px rgba(0,0,0,0.05)" }}>
      <Languages style={{ width: "16px", height: "16px", color: "#667085" }} />
      <div style={{ display: "flex", gap: "4px" }}>
        {languageList.map((lang) => {
          const isActive = langCode === lang.code;
          return (
            <button
              key={lang.code}
              type="button"
              onClick={() => switchLanguage(lang.code)}
              style={{
                border: "none",
                borderRadius: "6px",
                padding: "4px 10px",
                fontSize: "12px",
                fontWeight: isActive ? "700" : "500",
                color: isActive ? "#FFFFFF" : "#475467",
                backgroundColor: isActive ? "#021A32" : "transparent",
                cursor: "pointer",
                transition: "all 0.15s ease",
              }}
            >
              {lang.label}
            </button>
          );
        })}
      </div>
    </div>
  );
}
