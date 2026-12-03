"use client";

import React, { useState, useEffect, useCallback, useRef } from "react";
import Link from "next/link";
import { votersApi, boothsApi, notificationsApi, voteDayApi, shiftsApi, tasksApi, timesheetsApi, meetingsApi, checkinsApi, surveysApi } from "@/lib/api";
import { useLayout } from "@/context/LayoutContext";
import { useLanguage } from "@/context/LanguageContext";
import { voterDisplayName } from "@/lib/voterName";
import {
  RefreshCw, Bell, MapPin, Building2, AlertCircle,
  Clock, TrendingUp, Activity, Vote, CheckCircle, ChevronDown, ChevronRight, Plus, X, Search, ArrowLeft,
} from "lucide-react";
import { CONSTITUENCY } from "@/config/constituency";

const PARTY_SIDES = [
  { value: "BJP",      label: "BJP",      color: "#E65100" },
  { value: "AAP",      label: "AAP",      color: "#003087" },
  { value: "SAD",      label: "SAD",      color: "#1a237e" },
  { value: "Congress", label: "INC",      color: "#138808" },
  { value: "INLD",     label: "INLD",     color: "#1B5E20" },
  { value: "BSP",      label: "BSP",      color: "#1565C0" },
  { value: "Other",    label: "Other",    color: "#546E7A" },
  { value: "Swing",    label: "Swing",    color: "#B45309" },
];

const ACTUAL_PARTIES = [
  { value: "BJP",        label: "BJP",          color: "#E65100" },
  { value: "AAP",        label: "AAP",          color: "#003087" },
  { value: "SAD",        label: "SAD",          color: "#1a237e" },
  { value: "Congress",   label: "INC",          color: "#138808" },
  { value: "INLD",       label: "INLD",         color: "#1B5E20" },
  { value: "BSP",        label: "BSP",          color: "#1565C0" },
  { value: "Other",      label: "Other",        color: "#546E7A" },
  { value: "NOTA",       label: "NOTA",         color: "#6B7280" },
  { value: "DidNotVote", label: "Did Not Vote", color: "#9CA3AF" },
];

const PARTY_COLOR = {
  BJP: "#E65100", AAP: "#003087", SAD: "#1a237e",
  Congress: "#138808", INLD: "#1B5E20", BSP: "#1565C0",
  Other: "#546E7A", NOTA: "#6B7280", DidNotVote: "#9CA3AF",
  Swing: "#B45309",
};

const REFRESH_INTERVAL = 30_000;

function computeCountdown(dateStr) {
  if (!dateStr) return null;
  const target = new Date(dateStr + "T00:00:00");
  const now = new Date();
  now.setHours(0, 0, 0, 0);
  const diff = target - now;
  if (diff < 0) return null;
  if (diff === 0) return { days: 0, hours: 0, minutes: 0, isToday: true };
  const days = Math.floor(diff / (1000 * 60 * 60 * 24));
  const hours = Math.floor((diff % (1000 * 60 * 60 * 24)) / (1000 * 60 * 60));
  const minutes = Math.floor((diff % (1000 * 60 * 60)) / (1000 * 60));
  return { days, hours, minutes, isToday: days === 0 };
}

function fmtDate(dateStr) {
  if (!dateStr) return "";
  return new Date(dateStr + "T00:00:00").toLocaleDateString(undefined, {
    day: "numeric", month: "short", year: "numeric",
  });
}

