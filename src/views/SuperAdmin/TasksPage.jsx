"use client";

import React, { useState, useEffect, useCallback, useRef } from "react";
import { tasksApi, timesheetsApi, usersApi, boothsApi } from "@/lib/api";
import SharedTaskDetailModal from "@/components/tasks/TaskDetailModal";
import { useLanguage } from "@/context/LanguageContext";
import { useLayout } from "@/context/LayoutContext";
import SearchableSelect from "@/components/ui/SearchableSelect";
import {
  ClipboardList, Plus, ChevronRight, ChevronLeft, X, Check,
  AlertCircle, Clock, Users, CheckSquare, MoreHorizontal,
  Calendar, Flag, RefreshCw, Search, Filter, ArrowUpRight,
  FileText, Loader,
} from "lucide-react";

// ── Constants ─────────────────────────────────────────────────────────────────
const PRIORITY_META = {
  low:    { label: "Low",    color: "#059669", bg: "#ECFDF3" },
  medium: { label: "Medium", color: "#0957D0", bg: "#EFF8FF" },
  high:   { label: "High",   color: "#d97706", bg: "#FFF7ED" },
  urgent: { label: "Urgent", color: "#DC2626", bg: "#FEF2F2" },
};

const STATUS_META = {
  pending:     { label: "Pending",     color: "#667085", bg: "#F9FAFB" },
  "in-progress":{ label: "In Progress", color: "#0957D0", bg: "#EFF8FF" },
  paused:      { label: "Paused",      color: "#d97706", bg: "#FFF7ED" },
  completed:   { label: "Completed",   color: "#059669", bg: "#ECFDF3" },
  overdue:     { label: "Overdue",     color: "#DC2626", bg: "#FEF2F2" },
};

const TS_STATUS_META = {
  draft:                { label: "Draft",            color: "#667085", bg: "#F9FAFB" },
  submitted:            { label: "Submitted",        color: "#0957D0", bg: "#EFF8FF" },
  approved:             { label: "Approved",         color: "#059669", bg: "#ECFDF3" },
  "correction-requested":{ label: "Correction Needed", color: "#d97706", bg: "#FFF7ED" },
};

function PriorityBadge({ priority }) {
  const m = PRIORITY_META[priority] || PRIORITY_META.medium;
  return (
    <span style={{ fontSize: "11px", fontWeight: "700", color: m.color, backgroundColor: m.bg, padding: "2px 8px", borderRadius: "999px" }}>
      {m.label}
    </span>
  );
}

function StatusBadge({ status, meta = STATUS_META }) {
  const m = meta[status] || { label: status, color: "#667085", bg: "#F9FAFB" };
  return (
    <span style={{ fontSize: "11px", fontWeight: "700", color: m.color, backgroundColor: m.bg, padding: "2px 8px", borderRadius: "999px" }}>
      {m.label}
    </span>
  );
}

