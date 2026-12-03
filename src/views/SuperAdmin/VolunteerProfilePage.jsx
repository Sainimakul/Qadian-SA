"use client";

import React, { useState, useEffect, useMemo } from "react";
import Link from "next/link";
import { useRouter, useParams } from "next/navigation";
import { useLayout } from "@/context/LayoutContext";
import { volunteersApi } from "@/lib/api";
import {
  ChevronLeft,
  Search,
  Bell,
  User,
  Phone,
  Mail,
  Edit,
  ClipboardList,
  CheckCircle,
  Briefcase,
  Users,
  AlertCircle,
  Calendar,
  X,
  Plus,
  MoreHorizontal,
  ExternalLink,
  MapPin,
  Check,
  FileText,
  Shield,
  Clock,
  Menu,
} from "lucide-react";

// WhatsApp Custom SVG Icon
function WhatsAppIcon({ size = 15 }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="#25D366">
      <path d="M12.04 2C6.58 2 2.13 6.45 2.13 11.91C2.13 13.66 2.59 15.36 3.45 16.86L2.05 22L7.3 20.62C8.75 21.41 10.38 21.83 12.04 21.83C17.5 21.83 21.95 17.38 21.95 11.92C21.95 9.27 20.92 6.78 19.05 4.91C17.18 3.04 14.69 2 12.04 2ZM12.05 3.67C14.25 3.67 16.31 4.53 17.87 6.09C19.42 7.65 20.28 9.72 20.28 11.92C20.28 16.46 16.58 20.16 12.05 20.16C10.59 20.16 9.16 19.78 7.9 19.03L7.6 18.85L4.49 19.67L5.32 16.63L5.12 16.31C4.3 15.01 3.86 13.48 3.86 11.91C3.86 7.37 7.55 3.67 12.05 3.67ZM8.97 7.38C8.76 7.38 8.42 7.46 8.13 7.77C7.84 8.08 7.02 8.85 7.02 10.42C7.02 11.99 8.16 13.51 8.32 13.72C8.48 13.93 10.53 17.19 13.74 18.47C16.41 19.54 16.95 19.32 17.53 19.27C18.11 19.22 19.4 18.5 19.67 17.74C19.94 16.98 19.94 16.32 19.86 16.19C19.78 16.06 19.57 15.98 19.25 15.82C18.93 15.66 17.37 14.89 17.08 14.78C16.79 14.67 16.58 14.62 16.37 14.93C16.16 15.24 15.55 15.98 15.36 16.19C15.17 16.4 14.98 16.42 14.66 16.26C14.34 16.1 13.33 15.77 12.13 14.7C11.19 13.86 10.56 12.82 10.37 12.51C10.18 12.2 10.35 12.03 10.51 11.87C10.65 11.73 10.82 11.51 10.98 11.33C11.14 11.14 11.19 11.01 11.3 10.8C11.41 10.59 11.36 10.41 11.28 10.25C11.2 10.09 10.58 8.56 10.32 7.94C10.07 7.33 9.81 7.42 9.62 7.41C9.44 7.4 9.23 7.38 8.97 7.38Z" />
    </svg>
  );
}

// ── Safe empty profile (shown until the API responds) ───────────────────────
const DEFAULT_PROFILE = {
  id: "",
  name: "",
  role: "",
  status: "",
  phone: "",
  whatsapp: "",
  email: "",
  team: "",
  booths: "",
  totalBoothsAssigned: 0,
  totalTasksAssigned: 0,
  zone: "",
  joined: "",
  avatar: null,
  tasksCompleted: 0,
  tasksPending: 0,
  tasksOverdue: 0,
  taskCompletionRate: "0%",
  fieldVisits: 0,
  lastVisit: "—",
  voterInteractions: 0,
  supportiveVoters: "—",
  issuesReported: 0,
  issuesResolved: 0,
  issuesOpen: 0,
  attendanceDays: "0/0",
  attendanceRate: "0% Present",
};

// Map the API profile payload → the shape this page renders
function mapProfile(p) {
  const k = p.kpis || {};
  return {
    id: p.userCode || p.id || "",
    name: p.name || "",
    role: p.role || "",
    status: p.status || "",
    phone: p.phone || "",
    whatsapp: p.phone || "",
    email: p.email || "",
    team: p.team || "—",
    booths: p.booths || "",
    totalBoothsAssigned: p.totalBoothsAssigned || 0,
    totalTasksAssigned: k.tasksAssigned || 0,
    zone: null,
    joined: p.joined || "—",
    avatar: p.avatar || null,
    tasksCompleted: k.tasksCompleted || 0,
    tasksPending: k.tasksPending || 0,
    tasksOverdue: k.tasksOverdue || 0,
    taskCompletionRate: `${k.taskCompletionRate ?? 0}%`,
    fieldVisits: k.fieldVisits || 0,
    lastVisit: k.lastVisit || "—",
    voterInteractions: k.voterInteractions || 0,
    supportiveVoters: `${k.voterInteractions || 0} interactions logged`,
    issuesReported: k.issuesReported || 0,
    issuesResolved: k.issuesResolved || 0,
    issuesOpen: k.issuesOpen || 0,
    attendanceDays: k.attendanceDays || "0/0",
    attendanceRate: `${k.attendanceRate ?? 0}% Present`,
  };
}

function VolunteerTrendChart({ trend }) {
  const labels = trend?.labels || [];
  const series = trend?.series || {};
  const defs = [
    { key: "tasksCompleted",   color: "#2563EB", label: "Tasks Completed" },
    { key: "fieldVisits",      color: "#10B981", label: "Field Visits" },
    { key: "issuesReported",   color: "#F59E0B", label: "Issues Reported" },
    { key: "meetingsAttended", color: "#8B5CF6", label: "Meetings" },
  ];
  const n = labels.length;
  const left = 36, right = 510, top = 18, bottom = 155;
  const allVals = defs.flatMap((d) => series[d.key] || []);
  const max = Math.max(1, ...allVals);
  const xAt = (i) => (n <= 1 ? left : left + (i / (n - 1)) * (right - left));
  const yAt = (val) => bottom - (val / max) * (bottom - top);

  if (!n) {
    return (
      <div style={{ width: "100%", height: "180px", display: "flex", alignItems: "center", justifyContent: "center", color: "#98A2B3", fontSize: 13 }}>
        No activity data for this period
      </div>
    );
  }

  const fmt = (iso) => new Date(iso).toLocaleDateString("en-GB", { day: "numeric", month: "short" });
  const tickIdx = [0, Math.floor(n / 4), Math.floor(n / 2), Math.floor((3 * n) / 4), n - 1].filter((v, i, a) => a.indexOf(v) === i);

  return (
    <div style={{ width: "100%", height: "180px" }}>
      <svg viewBox="0 0 540 170" style={{ width: "100%", height: "100%", overflow: "visible" }}>
        {[0, 0.25, 0.5, 0.75, 1].map((f, i) => (
          <line key={i} x1={left} y1={top + f * (bottom - top)} x2={right} y2={top + f * (bottom - top)} stroke={i === 4 ? "#E4E7EC" : "#F2F4F7"} strokeWidth="1" />
        ))}
        {[1, 0.75, 0.5, 0.25, 0].map((f, i) => (
          <text key={i} x="2" y={top + (1 - f) * (bottom - top) + 4} fontSize="10" fill="#98A2B3">{Math.round(max * f)}</text>
        ))}
        {tickIdx.map((i) => (
          <text key={i} x={xAt(i) - 14} y="168" fontSize="10" fill="#98A2B3">{fmt(labels[i])}</text>
        ))}
        {defs.map((d) => {
          const vals = series[d.key] || [];
          if (!vals.length) return null;
          const pts = vals.map((val, i) => `${xAt(i)},${yAt(val)}`).join(" ");
          return (
            <g key={d.key}>
              <polyline points={pts} fill="none" stroke={d.color} strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" />
              {vals.map((val, i) => (n <= 31 ? <circle key={i} cx={xAt(i)} cy={yAt(val)} r="2.5" fill={d.color} /> : null))}
            </g>
          );
        })}
      </svg>
    </div>
  );
}

