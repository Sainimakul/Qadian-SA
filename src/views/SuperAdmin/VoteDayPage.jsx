"use client";

import React, { useState, useEffect, useCallback, useRef } from "react";
import { voteDayApi } from "@/lib/api";
import { useLanguage } from "@/context/LanguageContext";
import { voterDisplayName, voterRelativeName } from "@/lib/voterName";
import { useLayout } from "@/context/LayoutContext";
import {
  Vote, Plus, RefreshCw, CheckCircle, AlertCircle, Calendar, Users,
  TrendingUp, Activity, Loader, Clock, MapPin, Shield, Eye, X,
  ChevronLeft, ChevronRight, Search, Filter, BarChart2, AlertTriangle,
  Bell, Radio,
} from "lucide-react";

// ── i18n helper (all keys under voteDay.*) ────────────────────────────────────
const OWN_PARTY = "AAP"; // The party we're managing for

const PARTY_COLORS = {
  BJP:       "#FF6B35", AAP: "#0284C7", SAD: "#F59E0B",
  Congress:  "#10B981", INLD: "#16A34A", BSP: "#1D4ED8",
  Other:     "#8B5CF6", NOTA: "#6B7280", DidNotVote: "#D1D5DB",
};

const INCIDENT_TYPE_LABELS = {
  evm_issue: "EVM Issue", voter_intimidation: "Voter Intimidation",
  long_queue: "Long Queue", power_outage: "Power Outage",
  name_missing: "Name Missing", low_turnout: "Low Turnout",
  no_manager: "No Booth Manager", data_mismatch: "Data Mismatch", other: "Other",
};

