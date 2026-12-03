"use client";

import React, { useState, useEffect, useCallback } from "react";
import Link from "next/link";
import { useParams } from "next/navigation";
import {
  ChevronRight, MapPin, Users, Building2, Phone,
  Edit, PlusCircle, X, AlertCircle, User, Crown,
} from "lucide-react";
import { useRouter } from "next/navigation";
import { boothsApi, votersApi, grievancesApi, surveysApi, surveyBuilderApi, areaAssignmentsApi, sakhiIncentivesApi, doLettersApi, visitorLogsApi, boothCommitteeApi, keyPersonCategoriesApi } from "@/lib/api/endpoints";
import { useLanguage } from "@/context/LanguageContext";
import { voterDisplayName, voterRelativeName } from "@/lib/voterName";
import { useLayout } from "@/context/LayoutContext";
import GrievanceDetailModal from "@/views/SuperAdmin/components/GrievanceDetailModal";
import { VoterDetailModal, SIDE_CARD_COLORS, GENDER_LABELS } from "@/views/SuperAdmin/VotersPage";
import BoothSakhiSection from "@/views/SuperAdmin/components/BoothSakhiSection";
import BoothDoLettersSection from "@/views/SuperAdmin/components/BoothDoLettersSection";
import BoothVisitingSection from "@/views/SuperAdmin/components/BoothVisitingSection";

// ── Party config ──────────────────────────────────────────────────────────────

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
function pInfo(key) { return PARTY_MAP[key] || PARTY_MAP.Other; }

function cleanStationName(name) {
  if (!name) return "";
  return name.replace(/^Polling station in\/serving\s+/i, "").replace(/\s*\(candidate venue not verified\)$/i, "").trim();
}

// ── UI atoms ──────────────────────────────────────────────────────────────────

function StatusBadge({ status }) {
  const c = status === "active"
    ? { bg: "#DCFCE7", text: "#15803D", label: "Active" }
    : status === "setup_pending"
    ? { bg: "#FFF3CD", text: "#856404", label: "Setup Pending" }
    : { bg: "#F1F5F9", text: "#64748B", label: "Inactive" };
  return <span style={{ background: c.bg, color: c.text, fontSize: 12, fontWeight: 700, padding: "3px 12px", borderRadius: 999, border: `1px solid ${c.text}22` }}>{c.label}</span>;
}

function Avatar({ name, size = 32 }) {
  const initials = (name || "?").split(" ").map(n => n[0]).slice(0, 2).join("").toUpperCase();
  const palette  = ["#DBEAFE:#1D4ED8","#DCFCE7:#15803D","#F3E8FF:#7E22CE","#FFE4E6:#BE123C","#FEF3C7:#B45309","#E0F2FE:#0369A1"];
  const idx      = (name || "").split("").reduce((a, c) => a + c.charCodeAt(0), 0) % palette.length;
  const [bg, text] = palette[idx].split(":");
  return <div style={{ width: size, height: size, borderRadius: "50%", background: bg, color: text, display: "flex", alignItems: "center", justifyContent: "center", fontWeight: 700, fontSize: Math.max(10, Math.floor(size * 0.38)), flexShrink: 0, border: "2px solid #fff", boxShadow: "0 1px 2px rgba(0,0,0,0.08)" }}>{initials}</div>;
}

function InfluenceBadge({ level }) {
  const c = level === "High" ? { bg: "#FEE2E2", text: "#DC2626" } : level === "Medium" ? { bg: "#FEF3C7", text: "#B45309" } : { bg: "#F0FDF4", text: "#15803D" };
  return <span style={{ background: (c || { bg: "#F1F5F9", text: "#64748B" }).bg, color: (c || { bg: "#F1F5F9", text: "#64748B" }).text, fontSize: 11, fontWeight: 700, padding: "2px 7px", borderRadius: 999 }}>{level || "—"}</span>;
}

function PartyBadge({ party }) {
  if (!party) return null;
  const info = pInfo(party);
  return <span style={{ background: info.color + "22", color: info.color, fontSize: 10, fontWeight: 700, padding: "1px 6px", borderRadius: 4, border: `1px solid ${info.color}44` }}>{info.label}</span>;
}

function GrievanceDot({ status }) {
  const c = { new: "#EF4444", assigned: "#F97316", in_progress: "#3B82F6", resolved: "#22C55E", closed: "#94A3B8" };
  return <span style={{ display: "inline-block", width: 8, height: 8, borderRadius: "50%", background: c[status] || "#94A3B8", marginRight: 5, flexShrink: 0 }} />;
}

function DonutChart({ data, total, size = 160 }) {
  if (!data?.length || !total) return <div style={{ width: size, height: size, borderRadius: "50%", background: "#F1F5F9", display: "flex", alignItems: "center", justifyContent: "center" }}><span style={{ fontSize: 11, color: "#94A3B8" }}>No data</span></div>;
  const r = size / 2, thickness = size * 0.185, cr = r - thickness / 2, circumference = 2 * Math.PI * cr;
  let offset = 0;
  const slices = data.map(d => { const pct = d.count / total; const s = { ...d, pct, offset, strokeDash: pct * circumference, strokeGap: circumference }; offset += pct * circumference; return s; });
  return (
    <div style={{ position: "relative", width: size, height: size }}>
      <svg width={size} height={size} viewBox={`0 0 ${size} ${size}`} style={{ transform: "rotate(-90deg)" }}>
        {slices.map((s, i) => <circle key={i} cx={r} cy={r} r={cr} fill="none" stroke={pInfo(s.party).color} strokeWidth={thickness} strokeDasharray={`${s.strokeDash} ${s.strokeGap - s.strokeDash}`} strokeDashoffset={-s.offset} />)}
      </svg>
      <div style={{ position: "absolute", inset: 0, display: "flex", flexDirection: "column", alignItems: "center", justifyContent: "center" }}>
        <div style={{ fontSize: size > 150 ? 20 : 15, fontWeight: 800, color: "#0F172A" }}>{total.toLocaleString()}</div>
        <div style={{ fontSize: 10, color: "#94A3B8" }}>Total</div>
      </div>
    </div>
  );
}

