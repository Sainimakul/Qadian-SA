"use client";

import React, { useState, useEffect } from "react";
import Link from "next/link";
import {
  ArrowLeft, ShieldAlert, BarChart2, Users,
  CheckCircle, Star, RefreshCw,
} from "lucide-react";
import { surveyBuilderApi } from "@/lib/api";
import { useLayout } from "@/context/LayoutContext";
import { useLanguage } from "@/context/LanguageContext";

function StatCard({ icon, label, value, color, bg }) {
  return (
    <div style={{ backgroundColor: "#fff", borderRadius: "12px", border: "1px solid #E4E7EC", padding: "16px 18px", display: "flex", alignItems: "flex-start", gap: "12px" }}>
      <div style={{ width: "38px", height: "38px", borderRadius: "10px", backgroundColor: bg, display: "flex", alignItems: "center", justifyContent: "center", flexShrink: 0 }}>
        {React.cloneElement(icon, { style: { width: "18px", height: "18px", color } })}
      </div>
      <div>
        <div style={{ fontSize: "10px", color: "#98A2B3", fontWeight: "700", textTransform: "uppercase", letterSpacing: "0.05em" }}>{label}</div>
        <div style={{ fontSize: "26px", fontWeight: "800", color: "#021A32", lineHeight: 1.1 }}>{value}</div>
      </div>
    </div>
  );
}

const STATUS_META = {
  active: { color: "#059669", bg: "#ECFDF3" },
  draft:  { color: "#d97706", bg: "#FFF7ED" },
  closed: { color: "#667085", bg: "#F9FAFB" },
};

const btnSecondary = {
  display: "inline-flex", alignItems: "center", gap: "6px", padding: "8px 14px",
  backgroundColor: "#fff", color: "#344054", border: "1px solid #D0D5DD", borderRadius: "8px",
  fontSize: "13px", fontWeight: "600", cursor: "pointer",
};

