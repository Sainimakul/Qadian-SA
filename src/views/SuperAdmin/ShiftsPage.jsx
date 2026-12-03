"use client";

import React, { useEffect, useState, useCallback, useRef } from "react";
import dynamic from "next/dynamic";
import { toast } from "react-toastify";
import { shiftsApi, checkinsApi, usersApi, boothsApi, areaAssignmentsApi, shiftLocationsApi } from "@/lib/api";
import { useLanguage } from "@/context/LanguageContext";
import { useLayout } from "@/context/LayoutContext";

const PAGE_SIZE = 25;
import {
  Plus, Pencil, Trash2, X, Clock, CheckCircle, AlertCircle,
  Activity, Download, RefreshCw, Users, MapPin, Calendar, Eye,
} from "lucide-react";

const ShiftTrailMap = dynamic(
  () => import("@/components/ui/ShiftTrailMap"),
  { ssr: false, loading: () => <div style={{ height: 480, display: "flex", alignItems: "center", justifyContent: "center", color: "#98A2B3" }}>Loading map…</div> }
);

// ─── helpers ──────────────────────────────────────────────────────────────────

function fmt(dateStr) {
  if (!dateStr) return "—";
  return new Date(dateStr).toLocaleString([], { dateStyle: "short", timeStyle: "short" });
}

function fmtDate(dateStr) {
  if (!dateStr) return "—";
  return new Date(dateStr).toLocaleDateString([], { dateStyle: "medium" });
}

function fmtTime(dateStr) {
  if (!dateStr) return "—";
  return new Date(dateStr).toLocaleTimeString([], { timeStyle: "short" });
}

function duration(start, end) {
  if (!start || !end) return "—";
  const ms = new Date(end) - new Date(start);
  const h  = Math.floor(ms / 3600000);
  const m  = Math.floor((ms % 3600000) / 60000);
  return h > 0 ? `${h}h ${m}m` : `${m}m`;
}

function toDatetimeLocal(dateStr) {
  if (!dateStr) return "";
  const d = new Date(dateStr);
  if (isNaN(d.getTime())) return "";
  const pad = (n) => String(n).padStart(2, "0");
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T${pad(d.getHours())}:${pad(d.getMinutes())}`;
}

function toLocalDate(dateStr) {
  if (!dateStr) return "";
  const d = new Date(dateStr);
  if (isNaN(d.getTime())) return "";
  const pad = (n) => String(n).padStart(2, "0");
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
}

function toLocalTime(dateStr) {
  if (!dateStr) return "";
  const d = new Date(dateStr);
  if (isNaN(d.getTime())) return "";
  const pad = (n) => String(n).padStart(2, "0");
  return `${pad(d.getHours())}:${pad(d.getMinutes())}`;
}

const STATUS_COLORS = {
  scheduled: { bg: "#EFF8FF", text: "#175CD3" },
  active:    { bg: "#ECFDF3", text: "#027A48" },
  completed: { bg: "#F0FDF4", text: "#15803D" },
  missed:    { bg: "#FFF1F3", text: "#C01048" },
};

const CHECKIN_TYPE_ICONS = {
  "shift-start": <CheckCircle style={{ width: 14, height: 14, color: "#027A48" }} />,
  "shift-end":   <Clock       style={{ width: 14, height: 14, color: "#667085" }} />,
  "field-visit": <MapPin      style={{ width: 14, height: 14, color: "#6941C6" }} />,
};

// ─── sub-components ───────────────────────────────────────────────────────────

function Modal({ title, onClose, children, wide }) {
  return (
    <div style={{ position: "fixed", inset: 0, backgroundColor: "rgba(0,0,0,0.45)", zIndex: 100, display: "flex", alignItems: "center", justifyContent: "center", padding: "16px" }}>
      <div style={{ backgroundColor: "#fff", borderRadius: "12px", width: "100%", maxWidth: wide ? "860px" : "520px", boxShadow: "0 20px 60px rgba(0,0,0,0.2)", minHeight: "60vh", maxHeight: "90vh", overflowY: "auto" }}>
        <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", padding: "20px 24px", borderBottom: "1px solid #E4E7EC", position: "sticky", top: 0, backgroundColor: "#fff", zIndex: 1 }}>
          <span style={{ fontSize: "15px", fontWeight: "700", color: "#182230" }}>{title}</span>
          <button onClick={onClose} style={{ background: "none", border: "none", cursor: "pointer", color: "#98A2B3" }}><X style={{ width: 18, height: 18 }} /></button>
        </div>
        <div style={{ padding: "24px" }}>{children}</div>
      </div>
    </div>
  );
}

function Field({ label, children, required }) {
  return (
    <div style={{ marginBottom: "16px" }}>
      <label style={{ display: "block", fontSize: "13px", fontWeight: "600", color: "#344054", marginBottom: "6px" }}>
        {label}{required && <span style={{ color: "#D92D20" }}> *</span>}
      </label>
      {children}
    </div>
  );
}

function Input(props) {
  return <input {...props} style={{ width: "100%", border: "1px solid #D0D5DD", borderRadius: "8px", padding: "8px 12px", fontSize: "14px", outline: "none", boxSizing: "border-box", ...props.style }} />;
}

function Select({ children, ...props }) {
  return (
    <select {...props} style={{ width: "100%", border: "1px solid #D0D5DD", borderRadius: "8px", padding: "8px 12px", fontSize: "14px", outline: "none", boxSizing: "border-box", backgroundColor: "#fff", ...props.style }}>
      {children}
    </select>
  );
}

function SearchableSelect({ value, onChange, options, placeholder, searchPlaceholder, style }) {
  const [query, setQuery] = useState("");
  const [open, setOpen]   = useState(false);
  const ref               = React.useRef(null);

  const filtered = options.filter(o =>
    !query || o.label.toLowerCase().includes(query.toLowerCase())
  );

  const selectedLabel = options.find(o => o.value === value)?.label || "";

  React.useEffect(() => {
    function handleClick(e) {
      if (ref.current && !ref.current.contains(e.target)) setOpen(false);
    }
    document.addEventListener("mousedown", handleClick);
    return () => document.removeEventListener("mousedown", handleClick);
  }, []);

  return (
    <div ref={ref} style={{ position: "relative", ...style }}>
      <div
        onClick={() => { setQuery(""); setOpen(v => !v); }}
        style={{ border: "1px solid #D0D5DD", borderRadius: "8px", padding: "8px 12px", fontSize: "14px", cursor: "pointer", display: "flex", justifyContent: "space-between", alignItems: "center", backgroundColor: "#fff", userSelect: "none" }}
      >
        <span style={{ color: selectedLabel ? "#182230" : "#98A2B3" }}>{selectedLabel || placeholder}</span>
        <span style={{ color: "#98A2B3", fontSize: "10px" }}>▼</span>
      </div>
      {open && (
        <div style={{ position: "absolute", top: "calc(100% + 4px)", left: 0, right: 0, backgroundColor: "#fff", border: "1px solid #E4E7EC", borderRadius: "10px", boxShadow: "0 8px 24px rgba(0,0,0,0.12)", zIndex: 200, maxHeight: "300px", display: "flex", flexDirection: "column" }}>
          <div style={{ padding: "8px 10px", borderBottom: "1px solid #F2F4F7" }}>
            <input
              autoFocus
              value={query}
              onChange={e => setQuery(e.target.value)}
              placeholder={searchPlaceholder || "Search…"}
              style={{ width: "100%", border: "1px solid #E4E7EC", borderRadius: "6px", padding: "6px 10px", fontSize: "13px", outline: "none", boxSizing: "border-box" }}
            />
          </div>
          <div style={{ overflowY: "auto" }}>
            {filtered.length === 0 ? (
              <div style={{ padding: "16px", textAlign: "center", fontSize: "13px", color: "#98A2B3" }}>No results</div>
            ) : filtered.map(o => (
              <div
                key={o.value}
                onClick={() => { onChange(o.value); setOpen(false); }}
                style={{ padding: "10px 14px", fontSize: "14px", cursor: "pointer", color: o.value === value ? "#175CD3" : "#182230", backgroundColor: o.value === value ? "#EFF8FF" : "transparent", fontWeight: o.value === value ? "600" : "400" }}
                onMouseOver={e => e.currentTarget.style.backgroundColor = o.value === value ? "#EFF8FF" : "#F9FAFB"}
                onMouseOut={e => e.currentTarget.style.backgroundColor = o.value === value ? "#EFF8FF" : "transparent"}
              >
                {o.label}
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}

function StatusBadge({ status, t }) {
  const c = STATUS_COLORS[status] || STATUS_COLORS.scheduled;
  const label = t(`shifts.${status}`) || status;
  return <span style={{ backgroundColor: c.bg, color: c.text, fontSize: "12px", fontWeight: "600", padding: "2px 10px", borderRadius: "999px" }}>{label}</span>;
}

// ── Shift detail panel (used inside View modal) ───────────────────────────────
function ShiftDetailPanel({ detail, t }) {
  const { shift, checkins = [], trail = [] } = detail;
  const startCI  = checkins.find(c => c.type === "shift-start");
  const endCI    = checkins.find(c => c.type === "shift-end");
  const visits   = checkins.filter(c => c.type === "field-visit");

  const fmtTs = (ts) => ts ? new Date(ts).toLocaleString([], { dateStyle: "short", timeStyle: "short" }) : "—";

  return (
    <div>
      {/* Header info */}
      <div style={{ display: "flex", gap: "24px", marginBottom: "20px", flexWrap: "wrap" }}>
        <div>
          <div style={{ fontSize: "11px", color: "#98A2B3", fontWeight: "600", textTransform: "uppercase", letterSpacing: ".5px" }}>
            {shift.volunteer?.role === "manager" ? "Manager" : "Volunteer"}
          </div>
          <div style={{ fontSize: "14px", fontWeight: "600", color: "#182230", marginTop: "2px" }}>{shift.volunteer?.firstName} {shift.volunteer?.lastName}</div>
          <div style={{ fontSize: "12px", color: "#98A2B3" }}>{shift.volunteer?.userCode}</div>
        </div>
        <div>
          <div style={{ fontSize: "11px", color: "#98A2B3", fontWeight: "600", textTransform: "uppercase", letterSpacing: ".5px" }}>Booth</div>
          <div style={{ fontSize: "14px", fontWeight: "600", color: "#182230", marginTop: "2px" }}>{shift.booth?.name || `Booth ${shift.booth?.boothNumber}`}</div>
        </div>
        <div>
          <div style={{ fontSize: "11px", color: "#98A2B3", fontWeight: "600", textTransform: "uppercase", letterSpacing: ".5px" }}>Scheduled</div>
          <div style={{ fontSize: "13px", color: "#344054", marginTop: "2px" }}>{fmtTs(shift.scheduledStart)} → {fmtTs(shift.scheduledEnd)}</div>
        </div>
        <div style={{ marginLeft: "auto" }}><StatusBadge status={shift.status} t={t} /></div>
      </div>

      {/* Timeline */}
      <div style={{ marginBottom: "20px" }}>
        <div style={{ fontSize: "12px", fontWeight: "700", color: "#344054", textTransform: "uppercase", letterSpacing: ".5px", marginBottom: "12px" }}>{t("shifts.timeline")}</div>
        {checkins.length === 0 ? (
          <p style={{ fontSize: "13px", color: "#98A2B3" }}>{t("shifts.noCheckins")}</p>
        ) : (
          <div style={{ position: "relative", paddingLeft: "24px" }}>
            {/* vertical line */}
            <div style={{ position: "absolute", left: "7px", top: "8px", bottom: "8px", width: "2px", backgroundColor: "#E4E7EC" }} />

            {startCI && (
              <TimelineItem
                color="#027A48" bg="#ECFDF3"
                label={t("shifts.checkInTime")}
                time={fmtTs(startCI.timestamp)}
              />
            )}

            {visits.map((v, i) => {
              const notesText = [v.purpose, v.notes].filter(Boolean).join(" — ");
              return (
                <TimelineItem
                  key={v.id}
                  color="#D92D20" bg="#FEF2F2"
                  label={`${t("shifts.fieldVisitAt")} #${i + 1}${v.booth ? ` — ${v.booth.name || "Booth " + v.booth.boothNumber}` : ""}`}
                  time={fmtTs(v.timestamp)}
                  notes={notesText || undefined}
                />
              );
            })}

            {endCI && (
              <TimelineItem
                color="#175CD3" bg="#EFF8FF"
                label={t("shifts.checkOutTime")}
                time={fmtTs(endCI.timestamp)}
              />
            )}
          </div>
        )}
      </div>

      {/* Map */}
      <div>
        <div style={{ fontSize: "12px", fontWeight: "700", color: "#344054", textTransform: "uppercase", letterSpacing: ".5px", marginBottom: "12px" }}>{t("shifts.trailMap")}</div>
        {trail.length === 0 ? (
          <p style={{ fontSize: "13px", color: "#98A2B3" }}>{t("shifts.noTrail")}</p>
        ) : (
          <ShiftTrailMap trail={trail} visits={visits.map(v => ({ ...v, recordedAt: v.timestamp }))} height={340} />
        )}
      </div>
    </div>
  );
}

