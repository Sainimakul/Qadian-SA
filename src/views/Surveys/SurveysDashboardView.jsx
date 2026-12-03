"use client";

import React, { useState, useEffect, useCallback } from "react";
import Link from "next/link";
import {
  Search, Plus, QrCode, BarChart2, Edit2, Trash2,
  Archive, RefreshCw, Send, FileQuestion, Layers,
  CheckSquare, Users,
} from "lucide-react";
import { surveyBuilderApi } from "@/lib/api";
import { useLayout } from "@/context/LayoutContext";
import { useLanguage } from "@/context/LanguageContext";
import QRDistributionModal from "./components/QRDistributionModal";
import ConfirmModal from "@/components/ui/ConfirmModal";

// ── Shared UI ─────────────────────────────────────────────────────────────────
function StatusBadge({ status, t }) {
  const META = {
    active: { label: t("surveyBuilder.statusActive"), color: "#059669", bg: "#ECFDF3" },
    draft:  { label: t("surveyBuilder.statusDraft"),  color: "#d97706", bg: "#FFF7ED" },
    closed: { label: t("surveyBuilder.statusClosed"), color: "#667085", bg: "#F9FAFB" },
  };
  const m = META[status] || META.draft;
  return (
    <span style={{ fontSize: "11px", fontWeight: "700", color: m.color, backgroundColor: m.bg, padding: "2px 8px", borderRadius: "999px" }}>
      {m.label}
    </span>
  );
}

function ModeBadge({ mode, t }) {
  const META = {
    public_qr:          { label: t("surveyBuilder.modePublicQR"),  color: "#0957D0", bg: "#EFF8FF" },
    volunteer_assisted: { label: t("surveyBuilder.modeVolunteer"), color: "#7c3aed", bg: "#F5F3FF" },
    hybrid:             { label: t("surveyBuilder.modeHybrid"),    color: "#0d9488", bg: "#F0FDFA" },
  };
  const m = META[mode] || META.public_qr;
  return (
    <span style={{ fontSize: "11px", fontWeight: "700", color: m.color, backgroundColor: m.bg, padding: "2px 8px", borderRadius: "999px" }}>
      {m.label}
    </span>
  );
}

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

const inputStyle = {
  width: "100%", padding: "8px 12px", border: "1px solid #D0D5DD", borderRadius: "8px",
  fontSize: "13px", color: "#182230", backgroundColor: "#fff", outline: "none",
  boxSizing: "border-box",
};
const btnPrimary = {
  display: "inline-flex", alignItems: "center", gap: "6px", padding: "8px 18px",
  backgroundColor: "#021A32", color: "#fff", border: "none", borderRadius: "8px",
  fontSize: "13px", fontWeight: "600", cursor: "pointer",
};
const btnSecondary = {
  display: "inline-flex", alignItems: "center", gap: "6px", padding: "8px 14px",
  backgroundColor: "#fff", color: "#344054", border: "1px solid #D0D5DD", borderRadius: "8px",
  fontSize: "13px", fontWeight: "600", cursor: "pointer",
};

const STATUS_COLORS = {
  active: { color: "#059669", bg: "#ECFDF3" },
  draft:  { color: "#d97706", bg: "#FFF7ED" },
  closed: { color: "#667085", bg: "#F9FAFB" },
};
const MODE_COLORS = {
  public_qr:          { color: "#0957D0", bg: "#EFF8FF" },
  volunteer_assisted: { color: "#7c3aed", bg: "#F5F3FF" },
  hybrid:             { color: "#0d9488", bg: "#F0FDFA" },
};

