"use client";

import React, { useState, useEffect, useCallback } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Search, MapPin, Users, Building2, ChevronRight, Upload, X, CheckCircle, AlertCircle } from "lucide-react";
import { boothsApi } from "@/lib/api/endpoints";
import { useLanguage } from "@/context/LanguageContext";
import { useLayout } from "@/context/LayoutContext";
import { CONSTITUENCY } from "@/config/constituency";

function cleanStationName(name) {
  if (!name) return "";
  return name
    .replace(/^Polling station in\/serving\s+/i, "")
    .replace(/\s*\(candidate venue not verified\)$/i, "")
    .trim();
}

const PARTY_COLORS = {
  AAP:      "#0284C7",
  BJP:      "#F97316",
  Congress: "#10B981",
  INC:      "#10B981",
  SAD:      "#F59E0B",
  INLD:     "#16A34A",
  BSP:      "#1D4ED8",
  Swing:    "#EC4899",
  Other:    "#94A3B8",
};
function partyColor(party) { return PARTY_COLORS[party] || "#94A3B8"; }

function PartyBreakdownBadges({ partyBreakdown }) {
  if (!partyBreakdown?.length) return <span style={{ fontSize: 11, color: "#CBD5E1" }}>—</span>;
  const top = partyBreakdown.slice(0, 4);
  return (
    <div style={{ display: "flex", flexWrap: "wrap", gap: 4 }}>
      {top.map(({ party, count }) => (
        <span key={party} style={{ display: "inline-flex", alignItems: "center", gap: 3, background: partyColor(party) + "18", color: partyColor(party), fontSize: 10.5, fontWeight: 700, padding: "2px 7px", borderRadius: 999, border: `1px solid ${partyColor(party)}33`, whiteSpace: "nowrap" }}>
          {party} <span style={{ opacity: 0.8 }}>{count.toLocaleString()}</span>
        </span>
      ))}
    </div>
  );
}

const STATUS_MAP = {
  active:        { bg: "#DCFCE7", text: "#15803D", label: "Active" },
  setup_pending: { bg: "#FEF3C7", text: "#B45309", label: "Setup Pending" },
  inactive:      { bg: "#F1F5F9", text: "#64748B", label: "Inactive" },
};

function StatusBadge({ status }) {
  const c = STATUS_MAP[status] || STATUS_MAP.inactive;
  return <span style={{ background: c.bg, color: c.text, fontSize: 11, fontWeight: 600, padding: "2px 9px", borderRadius: 999, flexShrink: 0 }}>{c.label}</span>;
}

function KpiCard({ label, value, sub, color = "#021A32", icon: Icon, bg = "#F8FAFC" }) {
  return (
    <div style={{ background: "#fff", borderRadius: 12, padding: "18px 20px", border: "1px solid #E8EDF2", display: "flex", alignItems: "center", gap: 14 }}>
      <div style={{ width: 42, height: 42, borderRadius: 10, background: bg, display: "flex", alignItems: "center", justifyContent: "center", flexShrink: 0 }}>
        <Icon size={18} color={color} />
      </div>
      <div>
        <div style={{ fontSize: 24, fontWeight: 800, color, lineHeight: 1.1 }}>{typeof value === "number" ? value.toLocaleString() : value}</div>
        <div style={{ fontSize: 12, color: "#64748B", marginTop: 2 }}>{label}</div>
        {sub && <div style={{ fontSize: 11, color: "#94A3B8", marginTop: 1 }}>{sub}</div>}
      </div>
    </div>
  );
}

