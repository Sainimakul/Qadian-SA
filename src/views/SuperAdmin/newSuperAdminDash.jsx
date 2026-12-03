"use client";

import React, { useState, useEffect, useCallback, useMemo, useRef } from "react";
import { useRouter } from "next/navigation";
import { votersApi, boothsApi, notificationsApi, meetingsApi, teamsApi, tasksApi, grievancesApi, dashboardApi, specialNotificationsApi } from "@/lib/api";
import TaskDetailModal from "@/components/tasks/TaskDetailModal";
import GrievanceDetailModal from "@/views/SuperAdmin/components/GrievanceDetailModal";
import { useLayout } from "@/context/LayoutContext";
import { useLanguage } from "@/context/LanguageContext";
import { CONSTITUENCY } from "@/config/constituency";
import {
  Search, Bell, MapPin, Building2, AlertCircle, Clock, TrendingUp, Activity,
  CheckCircle, ChevronDown, ChevronRight, Plus, X, Users, UserCheck, Shield,
  FileText, ClipboardCheck, Info, Calendar, MessageSquare, Megaphone, Check,
  RefreshCw, Menu
} from "lucide-react";

// ── SVG Party Logos / Symbols ───────────────────────────────────────────────
function AAPLogo({ size = 22 }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none">
      <circle cx="12" cy="12" r="11" fill="#0284C7" />
      <path d="M7 16L14 9M14 9L17 6M14 9L11 6M14 9L17 12M6 17C6 17 7 18 8 18C9 18 10 17 10 17L15 12" stroke="#FFFFFF" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}

function SADLogo({ size = 22 }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none">
      <circle cx="12" cy="12" r="11" fill="#F59E0B" />
      <path d="M12 5V18M7 9L12 7L17 9M7 9L5 14H9L7 9ZM17 9L15 14H19L17 9Z" stroke="#FFFFFF" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}

function CongressLogo({ size = 22 }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none">
      <circle cx="12" cy="12" r="11" fill="#10B981" />
      <path d="M9 16V10C9 9.4 9.4 9 10 9C10.6 9 11 9.4 11 10V14M11 10V8C11 7.4 11.4 7 12 7C12.6 7 13 7.4 13 8V14M13 9C13 8.4 13.4 8 14 8C14.6 8 15 8.4 15 9V14M15 11C15 10.4 15.4 10 16 10C16.6 10 17 10.4 17 11V15C17 17.2 15.2 19 13 19H12C10.3 19 9 17.7 9 16Z" stroke="#FFFFFF" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}

function BJPLogo({ size = 22 }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none">
      <circle cx="12" cy="12" r="11" fill="#F97316" />
      <path d="M12 6C12 6 9.5 9 9.5 12C9.5 14 10.5 15.5 12 16C13.5 15.5 14.5 14 14.5 12C14.5 9 12 6 12 6Z" fill="#FFFFFF" />
      <path d="M12 16C10 16 6.5 13 6.5 11.5C6.5 10 8 10 9.5 11.5M12 16C14 16 17.5 13 17.5 11.5C17.5 10 16 10 14.5 11.5M7 17C9 17.5 12 18 12 18C12 18 15 17.5 17 17" stroke="#FFFFFF" strokeWidth="1.4" strokeLinecap="round" />
    </svg>
  );
}

function INLDLogo({ size = 22 }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none">
      <circle cx="12" cy="12" r="11" fill="#16A34A" />
      <path d="M7 8H17M7 12H14M7 16H17" stroke="#FFFFFF" strokeWidth="2" strokeLinecap="round" />
    </svg>
  );
}

function BSPLogo({ size = 22 }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none">
      <circle cx="12" cy="12" r="11" fill="#1D4ED8" />
      <path d="M8 7H14C15.1 7 16 7.9 16 9C16 10.1 15.1 11 14 11H8V7ZM8 11H15C16.1 11 17 11.9 17 13C17 14.1 16.1 15 15 15H8V11Z" fill="#FFFFFF" />
    </svg>
  );
}

function SwingLogo({ size = 22 }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none">
      <circle cx="12" cy="12" r="11" fill="#DB2777" />
      <path d="M6 14C6 14 8 10 12 10C16 10 18 14 18 14" stroke="#FFFFFF" strokeWidth="2" strokeLinecap="round" fill="none" />
      <circle cx="12" cy="10" r="2" fill="#FFFFFF" />
    </svg>
  );
}


function OthersLogo({ size = 22 }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none">
      <circle cx="12" cy="12" r="11" fill="#8B5CF6" />
      <path d="M12 7L13.5 10.5L17 11L14.5 13.5L15 17L12 15.5L9 17L9.5 13.5L7 11L10.5 10.5L12 7Z" fill="#FFFFFF" />
    </svg>
  );
}

// ── Default Datasets matching the design exactly ─────────────────────────────
const DEFAULT_METRICS = {
  totalBooths: 0,
  assignedBooths: 0,
  registeredUsers: 0,
  activeUsers: 0,
  activeTeams: 0,
  inactiveTeams: 0,
  openProblems: 0,
  inProgressProblems: 0,
  notifications: 0,
  notificationsSentToday: 0,
  specialNotifications: 0,
  specialNotificationsSentToday: 0,
  activeSurveys: 0,
  surveyResponses: 0,
};