// ── Create Vote Day Modal ─────────────────────────────────────────────────────
function CreateVoteDayModal({ onClose, onCreate }) {
  const [title,   setTitle]   = useState("");
  const [date,    setDate]    = useState("");
  const [saving,  setSaving]  = useState(false);
  const [err,     setErr]     = useState("");

  const submit = async (e) => {
    e.preventDefault();
    if (!title.trim()) { setErr("Title is required"); return; }
    if (!date)          { setErr("Date is required");  return; }
    setSaving(true);
    try {
      const res = await voteDayApi.create({ title: title.trim(), date });
      if (!res.success) throw new Error(res.message);
      onCreate(res.data?.voteDay);
    } catch (ex) {
      setErr(ex.message || "Failed to create vote day");
    } finally {
      setSaving(false);
    }
  };

  return (
    <div style={{ position: "fixed", inset: 0, zIndex: 1000, backgroundColor: "rgba(0,0,0,0.45)", display: "flex", alignItems: "center", justifyContent: "center" }} onClick={onClose}>
      <div style={{ backgroundColor: "#fff", borderRadius: "16px", padding: "28px 28px 24px", width: "420px", maxWidth: "92vw", boxShadow: "0 24px 48px rgba(0,0,0,0.18)" }} onClick={e => e.stopPropagation()}>
        <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", marginBottom: "20px" }}>
          <div style={{ display: "flex", alignItems: "center", gap: "10px" }}>
            <Vote style={{ width: "18px", height: "18px", color: "#1D4ED8" }} />
            <span style={{ fontSize: "16px", fontWeight: "700", color: "#111827" }}>Create Vote Day</span>
          </div>
          <button onClick={onClose} style={{ border: "none", background: "none", cursor: "pointer", padding: "4px", borderRadius: "6px", color: "#9CA3AF" }}>
            <X style={{ width: "16px", height: "16px" }} />
          </button>
        </div>

        <form onSubmit={submit}>
          <label style={{ display: "block", marginBottom: "14px" }}>
            <span style={{ display: "block", fontSize: "12px", fontWeight: "600", color: "#374151", marginBottom: "6px" }}>Event Title</span>
            <input
              type="text"
              value={title}
              onChange={e => setTitle(e.target.value)}
              placeholder="e.g. Punjab Assembly Elections 2027"
              autoFocus
              style={{ width: "100%", boxSizing: "border-box", border: "1px solid #D1D5DB", borderRadius: "8px", padding: "9px 12px", fontSize: "14px", outline: "none" }}
            />
          </label>
          <label style={{ display: "block", marginBottom: "20px" }}>
            <span style={{ display: "block", fontSize: "12px", fontWeight: "600", color: "#374151", marginBottom: "6px" }}>Election Date</span>
            <input
              type="date"
              value={date}
              onChange={e => setDate(e.target.value)}
              style={{ width: "100%", boxSizing: "border-box", border: "1px solid #D1D5DB", borderRadius: "8px", padding: "9px 12px", fontSize: "14px", outline: "none" }}
            />
          </label>
          {err && <p style={{ margin: "0 0 12px", fontSize: "13px", color: "#D92D20" }}>{err}</p>}
          <div style={{ display: "flex", gap: "10px", justifyContent: "flex-end" }}>
            <button type="button" onClick={onClose} style={{ padding: "8px 16px", borderRadius: "8px", border: "1px solid #E5E7EB", background: "#fff", cursor: "pointer", fontSize: "13px", fontWeight: "500" }}>Cancel</button>
            <button type="submit" disabled={saving} style={{ padding: "8px 18px", borderRadius: "8px", border: "none", background: saving ? "#93C5FD" : "#1D4ED8", color: "#fff", cursor: saving ? "not-allowed" : "pointer", fontSize: "13px", fontWeight: "600" }}>
              {saving ? "Creating…" : "Create Vote Day"}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}

// ── Party chips helper ────────────────────────────────────────────────────────
const PARTY_LABELS = { Congress: "INC", DidNotVote: "DNV" };
const PARTY_ORDER  = ["BJP","AAP","SAD","Congress","INLD","BSP","Other","NOTA","DidNotVote"];

function PartyChips({ parties, compact = false, emptyLabel = "—" }) {
  const items = PARTY_ORDER
    .map(p => ({ p, c: parties[p] || 0, color: PARTY_COLOR[p] }))
    .filter(x => x.c > 0);
  if (items.length === 0) return <span style={{ fontSize: "11px", color: "#9CA3AF", fontStyle: emptyLabel !== "—" ? "italic" : "normal" }}>{emptyLabel}</span>;
  return (
    <div style={{ display: "flex", flexWrap: "wrap", gap: compact ? "3px" : "4px" }}>
      {items.map(({ p, c, color }) => (
        <span key={p} style={{ display: "inline-flex", alignItems: "center", gap: "3px", backgroundColor: `${color}18`, border: `1px solid ${color}50`, borderRadius: "5px", padding: compact ? "1px 5px" : "2px 7px", fontSize: compact ? "10px" : "11px", fontWeight: "700", color }}>
          <span style={{ width: "4px", height: "4px", borderRadius: "50%", backgroundColor: color, flexShrink: 0, display: "inline-block" }} />
          {PARTY_LABELS[p] || p} {c}
        </span>
      ))}
    </div>
  );
}

// ── Locality view modal (center modal, drill-down: localities → booths → voters)
function LocalityViewModal({ byBooth, voteDayId, onClose }) {
  const [level,         setLevel]         = useState("localities");
  const [selLocality,   setSelLocality]   = useState(null);
  const [selBooth,      setSelBooth]      = useState(null);
  const [searchQuery,   setSearchQuery]   = useState("");
  const [voters,        setVoters]        = useState([]);
  const [votersLoading, setVotersLoading] = useState(false);
  const [votersHasMore, setVotersHasMore] = useState(false);
  const [votersPage,    setVotersPage]    = useState(1);

  // Group booths into localities
  const localityMap = {};
  (byBooth || []).forEach(b => {
    const key = b.localityId || b.locality || "Unknown";
    if (!localityMap[key]) localityMap[key] = { id: key, name: b.locality || "Unknown", booths: [] };
    localityMap[key].booths.push(b);
  });
  const localities = Object.values(localityMap).map(loc => {
    const total = loc.booths.reduce((s, b) => s + (b.totalVoters || 0), 0);
    const marked = loc.booths.reduce((s, b) => s + (b.marked || 0), 0);
    const parties = {}, expected = {};
    loc.booths.forEach(b => {
      Object.entries(b.parties         || {}).forEach(([p, c]) => { parties[p]  = (parties[p]  || 0) + c; });
      Object.entries(b.expectedParties || {}).forEach(([p, c]) => { expected[p] = (expected[p] || 0) + c; });
    });
    return { ...loc, total, marked, pending: total - marked, parties, expected };
  }).sort((a, b) => b.marked - a.marked);

  const fetchVoters = async (booth, page = 1, append = false, search = "") => {
    setVotersLoading(true);
    try {
      const res = await voteDayApi.getVoters(voteDayId, {
        boothId: booth.boothId,
        page,
        limit: 50,
        search: search.trim() || undefined,
      });
      if (res.success) {
        setVoters(prev => append ? [...prev, ...(res.data?.voters ?? [])] : (res.data?.voters ?? []));
        setVotersHasMore(page < (res.data?.pages ?? 1));
      }
    } finally { setVotersLoading(false); }
  };

  const openLocality = (loc) => {
    setSelLocality(loc);
    setLevel("booths");
    setSearchQuery("");
  };

  const openBooth = (booth) => {
    setSelBooth(booth);
    setVoters([]);
    setVotersPage(1);
    setLevel("voters");
    setSearchQuery("");
    fetchVoters(booth, 1, false, "");
  };

  const goBack = () => {
    setSearchQuery("");
    if (level === "voters") {
      setLevel("booths");
      setVoters([]);
    } else {
      setLevel("localities");
      setSelLocality(null);
    }
  };

  const goToLocalities = () => {
    setSearchQuery("");
    setLevel("localities");
    setSelLocality(null);
    setSelBooth(null);
    setVoters([]);
  };

  const goToBooths = () => {
    setSearchQuery("");
    setLevel("booths");
    setSelBooth(null);
    setVoters([]);
  };

  const loadMoreVoters = () => {
    if (!votersHasMore || votersLoading) return;
    const next = votersPage + 1;
    setVotersPage(next);
    fetchVoters(selBooth, next, true, searchQuery);
  };

  const handleVoterSearch = (e) => {
    const val = e.target.value;
    setSearchQuery(val);
    setVotersPage(1);
    fetchVoters(selBooth, 1, false, val);
  };

  // Reusable card: live + survey rows with turnout bar
  const LocCard = ({ name, sub, pct, pending, total, marked, parties, expected, dnv, onClick }) => (
    <div
      onClick={onClick}
      style={{
        padding: "14px 20px",
        borderBottom: "1px solid #F3F4F6",
        cursor: "pointer",
        transition: "background-color 0.15s ease",
      }}
      onMouseEnter={e => e.currentTarget.style.backgroundColor = "#F9FAFB"}
      onMouseLeave={e => e.currentTarget.style.backgroundColor = "transparent"}
    >
      <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", marginBottom: "8px" }}>
        <div style={{ display: "flex", alignItems: "baseline", gap: "8px", minWidth: 0 }}>
          <span style={{ fontSize: "14px", fontWeight: "700", color: "#111827", whiteSpace: "nowrap", overflow: "hidden", textOverflow: "ellipsis" }}>
            {name}
          </span>
          {sub && <span style={{ fontSize: "11px", fontWeight: "500", color: "#6B7280", flexShrink: 0 }}>{sub}</span>}
        </div>
        <div style={{ display: "flex", alignItems: "center", gap: "12px", flexShrink: 0 }}>
          <span style={{ fontSize: "11px", color: "#6B7280" }}>
            Voted: <strong style={{ color: "#111827" }}>{marked}</strong>/{total}
          </span>
          <span style={{ fontSize: "11px", color: "#6B7280" }}>
            Pending: <strong style={{ color: pending > 0 ? "#D97706" : "#9CA3AF" }}>{pending}</strong>
          </span>
          <span style={{
            fontSize: "12px",
            fontWeight: "700",
            padding: "2px 8px",
            borderRadius: "6px",
            backgroundColor: pct > 70 ? "#ECFDF5" : pct > 40 ? "#FFFBEB" : "#F3F4F6",
            color: pct > 70 ? "#059669" : pct > 40 ? "#D97706" : "#4B5563"
          }}>
            {pct}%
          </span>
          <ChevronRight style={{ width: "16px", height: "16px", color: "#9CA3AF" }} />
        </div>
      </div>

      {/* Progress bar */}
      <div style={{ height: "4px", backgroundColor: "#F3F4F6", borderRadius: "99px", overflow: "hidden", marginBottom: "9px" }}>
        <div style={{ height: "100%", width: `${pct}%`, backgroundColor: pct > 70 ? "#059669" : pct > 40 ? "#D97706" : "#1D4ED8", borderRadius: "99px", transition: "width 0.3s ease" }} />
      </div>

      {/* LIVE & SURVEY rows */}
      <div style={{ display: "flex", flexDirection: "column", gap: "6px" }}>
        <div style={{ display: "flex", alignItems: "center", gap: "8px", flexWrap: "wrap" }}>
          <span style={{ fontSize: "9px", fontWeight: "800", color: "#059669", backgroundColor: "#ECFDF5", border: "1px solid #A7F3D0", borderRadius: "4px", padding: "1px 6px", flexShrink: 0 }}>
            LIVE
          </span>
          <PartyChips parties={parties} compact emptyLabel="No votes cast yet" />
          {dnv > 0 && <span style={{ fontSize: "10px", color: "#9CA3AF", flexShrink: 0, marginLeft: "4px" }}>Did Not Vote: {dnv}</span>}
        </div>
        <div style={{ display: "flex", alignItems: "center", gap: "8px", flexWrap: "wrap" }}>
          <span style={{ fontSize: "9px", fontWeight: "800", color: "#4B5563", backgroundColor: "#F3F4F6", border: "1px solid #E5E7EB", borderRadius: "4px", padding: "1px 6px", flexShrink: 0 }}>
            SURVEY
          </span>
          <PartyChips parties={expected} compact emptyLabel="No survey data recorded" />
        </div>
      </div>
    </div>
  );

  // Filtered lists for instant search
  const filteredLocalities = localities.filter(l =>
    !searchQuery || l.name.toLowerCase().includes(searchQuery.toLowerCase())
  );

  const filteredBooths = (selLocality?.booths || []).filter(b =>
    !searchQuery ||
    (b.name && b.name.toLowerCase().includes(searchQuery.toLowerCase())) ||
    String(b.boothNumber).includes(searchQuery)
  );

  return (
    <div
      style={{
        position: "fixed",
        inset: 0,
        zIndex: 1000,
        backgroundColor: "rgba(15, 23, 42, 0.55)",
        backdropFilter: "blur(4px)",
        display: "flex",
        alignItems: "center",
        justifyContent: "center",
        padding: "20px",
      }}
      onClick={onClose}
    >
      <div
        style={{
          backgroundColor: "#fff",
          borderRadius: "16px",
          width: "860px",
          minWidth: "640px",
          maxWidth: "94vw",
          height: "82vh",
          minHeight: "540px",
          maxHeight: "88vh",
          display: "flex",
          flexDirection: "column",
          boxShadow: "0 25px 60px -15px rgba(0,0,0,0.3), 0 0 0 1px rgba(0,0,0,0.06)",
          overflow: "hidden",
        }}
        onClick={e => e.stopPropagation()}
      >
        {/* Header */}
        <div style={{ padding: "16px 22px 14px", borderBottom: "1px solid #E5E7EB", flexShrink: 0, backgroundColor: "#FFFFFF" }}>
          <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", marginBottom: "12px" }}>
            <div style={{ display: "flex", alignItems: "center", gap: "10px", minWidth: 0 }}>
              {level !== "localities" && (
                <button
                  onClick={goBack}
                  style={{
                    border: "1px solid #E5E7EB",
                    background: "#F9FAFB",
                    cursor: "pointer",
                    padding: "5px 10px",
                    borderRadius: "8px",
                    color: "#374151",
                    fontSize: "12px",
                    fontWeight: "600",
                    display: "flex",
                    alignItems: "center",
                    gap: "5px",
                    flexShrink: 0,
                  }}
                >
                  <ArrowLeft style={{ width: "14px", height: "14px" }} />
                  Back
                </button>
              )}

              {/* Breadcrumbs */}
              <div style={{ display: "flex", alignItems: "center", gap: "6px", fontSize: "14px", fontWeight: "700", color: "#111827", minWidth: 0 }}>
                <span
                  onClick={level !== "localities" ? goToLocalities : undefined}
                  style={{
                    cursor: level !== "localities" ? "pointer" : "default",
                    color: level !== "localities" ? "#1D4ED8" : "#111827",
                    whiteSpace: "nowrap",
                  }}
                >
                  Localities ({localities.length})
                </span>
                {selLocality && (
                  <>
                    <span style={{ color: "#D1D5DB" }}>/</span>
                    <span
                      onClick={level === "voters" ? goToBooths : undefined}
                      style={{
                        cursor: level === "voters" ? "pointer" : "default",
                        color: level === "voters" ? "#1D4ED8" : "#111827",
                        whiteSpace: "nowrap",
                        overflow: "hidden",
                        textOverflow: "ellipsis",
                      }}
                    >
                      {selLocality.name}
                    </span>
                  </>
                )}
                {selBooth && (
                  <>
                    <span style={{ color: "#D1D5DB" }}>/</span>
                    <span style={{ color: "#111827", whiteSpace: "nowrap" }}>
                      Booth #{selBooth.boothNumber}
                    </span>
                  </>
                )}
              </div>
            </div>

            <button
              onClick={onClose}
              style={{
                border: "none",
                background: "#F3F4F6",
                cursor: "pointer",
                padding: "6px",
                borderRadius: "8px",
                color: "#6B7280",
                display: "flex",
                alignItems: "center",
                justifyContent: "center",
                flexShrink: 0,
              }}
            >
              <X style={{ width: "16px", height: "16px" }} />
            </button>
          </div>

          {/* Search bar inside header */}
          <div style={{ position: "relative" }}>
            <Search style={{ position: "absolute", left: "10px", top: "50%", transform: "translateY(-50%)", width: "14px", height: "14px", color: "#9CA3AF" }} />
            <input
              type="text"
              value={searchQuery}
              onChange={level === "voters" ? handleVoterSearch : (e) => setSearchQuery(e.target.value)}
              placeholder={
                level === "localities"
                  ? "Search locality by name…"
                  : level === "booths"
                  ? "Search booth by name or number…"
                  : "Search voter by name or EPIC number…"
              }
              style={{
                width: "100%",
                boxSizing: "border-box",
                padding: "8px 12px 8px 32px",
                fontSize: "13px",
                borderRadius: "8px",
                border: "1px solid #E5E7EB",
                backgroundColor: "#F9FAFB",
                outline: "none",
              }}
            />
            {searchQuery ? (
              <button
                onClick={() => {
                  setSearchQuery("");
                  if (level === "voters") fetchVoters(selBooth, 1, false, "");
                }}
                style={{
                  position: "absolute",
                  right: "8px",
                  top: "50%",
                  transform: "translateY(-50%)",
                  border: "none",
                  background: "transparent",
                  cursor: "pointer",
                  color: "#9CA3AF",
                  padding: "2px",
                }}
              >
                <X style={{ width: "13px", height: "13px" }} />
              </button>
            ) : null}
          </div>
        </div>

        {/* Scrollable content */}
        <div style={{ flex: 1, overflowY: "auto", minHeight: 0 }}>
          {/* ── Level 1: Localities ── */}
          {level === "localities" && (
            <>
              {filteredLocalities.length === 0 ? (
                <div style={{ padding: "48px 20px", textAlign: "center", color: "#9CA3AF", fontSize: "13px" }}>
                  {searchQuery ? `No localities matching "${searchQuery}"` : "No localities available"}
                </div>
              ) : (
                filteredLocalities.map(loc => {
                  const pct = loc.total > 0 ? Math.round((loc.marked / loc.total) * 100) : 0;
                  return (
                    <LocCard
                      key={loc.id || loc.name}
                      name={loc.name}
                      sub={`${loc.booths.length} booths · ${loc.total} voters`}
                      pct={pct}
                      pending={loc.pending}
                      total={loc.total}
                      marked={loc.marked}
                      parties={loc.parties}
                      expected={loc.expected}
                      dnv={loc.parties.DidNotVote || 0}
                      onClick={() => openLocality(loc)}
                    />
                  );
                })
              )}
            </>
          )}

          {/* ── Level 2: Booths inside selected Locality ── */}
          {level === "booths" && (
            <>
              {filteredBooths.length === 0 ? (
                <div style={{ padding: "48px 20px", textAlign: "center", color: "#9CA3AF", fontSize: "13px" }}>
                  {searchQuery ? `No booths matching "${searchQuery}"` : "No booths found in this locality"}
                </div>
              ) : (
                filteredBooths.map(b => {
                  const pct  = b.totalVoters > 0 ? Math.round((b.marked / b.totalVoters) * 100) : 0;
                  const pend = (b.totalVoters || 0) - (b.marked || 0);
                  return (
                    <LocCard
                      key={b.boothId}
                      name={b.name || `Booth #${b.boothNumber}`}
                      sub={`Booth #${b.boothNumber}`}
                      pct={pct}
                      pending={pend}
                      total={b.totalVoters || 0}
                      marked={b.marked || 0}
                      parties={b.parties         || {}}
                      expected={b.expectedParties || {}}
                      dnv={(b.parties || {}).DidNotVote || 0}
                      onClick={() => openBooth(b)}
                    />
                  );
                })
              )}
            </>
          )}

          {/* ── Level 3: Voters inside selected Booth ── */}
          {level === "voters" && (
            <>
              {/* Selected booth summary banner */}
              {selBooth && (
                <div style={{ padding: "12px 20px", backgroundColor: "#F9FAFB", borderBottom: "1px solid #E5E7EB", display: "flex", alignItems: "center", justifyContent: "space-between", flexWrap: "wrap", gap: "8px" }}>
                  <div>
                    <span style={{ fontSize: "13px", fontWeight: "700", color: "#111827" }}>
                      Booth #{selBooth.boothNumber} · {selBooth.name || "Booth"}
                    </span>
                  </div>
                  <div style={{ display: "flex", alignItems: "center", gap: "10px", fontSize: "12px" }}>
                    <span style={{ color: "#6B7280" }}>
                      Total: <strong>{selBooth.totalVoters || 0}</strong>
                    </span>
                    <span style={{ color: "#059669" }}>
                      Voted: <strong>{selBooth.marked || 0}</strong>
                    </span>
                    <span style={{ color: "#D97706" }}>
                      Pending: <strong>{(selBooth.totalVoters || 0) - (selBooth.marked || 0)}</strong>
                    </span>
                  </div>
                </div>
              )}

              {votersLoading && voters.length === 0 && (
                <div style={{ padding: "48px", textAlign: "center", color: "#9CA3AF", fontSize: "13px" }}>Loading voters…</div>
              )}

              {voters.map(v => {
                const name     = voterDisplayName(v, langCode);
                const expParty = v.expectedVoterSide;
                const actParty = v.actualVote?.actualParty;
                const expColor = expParty ? PARTY_COLOR[expParty] : null;
                const actColor = actParty ? PARTY_COLOR[actParty] : null;
                const matched  = expParty && actParty && expParty === actParty;
                const switched = expParty && actParty && expParty !== actParty;

                return (
                  <div key={v.id} style={{ padding: "12px 20px", borderBottom: "1px solid #F3F4F6", display: "flex", alignItems: "center", justifyContent: "space-between", gap: "16px" }}>
                    <div style={{ minWidth: 0 }}>
                      <div style={{ display: "flex", alignItems: "center", gap: "8px", marginBottom: "3px" }}>
                        <span style={{ fontSize: "13px", fontWeight: "600", color: "#111827" }}>{name || "—"}</span>
                        {v.age ? <span style={{ fontSize: "11px", color: "#9CA3AF" }}>{v.age}y</span> : null}
                        {v.gender ? <span style={{ fontSize: "11px", color: "#9CA3AF" }}>{v.gender}</span> : null}
                      </div>
                      <span style={{ fontSize: "11px", color: "#6B7280", fontFamily: "monospace" }}>{v.epicNumber || "No EPIC"}</span>
                    </div>

                    <div style={{ display: "flex", alignItems: "center", gap: "8px", flexShrink: 0 }}>
                      {/* Survey Predicted Party */}
                      <div style={{ display: "flex", alignItems: "center", gap: "4px" }}>
                        <span style={{ fontSize: "9px", fontWeight: "800", color: "#6B7280", backgroundColor: "#F3F4F6", borderRadius: "3px", padding: "1px 5px" }}>SURVEY</span>
                        {expParty ? (
                          <span style={{ fontSize: "11px", fontWeight: "700", color: expColor, backgroundColor: expColor + "15", border: `1px solid ${expColor}40`, borderRadius: "4px", padding: "1px 6px" }}>
                            {PARTY_LABELS[expParty] || expParty}
                          </span>
                        ) : (
                          <span style={{ fontSize: "11px", color: "#9CA3AF" }}>—</span>
                        )}
                      </div>

                      <span style={{ fontSize: "12px", color: "#D1D5DB" }}>→</span>

                      {/* Live Actual Vote */}
                      <div style={{ display: "flex", alignItems: "center", gap: "4px" }}>
                        <span style={{ fontSize: "9px", fontWeight: "800", color: "#059669", backgroundColor: "#ECFDF5", borderRadius: "3px", padding: "1px 5px" }}>LIVE</span>
                        {actParty ? (
                          <span style={{ fontSize: "11px", fontWeight: "700", color: actColor, backgroundColor: actColor + "15", border: `1px solid ${actColor}40`, borderRadius: "4px", padding: "1px 6px" }}>
                            {PARTY_LABELS[actParty] || actParty}
                          </span>
                        ) : (
                          <span style={{ fontSize: "11px", fontWeight: "600", color: "#D97706", backgroundColor: "#FFFBEB", border: "1px solid #FDE68A", borderRadius: "4px", padding: "1px 6px" }}>
                            Pending
                          </span>
                        )}
                      </div>

                      {/* Match Status */}
                      {matched && (
                        <span style={{ fontSize: "10px", fontWeight: "600", color: "#059669", backgroundColor: "#ECFDF5", border: "1px solid #A7F3D0", borderRadius: "4px", padding: "1px 6px" }}>
                          ✓ matched
                        </span>
                      )}
                      {switched && (
                        <span style={{ fontSize: "10px", fontWeight: "600", color: "#E11D48", backgroundColor: "#FFF1F2", border: "1px solid #FECDD3", borderRadius: "4px", padding: "1px 6px" }}>
                          ↗ switched
                        </span>
                      )}
                    </div>
                  </div>
                );
              })}

              {votersHasMore && (
                <button
                  onClick={loadMoreVoters}
                  disabled={votersLoading}
                  style={{
                    display: "block",
                    width: "100%",
                    padding: "13px",
                    border: "none",
                    borderTop: "1px solid #F3F4F6",
                    background: "#F9FAFB",
                    color: "#6B7280",
                    cursor: "pointer",
                    fontSize: "12px",
                    fontWeight: "600",
                  }}
                >
                  {votersLoading ? "Loading…" : "Load more voters"}
                </button>
              )}

              {!votersLoading && voters.length === 0 && (
                <div style={{ padding: "48px", textAlign: "center", color: "#9CA3AF", fontSize: "13px" }}>
                  {searchQuery ? `No voters found matching "${searchQuery}"` : "No voters recorded for this booth"}
                </div>
              )}
            </>
          )}
        </div>
      </div>
    </div>
  );
}

// ── Main dashboard ────────────────────────────────────────────────────────────
export default function SuperAdminDashboard() {
  const { isMobile } = useLayout();
  const { langCode } = useLanguage();
  const [voterStats,    setVoterStats]    = useState(null);
  const [boothStats,    setBoothStats]    = useState(null);
  const [notifications, setNotifications] = useState([]);
  const [loading,       setLoading]       = useState(true);
  const [refreshing,    setRefreshing]    = useState(false);
  const [lastUpdated,   setLastUpdated]   = useState(null);
  const [countdown,     setCountdown]     = useState(30);

  // Vote Day state
  const [voteDays,         setVoteDays]         = useState([]);
  const [activeVoteDay,    setActiveVoteDay]     = useState(null);
  const [voteStats,        setVoteStats]         = useState(null);
  const [showCreateModal,  setShowCreateModal]   = useState(false);
  const [localityTab,      setLocalityTab]       = useState(false);
  const [voteDayCountdown, setVoteDayCountdown]  = useState(null);
  const [statusUpdating,   setStatusUpdating]    = useState(false);

  const intervalRef    = useRef(null);
  const countdownRef   = useRef(null);
  const vdCountdownRef = useRef(null);

  const loadVoteDay = useCallback(async () => {
    const listRes = await voteDayApi.list();
    if (!listRes.success) return;
    const days = listRes.data?.voteDays ?? [];
    setVoteDays(days);

    const active = days.find(d => d.status === "active") ?? null;
    setActiveVoteDay(active);

    if (active) {
      const statsRes = await voteDayApi.getStats(active.id);
      if (statsRes.success) setVoteStats(statsRes.data ?? null);
    } else {
      setVoteStats(null);
    }

    // Compute countdown from nearest upcoming
    const upcoming = days.find(d => d.status === "upcoming");
    setVoteDayCountdown(upcoming ? computeCountdown(upcoming.date) : null);
  }, []);

  const load = useCallback(async (spinner = false) => {
    if (spinner) setRefreshing(true);
    const [statsRes, boothsRes, notifsRes] = await Promise.all([
      votersApi.areaStats(),
      boothsApi.list({ limit: 1000 }),
      notificationsApi.list(),
    ]);
    if (statsRes.success)  setVoterStats(statsRes.data);
    if (boothsRes.success) {
      const bs = boothsRes.data?.booths ?? [];
      setBoothStats({
        total:      bs.length,
        active:     bs.filter(b => b.status === "active").length,
        pending:    bs.filter(b => b.status === "setup_pending").length,
        localities: [...new Set(bs.map(b => b.localityId).filter(Boolean))].length,
      });
    }
    if (notifsRes.success) setNotifications(notifsRes.data?.notifications ?? []);
    await loadVoteDay();
    setLastUpdated(new Date());
    setCountdown(30);
    setLoading(false);
    if (spinner) setRefreshing(false);
  }, [loadVoteDay]);

  useEffect(() => {
    load(true);
    intervalRef.current = setInterval(() => load(false), REFRESH_INTERVAL);
    return () => clearInterval(intervalRef.current);
  }, [load]);

  useEffect(() => {
    countdownRef.current = setInterval(() => setCountdown(c => (c <= 1 ? 30 : c - 1)), 1000);
    return () => clearInterval(countdownRef.current);
  }, []);

  // Recompute vote day countdown every minute
  useEffect(() => {
    const recompute = () => {
      const upcoming = voteDays.find(d => d.status === "upcoming");
      setVoteDayCountdown(upcoming ? computeCountdown(upcoming.date) : null);
    };
    vdCountdownRef.current = setInterval(recompute, 60_000);
    return () => clearInterval(vdCountdownRef.current);
  }, [voteDays]);

  const handleCreate = (vd) => {
    if (!vd) return;
    setVoteDays(prev => [vd, ...prev]);
    setVoteDayCountdown(computeCountdown(vd.date));
    setShowCreateModal(false);
  };

  const handleActivate = async (id) => {
    setStatusUpdating(true);
    const res = await voteDayApi.setStatus(id, "active");
    if (res.success) await loadVoteDay();
    setStatusUpdating(false);
  };

  const handleComplete = async (id) => {
    setStatusUpdating(true);
    const res = await voteDayApi.setStatus(id, "completed");
    if (res.success) await loadVoteDay();
    setStatusUpdating(false);
  };

  // ── Derived expected party data ────────────────────────────────────────────
  const partyData    = voterStats?.partyBreakdown || [];
  const totalVoters  = voterStats?.totalVoters || 0;
  const knownCount   = partyData.filter(p => p.party).reduce((s, p) => s + (p.count || 0), 0);
  const noPartyCount = totalVoters > 0 ? Math.max(0, totalVoters - knownCount) : 0;

  const parties = [
    ...PARTY_SIDES.map(s => {
      const f = partyData.find(p => p.party === s.value);
      return { ...s, count: f?.count ?? 0 };
    }),
    { value: "NoParty", label: "No Party", color: "#98A2B3", count: noPartyCount },
  ];

  const barItems = [...parties].filter(p => p.value !== "NoParty").sort((a, b) => {
    if (a.value === "Swing") return 1;
    if (b.value === "Swing") return -1;
    if (a.value === "Other") return 1;
    if (b.value === "Other") return -1;
    return b.count - a.count;
  });
  const topParties   = [...parties].sort((a, b) => b.count - a.count).filter(p => p.count > 0);
  const partyMapped  = totalVoters - noPartyCount;
  const coveragePct  = totalVoters > 0 ? ((partyMapped / totalVoters) * 100).toFixed(1) : "0.0";
  const fmtTime      = lastUpdated?.toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" }) ?? "—";

  // ── Vote day derived ───────────────────────────────────────────────────────
  const newestVoteDay = voteDays[0] ?? null;
  const hasActiveOrCompleted = activeVoteDay || voteDays.some(d => d.status === "completed");
  const latestCompleted = voteDays.find(d => d.status === "completed") ?? null;
  const upcomingVoteDay = voteDays.find(d => d.status === "upcoming") ?? null;
  const displayedVoteDay = activeVoteDay ?? upcomingVoteDay ?? latestCompleted;

  // Actual vote party map
  const actualMap = {};
  (voteStats?.byParty ?? []).forEach(r => { actualMap[r.party] = r; });
  const totalMarked  = voteStats?.totalMarked ?? 0;
  const totalVtrs    = voteStats?.totalVoters ?? 0;
  const covPct       = totalVtrs > 0 ? Math.round((totalMarked / totalVtrs) * 100) : 0;
  const showLocality = !!(voteStats?.byBooth?.length);

  // ── Vote Day header control (compact & responsive) ────────────────────────
  const renderVoteDayControl = () => {
    if (activeVoteDay) {
      return (
        <div style={{
          display: "flex",
          alignItems: "center",
          gap: "6px",
          padding: "5px 8px 5px 10px",
          border: "1.5px solid #059669",
          borderRadius: "8px",
          backgroundColor: "#ECFDF5",
          flexWrap: "wrap",
          maxWidth: "100%",
        }}>
          <span style={{ width: "7px", height: "7px", borderRadius: "50%", backgroundColor: "#059669", flexShrink: 0, display: "inline-block" }} />
          <span style={{ fontSize: "12px", fontWeight: "700", color: "#065F46", maxWidth: isMobile ? "110px" : "150px", overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>{activeVoteDay.title}</span>
          <span style={{ fontSize: "10px", fontWeight: "700", color: "#059669", backgroundColor: "#D1FAE5", borderRadius: "4px", padding: "1px 6px" }}>LIVE</span>
          <button onClick={() => setShowCreateModal(true)} style={{ padding: "3px 8px", borderRadius: "5px", border: "1px solid #A7F3D0", background: "transparent", color: "#059669", cursor: "pointer", fontSize: "11px", fontWeight: "600" }}>+ New</button>
          <button onClick={() => !statusUpdating && handleComplete(activeVoteDay.id)} disabled={statusUpdating} style={{ padding: "4px 10px", borderRadius: "6px", border: "1px solid #D1D5DB", background: "#fff", color: "#6B7280", cursor: statusUpdating ? "not-allowed" : "pointer", fontSize: "11px", fontWeight: "600" }}>
            {statusUpdating ? "…" : "Complete"}
          </button>
        </div>
      );
    }
    if (upcomingVoteDay) {
      const cdwn    = voteDayCountdown;
      const isToday = cdwn?.isToday;
      return (
        <div style={{
          display: "flex",
          alignItems: "center",
          gap: "6px",
          padding: "5px 8px 5px 10px",
          border: `1px solid ${isToday ? "#1D4ED8" : "#E5E7EB"}`,
          borderRadius: "8px",
          backgroundColor: isToday ? "#EFF6FF" : "#F9FAFB",
          flexWrap: "wrap",
          maxWidth: "100%",
        }}>
          <Vote style={{ width: "12px", height: "12px", color: isToday ? "#1D4ED8" : "#9CA3AF", flexShrink: 0 }} />
          <span style={{ fontSize: "12px", fontWeight: "600", color: "#374151", maxWidth: isMobile ? "100px" : "140px", overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>{upcomingVoteDay.title}</span>
          {cdwn && !isToday && <span style={{ fontSize: "10px", fontWeight: "600", color: "#6B7280", backgroundColor: "#F3F4F6", borderRadius: "4px", padding: "1px 6px" }}>in {cdwn.days}d {cdwn.hours}h</span>}
          {isToday && <span style={{ fontSize: "10px", fontWeight: "700", color: "#D97706", backgroundColor: "#FEF3C7", borderRadius: "4px", padding: "1px 6px" }}>TODAY</span>}
          <button onClick={() => setShowCreateModal(true)} style={{ padding: "3px 7px", borderRadius: "5px", border: "1px solid #E5E7EB", background: "#fff", color: "#6B7280", cursor: "pointer", fontSize: "11px" }}>+ New</button>
          {isToday && (
            <button onClick={() => !statusUpdating && handleActivate(upcomingVoteDay.id)} disabled={statusUpdating} style={{ padding: "4px 10px", borderRadius: "6px", border: "none", background: statusUpdating ? "#86EFAC" : "#059669", color: "#fff", cursor: statusUpdating ? "not-allowed" : "pointer", fontSize: "11px", fontWeight: "700" }}>
              {statusUpdating ? "…" : "▶ Start"}
            </button>
          )}
        </div>
      );
    }
    if (latestCompleted) {
      return (
        <div style={{
          display: "flex",
          alignItems: "center",
          gap: "6px",
          padding: "5px 8px 5px 10px",
          border: "1px solid #E5E7EB",
          borderRadius: "8px",
          backgroundColor: "#F9FAFB",
          flexWrap: "wrap",
          maxWidth: "100%",
        }}>
          <CheckCircle style={{ width: "12px", height: "12px", color: "#9CA3AF", flexShrink: 0 }} />
          <span style={{ fontSize: "12px", fontWeight: "600", color: "#6B7280", maxWidth: isMobile ? "100px" : "130px", overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>{latestCompleted.title}</span>
          <span style={{ fontSize: "10px", color: "#9CA3AF", backgroundColor: "#F3F4F6", borderRadius: "4px", padding: "1px 6px" }}>Done</span>
          <button onClick={() => setShowCreateModal(true)} style={{ padding: "4px 10px", borderRadius: "6px", border: "none", background: "#1D4ED8", color: "#fff", cursor: "pointer", fontSize: "11px", fontWeight: "600" }}>+ New</button>
        </div>
      );
    }
    return (
      <button onClick={() => setShowCreateModal(true)} style={{ display: "flex", alignItems: "center", gap: "6px", padding: "6px 12px", borderRadius: "8px", border: "none", background: "#1D4ED8", color: "#fff", cursor: "pointer", fontSize: "12px", fontWeight: "600" }}>
        <Plus style={{ width: "13px", height: "13px" }} /> Vote Day
      </button>
    );
  };

  // ── Actual votes tile grid ─────────────────────────────────────────────────
  const renderActualTiles = () => {
    const main = ACTUAL_PARTIES.filter(p => p.value !== "NOTA" && p.value !== "DidNotVote");
    const strip = ACTUAL_PARTIES.filter(p => p.value === "NOTA" || p.value === "DidNotVote");
    return (
      <>
        <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fill, minmax(120px, 1fr))", gap: "10px", marginBottom: "10px" }}>
          {main.map(p => {
            const row    = actualMap[p.value];
            const actual = row?.actual ?? 0;
            const pct    = totalVtrs > 0 ? ((actual / totalVtrs) * 100).toFixed(1) : "0.0";
            const active = actual > 0;
            return (
              <div key={p.value} style={{ borderRadius: "10px", backgroundColor: active ? "#FAFAFA" : "#F8F9FA", border: "1px solid #EAECF0", borderTopColor: active ? p.color : "#E4E7EC", borderTopWidth: "4px", padding: "10px 12px 12px", opacity: active ? 1 : 0.45 }}>
                <div style={{ fontSize: "14px", fontWeight: "800", color: active ? "#182230" : "#98A2B3", marginBottom: "6px", display: "flex", alignItems: "center", gap: "6px" }}>
                  <span style={{ width: "8px", height: "8px", borderRadius: "50%", backgroundColor: p.color, flexShrink: 0, display: "inline-block" }} />
                  {p.label}
                </div>
                <div style={{ fontSize: "38px", fontWeight: "900", color: active ? "#021A32" : "#C0C7D0", lineHeight: 1, letterSpacing: "-0.03em" }}>{actual.toLocaleString()}</div>
                <div style={{ fontSize: "12px", color: "#98A2B3", marginTop: "4px", fontWeight: "700" }}>{active ? `${pct}%` : "—"}</div>
              </div>
            );
          })}
        </div>
        {/* NOTA / DidNotVote strip */}
        <div style={{ display: "flex", gap: "10px", marginBottom: "14px" }}>
          {strip.map(p => {
            const row = actualMap[p.value];
            const actual = row?.actual ?? 0;
            return (
              <div key={p.value} style={{ flex: 1, backgroundColor: "#F9FAFB", border: "1px solid #E5E7EB", borderRadius: "8px", padding: "8px 12px", display: "flex", justifyContent: "space-between", alignItems: "center" }}>
                <span style={{ fontSize: "12px", fontWeight: "600", color: "#6B7280" }}>{p.label}</span>
                <span style={{ fontSize: "16px", fontWeight: "800", color: "#374151" }}>{actual.toLocaleString()}</span>
              </div>
            );
          })}
        </div>
      </>
    );
  };

  // ── Expected tiles (compact) ───────────────────────────────────────────────
  const renderExpectedTiles = () => (
    <>
      <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fill, minmax(110px, 1fr))", gap: "8px", marginBottom: "10px" }}>
        {barItems.map(p => {
          const pct    = totalVoters > 0 ? ((p.count / totalVoters) * 100).toFixed(1) : "0.0";
          const active = p.count > 0;
          return (
            <div key={p.value} style={{ borderRadius: "8px", backgroundColor: active ? "#FAFAFA" : "#F8F9FA", border: "1px solid #EAECF0", borderTopColor: active ? p.color : "#E4E7EC", borderTopWidth: "3px", padding: "8px 10px 10px", opacity: active ? 1 : 0.45 }}>
              <div style={{ fontSize: "12px", fontWeight: "700", color: active ? "#374151" : "#98A2B3", marginBottom: "4px", display: "flex", alignItems: "center", gap: "5px" }}>
                <span style={{ width: "7px", height: "7px", borderRadius: "50%", backgroundColor: p.color, flexShrink: 0, display: "inline-block" }} />
                {p.label}
              </div>
              <div style={{ fontSize: "28px", fontWeight: "900", color: active ? "#021A32" : "#C0C7D0", lineHeight: 1, letterSpacing: "-0.03em" }}>{p.count.toLocaleString()}</div>
              <div style={{ fontSize: "11px", color: "#98A2B3", marginTop: "2px", fontWeight: "600" }}>{active ? `${pct}%` : "—"}</div>
            </div>
          );
        })}
      </div>
      {(() => {
        const noParty = parties.find(p => p.value === "NoParty");
        const zeroes  = parties.filter(p => p.count === 0 && p.value !== "NoParty");
        const strip   = [...(noParty ? [noParty] : []), ...zeroes];
        return strip.length > 0 ? (
          <div style={{ display: "flex", flexWrap: "wrap", gap: "4px 14px" }}>
            {strip.map(p => (
              <span key={p.value} style={{ display: "inline-flex", alignItems: "center", gap: "4px", fontSize: "11px", color: p.count > 0 ? "#667085" : "#C0C7D0" }}>
                <span style={{ width: "5px", height: "5px", borderRadius: "50%", backgroundColor: p.color, opacity: p.count > 0 ? 0.6 : 0.3, flexShrink: 0, display: "inline-block" }} />
                {p.label} · {p.count.toLocaleString()}
              </span>
            ))}
          </div>
        ) : null;
      })()}
    </>
  );

  return (
    <div style={{ padding: isMobile ? "14px 12px" : "24px 28px", fontFamily: "Inter, ui-sans-serif, system-ui, sans-serif", backgroundColor: "#F4F6F8", minHeight: "100vh" }}>

      {/* ── Header ──────────────────────────────────────────────────────────── */}
      <div style={{
        display: "flex",
        flexDirection: isMobile ? "column" : "row",
        alignItems: isMobile ? "stretch" : "flex-start",
        justifyContent: "space-between",
        gap: isMobile ? "12px" : "16px",
        marginBottom: isMobile ? "16px" : "20px",
      }}>
        <div style={{ minWidth: 0 }}>
          <h1 style={{
            margin: 0,
            fontSize: isMobile ? "18px" : "22px",
            fontWeight: "800",
            color: "#021A32",
            letterSpacing: "-0.02em",
            lineHeight: 1.25,
          }}>
            {CONSTITUENCY.pa.fullName} — Constituency Dashboard
          </h1>
          <p style={{ margin: "4px 0 0", fontSize: isMobile ? "12px" : "13px", color: "#667085" }}>
            {CONSTITUENCY.en.regionDesc} · Live voter data
          </p>
        </div>

        {/* Action controls row on top */}
        <div style={{
          display: "flex",
          alignItems: "center",
          gap: "8px",
          flexWrap: "wrap",
          justifyContent: isMobile ? "flex-start" : "flex-end",
        }}>
          {renderVoteDayControl()}
          <div style={{
            display: "flex",
            alignItems: "center",
            gap: "6px",
            padding: "6px 10px",
            border: "1px solid #E4E7EC",
            borderRadius: "8px",
            backgroundColor: "#fff",
            fontSize: "11px",
            color: "#667085",
            whiteSpace: "nowrap",
          }}>
            <span style={{ width: "7px", height: "7px", borderRadius: "50%", backgroundColor: refreshing ? "#F79009" : "#12B76A", flexShrink: 0, display: "inline-block" }} />
            {refreshing ? "Refreshing…" : isMobile ? `${countdown}s` : `Live · in ${countdown}s`}
          </div>
          <button
            onClick={() => load(true)}
            disabled={refreshing}
            style={{
              display: "flex",
              alignItems: "center",
              gap: "5px",
              height: "34px",
              padding: isMobile ? "0 10px" : "0 14px",
              borderRadius: "8px",
              border: "1px solid #D0D5DD",
              backgroundColor: "#fff",
              fontSize: "12px",
              fontWeight: "600",
              color: "#344054",
              cursor: "pointer",
              opacity: refreshing ? 0.5 : 1,
              whiteSpace: "nowrap",
            }}
          >
            <RefreshCw style={{ width: "13px", height: "13px" }} />
            {!isMobile && "Refresh"}
          </button>
        </div>
      </div>

      {/* ── Party Distribution Card ─────────────────────────────────────────── */}
      <div style={{ backgroundColor: "#fff", borderRadius: "16px", border: "1px solid #E4E7EC", padding: isMobile ? "14px 14px 18px" : "20px 24px 24px", marginBottom: "16px" }}>

        {/* ── When ACTIVE or COMPLETED vote day: two-section layout ── */}
        {hasActiveOrCompleted && voteStats ? (
          <>
            {/* LIVE / Results section */}
            <div style={{ marginBottom: "20px" }}>
              <div style={{
                display: "flex",
                flexDirection: isMobile ? "column" : "row",
                alignItems: isMobile ? "flex-start" : "center",
                justifyContent: "space-between",
                gap: isMobile ? "8px" : "12px",
                marginBottom: "14px",
              }}>
                <div style={{ display: "flex", alignItems: "center", gap: "8px", flexWrap: "wrap" }}>
                  <span style={{ fontSize: "15px", fontWeight: "800", color: "#021A32" }}>
                    {activeVoteDay ? "🟢 Live Votes" : "✓ Election Results"}
                  </span>
                  {displayedVoteDay && (
                    <span style={{ fontSize: "11px", color: "#9CA3AF" }}>{displayedVoteDay.title} · {fmtDate(displayedVoteDay.date)}</span>
                  )}
                </div>
                <div style={{ display: "flex", alignItems: "center", gap: "10px", alignSelf: isMobile ? "flex-start" : "auto" }}>
                  <span style={{ fontSize: "12px", fontWeight: "700", color: "#374151" }}>
                    {totalMarked.toLocaleString()} / {totalVtrs.toLocaleString()} ({covPct}%)
                  </span>
                  <div style={{ width: "70px", height: "6px", backgroundColor: "#E5E7EB", borderRadius: "99px", overflow: "hidden" }}>
                    <div style={{ height: "100%", width: `${covPct}%`, backgroundColor: "#059669", borderRadius: "99px" }} />
                  </div>
                </div>
              </div>

              {loading ? (
                <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fill, minmax(120px, 1fr))", gap: "10px", marginBottom: "18px" }}>
                  {Array.from({ length: 7 }).map((_, i) => <div key={i} style={{ height: "88px", backgroundColor: "#F2F4F7", borderRadius: "10px" }} />)}
                </div>
              ) : renderActualTiles()}

              {/* Locality Tab Toggle */}
              {showLocality && (
                <div>
                  <button
                    onClick={() => setLocalityTab(true)}
                    style={{ display: "flex", alignItems: "center", gap: "6px", padding: "7px 14px", borderRadius: "8px", border: "1px solid #E5E7EB", background: "#F9FAFB", color: "#6B7280", cursor: "pointer", fontSize: "12px", fontWeight: "600" }}
                  >
                    <MapPin style={{ width: "12px", height: "12px" }} />
                    View Locality Wise
                    <ChevronRight style={{ width: "13px", height: "13px" }} />
                  </button>
                </div>
              )}
            </div>

            {/* Divider */}
            <div style={{ display: "flex", alignItems: "center", gap: "12px", margin: "20px 0 18px" }}>
              <div style={{ flex: 1, height: "1px", backgroundColor: "#E5E7EB" }} />
              <span style={{ fontSize: "11px", fontWeight: "700", color: "#9CA3AF", textTransform: "uppercase", letterSpacing: "0.07em", whiteSpace: "nowrap" }}>Expected (Survey Data)</span>
              <div style={{ flex: 1, height: "1px", backgroundColor: "#E5E7EB" }} />
            </div>

            {/* Expected section (compact) */}
            <div>
              <div style={{ display: "flex", alignItems: "baseline", justifyContent: "space-between", marginBottom: "12px" }}>
                <span style={{ fontSize: "13px", fontWeight: "700", color: "#6B7280" }}>Party Distribution</span>
                <span style={{ fontSize: "11px", color: "#9CA3AF" }}>{totalVoters.toLocaleString()} total voters</span>
              </div>
              {loading ? (
                <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fill, minmax(110px, 1fr))", gap: "8px" }}>
                  {Array.from({ length: 8 }).map((_, i) => <div key={i} style={{ height: "76px", backgroundColor: "#F2F4F7", borderRadius: "8px" }} />)}
                </div>
              ) : renderExpectedTiles()}
            </div>
          </>
        ) : (
          /* ── Default: only expected data ── */
          <>
            <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", marginBottom: "14px" }}>
              <div style={{ display: "flex", alignItems: "baseline", gap: "10px" }}>
                <span style={{ fontSize: "15px", fontWeight: "800", color: "#021A32" }}>Party Distribution</span>
                <span style={{ fontSize: "12px", color: "#B0BAC8" }}>ਪਾਰਟੀ ਵੰਡ</span>
              </div>
              <div style={{ display: "flex", alignItems: "center", gap: "14px" }}>
                {voterStats?.familiesCount > 0 && (
                  <span style={{ fontSize: "11px", backgroundColor: "#EFF8FF", color: "#0957D0", borderRadius: "6px", padding: "3px 9px", fontWeight: "600" }}>
                    {voterStats.familiesCount.toLocaleString()} families
                  </span>
                )}
                <div style={{ textAlign: "right" }}>
                  <div style={{ fontSize: "10px", fontWeight: "700", color: "#98A2B3", textTransform: "uppercase", letterSpacing: "0.07em" }}>Total Voters</div>
                  <div style={{ fontSize: "26px", fontWeight: "900", color: "#021A32", lineHeight: 1, letterSpacing: "-0.02em" }}>
                    {loading ? "—" : totalVoters.toLocaleString()}
                  </div>
                </div>
              </div>
            </div>

            {loading ? (
              <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fill, minmax(130px, 1fr))", gap: "10px", marginBottom: "18px" }}>
                {Array.from({ length: 8 }).map((_, i) => <div key={i} style={{ height: "96px", backgroundColor: "#F2F4F7", borderRadius: "10px" }} />)}
              </div>
            ) : (
              <>
                <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fill, minmax(130px, 1fr))", gap: "10px", marginBottom: "18px" }}>
                  {barItems.map(p => {
                    const pct    = totalVoters > 0 ? ((p.count / totalVoters) * 100).toFixed(1) : "0.0";
                    const active = p.count > 0;
                    return (
                      <div key={p.value} style={{ borderRadius: "10px", backgroundColor: active ? "#FAFAFA" : "#F8F9FA", border: "1px solid #EAECF0", borderTopColor: active ? p.color : "#E4E7EC", borderTopWidth: "4px", padding: "12px 14px 14px", opacity: active ? 1 : 0.45 }}>
                        <div style={{ fontSize: "22px", fontWeight: "900", color: active ? "#182230" : "#98A2B3", marginBottom: "8px", display: "flex", alignItems: "center", gap: "8px" }}>
                          <span style={{ width: "10px", height: "10px", borderRadius: "50%", backgroundColor: p.color, flexShrink: 0, display: "inline-block" }} />
                          {p.label}
                        </div>
                        <div style={{ fontSize: "48px", fontWeight: "900", color: active ? "#021A32" : "#C0C7D0", lineHeight: 1, letterSpacing: "-0.04em" }}>
                          {p.count.toLocaleString()}
                        </div>
                        <div style={{ fontSize: "14px", color: "#98A2B3", marginTop: "6px", fontWeight: "700" }}>{active ? `${pct}%` : "—"}</div>
                      </div>
                    );
                  })}
                </div>
                {(() => {
                  const noParty = parties.find(p => p.value === "NoParty");
                  const zeroes  = parties.filter(p => p.count === 0 && p.value !== "NoParty");
                  const strip   = [...(noParty ? [noParty] : []), ...zeroes];
                  return strip.length > 0 ? (
                    <div style={{ display: "flex", flexWrap: "wrap", gap: "5px 16px", marginBottom: "16px" }}>
                      {strip.map(p => (
                        <span key={p.value} style={{ display: "inline-flex", alignItems: "center", gap: "5px", fontSize: "11px", color: p.count > 0 ? "#667085" : "#C0C7D0" }}>
                          <span style={{ width: "6px", height: "6px", borderRadius: "50%", backgroundColor: p.color, opacity: p.count > 0 ? 0.6 : 0.3, flexShrink: 0, display: "inline-block" }} />
                          {p.label} · {p.count.toLocaleString()}
                        </span>
                      ))}
                    </div>
                  ) : null;
                })()}
              </>
            )}
          </>
        )}
      </div>

      {/* ── Quick Stats Row ──────────────────────────────────────────────────── */}
      <div style={{
        display: "grid",
        gridTemplateColumns: isMobile ? "repeat(2, 1fr)" : "repeat(4, 1fr)",
        gap: isMobile ? "8px" : "12px",
        marginBottom: "16px",
      }}>
        {[
          { icon: <Building2   style={{ width: "18px", height: "18px", color: "#0957D0" }} />, bg: "#EFF8FF", label: "Total Booths",   value: boothStats?.total      ?? "—", sub: boothStats ? `${boothStats.active} active`    : "Loading…" },
          { icon: <MapPin      style={{ width: "18px", height: "18px", color: "#059669" }} />, bg: "#ECFDF3", label: "Localities",     value: boothStats?.localities ?? "—", sub: "areas covered" },
          { icon: <AlertCircle style={{ width: "18px", height: "18px", color: "#d97706" }} />, bg: "#FFF7ED", label: "Setup Pending",  value: boothStats?.pending    ?? "—", sub: "booths to configure" },
          { icon: <TrendingUp  style={{ width: "18px", height: "18px", color: "#6941C6" }} />, bg: "#F5F3FF", label: "Party Coverage", value: `${coveragePct}%`,             sub: `${partyMapped.toLocaleString()} voters mapped` },
        ].map((s, i) => (
          <div key={i} style={{ backgroundColor: "#fff", borderRadius: "12px", border: "1px solid #E4E7EC", padding: isMobile ? "12px 12px" : "16px 18px", display: "flex", alignItems: "flex-start", gap: isMobile ? "8px" : "12px" }}>
            <div style={{ width: isMobile ? "32px" : "38px", height: isMobile ? "32px" : "38px", borderRadius: "10px", backgroundColor: s.bg, display: "flex", alignItems: "center", justifyContent: "center", flexShrink: 0 }}>{s.icon}</div>
            <div style={{ flex: 1, minWidth: 0 }}>
              <div style={{ fontSize: isMobile ? "9px" : "10px", color: "#98A2B3", fontWeight: "700", textTransform: "uppercase", letterSpacing: "0.05em", marginBottom: "4px", overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>{s.label}</div>
              <div style={{ fontSize: isMobile ? "20px" : "26px", fontWeight: "800", color: "#021A32", lineHeight: 1 }}>{s.value}</div>
              <div style={{ fontSize: isMobile ? "10px" : "11px", color: "#667085", marginTop: "4px", overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>{s.sub}</div>
            </div>
          </div>
        ))}
      </div>

      {/* ── 2-col: Latest Updates | Important Information ────────────────────── */}
      <div style={{
        display: "grid",
        gridTemplateColumns: isMobile ? "1fr" : "1fr 1fr",
        gap: "16px",
      }}>

        <div style={{ backgroundColor: "#fff", borderRadius: "14px", border: "1px solid #E4E7EC", overflow: "hidden" }}>
          <div style={{ padding: "16px 20px", borderBottom: "1px solid #F2F4F7", display: "flex", alignItems: "center", justifyContent: "space-between" }}>
            <div style={{ display: "flex", alignItems: "center", gap: "8px" }}>
              <Bell style={{ width: "15px", height: "15px", color: "#667085" }} />
              <span style={{ fontSize: "14px", fontWeight: "700", color: "#182230" }}>Latest Updates</span>
            </div>
            <div style={{ display: "flex", alignItems: "center", gap: "10px" }}>
              {notifications.filter(n => !n.isRead).length > 0 && (
                <span style={{ fontSize: "11px", fontWeight: "700", backgroundColor: "#EFF8FF", color: "#0957D0", borderRadius: "999px", padding: "2px 9px" }}>
                  {notifications.filter(n => !n.isRead).length} new
                </span>
              )}
              <Link href="/SuperAdmin/notifications" style={{ display: "flex", alignItems: "center", gap: "3px", fontSize: "12px", fontWeight: "600", color: "#0957D0", textDecoration: "none" }}>
                View All <ChevronRight style={{ width: "13px", height: "13px" }} />
              </Link>
            </div>
          </div>
          <div style={{ maxHeight: "340px", overflowY: "auto" }}>
            {notifications.length === 0 ? (
              <div style={{ padding: "40px 20px", textAlign: "center" }}>
                <Bell style={{ width: "28px", height: "28px", color: "#D0D5DD", margin: "0 auto 8px", display: "block" }} />
                <div style={{ fontSize: "13px", color: "#98A2B3" }}>No updates yet</div>
              </div>
            ) : notifications.slice(0, 12).map((n, i) => (
              <div key={n.id || i} style={{ display: "flex", gap: "12px", padding: "11px 20px", borderBottom: i < Math.min(11, notifications.length - 1) ? "1px solid #F9FAFB" : "none", alignItems: "flex-start" }}>
                <span style={{ width: "8px", height: "8px", borderRadius: "50%", backgroundColor: n.isRead ? "#D0D5DD" : "#0957D0", marginTop: "5px", flexShrink: 0, display: "inline-block" }} />
                <div style={{ flex: 1, minWidth: 0 }}>
                  <div style={{ fontSize: "13px", fontWeight: n.isRead ? "400" : "600", color: "#182230", overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>{n.title || n.message || "Notification"}</div>
                  {n.body && <div style={{ fontSize: "11px", color: "#667085", marginTop: "1px", overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>{n.body}</div>}
                  <div style={{ fontSize: "10px", color: "#98A2B3", marginTop: "2px" }}>{n.createdAt ? new Date(n.createdAt).toLocaleString([], { month: "short", day: "numeric", hour: "2-digit", minute: "2-digit" }) : ""}</div>
                </div>
              </div>
            ))}
          </div>
        </div>

        <div style={{ backgroundColor: "#fff", borderRadius: "14px", border: "1px solid #E4E7EC", overflow: "hidden" }}>
          <div style={{ padding: "16px 20px", borderBottom: "1px solid #F2F4F7", display: "flex", alignItems: "center", gap: "8px" }}>
            <Activity style={{ width: "15px", height: "15px", color: "#667085" }} />
            <span style={{ fontSize: "14px", fontWeight: "700", color: "#182230" }}>Important Information</span>
          </div>
          <div style={{ padding: "18px 20px", display: "flex", flexDirection: "column", gap: "18px" }}>
            <div>
              <div style={{ fontSize: "10px", fontWeight: "700", color: "#98A2B3", textTransform: "uppercase", letterSpacing: "0.07em", marginBottom: "12px" }}>Top Party Strengths</div>
              {topParties.slice(0, 5).map((p) => (
                <div key={p.value} style={{ display: "flex", alignItems: "center", gap: "10px", marginBottom: "10px" }}>
                  <span style={{ width: "10px", height: "10px", borderRadius: "50%", backgroundColor: p.color, flexShrink: 0, display: "inline-block" }} />
                  <span style={{ fontSize: "12px", color: "#344054", fontWeight: "600", width: "44px", flexShrink: 0 }}>{p.label}</span>
                  <div style={{ flex: 1, height: "6px", backgroundColor: "#F2F4F7", borderRadius: "999px", overflow: "hidden" }}>
                    <div style={{ height: "100%", width: totalVoters > 0 ? `${(p.count / totalVoters * 100).toFixed(1)}%` : "0%", backgroundColor: p.color, borderRadius: "999px" }} />
                  </div>
                  <div style={{ display: "flex", alignItems: "baseline", gap: "4px", width: "80px", justifyContent: "flex-end", flexShrink: 0 }}>
                    <span style={{ fontSize: "13px", fontWeight: "800", color: "#021A32" }}>{p.count.toLocaleString()}</span>
                    <span style={{ fontSize: "10px", color: "#98A2B3" }}>{totalVoters > 0 ? `${((p.count / totalVoters) * 100).toFixed(1)}%` : ""}</span>
                  </div>
                </div>
              ))}
            </div>
            <div style={{ borderTop: "1px solid #F2F4F7", paddingTop: "16px" }}>
              <div style={{ fontSize: "10px", fontWeight: "700", color: "#98A2B3", textTransform: "uppercase", letterSpacing: "0.07em", marginBottom: "10px" }}>Constituency Structure</div>
              {boothStats ? [
                { label: "Active Booths",   value: boothStats.active,     color: "#12B76A" },
                { label: "Setup Pending",   value: boothStats.pending,    color: "#F79009" },
                { label: "Total Localities",value: boothStats.localities, color: "#0957D0" },
                { label: "Total Booths",    value: boothStats.total,      color: "#667085" },
              ].map(s => (
                <div key={s.label} style={{ display: "flex", alignItems: "center", justifyContent: "space-between", marginBottom: "8px" }}>
                  <span style={{ fontSize: "12px", color: "#667085" }}>{s.label}</span>
                  <span style={{ fontSize: "15px", fontWeight: "800", color: s.color }}>{s.value}</span>
                </div>
              )) : <div style={{ fontSize: "12px", color: "#98A2B3" }}>Loading…</div>}
            </div>
            <div style={{ borderTop: "1px solid #F2F4F7", paddingTop: "12px", display: "flex", alignItems: "center", gap: "6px" }}>
              <Clock style={{ width: "12px", height: "12px", color: "#98A2B3" }} />
              <span style={{ fontSize: "11px", color: "#98A2B3" }}>Last refreshed: {fmtTime} · Auto-refreshes every 30s</span>
            </div>
          </div>
        </div>
      </div>

      {showCreateModal && (
        <CreateVoteDayModal
          onClose={() => setShowCreateModal(false)}
          onCreate={handleCreate}
        />
      )}
      {localityTab && voteStats?.byBooth && (
        <LocalityViewModal
          byBooth={voteStats.byBooth}
          voteDayId={activeVoteDay?.id || displayedVoteDay?.id}
          onClose={() => setLocalityTab(false)}
        />
      )}
    </div>
  );
}