function TimelineItem({ color, bg, label, time, notes }) {
  return (
    <div style={{ display: "flex", alignItems: "flex-start", gap: "12px", marginBottom: "14px", position: "relative" }}>
      <div style={{ width: 16, height: 16, borderRadius: "50%", backgroundColor: bg, border: `2px solid ${color}`, flexShrink: 0, zIndex: 1 }} />
      <div>
        <div style={{ fontSize: "13px", fontWeight: "600", color: "#182230" }}>{label}</div>
        <div style={{ fontSize: "11px", color: "#667085", marginTop: "1px" }}>{time}</div>
        {notes && <div style={{ fontSize: "12px", color: "#98A2B3", marginTop: "3px", fontStyle: "italic" }}>{notes}</div>}
      </div>
    </div>
  );
}

function StatCard({ icon, label, value, accent }) {
  return (
    <div style={{ backgroundColor: "#fff", border: "1px solid #E4E7EC", borderRadius: "12px", padding: "16px 20px", display: "flex", alignItems: "center", gap: "14px" }}>
      <div style={{ width: 40, height: 40, borderRadius: "10px", backgroundColor: accent + "18", display: "flex", alignItems: "center", justifyContent: "center", flexShrink: 0 }}>
        {icon}
      </div>
      <div>
        <div style={{ fontSize: "12px", color: "#667085", fontWeight: "500" }}>{label}</div>
        <div style={{ fontSize: "22px", fontWeight: "700", color: "#182230" }}>{value}</div>
      </div>
    </div>
  );
}

// ─── CSV export ───────────────────────────────────────────────────────────────

function exportAttendanceCsv(shifts, t) {
  const rows = [
    ["Volunteer", "Booth", "Start", "End", "Duration", "Status"].join(","),
    ...shifts.map(s => [
      `"${s.volunteer?.firstName || ""} ${s.volunteer?.lastName || ""}"`,
      `"${s.booth?.name || s.booth?.boothNumber || ""}"`,
      `"${fmt(s.scheduledStart)}"`,
      `"${fmt(s.scheduledEnd)}"`,
      `"${duration(s.scheduledStart, s.scheduledEnd)}"`,
      s.status,
    ].join(",")),
  ];
  const blob = new Blob([rows.join("\n")], { type: "text/csv" });
  const url  = URL.createObjectURL(blob);
  const a    = document.createElement("a");
  a.href     = url;
  a.download = `shifts-${new Date().toISOString().slice(0, 10)}.csv`;
  a.click();
  URL.revokeObjectURL(url);
}

