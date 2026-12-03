"use client";

import React, { useState } from "react";
import { Languages } from "lucide-react";

export default function TrilingualInput({
  label,
  values = { en: "", hi: "", pa: "" },
  onChange,
  isTextarea = false,
  placeholder = {},
  required = false,
  rows = 3,
}) {
  const [activeLang, setActiveLang] = useState("en");

  const langs = [
    { code: "en", name: "English", short: "EN" },
    { code: "hi", name: "हिंदी", short: "HI" },
    { code: "pa", name: "ਪੰਜਾਬੀ", short: "PA" },
  ];

  const handleTextChange = (e) => {
    onChange({
      ...values,
      [activeLang]: e.target.value,
    });
  };

  return (
    <div style={{ marginBottom: 14 }}>
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 6 }}>
        {label && (
          <label style={{ fontSize: 13, fontWeight: 600, color: "#334155", display: "flex", alignItems: "center", gap: 6 }}>
            <span>{label}</span>
            {required && <span style={{ color: "#EF4444" }}>*</span>}
          </label>
        )}

        {/* Language Tabs */}
        <div style={{ display: "flex", background: "#F1F5F9", borderRadius: 6, padding: 2, gap: 2 }}>
          {langs.map((l) => {
            const hasVal = Boolean(values[l.code]?.trim());
            const active = activeLang === l.code;
            return (
              <button
                key={l.code}
                type="button"
                onClick={() => setActiveLang(l.code)}
                style={{
                  border: "none",
                  background: active ? "#fff" : "transparent",
                  color: active ? "#0F172A" : "#64748B",
                  fontSize: 11,
                  fontWeight: active ? 700 : 500,
                  padding: "3px 8px",
                  borderRadius: 4,
                  cursor: "pointer",
                  display: "flex",
                  alignItems: "center",
                  gap: 4,
                  boxShadow: active ? "0 1px 3px rgba(0,0,0,0.1)" : "none",
                }}
              >
                <span>{l.short}</span>
                {hasVal && (
                  <span
                    style={{
                      width: 5,
                      height: 5,
                      borderRadius: "50%",
                      background: "#10B981",
                    }}
                  />
                )}
              </button>
            );
          })}
        </div>
      </div>

      {isTextarea ? (
        <textarea
          rows={rows}
          value={values[activeLang] || ""}
          onChange={handleTextChange}
          placeholder={
            placeholder[activeLang] ||
            (activeLang === "en"
              ? "Enter description in English..."
              : activeLang === "hi"
              ? "विवरण हिंदी में दर्ज करें..."
              : "ਵੇਰਵਾ ਪੰਜਾਬੀ ਵਿੱਚ ਦਰਜ ਕਰੋ...")
          }
          style={{
            width: "100%",
            padding: "9px 12px",
            fontSize: 13,
            color: "#1E293B",
            background: "#fff",
            border: "1px solid #CBD5E1",
            borderRadius: 8,
            outline: "none",
            resize: "vertical",
            fontFamily: "inherit",
          }}
        />
      ) : (
        <input
          type="text"
          value={values[activeLang] || ""}
          onChange={handleTextChange}
          placeholder={
            placeholder[activeLang] ||
            (activeLang === "en"
              ? "Type in English..."
              : activeLang === "hi"
              ? "हिंदी में लिखें..."
              : "ਪੰਜਾਬੀ ਵਿੱਚ ਲਿਖੋ...")
          }
          style={{
            width: "100%",
            padding: "9px 12px",
            fontSize: 13,
            color: "#1E293B",
            background: "#fff",
            border: "1px solid #CBD5E1",
            borderRadius: 8,
            outline: "none",
            fontFamily: "inherit",
          }}
        />
      )}
    </div>
  );
}
