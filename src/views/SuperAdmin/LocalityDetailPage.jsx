"use client";

import React, { useState, useEffect, useCallback } from "react";
import Link from "next/link";
import { useParams } from "next/navigation";
import {
  ChevronRight, MapPin, Users, Building2,
  Phone, Shield, Edit, PlusCircle, Download, X, User, Crown,
} from "lucide-react";
import { boothsApi, grievancesApi, votersApi, surveysApi, sakhiIncentivesApi, doLettersApi, visitorLogsApi, areaAssignmentsApi, boothCommitteeApi, keyPersonsApi, keyPersonCategoriesApi } from "@/lib/api/endpoints";
import { VoterDetailModal, SIDE_CARD_COLORS, GENDER_LABELS } from "@/views/SuperAdmin/VotersPage";
import { useLanguage } from "@/context/LanguageContext";
import { voterDisplayName, voterRelativeName } from "@/lib/voterName";
import { useLayout } from "@/context/LayoutContext";
import GrievanceDetailModal from "@/views/SuperAdmin/components/GrievanceDetailModal";
import LocalitySakhiSection from "@/views/SuperAdmin/components/LocalitySakhiSection";
import LocalityDoLettersSection from "@/views/SuperAdmin/components/LocalityDoLettersSection";
import LocalityVisitingSection from "@/views/SuperAdmin/components/LocalityVisitingSection";

// ── Helpers ───────────────────────────────────────────────────────────────────

const PARTY_MAP = {
  AAP:      { label: "AAP",        color: "#0284C7" },
  BJP:      { label: "BJP",        color: "#F97316" },
  Congress: { label: "Congress",   color: "#10B981" },
  SAD:      { label: "Akali Dal",  color: "#F59E0B" },
  INLD:     { label: "INLD",       color: "#16A34A" },
  BSP:      { label: "BSP",        color: "#1D4ED8" },
  Swing:    { label: "Swing",      color: "#EC4899" },
  Other:    { label: "Others",     color: "#94A3B8" },
};
function partyInfo(key) { return PARTY_MAP[key] || PARTY_MAP.Other; }

const TYPE_LABELS = { urban: "Urban", rural: "Rural", semi_urban: "Semi-Urban" };

function cleanStationName(name) {
  if (!name) return "";
  return name
    .replace(/^Polling station in\/serving\s+/i, "")
    .replace(/\s*\(candidate venue not verified\)$/i, "")
    .trim();
}

function BoothStatusBadge({ status, label }) {
  const c = status === "active"
    ? { bg: "#DCFCE7", text: "#15803D", label: "Active" }
    : status === "setup_pending"
    ? { bg: "#FEF3C7", text: "#B45309", label: "Setup Pending" }
    : { bg: "#F1F5F9", text: "#64748B", label: "Inactive" };
  return <span style={{ background: c.bg, color: c.text, fontSize: 11, fontWeight: 600, padding: "2px 7px", borderRadius: 999 }}>{label || c.label}</span>;
}

function TypeBadge({ type, label }) {
  const c = type === "urban" ? { bg: "#EFF6FF", text: "#2563EB" }
    : type === "rural"       ? { bg: "#F0FDF4", text: "#15803D" }
    :                          { bg: "#FEF3C7", text: "#B45309" };
  return <span style={{ background: c.bg, color: c.text, fontSize: 11, fontWeight: 600, padding: "2px 10px", borderRadius: 999 }}>{label || TYPE_LABELS[type] || type || "—"}</span>;
}

function Avatar({ name, size = 32 }) {
  const initials = (name || "?").split(" ").map(n => n[0]).slice(0, 2).join("").toUpperCase();
  const palette  = ["#DBEAFE:#1D4ED8","#DCFCE7:#15803D","#F3E8FF:#7E22CE","#FFE4E6:#BE123C","#FEF3C7:#B45309","#E0F2FE:#0369A1"];
  const idx      = (name || "").split("").reduce((a, c) => a + c.charCodeAt(0), 0) % palette.length;
  const [bg, text] = palette[idx].split(":");
  return (
    <div style={{ width: size, height: size, borderRadius: "50%", background: bg, color: text, display: "flex", alignItems: "center", justifyContent: "center", fontWeight: 700, fontSize: Math.max(10, Math.floor(size * 0.38)), flexShrink: 0, border: "2px solid #fff", boxShadow: "0 1px 2px rgba(0,0,0,0.1)" }}>
      {initials}
    </div>
  );
}

function InfluenceBadge({ level }) {
  const c = level === "High"   ? { bg: "#FEE2E2", text: "#DC2626" }
          : level === "Medium" ? { bg: "#FEF3C7", text: "#B45309" }
          :                      { bg: "#F0FDF4",  text: "#15803D" };
  return <span style={{ fontSize: 11, fontWeight: 700, padding: "2px 8px", borderRadius: 999, background: c.bg, color: c.text }}>{level || "—"}</span>;
}

function DonutChart({ data, total, size = 150, totalLabel = "Total" }) {
  if (!data?.length || !total) {
    return (
      <div style={{ width: size, height: size, borderRadius: "50%", background: "#F1F5F9", display: "flex", flexDirection: "column", alignItems: "center", justifyContent: "center" }}>
        <span style={{ fontSize: 11, color: "#94A3B8" }}>No data</span>
      </div>
    );
  }
  const r = size / 2, thickness = size * 0.185, cr = r - thickness / 2;
  const circumference = 2 * Math.PI * cr;
  let offset = 0;
  const slices = data.map(d => {
    const pct = d.count / total;
    const s = { ...d, pct, offset, strokeDash: pct * circumference, strokeGap: circumference };
    offset += pct * circumference;
    return s;
  });
  return (
    <div style={{ position: "relative", width: size, height: size }}>
      <svg width={size} height={size} viewBox={`0 0 ${size} ${size}`} style={{ transform: "rotate(-90deg)" }}>
        {slices.map((s, i) => (
          <circle key={i} cx={r} cy={r} r={cr} fill="none"
            stroke={partyInfo(s.party).color} strokeWidth={thickness}
            strokeDasharray={`${s.strokeDash} ${s.strokeGap - s.strokeDash}`}
            strokeDashoffset={-s.offset} />
        ))}
      </svg>
      <div style={{ position: "absolute", inset: 0, display: "flex", flexDirection: "column", alignItems: "center", justifyContent: "center" }}>
        <div style={{ fontSize: size > 150 ? 20 : 15, fontWeight: 800, color: "#0F172A" }}>{total.toLocaleString()}</div>
        <div style={{ fontSize: 10, color: "#94A3B8", fontWeight: 500 }}>{totalLabel}</div>
      </div>
    </div>
  );
}

function Card({ title, action, children, style = {} }) {
  return (
    <div style={{ background: "#fff", borderRadius: 12, border: "1px solid #E8EDF2", overflow: "hidden", ...style }}>
      {title && (
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", padding: "12px 16px", borderBottom: "1px solid #F1F5F9", flexShrink: 0 }}>
          <span style={{ fontWeight: 700, fontSize: 13.5, color: "#0F172A" }}>{title}</span>
          {action}
        </div>
      )}
      {children}
    </div>
  );
}

function Btn({ label, icon: Icon, onClick, style = {}, variant = "ghost" }) {
  const base = variant === "primary"
    ? { background: "#2563EB", color: "#fff", border: "none" }
    : { background: "#fff", color: "#2563EB", border: "1px solid #E2E8F0" };
  return (
    <button onClick={onClick} style={{ display: "flex", alignItems: "center", gap: 4, padding: "5px 11px", borderRadius: 6, fontSize: 12, fontWeight: 600, cursor: "pointer", ...base, ...style }}>
      {Icon && <Icon size={12} />}{label}
    </button>
  );
}

const TABS = [
  "overview",
  "voterList",
  "booths",
  "team",
  "keyPersons",
  "issues",
  "sakhiData",
  "doLetterData",
  "visitingManagementData",
  "notes",
];
const VLIMIT = 24;
const OV_LIMIT = 10;

// ── Main Page ─────────────────────────────────────────────────────────────────