function fmt(d) { return d ? new Date(d).toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" }) : "—"; }
function pct(a, b) { return b > 0 ? ((a / b) * 100).toFixed(1) : "0.0"; }

// ── Turnout SVG Chart (with area fill) ───────────────────────────────────────
function TurnoutChart({ history, totalVoters, targetPct = 70 }) {
  const W = 340, H = 180, PX = 36, PY = 20, PB = 30;
  const pts = history || [];
  const hasData = pts.length > 0;

  const toX = (i) => PX + (i / Math.max(pts.length - 1, 1)) * (W - PX - 8);
  const toY = (v) => PY + (1 - v / 100) * (H - PY - PB);

  const linePts = pts.map((p, i) => `${toX(i)},${toY(p.turnoutPct)}`).join(" ");
  // area: line down to baseline then back
  const areaPts = hasData
    ? `${toX(0)},${toY(0)} ` + pts.map((p, i) => `${toX(i)},${toY(p.turnoutPct)}`).join(" ") + ` ${toX(pts.length - 1)},${toY(0)}`
    : "";

  const targetY = toY(targetPct);
  const lastPt  = pts[pts.length - 1];

  // Static x-axis ticks: 7AM to 5PM every 2 hrs (regardless of data)
  const ticks = [7, 9, 11, 13, 15, 17];

  return (
    <svg width="100%" viewBox={`0 0 ${W} ${H}`} style={{ overflow: "visible" }}>
      <defs>
        <linearGradient id="areaGrad" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="#3B82F6" stopOpacity="0.25" />
          <stop offset="100%" stopColor="#3B82F6" stopOpacity="0.02" />
        </linearGradient>
      </defs>

      {/* Horizontal grid + Y labels */}
      {[0, 25, 50, 75, 100].map(v => (
        <g key={v}>
          <line x1={PX} y1={toY(v)} x2={W - 8} y2={toY(v)} stroke="#F1F5F9" strokeWidth="1" />
          <text x={PX - 5} y={toY(v) + 4} fontSize="9" fill="#CBD5E1" textAnchor="end">{v}</text>
        </g>
      ))}

      {/* Target dashed line */}
      <line x1={PX} y1={targetY} x2={W - 8} y2={targetY} stroke="#94A3B8" strokeWidth="1.5" strokeDasharray="5 4" />
      <text x={W - 6} y={targetY - 3} fontSize="9" fill="#94A3B8" textAnchor="end">Target {targetPct}%</text>

      {/* Area fill */}
      {hasData && pts.length > 1 && (
        <polygon points={areaPts} fill="url(#areaGrad)" />
      )}

      {/* Line */}
      {hasData && pts.length > 1 && (
        <polyline points={linePts} fill="none" stroke="#3B82F6" strokeWidth="2.5" strokeLinejoin="round" strokeLinecap="round" />
      )}

      {/* Dots */}
      {hasData && pts.map((p, i) => (
        <circle key={i} cx={toX(i)} cy={toY(p.turnoutPct)} r="3.5" fill="#3B82F6" stroke="#fff" strokeWidth="1.5" />
      ))}

      {/* Latest value bubble */}
      {hasData && lastPt && (() => {
        const lx = toX(pts.length - 1);
        const ly = toY(lastPt.turnoutPct);
        const label = `${lastPt.turnoutPct}%`;
        return (
          <g>
            <rect x={lx - 20} y={ly - 22} width="40" height="17" rx="5" fill="#0F172A" />
            <text x={lx} y={ly - 10} textAnchor="middle" fontSize="10" fontWeight="800" fill="#fff">{label}</text>
          </g>
        );
      })()}

      {/* X axis ticks */}
      {ticks.map(h => {
        const totalSpan = (17 - 7);
        const xPos = PX + ((h - 7) / totalSpan) * (W - PX - 8);
        const label = h < 12 ? `${h} AM` : h === 12 ? "12 PM" : `${h - 12} PM`;
        return (
          <text key={h} x={xPos} y={H - 6} fontSize="9" fill="#94A3B8" textAnchor="middle">{label}</text>
        );
      })}

      {/* No data message */}
      {!hasData && (
        <text x={W / 2} y={H / 2} fontSize="12" fill="#CBD5E1" textAnchor="middle">Waiting for data…</text>
      )}
    </svg>
  );
}

// ── Donut chart ───────────────────────────────────────────────────────────────
function DonutChart({ reported, total }) {
  const r = 52, cx = 70, cy = 70, sw = 16;
  const circ = 2 * Math.PI * r;
  const frac = total > 0 ? reported / total : 0;
  const pending = total - reported;
  return (
    <svg width="140" height="140" viewBox="0 0 140 140">
      {/* Background track */}
      <circle cx={cx} cy={cy} r={r} fill="none" stroke="#F1F5F9" strokeWidth={sw} />
      {/* Reported (green) */}
      {frac > 0 && (
        <circle cx={cx} cy={cy} r={r} fill="none" stroke="#22C55E" strokeWidth={sw}
          strokeDasharray={`${frac * circ} ${circ}`} strokeLinecap="butt"
          transform={`rotate(-90 ${cx} ${cy})`} />
      )}
      {/* Pending (red accent) — only show a sliver if > 0 */}
      {pending > 0 && frac > 0 && (
        <circle cx={cx} cy={cy} r={r} fill="none" stroke="#FCA5A5" strokeWidth={sw}
          strokeDasharray={`${(1 - frac) * circ} ${circ}`} strokeLinecap="butt"
          transform={`rotate(${-90 + frac * 360} ${cx} ${cy})`} />
      )}
      {/* Centre text */}
      <text x={cx} y={cy - 6} textAnchor="middle" fontSize="20" fontWeight="900" fill="#0F172A">{total}</text>
      <text x={cx} y={cy + 12} textAnchor="middle" fontSize="9" fill="#64748B">Total Booths</text>
    </svg>
  );
}

// ── Status badge ──────────────────────────────────────────────────────────────
function IncidentBadge({ status }) {
  const isOpen = status === "open";
  return (
    <span style={{ display: "inline-flex", alignItems: "center", gap: "4px", fontSize: "11px", fontWeight: "600",
      color: isOpen ? "#EF4444" : "#10B981", backgroundColor: isOpen ? "#FEE2E2" : "#DCFCE7",
      padding: "2px 7px", borderRadius: "99px" }}>
      <span style={{ width: "5px", height: "5px", borderRadius: "50%", backgroundColor: "currentColor" }} />
      {isOpen ? "Open" : "Resolved"}
    </span>
  );
}

// ── Voter Call Modal ──────────────────────────────────────────────────────────
function VoterCallModal({ voteDayId, booth, onClose }) {
  const { langCode } = useLanguage();
  const [voters, setVoters] = useState([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState("");
  const [page, setPage] = useState(1);
  const [total, setTotal] = useState(0);
  const [marking, setMarking] = useState({});
  const [filter, setFilter] = useState("pending"); // pending | all

  const load = useCallback(async (pg = 1) => {
    setLoading(true);
    const res = await voteDayApi.getVoters(voteDayId, {
      boothId: booth.boothId, search: search || undefined, page: pg, limit: 50,
    });
    if (res.success) {
      setVoters(res.data.voters || []);
      setTotal(res.data.total || 0);
      setPage(pg);
    }
    setLoading(false);
  }, [voteDayId, booth.boothId, search]);

  useEffect(() => { load(1); }, [load]);

  const markVote = async (voter, party) => {
    setMarking(m => ({ ...m, [voter.id]: true }));
    await voteDayApi.markVotes(voteDayId, [{ voterRollRecordId: voter.id, actualParty: party }]);
    setMarking(m => ({ ...m, [voter.id]: false }));
    load(page);
  };

  const displayed = filter === "pending"
    ? voters.filter(v => !v.actualVote)
    : voters;

  const pendingCount = voters.filter(v => !v.actualVote).length;

  return (
    <div onClick={e => e.target === e.currentTarget && onClose()}
      style={{ position: "fixed", inset: 0, backgroundColor: "rgba(0,0,0,0.5)", zIndex: 1200,
        display: "flex", alignItems: "center", justifyContent: "center", padding: "16px" }}>
      <div style={{ backgroundColor: "#fff", borderRadius: "16px", width: "100%", maxWidth: "680px",
        maxHeight: "88vh", display: "flex", flexDirection: "column", overflow: "hidden",
        boxShadow: "0 25px 50px rgba(0,0,0,0.25)" }}>
        {/* Header */}
        <div style={{ padding: "16px 20px", borderBottom: "1px solid #F1F5F9", display: "flex", alignItems: "center", justifyContent: "space-between", flexShrink: 0 }}>
          <div>
            <div style={{ fontSize: "15px", fontWeight: "700", color: "#0F172A" }}>
              Booth {booth.boothNumber} — {booth.name}
            </div>
            <div style={{ fontSize: "12px", color: "#64748B", marginTop: "2px" }}>
              {pendingCount} pending · {booth.marked} voted · {booth.totalVoters} total
            </div>
          </div>
          <button onClick={onClose} style={{ background: "#F1F5F9", border: "none", borderRadius: "8px", padding: "6px 8px", cursor: "pointer" }}>
            <X style={{ width: "16px", height: "16px", color: "#64748B" }} />
          </button>
        </div>

        {/* Party vote breakdown — boxes */}
        {(() => {
          const parties   = booth.parties || {};
          const totalVoted = booth.marked || 0;
          const PORDER    = ["AAP","BJP","SAD","Congress","INLD","BSP","Other","NOTA"];
          const rows      = PORDER.map(p => ({ p, c: parties[p] || 0 }));
          return (
            <div style={{ padding: "12px 20px", borderBottom: "1px solid #F1F5F9", backgroundColor: "#F8FAFC", flexShrink: 0 }}>
              <div style={{ fontSize: "11px", fontWeight: "700", color: "#64748B", textTransform: "uppercase", letterSpacing: "0.06em", marginBottom: "10px" }}>
                Party-wise Votes · {totalVoted} cast
              </div>
              <div style={{ display: "grid", gridTemplateColumns: "repeat(8, 1fr)", gap: "6px" }}>
                {rows.map(({ p, c }) => {
                  const col    = PARTY_COLORS[p] || "#6B7280";
                  const pctVal = totalVoted > 0 ? ((c / totalVoted) * 100).toFixed(1) : "0.0";
                  return (
                    <div key={p} style={{ backgroundColor: "#fff", border: "1px solid #E2E8F0", borderRadius: "8px", padding: "7px 6px 6px", display: "flex", flexDirection: "column", gap: "5px", boxShadow: "0 1px 2px rgba(0,0,0,0.03)" }}>
                      <div style={{ display: "flex", alignItems: "center", gap: "4px" }}>
                        <div style={{ width: "7px", height: "7px", borderRadius: "50%", backgroundColor: col, flexShrink: 0 }} />
                        <div style={{ fontSize: "9px", fontWeight: "700", color: "#64748B", overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>{p}</div>
                      </div>
                      <div style={{ fontSize: "18px", fontWeight: "800", color: c > 0 ? col : "#CBD5E1", lineHeight: 1 }}>{c}</div>
                      <div>
                        <div style={{ fontSize: "9px", color: col, fontWeight: "600", marginBottom: "3px" }}>{pctVal}%</div>
                        <div style={{ height: "3px", backgroundColor: "#E2E8F0", borderRadius: "99px", overflow: "hidden" }}>
                          <div style={{ height: "100%", width: `${pctVal}%`, backgroundColor: col, borderRadius: "99px" }} />
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          );
        })()}

        {/* Search & filter */}
        <div style={{ padding: "10px 16px", borderBottom: "1px solid #F1F5F9", display: "flex", gap: "8px", flexShrink: 0 }}>
          <div style={{ flex: 1, position: "relative" }}>
            <Search style={{ position: "absolute", left: "10px", top: "50%", transform: "translateY(-50%)", width: "14px", height: "14px", color: "#94A3B8" }} />
            <input value={search} onChange={e => setSearch(e.target.value)} placeholder="Search voter name, EPIC..."
              style={{ width: "100%", paddingLeft: "32px", padding: "7px 10px 7px 32px", border: "1px solid #E2E8F0", borderRadius: "8px", fontSize: "13px", outline: "none", boxSizing: "border-box" }} />
          </div>
          <div style={{ display: "flex", gap: "4px" }}>
            {["pending", "all"].map(f => (
              <button key={f} onClick={() => setFilter(f)} style={{
                padding: "6px 12px", borderRadius: "7px", border: "none", fontSize: "12px", fontWeight: "600",
                cursor: "pointer", backgroundColor: filter === f ? "#0F172A" : "#F1F5F9",
                color: filter === f ? "#fff" : "#64748B",
              }}>{f === "pending" ? `Pending (${pendingCount})` : "All"}</button>
            ))}
          </div>
        </div>

        {/* List */}
        <div style={{ flex: 1, overflowY: "auto" }}>
          {loading && <div style={{ padding: "40px", textAlign: "center", color: "#94A3B8" }}>Loading…</div>}
          {!loading && displayed.length === 0 && (
            <div style={{ padding: "40px", textAlign: "center", color: "#94A3B8", fontSize: "13px" }}>
              {filter === "pending" ? "All voters have cast their vote!" : "No voters found"}
            </div>
          )}
          {!loading && displayed.map(v => {
            const voted = !!v.actualVote;
            const isMarking = marking[v.id];
            const accentColor = PARTY_COLORS[v.expectedVoterSide] || "#64748B";
            return (
              <div key={v.id} style={{ padding: "10px 16px", borderBottom: "1px solid #F1F5F9", display: "flex", alignItems: "center", gap: "12px", background: voted ? "#F8FFF8" : "#fff" }}>
                {/* Photo */}
                <div style={{ width: 48, height: 60, flexShrink: 0, borderRadius: 6, overflow: "hidden", border: "1px solid #E2E8F0", background: accentColor + "22", display: "flex", alignItems: "center", justifyContent: "center" }}>
                  {v.profileImage
                    ? <img src={v.profileImage} alt="" style={{ width: "100%", height: "100%", objectFit: "cover" }} />
                    : <svg width="22" height="22" viewBox="0 0 24 24" fill="none"><circle cx="12" cy="8" r="4" fill={accentColor} opacity="0.6"/><path d="M4 20c0-4 3.6-7 8-7s8 3 8 7" fill={accentColor} opacity="0.4"/></svg>
                  }
                </div>

                {/* Details */}
                <div style={{ flex: 1, minWidth: 0 }}>
                  <div style={{ fontSize: "13px", fontWeight: "700", color: "#0F172A", display: "flex", alignItems: "center", gap: 6 }}>
                    {v.voterNumber && <span style={{ border: `1px solid ${accentColor}`, color: accentColor, fontSize: "10px", fontWeight: "700", padding: "0px 5px", borderRadius: 3, background: "#fff", flexShrink: 0 }}>#{v.voterNumber}</span>}
                    <span style={{ overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>{voterDisplayName(v, langCode)}</span>
                  </div>
                  {(voterRelativeName(v, langCode)) && (
                    <div style={{ fontSize: "11px", color: "#64748B", marginTop: "2px", overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>
                      ਪਿਤਾ/ਪਤੀ: {voterRelativeName(v, langCode)}
                    </div>
                  )}
                  <div style={{ fontSize: "11px", color: "#94A3B8", marginTop: "1px", display: "flex", gap: 6, flexWrap: "wrap" }}>
                    {v.address && <span>ਮਕਾਨ: {v.address}</span>}
                    <span>{v.gender || "—"} · Age {v.age || "?"}</span>
                    <span style={{ fontFamily: "monospace", fontSize: "10px" }}>{v.epicNumber}</span>
                  </div>
                  {v.expectedVoterSide && (
                    <div style={{ fontSize: "10px", fontWeight: "700", color: accentColor, marginTop: "2px" }}>{v.expectedVoterSide}</div>
                  )}
                </div>

                {/* Action */}
                {voted ? (
                  <div style={{ textAlign: "right", flexShrink: 0 }}>
                    <span style={{ fontSize: "11px", fontWeight: "700", color: PARTY_COLORS[v.actualVote.actualParty] || "#64748B" }}>
                      ✓ {v.actualVote.actualParty}
                    </span>
                    <div style={{ fontSize: "10px", color: "#94A3B8" }}>{fmt(v.actualVote.markedAt)}</div>
                  </div>
                ) : (
                  <select disabled={isMarking} onChange={e => e.target.value && markVote(v, e.target.value)}
                    defaultValue=""
                    style={{ fontSize: "12px", border: "1px solid #E2E8F0", borderRadius: "6px", padding: "4px 8px", cursor: "pointer", color: "#0F172A", flexShrink: 0 }}>
                    <option value="">Mark Vote</option>
                    {["AAP", "BJP", "SAD", "Congress", "INLD", "BSP", "NOTA", "DidNotVote", "Other"].map(p => (
                      <option key={p} value={p}>{p}</option>
                    ))}
                  </select>
                )}
              </div>
            );
          })}
        </div>

        {/* Pagination */}
        <div style={{ padding: "10px 16px", borderTop: "1px solid #F1F5F9", display: "flex", justifyContent: "space-between", alignItems: "center", fontSize: "12px", color: "#64748B", flexShrink: 0 }}>
          <span>{total} voters total</span>
          <div style={{ display: "flex", gap: "6px" }}>
            <button onClick={() => load(page - 1)} disabled={page <= 1 || loading}
              style={{ padding: "4px 10px", borderRadius: "6px", border: "1px solid #E2E8F0", background: "#fff", cursor: "pointer", opacity: page <= 1 ? 0.4 : 1 }}>
              <ChevronLeft style={{ width: "12px", height: "12px" }} />
            </button>
            <span style={{ padding: "4px 8px", fontWeight: "600", color: "#0F172A" }}>Page {page}</span>
            <button onClick={() => load(page + 1)} disabled={voters.length < 50 || loading}
              style={{ padding: "4px 10px", borderRadius: "6px", border: "1px solid #E2E8F0", background: "#fff", cursor: "pointer", opacity: voters.length < 50 ? 0.4 : 1 }}>
              <ChevronRight style={{ width: "12px", height: "12px" }} />
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}

// ── Report Incident Modal ─────────────────────────────────────────────────────
function ReportIncidentModal({ voteDayId, booths, onClose, onCreated }) {
  const { t } = useLanguage();
  const d = k => t(`voteDay.${k}`) || k;
  const [form, setForm] = useState({ boothId: "", type: "other", description: "" });
  const [saving, setSaving] = useState(false);
  const [err, setErr] = useState("");

  const submit = async e => {
    e.preventDefault();
    if (!form.description.trim()) return setErr("Description is required");
    setSaving(true);
    const res = await voteDayApi.createIncident(voteDayId, {
      boothId: form.boothId || undefined,
      type: form.type,
      description: form.description.trim(),
    });
    setSaving(false);
    if (res.success) { onCreated(res.data.incident); onClose(); }
    else setErr(res.message || "Failed to report incident");
  };

  return (
    <div onClick={e => e.target === e.currentTarget && onClose()}
      style={{ position: "fixed", inset: 0, backgroundColor: "rgba(0,0,0,0.5)", zIndex: 1200,
        display: "flex", alignItems: "center", justifyContent: "center", padding: "16px" }}>
      <div style={{ backgroundColor: "#fff", borderRadius: "16px", width: "100%", maxWidth: "460px",
        padding: "24px", boxShadow: "0 25px 50px rgba(0,0,0,0.25)" }}
        onClick={e => e.stopPropagation()}>
        <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", marginBottom: "18px" }}>
          <div style={{ fontSize: "15px", fontWeight: "700", color: "#0F172A" }}>{d("reportIncident")}</div>
          <button onClick={onClose} style={{ background: "none", border: "none", cursor: "pointer" }}><X style={{ width: "16px", height: "16px", color: "#64748B" }} /></button>
        </div>
        <form onSubmit={submit}>
          <div style={{ marginBottom: "14px" }}>
            <label style={{ display: "block", fontSize: "12px", fontWeight: "600", color: "#344054", marginBottom: "5px" }}>{d("boothOptional")}</label>
            <select value={form.boothId} onChange={e => setForm(f => ({ ...f, boothId: e.target.value }))}
              style={{ width: "100%", padding: "8px 10px", border: "1px solid #D0D5DD", borderRadius: "8px", fontSize: "13px", outline: "none" }}>
              <option value="">— {d("boothOptional")} —</option>
              {booths.map(b => <option key={b.boothId} value={b.boothId}>{d("boothNumber")} {b.boothNumber} — {b.name}</option>)}
            </select>
          </div>
          <div style={{ marginBottom: "14px" }}>
            <label style={{ display: "block", fontSize: "12px", fontWeight: "600", color: "#344054", marginBottom: "5px" }}>{d("incidentType")}</label>
            <select value={form.type} onChange={e => setForm(f => ({ ...f, type: e.target.value }))}
              style={{ width: "100%", padding: "8px 10px", border: "1px solid #D0D5DD", borderRadius: "8px", fontSize: "13px", outline: "none" }}>
              {Object.entries(INCIDENT_TYPE_LABELS).map(([k, v]) => <option key={k} value={k}>{v}</option>)}
            </select>
          </div>
          <div style={{ marginBottom: "16px" }}>
            <label style={{ display: "block", fontSize: "12px", fontWeight: "600", color: "#344054", marginBottom: "5px" }}>{d("description")} *</label>
            <textarea value={form.description} onChange={e => setForm(f => ({ ...f, description: e.target.value }))}
              rows={3} placeholder={d("descPlaceholder")}
              style={{ width: "100%", padding: "8px 10px", border: "1px solid #D0D5DD", borderRadius: "8px", fontSize: "13px", outline: "none", resize: "vertical", boxSizing: "border-box" }} />
          </div>
          {err && <p style={{ color: "#EF4444", fontSize: "12px", marginBottom: "12px" }}>{d("descRequired")}</p>}
          <div style={{ display: "flex", gap: "10px", justifyContent: "flex-end" }}>
            <button type="button" onClick={onClose} style={{ padding: "8px 16px", border: "1px solid #E2E8F0", borderRadius: "8px", background: "#fff", cursor: "pointer", fontSize: "13px" }}>{d("cancel")}</button>
            <button type="submit" disabled={saving} style={{ padding: "8px 18px", border: "none", borderRadius: "8px", background: "#EF4444", color: "#fff", cursor: "pointer", fontSize: "13px", fontWeight: "600", opacity: saving ? 0.7 : 1 }}>
              {saving ? d("reporting") : d("reportIncident")}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}

// ── Create Vote Day Modal ─────────────────────────────────────────────────────
function CreateVoteDayModal({ onClose, onCreate }) {
  const { t } = useLanguage();
  const d = k => t(`voteDay.${k}`) || k;
  const [form, setForm] = useState({ title: "", date: "" });
  const [saving, setSaving] = useState(false);
  const [err, setErr] = useState("");

  const submit = async e => {
    e.preventDefault();
    if (!form.title.trim()) return setErr(d("titleRequired"));
    if (!form.date) return setErr(d("dateRequired"));
    setSaving(true);
    const res = await voteDayApi.create({ title: form.title.trim(), date: form.date });
    setSaving(false);
    if (res.success) onCreate(res.data?.voteDay);
    else setErr(res.message || d("failedCreate"));
  };

  return (
    <div onClick={e => e.target === e.currentTarget && onClose()}
      style={{ position: "fixed", inset: 0, zIndex: 1000, backgroundColor: "rgba(0,0,0,0.4)", display: "flex", alignItems: "center", justifyContent: "center" }}>
      <div style={{ backgroundColor: "#fff", borderRadius: "16px", padding: "28px", width: "420px", maxWidth: "90vw" }} onClick={e => e.stopPropagation()}>
        <div style={{ display: "flex", alignItems: "center", gap: "10px", marginBottom: "20px" }}>
          <Vote size={20} style={{ color: "#0284C7" }} />
          <h2 style={{ margin: 0, fontSize: "17px", fontWeight: "700", color: "#0F172A" }}>{d("newVoteDayTitle")}</h2>
        </div>
        <form onSubmit={submit}>
          <div style={{ marginBottom: "14px" }}>
            <label style={{ display: "block", fontSize: "12px", fontWeight: "600", color: "#344054", marginBottom: "5px" }}>{d("titleLabel")}</label>
            <input type="text" value={form.title} onChange={e => setForm(f => ({ ...f, title: e.target.value }))}
              placeholder={d("titlePlaceholder")}
              style={{ width: "100%", boxSizing: "border-box", border: "1px solid #D0D5DD", borderRadius: "8px", padding: "9px 12px", fontSize: "14px", outline: "none" }} autoFocus />
          </div>
          <div style={{ marginBottom: "18px" }}>
            <label style={{ display: "block", fontSize: "12px", fontWeight: "600", color: "#344054", marginBottom: "5px" }}>{d("dateLabel")}</label>
            <input type="date" value={form.date} onChange={e => setForm(f => ({ ...f, date: e.target.value }))}
              style={{ width: "100%", boxSizing: "border-box", border: "1px solid #D0D5DD", borderRadius: "8px", padding: "9px 12px", fontSize: "14px", outline: "none" }} />
          </div>
          {err && <p style={{ margin: "0 0 12px", fontSize: "13px", color: "#EF4444" }}>{err}</p>}
          <div style={{ display: "flex", gap: "10px", justifyContent: "flex-end" }}>
            <button type="button" onClick={onClose} style={{ padding: "8px 16px", borderRadius: "8px", border: "1px solid #E2E8F0", background: "#fff", cursor: "pointer", fontSize: "14px" }}>{d("cancel")}</button>
            <button type="submit" disabled={saving} style={{ padding: "8px 18px", borderRadius: "8px", border: "none", background: "#0F172A", color: "#fff", cursor: "pointer", fontSize: "14px", fontWeight: "600", opacity: saving ? 0.7 : 1 }}>
              {saving ? d("creating") : d("create")}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}

// ── Vote Day Results Modal ────────────────────────────────────────────────────
function VoteDayResultsModal({ vd, onClose }) {
  const { t } = useLanguage();
  const d = k => t(`voteDay.${k}`) || k;
  const [stats, setStats] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    voteDayApi.getStats(vd.id).then(res => {
      if (res.success) setStats(res.data);
      setLoading(false);
    });
  }, [vd.id]);

  const totalMarked = stats?.totalMarked || 0;
  const totalVoters = stats?.totalVoters || 0;
  const booths = stats?.byBooth || [];

  const partyTotals = {};
  booths.forEach(b => {
    Object.entries(b.parties || {}).forEach(([party, cnt]) => {
      partyTotals[party] = (partyTotals[party] || 0) + cnt;
    });
  });

  const PORDER = ["AAP","BJP","SAD","Congress","INLD","BSP","Other","NOTA","DidNotVote"];
  const sortedParties = PORDER
    .map(p => [p, partyTotals[p] || 0])
    .filter(([, c]) => c > 0)
    .sort(([, a], [, b]) => b - a);

  return (
    <div onClick={e => e.target === e.currentTarget && onClose()}
      style={{ position: "fixed", inset: 0, backgroundColor: "rgba(0,0,0,0.5)", zIndex: 1200,
        display: "flex", alignItems: "center", justifyContent: "center", padding: "16px" }}>
      <div style={{ backgroundColor: "#fff", borderRadius: "16px", width: "100%", maxWidth: "520px",
        maxHeight: "88vh", display: "flex", flexDirection: "column", overflow: "hidden",
        boxShadow: "0 25px 50px rgba(0,0,0,0.25)" }}>
        <div style={{ padding: "18px 20px", borderBottom: "1px solid #E4E7EC", display: "flex", alignItems: "center", justifyContent: "space-between", flexShrink: 0 }}>
          <div>
            <div style={{ fontSize: "15px", fontWeight: "700", color: "#182230" }}>{d("resultsTitle")}</div>
            <div style={{ fontSize: "12px", color: "#667085", marginTop: "2px" }}>{vd.title}</div>
          </div>
          <button onClick={onClose} style={{ background: "#F2F4F7", border: "none", borderRadius: "8px", padding: "6px 8px", cursor: "pointer" }}>
            <X style={{ width: "16px", height: "16px", color: "#667085" }} />
          </button>
        </div>

        <div style={{ flex: 1, overflowY: "auto", padding: "20px" }}>
          {loading ? (
            <div style={{ padding: "40px", textAlign: "center", color: "#98A2B3" }}>
              <Loader style={{ width: "24px", height: "24px", animation: "spin 1s linear infinite", display: "block", margin: "0 auto 10px" }} />
            </div>
          ) : (
            <>
              <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "12px", marginBottom: "20px" }}>
                <div style={{ backgroundColor: "#F9FAFB", border: "1px solid #E4E7EC", borderRadius: "10px", padding: "16px" }}>
                  <div style={{ fontSize: "26px", fontWeight: "800", color: "#182230" }}>{totalMarked.toLocaleString()}</div>
                  <div style={{ fontSize: "11px", fontWeight: "600", color: "#98A2B3", textTransform: "uppercase", letterSpacing: "0.06em", marginTop: "4px" }}>{d("totalVotesCast")}</div>
                </div>
                <div style={{ backgroundColor: "#F9FAFB", border: "1px solid #E4E7EC", borderRadius: "10px", padding: "16px" }}>
                  <div style={{ fontSize: "26px", fontWeight: "800", color: "#182230" }}>{pct(totalMarked, totalVoters)}%</div>
                  <div style={{ fontSize: "11px", fontWeight: "600", color: "#98A2B3", textTransform: "uppercase", letterSpacing: "0.06em", marginTop: "4px" }}>{d("overallTurnout")}</div>
                </div>
              </div>

              <div style={{ marginBottom: "10px", fontSize: "11px", fontWeight: "700", textTransform: "uppercase", letterSpacing: "0.06em", color: "#98A2B3" }}>{d("partyBreakdown")}</div>
              {sortedParties.length === 0 ? (
                <div style={{ padding: "30px", textAlign: "center", color: "#98A2B3", fontSize: "13px" }}>{d("noVoteData")}</div>
              ) : (
                <div style={{ display: "flex", flexDirection: "column", gap: "10px" }}>
                  {sortedParties.map(([party, cnt]) => {
                    const col = PARTY_COLORS[party] || "#6B7280";
                    const pctVal = totalMarked > 0 ? ((cnt / totalMarked) * 100).toFixed(1) : "0.0";
                    return (
                      <div key={party}>
                        <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", marginBottom: "5px" }}>
                          <div style={{ display: "flex", alignItems: "center", gap: "8px" }}>
                            <span style={{ width: "10px", height: "10px", borderRadius: "50%", backgroundColor: col, flexShrink: 0 }} />
                            <span style={{ fontSize: "13px", fontWeight: "700", color: "#182230" }}>{party}</span>
                          </div>
                          <div style={{ display: "flex", gap: "10px", alignItems: "center" }}>
                            <span style={{ fontSize: "12px", color: "#667085" }}>{pctVal}%</span>
                            <span style={{ fontSize: "14px", fontWeight: "800", color: col, minWidth: "30px", textAlign: "right" }}>{cnt.toLocaleString()}</span>
                          </div>
                        </div>
                        <div style={{ height: "6px", backgroundColor: "#E4E7EC", borderRadius: "99px", overflow: "hidden" }}>
                          <div style={{ height: "100%", width: `${pctVal}%`, backgroundColor: col, borderRadius: "99px" }} />
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </>
          )}
        </div>

        <div style={{ padding: "14px 20px", borderTop: "1px solid #E4E7EC", flexShrink: 0, display: "flex", justifyContent: "flex-end" }}>
          <button onClick={onClose} style={{ padding: "8px 20px", border: "1px solid #D0D5DD", borderRadius: "8px", background: "#fff", cursor: "pointer", fontSize: "13px", fontWeight: "600", color: "#344054" }}>
            {d("close")}
          </button>
        </div>
      </div>
    </div>
  );
}

// ── Main Page ─────────────────────────────────────────────────────────────────
export default function VoteDayPage() {
  const { isMobile } = useLayout();
  const { t, langCode } = useLanguage();
  const d = k => t(`voteDay.${k}`) || k;

  // Data state
  const [voteDays,     setVoteDays]     = useState([]);
  const [activeDay,    setActiveDay]    = useState(null); // active VoteDay object
  const [stats,        setStats]        = useState(null); // { totalVoters, totalMarked, byParty, byBooth }
  const [recentVotes,  setRecentVotes]  = useState([]);
  const [incidents,    setIncidents]    = useState([]);
  const [history,      setHistory]      = useState([]);

  // UI state
  const [loading,      setLoading]      = useState(true);
  const [refreshing,   setRefreshing]   = useState(false);
  const [lastUpdated,  setLastUpdated]  = useState(null);
  const [showCreate,   setShowCreate]   = useState(false);
  const [voterModal,   setVoterModal]   = useState(null); // booth object
  const [incidentModal,setIncidentModal]= useState(false);
  const [resultsModal, setResultsModal] = useState(null); // completed VoteDay object
  const [boothSearch,  setBoothSearch]  = useState("");
  const [boothSort,    setBoothSort]    = useState("boothNumber"); // boothNumber | turnout | remaining
  const [boothPage,    setBoothPage]    = useState(1);
  const BOOTH_PER_PAGE = 12;

  const pollRef      = useRef(null);
  const countdownRef = useRef(null);
  const [countdown, setCountdown] = useState(5);

  const resetCountdown = useCallback(() => {
    setCountdown(5);
    clearInterval(countdownRef.current);
    countdownRef.current = setInterval(() => {
      setCountdown(c => (c <= 1 ? 5 : c - 1));
    }, 1000);
  }, []);

  const loadAll = useCallback(async (showSpinner = false) => {
    if (showSpinner) setRefreshing(true);
    try {
      const [listRes, activeRes] = await Promise.allSettled([
        voteDayApi.list(),
        voteDayApi.getActive(),
      ]);
      const lr = listRes.value;
      const ar = activeRes.value;
      if (lr?.success)   setVoteDays(lr.data.voteDays || []);
      const active = ar?.success ? ar.data.voteDay : null;
      setActiveDay(prev => {
        // avoid re-render if same id
        if (prev?.id === active?.id && prev?.status === active?.status) return prev;
        return active;
      });

      if (active) {
        const [statsRes, recentRes, incRes, histRes] = await Promise.allSettled([
          voteDayApi.getStats(active.id),
          voteDayApi.getRecent(active.id),
          voteDayApi.listIncidents(active.id),
          voteDayApi.getTurnoutHistory(active.id),
        ]);
        if (statsRes.value?.success)  setStats(statsRes.value.data);
        if (recentRes.value?.success) setRecentVotes(recentRes.value.data.recent || []);
        if (incRes.value?.success)    setIncidents(incRes.value.data.incidents || []);
        if (histRes.value?.success)   setHistory(histRes.value.data.history || []);
        setLastUpdated(new Date());
        resetCountdown();
      }
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, [resetCountdown]);

  useEffect(() => {
    loadAll(false);
    pollRef.current = setInterval(() => loadAll(false), 5000);
    return () => {
      clearInterval(pollRef.current);
      clearInterval(countdownRef.current);
    };
  }, [loadAll]);

  const changeStatus = async (id, status) => {
    const res = await voteDayApi.setStatus(id, status);
    if (res.success) loadAll(true);
  };

  const resolveIncident = async (incident) => {
    const newStatus = incident.status === "open" ? "resolved" : "open";
    const res = await voteDayApi.updateIncident(activeDay.id, incident.id, { status: newStatus });
    if (res.success) {
      setIncidents(prev => prev.map(i => i.id === incident.id ? res.data.incident : i));
    }
  };

  const today = new Date().toISOString().split("T")[0];

  // ── Computed booth data ──────────────────────────────────────────────────────
  const booths = stats?.byBooth || [];

  const filteredBooths = booths
    .filter(b => !boothSearch || `${b.boothNumber} ${b.name} ${b.locality}`.toLowerCase().includes(boothSearch.toLowerCase()))
    .sort((a, b) => {
      if (boothSort === "turnout") return pct(b.marked, b.totalVoters) - pct(a.marked, a.totalVoters);
      if (boothSort === "remaining") return (b.totalVoters - b.marked) - (a.totalVoters - a.marked);
      return a.boothNumber - b.boothNumber;
    });

  const pagedBooths = filteredBooths.slice((boothPage - 1) * BOOTH_PER_PAGE, boothPage * BOOTH_PER_PAGE);
  const totalPages  = Math.ceil(filteredBooths.length / BOOTH_PER_PAGE);

  // Needs attention: has open incident OR voting started but turnout < 20%
  // Never flag a booth just because it's 0 at day start — that's every booth
  const boothsWithOpenIncidents = new Set(
    incidents.filter(i => i.status === "open" && i.boothId).map(i => String(i.boothId))
  );
  const needsAttention = booths.filter(b =>
    boothsWithOpenIncidents.has(String(b.boothId)) ||
    (b.marked > 0 && b.totalVoters > 0 && b.marked / b.totalVoters < 0.2)
  );

  // Party totals across all booths
  const partyTotals = {};
  booths.forEach(b => {
    Object.entries(b.parties || {}).forEach(([party, cnt]) => {
      partyTotals[party] = (partyTotals[party] || 0) + cnt;
    });
  });

  const totalMarked    = stats?.totalMarked || 0;
  const totalVoters    = stats?.totalVoters || 0;
  const totalBooths    = booths.length;
  const reportedBooths = booths.filter(b => b.marked > 0).length;
  const pendingBooths  = totalBooths - reportedBooths;
  const openIncidents  = incidents.filter(i => i.status === "open").length;

  // ── If no active vote day → list view ───────────────────────────────────────
  if (loading) {
    return (
      <div style={{ display: "flex", alignItems: "center", justifyContent: "center", minHeight: "60vh" }}>
        <Loader style={{ width: "24px", height: "24px", color: "#64748B", animation: "spin 1s linear infinite" }} />
      </div>
    );
  }

  if (!activeDay) {
    const activeVDs    = voteDays.filter(v => v.status === "active");
    const upcomingVDs  = voteDays.filter(v => v.status === "upcoming");
    const completedVDs = voteDays.filter(v => v.status === "completed");

    const SectionLabel = ({ label, count, color = "#64748B" }) => (
      <div style={{ display: "flex", alignItems: "center", gap: "8px", marginBottom: "10px", marginTop: "4px" }}>
        <span style={{ fontSize: "11px", fontWeight: "700", textTransform: "uppercase", letterSpacing: "0.06em", color }}>{label}</span>
        <span style={{ fontSize: "11px", fontWeight: "700", padding: "1px 7px", borderRadius: "99px", backgroundColor: color + "18", color }}>{count}</span>
        <div style={{ flex: 1, height: "1px", backgroundColor: "#E2E8F0" }} />
      </div>
    );

    const VoteDayCard = ({ vd }) => {
      const isToday = vd.date === today;
      const dateStr = new Date(vd.date + "T00:00:00").toLocaleDateString(undefined, { weekday: "short", year: "numeric", month: "short", day: "numeric" });

      const statusConfig = {
        active:    { accent: "#16A34A", bg: "#F0FDF4", badge: "#DCFCE7", badgeText: "#15803D", label: d("active") },
        upcoming:  { accent: "#2563EB", bg: "#EFF6FF", badge: "#DBEAFE", badgeText: "#1D4ED8", label: d("upcoming") },
        completed: { accent: "#94A3B8", bg: "#F8FAFC", badge: "#F1F5F9", badgeText: "#64748B", label: d("completed") },
      }[vd.status] || { accent: "#94A3B8", bg: "#F8FAFC", badge: "#F1F5F9", badgeText: "#64748B", label: vd.status };

      return (
        <div style={{
          backgroundColor: "#fff",
          border: "1px solid #E2E8F0",
          borderLeft: `4px solid ${statusConfig.accent}`,
          borderRadius: "12px",
          padding: "16px 20px",
          display: "flex",
          alignItems: "center",
          gap: "16px",
          boxShadow: vd.status === "active" ? "0 2px 12px rgba(22,163,74,0.08)" : "0 1px 3px rgba(0,0,0,0.04)",
          transition: "box-shadow 0.15s",
        }}>
          {/* Icon */}
          <div style={{ width: "44px", height: "44px", borderRadius: "11px", backgroundColor: statusConfig.bg, display: "flex", alignItems: "center", justifyContent: "center", flexShrink: 0 }}>
            {vd.status === "completed"
              ? <CheckCircle style={{ width: "22px", height: "22px", color: statusConfig.accent }} />
              : <Vote style={{ width: "22px", height: "22px", color: statusConfig.accent }} />}
          </div>

          {/* Info */}
          <div style={{ flex: 1, minWidth: 0 }}>
            <div style={{ display: "flex", alignItems: "center", gap: "8px", flexWrap: "wrap", marginBottom: "5px" }}>
              <span style={{ fontSize: "15px", fontWeight: "700", color: "#0F172A" }}>{vd.title}</span>
              <span style={{ fontSize: "10px", fontWeight: "700", padding: "2px 8px", borderRadius: "99px", backgroundColor: statusConfig.badge, color: statusConfig.badgeText, textTransform: "uppercase", letterSpacing: "0.04em" }}>
                {statusConfig.label}
              </span>
              {vd.status === "active" && (
                <span style={{ display: "inline-flex", alignItems: "center", gap: "4px", fontSize: "10px", fontWeight: "700", padding: "2px 7px", borderRadius: "99px", backgroundColor: "#FEF3C7", color: "#D97706" }}>
                  <span style={{ width: "5px", height: "5px", borderRadius: "50%", backgroundColor: "#D97706", display: "inline-block", animation: "pulse 1.5s infinite" }} />
                  {d("statusLive")}
                </span>
              )}
              {isToday && vd.status === "upcoming" && (
                <span style={{ fontSize: "10px", fontWeight: "700", padding: "2px 7px", borderRadius: "99px", backgroundColor: "#EFF6FF", color: "#2563EB" }}>{d("statusToday")}</span>
              )}
            </div>
            <div style={{ display: "flex", alignItems: "center", gap: "5px", fontSize: "12px", color: "#64748B" }}>
              <Calendar style={{ width: "12px", height: "12px", flexShrink: 0 }} />
              <span>{dateStr}</span>
            </div>
          </div>

          {/* Actions */}
          <div style={{ display: "flex", gap: "8px", flexShrink: 0 }}>
            {vd.status === "upcoming" && isToday && (
              <button onClick={() => changeStatus(vd.id, "active")} style={{ padding: "8px 18px", borderRadius: "8px", border: "none", background: "linear-gradient(135deg,#0284C7,#2563EB)", color: "#fff", cursor: "pointer", fontSize: "13px", fontWeight: "700", boxShadow: "0 2px 8px rgba(2,132,199,0.3)" }}>
                {d("startToday")}
              </button>
            )}
            {vd.status === "upcoming" && !isToday && (
              <button onClick={() => changeStatus(vd.id, "active")} style={{ padding: "8px 16px", borderRadius: "8px", border: "1px solid #BFDBFE", background: "#EFF6FF", color: "#2563EB", cursor: "pointer", fontSize: "13px", fontWeight: "600" }}>
                {d("activate")}
              </button>
            )}
            {vd.status === "active" && (
              <button onClick={() => changeStatus(vd.id, "completed")} style={{ padding: "8px 16px", borderRadius: "8px", border: "1px solid #BBF7D0", background: "#F0FDF4", color: "#15803D", cursor: "pointer", fontSize: "13px", fontWeight: "600" }}>
                {d("complete")}
              </button>
            )}
            {vd.status === "completed" && (
              <button onClick={() => setResultsModal(vd)} style={{ display: "inline-flex", alignItems: "center", gap: "6px", padding: "8px 16px", borderRadius: "8px", border: "1px solid #E4E7EC", background: "#F9FAFB", color: "#344054", cursor: "pointer", fontSize: "13px", fontWeight: "600" }}>
                <BarChart2 style={{ width: "14px", height: "14px" }} />
                {d("seeResults")}
              </button>
            )}
          </div>
        </div>
      );
    };

    return (
      <div style={{ padding: isMobile ? "16px" : "28px 32px", backgroundColor: "#F8FAFC", minHeight: "100vh" }}>

        {/* Page header */}
        <div style={{ display: "flex", alignItems: "flex-start", justifyContent: "space-between", marginBottom: "28px", flexWrap: "wrap", gap: "16px" }}>
          <div>
            <h1 style={{ margin: 0, fontSize: "22px", fontWeight: "800", color: "#0F172A" }}>{d("title")}</h1>
            <p style={{ margin: "4px 0 0", fontSize: "13px", color: "#64748B" }}>{d("subtitle")}</p>
          </div>
          <button onClick={() => setShowCreate(true)} style={{ display: "inline-flex", alignItems: "center", gap: "7px", padding: "10px 20px", backgroundColor: "#0F172A", color: "#fff", border: "none", borderRadius: "10px", fontWeight: "700", fontSize: "14px", cursor: "pointer", boxShadow: "0 2px 8px rgba(0,0,0,0.15)" }}>
            <Plus style={{ width: "16px", height: "16px" }} /> {d("newVoteDay")}
          </button>
        </div>

        {/* Summary KPI strip */}
        <div style={{ display: "grid", gridTemplateColumns: "repeat(3, 1fr)", gap: "12px", marginBottom: "28px", maxWidth: "560px" }}>
          {[
            { label: d("kpiTotal"),   value: voteDays.length,       color: "#0F172A", bg: "#F1F5F9", border: "#E2E8F0" },
            { label: d("upcoming"),   value: upcomingVDs.length,    color: "#2563EB", bg: "#EFF6FF", border: "#BFDBFE" },
            { label: d("completed"),  value: completedVDs.length,   color: "#16A34A", bg: "#F0FDF4", border: "#BBF7D0" },
          ].map(k => (
            <div key={k.label} style={{ backgroundColor: k.bg, border: `1px solid ${k.border}`, borderRadius: "10px", padding: "14px 16px" }}>
              <div style={{ fontSize: "22px", fontWeight: "800", color: k.color, lineHeight: 1 }}>{k.value}</div>
              <div style={{ fontSize: "11px", color: "#64748B", marginTop: "4px", fontWeight: "600" }}>{k.label}</div>
            </div>
          ))}
        </div>

        {/* Empty state */}
        {voteDays.length === 0 && (
          <div style={{ textAlign: "center", padding: "80px 20px", color: "#94A3B8", backgroundColor: "#fff", borderRadius: "14px", border: "1px dashed #E2E8F0" }}>
            <Vote style={{ width: "44px", height: "44px", margin: "0 auto 14px", display: "block", color: "#CBD5E1" }} />
            <p style={{ fontSize: "16px", fontWeight: "700", color: "#64748B", margin: "0 0 6px" }}>{d("noVoteDaysYetMsg")}</p>
            <p style={{ fontSize: "13px", margin: 0 }}>{d("createVoteDayHint")}</p>
          </div>
        )}

        {/* Sections */}
        <div style={{ display: "flex", flexDirection: "column", gap: "28px" }}>

          {activeVDs.length > 0 && (
            <div>
              <SectionLabel label={d("activeNow")} count={activeVDs.length} color="#16A34A" />
              <div style={{ display: "flex", flexDirection: "column", gap: "10px" }}>
                {activeVDs.map(vd => <VoteDayCard key={vd.id} vd={vd} />)}
              </div>
            </div>
          )}

          {upcomingVDs.length > 0 && (
            <div>
              <SectionLabel label={d("upcoming")} count={upcomingVDs.length} color="#2563EB" />
              <div style={{ display: "flex", flexDirection: "column", gap: "10px" }}>
                {upcomingVDs.map(vd => <VoteDayCard key={vd.id} vd={vd} />)}
              </div>
            </div>
          )}

          {completedVDs.length > 0 && (
            <div>
              <SectionLabel label={d("completed")} count={completedVDs.length} color="#64748B" />
              <div style={{ display: "flex", flexDirection: "column", gap: "10px" }}>
                {completedVDs.map(vd => <VoteDayCard key={vd.id} vd={vd} />)}
              </div>
            </div>
          )}

        </div>

        {showCreate && <CreateVoteDayModal onClose={() => setShowCreate(false)} onCreate={vd => { setVoteDays(p => [vd, ...p]); setShowCreate(false); }} />}
        {resultsModal && <VoteDayResultsModal vd={resultsModal} onClose={() => setResultsModal(null)} />}
      </div>
    );
  }

  // ── COMMAND CENTRE (active vote day) ─────────────────────────────────────────
  return (
    <div style={{ backgroundColor: "#F1F5F9", minHeight: "100vh", fontFamily: "'Inter', sans-serif" }}>

      {/* ── Page top bar ── */}
      <div style={{ backgroundColor: "#fff", borderBottom: "1px solid #E2E8F0", padding: "10px 20px", display: "flex", alignItems: "center", justifyContent: "space-between" }}>
        <div>
          <div style={{ fontSize: "15px", fontWeight: "700", color: "#0F172A" }}>{activeDay.title}</div>
          <div style={{ fontSize: "11px", color: "#64748B", marginTop: "1px" }}>
            {new Date(activeDay.date + "T00:00:00").toLocaleDateString(undefined, { weekday: "long", day: "numeric", month: "long", year: "numeric" })}
          </div>
        </div>
        <div style={{ display: "flex", alignItems: "center", gap: "8px" }}>
          {totalMarked > 0 && (
            <>
              <span style={{ fontSize: "13px", fontWeight: "700", color: "#059669" }}>{totalMarked.toLocaleString()} {d("votesCast")}</span>
              <span style={{ color: "#E2E8F0" }}>·</span>
              <span style={{ fontSize: "13px", fontWeight: "700", color: "#D97706" }}>{pct(totalMarked, totalVoters)}% {d("turnout")}</span>
              <div style={{ width: "1px", height: "20px", backgroundColor: "#E2E8F0", margin: "0 4px" }} />
            </>
          )}
          <button onClick={() => loadAll(true)} disabled={refreshing}
            style={{ display: "inline-flex", alignItems: "center", gap: "5px", padding: "7px 13px", border: "1px solid #E2E8F0", borderRadius: "8px", backgroundColor: "#F8FAFC", color: "#475569", cursor: "pointer", fontSize: "12px" }}>
            <RefreshCw style={{ width: "12px", height: "12px", animation: refreshing ? "spin 1s linear infinite" : "none" }} />
            {d("refresh")}
          </button>
          <button onClick={() => changeStatus(activeDay.id, "completed")}
            style={{ padding: "7px 16px", border: "1px solid #FECACA", borderRadius: "8px", backgroundColor: "#FEF2F2", color: "#DC2626", cursor: "pointer", fontSize: "12px", fontWeight: "600" }}>
            {d("endDay")}
          </button>
        </div>
      </div>

      <div style={{ padding: isMobile ? "12px 10px" : "16px 20px" }}>

        {/* ── KPI Cards ── */}
        <div style={{ display: "grid", gridTemplateColumns: isMobile ? "repeat(2, 1fr)" : "repeat(7, 1fr)", gap: "10px", marginBottom: "16px" }}>
          {[
            { label: d("totalBooths"),       value: totalBooths,  sub: `${reportedBooths} ${d("reported")} · ${pendingBooths} ${d("pending")}`, color: "#0284C7", bg: "#EFF6FF", Icon: Shield },
            { label: d("registeredVoters"),  value: totalVoters.toLocaleString(), sub: "", color: "#7C3AED", bg: "#F5F3FF", Icon: Users },
            { label: d("votesCast"),         value: totalMarked.toLocaleString(), sub: `${pct(totalMarked, totalVoters)}% ${d("turnout")}`, color: "#059669", bg: "#DCFCE7", Icon: Vote },
            { label: d("remainingVoters"),   value: (totalVoters - totalMarked).toLocaleString(), sub: `${pct(totalVoters - totalMarked, totalVoters)}%`, color: "#D97706", bg: "#FEF3C7", Icon: TrendingUp },
            { label: d("boothsReporting"),   value: reportedBooths, sub: `${pct(reportedBooths, totalBooths)}%`, color: "#0D9488", bg: "#CCFBF1", Icon: Activity },
            { label: d("pendingReports"),    value: pendingBooths,  sub: `${pct(pendingBooths, totalBooths)}%`, color: "#64748B", bg: "#F1F5F9", Icon: Clock },
            { label: d("reportedIncidents"), value: incidents.length, sub: `${openIncidents} ${d("open")} · ${incidents.length - openIncidents} ${d("resolved")}`, color: "#EF4444", bg: "#FEE2E2", Icon: AlertTriangle },
          ].map(c => (
            <div key={c.label} style={{ backgroundColor: "#fff", borderRadius: "12px", border: "1px solid #E2E8F0", padding: "12px 14px", boxShadow: "0 1px 3px rgba(0,0,0,0.03)" }}>
              <div style={{ display: "flex", alignItems: "flex-start", gap: "8px", marginBottom: "8px" }}>
                <div style={{ width: "32px", height: "32px", borderRadius: "8px", backgroundColor: c.bg, display: "flex", alignItems: "center", justifyContent: "center", flexShrink: 0 }}>
                  <c.Icon style={{ width: "15px", height: "15px", color: c.color }} />
                </div>
                <div>
                  <div style={{ fontSize: "18px", fontWeight: "800", color: "#0F172A", lineHeight: 1.1 }}>{c.value}</div>
                  <div style={{ fontSize: "10px", fontWeight: "600", color: "#64748B", marginTop: "1px" }}>{c.label}</div>
                </div>
              </div>
              {c.sub && <div style={{ fontSize: "10px", color: c.color, fontWeight: "600" }}>{c.sub}</div>}
              {/* Turnout bar for votes cast */}
              {c.label === d("votesCast") && (
                <div style={{ height: "3px", backgroundColor: "#E2E8F0", borderRadius: "99px", marginTop: "6px", overflow: "hidden" }}>
                  <div style={{ height: "100%", width: `${pct(totalMarked, totalVoters)}%`, backgroundColor: "#059669", borderRadius: "99px" }} />
                </div>
              )}
            </div>
          ))}
        </div>

        {/* ── Overall Party Vote Count cards ── */}
        {(() => {
          const PORDER = ["AAP","BJP","SAD","Congress","INLD","BSP","Other","NOTA"];
          const rows = PORDER.map(p => ({ p, c: partyTotals[p] || 0 }));
          const hasAny = rows.some(r => r.c > 0);
          return (
            <div style={{ marginBottom: "14px" }}>
              <div style={{ fontSize: "11px", fontWeight: "700", color: "#64748B", textTransform: "uppercase", letterSpacing: "0.06em", marginBottom: "10px" }}>
                {d("partyVoteCount")} · {totalMarked.toLocaleString()} {d("votesCast")}
              </div>
              <div style={{ display: "grid", gridTemplateColumns: isMobile ? "repeat(4, 1fr)" : "repeat(8, 1fr)", gap: "10px" }}>
                {rows.map(({ p, c }) => {
                  const col   = PARTY_COLORS[p] || "#6B7280";
                  const bg    = col + "18";
                  const pctVal = totalMarked > 0 ? ((c / totalMarked) * 100).toFixed(1) : "0.0";
                  const label = p === "DidNotVote" ? "Did Not Vote" : p;
                  return (
                    <div key={p} style={{ backgroundColor: "#fff", borderRadius: "12px", border: "1px solid #E2E8F0", padding: "14px 14px 12px", display: "flex", flexDirection: "column", justifyContent: "space-between", boxShadow: "0 1px 3px rgba(0,0,0,0.02)" }}>
                      <div style={{ display: "flex", alignItems: "flex-start", gap: "10px", marginBottom: "10px" }}>
                        <div style={{ width: "34px", height: "34px", borderRadius: "9px", backgroundColor: bg, display: "flex", alignItems: "center", justifyContent: "center", flexShrink: 0 }}>
                          <div style={{ width: "10px", height: "10px", borderRadius: "50%", backgroundColor: col }} />
                        </div>
                        <div>
                          <div style={{ fontSize: "20px", fontWeight: "800", color: hasAny ? col : "#CBD5E1", lineHeight: 1.1 }}>{c}</div>
                          <div style={{ fontSize: "10px", fontWeight: "600", color: "#64748B", marginTop: "2px" }}>{label}</div>
                        </div>
                      </div>
                      <div>
                        <div style={{ fontSize: "10px", color: col, fontWeight: "600", marginBottom: "5px" }}>{pctVal}%</div>
                        <div style={{ height: "4px", backgroundColor: "#E2E8F0", borderRadius: "99px", overflow: "hidden" }}>
                          <div style={{ height: "100%", width: `${pctVal}%`, backgroundColor: col, borderRadius: "99px", transition: "width 0.4s ease" }} />
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          );
        })()}

        {/* ── Main two-column layout ── */}
        <div style={{ display: "grid", gridTemplateColumns: isMobile ? "1fr" : "minmax(0,1fr) 300px", gap: "14px", marginBottom: "14px" }}>

          {/* LEFT: Booth Table */}
          <div style={{ backgroundColor: "#fff", borderRadius: "12px", border: "1px solid #E2E8F0", overflow: "hidden" }}>
            <div style={{ padding: "12px 16px", borderBottom: "1px solid #F1F5F9", display: "flex", alignItems: "center", gap: "10px", flexWrap: "wrap" }}>
              <span style={{ fontSize: "14px", fontWeight: "700", color: "#0F172A", flex: 1 }}>{d("boothWiseLiveStatus")}</span>
              <div style={{ display: "flex", gap: "8px", alignItems: "center", flexWrap: "wrap" }}>
                <div style={{ position: "relative" }}>
                  <Search style={{ position: "absolute", left: "8px", top: "50%", transform: "translateY(-50%)", width: "12px", height: "12px", color: "#94A3B8" }} />
                  <input value={boothSearch} onChange={e => { setBoothSearch(e.target.value); setBoothPage(1); }}
                    placeholder={d("searchBooth")}
                    style={{ paddingLeft: "26px", padding: "5px 10px 5px 26px", border: "1px solid #E2E8F0", borderRadius: "7px", fontSize: "12px", outline: "none", width: "150px" }} />
                </div>
                <select value={boothSort} onChange={e => setBoothSort(e.target.value)}
                  style={{ padding: "5px 10px", border: "1px solid #E2E8F0", borderRadius: "7px", fontSize: "12px", outline: "none" }}>
                  <option value="boothNumber">{d("sortBoothNum")}</option>
                  <option value="turnout">{d("sortTurnout")}</option>
                  <option value="remaining">{d("sortRemaining")}</option>
                </select>
                <button onClick={() => setIncidentModal(true)}
                  style={{ display: "inline-flex", alignItems: "center", gap: "5px", padding: "5px 12px", border: "none", borderRadius: "7px", background: "#FEE2E2", color: "#EF4444", cursor: "pointer", fontSize: "12px", fontWeight: "600" }}>
                  <AlertTriangle style={{ width: "12px", height: "12px" }} /> {d("reportIssue")}
                </button>
              </div>
            </div>

            <div style={{ overflowX: "auto" }}>
              <table style={{ width: "100%", borderCollapse: "collapse", fontSize: "12px" }}>
                <thead>
                  <tr style={{ backgroundColor: "#F8FAFC", borderBottom: "1px solid #E2E8F0" }}>
                    {["#", d("boothNumber"), d("locality"), d("voters"), d("voted"), d("turnoutPct"), d("remaining"), d("leadTrailing"), d("actions")].map(h => (
                      <th key={h} style={{ padding: "8px 10px", color: "#64748B", fontWeight: "600", fontSize: "11px", textAlign: "left", whiteSpace: "nowrap" }}>{h}</th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  {pagedBooths.length === 0 && (
                    <tr><td colSpan={9} style={{ padding: "30px", textAlign: "center", color: "#94A3B8" }}>{d("noBooths")}</td></tr>
                  )}
                  {pagedBooths.map((b, idx) => {
                    const turnPct = parseFloat(pct(b.marked, b.totalVoters));
                    const remaining = b.totalVoters - b.marked;
                    const ownVotes = b.parties?.[OWN_PARTY] || 0;
                    const otherMax = Math.max(0, ...Object.entries(b.parties || {}).filter(([p]) => p !== OWN_PARTY && p !== "DidNotVote" && p !== "NOTA").map(([, c]) => c));
                    const diff = ownVotes - otherMax;
                    const hasData = b.marked > 0;
                    const leadColor = !hasData ? "#94A3B8" : diff > 0 ? "#059669" : diff < -20 ? "#EF4444" : "#F59E0B";
                    const leadBg   = !hasData ? "#F1F5F9" : diff > 0 ? "#DCFCE7" : diff < -20 ? "#FEE2E2" : "#FEF3C7";
                    const boothIncidents = incidents.filter(i => i.boothId === b.boothId && i.status === "open").length;

                    return (
                      <tr key={b.boothId} style={{ borderBottom: "1px solid #F8FAFC" }}>
                        <td style={{ padding: "8px 10px", color: "#94A3B8" }}>{(boothPage - 1) * BOOTH_PER_PAGE + idx + 1}</td>
                        <td style={{ padding: "8px 10px", fontWeight: "700", color: "#0F172A" }}>{b.boothNumber}</td>
                        <td style={{ padding: "8px 10px", maxWidth: "160px" }}>
                          <div style={{ fontWeight: "600", color: "#0F172A", whiteSpace: "nowrap", overflow: "hidden", textOverflow: "ellipsis", fontSize: "12px" }}>{b.name}</div>
                          <div style={{ fontSize: "10px", fontWeight: "600", color: "#0284C7", marginTop: "1px", textTransform: "uppercase", letterSpacing: "0.03em", whiteSpace: "nowrap", overflow: "hidden", textOverflow: "ellipsis" }}>{b.locality}</div>
                        </td>
                        <td style={{ padding: "8px 10px", color: "#475569" }}>{b.totalVoters.toLocaleString()}</td>
                        <td style={{ padding: "8px 10px", fontWeight: "700", color: "#0F172A" }}>{b.marked.toLocaleString()}</td>
                        <td style={{ padding: "8px 10px" }}>
                          <div style={{ fontWeight: "700", color: turnPct >= 50 ? "#059669" : turnPct >= 30 ? "#D97706" : "#EF4444" }}>{turnPct}%</div>
                          <div style={{ height: "3px", backgroundColor: "#E2E8F0", borderRadius: "99px", marginTop: "3px", overflow: "hidden", width: "60px" }}>
                            <div style={{ height: "100%", width: `${turnPct}%`, backgroundColor: turnPct >= 50 ? "#059669" : turnPct >= 30 ? "#F59E0B" : "#EF4444", borderRadius: "99px" }} />
                          </div>
                        </td>
                        <td style={{ padding: "8px 10px", color: "#64748B" }}>{remaining.toLocaleString()}</td>
                        <td style={{ padding: "8px 10px" }}>
                          {hasData ? (
                            <span style={{ fontSize: "11px", fontWeight: "700", color: leadColor, backgroundColor: leadBg, padding: "2px 7px", borderRadius: "5px", whiteSpace: "nowrap" }}>
                              {diff >= 0 ? "+" : ""}{diff} {diff >= 0 ? d("lead") : d("trail")}
                            </span>
                          ) : (
                            <span style={{ fontSize: "11px", color: "#94A3B8" }}>{d("noData")}</span>
                          )}
                          {boothIncidents > 0 && (
                            <span style={{ marginLeft: "4px", fontSize: "10px", fontWeight: "700", color: "#EF4444", backgroundColor: "#FEE2E2", padding: "1px 5px", borderRadius: "4px" }}>{boothIncidents}!</span>
                          )}
                        </td>
                        <td style={{ padding: "8px 10px" }}>
                          <button onClick={() => setVoterModal(b)}
                            style={{ padding: "4px 10px", border: "1px solid #E2E8F0", borderRadius: "6px", background: "#fff", color: "#0F172A", cursor: "pointer", fontSize: "11px", fontWeight: "600" }}>
                            View
                          </button>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>

            {/* Table pagination */}
            <div style={{ padding: "10px 16px", borderTop: "1px solid #F1F5F9", display: "flex", alignItems: "center", justifyContent: "space-between", fontSize: "12px", color: "#64748B" }}>
              <span>{d("showing")} {Math.min((boothPage - 1) * BOOTH_PER_PAGE + 1, filteredBooths.length)}–{Math.min(boothPage * BOOTH_PER_PAGE, filteredBooths.length)} {d("of")} {filteredBooths.length} {d("booths")}</span>
              <div style={{ display: "flex", gap: "4px" }}>
                <button onClick={() => setBoothPage(p => Math.max(1, p - 1))} disabled={boothPage <= 1}
                  style={{ padding: "3px 8px", border: "1px solid #E2E8F0", borderRadius: "5px", background: "#fff", cursor: "pointer", opacity: boothPage <= 1 ? 0.4 : 1 }}>
                  <ChevronLeft style={{ width: "12px", height: "12px" }} />
                </button>
                {Array.from({ length: Math.min(5, totalPages) }, (_, i) => {
                  const pg = boothPage <= 3 ? i + 1 : boothPage - 2 + i;
                  if (pg < 1 || pg > totalPages) return null;
                  return <button key={pg} onClick={() => setBoothPage(pg)} style={{ padding: "3px 8px", border: "1px solid #E2E8F0", borderRadius: "5px", background: boothPage === pg ? "#0F172A" : "#fff", color: boothPage === pg ? "#fff" : "#0F172A", cursor: "pointer", fontSize: "12px" }}>{pg}</button>;
                })}
                <button onClick={() => setBoothPage(p => Math.min(totalPages, p + 1))} disabled={boothPage >= totalPages}
                  style={{ padding: "3px 8px", border: "1px solid #E2E8F0", borderRadius: "5px", background: "#fff", cursor: "pointer", opacity: boothPage >= totalPages ? 0.4 : 1 }}>
                  <ChevronRight style={{ width: "12px", height: "12px" }} />
                </button>
              </div>
            </div>
          </div>

          {/* RIGHT: Charts — alignSelf start so it doesn't stretch to booth table height */}
          <div style={{ display: "flex", flexDirection: "column", gap: "14px", alignSelf: "start" }}>

            {/* Turnout Progress — always show chart, data fills in live */}
            <div style={{ backgroundColor: "#fff", borderRadius: "12px", border: "1px solid #E2E8F0", padding: "14px 16px" }}>
              <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", marginBottom: "10px" }}>
                <span style={{ fontSize: "13px", fontWeight: "700", color: "#0F172A" }}>{d("turnoutProgress")}</span>
                <div style={{ display: "flex", gap: "10px", fontSize: "10px", color: "#64748B" }}>
                  <span style={{ display: "flex", alignItems: "center", gap: "3px" }}><span style={{ width: "10px", height: "2px", backgroundColor: "#0284C7", display: "inline-block" }} />{d("turnoutPct")}</span>
                  <span style={{ display: "flex", alignItems: "center", gap: "3px" }}><span style={{ width: "10px", height: "2px", backgroundColor: "#94A3B8", borderTop: "2px dashed #94A3B8", display: "inline-block" }} />{d("target")}</span>
                </div>
              </div>
              <TurnoutChart history={history} totalVoters={totalVoters} />
            </div>

            {/* Party Position */}
            <div style={{ backgroundColor: "#fff", borderRadius: "12px", border: "1px solid #E2E8F0", padding: "14px 16px" }}>
              <div style={{ fontSize: "13px", fontWeight: "700", color: "#0F172A", marginBottom: "10px" }}>
                {d("partyPosition")}
                {totalMarked > 0 && <span style={{ fontSize: "11px", color: "#64748B", fontWeight: "400", marginLeft: "6px" }}>({totalMarked.toLocaleString()} {d("voted")})</span>}
              </div>
              {(() => {
                const noData = totalMarked === 0;
                // When no votes: show fixed party list greyed out
                const displayParties = noData
                  ? ["AAP", "BJP", "SAD", "Congress", "INLD", "BSP"].map(p => [p, 0])
                  : Object.entries(partyTotals).filter(([p]) => p !== "DidNotVote").sort(([, a], [, b]) => b - a).slice(0, 6);
                return (
                  <>
                    {/* Stacked bar — grey placeholder when no data */}
                    <div style={{ height: "12px", borderRadius: "6px", overflow: "hidden", display: "flex", marginBottom: "14px", backgroundColor: "#F1F5F9" }}>
                      {!noData && displayParties.map(([party, cnt]) => (
                        <div key={party} title={`${party}: ${cnt}`}
                          style={{ height: "100%", width: `${cnt / totalMarked * 100}%`, backgroundColor: PARTY_COLORS[party] || "#94A3B8" }} />
                      ))}
                    </div>
                    {/* Party rows */}
                    <div style={{ display: "flex", flexDirection: "column", gap: "8px" }}>
                      {displayParties.map(([party, cnt]) => (
                        <div key={party} style={{ display: "flex", alignItems: "center", gap: "8px", opacity: noData ? 0.45 : 1 }}>
                          <span style={{ width: "9px", height: "9px", borderRadius: "50%", backgroundColor: noData ? "#CBD5E1" : (PARTY_COLORS[party] || "#94A3B8"), flexShrink: 0 }} />
                          <span style={{ fontSize: "12px", fontWeight: "600", color: noData ? "#94A3B8" : "#0F172A", width: "56px" }}>{party}</span>
                          <div style={{ flex: 1, height: "6px", backgroundColor: "#F1F5F9", borderRadius: "3px", overflow: "hidden" }}>
                            <div style={{ height: "100%", width: noData ? "0%" : `${cnt / totalMarked * 100}%`, backgroundColor: PARTY_COLORS[party] || "#94A3B8", borderRadius: "3px", transition: "width 0.6s ease" }} />
                          </div>
                          <span style={{ fontSize: "11px", fontWeight: "700", color: noData ? "#CBD5E1" : "#0F172A", width: "30px", textAlign: "right" }}>{noData ? "—" : `${pct(cnt, totalMarked)}%`}</span>
                          <span style={{ fontSize: "11px", color: "#94A3B8", width: "24px", textAlign: "right" }}>{noData ? "0" : cnt}</span>
                        </div>
                      ))}
                    </div>
                    {noData && (
                      <div style={{ marginTop: "10px", fontSize: "11px", color: "#CBD5E1", textAlign: "center" }}>{d("waitingData")}</div>
                    )}
                  </>
                );
              })()}
            </div>

            {/* Booth Reporting Status — full width, bigger donut */}
            <div style={{ backgroundColor: "#fff", borderRadius: "12px", border: "1px solid #E2E8F0", padding: "16px" }}>
              <div style={{ fontSize: "13px", fontWeight: "700", color: "#0F172A", marginBottom: "14px" }}>{d("boothReporting")}</div>
              <div style={{ display: "flex", alignItems: "center", gap: "16px" }}>
                <DonutChart reported={reportedBooths} total={totalBooths} />
                <div style={{ flex: 1, display: "flex", flexDirection: "column", gap: "12px" }}>
                  <div style={{ display: "flex", alignItems: "center", gap: "10px" }}>
                    <span style={{ width: "12px", height: "12px", borderRadius: "50%", backgroundColor: "#22C55E", flexShrink: 0 }} />
                    <div style={{ flex: 1 }}>
                      <div style={{ display: "flex", justifyContent: "space-between" }}>
                        <span style={{ fontSize: "12px", color: "#334155" }}>{d("reported")}</span>
                        <span style={{ fontSize: "13px", fontWeight: "800", color: "#0F172A" }}>{reportedBooths} <span style={{ fontSize: "11px", fontWeight: "400", color: "#64748B" }}>({pct(reportedBooths, totalBooths)}%)</span></span>
                      </div>
                      <div style={{ height: "5px", backgroundColor: "#F1F5F9", borderRadius: "3px", marginTop: "4px", overflow: "hidden" }}>
                        <div style={{ height: "100%", width: `${pct(reportedBooths, totalBooths)}%`, backgroundColor: "#22C55E", borderRadius: "3px", transition: "width 0.6s ease" }} />
                      </div>
                    </div>
                  </div>
                  <div style={{ display: "flex", alignItems: "center", gap: "10px" }}>
                    <span style={{ width: "12px", height: "12px", borderRadius: "50%", backgroundColor: "#FCA5A5", flexShrink: 0 }} />
                    <div style={{ flex: 1 }}>
                      <div style={{ display: "flex", justifyContent: "space-between" }}>
                        <span style={{ fontSize: "12px", color: "#334155" }}>{d("pending")}</span>
                        <span style={{ fontSize: "13px", fontWeight: "800", color: "#0F172A" }}>{pendingBooths} <span style={{ fontSize: "11px", fontWeight: "400", color: "#64748B" }}>({pct(pendingBooths, totalBooths)}%)</span></span>
                      </div>
                      <div style={{ height: "5px", backgroundColor: "#F1F5F9", borderRadius: "3px", marginTop: "4px", overflow: "hidden" }}>
                        <div style={{ height: "100%", width: `${pct(pendingBooths, totalBooths)}%`, backgroundColor: "#FCA5A5", borderRadius: "3px", transition: "width 0.6s ease" }} />
                      </div>
                    </div>
                  </div>
                </div>
              </div>
            </div>

          </div>
        </div>

        {/* ── Bottom row: 3 panels ── */}
        <div style={{ display: "grid", gridTemplateColumns: isMobile ? "1fr" : "repeat(3, 1fr)", gap: "14px" }}>

          {/* Recent Booth Updates */}
          <div style={{ backgroundColor: "#fff", borderRadius: "12px", border: "1px solid #E2E8F0", overflow: "hidden" }}>
            <div style={{ padding: "12px 16px", borderBottom: "1px solid #F1F5F9", display: "flex", alignItems: "center", justifyContent: "space-between" }}>
              <span style={{ fontSize: "13px", fontWeight: "700", color: "#0F172A" }}>{d("recentVotes")}</span>
            </div>
            <table style={{ width: "100%", borderCollapse: "collapse", fontSize: "11px" }}>
              <thead>
                <tr style={{ backgroundColor: "#F8FAFC" }}>
                  {[d("time"), d("voter"), d("party"), d("by")].map(h => (
                    <th key={h} style={{ padding: "6px 10px", color: "#64748B", fontWeight: "600", textAlign: "left" }}>{h}</th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {recentVotes.length === 0 && <tr><td colSpan={4} style={{ padding: "20px", textAlign: "center", color: "#94A3B8" }}>{d("noVotesYet")}</td></tr>}
                {recentVotes.slice(0, 8).map(rv => (
                  <tr key={rv.id} style={{ borderBottom: "1px solid #F8FAFC" }}>
                    <td style={{ padding: "7px 10px", color: "#94A3B8" }}>{fmt(rv.markedAt)}</td>
                    <td style={{ padding: "7px 10px", color: "#0F172A", fontWeight: "600" }}>
                      {voterDisplayName(rv.voter, langCode)}
                    </td>
                    <td style={{ padding: "7px 10px" }}>
                      <span style={{ fontWeight: "700", color: PARTY_COLORS[rv.actualParty] || "#64748B" }}>{rv.actualParty}</span>
                    </td>
                    <td style={{ padding: "7px 10px", color: "#64748B" }}>
                      {rv.marker?.firstName}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          {/* Booths Needing Attention */}
          <div style={{ backgroundColor: "#fff", borderRadius: "12px", border: "1px solid #E2E8F0", overflow: "hidden" }}>
            <div style={{ padding: "12px 16px", borderBottom: "1px solid #F1F5F9", display: "flex", alignItems: "center", justifyContent: "space-between" }}>
              <span style={{ fontSize: "13px", fontWeight: "700", color: "#0F172A" }}>{d("boothsAttention")}</span>
              {needsAttention.length > 0 && (
                <span style={{ fontSize: "11px", fontWeight: "700", color: "#EF4444", backgroundColor: "#FEE2E2", padding: "2px 8px", borderRadius: "99px" }}>
                  {needsAttention.length} flagged
                </span>
              )}
            </div>

            {needsAttention.length === 0 ? (
              <div style={{ padding: "28px 16px", textAlign: "center" }}>
                <div style={{ width: "36px", height: "36px", borderRadius: "50%", backgroundColor: "#DCFCE7", display: "flex", alignItems: "center", justifyContent: "center", margin: "0 auto 10px" }}>
                  <CheckCircle style={{ width: "18px", height: "18px", color: "#10B981" }} />
                </div>
                <div style={{ fontSize: "13px", fontWeight: "600", color: "#10B981" }}>{d("allBoothsLookGood")}</div>
                <div style={{ fontSize: "11px", color: "#94A3B8", marginTop: "3px" }}>{d("noIncidents")}</div>
              </div>
            ) : (
              <table style={{ width: "100%", borderCollapse: "collapse", fontSize: "11px" }}>
                <thead>
                  <tr style={{ backgroundColor: "#F8FAFC" }}>
                    {[d("boothNumber"), d("issue") || "Issue", d("turnoutPct")].map(h => (
                      <th key={h} style={{ padding: "6px 10px", color: "#64748B", fontWeight: "600", textAlign: "left" }}>{h}</th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  {needsAttention.slice(0, 8).map(b => {
                    const hasIncident = boothsWithOpenIncidents.has(String(b.boothId));
                    const isLowTurnout = b.marked > 0 && b.marked / b.totalVoters < 0.2;
                    const issue = hasIncident ? "Open incident" : `Low turnout (${pct(b.marked, b.totalVoters)}%)`;
                    const issueColor = hasIncident ? "#EF4444" : "#F59E0B";
                    return (
                      <tr key={b.boothId} style={{ borderBottom: "1px solid #F8FAFC" }}>
                        <td style={{ padding: "7px 10px" }}>
                          <div style={{ fontWeight: "700", color: "#0F172A", fontSize: "12px" }}>{b.boothNumber}</div>
                          <div style={{ fontSize: "10px", color: "#94A3B8" }}>{b.name}</div>
                        </td>
                        <td style={{ padding: "7px 10px" }}>
                          <span style={{ display: "inline-flex", alignItems: "center", gap: "4px", color: issueColor, fontSize: "11px", fontWeight: "600" }}>
                            <AlertTriangle style={{ width: "11px", height: "11px", flexShrink: 0 }} />
                            {issue}
                          </span>
                        </td>
                        <td style={{ padding: "7px 10px", color: "#64748B", fontWeight: "600" }}>{pct(b.marked, b.totalVoters)}%</td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            )}
          </div>

          {/* Latest Incidents */}
          <div style={{ backgroundColor: "#fff", borderRadius: "12px", border: "1px solid #E2E8F0", overflow: "hidden" }}>
            <div style={{ padding: "12px 16px", borderBottom: "1px solid #F1F5F9", display: "flex", alignItems: "center", justifyContent: "space-between" }}>
              <span style={{ fontSize: "13px", fontWeight: "700", color: "#0F172A" }}>{d("latestIncidents")}</span>
              <button onClick={() => setIncidentModal(true)}
                style={{ display: "inline-flex", alignItems: "center", gap: "4px", border: "none", background: "none", fontSize: "11px", fontWeight: "600", color: "#EF4444", cursor: "pointer" }}>
                <Plus style={{ width: "12px", height: "12px" }} /> {d("report")}
              </button>
            </div>
            <table style={{ width: "100%", borderCollapse: "collapse", fontSize: "11px" }}>
              <thead>
                <tr style={{ backgroundColor: "#F8FAFC" }}>
                  {[d("time"), d("boothNumber"), d("incidentType"), d("status") || "Status"].map(h => (
                    <th key={h} style={{ padding: "6px 10px", color: "#64748B", fontWeight: "600", textAlign: "left" }}>{h}</th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {incidents.length === 0 && <tr><td colSpan={4} style={{ padding: "20px", textAlign: "center", color: "#94A3B8" }}>{d("noIncidents")}</td></tr>}
                {incidents.slice(0, 8).map(inc => (
                  <tr key={inc.id} style={{ borderBottom: "1px solid #F8FAFC", cursor: "pointer" }}
                    onClick={() => resolveIncident(inc)}>
                    <td style={{ padding: "7px 10px", color: "#94A3B8" }}>{fmt(inc.createdAt)}</td>
                    <td style={{ padding: "7px 10px", fontWeight: "700", color: "#0F172A" }}>{inc.booth?.boothNumber || "—"}</td>
                    <td style={{ padding: "7px 10px", color: "#475569" }}>{INCIDENT_TYPE_LABELS[inc.type] || inc.type}</td>
                    <td style={{ padding: "7px 10px" }}><IncidentBadge status={inc.status} /></td>
                  </tr>
                ))}
              </tbody>
            </table>
            <div style={{ padding: "8px 12px", fontSize: "10px", color: "#94A3B8", borderTop: "1px solid #F1F5F9" }}>
              {d("clickToToggle")}
            </div>
          </div>

        </div>
      </div>

      {/* Modals */}
      {voterModal && (
        <VoterCallModal voteDayId={activeDay.id} booth={voterModal} onClose={() => setVoterModal(null)} />
      )}
      {incidentModal && (
        <ReportIncidentModal
          voteDayId={activeDay.id}
          booths={booths}
          onClose={() => setIncidentModal(false)}
          onCreated={inc => { setIncidents(p => [inc, ...p]); }}
        />
      )}
    </div>
  );
}