function Avatar({ name, size = 30 }) {
  const initials = name ? name.split(" ").map(w => w[0]).join("").slice(0, 2).toUpperCase() : "?";
  const colors = ["#0d9488","#0284c7","#7c3aed","#d97706","#c2410c","#059669"];
  const color  = colors[(name?.charCodeAt(0) || 0) % colors.length];
  return (
    <div style={{ width: size, height: size, borderRadius: "50%", backgroundColor: color, display: "flex", alignItems: "center", justifyContent: "center", flexShrink: 0 }}>
      <span style={{ fontSize: size * 0.36, fontWeight: "700", color: "#fff" }}>{initials}</span>
    </div>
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

// ── Map Pin Modal (Leaflet iframe) ────────────────────────────────────────────
function MapPinModal({ latitude, longitude, label, onClose }) {
  const html = `<!DOCTYPE html>
<html>
<head>
<meta name="viewport" content="width=device-width,initial-scale=1,maximum-scale=1">
<link rel="stylesheet" href="https://unpkg.com/leaflet@1.9.4/dist/leaflet.css"/>
<style>*{margin:0;padding:0;box-sizing:border-box}html,body,#map{width:100%;height:100%}</style>
</head>
<body>
<div id="map"></div>
<script src="https://unpkg.com/leaflet@1.9.4/dist/leaflet.js"></script>
<script>
(function(){
  var lat=${latitude},lng=${longitude};
  var map=L.map('map',{zoomControl:true});
  L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png',{attribution:'© OSM',maxZoom:19}).addTo(map);
  var icon=L.divIcon({className:'',
    html:'<div style="width:32px;height:32px;border-radius:50% 50% 50% 0;background:#DC2626;border:3px solid #fff;box-shadow:0 2px 6px rgba(0,0,0,.4);transform:rotate(-45deg)"></div>',
    iconSize:[32,32],iconAnchor:[16,32]});
  L.marker([lat,lng],{icon:icon}).addTo(map).bindPopup(${JSON.stringify(label || "")}).openPopup();
  map.setView([lat,lng],16);
})();
</script>
</body>
</html>`;
  return (
    <Overlay onClose={onClose}>
      <div style={{ backgroundColor: "#fff", borderRadius: "16px", width: "100%", maxWidth: "680px", height: "520px", display: "flex", flexDirection: "column", overflow: "hidden", boxShadow: "0 20px 60px rgba(0,0,0,0.18)" }}>
        <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", padding: "14px 20px", borderBottom: "1px solid #F2F4F7", flexShrink: 0 }}>
          <span style={{ fontSize: "13px", fontWeight: "700", color: "#021A32" }}>
            📍 {latitude.toFixed(5)}, {longitude.toFixed(5)}{label ? ` — ${label}` : ""}
          </span>
          <button onClick={onClose} style={{ background: "none", border: "none", cursor: "pointer", color: "#98A2B3", padding: "4px" }}>
            <X style={{ width: "16px", height: "16px" }} />
          </button>
        </div>
        <iframe
          srcDoc={html}
          style={{ flex: 1, border: "none" }}
          title="Location map"
          sandbox="allow-scripts"
        />
      </div>
    </Overlay>
  );
}

// ── Create / Edit Task Modal ──────────────────────────────────────────────────
function CreateTaskModal({ onClose, onSaved, users, booths, localities, t }) {
  const [form, setForm] = useState({
    title: "", description: "", priority: "medium", type: "one-time",
    assignedToUserId: "", localityId: "", boothId: "", dueDate: "",
    evidenceRequired: false, intervalDays: 7, checklistItems: [],
  });
  const [newItem,    setNewItem]    = useState("");
  const [saving,     setSaving]     = useState(false);
  const [err,        setErr]        = useState("");

  const set = (k, v) => setForm(f => ({ ...f, [k]: v }));

  const setLocality = (id) => {
    setForm(f => ({ ...f, localityId: id, boothId: "", assignedToUserId: "" }));
  };
  const setBooth = (id) => {
    setForm(f => ({ ...f, boothId: id, assignedToUserId: "" }));
  };

  // Cascade filters — use string comparison to avoid type mismatch between API number IDs and state strings
  const filteredBooths = form.localityId
    ? booths.filter(b => String(b.localityId) === String(form.localityId))
    : booths;

  const eligibleUsers = users.filter(u => {
    if (u.role !== "volunteer" && u.role !== "manager") return false;
    if (form.boothId) {
      return u.assignments?.some(a => String(a.boothId) === String(form.boothId));
    }
    if (form.localityId) {
      return u.assignments?.some(a =>
        String(a.localityId) === String(form.localityId) ||
        String(a.booth?.localityId) === String(form.localityId)
      );
    }
    return true;
  });

  const addItem = () => {
    if (!newItem.trim()) return;
    set("checklistItems", [...form.checklistItems, newItem.trim()]);
    setNewItem("");
  };

  const save = async () => {
    if (!form.title.trim())       return setErr("Title is required");
    if (!form.assignedToUserId)   return setErr("Assignee is required");
    setSaving(true); setErr("");
    const body = {
      title: form.title.trim(), description: form.description || null,
      priority: form.priority, type: form.type,
      assignedToUserId: form.assignedToUserId,
      boothId:  form.boothId  || null,
      dueDate:  form.dueDate  || null,
      checklistItems:   form.checklistItems,
      evidenceRequired: form.evidenceRequired,
      recurringPattern: form.type === "recurring" ? { intervalDays: form.intervalDays } : null,
    };
    const res = await tasksApi.create(body);
    setSaving(false);
    if (res.success) { onSaved(res.data.task); onClose(); }
    else setErr(res.message || "Failed to create task");
  };

  return (
    <Overlay onClose={onClose}>
      <ModalCard title={t("tasks.newTask")} onClose={onClose} width={580}>
        <div style={{ padding: "20px 24px", display: "flex", flexDirection: "column", gap: "14px", overflowY: "auto", flex: 1 }}>
          {err && <div style={{ padding: "10px 14px", backgroundColor: "#FEF2F2", color: "#DC2626", borderRadius: "8px", fontSize: "13px" }}>{err}</div>}

          <Field label={t("tasks.taskTitle")} required>
            <input value={form.title} onChange={e => set("title", e.target.value)}
              style={inputStyle} placeholder="e.g. Door-to-door canvassing in Ward 3" />
          </Field>

          <Field label={t("tasks.description")}>
            <textarea value={form.description} onChange={e => set("description", e.target.value)}
              rows={2} style={{ ...inputStyle, resize: "vertical" }} placeholder="Optional details…" />
          </Field>

          <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "12px" }}>
            <Field label={t("tasks.priority")}>
              <select value={form.priority} onChange={e => set("priority", e.target.value)} style={inputStyle}>
                <option value="low">Low</option>
                <option value="medium">Medium</option>
                <option value="high">High</option>
                <option value="urgent">Urgent</option>
              </select>
            </Field>
            <Field label={t("tasks.type")}>
              <select value={form.type} onChange={e => set("type", e.target.value)} style={inputStyle}>
                <option value="one-time">One-time</option>
                <option value="recurring">Recurring</option>
              </select>
            </Field>
          </div>

          {form.type === "recurring" && (
            <Field label={t("tasks.intervalDays")}>
              <input type="number" min={1} value={form.intervalDays} onChange={e => set("intervalDays", parseInt(e.target.value, 10))} style={inputStyle} />
            </Field>
          )}

          {/* Locality → Booth (cascade) */}
          <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "12px" }}>
            <Field label={t("tasks.locality")}>
              <SearchableSelect
                options={localities.map(l => ({ value: String(l.id), label: l.name }))}
                value={form.localityId}
                onChange={id => setLocality(id)}
                placeholder="— All localities —"
                searchPlaceholder={t("tasks.selectLocality")}
                style={{ width: "100%" }}
                minWidth={0}
              />
            </Field>
            <Field label={t("tasks.booth")}>
              <SearchableSelect
                options={filteredBooths.map(b => ({ value: String(b.id), label: `#${b.boothNumber} ${b.name}` }))}
                value={form.boothId}
                onChange={id => setBooth(id)}
                placeholder={form.localityId ? "— All booths in locality —" : "— No specific booth —"}
                searchPlaceholder={t("tasks.selectBooth")}
                style={{ width: "100%" }}
                minWidth={0}
              />
            </Field>
          </div>

          {/* Assignee (searchable) + Due Date */}
          <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "12px" }}>
            <Field label={t("tasks.assignTo")} required>
              <SearchableSelect
                options={eligibleUsers.map(u => ({ value: String(u.id), label: `${u.firstName} ${u.lastName} · ${u.userCode}` }))}
                value={form.assignedToUserId}
                onChange={id => set("assignedToUserId", id)}
                placeholder={t("tasks.searchVolunteer")}
                searchPlaceholder={t("tasks.searchVolunteer")}
                style={{ width: "100%" }}
                minWidth={0}
              />
            </Field>
            <Field label={t("tasks.dueDate")}>
              <input type="date" value={form.dueDate} onChange={e => set("dueDate", e.target.value)} style={inputStyle} />
            </Field>
          </div>

          {/* Checklist */}
          <Field label={t("tasks.checklist")}>
            <div style={{ display: "flex", gap: "8px", marginBottom: "8px" }}>
              <input value={newItem} onChange={e => setNewItem(e.target.value)}
                onKeyDown={e => e.key === "Enter" && addItem()}
                style={{ ...inputStyle, flex: 1 }} placeholder={t("tasks.addItem") + "…"} />
              <button onClick={addItem} style={btnSecondary}>Add</button>
            </div>
            {form.checklistItems.map((item, i) => (
              <div key={i} style={{ display: "flex", alignItems: "center", gap: "8px", padding: "6px 10px", backgroundColor: "#F9FAFB", borderRadius: "7px", marginBottom: "5px" }}>
                <span style={{ flex: 1, fontSize: "13px", color: "#344054" }}>{item}</span>
                <button onClick={() => set("checklistItems", form.checklistItems.filter((_, j) => j !== i))}
                  style={{ background: "none", border: "none", cursor: "pointer", color: "#98A2B3", padding: "2px" }}>
                  <X style={{ width: "13px", height: "13px" }} />
                </button>
              </div>
            ))}
          </Field>

          <label style={{ display: "flex", alignItems: "center", gap: "10px", cursor: "pointer" }}>
            <input type="checkbox" checked={form.evidenceRequired} onChange={e => set("evidenceRequired", e.target.checked)} />
            <span style={{ fontSize: "13px", color: "#344054", fontWeight: "500" }}>{t("tasks.evidenceReq")}</span>
          </label>
        </div>
        <ModalFooter>
          <button onClick={onClose} style={btnSecondary}>{t("common.cancel")}</button>
          <button onClick={save} disabled={saving} style={btnPrimary}>
            {saving ? <Loader style={{ width: "14px", height: "14px", animation: "spin 1s linear infinite" }} /> : <Plus style={{ width: "14px", height: "14px" }} />}
            {t("tasks.newTask")}
          </button>
        </ModalFooter>
      </ModalCard>
    </Overlay>
  );
}