export default function LocalityDetailPage() {
  const { id } = useParams();
  const { t }  = useLanguage();
  const { isMobile } = useLayout();
  const ld = k => t(`localityDetail.${k}`) || k;

  const [windowWidth, setWindowWidth] = useState(typeof window !== "undefined" ? window.innerWidth : 1400);
  useEffect(() => {
    const onResize = () => setWindowWidth(window.innerWidth);
    window.addEventListener("resize", onResize);
    return () => window.removeEventListener("resize", onResize);
  }, []);

  const typeLabel   = tp => ({ urban: ld("typeUrban"), rural: ld("typeRural"), semi_urban: ld("typeSemiUrban") }[tp] || tp || "—");
  const statusLabel = s  => s === "active" ? ld("statusActive") : s === "setup_pending" ? ld("statusPending") : ld("statusInactive");

  const [tab, setTab]           = useState("overview");
  const [data, setData]         = useState(null);
  const [loading, setLoading]   = useState(true);

  const [grievances, setGrievances] = useState([]);
  const [grvPage, setGrvPage]       = useState(1);
  const [grvTotal, setGrvTotal]     = useState(0);
  const [grvLoading, setGrvLoading] = useState(false);
  const [grievanceModal, setGrievanceModal] = useState(null);

  // Local notes state (no backend for locality notes yet)
  const [notes, setNotes]           = useState([]);
  const [noteFilter, setNoteFilter] = useState("all");
  const [showNoteForm, setShowNoteForm] = useState(false);
  const [noteText, setNoteText]     = useState("");
  const [noteCat, setNoteCat]       = useState("locality");

  // Team accordions — both keyed by team id so multiple teams each collapse independently
  const [localityTeamExpanded, setLocalityTeamExpanded] = useState({});
  const [boothTeamExpanded, setBoothTeamExpanded]       = useState({});

  // Booth committee
  const [committee, setCommittee]               = useState([]);
  const [committeeExpanded, setCommitteeExpanded] = useState(false);
  const [unassigned, setUnassigned] = useState([]);

  // Voter list
  const [voters, setVoters]           = useState([]);
  const [voterSearch, setVoterSearch] = useState("");
  const [voterParty, setVoterParty]   = useState("");
  const [voterGender, setVoterGender] = useState("");
  const [voterPage, setVoterPage]     = useState(1);
  const [voterTotal, setVoterTotal]   = useState(0);
  const [voterLoading, setVoterLoading] = useState(false);
  const [overviewVPage, setOverviewVPage] = useState(1);
  const [voterModal, setVoterModal]   = useState(null);

  // Key person form
  const [kpFormOpen,     setKpFormOpen]     = useState(false);
  const [kpFormBooth,    setKpFormBooth]    = useState(null);
  const [kpFormCategory, setKpFormCategory] = useState('');
  const [kpFormData,     setKpFormData]     = useState({});
  const [kpSaving,       setKpSaving]       = useState(false);
  const [kpCategories,   setKpCategories]   = useState([]);

  // Locality detail tab badge counts
  const [sakhiCount,    setSakhiCount]    = useState(0);
  const [doLetterCount, setDoLetterCount] = useState(0);
  const [visitingCount, setVisitingCount] = useState(0);

  useEffect(() => {
    keyPersonCategoriesApi.list()
      .then(r => { if (r?.success) setKpCategories(r.data?.categories || []); })
      .catch(() => {});
  }, []);

  useEffect(() => {
    if (!id || !data?.locality?.name) return;
    const locName = data.locality.name;
    sakhiIncentivesApi.stats({ localityId: id, localityName: locName })
      .then(res => {
        if (res?.success && res.data) {
          setSakhiCount(res.data.totalRecords ?? res.data.totalSakhis ?? 0);
        }
      })
      .catch(() => {});
    doLettersApi.stats({ localityId: id, localityName: locName })
      .then(res => {
        if (res?.success && res.data) {
          setDoLetterCount(res.data.total ?? 0);
        }
      })
      .catch(() => {});
    visitorLogsApi.stats({ localityId: id, localityName: locName })
      .then(res => {
        if (res?.success && res.data) {
          setVisitingCount(res.data.totalVisitors ?? res.data.totalVisits ?? 0);
        }
      })
      .catch(() => {});
  }, [id, data?.locality?.name]);

  const fetchData = useCallback(() => {
    if (!id) return;
    boothsApi.getLocalityStats(id)
      .then((statsRes) => { if (statsRes?.success) setData(statsRes.data); });
  }, [id]);

  useEffect(() => {
    if (!id) return;
    setLoading(true);
    boothsApi.getLocalityStats(id)
      .then((statsRes) => {
        if (statsRes?.success) setData(statsRes.data);
      }).finally(() => setLoading(false));
  }, [id]);

  const fetchGrievances = useCallback(async () => {
    if (!id) return;
    setGrvLoading(true);
    try {
      const r = await grievancesApi.list({ localityId: id, page: grvPage, limit: 15 });
      if (r?.success) {
        const d = r.data;
        setGrievances(d.grievances || d.data || []);
        setGrvTotal(d.pagination?.total || d.total || 0);
      }
    } finally { setGrvLoading(false); }
  }, [id, grvPage]);

  useEffect(() => { if (tab === "issues") fetchGrievances(); }, [tab, grvPage]);

  useEffect(() => {
    if (tab === "team" && id) {
      boothCommitteeApi.list({ localityId: id }).then(r => {
        if (r?.success) setCommittee(r.data?.members || []);
      });
    }
  }, [tab, id]);

  useEffect(() => {
    if (tab === "team" && id) {
      areaAssignmentsApi.list({ withinLocalityId: id }).then(r => {
        if (r?.success) {
          const allTeamMemberIds = new Set([
            ...(data?.localityTeams || []).flatMap(t => (t.members || []).map(m => m.id)),
            ...(data?.boothTeams    || []).flatMap(t => (t.members || []).map(m => m.id)),
          ]);
          const seen = new Set();
          const ua = (r.data?.assignments || [])
            .map(a => a.user)
            .filter(u => u && !allTeamMemberIds.has(u.id) && !seen.has(u.id) && seen.add(u.id));
          setUnassigned(ua);
        }
      });
    }
  }, [tab, id, data]);

  const fetchVoters = useCallback(async () => {
    if (!id) return;
    setVoterLoading(true);
    try {
      const r = await votersApi.list({ localityId: id, page: voterPage, limit: VLIMIT, search: voterSearch, expectedVoterSide: voterParty, gender: voterGender });
      if (r?.success) {
        const d = r.data;
        setVoters(d.voters || d.data || []);
        setVoterTotal(d.pagination?.total || d.total || 0);
      }
    } finally { setVoterLoading(false); }
  }, [id, voterPage, voterSearch, voterParty, voterGender]);

  useEffect(() => { if (tab === "voterList" || tab === "overview") fetchVoters(); }, [tab, voterPage, voterSearch, voterParty, voterGender]);

  const handleAddNote = () => {
    if (!noteText.trim()) return;
    setNotes(prev => [{ id: Date.now(), content: noteText.trim(), category: noteCat, createdAt: new Date().toISOString() }, ...prev]);
    setNoteText("");
    setShowNoteForm(false);
  };

  const KP_CATEGORIES = [
    { key: 'keyPoliticalWorkers',    label: 'Key Political Worker',    fields: [{ k:'name',label:'Name' },{ k:'mobile',label:'Mobile' },{ k:'party',label:'Party' },{ k:'areaOfInfluence',label:'Area of Influence' }] },
    { key: 'communityLeaders',       label: 'Community Leader',        fields: [{ k:'name',label:'Name' },{ k:'community',label:'Community' },{ k:'mobile',label:'Mobile' }] },
    { key: 'influencers',            label: 'Influencer',              fields: [{ k:'category',label:'Category' },{ k:'name',label:'Name' },{ k:'mobile',label:'Mobile' },{ k:'natureOfInfluence',label:'Nature of Influence' }] },
    { key: 'panchayatLeadership',    label: 'Panchayat Leader',        fields: [{ k:'position',label:'Position' },{ k:'name',label:'Name' },{ k:'mobile',label:'Mobile' },{ k:'politicalInclination',label:'Political Inclination' },{ k:'influence',label:'Influence' }] },
    { key: 'prominentCandidates',    label: 'Prominent Candidate',     fields: [{ k:'name',label:'Name' },{ k:'party',label:'Party' },{ k:'influence',label:'Influence %' }] },
    { key: 'historicalPollingAgents',label: 'Historical Polling Agent', fields: [{ k:'name',label:'Name' },{ k:'mobile',label:'Mobile' },{ k:'party',label:'Party' },{ k:'assignedBooth',label:'Assigned Booth/Year' }] },
    { key: 'dissatisfiedCadre',      label: 'Dissatisfied Cadre',      fields: [{ k:'name',label:'Name' },{ k:'mobile',label:'Mobile' },{ k:'party',label:'Party' },{ k:'reason',label:'Reason' }] },
    { key: 'socialMediaGroups',      label: 'Social Media Group',      fields: [{ k:'name',label:'Group Name' },{ k:'platform',label:'Platform' },{ k:'members',label:'Members' },{ k:'admin',label:'Admin Name' },{ k:'mobile',label:'Admin Mobile' }] },
    { key: 'religiousGroups',        label: 'Religious Group',         fields: [{ k:'name',label:'Name' },{ k:'community',label:'Community' },{ k:'position',label:'Position/Role' }] },
    { key: 'sportsGroups',           label: 'Sports Group',            fields: [{ k:'name',label:'Club/Group Name' },{ k:'sport',label:'Sport/Type' }] },
  ];

  const handleSaveKeyPerson = async () => {
    if (!kpFormBooth) return alert('Select a booth');
    if (!kpFormCategory) return alert('Select a category');
    if (!kpFormData.name) return alert('Name is required');
    setKpSaving(true);
    try {
      const res = await keyPersonsApi.add({ boothId: kpFormBooth.id, categoryId: kpFormCategory, data: kpFormData });
      if (res?.success) {
        setKpFormOpen(false);
        setKpFormBooth(null);
        setKpFormCategory('');
        setKpFormData({});
        fetchData();
      } else alert(res?.message || 'Failed to save');
    } catch (e) { alert(e?.message || 'Error'); }
    finally { setKpSaving(false); }
  };

  if (loading) return <div style={{ display: "flex", alignItems: "center", justifyContent: "center", height: 400, color: "#64748B" }}>Loading…</div>;
  if (!data)   return <div style={{ padding: 60, textAlign: "center", color: "#EF4444" }}>Locality not found</div>;

  const { locality, booths = [], stats, localityTeams = [], boothTeams = [], keyPersons: kp, newKeyPersons = [] } = data;
  const { totalVoters = 0, genderBreakdown = {}, partyBreakdown = [], openGrievances = 0, totalBooths = 0, resolvedGrievances = 0, totalGrievances = 0 } = stats;
  const partyTotal = partyBreakdown.reduce((s, p) => s + p.count, 0);

  const th   = { padding: "9px 14px", background: "#F8FAFC", fontWeight: 600, color: "#64748B", fontSize: 11.5, textAlign: "left", borderBottom: "1px solid #E8EDF2", whiteSpace: "nowrap" };
  const cell = { padding: "9px 14px", borderBottom: "1px solid #F8FAFC", fontSize: 13, color: "#334155", verticalAlign: "middle" };

  const influencers      = kp?.influencers          || [];
  const communityLeaders = kp?.communityLeaders      || [];
  const keyWorkers       = kp?.keyPoliticalWorkers   || [];
  const keyPersonsList   = [...communityLeaders, ...keyWorkers, ...newKeyPersons.map(kp => ({ ...kp.data, _categoryLabel: kp.category?.label }))];

  const tabLabels = {
    overview: ld("tabOverview"),
    voterList: ld("tabVoterList"),
    booths: ld("tabBooths"),
    team: ld("tabTeam"),
    keyPersons: ld("tabKeyPersons"),
    issues: ld("tabIssues"),
    sakhiData: ld("tabSakhiData") || "Sakhi Data",
    doLetterData: ld("tabDoLetterData") || "DO Letter Data",
    visitingManagementData: ld("tabVisitingManagementData") || "Visiting Management",
    notes: ld("tabNotes"),
  };

  const filteredNotes = noteFilter === "all" ? notes : notes.filter(n => n.category === noteFilter);

  return (
    <div style={{ background: "#F5F6FA", minHeight: "100%" }}>

      {/* ── Modals ── */}
      {grievanceModal && (
        <GrievanceDetailModal
          grievanceId={grievanceModal}
          users={[]}
          teams={[]}
          onClose={() => setGrievanceModal(null)}
          onUpdated={() => { setGrievanceModal(null); fetchGrievances(); }}
        />
      )}
      {voterModal && <LocalityVoterModal voterId={voterModal} cachedVoters={voters} onClose={() => setVoterModal(null)} onUpdated={fetchVoters} />}

      {showNoteForm && (
        <div style={{ position: "fixed", inset: 0, background: "rgba(0,0,0,0.45)", zIndex: 1000, display: "flex", alignItems: "center", justifyContent: "center" }} onClick={() => { setShowNoteForm(false); setNoteText(""); }}>
          <div style={{ background: "#fff", borderRadius: 14, padding: 28, width: 460, maxWidth: "90vw", boxShadow: "0 20px 60px rgba(0,0,0,0.18)" }} onClick={e => e.stopPropagation()}>
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 18 }}>
              <span style={{ fontSize: 16, fontWeight: 700, color: "#0F172A" }}>{ld("addNote")}</span>
              <button onClick={() => { setShowNoteForm(false); setNoteText(""); }} style={{ background: "none", border: "none", cursor: "pointer", color: "#94A3B8", padding: 4 }}><X size={18} /></button>
            </div>
            <textarea value={noteText} onChange={e => setNoteText(e.target.value)} placeholder={ld("writeNote")} autoFocus
              style={{ width: "100%", height: 100, border: "1px solid #E2E8F0", borderRadius: 8, padding: "10px 12px", fontSize: 13, resize: "vertical", outline: "none", boxSizing: "border-box", fontFamily: "inherit" }} />
            <div style={{ display: "flex", gap: 8, marginTop: 12, alignItems: "center" }}>
              <select value={noteCat} onChange={e => setNoteCat(e.target.value)} style={{ border: "1px solid #E2E8F0", borderRadius: 7, padding: "7px 10px", fontSize: 12, outline: "none" }}>
                <option value="locality">{ld("noteBooth")}</option>
                <option value="team">{ld("noteTeam")}</option>
                <option value="strategy">{ld("noteStrategy")}</option>
              </select>
              <div style={{ flex: 1 }} />
              <button onClick={() => { setShowNoteForm(false); setNoteText(""); }} style={{ padding: "7px 16px", borderRadius: 7, border: "1px solid #E2E8F0", background: "#fff", fontSize: 13, color: "#64748B", cursor: "pointer" }}>{t("common.cancel")}</button>
              <button onClick={handleAddNote} disabled={!noteText.trim()} style={{ padding: "7px 20px", borderRadius: 7, border: "none", background: "#2563EB", color: "#fff", fontSize: 13, fontWeight: 700, cursor: "pointer", opacity: !noteText.trim() ? 0.6 : 1 }}>
                {ld("saveNote")}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* ── Header ── */}
      <div style={{ background: "#fff", borderBottom: "1px solid #E8EDF2", padding: isMobile ? "0 12px" : "0 28px" }}>

        {/* Breadcrumb */}
        <div style={{ display: "flex", alignItems: "center", gap: 6, padding: "12px 0 6px", fontSize: 13, color: "#64748B" }}>
          <Link href="/SuperAdmin/localities" style={{ textDecoration: "none", color: "#2563EB", fontWeight: 500, display: "flex", alignItems: "center", gap: 4 }}>
            <MapPin size={13} /> {t("nav.localities") || "Localities"}
          </Link>
          <ChevronRight size={14} color="#CBD5E1" />
          <span style={{ color: "#334155", fontWeight: 600 }}>{locality.name}</span>
        </div>

        {/* Title + Stat Boxes */}
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start", paddingBottom: 14, gap: 24, flexWrap: "wrap" }}>
          <div>
            <div style={{ display: "flex", alignItems: "center", gap: 12, flexWrap: "wrap" }}>
              <h1 style={{ fontSize: 24, fontWeight: 800, color: "#0F172A", margin: 0 }}>{locality.name}</h1>
              <TypeBadge type={locality.type} label={typeLabel(locality.type)} />
            </div>
            <div style={{ fontSize: 13, color: "#64748B", marginTop: 5 }}>
              {totalBooths} {ld("tabBooths").toLowerCase()} · {totalVoters.toLocaleString()} {ld("totalVoters").toLowerCase()}
            </div>
          </div>

          <div style={{ display: "flex", alignItems: "stretch", border: "1px solid #E8EDF2", borderRadius: 10, overflow: "hidden", background: "#fff", flexWrap: "wrap" }}>
            {[
              { label: ld("totalVoters"), value: totalVoters.toLocaleString(),              color: "#0F172A",  bg: "#fff"      },
              { label: ld("male"),        value: (genderBreakdown.M || 0).toLocaleString(), color: "#1D4ED8",  bg: "#F5F9FF"   },
              { label: ld("female"),      value: (genderBreakdown.F || 0).toLocaleString(), color: "#BE185D",  bg: "#FFF5FB"   },
              { label: ld("totalBooths"), value: totalBooths,                               color: "#2563EB",  bg: "#F0F7FF"   },
              { label: ld("openIssues"),  value: openGrievances, color: openGrievances > 0 ? "#DC2626" : "#15803D", bg: openGrievances > 0 ? "#FFF5F5" : "#F5FFF8" },
            ].map((s, i) => (
              <div key={s.label} style={{ textAlign: "center", padding: "10px 20px", borderLeft: i > 0 ? "1px solid #E8EDF2" : "none", background: s.bg }}>
                <div style={{ fontSize: 22, fontWeight: 800, color: s.color, lineHeight: 1.1 }}>{s.value}</div>
                <div style={{ fontSize: 11, color: "#64748B", fontWeight: 600, marginTop: 2 }}>{s.label}</div>
              </div>
            ))}
          </div>
        </div>

        {/* Tabs */}
        <div style={{ display: "flex", borderTop: "1px solid #F1F5F9", overflowX: "auto" }}>
          {TABS.map(tabId => (
            <button key={tabId} onClick={() => setTab(tabId)}
              style={{ padding: "11px 18px", border: "none", background: "transparent", color: tab === tabId ? "#2563EB" : "#64748B", fontWeight: tab === tabId ? 700 : 500, fontSize: 13.5, cursor: "pointer", whiteSpace: "nowrap", borderBottom: tab === tabId ? "2.5px solid #2563EB" : "2.5px solid transparent", transition: "all 0.15s" }}>
              {tabLabels[tabId]}
              {tabId === "issues" && openGrievances > 0 && (
                <span style={{ marginLeft: 5, background: "#FEE2E2", color: "#DC2626", fontSize: 10, fontWeight: 700, padding: "1px 5px", borderRadius: 999 }}>{openGrievances}</span>
              )}
              {tabId === "booths" && totalBooths > 0 && (
                <span style={{ marginLeft: 5, background: "#EFF6FF", color: "#2563EB", fontSize: 10, fontWeight: 700, padding: "1px 5px", borderRadius: 999 }}>{totalBooths}</span>
              )}
              {tabId === "sakhiData" && sakhiCount > 0 && (
                <span style={{ marginLeft: 5, background: "#FDF2F8", color: "#DB2777", fontSize: 10, fontWeight: 700, padding: "1px 5px", borderRadius: 999 }}>{sakhiCount}</span>
              )}
              {tabId === "doLetterData" && doLetterCount > 0 && (
                <span style={{ marginLeft: 5, background: "#F5F3FF", color: "#7C3AED", fontSize: 10, fontWeight: 700, padding: "1px 5px", borderRadius: 999 }}>{doLetterCount}</span>
              )}
              {tabId === "visitingManagementData" && visitingCount > 0 && (
                <span style={{ marginLeft: 5, background: "#EFF6FF", color: "#2563EB", fontSize: 10, fontWeight: 700, padding: "1px 5px", borderRadius: 999 }}>{visitingCount}</span>
              )}
            </button>
          ))}
        </div>
      </div>

      {/* ── Tab Content ── */}
      <div style={{ padding: isMobile ? "16px 12px" : "20px 28px" }}>

        {/* ════ OVERVIEW ════ */}
        {tab === "overview" && (
          <div style={{ display: "grid", gridTemplateColumns: windowWidth >= 1300 ? "310px 1fr 290px" : windowWidth >= 860 ? "1fr 1fr" : "1fr", gap: 14, alignItems: "stretch" }}>

            {/* LEFT */}
            <div style={{ display: "flex", flexDirection: "column", gap: 12, alignSelf: "stretch" }}>

              <Card title={ld("localityInfo")} action={<Btn label={t("common.edit")} icon={Edit} />}>
                <div style={{ padding: "14px 16px" }}>
                  {[
                    { label: ld("localityName"),  value: locality.name },
                    { label: ld("localityType"),  value: typeLabel(locality.type) },
                    { label: ld("totalBooths"),   value: totalBooths },
                    { label: ld("totalVoters"),   value: totalVoters.toLocaleString() },
                    { label: ld("male"),          value: (genderBreakdown.M || 0).toLocaleString() },
                    { label: ld("female"),        value: (genderBreakdown.F || 0).toLocaleString() },
                    { label: ld("others"),        value: (genderBreakdown.O || 0).toLocaleString() },
                  ].map(r => (
                    <div key={r.label} style={{ display: "flex", justifyContent: "space-between", padding: "5px 0", borderBottom: "1px solid #F8FAFC" }}>
                      <span style={{ fontSize: 12, color: "#94A3B8" }}>{r.label}</span>
                      <span style={{ fontSize: 13, color: "#334155", fontWeight: 600 }}>{r.value}</span>
                    </div>
                  ))}
                </div>
              </Card>

              {/* Booth Quick List */}
              <Card title={`${ld("boothsList")} (${totalBooths})`} action={<Btn label={ld("viewAll")} onClick={() => setTab("booths")} />}>
                {booths.length === 0
                  ? <div style={{ padding: "20px 16px", textAlign: "center", color: "#94A3B8", fontSize: 12 }}>{ld("noBooths")}</div>
                  : <div style={{ maxHeight: 220, overflowY: "auto", padding: "10px 16px", display: "flex", flexDirection: "column", gap: 5 }}>
                      {booths.slice(0, 12).map(b => (
                        <Link key={b.id} href={`/SuperAdmin/booths/${b.id}`} style={{ textDecoration: "none" }}>
                          <div style={{ display: "flex", alignItems: "center", gap: 9, padding: "7px 10px", borderRadius: 8, border: "1px solid #F1F5F9", cursor: "pointer" }}>
                            <span style={{ background: "#EFF6FF", color: "#2563EB", fontSize: 11, fontWeight: 700, padding: "2px 7px", borderRadius: 6, flexShrink: 0 }}>#{b.boothNumber}</span>
                            <span style={{ fontSize: 13, color: "#334155", flex: 1, overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>{b.name}</span>
                            <span style={{ fontSize: 11, color: "#94A3B8", flexShrink: 0 }}>{(b.totalVoters || 0).toLocaleString()}</span>
                          </div>
                        </Link>
                      ))}
                      {booths.length > 12 && (
                        <button onClick={() => setTab("booths")} style={{ fontSize: 12, color: "#2563EB", fontWeight: 600, background: "none", border: "none", cursor: "pointer", marginTop: 4 }}>
                          +{booths.length - 12} {ld("moreBoohs")}
                        </button>
                      )}
                    </div>
                }
              </Card>

              {/* Influential Persons — flex:1 to fill remaining height */}
              <Card title={ld("influentialPersons")} action={influencers.length > 0 ? <Btn label={ld("viewAll")} onClick={() => setTab("keyPersons")} /> : null} style={{ flex: 1, display: "flex", flexDirection: "column", minHeight: 120 }}>
                {influencers.length === 0
                  ? <div style={{ flex: 1, display: "flex", alignItems: "center", justifyContent: "center", color: "#94A3B8", fontSize: 12 }}>{ld("noKeyPersons")}</div>
                  : <div style={{ maxHeight: 220, overflowY: "auto" }}>
                      <table style={{ width: "100%", borderCollapse: "collapse" }}>
                        <thead style={{ position: "sticky", top: 0, zIndex: 1, background: "#fff" }}>
                          <tr>{[ld("name"), ld("influence"), ld("category"), ld("status")].map(h => <th key={h} style={th}>{h}</th>)}</tr>
                        </thead>
                        <tbody>
                          {influencers.map((inf, i) => (
                            <tr key={i} style={{ background: i % 2 === 0 ? "#fff" : "#FAFBFC" }}>
                              <td style={{ ...cell, fontWeight: 600 }}>
                                <div style={{ display: "flex", alignItems: "center", gap: 7 }}>
                                  <Avatar name={inf.name || "?"} size={24} />
                                  <span style={{ fontSize: 12, maxWidth: 85, overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>{inf.name || inf.person_name || "—"}</span>
                                </div>
                              </td>
                              <td style={cell}><InfluenceBadge level={inf.influence || inf.level} /></td>
                              <td style={{ ...cell, fontSize: 12, color: "#64748B" }}>{inf.category || inf.caste || "—"}</td>
                              <td style={{ ...cell, fontSize: 11 }}>
                                <span style={{ background: inf.status === "Positive" ? "#F0FDF4" : "#F8FAFC", color: inf.status === "Positive" ? "#15803D" : "#64748B", padding: "1px 7px", borderRadius: 999, fontWeight: 600 }}>
                                  {inf.status || "—"}
                                </span>
                              </td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                }
              </Card>
            </div>

            {/* CENTER */}
            <div style={{ display: "flex", flexDirection: "column", gap: 12, alignSelf: "stretch" }}>

              {/* Booth Wise Breakdown */}
              <div style={{ background: "#fff", borderRadius: 12, border: "1px solid #E8EDF2", overflow: "hidden", minHeight: 90 }}>
                <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", padding: "12px 16px", borderBottom: "1px solid #F1F5F9", flexShrink: 0 }}>
                  <span style={{ fontWeight: 700, fontSize: 13.5, color: "#0F172A" }}>{ld("boothWiseBreakdown")}</span>
                  <Btn label={ld("viewAll")} onClick={() => setTab("booths")} />
                </div>
                {booths.length === 0
                  ? <div style={{ padding: "20px 16px", textAlign: "center", color: "#94A3B8", fontSize: 12 }}>{ld("noBooths")}</div>
                  : <div style={{ maxHeight: 300, overflowY: "auto" }}>
                      <table style={{ width: "100%", borderCollapse: "collapse" }}>
                        <thead style={{ position: "sticky", top: 0, zIndex: 1, background: "#fff" }}>
                          <tr>{[ld("boothNo"), ld("boothName"), ld("voters"), ld("status"), ""].map(h => <th key={h} style={th}>{h}</th>)}</tr>
                        </thead>
                        <tbody>
                          {booths.slice(0, 10).map((b, i) => (
                            <tr key={b.id} style={{ background: i % 2 === 0 ? "#fff" : "#FAFBFC" }}>
                              <td style={{ ...cell, fontWeight: 700, color: "#2563EB" }}>#{b.boothNumber}</td>
                              <td style={{ ...cell, fontWeight: 600, maxWidth: 160, overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>
                                <div>{b.name}</div>
                                {b.pollingStation?.name && <div style={{ fontSize: 11, color: "#94A3B8", fontWeight: 400 }}>{cleanStationName(b.pollingStation.name)}</div>}
                              </td>
                              <td style={{ ...cell, fontWeight: 600 }}>{(b.totalVoters || 0).toLocaleString()}</td>
                              <td style={cell}><BoothStatusBadge status={b.status} label={statusLabel(b.status)} /></td>
                              <td style={cell}><Link href={`/SuperAdmin/booths/${b.id}`} style={{ fontSize: 12, color: "#2563EB", fontWeight: 600, textDecoration: "none" }}>{ld("view")} →</Link></td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                }
              </div>

              {/* Team Assigned — collapsible overview preview (shows first locality team) */}
              <Card title={ld("teamAssigned")} style={{ minHeight: 120 }}>
                {localityTeams.map(t => {
                      const exp = !!localityTeamExpanded[t.id];
                      return (
                        <div key={t.id}>
                          <button onClick={() => setLocalityTeamExpanded(prev => ({ ...prev, [t.id]: !prev[t.id] }))}
                            style={{ width: "100%", padding: "10px 16px", display: "flex", alignItems: "center", justifyContent: "space-between", background: "#fff", border: "none", borderBottom: exp ? "1px solid #F1F5F9" : "none", cursor: "pointer", textAlign: "left" }}>
                            <div>
                              <span style={{ fontWeight: 700, fontSize: 13, color: "#0F172A" }}>{t.name}</span>
                              {t.description && <span style={{ color: "#94A3B8", marginLeft: 8, fontSize: 12 }}>— {t.description}</span>}
                            </div>
                            <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
                              <span style={{ fontSize: 12, color: "#64748B" }}>{t.members?.length || 0} {ld("members")}</span>
                              <span style={{ fontSize: 14, color: "#94A3B8" }}>{exp ? "▲" : "▼"}</span>
                            </div>
                          </button>
                          {exp && (
                            <div style={{ maxHeight: 300, overflowY: "auto", overflowX: "auto" }}>
                              <table style={{ width: "100%", borderCollapse: "collapse", minWidth: 420 }}>
                                <thead style={{ position: "sticky", top: 0, zIndex: 1, background: "#fff" }}>
                                  <tr>{[ld("name"), ld("role"), ld("phone"), ld("status")].map(h => <th key={h} style={th}>{h}</th>)}</tr>
                                </thead>
                                <tbody>
                                  {(t.members || []).map((m, i) => (
                                    <tr key={m.id} style={{ background: i % 2 === 0 ? "#fff" : "#FAFBFC" }}>
                                      <td style={cell}><div style={{ display: "flex", alignItems: "center", gap: 8 }}><Avatar name={`${m.firstName} ${m.lastName}`} size={26} /><span style={{ fontWeight: 600, fontSize: 13 }}>{m.firstName} {m.lastName}</span></div></td>
                                      <td style={{ ...cell, color: "#64748B", textTransform: "capitalize", fontSize: 12 }}>{m.role}</td>
                                      <td style={{ ...cell, fontSize: 12, color: "#64748B" }}>{m.phone || "—"}</td>
                                      <td style={cell}><span style={{ fontSize: 11, fontWeight: 600, padding: "2px 7px", borderRadius: 999, background: m.availabilityStatus === "available" ? "#DCFCE7" : "#F1F5F9", color: m.availabilityStatus === "available" ? "#15803D" : "#64748B" }}>{m.availabilityStatus || "—"}</span></td>
                                    </tr>
                                  ))}
                                  {!t.members?.length && <tr><td colSpan={4} style={{ ...cell, textAlign: "center", color: "#94A3B8" }}>{ld("noMembersYet")}</td></tr>}
                                </tbody>
                              </table>
                            </div>
                          )}
                        </div>
                      );
                    })
                }
              </Card>

              {/* Recent Issues — flex:1 fills remaining height */}
              <div style={{ flex: 1, background: "#fff", borderRadius: 12, border: "1px solid #E8EDF2", display: "flex", flexDirection: "column", overflow: "hidden", minHeight: 120 }}>
                <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", padding: "12px 16px", borderBottom: "1px solid #F1F5F9", flexShrink: 0 }}>
                  <span style={{ fontWeight: 700, fontSize: 13.5, color: "#0F172A" }}>{ld("recentIssues")}</span>
                  <div style={{ display: "flex", gap: 6 }}>
                    <Btn label={ld("addIssue")} icon={PlusCircle} />
                    <Btn label={ld("viewAll")} onClick={() => setTab("issues")} />
                  </div>
                </div>
                <div style={{ flex: 1, overflowY: "auto" }}>
                  <OverviewGrievances localityId={id} th={th} cell={cell} onViewIssue={setGrievanceModal} noIssuesLabel={ld("noIssues")} />
                </div>
              </div>
            </div>

            {/* RIGHT */}
            <div style={{ display: "flex", flexDirection: "column", gap: 12, alignSelf: "stretch", gridColumn: windowWidth >= 860 && windowWidth < 1300 ? "1 / -1" : "auto" }}>

              {/* Voter Category */}
              <Card title={ld("voterCategory")} action={<Btn label={ld("viewAll")} onClick={() => setTab("booths")} />}>
                <div style={{ padding: "14px 16px", overflowY: "auto", maxHeight: 320 }}>
                  {partyBreakdown.length === 0
                    ? <div style={{ textAlign: "center", padding: "6px 0", color: "#94A3B8", fontSize: 12 }}>{ld("noVoterData")}</div>
                    : <div>
                        <div style={{ display: "flex", justifyContent: "center", marginBottom: 12 }}>
                          <DonutChart data={partyBreakdown} total={partyTotal} size={150} totalLabel={ld("total")} />
                        </div>
                        <div style={{ display: "flex", flexDirection: "column", gap: 5 }}>
                          {partyBreakdown.map(p => {
                            const info = partyInfo(p.party);
                            const pct  = partyTotal > 0 ? ((p.count / partyTotal) * 100).toFixed(1) : "0";
                            return (
                              <div key={p.party} style={{ display: "flex", alignItems: "center", gap: 7 }}>
                                <span style={{ width: 12, height: 12, borderRadius: 3, background: info.color, flexShrink: 0 }} />
                                <span style={{ fontSize: 12, color: "#334155", flex: 1 }}>{info.label}</span>
                                <span style={{ fontSize: 12, fontWeight: 700, color: "#0F172A" }}>{p.count.toLocaleString()}</span>
                                <span style={{ fontSize: 11, color: "#94A3B8", width: 46, textAlign: "right" }}>({pct}%)</span>
                              </div>
                            );
                          })}
                        </div>
                      </div>
                  }
                </div>
              </Card>

              {/* Key Persons — flex:1 fills remaining height */}
              <Card title={ld("keyPersons")} style={{ flex: 1, display: "flex", flexDirection: "column", minHeight: 120 }}>
                {keyPersonsList.length === 0
                  ? <div style={{ flex: 1, display: "flex", alignItems: "center", justifyContent: "center", color: "#94A3B8", fontSize: 12 }}>{ld("noKeyPersons")}</div>
                  : <div style={{ maxHeight: 400, overflowY: "auto", overflowX: "hidden" }}>
                    <table style={{ width: "100%", borderCollapse: "collapse", tableLayout: "fixed" }}>
                      <colgroup><col style={{ width: "32%" }} /><col style={{ width: "26%" }} /><col style={{ width: "20%" }} /><col style={{ width: "22%" }} /></colgroup>
                      <thead style={{ position: "sticky", top: 0, zIndex: 1, background: "#fff" }}><tr>{["Name", "Mobile", "Party", "Area"].map(h => <th key={h} style={{ ...th, overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>{h}</th>)}</tr></thead>
                      <tbody>
                        {keyPersonsList.map((kp, i) => (
                          <tr key={i} style={{ background: i % 2 === 0 ? "#fff" : "#FAFBFC" }}>
                            <td style={{ ...cell, fontWeight: 600, overflow: "hidden" }}>
                              <div style={{ display: "flex", alignItems: "center", gap: 7, overflow: "hidden" }}>
                                <Avatar name={kp.name || "?"} size={24} />
                                <span style={{ fontSize: 12, overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>{kp.name || "—"}</span>
                              </div>
                            </td>
                            <td style={{ ...cell, fontSize: 11, color: "#64748B", overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>{kp.mobile || kp.phone || "—"}</td>
                            <td style={{ ...cell, fontSize: 11, overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>{kp.party || kp.community || "—"}</td>
                            <td style={{ ...cell, fontSize: 11, color: "#64748B", overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>{kp.areaOfInfluence || kp.role || "—"}</td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                    </div>
                }
              </Card>

              {/* Important Notes */}
              <Card title={ld("importantNotes")} action={<Btn label={ld("addNote")} icon={PlusCircle} onClick={() => setShowNoteForm(true)} />}>
                {notes.length === 0
                  ? <div style={{ padding: "14px 16px", textAlign: "center", color: "#94A3B8", fontSize: 12 }}>{ld("noNotes")}</div>
                  : <div>
                      {notes.slice(0, 3).map(n => (
                        <div key={n.id} style={{ padding: "10px 16px", borderBottom: "1px solid #F8FAFC", display: "flex", gap: 8 }}>
                          <span style={{ width: 7, height: 7, borderRadius: "50%", background: "#2563EB", flexShrink: 0, marginTop: 4 }} />
                          <div>
                            <div style={{ fontSize: 12, color: "#334155", lineHeight: 1.5 }}>{n.content}</div>
                            <div style={{ fontSize: 10, color: "#94A3B8", marginTop: 2 }}>{new Date(n.createdAt).toLocaleDateString("en-IN", { day: "numeric", month: "short" })}</div>
                          </div>
                        </div>
                      ))}
                      {notes.length > 3 && (
                        <div style={{ padding: "8px 16px" }}>
                          <button onClick={() => setTab("notes")} style={{ fontSize: 12, color: "#2563EB", fontWeight: 600, background: "none", border: "none", cursor: "pointer" }}>{ld("viewAll")} →</button>
                        </div>
                      )}
                    </div>
                }
              </Card>
            </div>
          </div>
        )}

          {/* OVERVIEW BOTTOM: Voter List (5 per page) */}
          {tab === "overview" && (
            <div style={{ marginTop: 14 }}>
              <LocalityVoterList
                ld={ld} t={t} th={th} cell={cell}
                search={voterSearch} setSearch={v => { setVoterSearch(v); setVoterPage(1); setOverviewVPage(1); }}
                party={voterParty}   setParty={v => { setVoterParty(v); setVoterPage(1); setOverviewVPage(1); }}
                gender={voterGender} setGender={v => { setVoterGender(v); setVoterPage(1); setOverviewVPage(1); }}
                voters={voters} total={voterTotal} loading={voterLoading}
                overviewMode ovPage={overviewVPage} setOvPage={setOverviewVPage} ovLimit={OV_LIMIT}
                onViewAllVoters={() => setTab("voterList")}
                onViewVoter={vid => setVoterModal(vid)}
              />
            </div>
          )}

        {/* ════ VOTER LIST TAB ════ */}
        {tab === "voterList" && (
          <LocalityVoterList
            ld={ld} t={t} th={th} cell={cell}
            search={voterSearch} setSearch={v => { setVoterSearch(v); setVoterPage(1); }}
            party={voterParty}   setParty={v => { setVoterParty(v); setVoterPage(1); }}
            gender={voterGender} setGender={v => { setVoterGender(v); setVoterPage(1); }}
            voters={voters} total={voterTotal} loading={voterLoading} limit={VLIMIT}
            page={voterPage} setPage={setVoterPage}
            onViewVoter={vid => setVoterModal(vid)}
          />
        )}

        {/* ════ BOOTHS TAB ════ */}
        {tab === "booths" && (
          <div style={{ background: "#fff", borderRadius: 12, border: "1px solid #E8EDF2", overflow: "hidden" }}>
            <div style={{ padding: "12px 18px", borderBottom: "1px solid #F1F5F9", display: "flex", justifyContent: "space-between", alignItems: "center" }}>
              <span style={{ fontSize: 14, fontWeight: 700, color: "#0F172A" }}>{ld("allBoothsIn")} {locality.name} ({booths.length})</span>
              <button style={{ display: "flex", alignItems: "center", gap: 4, padding: "7px 14px", borderRadius: 7, border: "1px solid #E2E8F0", background: "#fff", color: "#334155", fontSize: 12, fontWeight: 600, cursor: "pointer" }}>
                <Download size={12} /> {ld("export")}
              </button>
            </div>
            {booths.length === 0
              ? <div style={{ padding: 48, textAlign: "center", color: "#94A3B8" }}>{ld("noBooths")}</div>
              : <div style={{ overflowX: "auto" }}>
                  <table style={{ width: "100%", borderCollapse: "collapse", minWidth: 700 }}>
                    <thead>
                      <tr>{[ld("boothNo"), ld("boothName"), ld("pollingStation"), ld("voters"), ld("male"), ld("female"), ld("status"), ""].map(h => <th key={h} style={th}>{h}</th>)}</tr>
                    </thead>
                    <tbody>
                      {booths.map((b, i) => (
                        <tr key={b.id} style={{ background: i % 2 === 0 ? "#fff" : "#FAFBFC" }}>
                          <td style={{ ...cell, fontWeight: 700, color: "#2563EB" }}>#{b.boothNumber}</td>
                          <td style={{ ...cell, fontWeight: 600 }}>{b.name}</td>
                          <td style={{ ...cell, fontSize: 12, color: "#64748B" }}>{cleanStationName(b.pollingStation?.name) || "—"}</td>
                          <td style={{ ...cell, fontWeight: 600 }}>{(b.totalVoters || 0).toLocaleString()}</td>
                          <td style={{ ...cell, color: "#1D4ED8" }}>{b.maleVoters ? b.maleVoters.toLocaleString() : "—"}</td>
                          <td style={{ ...cell, color: "#BE185D" }}>{b.femaleVoters ? b.femaleVoters.toLocaleString() : "—"}</td>
                          <td style={cell}><BoothStatusBadge status={b.status} label={statusLabel(b.status)} /></td>
                          <td style={cell}><Link href={`/SuperAdmin/booths/${b.id}`} style={{ fontSize: 12, color: "#2563EB", fontWeight: 600, textDecoration: "none" }}>{ld("view")} →</Link></td>
                        </tr>
                      ))}
                    </tbody>
                    <tfoot>
                      <tr style={{ background: "#F8FAFC" }}>
                        <td colSpan={3} style={{ ...cell, fontWeight: 700, color: "#0F172A" }}>{ld("total")}</td>
                        <td style={{ ...cell, fontWeight: 700, color: "#0F172A" }}>{totalVoters.toLocaleString()}</td>
                        <td style={{ ...cell, fontWeight: 700, color: "#1D4ED8" }}>{(genderBreakdown.M || 0).toLocaleString()}</td>
                        <td style={{ ...cell, fontWeight: 700, color: "#BE185D" }}>{(genderBreakdown.F || 0).toLocaleString()}</td>
                        <td colSpan={2} style={cell} />
                      </tr>
                    </tfoot>
                  </table>
                </div>
            }
          </div>
        )}

        {/* ════ TEAM TAB ════ */}
        {tab === "team" && (
          <div style={{ display: "flex", flexDirection: "column", gap: 14 }}>

            {localityTeams.map(t => {
              const exp = !!localityTeamExpanded[t.id];
              return (
                <div key={t.id} style={{ background: "#fff", borderRadius: 12, border: "1px solid #E8EDF2", overflow: "hidden" }}>
                  <button onClick={() => setLocalityTeamExpanded(prev => ({ ...prev, [t.id]: !prev[t.id] }))}
                    style={{ width: "100%", padding: "14px 18px", background: "#F8FAFC", border: "none", borderBottom: exp ? "1px solid #E8EDF2" : "none", cursor: "pointer", display: "flex", justifyContent: "space-between", alignItems: "center", textAlign: "left" }}>
                    <div>
                      <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
                        <span style={{ fontWeight: 700, fontSize: 15, color: "#0F172A" }}>{t.name}</span>
                        <span style={{ fontSize: 10, fontWeight: 700, padding: "2px 8px", borderRadius: 999, background: "#DCFCE7", color: "#15803D" }}>Locality Team</span>
                      </div>
                      {t.description && <div style={{ fontSize: 12, color: "#64748B", marginTop: 2 }}>{t.description}</div>}
                    </div>
                    <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
                      <span style={{ fontSize: 13, color: "#64748B" }}>{t.members?.length || 0} {ld("members")}</span>
                      <span style={{ fontSize: 14, color: "#94A3B8" }}>{exp ? "▲" : "▼"}</span>
                    </div>
                  </button>
                  {exp && (
                    <div style={{ display: "flex", flexDirection: "column", gap: 8, padding: 16 }}>
                      {(t.members || []).map(m => (
                        <div key={m.id} style={{ display: "flex", alignItems: "center", gap: 14, padding: "12px 16px", border: "1px solid #F1F5F9", borderRadius: 10 }}>
                          <Avatar name={`${m.firstName} ${m.lastName}`} size={40} />
                          <div style={{ flex: 1 }}>
                            <div style={{ fontWeight: 600, fontSize: 14, color: "#0F172A" }}>{m.firstName} {m.lastName}</div>
                            <div style={{ fontSize: 12, color: "#94A3B8", textTransform: "capitalize" }}>{m.role}</div>
                          </div>
                          {m.phone && <div style={{ display: "flex", alignItems: "center", gap: 4, fontSize: 13, color: "#64748B" }}><Phone size={13} />{m.phone}</div>}
                          <span style={{ fontSize: 11, fontWeight: 700, padding: "3px 10px", borderRadius: 999, background: m.availabilityStatus === "available" ? "#DCFCE7" : "#F1F5F9", color: m.availabilityStatus === "available" ? "#15803D" : "#64748B" }}>
                            {m.availabilityStatus || "—"}
                          </span>
                        </div>
                      ))}
                      {!t.members?.length && <div style={{ textAlign: "center", padding: 24, color: "#94A3B8" }}>{ld("noMembersYet")}</div>}
                    </div>
                  )}
                </div>
              );
            })}

            {boothTeams.map(bt => {
              const btBooth  = booths.find(b => b.id === bt.boothId);
              const expanded = !!boothTeamExpanded[bt.id];
              return (
                <div key={bt.id} style={{ background: "#fff", borderRadius: 12, border: "1px solid #E8EDF2", overflow: "hidden" }}>
                  <button onClick={() => setBoothTeamExpanded(prev => ({ ...prev, [bt.id]: !prev[bt.id] }))}
                    style={{ width: "100%", padding: "14px 18px", background: "#F8FAFC", border: "none", borderBottom: expanded ? "1px solid #E8EDF2" : "none", cursor: "pointer", display: "flex", justifyContent: "space-between", alignItems: "center", textAlign: "left" }}>
                    <div>
                      <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
                        <span style={{ fontWeight: 700, fontSize: 15, color: "#0F172A" }}>{bt.name}</span>
                        <span style={{ fontSize: 10, fontWeight: 700, padding: "2px 8px", borderRadius: 999, background: "#DBEAFE", color: "#1D4ED8" }}>
                          Booth {btBooth?.boothNumber || bt.boothId}
                        </span>
                      </div>
                      {bt.description && <div style={{ fontSize: 12, color: "#64748B", marginTop: 2 }}>{bt.description}</div>}
                    </div>
                    <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
                      <span style={{ fontSize: 13, color: "#64748B" }}>{bt.members?.length || 0} members</span>
                      <span style={{ fontSize: 14, color: "#94A3B8" }}>{expanded ? "▲" : "▼"}</span>
                    </div>
                  </button>
                  {expanded && (
                    <div style={{ display: "flex", flexDirection: "column", gap: 8, padding: 16 }}>
                      {(bt.members || []).map(m => (
                        <div key={m.id} style={{ display: "flex", alignItems: "center", gap: 14, padding: "12px 16px", border: "1px solid #F1F5F9", borderRadius: 10 }}>
                          <Avatar name={`${m.firstName} ${m.lastName}`} size={40} />
                          <div style={{ flex: 1 }}>
                            <div style={{ fontWeight: 600, fontSize: 14, color: "#0F172A" }}>{m.firstName} {m.lastName}</div>
                            <div style={{ fontSize: 12, color: "#94A3B8", textTransform: "capitalize" }}>{m.role}</div>
                          </div>
                          {m.phone && <div style={{ display: "flex", alignItems: "center", gap: 4, fontSize: 13, color: "#64748B" }}><Phone size={13} />{m.phone}</div>}
                          <span style={{ fontSize: 11, fontWeight: 700, padding: "3px 10px", borderRadius: 999, background: m.availabilityStatus === "available" ? "#DCFCE7" : "#F1F5F9", color: m.availabilityStatus === "available" ? "#15803D" : "#64748B" }}>
                            {m.availabilityStatus || "—"}
                          </span>
                        </div>
                      ))}
                      {!bt.members?.length && <div style={{ textAlign: "center", padding: 24, color: "#94A3B8" }}>No members yet</div>}
                    </div>
                  )}
                </div>
              );
            })}

            {unassigned.length > 0 && (
              <div style={{ background: "#fff", borderRadius: 12, border: "1px solid #E8EDF2", overflow: "hidden" }}>
                <button onClick={() => setLocalityTeamExpanded(prev => ({ ...prev, __unassigned: !prev.__unassigned }))}
                  style={{ width: "100%", padding: "14px 18px", background: "#F8FAFC", border: "none", borderBottom: localityTeamExpanded.__unassigned ? "1px solid #E8EDF2" : "none", cursor: "pointer", display: "flex", justifyContent: "space-between", alignItems: "center", textAlign: "left" }}>
                  <div>
                    <span style={{ fontWeight: 700, fontSize: 15, color: "#0F172A" }}>Individual Members</span>
                    <div style={{ fontSize: 12, color: "#94A3B8", marginTop: 2 }}>Area-assigned to this locality but not part of any team</div>
                  </div>
                  <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
                    <span style={{ fontSize: 13, color: "#64748B" }}>{unassigned.length} members</span>
                    <span style={{ fontSize: 14, color: "#94A3B8" }}>{localityTeamExpanded.__unassigned ? "▲" : "▼"}</span>
                  </div>
                </button>
                {localityTeamExpanded.__unassigned && (
                  <div style={{ display: "flex", flexDirection: "column", gap: 8, padding: 16 }}>
                    {unassigned.map(m => (
                      <div key={m.id} style={{ display: "flex", alignItems: "center", gap: 14, padding: "12px 16px", border: "1px solid #F1F5F9", borderRadius: 10 }}>
                        <Avatar name={`${m.firstName} ${m.lastName}`} size={38} />
                        <div style={{ flex: 1 }}>
                          <div style={{ fontWeight: 600, fontSize: 14, color: "#0F172A" }}>{m.firstName} {m.lastName}</div>
                          <div style={{ fontSize: 12, color: "#94A3B8", textTransform: "capitalize" }}>{m.role}</div>
                        </div>
                        {m.phone && <div style={{ display: "flex", alignItems: "center", gap: 4, fontSize: 13, color: "#64748B" }}><Phone size={13} />{m.phone}</div>}
                        <span style={{ fontSize: 10, fontWeight: 700, padding: "2px 8px", borderRadius: 999, background: "#FEF3C7", color: "#B45309" }}>Unassigned</span>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            )}

            {committee.length > 0 && (
              <div style={{ background: "#fff", borderRadius: 12, border: "1px solid #E8EDF2", overflow: "hidden" }}>
                <button onClick={() => setCommitteeExpanded(v => !v)}
                  style={{ width: "100%", padding: "14px 18px", background: "#F8FAFC", border: "none", borderBottom: committeeExpanded ? "1px solid #E8EDF2" : "none", cursor: "pointer", display: "flex", justifyContent: "space-between", alignItems: "center", textAlign: "left" }}>
                  <div>
                    <span style={{ fontWeight: 700, fontSize: 15, color: "#0F172A" }}>Booth Committee</span>
                    <div style={{ fontSize: 12, color: "#94A3B8", marginTop: 2 }}>Formally assigned committee workers across all booths in this locality</div>
                  </div>
                  <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
                    <span style={{ fontSize: 13, color: "#64748B" }}>{committee.length} members</span>
                    <span style={{ fontSize: 14, color: "#94A3B8" }}>{committeeExpanded ? "▲" : "▼"}</span>
                  </div>
                </button>
                {committeeExpanded && (
                  <div style={{ overflowX: "auto" }}>
                    <table style={{ width: "100%", borderCollapse: "collapse", minWidth: 540 }}>
                      <thead>
                        <tr>{["Worker Name", "Position", "Village", "Mobile", "Remarks"].map(h => <th key={h} style={th}>{h}</th>)}</tr>
                      </thead>
                      <tbody>
                        {committee.map((m, i) => (
                          <tr key={m.id} style={{ background: i % 2 === 0 ? "#fff" : "#FAFBFC" }}>
                            <td style={{ ...cell, fontWeight: 600 }}>{m.workerName}</td>
                            <td style={{ ...cell, fontSize: 12 }}>{m.position}</td>
                            <td style={{ ...cell, fontSize: 12, color: "#64748B" }}>{m.villageName}</td>
                            <td style={{ ...cell, fontSize: 12 }}><a href={`tel:${m.mobileNumber}`} style={{ color: "#2563EB", textDecoration: "none" }}>{m.mobileNumber}</a></td>
                            <td style={{ ...cell, fontSize: 12, color: "#94A3B8" }}>{m.remarks || "—"}</td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                )}
              </div>
            )}
          </div>
        )}

        {/* ════ KEY PERSONS TAB ════ */}
        {tab === "keyPersons" && (() => {
          // Master category lookup: name → { label, fields }
          const catMap = {};
          kpCategories.forEach(c => { catMap[c.name] = { label: c.label, fields: c.fields || [] }; });

          // Old data from ground surveys keyed by category name
          const legacyByName = {
            keyPoliticalWorkers:     kp?.keyPoliticalWorkers   || [],
            communityLeaders:        kp?.communityLeaders       || [],
            influencers:             kp?.influencers            || [],
            panchayatLeadership:     kp?.panchayatLeadership    || [],
            prominentCandidates:     kp?.prominentCandidates    || [],
            historicalPollingAgents: kp?.historicalPollingAgents|| [],
            dissatisfiedCadre:       kp?.dissatisfiedCadre      || [],
            socialMediaGroups:       kp?.socialMediaGroups      || [],
            religiousGroups:         kp?.religiousGroups        || [],
            sportsGroups:            kp?.sportsGroups           || [],
          };

          // Build merged map: categoryName → { label, fields, items[] }
          const merged = {};
          const ensure = (name, catLabel, catFields) => {
            if (!merged[name]) {
              merged[name] = {
                label:  catMap[name]?.label  || catLabel || name,
                fields: (catMap[name]?.fields?.length ? catMap[name].fields : catFields) || [],
                items: [],
              };
            }
          };
          newKeyPersons.forEach(item => {
            const name = item.category?.name || 'other';
            ensure(name, item.category?.label, item.category?.fields);
            merged[name].items.push({ data: item.data });
          });
          Object.entries(legacyByName).forEach(([name, persons]) => {
            persons.forEach(p => {
              ensure(name);
              merged[name].items.push({ data: p });
            });
          });

          const sections = Object.values(merged).filter(s => s.items.length > 0);
          return (
            <div style={{ background: "#fff", borderRadius: 12, border: "1px solid #E8EDF2", padding: 24 }}>
              <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 20 }}>
                <span style={{ fontSize: 16, fontWeight: 700, color: "#0F172A" }}>Key Persons</span>
                <button onClick={() => setKpFormOpen(true)} style={{ display: "flex", alignItems: "center", gap: 6, background: "#0A2342", color: "#fff", border: "none", borderRadius: 8, padding: "8px 14px", fontSize: 13, fontWeight: 600, cursor: "pointer" }}>
                  <PlusCircle size={15} /> Add Key Person
                </button>
              </div>
              <div style={{ display: "flex", flexDirection: "column", gap: 24 }}>
                {sections.length === 0 && <div style={{ textAlign: "center", padding: 48, color: "#94A3B8" }}>{ld("noKeyPersons")}</div>}
                {sections.map(({ label, fields, items }) => {
                  const nameKey = (fields.find(f => f.key === 'name') || fields[0])?.key;
                  return (
                  <div key={label}>
                    <h3 style={{ fontSize: 15, fontWeight: 700, color: "#0F172A", marginBottom: 12 }}>{label}</h3>
                    <div style={{ overflowX: "auto" }}>
                      <table style={{ width: "100%", borderCollapse: "collapse", minWidth: 400 }}>
                        <thead><tr>{fields.map(f => <th key={f.key} style={th}>{f.label}</th>)}</tr></thead>
                        <tbody>
                          {items.map((item, i) => (
                            <tr key={i} style={{ background: i % 2 === 0 ? "#fff" : "#FAFBFC" }}>
                              {fields.map((f) => {
                                const isName = f.key === nameKey;
                                return (
                                  <td key={f.key} style={{ ...cell, fontWeight: isName ? 600 : 400, fontSize: isName ? 13 : 12, color: isName ? "#0F172A" : "#64748B" }}>
                                    {isName
                                      ? <div style={{ display: "flex", alignItems: "center", gap: 9 }}><Avatar name={item.data?.[f.key] || "?"} size={30} />{item.data?.[f.key] || "—"}</div>
                                      : item.data?.[f.key] || "—"}
                                  </td>
                                );
                              })}
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                  </div>
                  );
                })}
              </div>
            </div>
          );
        })()}

        {/* ════ ISSUES TAB ════ */}
        {tab === "issues" && (
          <div style={{ background: "#fff", borderRadius: 12, border: "1px solid #E8EDF2", overflow: "hidden" }}>
            <div style={{ padding: "12px 18px", borderBottom: "1px solid #F1F5F9" }}>
              <span style={{ fontSize: 14, fontWeight: 700, color: "#0F172A" }}>{grvTotal} {ld("issuesIn")} {locality.name}</span>
            </div>
            {grvLoading
              ? <div style={{ padding: 40, textAlign: "center", color: "#94A3B8" }}>Loading…</div>
              : grievances.length === 0
              ? <div style={{ padding: 48, textAlign: "center", color: "#94A3B8" }}>{ld("noIssues")}</div>
              : <div style={{ overflowX: "auto" }}>
                  <table style={{ width: "100%", borderCollapse: "collapse" }}>
                    <thead><tr>{["Ticket", ld("category"), "Description", "Booth", "Urgency", ld("status"), "Date", ""].map(h => <th key={h} style={th}>{h}</th>)}</tr></thead>
                    <tbody>
                      {grievances.map((g, i) => (
                        <tr key={g.id} style={{ background: i % 2 === 0 ? "#fff" : "#FAFBFC", cursor: "pointer" }} onClick={() => setGrievanceModal(g.id)}>
                          <td style={{ ...cell, fontFamily: "monospace", fontSize: 12, color: "#64748B" }}>#{g.ticketId}</td>
                          <td style={{ ...cell, fontWeight: 600 }}>{g.category}</td>
                          <td style={{ ...cell, maxWidth: 220, overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>{g.narrative}</td>
                          <td style={{ ...cell, fontSize: 12, color: "#64748B" }}>{g.booth?.boothNumber ? `#${g.booth.boothNumber}` : "—"}</td>
                          <td style={cell}>
                            <span style={{ fontSize: 11, fontWeight: 700, padding: "2px 7px", borderRadius: 999, background: g.urgency === "high" ? "#FEE2E2" : g.urgency === "medium" ? "#FEF3C7" : "#F1F5F9", color: g.urgency === "high" ? "#DC2626" : g.urgency === "medium" ? "#B45309" : "#64748B" }}>
                              {g.urgency}
                            </span>
                          </td>
                          <td style={cell}>
                            <div style={{ display: "flex", alignItems: "center" }}>
                              <span style={{ display: "inline-block", width: 7, height: 7, borderRadius: "50%", background: { new:"#EF4444",assigned:"#F97316",in_progress:"#3B82F6",resolved:"#22C55E",closed:"#94A3B8" }[g.status]||"#94A3B8", marginRight: 5 }} />
                              <span style={{ textTransform: "capitalize", fontSize: 12 }}>{g.status?.replace("_", " ")}</span>
                            </div>
                          </td>
                          <td style={{ ...cell, fontSize: 12, color: "#94A3B8" }}>{g.createdAt ? new Date(g.createdAt).toLocaleDateString("en-IN", { day: "numeric", month: "short" }) : "—"}</td>
                          <td style={cell}><button onClick={e => { e.stopPropagation(); setGrievanceModal(g.id); }} style={{ fontSize: 11, color: "#2563EB", fontWeight: 600, background: "none", border: "1px solid #BFDBFE", borderRadius: 5, padding: "2px 8px", cursor: "pointer" }}>View</button></td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
            }
            {grvTotal > 15 && (
              <div style={{ padding: "10px 18px", display: "flex", justifyContent: "space-between", alignItems: "center", borderTop: "1px solid #F1F5F9" }}>
                <button onClick={() => setGrvPage(p => Math.max(1, p - 1))} disabled={grvPage === 1} style={{ padding: "5px 12px", borderRadius: 7, border: "1px solid #E2E8F0", background: "#fff", cursor: grvPage === 1 ? "not-allowed" : "pointer", fontSize: 12 }}>Prev</button>
                <span style={{ fontSize: 12, color: "#64748B" }}>{ld("pages")} {grvPage} {ld("of")} {Math.ceil(grvTotal / 15)}</span>
                <button onClick={() => setGrvPage(p => p + 1)} disabled={grvPage >= Math.ceil(grvTotal / 15)} style={{ padding: "5px 12px", borderRadius: 7, border: "1px solid #E2E8F0", background: "#fff", cursor: grvPage >= Math.ceil(grvTotal / 15) ? "not-allowed" : "pointer", fontSize: 12 }}>Next</button>
              </div>
            )}
          </div>
        )}

        {/* ════ SAKHI DATA TAB ════ */}
        {tab === "sakhiData" && (
          <LocalitySakhiSection
            locality={locality}
            booths={booths}
            onCountChange={setSakhiCount}
          />
        )}

        {/* ════ DO LETTER DATA TAB ════ */}
        {tab === "doLetterData" && (
          <LocalityDoLettersSection
            locality={locality}
            booths={booths}
            onCountChange={setDoLetterCount}
          />
        )}

        {/* ════ VISITING MANAGEMENT DATA TAB ════ */}
        {tab === "visitingManagementData" && (
          <LocalityVisitingSection
            locality={locality}
            booths={booths}
            onCountChange={setVisitingCount}
          />
        )}

        {/* ════ NOTES TAB ════ */}
        {tab === "notes" && (
          <div style={{ background: "#fff", borderRadius: 12, border: "1px solid #E8EDF2", overflow: "hidden" }}>
            <div style={{ padding: "12px 18px", borderBottom: "1px solid #F1F5F9", display: "flex", justifyContent: "space-between", alignItems: "center", flexWrap: "wrap", gap: 8 }}>
              <div style={{ display: "flex", gap: 4 }}>
                {["all","locality","team","strategy"].map(cat => (
                  <button key={cat} onClick={() => setNoteFilter(cat)}
                    style={{ padding: "6px 12px", borderRadius: 7, border: "1px solid", fontSize: 12, fontWeight: 600, cursor: "pointer", borderColor: noteFilter===cat?"#2563EB":"#E2E8F0", background: noteFilter===cat?"#EFF6FF":"#fff", color: noteFilter===cat?"#2563EB":"#64748B" }}>
                    {cat === "all" ? ld("noteAll") : cat === "locality" ? ld("noteBooth") : cat === "team" ? ld("noteTeam") : ld("noteStrategy")}
                  </button>
                ))}
              </div>
              <Btn label={ld("addNote")} icon={PlusCircle} variant="primary" onClick={() => setShowNoteForm(true)} />
            </div>

            {/* Strategic assessments from booth surveys */}
            {kp?.strategicAssessments?.length > 0 && (
              <div style={{ padding: "14px 18px", borderBottom: "1px solid #F1F5F9" }}>
                <div style={{ fontSize: 12, fontWeight: 700, color: "#64748B", marginBottom: 6 }}>{ld("strategicAssessment")}</div>
                {kp.strategicAssessments.map((text, i) => (
                  <div key={i} style={{ background: "#F8FAFC", borderRadius: 10, padding: 14, fontSize: 13, color: "#334155", lineHeight: 1.7, marginBottom: i < kp.strategicAssessments.length - 1 ? 8 : 0 }}>
                    {text}
                  </div>
                ))}
              </div>
            )}

            {filteredNotes.length === 0
              ? <div style={{ padding: 48, textAlign: "center", color: "#94A3B8" }}>{ld("noNotes")}</div>
              : filteredNotes.map(n => (
                  <div key={n.id} style={{ padding: "14px 18px", borderBottom: "1px solid #F1F5F9", display: "flex", gap: 12 }}>
                    <span style={{ width: 8, height: 8, borderRadius: "50%", background: n.category==="locality"?"#2563EB":n.category==="team"?"#10B981":"#F59E0B", flexShrink: 0, marginTop: 5 }} />
                    <div style={{ flex: 1 }}>
                      <div style={{ fontSize: 13, color: "#334155", lineHeight: 1.6 }}>{n.content}</div>
                      <div style={{ fontSize: 11, color: "#94A3B8", marginTop: 4 }}>
                        {new Date(n.createdAt).toLocaleDateString("en-IN", { day: "numeric", month: "short" })}
                        <span style={{ marginLeft: 8, background: "#F1F5F9", color: "#64748B", fontSize: 10, fontWeight: 600, padding: "1px 6px", borderRadius: 999, textTransform: "capitalize" }}>{n.category}</span>
                      </div>
                    </div>
                  </div>
                ))
            }
          </div>
        )}

      </div>

      {/* ── Add Key Person Modal ── */}
      {kpFormOpen && (
      <div style={{ position: "fixed", inset: 0, background: "rgba(0,0,0,0.45)", zIndex: 1000, display: "flex", alignItems: "center", justifyContent: "center", padding: 16 }}>
        <div style={{ background: "#fff", borderRadius: 16, width: "100%", maxWidth: 520, maxHeight: "90vh", overflowY: "auto", padding: 28 }}>
          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 20 }}>
            <span style={{ fontSize: 17, fontWeight: 700, color: "#0F172A" }}>Add Key Person</span>
            <button onClick={() => { setKpFormOpen(false); setKpFormBooth(null); setKpFormCategory(''); setKpFormData({}); }} style={{ background: "none", border: "none", cursor: "pointer", color: "#64748B" }}><X size={20} /></button>
          </div>

          {/* Booth picker */}
          <div style={{ marginBottom: 16 }}>
            <label style={{ fontSize: 12, fontWeight: 600, color: "#475569", display: "block", marginBottom: 6 }}>Booth <span style={{ color: "#EF4444" }}>*</span></label>
            <select
              value={kpFormBooth?.id || ''}
              onChange={e => {
                const b = booths.find(b => b.id === e.target.value);
                setKpFormBooth(b || null);
              }}
              style={{ width: "100%", border: "1px solid #E2E8F0", borderRadius: 7, padding: "9px 10px", fontSize: 13, color: "#0F172A", background: "#FAFBFF" }}
            >
              <option value="">Select booth…</option>
              {booths.map(b => (
                <option key={b.id} value={b.id}>Booth #{b.boothNumber}{b.name ? ` — ${b.name}` : ''}</option>
              ))}
            </select>
          </div>

          {/* Category picker */}
          <div style={{ marginBottom: 20 }}>
            <label style={{ fontSize: 12, fontWeight: 600, color: "#475569", display: "block", marginBottom: 6 }}>Category <span style={{ color: "#EF4444" }}>*</span></label>
            <select
              value={kpFormCategory}
              onChange={e => { setKpFormCategory(e.target.value); setKpFormData({}); }}
              style={{ width: "100%", border: "1px solid #E2E8F0", borderRadius: 7, padding: "9px 10px", fontSize: 13, color: "#0F172A", background: "#FAFBFF" }}
            >
              <option value="">Select category…</option>
              {kpCategories.map(c => <option key={c.id} value={c.id}>{c.label}</option>)}
            </select>
          </div>

          {/* Dynamic fields */}
          {kpFormCategory && (() => {
            const cat = kpCategories.find(c => c.id === kpFormCategory);
            return (cat?.fields || []).map(f => (
              <div key={f.key} style={{ marginBottom: 14 }}>
                <label style={{ fontSize: 12, fontWeight: 600, color: "#475569", display: "block", marginBottom: 5 }}>{f.label}</label>
                <input
                  value={kpFormData[f.key] || ''}
                  onChange={e => setKpFormData(prev => ({ ...prev, [f.key]: e.target.value }))}
                  placeholder={f.label}
                  style={{ width: "100%", border: "1px solid #E2E8F0", borderRadius: 7, padding: "9px 10px", fontSize: 13, color: "#0F172A", background: "#FAFBFF", boxSizing: "border-box" }}
                />
              </div>
            ));
          })()}

          <div style={{ display: "flex", gap: 10, marginTop: 24 }}>
            <button
              onClick={() => { setKpFormOpen(false); setKpFormBooth(null); setKpFormCategory(''); setKpFormData({}); }}
              style={{ flex: 1, padding: "10px 0", border: "1px solid #E2E8F0", borderRadius: 8, background: "#fff", fontSize: 13, fontWeight: 600, color: "#64748B", cursor: "pointer" }}
            >Cancel</button>
            <button
              onClick={handleSaveKeyPerson}
              disabled={kpSaving}
              style={{ flex: 2, padding: "10px 0", border: "none", borderRadius: 8, background: "#0A2342", color: "#fff", fontSize: 13, fontWeight: 700, cursor: "pointer", opacity: kpSaving ? 0.6 : 1 }}
            >{kpSaving ? 'Saving…' : 'Save Key Person'}</button>
          </div>
        </div>
      </div>
      )}
    </div>
  );
}

// ── Overview tab: recent grievances ──────────────────────────────────────────

function OverviewGrievances({ localityId, th, cell, onViewIssue, noIssuesLabel }) {
  const [items, setItems]     = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!localityId) return;
    grievancesApi.list({ localityId, page: 1, limit: 5 })
      .then(r => { if (r?.success) { const d = r.data; setItems(d.grievances || d.data || []); } })
      .finally(() => setLoading(false));
  }, [localityId]);

  if (loading) return <div style={{ padding: "10px 16px", color: "#94A3B8", fontSize: 12 }}>Loading…</div>;
  if (!items.length) return <div style={{ padding: "10px 16px", textAlign: "center", color: "#94A3B8", fontSize: 12 }}>{noIssuesLabel || "No issues reported yet"}</div>;

  return (
    <table style={{ width: "100%", borderCollapse: "collapse" }}>
      <thead><tr>{["#", "Issue", "Status", "Date", ""].map(h => <th key={h} style={th}>{h}</th>)}</tr></thead>
      <tbody>
        {items.map((g, i) => (
          <tr key={g.id} style={{ background: i % 2 === 0 ? "#fff" : "#FAFBFC", cursor: "pointer" }} onClick={() => onViewIssue?.(g.id)}>
            <td style={{ ...cell, fontFamily: "monospace", fontSize: 12, color: "#64748B" }}>#{g.ticketId}</td>
            <td style={{ ...cell, fontWeight: 600, maxWidth: 160, overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>{g.category}</td>
            <td style={cell}>
              <div style={{ display: "flex", alignItems: "center" }}>
                <span style={{ display: "inline-block", width: 7, height: 7, borderRadius: "50%", background: { new:"#EF4444",assigned:"#F97316",in_progress:"#3B82F6",resolved:"#22C55E",closed:"#94A3B8" }[g.status]||"#94A3B8", marginRight: 5 }} />
                <span style={{ textTransform: "capitalize", fontSize: 12 }}>{g.status?.replace("_", " ")}</span>
              </div>
            </td>
            <td style={{ ...cell, fontSize: 11, color: "#94A3B8" }}>{g.createdAt ? new Date(g.createdAt).toLocaleDateString("en-IN", { day: "numeric", month: "short" }) : "—"}</td>
            <td style={cell}><button onClick={e => { e.stopPropagation(); onViewIssue?.(g.id); }} style={{ fontSize: 11, color: "#2563EB", fontWeight: 600, background: "none", border: "1px solid #BFDBFE", borderRadius: 5, padding: "2px 8px", cursor: "pointer" }}>View</button></td>
          </tr>
        ))}
      </tbody>
    </table>
  );
}

// ── Locality Voter List ───────────────────────────────────────────────────────

function LocalityVoterList({ ld, t, th, cell, search, setSearch, party, setParty, gender, setGender, page, setPage, voters, total, loading, limit = 20, onViewVoter, overviewMode, ovPage, setOvPage, ovLimit = 5, onViewAllVoters }) {
  const { langCode } = useLanguage();
  const totalPages  = Math.ceil(total / limit);
  const displayList = overviewMode ? voters.slice((ovPage-1)*ovLimit, ovPage*ovLimit) : voters;
  const ovTotalPages = overviewMode ? Math.ceil(voters.length / ovLimit) : 0;

  const renderCard = (v) => {
    const c = SIDE_CARD_COLORS[v.expectedVoterSide] || SIDE_CARD_COLORS.Unknown;
    const name = voterDisplayName(v, langCode);
    return (
      <div
        key={v.id}
        onClick={() => onViewVoter?.(v.id)}
        style={{ background: c.bg, border: `1px solid ${c.border}`, borderRadius: 8, padding: '10px 12px', cursor: 'pointer', transition: 'box-shadow 0.15s, transform 0.1s' }}
        onMouseEnter={e => { e.currentTarget.style.boxShadow = '0 4px 14px rgba(0,0,0,0.12)'; e.currentTarget.style.transform = 'translateY(-1px)'; }}
        onMouseLeave={e => { e.currentTarget.style.boxShadow = 'none'; e.currentTarget.style.transform = 'none'; }}
      >
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 8 }}>
          <div style={{ border: `1px solid ${c.accent}`, borderRadius: 3, padding: '1px 7px', fontSize: 12, fontWeight: 700, color: c.accent, background: '#fff' }}>
            {v.serialNumber || v.voterNumber || '—'}
          </div>
          <span style={{ fontSize: 10, fontFamily: 'monospace', color: '#6b7280', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap', maxWidth: '65%' }}>{v.epicNumber || ''}</span>
        </div>
        <div style={{ display: 'flex', gap: 10, alignItems: 'flex-start' }}>
          <div style={{ flex: 1, fontSize: 11.5, color: '#1f2937', lineHeight: 1.65, minWidth: 0 }}>
            <div style={{ display: 'flex', gap: 4 }}>
              <span style={{ color: '#6b7280', flexShrink: 0 }}>{t('voters.detail.name') || 'ਨਾਮ'}:</span>
              <span style={{ fontWeight: 600, color: '#111', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{name || '—'}</span>
              {v.isHead && <Crown size={11} color="#d97706" style={{ flexShrink: 0 }} />}
            </div>
            <div style={{ display: 'flex', gap: 4 }}>
              <span style={{ color: '#6b7280', flexShrink: 0 }}>{t('voters.detail.relativeName') || 'ਪਿਤਾ/ਪਤੀ'}:</span>
              <span style={{ overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{voterRelativeName(v, langCode) || '—'}</span>
            </div>
            <div style={{ display: 'flex', gap: 4 }}>
              <span style={{ color: '#6b7280', flexShrink: 0 }}>{t('voters.detail.houseNo') || 'ਮਕਾਨ ਨੰ'}:</span>
              <span>{v.address || '—'}</span>
            </div>
            <div style={{ display: 'flex', gap: 4, flexWrap: 'wrap' }}>
              <span style={{ color: '#6b7280', flexShrink: 0 }}>{t('voters.detail.age') || 'ਉਮਰ'}:</span>
              <span>{v.age || '—'}</span>
              <span style={{ color: '#6b7280', marginLeft: 4, flexShrink: 0 }}>{t('voters.detail.gender') || 'ਲਿੰਗ'}:</span>
              <span>{GENDER_LABELS[v.gender] || v.gender || '—'}</span>
            </div>
          </div>
          <div style={{ width: 56, height: 70, flexShrink: 0, borderRadius: 4, overflow: 'hidden', border: `1px solid ${c.border}`, background: c.photoBg, display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
            {v.profileImage
              ? <img src={v.profileImage} alt="" style={{ width: '100%', height: '100%', objectFit: 'cover' }} />
              : <User size={26} color="rgba(255,255,255,0.8)" />}
          </div>
        </div>
        <div style={{ marginTop: 7, paddingTop: 6, borderTop: `1px solid ${c.border}`, display: 'flex', alignItems: 'center', justifyContent: 'space-between', fontSize: 11 }}>
          {v.phone
            ? <span style={{ display: 'flex', alignItems: 'center', gap: 5, color: '#6b7280' }}><Phone size={10} /> {v.phone}</span>
            : <span />}
          {v.expectedVoterSide
            ? <span style={{ fontWeight: 700, color: c.accent }}>{v.expectedVoterSide}</span>
            : <span style={{ color: '#cbd5e1' }}>—</span>}
        </div>
      </div>
    );
  };

  return (
    <div style={{ background: "#fff", borderRadius: 12, border: "1px solid #E8EDF2", overflow: "hidden" }}>
      <div style={{ padding: "12px 16px", borderBottom: "1px solid #F1F5F9", display: "flex", gap: 10, alignItems: "center", flexWrap: "wrap" }}>
        <span style={{ fontSize: 14, fontWeight: 700, color: "#0F172A" }}>{ld("voterList") || "Voter List"} ({total.toLocaleString()})</span>
        <input value={search} onChange={e => setSearch(e.target.value)} placeholder={t("boothDetail.searchVoters") || "Search voters…"}
          style={{ flex: "1 1 180px", maxWidth: 260, border: "1px solid #E2E8F0", borderRadius: 7, padding: "6px 10px", fontSize: 12, outline: "none" }} />
        <select value={party} onChange={e => setParty(e.target.value)} style={{ border: "1px solid #E2E8F0", borderRadius: 7, padding: "6px 10px", fontSize: 12, outline: "none" }}>
          <option value="">{t("boothDetail.allCategories") || "All Categories"}</option>
          {["AAP","BJP","Congress","SAD","INLD","BSP","Swing","Other"].map(p => <option key={p} value={p}>{partyInfo(p).label}</option>)}
        </select>
        <select value={gender} onChange={e => setGender(e.target.value)} style={{ border: "1px solid #E2E8F0", borderRadius: 7, padding: "6px 10px", fontSize: 12, outline: "none" }}>
          <option value="">{t("boothDetail.allGenders") || "All Genders"}</option>
          <option value="M">{ld("male")}</option>
          <option value="F">{ld("female")}</option>
          <option value="O">{ld("others")}</option>
        </select>
        {overviewMode && onViewAllVoters && (
          <button onClick={onViewAllVoters} style={{ marginLeft: "auto", fontSize: 12, color: "#2563EB", fontWeight: 600, background: "none", border: "1px solid #BFDBFE", borderRadius: 6, padding: "5px 12px", cursor: "pointer" }}>{ld("viewAll")} →</button>
        )}
      </div>

      {loading ? <div style={{ padding: 32, textAlign: "center", color: "#94A3B8" }}>Loading…</div>
      : displayList.length === 0 ? <div style={{ padding: 32, textAlign: "center", color: "#94A3B8" }}>No voters found</div>
      : (
        <div style={{ padding: '12px 14px', display: 'flex', flexWrap: 'wrap', gap: 10 }}
          className="locality-voter-cards-grid">
          <style>{`.locality-voter-cards-grid > * { flex: 1 1 220px; max-width: calc(33.333% - 7px); min-width: 180px; } @media (max-width: 699px) { .locality-voter-cards-grid > * { max-width: 100%; } } @media (min-width: 700px) and (max-width: 999px) { .locality-voter-cards-grid > * { max-width: calc(50% - 5px); } }`}</style>
          {overviewMode
            ? displayList.map(v => renderCard(v))
            : voters.map(v => renderCard(v))
          }
        </div>
      )}

      {overviewMode && ovTotalPages > 1 && (
        <div style={{ padding: "10px 16px", display: "flex", justifyContent: "space-between", alignItems: "center", borderTop: "1px solid #F1F5F9", flexWrap: "wrap", gap: 8 }}>
          <span style={{ fontSize: 12, color: "#64748B" }}>Showing {Math.min((ovPage-1)*ovLimit+1,voters.length)}–{Math.min(ovPage*ovLimit,voters.length)} of {total.toLocaleString()}</span>
          <div style={{ display: "flex", gap: 4 }}>
            <button onClick={() => setOvPage(p=>Math.max(1,p-1))} disabled={ovPage===1} style={{ padding: "4px 10px", borderRadius: 6, border: "1px solid #E2E8F0", background: "#fff", cursor: "pointer", fontSize: 12, color: ovPage===1?"#CBD5E1":"#334155" }}>Prev</button>
            {[...Array(Math.min(5,ovTotalPages))].map((_,j)=>{ const pg=ovPage<=3?j+1:ovPage-2+j; if(pg<1||pg>ovTotalPages)return null; return <button key={pg} onClick={()=>setOvPage(pg)} style={{ padding:"4px 8px",borderRadius:6,border:"1px solid",borderColor:pg===ovPage?"#2563EB":"#E2E8F0",background:pg===ovPage?"#EFF6FF":"#fff",color:pg===ovPage?"#2563EB":"#334155",fontSize:12,cursor:"pointer",fontWeight:pg===ovPage?700:400 }}>{pg}</button>; })}
            <button onClick={() => setOvPage(p=>Math.min(ovTotalPages,p+1))} disabled={ovPage>=ovTotalPages} style={{ padding: "4px 10px", borderRadius: 6, border: "1px solid #E2E8F0", background: "#fff", cursor: "pointer", fontSize: 12, color: ovPage>=ovTotalPages?"#CBD5E1":"#334155" }}>Next</button>
          </div>
        </div>
      )}

      {!overviewMode && total > limit && (
        <div style={{ padding: "10px 16px", display: "flex", justifyContent: "space-between", alignItems: "center", borderTop: "1px solid #F1F5F9", flexWrap: "wrap", gap: 8 }}>
          <span style={{ fontSize: 12, color: "#64748B" }}>Showing {Math.min((page-1)*limit+1,total)}–{Math.min(page*limit,total)} of {total.toLocaleString()}</span>
          <div style={{ display: "flex", gap: 4 }}>
            <button onClick={() => setPage(p=>Math.max(1,p-1))} disabled={page===1} style={{ padding: "4px 10px", borderRadius: 6, border: "1px solid #E2E8F0", background: "#fff", cursor: "pointer", fontSize: 12, color: page===1?"#CBD5E1":"#334155" }}>Prev</button>
            {[...Array(Math.min(5,totalPages))].map((_,j)=>{ const pg=page<=3?j+1:page-2+j; if(pg<1||pg>totalPages)return null; return <button key={pg} onClick={()=>setPage(pg)} style={{ padding:"4px 8px",borderRadius:6,border:"1px solid",borderColor:pg===page?"#2563EB":"#E2E8F0",background:pg===page?"#EFF6FF":"#fff",color:pg===page?"#2563EB":"#334155",fontSize:12,cursor:"pointer",fontWeight:pg===page?700:400 }}>{pg}</button>; })}
            <button onClick={() => setPage(p=>Math.min(totalPages,p+1))} disabled={page>=totalPages} style={{ padding: "4px 10px", borderRadius: 6, border: "1px solid #E2E8F0", background: "#fff", cursor: "pointer", fontSize: 12, color: page>=totalPages?"#CBD5E1":"#334155" }}>Next</button>
          </div>
        </div>
      )}
    </div>
  );
}

// ── Voter modal wrapper ───────────────────────────────────────────────────────

function LocalityVoterModal({ voterId, cachedVoters, onClose, onUpdated }) {
  const [voter, setVoter] = useState(() => cachedVoters?.find(v => v.id === voterId) || null);
  const [loading, setLoading] = useState(!voter);
  useEffect(() => {
    if (!voter && voterId) {
      setLoading(true);
      votersApi.get(voterId).then(r => { if (r?.success) setVoter(r.data); }).finally(() => setLoading(false));
    }
  }, [voterId]);
  if (loading) return (
    <div style={{ position: "fixed", inset: 0, background: "rgba(0,0,0,0.4)", zIndex: 1000, display: "flex", alignItems: "center", justifyContent: "center" }}>
      <div style={{ background: "#fff", borderRadius: 12, padding: 40, color: "#64748B", fontSize: 14 }}>Loading voter…</div>
    </div>
  );
  if (!voter) return null;
  return <VoterDetailModal voter={voter} onClose={onClose} onVoterUpdated={() => { onUpdated?.(); onClose(); }} onDelete={() => { onUpdated?.(); onClose(); }} />;
}
