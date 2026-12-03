"use client";

import React, { useState } from "react";
import {
  ChevronUp,
  ChevronDown,
  Trash2,
  Plus,
  X,
  SlidersHorizontal,
  HelpCircle,
  CheckCircle2,
  Copy,
} from "lucide-react";
import TrilingualInput from "./TrilingualInput";

const QUESTION_TYPES = [
  { value: "text",             label: "Text Response (Short/Long)" },
  { value: "single_choice",    label: "Single Select (Radio)" },
  { value: "multi_choice",     label: "Multi-Select (Checkboxes)" },
  { value: "rating",           label: "Rating Scale (Stars/Numbers)" },
  { value: "numeric",          label: "Numeric Input" },
  { value: "date",             label: "Date Picker" },
  { value: "file_upload",      label: "File / Photo Upload" },
  { value: "consent_checkbox", label: "Mandatory Consent Checkbox" },
];

export default function QuestionCard({
  question,
  index,
  total,
  allQuestions,
  onChange,
  onMoveUp,
  onMoveDown,
  onDelete,
  onDuplicate,
}) {
  const [showHelpText, setShowHelpText] = useState(
    Boolean(question.helpText?.en || question.helpText?.hi || question.helpText?.pa)
  );
  const [showCondition, setShowCondition] = useState(
    Boolean(question.conditionalOnQuestionId !== null && question.conditionalOnQuestionId !== undefined)
  );

  // Available parent questions for conditional branching (must be strictly preceding questions)
  const eligibleParentQuestions = allQuestions.slice(0, index);

  // Update question field helper
  const updateField = (field, value) => {
    onChange({ ...question, [field]: value });
  };

  // Options handlers
  const handleAddOption = () => {
    const opts = Array.isArray(question.options) ? [...question.options] : [];
    const newId = `opt_${Date.now()}_${Math.random().toString(36).substr(2, 4)}`;
    opts.push({
      id: newId,
      value: `option_${opts.length + 1}`,
      label: {
        en: `Option ${opts.length + 1}`,
        hi: `विकल्प ${opts.length + 1}`,
        pa: `ਵਿਕਲਪ ${opts.length + 1}`,
      },
    });
    updateField("options", opts);
  };

  const handleUpdateOption = (optIndex, updatedOpt) => {
    const opts = [...question.options];
    opts[optIndex] = updatedOpt;
    updateField("options", opts);
  };

  const handleRemoveOption = (optIndex) => {
    const opts = question.options.filter((_, i) => i !== optIndex);
    updateField("options", opts);
  };

  const hasOptions = question.type === "single_choice" || question.type === "multi_choice";

  return (
    <div
      style={{
        background: "#fff",
        border: "1px solid #E2E8F0",
        borderRadius: 12,
        padding: "18px 20px",
        marginBottom: 16,
        boxShadow: "0 1px 3px rgba(0,0,0,0.04)",
        transition: "border-color 0.15s, box-shadow 0.15s",
      }}
    >
      {/* ── Top Header: Order, Type, Actions ── */}
      <div
        style={{
          display: "flex",
          justifyContent: "space-between",
          alignItems: "center",
          gap: 12,
          paddingBottom: 14,
          marginBottom: 14,
          borderBottom: "1px solid #F1F5F9",
          flexWrap: "wrap",
        }}
      >
        <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
          {/* Order Badge */}
          <div
            style={{
              width: 28,
              height: 28,
              borderRadius: "50%",
              background: "#021A32",
              color: "#fff",
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
              fontSize: 12,
              fontWeight: 700,
            }}
          >
            {index + 1}
          </div>

          {/* Question Type Selector */}
          <select
            value={question.type}
            onChange={(e) => updateField("type", e.target.value)}
            style={{
              padding: "6px 12px",
              borderRadius: 8,
              border: "1px solid #CBD5E1",
              fontSize: 13,
              fontWeight: 600,
              color: "#1E293B",
              background: "#F8FAFC",
              outline: "none",
              cursor: "pointer",
            }}
          >
            {QUESTION_TYPES.map((t) => (
              <option key={t.value} value={t.value}>
                {t.label}
              </option>
            ))}
          </select>
        </div>

        {/* Right action buttons: Reorder, Required, Delete */}
        <div style={{ display: "flex", alignItems: "center", gap: 6 }}>
          {/* Required toggle */}
          <label
            style={{
              display: "flex",
              alignItems: "center",
              gap: 6,
              fontSize: 12,
              fontWeight: 600,
              color: question.isRequired ? "#0284C7" : "#64748B",
              cursor: "pointer",
              padding: "4px 8px",
              borderRadius: 6,
              background: question.isRequired ? "#E0F2FE" : "#F1F5F9",
              marginRight: 6,
            }}
          >
            <input
              type="checkbox"
              checked={Boolean(question.isRequired)}
              onChange={(e) => updateField("isRequired", e.target.checked)}
              style={{ cursor: "pointer" }}
            />
            Required
          </label>

          {/* Move Up */}
          <button
            type="button"
            disabled={index === 0}
            onClick={onMoveUp}
            title="Move Up"
            style={{
              padding: 6,
              borderRadius: 6,
              border: "1px solid #E2E8F0",
              background: "#fff",
              cursor: index === 0 ? "not-allowed" : "pointer",
              opacity: index === 0 ? 0.3 : 1,
              color: "#475569",
            }}
          >
            <ChevronUp size={16} />
          </button>

          {/* Move Down */}
          <button
            type="button"
            disabled={index === total - 1}
            onClick={onMoveDown}
            title="Move Down"
            style={{
              padding: 6,
              borderRadius: 6,
              border: "1px solid #E2E8F0",
              background: "#fff",
              cursor: index === total - 1 ? "not-allowed" : "pointer",
              opacity: index === total - 1 ? 0.3 : 1,
              color: "#475569",
            }}
          >
            <ChevronDown size={16} />
          </button>

          {/* Duplicate */}
          <button
            type="button"
            onClick={onDuplicate}
            title="Duplicate Question"
            style={{
              padding: 6,
              borderRadius: 6,
              border: "1px solid #E2E8F0",
              background: "#fff",
              cursor: "pointer",
              color: "#475569",
            }}
          >
            <Copy size={16} />
          </button>

          {/* Delete */}
          <button
            type="button"
            onClick={onDelete}
            title="Delete Question"
            style={{
              padding: 6,
              borderRadius: 6,
              border: "1px solid #FEE2E2",
              background: "#FEF2F2",
              cursor: "pointer",
              color: "#EF4444",
            }}
          >
            <Trash2 size={16} />
          </button>
        </div>
      </div>

      {/* ── Question Label (Trilingual) ── */}
      <TrilingualInput
        label="Question Prompt"
        required
        values={
          question.label || {
            en: question.labelEn || "",
            hi: question.labelHi || "",
            pa: question.labelPa || "",
          }
        }
        onChange={(val) => {
          onChange({
            ...question,
            label: val,
            labelEn: val.en,
            labelHi: val.hi,
            labelPa: val.pa,
          });
        }}
        placeholder={{
          en: "e.g., How would you rate road conditions?",
          hi: "उदा. सड़क की स्थिति को आप कैसे आंकेंगे?",
          pa: "ਉਦਾ. ਸੜਕਾਂ ਦੀ ਹਾਲਤ ਬਾਰੇ ਤੁਹਾਡਾ ਕੀ ਵਿਚਾਰ ਹੈ?",
        }}
      />

      {/* ── Optional Help Text ── */}
      {showHelpText ? (
        <div style={{ marginTop: 8 }}>
          <TrilingualInput
            label="Help / Guidance Text"
            values={
              question.helpText || {
                en: question.helpTextEn || "",
                hi: question.helpTextHi || "",
                pa: question.helpTextPa || "",
              }
            }
            onChange={(val) => {
              onChange({
                ...question,
                helpText: val,
                helpTextEn: val.en,
                helpTextHi: val.hi,
                helpTextPa: val.pa,
              });
            }}
            placeholder={{
              en: "Optional subtitle or instruction for respondents",
              hi: "वैकल्पिक निर्देश",
              pa: "ਵਿਕਲਪਿਕ ਹਦਾਇਤਾਂ",
            }}
          />
        </div>
      ) : (
        <button
          type="button"
          onClick={() => setShowHelpText(true)}
          style={{
            border: "none",
            background: "transparent",
            color: "#64748B",
            fontSize: 12,
            cursor: "pointer",
            display: "inline-flex",
            alignItems: "center",
            gap: 4,
            marginBottom: 10,
          }}
        >
          <HelpCircle size={14} />
          + Add Help / Subtitle Text
        </button>
      )}

      {/* ── Rating Scale Setting ── */}
      {question.type === "rating" && (
        <div style={{ marginTop: 12, padding: "12px 14px", background: "#F8FAFC", borderRadius: 8 }}>
          <label style={{ fontSize: 13, fontWeight: 600, color: "#334155", display: "block", marginBottom: 6 }}>
            Max Rating Scale
          </label>
          <select
            value={question.maxRating || 5}
            onChange={(e) => updateField("maxRating", parseInt(e.target.value, 10))}
            style={{
              padding: "6px 12px",
              borderRadius: 6,
              border: "1px solid #CBD5E1",
              fontSize: 13,
              background: "#fff",
              outline: "none",
            }}
          >
            <option value={5}>1 to 5 Stars / Points</option>
            <option value={10}>1 to 10 Scale</option>
          </select>
        </div>
      )}

      {/* ── Options Manager (for Single / Multi Choice) ── */}
      {hasOptions && (
        <div
          style={{
            marginTop: 14,
            padding: "14px 16px",
            background: "#F8FAFC",
            borderRadius: 8,
            border: "1px solid #E2E8F0",
          }}
        >
          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 10 }}>
            <span style={{ fontSize: 13, fontWeight: 700, color: "#334155" }}>
              Options ({question.options?.length || 0})
            </span>
            <button
              type="button"
              onClick={handleAddOption}
              style={{
                display: "inline-flex",
                alignItems: "center",
                gap: 4,
                padding: "4px 10px",
                borderRadius: 6,
                border: "none",
                background: "#021A32",
                color: "#fff",
                fontSize: 12,
                fontWeight: 600,
                cursor: "pointer",
              }}
            >
              <Plus size={14} />
              Add Option
            </button>
          </div>

          {(!question.options || question.options.length === 0) ? (
            <div style={{ fontSize: 12, color: "#94A3B8", textAlign: "center", padding: "12px 0" }}>
              No options defined yet. Click &quot;Add Option&quot; to configure choices.
            </div>
          ) : (
            <div style={{ display: "flex", flexDirection: "column", gap: 10 }}>
              {question.options.map((opt, optIdx) => (
                <div
                  key={opt.id || optIdx}
                  style={{
                    background: "#fff",
                    border: "1px solid #CBD5E1",
                    borderRadius: 6,
                    padding: "10px 12px",
                    display: "flex",
                    alignItems: "flex-start",
                    gap: 10,
                  }}
                >
                  <div style={{ width: 22, height: 22, borderRadius: "50%", background: "#EFF6FF", color: "#2563EB", display: "flex", alignItems: "center", justifyContent: "center", fontSize: 11, fontWeight: 700, marginTop: 4 }}>
                    {optIdx + 1}
                  </div>
                  <div style={{ flex: 1 }}>
                    <TrilingualInput
                      values={opt.label || { en: opt.value || "", hi: "", pa: "" }}
                      onChange={(newLabel) => {
                        handleUpdateOption(optIdx, {
                          ...opt,
                          label: newLabel,
                          value: opt.value || newLabel.en.toLowerCase().replace(/\s+/g, "_"),
                        });
                      }}
                      placeholder={{
                        en: `Option ${optIdx + 1}`,
                        hi: `विकल्प ${optIdx + 1}`,
                        pa: `ਵਿਕਲਪ ${optIdx + 1}`,
                      }}
                    />
                  </div>
                  <button
                    type="button"
                    onClick={() => handleRemoveOption(optIdx)}
                    style={{
                      border: "none",
                      background: "transparent",
                      color: "#94A3B8",
                      cursor: "pointer",
                      padding: 4,
                      marginTop: 4,
                    }}
                    title="Remove Option"
                  >
                    <X size={16} />
                  </button>
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {/* ── Conditional Branching Rule Configurator ── */}
      <div style={{ marginTop: 14 }}>
        {showCondition ? (
          <div
            style={{
              padding: "12px 14px",
              background: "#F0FDF4",
              border: "1px solid #BBF7D0",
              borderRadius: 8,
            }}
          >
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 8 }}>
              <span style={{ fontSize: 12, fontWeight: 700, color: "#166534", display: "flex", alignItems: "center", gap: 6 }}>
                <SlidersHorizontal size={14} />
                Conditional Visibility Rule
              </span>
              <button
                type="button"
                onClick={() => {
                  setShowCondition(false);
                  onChange({
                    ...question,
                    conditionalOnQuestionId: null,
                    conditionalOnValue: null,
                  });
                }}
                style={{ border: "none", background: "transparent", color: "#166534", cursor: "pointer", fontSize: 11 }}
              >
                Clear Rule
              </button>
            </div>

            {eligibleParentQuestions.length === 0 ? (
              <div style={{ fontSize: 12, color: "#15803D" }}>
                Conditional rules require at least one preceding question.
              </div>
            ) : (
              <div style={{ display: "flex", gap: 10, alignItems: "center", flexWrap: "wrap" }}>
                <span style={{ fontSize: 12, color: "#166534" }}>Show this question ONLY if</span>
                <select
                  value={question.conditionalOnQuestionId || ""}
                  onChange={(e) => updateField("conditionalOnQuestionId", e.target.value || null)}
                  style={{
                    padding: "4px 8px",
                    borderRadius: 6,
                    border: "1px solid #86EFAC",
                    fontSize: 12,
                    background: "#fff",
                    color: "#166534",
                  }}
                >
                  <option value="">Select Preceding Question...</option>
                  {eligibleParentQuestions.map((pq, pidx) => (
                    <option key={pq.id || pidx} value={pq.id || pidx}>
                      Q{pidx + 1}: {pq.label?.en || pq.labelEn || `Question ${pidx + 1}`}
                    </option>
                  ))}
                </select>

                <span style={{ fontSize: 12, color: "#166534" }}>equals</span>

                <input
                  type="text"
                  placeholder="Expected value / option (e.g. yes)"
                  value={typeof question.conditionalOnValue === "string" ? question.conditionalOnValue : (question.conditionalOnValue?.value || "")}
                  onChange={(e) => updateField("conditionalOnValue", e.target.value)}
                  style={{
                    padding: "4px 8px",
                    borderRadius: 6,
                    border: "1px solid #86EFAC",
                    fontSize: 12,
                    background: "#fff",
                    color: "#166534",
                    width: 180,
                  }}
                />
              </div>
            )}
          </div>
        ) : (
          <button
            type="button"
            onClick={() => setShowCondition(true)}
            style={{
              border: "none",
              background: "transparent",
              color: "#64748B",
              fontSize: 12,
              cursor: "pointer",
              display: "inline-flex",
              alignItems: "center",
              gap: 4,
            }}
          >
            <SlidersHorizontal size={14} />
            + Add Conditional Logic Rule
          </button>
        )}
      </div>
    </div>
  );
}