function Card({ title, action, children, style = {} }) {
  return (
    <div style={{ background: "#fff", borderRadius: 12, border: "1px solid #E8EDF2", overflow: "hidden", ...style }}>
      {title && <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", padding: "12px 16px", borderBottom: "1px solid #F1F5F9", flexShrink: 0 }}><span style={{ fontWeight: 700, fontSize: 13.5, color: "#0F172A" }}>{title}</span>{action}</div>}
      {children}
    </div>
  );
}

function Btn({ label, icon: Icon, onClick, style = {}, variant = "ghost" }) {
  const base = variant === "primary" ? { background: "#2563EB", color: "#fff", border: "none" } : { background: "#fff", color: "#2563EB", border: "1px solid #E2E8F0" };
  return <button onClick={onClick} style={{ display: "flex", alignItems: "center", gap: 4, padding: "5px 11px", borderRadius: 6, fontSize: 12, fontWeight: 600, cursor: "pointer", ...base, ...style }}>{Icon && <Icon size={12} />}{label}</button>;
}

// ── Team Modal ────────────────────────────────────────────────────────────────

function TeamModal({ team, onClose }) {
  if (!team) return null;
  return (
    <div style={{ position: "fixed", inset: 0, background: "rgba(0,0,0,0.4)", zIndex: 1000, display: "flex", alignItems: "center", justifyContent: "center", padding: 20 }} onClick={onClose}>
      <div style={{ background: "#fff", borderRadius: 16, maxWidth: 560, width: "100%", maxHeight: "80vh", overflow: "hidden", display: "flex", flexDirection: "column" }} onClick={e => e.stopPropagation()}>
        <div style={{ padding: "16px 20px", borderBottom: "1px solid #F1F5F9", display: "flex", justifyContent: "space-between", alignItems: "center" }}>
          <div>
            <div style={{ fontWeight: 700, fontSize: 15, color: "#0F172A" }}>{team.name}</div>
            <div style={{ fontSize: 12, color: "#94A3B8" }}>{team.members?.length || 0} members</div>
          </div>
          <button onClick={onClose} style={{ background: "none", border: "none", cursor: "pointer", color: "#94A3B8" }}><X size={18} /></button>
        </div>
        <div style={{ overflow: "auto", flex: 1 }}>
          {!(team.members?.length) ? <div style={{ padding: 32, textAlign: "center", color: "#94A3B8" }}>No members yet</div>
          : (team.members || []).map(m => (
            <div key={m.id} style={{ display: "flex", alignItems: "center", gap: 12, padding: "12px 20px", borderBottom: "1px solid #F8FAFC" }}>
              <Avatar name={`${m.firstName} ${m.lastName}`} size={38} />
              <div style={{ flex: 1 }}>
                <div style={{ fontWeight: 600, fontSize: 14, color: "#0F172A" }}>{m.firstName} {m.lastName}</div>
                <div style={{ fontSize: 12, color: "#94A3B8", textTransform: "capitalize" }}>{m.role}</div>
              </div>
              {m.phone && <div style={{ fontSize: 12, color: "#64748B", display: "flex", alignItems: "center", gap: 4 }}><Phone size={12} />{m.phone}</div>}
              <span style={{ fontSize: 11, fontWeight: 700, padding: "2px 8px", borderRadius: 999, background: m.availabilityStatus === "available" ? "#DCFCE7" : "#F1F5F9", color: m.availabilityStatus === "available" ? "#15803D" : "#64748B" }}>{m.availabilityStatus || "—"}</span>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}

// ── Main Page ─────────────────────────────────────────────────────────────────

const TABS = ["overview","voterList","ourProspects","team","keyPersons","issues","surveys","sakhiData","doLetterData","visitingManagementData","notes"];

export default function BoothDetailPage() {
  const { id } = useParams();
  const router = useRouter();
  const { t }  = useLanguage();
  const { isMobile } = useLayout();
  const bd     = useCallback((k) => t(`boothDetail.${k}`) || k, [t]);

  const [windowWidth, setWindowWidth] = useState(typeof window !== "undefined" ? window.innerWidth : 1400);
  useEffect(() => {
    const onResize = () => setWindowWidth(window.innerWidth);
    window.addEventListener("resize", onResize);
    return () => window.removeEventListener("resize", onResize);
  }, []);

  const [tab, setTab]         = useState("overview");
  const [boothData, setBoothData] = useState(null);
  const [surveys, setSurveys] = useState([]);
  const [kpCategories, setKpCategories] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    keyPersonCategoriesApi.list()
      .then(r => { if (r?.success) setKpCategories(r.data?.categories || []); })
      .catch(() => {});
  }, []);

  // Team accordions — keyed by team id so multiple teams each collapse independently
  const [teamExpanded, setTeamExpanded]                 = useState({});
  const [localityTeamExpanded, setLocalityTeamExpanded] = useState({});

  // Booth committee
  const [committee, setCommittee]           = useState([]);
  const [committeeExpanded, setCommitteeExpanded] = useState(false);

  // Modals
  const [teamModal, setTeamModal]           = useState(false);
  const [grievanceModal, setGrievanceModal] = useState(null);

  // Voter list
  const [voters, setVoters]           = useState([]);
  const [voterSearch, setVoterSearch] = useState("");
  const [voterParty, setVoterParty]   = useState("");
  const [voterGender, setVoterGender] = useState("");
  const [voterPage, setVoterPage]     = useState(1);
  const [voterTotal, setVoterTotal]   = useState(0);
  const [voterLoading, setVoterLoading] = useState(false);
  const VLIMIT = 24;
  const [overviewVPage, setOverviewVPage] = useState(1);
  const OV_LIMIT = 10;

  // Issues
  const [grievances, setGrievances] = useState([]);
  const [grvPage, setGrvPage]       = useState(1);
  const [grvTotal, setGrvTotal]     = useState(0);
  const [grvLoading, setGrvLoading] = useState(false);

  // Notes
  const [notes, setNotes]             = useState([]);
  const [noteFilter, setNoteFilter]   = useState("all");
  const [noteText, setNoteText]       = useState("");
  const [noteCat, setNoteCat]         = useState("booth");
  const [noteLoading, setNoteLoading] = useState(false);
  const [noteSaving, setNoteSaving]   = useState(false);
  const [showNoteForm, setShowNoteForm] = useState(false);

  // Unassigned members (area-assigned to booth but no team)
  const [unassigned, setUnassigned] = useState([]);

  // Campaign surveys
  const [campaignSurveys, setCampaignSurveys] = useState([]);
  const [surveyLoading, setSurveyLoading]     = useState(false);
  const [expandedSurvey, setExpandedSurvey]   = useState(null);
  const [surveyResults, setSurveyResults]     = useState({});

  // Ground survey form
  const [surveyFormOpen, setSurveyFormOpen]   = useState(false);
  const [surveyFormData, setSurveyFormData]   = useState(null);
  const [surveyFormSaving, setSurveyFormSaving] = useState(false);

  // Voter detail modal
  const [voterModal, setVoterModal] = useState(null);

  // Tab badge counts
  const [sakhiCount, setSakhiCount]       = useState(null);
  const [doLetterCount, setDoLetterCount] = useState(null);
  const [visitingCount, setVisitingCount] = useState(null);

  useEffect(() => {
    if (!id || !boothData?.booth) return;
    const bNum = boothData.booth.boothNumber;
    sakhiIncentivesApi.stats({ boothId: id }).then(r => {
      if (r?.success && r?.data?.total !== undefined) setSakhiCount(r.data.total);
    }).catch(() => null);
    doLettersApi.stats({ boothId: id, boothNumber: bNum }).then(r => {
      if (r?.success && r?.data?.total !== undefined) setDoLetterCount(r.data.total);
    }).catch(() => null);
    visitorLogsApi.stats({ boothId: id, boothNumber: bNum }).then(r => {
      if (r?.success && r?.data?.total !== undefined) setVisitingCount(r.data.total);
    }).catch(() => null);
  }, [id, boothData?.booth]);

  useEffect(() => {
    if (!id) return;
    setLoading(true);
    Promise.all([
      boothsApi.getStats(id),
      surveysApi.list({ boothId: id }),
    ]).then(([sRes, surRes]) => {
      if (sRes?.success) setBoothData(sRes.data);
      if (surRes?.success) {
        const arr = Array.isArray(surRes.data) ? surRes.data : (surRes.data?.surveys || []);
        setSurveys(arr);
      }
    }).finally(() => setLoading(false));
  }, [id]);

  const fetchVoters = useCallback(async () => {
    if (!id) return;
    setVoterLoading(true);
    try {
      const p = { boothId: id, page: voterPage, limit: VLIMIT };
      if (voterSearch) p.search = voterSearch;
      if (voterParty)  p.expectedVoterSide = voterParty;
      if (voterGender) p.gender = voterGender;
      const r = await votersApi.list(p);
      if (r?.success) { setVoters(r.data.voters || []); setVoterTotal(r.data.total || 0); }
    } finally { setVoterLoading(false); }
  }, [id, voterPage, voterSearch, voterParty, voterGender]);

  const fetchGrievances = useCallback(async () => {
    if (!id) return;
    setGrvLoading(true);
    try {
      const r = await grievancesApi.list({ boothId: id, page: grvPage, limit: 15 });
      if (r?.success) { const d = r.data; setGrievances(d.grievances || d.data || []); setGrvTotal(d.pagination?.total || d.total || 0); }
    } finally { setGrvLoading(false); }
  }, [id, grvPage]);

  const fetchNotes = useCallback(async () => {
    if (!id) return;
    setNoteLoading(true);
    try {
      const p = noteFilter !== "all" ? { category: noteFilter } : {};
      const r = await boothsApi.getNotes(id, p);
      if (r?.success) setNotes(r.data.notes || []);
    } finally { setNoteLoading(false); }
  }, [id, noteFilter]);

  const openNewSurveyForm = () => {
    const booth = boothData?.booth;
    setSurveyFormData({
      id: null,
      boothId: id,
      villageName:   booth?.locality?.name || '',
      boothNumber:   booth?.boothNumber    || '',
      district:      '',
      block:         '',
      gramPanchayat: '',
      totalVoters:   booth?.totalVoters    || 0,
      keyPoliticalWorkers:  [],
      communityLeaders:     [],
      influencers:          [],
      casteDemographics:    [],
      villageProblems:      [],
      govtSuccesses:        [],
      govtFailures:         [],
      mlaSuccesses:         [],
      mlaFailures:          [],
      strategicAssessment:  '',
    });
    setSurveyFormOpen(true);
  };

  const openEditSurveyForm = (sv) => {
    setSurveyFormData({ ...sv });
    setSurveyFormOpen(true);
  };

  const handleSaveSurveyForm = async (data) => {
    setSurveyFormSaving(true);
    try {
      const res = data.id
        ? await surveysApi.update(data.id, data)
        : await surveysApi.create(data);
      if (res?.success) {
        const updated = await surveysApi.list({ boothId: id });
        if (updated?.success) {
          const arr = Array.isArray(updated.data) ? updated.data : (updated.data?.surveys || []);
          setSurveys(arr);
        }
        setSurveyFormOpen(false);
      }
    } finally {
      setSurveyFormSaving(false);
    }
  };

  useEffect(() => { if (tab === "voterList" || tab === "overview") fetchVoters(); }, [tab, voterPage, voterSearch, voterParty, voterGender]);
  useEffect(() => {
    if (tab === "surveys" && id && campaignSurveys.length === 0) {
      setSurveyLoading(true);
      surveyBuilderApi.list({ boothId: id, limit: 50 })
        .then(r => { if (r?.success) setCampaignSurveys(r.data.surveys || []); })
        .finally(() => setSurveyLoading(false));
    }
  }, [tab, id]);
  useEffect(() => { if (tab === "issues")    fetchGrievances(); }, [tab, grvPage]);
  useEffect(() => { if (tab === "notes")     fetchNotes(); }, [tab, noteFilter]);
  useEffect(() => {
    if (tab === "team" && id) {
      boothCommitteeApi.list({ boothId: id }).then(r => {
        if (r?.success) setCommittee(r.data?.members || []);
      });
    }
  }, [tab, id]);

  useEffect(() => {
    if (tab === "team" && id && boothData?.booth) {
      const parentLocalityId = boothData.booth.localityId;
      const allTeamMemberIds = new Set([
        ...(boothData?.teams        || []).flatMap(t => (t.members || []).map(m => m.id)),
        ...(boothData?.localityTeams || []).flatMap(t => (t.members || []).map(m => m.id)),
      ]);
      Promise.all([
        areaAssignmentsApi.list({ boothId: id }),
        parentLocalityId ? areaAssignmentsApi.list({ localityId: parentLocalityId }) : Promise.resolve({ data: { assignments: [] } }),
      ]).then(([boothRes, locRes]) => {
        const combined = [
          ...(boothRes?.data?.assignments || []),
          ...(locRes?.data?.assignments   || []),
        ];
        const seen = new Set();
        const ua = combined
          .map(a => a.user)
          .filter(u => u && !allTeamMemberIds.has(u.id) && !seen.has(u.id) && seen.add(u.id));
        setUnassigned(ua);
      });
    }
  }, [tab, id, boothData]);

  const handleAddNote = async () => {
    if (!noteText.trim()) return;
    setNoteSaving(true);
    try {
      const r = await boothsApi.addNote(id, { content: noteText.trim(), category: noteCat });
      if (r?.success) { setNotes(prev => [r.data, ...prev]); setNoteText(""); setShowNoteForm(false); }
    } finally { setNoteSaving(false); }
  };

  if (loading) return <div style={{ display: "flex", justifyContent: "center", alignItems: "center", height: 400, color: "#64748B" }}>Loading…</div>;
  if (!boothData) return <div style={{ padding: 60, textAlign: "center", color: "#EF4444" }}>Booth not found</div>;

  const { booth, stats, teams = [], localityTeams = [], keyPersons: newKeyPersons = [] } = boothData;
  const { genderBreakdown = {}, partyBreakdown = [], openGrievances = 0, totalRollVoters = 0, resolvedGrievances = 0, totalGrievances = 0 } = stats;
  const displayVoters = totalRollVoters || booth.totalVoters || 0;
  const partyTotal    = partyBreakdown.reduce((s, p) => s + p.count, 0);
  const stationName   = cleanStationName(booth.pollingStation?.name);

  const survey = surveys[0] || null;

  const influencers      = surveys.flatMap(s => s?.influencers          || []);
  const communityLeaders = surveys.flatMap(s => s?.communityLeaders     || []);
  const keyWorkers       = surveys.flatMap(s => s?.keyPoliticalWorkers  || []);
  const keyPersonsList   = [...communityLeaders, ...keyWorkers, ...newKeyPersons.map(kp => ({ ...kp.data, _categoryLabel: kp.category?.label }))].slice(0, 15);

  const aapCount  = partyBreakdown.find(p => p.party === "AAP")?.count   || 0;
  const swingCount= partyBreakdown.find(p => p.party === "Swing")?.count || 0;
  const congCount = partyBreakdown.find(p => p.party === "Congress")?.count || 0;
  const oppCount  = partyBreakdown.filter(p => !["AAP","Swing","Congress"].includes(p.party)).reduce((s, p) => s + p.count, 0);

  const th   = { padding: "9px 14px", background: "#F8FAFC", fontWeight: 600, color: "#64748B", fontSize: 11.5, textAlign: "left", borderBottom: "1px solid #E8EDF2", whiteSpace: "nowrap" };
  const cell = { padding: "9px 14px", borderBottom: "1px solid #F8FAFC", fontSize: 13, color: "#334155", verticalAlign: "middle" };

  const GrvRow = ({ g, i }) => (
    <tr style={{ background: i % 2 === 0 ? "#fff" : "#FAFBFC", cursor: "pointer" }} onClick={() => setGrievanceModal(g.id)}>
      <td style={{ ...cell, fontFamily: "monospace", fontSize: 12, color: "#64748B" }}>#{g.ticketId}</td>
      <td style={{ ...cell, fontWeight: 600 }}>{g.category}</td>
      <td style={cell}><div style={{ display: "flex", alignItems: "center" }}><GrievanceDot status={g.status} /><span style={{ textTransform: "capitalize", fontSize: 12 }}>{g.status?.replace("_", " ")}</span></div></td>
      <td style={cell}><span style={{ fontSize: 11, fontWeight: 700, padding: "2px 7px", borderRadius: 999, background: g.urgency === "high" ? "#FEE2E2" : g.urgency === "medium" ? "#FEF3C7" : "#F1F5F9", color: g.urgency === "high" ? "#DC2626" : g.urgency === "medium" ? "#B45309" : "#64748B" }}>{g.urgency}</span></td>
      <td style={{ ...cell, fontSize: 12, color: "#94A3B8" }}>{g.createdAt ? new Date(g.createdAt).toLocaleDateString("en-IN", { day: "numeric", month: "short" }) : "—"}</td>
      <td style={cell}><button onClick={e => { e.stopPropagation(); setGrievanceModal(g.id); }} style={{ fontSize: 11, color: "#2563EB", fontWeight: 600, background: "none", border: "1px solid #BFDBFE", borderRadius: 5, padding: "2px 8px", cursor: "pointer" }}>View</button></td>
    </tr>
  );

  return (
    <div style={{ background: "#F5F6FA", minHeight: "100%" }}>
      {teamModal && <TeamModal team={teamModal} onClose={() => setTeamModal(false)} />}
      {grievanceModal && <GrievanceDetailModal grievanceId={grievanceModal} users={[]} teams={[]} onClose={() => setGrievanceModal(null)} onUpdated={() => { setGrievanceModal(null); fetchGrievances(); }} />}
      {voterModal && <VoterModalWrapper voterId={voterModal} cachedVoters={voters} onClose={() => setVoterModal(null)} onUpdated={fetchVoters} />}
      {surveyFormOpen && surveyFormData && (
        <GroundSurveyFormModal
          data={surveyFormData}
          onClose={() => setSurveyFormOpen(false)}
          onSave={handleSaveSurveyForm}
          saving={surveyFormSaving}
        />
      )}
      {showNoteForm && (
        <div style={{ position: "fixed", inset: 0, background: "rgba(0,0,0,0.45)", zIndex: 1000, display: "flex", alignItems: "center", justifyContent: "center" }} onClick={() => { setShowNoteForm(false); setNoteText(""); }}>
          <div style={{ background: "#fff", borderRadius: 14, padding: 28, width: 460, maxWidth: "90vw", boxShadow: "0 20px 60px rgba(0,0,0,0.18)" }} onClick={e => e.stopPropagation()}>
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 18 }}>
              <span style={{ fontSize: 16, fontWeight: 700, color: "#0F172A" }}>{bd("addNote")}</span>
              <button onClick={() => { setShowNoteForm(false); setNoteText(""); }} style={{ background: "none", border: "none", cursor: "pointer", color: "#94A3B8", padding: 4 }}><X size={18} /></button>
            </div>
            <textarea value={noteText} onChange={e => setNoteText(e.target.value)} placeholder={bd("writeNote")} autoFocus
              style={{ width: "100%", height: 100, border: "1px solid #E2E8F0", borderRadius: 8, padding: "10px 12px", fontSize: 13, resize: "vertical", outline: "none", boxSizing: "border-box", fontFamily: "inherit" }} />
            <div style={{ display: "flex", gap: 8, marginTop: 12, alignItems: "center" }}>
              <select value={noteCat} onChange={e => setNoteCat(e.target.value)} style={{ border: "1px solid #E2E8F0", borderRadius: 7, padding: "7px 10px", fontSize: 12, outline: "none" }}>
                <option value="booth">{bd("noteBooth")}</option>
                <option value="team">{bd("noteTeam")}</option>
                <option value="strategy">{bd("noteStrategy")}</option>
                <option value="general">General</option>
              </select>
              <div style={{ flex: 1 }} />
              <button onClick={() => { setShowNoteForm(false); setNoteText(""); }} style={{ padding: "7px 16px", borderRadius: 7, border: "1px solid #E2E8F0", background: "#fff", fontSize: 13, color: "#64748B", cursor: "pointer" }}>{t("common.cancel")}</button>
              <button onClick={handleAddNote} disabled={noteSaving || !noteText.trim()} style={{ padding: "7px 20px", borderRadius: 7, border: "none", background: "#2563EB", color: "#fff", fontSize: 13, fontWeight: 700, cursor: "pointer", opacity: noteSaving || !noteText.trim() ? 0.6 : 1 }}>
                {noteSaving ? "Saving…" : bd("saveNote")}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* ── Header ── */}
      <div style={{ background: "#fff", borderBottom: "1px solid #E8EDF2", padding: isMobile ? "0 12px" : "0 28px" }}>
        <div style={{ display: "flex", alignItems: "center", gap: 6, padding: "12px 0 6px", fontSize: 13, color: "#64748B" }}>
          <Link href="/SuperAdmin/booths" style={{ textDecoration: "none", color: "#2563EB", fontWeight: 500, display: "flex", alignItems: "center", gap: 4 }}><Building2 size={13} />{t("nav.booths")}</Link>
          <ChevronRight size={14} color="#CBD5E1" />
          <span style={{ color: "#334155", fontWeight: 600 }}>Booth {booth.boothNumber}</span>
        </div>

        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start", paddingBottom: 14, gap: 20, flexWrap: "wrap" }}>
          <div>
            <div style={{ display: "flex", alignItems: "center", gap: 12 }}>
              <h1 style={{ fontSize: 24, fontWeight: 800, color: "#0F172A", margin: 0 }}>Booth {booth.boothNumber}</h1>
              <StatusBadge status={booth.status} />
            </div>
            <div style={{ fontSize: 13, color: "#64748B", marginTop: 4, display: "flex", gap: 12, flexWrap: "wrap" }}>
              {stationName && <span style={{ display: "flex", alignItems: "center", gap: 4 }}><Building2 size={12} color="#94A3B8" />{stationName}</span>}
              {booth.locality && <span style={{ display: "flex", alignItems: "center", gap: 4 }}><MapPin size={12} color="#94A3B8" />{booth.locality.name}</span>}
            </div>
          </div>

          <div style={{ display: "flex", alignItems: "center", gap: 10, flexWrap: "wrap" }}>
            <div style={{ display: "flex", border: "1px solid #E8EDF2", borderRadius: 10, overflow: "hidden", flexWrap: "wrap" }}>
              {[
                { label: bd("totalElectors"), value: displayVoters.toLocaleString(), color: "#0F172A", bg: "#fff" },
                { label: bd("male"),          value: (genderBreakdown.M||0).toLocaleString(), color: "#1D4ED8", bg: "#F5F9FF" },
                { label: bd("female"),        value: (genderBreakdown.F||0).toLocaleString(), color: "#BE185D", bg: "#FFF5FB" },
                { label: bd("openIssues"),    value: openGrievances, color: openGrievances > 0 ? "#DC2626" : "#15803D", bg: openGrievances > 0 ? "#FFF5F5" : "#F5FFF8" },
              ].map((s, i) => (
                <div key={s.label} style={{ textAlign: "center", padding: "10px 16px", borderLeft: i > 0 ? "1px solid #E8EDF2" : "none", background: s.bg, minWidth: 68 }}>
                  <div style={{ fontSize: 20, fontWeight: 800, color: s.color, lineHeight: 1 }}>{s.value}</div>
                  <div style={{ fontSize: 10, color: "#64748B", fontWeight: 600, marginTop: 2 }}>{s.label}</div>
                </div>
              ))}
              {partyBreakdown.length > 0 && <>
                <div style={{ width: 1, background: "#E8EDF2", alignSelf: "stretch" }} />
                {partyBreakdown.map(p => {
                  const info = pInfo(p.party);
                  return (
                    <div key={p.party} style={{ textAlign: "center", padding: "10px 14px", borderLeft: "1px solid #E8EDF2", background: info.color + "0D", minWidth: 60 }}>
                      <div style={{ fontSize: 18, fontWeight: 800, color: info.color, lineHeight: 1 }}>{p.count.toLocaleString()}</div>
                      <div style={{ fontSize: 10, color: info.color, fontWeight: 700, marginTop: 2, opacity: 0.8 }}>{info.label}</div>
                    </div>
                  );
                })}
              </>}
            </div>
            <button style={{ display: "flex", alignItems: "center", gap: 6, padding: "10px 18px", borderRadius: 8, border: "none", background: "#2563EB", color: "#fff", fontSize: 13, fontWeight: 700, cursor: "pointer" }}>
              <Edit size={14} /> {bd("updateBooth")}
            </button>
          </div>
        </div>

        <div style={{ display: "flex", borderTop: "1px solid #F1F5F9", overflowX: "auto" }}>
          {TABS.map(tid => {
            let badge = null;
            if (tid === "issues" && openGrievances > 0) {
              badge = <span style={{ marginLeft: 5, background: "#FEE2E2", color: "#DC2626", fontSize: 10, fontWeight: 700, padding: "1px 5px", borderRadius: 999 }}>{openGrievances}</span>;
            } else if (tid === "sakhiData" && sakhiCount !== null && sakhiCount > 0) {
              badge = <span style={{ marginLeft: 5, background: "#FDF2F8", color: "#DB2777", fontSize: 10, fontWeight: 700, padding: "1px 5px", borderRadius: 999 }}>{sakhiCount}</span>;
            } else if (tid === "doLetterData" && doLetterCount !== null && doLetterCount > 0) {
              badge = <span style={{ marginLeft: 5, background: "#FEF3C7", color: "#D97706", fontSize: 10, fontWeight: 700, padding: "1px 5px", borderRadius: 999 }}>{doLetterCount}</span>;
            } else if (tid === "visitingManagementData" && visitingCount !== null && visitingCount > 0) {
              badge = <span style={{ marginLeft: 5, background: "#F0FDFA", color: "#0D9488", fontSize: 10, fontWeight: 700, padding: "1px 5px", borderRadius: 999 }}>{visitingCount}</span>;
            }

            return (
              <button key={tid} onClick={() => setTab(tid)}
                style={{ padding: "11px 16px", border: "none", background: "transparent", color: tab === tid ? "#2563EB" : "#64748B", fontWeight: tab === tid ? 700 : 500, fontSize: 13.5, cursor: "pointer", whiteSpace: "nowrap", borderBottom: tab === tid ? "2.5px solid #2563EB" : "2.5px solid transparent" }}>
                {bd(`tabs.${tid}`)}
                {badge}
              </button>
            );
          })}
        </div>
      </div>

      <div style={{ padding: isMobile ? "16px 12px" : "20px 28px" }}>

        {/* ════ OVERVIEW ════ */}
        {tab === "overview" && <>
          <div style={{ display: "grid", gridTemplateColumns: windowWidth >= 1300 ? "310px 1fr 290px" : windowWidth >= 860 ? "1fr 1fr" : "1fr", gap: 14, alignItems: "stretch" }}>

            {/* LEFT */}
            <div style={{ display: "flex", flexDirection: "column", gap: 12, alignSelf: "stretch" }}>

              <Card title={bd("boothInfo")} action={<Btn label={t("common.edit")} icon={Edit} />}>
                <div style={{ padding: "14px 16px" }}>
                  {stationName && <div style={{ marginBottom: 12, paddingBottom: 12, borderBottom: "1px solid #F1F5F9" }}>
                    <div style={{ fontWeight: 700, fontSize: 14, color: "#0F172A" }}>{stationName}</div>
                    {(booth.pollingStation?.address || booth.address) && <div style={{ fontSize: 12, color: "#64748B", marginTop: 2 }}>{booth.pollingStation?.address || booth.address}</div>}
                  </div>}
                  {[
                    { label: bd("boothNo"),             value: `#${booth.boothNumber}` },
                    { label: bd("pollingStation"),       value: booth.partIdentifier || "—" },
                    { label: t("booths.table.locality"), value: booth.locality?.name || "—" },
                    { label: bd("totalVoters"),          value: displayVoters.toLocaleString() },
                    { label: bd("male"),                 value: (genderBreakdown.M||0).toLocaleString() },
                    { label: bd("female"),               value: (genderBreakdown.F||0).toLocaleString() },
                    { label: "Others",                   value: (genderBreakdown.O||0).toLocaleString() },
                  ].map(r => (
                    <div key={r.label} style={{ display: "flex", justifyContent: "space-between", padding: "5px 0", borderBottom: "1px solid #F8FAFC" }}>
                      <span style={{ fontSize: 12, color: "#94A3B8" }}>{r.label}</span>
                      <span style={{ fontSize: 13, color: "#334155", fontWeight: 600 }}>{r.value}</span>
                    </div>
                  ))}
                  {booth.latitude && booth.longitude
                    ? <a href={`https://www.google.com/maps/search/?api=1&query=${booth.latitude},${booth.longitude}`} target="_blank" rel="noreferrer" style={{ display: "flex", alignItems: "center", gap: 6, marginTop: 10, padding: "7px 10px", background: "#EFF6FF", borderRadius: 7, color: "#2563EB", fontSize: 12, fontWeight: 600, textDecoration: "none" }}><MapPin size={13} /> {bd("viewOnMap")}</a>
                    : <div style={{ marginTop: 10, fontSize: 12, color: "#94A3B8", textAlign: "center" }}>📍 {bd("coordsNotSet")}</div>}
                </div>
              </Card>

              <Card title={bd("influentialPersons")} action={influencers.length > 0 ? <Btn label={bd("viewAll")} onClick={() => setTab("keyPersons")} /> : null} style={{ flex: 1, display: "flex", flexDirection: "column" }}>
                {influencers.length === 0
                  ? <div style={{ flex: 1, display: "flex", alignItems: "center", justifyContent: "center", color: "#94A3B8", fontSize: 12 }}>{surveys.length > 0 ? "No influencer data in survey" : bd("noSurveyLinked")}</div>
                  : <div style={{ maxHeight: 180, overflowY: "auto", overflowX: "hidden" }}>
                      <table style={{ width: "100%", borderCollapse: "collapse", tableLayout: "fixed" }}>
                        <colgroup><col style={{ width: "30%" }} /><col style={{ width: "20%" }} /><col style={{ width: "22%" }} /><col style={{ width: "28%" }} /></colgroup>
                        <thead style={{ position: "sticky", top: 0, zIndex: 1 }}><tr>{["Name", "Category", "Mobile", "Influence"].map(h => <th key={h} style={{ ...th, overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>{h}</th>)}</tr></thead>
                        <tbody>
                          {influencers.map((inf, i) => (
                            <tr key={i} style={{ background: i % 2 === 0 ? "#fff" : "#FAFBFC" }}>
                              <td style={{ ...cell, fontWeight: 600, overflow: "hidden" }}>
                                <div style={{ display: "flex", alignItems: "center", gap: 7, overflow: "hidden" }}>
                                  <Avatar name={inf.name || "?"} size={24} />
                                  <span style={{ fontSize: 12, overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>{inf.name || "—"}</span>
                                </div>
                              </td>
                              <td style={{ ...cell, fontSize: 11, color: "#64748B", overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>{inf.category || "—"}</td>
                              <td style={{ ...cell, fontSize: 11, color: "#64748B", overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>{inf.mobile || "—"}</td>
                              <td style={{ ...cell, fontSize: 11, color: "#334155", overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>{inf.natureOfInfluence || inf.sphere || "—"}</td>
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

              <div style={{ background: "#fff", borderRadius: 12, border: "1px solid #E8EDF2", overflow: "hidden", minHeight: 90 }}>
                <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", padding: "12px 16px", borderBottom: "1px solid #F1F5F9" }}>
                  <span style={{ fontWeight: 700, fontSize: 13.5, color: "#0F172A" }}>{bd("turnoutProgress")}</span>
                </div>
                <div style={{ display: "flex", alignItems: "center", justifyContent: "center", color: "#94A3B8", gap: 8, padding: "20px 16px" }}>
                  <AlertCircle size={14} color="#CBD5E1" />
                  <span style={{ fontSize: 12 }}>{bd("noTurnoutData")}</span>
                </div>
              </div>

              <Card title={bd("teamAssigned")} style={{ minHeight: 120 }}>
                {[...teams.map(t => ({ t, label: null })), ...localityTeams.map(t => ({ t, label: "Locality" }))].map(({ t, label }) => {
                      const exp = !!teamExpanded[t.id];
                      return (
                        <div key={t.id}>
                          <button onClick={() => setTeamExpanded(prev => ({ ...prev, [t.id]: !prev[t.id] }))}
                            style={{ width: "100%", padding: "10px 16px", display: "flex", alignItems: "center", justifyContent: "space-between", background: "#fff", border: "none", borderBottom: exp ? "1px solid #F1F5F9" : "none", cursor: "pointer", textAlign: "left" }}>
                            <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
                              <span style={{ fontWeight: 700, fontSize: 13, color: "#0F172A" }}>{t.name}</span>
                              {label && <span style={{ fontSize: 10, fontWeight: 700, padding: "2px 7px", borderRadius: 999, background: "#DCFCE7", color: "#15803D" }}>{label}</span>}
                              {t.description && <span style={{ color: "#94A3B8", fontSize: 12 }}>— {t.description}</span>}
                            </div>
                            <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
                              <span style={{ fontSize: 12, color: "#64748B" }}>{t.members?.length || 0} {bd("members")}</span>
                              <span style={{ fontSize: 14, color: "#94A3B8" }}>{exp ? "▲" : "▼"}</span>
                            </div>
                          </button>
                          {exp && (
                            <div style={{ maxHeight: 300, overflowY: "auto", overflowX: "auto" }}>
                              <table style={{ width: "100%", borderCollapse: "collapse", minWidth: 420 }}>
                                <thead style={{ position: "sticky", top: 0, zIndex: 1, background: "#fff" }}>
                                  <tr>{[bd("name"), bd("role"), bd("phone"), bd("status")].map(h => <th key={h} style={th}>{h}</th>)}</tr>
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
                                  {!t.members?.length && <tr><td colSpan={4} style={{ ...cell, textAlign: "center", color: "#94A3B8" }}>{bd("noMembersYet")}</td></tr>}
                                </tbody>
                              </table>
                            </div>
                          )}
                        </div>
                      );
                    })
                }
              </Card>

              <div style={{ flex: 1, background: "#fff", borderRadius: 12, border: "1px solid #E8EDF2", display: "flex", flexDirection: "column", overflow: "hidden", minHeight: 120 }}>
                <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", padding: "12px 16px", borderBottom: "1px solid #F1F5F9", flexShrink: 0 }}>
                  <span style={{ fontWeight: 700, fontSize: 13.5, color: "#0F172A" }}>{bd("recentIssues")}</span>
                  <div style={{ display: "flex", gap: 6 }}>
                    <Btn label={bd("addIssue")} icon={PlusCircle} />
                    <Btn label={bd("viewAll")} onClick={() => setTab("issues")} />
                  </div>
                </div>
                <div style={{ flex: 1, overflowY: "auto" }}>
                  <OverviewGrievances boothId={id} th={th} cell={cell} bd={bd} onViewIssue={setGrievanceModal} />
                </div>
              </div>
            </div>

            {/* RIGHT */}
            <div style={{ display: "flex", flexDirection: "column", gap: 12, alignSelf: "stretch", gridColumn: windowWidth >= 860 && windowWidth < 1300 ? "1 / -1" : "auto" }}>

              <Card title={bd("voterCategory")} action={<Btn label={bd("viewAll")} onClick={() => setTab("ourProspects")} />}>
                <div style={{ padding: "14px 16px", overflowY: "auto", maxHeight: 320 }}>
                  {partyBreakdown.length === 0
                    ? <div style={{ textAlign: "center", padding: "6px 0", color: "#94A3B8", fontSize: 12 }}>{bd("noVoterData")}</div>
                    : <div>
                        <div style={{ display: "flex", justifyContent: "center", marginBottom: 12 }}>
                          <DonutChart data={partyBreakdown} total={partyTotal} size={150} />
                        </div>
                        <div style={{ display: "flex", flexDirection: "column", gap: 5 }}>
                          {partyBreakdown.map(p => {
                            const info = pInfo(p.party); const pct = partyTotal > 0 ? ((p.count/partyTotal)*100).toFixed(1) : "0";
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

              <Card title={bd("keyPersons")} style={{ flex: 1, display: "flex", flexDirection: "column", minHeight: 120 }}>
                {keyPersonsList.length === 0
                  ? <div style={{ flex: 1, display: "flex", alignItems: "center", justifyContent: "center", color: "#94A3B8", fontSize: 12 }}>{bd("noKeyPersons")}</div>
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

              <Card title={bd("importantNotes")} action={<Btn label={bd("addNote")} icon={PlusCircle} onClick={() => setShowNoteForm(true)} />}>
                <NotesPreview boothId={id} bd={bd} onViewAll={() => setTab("notes")} />
              </Card>
            </div>
          </div>

          {/* BOTTOM: Voter List (full width) — 5 per page, client-side pagination */}
          <div style={{ marginTop: 14 }}>
            <VoterListSection
              boothId={id} bd={bd} t={t} th={th} cell={cell}
              search={voterSearch} setSearch={v => { setVoterSearch(v); setVoterPage(1); setOverviewVPage(1); }}
              party={voterParty}   setParty={v => { setVoterParty(v); setVoterPage(1); setOverviewVPage(1); }}
              gender={voterGender} setGender={v => { setVoterGender(v); setVoterPage(1); setOverviewVPage(1); }}
              page={voterPage} setPage={setVoterPage}
              voters={voters} total={voterTotal} loading={voterLoading} limit={VLIMIT}
              onLoad={fetchVoters}
              onViewVoter={vid => setVoterModal(vid)}
              overviewMode ovPage={overviewVPage} setOvPage={setOverviewVPage} ovLimit={OV_LIMIT}
              onViewAllVoters={() => setTab("voterList")}
            />
          </div>
        </>}

        {/* ════ VOTER LIST TAB ════ */}
        {tab === "voterList" && (
          <VoterListSection
            boothId={id} bd={bd} t={t} th={th} cell={cell}
            search={voterSearch} setSearch={v => { setVoterSearch(v); setVoterPage(1); }}
            party={voterParty}   setParty={v => { setVoterParty(v); setVoterPage(1); }}
            gender={voterGender} setGender={v => { setVoterGender(v); setVoterPage(1); }}
            page={voterPage} setPage={setVoterPage}
            voters={voters} total={voterTotal} loading={voterLoading} limit={VLIMIT}
            onLoad={fetchVoters}
            onViewVoter={vid => setVoterModal(vid)}
          />
        )}

        {/* ════ OUR PROSPECTS TAB ════ */}
        {tab === "ourProspects" && (
          <div style={{ background: "#fff", borderRadius: 12, border: "1px solid #E8EDF2", padding: 24 }}>
            <h3 style={{ fontSize: 16, fontWeight: 700, color: "#0F172A", margin: "0 0 6px" }}>{bd("ourProspectiveVotes")}</h3>
            <p style={{ fontSize: 13, color: "#64748B", margin: "0 0 20px" }}>Based on expected voter side recorded in electoral roll</p>
            {partyBreakdown.length === 0
              ? <div style={{ textAlign: "center", padding: 48, color: "#94A3B8" }}>{bd("noVoterData")}</div>
              : <div style={{ display: "flex", gap: 24, alignItems: "flex-start", flexWrap: "wrap" }}>
                  <DonutChart data={partyBreakdown} total={partyTotal} size={200} />
                  <div style={{ flex: 1, minWidth: 260 }}>
                    {partyBreakdown.map(p => {
                      const info = pInfo(p.party); const pct = partyTotal>0?((p.count/partyTotal)*100).toFixed(1):"0";
                      return (
                        <div key={p.party} style={{ display: "flex", alignItems: "center", gap: 12, padding: "10px 0", borderBottom: "1px solid #F1F5F9" }}>
                          <span style={{ width: 18, height: 18, borderRadius: 4, background: info.color, flexShrink: 0 }} />
                          <span style={{ flex: 1, fontWeight: 600, color: "#334155" }}>{info.label}</span>
                          <span style={{ fontSize: 20, fontWeight: 800, color: info.color, minWidth: 60, textAlign: "right" }}>{p.count.toLocaleString()}</span>
                          <span style={{ fontSize: 13, color: "#94A3B8", minWidth: 55, textAlign: "right" }}>({pct}%)</span>
                        </div>
                      );
                    })}
                  </div>
                </div>
            }
          </div>
        )}

        {/* ════ TEAM TAB ════ */}
        {tab === "team" && (
          <div style={{ display: "flex", flexDirection: "column", gap: 14 }}>


            {teams.map(t => {
              const exp = !!teamExpanded[t.id];
              return (
                <div key={t.id} style={{ background: "#fff", borderRadius: 12, border: "1px solid #E8EDF2", overflow: "hidden" }}>
                  <button onClick={() => setTeamExpanded(prev => ({ ...prev, [t.id]: !prev[t.id] }))}
                    style={{ width: "100%", padding: "14px 18px", background: "#F8FAFC", border: "none", borderBottom: exp ? "1px solid #E8EDF2" : "none", cursor: "pointer", display: "flex", justifyContent: "space-between", alignItems: "center", textAlign: "left" }}>
                    <div>
                      <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
                        <span style={{ fontWeight: 700, fontSize: 15, color: "#0F172A" }}>{t.name}</span>
                        <span style={{ fontSize: 10, fontWeight: 700, padding: "2px 8px", borderRadius: 999, background: "#DBEAFE", color: "#1D4ED8" }}>Booth Team</span>
                      </div>
                      {t.description && <div style={{ fontSize: 12, color: "#64748B", marginTop: 2 }}>{t.description}</div>}
                    </div>
                    <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
                      <span style={{ fontSize: 13, color: "#64748B" }}>{t.members?.length || 0} members</span>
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
                          <span style={{ fontSize: 11, fontWeight: 700, padding: "3px 10px", borderRadius: 999, background: m.availabilityStatus === "available" ? "#DCFCE7" : "#F1F5F9", color: m.availabilityStatus === "available" ? "#15803D" : "#64748B" }}>{m.availabilityStatus || "—"}</span>
                        </div>
                      ))}
                      {!t.members?.length && <div style={{ textAlign: "center", padding: 24, color: "#94A3B8" }}>No members yet</div>}
                    </div>
                  )}
                </div>
              );
            })}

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
                      <div style={{ fontSize: 12, color: "#64748B", marginTop: 2 }}>Covers all booths in {booth.locality?.name || "this locality"}</div>
                    </div>
                    <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
                      <span style={{ fontSize: 13, color: "#64748B" }}>{t.members?.length || 0} members</span>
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
                          <span style={{ fontSize: 11, fontWeight: 700, padding: "3px 10px", borderRadius: 999, background: m.availabilityStatus === "available" ? "#DCFCE7" : "#F1F5F9", color: m.availabilityStatus === "available" ? "#15803D" : "#64748B" }}>{m.availabilityStatus || "—"}</span>
                        </div>
                      ))}
                      {!t.members?.length && <div style={{ textAlign: "center", padding: 24, color: "#94A3B8" }}>No members yet</div>}
                    </div>
                  )}
                </div>
              );
            })}

            {unassigned.length > 0 && (
              <div style={{ background: "#fff", borderRadius: 12, border: "1px solid #E8EDF2", overflow: "hidden" }}>
                <button onClick={() => setTeamExpanded(prev => ({ ...prev, __unassigned: !prev.__unassigned }))}
                  style={{ width: "100%", padding: "14px 18px", background: "#F8FAFC", border: "none", borderBottom: teamExpanded.__unassigned ? "1px solid #E8EDF2" : "none", cursor: "pointer", display: "flex", justifyContent: "space-between", alignItems: "center", textAlign: "left" }}>
                  <div>
                    <span style={{ fontWeight: 700, fontSize: 15, color: "#0F172A" }}>Individual Members</span>
                    <div style={{ fontSize: 12, color: "#94A3B8", marginTop: 2 }}>Area-assigned to this booth but not part of any team</div>
                  </div>
                  <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
                    <span style={{ fontSize: 13, color: "#64748B" }}>{unassigned.length} members</span>
                    <span style={{ fontSize: 14, color: "#94A3B8" }}>{teamExpanded.__unassigned ? "▲" : "▼"}</span>
                  </div>
                </button>
                {teamExpanded.__unassigned && (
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
                    <div style={{ fontSize: 12, color: "#94A3B8", marginTop: 2 }}>Formally assigned committee workers for this booth</div>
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

          // Old survey data keyed by category name
          const legacyByName = {
            keyPoliticalWorkers: surveys.flatMap(s => s?.keyPoliticalWorkers || []),
            communityLeaders:    surveys.flatMap(s => s?.communityLeaders    || []),
            influencers:         surveys.flatMap(s => s?.influencers         || []),
            panchayatLeadership: surveys.flatMap(s => s?.panchayatLeadership || []),
            prominentCandidates: surveys.flatMap(s => s?.prominentCandidates || []),
            historicalPollingAgents: surveys.flatMap(s => s?.historicalPollingAgents || []),
            dissatisfiedCadre:   surveys.flatMap(s => s?.dissatisfiedCadre   || []),
            socialMediaGroups:   surveys.flatMap(s => s?.socialMediaGroups   || []),
            religiousGroups:     surveys.flatMap(s => s?.religiousGroups     || []),
            sportsGroups:        surveys.flatMap(s => s?.sportsGroups        || []),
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
          // Add new key_persons entries
          newKeyPersons.forEach(kp => {
            const name = kp.category?.name || 'other';
            ensure(name, kp.category?.label, kp.category?.fields);
            merged[name].items.push({ data: kp.data });
          });
          // Merge legacy survey entries into same bucket
          Object.entries(legacyByName).forEach(([name, persons]) => {
            persons.forEach(p => {
              ensure(name);
              merged[name].items.push({ data: p });
            });
          });

          const sections = Object.values(merged).filter(s => s.items.length > 0);
          return (
            <div style={{ background: "#fff", borderRadius: 12, border: "1px solid #E8EDF2", padding: 24 }}>
              <div style={{ display: "flex", flexDirection: "column", gap: 24 }}>
                {sections.length === 0 && <div style={{ textAlign: "center", padding: 48, color: "#94A3B8" }}>{bd("noKeyPersons")}</div>}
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
            <div style={{ padding: "12px 18px", borderBottom: "1px solid #F1F5F9", display: "flex", justifyContent: "space-between", alignItems: "center" }}>
              <span style={{ fontSize: 14, fontWeight: 700, color: "#0F172A" }}>{grvTotal} {bd("recentIssues")}</span>
              <Btn label={bd("addIssue")} icon={PlusCircle} />
            </div>
            {grvLoading ? <div style={{ padding: 40, textAlign: "center", color: "#94A3B8" }}>Loading…</div>
            : grievances.length === 0 ? <div style={{ padding: 48, textAlign: "center", color: "#94A3B8" }}>{bd("noIssues")}</div>
            : <div style={{ overflowX: "auto" }}>
                <table style={{ width: "100%", borderCollapse: "collapse", minWidth: 480 }}>
                  <thead><tr>{["#", "Issue", bd("status"), "Urgency", "Reported On", ""].map(h => <th key={h} style={th}>{h}</th>)}</tr></thead>
                  <tbody>{grievances.map((g, i) => <GrvRow key={g.id} g={g} i={i} />)}</tbody>
                </table>
              </div>
            }
            {grvTotal > 15 && (
              <div style={{ padding: "10px 18px", display: "flex", justifyContent: "space-between", alignItems: "center", borderTop: "1px solid #F1F5F9" }}>
                <button onClick={() => setGrvPage(p => Math.max(1, p-1))} disabled={grvPage===1} style={{ padding: "5px 12px", borderRadius: 7, border: "1px solid #E2E8F0", background: "#fff", cursor: "pointer", fontSize: 12, color: grvPage===1?"#CBD5E1":"#334155" }}>Prev</button>
                <span style={{ fontSize: 12, color: "#64748B" }}>{grvPage} / {Math.ceil(grvTotal/15)}</span>
                <button onClick={() => setGrvPage(p => p+1)} disabled={grvPage>=Math.ceil(grvTotal/15)} style={{ padding: "5px 12px", borderRadius: 7, border: "1px solid #E2E8F0", background: "#fff", cursor: "pointer", fontSize: 12 }}>Next</button>
              </div>
            )}
          </div>
        )}

        {/* ════ SURVEYS TAB ════ */}
        {tab === "surveys" && (
          <div style={{ display: "flex", flexDirection: "column", gap: 16 }}>

            {/* ── Ground Survey Reports header ── */}
            <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between" }}>
              <div style={{ fontWeight: 700, fontSize: 15, color: "#0F172A" }}>
                Ground Survey Reports
                {surveys.length > 0 && <span style={{ marginLeft: 8, background: "#EFF6FF", color: "#2563EB", fontSize: 12, fontWeight: 700, padding: "2px 10px", borderRadius: 999 }}>{surveys.length}</span>}
              </div>
              <button
                onClick={openNewSurveyForm}
                style={{ display: "flex", alignItems: "center", gap: 6, padding: "8px 16px", borderRadius: 8, background: "#2563EB", color: "#fff", border: "none", cursor: "pointer", fontSize: 13, fontWeight: 600 }}
              >
                <PlusCircle size={15} />
                New Ground Survey
              </button>
            </div>

            {/* ── Ground Survey Report Cards ── */}
            {surveys.length === 0
              ? <div style={{ background: "#fff", borderRadius: 12, border: "1px solid #E8EDF2", padding: "32px 20px", textAlign: "center", color: "#94A3B8", fontSize: 13 }}>{bd("noSurveyLinked")}</div>
              : surveys.map((sv, idx) => (
                <div key={sv.id} style={{ position: "relative" }}>
                  <SurveyReportCard sv={sv} idx={idx} total={surveys.length} isMobile={isMobile} />
                  <button
                    onClick={() => openEditSurveyForm(sv)}
                    style={{ position: "absolute", top: 12, right: 12, display: "flex", alignItems: "center", gap: 5, padding: "5px 12px", borderRadius: 7, background: "#F8FAFC", color: "#2563EB", border: "1px solid #DBEAFE", cursor: "pointer", fontSize: 12, fontWeight: 600 }}
                  >
                    <Edit size={12} /> Edit
                  </button>
                </div>
              ))
            }

            {/* ── Campaign Surveys ── */}
            <div style={{ background: "#fff", borderRadius: 12, border: "1px solid #E8EDF2", overflow: "hidden" }}>
              <div style={{ padding: "12px 20px", borderBottom: "1px solid #F1F5F9", display: "flex", alignItems: "center", justifyContent: "space-between" }}>
                <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
                  <span style={{ fontSize: 18 }}>📋</span>
                  <div>
                    <div style={{ fontWeight: 700, fontSize: 14, color: "#0F172A" }}>Campaign Surveys</div>
                    <div style={{ fontSize: 11, color: "#94A3B8" }}>Structured surveys assigned to this booth</div>
                  </div>
                </div>
                <span style={{ fontSize: 12, color: "#64748B" }}>{campaignSurveys.length} survey{campaignSurveys.length !== 1 ? "s" : ""}</span>
              </div>
              {surveyLoading
                ? <div style={{ padding: 32, textAlign: "center", color: "#94A3B8" }}>Loading…</div>
                : campaignSurveys.length === 0
                ? <div style={{ padding: 32, textAlign: "center", color: "#94A3B8", fontSize: 13 }}>No campaign surveys linked to this booth</div>
                : <div>
                    {campaignSurveys.map(sv => (
                      <div key={sv.id} style={{ borderBottom: "1px solid #F1F5F9" }}>
                        <div style={{ padding: "12px 20px", display: "flex", alignItems: "center", gap: 12, cursor: "pointer", background: expandedSurvey === sv.id ? "#F8FAFC" : "#fff" }}
                          onClick={() => {
                            const next = expandedSurvey === sv.id ? null : sv.id;
                            setExpandedSurvey(next);
                            if (next && !surveyResults[sv.id]) {
                              surveyBuilderApi.getResults(sv.id, { boothId: id })
                                .then(r => { if (r?.success) setSurveyResults(prev => ({ ...prev, [sv.id]: r.data })); });
                            }
                          }}>
                          <div style={{ flex: 1 }}>
                            <div style={{ fontWeight: 600, fontSize: 13, color: "#0F172A" }}>{sv.title}</div>
                            <div style={{ fontSize: 11, color: "#94A3B8", marginTop: 2 }}>
                              {sv.mode?.replace("_"," ")} ·
                              <span style={{ marginLeft: 6, background: sv.status==="active"?"#DCFCE7":"#F1F5F9", color: sv.status==="active"?"#15803D":"#64748B", padding: "1px 7px", borderRadius: 999, fontWeight: 700, fontSize: 10 }}>{sv.status}</span>
                            </div>
                          </div>
                          <div style={{ textAlign: "right" }}>
                            <div style={{ fontSize: 20, fontWeight: 800, color: "#2563EB" }}>{sv.responseCount ?? 0}</div>
                            <div style={{ fontSize: 10, color: "#94A3B8" }}>responses</div>
                          </div>
                          <span style={{ color: "#94A3B8", fontSize: 16 }}>{expandedSurvey === sv.id ? "▲" : "▼"}</span>
                        </div>
                        {expandedSurvey === sv.id && (
                          <SurveyResultsView data={surveyResults[sv.id]} th={th} cell={cell} />
                        )}
                      </div>
                    ))}
                  </div>
              }
            </div>
          </div>
        )}

        {/* ════ SAKHI DATA TAB ════ */}
        {tab === "sakhiData" && (
          <BoothSakhiSection booth={booth} onCountChange={setSakhiCount} />
        )}

        {/* ════ DO LETTER DATA TAB ════ */}
        {tab === "doLetterData" && (
          <BoothDoLettersSection booth={booth} onCountChange={setDoLetterCount} />
        )}

        {/* ════ VISITING MANAGEMENT TAB ════ */}
        {tab === "visitingManagementData" && (
          <BoothVisitingSection booth={booth} onCountChange={setVisitingCount} />
        )}

        {/* ════ NOTES TAB ════ */}
        {tab === "notes" && (
          <div style={{ background: "#fff", borderRadius: 12, border: "1px solid #E8EDF2", overflow: "hidden" }}>
            <div style={{ padding: "12px 18px", borderBottom: "1px solid #F1F5F9", display: "flex", justifyContent: "space-between", alignItems: "center", flexWrap: "wrap", gap: 8 }}>
              <div style={{ display: "flex", gap: 4 }}>
                {["all","booth","team","strategy"].map(cat => (
                  <button key={cat} onClick={() => setNoteFilter(cat)}
                    style={{ padding: "6px 12px", borderRadius: 7, border: "1px solid", fontSize: 12, fontWeight: 600, cursor: "pointer", borderColor: noteFilter===cat?"#2563EB":"#E2E8F0", background: noteFilter===cat?"#EFF6FF":"#fff", color: noteFilter===cat?"#2563EB":"#64748B" }}>
                    {bd(`note${cat.charAt(0).toUpperCase()+cat.slice(1)}`)}
                  </button>
                ))}
              </div>
              <Btn label={bd("addNote")} icon={PlusCircle} variant="primary" onClick={() => setShowNoteForm(v => !v)} />
            </div>


            {noteLoading ? <div style={{ padding: 40, textAlign: "center", color: "#94A3B8" }}>Loading…</div>
            : notes.length === 0 ? <div style={{ padding: 48, textAlign: "center", color: "#94A3B8" }}>{bd("noNotes")}</div>
            : notes.map(n => (
              <div key={n.id} style={{ padding: "14px 18px", borderBottom: "1px solid #F1F5F9", display: "flex", gap: 12 }}>
                <span style={{ width: 8, height: 8, borderRadius: "50%", background: n.category==="booth"?"#2563EB":n.category==="team"?"#10B981":"#F59E0B", flexShrink: 0, marginTop: 5 }} />
                <div style={{ flex: 1 }}>
                  <div style={{ fontSize: 13, color: "#334155", lineHeight: 1.6 }}>{n.content}</div>
                  <div style={{ fontSize: 11, color: "#94A3B8", marginTop: 4 }}>
                    {new Date(n.createdAt).toLocaleDateString("en-IN", { day: "numeric", month: "short" })}
                    {n.author && <span style={{ marginLeft: 8 }}>· {n.author.firstName} {n.author.lastName}</span>}
                    <span style={{ marginLeft: 8, background: "#F1F5F9", color: "#64748B", fontSize: 10, fontWeight: 600, padding: "1px 6px", borderRadius: 999, textTransform: "capitalize" }}>{n.category}</span>
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}

      </div>
    </div>
  );
}

// ── Overview grievances ───────────────────────────────────────────────────────

function OverviewGrievances({ boothId, th, cell, bd, onViewIssue }) {
  const [items, setItems]     = useState([]);
  const [loading, setLoading] = useState(true);
  useEffect(() => {
    if (!boothId) return;
    grievancesApi.list({ boothId, page: 1, limit: 5 })
      .then(r => { if (r?.success) { const d = r.data; setItems(d.grievances || d.data || []); } })
      .finally(() => setLoading(false));
  }, [boothId]);

  if (loading) return <div style={{ padding: "10px 16px", color: "#94A3B8", fontSize: 12 }}>Loading…</div>;
  if (!items.length) return <div style={{ padding: "10px 16px", textAlign: "center", color: "#94A3B8", fontSize: 12 }}>{bd("noIssues")}</div>;

  return (
    <table style={{ width: "100%", borderCollapse: "collapse" }}>
      <thead><tr>{["#", "Issue", "Status", "Date", ""].map(h => <th key={h} style={th}>{h}</th>)}</tr></thead>
      <tbody>
        {items.map((g, i) => (
          <tr key={g.id} style={{ background: i % 2 === 0 ? "#fff" : "#FAFBFC", cursor: "pointer" }} onClick={() => onViewIssue?.(g.id)}>
            <td style={{ ...cell, fontFamily: "monospace", fontSize: 12, color: "#64748B" }}>#{g.ticketId}</td>
            <td style={{ ...cell, fontWeight: 600, maxWidth: 140, overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>{g.category}</td>
            <td style={cell}><div style={{ display: "flex", alignItems: "center" }}><span style={{ display: "inline-block", width: 7, height: 7, borderRadius: "50%", background: { new:"#EF4444",assigned:"#F97316",in_progress:"#3B82F6",resolved:"#22C55E",closed:"#94A3B8" }[g.status]||"#94A3B8", marginRight: 5 }} /><span style={{ textTransform: "capitalize", fontSize: 12 }}>{g.status?.replace("_"," ")}</span></div></td>
            <td style={{ ...cell, fontSize: 11, color: "#94A3B8" }}>{g.createdAt ? new Date(g.createdAt).toLocaleDateString("en-IN",{day:"numeric",month:"short"}) : "—"}</td>
            <td style={cell}><button onClick={e=>{e.stopPropagation();onViewIssue?.(g.id);}} style={{ fontSize: 11, color: "#2563EB", fontWeight: 600, background: "none", border: "1px solid #BFDBFE", borderRadius: 5, padding: "2px 8px", cursor: "pointer" }}>View</button></td>
          </tr>
        ))}
      </tbody>
    </table>
  );
}

// ── Notes preview ─────────────────────────────────────────────────────────────

function NotesPreview({ boothId, bd, onViewAll }) {
  const [items, setItems]     = useState([]);
  const [loading, setLoading] = useState(true);
  useEffect(() => {
    if (!boothId) return;
    boothsApi.getNotes(boothId)
      .then(r => { if (r?.success) setItems((r.data.notes || []).slice(0, 3)); })
      .finally(() => setLoading(false));
  }, [boothId]);

  if (loading) return <div style={{ padding: "10px 16px", minHeight: 60, display: "flex", alignItems: "center", justifyContent: "center", color: "#94A3B8", fontSize: 12 }}>Loading…</div>;
  if (!items.length) return <div style={{ padding: "10px 16px", minHeight: 60, display: "flex", alignItems: "center", justifyContent: "center", color: "#94A3B8", fontSize: 12 }}>{bd("noNotes")}</div>;

  return (
    <div>
      {items.map(n => (
        <div key={n.id} style={{ padding: "10px 16px", borderBottom: "1px solid #F8FAFC", display: "flex", gap: 8 }}>
          <span style={{ width: 7, height: 7, borderRadius: "50%", background: "#2563EB", flexShrink: 0, marginTop: 4 }} />
          <div>
            <div style={{ fontSize: 12, color: "#334155", lineHeight: 1.5 }}>{n.content}</div>
            <div style={{ fontSize: 10, color: "#94A3B8", marginTop: 2 }}>{new Date(n.createdAt).toLocaleDateString("en-IN",{day:"numeric",month:"short"})}{n.author && ` · ${n.author.firstName}`}</div>
          </div>
        </div>
      ))}
      <div style={{ padding: "8px 16px" }}>
        <button onClick={onViewAll} style={{ fontSize: 12, color: "#2563EB", fontWeight: 600, background: "none", border: "none", cursor: "pointer" }}>{bd("viewAll")} →</button>
      </div>
    </div>
  );
}

// ── Voter List ────────────────────────────────────────────────────────────────

function VoterListSection({ boothId, bd, t, th, cell, search, setSearch, party, setParty, gender, setGender, page, setPage, voters, total, loading, limit, onLoad, onViewVoter, overviewMode, ovPage, setOvPage, ovLimit, onViewAllVoters }) {
  const { langCode } = useLanguage();
  useEffect(() => { onLoad(); }, [page, search, party, gender]);
  const totalPages = Math.ceil(total / limit);

  // Overview mode: client-side paginate the fetched voters array
  const displayVotersList = overviewMode ? voters.slice((ovPage-1)*ovLimit, ovPage*ovLimit) : voters;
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
        <span style={{ fontSize: 14, fontWeight: 700, color: "#0F172A" }}>{bd("voterList")} ({total.toLocaleString()})</span>
        <input value={search} onChange={e => setSearch(e.target.value)} placeholder={bd("searchVoters")}
          style={{ flex: "1 1 180px", maxWidth: 260, border: "1px solid #E2E8F0", borderRadius: 7, padding: "6px 10px", fontSize: 12, outline: "none" }} />
        <select value={party} onChange={e => setParty(e.target.value)} style={{ border: "1px solid #E2E8F0", borderRadius: 7, padding: "6px 10px", fontSize: 12, outline: "none" }}>
          <option value="">{bd("allCategories")}</option>
          {["AAP","BJP","Congress","SAD","INLD","BSP","Swing","Other"].map(p => <option key={p} value={p}>{pInfo(p).label}</option>)}
        </select>
        <select value={gender} onChange={e => setGender(e.target.value)} style={{ border: "1px solid #E2E8F0", borderRadius: 7, padding: "6px 10px", fontSize: 12, outline: "none" }}>
          <option value="">{bd("allGenders")}</option>
          <option value="M">{bd("male")}</option>
          <option value="F">{bd("female")}</option>
          <option value="O">Others</option>
        </select>
        {overviewMode && onViewAllVoters && (
          <button onClick={onViewAllVoters} style={{ marginLeft: "auto", fontSize: 12, color: "#2563EB", fontWeight: 600, background: "none", border: "1px solid #BFDBFE", borderRadius: 6, padding: "5px 12px", cursor: "pointer" }}>{bd("viewAll")} →</button>
        )}
      </div>

      {loading ? <div style={{ padding: 32, textAlign: "center", color: "#94A3B8" }}>Loading…</div>
      : displayVotersList.length === 0 ? <div style={{ padding: 32, textAlign: "center", color: "#94A3B8" }}>No voters found</div>
      : (
        <div style={{ padding: '12px 14px', display: 'flex', flexWrap: 'wrap', gap: 10 }}
          className="voter-cards-grid">
          <style>{`.voter-cards-grid > * { flex: 1 1 220px; max-width: calc(33.333% - 7px); min-width: 180px; } @media (max-width: 699px) { .voter-cards-grid > * { max-width: 100%; } } @media (min-width: 700px) and (max-width: 999px) { .voter-cards-grid > * { max-width: calc(50% - 5px); } }`}</style>
          {overviewMode
            ? displayVotersList.map(v => renderCard(v))
            : voters.map(v => renderCard(v))
          }
        </div>
      )}

      {/* Overview mode: client-side pagination (5 per page) */}
      {overviewMode && ovTotalPages > 1 && (
        <div style={{ padding: "10px 16px", display: "flex", justifyContent: "space-between", alignItems: "center", borderTop: "1px solid #F1F5F9", flexWrap: "wrap", gap: 8 }}>
          <span style={{ fontSize: 12, color: "#64748B" }}>Showing {Math.min((ovPage-1)*ovLimit+1,voters.length)}–{Math.min(ovPage*ovLimit,voters.length)} of {total.toLocaleString()}</span>
          <div style={{ display: "flex", gap: 4, alignItems: "center" }}>
            <button onClick={() => setOvPage(p=>Math.max(1,p-1))} disabled={ovPage===1} style={{ padding: "4px 10px", borderRadius: 6, border: "1px solid #E2E8F0", background: "#fff", cursor: "pointer", fontSize: 12, color: ovPage===1?"#CBD5E1":"#334155" }}>Prev</button>
            {[...Array(Math.min(5, ovTotalPages))].map((_, j) => {
              const pg = ovPage<=3 ? j+1 : ovPage-2+j;
              if (pg < 1 || pg > ovTotalPages) return null;
              return <button key={pg} onClick={() => setOvPage(pg)} style={{ padding: "4px 8px", borderRadius: 6, border: "1px solid", borderColor: pg===ovPage?"#2563EB":"#E2E8F0", background: pg===ovPage?"#EFF6FF":"#fff", color: pg===ovPage?"#2563EB":"#334155", fontSize: 12, cursor: "pointer", fontWeight: pg===ovPage?700:400 }}>{pg}</button>;
            })}
            <button onClick={() => setOvPage(p=>Math.min(ovTotalPages,p+1))} disabled={ovPage>=ovTotalPages} style={{ padding: "4px 10px", borderRadius: 6, border: "1px solid #E2E8F0", background: "#fff", cursor: "pointer", fontSize: 12, color: ovPage>=ovTotalPages?"#CBD5E1":"#334155" }}>Next</button>
          </div>
        </div>
      )}

      {/* Full voter list tab: server-side pagination */}
      {!overviewMode && total > limit && (
        <div style={{ padding: "10px 16px", display: "flex", justifyContent: "space-between", alignItems: "center", borderTop: "1px solid #F1F5F9", flexWrap: "wrap", gap: 8 }}>
          <span style={{ fontSize: 12, color: "#64748B" }}>Showing {Math.min((page-1)*limit+1,total)}–{Math.min(page*limit,total)} of {total.toLocaleString()}</span>
          <div style={{ display: "flex", gap: 4, alignItems: "center" }}>
            <button onClick={() => setPage(p=>Math.max(1,p-1))} disabled={page===1} style={{ padding: "4px 10px", borderRadius: 6, border: "1px solid #E2E8F0", background: "#fff", cursor: "pointer", fontSize: 12, color: page===1?"#CBD5E1":"#334155" }}>Prev</button>
            {[...Array(Math.min(5, totalPages))].map((_, j) => {
              const pg = page<=3 ? j+1 : page-2+j;
              if (pg < 1 || pg > totalPages) return null;
              return <button key={pg} onClick={() => setPage(pg)} style={{ padding: "4px 8px", borderRadius: 6, border: "1px solid", borderColor: pg===page?"#2563EB":"#E2E8F0", background: pg===page?"#EFF6FF":"#fff", color: pg===page?"#2563EB":"#334155", fontSize: 12, cursor: "pointer", fontWeight: pg===page?700:400 }}>{pg}</button>;
            })}
            {totalPages > 5 && page < totalPages - 2 && <span style={{ fontSize: 12, color: "#94A3B8" }}>… {totalPages}</span>}
            <button onClick={() => setPage(p=>Math.min(totalPages,p+1))} disabled={page>=totalPages} style={{ padding: "4px 10px", borderRadius: 6, border: "1px solid #E2E8F0", background: "#fff", cursor: "pointer", fontSize: 12, color: page>=totalPages?"#CBD5E1":"#334155" }}>Next</button>
          </div>
        </div>
      )}
    </div>
  );
}

// ── Survey Report Card (collapsible wrapper) ──────────────────────────────────

function SurveyReportCard({ sv, idx, total, isMobile }) {
  const [open, setOpen] = React.useState(false);
  return (
    <div style={{ background: "#fff", borderRadius: 12, border: "1px solid #E8EDF2", overflow: "hidden" }}>
      <button
        onClick={() => setOpen(o => !o)}
        style={{ width: "100%", padding: "12px 20px", borderBottom: open ? "1px solid #F1F5F9" : "none", display: "flex", alignItems: "center", gap: 10, background: "none", border: "none", borderBottom: open ? "1px solid #F1F5F9" : "none", cursor: "pointer", textAlign: "left" }}
      >
        <span style={{ fontSize: 18 }}>🗺️</span>
        <div style={{ flex: 1 }}>
          <div style={{ fontWeight: 700, fontSize: 14, color: "#0F172A" }}>
            Ground Survey Report{total > 1 ? ` (${idx + 1}/${total})` : ""}
          </div>
          <div style={{ fontSize: 11, color: "#94A3B8" }}>{sv.villageName || sv.sourceFile || "Field reconnaissance data"}</div>
        </div>
        <span style={{ fontSize: 12, color: "#94A3B8", transform: open ? "rotate(180deg)" : "rotate(0deg)", transition: "transform 0.2s", display: "inline-block" }}>▼</span>
      </button>
      {open && <GroundSurveyReport survey={sv} isMobile={isMobile} />}
    </div>
  );
}

// ── Ground Survey Report ─────────────────────────────────────────────────────

function GroundSurveyReport({ survey, isMobile }) {
  const tbl  = { width: "100%", borderCollapse: "collapse", border: "1px solid #000" };
  const thS  = { padding: "7px 10px", background: "#F3F4F6", fontWeight: 700, fontSize: 12, textAlign: "left", borderRight: "1px solid #000", borderBottom: "1px solid #000" };
  const thSL = { padding: "7px 10px", background: "#F3F4F6", fontWeight: 700, fontSize: 12, textAlign: "left", borderBottom: "1px solid #000" };
  const tdS  = { padding: "7px 10px", fontSize: 12, borderRight: "1px solid #000", borderBottom: "1px solid #000" };
  const tdSL = { padding: "7px 10px", fontSize: 12, borderBottom: "1px solid #000" };
  const str  = v => typeof v === "string" ? v : (v?.item || v?.problem || v?.issue || JSON.stringify(v));
  const none = (cols, msg) => <tr><td colSpan={cols} style={{ ...tdSL, textAlign: "center", color: "#9CA3AF", fontStyle: "italic", fontSize: 11 }}>{msg || "None recorded"}</td></tr>;
  const CSHdr = ({ num, title, children }) => (
    <div style={{ marginTop: 20 }}>
      <div style={{ border: "1px solid #000", background: "#F3F4F6", padding: "6px 12px" }}>
        <div style={{ fontSize: 12, fontWeight: 700, textTransform: "uppercase", letterSpacing: "0.04em", color: "#000" }}>
          {num ? `Section ${num}: ` : ""}{title}
        </div>
      </div>
      {children}
    </div>
  );
  const BulletList = ({ items }) => (
    <div style={{ border: "1px solid #000", padding: "10px 14px", minHeight: 80 }}>
      {items.length > 0
        ? items.map((s, i) => (
            <div key={i} style={{ display: "flex", gap: 6, fontSize: 12, lineHeight: 1.6, marginBottom: 3 }}>
              <span style={{ fontWeight: 700, flexShrink: 0 }}>•</span>
              <span style={{ whiteSpace: "pre-line" }}>{str(s)}</span>
            </div>
          ))
        : <p style={{ fontSize: 11, color: "#9CA3AF", fontStyle: "italic", margin: 0 }}>None recorded</p>
      }
    </div>
  );

  return (
    <div style={{ padding: "16px 20px" }}>

      {/* Section 1 */}
      <CSHdr num="1" title="Basic Information">
        <div style={{ overflowX: "auto" }}>
          <table style={{ ...tbl, minWidth: 480 }}>
            <tbody>
              <tr>
                <td style={{ ...thS, width: "25%" }}>Assembly Name</td><td style={{ ...tdS, width: "25%" }}>{survey.assemblyName||"—"}</td>
                <td style={{ ...thS, width: "25%" }}>Assembly Number</td><td style={{ ...tdSL, width: "25%" }}>{survey.assemblyNumber||"—"}</td>
              </tr>
              <tr>
                <td style={thS}>District</td><td style={tdS}>{survey.district||"—"}</td>
                <td style={thS}>Block</td><td style={tdSL}>{survey.block||"—"}</td>
              </tr>
              <tr>
                <td style={thS}>Gram Panchayat</td><td style={tdS}>{survey.gramPanchayat||"—"}</td>
                <td style={thS}>Village / Ward</td><td style={{ ...tdSL, fontWeight: 600 }}>{survey.villageName||"—"}</td>
              </tr>
              <tr>
                <td style={thS}>Booth Number</td><td style={{ ...tdS, fontWeight: 700 }}>{survey.boothNumber||"—"}</td>
                <td style={thS}>Total Voters</td><td style={{ ...tdSL, fontWeight: 700 }}>{survey.totalVoters ? survey.totalVoters.toLocaleString() : "—"}</td>
              </tr>
            </tbody>
          </table>
        </div>
      </CSHdr>

      {/* Section 2 */}
      <CSHdr num="2" title="Panchayat Leadership & Local Representatives">
        <div style={{ overflowX: "auto" }}>
          <table style={{ ...tbl, minWidth: 500 }}>
            <thead><tr>
              <th style={thS}>Position</th><th style={thS}>Name</th><th style={thS}>Mobile</th>
              <th style={thS}>Political Inclination</th><th style={thSL}>Influence</th>
            </tr></thead>
            <tbody>
              {(survey.panchayatLeadership||[]).length > 0
                ? (survey.panchayatLeadership||[]).map((p, i) => (
                    <tr key={i}>
                      <td style={tdS}>{p.position||p.designation||"—"}</td>
                      <td style={{ ...tdS, fontWeight: 600 }}>{p.name||"—"}</td>
                      <td style={tdS}>{p.mobile||p.phone||"—"}</td>
                      <td style={tdS}>{p.politicalInclination||p.partyAffiliation||"—"}</td>
                      <td style={tdSL}>{p.influence||"—"}</td>
                    </tr>
                  ))
                : none(5, "No leadership data recorded")
              }
            </tbody>
          </table>
        </div>
      </CSHdr>

      {/* Section 3 */}
      <CSHdr num="3" title="Caste-Wise Voter & Party Inclination Analysis">
        <div style={{ overflowX: "auto" }}>
          <table style={{ ...tbl, minWidth: 540 }}>
            <thead><tr>
              <th style={thS}>Caste / Community</th>
              {["Voters","SAD","INC","AAP","BJP","BSP"].map(h => <th key={h} style={{ ...thS, textAlign: "right" }}>{h}</th>)}
              <th style={{ ...thSL, textAlign: "right" }}>OTH</th>
            </tr></thead>
            <tbody>
              {(survey.casteDemographics||[]).length > 0
                ? (survey.casteDemographics||[]).map((c, i) => (
                    <tr key={i}>
                      <td style={{ ...tdS, fontWeight: 500 }}>{c.caste||"—"}</td>
                      <td style={{ ...tdS, textAlign: "right", fontWeight: 700 }}>{c.voters||c.estimatedVoters||0}</td>
                      <td style={{ ...tdS, textAlign: "right" }}>{c.sad||0}</td>
                      <td style={{ ...tdS, textAlign: "right" }}>{c.inc||0}</td>
                      <td style={{ ...tdS, textAlign: "right", fontWeight: 700 }}>{c.aap||0}</td>
                      <td style={{ ...tdS, textAlign: "right" }}>{c.bjp||0}</td>
                      <td style={{ ...tdS, textAlign: "right" }}>{c.bsp||0}</td>
                      <td style={{ ...tdSL, textAlign: "right" }}>{c.oth||0}</td>
                    </tr>
                  ))
                : none(8, "No caste demographic breakdown recorded")
              }
            </tbody>
          </table>
        </div>
      </CSHdr>

      {/* Section 3(1) */}
      <CSHdr num="3(1)" title="Major Village Problems / Key Election Issues">
        <div style={{ border: "1px solid #000", padding: "12px 14px" }}>
          {(survey.villageProblems||[]).length > 0
            ? (survey.villageProblems||[]).map((p, i) => (
                <div key={i} style={{ display: "flex", gap: 8, fontSize: 13, lineHeight: 1.6, marginBottom: 4 }}>
                  <span style={{ fontWeight: 700, flexShrink: 0 }}>{i+1}.</span>
                  <span style={{ whiteSpace: "pre-line" }}>{str(p)}</span>
                </div>
              ))
            : <p style={{ fontSize: 12, color: "#9CA3AF", fontStyle: "italic", margin: 0 }}>No specific issues listed</p>
          }
        </div>
      </CSHdr>

      {/* Sections 3(A) & 3(B) */}
      <CSHdr num="3(A-B)" title="State Govt Successes & Failures">
        <div style={{ display: "grid", gridTemplateColumns: isMobile ? "1fr" : "1fr 1fr", gap: 16 }}>
          <div>
            <div style={{ border: "1px solid #000", background: "#F3F4F6", padding: "5px 10px", fontSize: 11, fontWeight: 700, textTransform: "uppercase" }}>Section 3(A): Key Successes of State Govt</div>
            <BulletList items={survey.govtSuccesses||[]} />
          </div>
          <div>
            <div style={{ border: "1px solid #000", background: "#F3F4F6", padding: "5px 10px", fontSize: 11, fontWeight: 700, textTransform: "uppercase" }}>Section 3(B): Key Failures of State Govt</div>
            <BulletList items={survey.govtFailures||[]} />
          </div>
        </div>
      </CSHdr>

      {/* Sections 3(C) & 3(D) */}
      <CSHdr num="3(C-D)" title="MLA Successes & Failures">
        <div style={{ display: "grid", gridTemplateColumns: isMobile ? "1fr" : "1fr 1fr", gap: 16 }}>
          <div>
            <div style={{ border: "1px solid #000", background: "#F3F4F6", padding: "5px 10px", fontSize: 11, fontWeight: 700, textTransform: "uppercase" }}>Section 3(C): Key Successes of MLA</div>
            <BulletList items={survey.mlaSuccesses||[]} />
          </div>
          <div>
            <div style={{ border: "1px solid #000", background: "#F3F4F6", padding: "5px 10px", fontSize: 11, fontWeight: 700, textTransform: "uppercase" }}>Section 3(D): Key Failures of MLA</div>
            <BulletList items={survey.mlaFailures||[]} />
          </div>
        </div>
      </CSHdr>

      {/* Section 4 */}
      <CSHdr num="4" title="Prominent Candidates">
        <div style={{ overflowX: "auto" }}>
          <table style={{ ...tbl, minWidth: 360 }}>
            <thead><tr>
              <th style={thS}>Candidate Name</th><th style={thS}>Party</th>
              <th style={{ ...thSL, textAlign: "right" }}>Influence %</th>
            </tr></thead>
            <tbody>
              {(survey.prominentCandidates||[]).length > 0
                ? (survey.prominentCandidates||[]).map((c, i) => (
                    <tr key={i}>
                      <td style={{ ...tdS, fontWeight: 600 }}>{c.name||"—"}</td>
                      <td style={tdS}>{c.party||"—"}</td>
                      <td style={{ ...tdSL, textAlign: "right", fontWeight: 700 }}>{c.influence||c.influenceLevel||"—"}</td>
                    </tr>
                  ))
                : none(3, "No candidate data recorded")
              }
            </tbody>
          </table>
        </div>
      </CSHdr>

      {/* Section 5 */}
      <CSHdr num="5" title="Key Political Workers">
        <div style={{ overflowX: "auto" }}>
          <table style={{ ...tbl, minWidth: 420 }}>
            <thead><tr>
              <th style={thS}>Name</th><th style={thS}>Mobile</th>
              <th style={thS}>Party</th><th style={thSL}>Area of Influence</th>
            </tr></thead>
            <tbody>
              {(survey.keyPoliticalWorkers||[]).length > 0
                ? (survey.keyPoliticalWorkers||[]).map((w, i) => (
                    <tr key={i}>
                      <td style={{ ...tdS, fontWeight: 600 }}>{w.name||"—"}</td>
                      <td style={tdS}>{w.mobile||w.phone||"—"}</td>
                      <td style={tdS}>{w.party||"—"}</td>
                      <td style={tdSL}>{w.areaOfInfluence||w.role||"—"}</td>
                    </tr>
                  ))
                : none(4, "No worker records")
              }
            </tbody>
          </table>
        </div>
      </CSHdr>

      {/* Section 6 */}
      <CSHdr num="6" title="Historical Polling Agents">
        <div style={{ overflowX: "auto" }}>
          <table style={{ ...tbl, minWidth: 420 }}>
            <thead><tr>
              <th style={thS}>Name</th><th style={thS}>Mobile</th>
              <th style={thS}>Party</th><th style={thSL}>Assigned Booth</th>
            </tr></thead>
            <tbody>
              {(survey.historicalPollingAgents||[]).length > 0
                ? (survey.historicalPollingAgents||[]).map((a, i) => (
                    <tr key={i}>
                      <td style={{ ...tdS, fontWeight: 600 }}>{a.name||"—"}</td>
                      <td style={tdS}>{a.mobile||"—"}</td>
                      <td style={tdS}>{a.party||"—"}</td>
                      <td style={tdSL}>{a.assignedBooth||a.year||"—"}</td>
                    </tr>
                  ))
                : none(4, "No polling agent records")
              }
            </tbody>
          </table>
        </div>
      </CSHdr>

      {/* Section 7 */}
      <CSHdr num="7" title="Dissatisfied Cadre">
        <div style={{ overflowX: "auto" }}>
          <table style={{ ...tbl, minWidth: 420 }}>
            <thead><tr>
              <th style={thS}>Name</th><th style={thS}>Mobile</th>
              <th style={thS}>Party</th><th style={thSL}>Reason for Dissatisfaction</th>
            </tr></thead>
            <tbody>
              {(survey.dissatisfiedCadre||[]).length > 0
                ? (survey.dissatisfiedCadre||[]).map((d, i) => (
                    <tr key={i}>
                      <td style={{ ...tdS, fontWeight: 600 }}>{d.name||"—"}</td>
                      <td style={tdS}>{d.mobile||"—"}</td>
                      <td style={tdS}>{d.party||"—"}</td>
                      <td style={{ ...tdSL, fontSize: 11 }}>{d.reason||"—"}</td>
                    </tr>
                  ))
                : none(4, "No dissatisfied cadre recorded")
              }
            </tbody>
          </table>
        </div>
      </CSHdr>

      {/* Section 8 */}
      <CSHdr num="8" title="Social Media Groups">
        <div style={{ overflowX: "auto" }}>
          <table style={{ ...tbl, minWidth: 400 }}>
            <thead><tr>
              <th style={thS}>Group Name</th><th style={thS}>Platform</th>
              <th style={{ ...thS, textAlign: "right" }}>Members</th>
              <th style={thS}>Admin</th><th style={thSL}>Mobile</th>
            </tr></thead>
            <tbody>
              {(survey.socialMediaGroups||[]).length > 0
                ? (survey.socialMediaGroups||[]).map((g, i) => (
                    <tr key={i}>
                      <td style={{ ...tdS, fontWeight: 600 }}>{g.name||g.groupName||"—"}</td>
                      <td style={tdS}>{g.platform||"—"}</td>
                      <td style={{ ...tdS, textAlign: "right" }}>{g.members||"—"}</td>
                      <td style={{ ...tdS, fontSize: 11 }}>{g.admin||"—"}</td>
                      <td style={{ ...tdSL, fontSize: 11 }}>{g.mobile||"—"}</td>
                    </tr>
                  ))
                : none(5, "No social media groups recorded")
              }
            </tbody>
          </table>
        </div>
      </CSHdr>

      {/* Section 9 */}
      <CSHdr num="9" title="Influencers / Key Personalities">
        <div style={{ overflowX: "auto" }}>
          <table style={{ ...tbl, minWidth: 420 }}>
            <thead><tr>
              <th style={thS}>Category</th><th style={thS}>Name</th>
              <th style={thS}>Mobile</th><th style={thSL}>Nature of Influence</th>
            </tr></thead>
            <tbody>
              {(survey.influencers||[]).length > 0
                ? (survey.influencers||[]).map((inf, i) => (
                    <tr key={i}>
                      <td style={tdS}>{inf.category||"—"}</td>
                      <td style={{ ...tdS, fontWeight: 600 }}>{inf.name||"—"}</td>
                      <td style={tdS}>{inf.mobile||"—"}</td>
                      <td style={{ ...tdSL, fontSize: 11 }}>{inf.natureOfInfluence||inf.sphere||"—"}</td>
                    </tr>
                  ))
                : none(4, "No influencers recorded")
              }
            </tbody>
          </table>
        </div>
      </CSHdr>

      {/* Sections 10, 11, 12 */}
      <CSHdr num="10-12" title="Community, Religious & Sports Groups">
        <div style={{ display: "grid", gridTemplateColumns: isMobile ? "1fr" : "1fr 1fr 1fr", gap: 16 }}>
          <div>
            <div style={{ border: "1px solid #000", background: "#F3F4F6", padding: "5px 10px", fontSize: 11, fontWeight: 700, textTransform: "uppercase" }}>Section 10: Community Leaders</div>
            <div style={{ border: "1px solid #000", borderTop: 0, padding: "10px 12px", minHeight: 90, fontSize: 12 }}>
              {(survey.communityLeaders||[]).length > 0
                ? (survey.communityLeaders||[]).map((c, i) => (
                    <div key={i} style={{ borderBottom: "1px solid #E5E7EB", paddingBottom: 7, marginBottom: 7 }}>
                      <div style={{ fontWeight: 700 }}>{c.name||"—"}</div>
                      {c.community && <div style={{ color: "#6B7280" }}>Community: {c.community}</div>}
                      {(c.mobile||c.role) && <div style={{ color: "#6B7280" }}>{c.mobile ? `Mobile: ${c.mobile}` : c.role}</div>}
                    </div>
                  ))
                : <p style={{ color: "#9CA3AF", fontStyle: "italic", margin: 0 }}>None</p>
              }
            </div>
          </div>
          <div>
            <div style={{ border: "1px solid #000", background: "#F3F4F6", padding: "5px 10px", fontSize: 11, fontWeight: 700, textTransform: "uppercase" }}>Section 11: Religious Groups</div>
            <div style={{ border: "1px solid #000", borderTop: 0, padding: "10px 12px", minHeight: 90, fontSize: 12 }}>
              {(survey.religiousGroups||[]).length > 0
                ? (survey.religiousGroups||[]).map((r, i) => (
                    <div key={i} style={{ borderBottom: "1px solid #E5E7EB", paddingBottom: 7, marginBottom: 7 }}>
                      <div style={{ fontWeight: 700 }}>{r.name||"—"}</div>
                      {r.community && <div style={{ color: "#6B7280" }}>Community: {r.community}</div>}
                      {r.position && <div style={{ color: "#6B7280" }}>Position: {r.position}</div>}
                    </div>
                  ))
                : <p style={{ color: "#9CA3AF", fontStyle: "italic", margin: 0 }}>None</p>
              }
            </div>
          </div>
          <div>
            <div style={{ border: "1px solid #000", background: "#F3F4F6", padding: "5px 10px", fontSize: 11, fontWeight: 700, textTransform: "uppercase" }}>Section 12: Sports Groups</div>
            <div style={{ border: "1px solid #000", borderTop: 0, padding: "10px 12px", minHeight: 90, fontSize: 12 }}>
              {(survey.sportsGroups||[]).length > 0
                ? (survey.sportsGroups||[]).map((s, i) => (
                    <div key={i} style={{ borderBottom: "1px solid #E5E7EB", paddingBottom: 7, marginBottom: 7 }}>
                      <div style={{ fontWeight: 700 }}>{s.name||s.clubName||"—"}</div>
                      {(s.alignment||s.sport) && <div style={{ color: "#6B7280" }}>Sport: {s.alignment||s.sport}</div>}
                    </div>
                  ))
                : <p style={{ color: "#9CA3AF", fontStyle: "italic", margin: 0 }}>None</p>
              }
            </div>
          </div>
        </div>
      </CSHdr>

      {/* Strategic Assessment */}
      {survey.strategicAssessment && (
        <CSHdr num="" title="Strategic Assessment & Ground Intelligence">
          <div style={{ border: "1px solid #000", padding: "12px 14px", fontSize: 13, lineHeight: 1.7, whiteSpace: "pre-line", background: "#FAFAFA" }}>
            {survey.strategicAssessment}
          </div>
        </CSHdr>
      )}
    </div>
  );
}

// ── Survey results expander ───────────────────────────────────────────────────

function SurveyResultsView({ data, th, cell }) {
  if (!data) return <div style={{ padding: "14px 20px", textAlign: "center", color: "#94A3B8", fontSize: 12 }}>Loading results…</div>;
  const questions = data.schema?.questions || data.questions || [];
  const responses = data.responses || data.responseSets || [];
  if (!questions.length) return <div style={{ padding: "14px 20px", textAlign: "center", color: "#94A3B8", fontSize: 12 }}>No questions in this survey</div>;
  if (!responses.length) return <div style={{ padding: "14px 20px", textAlign: "center", color: "#94A3B8", fontSize: 12 }}>No responses yet</div>;
  return (
    <div style={{ padding: "12px 20px", background: "#FAFBFF", borderTop: "1px solid #F1F5F9", overflowX: "auto" }}>
      <div style={{ fontSize: 12, color: "#64748B", marginBottom: 10 }}>{responses.length} response{responses.length !== 1 ? "s" : ""} collected</div>
      <table style={{ width: "100%", borderCollapse: "collapse", minWidth: 500 }}>
        <thead>
          <tr>
            <th style={th}>#</th>
            <th style={th}>Respondent</th>
            {questions.slice(0, 5).map(q => <th key={q.id} style={{ ...th, maxWidth: 140 }}>{q.label?.en || q.label || q.labelEn || "Q"}</th>)}
            <th style={th}>Date</th>
          </tr>
        </thead>
        <tbody>
          {responses.slice(0, 20).map((rs, i) => (
            <tr key={rs.id || i} style={{ background: i % 2 === 0 ? "#fff" : "#FAFBFC" }}>
              <td style={{ ...cell, color: "#94A3B8", fontSize: 11 }}>{i + 1}</td>
              <td style={{ ...cell, fontSize: 12 }}>{rs.respondentName || rs.voterName || "Anonymous"}</td>
              {questions.slice(0, 5).map(q => {
                const ans = (rs.responses || rs.answers || []).find(a => a.questionId === q.id);
                return <td key={q.id} style={{ ...cell, fontSize: 12, maxWidth: 140, overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>{ans?.value ?? "—"}</td>;
              })}
              <td style={{ ...cell, fontSize: 11, color: "#94A3B8" }}>{rs.submittedAt ? new Date(rs.submittedAt).toLocaleDateString("en-IN", { day: "numeric", month: "short" }) : "—"}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

// ── Voter modal wrapper (fetches voter by ID then shows VoterDetailModal) ─────

function VoterModalWrapper({ voterId, cachedVoters, onClose, onUpdated }) {
  const [voter, setVoter] = useState(() => cachedVoters?.find(v => v.id === voterId) || null);
  const [loading, setLoading] = useState(!voter);

  useEffect(() => {
    if (!voter && voterId) {
      setLoading(true);
      votersApi.get(voterId)
        .then(r => { if (r?.success) setVoter(r.data); })
        .finally(() => setLoading(false));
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

// ── Ground Survey Form Modal ───────────────────────────────────────────────────

function GroundSurveyFormModal({ data, onClose, onSave, saving }) {
  const [form, setForm] = useState({
    assemblyName: '', assemblyNumber: '', district: '', block: '',
    gramPanchayat: '', villageName: '', boothNumber: '', totalVoters: 0,
    panchayatLeadership: [], casteDemographics: [], villageProblems: [],
    govtSuccesses: [], govtFailures: [], mlaSuccesses: [], mlaFailures: [],
    prominentCandidates: [], keyPoliticalWorkers: [], historicalPollingAgents: [],
    dissatisfiedCadre: [], socialMediaGroups: [], influencers: [],
    communityLeaders: [], religiousGroups: [], sportsGroups: [],
    strategicAssessment: '',
    ...(data || {}),
  });

  const set  = (k, v) => setForm(f => ({ ...f, [k]: v }));
  const add  = (k, item) => setForm(f => ({ ...f, [k]: [...(f[k] || []), item] }));
  const rem  = (k, idx)  => setForm(f => ({ ...f, [k]: (f[k] || []).filter((_, i) => i !== idx) }));
  const upd  = (k, idx, patch) => setForm(f => ({ ...f, [k]: (f[k] || []).map((x, i) => i === idx ? { ...x, ...patch } : x) }));
  const updStr = (k, idx, val) => setForm(f => ({ ...f, [k]: (f[k] || []).map((x, i) => i === idx ? val : x) }));

  const inp  = { width: "100%", padding: "7px 10px", borderRadius: 6, border: "1px solid #E2E8F0", fontSize: 12, outline: "none", boxSizing: "border-box", background: "#FAFBFF" };
  const lbl  = { fontSize: 11, fontWeight: 600, color: "#475569", marginBottom: 3, display: "block" };
  const row  = { display: "flex", gap: 10, marginBottom: 10, flexWrap: "wrap" };
  const col  = (w) => ({ flex: `0 0 ${w}`, minWidth: 0 });
  const flex1 = { flex: 1, minWidth: 0 };

  const SH = ({ num, title }) => (
    <div style={{ fontWeight: 700, fontSize: 13, color: "#0A2342", background: "#F3F4F6", border: "1px solid #E2E8F0", padding: "6px 12px", marginBottom: 8, marginTop: 16, display: "flex", alignItems: "center", gap: 8 }}>
      {num && <span style={{ background: "#0A2342", color: "#fff", fontSize: 10, fontWeight: 700, padding: "1px 7px", borderRadius: 999 }}>§{num}</span>}
      {title}
    </div>
  );

  const AddBtn = ({ onClick, label }) => (
    <button onClick={onClick} style={{ fontSize: 11, color: "#2563EB", background: "#EFF6FF", border: "1px solid #DBEAFE", borderRadius: 6, padding: "4px 12px", cursor: "pointer", marginBottom: 6 }}>+ {label}</button>
  );

  const CardRow = ({ children, onRemove }) => (
    <div style={{ background: "#F8FAFC", borderRadius: 7, padding: "8px 10px", marginBottom: 7, border: "1px solid #E8EDF2", position: "relative" }}>
      {children}
      <button onClick={onRemove} style={{ position: "absolute", top: 6, right: 6, background: "none", border: "none", cursor: "pointer", color: "#EF4444", fontSize: 16, lineHeight: 1 }}>×</button>
    </div>
  );

  const F = ({ label, k, placeholder, type }) => (
    <div style={flex1}>
      {label && <label style={lbl}>{label}</label>}
      <input style={inp} type={type || "text"} placeholder={placeholder || ""} value={form[k] ?? ''} onChange={e => set(k, type === "number" ? Number(e.target.value) : e.target.value)} />
    </div>
  );
  const BulletSection = ({ k, placeholder }) => (
    <>
      {(form[k] || []).map((p, i) => (
        <div key={i} style={{ display: "flex", gap: 8, marginBottom: 6, alignItems: "center" }}>
          <input style={{ ...inp, flex: 1 }} placeholder={placeholder} value={typeof p === "string" ? p : (p.item || p.text || p.problem || "")} onChange={e => updStr(k, i, e.target.value)} />
          <button onClick={() => rem(k, i)} style={{ color: "#EF4444", background: "none", border: "none", cursor: "pointer", fontSize: 17, lineHeight: 1 }}>×</button>
        </div>
      ))}
      <AddBtn onClick={() => add(k, "")} label="Add" />
    </>
  );

  return (
    <div style={{ position: "fixed", inset: 0, background: "rgba(0,0,0,0.5)", zIndex: 1000, display: "flex", alignItems: "center", justifyContent: "center", padding: 16 }}>
      <div style={{ background: "#fff", borderRadius: 16, width: "100%", maxWidth: 820, maxHeight: "92vh", overflow: "hidden", display: "flex", flexDirection: "column", boxShadow: "0 20px 60px rgba(0,0,0,0.25)" }}>

        {/* Header */}
        <div style={{ padding: "14px 20px", display: "flex", alignItems: "center", justifyContent: "space-between", background: "#0A2342", flexShrink: 0 }}>
          <div>
            <div style={{ fontWeight: 700, fontSize: 15, color: "#fff" }}>{form.id ? "Edit Ground Survey" : "New Ground Survey"}</div>
            {(form.boothNumber || form.villageName) && <div style={{ fontSize: 11, color: "#94A3B8", marginTop: 1 }}>Booth #{form.boothNumber} · {form.villageName}</div>}
          </div>
          <button onClick={onClose} style={{ background: "none", border: "none", cursor: "pointer", color: "#94A3B8", padding: 4 }}><X size={20} /></button>
        </div>

        {/* Body */}
        <div style={{ flex: 1, overflowY: "auto", padding: "14px 20px" }}>

          {/* §1 Basic Information */}
          <SH num="1" title="Basic Information" />
          <div style={row}>
            <F label="Assembly Name"   k="assemblyName"   />
            <F label="Assembly Number" k="assemblyNumber" />
          </div>
          <div style={row}>
            <F label="District"      k="district"      />
            <F label="Block"         k="block"         />
          </div>
          <div style={row}>
            <F label="Gram Panchayat" k="gramPanchayat" />
            <F label="Village / Ward" k="villageName"   />
          </div>
          <div style={row}>
            <F label="Booth Number"  k="boothNumber"  />
            <F label="Total Voters"  k="totalVoters"  type="number" />
          </div>

          {/* §2 Panchayat Leadership */}
          <SH num="2" title="Panchayat Leadership & Local Representatives" />
          {(form.panchayatLeadership || []).map((p, i) => (
            <CardRow key={i} onRemove={() => rem("panchayatLeadership", i)}>
              <div style={row}>
                <div style={flex1}><label style={lbl}>Position</label><input style={inp} value={p.position||""} onChange={e => upd("panchayatLeadership",i,{position:e.target.value})} placeholder="e.g. Sarpanch" /></div>
                <div style={flex1}><label style={lbl}>Name</label><input style={inp} value={p.name||""} onChange={e => upd("panchayatLeadership",i,{name:e.target.value})} /></div>
              </div>
              <div style={row}>
                <div style={flex1}><label style={lbl}>Mobile</label><input style={inp} value={p.mobile||""} onChange={e => upd("panchayatLeadership",i,{mobile:e.target.value})} /></div>
                <div style={flex1}><label style={lbl}>Political Inclination</label><input style={inp} value={p.politicalInclination||""} onChange={e => upd("panchayatLeadership",i,{politicalInclination:e.target.value})} placeholder="Party / Leans toward…" /></div>
                <div style={col("120px")}><label style={lbl}>Influence</label><input style={inp} value={p.influence||""} onChange={e => upd("panchayatLeadership",i,{influence:e.target.value})} placeholder="High/Med/Low" /></div>
              </div>
            </CardRow>
          ))}
          <AddBtn onClick={() => add("panchayatLeadership",{position:"",name:"",mobile:"",politicalInclination:"",influence:""})} label="Add Leader" />

          {/* §3 Caste Demographics */}
          <SH num="3" title="Caste-Wise Voter & Party Inclination" />
          <div style={{ overflowX: "auto", marginBottom: 6 }}>
            {(form.casteDemographics || []).length > 0 && (
              <table style={{ width: "100%", borderCollapse: "collapse", fontSize: 11, marginBottom: 6 }}>
                <thead><tr style={{ background: "#F3F4F6" }}>
                  {["Caste/Community","Voters","SAD","INC","AAP","BJP","BSP","OTH",""].map(h => (
                    <th key={h} style={{ padding: "5px 8px", border: "1px solid #E2E8F0", fontWeight: 700, textAlign: h==="Caste/Community"?"left":"center" }}>{h}</th>
                  ))}
                </tr></thead>
                <tbody>
                  {(form.casteDemographics || []).map((c, i) => (
                    <tr key={i}>
                      {["caste","voters","sad","inc","aap","bjp","bsp","oth"].map(f => (
                        <td key={f} style={{ padding: "4px 6px", border: "1px solid #E2E8F0" }}>
                          <input style={{ ...inp, padding: "3px 6px", textAlign: f==="caste"?"left":"center", width: "100%", minWidth: f==="caste"?100:36 }}
                            value={c[f]??""} onChange={e => upd("casteDemographics",i,{[f]: f==="caste"?e.target.value:Number(e.target.value)||0})}
                            type={f==="caste"?"text":"number"} placeholder={f==="caste"?"Caste":f.toUpperCase()} />
                        </td>
                      ))}
                      <td style={{ padding: "4px 6px", border: "1px solid #E2E8F0", textAlign: "center" }}>
                        <button onClick={() => rem("casteDemographics",i)} style={{ color:"#EF4444",background:"none",border:"none",cursor:"pointer",fontSize:16 }}>×</button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            )}
          </div>
          <AddBtn onClick={() => add("casteDemographics",{caste:"",voters:0,sad:0,inc:0,aap:0,bjp:0,bsp:0,oth:0})} label="Add Caste Row" />

          {/* §3(1) Village Problems */}
          <SH num="3(1)" title="Major Village Problems / Key Election Issues" />
          <BulletSection k="villageProblems" placeholder="Describe problem or issue…" />

          {/* §3(A-B) Govt Successes & Failures */}
          <SH num="3(A-B)" title="State Govt — Successes & Failures" />
          <div style={{ display: "flex", gap: 12, marginBottom: 4 }}>
            <div style={{ flex: 1 }}>
              <div style={{ fontSize: 11, fontWeight: 700, color: "#15803D", marginBottom: 6 }}>3(A) Successes</div>
              <BulletSection k="govtSuccesses" placeholder="Achievement…" />
            </div>
            <div style={{ flex: 1 }}>
              <div style={{ fontSize: 11, fontWeight: 700, color: "#DC2626", marginBottom: 6 }}>3(B) Failures</div>
              <BulletSection k="govtFailures" placeholder="Failure / issue…" />
            </div>
          </div>

          {/* §3(C-D) MLA Successes & Failures */}
          <SH num="3(C-D)" title="MLA — Successes & Failures" />
          <div style={{ display: "flex", gap: 12, marginBottom: 4 }}>
            <div style={{ flex: 1 }}>
              <div style={{ fontSize: 11, fontWeight: 700, color: "#15803D", marginBottom: 6 }}>3(C) Successes</div>
              <BulletSection k="mlaSuccesses" placeholder="Achievement…" />
            </div>
            <div style={{ flex: 1 }}>
              <div style={{ fontSize: 11, fontWeight: 700, color: "#DC2626", marginBottom: 6 }}>3(D) Failures</div>
              <BulletSection k="mlaFailures" placeholder="Failure / issue…" />
            </div>
          </div>

          {/* §4 Prominent Candidates */}
          <SH num="4" title="Prominent Candidates" />
          {(form.prominentCandidates || []).map((c, i) => (
            <CardRow key={i} onRemove={() => rem("prominentCandidates",i)}>
              <div style={row}>
                <div style={flex1}><label style={lbl}>Candidate Name</label><input style={inp} value={c.name||""} onChange={e => upd("prominentCandidates",i,{name:e.target.value})} /></div>
                <div style={flex1}><label style={lbl}>Party</label><input style={inp} value={c.party||""} onChange={e => upd("prominentCandidates",i,{party:e.target.value})} /></div>
                <div style={col("120px")}><label style={lbl}>Influence %</label><input style={inp} value={c.influence||""} onChange={e => upd("prominentCandidates",i,{influence:e.target.value})} placeholder="e.g. 35%" /></div>
              </div>
            </CardRow>
          ))}
          <AddBtn onClick={() => add("prominentCandidates",{name:"",party:"",influence:""})} label="Add Candidate" />

          {/* §5 Key Political Workers */}
          <SH num="5" title="Key Political Workers" />
          {(form.keyPoliticalWorkers || []).map((w, i) => (
            <CardRow key={i} onRemove={() => rem("keyPoliticalWorkers",i)}>
              <div style={row}>
                <div style={flex1}><label style={lbl}>Name</label><input style={inp} value={w.name||""} onChange={e => upd("keyPoliticalWorkers",i,{name:e.target.value})} /></div>
                <div style={flex1}><label style={lbl}>Mobile</label><input style={inp} value={w.mobile||""} onChange={e => upd("keyPoliticalWorkers",i,{mobile:e.target.value})} /></div>
              </div>
              <div style={row}>
                <div style={flex1}><label style={lbl}>Party</label><input style={inp} value={w.party||""} onChange={e => upd("keyPoliticalWorkers",i,{party:e.target.value})} /></div>
                <div style={flex1}><label style={lbl}>Area of Influence</label><input style={inp} value={w.areaOfInfluence||""} onChange={e => upd("keyPoliticalWorkers",i,{areaOfInfluence:e.target.value})} placeholder="e.g. Ward 3, Youth" /></div>
              </div>
            </CardRow>
          ))}
          <AddBtn onClick={() => add("keyPoliticalWorkers",{name:"",mobile:"",party:"",areaOfInfluence:""})} label="Add Worker" />

          {/* §6 Historical Polling Agents */}
          <SH num="6" title="Historical Polling Agents" />
          {(form.historicalPollingAgents || []).map((a, i) => (
            <CardRow key={i} onRemove={() => rem("historicalPollingAgents",i)}>
              <div style={row}>
                <div style={flex1}><label style={lbl}>Name</label><input style={inp} value={a.name||""} onChange={e => upd("historicalPollingAgents",i,{name:e.target.value})} /></div>
                <div style={flex1}><label style={lbl}>Mobile</label><input style={inp} value={a.mobile||""} onChange={e => upd("historicalPollingAgents",i,{mobile:e.target.value})} /></div>
              </div>
              <div style={row}>
                <div style={flex1}><label style={lbl}>Party</label><input style={inp} value={a.party||""} onChange={e => upd("historicalPollingAgents",i,{party:e.target.value})} /></div>
                <div style={flex1}><label style={lbl}>Assigned Booth / Year</label><input style={inp} value={a.assignedBooth||""} onChange={e => upd("historicalPollingAgents",i,{assignedBooth:e.target.value})} /></div>
              </div>
            </CardRow>
          ))}
          <AddBtn onClick={() => add("historicalPollingAgents",{name:"",mobile:"",party:"",assignedBooth:""})} label="Add Agent" />

          {/* §7 Dissatisfied Cadre */}
          <SH num="7" title="Dissatisfied Cadre" />
          {(form.dissatisfiedCadre || []).map((d, i) => (
            <CardRow key={i} onRemove={() => rem("dissatisfiedCadre",i)}>
              <div style={row}>
                <div style={flex1}><label style={lbl}>Name</label><input style={inp} value={d.name||""} onChange={e => upd("dissatisfiedCadre",i,{name:e.target.value})} /></div>
                <div style={flex1}><label style={lbl}>Mobile</label><input style={inp} value={d.mobile||""} onChange={e => upd("dissatisfiedCadre",i,{mobile:e.target.value})} /></div>
              </div>
              <div style={row}>
                <div style={flex1}><label style={lbl}>Party</label><input style={inp} value={d.party||""} onChange={e => upd("dissatisfiedCadre",i,{party:e.target.value})} /></div>
                <div style={{ flex: 2, minWidth: 0 }}><label style={lbl}>Reason for Dissatisfaction</label><input style={inp} value={d.reason||""} onChange={e => upd("dissatisfiedCadre",i,{reason:e.target.value})} /></div>
              </div>
            </CardRow>
          ))}
          <AddBtn onClick={() => add("dissatisfiedCadre",{name:"",mobile:"",party:"",reason:""})} label="Add Cadre" />

          {/* §8 Social Media Groups */}
          <SH num="8" title="Social Media Groups" />
          {(form.socialMediaGroups || []).map((g, i) => (
            <CardRow key={i} onRemove={() => rem("socialMediaGroups",i)}>
              <div style={row}>
                <div style={flex1}><label style={lbl}>Group Name</label><input style={inp} value={g.name||""} onChange={e => upd("socialMediaGroups",i,{name:e.target.value})} /></div>
                <div style={col("120px")}><label style={lbl}>Platform</label><input style={inp} value={g.platform||""} onChange={e => upd("socialMediaGroups",i,{platform:e.target.value})} placeholder="WhatsApp/FB…" /></div>
                <div style={col("80px")}><label style={lbl}>Members</label><input style={inp} type="number" value={g.members||""} onChange={e => upd("socialMediaGroups",i,{members:Number(e.target.value)||0})} /></div>
              </div>
              <div style={row}>
                <div style={flex1}><label style={lbl}>Admin Name</label><input style={inp} value={g.admin||""} onChange={e => upd("socialMediaGroups",i,{admin:e.target.value})} /></div>
                <div style={flex1}><label style={lbl}>Admin Mobile</label><input style={inp} value={g.mobile||""} onChange={e => upd("socialMediaGroups",i,{mobile:e.target.value})} /></div>
              </div>
            </CardRow>
          ))}
          <AddBtn onClick={() => add("socialMediaGroups",{name:"",platform:"",members:0,admin:"",mobile:""})} label="Add Group" />

          {/* §9 Influencers */}
          <SH num="9" title="Influencers / Key Personalities" />
          {(form.influencers || []).map((inf, i) => (
            <CardRow key={i} onRemove={() => rem("influencers",i)}>
              <div style={row}>
                <div style={flex1}><label style={lbl}>Category</label><input style={inp} value={inf.category||""} onChange={e => upd("influencers",i,{category:e.target.value})} placeholder="Religious / Social / Youth…" /></div>
                <div style={flex1}><label style={lbl}>Name</label><input style={inp} value={inf.name||""} onChange={e => upd("influencers",i,{name:e.target.value})} /></div>
              </div>
              <div style={row}>
                <div style={flex1}><label style={lbl}>Mobile</label><input style={inp} value={inf.mobile||""} onChange={e => upd("influencers",i,{mobile:e.target.value})} /></div>
                <div style={{ flex: 2, minWidth: 0 }}><label style={lbl}>Nature of Influence</label><input style={inp} value={inf.natureOfInfluence||""} onChange={e => upd("influencers",i,{natureOfInfluence:e.target.value})} placeholder="e.g. Respected religious leader in village" /></div>
              </div>
            </CardRow>
          ))}
          <AddBtn onClick={() => add("influencers",{category:"",name:"",mobile:"",natureOfInfluence:""})} label="Add Influencer" />

          {/* §10 Community Leaders */}
          <SH num="10" title="Community Leaders" />
          {(form.communityLeaders || []).map((c, i) => (
            <CardRow key={i} onRemove={() => rem("communityLeaders",i)}>
              <div style={row}>
                <div style={flex1}><label style={lbl}>Name</label><input style={inp} value={c.name||""} onChange={e => upd("communityLeaders",i,{name:e.target.value})} /></div>
                <div style={flex1}><label style={lbl}>Community</label><input style={inp} value={c.community||""} onChange={e => upd("communityLeaders",i,{community:e.target.value})} /></div>
                <div style={flex1}><label style={lbl}>Mobile</label><input style={inp} value={c.mobile||""} onChange={e => upd("communityLeaders",i,{mobile:e.target.value})} /></div>
              </div>
            </CardRow>
          ))}
          <AddBtn onClick={() => add("communityLeaders",{name:"",community:"",mobile:""})} label="Add Leader" />

          {/* §11 Religious Groups */}
          <SH num="11" title="Religious Groups" />
          {(form.religiousGroups || []).map((r, i) => (
            <CardRow key={i} onRemove={() => rem("religiousGroups",i)}>
              <div style={row}>
                <div style={flex1}><label style={lbl}>Name</label><input style={inp} value={r.name||""} onChange={e => upd("religiousGroups",i,{name:e.target.value})} /></div>
                <div style={flex1}><label style={lbl}>Community</label><input style={inp} value={r.community||""} onChange={e => upd("religiousGroups",i,{community:e.target.value})} /></div>
                <div style={flex1}><label style={lbl}>Position / Role</label><input style={inp} value={r.position||""} onChange={e => upd("religiousGroups",i,{position:e.target.value})} /></div>
              </div>
            </CardRow>
          ))}
          <AddBtn onClick={() => add("religiousGroups",{name:"",community:"",position:""})} label="Add Religious Group" />

          {/* §12 Sports Groups */}
          <SH num="12" title="Sports Groups" />
          {(form.sportsGroups || []).map((s, i) => (
            <CardRow key={i} onRemove={() => rem("sportsGroups",i)}>
              <div style={row}>
                <div style={flex1}><label style={lbl}>Club / Group Name</label><input style={inp} value={s.name||""} onChange={e => upd("sportsGroups",i,{name:e.target.value})} /></div>
                <div style={flex1}><label style={lbl}>Sport / Type</label><input style={inp} value={s.sport||s.alignment||""} onChange={e => upd("sportsGroups",i,{sport:e.target.value})} /></div>
              </div>
            </CardRow>
          ))}
          <AddBtn onClick={() => add("sportsGroups",{name:"",sport:""})} label="Add Sports Group" />

          {/* Strategic Assessment */}
          <SH num="" title="Strategic Assessment & Ground Intelligence" />
          <textarea
            style={{ ...inp, width: "100%", minHeight: 110, resize: "vertical", lineHeight: 1.6, fontSize: 13 }}
            placeholder="Overall analysis, voter sentiment, swing assessment, special notes…"
            value={form.strategicAssessment || ''}
            onChange={e => set('strategicAssessment', e.target.value)}
          />

        </div>

        {/* Footer */}
        <div style={{ padding: "12px 20px", borderTop: "1px solid #F1F5F9", display: "flex", justifyContent: "flex-end", gap: 10, flexShrink: 0 }}>
          <button onClick={onClose} style={{ padding: "8px 18px", borderRadius: 8, border: "1px solid #E2E8F0", background: "#fff", color: "#64748B", fontSize: 13, fontWeight: 600, cursor: "pointer" }}>Cancel</button>
          <button
            onClick={() => onSave(form)}
            disabled={saving}
            style={{ padding: "8px 18px", borderRadius: 8, border: "none", background: saving ? "#93C5FD" : "#2563EB", color: "#fff", fontSize: 13, fontWeight: 600, cursor: saving ? "not-allowed" : "pointer" }}
          >
            {saving ? "Saving…" : (form.id ? "Save Changes" : "Create Survey")}
          </button>
        </div>
      </div>
    </div>
  );
}
