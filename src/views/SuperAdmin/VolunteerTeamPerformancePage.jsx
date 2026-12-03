"use client";

import React, { useState, useMemo, useEffect } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { useLayout } from "@/context/LayoutContext";
import { volunteersApi, teamsApi, usersApi } from "@/lib/api";
import {
  Users,
  UserCheck,
  ClipboardList,
  Clock,
  AlertTriangle,
  MapPin,
  Search,
  Calendar,
  ChevronDown,
  ChevronLeft,
  Download,
  MoreHorizontal,
  Eye,
  Check,
  X,
  Menu,
  Pencil,
  Trash2,
  Share2,
} from "lucide-react";

// ── Helpers ──────────────────────────────────────────────────────────────────
const nf = (n) => (n == null ? "0" : Number(n).toLocaleString("en-IN"));
const initials = (name) =>
  (name || "")
    .split(" ")
    .filter(Boolean)
    .slice(0, 2)
    .map((w) => w[0]?.toUpperCase())
    .join("");

// Small avatar that falls back to initials when there's no profile image
function Avatar({ src, name, size = 32 }) {
  if (src) {
    return <img src={src} alt={name} style={{ width: size, height: size, borderRadius: "50%", objectFit: "cover", flexShrink: 0 }} />;
  }
  return (
    <div style={{ width: size, height: size, borderRadius: "50%", background: "#E0E7FF", color: "#3730A3", display: "flex", alignItems: "center", justifyContent: "center", fontSize: size * 0.4, fontWeight: 700, flexShrink: 0 }}>
      {initials(name) || "?"}
    </div>
  );
}

const iconBtnStyle = (color) => ({
  border: "1px solid #E4E7EC",
  background: "#FFFFFF",
  cursor: "pointer",
  padding: "6px",
  borderRadius: "6px",
  color,
  display: "flex",
  alignItems: "center",
  justifyContent: "center",
});