function BoothCard({ booth }) {
  return (
    <Link href={`/SuperAdmin/booths/${booth.id}`} style={{ textDecoration: "none" }}>
      <div style={{ background: "#fff", border: "1px solid #E8EDF2", borderRadius: 14, padding: 20, cursor: "pointer", height: "100%", display: "flex", flexDirection: "column", gap: 12 }}>
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start" }}>
          <div style={{ width: 48, height: 48, borderRadius: 12, background: "#EFF6FF", display: "flex", alignItems: "center", justifyContent: "center" }}>
            <span style={{ fontSize: 14, fontWeight: 800, color: "#2563EB" }}>#{booth.boothNumber}</span>
          </div>
          <StatusBadge status={booth.status} />
        </div>

        <div>
          <div style={{ fontWeight: 700, color: "#0F172A", fontSize: 14, lineHeight: 1.4 }}>{booth.name}</div>
          {booth.pollingStation && (
            <div style={{ fontSize: 11, color: "#94A3B8", marginTop: 3, display: "flex", alignItems: "center", gap: 3 }}>
              <Building2 size={10} />
              <span style={{ overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>{cleanStationName(booth.pollingStation.name)}</span>
            </div>
          )}
        </div>

        {booth.locality?.name && (
          <div style={{ display: "flex", alignItems: "center", gap: 5, fontSize: 12, color: "#64748B" }}>
            <MapPin size={12} color="#94A3B8" />
            <span>{booth.locality.name}</span>
          </div>
        )}

        <div style={{ marginTop: "auto", display: "flex", justifyContent: "space-between", alignItems: "center", paddingTop: 12, borderTop: "1px solid #F1F5F9" }}>
          <div style={{ display: "flex", alignItems: "center", gap: 4, fontSize: 13 }}>
            <Users size={13} color="#64748B" />
            <span style={{ fontWeight: 700, color: "#334155" }}>{(booth.totalRollVoters || booth.totalVoters || 0).toLocaleString()}</span>
            <span style={{ color: "#94A3B8", fontSize: 12 }}>voters</span>
          </div>
          <span style={{ fontSize: 12, color: "#2563EB", fontWeight: 600 }}>View →</span>
        </div>
      </div>
    </Link>
  );
}

export default function BoothsPage() {
  const { t }  = useLanguage();
  const { isMobile } = useLayout();
  const router = useRouter();

  const [booths, setBooths]         = useState([]);
  const [localities, setLocalities] = useState([]);
  const [loading, setLoading]       = useState(true);
  const [search, setSearch]         = useState("");
  const [localityId, setLocalityId] = useState("");
  const [status, setStatus]         = useState("");
  const [viewMode, setViewMode]     = useState("table");
  const [page, setPage]             = useState(1);
  const [total, setTotal]           = useState(0);
  const [grandTotalRollVoters, setGrandTotalRollVoters] = useState(0);
  const LIMIT = 48;

  // Import modal
  const [importStep, setImportStep]       = useState(null); // null | 'pick' | 'preview' | 'done'
  const [importFile, setImportFile]       = useState(null);
  const [importPreview, setImportPreview] = useState(null);
  const [importResult, setImportResult]  = useState(null);
  const [importLoading, setImportLoading] = useState(false);
  const [importError, setImportError]    = useState("");

  const openImport = () => { setImportStep("pick"); setImportFile(null); setImportPreview(null); setImportResult(null); setImportError(""); };
  const closeImport = () => setImportStep(null);

  const handlePreview = async () => {
    if (!importFile) return;
    setImportLoading(true); setImportError("");
    try {
      const fd = new FormData();
      fd.append("file", importFile);
      fd.append("dryRun", "true");
      const res = await boothsApi.bulkImport(fd);
      if (res?.success) { setImportPreview(res.data); setImportStep("preview"); }
      else setImportError(res?.message || "Preview failed");
    } catch (e) { setImportError(e.message || "Preview failed"); }
    finally { setImportLoading(false); }
  };

  const handleConfirmImport = async () => {
    if (!importFile) return;
    setImportLoading(true); setImportError("");
    try {
      const fd = new FormData();
      fd.append("file", importFile);
      const res = await boothsApi.bulkImport(fd);
      if (res?.success) { setImportResult(res.data); setImportStep("done"); fetchBooths(); }
      else setImportError(res?.message || "Import failed");
    } catch (e) { setImportError(e.message || "Import failed"); }
    finally { setImportLoading(false); }
  };

  const fetchBooths = useCallback(async () => {
    setLoading(true);
    try {
      const params = { page, limit: LIMIT };
      if (search)     params.search     = search;
      if (localityId) params.localityId = localityId;
      if (status)     params.status     = status;
      const res = await boothsApi.list(params);
      if (res?.success) {
        setBooths(res.data.booths || []);
        setTotal(res.data.total || 0);
        if (res.data.grandTotalRollVoters != null) setGrandTotalRollVoters(res.data.grandTotalRollVoters);
      }
    } finally { setLoading(false); }
  }, [page, search, localityId, status]);

  useEffect(() => { boothsApi.listLocalities().then(r => { if (r?.success) setLocalities(r.data.localities || []); }); }, []);
  useEffect(() => { fetchBooths(); }, [fetchBooths]);

  const totalVoters = grandTotalRollVoters || booths.reduce((s, b) => s + (b.totalRollVoters ?? b.totalVoters ?? 0), 0);
  const activeCount = booths.filter(b => b.status === "active").length;
  const pages = Math.ceil(total / LIMIT);

  const th = { padding: "11px 16px", background: "#F8FAFC", fontWeight: 600, color: "#64748B", fontSize: 11.5, textAlign: "left", borderBottom: "2px solid #E8EDF2", whiteSpace: "nowrap" };

  return (
    <div style={{ padding: isMobile ? "16px 12px" : "24px 32px" }}>

      {/* ── Header ── */}
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start", marginBottom: 24, flexWrap: "wrap", gap: 16 }}>
        <div style={{ display: "flex", alignItems: "center", gap: 14 }}>
          <div style={{ width: 42, height: 42, borderRadius: 11, background: "#021A32", display: "flex", alignItems: "center", justifyContent: "center", flexShrink: 0 }}>
            <Building2 size={20} color="#fff" />
          </div>
          <div>
            <h1 style={{ fontSize: 22, fontWeight: 800, color: "#021A32", margin: 0 }}>{t("booths.title") || "Booths"}</h1>
            <p style={{ fontSize: 13, color: "#667085", margin: "2px 0 0" }}>
              {total} booths · {localities.length} localities · Qadian constituency
            </p>
          </div>
        </div>
        <div style={{ display: "flex", gap: 10 }}>
          <button onClick={openImport} style={{ display: "flex", alignItems: "center", gap: 6, padding: "9px 18px", borderRadius: 8, border: "none", background: "#021A32", color: "#fff", fontSize: 13, fontWeight: 600, cursor: "pointer" }}>
            <Upload size={14} /> Import Excel
          </button>
          <Link href="/SuperAdmin/localities" style={{ textDecoration: "none" }}>
            <button style={{ display: "flex", alignItems: "center", gap: 6, padding: "9px 18px", borderRadius: 8, border: "1px solid #E2E8F0", background: "#fff", color: "#334155", fontSize: 13, fontWeight: 600, cursor: "pointer" }}>
              <MapPin size={14} /> {t("nav.localities") || "Localities"}
            </button>
          </Link>
        </div>
      </div>

      {/* ── KPI Cards ── */}
      <div style={{ display: "grid", gridTemplateColumns: isMobile ? "repeat(2, 1fr)" : "repeat(4, 1fr)", gap: 14, marginBottom: 24 }}>
        <KpiCard label="Total Booths"   value={total}        icon={Building2} color="#021A32" bg="#EEF2FF" sub={`${CONSTITUENCY.en.name} constituency`} />
        <KpiCard label="Total Voters"   value={totalVoters}  icon={Users}     color="#2563EB" bg="#EFF6FF" sub="From booth records" />
        <KpiCard label="Active Booths"  value={activeCount}  icon={Building2} color="#15803D" bg="#F0FDF4" sub="Currently operational" />
        <KpiCard label="Localities"     value={localities.length} icon={MapPin} color="#B45309" bg="#FEF3C7" sub="Villages & wards" />
      </div>

      {/* ── Filter Bar ── */}
      <div style={{ background: "#fff", border: "1px solid #E8EDF2", borderRadius: 12, padding: "12px 16px", marginBottom: 20, display: "flex", gap: 10, alignItems: "center", flexWrap: "wrap" }}>
        <div style={{ position: "relative", flex: "1 1 220px" }}>
          <Search size={14} style={{ position: "absolute", left: 10, top: "50%", transform: "translateY(-50%)", color: "#94A3B8" }} />
          <input value={search} onChange={e => { setSearch(e.target.value); setPage(1); }} placeholder="Search booth name or number…"
            style={{ width: "100%", border: "1px solid #E2E8F0", borderRadius: 8, padding: "8px 12px 8px 32px", fontSize: 13, outline: "none", boxSizing: "border-box", color: "#334155" }} />
        </div>
        <select value={localityId} onChange={e => { setLocalityId(e.target.value); setPage(1); }}
          style={{ border: "1px solid #E2E8F0", borderRadius: 8, padding: "8px 12px", fontSize: 13, outline: "none", background: "#fff", color: "#334155", minWidth: 160 }}>
          <option value="">All Localities</option>
          {localities.map(l => <option key={l.id} value={l.id}>{l.name}</option>)}
        </select>
        <select value={status} onChange={e => { setStatus(e.target.value); setPage(1); }}
          style={{ border: "1px solid #E2E8F0", borderRadius: 8, padding: "8px 12px", fontSize: 13, outline: "none", background: "#fff", color: "#334155", minWidth: 140 }}>
          <option value="">All Status</option>
          <option value="active">Active</option>
          <option value="setup_pending">Setup Pending</option>
          <option value="inactive">Inactive</option>
        </select>
        <div style={{ marginLeft: isMobile ? 0 : "auto", display: "flex", gap: 4 }}>
          {[["table", "≡", "Table"], ["grid", "⊞", "Grid"]].map(([mode, icon, label]) => (
            <button key={mode} onClick={() => setViewMode(mode)}
              style={{ padding: "7px 12px", borderRadius: 7, border: "1px solid #E2E8F0", background: viewMode === mode ? "#021A32" : "#fff", color: viewMode === mode ? "#fff" : "#64748B", cursor: "pointer", fontSize: 12, fontWeight: 600, display: "flex", alignItems: "center", gap: 5 }}>
              <span>{icon}</span> {label}
            </button>
          ))}
        </div>
      </div>

      {/* ── Content ── */}
      {loading ? (
        <div style={{ background: "#fff", borderRadius: 14, border: "1px solid #E8EDF2", padding: 60, textAlign: "center", color: "#94A3B8" }}>Loading booths…</div>
      ) : booths.length === 0 ? (
        <div style={{ background: "#fff", borderRadius: 14, border: "1px solid #E8EDF2", padding: 60, textAlign: "center", color: "#94A3B8" }}>No booths found</div>
      ) : viewMode === "table" ? (
        <div style={{ background: "#fff", borderRadius: 14, border: "1px solid #E8EDF2", overflow: "hidden" }}>
          <div style={{ overflowX: "auto" }}>
          <table style={{ width: "100%", minWidth: 720, borderCollapse: "collapse" }}>
            <thead>
              <tr>
                <th style={th}>Booth #</th>
                <th style={th}>Name</th>
                <th style={th}>Locality</th>
                <th style={th}>Polling Station</th>
                <th style={th}>Voters</th>
                <th style={th}>Party Split</th>
                <th style={th}>Status</th>
                <th style={{ ...th, textAlign: "right" }}></th>
              </tr>
            </thead>
            <tbody>
              {booths.map((b, i) => (
                <tr key={b.id}
                  onClick={() => router.push(`/SuperAdmin/booths/${b.id}`)}
                  style={{ background: i % 2 === 0 ? "#fff" : "#FAFBFC", borderBottom: "1px solid #F1F5F9", cursor: "pointer" }}>
                  <td style={{ padding: "12px 16px" }}>
                    <div style={{ width: 36, height: 36, borderRadius: 8, background: "#EFF6FF", display: "flex", alignItems: "center", justifyContent: "center" }}>
                      <span style={{ fontSize: 12, fontWeight: 800, color: "#2563EB" }}>#{b.boothNumber}</span>
                    </div>
                  </td>
                  <td style={{ padding: "12px 16px" }}>
                    <div style={{ fontWeight: 600, color: "#0F172A", fontSize: 13 }}>{b.name}</div>
                  </td>
                  <td style={{ padding: "12px 16px" }}>
                    <div style={{ display: "flex", alignItems: "center", gap: 5, fontSize: 13, color: "#64748B" }}>
                      <MapPin size={12} color="#94A3B8" />
                      {b.locality?.name || "—"}
                    </div>
                  </td>
                  <td style={{ padding: "12px 16px", fontSize: 12, color: "#94A3B8", maxWidth: 200, overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>
                    {cleanStationName(b.pollingStation?.name) || "—"}
                  </td>
                  <td style={{ padding: "12px 16px" }}>
                    <div style={{ display: "flex", alignItems: "center", gap: 4, fontSize: 13 }}>
                      <Users size={12} color="#94A3B8" />
                      <span style={{ fontWeight: 700, color: "#334155" }}>{(b.totalRollVoters ?? b.totalVoters ?? 0).toLocaleString()}</span>
                    </div>
                  </td>
                  <td style={{ padding: "12px 16px", maxWidth: 240 }}>
                    <PartyBreakdownBadges partyBreakdown={b.partyBreakdown} />
                  </td>
                  <td style={{ padding: "12px 16px" }}><StatusBadge status={b.status} /></td>
                  <td style={{ padding: "12px 16px", textAlign: "right" }}>
                    <span style={{ display: "inline-flex", alignItems: "center", gap: 3, fontSize: 12, color: "#2563EB", fontWeight: 600 }}>View <ChevronRight size={13} /></span>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
          </div>
          <div style={{ padding: "10px 16px", borderTop: "1px solid #F1F5F9", display: "flex", justifyContent: "space-between", alignItems: "center", flexWrap: "wrap", gap: 8 }}>
            <span style={{ fontSize: 12, color: "#94A3B8" }}>Showing {booths.length} of {total.toLocaleString()} booths</span>
            {pages > 1 && (
              <div style={{ display: "flex", gap: 4, alignItems: "center" }}>
                <button onClick={() => setPage(p => Math.max(1, p - 1))} disabled={page === 1}
                  style={{ padding: "5px 12px", borderRadius: 7, border: "1px solid #E2E8F0", background: "#fff", color: page === 1 ? "#CBD5E1" : "#334155", cursor: page === 1 ? "not-allowed" : "pointer", fontSize: 12 }}>Prev</button>
                <span style={{ fontSize: 12, color: "#64748B", padding: "0 8px" }}>Page {page} of {pages}</span>
                <button onClick={() => setPage(p => Math.min(pages, p + 1))} disabled={page >= pages}
                  style={{ padding: "5px 12px", borderRadius: 7, border: "1px solid #E2E8F0", background: "#fff", color: page >= pages ? "#CBD5E1" : "#334155", cursor: page >= pages ? "not-allowed" : "pointer", fontSize: 12 }}>Next</button>
              </div>
            )}
          </div>
        </div>
      ) : (
        <>
          <div style={{ display: "grid", gridTemplateColumns: isMobile ? "repeat(auto-fill, minmax(160px, 1fr))" : "repeat(auto-fill, minmax(240px, 1fr))", gap: 16 }}>
            {booths.map(b => <BoothCard key={b.id} booth={b} />)}
          </div>
          {pages > 1 && (
            <div style={{ display: "flex", justifyContent: "center", alignItems: "center", gap: 8, marginTop: 24 }}>
              <button onClick={() => setPage(p => Math.max(1, p - 1))} disabled={page === 1}
                style={{ padding: "7px 16px", borderRadius: 7, border: "1px solid #E2E8F0", background: "#fff", color: page === 1 ? "#CBD5E1" : "#334155", cursor: page === 1 ? "not-allowed" : "pointer", fontSize: 13 }}>Prev</button>
              <span style={{ fontSize: 13, color: "#64748B" }}>Page {page} of {pages}</span>
              <button onClick={() => setPage(p => Math.min(pages, p + 1))} disabled={page >= pages}
                style={{ padding: "7px 16px", borderRadius: 7, border: "1px solid #E2E8F0", background: "#fff", color: page >= pages ? "#CBD5E1" : "#334155", cursor: page >= pages ? "not-allowed" : "pointer", fontSize: 13 }}>Next</button>
            </div>
          )}
        </>
      )}

      {/* ── Import Modal ── */}
      {importStep && (
        <div style={{ position: "fixed", inset: 0, background: "rgba(0,0,0,0.45)", display: "flex", alignItems: "center", justifyContent: "center", zIndex: 999, padding: 16 }}>
          <div style={{ background: "#fff", borderRadius: 16, width: "100%", maxWidth: 540, padding: 28, boxShadow: "0 8px 32px rgba(0,0,0,0.18)" }}>

            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 20 }}>
              <h2 style={{ margin: 0, fontSize: 18, fontWeight: 800, color: "#021A32" }}>
                {importStep === "done" ? "Import Complete" : importStep === "preview" ? "Preview Import" : "Import Booths from Excel"}
              </h2>
              <button onClick={closeImport} style={{ background: "none", border: "none", cursor: "pointer", color: "#64748B" }}><X size={20} /></button>
            </div>

            {importStep === "pick" && (
              <div>
                <p style={{ fontSize: 13, color: "#64748B", marginBottom: 16 }}>
                  Upload your Excel file with columns: <strong>locality_name, booth_number, name, locality_type, latitude, longitude</strong> (and optionally: address, total_voters, status, part_identifier, accessibility_notes).
                </p>
                <label style={{ display: "block", border: "2px dashed #CBD5E1", borderRadius: 10, padding: "28px 20px", textAlign: "center", cursor: "pointer", background: "#F8FAFC" }}>
                  <Upload size={28} color="#94A3B8" style={{ marginBottom: 8 }} />
                  <div style={{ fontSize: 14, fontWeight: 600, color: "#334155" }}>{importFile ? importFile.name : "Click to choose .xlsx file"}</div>
                  <div style={{ fontSize: 12, color: "#94A3B8", marginTop: 4 }}>Only .xlsx files supported</div>
                  <input type="file" accept=".xlsx" style={{ display: "none" }} onChange={e => { setImportFile(e.target.files[0] || null); setImportError(""); }} />
                </label>
                {importError && <div style={{ marginTop: 12, color: "#DC2626", fontSize: 13 }}>{importError}</div>}
                <div style={{ display: "flex", justifyContent: "flex-end", gap: 10, marginTop: 20 }}>
                  <button onClick={closeImport} style={{ padding: "9px 20px", borderRadius: 8, border: "1px solid #E2E8F0", background: "#fff", color: "#64748B", fontSize: 13, fontWeight: 600, cursor: "pointer" }}>Cancel</button>
                  <button onClick={handlePreview} disabled={!importFile || importLoading}
                    style={{ padding: "9px 20px", borderRadius: 8, border: "none", background: importFile ? "#021A32" : "#CBD5E1", color: "#fff", fontSize: 13, fontWeight: 600, cursor: importFile ? "pointer" : "not-allowed" }}>
                    {importLoading ? "Checking…" : "Preview"}
                  </button>
                </div>
              </div>
            )}

            {importStep === "preview" && importPreview && (
              <div>
                <div style={{ display: "flex", gap: 12, marginBottom: 18, flexWrap: "wrap" }}>
                  {[
                    { label: "Total Rows", value: importPreview.total, color: "#021A32" },
                    { label: "Will Insert", value: importPreview.valid, color: "#15803D" },
                    { label: "Skipped (dup)", value: importPreview.skipped, color: "#B45309" },
                    { label: "Errors", value: importPreview.errors?.length || 0, color: "#DC2626" },
                  ].map(({ label, value, color }) => (
                    <div key={label} style={{ flex: 1, minWidth: 100, background: "#F8FAFC", borderRadius: 10, padding: "12px 14px", textAlign: "center", border: "1px solid #E8EDF2" }}>
                      <div style={{ fontSize: 22, fontWeight: 800, color }}>{value}</div>
                      <div style={{ fontSize: 11, color: "#64748B", marginTop: 2 }}>{label}</div>
                    </div>
                  ))}
                </div>

                {importPreview.newLocalities?.length > 0 && (
                  <div style={{ marginBottom: 14, background: "#FFFBEB", border: "1px solid #FDE68A", borderRadius: 8, padding: "10px 14px" }}>
                    <div style={{ fontSize: 12, fontWeight: 700, color: "#B45309", marginBottom: 6 }}>New Localities to be created ({importPreview.newLocalities.length}):</div>
                    <div style={{ fontSize: 12, color: "#78350F" }}>{importPreview.newLocalities.map(l => l.name).join(", ")}</div>
                  </div>
                )}

                {importPreview.errors?.length > 0 && (
                  <div style={{ marginBottom: 14, background: "#FEF2F2", border: "1px solid #FECACA", borderRadius: 8, padding: "10px 14px", maxHeight: 100, overflowY: "auto" }}>
                    <div style={{ fontSize: 12, fontWeight: 700, color: "#DC2626", marginBottom: 6 }}>Errors:</div>
                    {importPreview.errors.map((e, i) => <div key={i} style={{ fontSize: 12, color: "#991B1B" }}>Row {e.row}: {e.error}</div>)}
                  </div>
                )}

                {importPreview.preview?.length > 0 && (
                  <div style={{ border: "1px solid #E8EDF2", borderRadius: 8, overflow: "hidden", maxHeight: 180, overflowY: "auto", marginBottom: 14 }}>
                    <table style={{ width: "100%", borderCollapse: "collapse", fontSize: 12 }}>
                      <thead>
                        <tr style={{ background: "#F8FAFC" }}>
                          <th style={{ padding: "8px 10px", textAlign: "left", color: "#64748B", fontWeight: 600 }}>Booth #</th>
                          <th style={{ padding: "8px 10px", textAlign: "left", color: "#64748B", fontWeight: 600 }}>Name</th>
                          <th style={{ padding: "8px 10px", textAlign: "left", color: "#64748B", fontWeight: 600 }}>Locality</th>
                          <th style={{ padding: "8px 10px", textAlign: "left", color: "#64748B", fontWeight: 600 }}>Status</th>
                        </tr>
                      </thead>
                      <tbody>
                        {importPreview.preview.map((r, i) => (
                          <tr key={i} style={{ borderTop: "1px solid #F1F5F9", background: r.status === "error" ? "#FEF2F2" : r.status === "duplicate" ? "#FFFBEB" : "#fff" }}>
                            <td style={{ padding: "7px 10px" }}>{r.boothNumber}</td>
                            <td style={{ padding: "7px 10px" }}>{r.name}</td>
                            <td style={{ padding: "7px 10px", color: "#64748B" }}>{r.localityRef}</td>
                            <td style={{ padding: "7px 10px" }}>
                              <span style={{ fontSize: 11, fontWeight: 600, color: r.status === "error" ? "#DC2626" : r.status === "duplicate" ? "#B45309" : "#15803D" }}>
                                {r.status === "duplicate" ? "Skip (dup)" : r.status}
                              </span>
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                )}

                {importError && <div style={{ marginBottom: 12, color: "#DC2626", fontSize: 13 }}>{importError}</div>}
                <div style={{ display: "flex", justifyContent: "flex-end", gap: 10 }}>
                  <button onClick={() => setImportStep("pick")} style={{ padding: "9px 20px", borderRadius: 8, border: "1px solid #E2E8F0", background: "#fff", color: "#64748B", fontSize: 13, fontWeight: 600, cursor: "pointer" }}>Back</button>
                  <button onClick={handleConfirmImport} disabled={importLoading || importPreview.valid === 0}
                    style={{ padding: "9px 20px", borderRadius: 8, border: "none", background: importPreview.valid > 0 ? "#021A32" : "#CBD5E1", color: "#fff", fontSize: 13, fontWeight: 600, cursor: importPreview.valid > 0 ? "pointer" : "not-allowed" }}>
                    {importLoading ? "Importing…" : `Import ${importPreview.valid} Booths`}
                  </button>
                </div>
              </div>
            )}

            {importStep === "done" && importResult && (
              <div style={{ textAlign: "center", padding: "10px 0" }}>
                <CheckCircle size={48} color="#15803D" style={{ marginBottom: 14 }} />
                <h3 style={{ fontSize: 20, fontWeight: 800, color: "#021A32", margin: "0 0 8px" }}>Import Successful</h3>
                <p style={{ fontSize: 14, color: "#64748B", margin: "0 0 20px" }}>
                  <strong style={{ color: "#15803D" }}>{importResult.inserted}</strong> booths inserted &nbsp;·&nbsp;
                  <strong style={{ color: "#B45309" }}>{importResult.skipped}</strong> skipped &nbsp;·&nbsp;
                  <strong style={{ color: "#DC2626" }}>{importResult.errors?.length || 0}</strong> errors
                </p>
                <button onClick={closeImport} style={{ padding: "10px 28px", borderRadius: 8, border: "none", background: "#021A32", color: "#fff", fontSize: 14, fontWeight: 700, cursor: "pointer" }}>Done</button>
              </div>
            )}

          </div>
        </div>
      )}

    </div>
  );
}