// ─── main page ────────────────────────────────────────────────────────────────

export default function ShiftsPage() {
  const { isMobile } = useLayout();
  const { t } = useLanguage();

  // shifts list
  const [shifts, setShifts]         = useState([]);
  const [loading, setLoading]       = useState(true);
  const [filterDate, setFilterDate] = useState("");
  const [filterStatus, setFilterStatus] = useState("");
  const [filterVol, setFilterVol]   = useState("");
  const [page, setPage]             = useState(1);
  const [totalShifts, setTotalShifts] = useState(0);

  // check-in activity feed
  const [checkins, setCheckins]       = useState([]);
  const [ciLoading, setCiLoading]     = useState(true);
  const activityTimerRef              = useRef(null);

  // volunteers, managers & booths for the form
  const [volunteers, setVolunteers]   = useState([]);
  const [managers, setManagers]       = useState([]);
  const [booths, setBooths]           = useState([]);
  const [formUserType, setFormUserType] = useState("volunteer"); // "volunteer" | "manager"

  // modal
  const [modal, setModal]   = useState(null); // null | "create" | "edit" | "delete" | "view"
  const [editing, setEditing] = useState(null);
  const [saving, setSaving] = useState(false);
  const [err, setErr]       = useState("");

  // shift detail (view modal)
  const [viewDetail, setViewDetail]     = useState(null); // { shift, checkins, trail }
  const [viewLoading, setViewLoading]   = useState(false);
  const viewTimerRef                    = useRef(null);

  // form state
  const blankForm = { userId: "", boothId: "", scheduledStart: "", scheduledEnd: "", startTime: "", endTime: "", startDate: "", notes: "", recurrenceType: "none", recurrenceDays: [], recurrenceEndDate: "" };
  const [form, setForm]           = useState(blankForm);
  const [boothAutoSet, setBoothAutoSet]   = useState(false);
  const [volBooths, setVolBooths]         = useState([]); // booths assigned to selected volunteer

  const handleVolunteerChange = useCallback(async (userId) => {
    setForm(f => ({ ...f, userId, boothId: "" }));
    setBoothAutoSet(false);
    setVolBooths([]);
    if (!userId) return;
    try {
      const res = await areaAssignmentsApi.myBooths(userId);
      const list = res.data?.booths || [];
      setVolBooths(list);
      if (list.length === 1) {
        setForm(f => ({ ...f, boothId: list[0].id }));
        setBoothAutoSet(true);
      }
    } catch { /* ignore */ }
  }, []);

  // live locations
  const [liveLocations, setLiveLocations]     = useState([]);
  const [liveLoading, setLiveLoading]         = useState(false);
  const liveTimerRef                          = useRef(null);

  // trail detail for selected volunteer
  const [selectedLoc, setSelectedLoc]         = useState(null); // one item from liveLocations
  const [trail, setTrail]                     = useState([]);
  const [trailVisits, setTrailVisits]         = useState([]);
  const [trailLoading, setTrailLoading]       = useState(false);
  const trailTimerRef                         = useRef(null);
  const selectedLocRef                        = useRef(null); // ref copy so the trail interval always has the latest shiftId

  // tabs
  const [activeTab, setActiveTab] = useState("shifts"); // "shifts" | "activity" | "attendance" | "map"

  const fetchShifts = useCallback(async (pg = page) => {
    setLoading(true);
    try {
      const params = { limit: PAGE_SIZE, offset: (pg - 1) * PAGE_SIZE };
      if (filterDate)   params.date   = filterDate;
      if (filterStatus) params.status = filterStatus;
      if (filterVol)    params.userId = filterVol;
      const res = await shiftsApi.list(params);
      setShifts(res.data?.shifts || []);
      setTotalShifts(res.data?.total ?? 0);
    } finally {
      setLoading(false);
    }
  }, [filterDate, filterStatus, filterVol, page]);

  const fetchCheckins = useCallback(async () => {
    setCiLoading(true);
    try {
      const params = {};
      if (filterDate) params.dateFrom = params.dateTo = filterDate;
      const res = await checkinsApi.list(params);
      setCheckins(res.data?.checkins || []);
    } finally {
      setCiLoading(false);
    }
  }, [filterDate]);

  const fetchLiveLocations = useCallback(async (silent = false) => {
    if (!silent) setLiveLoading(true);
    try {
      const res = await shiftLocationsApi.live();
      setLiveLocations(res.data?.locations || []);
    } finally {
      if (!silent) setLiveLoading(false);
    }
  }, []);

  const fetchTrail = useCallback(async (loc) => {
    setSelectedLoc(loc);
    setTrail([]);
    setTrailVisits([]);
    if (!loc?.shiftId) return;
    setTrailLoading(true);
    try {
      const res = await shiftLocationsApi.trailWithVisits(loc.shiftId);
      setTrail(res.data?.locations || []);
      setTrailVisits(res.data?.visits || []);
    } finally {
      setTrailLoading(false);
    }
  }, []);

  // auto-refresh activity every 60s
  useEffect(() => {
    fetchCheckins();
    activityTimerRef.current = setInterval(fetchCheckins, 60000);
    return () => clearInterval(activityTimerRef.current);
  }, [fetchCheckins]);

  // keep ref in sync so the trail interval always reads the latest selectedLoc
  useEffect(() => { selectedLocRef.current = selectedLoc; }, [selectedLoc]);

  // auto-refresh live locations every 5s — silent after first load (no loading spinner)
  useEffect(() => {
    fetchLiveLocations();
    liveTimerRef.current = setInterval(() => fetchLiveLocations(true), 5000);
    return () => clearInterval(liveTimerRef.current);
  }, [fetchLiveLocations]);

  // auto-refresh trail every 5s without clearing the map
  useEffect(() => {
    trailTimerRef.current = setInterval(async () => {
      const loc = selectedLocRef.current;
      if (!loc?.shiftId) return;
      try {
        const res = await shiftLocationsApi.trailWithVisits(loc.shiftId);
        setTrail(res.data?.locations || []);
        setTrailVisits(res.data?.visits || []);
      } catch { /* ignore */ }
    }, 5000);
    return () => clearInterval(trailTimerRef.current);
  }, []);

  // auto-refresh shift detail (view modal) every 30s while open
  useEffect(() => {
    if (modal !== "view" || !editing?.id) return;
    const refresh = async () => {
      try {
        const res = await shiftsApi.get(editing.id);
        setViewDetail(res.data);
      } catch { /* ignore background refresh errors */ }
    };
    viewTimerRef.current = setInterval(refresh, 30000);
    return () => clearInterval(viewTimerRef.current);
  }, [modal, editing?.id]); // eslint-disable-line react-hooks/exhaustive-deps

  useEffect(() => { setPage(1); fetchShifts(1); }, [filterDate, filterStatus, filterVol]); // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => { fetchShifts(page); }, [page]); // eslint-disable-line react-hooks/exhaustive-deps

  useEffect(() => {
    usersApi.list({ role: "volunteer", limit: 500 }).then(r => setVolunteers(r.data?.users || []));
    usersApi.list({ role: "manager",   limit: 500 }).then(r => setManagers(r.data?.users || []));
    boothsApi.list({ limit: 500 }).then(r => setBooths(r.data?.booths || []));
  }, []);

  // stats
  const total     = shifts.length;
  const active    = shifts.filter(s => s.status === "active").length;
  const completed = shifts.filter(s => s.status === "completed").length;
  const missed    = shifts.filter(s => s.status === "missed").length;

  function openCreate() { setForm(blankForm); setErr(""); setEditing(null); setBoothAutoSet(false); setVolBooths([]); setFormUserType("volunteer"); setModal("create"); }
  async function openEdit(s) {
    const userRole = s.volunteer?.role === "manager" ? "manager" : "volunteer";
    setFormUserType(userRole);
    setErr("");
    setEditing(s);
    setBoothAutoSet(false);

    const recType = s.recurrenceType && s.recurrenceType !== "none" ? s.recurrenceType : "none";

    setForm({
      userId: s.userId || "",
      boothId: s.boothId || "",
      scheduledStart: toDatetimeLocal(s.scheduledStart),
      scheduledEnd: toDatetimeLocal(s.scheduledEnd),
      startDate: toLocalDate(s.scheduledStart),
      startTime: toLocalTime(s.scheduledStart),
      endTime: toLocalTime(s.scheduledEnd),
      notes: s.notes || "",
      recurrenceType: recType,
      recurrenceDays: Array.isArray(s.recurrenceDays) ? s.recurrenceDays : [],
      recurrenceEndDate: s.recurrenceEndDate || "",
    });

    setModal("edit");

    if (s.userId) {
      try {
        const res = await areaAssignmentsApi.myBooths(s.userId);
        let list = res.data?.booths || [];
        if (s.booth && !list.some(b => b.id === s.booth.id)) {
          list = [s.booth, ...list];
        }
        setVolBooths(list);
      } catch {
        if (s.booth) {
          setVolBooths([s.booth]);
        }
      }
    }
  }
  function openDelete(s){ setEditing(s); setModal("delete"); }
  function closeModal() { setModal(null); setEditing(null); setViewDetail(null); }

  async function openView(s) {
    setModal("view");
    setEditing(s);
    setViewDetail(null);
    setViewLoading(true);
    try {
      const res = await shiftsApi.get(s.id);
      setViewDetail(res.data);
    } finally {
      setViewLoading(false);
    }
  }

  async function handleSave() {
    setErr("");
    const isRecurring = form.recurrenceType && form.recurrenceType !== "none";
    if (!form.userId) { setErr("Please select an assignee."); return; }
    if (formUserType === "volunteer" && !form.boothId) { setErr("Booth is required for volunteer shifts."); return; }
    if (isRecurring) {
      if (!form.startTime || !form.endTime || !form.startDate) {
        setErr("Start time, end time, and starting date are required.");
        return;
      }
      if (form.endTime <= form.startTime) {
        setErr("End time must be after start time.");
        return;
      }
    } else {
      if (!form.scheduledStart || !form.scheduledEnd) { setErr("Start and end date/time are required."); return; }
      if (new Date(form.scheduledEnd) <= new Date(form.scheduledStart)) {
        setErr("End date/time must be after start date/time.");
        return;
      }
    }
    const scheduledStart = isRecurring ? `${form.startDate}T${form.startTime}` : form.scheduledStart;
    const scheduledEnd   = isRecurring ? `${form.startDate}T${form.endTime}`   : form.scheduledEnd;
    setSaving(true);
    try {
      if (modal === "create") {
        const payload = {
          userId: form.userId,
          ...(form.boothId ? { boothId: form.boothId } : {}),
          scheduledStart, scheduledEnd,
          notes: form.notes || undefined,
          recurrenceType: form.recurrenceType,
          recurrenceDays: form.recurrenceType === "custom" ? form.recurrenceDays : undefined,
          recurrenceEndDate: isRecurring ? form.recurrenceEndDate || undefined : undefined,
        };
        await shiftsApi.create(payload);
      } else {
        await shiftsApi.update(editing.id, {
          userId: form.userId,
          boothId: form.boothId || null,
          scheduledStart, scheduledEnd,
          notes: form.notes || undefined,
          recurrenceType: form.recurrenceType,
          recurrenceDays: form.recurrenceType === "custom" ? form.recurrenceDays : undefined,
          recurrenceEndDate: isRecurring ? form.recurrenceEndDate || undefined : undefined,
        });
      }
      closeModal();
      fetchShifts(page);
      toast.success(modal === "create" ? "Shift scheduled" : "Shift updated");
    } catch (e) {
      setErr(e?.response?.data?.message || "Save failed.");
    } finally {
      setSaving(false);
    }
  }

  async function handleDelete() {
    setSaving(true);
    try {
      await shiftsApi.delete(editing.id);
      closeModal();
      fetchShifts(page);
      toast.success("Shift deleted");
    } catch (e) {
      setErr(e?.response?.data?.message || "Delete failed.");
    } finally {
      setSaving(false);
    }
  }

  const inputSt = { width: "100%", border: "1px solid #D0D5DD", borderRadius: "8px", padding: "8px 12px", fontSize: "14px", outline: "none", boxSizing: "border-box" };

  return (
    <div style={{ padding: isMobile ? "14px 12px" : "24px", backgroundColor: "#F9FAFB", minHeight: "100vh" }}>
      {/* header */}
      <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", marginBottom: isMobile ? "16px" : "24px", flexWrap: "wrap", gap: "12px" }}>
        <div>
          <h1 style={{ fontSize: isMobile ? "18px" : "22px", fontWeight: "700", color: "#182230", margin: 0 }}>{t("shifts.title")}</h1>
        </div>
        <button
          onClick={openCreate}
          style={{ display: "flex", alignItems: "center", justifyContent: "center", gap: "6px", backgroundColor: "#021A32", color: "#fff", border: "none", borderRadius: "8px", padding: isMobile ? "8px 14px" : "8px 16px", fontSize: isMobile ? "13px" : "14px", fontWeight: "600", cursor: "pointer", width: isMobile ? "100%" : "auto" }}
        >
          <Plus style={{ width: 16, height: 16 }} /> {t("shifts.schedule")}
        </button>
      </div>

      {/* stat cards */}
      <div style={{ display: "grid", gridTemplateColumns: isMobile ? "repeat(2, 1fr)" : "repeat(auto-fit, minmax(170px, 1fr))", gap: isMobile ? "8px" : "16px", marginBottom: isMobile ? "16px" : "24px" }}>
        <StatCard icon={<Clock      style={{ width: 20, height: 20, color: "#175CD3" }} />} label={t("shifts.totalShifts")}  value={total}     accent="#175CD3" />
        <StatCard icon={<Activity   style={{ width: 20, height: 20, color: "#027A48" }} />} label={t("shifts.active")}       value={active}    accent="#027A48" />
        <StatCard icon={<CheckCircle style={{ width: 20, height: 20, color: "#15803D" }} />} label={t("shifts.completed_s")} value={completed}  accent="#15803D" />
        <StatCard icon={<AlertCircle style={{ width: 20, height: 20, color: "#C01048" }} />} label={t("shifts.missed_s")}    value={missed}     accent="#C01048" />
      </div>

      {/* tabs */}
      <div style={{ display: "flex", gap: "4px", marginBottom: "20px", borderBottom: "1px solid #E4E7EC", overflowX: "auto", scrollbarWidth: "none" }}>
        {[
          { key: "shifts",     label: t("shifts.title") },
          { key: "activity",   label: t("shifts.activity") },
          { key: "attendance", label: t("shifts.attendance") },
          { key: "map",        label: t("shifts.liveMap") },
        ].map(tab => (
          <button
            key={tab.key}
            onClick={() => setActiveTab(tab.key)}
            style={{ padding: isMobile ? "8px 14px" : "8px 18px", fontSize: isMobile ? "13px" : "14px", fontWeight: activeTab === tab.key ? "600" : "400", color: activeTab === tab.key ? "#182230" : "#667085", background: "none", border: "none", borderBottom: activeTab === tab.key ? "2px solid #021A32" : "2px solid transparent", cursor: "pointer", marginBottom: "-1px", whiteSpace: "nowrap" }}
          >
            {tab.label}
          </button>
        ))}
      </div>

      {/* filters */}
      <div style={{ display: "flex", gap: "10px", flexWrap: "wrap", marginBottom: "20px" }}>
        <input type="date" value={filterDate} onChange={e => setFilterDate(e.target.value)} style={{ ...inputSt, width: isMobile ? "100%" : "auto", minWidth: "160px" }} placeholder={t("shifts.filterDate")} />
        {activeTab === "shifts" && (
          <SearchableSelect
            value={filterStatus}
            onChange={setFilterStatus}
            options={[
              { value: "", label: t("shifts.filterStatus") },
              ...["scheduled", "active", "completed", "missed"].map(s => ({ value: s, label: t(`shifts.${s}`) })),
            ]}
            placeholder={t("shifts.filterStatus")}
            searchPlaceholder={t("shifts.filterStatus")}
            style={{ minWidth: "160px" }}
          />
        )}
        {activeTab === "shifts" && (
          <SearchableSelect
            value={filterVol}
            onChange={setFilterVol}
            options={[
              { value: "", label: "All Assignees" },
              ...managers.map(v => ({ value: v.id, label: `${v.firstName} ${v.lastName} · ${v.userCode} (Mgr)` })),
              ...volunteers.map(v => ({ value: v.id, label: `${v.firstName} ${v.lastName} · ${v.userCode}` })),
            ]}
            placeholder="All Assignees"
            searchPlaceholder="Search…"
            style={{ minWidth: "200px" }}
          />
        )}
        {activeTab === "activity" && (
          <button onClick={fetchCheckins} style={{ display: "flex", alignItems: "center", gap: "6px", padding: "8px 14px", border: "1px solid #E4E7EC", borderRadius: "8px", background: "#fff", cursor: "pointer", fontSize: "13px", color: "#344054" }}>
            <RefreshCw style={{ width: 14, height: 14 }} /> Refresh
          </button>
        )}
        {activeTab === "attendance" && (
          <button onClick={() => exportAttendanceCsv(shifts, t)} style={{ display: "flex", alignItems: "center", gap: "6px", padding: "8px 14px", border: "1px solid #E4E7EC", borderRadius: "8px", background: "#fff", cursor: "pointer", fontSize: "13px", color: "#344054" }}>
            <Download style={{ width: 14, height: 14 }} /> {t("shifts.exportCsv")}
          </button>
        )}
      </div>

      {/* ── Shifts tab ── */}
      {activeTab === "shifts" && (
        <div style={{ backgroundColor: "#fff", border: "1px solid #E4E7EC", borderRadius: "12px", overflow: "hidden" }}>
          {loading ? (
            <div style={{ padding: "48px", textAlign: "center", color: "#98A2B3" }}>Loading…</div>
          ) : shifts.length === 0 ? (
            <div style={{ padding: "64px", textAlign: "center" }}>
              <Clock style={{ width: 40, height: 40, color: "#D0D5DD", marginBottom: "12px" }} />
              <p style={{ color: "#98A2B3", margin: 0, fontSize: "14px" }}>{t("shifts.noShifts")}</p>
            </div>
          ) : (
            <div style={{ overflowX: "auto", width: "100%", WebkitOverflowScrolling: "touch" }}>
              <table style={{ width: "100%", minWidth: isMobile ? "680px" : "100%", borderCollapse: "collapse" }}>
                <thead>
                  <tr style={{ backgroundColor: "#F9FAFB" }}>
                    {["Assignee", t("shifts.booth"), t("shifts.startTime"), t("shifts.endTime"), "Duration", t("shifts.status"), ""].map((h, i) => (
                      <th key={i} style={{ padding: "10px 16px", textAlign: "left", fontSize: "12px", fontWeight: "600", color: "#667085", borderBottom: "1px solid #E4E7EC", whiteSpace: "nowrap" }}>{h}</th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  {shifts.map(s => (
                    <tr key={s.id} style={{ borderBottom: "1px solid #F2F4F7" }}>
                      <td style={{ padding: "12px 16px", fontSize: "13px", color: "#182230" }}>
                        <div style={{ display: "flex", alignItems: "center", gap: "6px" }}>
                          <span style={{ fontWeight: "600" }}>{s.volunteer?.firstName} {s.volunteer?.lastName}</span>
                          {s.volunteer?.role === "manager" && (
                            <span style={{ fontSize: "10px", fontWeight: "700", backgroundColor: "#F0FDF4", color: "#15803D", padding: "1px 6px", borderRadius: "999px", border: "1px solid #BBF7D0" }}>MGR</span>
                          )}
                        </div>
                        <div style={{ fontSize: "12px", color: "#98A2B3" }}>{s.volunteer?.userCode}</div>
                      </td>
                      <td style={{ padding: "12px 16px", fontSize: "13px", color: "#344054" }}>
                        {s.booth ? (s.booth.name || `Booth ${s.booth.boothNumber}`) : <span style={{ color: "#98A2B3" }}>—</span>}
                      </td>
                      <td style={{ padding: "12px 16px", fontSize: "13px", color: "#344054", whiteSpace: "nowrap" }}>
                        <div style={{ fontWeight: 500 }}>{fmtDate(s.scheduledStart)}</div>
                        <div style={{ color: "#667085", fontSize: "12px" }}>{fmtTime(s.scheduledStart)}</div>
                      </td>
                      <td style={{ padding: "12px 16px", fontSize: "13px", color: "#344054", whiteSpace: "nowrap" }}>
                        <div style={{ fontWeight: 500 }}>{fmtDate(s.scheduledEnd)}</div>
                        <div style={{ color: "#667085", fontSize: "12px" }}>{fmtTime(s.scheduledEnd)}</div>
                      </td>
                      <td style={{ padding: "12px 16px", fontSize: "13px", color: "#344054", whiteSpace: "nowrap" }}>{duration(s.scheduledStart, s.scheduledEnd)}</td>
                      <td style={{ padding: "12px 16px" }}><StatusBadge status={s.status} t={t} /></td>
                      <td style={{ padding: "12px 16px" }}>
                        <div style={{ display: "flex", gap: "8px", alignItems: "center" }}>
                          <button title={t("shifts.viewShift")} onClick={() => openView(s)} style={{ background: "none", border: "none", cursor: "pointer", color: "#2563EB" }}><Eye style={{ width: 15, height: 15 }} /></button>
                          {s.status === "scheduled" && (
                            <>
                              <button onClick={() => openEdit(s)} style={{ background: "none", border: "none", cursor: "pointer", color: "#667085" }}><Pencil style={{ width: 15, height: 15 }} /></button>
                              <button onClick={() => openDelete(s)} style={{ background: "none", border: "none", cursor: "pointer", color: "#D92D20" }}><Trash2 style={{ width: 15, height: 15 }} /></button>
                            </>
                          )}
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}

          {/* Pagination */}
          {!loading && totalShifts > 0 && (
            <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", padding: "14px 20px", borderTop: "1px solid #F2F4F7", flexWrap: "wrap", gap: "8px" }}>
              <span style={{ fontSize: "13px", color: "#667085" }}>
                Showing {Math.min((page - 1) * PAGE_SIZE + 1, totalShifts)}–{Math.min(page * PAGE_SIZE, totalShifts)} of {totalShifts}
              </span>
              <div style={{ display: "flex", gap: "8px" }}>
                <button
                  onClick={() => setPage(p => Math.max(1, p - 1))}
                  disabled={page === 1}
                  style={{ padding: "6px 14px", border: "1px solid #D0D5DD", borderRadius: "8px", background: page === 1 ? "#F9FAFB" : "#fff", cursor: page === 1 ? "not-allowed" : "pointer", fontSize: "13px", fontWeight: "600", color: page === 1 ? "#98A2B3" : "#344054" }}
                >
                  ← Prev
                </button>
                <button
                  onClick={() => setPage(p => p + 1)}
                  disabled={page * PAGE_SIZE >= totalShifts}
                  style={{ padding: "6px 14px", border: "1px solid #D0D5DD", borderRadius: "8px", background: page * PAGE_SIZE >= totalShifts ? "#F9FAFB" : "#fff", cursor: page * PAGE_SIZE >= totalShifts ? "not-allowed" : "pointer", fontSize: "13px", fontWeight: "600", color: page * PAGE_SIZE >= totalShifts ? "#98A2B3" : "#344054" }}
                >
                  Next →
                </button>
              </div>
            </div>
          )}
        </div>
      )}

      {/* ── Activity feed tab ── */}
      {activeTab === "activity" && (
        <div style={{ backgroundColor: "#fff", border: "1px solid #E4E7EC", borderRadius: "12px", overflow: "hidden" }}>
          {ciLoading ? (
            <div style={{ padding: "48px", textAlign: "center", color: "#98A2B3" }}>Loading…</div>
          ) : checkins.length === 0 ? (
            <div style={{ padding: "64px", textAlign: "center" }}>
              <Activity style={{ width: 40, height: 40, color: "#D0D5DD", marginBottom: "12px" }} />
              <p style={{ color: "#98A2B3", margin: 0, fontSize: "14px" }}>No check-in activity</p>
            </div>
          ) : (
            <div style={{ overflowX: "auto", width: "100%", WebkitOverflowScrolling: "touch" }}>
              <table style={{ width: "100%", minWidth: isMobile ? "560px" : "100%", borderCollapse: "collapse" }}>
                <thead>
                  <tr style={{ backgroundColor: "#F9FAFB" }}>
                    {["Volunteer", "Booth", "Type", "Time", "Location"].map((h, i) => (
                      <th key={i} style={{ padding: "10px 16px", textAlign: "left", fontSize: "12px", fontWeight: "600", color: "#667085", borderBottom: "1px solid #E4E7EC", whiteSpace: "nowrap" }}>{h}</th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  {checkins.map(ci => (
                    <tr key={ci.id} style={{ borderBottom: "1px solid #F2F4F7" }}>
                      <td style={{ padding: "12px 16px", fontSize: "13px", color: "#182230" }}>
                        {ci.user?.firstName} {ci.user?.lastName}
                      </td>
                      <td style={{ padding: "12px 16px", fontSize: "13px", color: "#344054" }}>
                        {ci.booth?.name || `Booth ${ci.booth?.boothNumber}`}
                      </td>
                      <td style={{ padding: "12px 16px" }}>
                        <span style={{ display: "flex", alignItems: "center", gap: "6px", fontSize: "13px", color: "#344054" }}>
                          {CHECKIN_TYPE_ICONS[ci.type]}
                          {t(`shifts.checkInType.${ci.type}`) || ci.type}
                        </span>
                      </td>
                      <td style={{ padding: "12px 16px", fontSize: "13px", color: "#344054", whiteSpace: "nowrap" }}>{fmt(ci.timestamp)}</td>
                      <td style={{ padding: "12px 16px", fontSize: "12px", color: "#98A2B3", whiteSpace: "nowrap" }}>
                        {ci.latitude ? `${ci.latitude.toFixed(4)}, ${ci.longitude.toFixed(4)}` : "—"}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      )}

      {/* ── Attendance report tab ── */}
      {activeTab === "attendance" && (
        <div style={{ backgroundColor: "#fff", border: "1px solid #E4E7EC", borderRadius: "12px", overflow: "hidden" }}>
          {loading ? (
            <div style={{ padding: "48px", textAlign: "center", color: "#98A2B3" }}>Loading…</div>
          ) : (
            <div style={{ overflowX: "auto", width: "100%", WebkitOverflowScrolling: "touch" }}>
              <table style={{ width: "100%", minWidth: isMobile ? "540px" : "100%", borderCollapse: "collapse" }}>
                <thead>
                  <tr style={{ backgroundColor: "#F9FAFB" }}>
                    {[t("shifts.volunteer"), t("shifts.totalShifts"), t("shifts.completed_s"), t("shifts.missed_s"), t("shifts.attendancePct")].map((h, i) => (
                      <th key={i} style={{ padding: "10px 16px", textAlign: "left", fontSize: "12px", fontWeight: "600", color: "#667085", borderBottom: "1px solid #E4E7EC", whiteSpace: "nowrap" }}>{h}</th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  {(() => {
                    const byVol = {};
                    shifts.forEach(s => {
                      const id = s.userId;
                      if (!byVol[id]) byVol[id] = { vol: s.volunteer, total: 0, completed: 0, missed: 0 };
                      byVol[id].total++;
                      if (s.status === "completed") byVol[id].completed++;
                      if (s.status === "missed")    byVol[id].missed++;
                    });
                    return Object.values(byVol).map((row, i) => {
                      const pct = row.total > 0 ? Math.round((row.completed / row.total) * 100) : 0;
                      return (
                        <tr key={i} style={{ borderBottom: "1px solid #F2F4F7" }}>
                          <td style={{ padding: "12px 16px", fontSize: "13px", color: "#182230", fontWeight: "600", whiteSpace: "nowrap" }}>
                            {row.vol?.firstName} {row.vol?.lastName}
                            <span style={{ fontSize: "12px", color: "#98A2B3", fontWeight: "400", marginLeft: "6px" }}>{row.vol?.userCode}</span>
                          </td>
                          <td style={{ padding: "12px 16px", fontSize: "13px", color: "#344054" }}>{row.total}</td>
                          <td style={{ padding: "12px 16px", fontSize: "13px", color: "#027A48", fontWeight: "600" }}>{row.completed}</td>
                          <td style={{ padding: "12px 16px", fontSize: "13px", color: "#C01048", fontWeight: "600" }}>{row.missed}</td>
                          <td style={{ padding: "12px 16px" }}>
                            <div style={{ display: "flex", alignItems: "center", gap: "10px" }}>
                              <div style={{ flex: 1, minWidth: "60px", maxWidth: "100px", height: "6px", backgroundColor: "#F2F4F7", borderRadius: "999px", overflow: "hidden" }}>
                                <div style={{ width: `${pct}%`, height: "100%", backgroundColor: pct >= 75 ? "#027A48" : pct >= 50 ? "#B54708" : "#C01048", borderRadius: "999px" }} />
                              </div>
                              <span style={{ fontSize: "13px", fontWeight: "600", color: "#182230", minWidth: "36px" }}>{pct}%</span>
                            </div>
                          </td>
                        </tr>
                      );
                    });
                  })()}
                </tbody>
              </table>
            </div>
          )}
        </div>
      )}

      {/* ── Live Map tab ── */}
      {activeTab === "map" && (
        <div style={{ backgroundColor: "#fff", border: "1px solid #E4E7EC", borderRadius: "12px", overflow: "hidden" }}>
          <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", padding: "14px 20px", borderBottom: "1px solid #E4E7EC" }}>
            <span style={{ fontSize: "14px", fontWeight: "600", color: "#182230" }}>
              {t("shifts.liveMap")}
              <span style={{ marginLeft: "10px", fontSize: "12px", fontWeight: "400", color: "#667085" }}>auto-refreshes every 5s</span>
            </span>
            <button onClick={fetchLiveLocations} style={{ display: "flex", alignItems: "center", gap: "6px", padding: "6px 12px", border: "1px solid #E4E7EC", borderRadius: "8px", background: "#fff", cursor: "pointer", fontSize: "13px" }}>
              <RefreshCw style={{ width: 13, height: 13 }} /> Refresh
            </button>
          </div>

          {liveLoading ? (
            <div style={{ padding: "48px", textAlign: "center", color: "#98A2B3" }}>Loading…</div>
          ) : liveLocations.length === 0 ? (
            <div style={{ padding: "64px", textAlign: "center" }}>
              <MapPin style={{ width: 40, height: 40, color: "#D0D5DD", marginBottom: "12px" }} />
              <p style={{ color: "#98A2B3", margin: 0, fontSize: "14px" }}>No volunteers have shared their location during an active shift.</p>
            </div>
          ) : (
            <div style={{ display: "flex", height: "600px" }}>
              {/* sidebar — volunteer list */}
              <div style={{ width: "260px", borderRight: "1px solid #E4E7EC", overflowY: "auto", flexShrink: 0 }}>
                {liveLocations.map((loc) => {
                  const selected = selectedLoc?.userId === loc.userId;
                  return (
                    <div
                      key={loc.userId}
                      onClick={() => fetchTrail(loc)}
                      style={{
                        padding: "12px 14px", borderBottom: "1px solid #F2F4F7", cursor: "pointer",
                        backgroundColor: selected ? "#EFF8FF" : "transparent",
                        borderLeft: selected ? "3px solid #2563EB" : "3px solid transparent",
                        transition: "background .15s",
                      }}
                    >
                      <div style={{ display: "flex", alignItems: "center", gap: "8px" }}>
                        <div style={{ width: 28, height: 28, borderRadius: "50%", backgroundColor: selected ? "#DBEAFE" : "#ECFDF3", display: "flex", alignItems: "center", justifyContent: "center", flexShrink: 0 }}>
                          <MapPin style={{ width: 13, height: 13, color: selected ? "#2563EB" : "#027A48" }} />
                        </div>
                        <div style={{ minWidth: 0 }}>
                          <div style={{ fontSize: "13px", fontWeight: "600", color: "#182230", whiteSpace: "nowrap", overflow: "hidden", textOverflow: "ellipsis" }}>{loc.name}</div>
                          <div style={{ fontSize: "11px", color: "#98A2B3" }}>{loc.userCode}</div>
                          <div style={{ fontSize: "11px", color: "#667085" }}>{new Date(loc.timestamp).toLocaleTimeString([], { timeStyle: "short" })}</div>
                        </div>
                      </div>
                      {selected && (
                        <div style={{ fontSize: "11px", color: "#98A2B3", marginTop: "4px" }}>
                          {trail.length} pts · {trailVisits.length} visits
                        </div>
                      )}
                    </div>
                  );
                })}
                <div style={{ padding: "10px 14px", fontSize: "11px", color: "#98A2B3", borderTop: "1px solid #F2F4F7" }}>
                  {liveLocations.length} volunteer{liveLocations.length !== 1 ? "s" : ""} online · click to see trail
                </div>
              </div>

              {/* map panel */}
              <div style={{ flex: 1, position: "relative" }}>
                {!selectedLoc ? (
                  <div style={{ height: "100%", display: "flex", flexDirection: "column", alignItems: "center", justifyContent: "center", color: "#98A2B3", gap: 10 }}>
                    <MapPin style={{ width: 32, height: 32, color: "#D0D5DD" }} />
                    <span style={{ fontSize: "13px" }}>Select a volunteer to see their route</span>
                  </div>
                ) : trailLoading ? (
                  <div style={{ height: "100%", display: "flex", alignItems: "center", justifyContent: "center", color: "#98A2B3", fontSize: "13px" }}>
                    Loading trail…
                  </div>
                ) : trail.length === 0 ? (
                  <div style={{ height: "100%", display: "flex", flexDirection: "column", alignItems: "center", justifyContent: "center", color: "#98A2B3", gap: 8 }}>
                    <MapPin style={{ width: 28, height: 28, color: "#D0D5DD" }} />
                    <span style={{ fontSize: "13px" }}>No trail data yet for {selectedLoc.name}</span>
                  </div>
                ) : (
                  <ShiftTrailMap trail={trail} visits={trailVisits} height={600} />
                )}
              </div>
            </div>
          )}
        </div>
      )}

      {/* ── Create / Edit modal ── */}
      {(modal === "create" || modal === "edit") && (
        <Modal title={modal === "create" ? t("shifts.schedule") : t("shifts.edit")} onClose={closeModal}>
          {err && <div style={{ backgroundColor: "#FEF2F2", border: "1px solid #FECACA", borderRadius: "8px", padding: "10px 14px", marginBottom: "16px", fontSize: "13px", color: "#D92D20" }}>{err}</div>}

          {/* Assignee type toggle — only shown in create mode */}
          {modal === "create" && (
            <div style={{ marginBottom: "16px" }}>
              <label style={{ display: "block", fontSize: "13px", fontWeight: "600", color: "#344054", marginBottom: "8px" }}>Assign to</label>
              <div style={{ display: "flex", gap: "8px" }}>
                {[{ key: "volunteer", label: "Volunteer" }, { key: "manager", label: "Manager" }].map(opt => (
                  <button
                    key={opt.key}
                    onClick={() => { setFormUserType(opt.key); setForm(f => ({ ...f, userId: "", boothId: "" })); setBoothAutoSet(false); setVolBooths([]); }}
                    style={{
                      padding: "6px 18px", borderRadius: "20px", cursor: "pointer", fontSize: "13px", fontWeight: "600",
                      border: formUserType === opt.key ? "1px solid #021A32" : "1px solid #D0D5DD",
                      backgroundColor: formUserType === opt.key ? "#021A32" : "#fff",
                      color: formUserType === opt.key ? "#fff" : "#667085",
                    }}
                  >
                    {opt.label}
                  </button>
                ))}
              </div>
            </div>
          )}

          <Field label={formUserType === "manager" ? "Manager" : t("shifts.volunteer")} required>
            <SearchableSelect
              value={form.userId}
              onChange={handleVolunteerChange}
              options={(formUserType === "manager" ? managers : volunteers).map(v => ({ value: v.id, label: `${v.firstName} ${v.lastName} (${v.userCode})` }))}
              placeholder={formUserType === "manager" ? "Select Manager" : t("shifts.selectVolunteer")}
              searchPlaceholder={formUserType === "manager" ? "Search managers…" : t("shifts.searchVolunteer")}
            />
          </Field>

          {form.userId && (
            <Field
              label={formUserType === "manager" ? `${t("shifts.booth")} (optional)` : t("shifts.booth")}
              required={formUserType === "volunteer"}
            >
              {boothAutoSet && formUserType === "volunteer" ? (
                <div style={{ display: "flex", alignItems: "center", gap: "8px", border: "1px solid #BFD9FF", borderRadius: "8px", padding: "8px 12px", backgroundColor: "#EFF8FF" }}>
                  <MapPin style={{ width: 14, height: 14, color: "#175CD3", flexShrink: 0 }} />
                  <span style={{ fontSize: "14px", color: "#182230" }}>
                    {volBooths[0]?.name || `Booth ${volBooths[0]?.boothNumber}`}
                  </span>
                </div>
              ) : volBooths.length === 0 ? (
                formUserType === "manager" ? (
                  <div style={{ backgroundColor: "#F9FAFB", border: "1px solid #E4E7EC", borderRadius: "8px", padding: "10px 14px", fontSize: "13px", color: "#667085" }}>
                    No booths assigned to this manager — shift will be created without a booth.
                  </div>
                ) : (
                  <div style={{ backgroundColor: "#FFF8ED", border: "1px solid #FEC84B", borderRadius: "8px", padding: "10px 14px", fontSize: "13px", color: "#B54708" }}>
                    No booths assigned to this volunteer
                  </div>
                )
              ) : (
                <SearchableSelect
                  value={form.boothId}
                  onChange={v => setForm(f => ({ ...f, boothId: v }))}
                  options={[
                    ...(formUserType === "manager" ? [{ value: "", label: "— No booth —" }] : []),
                    ...volBooths.map(b => ({ value: b.id, label: b.name || `Booth ${b.boothNumber}` })),
                  ]}
                  placeholder={formUserType === "manager" ? "— No booth —" : t("shifts.selectBooth")}
                  searchPlaceholder={t("shifts.searchBooth")}
                />
              )}
            </Field>
          )}

          {/* Repeat selector — shown before time fields */}
          <div style={{ marginBottom: "16px" }}>
            <label style={{ display: "block", fontSize: "13px", fontWeight: "600", color: "#344054", marginBottom: "8px" }}>Repeat</label>
            <div style={{ display: "flex", gap: "8px", flexWrap: "wrap" }}>
              {[
                { key: "none",   label: "Once" },
                { key: "daily",  label: "Daily" },
                { key: "weekly", label: "Weekly" },
                { key: "custom", label: "Custom Days" },
              ].map(opt => (
                <button
                  key={opt.key}
                  type="button"
                  onClick={() => setForm(f => ({ ...f, recurrenceType: opt.key, recurrenceDays: [] }))}
                  style={{
                    padding: "6px 14px", borderRadius: "20px", cursor: "pointer", fontSize: "13px", fontWeight: "600",
                    border: form.recurrenceType === opt.key ? "1px solid #021A32" : "1px solid #D0D5DD",
                    backgroundColor: form.recurrenceType === opt.key ? "#021A32" : "#fff",
                    color: form.recurrenceType === opt.key ? "#fff" : "#667085",
                  }}
                >
                  {opt.label}
                </button>
              ))}
            </div>
          </div>

          {/* Once: full date+time  |  Recurring: time only + starting date */}
          {form.recurrenceType === "none" ? (
            <>
              <Field label={t("shifts.startTime")} required>
                <input type="datetime-local" value={form.scheduledStart} onChange={e => setForm(f => ({ ...f, scheduledStart: e.target.value }))} style={inputSt} />
              </Field>
              <Field label={t("shifts.endTime")} required>
                <input type="datetime-local" value={form.scheduledEnd} min={form.scheduledStart || undefined} onChange={e => setForm(f => ({ ...f, scheduledEnd: e.target.value }))} style={inputSt} />
              </Field>
            </>
          ) : (
            <>
              <div style={{ display: "flex", gap: "12px" }}>
                <div style={{ flex: 1 }}>
                  <Field label="Start Time" required>
                    <input type="time" value={form.startTime} onChange={e => setForm(f => ({ ...f, startTime: e.target.value }))} style={inputSt} />
                  </Field>
                </div>
                <div style={{ flex: 1 }}>
                  <Field label="End Time" required>
                    <input type="time" value={form.endTime} onChange={e => setForm(f => ({ ...f, endTime: e.target.value }))} style={inputSt} />
                  </Field>
                </div>
              </div>
              <Field label="Starting from" required>
                <input type="date" value={form.startDate} onChange={e => setForm(f => ({ ...f, startDate: e.target.value }))} style={inputSt} />
              </Field>
              {form.recurrenceType === "custom" && (
                <div style={{ marginBottom: "16px" }}>
                  <label style={{ display: "block", fontSize: "13px", fontWeight: "600", color: "#344054", marginBottom: "8px" }}>Repeat on</label>
                  <div style={{ display: "flex", gap: "6px", flexWrap: "wrap" }}>
                    {["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"].map((d, i) => {
                      const active = (form.recurrenceDays || []).includes(i);
                      return (
                        <button
                          key={i}
                          type="button"
                          onClick={() => setForm(f => ({
                            ...f,
                            recurrenceDays: active
                              ? f.recurrenceDays.filter(x => x !== i)
                              : [...(f.recurrenceDays || []), i],
                          }))}
                          style={{
                            width: "40px", height: "40px", borderRadius: "50%", cursor: "pointer", fontSize: "12px", fontWeight: "700",
                            border: active ? "2px solid #021A32" : "1px solid #D0D5DD",
                            backgroundColor: active ? "#021A32" : "#fff",
                            color: active ? "#fff" : "#667085",
                          }}
                        >
                          {d}
                        </button>
                      );
                    })}
                  </div>
                </div>
              )}
              <Field label="Repeat until">
                <input
                  type="date"
                  value={form.recurrenceEndDate}
                  min={form.startDate || ""}
                  onChange={e => setForm(f => ({ ...f, recurrenceEndDate: e.target.value }))}
                  style={inputSt}
                />
              </Field>
            </>
          )}

          <Field label={t("shifts.notes")}>
            <textarea value={form.notes} onChange={e => setForm(f => ({ ...f, notes: e.target.value }))} rows={3} style={{ ...inputSt, resize: "vertical" }} />
          </Field>

          <div style={{ display: "flex", gap: "12px", justifyContent: "flex-end" }}>
            <button onClick={closeModal} style={{ padding: "8px 20px", border: "1px solid #E4E7EC", borderRadius: "8px", background: "#fff", cursor: "pointer", fontSize: "14px", fontWeight: "600", color: "#344054" }}>Cancel</button>
            <button onClick={handleSave} disabled={saving} style={{ padding: "8px 20px", border: "none", borderRadius: "8px", backgroundColor: "#021A32", color: "#fff", cursor: saving ? "not-allowed" : "pointer", fontSize: "14px", fontWeight: "600", opacity: saving ? 0.7 : 1 }}>
              {saving ? "Saving…" : "Save"}
            </button>
          </div>
        </Modal>
      )}

      {/* ── Delete confirm ── */}
      {modal === "delete" && (
        <Modal title={t("shifts.confirmDelete")} onClose={closeModal}>
          {err && <div style={{ backgroundColor: "#FEF2F2", border: "1px solid #FECACA", borderRadius: "8px", padding: "10px 14px", marginBottom: "16px", fontSize: "13px", color: "#D92D20" }}>{err}</div>}
          <p style={{ fontSize: "14px", color: "#344054", marginBottom: "24px" }}>
            This will permanently delete the shift for <strong>{editing?.volunteer?.firstName} {editing?.volunteer?.lastName}</strong> on {fmtDate(editing?.scheduledStart)}.
          </p>
          <div style={{ display: "flex", gap: "12px", justifyContent: "flex-end" }}>
            <button onClick={closeModal} style={{ padding: "8px 20px", border: "1px solid #E4E7EC", borderRadius: "8px", background: "#fff", cursor: "pointer", fontSize: "14px", fontWeight: "600", color: "#344054" }}>Cancel</button>
            <button onClick={handleDelete} disabled={saving} style={{ padding: "8px 20px", border: "none", borderRadius: "8px", backgroundColor: "#D92D20", color: "#fff", cursor: saving ? "not-allowed" : "pointer", fontSize: "14px", fontWeight: "600", opacity: saving ? 0.7 : 1 }}>
              {saving ? "Deleting…" : "Delete"}
            </button>
          </div>
        </Modal>
      )}

      {/* ── Shift View (detail + timeline + map) ── */}
      {modal === "view" && (
        <Modal title={t("shifts.shiftDetail")} onClose={closeModal} wide>
          {viewLoading ? (
            <div style={{ padding: "48px", textAlign: "center", color: "#98A2B3", fontSize: "13px" }}>Loading…</div>
          ) : viewDetail ? (
            <ShiftDetailPanel detail={viewDetail} t={t} />
          ) : null}
        </Modal>
      )}
    </div>
  );
}
