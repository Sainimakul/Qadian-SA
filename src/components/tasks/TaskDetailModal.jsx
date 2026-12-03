"use client";

import React, { useState, useEffect } from "react";
import { tasksApi } from "@/lib/api";
import {
  X, Check, Calendar, AlertCircle, RefreshCw, ArrowUpRight,
} from "lucide-react";

// ── Shared primitives ─────────────────────────────────────────────────────────
const PRIORITY_META = {
  low:    { label: "Low",    color: "#059669", bg: "#ECFDF3" },
  medium: { label: "Medium", color: "#0957D0", bg: "#EFF8FF" },
  high:   { label: "High",   color: "#d97706", bg: "#FFF7ED" },
  urgent: { label: "Urgent", color: "#DC2626", bg: "#FEF2F2" },
};

const STATUS_META = {
  pending:      { label: "Pending",     color: "#667085", bg: "#F9FAFB" },
  "in-progress":{ label: "In Progress", color: "#0957D0", bg: "#EFF8FF" },
  paused:       { label: "Paused",      color: "#d97706", bg: "#FFF7ED" },
  completed:    { label: "Completed",   color: "#059669", bg: "#ECFDF3" },
  overdue:      { label: "Overdue",     color: "#DC2626", bg: "#FEF2F2" },
};

function PriorityBadge({ priority }) {
  const m = PRIORITY_META[priority] || PRIORITY_META.medium;
  return (
    <span style={{ fontSize: "11px", fontWeight: "700", color: m.color, backgroundColor: m.bg, padding: "2px 8px", borderRadius: "999px" }}>
      {m.label}
    </span>
  );
}

