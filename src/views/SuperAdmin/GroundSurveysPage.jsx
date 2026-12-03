"use client";

import React, { useState, useEffect, useCallback, useMemo } from "react";
import { useRouter } from "next/navigation";
import {
  Search, FileSpreadsheet, MapPin, Users, CheckCircle2,
  AlertCircle, PlusCircle, RefreshCw, ChevronRight,
} from "lucide-react";
import { surveysApi } from "@/lib/api/endpoints";
import { useLanguage } from "@/context/LanguageContext";
import { useLayout } from "@/context/LayoutContext";

const LIMIT = 25;

function KpiCard({ label, value, color = "#021A32", icon: Icon, bg = "#F8FAFC" }) {
  return (
    <div style={{ background: "#fff", borderRadius: 12, padding: "18px 20px", border: "1px solid #E8EDF2", display: "flex", alignItems: "center", gap: 14 }}>
      <div style={{ width: 42, height: 42, borderRadius: 10, background: bg, display: "flex", alignItems: "center", justifyContent: "center", flexShrink: 0 }}>
        <Icon size={18} color={color} />
      </div>
      <div>
        <div style={{ fontSize: 24, fontWeight: 800, color, lineHeight: 1.1 }}>{typeof value === "number" ? value.toLocaleString() : value}</div>
        <div style={{ fontSize: 12, color: "#64748B", marginTop: 2 }}>{label}</div>
      </div>
    </div>
  );
}

function LinkBadge({ linked, t }) {
  return linked ? (
    <span style={{ display: "inline-flex", alignItems: "center", gap: 4, background: "#DCFCE7", color: "#15803D", fontSize: 11, fontWeight: 600, padding: "2px 9px", borderRadius: 999 }}>
      <CheckCircle2 size={11} /> {t("groundSurveys.linked")}
    </span>
  ) : (
    <span style={{ background: "#FEF3C7", color: "#B45309", fontSize: 11, fontWeight: 600, padding: "2px 9px", borderRadius: 999 }}>
      {t("groundSurveys.unlinked")}
    </span>
  );
}

function SurveyCard({ survey, onClick, t }) {
  const isLinked = Boolean(survey.localityId && survey.boothId);
  return (
    <div onClick={onClick}
      style={{ background: "#fff", border: "1px solid #E8EDF2", borderRadius: 14, padding: 20, cursor: "pointer", height: "100%", display: "flex", flexDirection: "column", gap: 12 }}>
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start", gap: 8 }}>
        <div style={{ fontWeight: 700, color: "#0F172A", fontSize: 14, lineHeight: 1.4 }}>
          {survey.villageName || survey.gramPanchayat || t("groundSurveys.unnamedVillage")}
        </div>
        <LinkBadge linked={isLinked} t={t} />
      </div>
      <div style={{ display: "flex", flexDirection: "column", gap: 5, fontSize: 12, color: "#64748B" }}>
        <div style={{ display: "flex", alignItems: "center", gap: 5 }}><MapPin size={12} color="#94A3B8" /><span>{t("groundSurveys.fields.block")}: {survey.block || "—"}</span></div>
        <div><span style={{ fontWeight: 600, color: "#475569" }}>{t("groundSurveys.fields.boothNumber")}: </span>{survey.boothNumber || "—"}</div>
      </div>
      <div style={{ marginTop: "auto", display: "flex", justifyContent: "space-between", alignItems: "center", paddingTop: 12, borderTop: "1px solid #F1F5F9" }}>
        <div style={{ display: "flex", alignItems: "center", gap: 4, fontSize: 13 }}>
          <Users size={13} color="#64748B" /><span style={{ fontWeight: 700, color: "#334155" }}>{(survey.totalVoters || 0).toLocaleString()}</span>
        </div>
        <span style={{ fontSize: 12, color: "#2563EB", fontWeight: 600 }}>{t("groundSurveys.view")} →</span>
      </div>
    </div>
  );
}

