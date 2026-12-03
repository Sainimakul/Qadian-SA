"use client";

import React, { useState, useEffect } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Search, MapPin, Users, Building2, ChevronRight } from "lucide-react";
import { boothsApi } from "@/lib/api/endpoints";
import { useLanguage } from "@/context/LanguageContext";
import { useLayout } from "@/context/LayoutContext";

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

const TYPE_COLORS = {
  urban:      { bg: "#EFF6FF", text: "#1D4ED8", label: "Urban" },
  rural:      { bg: "#F0FDF4", text: "#15803D", label: "Rural" },
  semi_urban: { bg: "#FEF3C7", text: "#B45309", label: "Semi-Urban" },
};

function TypeBadge({ type }) {
  const c = TYPE_COLORS[type] || { bg: "#F1F5F9", text: "#64748B", label: type || "—" };
  return (
    <span style={{ background: c.bg, color: c.text, fontSize: 11, fontWeight: 600, padding: "2px 9px", borderRadius: 999 }}>
      {c.label}
    </span>
  );
}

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

function LocalityCard({ locality }) {
  const boothCount  = locality.booths?.length || 0;
  const totalVoters = locality.totalRollVoters || (locality.booths || []).reduce((s, b) => s + (b.totalVoters || 0), 0);
  return (
    <Link href={`/SuperAdmin/localities/${locality.id}`} style={{ textDecoration: "none" }}>
      <div style={{ background: "#fff", border: "1px solid #E8EDF2", borderRadius: 14, padding: 20, cursor: "pointer", height: "100%", display: "flex", flexDirection: "column", gap: 14 }}>
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start" }}>
          <div style={{ width: 48, height: 48, borderRadius: 12, background: "#F0FDF4", display: "flex", alignItems: "center", justifyContent: "center" }}>
            <MapPin size={22} color="#15803D" />
          </div>
          <TypeBadge type={locality.type} />
        </div>
        <div style={{ fontWeight: 700, color: "#0F172A", fontSize: 15, lineHeight: 1.3 }}>{locality.name}</div>
        <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 10, marginTop: "auto", paddingTop: 14, borderTop: "1px solid #F1F5F9" }}>
          <div style={{ background: "#EFF6FF", borderRadius: 8, padding: "8px 10px", textAlign: "center" }}>
            <div style={{ fontSize: 20, fontWeight: 800, color: "#2563EB" }}>{boothCount}</div>
            <div style={{ fontSize: 10, color: "#64748B", marginTop: 1 }}>Booths</div>
          </div>
          <div style={{ background: "#F8FAFC", borderRadius: 8, padding: "8px 10px", textAlign: "center" }}>
            <div style={{ fontSize: 18, fontWeight: 800, color: "#0F172A" }}>{totalVoters.toLocaleString()}</div>
            <div style={{ fontSize: 10, color: "#64748B", marginTop: 1 }}>Voters</div>
          </div>
        </div>
      </div>
    </Link>
  );
}

