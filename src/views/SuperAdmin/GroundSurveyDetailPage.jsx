"use client";

import React, { useState, useEffect, useCallback } from "react";
import { useParams, useRouter } from "next/navigation";
import {
  ChevronRight, MapPin, Users, Edit, Phone, CheckCircle2,
  AlertCircle, RefreshCw, ArrowLeft,
} from "lucide-react";
import { surveysApi } from "@/lib/api/endpoints";
import { useLanguage } from "@/context/LanguageContext";
import { useLayout } from "@/context/LayoutContext";
import { BASIC_FIELDS, TABLE_SECTIONS, LIST_SECTIONS } from "@/views/SuperAdmin/groundSurveySchema";

function Card({ title, children }) {
  return (
    <div style={{ background: "#fff", borderRadius: 12, border: "1px solid #E8EDF2", overflow: "hidden", marginBottom: 16 }}>
      <div style={{ padding: "12px 16px", borderBottom: "1px solid #F1F5F9" }}>
        <span style={{ fontWeight: 700, fontSize: 13.5, color: "#0F172A" }}>{title}</span>
      </div>
      <div style={{ padding: 16 }}>{children}</div>
    </div>
  );
}

function EmptyNote({ text }) {
  return <p style={{ fontSize: 12, color: "#94A3B8", fontStyle: "italic", margin: 0 }}>{text}</p>;
}