export default function SurveyResultsView({ surveyId }) {
  const { isMobile } = useLayout();
  const { t } = useLanguage();

  const [data,       setData]       = useState(null);
  const [surveyMeta, setSurveyMeta] = useState(null);
  const [loading,    setLoading]    = useState(true);
  const [errorMsg,   setErrorMsg]   = useState("");
  const [lang,       setLang]       = useState("en");

  const fetchResults = async () => {
    setLoading(true);
    setErrorMsg("");
    try {
      const [resResults, resSurvey] = await Promise.all([
        surveyBuilderApi.getResults(surveyId),
        surveyBuilderApi.get(surveyId),
      ]);
      if (resResults?.success) setData(resResults.data);
      else setErrorMsg(resResults?.message || t("surveyBuilder.failedResults"));
      if (resSurvey?.success) setSurveyMeta(resSurvey.data);
    } catch (err) {
      setErrorMsg(err.message || t("surveyBuilder.failedResults"));
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => { if (surveyId) fetchResults(); }, [surveyId]);

  const getLabel = (obj) => {
    if (!obj) return "";
    if (typeof obj === "string") return obj;
    return obj[lang] || obj.en || Object.values(obj)[0] || "";
  };

  if (loading) {
    return (
      <div style={{ padding: "24px 28px", fontFamily: "Inter, ui-sans-serif, system-ui, sans-serif", backgroundColor: "#F4F6F8", minHeight: "100vh", display: "flex", alignItems: "center", justifyContent: "center" }}>
        <div style={{ fontSize: "14px", color: "#667085" }}>{t("surveyBuilder.loading")}</div>
      </div>
    );
  }

  const isSuppressed = data?.isSuppressed;
  const statusMeta   = STATUS_META[surveyMeta?.status] || STATUS_META.closed;

  const LANGS = [
    { code: "en", label: t("surveyBuilder.langEn") },
    { code: "hi", label: t("surveyBuilder.langHi") },
    { code: "pa", label: t("surveyBuilder.langPa") },
  ];

  return (
    <div style={{ padding: isMobile ? "14px 12px" : "24px 28px", fontFamily: "Inter, ui-sans-serif, system-ui, sans-serif", backgroundColor: "#F4F6F8", minHeight: "100vh" }}>

      {/* Header */}
      <div style={{ display: "flex", flexDirection: isMobile ? "column" : "row", alignItems: isMobile ? "stretch" : "center", justifyContent: "space-between", gap: "12px", marginBottom: "20px" }}>
        <div style={{ display: "flex", alignItems: "center", gap: "12px" }}>
          <Link href="/SuperAdmin/surveys" style={{ ...btnSecondary, padding: "8px", flexShrink: 0, textDecoration: "none" }}>
            <ArrowLeft style={{ width: "16px", height: "16px" }} />
          </Link>
          <div>
            <div style={{ display: "flex", alignItems: "center", gap: "8px" }}>
              <h1 style={{ margin: 0, fontSize: isMobile ? "17px" : "21px", fontWeight: "800", color: "#021A32", letterSpacing: "-0.02em" }}>
                {surveyMeta?.title || t("surveyBuilder.resultsTitle")}
              </h1>
              {surveyMeta?.status && (
                <span style={{ fontSize: "11px", fontWeight: "700", padding: "2px 8px", borderRadius: "999px", backgroundColor: statusMeta.bg, color: statusMeta.color, textTransform: "uppercase" }}>
                  {surveyMeta.status}
                </span>
              )}
            </div>
            <div style={{ fontSize: "12px", color: "#667085", marginTop: "2px" }}>
              {t("surveyBuilder.resultsSubtitle")}
            </div>
          </div>
        </div>

        <div style={{ display: "flex", alignItems: "center", gap: "8px" }}>
          <button onClick={fetchResults} style={btnSecondary}>
            <RefreshCw style={{ width: "13px", height: "13px" }} />
          </button>
          {/* Language switcher */}
          <div style={{ display: "flex", alignItems: "center", gap: "2px", backgroundColor: "#F2F4F7", padding: "3px", borderRadius: "8px", border: "1px solid #E4E7EC" }}>
            {LANGS.map(l => (
              <button key={l.code} type="button" onClick={() => setLang(l.code)} style={{ border: "none", backgroundColor: lang === l.code ? "#021A32" : "transparent", color: lang === l.code ? "#fff" : "#667085", fontSize: "12px", fontWeight: lang === l.code ? "700" : "500", padding: "5px 12px", borderRadius: "6px", cursor: "pointer", transition: "all 0.15s" }}>
                {l.label}
              </button>
            ))}
          </div>
        </div>
      </div>

      {/* Error */}
      {errorMsg && (
        <div style={{ padding: "10px 14px", backgroundColor: "#FEF2F2", color: "#DC2626", borderRadius: "8px", fontSize: "13px", marginBottom: "16px" }}>
          {errorMsg}
        </div>
      )}

      {/* Privacy suppression */}
      {isSuppressed && (
        <div style={{ backgroundColor: "#FFFBEB", border: "2px solid #FCD34D", borderRadius: "14px", padding: "18px 20px", marginBottom: "20px", display: "flex", alignItems: "flex-start", gap: "14px" }}>
          <ShieldAlert style={{ width: "26px", height: "26px", color: "#D97706", flexShrink: 0, marginTop: "2px" }} />
          <div>
            <div style={{ fontSize: "15px", fontWeight: "700", color: "#92400E", marginBottom: "4px" }}>
              {t("surveyBuilder.privacySuppressed")}
            </div>
            <p style={{ fontSize: "13px", color: "#78350F", margin: "0 0 8px 0", lineHeight: 1.5 }}>
              This survey has <strong>{data?.totalResponses}</strong> response(s). Aggregate breakdowns are suppressed until a minimum of <strong>5 responses</strong> are collected to protect citizen anonymity.
            </p>
            <div style={{ fontSize: "12px", color: "#92400E", display: "inline-flex", alignItems: "center", gap: "6px", backgroundColor: "#FEF3C7", padding: "4px 10px", borderRadius: "6px" }}>
              Required: 5 &bull; Current: {data?.totalResponses}
            </div>
          </div>
        </div>
      )}

      {/* Stat cards */}
      <div style={{ display: "grid", gridTemplateColumns: isMobile ? "repeat(2, 1fr)" : "repeat(4, 1fr)", gap: isMobile ? "8px" : "12px", marginBottom: "20px" }}>
        <StatCard icon={<BarChart2 />}   label={t("surveyBuilder.resultStatResponses")} value={data?.totalResponses ?? 0}                                           color="#0957D0" bg="#EFF8FF" />
        <StatCard icon={<Users />}       label="Public QR"                               value={isSuppressed ? "—" : (data?.respondentTypeBreakdown?.citizen ?? 0)}  color="#0957D0" bg="#EFF8FF" />
        <StatCard icon={<CheckCircle />} label="Volunteer"                               value={isSuppressed ? "—" : (data?.respondentTypeBreakdown?.volunteer ?? 0)} color="#7c3aed" bg="#F5F3FF" />
        <StatCard icon={<Star />}        label={t("surveyBuilder.resultStatAvgRating")}  value={isSuppressed ? "—" : (data?.overallRatingAverage ?? "N/A")}           color="#d97706" bg="#FFF7ED" />
      </div>

      {/* Question results */}
      {!isSuppressed && data?.questions && data.questions.length > 0 && (
        <div style={{ display: "flex", flexDirection: "column", gap: "14px" }}>
          {data.questions.map((q, idx) => (
            <div key={q.questionId || idx} style={{ backgroundColor: "#fff", border: "1px solid #E4E7EC", borderRadius: "12px", padding: "18px 20px" }}>
              {/* Question header */}
              <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start", gap: "12px", marginBottom: "14px" }}>
                <div>
                  <span style={{ fontSize: "10px", fontWeight: "700", color: "#98A2B3", textTransform: "uppercase", letterSpacing: "0.05em" }}>
                    {t("surveyBuilder.colQuestion")} {idx + 1} &bull; {q.type.replace(/_/g, " ")}
                  </span>
                  <h3 style={{ fontSize: "15px", fontWeight: "700", color: "#182230", margin: "4px 0 0 0" }}>
                    {getLabel(q.label)}
                  </h3>
                </div>
                <span style={{ fontSize: "11px", color: "#667085", backgroundColor: "#F9FAFB", border: "1px solid #E4E7EC", padding: "4px 8px", borderRadius: "6px", whiteSpace: "nowrap", flexShrink: 0 }}>
                  {q.totalAnswered} {t("surveyBuilder.responsesLabel")}
                </span>
              </div>

              {/* Single / multi choice */}
              {(q.type === "single_choice" || q.type === "multi_choice") && (
                <div style={{ display: "flex", flexDirection: "column", gap: "10px" }}>
                  {(q.breakdown || []).map(opt => (
                    <div key={opt.id || opt.value}>
                      <div style={{ display: "flex", justifyContent: "space-between", fontSize: "13px", marginBottom: "4px" }}>
                        <span style={{ fontWeight: "600", color: "#344054" }}>{getLabel(opt.label)}</span>
                        <span style={{ fontWeight: "700", color: "#021A32" }}>{opt.count} ({opt.percentage}%)</span>
                      </div>
                      <div style={{ width: "100%", height: "8px", borderRadius: "6px", backgroundColor: "#F2F4F7", overflow: "hidden" }}>
                        <div style={{ width: `${Math.min(100, Math.max(0, opt.percentage))}%`, height: "100%", borderRadius: "6px", backgroundColor: "#021A32", transition: "width 0.4s ease" }} />
                      </div>
                    </div>
                  ))}
                </div>
              )}

              {/* Rating */}
              {q.type === "rating" && (
                <div>
                  <div style={{ display: "flex", alignItems: "center", gap: "14px", marginBottom: "16px" }}>
                    <div style={{ fontSize: "36px", fontWeight: "900", color: "#D97706" }}>{q.ratingAverage}</div>
                    <div>
                      <div style={{ display: "flex", gap: "4px" }}>
                        {Array.from({ length: 5 }).map((_, sIdx) => (
                          <Star key={sIdx} style={{ width: "18px", height: "18px" }} fill={sIdx + 1 <= Math.round(q.ratingAverage) ? "#F59E0B" : "transparent"} color={sIdx + 1 <= Math.round(q.ratingAverage) ? "#F59E0B" : "#D0D5DD"} />
                        ))}
                      </div>
                      <div style={{ fontSize: "11px", color: "#667085", marginTop: "2px" }}>Average out of 5 stars</div>
                    </div>
                  </div>
                  <div style={{ display: "flex", flexDirection: "column", gap: "6px" }}>
                    {Object.entries(q.distribution || {}).map(([starKey, count]) => {
                      const pct = q.totalAnswered > 0 ? ((count / q.totalAnswered) * 100).toFixed(1) : 0;
                      return (
                        <div key={starKey} style={{ display: "flex", alignItems: "center", gap: "10px", fontSize: "12px" }}>
                          <span style={{ width: "46px", color: "#667085" }}>{starKey} ★</span>
                          <div style={{ flex: 1, height: "7px", backgroundColor: "#F2F4F7", borderRadius: "4px", overflow: "hidden" }}>
                            <div style={{ width: `${pct}%`, height: "100%", backgroundColor: "#F59E0B" }} />
                          </div>
                          <span style={{ width: "56px", textAlign: "right", fontWeight: "600", color: "#344054" }}>{count} ({pct}%)</span>
                        </div>
                      );
                    })}
                  </div>
                </div>
              )}

              {/* Numeric */}
              {q.type === "numeric" && (
                <div style={{ display: "flex", gap: "12px" }}>
                  {[["Average", q.numericAverage], ["Min", q.numericMin], ["Max", q.numericMax]].map(([lbl, val]) => (
                    <div key={lbl} style={{ padding: "12px 16px", backgroundColor: "#F9FAFB", border: "1px solid #E4E7EC", borderRadius: "8px", flex: 1 }}>
                      <div style={{ fontSize: "10px", color: "#98A2B3", fontWeight: "700", textTransform: "uppercase", letterSpacing: "0.05em" }}>{lbl}</div>
                      <div style={{ fontSize: "22px", fontWeight: "800", color: "#021A32", marginTop: "2px" }}>{val}</div>
                    </div>
                  ))}
                </div>
              )}

              {/* Consent */}
              {q.type === "consent_checkbox" && (
                <div style={{ padding: "12px 14px", backgroundColor: "#F0FDF4", border: "1px solid #A7F3D0", borderRadius: "8px" }}>
                  <div style={{ fontSize: "13px", color: "#166534" }}>
                    <strong>{q.consentedCount}</strong> of <strong>{q.totalAnswered}</strong> respondents ({q.consentedPercentage}%) acknowledged this consent.
                  </div>
                </div>
              )}

              {/* Text / file */}
              {(q.type === "text" || q.type === "file_upload") && (
                <div style={{ fontSize: "13px", color: "#667085" }}>
                  {q.totalAnswered} {t("surveyBuilder.responsesLabel")} recorded for this question.
                </div>
              )}
            </div>
          ))}
        </div>
      )}

      {/* Empty results state */}
      {!isSuppressed && (!data?.questions || data.questions.length === 0) && (
        <div style={{ backgroundColor: "#fff", border: "1px solid #E4E7EC", borderRadius: "14px", padding: "60px 20px", textAlign: "center" }}>
          <BarChart2 style={{ width: "40px", height: "40px", color: "#D0D5DD", display: "block", margin: "0 auto 12px" }} />
          <div style={{ fontSize: "15px", fontWeight: "700", color: "#344054" }}>{t("surveyBuilder.noResultsYet")}</div>
        </div>
      )}
    </div>
  );
}
