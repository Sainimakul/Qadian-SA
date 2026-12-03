"use client";

import React, { useState, useEffect } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import {
  ArrowLeft, Save, Send, Eye, Plus, QrCode,
  Calendar, Layers, Settings, AlertCircle, CheckCircle2,
} from "lucide-react";
import { surveyBuilderApi, boothsApi } from "@/lib/api";
import { useLayout } from "@/context/LayoutContext";
import { useLanguage } from "@/context/LanguageContext";
import TrilingualInput from "./components/TrilingualInput";
import QuestionCard from "./components/QuestionCard";
import LivePreviewModal from "./components/LivePreviewModal";
import QRDistributionModal from "./components/QRDistributionModal";

// ── Shared style tokens ────────────────────────────────────────────────────────
const inputStyle = {
  width: "100%", padding: "8px 12px", border: "1px solid #D0D5DD", borderRadius: "8px",
  fontSize: "13px", color: "#182230", backgroundColor: "#fff", outline: "none",
  boxSizing: "border-box",
};
const btnPrimary = {
  display: "inline-flex", alignItems: "center", gap: "6px", padding: "8px 16px",
  backgroundColor: "#021A32", color: "#fff", border: "none", borderRadius: "8px",
  fontSize: "13px", fontWeight: "600", cursor: "pointer",
};
const btnSecondary = {
  display: "inline-flex", alignItems: "center", gap: "6px", padding: "8px 14px",
  backgroundColor: "#fff", color: "#344054", border: "1px solid #D0D5DD", borderRadius: "8px",
  fontSize: "13px", fontWeight: "600", cursor: "pointer",
};

const STATUS_META = {
  active: { color: "#059669", bg: "#ECFDF3" },
  draft:  { color: "#d97706", bg: "#FFF7ED" },
  closed: { color: "#667085", bg: "#F9FAFB" },
};