function SectionTable({ section, rows, t }) {
  if (!rows || rows.length === 0) return <EmptyNote text={t("groundSurveys.none")} />;
  return (
    <div style={{ overflowX: "auto" }}>
      <table style={{ width: "100%", borderCollapse: "collapse", fontSize: 13 }}>
        <thead>
          <tr style={{ background: "#F8FAFC" }}>
            {section.columns.map((c) => (
              <th key={c.field} style={{ textAlign: "left", padding: "8px 10px", fontWeight: 700, color: "#475569", borderBottom: "1px solid #E8EDF2", whiteSpace: "nowrap" }}>
                {t(`groundSurveys.fields.${c.labelKey}`)}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {rows.map((row, i) => (
            <tr key={i} style={{ borderBottom: "1px solid #F1F5F9" }}>
              {section.columns.map((c) => {
                const val = row[c.field];
                const isPhone = c.field === "mobile";
                return (
                  <td key={c.field} style={{ padding: "8px 10px", color: "#334155", verticalAlign: "top" }}>
                    {val === "" || val === undefined || val === null ? (
                      <span style={{ color: "#CBD5E1" }}>—</span>
                    ) : isPhone ? (
                      <a href={`tel:${val}`} style={{ color: "#2563EB", display: "inline-flex", alignItems: "center", gap: 4, textDecoration: "none" }}>
                        <Phone size={11} />{val}
                      </a>
                    ) : (
                      String(val)
                    )}
                  </td>
                );
              })}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

function BulletList({ items, t }) {
  if (!items || items.length === 0) return <EmptyNote text={t("groundSurveys.none")} />;
  return (
    <div style={{ display: "flex", flexDirection: "column", gap: 6 }}>
      {items.map((item, i) => (
        <div key={i} style={{ display: "flex", gap: 8, fontSize: 13, lineHeight: 1.5, color: "#334155" }}>
          <span style={{ fontWeight: 700, color: "#2563EB" }}>{i + 1}.</span>
          <span style={{ whiteSpace: "pre-line" }}>{typeof item === "string" ? item : JSON.stringify(item)}</span>
        </div>
      ))}
    </div>
  );
}

export default function GroundSurveyDetailPage() {
  const { t } = useLanguage();
  const { isMobile } = useLayout();
  const params = useParams();
  const router = useRouter();
  const id = params?.id;

  const [survey, setSurvey] = useState(null);
  const [loading, setLoading] = useState(true);

  const fetchDetail = useCallback(async () => {
    if (!id) return;
    setLoading(true);
    try {
      const res = await surveysApi.get(id);
      if (res?.success) setSurvey(res.data);
      else setSurvey(null);
    } finally {
      setLoading(false);
    }
  }, [id]);

  useEffect(() => { fetchDetail(); }, [fetchDetail]);

  if (loading) {
    return (
      <div style={{ display: "flex", flexDirection: "column", alignItems: "center", justifyContent: "center", height: "60vh" }}>
        <RefreshCw size={28} className="animate-spin" color="#94A3B8" />
        <p style={{ fontSize: 13, color: "#64748B", marginTop: 10 }}>{t("groundSurveys.loading")}</p>
      </div>
    );
  }

  if (!survey) {
    return (
      <div style={{ padding: 28 }}>
        <button onClick={() => router.push("/SuperAdmin/ground-surveys")} style={{ display: "inline-flex", alignItems: "center", gap: 6, color: "#2563EB", background: "none", border: "none", fontSize: 13, fontWeight: 600, cursor: "pointer", marginBottom: 16 }}>
          <ArrowLeft size={14} /> {t("groundSurveys.backToList")}
        </button>
        <div style={{ textAlign: "center", padding: "60px 0", background: "#fff", borderRadius: 12, border: "1px solid #E8EDF2", color: "#64748B", fontSize: 13 }}>
          {t("groundSurveys.notFound")}
        </div>
      </div>
    );
  }

  const isLinked = Boolean(survey.localityId && survey.boothId);

  return (
    <div style={{ padding: isMobile ? "16px" : "24px 28px" }}>
      {/* Breadcrumb */}
      <div style={{ display: "flex", alignItems: "center", gap: 6, fontSize: 12, color: "#94A3B8", marginBottom: 12 }}>
        <span style={{ cursor: "pointer", color: "#2563EB" }} onClick={() => router.push("/SuperAdmin/ground-surveys")}>
          {t("groundSurveys.breadcrumb")}
        </span>
        <ChevronRight size={13} />
        <span style={{ color: "#64748B" }}>{survey.villageName || t("groundSurveys.unnamedVillage")}</span>
      </div>

      {/* Title bar */}
      <div style={{ display: "flex", flexWrap: "wrap", gap: 12, justifyContent: "space-between", alignItems: "center", marginBottom: 20 }}>
        <div>
          <div style={{ display: "flex", alignItems: "center", gap: 10, flexWrap: "wrap" }}>
            <h1 style={{ fontSize: 22, fontWeight: 800, color: "#0F172A", margin: 0 }}>
              {survey.villageName || t("groundSurveys.unnamedVillage")}
            </h1>
            {isLinked ? (
              <span style={{ display: "inline-flex", alignItems: "center", gap: 4, background: "#DCFCE7", color: "#15803D", fontSize: 11, fontWeight: 600, padding: "3px 10px", borderRadius: 999 }}>
                <CheckCircle2 size={12} /> {t("groundSurveys.linked")}
              </span>
            ) : (
              <span style={{ display: "inline-flex", alignItems: "center", gap: 4, background: "#FEF3C7", color: "#B45309", fontSize: 11, fontWeight: 600, padding: "3px 10px", borderRadius: 999 }}>
                <AlertCircle size={12} /> {t("groundSurveys.unlinked")}
              </span>
            )}
          </div>
          <div style={{ display: "flex", gap: 16, marginTop: 6, fontSize: 13, color: "#64748B", flexWrap: "wrap" }}>
            <span style={{ display: "inline-flex", alignItems: "center", gap: 4 }}><MapPin size={13} /> {t("groundSurveys.fields.boothNumber")}: {survey.boothNumber || "—"}</span>
            <span style={{ display: "inline-flex", alignItems: "center", gap: 4 }}><Users size={13} /> {(survey.totalVoters || 0).toLocaleString()}</span>
          </div>
        </div>
        <button
          onClick={() => router.push(`/SuperAdmin/ground-surveys/${id}/edit`)}
          style={{ display: "flex", alignItems: "center", gap: 6, padding: "9px 16px", borderRadius: 8, fontSize: 13, fontWeight: 700, cursor: "pointer", background: "#2563EB", color: "#fff", border: "none" }}
        >
          <Edit size={14} /> {t("groundSurveys.edit")}
        </button>
      </div>

      {/* Basic info */}
      <Card title={t("groundSurveys.sections.basicInfo")}>
        <div style={{ display: "grid", gridTemplateColumns: isMobile ? "1fr" : "repeat(auto-fill, minmax(220px, 1fr))", gap: 12 }}>
          {BASIC_FIELDS.map((f) => (
            <div key={f.field}>
              <div style={{ fontSize: 11, fontWeight: 600, color: "#94A3B8", textTransform: "uppercase", letterSpacing: 0.3 }}>
                {t(`groundSurveys.fields.${f.labelKey}`)}
              </div>
              <div style={{ fontSize: 14, color: "#0F172A", fontWeight: 600, marginTop: 2 }}>
                {f.type === "number"
                  ? (survey[f.field] ? Number(survey[f.field]).toLocaleString() : "—")
                  : (survey[f.field] || "—")}
              </div>
            </div>
          ))}
          <div>
            <div style={{ fontSize: 11, fontWeight: 600, color: "#94A3B8", textTransform: "uppercase", letterSpacing: 0.3 }}>{t("groundSurveys.linkedLocality")}</div>
            <div style={{ fontSize: 14, color: "#0F172A", fontWeight: 600, marginTop: 2 }}>{survey.locality?.name || "—"}</div>
          </div>
          <div>
            <div style={{ fontSize: 11, fontWeight: 600, color: "#94A3B8", textTransform: "uppercase", letterSpacing: 0.3 }}>{t("groundSurveys.linkedBooth")}</div>
            <div style={{ fontSize: 14, color: "#0F172A", fontWeight: 600, marginTop: 2 }}>
              {survey.booth ? `${survey.booth.boothNumber || ""} ${survey.booth.name ? `(${survey.booth.name})` : ""}`.trim() : "—"}
            </div>
          </div>
        </div>
      </Card>

      {/* Free-text list sections */}
      {LIST_SECTIONS.map((s) => (
        <Card key={s.key} title={t(`groundSurveys.sections.${s.titleKey}`)}>
          <BulletList items={survey[s.key]} t={t} />
        </Card>
      ))}

      {/* Tabular sections */}
      {TABLE_SECTIONS.map((s) => (
        <Card key={s.key} title={t(`groundSurveys.sections.${s.titleKey}`)}>
          <SectionTable section={s} rows={survey[s.key]} t={t} />
        </Card>
      ))}

      {/* Strategic assessment */}
      <Card title={t("groundSurveys.sections.strategicAssessment")}>
        {survey.strategicAssessment
          ? <div style={{ fontSize: 13, lineHeight: 1.6, color: "#334155", whiteSpace: "pre-line" }}>{survey.strategicAssessment}</div>
          : <EmptyNote text={t("groundSurveys.none")} />}
      </Card>
    </div>
  );
}