// Dynamic multi-series line chart for the Team Activity Trend card
function TrendChart({ trend }) {
  const labels = trend?.labels || [];
  const series = trend?.series || {};
  const defs = [
    { key: "tasksCompleted", color: "#2563EB" },
    { key: "fieldVisits", color: "#10B981" },
    { key: "issuesReported", color: "#F59E0B" },
    { key: "meetingsAttended", color: "#8B5CF6" },
  ];
  const n = labels.length;
  const left = 40, right = 520, top = 20, bottom = 160;
  const allVals = defs.flatMap((d) => series[d.key] || []);
  const max = Math.max(1, ...allVals);
  const xAt = (i) => (n <= 1 ? left : left + (i / (n - 1)) * (right - left));
  const yAt = (val) => bottom - (val / max) * (bottom - top);

  if (!n) {
    return (
      <div style={{ width: "100%", height: "190px", display: "flex", alignItems: "center", justifyContent: "center", color: "#98A2B3", fontSize: 13 }}>
        No activity data for this period
      </div>
    );
  }

  const fmt = (iso) => {
    const d = new Date(iso);
    return d.toLocaleDateString("en-GB", { day: "numeric", month: "short" });
  };
  const tickIdx = [0, Math.floor(n / 4), Math.floor(n / 2), Math.floor((3 * n) / 4), n - 1].filter((v, i, a) => a.indexOf(v) === i);

  return (
    <div style={{ width: "100%", height: "190px" }}>
      <svg viewBox="0 0 540 180" style={{ width: "100%", height: "100%", overflow: "visible" }}>
        {[0, 0.25, 0.5, 0.75, 1].map((f, i) => (
          <line key={i} x1={left} y1={top + f * (bottom - top)} x2={right} y2={top + f * (bottom - top)} stroke={i === 4 ? "#E4E7EC" : "#F2F4F7"} strokeWidth="1" />
        ))}
        {[1, 0.75, 0.5, 0.25, 0].map((f, i) => (
          <text key={i} x="5" y={top + (1 - f) * (bottom - top) + 4} fontSize="10" fill="#98A2B3">{Math.round(max * f)}</text>
        ))}
        {tickIdx.map((i) => (
          <text key={i} x={xAt(i) - 12} y="176" fontSize="10" fill="#98A2B3">{fmt(labels[i])}</text>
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

function EditVolunteerModal({ vol, onClose, onSaved }) {
  const parts = (vol.name || "").trim().split(/\s+/);
  const [form, setForm] = useState({
    firstName: parts[0] || "",
    lastName: parts.slice(1).join(" ") || "",
    phone: vol.phone || "",
    role: (vol.role || "volunteer").toLowerCase(),
    availabilityStatus: vol.availabilityStatus || "available",
  });
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const set = (k, v) => setForm((p) => ({ ...p, [k]: v }));

  const handleSave = async () => {
    if (!form.firstName.trim() || !form.lastName.trim()) {
      setError("First name and last name are required");
      return;
    }
    setSaving(true);
    const res = await usersApi.update(vol.id, form);
    setSaving(false);
    if (res.success) onSaved();
    else setError(res.message || "Failed to save");
  };

  const inputSt = { width: "100%", border: "1px solid #D0D5DD", borderRadius: "8px", padding: "8px 12px", fontSize: "14px", outline: "none", boxSizing: "border-box", color: "#101828" };
  const selSt = { ...inputSt, background: "#fff", cursor: "pointer" };
  const labelSt = { fontSize: "13px", fontWeight: "500", color: "#344054", display: "block", marginBottom: "6px" };

  return (
    <div style={{ position: "fixed", inset: 0, background: "rgba(16,24,40,0.45)", zIndex: 1200, display: "flex", alignItems: "center", justifyContent: "center", padding: "16px" }}>
      <div style={{ background: "#fff", borderRadius: "12px", padding: "24px", width: "100%", maxWidth: "460px", boxShadow: "0 8px 32px rgba(16,24,40,0.18)" }}>
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: "20px" }}>
          <span style={{ fontSize: "17px", fontWeight: "700", color: "#101828" }}>Edit Volunteer</span>
          <button onClick={onClose} style={{ background: "none", border: "none", cursor: "pointer", color: "#667085", padding: "4px", display: "flex" }}>
            <X style={{ width: 18, height: 18 }} />
          </button>
        </div>
        {error && (
          <div style={{ background: "#FEF3F2", border: "1px solid #FECDCA", borderRadius: "8px", padding: "10px 14px", color: "#B42318", fontSize: "13px", marginBottom: "16px" }}>
            {error}
          </div>
        )}
        <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "12px 16px" }}>
          <div>
            <label style={labelSt}>First Name</label>
            <input style={inputSt} value={form.firstName} onChange={(e) => set("firstName", e.target.value)} />
          </div>
          <div>
            <label style={labelSt}>Last Name</label>
            <input style={inputSt} value={form.lastName} onChange={(e) => set("lastName", e.target.value)} />
          </div>
          <div style={{ gridColumn: "1 / -1" }}>
            <label style={labelSt}>Phone</label>
            <input style={inputSt} type="tel" value={form.phone} onChange={(e) => set("phone", e.target.value)} />
          </div>
          <div>
            <label style={labelSt}>Role</label>
            <select style={selSt} value={form.role} onChange={(e) => set("role", e.target.value)}>
              <option value="volunteer">Volunteer</option>
              <option value="manager">Manager</option>
              <option value="superadmin">Super Admin</option>
            </select>
          </div>
          <div>
            <label style={labelSt}>Availability</label>
            <select style={selSt} value={form.availabilityStatus} onChange={(e) => set("availabilityStatus", e.target.value)}>
              <option value="available">Available</option>
              <option value="on-leave">On Leave</option>
              <option value="unavailable">Unavailable</option>
            </select>
          </div>
        </div>
        <div style={{ display: "flex", gap: "10px", justifyContent: "flex-end", marginTop: "20px" }}>
          <button onClick={onClose} style={{ padding: "8px 16px", borderRadius: "8px", border: "1px solid #D0D5DD", background: "none", cursor: "pointer", fontSize: "14px", color: "#344054" }}>
            Cancel
          </button>
          <button onClick={handleSave} disabled={saving} style={{ padding: "8px 20px", borderRadius: "8px", border: "none", backgroundColor: "#021A32", color: "#fff", fontSize: "14px", fontWeight: "600", cursor: saving ? "not-allowed" : "pointer", opacity: saving ? 0.7 : 1 }}>
            {saving ? "Saving…" : "Save"}
          </button>
        </div>
      </div>
    </div>
  );
}

export default function VolunteerTeamPerformancePage() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const teamId = searchParams.get("teamId") || null;
  const { toggleSidebar, isMobile } = useLayout();

  // ── Live data ──
  const [summary, setSummary] = useState(null);
  const [topPerformers, setTopPerformers] = useState([]);
  const [boothActivity, setBoothActivity] = useState([]);
  const [volunteers, setVolunteers] = useState([]);
  const [trend, setTrend] = useState(null);
  const [teamName, setTeamName] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let alive = true;
    const scope = teamId ? { teamId } : {};
    (async () => {
      setLoading(true);
      try {
        const [s, t, b, l, tr] = await Promise.all([
          volunteersApi.perfSummary(scope),
          volunteersApi.perfTop({ limit: 5, ...scope }),
          volunteersApi.perfByBooth(scope),
          volunteersApi.perfList(scope),
          volunteersApi.perfTrend({ days: 30, ...scope }),
        ]);
        if (!alive) return;
        setSummary(s?.data || null);
        setTeamName(s?.data?.team?.name || null);
        setTopPerformers(t?.data?.performers || []);
        setBoothActivity(b?.data?.booths || []);
        setVolunteers(l?.data?.volunteers || []);
        setTrend(tr?.data || null);
      } catch (e) {
        if (alive) { setSummary(null); setTopPerformers([]); setBoothActivity([]); setVolunteers([]); setTrend(null); }
      } finally {
        if (alive) setLoading(false);
      }
    })();
    return () => { alive = false; };
  }, [teamId]);

  // Derived display object mirroring the old SUMMARY_STATS shape
  const v = summary?.volunteers || {};
  const tk = summary?.tasks || {};
  const bo = summary?.booths || {};
  const SUMMARY_STATS = {
    totalVolunteers: nf(v.total),
    activeVolunteers: nf(v.active),
    inactiveVolunteers: nf(v.inactive),
    onLeave: nf(v.onLeave),
    activeThisMonth: nf(v.activeThisMonth),
    activityRate: `${v.activityRate ?? 0}%`,
    tasksAssigned: nf(tk.assigned),
    tasksCompleted: nf(tk.completed),
    tasksCompletedPct: `${tk.completedPct ?? 0}%`,
    pendingTasks: nf(tk.pending),
    pendingPct: `${tk.pendingPct ?? 0}%`,
    overdueTasks: nf(tk.overdue),
    overduePct: `${tk.overduePct ?? 0}%`,
    boothsCovered: nf(bo.total),
    boothsActive: nf(bo.active),
    boothsNoTeam: nf(bo.noTeam),
  };
  const TOP_PERFORMERS = topPerformers.map((p) => ({ ...p, completion: `${p.completion}%`, activityPct: p.completion }));
  const ZONE_ACTIVITY = boothActivity;
  const VOLUNTEERS_LIST = volunteers;

  const [editTarget, setEditTarget] = useState(null);

  // Filters & Search
  const [dateRange, setDateRange] = useState("1 Oct 2024 - 31 Oct 2024");
  const [selectedZone, setSelectedZone] = useState("All Zones");
  const [selectedBooth, setSelectedBooth] = useState("All Booths");
  const [trendGranularity, setTrendGranularity] = useState("Daily");
  const [searchQuery, setSearchQuery] = useState("");
  const [roleFilter, setRoleFilter] = useState("All Roles");
  const [statusFilter, setStatusFilter] = useState("All Status");
  const [selectedVolunteers, setSelectedVolunteers] = useState([]);

  // Dropdown states
  const [dateOpen, setDateOpen] = useState(false);
  const [zoneOpen, setZoneOpen] = useState(false);
  const [boothOpen, setBoothOpen] = useState(false);
  const [trendOpen, setTrendOpen] = useState(false);

  // Filtered Volunteers
  const filteredVolunteers = useMemo(() => {
    return VOLUNTEERS_LIST.filter((vol) => {
      const q = searchQuery.toLowerCase().trim();
      const matchesSearch =
        !q ||
        (vol.name || "").toLowerCase().includes(q) ||
        (vol.role || "").toLowerCase().includes(q) ||
        (vol.booths || "").toLowerCase().includes(q);

      const matchesRole = roleFilter === "All Roles" || vol.role === roleFilter;
      const matchesStatus = statusFilter === "All Status" || vol.status === statusFilter;

      return matchesSearch && matchesRole && matchesStatus;
    });
  }, [searchQuery, roleFilter, statusFilter, VOLUNTEERS_LIST]);

  const handleSelectAll = (e) => {
    if (e.target.checked) {
      setSelectedVolunteers(filteredVolunteers.map((v) => v.id));
    } else {
      setSelectedVolunteers([]);
    }
  };

  const handleSelectOne = (id) => {
    setSelectedVolunteers((prev) =>
      prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id]
    );
  };

  const onDeleteVolunteer = async (vol) => {
    const tId = vol.teamId || teamId;
    if (!tId) {
      window.alert(`${vol.name} is not assigned to any team.`);
      return;
    }
    if (!window.confirm(`Remove ${vol.name} from their team? Their user account stays intact.`)) return;
    try {
      await teamsApi.removeMember(tId, vol.id);
      setVolunteers((prev) => prev.filter((v) => v.id !== vol.id));
    } catch (e) {
      window.alert("Could not remove: " + (e?.message || "unknown error"));
    }
  };

  const handleExport = () => {
    const headers = [
      "Name",
      "Role",
      "Booths",
      "Tasks Assigned",
      "Completed",
      "Pending",
      "Attendance",
      "Last Activity",
      "Status",
    ];
    const rows = filteredVolunteers.map((v) => [
      `"${v.name}"`,
      `"${v.role}"`,
      `"${v.booths}"`,
      v.tasksAssigned,
      v.completed,
      v.pending,
      `"${v.attendance}"`,
      `"${v.lastActivity || ""}"`,
      `"${v.status}"`,
    ]);

    const csvContent = "data:text/csv;charset=utf-8," + [headers.join(","), ...rows.map((r) => r.join(","))].join("\n");
    const encodedUri = encodeURI(csvContent);
    const link = document.createElement("a");
    link.setAttribute("href", encodedUri);
    link.setAttribute("download", `volunteers_report_${Date.now()}.csv`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  return (
    <div style={{ backgroundColor: "#F7F9FC", minHeight: "100vh", padding: isMobile ? "14px 12px 36px" : "20px 28px 40px" }}>
      {/* ── TOP HEADER BAR ── */}
      <div
        style={{
          display: "flex",
          flexDirection: isMobile ? "column" : "row",
          alignItems: isMobile ? "flex-start" : "center",
          justifyContent: "space-between",
          gap: "14px",
          marginBottom: "20px",
        }}
      >
        <div style={{ display: "flex", alignItems: "center", gap: "12px" }}>
          {isMobile && (
            <button
              onClick={toggleSidebar}
              style={{
                border: "1px solid #D0D5DD",
                background: "#FFFFFF",
                borderRadius: "8px",
                padding: "8px",
                display: "flex",
                alignItems: "center",
                justifyContent: "center",
                cursor: "pointer",
                color: "#182230",
              }}
              aria-label="Toggle menu"
            >
              <Menu style={{ width: "18px", height: "18px" }} />
            </button>
          )}
          <div>
            <Link
              href="/SuperAdmin/users"
              style={{
                display: "inline-flex",
                alignItems: "center",
                gap: "4px",
                textDecoration: "none",
                color: "#344054",
                fontSize: "13px",
                fontWeight: "600",
                marginBottom: "4px",
              }}
            >
              <ChevronLeft style={{ width: "15px", height: "15px" }} />
              <span>{teamId ? "Teams" : "Users"}</span>
            </Link>
            <h1 style={{ fontSize: isMobile ? "20px" : "22px", fontWeight: "700", color: "#101828", margin: 0, lineHeight: 1.25 }}>
              {teamId ? (teamName ? `${teamName} — Performance` : "Team Performance") : "Volunteer & Team Performance"}
            </h1>
            <p style={{ fontSize: "13px", color: "#667085", margin: "2px 0 0", lineHeight: 1.3 }}>
              {teamId ? "Team view · Qadian Constituency" : "All teams · Qadian Constituency"}
            </p>
          </div>
        </div>

      </div>

      {/* ── ROW OF 6 KPI SUMMARY CARDS ── */}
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
        {/* Card 1: Total Volunteers */}
        <div style={{ backgroundColor: "#FFFFFF", borderRadius: "12px", border: "1px solid #E4E7EC", padding: "16px", display: "flex", flexDirection: "column", justifyContent: "space-between" }}>
          <div>
            <div style={{ width: "36px", height: "36px", borderRadius: "10px", backgroundColor: "#2563EB", display: "flex", alignItems: "center", justifyContent: "center", marginBottom: "12px" }}>
              <Users style={{ width: "18px", height: "18px", color: "#FFFFFF" }} />
            </div>
            <div style={{ fontSize: "24px", fontWeight: "700", color: "#101828", lineHeight: 1 }}>{SUMMARY_STATS.totalVolunteers}</div>
            <div style={{ fontSize: "12px", color: "#667085", marginTop: "4px" }}>Total Volunteers</div>
          </div>
          <div style={{ display: "flex", alignItems: "center", gap: "10px", marginTop: "12px", fontSize: "11px", fontWeight: "600" }}>
            <span style={{ color: "#10B981" }}>{SUMMARY_STATS.activeVolunteers} Active</span>
            <span style={{ color: "#EF4444" }}>{SUMMARY_STATS.inactiveVolunteers} Inactive</span>
          </div>
        </div>

        {/* Card 2: Active This Month */}
        <div style={{ backgroundColor: "#FFFFFF", borderRadius: "12px", border: "1px solid #E4E7EC", padding: "16px", display: "flex", flexDirection: "column", justifyContent: "space-between" }}>
          <div>
            <div style={{ width: "36px", height: "36px", borderRadius: "10px", backgroundColor: "#10B981", display: "flex", alignItems: "center", justifyContent: "center", marginBottom: "12px" }}>
              <UserCheck style={{ width: "18px", height: "18px", color: "#FFFFFF" }} />
            </div>
            <div style={{ fontSize: "24px", fontWeight: "700", color: "#101828", lineHeight: 1 }}>{SUMMARY_STATS.activeThisMonth}</div>
            <div style={{ fontSize: "12px", color: "#667085", marginTop: "4px" }}>Active This Month</div>
          </div>
          <div style={{ marginTop: "12px" }}>
            <div style={{ fontSize: "11px", fontWeight: "600", color: "#10B981", marginBottom: "4px" }}>{SUMMARY_STATS.activityRate} Activity Rate</div>
            <div style={{ height: "4px", backgroundColor: "#E5E7EB", borderRadius: "999px", overflow: "hidden" }}>
              <div style={{ width: SUMMARY_STATS.activityRate, height: "100%", backgroundColor: "#10B981", borderRadius: "999px" }} />
            </div>
          </div>
        </div>

        {/* Card 3: Tasks Assigned */}
        <div style={{ backgroundColor: "#FFFFFF", borderRadius: "12px", border: "1px solid #E4E7EC", padding: "16px", display: "flex", flexDirection: "column", justifyContent: "space-between" }}>
          <div>
            <div style={{ width: "36px", height: "36px", borderRadius: "10px", backgroundColor: "#8B5CF6", display: "flex", alignItems: "center", justifyContent: "center", marginBottom: "12px" }}>
              <ClipboardList style={{ width: "18px", height: "18px", color: "#FFFFFF" }} />
            </div>
            <div style={{ fontSize: "24px", fontWeight: "700", color: "#101828", lineHeight: 1 }}>{SUMMARY_STATS.tasksAssigned}</div>
            <div style={{ fontSize: "12px", color: "#667085", marginTop: "4px" }}>Tasks Assigned</div>
          </div>
          <div style={{ marginTop: "12px" }}>
            <div style={{ fontSize: "11px", fontWeight: "600", color: "#8B5CF6", marginBottom: "4px" }}>
              {SUMMARY_STATS.tasksCompleted} Completed ({SUMMARY_STATS.tasksCompletedPct})
            </div>
            <div style={{ height: "4px", backgroundColor: "#E5E7EB", borderRadius: "999px", overflow: "hidden" }}>
              <div style={{ width: SUMMARY_STATS.tasksCompletedPct, height: "100%", backgroundColor: "#8B5CF6", borderRadius: "999px" }} />
            </div>
          </div>
        </div>

        {/* Card 4: Pending Tasks */}
        <div style={{ backgroundColor: "#FFFFFF", borderRadius: "12px", border: "1px solid #E4E7EC", padding: "16px", display: "flex", flexDirection: "column", justifyContent: "space-between" }}>
          <div>
            <div style={{ width: "36px", height: "36px", borderRadius: "10px", backgroundColor: "#F59E0B", display: "flex", alignItems: "center", justifyContent: "center", marginBottom: "12px" }}>
              <Clock style={{ width: "18px", height: "18px", color: "#FFFFFF" }} />
            </div>
            <div style={{ fontSize: "24px", fontWeight: "700", color: "#101828", lineHeight: 1 }}>{SUMMARY_STATS.pendingTasks}</div>
            <div style={{ fontSize: "12px", color: "#667085", marginTop: "4px" }}>Pending Tasks</div>
          </div>
          <div style={{ marginTop: "12px" }}>
            <div style={{ fontSize: "11px", fontWeight: "600", color: "#F59E0B", marginBottom: "4px" }}>{SUMMARY_STATS.pendingPct} Pending</div>
            <div style={{ height: "4px", backgroundColor: "#E5E7EB", borderRadius: "999px", overflow: "hidden" }}>
              <div style={{ width: SUMMARY_STATS.pendingPct, height: "100%", backgroundColor: "#F59E0B", borderRadius: "999px" }} />
            </div>
          </div>
        </div>

        {/* Card 5: Overdue Tasks */}
        <div style={{ backgroundColor: "#FFFFFF", borderRadius: "12px", border: "1px solid #E4E7EC", padding: "16px", display: "flex", flexDirection: "column", justifyContent: "space-between" }}>
          <div>
            <div style={{ width: "36px", height: "36px", borderRadius: "10px", backgroundColor: "#EF4444", display: "flex", alignItems: "center", justifyContent: "center", marginBottom: "12px" }}>
              <AlertTriangle style={{ width: "18px", height: "18px", color: "#FFFFFF" }} />
            </div>
            <div style={{ fontSize: "24px", fontWeight: "700", color: "#101828", lineHeight: 1 }}>{SUMMARY_STATS.overdueTasks}</div>
            <div style={{ fontSize: "12px", color: "#667085", marginTop: "4px" }}>Overdue Tasks</div>
          </div>
          <div style={{ marginTop: "12px" }}>
            <div style={{ fontSize: "11px", fontWeight: "600", color: "#EF4444" }}>{SUMMARY_STATS.overduePct}</div>
          </div>
        </div>

        {/* Card 6: Booths Covered */}
        <div style={{ backgroundColor: "#FFFFFF", borderRadius: "12px", border: "1px solid #E4E7EC", padding: "16px", display: "flex", flexDirection: "column", justifyContent: "space-between" }}>
          <div>
            <div style={{ width: "36px", height: "36px", borderRadius: "10px", backgroundColor: "#06B6D4", display: "flex", alignItems: "center", justifyContent: "center", marginBottom: "12px" }}>
              <MapPin style={{ width: "18px", height: "18px", color: "#FFFFFF" }} />
            </div>
            <div style={{ fontSize: "24px", fontWeight: "700", color: "#101828", lineHeight: 1 }}>{SUMMARY_STATS.boothsCovered}</div>
            <div style={{ fontSize: "12px", color: "#667085", marginTop: "4px" }}>Booths Covered</div>
          </div>
          <div style={{ marginTop: "12px" }}>
            <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", fontSize: "11px", fontWeight: "600", marginBottom: "4px" }}>
              <span style={{ color: "#10B981" }}>{SUMMARY_STATS.boothsActive} Active</span>
              <span style={{ color: "#EF4444" }}>{SUMMARY_STATS.boothsNoTeam} No Team</span>
            </div>
            <div style={{ height: "4px", backgroundColor: "#EF4444", borderRadius: "999px", overflow: "hidden", display: "flex" }}>
              <div style={{ width: "93.4%", height: "100%", backgroundColor: "#10B981" }} />
            </div>
          </div>
        </div>
      </div>

      {/* ── MIDDLE ROW: TEAM ACTIVITY TREND, VOLUNTEER STATUS, TASK COMPLETION RATE ── */}
      <div
        style={{
          display: "grid",
          gridTemplateColumns: isMobile ? "1fr" : "1.8fr 1.1fr 1.1fr",
          gap: "14px",
          marginBottom: "16px",
        }}
      >
        {/* 1. Team Activity Trend */}
        <div style={{ backgroundColor: "#FFFFFF", borderRadius: "12px", border: "1px solid #E4E7EC", padding: "18px 20px" }}>
          <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", marginBottom: "12px" }}>
            <span style={{ fontSize: "15px", fontWeight: "700", color: "#101828" }}>Team Activity Trend</span>
            <div style={{ position: "relative" }}>
              <button
                onClick={() => setTrendOpen((p) => !p)}
                style={{
                  display: "flex",
                  alignItems: "center",
                  gap: "6px",
                  padding: "4px 10px",
                  backgroundColor: "#FFFFFF",
                  border: "1px solid #D0D5DD",
                  borderRadius: "6px",
                  fontSize: "12px",
                  fontWeight: "500",
                  color: "#344054",
                  cursor: "pointer",
                }}
              >
                <span>{trendGranularity}</span>
                <ChevronDown style={{ width: "12px", height: "12px", color: "#667085" }} />
              </button>
              {trendOpen && (
                <div
                  style={{
                    position: "absolute",
                    right: 0,
                    top: "calc(100% + 4px)",
                    backgroundColor: "#FFFFFF",
                    border: "1px solid #E4E7EC",
                    borderRadius: "6px",
                    boxShadow: "0 4px 12px rgba(0,0,0,0.1)",
                    zIndex: 20,
                    minWidth: "100px",
                  }}
                >
                  {["Daily", "Weekly", "Monthly"].map((g) => (
                    <button
                      key={g}
                      onClick={() => {
                        setTrendGranularity(g);
                        setTrendOpen(false);
                      }}
                      style={{
                        display: "block",
                        width: "100%",
                        textAlign: "left",
                        padding: "6px 12px",
                        fontSize: "12px",
                        border: "none",
                        backgroundColor: trendGranularity === g ? "#EFF8FF" : "transparent",
                        color: trendGranularity === g ? "#175CD3" : "#344054",
                        cursor: "pointer",
                      }}
                    >
                      {g}
                    </button>
                  ))}
                </div>
              )}
            </div>
          </div>

          {/* Legends */}
          <div style={{ display: "flex", alignItems: "center", flexWrap: "wrap", gap: "16px", marginBottom: "14px", fontSize: "12px", color: "#475467" }}>
            <div style={{ display: "flex", alignItems: "center", gap: "6px" }}>
              <span style={{ width: "8px", height: "8px", borderRadius: "50%", backgroundColor: "#2563EB" }} />
              <span>Tasks Completed</span>
            </div>
            <div style={{ display: "flex", alignItems: "center", gap: "6px" }}>
              <span style={{ width: "8px", height: "8px", borderRadius: "50%", backgroundColor: "#10B981" }} />
              <span>Field Visits</span>
            </div>
            <div style={{ display: "flex", alignItems: "center", gap: "6px" }}>
              <span style={{ width: "8px", height: "8px", borderRadius: "50%", backgroundColor: "#F59E0B" }} />
              <span>Issues Reported</span>
            </div>
            <div style={{ display: "flex", alignItems: "center", gap: "6px" }}>
              <span style={{ width: "8px", height: "8px", borderRadius: "50%", backgroundColor: "#8B5CF6" }} />
              <span>Meetings Attended</span>
            </div>
          </div>

          {/* Dynamic Line Graph */}
          <TrendChart trend={trend} />
        </div>

        {/* 2. Volunteer Status (Donut Chart) */}
        <div style={{ backgroundColor: "#FFFFFF", borderRadius: "12px", border: "1px solid #E4E7EC", padding: "18px 20px" }}>
          <div style={{ fontSize: "15px", fontWeight: "700", color: "#101828", marginBottom: "16px" }}>Volunteer Status</div>
          <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", gap: "10px" }}>
            {/* SVG Donut */}
            <div style={{ position: "relative", width: "130px", height: "130px", flexShrink: 0 }}>
              <svg viewBox="0 0 36 36" style={{ width: "100%", height: "100%", transform: "rotate(-90deg)" }}>
                {/* Background Ring */}
                <circle cx="18" cy="18" r="14" fill="none" stroke="#F2F4F7" strokeWidth="4.5" />
                {/* Active - Green */}
                <circle
                  cx="18" cy="18" r="14" fill="none" stroke="#10B981" strokeWidth="4.5"
                  strokeDasharray={`${v.total ? (v.active / v.total) * 100 : 0} 100`}
                  strokeDashoffset="0"
                />
                {/* Inactive - Red */}
                <circle
                  cx="18" cy="18" r="14" fill="none" stroke="#EF4444" strokeWidth="4.5"
                  strokeDasharray={`${v.total ? (v.inactive / v.total) * 100 : 0} 100`}
                  strokeDashoffset={`${v.total ? -((v.active / v.total) * 100) : 0}`}
                />
                {/* On Leave - Amber */}
                <circle
                  cx="18" cy="18" r="14" fill="none" stroke="#F59E0B" strokeWidth="4.5"
                  strokeDasharray={`${v.total ? (v.onLeave / v.total) * 100 : 0} 100`}
                  strokeDashoffset={`${v.total ? -(((v.active + v.inactive) / v.total) * 100) : 0}`}
                />
              </svg>
              <div
                style={{
                  position: "absolute",
                  inset: 0,
                  display: "flex",
                  flexDirection: "column",
                  alignItems: "center",
                  justifyContent: "center",
                  pointerEvents: "none",
                }}
              >
                <div style={{ fontSize: "17px", fontWeight: "700", color: "#101828", lineHeight: 1 }}>{SUMMARY_STATS.totalVolunteers}</div>
                <div style={{ fontSize: "11px", color: "#667085", marginTop: "2px" }}>Volunteers</div>
              </div>
            </div>

            {/* Legend */}
            <div style={{ display: "flex", flexDirection: "column", gap: "10px", fontSize: "12px", minWidth: 0, flex: 1 }}>
              <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", gap: "6px" }}>
                <div style={{ display: "flex", alignItems: "center", gap: "6px" }}>
                  <span style={{ width: "8px", height: "8px", borderRadius: "50%", backgroundColor: "#10B981", flexShrink: 0 }} />
                  <span style={{ color: "#344054" }}>Active</span>
                </div>
                <span style={{ fontWeight: "600", color: "#101828", whiteSpace: "nowrap" }}>{SUMMARY_STATS.activeVolunteers} ({v.total ? Math.round((v.active / v.total) * 100) : 0}%)</span>
              </div>
              <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", gap: "6px" }}>
                <div style={{ display: "flex", alignItems: "center", gap: "6px" }}>
                  <span style={{ width: "8px", height: "8px", borderRadius: "50%", backgroundColor: "#F59E0B", flexShrink: 0 }} />
                  <span style={{ color: "#344054" }}>On Leave</span>
                </div>
                <span style={{ fontWeight: "600", color: "#101828", whiteSpace: "nowrap" }}>{SUMMARY_STATS.onLeave} ({v.total ? Math.round((v.onLeave / v.total) * 100) : 0}%)</span>
              </div>
              <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", gap: "6px" }}>
                <div style={{ display: "flex", alignItems: "center", gap: "6px" }}>
                  <span style={{ width: "8px", height: "8px", borderRadius: "50%", backgroundColor: "#EF4444", flexShrink: 0 }} />
                  <span style={{ color: "#344054" }}>Inactive</span>
                </div>
                <span style={{ fontWeight: "600", color: "#101828", whiteSpace: "nowrap" }}>{SUMMARY_STATS.inactiveVolunteers} ({v.total ? Math.round((v.inactive / v.total) * 100) : 0}%)</span>
              </div>
            </div>
          </div>
        </div>

        {/* 3. Task Completion Rate (Radial Progress) */}
        <div style={{ backgroundColor: "#FFFFFF", borderRadius: "12px", border: "1px solid #E4E7EC", padding: "18px 20px" }}>
          <div style={{ fontSize: "15px", fontWeight: "700", color: "#101828", marginBottom: "16px" }}>Task Completion Rate</div>
          <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", gap: "12px" }}>
            {/* SVG Ring Progress */}
            <div style={{ position: "relative", width: "130px", height: "130px", flexShrink: 0 }}>
              <svg viewBox="0 0 36 36" style={{ width: "100%", height: "100%", transform: "rotate(-90deg)" }}>
                <circle cx="18" cy="18" r="14" fill="none" stroke="#E5E7EB" strokeWidth="3.8" />
                <circle
                  cx="18"
                  cy="18"
                  r="14"
                  fill="none"
                  stroke="#2563EB"
                  strokeWidth="3.8"
                  strokeDasharray={`${tk.completedPct ?? 0} 100`}
                  strokeLinecap="round"
                />
              </svg>
              <div
                style={{
                  position: "absolute",
                  inset: 0,
                  display: "flex",
                  flexDirection: "column",
                  alignItems: "center",
                  justifyContent: "center",
                  pointerEvents: "none",
                }}
              >
                <div style={{ fontSize: "20px", fontWeight: "700", color: "#101828", lineHeight: 1 }}>{SUMMARY_STATS.tasksCompletedPct}</div>
                <div style={{ fontSize: "10px", color: "#667085", marginTop: "3px" }}>Tasks Completed</div>
              </div>
            </div>

            {/* Stats */}
            <div style={{ display: "flex", flexDirection: "column", gap: "10px", fontSize: "12px", flex: 1 }}>
              <div>
                <div style={{ fontSize: "16px", fontWeight: "700", color: "#101828", lineHeight: 1.1 }}>{SUMMARY_STATS.tasksAssigned}</div>
                <div style={{ fontSize: "11px", color: "#667085" }}>Assigned</div>
              </div>
              <div>
                <div style={{ fontSize: "16px", fontWeight: "700", color: "#101828", lineHeight: 1.1 }}>{SUMMARY_STATS.tasksCompleted}</div>
                <div style={{ fontSize: "11px", color: "#667085" }}>Completed</div>
              </div>
              <div>
                <div style={{ fontSize: "16px", fontWeight: "700", color: "#101828", lineHeight: 1.1 }}>{SUMMARY_STATS.pendingTasks}</div>
                <div style={{ fontSize: "11px", color: "#667085" }}>Pending</div>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* ── ROW 3: TOP PERFORMERS, ACTIVITY BY ZONE, BOOTH COVERAGE ── */}
      <div
        style={{
          display: "grid",
          gridTemplateColumns: isMobile ? "1fr" : "1.3fr 1.3fr 1fr",
          gap: "14px",
          marginBottom: "16px",
        }}
      >
        {/* Card 1: Top Performing Volunteers */}
        <div style={{ backgroundColor: "#FFFFFF", borderRadius: "12px", border: "1px solid #E4E7EC", padding: "18px 20px" }}>
          <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", marginBottom: "12px" }}>
            <span style={{ fontSize: "15px", fontWeight: "700", color: "#101828" }}>Top Performing Volunteers</span>
            <button
              onClick={() => {
                document.getElementById("volunteer-list-section")?.scrollIntoView({ behavior: "smooth" });
              }}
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
                  <th style={{ padding: "6px 8px", fontWeight: "600" }}>Name</th>
                  <th style={{ padding: "6px 8px", fontWeight: "600" }}>Role</th>
                  <th style={{ padding: "6px 8px", fontWeight: "600" }}>Booths</th>
                  <th style={{ padding: "6px 8px", fontWeight: "600" }}>Tasks</th>
                  <th style={{ padding: "6px 8px", fontWeight: "600" }}>Completion</th>
                  <th style={{ padding: "6px 8px", fontWeight: "600" }}>Activity</th>
                </tr>
              </thead>
              <tbody>
                {TOP_PERFORMERS.length === 0 && (
                  <tr><td colSpan={7} style={{ padding: "20px", textAlign: "center", color: "#98A2B3" }}>{loading ? "Loading…" : "No data yet"}</td></tr>
                )}
                {TOP_PERFORMERS.map((tp) => (
                  <tr
                    key={tp.id}
                    onClick={() => router.push(`/SuperAdmin/teams-volunteers/${tp.id}`)}
                    style={{ borderBottom: "1px solid #F9FAFB", cursor: "pointer", transition: "background-color 0.1s" }}
                    onMouseEnter={(e) => (e.currentTarget.style.backgroundColor = "#F9FAFB")}
                    onMouseLeave={(e) => (e.currentTarget.style.backgroundColor = "transparent")}
                  >
                    <td style={{ padding: "8px", color: "#667085" }}>{tp.num}</td>
                    <td style={{ padding: "8px", fontWeight: "600", color: "#101828" }}>
                      <div style={{ display: "flex", alignItems: "center", gap: "8px" }}>
                        <Avatar src={tp.avatar} name={tp.name} size={24} />
                        <span style={{ color: "#101828" }}>{tp.name}</span>
                      </div>
                    </td>
                    <td style={{ padding: "8px", color: "#475467" }}>{tp.role}</td>
                    <td style={{ padding: "8px", color: "#475467" }}>{tp.booths}</td>
                    <td style={{ padding: "8px", color: "#475467" }}>{tp.tasks}</td>
                    <td style={{ padding: "8px", fontWeight: "600", color: "#101828" }}>{tp.completion}</td>
                    <td style={{ padding: "8px", width: "70px" }}>
                      <div style={{ height: "6px", width: "100%", backgroundColor: "#E5E7EB", borderRadius: "999px", overflow: "hidden" }}>
                        <div style={{ width: `${tp.activityPct}%`, height: "100%", backgroundColor: "#10B981", borderRadius: "999px" }} />
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>

        {/* Card 2: Activity by Booth */}
        <div style={{ backgroundColor: "#FFFFFF", borderRadius: "12px", border: "1px solid #E4E7EC", padding: "18px 20px" }}>
          <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", marginBottom: "12px" }}>
            <span style={{ fontSize: "15px", fontWeight: "700", color: "#101828" }}>Activity by Booth</span>
          </div>

          <div style={{ overflowX: "auto", maxHeight: "260px", overflowY: "auto" }}>
            <table style={{ width: "100%", borderCollapse: "collapse", fontSize: "12px" }}>
              <thead>
                <tr style={{ borderBottom: "1px solid #F2F4F7", textAlign: "left", color: "#667085" }}>
                  <th style={{ padding: "6px 8px", fontWeight: "600" }}>Booth</th>
                  <th style={{ padding: "6px 8px", fontWeight: "600" }}>Volunteers</th>
                  <th style={{ padding: "6px 8px", fontWeight: "600" }}>Active</th>
                  <th style={{ padding: "6px 8px", fontWeight: "600" }}>Tasks</th>
                  <th style={{ padding: "6px 8px", fontWeight: "600" }}>Completion</th>
                </tr>
              </thead>
              <tbody>
                {ZONE_ACTIVITY.length === 0 && (
                  <tr><td colSpan={5} style={{ padding: "20px", textAlign: "center", color: "#98A2B3" }}>{loading ? "Loading…" : "No booth activity yet"}</td></tr>
                )}
                {ZONE_ACTIVITY.map((z) => (
                  <tr key={z.boothId} style={{ borderBottom: "1px solid #F9FAFB" }}>
                    <td style={{ padding: "8px", fontWeight: "600", color: "#101828" }}>{z.booth}</td>
                    <td style={{ padding: "8px", color: "#475467" }}>{z.volunteers}</td>
                    <td style={{ padding: "8px", color: "#475467" }}>{z.active}</td>
                    <td style={{ padding: "8px", color: "#475467" }}>{z.tasks}</td>
                    <td style={{ padding: "8px", width: "90px" }}>
                      <div style={{ height: "6px", width: "100%", backgroundColor: "#E5E7EB", borderRadius: "999px", overflow: "hidden" }}>
                        <div style={{ width: `${z.completionPct}%`, height: "100%", backgroundColor: z.color, borderRadius: "999px" }} />
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>

        {/* Card 3: Booth Coverage (Donut) */}
        <div style={{ backgroundColor: "#FFFFFF", borderRadius: "12px", border: "1px solid #E4E7EC", padding: "18px 20px" }}>
          <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", marginBottom: "12px" }}>
            <span style={{ fontSize: "15px", fontWeight: "700", color: "#101828" }}>Booth Coverage</span>
            <button
              onClick={() => router.push("/SuperAdmin/booths")}
              style={{ fontSize: "12px", fontWeight: "600", color: "#2563EB", background: "none", border: "none", cursor: "pointer" }}
            >
              View Map
            </button>
          </div>

          <div style={{ display: "flex", flexDirection: "column", alignItems: "center" }}>
            {/* SVG Donut */}
            <div style={{ position: "relative", width: "124px", height: "124px", marginBottom: "14px" }}>
              <svg viewBox="0 0 36 36" style={{ width: "100%", height: "100%", transform: "rotate(-90deg)" }}>
                <circle cx="18" cy="18" r="14" fill="none" stroke="#F2F4F7" strokeWidth="4.2" />
                {/* Active Team - Green */}
                <circle
                  cx="18" cy="18" r="14" fill="none" stroke="#10B981" strokeWidth="4.2"
                  strokeDasharray={`${bo.total ? (bo.active / bo.total) * 100 : 0} 100`}
                  strokeDashoffset="0"
                />
                {/* No Team - Red */}
                <circle
                  cx="18" cy="18" r="14" fill="none" stroke="#EF4444" strokeWidth="4.2"
                  strokeDasharray={`${bo.total ? (bo.noTeam / bo.total) * 100 : 0} 100`}
                  strokeDashoffset={`${bo.total ? -((bo.active / bo.total) * 100) : 0}`}
                />
              </svg>
              <div
                style={{
                  position: "absolute",
                  inset: 0,
                  display: "flex",
                  flexDirection: "column",
                  alignItems: "center",
                  justifyContent: "center",
                  pointerEvents: "none",
                }}
              >
                <div style={{ fontSize: "18px", fontWeight: "700", color: "#101828", lineHeight: 1 }}>{SUMMARY_STATS.boothsCovered}</div>
                <div style={{ fontSize: "10px", color: "#667085", marginTop: "2px" }}>Total Booths</div>
              </div>
            </div>

            {/* Legend */}
            <div style={{ width: "100%", display: "flex", flexDirection: "column", gap: "8px", fontSize: "12px" }}>
              <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between" }}>
                <div style={{ display: "flex", alignItems: "center", gap: "6px" }}>
                  <span style={{ width: "8px", height: "8px", borderRadius: "50%", backgroundColor: "#10B981" }} />
                  <span style={{ color: "#344054" }}>Active Team</span>
                </div>
                <span style={{ fontWeight: "600", color: "#101828" }}>{SUMMARY_STATS.boothsActive} ({bo.total ? Math.round((bo.active / bo.total) * 100) : 0}%)</span>
              </div>
              <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between" }}>
                <div style={{ display: "flex", alignItems: "center", gap: "6px" }}>
                  <span style={{ width: "8px", height: "8px", borderRadius: "50%", backgroundColor: "#EF4444" }} />
                  <span style={{ color: "#344054" }}>No Team</span>
                </div>
                <span style={{ fontWeight: "600", color: "#101828" }}>{SUMMARY_STATS.boothsNoTeam} ({bo.total ? Math.round((bo.noTeam / bo.total) * 100) : 0}%)</span>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* ── BOTTOM CARD: VOLUNTEER LIST ── */}
      <div id="volunteer-list-section" style={{ backgroundColor: "#FFFFFF", borderRadius: "12px", border: "1px solid #E4E7EC", overflow: "hidden" }}>
        {/* Table Header Controls */}
        <div
          style={{
            padding: "16px 20px",
            borderBottom: "1px solid #E4E7EC",
            display: "flex",
            flexDirection: isMobile ? "column" : "row",
            alignItems: isMobile ? "flex-start" : "center",
            justifyContent: "space-between",
            gap: "12px",
          }}
        >
          <div style={{ fontSize: "16px", fontWeight: "700", color: "#101828" }}>Volunteer List</div>

          <div style={{ display: "flex", alignItems: "center", flexWrap: "wrap", gap: "8px", width: isMobile ? "100%" : "auto" }}>
            {/* Search Input */}
            <div
              style={{
                display: "flex",
                alignItems: "center",
                gap: "8px",
                padding: "6px 12px",
                backgroundColor: "#FFFFFF",
                border: "1px solid #D0D5DD",
                borderRadius: "8px",
                width: isMobile ? "100%" : "230px",
              }}
            >
              <Search style={{ width: "15px", height: "15px", color: "#98A2B3", flexShrink: 0 }} />
              <input
                type="text"
                placeholder="Search by name, phone, booth..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                style={{
                  border: "none",
                  outline: "none",
                  fontSize: "13px",
                  color: "#101828",
                  width: "100%",
                  background: "transparent",
                }}
              />
              {searchQuery && (
                <button
                  onClick={() => setSearchQuery("")}
                  style={{ background: "none", border: "none", padding: 0, cursor: "pointer", color: "#98A2B3" }}
                >
                  <X style={{ width: "14px", height: "14px" }} />
                </button>
              )}
            </div>

            {/* Filter by Role */}
            <select
              value={roleFilter}
              onChange={(e) => setRoleFilter(e.target.value)}
              style={{
                padding: "7px 10px",
                backgroundColor: "#FFFFFF",
                border: "1px solid #D0D5DD",
                borderRadius: "8px",
                fontSize: "13px",
                color: "#344054",
                cursor: "pointer",
                outline: "none",
              }}
            >
              <option value="All Roles">All Roles</option>
              <option value="Manager">Manager</option>
              <option value="Volunteer">Volunteer</option>
            </select>

            {/* Filter by Status */}
            <select
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value)}
              style={{
                padding: "7px 10px",
                backgroundColor: "#FFFFFF",
                border: "1px solid #D0D5DD",
                borderRadius: "8px",
                fontSize: "13px",
                color: "#344054",
                cursor: "pointer",
                outline: "none",
              }}
            >
              <option value="All Status">All Status</option>
              <option value="Available">Available</option>
              <option value="On Leave">On Leave</option>
              <option value="Busy">Busy</option>
              <option value="Inactive">Inactive</option>
            </select>

            {/* Export Button */}
            <button
              onClick={handleExport}
              style={{
                display: "flex",
                alignItems: "center",
                gap: "6px",
                padding: "7px 12px",
                backgroundColor: "#FFFFFF",
                border: "1px solid #D0D5DD",
                borderRadius: "8px",
                fontSize: "13px",
                fontWeight: "600",
                color: "#2563EB",
                cursor: "pointer",
              }}
            >
              <Download style={{ width: "14px", height: "14px" }} />
              <span>Export</span>
            </button>
          </div>
        </div>

        {/* Volunteers Table */}
        <div style={{ overflowX: "auto" }}>
          <table style={{ width: "100%", borderCollapse: "collapse", fontSize: "13px" }}>
            <thead>
              <tr style={{ backgroundColor: "#F9FAFB", borderBottom: "1px solid #E4E7EC", textAlign: "left", color: "#667085" }}>
                <th style={{ padding: "12px 14px", width: "40px" }}>
                  <input
                    type="checkbox"
                    checked={selectedVolunteers.length > 0 && selectedVolunteers.length === filteredVolunteers.length}
                    onChange={handleSelectAll}
                    style={{ cursor: "pointer", accentColor: "#2563EB" }}
                  />
                </th>
                <th style={{ padding: "12px 14px", fontWeight: "600" }}>Name</th>
                <th style={{ padding: "12px 14px", fontWeight: "600" }}>Role</th>
                <th style={{ padding: "12px 14px", fontWeight: "600" }}>Booths Assigned</th>
                <th style={{ padding: "12px 14px", fontWeight: "600" }}>Tasks Assigned</th>
                <th style={{ padding: "12px 14px", fontWeight: "600" }}>Completed</th>
                <th style={{ padding: "12px 14px", fontWeight: "600" }}>Pending</th>
                <th style={{ padding: "12px 14px", fontWeight: "600" }}>Attendance (Days)</th>
                <th style={{ padding: "12px 14px", fontWeight: "600" }}>Last Activity</th>
                <th style={{ padding: "12px 14px", fontWeight: "600" }}>Status</th>
                <th style={{ padding: "12px 14px", fontWeight: "600", textAlign: "center" }}>Actions</th>
              </tr>
            </thead>
            <tbody>
              {filteredVolunteers.length === 0 ? (
                <tr>
                  <td colSpan={11} style={{ textAlign: "center", padding: "32px", color: "#98A2B3" }}>
                    {loading ? "Loading volunteers…" : "No volunteers found matching your filters."}
                  </td>
                </tr>
              ) : (
                filteredVolunteers.map((vol) => {
                  const isChecked = selectedVolunteers.includes(vol.id);
                  return (
                    <tr
                      key={vol.id}
                      onClick={() => router.push(`/SuperAdmin/teams-volunteers/${vol.id}`)}
                      style={{
                        borderBottom: "1px solid #F2F4F7",
                        backgroundColor: isChecked ? "#EFF8FF" : "transparent",
                        transition: "background-color 0.12s",
                        cursor: "pointer",
                      }}
                      onMouseEnter={(e) => {
                        if (!isChecked) e.currentTarget.style.backgroundColor = "#F9FAFB";
                      }}
                      onMouseLeave={(e) => {
                        if (!isChecked) e.currentTarget.style.backgroundColor = "transparent";
                      }}
                    >
                      <td style={{ padding: "12px 14px" }} onClick={(e) => e.stopPropagation()}>
                        <input
                          type="checkbox"
                          checked={isChecked}
                          onChange={() => handleSelectOne(vol.id)}
                          style={{ cursor: "pointer", accentColor: "#2563EB" }}
                        />
                      </td>
                      <td style={{ padding: "12px 14px" }}>
                        <div style={{ display: "flex", alignItems: "center", gap: "10px", color: "#101828", fontWeight: "600" }}>
                          <Avatar src={vol.avatar} name={vol.name} size={32} />
                          <span>{vol.name}</span>
                        </div>
                      </td>
                      <td style={{ padding: "12px 14px", color: "#344054" }}>{vol.role}</td>
                      <td style={{ padding: "12px 14px", color: "#344054" }}>{vol.booths || "—"}</td>
                      <td style={{ padding: "12px 14px", color: "#344054" }}>{vol.tasksAssigned}</td>
                      <td style={{ padding: "12px 14px", color: "#344054" }}>{vol.completed}</td>
                      <td style={{ padding: "12px 14px", color: "#344054" }}>{vol.pending}</td>
                      <td style={{ padding: "12px 14px", color: "#344054" }}>{vol.attendance}</td>
                      <td style={{ padding: "12px 14px", color: "#667085" }}>{vol.lastActivity || "—"}</td>
                      <td style={{ padding: "12px 14px" }}>
                        <span
                          style={{
                            display: "inline-flex",
                            alignItems: "center",
                            gap: "6px",
                            padding: "3px 8px",
                            borderRadius: "999px",
                            fontSize: "12px",
                            fontWeight: "500",
                            backgroundColor:
                              vol.status === "Available"
                                ? "#ECFDF5"
                                : vol.status === "On Leave"
                                ? "#FEF3C7"
                                : vol.status === "Busy"
                                ? "#EFF6FF"
                                : "#FEF2F2",
                            color:
                              vol.status === "Available"
                                ? "#027A48"
                                : vol.status === "On Leave"
                                ? "#B45309"
                                : vol.status === "Busy"
                                ? "#1D4ED8"
                                : "#B42318",
                          }}
                        >
                          <span
                            style={{
                              width: "6px",
                              height: "6px",
                              borderRadius: "50%",
                              backgroundColor:
                                vol.status === "Available"
                                  ? "#12B76A"
                                  : vol.status === "On Leave"
                                  ? "#F59E0B"
                                  : vol.status === "Busy"
                                  ? "#3B82F6"
                                  : "#F04438",
                            }}
                          />
                          {vol.status}
                        </span>
                      </td>
                      <td style={{ padding: "12px 14px" }} onClick={(e) => e.stopPropagation()}>
                        <div style={{ display: "flex", alignItems: "center", justifyContent: "center", gap: "4px" }}>
                          <button
                            title="View profile"
                            onClick={() => router.push(`/SuperAdmin/teams-volunteers/${vol.id}`)}
                            style={iconBtnStyle("#2563EB")}
                          >
                            <Eye style={{ width: "15px", height: "15px" }} />
                          </button>
                          <button
                            title="Edit volunteer"
                            onClick={() => setEditTarget(vol)}
                            style={iconBtnStyle("#475467")}
                          >
                            <Pencil style={{ width: "15px", height: "15px" }} />
                          </button>
                          <button
                            title="Remove volunteer"
                            onClick={() => onDeleteVolunteer(vol)}
                            style={iconBtnStyle("#D92D20")}
                          >
                            <Trash2 style={{ width: "15px", height: "15px" }} />
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      </div>
      {editTarget && (
        <EditVolunteerModal
          vol={editTarget}
          onClose={() => setEditTarget(null)}
          onSaved={() => {
            setEditTarget(null);
            const scope = teamId ? { teamId } : {};
            volunteersApi.perfList(scope).then((r) => setVolunteers(r?.data?.volunteers || []));
          }}
        />
      )}
    </div>
  );
}