function StatusBadge({ status }) {
  const m = STATUS_META[status] || { label: status, color: "#667085", bg: "#F9FAFB" };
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

function MapPinModal({ latitude, longitude, label, onClose }) {
  const html = `<!DOCTYPE html><html><head><meta name="viewport" content="width=device-width,initial-scale=1,maximum-scale=1"><link rel="stylesheet" href="https://unpkg.com/leaflet@1.9.4/dist/leaflet.css"/><style>*{margin:0;padding:0;box-sizing:border-box}html,body,#map{width:100%;height:100%}</style></head><body><div id="map"></div><script src="https://unpkg.com/leaflet@1.9.4/dist/leaflet.js"></script><script>(function(){var lat=${latitude},lng=${longitude};var map=L.map('map',{zoomControl:true});L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png',{attribution:'© OSM',maxZoom:19}).addTo(map);var icon=L.divIcon({className:'',html:'<div style="width:32px;height:32px;border-radius:50% 50% 50% 0;background:#DC2626;border:3px solid #fff;box-shadow:0 2px 6px rgba(0,0,0,.4);transform:rotate(-45deg)"></div>',iconSize:[32,32],iconAnchor:[16,32]});L.marker([lat,lng],{icon:icon}).addTo(map).bindPopup(${JSON.stringify(label || "")}).openPopup();map.setView([lat,lng],16);})();</script></body></html>`;
  return (
    <div onClick={e => e.target === e.currentTarget && onClose()}
      style={{ position: "fixed", inset: 0, backgroundColor: "rgba(0,0,0,0.6)", zIndex: 1300, display: "flex", alignItems: "center", justifyContent: "center", padding: "20px" }}>
      <div style={{ backgroundColor: "#fff", borderRadius: "16px", width: "100%", maxWidth: "680px", height: "520px", display: "flex", flexDirection: "column", overflow: "hidden", boxShadow: "0 20px 60px rgba(0,0,0,0.18)" }}>
        <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", padding: "14px 20px", borderBottom: "1px solid #F2F4F7", flexShrink: 0 }}>
          <span style={{ fontSize: "13px", fontWeight: "700", color: "#021A32" }}>
            📍 {latitude.toFixed(5)}, {longitude.toFixed(5)}{label ? ` — ${label}` : ""}
          </span>
          <button onClick={onClose} style={{ background: "none", border: "none", cursor: "pointer", color: "#98A2B3", padding: "4px" }}>
            <X style={{ width: "16px", height: "16px" }} />
          </button>
        </div>
        <iframe srcDoc={html} style={{ flex: 1, border: "none" }} title="Location map" sandbox="allow-scripts" />
      </div>
    </div>
  );
}

const inputStyle = {
  width: "100%", padding: "8px 12px", border: "1px solid #D0D5DD", borderRadius: "8px",
  fontSize: "13px", color: "#182230", backgroundColor: "#fff", outline: "none", boxSizing: "border-box",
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

// ── Task Detail Modal ─────────────────────────────────────────────────────────
// users: array of volunteer users for reassign tab (optional — tab hidden if empty)
// t: translation function (optional — falls back to plain labels)
export default function TaskDetailModal({ task: initialTask, onClose, onUpdated = () => {}, users = [] }) {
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

  useEffect(() => { setTimelineLoading(true); reload(); }, [taskId]); // eslint-disable-line

  const switchTab = (newTab) => {
    setTab(newTab);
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

  const items       = task.checklistItems || [];
  const doneCnt     = items.filter(i => i.done).length;
  const volunteers  = users.filter(u => u.role === "volunteer");
  const assigneeName = `${task.assignee?.firstName || ""} ${task.assignee?.lastName || ""}`.trim();

  const ACTION_LABEL = {
    created: "created", started: "started", paused: "paused", completed: "completed",
    reassigned: "reassigned", escalated: "escalated",
    "checklist-updated": "updated checklist", "evidence-uploaded": "uploaded evidence",
  };

  const tabs = ["detail", "timeline", ...(users.length > 0 ? ["reassign"] : [])];

  return (
    <>
      <div onClick={e => e.target === e.currentTarget && onClose()}
        style={{ position: "fixed", inset: 0, backgroundColor: "rgba(0,0,0,0.45)", zIndex: 1200, display: "flex", alignItems: "center", justifyContent: "center", padding: "20px" }}>
        <div style={{ backgroundColor: "#fff", borderRadius: "16px", width: "100%", maxWidth: 620, minHeight: "60vh", maxHeight: "88vh", display: "flex", flexDirection: "column", overflow: "hidden", boxShadow: "0 20px 60px rgba(0,0,0,0.18)" }}>
          {/* Header */}
          <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", padding: "18px 24px", borderBottom: "1px solid #F2F4F7", flexShrink: 0 }}>
            <span style={{ fontSize: "16px", fontWeight: "800", color: "#021A32" }}>{task.title}</span>
            <button onClick={onClose} style={{ background: "none", border: "none", cursor: "pointer", color: "#98A2B3", padding: "4px" }}>
              <X style={{ width: "18px", height: "18px" }} />
            </button>
          </div>

          {/* Tab bar */}
          <div style={{ padding: "0 24px", display: "flex", gap: "8px", borderBottom: "1px solid #F2F4F7" }}>
            {tabs.map(tb => (
              <button key={tb} onClick={() => switchTab(tb)} style={{
                padding: "8px 14px", border: "none", background: "none", cursor: "pointer",
                fontSize: "13px", fontWeight: tab === tb ? "700" : "500",
                color: tab === tb ? "#021A32" : "#667085",
                borderBottom: tab === tb ? "2px solid #021A32" : "2px solid transparent",
                marginBottom: "-1px", textTransform: "capitalize",
              }}>
                {tb}
              </button>
            ))}
          </div>

          <div style={{ flex: 1, overflowY: "auto", padding: "20px 24px" }}>
            {/* Detail tab */}
            {tab === "detail" && (
              <div style={{ display: "flex", flexDirection: "column", gap: "16px" }}>
                <div style={{ display: "flex", flexWrap: "wrap", gap: "10px", alignItems: "center" }}>
                  <PriorityBadge priority={task.priority} />
                  <StatusBadge status={task.status} />
                  {task.dueDate && (
                    <span style={{ display: "flex", alignItems: "center", gap: "4px", fontSize: "12px", color: "#667085" }}>
                      <Calendar style={{ width: "13px", height: "13px" }} /> {task.dueDate}
                    </span>
                  )}
                </div>

                <div style={{ display: "flex", alignItems: "center", gap: "10px", padding: "12px 14px", backgroundColor: "#F9FAFB", borderRadius: "10px" }}>
                  <Avatar name={assigneeName} size={36} />
                  <div>
                    <div style={{ fontSize: "12px", color: "#98A2B3", fontWeight: "600" }}>Assigned to</div>
                    <div style={{ fontSize: "14px", fontWeight: "700", color: "#182230" }}>{assigneeName || "Unassigned"}</div>
                  </div>
                  {task.booth && (
                    <div style={{ marginLeft: "auto", textAlign: "right" }}>
                      <div style={{ fontSize: "10px", color: "#98A2B3" }}>Booth</div>
                      <div style={{ fontSize: "13px", fontWeight: "600", color: "#344054" }}>#{task.booth.boothNumber} {task.booth.name}</div>
                    </div>
                  )}
                </div>

                {task.description && (
                  <div style={{ fontSize: "13px", color: "#344054", lineHeight: 1.6, padding: "0 2px" }}>{task.description}</div>
                )}

                {items.length > 0 && (
                  <div>
                    <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", marginBottom: "10px" }}>
                      <span style={{ fontSize: "13px", fontWeight: "700", color: "#182230" }}>Checklist</span>
                      <span style={{ fontSize: "12px", color: "#98A2B3" }}>{doneCnt}/{items.length}</span>
                    </div>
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
                    Evidence required for this task.
                    {task.evidenceUrl && <a href={task.evidenceUrl} target="_blank" rel="noreferrer" style={{ color: "#0957D0", marginLeft: "8px" }}>View evidence</a>}
                  </div>
                )}
              </div>
            )}

            {/* Timeline tab */}
            {tab === "timeline" && (() => {
              const updates = task.updates || [];
              return (
                <div style={{ display: "flex", flexDirection: "column", gap: "0" }}>
                  {timelineLoading && (
                    <div style={{ textAlign: "center", padding: "40px", color: "#98A2B3", fontSize: "13px" }}>
                      <RefreshCw style={{ width: "16px", height: "16px", display: "inline", marginRight: "8px" }} />
                      Loading…
                    </div>
                  )}
                  {!timelineLoading && updates.length === 0 && (
                    <div style={{ textAlign: "center", padding: "40px", color: "#98A2B3", fontSize: "13px" }}>No activity yet</div>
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
                          {u.note && <div style={{ fontSize: "12px", color: "#667085", marginTop: "3px" }}>{u.note}</div>}
                          {loc && (
                            <button onClick={() => setMapPin({ latitude: loc.latitude, longitude: loc.longitude, label: `${u.actor?.firstName || ""} ${u.actor?.lastName || ""}`.trim() })}
                              style={{ display: "inline-flex", alignItems: "center", gap: "4px", marginTop: "4px", fontSize: "11px", color: "#0957D0", background: "none", border: "none", cursor: "pointer", padding: 0, fontWeight: "600" }}>
                              📍 {loc.latitude.toFixed(5)}, {loc.longitude.toFixed(5)}
                              <span style={{ fontWeight: "400" }}>· View on map</span>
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

            {/* Reassign tab (only if users provided) */}
            {tab === "reassign" && (
              <div style={{ display: "flex", flexDirection: "column", gap: "14px" }}>
                <div>
                  <label style={{ display: "block", fontSize: "12px", fontWeight: "600", color: "#344054", marginBottom: "6px" }}>Assign to</label>
                  <select value={reassignId} onChange={e => setReassignId(e.target.value)} style={inputStyle}>
                    <option value="">— Select volunteer —</option>
                    {volunteers.filter(u => u.id !== task.assignedToUserId).map(u => (
                      <option key={u.id} value={u.id}>{u.firstName} {u.lastName} ({u.userCode})</option>
                    ))}
                  </select>
                </div>
                <div>
                  <label style={{ display: "block", fontSize: "12px", fontWeight: "600", color: "#344054", marginBottom: "6px" }}>Reason</label>
                  <textarea value={note} onChange={e => setNote(e.target.value)} rows={3} style={{ ...inputStyle, resize: "vertical" }} placeholder="Reason for reassignment…" />
                </div>
                <button onClick={doReassign} disabled={!reassignId || loading} style={btnPrimary}>
                  {loading ? "Saving…" : "Reassign"}
                </button>
                <div style={{ borderTop: "1px solid #F2F4F7", paddingTop: "16px" }}>
                  <div style={{ fontSize: "13px", fontWeight: "600", color: "#182230", marginBottom: "10px" }}>Escalate</div>
                  <textarea value={note} onChange={e => setNote(e.target.value)} rows={2} style={{ ...inputStyle, resize: "vertical", marginBottom: "10px" }} placeholder="Escalation reason…" />
                  <button onClick={doEscalate} disabled={loading} style={{ ...btnSecondary, color: "#d97706", borderColor: "#FDE68A" }}>
                    <ArrowUpRight style={{ width: "14px", height: "14px" }} /> Escalate
                  </button>
                </div>
              </div>
            )}
          </div>
        </div>
      </div>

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