export default function SurveyStudioView({ surveyId = null }) {
  const router = useRouter();
  const { isMobile } = useLayout();
  const { t } = useLanguage();

  // Core state
  const [title,       setTitle]       = useState("");
  const [description, setDescription] = useState({ en: "", hi: "", pa: "" });
  const [mode,        setMode]        = useState("public_qr");
  const [publishFrom, setPublishFrom] = useState("");
  const [publishTo,   setPublishTo]   = useState("");
  const [boothId,     setBoothId]     = useState("");
  const [localityId,  setLocalityId]  = useState("");
  const [status,      setStatus]      = useState("draft");
  const [qrToken,     setQrToken]     = useState("");
  const [questions,   setQuestions]   = useState([]);

  // Aux state
  const [booths,      setBooths]      = useState([]);
  const [loading,     setLoading]     = useState(Boolean(surveyId));
  const [saving,      setSaving]      = useState(false);
  const [publishing,  setPublishing]  = useState(false);
  const [errorMsg,    setErrorMsg]    = useState("");
  const [successMsg,  setSuccessMsg]  = useState("");
  const [showPreview, setShowPreview] = useState(false);
  const [showQRModal, setShowQRModal] = useState(false);

  useEffect(() => {
    boothsApi.list({ limit: 200 }).then(res => {
      if (res?.success) setBooths(res.data?.booths || res.data || []);
    }).catch(() => {});
  }, []);

  useEffect(() => {
    if (!surveyId) return;
    setLoading(true);
    surveyBuilderApi.get(surveyId).then(res => {
      if (res?.success && res.data) {
        const s = res.data;
        setTitle(s.title || "");
        setDescription({ en: s.descriptionEn || s.description?.en || "", hi: s.descriptionHi || s.description?.hi || "", pa: s.descriptionPa || s.description?.pa || "" });
        setMode(s.mode || "public_qr");
        setPublishFrom(s.publishFrom ? s.publishFrom.slice(0, 16) : "");
        setPublishTo(s.publishTo ? s.publishTo.slice(0, 16) : "");
        setBoothId(s.boothId || "");
        setLocalityId(s.localityId || "");
        setStatus(s.status || "draft");
        setQrToken(s.qrToken || "");
        setQuestions((s.questions || []).map((q, idx) => ({
          ...q,
          orderIndex: q.orderIndex !== undefined ? q.orderIndex : idx,
          label:    { en: q.labelEn    || q.label?.en    || "", hi: q.labelHi    || q.label?.hi    || "", pa: q.labelPa    || q.label?.pa    || "" },
          helpText: { en: q.helpTextEn || q.helpText?.en || "", hi: q.helpTextHi || q.helpText?.hi || "", pa: q.helpTextPa || q.helpText?.pa || "" },
        })));
      } else {
        setErrorMsg(t("surveyBuilder.failedFetch"));
      }
    }).catch(() => setErrorMsg(t("surveyBuilder.failedFetch"))).finally(() => setLoading(false));
  }, [surveyId]);

  const handleAddQuestion = (type = "text") => {
    const n = questions.length + 1;
    const newQ = {
      id: `q_${Date.now()}_${Math.random().toString(36).substr(2, 4)}`,
      orderIndex: questions.length, type,
      label:    { en: `Question ${n}`, hi: `प्रश्न ${n}`, pa: `ਸਵਾਲ ${n}` },
      labelEn:  `Question ${n}`, labelHi: `प्रश्न ${n}`, labelPa: `ਸਵਾਲ ${n}`,
      helpText: { en: "", hi: "", pa: "" },
      isRequired: true,
      options: (type === "single_choice" || type === "multi_choice")
        ? [{ id: "opt_1", value: "yes", label: { en: "Yes", hi: "हाँ", pa: "ਹਾਂ" } }, { id: "opt_2", value: "no", label: { en: "No", hi: "नहीं", pa: "ਨਹੀਂ" } }]
        : [],
      conditionalOnQuestionId: null, conditionalOnValue: null, maxRating: 5,
    };
    setQuestions([...questions, newQ]);
  };

  const handleMoveUp = (idx) => {
    if (idx === 0) return;
    const next = [...questions];
    [next[idx - 1], next[idx]] = [next[idx], next[idx - 1]];
    next.forEach((q, i) => (q.orderIndex = i));
    setQuestions(next);
  };

  const handleMoveDown = (idx) => {
    if (idx === questions.length - 1) return;
    const next = [...questions];
    [next[idx + 1], next[idx]] = [next[idx], next[idx + 1]];
    next.forEach((q, i) => (q.orderIndex = i));
    setQuestions(next);
  };

  const handleDeleteQuestion = (idx) => {
    const next = questions.filter((_, i) => i !== idx);
    next.forEach((q, i) => (q.orderIndex = i));
    setQuestions(next);
  };

  const handleDuplicateQuestion = (idx) => {
    const clone = { ...JSON.parse(JSON.stringify(questions[idx])), id: `q_${Date.now()}_${Math.random().toString(36).substr(2, 4)}`, orderIndex: idx + 1 };
    const next = [...questions];
    next.splice(idx + 1, 0, clone);
    next.forEach((q, i) => (q.orderIndex = i));
    setQuestions(next);
  };

  const buildPayload = () => ({
    title: title.trim(),
    descriptionEn: description.en || "", descriptionHi: description.hi || "", descriptionPa: description.pa || "",
    mode,
    publishFrom: publishFrom ? new Date(publishFrom).toISOString() : null,
    publishTo:   publishTo   ? new Date(publishTo).toISOString()   : null,
    boothId: boothId || null, localityId: localityId || null,
    questions: questions.map((q, i) => ({
      ...q, orderIndex: i,
      labelEn: q.label?.en || q.labelEn || "", labelHi: q.label?.hi || q.labelHi || "", labelPa: q.label?.pa || q.labelPa || "",
      helpTextEn: q.helpText?.en || q.helpTextEn || null, helpTextHi: q.helpText?.hi || q.helpTextHi || null, helpTextPa: q.helpText?.pa || q.helpTextPa || null,
    })),
  });

  const handleSave = async () => {
    if (!title.trim()) { setErrorMsg(t("surveyBuilder.errorRequired")); return; }
    setSaving(true); setErrorMsg(""); setSuccessMsg("");
    try {
      if (surveyId) {
        const res = await surveyBuilderApi.update(surveyId, buildPayload());
        if (res?.success) { setSuccessMsg(t("surveyBuilder.saved")); setTimeout(() => setSuccessMsg(""), 3000); }
        else setErrorMsg(res?.message || t("surveyBuilder.failedSave"));
      } else {
        const res = await surveyBuilderApi.create(buildPayload());
        if (res?.success && res.data) { setSuccessMsg(t("surveyBuilder.saved")); router.push(`/SuperAdmin/surveys/${res.data.id}/edit`); }
        else setErrorMsg(res?.message || t("surveyBuilder.failedSave"));
      }
    } catch (err) { setErrorMsg(err.message || t("surveyBuilder.failedSave")); }
    finally { setSaving(false); }
  };

  const handlePublish = async () => {
    if (!title?.trim() || questions.length === 0) { setErrorMsg(t("surveyBuilder.errorRequired")); return; }
    setPublishing(true); setErrorMsg(""); setSuccessMsg("");
    try {
      let targetId = surveyId;
      if (!targetId) {
        const createRes = await surveyBuilderApi.create(buildPayload());
        if (!createRes?.success || !createRes.data) { setErrorMsg(createRes?.message || t("surveyBuilder.failedSave")); setPublishing(false); return; }
        targetId = createRes.data.id;
      } else {
        await surveyBuilderApi.update(targetId, buildPayload());
      }
      const res = await surveyBuilderApi.publish(targetId);
      if (res?.success && res.data) {
        setStatus("active"); setQrToken(res.data.qrToken);
        setSuccessMsg(t("surveyBuilder.publishSurvey"));
        if (mode === "hybrid" || mode === "public_qr") setShowQRModal(true);
        if (!surveyId) router.push(`/SuperAdmin/surveys/${targetId}/edit`);
      } else {
        setErrorMsg(res?.message || t("surveyBuilder.failedPublish"));
      }
    } catch (err) { setErrorMsg(err.message || t("surveyBuilder.failedPublish")); }
    finally { setPublishing(false); }
  };

  const previewSurveyObj = { id: surveyId, title, descriptionEn: description.en, descriptionHi: description.hi, descriptionPa: description.pa, mode, questions };

  const statusMeta = STATUS_META[status] || STATUS_META.draft;

  if (loading) {
    return (
      <div style={{ padding: "24px 28px", fontFamily: "Inter, ui-sans-serif, system-ui, sans-serif", backgroundColor: "#F4F6F8", minHeight: "100vh", display: "flex", alignItems: "center", justifyContent: "center" }}>
        <div style={{ fontSize: "14px", color: "#667085" }}>{t("surveyBuilder.loading")}</div>
      </div>
    );
  }

  const QUESTION_TYPES = [
    { type: "text",             label: t("surveyBuilder.typeText") },
    { type: "single_choice",    label: t("surveyBuilder.typeSingleChoice") },
    { type: "multi_choice",     label: t("surveyBuilder.typeMultiChoice") },
    { type: "rating",           label: t("surveyBuilder.typeRating") },
    { type: "numeric",          label: t("surveyBuilder.typeNumeric") },
    { type: "date",             label: t("surveyBuilder.typeDate") },
    { type: "file_upload",      label: t("surveyBuilder.typeFileUpload") },
    { type: "consent_checkbox", label: t("surveyBuilder.typeConsent") },
  ];

  const MODES = [
    { val: "public_qr",          title: t("surveyBuilder.modePublicQRFull"),    desc: "Citizens scan printed QR or link anonymously." },
    { val: "volunteer_assisted", title: t("surveyBuilder.modeVolunteerFull"),   desc: "Field volunteers collect answers offline." },
    { val: "hybrid",             title: t("surveyBuilder.modeHybridFull"),      desc: "Public QR and volunteer-assisted enabled." },
  ];

  return (
    <div style={{ padding: isMobile ? "14px 12px" : "24px 28px", fontFamily: "Inter, ui-sans-serif, system-ui, sans-serif", backgroundColor: "#F4F6F8", minHeight: "100vh" }}>

      {/* Header */}
      <div style={{ display: "flex", flexDirection: isMobile ? "column" : "row", alignItems: isMobile ? "stretch" : "center", justifyContent: "space-between", gap: "12px", marginBottom: "20px" }}>
        <div style={{ display: "flex", alignItems: "center", gap: "12px" }}>
          <Link href="/SuperAdmin/surveys" style={{ ...btnSecondary, padding: "8px", flexShrink: 0 }}>
            <ArrowLeft style={{ width: "16px", height: "16px" }} />
          </Link>
          <div>
            <div style={{ display: "flex", alignItems: "center", gap: "8px" }}>
              <h1 style={{ margin: 0, fontSize: isMobile ? "17px" : "21px", fontWeight: "800", color: "#021A32", letterSpacing: "-0.02em" }}>
                {surveyId ? t("surveyBuilder.studioEdit") : t("surveyBuilder.studioNew")}
              </h1>
              <span style={{ fontSize: "11px", fontWeight: "700", padding: "2px 8px", borderRadius: "999px", backgroundColor: statusMeta.bg, color: statusMeta.color, textTransform: "uppercase" }}>
                {status}
              </span>
            </div>
            <div style={{ fontSize: "12px", color: "#667085", marginTop: "2px" }}>
              {t("surveyBuilder.studioTitle")}
            </div>
          </div>
        </div>

        <div style={{ display: "flex", alignItems: "center", gap: "8px", flexWrap: "wrap" }}>
          {status === "active" && qrToken && (
            <button type="button" onClick={() => setShowQRModal(true)} style={{ display: "inline-flex", alignItems: "center", gap: "6px", padding: "8px 14px", borderRadius: "8px", border: "1px solid #BFDBFE", backgroundColor: "#EFF8FF", color: "#0957D0", fontSize: "13px", fontWeight: "600", cursor: "pointer" }}>
              <QrCode style={{ width: "15px", height: "15px" }} /> {t("surveyBuilder.qrKit")}
            </button>
          )}

          <button type="button" onClick={() => setShowPreview(true)} style={btnSecondary}>
            <Eye style={{ width: "15px", height: "15px" }} /> {t("surveyBuilder.preview")}
          </button>

          <button type="button" onClick={handleSave} disabled={saving || publishing} style={{ ...btnPrimary, opacity: saving ? 0.7 : 1 }}>
            <Save style={{ width: "15px", height: "15px" }} />
            {saving ? t("surveyBuilder.saving") : t("surveyBuilder.saveDraft")}
          </button>

          {status !== "active" && (
            <button type="button" onClick={handlePublish} disabled={publishing || saving} style={{ display: "inline-flex", alignItems: "center", gap: "6px", padding: "8px 16px", borderRadius: "8px", border: "none", backgroundColor: "#059669", color: "#fff", fontSize: "13px", fontWeight: "700", cursor: "pointer", opacity: publishing ? 0.7 : 1 }}>
              <Send style={{ width: "15px", height: "15px" }} />
              {publishing ? t("surveyBuilder.saving") : t("surveyBuilder.publishSurvey")}
            </button>
          )}
        </div>
      </div>

      {/* Notifications */}
      {errorMsg && (
        <div style={{ padding: "10px 14px", backgroundColor: "#FEF2F2", border: "1px solid #FECACA", borderRadius: "8px", color: "#B91C1C", fontSize: "13px", marginBottom: "16px", display: "flex", alignItems: "center", gap: "8px" }}>
          <AlertCircle style={{ width: "15px", height: "15px", flexShrink: 0 }} /> {errorMsg}
        </div>
      )}
      {successMsg && (
        <div style={{ padding: "10px 14px", backgroundColor: "#F0FDF4", border: "1px solid #A7F3D0", borderRadius: "8px", color: "#15803D", fontSize: "13px", marginBottom: "16px", display: "flex", alignItems: "center", gap: "8px" }}>
          <CheckCircle2 style={{ width: "15px", height: "15px", flexShrink: 0 }} /> {successMsg}
        </div>
      )}

      {/* Two-column layout */}
      <div style={{ display: "grid", gridTemplateColumns: isMobile ? "1fr" : "1fr 310px", gap: "20px", alignItems: "start" }}>

        {/* ── Left: Metadata + Questions ── */}
        <div>
          {/* Metadata card */}
          <div style={{ backgroundColor: "#fff", border: "1px solid #E4E7EC", borderRadius: "12px", padding: "20px 22px", marginBottom: "16px" }}>
            <div style={{ marginBottom: "16px" }}>
              <label style={{ fontSize: "12px", fontWeight: "700", color: "#344054", display: "block", marginBottom: "6px" }}>
                {t("surveyBuilder.surveyTitleLabel")} <span style={{ color: "#DC2626" }}>*</span>
              </label>
              <input
                type="text"
                value={title}
                onChange={e => setTitle(e.target.value)}
                placeholder="e.g., Clean Water & Infrastructure Survey 2026"
                style={{ ...inputStyle, fontSize: "15px", fontWeight: "600" }}
              />
            </div>
            <TrilingualInput
              label={t("surveyBuilder.descEn").replace(" (English)", "")}
              isTextarea rows={3}
              values={description}
              onChange={setDescription}
              placeholder={{
                en: "Explain the purpose of this survey to citizens or volunteers...",
                hi: "नागरिकों या स्वयंसेवकों को इस सर्वेक्षण के उद्देश्य के बारे में बताएं...",
                pa: "ਨਾਗਰਿਕਾਂ ਜਾਂ ਵਲੰਟੀਅਰਾਂ ਨੂੰ ਇਸ ਸਰਵੇਖਣ ਦੇ ਉਦੇਸ਼ ਬਾਰੇ ਦੱਸੋ...",
              }}
            />
          </div>

          {/* Questions header */}
          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: "12px" }}>
            <h2 style={{ margin: 0, fontSize: "15px", fontWeight: "700", color: "#182230" }}>
              {t("surveyBuilder.questionsSection")} ({questions.length})
            </h2>
            <button type="button" onClick={() => handleAddQuestion("text")} style={{ ...btnPrimary, padding: "6px 14px", fontSize: "12px" }}>
              <Plus style={{ width: "13px", height: "13px" }} /> {t("surveyBuilder.addQuestion")}
            </button>
          </div>

          {/* Question cards / empty state */}
          {questions.length === 0 ? (
            <div style={{ backgroundColor: "#fff", border: "2px dashed #D0D5DD", borderRadius: "12px", padding: "48px 24px", textAlign: "center" }}>
              <Layers style={{ width: "36px", height: "36px", color: "#98A2B3", display: "block", margin: "0 auto 10px" }} />
              <div style={{ fontSize: "14px", fontWeight: "700", color: "#344054", marginBottom: "4px" }}>{t("surveyBuilder.noQuestions")}</div>
              <div style={{ display: "flex", justifyContent: "center", gap: "8px", flexWrap: "wrap", marginTop: "16px" }}>
                {["single_choice", "text", "rating"].map(type => (
                  <button key={type} type="button" onClick={() => handleAddQuestion(type)} style={{ padding: "6px 12px", borderRadius: "6px", border: "1px solid #D0D5DD", backgroundColor: "#F9FAFB", fontSize: "12px", fontWeight: "600", color: "#344054", cursor: "pointer" }}>
                    + {QUESTION_TYPES.find(q => q.type === type)?.label}
                  </button>
                ))}
              </div>
            </div>
          ) : (
            questions.map((q, qIdx) => (
              <QuestionCard
                key={q.id || qIdx}
                question={q} index={qIdx} total={questions.length} allQuestions={questions}
                onChange={updated => { const next = [...questions]; next[qIdx] = updated; setQuestions(next); }}
                onMoveUp={() => handleMoveUp(qIdx)}
                onMoveDown={() => handleMoveDown(qIdx)}
                onDelete={() => handleDeleteQuestion(qIdx)}
                onDuplicate={() => handleDuplicateQuestion(qIdx)}
              />
            ))
          )}

          {/* Quick-add footer */}
          {questions.length > 0 && (
            <div style={{ backgroundColor: "#F9FAFB", border: "1px dashed #D0D5DD", borderRadius: "10px", padding: "12px 16px", display: "flex", alignItems: "center", justifyContent: "space-between", flexWrap: "wrap", gap: "10px", marginTop: "8px" }}>
              <span style={{ fontSize: "12px", fontWeight: "600", color: "#667085" }}>
                {t("surveyBuilder.questionTypesLabel")}
              </span>
              <div style={{ display: "flex", gap: "6px", flexWrap: "wrap" }}>
                {QUESTION_TYPES.map(item => (
                  <button key={item.type} type="button" onClick={() => handleAddQuestion(item.type)} style={{ padding: "4px 10px", borderRadius: "6px", border: "1px solid #D0D5DD", backgroundColor: "#fff", fontSize: "11px", fontWeight: "600", cursor: "pointer", color: "#344054" }}>
                    + {item.label}
                  </button>
                ))}
              </div>
            </div>
          )}
        </div>

        {/* ── Right: Settings panel ── */}
        <div style={{ display: "flex", flexDirection: "column", gap: "14px" }}>

          {/* Distribution Mode */}
          <div style={{ backgroundColor: "#fff", border: "1px solid #E4E7EC", borderRadius: "12px", padding: "18px 20px" }}>
            <div style={{ fontSize: "13px", fontWeight: "700", color: "#021A32", marginBottom: "12px", display: "flex", alignItems: "center", gap: "8px" }}>
              <Settings style={{ width: "15px", height: "15px", color: "#667085" }} />
              {t("surveyBuilder.distributionMode")}
            </div>
            <div style={{ display: "flex", flexDirection: "column", gap: "8px" }}>
              {MODES.map(m => (
                <label key={m.val} style={{ display: "flex", alignItems: "flex-start", gap: "10px", padding: "10px 12px", borderRadius: "8px", border: `1px solid ${mode === m.val ? "#021A32" : "#E4E7EC"}`, backgroundColor: mode === m.val ? "#F9FAFB" : "#fff", cursor: "pointer" }}>
                  <input type="radio" name="survey_mode" value={m.val} checked={mode === m.val} onChange={() => setMode(m.val)} style={{ marginTop: "2px", cursor: "pointer", accentColor: "#021A32" }} />
                  <div>
                    <div style={{ fontSize: "13px", fontWeight: "600", color: "#182230" }}>{m.title}</div>
                    <div style={{ fontSize: "11px", color: "#667085", marginTop: "2px" }}>{m.desc}</div>
                  </div>
                </label>
              ))}
              {(mode === "volunteer_assisted" || mode === "hybrid") && (
                <div style={{ padding: "8px 10px", backgroundColor: "#EFF8FF", border: "1px solid #BFDBFE", borderRadius: "6px", fontSize: "11px", color: "#1D4ED8", lineHeight: 1.5 }}>
                  Survey appears under <strong>Field Surveys</strong> in the mobile app once published.
                </div>
              )}
            </div>
          </div>

          {/* Schedule */}
          <div style={{ backgroundColor: "#fff", border: "1px solid #E4E7EC", borderRadius: "12px", padding: "18px 20px" }}>
            <div style={{ fontSize: "13px", fontWeight: "700", color: "#021A32", marginBottom: "12px", display: "flex", alignItems: "center", gap: "8px" }}>
              <Calendar style={{ width: "15px", height: "15px", color: "#667085" }} />
              {t("surveyBuilder.schedule")}
            </div>
            <div style={{ marginBottom: "12px" }}>
              <label style={{ fontSize: "11px", fontWeight: "700", color: "#667085", display: "block", marginBottom: "4px", textTransform: "uppercase", letterSpacing: "0.04em" }}>
                {t("surveyBuilder.publishFrom")}
              </label>
              <input type="datetime-local" value={publishFrom} onChange={e => setPublishFrom(e.target.value)} style={{ ...inputStyle, fontSize: "12px" }} />
            </div>
            <div>
              <label style={{ fontSize: "11px", fontWeight: "700", color: "#667085", display: "block", marginBottom: "4px", textTransform: "uppercase", letterSpacing: "0.04em" }}>
                {t("surveyBuilder.publishTo")}
              </label>
              <input type="datetime-local" value={publishTo} onChange={e => setPublishTo(e.target.value)} style={{ ...inputStyle, fontSize: "12px" }} />
            </div>
          </div>

          {/* Target Booth */}
          <div style={{ backgroundColor: "#fff", border: "1px solid #E4E7EC", borderRadius: "12px", padding: "18px 20px" }}>
            <div style={{ fontSize: "13px", fontWeight: "700", color: "#021A32", marginBottom: "4px" }}>
              {t("surveyBuilder.targetBooth")}
            </div>
            <p style={{ fontSize: "11px", color: "#667085", margin: "0 0 10px 0" }}>
              Leave empty for entire constituency, or restrict to a specific booth.
            </p>
            <select value={boothId} onChange={e => setBoothId(e.target.value)} style={{ ...inputStyle, fontSize: "12px" }}>
              <option value="">{t("surveyBuilder.selectBooth")}</option>
              {booths.map(b => (
                <option key={b.id} value={b.id}>Booth #{b.boothNumber} — {b.name}</option>
              ))}
            </select>
          </div>
        </div>
      </div>

      {/* Modals */}
      <LivePreviewModal survey={previewSurveyObj} isOpen={showPreview} onClose={() => setShowPreview(false)} />
      <QRDistributionModal survey={{ id: surveyId, title, qrToken }} isOpen={showQRModal} onClose={() => setShowQRModal(false)} />
    </div>
  );
}
