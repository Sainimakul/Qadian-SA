"use client";

import React, { useState } from "react";
import {
  X,
  Smartphone,
  Monitor,
  Star,
  CheckSquare,
  Upload,
  Calendar,
  Languages,
} from "lucide-react";

export default function LivePreviewModal({ survey, isOpen, onClose }) {
  const [device, setDevice] = useState("mobile"); // "mobile" | "desktop"
  const [lang, setLang] = useState("en"); // "en" | "hi" | "pa"
  const [formValues, setFormValues] = useState({});

  if (!isOpen || !survey) return null;

  const questions = survey.questions || [];

  const handleInputChange = (qId, val) => {
    setFormValues((prev) => ({ ...prev, [qId]: val }));
  };

  // Conditional Logic evaluator
  const shouldShowQuestion = (q, qIdx) => {
    if (!q.conditionalOnQuestionId && q.conditionalOnIndex === undefined) return true;

    // Resolve parent question ID
    let parentQ = null;
    if (q.conditionalOnQuestionId) {
      parentQ = questions.find((item) => item.id === q.conditionalOnQuestionId);
    } else if (q.conditionalOnIndex !== undefined) {
      parentQ = questions[q.conditionalOnIndex];
    }

    if (!parentQ) return true;

    const parentVal = formValues[parentQ.id || parentQ.orderIndex];
    if (parentVal === undefined || parentVal === null) return false;

    const targetVal =
      typeof q.conditionalOnValue === "string"
        ? q.conditionalOnValue.toLowerCase().trim()
        : q.conditionalOnValue?.value?.toLowerCase()?.trim();

    if (Array.isArray(parentVal)) {
      return parentVal.map((v) => String(v).toLowerCase().trim()).includes(targetVal);
    }

    return String(parentVal).toLowerCase().trim() === targetVal;
  };

  const getLabel = (obj) => {
    if (!obj) return "";
    if (typeof obj === "string") return obj;
    return obj[lang] || obj.en || Object.values(obj)[0] || "";
  };

  const title = survey.title || "Untitled Survey";
  const desc =
    lang === "pa"
      ? survey.descriptionPa || survey.description?.pa || survey.descriptionEn || survey.description?.en || ""
      : lang === "hi"
      ? survey.descriptionHi || survey.description?.hi || survey.descriptionEn || survey.description?.en || ""
      : survey.descriptionEn || survey.description?.en || "";

  return (
    <div
      style={{
        position: "fixed",
        inset: 0,
        zIndex: 9999,
        background: "rgba(15, 23, 42, 0.75)",
        backdropFilter: "blur(4px)",
        display: "flex",
        alignItems: "center",
        justifyContent: "center",
        padding: 16,
      }}
    >
      <div
        style={{
          background: "#F8FAFC",
          width: "100%",
          maxWidth: device === "mobile" ? 440 : 800,
          maxHeight: "92vh",
          borderRadius: 16,
          boxShadow: "0 25px 50px -12px rgba(0, 0, 0, 0.25)",
          display: "flex",
          flexDirection: "column",
          overflow: "hidden",
          transition: "max-width 0.2s ease",
        }}
      >
        {/* ── Top Bar: Device Frame, Language Switcher, Close ── */}
        <div
          style={{
            padding: "12px 18px",
            background: "#021A32",
            color: "#fff",
            display: "flex",
            alignItems: "center",
            justifyContent: "space-between",
          }}
        >
          {/* Device Toggle */}
          <div style={{ display: "flex", alignItems: "center", gap: 6, background: "#0D2540", padding: 3, borderRadius: 8 }}>
            <button
              type="button"
              onClick={() => setDevice("mobile")}
              style={{
                border: "none",
                background: device === "mobile" ? "#1E3A8A" : "transparent",
                color: device === "mobile" ? "#fff" : "#94A3B8",
                padding: "4px 10px",
                borderRadius: 6,
                fontSize: 12,
                cursor: "pointer",
                display: "flex",
                alignItems: "center",
                gap: 4,
              }}
            >
              <Smartphone size={14} />
              Mobile
            </button>
            <button
              type="button"
              onClick={() => setDevice("desktop")}
              style={{
                border: "none",
                background: device === "desktop" ? "#1E3A8A" : "transparent",
                color: device === "desktop" ? "#fff" : "#94A3B8",
                padding: "4px 10px",
                borderRadius: 6,
                fontSize: 12,
                cursor: "pointer",
                display: "flex",
                alignItems: "center",
                gap: 4,
              }}
            >
              <Monitor size={14} />
              Desktop
            </button>
          </div>

          {/* Language Switcher */}
          <div style={{ display: "flex", alignItems: "center", gap: 4, background: "#0D2540", padding: 3, borderRadius: 8 }}>
            {[
              { code: "en", label: "English" },
              { code: "hi", label: "हिंदी" },
              { code: "pa", label: "ਪੰਜਾਬੀ" },
            ].map((l) => (
              <button
                key={l.code}
                type="button"
                onClick={() => setLang(l.code)}
                style={{
                  border: "none",
                  background: lang === l.code ? "#fff" : "transparent",
                  color: lang === l.code ? "#021A32" : "#CBD5E1",
                  fontSize: 11,
                  fontWeight: lang === l.code ? 700 : 500,
                  padding: "4px 8px",
                  borderRadius: 6,
                  cursor: "pointer",
                }}
              >
                {l.label}
              </button>
            ))}
          </div>

          {/* Close */}
          <button
            type="button"
            onClick={onClose}
            style={{
              border: "none",
              background: "transparent",
              color: "#94A3B8",
              cursor: "pointer",
              padding: 4,
            }}
          >
            <X size={20} />
          </button>
        </div>

        {/* ── Form Body Preview ── */}
        <div style={{ flex: 1, overflowY: "auto", padding: 20 }}>
          {/* Survey Header Card */}
          <div
            style={{
              background: "#fff",
              borderRadius: 12,
              padding: "20px 22px",
              borderTop: "6px solid #021A32",
              boxShadow: "0 1px 3px rgba(0,0,0,0.05)",
              marginBottom: 16,
            }}
          >
            <h2 style={{ fontSize: 20, fontWeight: 800, color: "#0F172A", margin: "0 0 8px 0" }}>
              {title}
            </h2>
            {desc && (
              <p style={{ fontSize: 13, color: "#475569", margin: 0, lineHeight: 1.5 }}>
                {desc}
              </p>
            )}
            <div style={{ marginTop: 12, display: "flex", gap: 8, flexWrap: "wrap" }}>
              <span style={{ fontSize: 11, fontWeight: 600, padding: "2px 8px", background: "#EFF6FF", color: "#2563EB", borderRadius: 999 }}>
                Mode: {survey.mode || "public_qr"}
              </span>
              <span style={{ fontSize: 11, fontWeight: 600, padding: "2px 8px", background: "#F1F5F9", color: "#64748B", borderRadius: 999 }}>
                Interactive Preview
              </span>
            </div>
          </div>

          {/* Questions Stream */}
          {questions.length === 0 ? (
            <div style={{ textAlign: "center", padding: "40px 0", color: "#94A3B8", fontSize: 14 }}>
              No questions added yet to preview.
            </div>
          ) : (
            questions.map((q, qIdx) => {
              const visible = shouldShowQuestion(q, qIdx);
              if (!visible) return null;

              const qId = q.id || q.orderIndex || qIdx;
              const val = formValues[qId];

              return (
                <div
                  key={qId}
                  style={{
                    background: "#fff",
                    borderRadius: 12,
                    padding: "16px 20px",
                    marginBottom: 14,
                    boxShadow: "0 1px 3px rgba(0,0,0,0.04)",
                    border: "1px solid #E2E8F0",
                  }}
                >
                  <label style={{ fontSize: 14, fontWeight: 700, color: "#1E293B", display: "block", marginBottom: 4 }}>
                    <span>{qIdx + 1}. </span>
                    <span>{getLabel(q.label || { en: q.labelEn, hi: q.labelHi, pa: q.labelPa })}</span>
                    {q.isRequired && <span style={{ color: "#EF4444", marginLeft: 4 }}>*</span>}
                  </label>

                  {/* Help text */}
                  {(q.helpText || q.helpTextEn) && (
                    <div style={{ fontSize: 12, color: "#64748B", marginBottom: 10 }}>
                      {getLabel(q.helpText || { en: q.helpTextEn, hi: q.helpTextHi, pa: q.helpTextPa })}
                    </div>
                  )}

                  {/* ── Type 1: Text ── */}
                  {q.type === "text" && (
                    <textarea
                      rows={2}
                      value={val || ""}
                      onChange={(e) => handleInputChange(qId, e.target.value)}
                      placeholder="Type your answer here..."
                      style={{
                        width: "100%",
                        padding: "8px 12px",
                        fontSize: 13,
                        borderRadius: 8,
                        border: "1px solid #CBD5E1",
                        outline: "none",
                        resize: "vertical",
                      }}
                    />
                  )}

                  {/* ── Type 2: Single Choice (Radio) ── */}
                  {q.type === "single_choice" && (
                    <div style={{ display: "flex", flexDirection: "column", gap: 8, marginTop: 6 }}>
                      {(q.options || []).map((opt) => (
                        <label
                          key={opt.id || opt.value}
                          style={{
                            display: "flex",
                            alignItems: "center",
                            gap: 10,
                            padding: "8px 12px",
                            borderRadius: 8,
                            border: val === opt.value ? "1px solid #021A32" : "1px solid #E2E8F0",
                            background: val === opt.value ? "#F8FAFC" : "#fff",
                            cursor: "pointer",
                            fontSize: 13,
                            color: "#1E293B",
                          }}
                        >
                          <input
                            type="radio"
                            name={`q_${qId}`}
                            value={opt.value}
                            checked={val === opt.value}
                            onChange={() => handleInputChange(qId, opt.value)}
                            style={{ cursor: "pointer" }}
                          />
                          <span>{getLabel(opt.label || { en: opt.value, hi: opt.value, pa: opt.value })}</span>
                        </label>
                      ))}
                    </div>
                  )}

                  {/* ── Type 3: Multi-Select (Checkbox) ── */}
                  {q.type === "multi_choice" && (
                    <div style={{ display: "flex", flexDirection: "column", gap: 8, marginTop: 6 }}>
                      {(q.options || []).map((opt) => {
                        const checked = Array.isArray(val) && val.includes(opt.value);
                        return (
                          <label
                            key={opt.id || opt.value}
                            style={{
                              display: "flex",
                              alignItems: "center",
                              gap: 10,
                              padding: "8px 12px",
                              borderRadius: 8,
                              border: checked ? "1px solid #021A32" : "1px solid #E2E8F0",
                              background: checked ? "#F8FAFC" : "#fff",
                              cursor: "pointer",
                              fontSize: 13,
                              color: "#1E293B",
                            }}
                          >
                            <input
                              type="checkbox"
                              checked={checked}
                              onChange={(e) => {
                                const current = Array.isArray(val) ? [...val] : [];
                                if (e.target.checked) current.push(opt.value);
                                else {
                                  const idx = current.indexOf(opt.value);
                                  if (idx > -1) current.splice(idx, 1);
                                }
                                handleInputChange(qId, current);
                              }}
                              style={{ cursor: "pointer" }}
                            />
                            <span>{getLabel(opt.label || { en: opt.value, hi: opt.value, pa: opt.value })}</span>
                          </label>
                        );
                      })}
                    </div>
                  )}

                  {/* ── Type 4: Rating Scale (Stars) ── */}
                  {q.type === "rating" && (
                    <div style={{ display: "flex", gap: 8, marginTop: 8 }}>
                      {Array.from({ length: q.maxRating || 5 }).map((_, rIdx) => {
                        const starNum = rIdx + 1;
                        const active = (val || 0) >= starNum;
                        return (
                          <button
                            key={starNum}
                            type="button"
                            onClick={() => handleInputChange(qId, starNum)}
                            style={{
                              border: "none",
                              background: "transparent",
                              cursor: "pointer",
                              padding: 2,
                            }}
                          >
                            <Star
                              size={28}
                              fill={active ? "#F59E0B" : "transparent"}
                              color={active ? "#F59E0B" : "#CBD5E1"}
                            />
                          </button>
                        );
                      })}
                    </div>
                  )}

                  {/* ── Type 5: Numeric ── */}
                  {q.type === "numeric" && (
                    <input
                      type="number"
                      value={val || ""}
                      onChange={(e) => handleInputChange(qId, e.target.value)}
                      placeholder="Enter number..."
                      style={{
                        width: "100%",
                        padding: "8px 12px",
                        fontSize: 13,
                        borderRadius: 8,
                        border: "1px solid #CBD5E1",
                        outline: "none",
                      }}
                    />
                  )}

                  {/* ── Type 6: Date Picker ── */}
                  {q.type === "date" && (
                    <div style={{ position: "relative" }}>
                      <input
                        type="date"
                        value={val || ""}
                        onChange={(e) => handleInputChange(qId, e.target.value)}
                        style={{
                          width: "100%",
                          padding: "8px 12px",
                          fontSize: 13,
                          borderRadius: 8,
                          border: "1px solid #CBD5E1",
                          outline: "none",
                        }}
                      />
                    </div>
                  )}

                  {/* ── Type 7: File Upload ── */}
                  {q.type === "file_upload" && (
                    <div
                      style={{
                        border: "2px dashed #CBD5E1",
                        borderRadius: 8,
                        padding: "18px 0",
                        textAlign: "center",
                        background: "#F8FAFC",
                        color: "#64748B",
                        fontSize: 12,
                        cursor: "pointer",
                      }}
                    >
                      <Upload size={20} style={{ margin: "0 auto 6px auto", display: "block" }} />
                      Click or drag photo/file to upload
                    </div>
                  )}

                  {/* ── Type 8: Consent Checkbox ── */}
                  {q.type === "consent_checkbox" && (
                    <label
                      style={{
                        display: "flex",
                        alignItems: "flex-start",
                        gap: 10,
                        padding: "10px 12px",
                        borderRadius: 8,
                        background: "#FEF3C7",
                        border: "1px solid #FCD34D",
                        cursor: "pointer",
                        fontSize: 12,
                        color: "#92400E",
                      }}
                    >
                      <input
                        type="checkbox"
                        checked={Boolean(val)}
                        onChange={(e) => handleInputChange(qId, e.target.checked)}
                        style={{ marginTop: 2, cursor: "pointer" }}
                      />
                      <span>
                        I consent to the collection of this feedback under the Constituency Privacy & Data Protection Policy.
                      </span>
                    </label>
                  )}
                </div>
              );
            })
          )}

          {/* Submission Preview Button */}
          {questions.length > 0 && (
            <button
              type="button"
              disabled
              style={{
                width: "100%",
                padding: "12px 0",
                background: "#021A32",
                color: "#fff",
                fontWeight: 700,
                fontSize: 14,
                borderRadius: 8,
                border: "none",
                marginTop: 10,
                opacity: 0.9,
                cursor: "not-allowed",
              }}
            >
              Submit Survey (Preview Mode)
            </button>
          )}
        </div>
      </div>
    </div>
  );
}