export default function VolunteerProfilePage() {
  const router = useRouter();
  const params = useParams();
  const { toggleSidebar, isMobile } = useLayout();

  const volunteerId = params?.id;

  const [activeTab, setActiveTab] = useState("Overview");
  const [profile, setProfile] = useState(DEFAULT_PROFILE);
  const [notes, setNotes] = useState([]);
  const [assignedBooths, setAssignedBooths] = useState([]);
  const [recentActivities, setRecentActivities] = useState([]);
  const [currentTasks, setCurrentTasks] = useState([]);
  const [interactions, setInteractions] = useState([]);
  const [issues, setIssues] = useState([]);
  const [surveyWork, setSurveyWork] = useState([]);
  const [attendance, setAttendance] = useState({ summary: { scheduled: 0, attended: 0, missed: 0, rate: 0 }, shifts: [] });
  const [trend, setTrend] = useState(null);
  const [loading, setLoading] = useState(true);
  const [editModalOpen, setEditModalOpen] = useState(false);
  const [addNoteModalOpen, setAddNoteModalOpen] = useState(false);
  const [selectedTaskModal, setSelectedTaskModal] = useState(null);
  const [viewMapModalOpen, setViewMapModalOpen] = useState(false);

  // Form states
  const [editForm, setEditForm] = useState({ ...DEFAULT_PROFILE });
  const [newNoteText, setNewNoteText] = useState("");

  useEffect(() => {
    if (!volunteerId) return;
    let alive = true;
    (async () => {
      setLoading(true);
      try {
        const [p, b, tks, act, nts, inter, iss, surv, att, tr] = await Promise.all([
          volunteersApi.profile(volunteerId),
          volunteersApi.booths(volunteerId),
          volunteersApi.tasks(volunteerId),
          volunteersApi.activity(volunteerId),
          volunteersApi.notes(volunteerId),
          volunteersApi.interactions(volunteerId),
          volunteersApi.issues(volunteerId),
          volunteersApi.surveys(volunteerId),
          volunteersApi.attendance(volunteerId),
          volunteersApi.perfTrend({ days: 90, userId: volunteerId }),
        ]);
        if (!alive) return;
        const mapped = mapProfile(p?.data || {});
        setProfile(mapped);
        setEditForm(mapped);
        setAssignedBooths((b?.data?.booths || []).map((x) => ({
          ...x,
          electors: x.electors || "—",
          status: x.lastVisit ? "Active" : "Needs Attention",
        })));
        setCurrentTasks(tks?.data?.tasks || []);
        setRecentActivities((act?.data?.activities || []).map((a) => ({
          ...a,
          date: a.date ? new Date(a.date).toLocaleString("en-GB", { day: "numeric", month: "short", hour: "2-digit", minute: "2-digit" }) : "",
        })));
        setNotes((nts?.data?.notes || []).map((n) => ({ ...n, avatar: n.avatar || null })));
        setInteractions(inter?.data?.interactions || []);
        setIssues(iss?.data?.issues || []);
        setSurveyWork(surv?.data?.surveys || []);
        setAttendance(att?.data || { summary: { scheduled: 0, attended: 0, missed: 0, rate: 0 }, shifts: [] });
        setTrend(tr?.data || null);
      } catch (e) {
        // keep defaults on failure
      } finally {
        if (alive) setLoading(false);
      }
    })();
    return () => { alive = false; };
  }, [volunteerId]);

  // ── Computed: Task Status donut ──
  const taskTotal = profile.totalTasksAssigned || (profile.tasksCompleted + profile.tasksPending);
  const taskCompletedPct = taskTotal ? Math.round((profile.tasksCompleted / taskTotal) * 100) : 0;
  const taskOverduePct   = taskTotal ? Math.round((profile.tasksOverdue   / taskTotal) * 100) : 0;
  const taskInProgressN  = Math.max(0, profile.tasksPending - profile.tasksOverdue);
  const taskInProgressPct = Math.max(0, 100 - taskCompletedPct - taskOverduePct);

  // ── Computed: Voter Interaction Summary donut ──
  const interactionGroups = useMemo(() => {
    if (!interactions.length) return [];
    const colorMap = { supportive: "#10B981", positive: "#10B981", neutral: "#2563EB", undecided: "#F59E0B", opposed: "#EF4444", negative: "#EF4444" };
    const fallback = ["#10B981", "#2563EB", "#F59E0B", "#EF4444"];
    const counts = {};
    interactions.forEach((i) => { const k = (i.outcome || "unknown").toLowerCase(); counts[k] = (counts[k] || 0) + 1; });
    const total = interactions.length;
    let offset = 0;
    return Object.entries(counts).sort((a, b) => b[1] - a[1]).slice(0, 4).map(([label, count], idx) => {
      const pct = Math.round((count / total) * 100);
      const seg = { label, count, pct, color: colorMap[label] || fallback[idx], offset };
      offset += pct;
      return seg;
    });
  }, [interactions]);

  const tabs = [
    "Overview",
    "Assigned Booths",
    "Tasks",
    "Field Activity",
    "Voter Interactions",
    "Issues Reported",
    "Survey Work",
    "Attendance",
    "Notes & Remarks",
  ];

  const handleSaveProfile = (e) => {
    e.preventDefault();
    setProfile({ ...editForm });
    setEditModalOpen(false);
  };

  const handleAddNote = (e) => {
    e.preventDefault();
    if (!newNoteText.trim()) return;
    const newNote = {
      id: Date.now(),
      date: new Date().toLocaleDateString("en-GB", { day: "numeric", month: "short", year: "numeric" }),
      text: newNoteText.trim(),
      avatar: "https://images.unsplash.com/photo-1472099645785-5658abf4ff4e?w=80&auto=format&fit=crop&q=80",
    };
    setNotes([newNote, ...notes]);
    setNewNoteText("");
    setAddNoteModalOpen(false);
  };

  return (
    <div style={{ backgroundColor: "#F7F9FC", minHeight: "100vh", padding: isMobile ? "14px 12px 36px" : "18px 28px 40px" }}>
      {/* ── TOP HEADER WITH BREADCRUMB & SEARCH/PROFILE ── */}
      <div
        style={{
          display: "flex",
          flexDirection: isMobile ? "column" : "row",
          alignItems: isMobile ? "flex-start" : "center",
          justifyContent: "space-between",
          gap: "12px",
          marginBottom: "16px",
        }}
      >
        {/* Breadcrumb */}
        <div style={{ display: "flex", alignItems: "center", gap: "8px" }}>
          {isMobile && (
            <button
              onClick={toggleSidebar}
              style={{
                border: "1px solid #D0D5DD",
                background: "#FFFFFF",
                borderRadius: "8px",
                padding: "6px",
                cursor: "pointer",
                marginRight: "4px",
              }}
            >
              <Menu style={{ width: "16px", height: "16px" }} />
            </button>
          )}
          <Link
            href="/SuperAdmin/teams-volunteers"
            style={{
              display: "flex",
              alignItems: "center",
              gap: "4px",
              textDecoration: "none",
              color: "#344054",
              fontSize: "14px",
              fontWeight: "600",
            }}
          >
            <ChevronLeft style={{ width: "16px", height: "16px" }} />
            <span>Teams & Volunteers</span>
          </Link>
          <span style={{ color: "#98A2B3", fontSize: "14px" }}>&gt;</span>
          <span style={{ fontSize: "14px", fontWeight: "600", color: "#1D4ED8" }}>Volunteer Profile</span>
        </div>

      </div>

      {/* ── VOLUNTEER HERO CARD ── */}
      <div
        style={{
          backgroundColor: "#FFFFFF",
          borderRadius: "14px",
          border: "1px solid #E4E7EC",
          padding: isMobile ? "16px" : "20px 24px",
          display: "flex",
          flexDirection: isMobile ? "column" : "row",
          alignItems: isMobile ? "flex-start" : "center",
          justifyContent: "space-between",
          gap: "20px",
          marginBottom: "16px",
        }}
      >
        {/* Left: Avatar + Details */}
        <div style={{ display: "flex", alignItems: isMobile ? "flex-start" : "center", gap: "18px" }}>
          <img
            src={profile.avatar}
            alt={profile.name}
            style={{
              width: "72px",
              height: "72px",
              borderRadius: "50%",
              objectFit: "cover",
              border: "3px solid #EBF5FF",
              flexShrink: 0,
            }}
          />
          <div>
            {/* Name + Active Pill */}
            <div style={{ display: "flex", alignItems: "center", gap: "10px", flexWrap: "wrap" }}>
              <h2 style={{ fontSize: "20px", fontWeight: "700", color: "#101828", margin: 0 }}>
                {profile.name}
              </h2>
              <span
                style={{
                  display: "inline-flex",
                  alignItems: "center",
                  gap: "4px",
                  padding: "2px 8px",
                  borderRadius: "999px",
                  backgroundColor: "#ECFDF5",
                  color: "#027A48",
                  fontSize: "12px",
                  fontWeight: "600",
                }}
              >
                {profile.status}
              </span>
            </div>

            {/* Contact Row */}
            <div
              style={{
                display: "flex",
                alignItems: "center",
                flexWrap: "wrap",
                gap: "14px",
                marginTop: "6px",
                fontSize: "13px",
                color: "#475467",
              }}
            >
              <span style={{ display: "flex", alignItems: "center", gap: "5px" }}>
                <User style={{ width: "14px", height: "14px", color: "#667085" }} />
                <span>{profile.role}</span>
              </span>
              <a
                href={`tel:${profile.phone}`}
                style={{ display: "flex", alignItems: "center", gap: "5px", textDecoration: "none", color: "#475467" }}
              >
                <Phone style={{ width: "14px", height: "14px", color: "#667085" }} />
                <span>{profile.phone}</span>
              </a>
              <a
                href={`https://wa.me/91${profile.whatsapp.replace(/\s+/g, "")}`}
                target="_blank"
                rel="noreferrer"
                style={{ display: "flex", alignItems: "center", gap: "5px", textDecoration: "none", color: "#475467" }}
              >
                <WhatsAppIcon size={14} />
                <span>{profile.whatsapp}</span>
              </a>
              <a
                href={`mailto:${profile.email}`}
                style={{ display: "flex", alignItems: "center", gap: "5px", textDecoration: "none", color: "#475467" }}
              >
                <Mail style={{ width: "14px", height: "14px", color: "#667085" }} />
                <span>{profile.email}</span>
              </a>
            </div>

            {/* Team & Booths Metadata */}
            <div style={{ marginTop: "6px", fontSize: "12px", color: "#475467", display: "flex", alignItems: "center", flexWrap: "wrap", gap: "8px" }}>
              <span>Team: {profile.team}</span>
              <span style={{ color: "#D0D5DD" }}>|</span>
              <span>Booths: {profile.booths || "—"}</span>
              <span style={{ color: "#D0D5DD" }}>|</span>
              <span>Joined: {profile.joined}</span>
            </div>
          </div>
        </div>

        {/* Right: Stat boxes + Edit button */}
        <div style={{ display: "flex", alignItems: "center", flexWrap: "wrap", gap: "10px", width: isMobile ? "100%" : "auto" }}>
          {/* Volunteer ID */}
          <div style={{ backgroundColor: "#F9FAFB", border: "1px solid #E4E7EC", borderRadius: "8px", padding: "8px 14px", textAlign: "left" }}>
            <div style={{ fontSize: "11px", color: "#667085" }}>Volunteer ID</div>
            <div style={{ fontSize: "15px", fontWeight: "700", color: "#101828", marginTop: "2px" }}>{profile.id}</div>
          </div>

          {/* Total Booths Assigned */}
          <div style={{ backgroundColor: "#F9FAFB", border: "1px solid #E4E7EC", borderRadius: "8px", padding: "8px 14px", textAlign: "left" }}>
            <div style={{ fontSize: "11px", color: "#667085" }}>Total Booths Assigned</div>
            <div style={{ fontSize: "15px", fontWeight: "700", color: "#101828", marginTop: "2px" }}>{profile.totalBoothsAssigned}</div>
          </div>

          {/* Total Tasks Assigned */}
          <div style={{ backgroundColor: "#F9FAFB", border: "1px solid #E4E7EC", borderRadius: "8px", padding: "8px 14px", textAlign: "left" }}>
            <div style={{ fontSize: "11px", color: "#667085" }}>Total Tasks Assigned</div>
            <div style={{ fontSize: "15px", fontWeight: "700", color: "#101828", marginTop: "2px" }}>{profile.totalTasksAssigned}</div>
          </div>

          {/* Edit Profile Button */}
          <button
            onClick={() => {
              setEditForm({ ...profile });
              setEditModalOpen(true);
            }}
            style={{
              display: "flex",
              alignItems: "center",
              gap: "6px",
              padding: "10px 16px",
              backgroundColor: "#2563EB",
              border: "none",
              borderRadius: "8px",
              color: "#FFFFFF",
              fontSize: "13px",
              fontWeight: "600",
              cursor: "pointer",
              boxShadow: "0 1px 2px rgba(37, 99, 235, 0.2)",
            }}
          >
            <Edit style={{ width: "14px", height: "14px" }} />
            <span>Edit Profile</span>
          </button>
        </div>
      </div>

      {/* ── HORIZONTAL NAVIGATION TABS ── */}
      <div
        style={{
          borderBottom: "1px solid #E4E7EC",
          marginBottom: "16px",
          display: "flex",
          gap: "8px",
          overflowX: "auto",
        }}
        className="hide-scrollbar"
      >
        {tabs.map((tab) => {
          const isActive = activeTab === tab;
          return (
            <button
              key={tab}
              onClick={() => setActiveTab(tab)}
              style={{
                padding: "10px 14px",
                border: "none",
                background: "none",
                fontSize: "13px",
                fontWeight: isActive ? "600" : "500",
                color: isActive ? "#2563EB" : "#667085",
                borderBottom: isActive ? "2.5px solid #2563EB" : "2.5px solid transparent",
                cursor: "pointer",
                whiteSpace: "nowrap",
                transition: "all 0.15s ease",
              }}
            >
              {tab}
            </button>
          );
        })}
      </div>

      {/* ── TAB 1: OVERVIEW ── */}
      {activeTab === "Overview" && (
        <div>
          {/* Row 1: 6 KPI Cards */}
          <div
            style={{
              display: "grid",
              gridTemplateColumns: isMobile
                ? "repeat(2, 1fr)"
                : "repeat(auto-fit, minmax(180px, 1fr))",
              gap: "12px",
              marginBottom: "16px",
            }}
          >
            {/* Card 1: Tasks Assigned */}
            <div style={{ backgroundColor: "#FFFFFF", borderRadius: "12px", border: "1px solid #E4E7EC", padding: "16px" }}>
              <div style={{ width: "36px", height: "36px", borderRadius: "10px", backgroundColor: "#2563EB", display: "flex", alignItems: "center", justifyContent: "center", marginBottom: "12px" }}>
                <ClipboardList style={{ width: "18px", height: "18px", color: "#FFFFFF" }} />
              </div>
              <div style={{ fontSize: "24px", fontWeight: "700", color: "#101828", lineHeight: 1 }}>{profile.totalTasksAssigned}</div>
              <div style={{ fontSize: "12px", color: "#667085", marginTop: "4px" }}>Tasks Assigned</div>
              <div style={{ marginTop: "12px", fontSize: "11px", fontWeight: "600", color: "#344054" }}>
                <span style={{ color: "#10B981" }}>{profile.tasksCompleted} Completed</span>{" "}
                <span style={{ color: "#F59E0B", marginLeft: "6px" }}>{profile.tasksPending} Pending</span>
              </div>
            </div>

            {/* Card 2: Task Completion Rate */}
            <div style={{ backgroundColor: "#FFFFFF", borderRadius: "12px", border: "1px solid #E4E7EC", padding: "16px" }}>
              <div style={{ width: "36px", height: "36px", borderRadius: "10px", backgroundColor: "#10B981", display: "flex", alignItems: "center", justifyContent: "center", marginBottom: "12px" }}>
                <CheckCircle style={{ width: "18px", height: "18px", color: "#FFFFFF" }} />
              </div>
              <div style={{ fontSize: "24px", fontWeight: "700", color: "#101828", lineHeight: 1 }}>{profile.taskCompletionRate}</div>
              <div style={{ fontSize: "12px", color: "#667085", marginTop: "4px" }}>Task Completion Rate</div>
              <div style={{ marginTop: "12px" }}>
                <div style={{ height: "4px", backgroundColor: "#E5E7EB", borderRadius: "999px", overflow: "hidden" }}>
                  <div style={{ width: profile.taskCompletionRate, height: "100%", backgroundColor: "#10B981", borderRadius: "999px" }} />
                </div>
              </div>
            </div>

            {/* Card 3: Field Visits */}
            <div style={{ backgroundColor: "#FFFFFF", borderRadius: "12px", border: "1px solid #E4E7EC", padding: "16px" }}>
              <div style={{ width: "36px", height: "36px", borderRadius: "10px", backgroundColor: "#8B5CF6", display: "flex", alignItems: "center", justifyContent: "center", marginBottom: "12px" }}>
                <Briefcase style={{ width: "18px", height: "18px", color: "#FFFFFF" }} />
              </div>
              <div style={{ fontSize: "24px", fontWeight: "700", color: "#101828", lineHeight: 1 }}>{profile.fieldVisits}</div>
              <div style={{ fontSize: "12px", color: "#667085", marginTop: "4px" }}>Field Visits</div>
              <div style={{ marginTop: "12px", fontSize: "11px", fontWeight: "500", color: "#667085" }}>
                Last: {profile.lastVisit}
              </div>
            </div>

            {/* Card 4: Voter Interactions */}
            <div style={{ backgroundColor: "#FFFFFF", borderRadius: "12px", border: "1px solid #E4E7EC", padding: "16px" }}>
              <div style={{ width: "36px", height: "36px", borderRadius: "10px", backgroundColor: "#F59E0B", display: "flex", alignItems: "center", justifyContent: "center", marginBottom: "12px" }}>
                <Users style={{ width: "18px", height: "18px", color: "#FFFFFF" }} />
              </div>
              <div style={{ fontSize: "24px", fontWeight: "700", color: "#101828", lineHeight: 1 }}>{profile.voterInteractions}</div>
              <div style={{ fontSize: "12px", color: "#667085", marginTop: "4px" }}>Voter Interactions</div>
              <div style={{ marginTop: "12px", fontSize: "11px", fontWeight: "600", color: "#10B981" }}>
                {profile.supportiveVoters}
              </div>
            </div>

            {/* Card 5: Issues Reported */}
            <div style={{ backgroundColor: "#FFFFFF", borderRadius: "12px", border: "1px solid #E4E7EC", padding: "16px" }}>
              <div style={{ width: "36px", height: "36px", borderRadius: "10px", backgroundColor: "#EF4444", display: "flex", alignItems: "center", justifyContent: "center", marginBottom: "12px" }}>
                <AlertCircle style={{ width: "18px", height: "18px", color: "#FFFFFF" }} />
              </div>
              <div style={{ fontSize: "24px", fontWeight: "700", color: "#101828", lineHeight: 1 }}>{profile.issuesReported}</div>
              <div style={{ fontSize: "12px", color: "#667085", marginTop: "4px" }}>Issues Reported</div>
              <div style={{ marginTop: "12px", fontSize: "11px", fontWeight: "600", color: "#344054" }}>
                <span style={{ color: "#10B981" }}>{profile.issuesResolved} Resolved</span>{" "}
                <span style={{ color: "#EF4444", marginLeft: "6px" }}>{profile.issuesOpen} Open</span>
              </div>
            </div>

            {/* Card 6: Attendance Days */}
            <div style={{ backgroundColor: "#FFFFFF", borderRadius: "12px", border: "1px solid #E4E7EC", padding: "16px" }}>
              <div style={{ width: "36px", height: "36px", borderRadius: "10px", backgroundColor: "#2563EB", display: "flex", alignItems: "center", justifyContent: "center", marginBottom: "12px" }}>
                <Calendar style={{ width: "18px", height: "18px", color: "#FFFFFF" }} />
              </div>
              <div style={{ fontSize: "24px", fontWeight: "700", color: "#101828", lineHeight: 1 }}>{profile.attendanceDays}</div>
              <div style={{ fontSize: "12px", color: "#667085", marginTop: "4px" }}>Attendance Days</div>
              <div style={{ marginTop: "12px", fontSize: "11px", fontWeight: "600", color: "#2563EB" }}>
                {profile.attendanceRate}
              </div>
            </div>
          </div>

          {/* Row 2: Performance Trend, Task Status, Voter Interaction Summary */}
          <div
            style={{
              display: "grid",
              gridTemplateColumns: isMobile ? "1fr" : "1.8fr 1.1fr 1.1fr",
              gap: "14px",
              marginBottom: "16px",
            }}
          >
            {/* 1. Performance Trend (Last 3 Months) */}
            <div style={{ backgroundColor: "#FFFFFF", borderRadius: "12px", border: "1px solid #E4E7EC", padding: "18px 20px" }}>
              <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", marginBottom: "12px" }}>
                <span style={{ fontSize: "15px", fontWeight: "700", color: "#101828" }}>Performance Trend (Last 3 Months)</span>
                <div style={{ display: "flex", alignItems: "center", gap: "12px", fontSize: "11px", color: "#475467" }}>
                  <div style={{ display: "flex", alignItems: "center", gap: "4px" }}>
                    <span style={{ width: "7px", height: "7px", borderRadius: "50%", backgroundColor: "#2563EB" }} />
                    <span>Tasks</span>
                  </div>
                  <div style={{ display: "flex", alignItems: "center", gap: "4px" }}>
                    <span style={{ width: "7px", height: "7px", borderRadius: "50%", backgroundColor: "#10B981" }} />
                    <span>Field Visits</span>
                  </div>
                  <div style={{ display: "flex", alignItems: "center", gap: "4px" }}>
                    <span style={{ width: "7px", height: "7px", borderRadius: "50%", backgroundColor: "#F59E0B" }} />
                    <span>Issues</span>
                  </div>
                  <div style={{ display: "flex", alignItems: "center", gap: "4px" }}>
                    <span style={{ width: "7px", height: "7px", borderRadius: "50%", backgroundColor: "#8B5CF6" }} />
                    <span>Meetings</span>
                  </div>
                </div>
              </div>
              <VolunteerTrendChart trend={trend} />
            </div>

            {/* 2. Task Status (Donut) */}
            <div style={{ backgroundColor: "#FFFFFF", borderRadius: "12px", border: "1px solid #E4E7EC", padding: "18px 20px" }}>
              <div style={{ fontSize: "15px", fontWeight: "700", color: "#101828", marginBottom: "16px" }}>Task Status</div>
              <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", gap: "10px" }}>
                <div style={{ position: "relative", width: "120px", height: "120px", flexShrink: 0 }}>
                  <svg viewBox="0 0 36 36" style={{ width: "100%", height: "100%", transform: "rotate(-90deg)" }}>
                    <circle cx="18" cy="18" r="14" fill="none" stroke="#F2F4F7" strokeWidth="4.2" />
                    {taskCompletedPct > 0 && <circle cx="18" cy="18" r="14" fill="none" stroke="#10B981" strokeWidth="4.2" strokeDasharray={`${taskCompletedPct} 100`} strokeDashoffset="0" />}
                    {taskInProgressPct > 0 && <circle cx="18" cy="18" r="14" fill="none" stroke="#F59E0B" strokeWidth="4.2" strokeDasharray={`${taskInProgressPct} 100`} strokeDashoffset={`-${taskCompletedPct}`} />}
                    {taskOverduePct > 0 && <circle cx="18" cy="18" r="14" fill="none" stroke="#EF4444" strokeWidth="4.2" strokeDasharray={`${taskOverduePct} 100`} strokeDashoffset={`-${taskCompletedPct + taskInProgressPct}`} />}
                  </svg>
                  <div style={{ position: "absolute", inset: 0, display: "flex", flexDirection: "column", alignItems: "center", justifyContent: "center", pointerEvents: "none" }}>
                    <div style={{ fontSize: "18px", fontWeight: "700", color: "#101828", lineHeight: 1 }}>{taskTotal}</div>
                    <div style={{ fontSize: "10px", color: "#667085", marginTop: "2px" }}>Total Tasks</div>
                  </div>
                </div>
                <div style={{ display: "flex", flexDirection: "column", gap: "10px", fontSize: "12px", flex: 1 }}>
                  <div style={{ display: "flex", alignItems: "center", gap: "6px" }}>
                    <span style={{ width: "8px", height: "8px", borderRadius: "50%", backgroundColor: "#10B981", flexShrink: 0 }} />
                    <span style={{ color: "#344054", fontWeight: "500" }}>{profile.tasksCompleted} Completed ({taskCompletedPct}%)</span>
                  </div>
                  <div style={{ display: "flex", alignItems: "center", gap: "6px" }}>
                    <span style={{ width: "8px", height: "8px", borderRadius: "50%", backgroundColor: "#F59E0B", flexShrink: 0 }} />
                    <span style={{ color: "#344054", fontWeight: "500" }}>{taskInProgressN} In Progress ({taskInProgressPct}%)</span>
                  </div>
                  <div style={{ display: "flex", alignItems: "center", gap: "6px" }}>
                    <span style={{ width: "8px", height: "8px", borderRadius: "50%", backgroundColor: "#EF4444", flexShrink: 0 }} />
                    <span style={{ color: "#344054", fontWeight: "500" }}>{profile.tasksOverdue} Overdue ({taskOverduePct}%)</span>
                  </div>
                </div>
              </div>
            </div>

            {/* 3. Voter Interaction Summary (Donut) */}
            <div style={{ backgroundColor: "#FFFFFF", borderRadius: "12px", border: "1px solid #E4E7EC", padding: "18px 20px" }}>
              <div style={{ fontSize: "15px", fontWeight: "700", color: "#101828", marginBottom: "16px" }}>Voter Interaction Summary</div>
              {interactions.length === 0 ? (
                <div style={{ textAlign: "center", color: "#98A2B3", fontSize: "13px", padding: "20px 0" }}>No interactions recorded</div>
              ) : (
                <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", gap: "10px" }}>
                  <div style={{ position: "relative", width: "120px", height: "120px", flexShrink: 0 }}>
                    <svg viewBox="0 0 36 36" style={{ width: "100%", height: "100%", transform: "rotate(-90deg)" }}>
                      <circle cx="18" cy="18" r="14" fill="none" stroke="#F2F4F7" strokeWidth="4.2" />
                      {interactionGroups.map((g) => (
                        <circle key={g.label} cx="18" cy="18" r="14" fill="none" stroke={g.color} strokeWidth="4.2"
                          strokeDasharray={`${g.pct} 100`} strokeDashoffset={`-${g.offset}`} />
                      ))}
                    </svg>
                    <div style={{ position: "absolute", inset: 0, display: "flex", flexDirection: "column", alignItems: "center", justifyContent: "center", pointerEvents: "none" }}>
                      <div style={{ fontSize: "18px", fontWeight: "700", color: "#101828", lineHeight: 1 }}>{interactions.length}</div>
                      <div style={{ fontSize: "10px", color: "#667085", marginTop: "2px" }}>Total</div>
                    </div>
                  </div>
                  <div style={{ display: "flex", flexDirection: "column", gap: "8px", fontSize: "12px", flex: 1 }}>
                    {interactionGroups.map((g) => (
                      <div key={g.label} style={{ display: "flex", alignItems: "center", gap: "6px" }}>
                        <span style={{ width: "8px", height: "8px", borderRadius: "50%", backgroundColor: g.color, flexShrink: 0 }} />
                        <span style={{ color: "#344054", fontWeight: "500", textTransform: "capitalize" }}>{g.count} {g.label} ({g.pct}%)</span>
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </div>
          </div>

          {/* Row 3: Assigned Booths, Recent Activity, Location Activity */}
          <div
            style={{
              display: "grid",
              gridTemplateColumns: isMobile ? "1fr" : "1.3fr 1.3fr 1.1fr",
              gap: "14px",
              marginBottom: "16px",
            }}
          >
            {/* Card 1: Assigned Booths */}
            <div style={{ backgroundColor: "#FFFFFF", borderRadius: "12px", border: "1px solid #E4E7EC", padding: "18px 20px" }}>
              <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", marginBottom: "12px" }}>
                <span style={{ fontSize: "15px", fontWeight: "700", color: "#101828" }}>Assigned Booths</span>
                <button
                  onClick={() => setActiveTab("Assigned Booths")}
                  style={{ fontSize: "12px", fontWeight: "600", color: "#2563EB", background: "none", border: "none", cursor: "pointer" }}
                >
                  View All
                </button>
              </div>

              <div style={{ overflowX: "auto" }}>
                <table style={{ width: "100%", borderCollapse: "collapse", fontSize: "12px" }}>
                  <thead>
                    <tr style={{ borderBottom: "1px solid #F2F4F7", textAlign: "left", color: "#667085" }}>
                      <th style={{ padding: "6px 8px", fontWeight: "600" }}>#</th>
                      <th style={{ padding: "6px 8px", fontWeight: "600" }}>Booth No.</th>
                      <th style={{ padding: "6px 8px", fontWeight: "600" }}>Polling Station</th>
                      <th style={{ padding: "6px 8px", fontWeight: "600" }}>Electors</th>
                      <th style={{ padding: "6px 8px", fontWeight: "600" }}>Last Visit</th>
                      <th style={{ padding: "6px 8px", fontWeight: "600" }}>Status</th>
                    </tr>
                  </thead>
                  <tbody>
                    {assignedBooths.map((b, idx) => (
                      <tr key={b.id} style={{ borderBottom: "1px solid #F9FAFB" }}>
                        <td style={{ padding: "8px", color: "#667085" }}>{idx + 1}</td>
                        <td style={{ padding: "8px", fontWeight: "600", color: "#101828" }}>{b.boothNo}</td>
                        <td style={{ padding: "8px", color: "#475467" }}>{b.pollingStation}</td>
                        <td style={{ padding: "8px", color: "#475467" }}>{b.electors}</td>
                        <td style={{ padding: "8px", color: "#475467" }}>{b.lastVisit}</td>
                        <td style={{ padding: "8px" }}>
                          <span
                            style={{
                              display: "inline-flex",
                              alignItems: "center",
                              gap: "4px",
                              fontSize: "12px",
                              fontWeight: "500",
                              color: b.status === "Active" ? "#10B981" : "#F59E0B",
                            }}
                          >
                            <span
                              style={{
                                width: "6px",
                                height: "6px",
                                borderRadius: "50%",
                                backgroundColor: b.status === "Active" ? "#10B981" : "#F59E0B",
                              }}
                            />
                            {b.status}
                          </span>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>

            {/* Card 2: Recent Activity */}
            <div style={{ backgroundColor: "#FFFFFF", borderRadius: "12px", border: "1px solid #E4E7EC", padding: "18px 20px" }}>
              <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", marginBottom: "12px" }}>
                <span style={{ fontSize: "15px", fontWeight: "700", color: "#101828" }}>Recent Activity</span>
                <button
                  onClick={() => setActiveTab("Field Activity")}
                  style={{ fontSize: "12px", fontWeight: "600", color: "#2563EB", background: "none", border: "none", cursor: "pointer" }}
                >
                  View All
                </button>
              </div>

              <div style={{ display: "flex", flexDirection: "column", gap: "10px" }}>
                {recentActivities.map((act) => (
                  <div key={act.id} style={{ display: "flex", alignItems: "flex-start", gap: "10px", fontSize: "12px" }}>
                    <span
                      style={{
                        width: "8px",
                        height: "8px",
                        borderRadius: "50%",
                        backgroundColor: act.dotColor,
                        marginTop: "5px",
                        flexShrink: 0,
                      }}
                    />
                    <div style={{ width: "95px", color: "#667085", flexShrink: 0, fontSize: "11px", lineHeight: "1.4" }}>
                      {act.date}
                    </div>
                    <div style={{ flex: 1, minWidth: 0 }}>
                      <div style={{ color: "#101828", fontWeight: "600", lineHeight: 1.3 }}>{act.title}</div>
                      <div style={{ color: "#667085", fontSize: "11px", marginTop: "2px" }}>{act.subtitle}</div>
                    </div>
                  </div>
                ))}
              </div>
            </div>

            {/* Card 3: Location Activity (Last 7 Days) */}
            <div style={{ backgroundColor: "#FFFFFF", borderRadius: "12px", border: "1px solid #E4E7EC", padding: "18px 20px" }}>
              <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", marginBottom: "10px" }}>
                <span style={{ fontSize: "15px", fontWeight: "700", color: "#101828" }}>Location Activity (Last 7 Days)</span>
                <button
                  onClick={() => setViewMapModalOpen(true)}
                  style={{ fontSize: "12px", fontWeight: "600", color: "#2563EB", background: "none", border: "none", cursor: "pointer" }}
                >
                  View Map
                </button>
              </div>

              {/* Styled map graphic matching Image 1 */}
              <div
                style={{
                  height: "170px",
                  borderRadius: "10px",
                  overflow: "hidden",
                  position: "relative",
                  backgroundColor: "#E5F0E8",
                  border: "1px solid #D1D5DB",
                  cursor: "pointer",
                }}
                onClick={() => setViewMapModalOpen(true)}
              >
                {/* SVG Map representation */}
                <svg viewBox="0 0 300 170" style={{ width: "100%", height: "100%" }}>
                  {/* Road patterns */}
                  <rect width="300" height="170" fill="#E8F1EC" />
                  <path d="M 0 50 Q 80 40, 160 70 T 300 60" fill="none" stroke="#FFFFFF" strokeWidth="12" />
                  <path d="M 0 50 Q 80 40, 160 70 T 300 60" fill="none" stroke="#D1D5DB" strokeWidth="2" />

                  <path d="M 60 0 L 110 170" fill="none" stroke="#FFFFFF" strokeWidth="10" />
                  <path d="M 60 0 L 110 170" fill="none" stroke="#D1D5DB" strokeWidth="1.5" />

                  <path d="M 200 0 L 250 170" fill="none" stroke="#FFFFFF" strokeWidth="9" />
                  <path d="M 200 0 L 250 170" fill="none" stroke="#D1D5DB" strokeWidth="1.5" />

                  <path d="M 30 140 Q 150 100, 280 150" fill="none" stroke="#FFFFFF" strokeWidth="8" />

                  {/* Route Polyline (Blue) */}
                  <path
                    d="M 65 115 L 90 90 L 155 125 L 225 90 L 250 115"
                    fill="none"
                    stroke="#2563EB"
                    strokeWidth="3.5"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                  />
                  <circle cx="90" cy="90" r="3" fill="#2563EB" />
                  <circle cx="155" cy="125" r="3" fill="#2563EB" />
                  <circle cx="225" cy="90" r="3" fill="#2563EB" />

                  {/* Pin 1: 102 (Green pin at left) */}
                  <g transform="translate(60, 100)">
                    <circle cx="0" cy="0" r="9" fill="#10B981" stroke="#FFFFFF" strokeWidth="1.5" />
                    <text x="14" y="4" fontSize="10" fontWeight="700" fill="#101828">102</text>
                  </g>

                  {/* Pin 2: 102 (Green pin at top center) */}
                  <g transform="translate(190, 48)">
                    <circle cx="0" cy="0" r="9" fill="#10B981" stroke="#FFFFFF" strokeWidth="1.5" />
                    <text x="14" y="4" fontSize="10" fontWeight="700" fill="#101828">102</text>
                  </g>

                  {/* Pin 3: 103 (Yellow/amber pin at right) */}
                  <g transform="translate(255, 95)">
                    <circle cx="0" cy="0" r="9" fill="#F59E0B" stroke="#FFFFFF" strokeWidth="1.5" />
                    <text x="14" y="4" fontSize="10" fontWeight="700" fill="#101828">103</text>
                  </g>
                </svg>
              </div>
            </div>
          </div>

          {/* Row 4: Current Tasks, Attendance, Notes & Remarks */}
          <div
            style={{
              display: "grid",
              gridTemplateColumns: isMobile ? "1fr" : "1.3fr 1fr 1.3fr",
              gap: "14px",
            }}
          >
            {/* Card 1: Current Tasks */}
            <div style={{ backgroundColor: "#FFFFFF", borderRadius: "12px", border: "1px solid #E4E7EC", padding: "18px 20px" }}>
              <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", marginBottom: "12px" }}>
                <span style={{ fontSize: "15px", fontWeight: "700", color: "#101828" }}>Current Tasks</span>
                <button
                  onClick={() => setActiveTab("Tasks")}
                  style={{ fontSize: "12px", fontWeight: "600", color: "#2563EB", background: "none", border: "none", cursor: "pointer" }}
                >
                  View All
                </button>
              </div>

              <div style={{ overflowX: "auto" }}>
                <table style={{ width: "100%", borderCollapse: "collapse", fontSize: "12px" }}>
                  <thead>
                    <tr style={{ borderBottom: "1px solid #F2F4F7", textAlign: "left", color: "#667085" }}>
                      <th style={{ padding: "6px 8px", fontWeight: "600" }}>#</th>
                      <th style={{ padding: "6px 8px", fontWeight: "600" }}>Task</th>
                      <th style={{ padding: "6px 8px", fontWeight: "600" }}>Booth</th>
                      <th style={{ padding: "6px 8px", fontWeight: "600" }}>Due Date</th>
                      <th style={{ padding: "6px 8px", fontWeight: "600" }}>Status</th>
                      <th style={{ padding: "6px 8px", fontWeight: "600" }}>Action</th>
                    </tr>
                  </thead>
                  <tbody>
                    {currentTasks.map((t) => (
                      <tr key={t.id} style={{ borderBottom: "1px solid #F9FAFB" }}>
                        <td style={{ padding: "7px 8px", color: "#667085" }}>{t.id}</td>
                        <td style={{ padding: "7px 8px", fontWeight: "600", color: "#101828" }}>{t.task}</td>
                        <td style={{ padding: "7px 8px", color: "#475467" }}>{t.booth}</td>
                        <td style={{ padding: "7px 8px", color: "#475467" }}>{t.dueDate}</td>
                        <td style={{ padding: "7px 8px" }}>
                          <span
                            style={{
                              display: "inline-block",
                              padding: "2px 8px",
                              borderRadius: "999px",
                              fontSize: "11px",
                              fontWeight: "600",
                              backgroundColor:
                                t.status === "In Progress"
                                  ? "#EFF8FF"
                                  : t.status === "Pending"
                                  ? "#FEF3C7"
                                  : "#FEF2F2",
                              color:
                                t.status === "In Progress"
                                  ? "#175CD3"
                                  : t.status === "Pending"
                                  ? "#B45309"
                                  : "#B42318",
                            }}
                          >
                            {t.status}
                          </span>
                        </td>
                        <td style={{ padding: "7px 8px" }}>
                          <button
                            onClick={() => setSelectedTaskModal(t)}
                            style={{
                              border: "none",
                              backgroundColor: "#EFF8FF",
                              color: "#175CD3",
                              padding: "3px 8px",
                              borderRadius: "6px",
                              fontSize: "11px",
                              fontWeight: "600",
                              cursor: "pointer",
                            }}
                          >
                            View
                          </button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>

            {/* Card 2: Attendance */}
            <div style={{ backgroundColor: "#FFFFFF", borderRadius: "12px", border: "1px solid #E4E7EC", padding: "18px 20px" }}>
              <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", marginBottom: "10px" }}>
                <span style={{ fontSize: "15px", fontWeight: "700", color: "#101828" }}>Attendance</span>
                <button onClick={() => setActiveTab("Attendance")} style={{ fontSize: "12px", fontWeight: "600", color: "#2563EB", background: "none", border: "none", cursor: "pointer" }}>View All</button>
              </div>

              {/* Summary row */}
              <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr 1fr", gap: "6px", marginBottom: "12px" }}>
                {[
                  { label: "Scheduled", value: attendance.summary.scheduled, color: "#2563EB" },
                  { label: "Attended",  value: attendance.summary.attended,  color: "#10B981" },
                  { label: "Missed",    value: attendance.summary.missed,    color: "#EF4444" },
                ].map(({ label, value, color }) => (
                  <div key={label} style={{ textAlign: "center", background: "#F9FAFB", borderRadius: "8px", padding: "8px 4px" }}>
                    <div style={{ fontSize: "18px", fontWeight: "700", color }}>{value}</div>
                    <div style={{ fontSize: "10px", color: "#667085", marginTop: "2px" }}>{label}</div>
                  </div>
                ))}
              </div>

              {/* Rate badge */}
              <div style={{ marginBottom: "10px", textAlign: "center", fontSize: "12px", color: "#344054" }}>
                <span style={{ background: attendance.summary.rate >= 75 ? "#ECFDF5" : "#FEF2F2", color: attendance.summary.rate >= 75 ? "#027A48" : "#B42318", padding: "3px 10px", borderRadius: "999px", fontWeight: "600" }}>
                  {attendance.summary.rate}% attendance rate
                </span>
              </div>

              {/* Recent shifts list */}
              <div style={{ display: "flex", flexDirection: "column", gap: "6px" }}>
                {attendance.shifts.length === 0 ? (
                  <div style={{ textAlign: "center", color: "#98A2B3", fontSize: "12px", padding: "10px 0" }}>No shifts recorded</div>
                ) : attendance.shifts.slice(0, 5).map((s) => {
                  const sColor = s.status === "completed" ? "#10B981" : s.status === "missed" ? "#EF4444" : "#F59E0B";
                  const sBg   = s.status === "completed" ? "#ECFDF5"  : s.status === "missed" ? "#FEF2F2"  : "#FFFBEB";
                  const sTxt  = s.status === "completed" ? "#027A48"  : s.status === "missed" ? "#B42318"  : "#B45309";
                  return (
                    <div key={s.id} style={{ display: "flex", alignItems: "center", gap: "8px", fontSize: "11px" }}>
                      <span style={{ width: "7px", height: "7px", borderRadius: "50%", backgroundColor: sColor, flexShrink: 0 }} />
                      <span style={{ color: "#667085", width: "80px", flexShrink: 0 }}>
                        {s.date ? new Date(s.date).toLocaleDateString("en-GB", { day: "numeric", month: "short" }) : "—"}
                      </span>
                      {s.booth && <span style={{ color: "#475467" }}>Booth #{s.booth}</span>}
                      <span style={{ marginLeft: "auto", background: sBg, color: sTxt, padding: "2px 7px", borderRadius: "999px", fontWeight: "600", textTransform: "capitalize", flexShrink: 0 }}>{s.status}</span>
                    </div>
                  );
                })}
              </div>
            </div>

            {/* Card 3: Notes & Remarks */}
            <div style={{ backgroundColor: "#FFFFFF", borderRadius: "12px", border: "1px solid #E4E7EC", padding: "18px 20px" }}>
              <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", marginBottom: "12px" }}>
                <span style={{ fontSize: "15px", fontWeight: "700", color: "#101828" }}>Notes & Remarks</span>
                <span style={{ fontSize: "11px", color: "#98A2B3" }}>Added by volunteer from the app</span>
              </div>

              <div style={{ display: "flex", flexDirection: "column", gap: "10px" }}>
                {notes.slice(0, 5).map((n) => (
                  <div
                    key={n.id}
                    style={{
                      display: "flex",
                      alignItems: "flex-start",
                      gap: "10px",
                      fontSize: "12px",
                      paddingBottom: "8px",
                      borderBottom: "1px solid #F9FAFB",
                    }}
                  >
                    <div style={{ width: "24px", height: "24px", borderRadius: "50%", background: "#EFF8FF", color: "#175CD3", display: "flex", alignItems: "center", justifyContent: "center", flexShrink: 0 }}>
                      {n.avatar
                        ? <img src={n.avatar} alt="Author" style={{ width: "100%", height: "100%", borderRadius: "50%", objectFit: "cover" }} />
                        : <FileText style={{ width: "12px", height: "12px" }} />}
                    </div>
                    <div style={{ flex: 1, minWidth: 0 }}>
                      <div style={{ fontSize: "11px", color: "#667085", marginBottom: "2px" }}>{n.date}</div>
                      <div style={{ color: "#344054", lineHeight: 1.3, wordBreak: "break-word" }}>{n.text}</div>
                    </div>
                    <button style={{ border: "none", background: "none", cursor: "pointer", color: "#98A2B3", padding: "2px" }}>
                      <MoreHorizontal style={{ width: "14px", height: "14px" }} />
                    </button>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>
      )}

      {/* ── TAB 2: ASSIGNED BOOTHS ── */}
      {activeTab === "Assigned Booths" && (
        <div style={{ backgroundColor: "#FFFFFF", borderRadius: "12px", border: "1px solid #E4E7EC", padding: "20px" }}>
          <div style={{ fontSize: "16px", fontWeight: "700", color: "#101828", marginBottom: "16px" }}>All Assigned Booths</div>
          <table style={{ width: "100%", borderCollapse: "collapse", fontSize: "13px" }}>
            <thead>
              <tr style={{ backgroundColor: "#F9FAFB", borderBottom: "1px solid #E4E7EC", textAlign: "left", color: "#667085" }}>
                <th style={{ padding: "10px 12px" }}>#</th>
                <th style={{ padding: "10px 12px" }}>Booth No</th>
                <th style={{ padding: "10px 12px" }}>Polling Station</th>
                <th style={{ padding: "10px 12px" }}>Electors</th>
                <th style={{ padding: "10px 12px" }}>Last Visit</th>
                <th style={{ padding: "10px 12px" }}>Status</th>
                <th style={{ padding: "10px 12px" }}>Actions</th>
              </tr>
            </thead>
            <tbody>
              {assignedBooths.map((b, idx) => (
                <tr key={b.id} style={{ borderBottom: "1px solid #F2F4F7" }}>
                  <td style={{ padding: "12px", color: "#667085" }}>{idx + 1}</td>
                  <td style={{ padding: "12px", fontWeight: "600", color: "#101828" }}>{b.boothNo}</td>
                  <td style={{ padding: "12px", color: "#344054" }}>{b.pollingStation}</td>
                  <td style={{ padding: "12px", color: "#344054" }}>{b.electors}</td>
                  <td style={{ padding: "12px", color: "#667085" }}>{b.lastVisit}</td>
                  <td style={{ padding: "12px" }}>
                    <span style={{ color: b.status === "Active" ? "#10B981" : "#F59E0B", fontWeight: "600" }}>{b.status}</span>
                  </td>
                  <td style={{ padding: "12px" }}>
                    <Link href={`/SuperAdmin/booths/${b.id}`} style={{ color: "#2563EB", textDecoration: "none", fontWeight: "600" }}>
                      Inspect Booth
                    </Link>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {/* ── TAB 3: TASKS ── */}
      {activeTab === "Tasks" && (
        <div style={{ backgroundColor: "#FFFFFF", borderRadius: "12px", border: "1px solid #E4E7EC", padding: "20px" }}>
          <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", marginBottom: "16px" }}>
            <span style={{ fontSize: "16px", fontWeight: "700", color: "#101828" }}>Tasks & Field Assignments</span>
          </div>
          <table style={{ width: "100%", borderCollapse: "collapse", fontSize: "13px" }}>
            <thead>
              <tr style={{ backgroundColor: "#F9FAFB", borderBottom: "1px solid #E4E7EC", textAlign: "left", color: "#667085" }}>
                <th style={{ padding: "10px 12px" }}>ID</th>
                <th style={{ padding: "10px 12px" }}>Task Title</th>
                <th style={{ padding: "10px 12px" }}>Booth</th>
                <th style={{ padding: "10px 12px" }}>Due Date</th>
                <th style={{ padding: "10px 12px" }}>Status</th>
                <th style={{ padding: "10px 12px" }}>Action</th>
              </tr>
            </thead>
            <tbody>
              {currentTasks.map((t) => (
                <tr key={t.id} style={{ borderBottom: "1px solid #F2F4F7" }}>
                  <td style={{ padding: "12px", color: "#667085" }}>{t.id}</td>
                  <td style={{ padding: "12px", fontWeight: "600", color: "#101828" }}>{t.task}</td>
                  <td style={{ padding: "12px", color: "#344054" }}>Booth {t.booth}</td>
                  <td style={{ padding: "12px", color: "#475467" }}>{t.dueDate}</td>
                  <td style={{ padding: "12px" }}>
                    <span
                      style={{
                        padding: "3px 8px",
                        borderRadius: "999px",
                        fontSize: "12px",
                        fontWeight: "600",
                        backgroundColor: t.status === "In Progress" ? "#EFF8FF" : t.status === "Pending" ? "#FEF3C7" : "#FEF2F2",
                        color: t.status === "In Progress" ? "#175CD3" : t.status === "Pending" ? "#B45309" : "#B42318",
                      }}
                    >
                      {t.status}
                    </span>
                  </td>
                  <td style={{ padding: "12px" }}>
                    <button
                      onClick={() => setSelectedTaskModal(t)}
                      style={{
                        backgroundColor: "#2563EB",
                        color: "#FFFFFF",
                        border: "none",
                        padding: "5px 12px",
                        borderRadius: "6px",
                        cursor: "pointer",
                        fontSize: "12px",
                        fontWeight: "600",
                      }}
                    >
                      View Details
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {/* ── OTHER TABS (Field Activity, Voter Interactions, Issues Reported, Survey Work, Attendance, Notes & Remarks, Documents) ── */}
      {activeTab === "Field Activity" && (
        <div style={{ backgroundColor: "#FFFFFF", borderRadius: "12px", border: "1px solid #E4E7EC", padding: "24px" }}>
          <h3 style={{ fontSize: "16px", fontWeight: "700", color: "#101828", marginBottom: "16px" }}>Field Visits & Activity Log</h3>
          <div style={{ display: "flex", flexDirection: "column", gap: "14px" }}>
            {recentActivities.map((act) => (
              <div key={act.id} style={{ display: "flex", alignItems: "flex-start", gap: "14px", padding: "12px", backgroundColor: "#F9FAFB", borderRadius: "8px" }}>
                <span style={{ width: "10px", height: "10px", borderRadius: "50%", backgroundColor: act.dotColor, marginTop: "5px" }} />
                <div>
                  <div style={{ fontSize: "14px", fontWeight: "600", color: "#101828" }}>{act.title}</div>
                  <div style={{ fontSize: "12px", color: "#475467", marginTop: "2px" }}>{act.subtitle}</div>
                  <div style={{ fontSize: "11px", color: "#98A2B3", marginTop: "4px" }}>{act.date}</div>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {activeTab === "Voter Interactions" && (
        <div style={{ backgroundColor: "#FFFFFF", borderRadius: "12px", border: "1px solid #E4E7EC", padding: "24px" }}>
          <h3 style={{ fontSize: "16px", fontWeight: "700", color: "#101828", marginBottom: "16px" }}>Voter Interactions ({interactions.length})</h3>
          {interactions.length === 0 ? (
            <p style={{ fontSize: "13px", color: "#98A2B3" }}>No voter interactions logged yet.</p>
          ) : (
            <div style={{ display: "flex", flexDirection: "column", gap: "10px" }}>
              {interactions.map((it) => (
                <div key={it.id} style={{ padding: "12px 14px", borderRadius: "8px", border: "1px solid #E4E7EC", display: "flex", justifyContent: "space-between", alignItems: "center", gap: "12px" }}>
                  <div>
                    <div style={{ fontWeight: "600", color: "#101828", fontSize: "13px", textTransform: "capitalize" }}>{it.outcome || "—"}</div>
                    <div style={{ color: "#667085", fontSize: "12px", marginTop: "2px", textTransform: "capitalize" }}>{it.channel || "—"}{it.followUp ? ` · ${it.followUp}` : ""}</div>
                  </div>
                  <span style={{ fontSize: "12px", color: "#98A2B3", whiteSpace: "nowrap" }}>{it.date ? new Date(it.date).toLocaleDateString("en-GB", { day: "numeric", month: "short", year: "numeric" }) : ""}</span>
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {activeTab === "Issues Reported" && (
        <div style={{ backgroundColor: "#FFFFFF", borderRadius: "12px", border: "1px solid #E4E7EC", padding: "24px" }}>
          <h3 style={{ fontSize: "16px", fontWeight: "700", color: "#101828", marginBottom: "16px" }}>Issues Reported ({issues.length})</h3>
          {issues.length === 0 ? (
            <p style={{ fontSize: "13px", color: "#98A2B3" }}>No issues reported by this volunteer yet.</p>
          ) : (
            <div style={{ display: "flex", flexDirection: "column", gap: "12px" }}>
              {issues.map((g) => {
                const resolved = g.status === "resolved" || g.status === "closed";
                return (
                  <div key={g.id} style={{ padding: "14px", borderRadius: "8px", border: "1px solid #E4E7EC", display: "flex", justifyContent: "space-between", alignItems: "center", gap: "12px" }}>
                    <div>
                      <div style={{ fontWeight: "600", color: "#101828", fontSize: "14px" }}>{g.title}{g.ticketId ? ` · ${g.ticketId}` : ""}</div>
                      <div style={{ color: "#667085", fontSize: "12px", marginTop: "2px" }}>{g.booth ? `Booth ${g.booth} · ` : ""}Reported {g.date ? new Date(g.date).toLocaleDateString("en-GB", { day: "numeric", month: "short", year: "numeric" }) : ""}</div>
                    </div>
                    <span style={{ padding: "3px 8px", backgroundColor: resolved ? "#ECFDF5" : "#FEF2F2", color: resolved ? "#027A48" : "#D92D20", borderRadius: "999px", fontSize: "12px", fontWeight: "600", textTransform: "capitalize", whiteSpace: "nowrap" }}>{g.status}</span>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      )}

      {activeTab === "Survey Work" && (
        <div style={{ backgroundColor: "#FFFFFF", borderRadius: "12px", border: "1px solid #E4E7EC", padding: "24px" }}>
          <h3 style={{ fontSize: "16px", fontWeight: "700", color: "#101828", marginBottom: "16px" }}>Survey Responses Collected ({surveyWork.length})</h3>
          {surveyWork.length === 0 ? (
            <p style={{ fontSize: "13px", color: "#98A2B3" }}>No survey responses submitted yet.</p>
          ) : (
            <div style={{ display: "flex", flexDirection: "column", gap: "10px" }}>
              {surveyWork.map((s) => (
                <div key={s.id} style={{ padding: "14px", borderRadius: "8px", backgroundColor: "#F9FAFB", border: "1px solid #E4E7EC", display: "flex", justifyContent: "space-between", alignItems: "center", gap: "12px" }}>
                  <div>
                    <div style={{ fontSize: "14px", fontWeight: "600", color: "#101828" }}>{s.survey}</div>
                    {s.status && <div style={{ fontSize: "12px", color: "#667085", marginTop: "2px", textTransform: "capitalize" }}>{s.status}</div>}
                  </div>
                  <span style={{ fontSize: "12px", color: "#98A2B3", whiteSpace: "nowrap" }}>{s.date ? new Date(s.date).toLocaleDateString("en-GB", { day: "numeric", month: "short", year: "numeric" }) : ""}</span>
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {activeTab === "Attendance" && (
        <div style={{ backgroundColor: "#FFFFFF", borderRadius: "12px", border: "1px solid #E4E7EC", padding: "24px" }}>
          <h3 style={{ fontSize: "16px", fontWeight: "700", color: "#101828", marginBottom: "16px" }}>
            Shift Attendance ({attendance.summary.attended} / {attendance.summary.scheduled} · {attendance.summary.rate}%)
          </h3>
          {attendance.shifts.length === 0 ? (
            <p style={{ fontSize: "13px", color: "#98A2B3" }}>No shifts scheduled for this volunteer yet.</p>
          ) : (
            <div style={{ display: "flex", flexDirection: "column", gap: "8px" }}>
              {attendance.shifts.map((s) => {
                const color = s.status === "completed" ? "#027A48" : s.status === "missed" ? "#D92D20" : "#B45309";
                const bg = s.status === "completed" ? "#ECFDF5" : s.status === "missed" ? "#FEF2F2" : "#FEF3C7";
                return (
                  <div key={s.id} style={{ padding: "12px 14px", borderRadius: "8px", border: "1px solid #E4E7EC", display: "flex", justifyContent: "space-between", alignItems: "center", gap: "12px" }}>
                    <div>
                      <div style={{ fontSize: "13px", fontWeight: "600", color: "#101828" }}>{s.date ? new Date(s.date).toLocaleDateString("en-GB", { weekday: "short", day: "numeric", month: "short", year: "numeric" }) : "—"}</div>
                      <div style={{ fontSize: "12px", color: "#667085", marginTop: "2px" }}>{s.booth ? `Booth ${s.booth}` : "—"}</div>
                    </div>
                    <span style={{ padding: "3px 8px", backgroundColor: bg, color, borderRadius: "999px", fontSize: "12px", fontWeight: "600", textTransform: "capitalize" }}>{s.status}</span>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      )}

      {activeTab === "Notes & Remarks" && (
        <div style={{ backgroundColor: "#FFFFFF", borderRadius: "12px", border: "1px solid #E4E7EC", padding: "24px" }}>
          <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", marginBottom: "16px" }}>
            <h3 style={{ fontSize: "16px", fontWeight: "700", color: "#101828", margin: 0 }}>All Notes & Remarks</h3>
            <span style={{ fontSize: "12px", color: "#98A2B3" }}>Added by volunteer from the app</span>
          </div>
          <div style={{ display: "flex", flexDirection: "column", gap: "12px" }}>
            {notes.map((n) => (
              <div key={n.id} style={{ display: "flex", alignItems: "flex-start", gap: "12px", padding: "12px", backgroundColor: "#F9FAFB", borderRadius: "8px" }}>
                <div style={{ width: "32px", height: "32px", borderRadius: "50%", background: "#EFF8FF", color: "#175CD3", display: "flex", alignItems: "center", justifyContent: "center", flexShrink: 0 }}>
                  {n.avatar
                    ? <img src={n.avatar} alt="Author" style={{ width: "100%", height: "100%", borderRadius: "50%", objectFit: "cover" }} />
                    : <FileText style={{ width: "15px", height: "15px" }} />}
                </div>
                <div style={{ flex: 1 }}>
                  <div style={{ fontSize: "12px", color: "#667085", marginBottom: "3px" }}>{n.date}</div>
                  <div style={{ fontSize: "13px", color: "#101828" }}>{n.text}</div>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* ── MODAL: EDIT PROFILE ── */}
      {editModalOpen && (
        <div
          style={{
            position: "fixed",
            inset: 0,
            backgroundColor: "rgba(0,0,0,0.5)",
            zIndex: 100,
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            padding: "16px",
          }}
          onClick={() => setEditModalOpen(false)}
        >
          <div
            style={{
              backgroundColor: "#FFFFFF",
              borderRadius: "14px",
              width: "100%",
              maxWidth: "520px",
              boxShadow: "0 20px 40px rgba(0,0,0,0.2)",
              overflow: "hidden",
            }}
            onClick={(e) => e.stopPropagation()}
          >
            <div style={{ padding: "16px 20px", borderBottom: "1px solid #E4E7EC", display: "flex", alignItems: "center", justifyContent: "space-between" }}>
              <span style={{ fontSize: "16px", fontWeight: "700", color: "#101828" }}>Edit Volunteer Profile</span>
              <button onClick={() => setEditModalOpen(false)} style={{ border: "none", background: "none", cursor: "pointer", color: "#98A2B3" }}>
                <X style={{ width: "18px", height: "18px" }} />
              </button>
            </div>

            <form onSubmit={handleSaveProfile} style={{ padding: "20px", display: "flex", flexDirection: "column", gap: "14px" }}>
              <div>
                <label style={{ display: "block", fontSize: "12px", fontWeight: "600", color: "#344054", marginBottom: "4px" }}>Full Name</label>
                <input
                  type="text"
                  value={editForm.name}
                  onChange={(e) => setEditForm({ ...editForm, name: e.target.value })}
                  style={{ width: "100%", padding: "8px 12px", border: "1px solid #D0D5DD", borderRadius: "8px", fontSize: "13px" }}
                  required
                />
              </div>

              <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "12px" }}>
                <div>
                  <label style={{ display: "block", fontSize: "12px", fontWeight: "600", color: "#344054", marginBottom: "4px" }}>Phone Number</label>
                  <input
                    type="text"
                    value={editForm.phone}
                    onChange={(e) => setEditForm({ ...editForm, phone: e.target.value })}
                    style={{ width: "100%", padding: "8px 12px", border: "1px solid #D0D5DD", borderRadius: "8px", fontSize: "13px" }}
                    required
                  />
                </div>
                <div>
                  <label style={{ display: "block", fontSize: "12px", fontWeight: "600", color: "#344054", marginBottom: "4px" }}>WhatsApp</label>
                  <input
                    type="text"
                    value={editForm.whatsapp}
                    onChange={(e) => setEditForm({ ...editForm, whatsapp: e.target.value })}
                    style={{ width: "100%", padding: "8px 12px", border: "1px solid #D0D5DD", borderRadius: "8px", fontSize: "13px" }}
                  />
                </div>
              </div>

              <div>
                <label style={{ display: "block", fontSize: "12px", fontWeight: "600", color: "#344054", marginBottom: "4px" }}>Email Address</label>
                <input
                  type="email"
                  value={editForm.email}
                  onChange={(e) => setEditForm({ ...editForm, email: e.target.value })}
                  style={{ width: "100%", padding: "8px 12px", border: "1px solid #D0D5DD", borderRadius: "8px", fontSize: "13px" }}
                  required
                />
              </div>

              <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "12px" }}>
                <div>
                  <label style={{ display: "block", fontSize: "12px", fontWeight: "600", color: "#344054", marginBottom: "4px" }}>Role</label>
                  <select
                    value={editForm.role}
                    onChange={(e) => setEditForm({ ...editForm, role: e.target.value })}
                    style={{ width: "100%", padding: "8px 12px", border: "1px solid #D0D5DD", borderRadius: "8px", fontSize: "13px" }}
                  >
                    <option value="Volunteer">Volunteer</option>
                    <option value="Team Member">Team Member</option>
                    <option value="Booth Manager">Booth Manager</option>
                  </select>
                </div>
                <div>
                  <label style={{ display: "block", fontSize: "12px", fontWeight: "600", color: "#344054", marginBottom: "4px" }}>Status</label>
                  <select
                    value={editForm.status}
                    onChange={(e) => setEditForm({ ...editForm, status: e.target.value })}
                    style={{ width: "100%", padding: "8px 12px", border: "1px solid #D0D5DD", borderRadius: "8px", fontSize: "13px" }}
                  >
                    <option value="Active">Active</option>
                    <option value="On Leave">On Leave</option>
                    <option value="Inactive">Inactive</option>
                  </select>
                </div>
              </div>

              <div>
                <label style={{ display: "block", fontSize: "12px", fontWeight: "600", color: "#344054", marginBottom: "4px" }}>Team</label>
                <input
                  type="text"
                  value={editForm.team}
                  onChange={(e) => setEditForm({ ...editForm, team: e.target.value })}
                  style={{ width: "100%", padding: "8px 12px", border: "1px solid #D0D5DD", borderRadius: "8px", fontSize: "13px" }}
                />
              </div>

              <div style={{ display: "flex", justifyContent: "flex-end", gap: "10px", marginTop: "10px" }}>
                <button
                  type="button"
                  onClick={() => setEditModalOpen(false)}
                  style={{ padding: "8px 14px", border: "1px solid #D0D5DD", borderRadius: "8px", background: "#FFFFFF", cursor: "pointer", fontSize: "13px" }}
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  style={{ padding: "8px 16px", backgroundColor: "#2563EB", border: "none", borderRadius: "8px", color: "#FFFFFF", fontWeight: "600", cursor: "pointer", fontSize: "13px" }}
                >
                  Save Changes
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* ── MODAL: ADD NOTE ── */}
      {addNoteModalOpen && (
        <div
          style={{
            position: "fixed",
            inset: 0,
            backgroundColor: "rgba(0,0,0,0.5)",
            zIndex: 100,
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            padding: "16px",
          }}
          onClick={() => setAddNoteModalOpen(false)}
        >
          <div
            style={{
              backgroundColor: "#FFFFFF",
              borderRadius: "14px",
              width: "100%",
              maxWidth: "460px",
              boxShadow: "0 20px 40px rgba(0,0,0,0.2)",
              overflow: "hidden",
            }}
            onClick={(e) => e.stopPropagation()}
          >
            <div style={{ padding: "16px 20px", borderBottom: "1px solid #E4E7EC", display: "flex", alignItems: "center", justifyContent: "space-between" }}>
              <span style={{ fontSize: "16px", fontWeight: "700", color: "#101828" }}>Add Note / Remark</span>
              <button onClick={() => setAddNoteModalOpen(false)} style={{ border: "none", background: "none", cursor: "pointer", color: "#98A2B3" }}>
                <X style={{ width: "18px", height: "18px" }} />
              </button>
            </div>

            <form onSubmit={handleAddNote} style={{ padding: "20px", display: "flex", flexDirection: "column", gap: "14px" }}>
              <div>
                <label style={{ display: "block", fontSize: "12px", fontWeight: "600", color: "#344054", marginBottom: "6px" }}>Note Content</label>
                <textarea
                  rows={4}
                  placeholder="Enter observation, voter feedback, or performance notes..."
                  value={newNoteText}
                  onChange={(e) => setNewNoteText(e.target.value)}
                  style={{ width: "100%", padding: "10px", border: "1px solid #D0D5DD", borderRadius: "8px", fontSize: "13px", resize: "none" }}
                  required
                />
              </div>

              <div style={{ display: "flex", justifyContent: "flex-end", gap: "10px" }}>
                <button
                  type="button"
                  onClick={() => setAddNoteModalOpen(false)}
                  style={{ padding: "8px 14px", border: "1px solid #D0D5DD", borderRadius: "8px", background: "#FFFFFF", cursor: "pointer", fontSize: "13px" }}
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  style={{ padding: "8px 16px", backgroundColor: "#2563EB", border: "none", borderRadius: "8px", color: "#FFFFFF", fontWeight: "600", cursor: "pointer", fontSize: "13px" }}
                >
                  Post Note
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* ── MODAL: TASK DETAIL ── */}
      {selectedTaskModal && (
        <div
          style={{
            position: "fixed",
            inset: 0,
            backgroundColor: "rgba(0,0,0,0.5)",
            zIndex: 100,
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            padding: "16px",
          }}
          onClick={() => setSelectedTaskModal(null)}
        >
          <div
            style={{
              backgroundColor: "#FFFFFF",
              borderRadius: "14px",
              width: "100%",
              maxWidth: "480px",
              boxShadow: "0 20px 40px rgba(0,0,0,0.2)",
              padding: "24px",
            }}
            onClick={(e) => e.stopPropagation()}
          >
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: "16px" }}>
              <div>
                <span style={{ fontSize: "11px", fontWeight: "700", color: "#2563EB", textTransform: "uppercase" }}>{selectedTaskModal.id}</span>
                <h3 style={{ fontSize: "17px", fontWeight: "700", color: "#101828", margin: "2px 0 0" }}>{selectedTaskModal.task}</h3>
              </div>
              <button onClick={() => setSelectedTaskModal(null)} style={{ border: "none", background: "none", cursor: "pointer", color: "#98A2B3" }}>
                <X style={{ width: "18px", height: "18px" }} />
              </button>
            </div>

            <div style={{ display: "flex", flexDirection: "column", gap: "10px", fontSize: "13px", color: "#344054", backgroundColor: "#F9FAFB", padding: "14px", borderRadius: "8px" }}>
              <div><strong>Assigned Booth:</strong> Booth {selectedTaskModal.booth}</div>
              <div><strong>Due Date:</strong> {selectedTaskModal.dueDate}</div>
              <div><strong>Status:</strong> {selectedTaskModal.status}</div>
              <div><strong>Assigned To:</strong> {profile.name} ({profile.id})</div>
            </div>

            <div style={{ display: "flex", justifyContent: "flex-end", marginTop: "18px" }}>
              <button
                onClick={() => setSelectedTaskModal(null)}
                style={{ padding: "8px 16px", backgroundColor: "#2563EB", color: "#FFFFFF", border: "none", borderRadius: "8px", fontWeight: "600", cursor: "pointer" }}
              >
                Close
              </button>
            </div>
          </div>
        </div>
      )}

      {/* ── MODAL: MAP FULL PREVIEW ── */}
      {viewMapModalOpen && (
        <div
          style={{
            position: "fixed",
            inset: 0,
            backgroundColor: "rgba(0,0,0,0.6)",
            zIndex: 100,
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            padding: "20px",
          }}
          onClick={() => setViewMapModalOpen(false)}
        >
          <div
            style={{
              backgroundColor: "#FFFFFF",
              borderRadius: "14px",
              width: "100%",
              maxWidth: "760px",
              boxShadow: "0 24px 48px rgba(0,0,0,0.25)",
              overflow: "hidden",
            }}
            onClick={(e) => e.stopPropagation()}
          >
            <div style={{ padding: "16px 20px", borderBottom: "1px solid #E4E7EC", display: "flex", alignItems: "center", justifyContent: "space-between" }}>
              <div style={{ fontSize: "16px", fontWeight: "700", color: "#101828" }}>
                Location Activity Map (Last 7 Days) — {profile.name}
              </div>
              <button onClick={() => setViewMapModalOpen(false)} style={{ border: "none", background: "none", cursor: "pointer", color: "#98A2B3" }}>
                <X style={{ width: "18px", height: "18px" }} />
              </button>
            </div>

            <div style={{ height: "360px", backgroundColor: "#E8F1EC", position: "relative" }}>
              <svg viewBox="0 0 600 320" style={{ width: "100%", height: "100%" }}>
                <rect width="600" height="320" fill="#E8F1EC" />
                <path d="M 0 100 Q 160 80, 320 140 T 600 120" fill="none" stroke="#FFFFFF" strokeWidth="20" />
                <path d="M 0 100 Q 160 80, 320 140 T 600 120" fill="none" stroke="#D1D5DB" strokeWidth="2" />

                <path d="M 120 0 L 220 320" fill="none" stroke="#FFFFFF" strokeWidth="16" />
                <path d="M 120 0 L 220 320" fill="none" stroke="#D1D5DB" strokeWidth="2" />

                <path d="M 400 0 L 500 320" fill="none" stroke="#FFFFFF" strokeWidth="16" />
                <path d="M 400 0 L 500 320" fill="none" stroke="#D1D5DB" strokeWidth="2" />

                {/* Route */}
                <path
                  d="M 130 220 L 180 180 L 310 240 L 450 170 L 500 220"
                  fill="none"
                  stroke="#2563EB"
                  strokeWidth="5"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                />

                {/* Pins */}
                <g transform="translate(130, 220)">
                  <circle cx="0" cy="0" r="14" fill="#10B981" stroke="#FFFFFF" strokeWidth="3" />
                  <text x="18" y="5" fontSize="13" fontWeight="700" fill="#101828">Booth 102 (Govt. Senior Secondary)</text>
                </g>
                <g transform="translate(380, 95)">
                  <circle cx="0" cy="0" r="14" fill="#10B981" stroke="#FFFFFF" strokeWidth="3" />
                  <text x="18" y="5" fontSize="13" fontWeight="700" fill="#101828">Booth 101 (Govt. Primary School)</text>
                </g>
                <g transform="translate(500, 220)">
                  <circle cx="0" cy="0" r="14" fill="#F59E0B" stroke="#FFFFFF" strokeWidth="3" />
                  <text x="18" y="5" fontSize="13" fontWeight="700" fill="#101828">Booth 103 (Community Centre)</text>
                </g>
              </svg>
            </div>

            <div style={{ padding: "14px 20px", display: "flex", justifyContent: "flex-end" }}>
              <button
                onClick={() => setViewMapModalOpen(false)}
                style={{ padding: "8px 16px", backgroundColor: "#2563EB", color: "#FFFFFF", border: "none", borderRadius: "8px", fontWeight: "600", cursor: "pointer" }}
              >
                Close
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