// ── Task Detail Modal ─────────────────────────────────────────────────────────
function TaskDetailModal({ task: initialTask, onClose, onUpdated, users, t }) {
  const [task,            setTask]           = useState(initialTask);
  const [tab,             setTab]            = useState("detail");
  const [reassignId,      setReassignId]     = useState("");
  const [note,            setNote]           = useState("");
  const [loading,         setLoading]        = useState(false);
  const [timelineLoading, setTimelineLoading] = useState(true);
  const [mapPin,          setMapPin]         = useState(null);

  const taskId = task.id;

  const reload = async () => {
    const r = await tasksApi.get(taskId);
    if (r.success) {
      setTask(r.data.task);
      onUpdated(r.data.task);
    }
    setTimelineLoading(false);
  };

  // Fetch full detail (with updates) on open — list items don't include updates
  useEffect(() => { setTimelineLoading(true); reload(); }, [taskId]); // eslint-disable-line react-hooks/exhaustive-deps

  const switchTab = (newTab) => {
    setTab(newTab);
    // Re-fetch when switching to timeline in case data changed
    if (newTab === "timeline") reload();
  };

  const toggleItem = async (idx) => {
    const r = await tasksApi.toggleChecklist(task.id, idx);
    if (r.success) {
      setTask(t => ({ ...t, checklistItems: r.data.checklistItems }));
      onUpdated({ ...task, checklistItems: r.data.checklistItems });
    }
  };

  const doReassign = async () => {
    if (!reassignId) return;
    setLoading(true);
    const r = await tasksApi.reassign(task.id, { assignedToUserId: reassignId, note: note || null });
    setLoading(false);
    if (r.success) { await reload(); setNote(""); setReassignId(""); }
  };

  const doEscalate = async () => {
    setLoading(true);
    await tasksApi.escalate(task.id, { note: note || null });
    setLoading(false);
    await reload();
    setNote("");
  };

  const items     = task.checklistItems || [];
  const doneCnt   = items.filter(i => i.done).length;
  const volunteers = users.filter(u => u.role === "volunteer");
  const assigneeName = `${task.assignee?.firstName || ""} ${task.assignee?.lastName || ""}`.trim();

  return (
    <>
    <Overlay onClose={onClose}>
      <ModalCard title={task.title} onClose={onClose} width={620}>
        {/* Sub-header */}
        <div style={{ padding: "10px 24px 0", display: "flex", gap: "8px", borderBottom: "1px solid #F2F4F7", paddingBottom: "0" }}>
          {["detail", "timeline", "reassign"].map(tb => (
            <button key={tb} onClick={() => switchTab(tb)} style={{
              padding: "8px 14px", border: "none", background: "none", cursor: "pointer",
              fontSize: "13px", fontWeight: tab === tb ? "700" : "500",
              color: tab === tb ? "#021A32" : "#667085",
              borderBottom: tab === tb ? "2px solid #021A32" : "2px solid transparent",
              marginBottom: "-1px",
            }}>
              {tb === "detail" ? t("tasks.detail") : tb === "timeline" ? t("tasks.timeline") : t("tasks.reassign")}
            </button>
          ))}
        </div>

        <div style={{ flex: 1, overflowY: "auto", padding: "20px 24px" }}>
          {tab === "detail" && (
            <div style={{ display: "flex", flexDirection: "column", gap: "16px" }}>
              {/* Meta row */}
              <div style={{ display: "flex", flexWrap: "wrap", gap: "10px", alignItems: "center" }}>
                <PriorityBadge priority={task.priority} />
                <StatusBadge status={task.status} />
                {task.dueDate && (
                  <span style={{ display: "flex", alignItems: "center", gap: "4px", fontSize: "12px", color: "#667085" }}>
                    <Calendar style={{ width: "13px", height: "13px" }} /> {task.dueDate}
                  </span>
                )}
              </div>

              {/* Assignee */}
              <div style={{ display: "flex", alignItems: "center", gap: "10px", padding: "12px 14px", backgroundColor: "#F9FAFB", borderRadius: "10px" }}>
                <Avatar name={assigneeName} size={36} />
                <div>
                  <div style={{ fontSize: "12px", color: "#98A2B3", fontWeight: "600" }}>{t("tasks.assignedTo")}</div>
                  <div style={{ fontSize: "14px", fontWeight: "700", color: "#182230" }}>{assigneeName}</div>
                </div>
                {task.booth && (
                  <div style={{ marginLeft: "auto", textAlign: "right" }}>
                    <div style={{ fontSize: "10px", color: "#98A2B3" }}>Booth</div>
                    <div style={{ fontSize: "13px", fontWeight: "600", color: "#344054" }}>#{task.booth.boothNumber} {task.booth.name}</div>
                  </div>
                )}
              </div>

              {/* Description */}
              {task.description && (
                <div style={{ fontSize: "13px", color: "#344054", lineHeight: 1.6, padding: "0 2px" }}>{task.description}</div>
              )}

              {/* Checklist */}
              {items.length > 0 && (
                <div>
                  <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", marginBottom: "10px" }}>
                    <span style={{ fontSize: "13px", fontWeight: "700", color: "#182230" }}>{t("tasks.checklist")}</span>
                    <span style={{ fontSize: "12px", color: "#98A2B3" }}>{doneCnt}/{items.length}</span>
                  </div>
                  {/* Progress bar */}
                  <div style={{ height: "4px", backgroundColor: "#F2F4F7", borderRadius: "999px", overflow: "hidden", marginBottom: "12px" }}>
                    <div style={{ height: "100%", width: `${items.length > 0 ? (doneCnt / items.length * 100) : 0}%`, backgroundColor: "#0d9488", borderRadius: "999px" }} />
                  </div>
                  {items.map((item, i) => (
                    <div key={i} onClick={() => toggleItem(i)}
                      style={{ display: "flex", alignItems: "center", gap: "10px", padding: "9px 12px", borderRadius: "8px", cursor: "pointer", marginBottom: "5px", backgroundColor: item.done ? "#F0FDF4" : "#FAFAFA", border: "1px solid " + (item.done ? "#BBF7D0" : "#EAECF0") }}>
                      <div style={{ width: "18px", height: "18px", borderRadius: "5px", border: "2px solid " + (item.done ? "#059669" : "#D0D5DD"), backgroundColor: item.done ? "#059669" : "#fff", display: "flex", alignItems: "center", justifyContent: "center", flexShrink: 0 }}>
                        {item.done && <Check style={{ width: "11px", height: "11px", color: "#fff" }} />}
                      </div>
                      <span style={{ fontSize: "13px", color: item.done ? "#059669" : "#344054", textDecoration: item.done ? "line-through" : "none", flex: 1 }}>{item.label}</span>
                    </div>
                  ))}
                </div>
              )}

              {task.evidenceRequired && (
                <div style={{ padding: "10px 14px", backgroundColor: "#FFF7ED", borderRadius: "8px", fontSize: "12px", color: "#B45309", display: "flex", alignItems: "center", gap: "6px" }}>
                  <AlertCircle style={{ width: "14px", height: "14px", flexShrink: 0 }} />
                  {t("tasks.evidenceReqNote")}
                  {task.evidenceUrl && <a href={task.evidenceUrl} target="_blank" rel="noreferrer" style={{ color: "#0957D0", marginLeft: "8px" }}>{t("tasks.viewEvidence")}</a>}
                </div>
              )}
            </div>
          )}

          {tab === "timeline" && (() => {
            const ACTION_LABEL = {
              created:             t("tasks.created"),
              started:             t("tasks.started"),
              paused:              t("tasks.paused"),
              completed:           t("tasks.completed"),
              reassigned:          t("tasks.reassigned"),
              escalated:           t("tasks.escalated"),
              "checklist-updated": t("tasks.checklistUpdated"),
              "evidence-uploaded": t("tasks.evidenceUploaded"),
            };
            const updates = task.updates || [];
            return (
              <div style={{ display: "flex", flexDirection: "column", gap: "0" }}>
                {timelineLoading && (
                  <div style={{ textAlign: "center", padding: "40px", color: "#98A2B3", fontSize: "13px" }}>
                    <RefreshCw style={{ width: "16px", height: "16px", display: "inline", animation: "spin 1s linear infinite", marginRight: "8px" }} />
                    Loading…
                  </div>
                )}
                {!timelineLoading && updates.length === 0 && (
                  <div style={{ textAlign: "center", padding: "40px", color: "#98A2B3", fontSize: "13px" }}>
                    {t("tasks.noActivity")}
                  </div>
                )}
                {!timelineLoading && updates.map((u, i) => {
                  const loc = u.metadata?.latitude ? u.metadata : null;
                  return (
                    <div key={u.id} style={{ display: "flex", gap: "12px", paddingBottom: "18px", position: "relative" }}>
                      {i < updates.length - 1 && (
                        <div style={{ position: "absolute", left: "15px", top: "32px", bottom: 0, width: "2px", backgroundColor: "#F2F4F7" }} />
                      )}
                      <Avatar name={`${u.actor?.firstName || ""} ${u.actor?.lastName || ""}`} size={30} />
                      <div style={{ flex: 1 }}>
                        <div style={{ fontSize: "13px", fontWeight: "700", color: "#182230" }}>
                          {u.actor?.firstName} {u.actor?.lastName}
                          <span style={{ fontWeight: "400", color: "#667085", marginLeft: "6px" }}>
                            {ACTION_LABEL[u.action] ?? u.action}
                          </span>
                        </div>
                        {u.note && (
                          <div style={{ fontSize: "12px", color: "#667085", marginTop: "3px" }}>{u.note}</div>
                        )}
                        {loc && (
                          <button
                            onClick={() => setMapPin({ latitude: loc.latitude, longitude: loc.longitude, label: `${u.actor?.firstName || ""} ${u.actor?.lastName || ""}`.trim() })}
                            style={{ display: "inline-flex", alignItems: "center", gap: "4px", marginTop: "4px", fontSize: "11px", color: "#0957D0", background: "none", border: "none", cursor: "pointer", padding: 0, fontWeight: "600" }}>
                            📍 {loc.latitude.toFixed(5)}, {loc.longitude.toFixed(5)}
                            <span style={{ fontWeight: "400" }}>· {t("tasks.viewOnMap")}</span>
                          </button>
                        )}
                        <div style={{ fontSize: "11px", color: "#98A2B3", marginTop: "3px" }}>
                          {new Date(u.createdAt).toLocaleString([], { month: "short", day: "numeric", hour: "2-digit", minute: "2-digit" })}
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>
            );
          })()}

          {tab === "reassign" && (
            <div style={{ display: "flex", flexDirection: "column", gap: "14px" }}>
              <Field label={t("tasks.assignTo")}>
                <select value={reassignId} onChange={e => setReassignId(e.target.value)} style={inputStyle}>
                  <option value="">— Select volunteer —</option>
                  {volunteers.filter(u => u.id !== task.assignedToUserId).map(u => (
                    <option key={u.id} value={u.id}>{u.firstName} {u.lastName} ({u.userCode})</option>
                  ))}
                </select>
              </Field>
              <Field label={t("tasks.reason")}>
                <textarea value={note} onChange={e => setNote(e.target.value)} rows={3} style={{ ...inputStyle, resize: "vertical" }} placeholder="Reason for reassignment…" />
              </Field>
              <button onClick={doReassign} disabled={!reassignId || loading} style={btnPrimary}>
                {loading ? "Saving…" : t("tasks.reassign")}
              </button>
              <div style={{ borderTop: "1px solid #F2F4F7", paddingTop: "16px" }}>
                <div style={{ fontSize: "13px", fontWeight: "600", color: "#182230", marginBottom: "10px" }}>{t("tasks.escalate")}</div>
                <textarea value={note} onChange={e => setNote(e.target.value)} rows={2} style={{ ...inputStyle, resize: "vertical", marginBottom: "10px" }} placeholder="Escalation reason…" />
                <button onClick={doEscalate} disabled={loading} style={{ ...btnSecondary, color: "#d97706", borderColor: "#FDE68A" }}>
                  <ArrowUpRight style={{ width: "14px", height: "14px" }} /> {t("tasks.escalate")}
                </button>
              </div>
            </div>
          )}
        </div>
      </ModalCard>
    </Overlay>
    {mapPin && (
      <MapPinModal
        latitude={mapPin.latitude}
        longitude={mapPin.longitude}
        label={mapPin.label}
        onClose={() => setMapPin(null)}
      />
    )}
  </>
  );
}

// ── Timesheet Detail Modal ────────────────────────────────────────────────────
function TimesheetDetailModal({ ts: initialTs, onClose, onUpdated, t }) {
  const [ts,      setTs]      = useState(initialTs);
  const [note,    setNote]    = useState("");
  const [loading, setLoading] = useState(false);
  const [err,     setErr]     = useState("");

  const name = `${ts.volunteer?.firstName || ""} ${ts.volunteer?.lastName || ""}`.trim();

  const doApprove = async () => {
    setLoading(true); setErr("");
    const r = await timesheetsApi.approve(ts.id);
    setLoading(false);
    if (r.success) { setTs(r.data.timesheet); onUpdated(r.data.timesheet); }
    else setErr(r.message);
  };

  const doCorrection = async () => {
    if (!note.trim()) return setErr("Please add a note explaining what needs correction");
    setLoading(true); setErr("");
    const r = await timesheetsApi.requestCorrection(ts.id, { reviewNote: note });
    setLoading(false);
    if (r.success) { setTs(r.data.timesheet); onUpdated(r.data.timesheet); setNote(""); }
    else setErr(r.message);
  };

  return (
    <Overlay onClose={onClose}>
      <ModalCard title="Timesheet" onClose={onClose} width={480}>
        <div style={{ padding: "20px 24px", display: "flex", flexDirection: "column", gap: "14px", flex: 1, overflowY: "auto" }}>
          {err && <div style={{ padding: "10px 14px", backgroundColor: "#FEF2F2", color: "#DC2626", borderRadius: "8px", fontSize: "13px" }}>{err}</div>}

          <div style={{ display: "flex", alignItems: "center", gap: "12px", padding: "12px 14px", backgroundColor: "#F9FAFB", borderRadius: "10px" }}>
            <Avatar name={name} size={36} />
            <div>
              <div style={{ fontSize: "14px", fontWeight: "700", color: "#182230" }}>{name}</div>
              <div style={{ fontSize: "12px", color: "#98A2B3" }}>{ts.volunteer?.userCode}</div>
            </div>
            <StatusBadge status={ts.status} meta={TS_STATUS_META} />
          </div>

          <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "10px" }}>
            {[
              { label: t("tasks.date"),        value: ts.date },
              { label: t("tasks.hoursWorked"), value: `${ts.hoursWorked}h` },
              { label: t("tasks.breakMins"),   value: `${ts.breakMinutes || 0} min` },
              { label: t("tasks.shiftRef"),    value: ts.shift ? `${new Date(ts.shift.scheduledStart).toLocaleDateString()}` : "—" },
            ].map(row => (
              <div key={row.label} style={{ padding: "10px 12px", backgroundColor: "#FAFAFA", borderRadius: "8px", border: "1px solid #EAECF0" }}>
                <div style={{ fontSize: "10px", color: "#98A2B3", fontWeight: "700", textTransform: "uppercase", marginBottom: "3px" }}>{row.label}</div>
                <div style={{ fontSize: "16px", fontWeight: "800", color: "#021A32" }}>{row.value}</div>
              </div>
            ))}
          </div>

          {ts.notes && (
            <div style={{ padding: "12px 14px", backgroundColor: "#F9FAFB", borderRadius: "8px", fontSize: "13px", color: "#344054" }}>
              <div style={{ fontSize: "10px", color: "#98A2B3", fontWeight: "700", textTransform: "uppercase", marginBottom: "4px" }}>{t("tasks.notes")}</div>
              {ts.notes}
            </div>
          )}

          {ts.reviewNote && (
            <div style={{ padding: "12px 14px", backgroundColor: "#FFF7ED", borderRadius: "8px", fontSize: "13px", color: "#B45309", border: "1px solid #FDE68A" }}>
              <div style={{ fontSize: "10px", fontWeight: "700", textTransform: "uppercase", marginBottom: "4px" }}>Review Note</div>
              {ts.reviewNote}
            </div>
          )}

          {ts.status === "submitted" && (
            <div style={{ borderTop: "1px solid #F2F4F7", paddingTop: "14px", display: "flex", flexDirection: "column", gap: "10px" }}>
              <Field label={t("tasks.reviewNote")}>
                <textarea value={note} onChange={e => setNote(e.target.value)} rows={2}
                  style={{ ...inputStyle, resize: "vertical" }} placeholder="Optional note for correction request…" />
              </Field>
              <div style={{ display: "flex", gap: "8px" }}>
                <button onClick={doApprove} disabled={loading} style={{ ...btnPrimary, flex: 1 }}>
                  <Check style={{ width: "14px", height: "14px" }} /> {t("tasks.approve")}
                </button>
                <button onClick={doCorrection} disabled={loading} style={{ ...btnSecondary, flex: 1, color: "#d97706", borderColor: "#FDE68A" }}>
                  {t("tasks.requestCorrection")}
                </button>
              </div>
            </div>
          )}
        </div>
      </ModalCard>
    </Overlay>
  );
}

// ── Shared UI primitives ──────────────────────────────────────────────────────
function Overlay({ children, onClose }) {
  return (
    <div onClick={e => e.target === e.currentTarget && onClose()}
      style={{ position: "fixed", inset: 0, backgroundColor: "rgba(0,0,0,0.45)", zIndex: 200, display: "flex", alignItems: "center", justifyContent: "center", padding: "20px" }}>
      {children}
    </div>
  );
}

function ModalCard({ title, onClose, width = 560, children }) {
  return (
    <div style={{ backgroundColor: "#fff", borderRadius: "16px", width: "100%", maxWidth: width, minHeight: "60vh", maxHeight: "88vh", display: "flex", flexDirection: "column", overflow: "hidden", boxShadow: "0 20px 60px rgba(0,0,0,0.18)" }}>
      <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", padding: "18px 24px", borderBottom: "1px solid #F2F4F7", flexShrink: 0 }}>
        <span style={{ fontSize: "16px", fontWeight: "800", color: "#021A32" }}>{title}</span>
        <button onClick={onClose} style={{ background: "none", border: "none", cursor: "pointer", color: "#98A2B3", padding: "4px" }}>
          <X style={{ width: "18px", height: "18px" }} />
        </button>
      </div>
      {children}
    </div>
  );
}

function ModalFooter({ children }) {
  return (
    <div style={{ padding: "14px 24px", borderTop: "1px solid #F2F4F7", display: "flex", justifyContent: "flex-end", gap: "8px", flexShrink: 0 }}>
      {children}
    </div>
  );
}

function Field({ label, required, children }) {
  return (
    <div>
      <label style={{ display: "block", fontSize: "12px", fontWeight: "600", color: "#344054", marginBottom: "6px" }}>
        {label}{required && <span style={{ color: "#DC2626", marginLeft: "3px" }}>*</span>}
      </label>
      {children}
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

const PAGE_SIZE = 20;

function Pagination({ page, total, pageSize, onPrev, onNext }) {
  const totalPages = Math.max(1, Math.ceil(total / pageSize));
  const from = total === 0 ? 0 : (page - 1) * pageSize + 1;
  const to   = Math.min(page * pageSize, total);
  return (
    <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", padding: "12px 16px", borderTop: "1px solid #F2F4F7" }}>
      <span style={{ fontSize: "12px", color: "#667085" }}>
        {total === 0 ? "No results" : `${from}–${to} of ${total}`}
      </span>
      <div style={{ display: "flex", gap: "6px" }}>
        <button onClick={onPrev} disabled={page <= 1} style={{ ...btnSecondary, padding: "5px 10px", opacity: page <= 1 ? 0.4 : 1 }}>
          <ChevronLeft style={{ width: "14px", height: "14px" }} />
        </button>
        <span style={{ fontSize: "13px", color: "#344054", padding: "5px 10px", fontWeight: "600" }}>
          {page} / {totalPages}
        </span>
        <button onClick={onNext} disabled={page >= totalPages} style={{ ...btnSecondary, padding: "5px 10px", opacity: page >= totalPages ? 0.4 : 1 }}>
          <ChevronRight style={{ width: "14px", height: "14px" }} />
        </button>
      </div>
    </div>
  );
}

// ── Main Page ─────────────────────────────────────────────────────────────────
export default function TasksPage() {
  const { isMobile } = useLayout();
  const { t } = useLanguage();

  const [tab,            setTab]            = useState("tasks");
  const [tasks,          setTasks]          = useState([]);
  const [taskTotal,      setTaskTotal]      = useState(0);
  const [taskPage,       setTaskPage]       = useState(1);
  const [timesheets,     setTimesheets]     = useState([]);
  const [tsTotal,        setTsTotal]        = useState(0);
  const [tsPage,         setTsPage]         = useState(1);
  const [users,          setUsers]          = useState([]);
  const [booths,         setBooths]         = useState([]);
  const [localities,     setLocalities]     = useState([]);
  const [loading,        setLoading]        = useState(true);
  const [showCreate,     setShowCreate]     = useState(false);
  const [detailTask,     setDetailTask]     = useState(null);
  const [detailTs,       setDetailTs]       = useState(null);

  // Task filters
  const [fStatus,        setFStatus]        = useState("");
  const [fPriority,      setFPriority]      = useState("");
  const [fAssignee,      setFAssignee]      = useState("");
  const [fOverdue,       setFOverdue]       = useState(false);
  const [search,         setSearch]         = useState("");

  // Timesheet filters
  const [tsStatus,       setTsStatus]       = useState("");
  const [tsUser,         setTsUser]         = useState("");
  const [tsDate,         setTsDate]         = useState("");

  const loadTasks = useCallback(async (page = 1) => {
    setLoading(true);
    const [tRes, uRes, bRes] = await Promise.all([
      tasksApi.list({ status: fStatus || undefined, priority: fPriority || undefined, assignedTo: fAssignee || undefined, overdue: fOverdue ? "true" : undefined, limit: PAGE_SIZE, offset: (page - 1) * PAGE_SIZE }),
      usersApi.list({ limit: 500 }),
      boothsApi.list({ limit: 1000 }),
    ]);
    if (tRes.success)  { setTasks(tRes.data.tasks ?? []); setTaskTotal(tRes.data.total ?? 0); }
    if (uRes.success)  setUsers(uRes.data.users ?? []);
    if (bRes.success)  setBooths(bRes.data.booths ?? []);
    setLoading(false);
  }, [fStatus, fPriority, fAssignee, fOverdue]);

  const loadTimesheets = useCallback(async (page = 1) => {
    const tsRes = await timesheetsApi.list({ status: tsStatus || undefined, userId: tsUser || undefined, date: tsDate || undefined, limit: PAGE_SIZE, offset: (page - 1) * PAGE_SIZE });
    if (tsRes.success) { setTimesheets(tsRes.data.timesheets ?? []); setTsTotal(tsRes.data.total ?? 0); }
  }, [tsStatus, tsUser, tsDate]);

  const loadAll = useCallback(() => {
    setTaskPage(1); setTsPage(1);
    loadTasks(1);
    loadTimesheets(1);
  }, [loadTasks, loadTimesheets]);

  useEffect(() => { loadTasks(taskPage); }, [taskPage]);   // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => { loadTimesheets(tsPage); }, [tsPage]);  // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => { setTaskPage(1); loadTasks(1); }, [fStatus, fPriority, fAssignee, fOverdue]); // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => { setTsPage(1);   loadTimesheets(1); }, [tsStatus, tsUser, tsDate]);            // eslint-disable-line react-hooks/exhaustive-deps

  useEffect(() => {
    loadTasks(1); loadTimesheets(1);
    boothsApi.listLocalities().then(r => { if (r.success) setLocalities(r.data.localities ?? []); });
  }, []); // eslint-disable-line react-hooks/exhaustive-deps

  // Stats (from first-page data — rough)
  const today   = new Date().toISOString().split("T")[0];
  const weekAgo = new Date(Date.now() - 7 * 86400000).toISOString().split("T")[0];
  const stats = {
    total:    taskTotal,
    dueToday: tasks.filter(t => t.dueDate === today).length,
    overdue:  tasks.filter(t => t.status === "overdue").length,
    doneWeek: tasks.filter(t => t.status === "completed" && t.updatedAt >= weekAgo).length,
  };

  const filteredTasks = tasks.filter(t =>
    !search || `${t.title} ${t.assignee?.firstName} ${t.assignee?.lastName}`.toLowerCase().includes(search.toLowerCase())
  );

  const filteredTs = timesheets;

  const volunteers = users.filter(u => u.role === "volunteer");

  return (
    <div style={{ padding: isMobile ? "14px 12px" : "24px 28px", fontFamily: "Inter, ui-sans-serif, system-ui, sans-serif", backgroundColor: "#F4F6F8", minHeight: "100vh" }}>

      {/* Header */}
      <div style={{
        display: "flex",
        flexDirection: isMobile ? "column" : "row",
        alignItems: isMobile ? "stretch" : "flex-start",
        justifyContent: "space-between",
        gap: isMobile ? "12px" : "16px",
        marginBottom: isMobile ? "16px" : "20px"
      }}>
        <div>
          <h1 style={{ margin: 0, fontSize: isMobile ? "18px" : "22px", fontWeight: "800", color: "#021A32", letterSpacing: "-0.02em" }}>
            {t("tasks.title")}
          </h1>
          <p style={{ margin: "4px 0 0", fontSize: isMobile ? "12px" : "13px", color: "#667085" }}>
            Manage field tasks and volunteer timesheets
          </p>
        </div>
        <div style={{ display: "flex", gap: "8px", width: isMobile ? "100%" : "auto" }}>
          <button onClick={loadAll} style={{ ...btnSecondary, flex: isMobile ? "0 0 auto" : "none" }}>
            <RefreshCw style={{ width: "13px", height: "13px" }} />
          </button>
          {tab === "tasks" && (
            <button onClick={() => setShowCreate(true)} style={{ ...btnPrimary, flex: isMobile ? "1 1 auto" : "none", justifyContent: "center" }}>
              <Plus style={{ width: "14px", height: "14px" }} /> {t("tasks.newTask")}
            </button>
          )}
        </div>
      </div>

      {/* Tabs */}
      <div style={{ display: "flex", gap: "0", borderBottom: "1px solid #E4E7EC", marginBottom: "20px", overflowX: "auto", scrollbarWidth: "none" }}>
        {["tasks", "timesheets"].map(tb => (
          <button key={tb} onClick={() => setTab(tb)} style={{
            padding: isMobile ? "8px 16px" : "10px 20px", border: "none", background: "none", cursor: "pointer",
            fontSize: isMobile ? "13px" : "14px", fontWeight: tab === tb ? "700" : "500",
            color: tab === tb ? "#021A32" : "#667085",
            borderBottom: tab === tb ? "2px solid #021A32" : "2px solid transparent",
            marginBottom: "-1px",
            whiteSpace: "nowrap",
          }}>
            {tb === "tasks" ? t("tasks.tabTasks") : t("tasks.tabTimesheets")}
          </button>
        ))}
      </div>

      {tab === "tasks" && (
        <>
          {/* Stats row */}
          <div style={{ display: "grid", gridTemplateColumns: isMobile ? "repeat(2, 1fr)" : "repeat(4, 1fr)", gap: isMobile ? "8px" : "12px", marginBottom: isMobile ? "16px" : "20px" }}>
            <StatCard icon={<ClipboardList />} label={t("tasks.total")}         value={stats.total}     color="#0957D0" bg="#EFF8FF" />
            <StatCard icon={<Calendar />}      label={t("tasks.dueToday")}      value={stats.dueToday}  color="#d97706" bg="#FFF7ED" />
            <StatCard icon={<AlertCircle />}   label={t("tasks.overdueCount")}  value={stats.overdue}   color="#DC2626" bg="#FEF2F2" />
            <StatCard icon={<CheckSquare />}   label={t("tasks.completedWeek")} value={stats.doneWeek}  color="#059669" bg="#ECFDF3" />
          </div>

          {/* Filter bar */}
          <div style={{ display: "flex", alignItems: "center", gap: "8px", marginBottom: "14px", flexWrap: "wrap" }}>
            <div style={{ position: "relative", flex: isMobile ? "1 1 100%" : "1 1 200px" }}>
              <Search style={{ position: "absolute", left: "10px", top: "50%", transform: "translateY(-50%)", width: "14px", height: "14px", color: "#98A2B3" }} />
              <input value={search} onChange={e => setSearch(e.target.value)}
                style={{ ...inputStyle, paddingLeft: "32px" }} placeholder="Search tasks or assignee…" />
            </div>
            <SearchableSelect
              options={Object.entries(STATUS_META).map(([k, v]) => ({ value: k, label: v.label }))}
              value={fStatus}
              onChange={setFStatus}
              placeholder={t("tasks.allStatuses")}
              searchPlaceholder="Search status…"
              minWidth={140}
            />
            <SearchableSelect
              options={Object.entries(PRIORITY_META).map(([k, v]) => ({ value: k, label: v.label }))}
              value={fPriority}
              onChange={setFPriority}
              placeholder={t("tasks.allPriorities")}
              searchPlaceholder="Search priority…"
              minWidth={140}
            />
            <SearchableSelect
              options={volunteers.map(u => ({ value: u.id, label: `${u.firstName} ${u.lastName}` }))}
              value={fAssignee}
              onChange={setFAssignee}
              placeholder={t("tasks.allUsers")}
              searchPlaceholder="Search assignee…"
              minWidth={160}
            />
            <label style={{ display: "flex", alignItems: "center", gap: "6px", fontSize: "13px", color: "#344054", cursor: "pointer", whiteSpace: "nowrap" }}>
              <input type="checkbox" checked={fOverdue} onChange={e => setFOverdue(e.target.checked)} />
              {t("tasks.filterOverdue")}
            </label>
          </div>

          {/* Tasks table */}
          <div style={{ backgroundColor: "#fff", borderRadius: "14px", border: "1px solid #E4E7EC", overflow: "hidden" }}>
            <div style={{ overflowX: "auto", width: "100%", WebkitOverflowScrolling: "touch" }}>
              <table style={{ width: "100%", minWidth: isMobile ? "680px" : "100%", borderCollapse: "collapse" }}>
                <thead>
                  <tr style={{ backgroundColor: "#F9FAFB", borderBottom: "1px solid #F2F4F7" }}>
                    {[t("tasks.taskTitle"), t("tasks.assignTo"), t("tasks.booth"), t("tasks.priority"), t("tasks.dueDate"), t("tasks.filterStatus"), ""].map(h => (
                      <th key={h} style={{ padding: "10px 16px", textAlign: "left", fontSize: "11px", fontWeight: "700", color: "#98A2B3", textTransform: "uppercase", letterSpacing: "0.05em", whiteSpace: "nowrap" }}>{h}</th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  {loading ? (
                    <tr><td colSpan={7} style={{ padding: "40px", textAlign: "center", color: "#98A2B3", fontSize: "13px" }}>Loading…</td></tr>
                  ) : filteredTasks.length === 0 ? (
                    <tr><td colSpan={7} style={{ padding: "40px", textAlign: "center", color: "#98A2B3", fontSize: "13px" }}>{t("tasks.noTasks")}</td></tr>
                  ) : filteredTasks.map((task, i) => {
                    const name = `${task.assignee?.firstName || ""} ${task.assignee?.lastName || ""}`.trim();
                    const isOverdue = task.status === "overdue";
                    return (
                      <tr key={task.id} style={{ borderBottom: i < filteredTasks.length - 1 ? "1px solid #F9FAFB" : "none" }}
                        onMouseEnter={e => e.currentTarget.style.backgroundColor = "#FAFAFA"}
                        onMouseLeave={e => e.currentTarget.style.backgroundColor = ""}>
                        <td style={{ padding: "12px 16px", maxWidth: "260px" }}>
                          <div style={{ fontSize: "13px", fontWeight: "600", color: "#182230", overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>{task.title}</div>
                          {(task.checklistItems || []).length > 0 && (
                            <div style={{ fontSize: "11px", color: "#98A2B3", marginTop: "2px" }}>
                              {(task.checklistItems || []).filter(i => i.done).length}/{(task.checklistItems || []).length} items
                            </div>
                          )}
                        </td>
                        <td style={{ padding: "12px 16px" }}>
                          <div style={{ display: "flex", alignItems: "center", gap: "8px" }}>
                            <Avatar name={name} size={26} />
                            <span style={{ fontSize: "12px", color: "#344054", fontWeight: "500", whiteSpace: "nowrap" }}>{name}</span>
                          </div>
                        </td>
                        <td style={{ padding: "12px 16px", fontSize: "12px", color: "#667085", whiteSpace: "nowrap" }}>
                          {task.booth ? `#${task.booth.boothNumber} ${task.booth.name}` : "—"}
                        </td>
                        <td style={{ padding: "12px 16px" }}><PriorityBadge priority={task.priority} /></td>
                        <td style={{ padding: "12px 16px", fontSize: "12px", color: isOverdue ? "#DC2626" : "#667085", whiteSpace: "nowrap", fontWeight: isOverdue ? "700" : "400" }}>
                          {task.dueDate || "—"}
                        </td>
                        <td style={{ padding: "12px 16px" }}><StatusBadge status={task.status} /></td>
                        <td style={{ padding: "12px 16px" }}>
                          <button onClick={() => setDetailTask(task)} style={{ ...btnSecondary, padding: "5px 10px", fontSize: "12px" }}>
                            View <ChevronRight style={{ width: "12px", height: "12px" }} />
                          </button>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
            <Pagination page={taskPage} total={taskTotal} pageSize={PAGE_SIZE}
              onPrev={() => setTaskPage(p => Math.max(1, p - 1))}
              onNext={() => setTaskPage(p => p + 1)} />
          </div>
        </>
      )}

      {tab === "timesheets" && (
        <>
          {/* Timesheet filter bar */}
          <div style={{ display: "flex", alignItems: "center", gap: "8px", marginBottom: "14px", flexWrap: "wrap" }}>
            <SearchableSelect
              options={Object.entries(TS_STATUS_META).map(([k, v]) => ({ value: k, label: v.label }))}
              value={tsStatus}
              onChange={setTsStatus}
              placeholder={t("tasks.allStatuses")}
              searchPlaceholder="Search status…"
              minWidth={150}
            />
            <SearchableSelect
              options={volunteers.map(u => ({ value: u.id, label: `${u.firstName} ${u.lastName}` }))}
              value={tsUser}
              onChange={setTsUser}
              placeholder={t("tasks.allUsers")}
              searchPlaceholder="Search user…"
              minWidth={160}
            />
            <input type="date" value={tsDate} onChange={e => setTsDate(e.target.value)} style={{ ...inputStyle, width: "auto" }} />
          </div>

          {/* Timesheets table */}
          <div style={{ backgroundColor: "#fff", borderRadius: "14px", border: "1px solid #E4E7EC", overflow: "hidden" }}>
            <div style={{ overflowX: "auto", width: "100%", WebkitOverflowScrolling: "touch" }}>
              <table style={{ width: "100%", minWidth: isMobile ? "680px" : "100%", borderCollapse: "collapse" }}>
                <thead>
                  <tr style={{ backgroundColor: "#F9FAFB", borderBottom: "1px solid #F2F4F7" }}>
                    {[t("shifts.volunteer"), t("tasks.date"), t("tasks.hoursWorked"), t("tasks.breakMins"), t("tasks.shiftRef"), t("tasks.filterStatus"), ""].map(h => (
                      <th key={h} style={{ padding: "10px 16px", textAlign: "left", fontSize: "11px", fontWeight: "700", color: "#98A2B3", textTransform: "uppercase", letterSpacing: "0.05em", whiteSpace: "nowrap" }}>{h}</th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  {loading ? (
                    <tr><td colSpan={7} style={{ padding: "40px", textAlign: "center", color: "#98A2B3", fontSize: "13px" }}>Loading…</td></tr>
                  ) : filteredTs.length === 0 ? (
                    <tr><td colSpan={7} style={{ padding: "40px", textAlign: "center", color: "#98A2B3", fontSize: "13px" }}>{t("tasks.noTimesheets")}</td></tr>
                  ) : filteredTs.map((ts, i) => {
                    const name = `${ts.volunteer?.firstName || ""} ${ts.volunteer?.lastName || ""}`.trim();
                    return (
                      <tr key={ts.id} style={{ borderBottom: i < filteredTs.length - 1 ? "1px solid #F9FAFB" : "none" }}
                        onMouseEnter={e => e.currentTarget.style.backgroundColor = "#FAFAFA"}
                        onMouseLeave={e => e.currentTarget.style.backgroundColor = ""}>
                        <td style={{ padding: "12px 16px" }}>
                          <div style={{ display: "flex", alignItems: "center", gap: "8px" }}>
                            <Avatar name={name} size={26} />
                            <div>
                              <div style={{ fontSize: "13px", fontWeight: "600", color: "#182230" }}>{name}</div>
                              <div style={{ fontSize: "11px", color: "#98A2B3" }}>{ts.volunteer?.userCode}</div>
                            </div>
                          </div>
                        </td>
                        <td style={{ padding: "12px 16px", fontSize: "13px", color: "#344054", whiteSpace: "nowrap" }}>{ts.date}</td>
                        <td style={{ padding: "12px 16px", fontSize: "13px", fontWeight: "700", color: "#021A32", whiteSpace: "nowrap" }}>{ts.hoursWorked}h</td>
                        <td style={{ padding: "12px 16px", fontSize: "13px", color: "#667085", whiteSpace: "nowrap" }}>{ts.breakMinutes || 0} min</td>
                        <td style={{ padding: "12px 16px", fontSize: "12px", color: "#667085", whiteSpace: "nowrap" }}>
                          {ts.shift ? new Date(ts.shift.scheduledStart).toLocaleDateString() : "—"}
                        </td>
                        <td style={{ padding: "12px 16px" }}><StatusBadge status={ts.status} meta={TS_STATUS_META} /></td>
                        <td style={{ padding: "12px 16px" }}>
                          <button onClick={() => setDetailTs(ts)} style={{ ...btnSecondary, padding: "5px 10px", fontSize: "12px" }}>
                            View <ChevronRight style={{ width: "12px", height: "12px" }} />
                          </button>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
            <Pagination page={tsPage} total={tsTotal} pageSize={PAGE_SIZE}
              onPrev={() => setTsPage(p => Math.max(1, p - 1))}
              onNext={() => setTsPage(p => p + 1)} />
          </div>
        </>
      )}

      {/* Modals */}
      {showCreate && (
        <CreateTaskModal
          onClose={() => setShowCreate(false)}
          onSaved={task => setTasks(prev => [task, ...prev])}
          users={users} booths={booths} localities={localities} t={t}
        />
      )}
      {detailTask && (
        <SharedTaskDetailModal
          task={detailTask}
          onClose={() => setDetailTask(null)}
          onUpdated={updated => {
            setTasks(prev => prev.map(t => t.id === updated.id ? { ...t, ...updated } : t));
            setDetailTask(prev => ({ ...prev, ...updated }));
          }}
          users={users}
        />
      )}
      {detailTs && (
        <TimesheetDetailModal
          ts={detailTs}
          onClose={() => setDetailTs(null)}
          onUpdated={updated => {
            setTimesheets(prev => prev.map(ts => ts.id === updated.id ? { ...ts, ...updated } : ts));
            setDetailTs(prev => ({ ...prev, ...updated }));
          }}
          t={t}
        />
      )}
    </div>
  );
}