// ── Main Page ─────────────────────────────────────────────────────────────────
export default function SurveysDashboardView() {
  const { isMobile } = useLayout();
  const { t } = useLanguage();

  const [surveys,          setSurveys]          = useState([]);
  const [loading,          setLoading]          = useState(true);
  const [search,           setSearch]           = useState("");
  const [fStatus,          setFStatus]          = useState("");
  const [fMode,            setFMode]            = useState("");
  const [err,              setErr]              = useState("");
  const [actionLoading,    setActionLoading]    = useState(false);
  const [selectedQRSurvey, setSelectedQRSurvey] = useState(null);
  const [surveyToClose,    setSurveyToClose]    = useState(null);
  const [surveyToDelete,   setSurveyToDelete]   = useState(null);

  const fetchSurveys = useCallback(async () => {
    setLoading(true);
    setErr("");
    const params = {};
    if (fStatus) params.status = fStatus;
    if (fMode)   params.mode   = fMode;
    if (search.trim()) params.search = search.trim();
    const res = await surveyBuilderApi.list(params);
    if (res?.success) setSurveys(res.data?.surveys || []);
    else setErr(res?.message || t("surveyBuilder.failedLoad"));
    setLoading(false);
  }, [fStatus, fMode, search]);

  useEffect(() => { fetchSurveys(); }, [fetchSurveys]);

  const handlePublish = async (survey) => {
    setActionLoading(true);
    setErr("");
    const res = await surveyBuilderApi.publish(survey.id);
    if (res?.success) {
      await fetchSurveys();
      if (survey.mode === "public_qr" || survey.mode === "hybrid") {
        setSelectedQRSurvey({ ...survey, qrToken: res.data?.qrToken });
      }
    } else {
      setErr(res?.message || t("surveyBuilder.failedPublish"));
    }
    setActionLoading(false);
  };

  const confirmClose = async () => {
    if (!surveyToClose) return;
    setActionLoading(true);
    const res = await surveyBuilderApi.close(surveyToClose.id);
    if (res?.success) { setSurveyToClose(null); fetchSurveys(); }
    else setErr(res?.message || t("surveyBuilder.failedClose"));
    setActionLoading(false);
  };

  const confirmDelete = async () => {
    if (!surveyToDelete) return;
    setActionLoading(true);
    const res = await surveyBuilderApi.delete(surveyToDelete.id);
    if (res?.success) { setSurveyToDelete(null); fetchSurveys(); }
    else setErr(res?.message || t("surveyBuilder.failedDelete"));
    setActionLoading(false);
  };

  const totalSurveys   = surveys.length;
  const activeCount    = surveys.filter(s => s.status === "active").length;
  const draftCount     = surveys.filter(s => s.status === "draft").length;
  const totalResponses = surveys.reduce((n, s) => n + (s.responseCount || 0), 0);

  const statusFilters = [
    { val: "",       label: t("surveyBuilder.allStatuses") },
    { val: "active", label: t("surveyBuilder.statusActive") },
    { val: "draft",  label: t("surveyBuilder.statusDraft") },
    { val: "closed", label: t("surveyBuilder.statusClosed") },
  ];

  const modeFilters = [
    { val: "",                   label: t("surveyBuilder.allModes") },
    { val: "public_qr",          label: t("surveyBuilder.modePublicQR") },
    { val: "volunteer_assisted", label: t("surveyBuilder.modeVolunteer") },
    { val: "hybrid",             label: t("surveyBuilder.modeHybrid") },
  ];

  const filtered = surveys.filter(s => {
    if (fStatus && s.status !== fStatus) return false;
    if (fMode   && s.mode   !== fMode)   return false;
    if (search && !`${s.title} ${s.descriptionEn || ""}`.toLowerCase().includes(search.toLowerCase())) return false;
    return true;
  });

  return (
    <div style={{ padding: isMobile ? "14px 12px" : "24px 28px", fontFamily: "Inter, ui-sans-serif, system-ui, sans-serif", backgroundColor: "#F4F6F8", minHeight: "100vh" }}>

      {/* Header */}
      <div style={{ display: "flex", flexDirection: isMobile ? "column" : "row", alignItems: isMobile ? "stretch" : "flex-start", justifyContent: "space-between", gap: isMobile ? "12px" : "16px", marginBottom: isMobile ? "16px" : "20px" }}>
        <div>
          <h1 style={{ margin: 0, fontSize: isMobile ? "18px" : "22px", fontWeight: "800", color: "#021A32", letterSpacing: "-0.02em" }}>
            {t("surveyBuilder.title")}
          </h1>
          <p style={{ margin: "4px 0 0", fontSize: isMobile ? "12px" : "13px", color: "#667085" }}>
            {t("surveyBuilder.subtitle")}
          </p>
        </div>
        <div style={{ display: "flex", gap: "8px", width: isMobile ? "100%" : "auto" }}>
          <button onClick={fetchSurveys} style={{ ...btnSecondary, flex: isMobile ? "0 0 auto" : "none" }}>
            <RefreshCw style={{ width: "13px", height: "13px" }} />
          </button>
          <Link href="/SuperAdmin/surveys/new" style={{ ...btnPrimary, flex: isMobile ? "1 1 auto" : "none", justifyContent: "center", textDecoration: "none" }}>
            <Plus style={{ width: "14px", height: "14px" }} /> {t("surveyBuilder.newSurvey")}
          </Link>
        </div>
      </div>

      {/* Stat cards */}
      <div style={{ display: "grid", gridTemplateColumns: isMobile ? "repeat(2, 1fr)" : "repeat(4, 1fr)", gap: isMobile ? "8px" : "12px", marginBottom: isMobile ? "16px" : "20px" }}>
        <StatCard icon={<Layers />}       label={t("surveyBuilder.statTotal")}     value={totalSurveys}                   color="#0957D0" bg="#EFF8FF" />
        <StatCard icon={<CheckSquare />}  label={t("surveyBuilder.statActive")}    value={activeCount}                    color="#059669" bg="#ECFDF3" />
        <StatCard icon={<FileQuestion />} label={t("surveyBuilder.statDrafts")}    value={draftCount}                     color="#d97706" bg="#FFF7ED" />
        <StatCard icon={<Users />}        label={t("surveyBuilder.statResponses")} value={totalResponses.toLocaleString()} color="#7c3aed" bg="#F5F3FF" />
      </div>

      {/* Error */}
      {err && (
        <div style={{ padding: "10px 14px", backgroundColor: "#FEF2F2", color: "#DC2626", borderRadius: "8px", fontSize: "13px", marginBottom: "14px" }}>
          {err}
        </div>
      )}

      {/* Filter bar */}
      <div style={{ display: "flex", alignItems: "center", gap: "8px", marginBottom: "14px", flexWrap: "wrap" }}>
        <div style={{ position: "relative", flex: isMobile ? "1 1 100%" : "1 1 220px" }}>
          <Search style={{ position: "absolute", left: "10px", top: "50%", transform: "translateY(-50%)", width: "14px", height: "14px", color: "#98A2B3" }} />
          <input value={search} onChange={e => setSearch(e.target.value)} style={{ ...inputStyle, paddingLeft: "32px" }} placeholder={t("surveyBuilder.searchPlaceholder")} />
        </div>

        <div style={{ display: "flex", gap: "4px", flexWrap: "wrap" }}>
          {statusFilters.map(sf => {
            const active = fStatus === sf.val;
            const m = sf.val ? STATUS_COLORS[sf.val] : null;
            return (
              <button key={sf.val} onClick={() => setFStatus(sf.val)} style={{ padding: "7px 12px", borderRadius: "8px", border: `1px solid ${active ? (m?.color ?? "#021A32") : "#D0D5DD"}`, backgroundColor: active ? (m?.bg ?? "#021A32") : "#fff", color: active ? (m?.color ?? "#fff") : "#344054", fontSize: "12px", fontWeight: "600", cursor: "pointer", whiteSpace: "nowrap" }}>
                {sf.label}
              </button>
            );
          })}
        </div>

        <div style={{ display: "flex", gap: "4px", flexWrap: "wrap" }}>
          {modeFilters.map(mf => {
            const active = fMode === mf.val;
            const m = mf.val ? MODE_COLORS[mf.val] : null;
            return (
              <button key={mf.val} onClick={() => setFMode(mf.val)} style={{ padding: "7px 12px", borderRadius: "8px", border: `1px solid ${active ? (m?.color ?? "#021A32") : "#D0D5DD"}`, backgroundColor: active ? (m?.bg ?? "#021A32") : "#fff", color: active ? (m?.color ?? "#fff") : "#344054", fontSize: "12px", fontWeight: "600", cursor: "pointer", whiteSpace: "nowrap" }}>
                {mf.label}
              </button>
            );
          })}
        </div>
      </div>

      {/* Table */}
      <div style={{ backgroundColor: "#fff", borderRadius: "14px", border: "1px solid #E4E7EC", overflow: "hidden" }}>
        <div style={{ overflowX: "auto", width: "100%", WebkitOverflowScrolling: "touch" }}>
          <table style={{ width: "100%", minWidth: isMobile ? "700px" : "100%", borderCollapse: "collapse" }}>
            <thead>
              <tr style={{ backgroundColor: "#F9FAFB", borderBottom: "1px solid #F2F4F7" }}>
                {[t("surveyBuilder.colSurvey"), t("surveyBuilder.colMode"), t("surveyBuilder.colQuestions"), t("surveyBuilder.colStatus"), t("surveyBuilder.colResponses"), t("surveyBuilder.colPublished"), ""].map(h => (
                  <th key={h} style={{ padding: "10px 16px", textAlign: "left", fontSize: "11px", fontWeight: "700", color: "#98A2B3", textTransform: "uppercase", letterSpacing: "0.05em", whiteSpace: "nowrap" }}>{h}</th>
                ))}
              </tr>
            </thead>
            <tbody>
              {loading ? (
                <tr>
                  <td colSpan={7} style={{ padding: "48px", textAlign: "center", color: "#98A2B3", fontSize: "13px" }}>
                    {t("surveyBuilder.loading")}
                  </td>
                </tr>
              ) : filtered.length === 0 ? (
                <tr>
                  <td colSpan={7} style={{ padding: "48px 20px", textAlign: "center" }}>
                    <FileQuestion style={{ width: "36px", height: "36px", color: "#D0D5DD", display: "block", margin: "0 auto 10px" }} />
                    <div style={{ fontSize: "14px", fontWeight: "700", color: "#344054" }}>{t("surveyBuilder.noSurveys")}</div>
                    <div style={{ fontSize: "12px", color: "#98A2B3", marginTop: "4px" }}>
                      {search || fStatus || fMode ? t("surveyBuilder.tryFilters") : t("surveyBuilder.createFirst")}
                    </div>
                  </td>
                </tr>
              ) : filtered.map((s, i) => (
                <tr
                  key={s.id}
                  style={{ borderBottom: i < filtered.length - 1 ? "1px solid #F9FAFB" : "none" }}
                  onMouseEnter={e => e.currentTarget.style.backgroundColor = "#FAFAFA"}
                  onMouseLeave={e => e.currentTarget.style.backgroundColor = ""}
                >
                  <td style={{ padding: "13px 16px", maxWidth: "280px" }}>
                    <div style={{ fontSize: "13px", fontWeight: "700", color: "#182230", overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>
                      {s.title}
                    </div>
                    {(s.descriptionEn || s.descriptionHi || s.descriptionPa) && (
                      <div style={{ fontSize: "11px", color: "#98A2B3", marginTop: "2px", overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>
                        {s.descriptionEn || s.descriptionHi || s.descriptionPa}
                      </div>
                    )}
                    {s.booth && (
                      <div style={{ fontSize: "11px", color: "#0957D0", marginTop: "3px" }}>
                        Booth #{s.booth.boothNumber} · {s.booth.name}
                      </div>
                    )}
                  </td>
                  <td style={{ padding: "13px 16px" }}>
                    <ModeBadge mode={s.mode} t={t} />
                  </td>
                  <td style={{ padding: "13px 16px", fontSize: "14px", fontWeight: "700", color: "#021A32" }}>
                    {s.questions?.length ?? s.questionCount ?? 0}
                  </td>
                  <td style={{ padding: "13px 16px" }}>
                    <StatusBadge status={s.status} t={t} />
                  </td>
                  <td style={{ padding: "13px 16px" }}>
                    <div style={{ fontSize: "15px", fontWeight: "800", color: "#021A32" }}>
                      {(s.responseCount || 0).toLocaleString()}
                    </div>
                    <div style={{ fontSize: "11px", color: "#98A2B3" }}>{t("surveyBuilder.responsesLabel")}</div>
                  </td>
                  <td style={{ padding: "13px 16px", fontSize: "12px", color: "#667085", whiteSpace: "nowrap" }}>
                    {s.publishFrom ? new Date(s.publishFrom).toLocaleDateString() : "—"}
                    {s.publishTo && (
                      <div style={{ color: "#98A2B3", marginTop: "2px" }}>
                        {t("surveyBuilder.until")} {new Date(s.publishTo).toLocaleDateString()}
                      </div>
                    )}
                  </td>
                  <td style={{ padding: "13px 16px" }}>
                    <div style={{ display: "flex", alignItems: "center", gap: "5px" }}>
                      <Link href={`/SuperAdmin/surveys/${s.id}/results`} style={{ ...btnSecondary, padding: "5px 10px", fontSize: "12px", textDecoration: "none" }}>
                        <BarChart2 style={{ width: "13px", height: "13px", color: "#0957D0" }} /> {t("surveyBuilder.btnResults")}
                      </Link>

                      {s.status === "active" && s.qrToken && (
                        <button onClick={() => setSelectedQRSurvey(s)} style={{ ...btnSecondary, padding: "5px 8px" }}>
                          <QrCode style={{ width: "13px", height: "13px" }} />
                        </button>
                      )}

                      {s.status === "draft" && (
                        <button onClick={() => handlePublish(s)} disabled={actionLoading} style={{ display: "inline-flex", alignItems: "center", gap: "4px", padding: "5px 10px", backgroundColor: "#ECFDF3", color: "#059669", border: "1px solid #A7F3D0", borderRadius: "8px", fontSize: "12px", fontWeight: "600", cursor: "pointer" }}>
                          <Send style={{ width: "11px", height: "11px" }} /> {t("surveyBuilder.btnPublish")}
                        </button>
                      )}

                      <Link href={`/SuperAdmin/surveys/${s.id}/edit`} style={{ ...btnSecondary, padding: "5px 8px", textDecoration: "none" }}>
                        <Edit2 style={{ width: "13px", height: "13px" }} />
                      </Link>

                      {s.status === "active" && (
                        <button onClick={() => setSurveyToClose(s)} title={t("surveyBuilder.btnClose")} style={{ display: "inline-flex", alignItems: "center", padding: "5px 8px", backgroundColor: "#FFF7ED", color: "#d97706", border: "1px solid #FDE68A", borderRadius: "8px", cursor: "pointer" }}>
                          <Archive style={{ width: "13px", height: "13px" }} />
                        </button>
                      )}

                      {s.status === "draft" && (s.responseCount || 0) === 0 && (
                        <button onClick={() => setSurveyToDelete(s)} style={{ display: "inline-flex", alignItems: "center", padding: "5px 8px", backgroundColor: "#FEF2F2", color: "#DC2626", border: "1px solid #FECACA", borderRadius: "8px", cursor: "pointer" }}>
                          <Trash2 style={{ width: "13px", height: "13px" }} />
                        </button>
                      )}
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {/* Modals */}
      <ConfirmModal
        isOpen={Boolean(surveyToClose)}
        title={t("surveyBuilder.closeTitle")}
        message={`"${surveyToClose?.title}" — ${t("surveyBuilder.closeMsg")}`}
        confirmText={t("surveyBuilder.btnClose")}
        cancelText={t("surveyBuilder.cancel")}
        confirmVariant="warning"
        loading={actionLoading}
        onClose={() => !actionLoading && setSurveyToClose(null)}
        onConfirm={confirmClose}
      />
      <ConfirmModal
        isOpen={Boolean(surveyToDelete)}
        title={t("surveyBuilder.deleteTitle")}
        message={`"${surveyToDelete?.title}" — ${t("surveyBuilder.deleteMsg")}`}
        confirmText={t("surveyBuilder.btnDelete")}
        cancelText={t("surveyBuilder.cancel")}
        confirmVariant="danger"
        loading={actionLoading}
        onClose={() => !actionLoading && setSurveyToDelete(null)}
        onConfirm={confirmDelete}
      />
      {selectedQRSurvey && (
        <QRDistributionModal
          survey={selectedQRSurvey}
          isOpen={Boolean(selectedQRSurvey)}
          onClose={() => setSelectedQRSurvey(null)}
        />
      )}
    </div>
  );
}