export default function LocalitiesPage() {
  const { t }   = useLanguage();
  const { isMobile } = useLayout();
  const router  = useRouter();
  const [localities, setLocalities] = useState([]);
  const [loading, setLoading]       = useState(true);
  const [search, setSearch]         = useState("");
  const [typeFilter, setTypeFilter] = useState("");
  const [viewMode, setViewMode]     = useState("table");

  useEffect(() => {
    setLoading(true);
    boothsApi.listLocalities().then(r => {
      if (r?.success) setLocalities(r.data.localities || []);
    }).finally(() => setLoading(false));
  }, []);

  const filtered = localities.filter(l => {
    if (search && !l.name.toLowerCase().includes(search.toLowerCase())) return false;
    if (typeFilter && l.type !== typeFilter) return false;
    return true;
  });

  const totalBooths = localities.reduce((s, l) => s + (l.booths?.length || 0), 0);
  const totalVoters = localities.reduce((s, l) => s + (l.totalRollVoters || (l.booths || []).reduce((sb, b) => sb + (b.totalVoters || 0), 0)), 0);
  const urbanCount  = localities.filter(l => l.type === "urban").length;
  const ruralCount  = localities.filter(l => l.type === "rural").length;

  const th = { padding: "11px 16px", background: "#F8FAFC", fontWeight: 600, color: "#64748B", fontSize: 11.5, textAlign: "left", borderBottom: "2px solid #E8EDF2", whiteSpace: "nowrap" };

  return (
    <div style={{ padding: isMobile ? "16px 12px" : "24px 32px" }}>

      {/* ── Header ── */}
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start", marginBottom: 24, flexWrap: "wrap", gap: 16 }}>
        <div style={{ display: "flex", alignItems: "center", gap: 14 }}>
          <div style={{ width: 42, height: 42, borderRadius: 11, background: "#021A32", display: "flex", alignItems: "center", justifyContent: "center", flexShrink: 0 }}>
            <MapPin size={20} color="#fff" />
          </div>
          <div>
            <h1 style={{ fontSize: 22, fontWeight: 800, color: "#021A32", margin: 0 }}>{t("nav.localities") || "Localities"}</h1>
            <p style={{ fontSize: 13, color: "#667085", margin: "2px 0 0" }}>
              {localities.length} localities · {totalBooths} booths · {totalVoters.toLocaleString()} total voters
            </p>
          </div>
        </div>
        <Link href="/SuperAdmin/booths" style={{ textDecoration: "none" }}>
          <button style={{ display: "flex", alignItems: "center", gap: 6, padding: "9px 18px", borderRadius: 8, border: "1px solid #E2E8F0", background: "#fff", color: "#334155", fontSize: 13, fontWeight: 600, cursor: "pointer" }}>
            <Building2 size={14} /> {t("nav.booths") || "Booths"}
          </button>
        </Link>
      </div>

      {/* ── KPI Cards ── */}
      <div style={{ display: "grid", gridTemplateColumns: isMobile ? "repeat(2, 1fr)" : "repeat(4, 1fr)", gap: 14, marginBottom: 24 }}>
        <KpiCard label="Total Localities" value={localities.length}  icon={MapPin}    color="#021A32" bg="#EEF2FF" />
        <KpiCard label="Total Booths"     value={totalBooths}        icon={Building2} color="#2563EB" bg="#EFF6FF" />
        <KpiCard label="Total Voters"     value={totalVoters}        icon={Users}     color="#15803D" bg="#F0FDF4" />
        <KpiCard label={`Urban / Rural`}  value={`${urbanCount} / ${ruralCount}`} icon={MapPin} color="#B45309" bg="#FEF3C7" />
      </div>

      {/* ── Filter Bar ── */}
      <div style={{ background: "#fff", border: "1px solid #E8EDF2", borderRadius: 12, padding: "12px 16px", marginBottom: 20, display: "flex", gap: 10, alignItems: "center", flexWrap: "wrap" }}>
        <div style={{ position: "relative", flex: "1 1 220px" }}>
          <Search size={14} style={{ position: "absolute", left: 10, top: "50%", transform: "translateY(-50%)", color: "#94A3B8" }} />
          <input value={search} onChange={e => setSearch(e.target.value)} placeholder="Search locality name…"
            style={{ width: "100%", border: "1px solid #E2E8F0", borderRadius: 8, padding: "8px 12px 8px 32px", fontSize: 13, outline: "none", boxSizing: "border-box", color: "#334155" }} />
        </div>
        <select value={typeFilter} onChange={e => setTypeFilter(e.target.value)}
          style={{ border: "1px solid #E2E8F0", borderRadius: 8, padding: "8px 12px", fontSize: 13, outline: "none", background: "#fff", color: "#334155", minWidth: 150 }}>
          <option value="">All Types</option>
          <option value="urban">Urban</option>
          <option value="rural">Rural</option>
          <option value="semi_urban">Semi-Urban</option>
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
        <div style={{ background: "#fff", borderRadius: 14, border: "1px solid #E8EDF2", padding: 60, textAlign: "center", color: "#94A3B8" }}>Loading localities…</div>
      ) : filtered.length === 0 ? (
        <div style={{ background: "#fff", borderRadius: 14, border: "1px solid #E8EDF2", padding: 60, textAlign: "center", color: "#94A3B8" }}>No localities found</div>
      ) : viewMode === "table" ? (
        <div style={{ background: "#fff", borderRadius: 14, border: "1px solid #E8EDF2", overflow: "hidden" }}>
          <div style={{ overflowX: "auto" }}>
          <table style={{ width: "100%", minWidth: 600, borderCollapse: "collapse" }}>
            <thead>
              <tr>
                <th style={th}>Locality</th>
                <th style={th}>Type</th>
                <th style={th}>Booths</th>
                <th style={th}>Total Voters</th>
                <th style={th}>Party Split</th>
                <th style={{ ...th, textAlign: "right" }}></th>
              </tr>
            </thead>
            <tbody>
              {filtered.map((l, i) => {
                const boothCount  = l.booths?.length || 0;
                const totalV      = l.totalRollVoters || (l.booths || []).reduce((s, b) => s + (b.totalVoters || 0), 0);
                return (
                  <tr key={l.id}
                    onClick={() => router.push(`/SuperAdmin/localities/${l.id}`)}
                    style={{ background: i % 2 === 0 ? "#fff" : "#FAFBFC", borderBottom: "1px solid #F1F5F9", cursor: "pointer" }}>
                    <td style={{ padding: "13px 16px" }}>
                      <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
                        <div style={{ width: 34, height: 34, borderRadius: 8, background: "#F0FDF4", display: "flex", alignItems: "center", justifyContent: "center", flexShrink: 0 }}>
                          <MapPin size={15} color="#15803D" />
                        </div>
                        <span style={{ fontWeight: 600, color: "#0F172A", fontSize: 14 }}>{l.name}</span>
                      </div>
                    </td>
                    <td style={{ padding: "13px 16px" }}><TypeBadge type={l.type} /></td>
                    <td style={{ padding: "13px 16px", fontWeight: 700, color: "#2563EB", fontSize: 14 }}>{boothCount}</td>
                    <td style={{ padding: "13px 16px", fontWeight: 600, color: "#334155", fontSize: 14 }}>{totalV.toLocaleString()}</td>
                    <td style={{ padding: "13px 16px", maxWidth: 260 }}>
                      <PartyBreakdownBadges partyBreakdown={l.partyBreakdown} />
                    </td>
                    <td style={{ padding: "13px 16px", textAlign: "right" }}>
                      <span style={{ display: "inline-flex", alignItems: "center", gap: 3, fontSize: 12, color: "#2563EB", fontWeight: 600 }}>View <ChevronRight size={13} /></span>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
          </div>
          <div style={{ padding: "10px 16px", borderTop: "1px solid #F1F5F9", fontSize: 12, color: "#94A3B8" }}>
            Showing {filtered.length} of {localities.length} localities
          </div>
        </div>
      ) : (
        <div style={{ display: "grid", gridTemplateColumns: isMobile ? "repeat(auto-fill, minmax(160px, 1fr))" : "repeat(auto-fill, minmax(220px, 1fr))", gap: 16 }}>
          {filtered.map(l => <LocalityCard key={l.id} locality={l} />)}
        </div>
      )}
    </div>
  );
}