export default function NewSuperAdminDashboard() {
  const { isMobile, toggleSidebar } = useLayout();
  const { t } = useLanguage();
  const router = useRouter();
  const d = (k) => t(`superAdminDash.${k}`);

  const [searchQuery, setSearchQuery] = useState("");
  const [constituencyFilter, setConstituencyFilter] = useState("overall");
  const [activeTabModal, setActiveTabModal] = useState(null);

  const [refreshing, setRefreshing] = useState(false);
  const [metrics, setMetrics] = useState(DEFAULT_METRICS);
  const [voterCategories, setVoterCategories] = useState([]);
  const [notificationsList, setNotificationsList] = useState([]);
  const [specialNotificationsList, setSpecialNotificationsList] = useState([]);
  const [scheduleList, setScheduleList] = useState([]);
  const [recentProblems, setRecentProblems] = useState([]);
  const [teamsList, setTeamsList] = useState([]);
  const [boothPins, setBoothPins] = useState([]);
  const [teamTaskMap, setTeamTaskMap] = useState({});
  const [teamModal, setTeamModal] = useState(null); // { team, tasks, grievances, loading }
  const [boothModal, setBoothModal] = useState(null); // { booth, details, issues, tasks, loading }
  const [selectedTask, setSelectedTask] = useState(null);
  const [selectedGrievanceId, setSelectedGrievanceId] = useState(null);

  const [windowWidth, setWindowWidth] = useState(typeof window !== "undefined" ? window.innerWidth : 1200);
  useEffect(() => {
    const onResize = () => setWindowWidth(window.innerWidth);
    window.addEventListener("resize", onResize);
    return () => window.removeEventListener("resize", onResize);
  }, []);

  const openBoothModal = useCallback(async (pin) => {
    setBoothModal({ booth: pin, details: pin.rawBooth || null, issues: [], tasks: [], loading: true });
    try {
      const locId = pin.localityId || pin.rawBooth?.localityId || pin.rawBooth?.locality?.id;
      const requests = [
        boothsApi.get(pin.id),
        grievancesApi.list({ boothId: pin.id, limit: 100 }),
        tasksApi.list({ boothId: pin.id, limit: 100 }),
      ];
      if (locId) {
        requests.push(grievancesApi.list({ localityId: locId, limit: 100 }));
      }

      const [bDetailRes, boothGrievRes, tasksRes, locGrievRes] = await Promise.allSettled(requests);

      const details = bDetailRes.status === "fulfilled" && bDetailRes.value?.success
        ? (bDetailRes.value.data?.booth || pin.rawBooth) : pin.rawBooth;

      const boothIssues = boothGrievRes.status === "fulfilled" && boothGrievRes.value?.success
        ? (boothGrievRes.value.data?.grievances || boothGrievRes.value.data || []) : [];

      const locIssues = locGrievRes && locGrievRes.status === "fulfilled" && locGrievRes.value?.success
        ? (locGrievRes.value.data?.grievances || locGrievRes.value.data || []) : [];

      // Combine booth & area issues with deduplication by ID
      const seen = new Set();
      const combinedIssues = [];
      [...boothIssues, ...locIssues].forEach(g => {
        if (g && g.id && !seen.has(g.id)) {
          seen.add(g.id);
          combinedIssues.push(g);
        }
      });

      const tasks = tasksRes.status === "fulfilled" && tasksRes.value?.success
        ? (tasksRes.value.data?.tasks || []) : [];

      setBoothModal({
        booth: pin,
        details,
        issues: combinedIssues,
        tasks,
        loading: false,
      });
    } catch {
      setBoothModal(prev => prev ? { ...prev, loading: false } : null);
    }
  }, []);

  const openTeamModal = useCallback(async (team) => {
    setTeamModal({ team, tasks: [], grievances: [], loading: true });
    const [tasksRes, grievRes] = await Promise.allSettled([
      tasksApi.list({ teamId: team.id, limit: 100 }),
      grievancesApi.list({ teamId: team.id, limit: 100 }),
    ]);
    const allTasks = tasksRes.status === "fulfilled" && tasksRes.value?.success
      ? (tasksRes.value.data?.tasks || []) : [];
    const allGrievances = grievRes.status === "fulfilled" && grievRes.value?.success
      ? (grievRes.value.data?.grievances || []) : [];

    // Only show active (non-resolved) items for this team, newest first
    // Client-side teamId check is a fallback for when backend filter isn't yet live
    const activeTasks = allTasks
      .filter(t => (!t.teamId || t.teamId === team.id) && t.status !== "completed" && t.status !== "cancelled")
      .sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt));
    const activeGrievances = allGrievances
      .filter(g => (!g.teamId || g.teamId === team.id) && g.status !== "resolved" && g.status !== "closed")
      .sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt));

    setTeamModal({ team, tasks: activeTasks, grievances: activeGrievances, loading: false });
  }, []);

  const leafletMapRef = useRef(null);
  const leafletInstanceRef = useRef(null);

  // Per-section change-detection signatures — only call setters when data differs
  const prevSig = useRef({
    voterCats: null, boothPins: null, schedule: null,
    teamsList: null, notifs: null, grievProblems: null,
  });

  const loadDashboardData = useCallback(async (spinner = false) => {
    if (spinner) setRefreshing(true);
    try {
      const [dashRes, voterStatsRes, boothsRes, meetingsRes, teamsRes, notifRes, grievListRes, specialNotifsRes] = await Promise.allSettled([
        dashboardApi.stats(),
        votersApi.areaStats(),
        boothsApi.list(),
        meetingsApi.list({ limit: 10 }),
        teamsApi.list(),
        notificationsApi.list({ limit: 4 }),
        grievancesApi.list({ limit: 5 }),
        specialNotificationsApi.list({ limit: 5 }),
      ]);

      // Accumulate all metric patches — applied once at the end
      const metricPatch = {};

      // ── Dashboard stats (single source of truth for all KPI counts) ─────────
      if (dashRes.status === "fulfilled" && dashRes.value?.success) {
        const s = dashRes.value.data;
        metricPatch.totalBooths                   = s.totalBooths                   ?? 0;
        metricPatch.assignedBooths                = s.activeBooths                  ?? 0;
        metricPatch.registeredUsers               = s.totalUsers                    ?? 0;
        metricPatch.activeUsers                   = s.activeUsers                   ?? 0;
        metricPatch.activeTeams                   = s.totalTeams                    ?? 0;
        metricPatch.openProblems                  = s.openProblems                  ?? 0;
        metricPatch.inProgressProblems            = s.inProgressProblems            ?? 0;
        metricPatch.notifications                 = s.unreadNotifications           ?? 0;
        metricPatch.notificationsSentToday        = s.sentToday                     ?? 0;
        metricPatch.specialNotifications          = s.specialNotifications          ?? 0;
        metricPatch.specialNotificationsSentToday = s.specialNotificationsSentToday ?? 0;
        metricPatch.activeSurveys                 = s.activeSurveys                 ?? 0;
        metricPatch.surveyResponses               = s.surveyResponses               ?? 0;
        if (s.teamCounts) setTeamTaskMap(s.teamCounts);
      }

      // ── Voter categories ────────────────────────────────────────────────────
      if (voterStatsRes.status === "fulfilled" && voterStatsRes.value?.success) {
        const data = voterStatsRes.value.data;
        const total = data?.totalVoters || 0;
        const breakdown = data?.partyBreakdown || [];
        const map = {};
        breakdown.forEach((p) => { map[p.party] = p.count; });
        const pct = (key) => total ? `${(((map[key] || 0) / total) * 100).toFixed(1)}%` : "0%";
        const newCats = [
          { party: "AAP",       count: map["AAP"]      || 0, pct: pct("AAP"),      color: "#0284C7", Logo: AAPLogo },
          { party: "Akali Dal", count: map["SAD"]      || 0, pct: pct("SAD"),      color: "#F59E0B", Logo: SADLogo },
          { party: "Congress",  count: map["Congress"] || 0, pct: pct("Congress"), color: "#10B981", Logo: CongressLogo },
          { party: "BJP",       count: map["BJP"]      || 0, pct: pct("BJP"),      color: "#F97316", Logo: BJPLogo },
          { party: "INLD",      count: map["INLD"]     || 0, pct: pct("INLD"),     color: "#16A34A", Logo: INLDLogo },
          { party: "BSP",       count: map["BSP"]      || 0, pct: pct("BSP"),      color: "#1D4ED8", Logo: BSPLogo },
          { party: "Swing",     count: map["Swing"]    || 0, pct: pct("Swing"),    color: "#DB2777", Logo: SwingLogo },
          { party: "Others",    count: map["Other"]    || 0, pct: pct("Other"),    color: "#8B5CF6", Logo: OthersLogo },
        ];
        const sig = newCats.map(v => `${v.party}:${v.count}`).join(",");
        if (prevSig.current.voterCats !== sig) {
          prevSig.current.voterCats = sig;
          setVoterCategories(newCats);
        }
      }

      // ── Booth map pins only (counts come from stats endpoint) ───────────────
      if (boothsRes.status === "fulfilled" && boothsRes.value?.success) {
        const bs = boothsRes.value.data?.booths || [];
        const pins = bs
          .filter((b) => b.latitude && b.longitude)
          .map((b) => ({
            id: b.id, name: b.name, boothNumber: b.boothNumber,
            locality: b.locality?.name || "",
            localityId: b.localityId || b.locality?.id || null,
            voters: b.totalVoters || 0,
            active: b.status === "active",
            lat: parseFloat(b.latitude), lng: parseFloat(b.longitude),
            rawBooth: b,
          }));
        const sig = pins.map(p => p.id).join(",");
        if (prevSig.current.boothPins !== sig) {
          prevSig.current.boothPins = sig;
          setBoothPins(pins);
        }
      }

      // ── Today's schedule ────────────────────────────────────────────────────
      if (meetingsRes.status === "fulfilled" && meetingsRes.value?.success) {
        const ms = meetingsRes.value.data?.meetings || [];
        const mapped = ms.slice(0, 4).map((m) => ({
          time: m.startAt ? new Date(m.startAt).toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" }) : "",
          title: m.title || "Meeting",
          location: m.venue || m.onlineLink || "Constituency Office",
        }));
        const sig = mapped.map(m => m.title + m.time).join("|");
        if (prevSig.current.schedule !== sig) {
          prevSig.current.schedule = sig;
          setScheduleList(mapped);
        }
      }

      // ── Teams list (table only — count comes from stats endpoint) ───────────
      if (teamsRes.status === "fulfilled" && teamsRes.value?.success) {
        const teams = teamsRes.value.data?.teams || teamsRes.value.data || [];
        const sig = teams.map(t => t.id).join(",");
        if (prevSig.current.teamsList !== sig) {
          prevSig.current.teamsList = sig;
          setTeamsList(teams);
        }
      }

      // ── Notifications (top 4 only) ──────────────────────────────────────────
      if (notifRes.status === "fulfilled" && notifRes.value?.success) {
        const notifs = (notifRes.value.data?.notifications || []).slice(0, 4);
        const sig = notifs.map(n => `${n.id}:${n.isRead}`).join(",");
        if (prevSig.current.notifs !== sig) {
          prevSig.current.notifs = sig;
          setNotificationsList(notifs);
        }
      }

      // ── Recent problems list ────────────────────────────────────────────────
      if (grievListRes.status === "fulfilled" && grievListRes.value?.success) {
        const grievances = grievListRes.value.data?.grievances || grievListRes.value.data || [];
        const sig = grievances.map(g => `${g.id}:${g.status}`).join(",");
        if (prevSig.current.grievProblems !== sig) {
          prevSig.current.grievProblems = sig;
          setRecentProblems(grievances);
        }
      }

      // ── Special Notifications list ──────────────────────────────────────────
      if (specialNotifsRes.status === "fulfilled" && specialNotifsRes.value?.success) {
        const sList = specialNotifsRes.value.data?.specialNotifications || [];
        setSpecialNotificationsList(sList);
        if (metricPatch.specialNotifications === undefined && specialNotifsRes.value.data?.total !== undefined) {
          metricPatch.specialNotifications = specialNotifsRes.value.data.total;
        }
      }

      // ── Apply metrics patch only if any value actually changed ────────────────
      if (Object.keys(metricPatch).length > 0) {
        setMetrics(prev => {
          const changed = Object.keys(metricPatch).some(k => prev[k] !== metricPatch[k]);
          return changed ? { ...prev, ...metricPatch } : prev;
        });
      }
    } catch {
      // silent — keep showing last known data
    } finally {
      if (spinner) setRefreshing(false);
    }
  }, []);

  useEffect(() => {
    loadDashboardData(true);
    const timer = setInterval(() => loadDashboardData(false), 5000);
    return () => clearInterval(timer);
  }, [loadDashboardData]);

  // ── Leaflet map init + pin updates ──────────────────────────────────────────
  useEffect(() => {
    if (!leafletMapRef.current) return;
    let map = leafletInstanceRef.current;

    const initMap = async () => {
      const L = (await import("leaflet")).default;

      if (!leafletInstanceRef.current) {
        if (!leafletMapRef.current) return; // container unmounted mid-init
        map = L.map(leafletMapRef.current, { zoomControl: true, scrollWheelZoom: false }).setView([31.8217, 75.1619], 13);
        L.tileLayer("https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png", {
          attribution: "© OpenStreetMap contributors",
          maxZoom: 18,
        }).addTo(map);
        leafletInstanceRef.current = map;
      }

      // Always sync local `map` to the live instance (a concurrent async run may
      // have created it after this closure captured a null ref).
      map = leafletInstanceRef.current;
      if (!map) return;

      // Clear existing markers
      map.eachLayer((layer) => { if (layer instanceof L.Marker) map.removeLayer(layer); });

      if (boothPins.length === 0) return;

      const icon = () => L.divIcon({
        className: "",
        html: `<svg width="16" height="22" viewBox="0 0 24 34" xmlns="http://www.w3.org/2000/svg">
          <path d="M12 0C5.373 0 0 5.373 0 12c0 9 12 22 12 22s12-13 12-22C24 5.373 18.627 0 12 0z" fill="#EF4444" stroke="#fff" stroke-width="1.5"/>
          <circle cx="12" cy="12" r="4.5" fill="#fff"/>
        </svg>`,
        iconSize: [16, 22],
        iconAnchor: [8, 22],
        popupAnchor: [0, -22],
      });

      boothPins.forEach((pin) => {
        const m = L.marker([pin.lat, pin.lng], { icon: icon() })
          .addTo(map)
          .bindTooltip(`<b>Booth ${pin.boothNumber}</b> — ${pin.name}${pin.locality ? `<br/><span style="font-weight:normal;color:#666">${pin.locality}</span>` : ""}<br/><span style="font-size:10px;color:#2563EB;font-weight:600">Click to inspect booth & area issues</span>`, { direction: "top", offset: [0, -22] });

        m.on("click", () => {
          openBoothModal(pin);
        });
      });

      // Fit map to show all pins in one view
      map.invalidateSize();
      if (boothPins.length > 0) {
        const group = L.featureGroup(boothPins.map((p) => L.marker([p.lat, p.lng])));
        const bounds = group.getBounds();
        if (bounds && bounds.isValid()) {
          map.fitBounds(bounds.pad(0.25), { maxZoom: 14 });
        }
      }
    };

    initMap();
  }, [boothPins, openBoothModal]);

  useEffect(() => {
    return () => {
      if (leafletInstanceRef.current) {
        leafletInstanceRef.current.remove();
        leafletInstanceRef.current = null;
      }
    };
  }, []);

  const displayedProblems = useMemo(() => {
    if (!searchQuery.trim()) return recentProblems;
    const q = searchQuery.toLowerCase();
    return recentProblems.filter(
      (p) =>
        (p.category || "").toLowerCase().includes(q) ||
        (p.ticketId || "").toLowerCase().includes(q) ||
        (p.booth?.name || "").toLowerCase().includes(q)
    );
  }, [searchQuery, recentProblems]);

  return (
    <div style={{
      backgroundColor: "#F1F5F9",
      minHeight: "100vh",
      fontFamily: "'Inter', -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif",
      color: "#0F172A",
      padding: isMobile ? "12px 10px 32px" : "18px 22px 36px",
    }}>

      {/* ── MAIN UPPER SECTION: 2-COLUMN SPLIT ────────────────────────────────
          LEFT (~76%): 6 KPI Cards + Voter Category + Booth Map & Problems/Surveys
          RIGHT (~24%): Notifications (AT THE VERY TOP) + Today's Schedule
      ──────────────────────────────────────────────────────────────────────── */}
      <div style={{
        display: "grid",
        gridTemplateColumns: isMobile ? "1fr" : "minmax(0, 1fr) 280px",
        gap: "16px",
        marginBottom: "16px",
      }}>

        {/* ════ LEFT COLUMN ════ */}
        <div style={{ display: "flex", flexDirection: "column", gap: "16px", minWidth: 0 }}>

          {/* ── 1. The 6 Top Metric Cards ── */}
          <div style={{
            display: "grid",
            gridTemplateColumns: windowWidth < 480 ? "repeat(2, 1fr)" : windowWidth < 1400 ? "repeat(3, 1fr)" : "repeat(6, 1fr)",
            gap: "12px",
          }}>
            {/* Card 1: Total Booths (Green) */}
            <div
              onClick={() => router.push("/SuperAdmin/booths")}
              style={{ backgroundColor: "#FFFFFF", borderRadius: "12px", border: "1px solid #E2E8F0", padding: "14px 14px 12px", display: "flex", flexDirection: "column", justifyContent: "space-between", boxShadow: "0 1px 3px rgba(0,0,0,0.02)", cursor: "pointer", transition: "transform 0.15s, box-shadow 0.15s" }}
              onMouseEnter={e => { e.currentTarget.style.boxShadow = "0 4px 12px rgba(16,185,129,0.15)"; e.currentTarget.style.transform = "translateY(-1px)"; }}
              onMouseLeave={e => { e.currentTarget.style.boxShadow = "0 1px 3px rgba(0,0,0,0.02)"; e.currentTarget.style.transform = "none"; }}
            >
              <div style={{ display: "flex", alignItems: "flex-start", gap: "10px", marginBottom: "12px" }}>
                <div style={{ width: "36px", height: "36px", borderRadius: "9px", backgroundColor: "#E8F7F0", display: "flex", alignItems: "center", justifyContent: "center", flexShrink: 0, color: "#059669" }}>
                  <Shield style={{ width: "18px", height: "18px" }} />
                </div>
                <div>
                  <div style={{ fontSize: "20px", fontWeight: "800", color: "#0F172A", lineHeight: 1.1 }}>{metrics.totalBooths.toLocaleString()}</div>
                  <div style={{ fontSize: "11px", fontWeight: "500", color: "#64748B", marginTop: "2px" }}>{d("totalBooths")}</div>
                </div>
              </div>
              <div>
                <div style={{ fontSize: "10px", color: "#059669", fontWeight: "600", marginBottom: "5px" }}>{metrics.assignedBooths} {d("active")}</div>
                <div style={{ height: "4px", backgroundColor: "#E2E8F0", borderRadius: "99px", overflow: "hidden" }}>
                  <div style={{ height: "100%", width: metrics.totalBooths > 0 ? `${(metrics.assignedBooths / metrics.totalBooths) * 100}%` : "0%", backgroundColor: "#10B981", borderRadius: "99px" }} />
                </div>
              </div>
            </div>

            {/* Card 2: Registered Users (Blue) */}
            <div
              onClick={() => router.push("/SuperAdmin/users")}
              style={{ backgroundColor: "#FFFFFF", borderRadius: "12px", border: "1px solid #E2E8F0", padding: "14px 14px 12px", display: "flex", flexDirection: "column", justifyContent: "space-between", boxShadow: "0 1px 3px rgba(0,0,0,0.02)", cursor: "pointer", transition: "transform 0.15s, box-shadow 0.15s" }}
              onMouseEnter={e => { e.currentTarget.style.boxShadow = "0 4px 12px rgba(37,99,235,0.15)"; e.currentTarget.style.transform = "translateY(-1px)"; }}
              onMouseLeave={e => { e.currentTarget.style.boxShadow = "0 1px 3px rgba(0,0,0,0.02)"; e.currentTarget.style.transform = "none"; }}
            >
              <div style={{ display: "flex", alignItems: "flex-start", gap: "10px", marginBottom: "12px" }}>
                <div style={{ width: "36px", height: "36px", borderRadius: "9px", backgroundColor: "#EFF6FF", display: "flex", alignItems: "center", justifyContent: "center", flexShrink: 0, color: "#2563EB" }}>
                  <Users style={{ width: "18px", height: "18px" }} />
                </div>
                <div>
                  <div style={{ fontSize: "20px", fontWeight: "800", color: "#0F172A", lineHeight: 1.1 }}>{metrics.registeredUsers.toLocaleString()}</div>
                  <div style={{ fontSize: "11px", fontWeight: "500", color: "#64748B", marginTop: "2px" }}>{d("registeredUsers")}</div>
                </div>
              </div>
              <div>
                <div style={{ fontSize: "10px", color: "#64748B", fontWeight: "600", marginBottom: "5px" }}>{metrics.activeUsers.toLocaleString()} {d("active")}</div>
                <div style={{ height: "4px", backgroundColor: "#E2E8F0", borderRadius: "99px", overflow: "hidden" }}>
                  <div style={{ height: "100%", width: metrics.registeredUsers > 0 ? `${(metrics.activeUsers / metrics.registeredUsers) * 100}%` : "0%", backgroundColor: "#2563EB", borderRadius: "99px" }} />
                </div>
              </div>
            </div>

            {/* Card 3: Active Teams (Purple) */}
            <div
              onClick={() => router.push("/SuperAdmin/teams")}
              style={{ backgroundColor: "#FFFFFF", borderRadius: "12px", border: "1px solid #E2E8F0", padding: "14px 14px 12px", display: "flex", flexDirection: "column", justifyContent: "space-between", boxShadow: "0 1px 3px rgba(0,0,0,0.02)", cursor: "pointer", transition: "transform 0.15s, box-shadow 0.15s" }}
              onMouseEnter={e => { e.currentTarget.style.boxShadow = "0 4px 12px rgba(139,92,246,0.15)"; e.currentTarget.style.transform = "translateY(-1px)"; }}
              onMouseLeave={e => { e.currentTarget.style.boxShadow = "0 1px 3px rgba(0,0,0,0.02)"; e.currentTarget.style.transform = "none"; }}
            >
              <div style={{ display: "flex", alignItems: "flex-start", gap: "10px", marginBottom: "12px" }}>
                <div style={{ width: "36px", height: "36px", borderRadius: "9px", backgroundColor: "#F5F3FF", display: "flex", alignItems: "center", justifyContent: "center", flexShrink: 0, color: "#8B5CF6" }}>
                  <UserCheck style={{ width: "18px", height: "18px" }} />
                </div>
                <div>
                  <div style={{ fontSize: "20px", fontWeight: "800", color: "#0F172A", lineHeight: 1.1 }}>{metrics.activeTeams}</div>
                  <div style={{ fontSize: "11px", fontWeight: "500", color: "#64748B", marginTop: "2px" }}>{d("activeTeams")}</div>
                </div>
              </div>
              <div>
                <div style={{ fontSize: "10px", color: "#64748B", fontWeight: "600", marginBottom: "5px" }}>{metrics.inactiveTeams} {d("inactive")}</div>
                <div style={{ height: "4px", backgroundColor: "#E2E8F0", borderRadius: "99px", overflow: "hidden" }}>
                  <div style={{ height: "100%", width: metrics.activeTeams + metrics.inactiveTeams > 0 ? `${(metrics.activeTeams / (metrics.activeTeams + metrics.inactiveTeams)) * 100}%` : "0%", backgroundColor: "#8B5CF6", borderRadius: "99px" }} />
                </div>
              </div>
            </div>

            {/* Card 4: Open Problems (Red) */}
            <div
              onClick={() => router.push("/SuperAdmin/grievances")}
              style={{
                backgroundColor: "#FFFFFF",
                borderRadius: "12px",
                border: "1px solid #E2E8F0",
                padding: "14px 14px 12px",
                display: "flex",
                flexDirection: "column",
                justifyContent: "space-between",
                boxShadow: "0 1px 3px rgba(0,0,0,0.02)",
                cursor: "pointer",
                transition: "transform 0.15s, box-shadow 0.15s",
              }}
              onMouseEnter={e => { e.currentTarget.style.boxShadow = "0 4px 12px rgba(239,68,68,0.15)"; e.currentTarget.style.transform = "translateY(-1px)"; }}
              onMouseLeave={e => { e.currentTarget.style.boxShadow = "0 1px 3px rgba(0,0,0,0.02)"; e.currentTarget.style.transform = "none"; }}
            >
              <div style={{ display: "flex", alignItems: "flex-start", gap: "10px", marginBottom: "12px" }}>
                <div style={{
                  width: "36px",
                  height: "36px",
                  borderRadius: "9px",
                  backgroundColor: "#FEE2E2",
                  display: "flex",
                  alignItems: "center",
                  justifyContent: "center",
                  flexShrink: 0,
                  color: "#EF4444",
                }}>
                  <AlertCircle style={{ width: "18px", height: "18px" }} />
                </div>
                <div>
                  <div style={{ fontSize: "20px", fontWeight: "800", color: "#0F172A", lineHeight: 1.1 }}>
                    {metrics.openProblems}
                  </div>
                  <div style={{ fontSize: "11px", fontWeight: "500", color: "#64748B", marginTop: "2px" }}>
                    {d("openProblems")}
                  </div>
                </div>
              </div>
              <div>
                <div style={{ fontSize: "10px", color: "#EF4444", fontWeight: "600", marginBottom: "5px" }}>
                  {metrics.inProgressProblems} {d("inProgress")}
                </div>
                <div style={{ height: "4px", backgroundColor: "#E2E8F0", borderRadius: "99px", overflow: "hidden" }}>
                  <div style={{ height: "100%", width: "68%", backgroundColor: "#EF4444", borderRadius: "99px" }} />
                </div>
              </div>
            </div>

            {/* Card 5: Special Notifications (Amber/Yellow) */}
            <div
              onClick={() => router.push("/SuperAdmin/special-notifications")}
              style={{
                backgroundColor: "#FFFFFF",
                borderRadius: "12px",
                border: "1px solid #E2E8F0",
                padding: "14px 14px 12px",
                display: "flex",
                flexDirection: "column",
                justifyContent: "space-between",
                boxShadow: "0 1px 3px rgba(0,0,0,0.02)",
                cursor: "pointer",
              }}
            >
              <div style={{ display: "flex", alignItems: "flex-start", gap: "10px", marginBottom: "12px" }}>
                <div style={{
                  width: "36px",
                  height: "36px",
                  borderRadius: "9px",
                  backgroundColor: "#FEF3C7",
                  display: "flex",
                  alignItems: "center",
                  justifyContent: "center",
                  flexShrink: 0,
                  color: "#F59E0B",
                }}>
                  <Bell style={{ width: "18px", height: "18px" }} />
                </div>
                <div>
                  <div style={{ fontSize: "20px", fontWeight: "800", color: "#0F172A", lineHeight: 1.1 }}>
                    {metrics.specialNotifications}
                  </div>
                  <div style={{ fontSize: "11px", fontWeight: "500", color: "#64748B", marginTop: "2px" }}>
                    {d("specialNotifications") || "Special Notifications"}
                  </div>
                </div>
              </div>
              <div>
                <div style={{ fontSize: "10px", color: "#F59E0B", fontWeight: "600", marginBottom: "5px" }}>
                  {metrics.specialNotificationsSentToday} {d("sentToday")}
                </div>
                <div style={{ height: "4px", backgroundColor: "#E2E8F0", borderRadius: "99px", overflow: "hidden" }}>
                  <div style={{ height: "100%", width: "78%", backgroundColor: "#F59E0B", borderRadius: "99px" }} />
                </div>
              </div>
            </div>

            {/* Card 6: Active Surveys (Teal) */}
            <div style={{
              backgroundColor: "#FFFFFF",
              borderRadius: "12px",
              border: "1px solid #E2E8F0",
              padding: "14px 14px 12px",
              display: "flex",
              flexDirection: "column",
              justifyContent: "space-between",
              boxShadow: "0 1px 3px rgba(0,0,0,0.02)",
            }}>
              <div style={{ display: "flex", alignItems: "flex-start", gap: "10px", marginBottom: "12px" }}>
                <div style={{
                  width: "36px",
                  height: "36px",
                  borderRadius: "9px",
                  backgroundColor: "#CCFBF1",
                  display: "flex",
                  alignItems: "center",
                  justifyContent: "center",
                  flexShrink: 0,
                  color: "#0D9488",
                }}>
                  <ClipboardCheck style={{ width: "18px", height: "18px" }} />
                </div>
                <div>
                  <div style={{ fontSize: "20px", fontWeight: "800", color: "#0F172A", lineHeight: 1.1 }}>
                    {metrics.activeSurveys}
                  </div>
                  <div style={{ fontSize: "11px", fontWeight: "500", color: "#64748B", marginTop: "2px" }}>
                    {d("activeSurveys")}
                  </div>
                </div>
              </div>
              <div>
                <div style={{ fontSize: "10px", color: "#0D9488", fontWeight: "600", marginBottom: "5px" }}>
                  {metrics.surveyResponses.toLocaleString()} {d("responses")}
                </div>
                <div style={{ height: "4px", backgroundColor: "#E2E8F0", borderRadius: "99px", overflow: "hidden" }}>
                  <div style={{ height: "100%", width: "84%", backgroundColor: "#0D9488", borderRadius: "99px" }} />
                </div>
              </div>
            </div>
          </div>

          {/* ── 2. Voter Category Overview (Based on Survey Data) ── */}
          <div style={{
            backgroundColor: "#FFFFFF",
            borderRadius: "12px",
            border: "1px solid #E2E8F0",
            padding: "14px 16px 16px",
            boxShadow: "0 1px 3px rgba(0,0,0,0.02)",
          }}>
            <div style={{
              display: "flex",
              alignItems: "center",
              justifyContent: "space-between",
              marginBottom: "12px",
              flexWrap: "wrap",
              gap: "6px",
            }}>
              <div style={{ display: "flex", alignItems: "center", gap: "6px" }}>
                <span style={{ fontSize: "13px", fontWeight: "700", color: "#0F172A" }}>
                  {d("voterCategoryTitle")}
                </span>
                <span style={{ fontSize: "12px", color: "#64748B" }}>
                  {d("voterCategorySub")}
                </span>
                <div title="Voter category breakdown based on surveys" style={{ display: "inline-flex", cursor: "pointer" }}>
                  <Info style={{ width: "13px", height: "13px", color: "#94A3B8" }} />
                </div>
              </div>

              <div style={{ position: "relative" }}>
                <select
                  value={constituencyFilter}
                  onChange={(e) => setConstituencyFilter(e.target.value)}
                  style={{
                    appearance: "none",
                    backgroundColor: "#FFFFFF",
                    border: "1px solid #E2E8F0",
                    borderRadius: "6px",
                    padding: "4px 24px 4px 10px",
                    fontSize: "11px",
                    fontWeight: "600",
                    color: "#334155",
                    cursor: "pointer",
                    outline: "none",
                  }}
                >
                  <option value="overall">{d("overallConstituency")}</option>
                  <option value="urban">{d("urbanQadian")}</option>
                  <option value="rural">{d("ruralNorth")}</option>
                </select>
                <ChevronDown style={{
                  position: "absolute",
                  right: "6px",
                  top: "50%",
                  transform: "translateY(-50%)",
                  width: "12px",
                  height: "12px",
                  color: "#64748B",
                  pointerEvents: "none",
                }} />
              </div>
            </div>

            <div style={{
              display: "grid",
              gridTemplateColumns: windowWidth < 480 ? "repeat(2, 1fr)" : windowWidth < 1024 ? "repeat(4, 1fr)" : "repeat(auto-fill, minmax(100px, 1fr))",
              gap: "10px",
            }}>
              {voterCategories.length === 0 && (
                <div style={{ gridColumn: "1 / -1", padding: "20px", textAlign: "center", color: "#94A3B8", fontSize: "12px" }}>No voter category data</div>
              )}
              {voterCategories.map((item) => {
                const Logo = item.Logo;
                return (
                  <div
                    key={item.party}
                    style={{
                      backgroundColor: "#FFFFFF",
                      border: "1px solid #E2E8F0",
                      borderRadius: "8px",
                      padding: "10px 12px",
                      display: "flex",
                      flexDirection: "column",
                    }}
                  >
                    <div style={{ display: "flex", alignItems: "center", gap: "6px", marginBottom: "6px" }}>
                      <Logo size={20} />
                      <span style={{ fontSize: "12px", fontWeight: "700", color: "#1E293B" }}>
                        {item.party}
                      </span>
                    </div>
                    <div style={{ fontSize: "18px", fontWeight: "800", color: "#0F172A", lineHeight: 1.1 }}>
                      {item.count.toLocaleString()}
                    </div>
                    <div style={{ fontSize: "11px", color: "#64748B", fontWeight: "600", marginTop: "3px" }}>
                      {item.pct}
                    </div>
                    <div style={{
                      height: "3px",
                      backgroundColor: item.color,
                      borderRadius: "99px",
                      marginTop: "8px",
                    }} />
                  </div>
                );
              })}
            </div>
          </div>

          {/* ── 3. Booth Map (Left) + Problems/Surveys (Right) ── */}
          <div style={{
            display: "grid",
            gridTemplateColumns: isMobile ? "1fr" : "minmax(0, 1.65fr) minmax(0, 1fr)",
            gap: "14px",
          }}>

            {/* Booth Map Card */}
            <div style={{
              backgroundColor: "#FFFFFF",
              borderRadius: "12px",
              border: "1px solid #E2E8F0",
              overflow: "hidden",
              display: "flex",
              flexDirection: "column",
              boxShadow: "0 1px 3px rgba(0,0,0,0.02)",
              position: "relative",
            }}>
              <div style={{
                padding: "12px 16px",
                borderBottom: "1px solid #F1F5F9",
                display: "flex",
                alignItems: "center",
                justifyContent: "space-between",
              }}>
                <div style={{ display: "flex", alignItems: "center", gap: "6px" }}>
                  <span style={{ fontSize: "13px", fontWeight: "700", color: "#0F172A" }}>{d("boothMap")}</span>
                  <span style={{ fontSize: "11px", color: "#64748B" }}>{d("title")}</span>
                </div>
                <div style={{ fontSize: "11px", fontWeight: "600", color: "#64748B" }}>
                  {metrics.totalBooths} Total · {metrics.assignedBooths} Active
                </div>
              </div>

              {/* Leaflet map + floating legend */}
              <div style={{ position: "relative", flex: 1, minHeight: "340px" }}>
                <div ref={leafletMapRef} style={{ width: "100%", height: "100%", minHeight: "340px" }} />

                {/* Floating stats legend */}
                <div style={{
                  position: "absolute", top: "12px", right: "12px", zIndex: 1000,
                  backgroundColor: "rgba(255,255,255,0.95)", border: "1px solid #E2E8F0",
                  borderRadius: "6px", padding: "6px 10px",
                  fontSize: "10px", fontWeight: "600", color: "#334155",
                  boxShadow: "0 2px 6px rgba(0,0,0,0.08)",
                  display: "flex", flexDirection: "column", gap: "4px",
                }}>
                  <div style={{ display: "flex", alignItems: "center", gap: "5px" }}>
                    <span style={{ width: "8px", height: "8px", borderRadius: "50%", backgroundColor: "#EF4444" }} />
                    <span>Booths ({metrics.totalBooths})</span>
                  </div>
                </div>

                {boothPins.length === 0 && (
                  <div style={{
                    position: "absolute", bottom: "12px", left: "50%", transform: "translateX(-50%)",
                    zIndex: 1000, backgroundColor: "rgba(255,255,255,0.9)", borderRadius: "6px",
                    padding: "5px 12px", fontSize: "11px", color: "#94A3B8", whiteSpace: "nowrap",
                    border: "1px solid #E2E8F0",
                  }}>
                    {d("addLatLng")}
                  </div>
                )}
              </div>
            </div>

            {/* Problems Overview + Survey Summary (Right of map) */}
            <div style={{ display: "flex", flexDirection: "column", gap: "14px" }}>

              {/* Problems Overview */}
              <div style={{
                backgroundColor: "#FFFFFF",
                borderRadius: "12px",
                border: "1px solid #E2E8F0",
                padding: "16px",
                boxShadow: "0 1px 3px rgba(0,0,0,0.02)",
                flex: 1,
              }}>
                <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", marginBottom: "14px" }}>
                  <span style={{ fontSize: "13px", fontWeight: "700", color: "#0F172A" }}>{d("problemsOverview")}</span>
                  <AlertCircle style={{ width: "14px", height: "14px", color: "#EF4444" }} />
                </div>
                <div style={{ display: "flex", flexDirection: "column", gap: "10px" }}>
                  {[
                    { labelKey: "open", value: metrics.openProblems, color: "#EF4444", bg: "#FEE2E2" },
                    { labelKey: "inProgress", value: metrics.inProgressProblems, color: "#3B82F6", bg: "#EFF6FF" },
                  ].map((item) => (
                    <div key={item.labelKey} style={{ display: "flex", alignItems: "center", justifyContent: "space-between" }}>
                      <div style={{ display: "flex", alignItems: "center", gap: "8px" }}>
                        <span style={{ width: "8px", height: "8px", borderRadius: "50%", backgroundColor: item.color }} />
                        <span style={{ fontSize: "12px", color: "#475569", fontWeight: "500" }}>{d(item.labelKey)}</span>
                      </div>
                      <span style={{
                        fontSize: "13px", fontWeight: "700", color: item.color,
                        backgroundColor: item.bg, padding: "2px 8px", borderRadius: "6px",
                      }}>{item.value}</span>
                    </div>
                  ))}
                  {metrics.openProblems === 0 && metrics.inProgressProblems === 0 && (
                    <div style={{ textAlign: "center", color: "#94A3B8", fontSize: "11px", padding: "8px 0" }}>{d("noActiveProblems")}</div>
                  )}
                </div>
              </div>

              {/* Survey Summary */}
              <div style={{
                backgroundColor: "#FFFFFF",
                borderRadius: "12px",
                border: "1px solid #E2E8F0",
                padding: "16px",
                boxShadow: "0 1px 3px rgba(0,0,0,0.02)",
                flex: 1,
              }}>
                <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", marginBottom: "14px" }}>
                  <span style={{ fontSize: "13px", fontWeight: "700", color: "#0F172A" }}>{d("surveySummary")}</span>
                  <ClipboardCheck style={{ width: "14px", height: "14px", color: "#0D9488" }} />
                </div>
                <div style={{ display: "flex", flexDirection: "column", gap: "10px" }}>
                  {[
                    { labelKey: "activeSurveys", value: metrics.activeSurveys, color: "#0D9488", bg: "#CCFBF1" },
                    { labelKey: "totalResponses", value: metrics.surveyResponses.toLocaleString(), color: "#2563EB", bg: "#EFF6FF" },
                  ].map((item) => (
                    <div key={item.labelKey} style={{ display: "flex", alignItems: "center", justifyContent: "space-between" }}>
                      <div style={{ display: "flex", alignItems: "center", gap: "8px" }}>
                        <span style={{ width: "8px", height: "8px", borderRadius: "50%", backgroundColor: item.color }} />
                        <span style={{ fontSize: "12px", color: "#475569", fontWeight: "500" }}>{d(item.labelKey)}</span>
                      </div>
                      <span style={{
                        fontSize: "13px", fontWeight: "700", color: item.color,
                        backgroundColor: item.bg, padding: "2px 8px", borderRadius: "6px",
                      }}>{item.value}</span>
                    </div>
                  ))}
                  {metrics.activeSurveys === 0 && (
                    <div style={{ textAlign: "center", color: "#94A3B8", fontSize: "11px", padding: "8px 0" }}>{d("noActiveSurveys")}</div>
                  )}
                </div>
              </div>

            </div>

          </div>

        </div>

        {/* ════ RIGHT COLUMN (STARTING AT THE TOP BELOW THE HEADER) ════ */}
        <div style={{ display: "flex", flexDirection: "column", gap: "16px" }}>

          {/* ── Notifications Card (AT THE VERY TOP) ── */}
          <div style={{
            backgroundColor: "#FFFFFF",
            borderRadius: "12px",
            border: "1px solid #E2E8F0",
            padding: "16px",
            boxShadow: "0 1px 3px rgba(0,0,0,0.02)",
            display: "flex",
            flexDirection: "column",
            flex: 1,
          }}>
            <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", marginBottom: "14px" }}>
              <span style={{ fontSize: "14px", fontWeight: "700", color: "#0F172A" }}>
                {d("notifications")}
              </span>
              <button
                onClick={() => router.push("/SuperAdmin/notifications")}
                style={{
                  border: "none",
                  background: "none",
                  fontSize: "12px",
                  fontWeight: "600",
                  color: "#2563EB",
                  cursor: "pointer",
                  padding: 0,
                }}
              >
                {d("viewAll")}
              </button>
            </div>

            <div style={{ display: "flex", flexDirection: "column", gap: "12px" }}>
              {notificationsList.length === 0 && (
                <div style={{ padding: "20px", textAlign: "center", color: "#94A3B8", fontSize: "12px" }}>{d("noNotifications")}</div>
              )}
              {notificationsList.map((n) => {
                const typ = n.type || "";
                let iconColor = "#64748B", iconBg = "#F1F5F9", IconEl = Bell;
                if (typ.startsWith("grievance_") || typ === "problem") { iconColor = "#EF4444"; iconBg = "#FEE2E2"; IconEl = AlertCircle; }
                else if (typ.startsWith("task_"))       { iconColor = "#2563EB"; iconBg = "#EFF6FF"; IconEl = CheckCircle; }
                else if (typ.startsWith("meeting_"))    { iconColor = "#8B5CF6"; iconBg = "#F5F3FF"; IconEl = Calendar; }
                else if (typ.startsWith("survey_") || typ === "survey") { iconColor = "#0D9488"; iconBg = "#CCFBF1"; IconEl = FileText; }
                else if (typ.startsWith("correction_")) { iconColor = "#F59E0B"; iconBg = "#FEF3C7"; IconEl = Users; }
                else if (typ === "special_notification") { iconColor = "#7C3AED"; iconBg = "#F5F3FF"; IconEl = Megaphone; }
                const timeLabel = n.createdAt ? new Date(n.createdAt).toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" }) : "";
                return (
                  <div key={n.id} style={{ display: "flex", alignItems: "flex-start", gap: "10px" }}>
                    <div style={{
                      width: "28px", height: "28px", borderRadius: "6px", backgroundColor: iconBg,
                      display: "flex", alignItems: "center", justifyContent: "center",
                      flexShrink: 0, marginTop: "2px", color: iconColor,
                    }}>
                      <IconEl style={{ width: "15px", height: "15px" }} />
                    </div>
                    <div style={{ flex: 1, minWidth: 0 }}>
                      <div style={{ fontSize: "12px", fontWeight: n.isRead ? "500" : "700", color: "#0F172A", lineHeight: 1.25 }}>
                        {n.title || n.message}
                      </div>
                      {n.message && n.title && (
                        <div style={{ fontSize: "11px", color: "#64748B", marginTop: "2px", whiteSpace: "nowrap", overflow: "hidden", textOverflow: "ellipsis" }}>
                          {n.message}
                        </div>
                      )}
                      <div style={{ fontSize: "10px", color: "#94A3B8", marginTop: "2px" }}>{timeLabel}</div>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>

          {/* ── Today's Schedule Card (Directly Below Notifications) ── */}
          <div style={{
            backgroundColor: "#FFFFFF",
            borderRadius: "12px",
            border: "1px solid #E2E8F0",
            padding: "16px",
            boxShadow: "0 1px 3px rgba(0,0,0,0.02)",
            display: "flex",
            flexDirection: "column",
            flex: 1,
          }}>
            <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", marginBottom: "14px" }}>
              <span style={{ fontSize: "14px", fontWeight: "700", color: "#0F172A" }}>
                {d("todaySchedule")}
              </span>
              <button
                onClick={() => router.push("/SuperAdmin/meetings")}
                style={{
                  border: "none",
                  background: "none",
                  fontSize: "12px",
                  fontWeight: "600",
                  color: "#2563EB",
                  cursor: "pointer",
                  padding: 0,
                }}
              >
                {d("viewAll")}
              </button>
            </div>

            <div style={{ display: "flex", flexDirection: "column", gap: "12px" }}>
              {scheduleList.length === 0 && (
                <div style={{ padding: "20px", textAlign: "center", color: "#94A3B8", fontSize: "12px" }}>{d("noMeetings")}</div>
              )}
              {scheduleList.map((item, idx) => (
                <div key={idx} style={{ display: "flex", alignItems: "flex-start", gap: "10px" }}>
                  <div style={{ display: "flex", alignItems: "center", gap: "6px", width: "70px", flexShrink: 0 }}>
                    <span style={{ width: "6px", height: "6px", borderRadius: "50%", backgroundColor: "#2563EB" }} />
                    <span style={{ fontSize: "10px", color: "#64748B", fontWeight: "600", whiteSpace: "nowrap" }}>
                      {item.time}
                    </span>
                  </div>
                  <div>
                    <div style={{ fontSize: "12px", fontWeight: "700", color: "#0F172A", lineHeight: 1.2 }}>
                      {item.title}
                    </div>
                    <div style={{ fontSize: "11px", color: "#64748B", marginTop: "2px" }}>
                      {item.location}
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </div>

        </div>

      </div>

      {/* ── BOTTOM FULL-WIDTH ROW: 3 DATA TABLES ──────────────────────────────
          Team Activity | Recent Problems | Special Notifications
      ──────────────────────────────────────────────────────────────────────── */}
      <div style={{
        display: "grid",
        gridTemplateColumns: windowWidth < 640 ? "1fr" : windowWidth < 1200 ? "repeat(2, 1fr)" : "repeat(3, 1fr)",
        gap: "16px",
        minWidth: 0,
      }}>

        {/* Table 1: Team Activity */}
        <div style={{
          backgroundColor: "#FFFFFF",
          borderRadius: "12px",
          border: "1px solid #E2E8F0",
          padding: "16px",
          boxShadow: "0 1px 3px rgba(0,0,0,0.02)",
        }}>
          <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", marginBottom: "12px" }}>
            <span style={{ fontSize: "13px", fontWeight: "700", color: "#0F172A" }}>{d("teamActivity")}</span>
            <button
              onClick={() => router.push("/SuperAdmin/teams")}
              style={{ border: "none", background: "none", fontSize: "11px", fontWeight: "600", color: "#2563EB", cursor: "pointer", padding: 0 }}
            >
              {d("viewAll")}
            </button>
          </div>

          <div style={{ overflowX: "auto" }}>
          <table style={{ width: "100%", minWidth: "360px", borderCollapse: "collapse", fontSize: "12px" }}>
            <thead>
              <tr style={{ borderBottom: "1px solid #F1F5F9", textAlign: "left" }}>
                <th style={{ padding: "6px 8px", color: "#64748B", fontWeight: "600", fontSize: "11px" }}>{d("colTeam")}</th>
                <th style={{ padding: "6px 8px", color: "#64748B", fontWeight: "600", fontSize: "11px" }}>{d("colMembers")}</th>
                <th style={{ padding: "6px 8px", color: "#64748B", fontWeight: "600", fontSize: "11px" }}>{d("colTasks")}</th>
                <th style={{ padding: "6px 8px", color: "#64748B", fontWeight: "600", fontSize: "11px" }}>{d("colStatus")}</th>
              </tr>
            </thead>
            <tbody>
              {teamsList.length === 0 && (
                <tr><td colSpan={4} style={{ padding: "20px", textAlign: "center", color: "#94A3B8", fontSize: "12px" }}>{d("noTeams")}</td></tr>
              )}
              {teamsList.slice(0, 5).map((team) => {
                const tc = teamTaskMap[team.id] || { tasks: 0, grievances: 0 };
                const totalAssigned = tc.tasks + tc.grievances;
                return (
                  <tr key={team.id} style={{ borderBottom: "1px solid #F8FAFC", cursor: "pointer" }}
                    onClick={() => openTeamModal(team)}>
                    <td style={{ padding: "8px 8px", fontWeight: "600", color: "#0F172A", maxWidth: "110px", overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>{team.name}</td>
                    <td style={{ padding: "8px 8px", color: "#475569" }}>{team.members?.length ?? 0}</td>
                    <td style={{ padding: "8px 8px" }}>
                      {totalAssigned > 0 ? (
                        <span style={{ fontSize: "11px", color: "#334155" }}>
                          {tc.tasks > 0 && <span style={{ color: "#2563EB", fontWeight: "600" }}>{tc.tasks}T</span>}
                          {tc.tasks > 0 && tc.grievances > 0 && <span style={{ color: "#94A3B8", margin: "0 2px" }}>+</span>}
                          {tc.grievances > 0 && <span style={{ color: "#EF4444", fontWeight: "600" }}>{tc.grievances}G</span>}
                        </span>
                      ) : (
                        <span style={{ color: "#94A3B8", fontSize: "11px" }}>—</span>
                      )}
                    </td>
                    <td style={{ padding: "8px 8px" }}>
                      <span style={{ fontSize: "11px", fontWeight: "600", color: "#10B981", backgroundColor: "#DCFCE7", padding: "2px 7px", borderRadius: "5px" }}>{d("statusActive")}</span>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
          </div>
        </div>

        {/* Table 2: Recent Problems */}
        <div style={{
          backgroundColor: "#FFFFFF",
          borderRadius: "12px",
          border: "1px solid #E2E8F0",
          padding: "16px",
          boxShadow: "0 1px 3px rgba(0,0,0,0.02)",
        }}>
          <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", marginBottom: "12px" }}>
            <span style={{ fontSize: "13px", fontWeight: "700", color: "#0F172A" }}>{d("recentProblems")}</span>
            <button
              onClick={() => router.push("/SuperAdmin/grievances")}
              style={{ border: "none", background: "none", fontSize: "11px", fontWeight: "600", color: "#2563EB", cursor: "pointer", padding: 0 }}
            >
              {d("viewAll")}
            </button>
          </div>

          <div style={{ overflowX: "auto" }}>
          <table style={{ width: "100%", minWidth: "420px", borderCollapse: "collapse", fontSize: "12px" }}>
            <thead>
              <tr style={{ borderBottom: "1px solid #F1F5F9", textAlign: "left" }}>
                <th style={{ padding: "6px 6px", color: "#64748B", fontWeight: "600", fontSize: "11px" }}>{d("colTicket")}</th>
                <th style={{ padding: "6px 6px", color: "#64748B", fontWeight: "600", fontSize: "11px" }}>{d("colIssue")}</th>
                <th style={{ padding: "6px 6px", color: "#64748B", fontWeight: "600", fontSize: "11px" }}>{d("colBooth")}</th>
                <th style={{ padding: "6px 6px", color: "#64748B", fontWeight: "600", fontSize: "11px" }}>{d("colStatus")}</th>
                <th style={{ padding: "6px 6px", color: "#64748B", fontWeight: "600", fontSize: "11px" }}>{d("colTime")}</th>
              </tr>
            </thead>
            <tbody>
              {displayedProblems.length === 0 && (
                <tr><td colSpan={5} style={{ padding: "20px", textAlign: "center", color: "#94A3B8", fontSize: "12px" }}>{d("noProblems")}</td></tr>
              )}
              {displayedProblems.map((row) => {
                const st = row.status || "new";
                const statusColor = st === "new" ? "#EF4444" : st === "in_progress" ? "#3B82F6" : st === "assigned" ? "#F59E0B" : "#10B981";
                const statusLabel = st === "new" ? d("statusNew") : st === "in_progress" ? d("statusInProgress") : st === "assigned" ? d("statusNew") : d("statusResolved");
                const timeLabel = row.createdAt ? new Date(row.createdAt).toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" }) : "";
                return (
                  <tr
                    key={row.id}
                    style={{ borderBottom: "1px solid #F8FAFC", cursor: "pointer" }}
                    onClick={() => setSelectedGrievanceId(row.id)}
                  >
                    <td style={{ padding: "8px 6px", color: "#64748B", fontFamily: "monospace", fontSize: "11px" }}>{row.ticketId || row.id}</td>
                    <td style={{ padding: "8px 6px", fontWeight: "600", color: "#0F172A", maxWidth: "110px", overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>
                      {row.category || row.title}
                    </td>
                    <td style={{ padding: "8px 6px", color: "#475569" }}>{row.booth?.name || row.booth?.boothNumber || "—"}</td>
                    <td style={{ padding: "8px 6px" }}>
                      <span style={{ display: "inline-flex", alignItems: "center", gap: "5px", fontSize: "11px", fontWeight: "600", color: statusColor }}>
                        <span style={{ width: "6px", height: "6px", borderRadius: "50%", backgroundColor: statusColor }} />
                        {statusLabel}
                      </span>
                    </td>
                    <td style={{ padding: "8px 6px", color: "#94A3B8", fontSize: "11px" }}>{timeLabel}</td>
                  </tr>
                );
              })}
            </tbody>
          </table>
          </div>
        </div>

        {/* Table 3: Special Notifications */}
        <div style={{
          backgroundColor: "#FFFFFF",
          borderRadius: "12px",
          border: "1px solid #E2E8F0",
          padding: "16px",
          boxShadow: "0 1px 3px rgba(0,0,0,0.02)",
          gridColumn: windowWidth >= 640 && windowWidth < 1200 ? "1 / -1" : "auto",
          minWidth: 0,
        }}>
          <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", marginBottom: "12px" }}>
            <span style={{ fontSize: "13px", fontWeight: "700", color: "#0F172A" }}>
              {d("specialNotifications") || "Special Notifications"}
            </span>
            <button
              onClick={() => router.push("/SuperAdmin/special-notifications")}
              style={{ border: "none", background: "none", fontSize: "11px", fontWeight: "600", color: "#2563EB", cursor: "pointer", padding: 0 }}
            >
              {d("viewAll")}
            </button>
          </div>

          <div style={{ overflowX: "auto" }}>
          <table style={{ width: "100%", minWidth: "360px", borderCollapse: "collapse", fontSize: "12px" }}>
            <thead>
              <tr style={{ borderBottom: "1px solid #F1F5F9", textAlign: "left" }}>
                <th style={{ padding: "6px 8px", color: "#64748B", fontWeight: "600", fontSize: "11px" }}>
                  {t("specialNotifications.colTitle") || "Title"}
                </th>
                <th style={{ padding: "6px 8px", color: "#64748B", fontWeight: "600", fontSize: "11px" }}>
                  {t("specialNotifications.colTarget") || "Audience"}
                </th>
                <th style={{ padding: "6px 8px", color: "#64748B", fontWeight: "600", fontSize: "11px", textAlign: "center" }}>
                  {t("specialNotifications.colRecipients") || "Recipients"}
                </th>
                <th style={{ padding: "6px 8px", color: "#64748B", fontWeight: "600", fontSize: "11px" }}>
                  {t("specialNotifications.colDate") || "Time"}
                </th>
              </tr>
            </thead>
            <tbody>
              {specialNotificationsList.length === 0 ? (
                <tr>
                  <td colSpan={4} style={{ padding: "20px", textAlign: "center", color: "#94A3B8", fontSize: "12px" }}>
                    {d("noSpecialNotifications") || "No special notifications sent yet"}
                  </td>
                </tr>
              ) : (
                specialNotificationsList.map((sn) => {
                  let targetLabel = sn.targetType;
                  let badgeBg = "#EFF6FF", badgeColor = "#1D4ED8";
                  if (sn.targetType === "all_managers") {
                    targetLabel = t("specialNotifications.target_all_managers") || "All Managers";
                    badgeBg = "#EFF6FF"; badgeColor = "#1D4ED8";
                  } else if (sn.targetType === "all_volunteers") {
                    targetLabel = t("specialNotifications.target_all_volunteers") || "All Volunteers";
                    badgeBg = "#F0FDF4"; badgeColor = "#16A34A";
                  } else if (sn.targetType === "all_users") {
                    targetLabel = t("specialNotifications.target_all_users") || "All Users";
                    badgeBg = "#F5F3FF"; badgeColor = "#7C3AED";
                  } else if (sn.targetType === "individual") {
                    targetLabel = t("specialNotifications.target_individual") || "Individual";
                    badgeBg = "#FFF7ED"; badgeColor = "#C2410C";
                  } else if (sn.targetType === "by_locality") {
                    targetLabel = sn.targetLocality?.name ? sn.targetLocality.name : (t("specialNotifications.target_by_locality") || "By Area");
                    badgeBg = "#ECFDF5"; badgeColor = "#059669";
                  } else if (sn.targetType === "by_booth") {
                    targetLabel = sn.targetBooth?.boothNumber ? `Booth #${sn.targetBooth.boothNumber}` : (t("specialNotifications.target_by_booth") || "By Booth");
                    badgeBg = "#FEF3C7"; badgeColor = "#B45309";
                  }

                  const timeLabel = sn.createdAt
                    ? new Date(sn.createdAt).toLocaleDateString([], { month: "short", day: "numeric" })
                    : "—";

                  return (
                    <tr
                      key={sn.id}
                      onClick={() => router.push("/SuperAdmin/special-notifications")}
                      style={{ borderBottom: "1px solid #F1F5F9", cursor: "pointer", transition: "background-color 0.1s" }}
                      onMouseEnter={e => { e.currentTarget.style.backgroundColor = "#F8FAFC"; }}
                      onMouseLeave={e => { e.currentTarget.style.backgroundColor = "transparent"; }}
                    >
                      <td style={{ padding: "8px 6px", fontWeight: "600", color: "#0F172A", maxWidth: "120px" }}>
                        <div style={{ overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>
                          {sn.title}
                        </div>
                      </td>
                      <td style={{ padding: "8px 6px" }}>
                        <span style={{
                          display: "inline-block",
                          fontSize: "10px",
                          fontWeight: "700",
                          backgroundColor: badgeBg,
                          color: badgeColor,
                          borderRadius: "4px",
                          padding: "2px 6px",
                          whiteSpace: "nowrap",
                        }}>
                          {targetLabel}
                        </span>
                      </td>
                      <td style={{ padding: "8px 6px", textAlign: "center", fontWeight: "700", color: "#0F172A" }}>
                        {sn.recipientCount || 0}
                      </td>
                      <td style={{ padding: "8px 6px", color: "#94A3B8", fontSize: "11px", whiteSpace: "nowrap" }}>
                        {timeLabel}
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
          </div>
        </div>

      </div>

      {/* ── TEAM DETAIL MODAL ──────────────────────────────────────────────── */}
      {teamModal && (
        <div
          style={{ position: "fixed", inset: 0, zIndex: 1000, backgroundColor: "rgba(15,23,42,0.55)", backdropFilter: "blur(3px)", display: "flex", alignItems: "center", justifyContent: "center", padding: "16px" }}
          onClick={() => setTeamModal(null)}
        >
          <div
            style={{ backgroundColor: "#FFFFFF", borderRadius: "16px", width: "100%", maxWidth: "680px", maxHeight: "80vh", display: "flex", flexDirection: "column", boxShadow: "0 25px 50px -12px rgba(0,0,0,0.25)", overflow: "hidden" }}
            onClick={e => e.stopPropagation()}
          >
            {/* Header */}
            <div style={{ padding: "18px 20px 14px", borderBottom: "1px solid #F1F5F9", display: "flex", alignItems: "center", justifyContent: "space-between", flexShrink: 0 }}>
              <div>
                <div style={{ fontSize: "15px", fontWeight: "700", color: "#0F172A" }}>{teamModal.team.name}</div>
                <div style={{ fontSize: "12px", color: "#64748B", marginTop: "2px" }}>
                  {teamModal.team.members?.length ?? 0} members
                  {teamModal.team.locality?.name && ` · ${teamModal.team.locality.name}`}
                </div>
              </div>
              <button onClick={() => setTeamModal(null)} style={{ border: "none", background: "#F1F5F9", borderRadius: "8px", padding: "6px 8px", cursor: "pointer", color: "#64748B" }}>
                <X style={{ width: "16px", height: "16px" }} />
              </button>
            </div>

            {/* Stats row */}
            <div style={{ display: "flex", gap: "1px", backgroundColor: "#F1F5F9", flexShrink: 0 }}>
              {[
                { label: "Active Tasks", value: teamModal.tasks.length, color: "#2563EB", bg: "#EFF6FF" },
                { label: "Open Grievances", value: teamModal.grievances.length, color: "#EF4444", bg: "#FEF2F2" },
                { label: "Total Open", value: teamModal.tasks.length + teamModal.grievances.length, color: "#0F172A", bg: "#F8FAFC" },
              ].map(s => (
                <div key={s.label} style={{ flex: 1, backgroundColor: s.bg, padding: "10px 16px", textAlign: "center" }}>
                  <div style={{ fontSize: "20px", fontWeight: "800", color: s.color }}>{s.value}</div>
                  <div style={{ fontSize: "11px", color: "#64748B", fontWeight: "600" }}>{s.label}</div>
                </div>
              ))}
            </div>

            {/* Body */}
            <div style={{ flex: 1, overflowY: "auto", padding: "16px 20px" }}>
              {teamModal.loading && (
                <div style={{ padding: "40px", textAlign: "center", color: "#94A3B8", fontSize: "13px" }}>Loading...</div>
              )}

              {!teamModal.loading && teamModal.tasks.length === 0 && teamModal.grievances.length === 0 && (
                <div style={{ padding: "40px", textAlign: "center", color: "#94A3B8", fontSize: "13px" }}>No active tasks or open grievances for this team</div>
              )}

              {/* Tasks section */}
              {!teamModal.loading && teamModal.tasks.length > 0 && (
                <div style={{ marginBottom: "20px" }}>
                  <div style={{ fontSize: "12px", fontWeight: "700", color: "#2563EB", marginBottom: "8px", textTransform: "uppercase", letterSpacing: "0.05em" }}>
                    Active Tasks ({teamModal.tasks.length})
                  </div>
                  <div style={{ display: "flex", flexDirection: "column", gap: "8px" }}>
                    {teamModal.tasks.map(task => {
                      const st = task.status || "pending";
                      const stColor = st === "completed" ? "#10B981" : st === "overdue" ? "#EF4444" : st === "in_progress" ? "#3B82F6" : "#F59E0B";
                      const stBg   = st === "completed" ? "#DCFCE7" : st === "overdue" ? "#FEE2E2" : st === "in_progress" ? "#EFF6FF" : "#FEF3C7";
                      return (
                        <div key={task.id} style={{ backgroundColor: "#F8FAFC", border: "1px solid #E2E8F0", borderRadius: "10px", padding: "12px 14px", display: "flex", alignItems: "center", gap: "12px", cursor: "pointer" }}
                          onClick={() => setSelectedTask(task)}>
                          <div style={{ width: "32px", height: "32px", borderRadius: "8px", backgroundColor: "#EFF6FF", display: "flex", alignItems: "center", justifyContent: "center", flexShrink: 0 }}>
                            <ClipboardCheck style={{ width: "16px", height: "16px", color: "#2563EB" }} />
                          </div>
                          <div style={{ flex: 1, minWidth: 0 }}>
                            <div style={{ fontSize: "13px", fontWeight: "600", color: "#0F172A", whiteSpace: "nowrap", overflow: "hidden", textOverflow: "ellipsis" }}>{task.title || task.description || "Task"}</div>
                            <div style={{ fontSize: "11px", color: "#64748B", marginTop: "2px" }}>
                              {task.assignee ? `${task.assignee.firstName} ${task.assignee.lastName}` : "Unassigned"}
                              {task.dueDate && ` · Due ${new Date(task.dueDate).toLocaleDateString()}`}
                            </div>
                          </div>
                          <span style={{ fontSize: "11px", fontWeight: "600", color: stColor, backgroundColor: stBg, padding: "2px 8px", borderRadius: "5px", flexShrink: 0 }}>
                            {st.replace("_", " ")}
                          </span>
                        </div>
                      );
                    })}
                  </div>
                </div>
              )}

              {/* Grievances section */}
              {!teamModal.loading && teamModal.grievances.length > 0 && (
                <div>
                  <div style={{ fontSize: "12px", fontWeight: "700", color: "#EF4444", marginBottom: "8px", textTransform: "uppercase", letterSpacing: "0.05em" }}>
                    Open Grievances ({teamModal.grievances.length})
                  </div>
                  <div style={{ display: "flex", flexDirection: "column", gap: "8px" }}>
                    {teamModal.grievances.map(g => {
                      const st = g.status || "new";
                      const stColor = st === "resolved" ? "#10B981" : st === "in_progress" ? "#3B82F6" : st === "assigned" ? "#F59E0B" : "#EF4444";
                      const stBg   = st === "resolved" ? "#DCFCE7" : st === "in_progress" ? "#EFF6FF" : st === "assigned" ? "#FEF3C7" : "#FEE2E2";
                      return (
                        <div key={g.id} style={{ backgroundColor: "#F8FAFC", border: "1px solid #E2E8F0", borderRadius: "10px", padding: "12px 14px", display: "flex", alignItems: "center", gap: "12px", cursor: "pointer" }}
                          onClick={() => setSelectedGrievanceId(g.id)}>
                          <div style={{ width: "32px", height: "32px", borderRadius: "8px", backgroundColor: "#FEE2E2", display: "flex", alignItems: "center", justifyContent: "center", flexShrink: 0 }}>
                            <AlertCircle style={{ width: "16px", height: "16px", color: "#EF4444" }} />
                          </div>
                          <div style={{ flex: 1, minWidth: 0 }}>
                            <div style={{ fontSize: "13px", fontWeight: "600", color: "#0F172A" }}>
                              <span style={{ fontFamily: "monospace", fontSize: "11px", color: "#64748B", marginRight: "6px" }}>{g.ticketId}</span>
                              {g.category || g.title || "Grievance"}
                            </div>
                            <div style={{ fontSize: "11px", color: "#64748B", marginTop: "2px" }}>
                              {g.booth?.name || g.locality?.name || "—"}
                              {g.createdAt && ` · ${new Date(g.createdAt).toLocaleDateString()}`}
                            </div>
                          </div>
                          <span style={{ fontSize: "11px", fontWeight: "600", color: stColor, backgroundColor: stBg, padding: "2px 8px", borderRadius: "5px", flexShrink: 0 }}>
                            {st.replace("_", " ")}
                          </span>
                        </div>
                      );
                    })}
                  </div>
                </div>
              )}
            </div>
          </div>
        </div>
      )}

      {/* ── BOOTH DETAIL & ISSUES MODAL (From Map Pin Click) ──────────────── */}
      {boothModal && (
        <div
          style={{
            position: "fixed",
            inset: 0,
            zIndex: 1050,
            backgroundColor: "rgba(15,23,42,0.6)",
            backdropFilter: "blur(4px)",
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            padding: "16px",
          }}
          onClick={() => setBoothModal(null)}
        >
          <div
            style={{
              backgroundColor: "#FFFFFF",
              borderRadius: "16px",
              width: "100%",
              maxWidth: "720px",
              maxHeight: "85vh",
              display: "flex",
              flexDirection: "column",
              boxShadow: "0 25px 50px -12px rgba(0,0,0,0.25)",
              overflow: "hidden",
            }}
            onClick={e => e.stopPropagation()}
          >
            {/* Modal Header */}
            <div style={{ padding: "18px 22px 14px", borderBottom: "1px solid #F1F5F9", display: "flex", alignItems: "flex-start", justifyContent: "space-between", flexShrink: 0 }}>
              <div style={{ display: "flex", alignItems: "flex-start", gap: "10px" }}>
                <div style={{
                  width: "38px", height: "38px", borderRadius: "10px",
                  backgroundColor: "#FEF2F2", color: "#EF4444",
                  display: "flex", alignItems: "center", justifyContent: "center", flexShrink: 0, marginTop: "2px",
                }}>
                  <MapPin style={{ width: "20px", height: "20px" }} />
                </div>
                <div>
                  <div style={{ display: "flex", alignItems: "center", gap: "8px", flexWrap: "wrap" }}>
                    <span style={{ fontSize: "16px", fontWeight: "800", color: "#0F172A" }}>
                      Booth #{boothModal.booth.boothNumber} — {boothModal.booth.name}
                    </span>
                    <span style={{
                      fontSize: "11px", fontWeight: "700",
                      backgroundColor: boothModal.booth.active ? "#DCFCE7" : "#F1F5F9",
                      color: boothModal.booth.active ? "#16A34A" : "#64748B",
                      padding: "2px 8px", borderRadius: "6px",
                    }}>
                      {boothModal.booth.active ? "Active" : "Inactive"}
                    </span>
                  </div>
                  <div style={{ fontSize: "12px", color: "#64748B", marginTop: "3px", display: "flex", alignItems: "center", gap: "8px", flexWrap: "wrap" }}>
                    {boothModal.booth.locality && (
                      <span style={{ display: "inline-flex", alignItems: "center", gap: "3px" }}>
                        <Building2 style={{ width: "12px", height: "12px" }} />
                        {boothModal.booth.locality}
                      </span>
                    )}
                    {boothModal.details?.pollingStation?.name && (
                      <span>· Station: {boothModal.details.pollingStation.name}</span>
                    )}
                  </div>
                </div>
              </div>

              <div style={{ display: "flex", alignItems: "center", gap: "8px" }}>
                <button
                  onClick={() => {
                    const bId = boothModal.booth.id;
                    setBoothModal(null);
                    router.push(`/SuperAdmin/booths/${bId}`);
                  }}
                  style={{
                    backgroundColor: "#EFF6FF",
                    color: "#2563EB",
                    border: "1px solid #BFDBFE",
                    borderRadius: "8px",
                    padding: "6px 12px",
                    fontSize: "12px",
                    fontWeight: "600",
                    cursor: "pointer",
                    display: "flex",
                    alignItems: "center",
                    gap: "4px",
                  }}
                >
                  <span>Booth Page</span>
                  <ChevronRight style={{ width: "13px", height: "13px" }} />
                </button>
                <button
                  onClick={() => setBoothModal(null)}
                  style={{ border: "none", background: "#F1F5F9", borderRadius: "8px", padding: "6px 8px", cursor: "pointer", color: "#64748B" }}
                >
                  <X style={{ width: "16px", height: "16px" }} />
                </button>
              </div>
            </div>

            {/* Quick KPI Stats Row */}
            <div style={{ display: "flex", gap: "1px", backgroundColor: "#F1F5F9", flexShrink: 0 }}>
              {[
                { label: "Total Voters", value: (boothModal.details?.totalVoters ?? boothModal.booth.voters ?? 0).toLocaleString(), color: "#0F172A", bg: "#FFFFFF" },
                { label: "Open Issues", value: boothModal.issues.filter(g => g.status !== "resolved" && g.status !== "closed").length, color: "#EF4444", bg: "#FEF2F2" },
                { label: "Resolved Issues", value: boothModal.issues.filter(g => g.status === "resolved" || g.status === "closed").length, color: "#16A34A", bg: "#F0FDF4" },
                { label: "Active Tasks", value: boothModal.tasks.filter(t => t.status !== "completed" && t.status !== "cancelled").length, color: "#2563EB", bg: "#EFF6FF" },
              ].map(s => (
                <div key={s.label} style={{ flex: 1, backgroundColor: s.bg, padding: "10px 14px", textAlign: "center" }}>
                  <div style={{ fontSize: "18px", fontWeight: "800", color: s.color }}>{s.value}</div>
                  <div style={{ fontSize: "11px", color: "#64748B", fontWeight: "600", marginTop: "1px" }}>{s.label}</div>
                </div>
              ))}
            </div>

            {/* Modal Body: Issues & Tasks list */}
            <div style={{ flex: 1, overflowY: "auto", padding: "18px 22px" }}>
              {boothModal.loading && (
                <div style={{ padding: "40px", textAlign: "center", color: "#94A3B8", fontSize: "13px" }}>
                  Loading booth issues & details…
                </div>
              )}

              {!boothModal.loading && boothModal.issues.length === 0 && (
                <div style={{ padding: "40px 20px", textAlign: "center" }}>
                  <div style={{ width: "44px", height: "44px", borderRadius: "50%", backgroundColor: "#DCFCE7", color: "#16A34A", display: "flex", alignItems: "center", justifyContent: "center", margin: "0 auto 12px" }}>
                    <CheckCircle style={{ width: "22px", height: "22px" }} />
                  </div>
                  <div style={{ fontSize: "14px", fontWeight: "700", color: "#0F172A" }}>
                    No Issues Reported for this Booth
                  </div>
                  <div style={{ fontSize: "12px", color: "#64748B", marginTop: "4px" }}>
                    There are no open complaints or grievances recorded in this polling area.
                  </div>
                </div>
              )}

              {/* Issues list */}
              {!boothModal.loading && boothModal.issues.length > 0 && (
                <div style={{ marginBottom: "20px" }}>
                  <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", marginBottom: "10px" }}>
                    <div style={{ fontSize: "12px", fontWeight: "800", color: "#EF4444", textTransform: "uppercase", letterSpacing: "0.05em", display: "flex", alignItems: "center", gap: "6px" }}>
                      <AlertCircle style={{ width: "14px", height: "14px" }} />
                      <span>Reported Issues in this Area ({boothModal.issues.length})</span>
                    </div>
                    <span style={{ fontSize: "11px", color: "#64748B" }}>Click any issue to inspect details</span>
                  </div>

                  <div style={{ display: "flex", flexDirection: "column", gap: "8px" }}>
                    {boothModal.issues.map(g => {
                      const st = g.status || "new";
                      const stColor = st === "resolved" || st === "closed" ? "#16A34A" : st === "in_progress" ? "#2563EB" : st === "assigned" ? "#F59E0B" : "#EF4444";
                      const stBg   = st === "resolved" || st === "closed" ? "#DCFCE7" : st === "in_progress" ? "#EFF6FF" : st === "assigned" ? "#FEF3C7" : "#FEE2E2";
                      const urgencyColor = g.urgency === "urgent" || g.urgency === "high" ? "#EF4444" : "#64748B";

                      return (
                        <div
                          key={g.id}
                          style={{
                            backgroundColor: "#FFFFFF",
                            border: "1px solid #E2E8F0",
                            borderRadius: "10px",
                            padding: "12px 14px",
                            display: "flex",
                            alignItems: "flex-start",
                            gap: "12px",
                            cursor: "pointer",
                            transition: "all 0.15s",
                            boxShadow: "0 1px 2px rgba(0,0,0,0.02)",
                          }}
                          onClick={() => setSelectedGrievanceId(g.id)}
                          onMouseEnter={e => { e.currentTarget.style.backgroundColor = "#F8FAFC"; e.currentTarget.style.borderColor = "#CBD5E1"; }}
                          onMouseLeave={e => { e.currentTarget.style.backgroundColor = "#FFFFFF"; e.currentTarget.style.borderColor = "#E2E8F0"; }}
                        >
                          <div style={{
                            width: "32px", height: "32px", borderRadius: "8px",
                            backgroundColor: stBg, color: stColor,
                            display: "flex", alignItems: "center", justifyContent: "center", flexShrink: 0, marginTop: "2px",
                          }}>
                            <AlertCircle style={{ width: "16px", height: "16px" }} />
                          </div>

                          <div style={{ flex: 1, minWidth: 0 }}>
                            <div style={{ display: "flex", alignItems: "center", gap: "8px", flexWrap: "wrap" }}>
                              <span style={{ fontFamily: "monospace", fontSize: "11px", fontWeight: "700", color: "#2563EB" }}>
                                {g.ticketId}
                              </span>
                              <span style={{ fontSize: "13px", fontWeight: "700", color: "#0F172A" }}>
                                {g.category ? g.category.replace(/_/g, " ").toUpperCase() : "Civic Issue"}
                              </span>
                              {g.urgency && (
                                <span style={{ fontSize: "10px", fontWeight: "700", color: urgencyColor, textTransform: "uppercase" }}>
                                  · {g.urgency}
                                </span>
                              )}
                            </div>

                            {g.narrative && (
                              <div style={{ fontSize: "12px", color: "#475569", marginTop: "3px", lineHeight: 1.4, display: "-webkit-box", WebkitLineClamp: 2, WebkitBoxOrient: "vertical", overflow: "hidden" }}>
                                {g.narrative}
                              </div>
                            )}

                            <div style={{ fontSize: "11px", color: "#94A3B8", marginTop: "4px", display: "flex", alignItems: "center", gap: "8px" }}>
                              {g.citizenName && <span>Reported by: {g.citizenName}</span>}
                              {g.approximateLocation && <span>📍 {g.approximateLocation}</span>}
                              {g.createdAt && <span>· {new Date(g.createdAt).toLocaleDateString([], { month: "short", day: "numeric", hour: "2-digit", minute: "2-digit" })}</span>}
                            </div>
                          </div>

                          <span style={{ fontSize: "11px", fontWeight: "700", color: stColor, backgroundColor: stBg, padding: "3px 8px", borderRadius: "6px", flexShrink: 0 }}>
                            {st.replace(/_/g, " ").toUpperCase()}
                          </span>
                        </div>
                      );
                    })}
                  </div>
                </div>
              )}

              {/* Tasks list (if any active in booth) */}
              {!boothModal.loading && boothModal.tasks.length > 0 && (
                <div>
                  <div style={{ fontSize: "12px", fontWeight: "800", color: "#2563EB", textTransform: "uppercase", letterSpacing: "0.05em", marginBottom: "10px", display: "flex", alignItems: "center", gap: "6px" }}>
                    <ClipboardCheck style={{ width: "14px", height: "14px" }} />
                    <span>Active Field Tasks in Booth ({boothModal.tasks.length})</span>
                  </div>
                  <div style={{ display: "flex", flexDirection: "column", gap: "8px" }}>
                    {boothModal.tasks.map(task => (
                      <div
                        key={task.id}
                        style={{ backgroundColor: "#F8FAFC", border: "1px solid #E2E8F0", borderRadius: "10px", padding: "10px 14px", display: "flex", alignItems: "center", gap: "12px", cursor: "pointer" }}
                        onClick={() => setSelectedTask(task)}
                      >
                        <div style={{ flex: 1, minWidth: 0 }}>
                          <div style={{ fontSize: "13px", fontWeight: "600", color: "#0F172A" }}>{task.title}</div>
                          <div style={{ fontSize: "11px", color: "#64748B", marginTop: "2px" }}>
                            {task.assignee ? `Assigned to ${task.assignee.firstName} ${task.assignee.lastName}` : "Unassigned"}
                            {task.dueDate && ` · Due ${new Date(task.dueDate).toLocaleDateString()}`}
                          </div>
                        </div>
                        <span style={{ fontSize: "11px", fontWeight: "600", color: "#2563EB", backgroundColor: "#EFF6FF", padding: "2px 8px", borderRadius: "5px" }}>
                          {(task.status || "pending").replace(/_/g, " ")}
                        </span>
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </div>

            {/* Footer */}
            <div style={{ padding: "12px 22px", backgroundColor: "#FAFAFA", borderTop: "1px solid #F1F5F9", display: "flex", justifyContent: "space-between", alignItems: "center" }}>
              <span style={{ fontSize: "11px", color: "#64748B" }}>
                Coordinates: {boothModal.booth.lat.toFixed(4)}, {boothModal.booth.lng.toFixed(4)}
              </span>
              <button
                onClick={() => setBoothModal(null)}
                style={{ backgroundColor: "#021A32", color: "#FFFFFF", border: "none", borderRadius: "8px", padding: "7px 16px", fontSize: "12px", fontWeight: "600", cursor: "pointer" }}
              >
                Close
              </button>
            </div>
          </div>
        </div>
      )}

      {/* ── GRIEVANCE DETAIL MODAL ──────────────────────────────────────────── */}
      {selectedGrievanceId && (
        <div style={{ position: "fixed", inset: 0, zIndex: 1200 }}>
          <GrievanceDetailModal
            grievanceId={selectedGrievanceId}
            onClose={() => setSelectedGrievanceId(null)}
            onUpdated={() => {
              setTeamModal(prev => prev ? { ...prev } : prev);
              setBoothModal(prev => prev ? { ...prev } : prev);
            }}
          />
        </div>
      )}

      {/* ── TASK DETAIL MODAL ───────────────────────────────────────────────── */}
      {selectedTask && (
        <TaskDetailModal
          task={selectedTask}
          onClose={() => setSelectedTask(null)}
          onUpdated={updated => {
            setSelectedTask(prev => ({ ...prev, ...updated }));
            setTeamModal(prev => prev ? {
              ...prev,
              tasks: prev.tasks.map(t => t.id === updated.id ? { ...t, ...updated } : t),
            } : prev);
            setBoothModal(prev => prev ? {
              ...prev,
              tasks: prev.tasks.map(t => t.id === updated.id ? { ...t, ...updated } : t),
            } : prev);
          }}
        />
      )}

      {/* ── MODALS (For 'View All' links) ─────────────────────────────────── */}
      {activeTabModal && (
        <div
          style={{
            position: "fixed",
            inset: 0,
            zIndex: 1000,
            backgroundColor: "rgba(15, 23, 42, 0.6)",
            backdropFilter: "blur(4px)",
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            padding: "20px",
          }}
          onClick={() => setActiveTabModal(null)}
        >
          <div
            style={{
              backgroundColor: "#FFFFFF",
              borderRadius: "16px",
              padding: "24px",
              maxWidth: "560px",
              width: "100%",
              boxShadow: "0 25px 50px -12px rgba(0,0,0,0.25)",
            }}
            onClick={(e) => e.stopPropagation()}
          >
            <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", marginBottom: "14px" }}>
              <h3 style={{ margin: 0, fontSize: "16px", fontWeight: "700", color: "#0F172A", textTransform: "capitalize" }}>
                {activeTabModal} Details
              </h3>
              <button
                onClick={() => setActiveTabModal(null)}
                style={{
                  border: "none",
                  backgroundColor: "#F1F5F9",
                  borderRadius: "8px",
                  padding: "6px",
                  cursor: "pointer",
                  color: "#64748B",
                }}
              >
                <X style={{ width: "16px", height: "16px" }} />
              </button>
            </div>
            <p style={{ fontSize: "13px", color: "#64748B", margin: "0 0 16px" }}>
              Detailed view and management module for {activeTabModal}. You can view, filter, and manage records across {CONSTITUENCY.en.fullName}.
            </p>
            <div style={{ display: "flex", justifyContent: "flex-end" }}>
              <button
                onClick={() => setActiveTabModal(null)}
                style={{
                  padding: "8px 16px",
                  backgroundColor: "#2563EB",
                  color: "#FFFFFF",
                  border: "none",
                  borderRadius: "8px",
                  fontWeight: "600",
                  fontSize: "13px",
                  cursor: "pointer",
                }}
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