export default function GroundSurveysPage() {
  const { t } = useLanguage();
  const { isMobile } = useLayout();
  const router = useRouter();

  const [surveys, setSurveys] = useState([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch]   = useState("");
  const [localityFilter, setLocalityFilter] = useState("");
  const [boothFilter, setBoothFilter]       = useState("");
  const [viewMode, setViewMode] = useState("table");
  const [page, setPage] = useState(1);

  const fetchSurveys = useCallback(async () => {
    setLoading(true);
    try {
      const res = await surveysApi.list();
      if (res?.success) setSurveys(Array.isArray(res.data) ? res.data : []);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => { fetchSurveys(); }, [fetchSurveys]);

  // Reset to first page whenever filters change
  useEffect(() => { setPage(1); }, [search, localityFilter, boothFilter]);

  // Unique locality options derived from the loaded surveys
  const localityOptions = useMemo(() => {
    const map = new Map();
    surveys.forEach((s) => {
      if (s.localityId && !map.has(s.localityId)) {
        map.set(s.localityId, s.locality?.name || s.villageName || s.localityId);
      }
    });
    return Array.from(map, ([id, name]) => ({ id, name })).sort((a, b) => a.name.localeCompare(b.name));
  }, [surveys]);

  // Booth options, narrowed to the selected locality when one is chosen
  const boothOptions = useMemo(() => {
    const map = new Map();
    surveys.forEach((s) => {
      if (!s.boothId) return;
      if (localityFilter && String(s.localityId) !== String(localityFilter)) return;
      if (!map.has(s.boothId)) {
        map.set(s.boothId, s.booth?.boothNumber || s.boothNumber || s.boothId);
      }
    });
    return Array.from(map, ([id, number]) => ({ id, number }))
      .sort((a, b) => String(a.number).localeCompare(String(b.number), undefined, { numeric: true }));
  }, [surveys, localityFilter]);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return surveys.filter((s) => {
      if (localityFilter && String(s.localityId) !== String(localityFilter)) return false;
      if (boothFilter && String(s.boothId) !== String(boothFilter)) return false;
      if (!q) return true;
      return (
        (s.villageName && s.villageName.toLowerCase().includes(q)) ||
        (s.gramPanchayat && s.gramPanchayat.toLowerCase().includes(q)) ||
        (s.boothNumber && s.boothNumber.toString().includes(q)) ||
        (s.block && s.block.toLowerCase().includes(q)) ||
        (s.sourceFile && s.sourceFile.toLowerCase().includes(q))
      );
    });
  }, [surveys, search, localityFilter, boothFilter]);

  const stats = useMemo(() => {
    const linked = surveys.filter((s) => s.localityId && s.boothId).length;
    const voters = surveys.reduce((a, s) => a + (s.totalVoters || 0), 0);
    return { total: surveys.length, linked, unlinked: surveys.length - linked, voters };
  }, [surveys]);

  const pages = Math.max(1, Math.ceil(filtered.length / LIMIT));
  const pageItems = filtered.slice((page - 1) * LIMIT, page * LIMIT);
  const rangeStart = filtered.length === 0 ? 0 : (page - 1) * LIMIT + 1;
  const rangeEnd = Math.min(page * LIMIT, filtered.length);

  const selectStyle = { border: "1px solid #E2E8F0", borderRadius: 8, padding: "8px 12px", fontSize: 13, outline: "none", background: "#fff", color: "#334155", minWidth: 160 };
  const th = { padding: "11px 16px", background: "#F8FAFC", fontWeight: 600, color: "#64748B", fontSize: 11.5, textAlign: "left", borderBottom: "2px solid #E8EDF2", whiteSpace: "nowrap" };

  const Pagination = () => (
    <div style={{ padding: "10px 16px", borderTop: "1px solid #F1F5F9", display: "flex", justifyContent: "space-between", alignItems: "center", flexWrap: "wrap", gap: 8 }}>
      <span style={{ fontSize: 12, color: "#94A3B8" }}>
        {t("groundSurveys.showing")} {rangeStart}–{rangeEnd} {t("groundSurveys.of")} {filtered.length.toLocaleString()} {t("groundSurveys.reports")}
      </span>
      {pages > 1 && (
        <div style={{ display: "flex", gap: 4, alignItems: "center" }}>
          <button onClick={() => setPage((p) => Math.max(1, p - 1))} disabled={page === 1}
            style={{ padding: "5px 12px", borderRadius: 7, border: "1px solid #E2E8F0", background: "#fff", color: page === 1 ? "#CBD5E1" : "#334155", cursor: page === 1 ? "not-allowed" : "pointer", fontSize: 12 }}>Prev</button>
          <span style={{ fontSize: 12, color: "#64748B", padding: "0 8px" }}>{t("groundSurveys.page")} {page} {t("groundSurveys.of")} {pages}</span>
          <button onClick={() => setPage((p) => Math.min(pages, p + 1))} disabled={page >= pages}
            style={{ padding: "5px 12px", borderRadius: 7, border: "1px solid #E2E8F0", background: "#fff", color: page >= pages ? "#CBD5E1" : "#334155", cursor: page >= pages ? "not-allowed" : "pointer", fontSize: 12 }}>Next</button>
        </div>
      )}
    </div>
  );

  return (
    <div style={{ padding: isMobile ? "16px" : "24px 28px", minHeight: "100%" }}>
      {/* Header */}
      <div style={{ display: "flex", flexWrap: "wrap", gap: 12, justifyContent: "space-between", alignItems: "flex-start", marginBottom: 20 }}>
        <div>
          <div style={{ fontSize: 12, fontWeight: 600, color: "#94A3B8", textTransform: "uppercase", letterSpacing: 0.5 }}>{t("groundSurveys.breadcrumb")}</div>
          <h1 style={{ fontSize: 22, fontWeight: 800, color: "#0F172A", margin: "2px 0 0" }}>{t("groundSurveys.title")}</h1>
          <p style={{ fontSize: 13, color: "#64748B", margin: "4px 0 0" }}>{t("groundSurveys.subtitle")}</p>
        </div>
        <div style={{ display: "flex", gap: 10 }}>
          <button onClick={fetchSurveys}
            style={{ display: "flex", alignItems: "center", gap: 6, padding: "9px 14px", borderRadius: 8, fontSize: 13, fontWeight: 600, cursor: "pointer", background: "#fff", color: "#475569", border: "1px solid #E2E8F0" }}>
            <RefreshCw size={14} className={loading ? "animate-spin" : ""} /> {t("groundSurveys.refresh")}
          </button>
          <button onClick={() => router.push("/SuperAdmin/ground-surveys/new")}
            style={{ display: "flex", alignItems: "center", gap: 6, padding: "9px 16px", borderRadius: 8, fontSize: 13, fontWeight: 700, cursor: "pointer", background: "#2563EB", color: "#fff", border: "none" }}>
            <PlusCircle size={15} /> {t("groundSurveys.addNew")}
          </button>
        </div>
      </div>

      {/* KPI cards */}
      <div style={{ display: "grid", gridTemplateColumns: isMobile ? "1fr 1fr" : "repeat(4, 1fr)", gap: 14, marginBottom: 20 }}>
        <KpiCard label={t("groundSurveys.stats.total")}    value={stats.total}    icon={FileSpreadsheet} color="#2563EB" bg="#EFF6FF" />
        <KpiCard label={t("groundSurveys.stats.linked")}   value={stats.linked}   icon={CheckCircle2}    color="#15803D" bg="#DCFCE7" />
        <KpiCard label={t("groundSurveys.stats.unlinked")} value={stats.unlinked} icon={AlertCircle}     color="#B45309" bg="#FEF3C7" />
        <KpiCard label={t("groundSurveys.stats.voters")}   value={stats.voters}   icon={Users}           color="#021A32" bg="#F8FAFC" />
      </div>

      {/* Filter bar */}
      <div style={{ background: "#fff", border: "1px solid #E8EDF2", borderRadius: 12, padding: "12px 16px", marginBottom: 18, display: "flex", gap: 10, alignItems: "center", flexWrap: "wrap" }}>
        <div style={{ position: "relative", flex: "1 1 220px" }}>
          <Search size={14} style={{ position: "absolute", left: 10, top: "50%", transform: "translateY(-50%)", color: "#94A3B8" }} />
          <input value={search} onChange={(e) => setSearch(e.target.value)} placeholder={t("groundSurveys.searchPlaceholder")}
            style={{ width: "100%", border: "1px solid #E2E8F0", borderRadius: 8, padding: "8px 12px 8px 32px", fontSize: 13, outline: "none", boxSizing: "border-box", color: "#334155" }} />
        </div>
        <select value={localityFilter} onChange={(e) => { setLocalityFilter(e.target.value); setBoothFilter(""); }} style={selectStyle}>
          <option value="">{t("groundSurveys.allLocalities")}</option>
          {localityOptions.map((l) => <option key={l.id} value={l.id}>{l.name}</option>)}
        </select>
        <select value={boothFilter} onChange={(e) => setBoothFilter(e.target.value)} style={selectStyle}>
          <option value="">{t("groundSurveys.allBooths")}</option>
          {boothOptions.map((b) => <option key={b.id} value={b.id}>{b.number}</option>)}
        </select>
        <div style={{ marginLeft: isMobile ? 0 : "auto", display: "flex", gap: 4 }}>
          {[["table", "≡", t("groundSurveys.viewTable")], ["grid", "⊞", t("groundSurveys.viewGrid")]].map(([mode, icon, label]) => (
            <button key={mode} onClick={() => setViewMode(mode)}
              style={{ padding: "7px 12px", borderRadius: 7, border: "1px solid #E2E8F0", background: viewMode === mode ? "#021A32" : "#fff", color: viewMode === mode ? "#fff" : "#64748B", cursor: "pointer", fontSize: 12, fontWeight: 600, display: "flex", alignItems: "center", gap: 5 }}>
              <span>{icon}</span> {label}
            </button>
          ))}
        </div>
      </div>

      {/* Content */}
      {loading ? (
        <div style={{ background: "#fff", borderRadius: 14, border: "1px solid #E8EDF2", padding: 60, textAlign: "center", color: "#94A3B8", fontSize: 13 }}>{t("groundSurveys.loading")}</div>
      ) : filtered.length === 0 ? (
        <div style={{ background: "#fff", borderRadius: 14, border: "1px solid #E8EDF2", padding: 60, textAlign: "center", color: "#94A3B8", fontSize: 13 }}>{t("groundSurveys.noResults")}</div>
      ) : viewMode === "table" ? (
        <div style={{ background: "#fff", borderRadius: 14, border: "1px solid #E8EDF2", overflow: "hidden" }}>
          <div style={{ overflowX: "auto" }}>
            <table style={{ width: "100%", minWidth: 760, borderCollapse: "collapse" }}>
              <thead>
                <tr>
                  <th style={th}>{t("groundSurveys.colVillage")}</th>
                  <th style={th}>{t("groundSurveys.fields.block")}</th>
                  <th style={th}>{t("groundSurveys.fields.boothNumber")}</th>
                  <th style={th}>{t("groundSurveys.linkedLocality")}</th>
                  <th style={th}>{t("groundSurveys.fields.totalVoters")}</th>
                  <th style={th}>{t("groundSurveys.colStatus")}</th>
                  <th style={{ ...th, textAlign: "right" }}></th>
                </tr>
              </thead>
              <tbody>
                {pageItems.map((s, i) => (
                  <tr key={s.id} onClick={() => router.push(`/SuperAdmin/ground-surveys/${s.id}`)}
                    style={{ background: i % 2 === 0 ? "#fff" : "#FAFBFC", borderBottom: "1px solid #F1F5F9", cursor: "pointer" }}>
                    <td style={{ padding: "12px 16px", fontWeight: 600, color: "#0F172A", fontSize: 13 }}>{s.villageName || s.gramPanchayat || t("groundSurveys.unnamedVillage")}</td>
                    <td style={{ padding: "12px 16px", fontSize: 13, color: "#64748B" }}>{s.block || "—"}</td>
                    <td style={{ padding: "12px 16px", fontSize: 13, color: "#334155", fontWeight: 600 }}>{s.boothNumber || "—"}</td>
                    <td style={{ padding: "12px 16px", fontSize: 13, color: "#64748B" }}>
                      <div style={{ display: "flex", alignItems: "center", gap: 5 }}><MapPin size={12} color="#94A3B8" />{s.locality?.name || "—"}</div>
                    </td>
                    <td style={{ padding: "12px 16px" }}>
                      <div style={{ display: "flex", alignItems: "center", gap: 4, fontSize: 13 }}>
                        <Users size={12} color="#94A3B8" /><span style={{ fontWeight: 700, color: "#334155" }}>{(s.totalVoters || 0).toLocaleString()}</span>
                      </div>
                    </td>
                    <td style={{ padding: "12px 16px" }}><LinkBadge linked={Boolean(s.localityId && s.boothId)} t={t} /></td>
                    <td style={{ padding: "12px 16px", textAlign: "right" }}>
                      <span style={{ display: "inline-flex", alignItems: "center", gap: 3, fontSize: 12, color: "#2563EB", fontWeight: 600 }}>{t("groundSurveys.view")} <ChevronRight size={13} /></span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <Pagination />
        </div>
      ) : (
        <>
          <div style={{ display: "grid", gridTemplateColumns: isMobile ? "1fr" : "repeat(auto-fill, minmax(240px, 1fr))", gap: 16 }}>
            {pageItems.map((s) => (
              <SurveyCard key={s.id} survey={s} t={t} onClick={() => router.push(`/SuperAdmin/ground-surveys/${s.id}`)} />
            ))}
          </div>
          <div style={{ background: "#fff", borderRadius: 12, border: "1px solid #E8EDF2", marginTop: 16 }}>
            <Pagination />
          </div>
        </>
      )}
    </div>
  );
}
