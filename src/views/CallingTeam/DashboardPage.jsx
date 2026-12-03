"use client";

import { useEffect, useRef, useState, useCallback } from "react";
import { useRouter } from "next/navigation";
import { useSelector, useDispatch } from "react-redux";
import { logout } from "@/store/Slices/authSlice";
import { tokenStorage } from "@/storage/tokenStorage";
import { toast } from "react-toastify";
import { LogOut, Phone, PhoneOff, Mic, MicOff, Search, ChevronDown, User } from "lucide-react";
import callingList from "@/data/callingList";
import { callingLocksApi } from "@/lib/api/endpoints";

const PRIORITY_ORDER = { high: 0, medium: 1, low: 2 };
const PRIORITY_LABEL = { high: "High", medium: "Medium", low: "Low" };
const PRIORITY_COLOR = { high: "#FEF2F2", medium: "#FFFBEB", low: "#F0FDF4" };
const PRIORITY_TEXT  = { high: "#B91C1C", medium: "#B45309", low: "#166534" };
const PRIORITY_DOT   = { high: "#EF4444", medium: "#F59E0B", low: "#22C55E" };

const RESPONSE_OPTIONS = [
  { value: "positive",   label: "Positive",            desc: "Engaged and supportive" },
  { value: "neutral",    label: "Neutral",              desc: "Listened, no strong reaction" },
  { value: "negative",   label: "Negative",             desc: "Refused or upset" },
  { value: "no_answer",  label: "No Answer / Busy",     desc: "Couldn't connect" },
  { value: "wrong",      label: "Wrong Number",         desc: "Number doesn't belong to this person" },
];

const PURPOSE_OPTIONS = [
  { value: "yes",        label: "Yes — Fully resolved" },
  { value: "partial",    label: "Partially resolved" },
  { value: "no",         label: "No — Unresolved" },
];

function fmt(secs) {
  const m = String(Math.floor(secs / 60)).padStart(2, "0");
  const s = String(secs % 60).padStart(2, "0");
  return `${m}:${s}`;
}

export default function CallingTeamDashboard() {
  const router   = useRouter();
  const dispatch = useDispatch();
  const { user } = useSelector(state => state.auth);

  // List state
  const [locks,       setLocks]       = useState({});
  const [search,      setSearch]      = useState("");
  const [priFilter,   setPriFilter]   = useState("all");

  // Active call state
  const [activeContact, setActiveContact] = useState(null);
  const [callSeconds,   setCallSeconds]   = useState(0);
  const [callNote,      setCallNote]      = useState("");

  // Feedback modal
  const [showFeedback,  setShowFeedback]  = useState(false);
  const [response,      setResponse]      = useState("");
  const [purpose,       setPurpose]       = useState("");
  const [issueText,     setIssueText]     = useState("");
  const [followUp,      setFollowUp]      = useState("no");
  const [followUpDate,  setFollowUpDate]  = useState("");
  const [submitting,    setSubmitting]    = useState(false);

  // Recording
  const [recording,    setRecording]    = useState(false);
  const [recAvail,     setRecAvail]     = useState(false);
  const mediaRecRef  = useRef(null);
  const chunksRef    = useRef([]);

  // Timers
  const timerRef  = useRef(null);
  const pollRef   = useRef(null);

  // ── Auth guard ──────────────────────────────────────────────────────────────
  useEffect(() => {
    if (!user) router.replace("/CallingTeam/login");
    else if (user.role !== "calling_team") router.replace("/SuperAdmin/Dashboard");
  }, [user, router]);

  // ── Check mic availability ──────────────────────────────────────────────────
  useEffect(() => {
    if (typeof navigator !== "undefined" && navigator.mediaDevices) setRecAvail(true);
  }, []);

  // ── Poll locks every 2 seconds ──────────────────────────────────────────────
  const fetchLocks = useCallback(async () => {
    try {
      const res = await callingLocksApi.list();
      if (res?.success) setLocks(res.locks || {});
    } catch {}
  }, []);

  useEffect(() => {
    fetchLocks();
    pollRef.current = setInterval(fetchLocks, 2000);
    return () => clearInterval(pollRef.current);
  }, [fetchLocks]);

  // ── Call timer ──────────────────────────────────────────────────────────────
  useEffect(() => {
    if (activeContact && !showFeedback) {
      timerRef.current = setInterval(() => setCallSeconds(s => s + 1), 1000);
    } else {
      clearInterval(timerRef.current);
    }
    return () => clearInterval(timerRef.current);
  }, [activeContact, showFeedback]);

  // ── Release lock on page unload ─────────────────────────────────────────────
  useEffect(() => {
    const onUnload = () => {
      if (activeContact && user?.id)
        callingLocksApi.release(activeContact.id, String(user.id));
    };
    window.addEventListener("beforeunload", onUnload);
    return () => window.removeEventListener("beforeunload", onUnload);
  }, [activeContact, user]);

  // ── Derived list ────────────────────────────────────────────────────────────
  const visibleContacts = callingList
    .filter(c => !locks[c.id] || locks[c.id]?.agentId === String(user?.id))
    .filter(c => priFilter === "all" || c.priority === priFilter)
    .filter(c => {
      const q = search.toLowerCase();
      return !q || c.name.toLowerCase().includes(q) || c.village.toLowerCase().includes(q) || c.mobile.includes(q);
    })
    .sort((a, b) => PRIORITY_ORDER[a.priority] - PRIORITY_ORDER[b.priority]);

  // ── Start call ──────────────────────────────────────────────────────────────
  const startCall = async (contact) => {
    try {
      const res = await callingLocksApi.acquire(contact.id, { agentId: String(user.id), agentName: `${user.firstName} ${user.lastName}` });
      if (!res?.success) { toast.error(res?.message || "Contact is already being called."); return; }
    } catch { toast.error("Could not start call. Try again."); return; }

    setActiveContact(contact);
    setCallSeconds(0);
    setCallNote("");
    setResponse("");
    setPurpose("");
    setIssueText("");
    setFollowUp("no");
    setFollowUpDate("");
    setShowFeedback(false);
    fetchLocks();
  };

  // ── End call → show feedback ─────────────────────────────────────────────────
  const endCall = () => {
    stopRecording();
    setShowFeedback(true);
  };

  // ── Submit feedback → release lock → back to list ───────────────────────────
  const submitFeedback = async () => {
    if (!response) { toast.error("Please select how the customer responded."); return; }
    setSubmitting(true);
    try {
      await callingLocksApi.release(activeContact.id, String(user.id));
    } catch {}
    setSubmitting(false);
    setActiveContact(null);
    setShowFeedback(false);
    fetchLocks();
    toast.success("Call recorded successfully.");
  };

  // ── Recording ────────────────────────────────────────────────────────────────
  const startRecording = async () => {
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      chunksRef.current = [];
      const mr = new MediaRecorder(stream);
      mr.ondataavailable = e => { if (e.data.size > 0) chunksRef.current.push(e.data); };
      mr.onstop = () => {
        const blob = new Blob(chunksRef.current, { type: "audio/webm" });
        const url  = URL.createObjectURL(blob);
        const a    = document.createElement("a");
        a.href     = url;
        a.download = `call-${activeContact?.id}-${Date.now()}.webm`;
        a.click();
        URL.revokeObjectURL(url);
        stream.getTracks().forEach(t => t.stop());
      };
      mr.start();
      mediaRecRef.current = mr;
      setRecording(true);
    } catch { toast.error("Microphone access denied."); }
  };

  const stopRecording = () => {
    if (mediaRecRef.current && recording) {
      mediaRecRef.current.stop();
      setRecording(false);
    }
  };

  if (!user || user.role !== "calling_team") return null;

  // ══════════════════════════════════════════════════════════════════════════════
  //  ACTIVE CALL SCREEN
  // ══════════════════════════════════════════════════════════════════════════════
  if (activeContact) {
    const c = activeContact;
    return (
      <div style={{ minHeight: "100vh", background: "#F9FAFB", fontFamily: "Inter, ui-sans-serif, system-ui, sans-serif" }}>
        {/* Header */}
        <header style={{ background: "#fff", borderBottom: "1px solid #E4E7EC", padding: "16px 32px", display: "flex", alignItems: "center", justifyContent: "space-between", position: "sticky", top: 0, zIndex: 10 }}>
          <div style={{ display: "flex", alignItems: "center", gap: 12 }}>
            <div style={{ width: 10, height: 10, borderRadius: "50%", background: "#22C55E", animation: "pulse 1.5s infinite" }} />
            <span style={{ fontWeight: 700, fontSize: 16, color: "#021A32" }}>Active Call</span>
          </div>
          <div style={{ display: "flex", alignItems: "center", gap: 16 }}>
            <div style={{ background: "#7C3AED", color: "#fff", fontFamily: "monospace", fontWeight: 700, fontSize: 20, padding: "6px 18px", borderRadius: 8, letterSpacing: 2 }}>
              {fmt(callSeconds)}
            </div>
            <button onClick={endCall} style={{ display: "flex", alignItems: "center", gap: 8, background: "#EF4444", color: "#fff", border: "none", borderRadius: 8, padding: "10px 20px", fontWeight: 700, fontSize: 14, cursor: "pointer" }}>
              <PhoneOff size={16} /> End Call
            </button>
          </div>
        </header>

        <div style={{ maxWidth: 900, margin: "0 auto", padding: "28px 24px", display: "flex", flexDirection: "column", gap: 20 }}>

          {/* Person card */}
          <div style={{ background: "#fff", borderRadius: 14, border: "1px solid #E4E7EC", overflow: "hidden", boxShadow: "0 1px 4px rgba(0,0,0,0.06)" }}>
            <div style={{ background: "linear-gradient(135deg, #7C3AED 0%, #5B21B6 100%)", padding: "24px 28px", display: "flex", alignItems: "center", gap: 20 }}>
              <div style={{ width: 64, height: 64, borderRadius: 12, background: "rgba(255,255,255,0.2)", display: "flex", alignItems: "center", justifyContent: "center", fontSize: 26, fontWeight: 700, color: "#fff", flexShrink: 0 }}>
                {c.name.split(" ").map(w => w[0]).slice(0, 2).join("")}
              </div>
              <div style={{ flex: 1 }}>
                <div style={{ fontSize: 22, fontWeight: 800, color: "#fff", marginBottom: 4 }}>{c.name}</div>
                <div style={{ display: "flex", flexWrap: "wrap", gap: 10, fontSize: 13, color: "rgba(255,255,255,0.85)" }}>
                  <span>Age {c.age}</span>
                  <span>•</span>
                  <span>{c.gender}</span>
                  <span>•</span>
                  <span>{c.language}</span>
                  <span>•</span>
                  <span>Voter ID: {c.voterId}</span>
                </div>
              </div>
              <div style={{ textAlign: "right" }}>
                <div style={{ fontSize: 20, fontWeight: 700, color: "#fff", letterSpacing: 1 }}>{c.mobile}</div>
                <div style={{ fontSize: 12, color: "rgba(255,255,255,0.75)", marginTop: 4 }}>{c.village} · {c.booth}</div>
              </div>
            </div>

            {/* Tags + priority */}
            <div style={{ padding: "14px 28px", borderBottom: "1px solid #F1F5F9", display: "flex", alignItems: "center", gap: 10, flexWrap: "wrap" }}>
              <span style={{ background: PRIORITY_COLOR[c.priority], color: PRIORITY_TEXT[c.priority], fontSize: 12, fontWeight: 700, padding: "3px 10px", borderRadius: 999, border: `1px solid ${PRIORITY_TEXT[c.priority]}33` }}>
                {PRIORITY_LABEL[c.priority]} Priority
              </span>
              {c.tags.map(t => (
                <span key={t} style={{ background: "#F1F5F9", color: "#475569", fontSize: 11, fontWeight: 600, padding: "3px 10px", borderRadius: 999 }}>{t}</span>
              ))}
            </div>
          </div>

          {/* Reason to call */}
          <div style={{ background: "#FFF7ED", border: "1px solid #FED7AA", borderRadius: 12, padding: "18px 22px" }}>
            <div style={{ fontSize: 11, fontWeight: 700, color: "#EA580C", textTransform: "uppercase", letterSpacing: "0.08em", marginBottom: 8 }}>Reason to Call</div>
            <div style={{ fontSize: 14, color: "#431407", lineHeight: 1.6 }}>{c.reasonToCall}</div>
          </div>

          {/* Previous notes */}
          {c.previousNotes.length > 0 && (
            <div style={{ background: "#fff", borderRadius: 12, border: "1px solid #E4E7EC", padding: "18px 22px" }}>
              <div style={{ fontSize: 11, fontWeight: 700, color: "#7C3AED", textTransform: "uppercase", letterSpacing: "0.08em", marginBottom: 12 }}>Previous Notes</div>
              <div style={{ display: "flex", flexDirection: "column", gap: 10 }}>
                {c.previousNotes.map((n, i) => (
                  <div key={i} style={{ display: "flex", gap: 14, alignItems: "flex-start" }}>
                    <div style={{ fontSize: 12, color: "#94A3B8", whiteSpace: "nowrap", paddingTop: 1 }}>{new Date(n.date).toLocaleDateString("en-IN", { day: "numeric", month: "short" })}</div>
                    <div style={{ fontSize: 13, color: "#334155", lineHeight: 1.5, flex: 1, background: "#F8FAFC", borderRadius: 8, padding: "8px 12px" }}>{n.note}</div>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* Notes this call */}
          <div style={{ background: "#fff", borderRadius: 12, border: "1px solid #E4E7EC", padding: "18px 22px" }}>
            <div style={{ fontSize: 11, fontWeight: 700, color: "#0F172A", textTransform: "uppercase", letterSpacing: "0.08em", marginBottom: 10 }}>Notes (this call)</div>
            <textarea
              value={callNote}
              onChange={e => setCallNote(e.target.value)}
              placeholder="Type notes while talking…"
              rows={4}
              style={{ width: "100%", border: "1px solid #E2E8F0", borderRadius: 8, padding: "10px 12px", fontSize: 13, color: "#334155", resize: "vertical", outline: "none", fontFamily: "inherit", lineHeight: 1.5, boxSizing: "border-box" }}
            />
          </div>

          {/* Recording bar */}
          {recAvail && (
            <div style={{ background: recording ? "#FEF2F2" : "#F8FAFC", border: `1px solid ${recording ? "#FECACA" : "#E2E8F0"}`, borderRadius: 12, padding: "14px 22px", display: "flex", alignItems: "center", justifyContent: "space-between" }}>
              <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
                {recording && <div style={{ width: 10, height: 10, borderRadius: "50%", background: "#EF4444", animation: "pulse 1s infinite" }} />}
                <span style={{ fontSize: 13, fontWeight: 600, color: recording ? "#B91C1C" : "#64748B" }}>
                  {recording ? "Recording in progress… (browser mic)" : "Record this call (place phone on speaker)"}
                </span>
              </div>
              <button
                onClick={recording ? stopRecording : startRecording}
                style={{ display: "flex", alignItems: "center", gap: 7, background: recording ? "#EF4444" : "#7C3AED", color: "#fff", border: "none", borderRadius: 8, padding: "9px 16px", fontWeight: 600, fontSize: 13, cursor: "pointer" }}
              >
                {recording ? <><MicOff size={15} /> Stop</> : <><Mic size={15} /> Start Recording</>}
              </button>
            </div>
          )}

          {/* End Call big button */}
          <button onClick={endCall} style={{ display: "flex", alignItems: "center", justifyContent: "center", gap: 10, background: "#EF4444", color: "#fff", border: "none", borderRadius: 12, padding: "16px", fontWeight: 700, fontSize: 16, cursor: "pointer", width: "100%" }}>
            <PhoneOff size={20} /> End Call & Record Response
          </button>
        </div>

        {/* ── Feedback modal ────────────────────────────────────────────────── */}
        {showFeedback && (
          <div style={{ position: "fixed", inset: 0, background: "rgba(0,0,0,0.55)", display: "flex", alignItems: "center", justifyContent: "center", zIndex: 999, padding: 20 }}>
            <div style={{ background: "#fff", borderRadius: 16, width: "100%", maxWidth: 540, maxHeight: "90vh", overflowY: "auto", boxShadow: "0 20px 60px rgba(0,0,0,0.25)" }}>
              {/* Modal header */}
              <div style={{ background: "linear-gradient(135deg, #7C3AED, #5B21B6)", borderRadius: "16px 16px 0 0", padding: "20px 24px" }}>
                <div style={{ fontSize: 18, fontWeight: 800, color: "#fff" }}>Call with {c.name}</div>
                <div style={{ fontSize: 13, color: "rgba(255,255,255,0.8)", marginTop: 4 }}>Duration: {fmt(callSeconds)}</div>
              </div>

              <div style={{ padding: "24px", display: "flex", flexDirection: "column", gap: 22 }}>

                {/* Customer response */}
                <div>
                  <div style={{ fontSize: 13, fontWeight: 700, color: "#0F172A", marginBottom: 10 }}>How did the customer respond? <span style={{ color: "#EF4444" }}>*</span></div>
                  <div style={{ display: "flex", flexDirection: "column", gap: 8 }}>
                    {RESPONSE_OPTIONS.map(opt => (
                      <label key={opt.value} style={{ display: "flex", alignItems: "center", gap: 12, padding: "12px 14px", borderRadius: 10, border: `2px solid ${response === opt.value ? "#7C3AED" : "#E2E8F0"}`, background: response === opt.value ? "#F5E6FF" : "#fff", cursor: "pointer", transition: "all 0.15s" }}>
                        <input type="radio" name="response" value={opt.value} checked={response === opt.value} onChange={() => setResponse(opt.value)} style={{ accentColor: "#7C3AED" }} />
                        <div>
                          <div style={{ fontSize: 13, fontWeight: 600, color: "#0F172A" }}>{opt.label}</div>
                          <div style={{ fontSize: 12, color: "#64748B" }}>{opt.desc}</div>
                        </div>
                      </label>
                    ))}
                  </div>
                </div>

                {/* Purpose resolved — only if actually spoke */}
                {response && response !== "no_answer" && response !== "wrong" && (
                  <div>
                    <div style={{ fontSize: 13, fontWeight: 700, color: "#0F172A", marginBottom: 10 }}>Was the purpose of the call resolved?</div>
                    <div style={{ display: "flex", gap: 10 }}>
                      {PURPOSE_OPTIONS.map(opt => (
                        <label key={opt.value} style={{ flex: 1, display: "flex", flexDirection: "column", alignItems: "center", padding: "12px 10px", borderRadius: 10, border: `2px solid ${purpose === opt.value ? "#7C3AED" : "#E2E8F0"}`, background: purpose === opt.value ? "#F5E6FF" : "#fff", cursor: "pointer", textAlign: "center", fontSize: 12, fontWeight: 600, color: purpose === opt.value ? "#7C3AED" : "#334155", gap: 6 }}>
                          <input type="radio" name="purpose" value={opt.value} checked={purpose === opt.value} onChange={() => setPurpose(opt.value)} style={{ accentColor: "#7C3AED" }} />
                          {opt.label}
                        </label>
                      ))}
                    </div>
                  </div>
                )}

                {/* Issue text — if not resolved */}
                {(purpose === "partial" || purpose === "no") && (
                  <div>
                    <div style={{ fontSize: 13, fontWeight: 700, color: "#0F172A", marginBottom: 8 }}>What was the issue / concern raised?</div>
                    <textarea
                      value={issueText}
                      onChange={e => setIssueText(e.target.value)}
                      placeholder="Describe the issue the customer raised…"
                      rows={3}
                      style={{ width: "100%", border: "1px solid #E2E8F0", borderRadius: 8, padding: "10px 12px", fontSize: 13, resize: "vertical", outline: "none", fontFamily: "inherit", boxSizing: "border-box" }}
                    />
                  </div>
                )}

                {/* Follow-up */}
                <div>
                  <div style={{ fontSize: 13, fontWeight: 700, color: "#0F172A", marginBottom: 10 }}>Follow-up call needed?</div>
                  <div style={{ display: "flex", gap: 12 }}>
                    {["yes", "no"].map(v => (
                      <label key={v} style={{ flex: 1, display: "flex", alignItems: "center", justifyContent: "center", gap: 8, padding: "11px", borderRadius: 10, border: `2px solid ${followUp === v ? "#7C3AED" : "#E2E8F0"}`, background: followUp === v ? "#F5E6FF" : "#fff", cursor: "pointer", fontWeight: 600, fontSize: 13, color: followUp === v ? "#7C3AED" : "#334155" }}>
                        <input type="radio" name="followup" value={v} checked={followUp === v} onChange={() => setFollowUp(v)} style={{ accentColor: "#7C3AED" }} />
                        {v === "yes" ? "Yes" : "No"}
                      </label>
                    ))}
                  </div>
                  {followUp === "yes" && (
                    <div style={{ marginTop: 10 }}>
                      <input type="date" value={followUpDate} onChange={e => setFollowUpDate(e.target.value)} style={{ width: "100%", border: "1px solid #E2E8F0", borderRadius: 8, padding: "10px 12px", fontSize: 13, outline: "none", fontFamily: "inherit", boxSizing: "border-box" }} />
                    </div>
                  )}
                </div>

                {/* Call notes summary */}
                {callNote && (
                  <div style={{ background: "#F8FAFC", borderRadius: 10, padding: "14px", border: "1px solid #E2E8F0" }}>
                    <div style={{ fontSize: 11, fontWeight: 700, color: "#94A3B8", textTransform: "uppercase", letterSpacing: "0.08em", marginBottom: 6 }}>Your notes from this call</div>
                    <div style={{ fontSize: 13, color: "#334155", lineHeight: 1.5 }}>{callNote}</div>
                  </div>
                )}

                <button
                  onClick={submitFeedback}
                  disabled={submitting || !response}
                  style={{ background: !response ? "#CBD5E1" : "#7C3AED", color: "#fff", border: "none", borderRadius: 10, padding: "14px", fontWeight: 700, fontSize: 15, cursor: !response ? "not-allowed" : "pointer", width: "100%" }}
                >
                  {submitting ? "Saving…" : "Submit & Return to Call List"}
                </button>
              </div>
            </div>
          </div>
        )}

        <style>{`@keyframes pulse { 0%,100%{opacity:1} 50%{opacity:0.4} }`}</style>
      </div>
    );
  }

  // ══════════════════════════════════════════════════════════════════════════════
  //  CALL LIST SCREEN
  // ══════════════════════════════════════════════════════════════════════════════
  const lockedCount = Object.keys(locks).filter(id => locks[id]?.agentId !== String(user?.id)).length;

  return (
    <div style={{ minHeight: "100vh", background: "#F9FAFB", fontFamily: "Inter, ui-sans-serif, system-ui, sans-serif" }}>
      {/* Header */}
      <header style={{ background: "#fff", borderBottom: "1px solid #E4E7EC", padding: "16px 32px", display: "flex", alignItems: "center", justifyContent: "space-between", position: "sticky", top: 0, zIndex: 10 }}>
        <div>
          <div style={{ fontWeight: 800, fontSize: 18, color: "#021A32" }}>Calling Team Portal</div>
          <div style={{ fontSize: 12, color: "#94A3B8", marginTop: 2 }}>{user.firstName} {user.lastName}</div>
        </div>
        <button
          onClick={() => { tokenStorage.clearToken(); dispatch(logout()); router.replace("/CallingTeam/login"); }}
          style={{ display: "flex", alignItems: "center", gap: 7, background: "#EF4444", color: "#fff", border: "none", borderRadius: 8, padding: "9px 16px", fontWeight: 600, fontSize: 13, cursor: "pointer" }}
        >
          <LogOut size={15} /> Logout
        </button>
      </header>

      <div style={{ maxWidth: 1100, margin: "0 auto", padding: "28px 24px" }}>

        {/* Stats bar */}
        <div style={{ display: "flex", gap: 14, marginBottom: 24, flexWrap: "wrap" }}>
          {[
            { label: "Total Contacts", value: callingList.length, color: "#7C3AED", bg: "#F5E6FF" },
            { label: "Available to Call", value: visibleContacts.length, color: "#059669", bg: "#ECFDF5" },
            { label: "Currently Being Called", value: lockedCount, color: "#D97706", bg: "#FFFBEB" },
          ].map(s => (
            <div key={s.label} style={{ background: s.bg, border: `1px solid ${s.color}22`, borderRadius: 12, padding: "14px 20px", flex: 1, minWidth: 160 }}>
              <div style={{ fontSize: 24, fontWeight: 800, color: s.color }}>{s.value}</div>
              <div style={{ fontSize: 12, color: "#64748B", fontWeight: 600, marginTop: 2 }}>{s.label}</div>
            </div>
          ))}
        </div>

        {/* Filters */}
        <div style={{ background: "#fff", borderRadius: 12, border: "1px solid #E4E7EC", padding: "16px 20px", marginBottom: 20, display: "flex", gap: 14, flexWrap: "wrap", alignItems: "center" }}>
          <div style={{ flex: 1, minWidth: 200, display: "flex", alignItems: "center", gap: 10, background: "#F8FAFC", border: "1px solid #E2E8F0", borderRadius: 8, padding: "9px 14px" }}>
            <Search size={15} color="#94A3B8" />
            <input
              value={search}
              onChange={e => setSearch(e.target.value)}
              placeholder="Search by name, village or mobile…"
              style={{ border: "none", background: "transparent", outline: "none", fontSize: 13, color: "#334155", width: "100%" }}
            />
          </div>
          <div style={{ position: "relative", minWidth: 160 }}>
            <select
              value={priFilter}
              onChange={e => setPriFilter(e.target.value)}
              style={{ appearance: "none", background: "#F8FAFC", border: "1px solid #E2E8F0", borderRadius: 8, padding: "9px 36px 9px 14px", fontSize: 13, color: "#334155", cursor: "pointer", width: "100%", outline: "none" }}
            >
              <option value="all">All Priorities</option>
              <option value="high">High Priority</option>
              <option value="medium">Medium Priority</option>
              <option value="low">Low Priority</option>
            </select>
            <ChevronDown size={14} color="#94A3B8" style={{ position: "absolute", right: 10, top: "50%", transform: "translateY(-50%)", pointerEvents: "none" }} />
          </div>
        </div>

        {/* Calling table */}
        <div style={{ background: "#fff", borderRadius: 14, border: "1px solid #E4E7EC", overflow: "hidden" }}>
          {/* Table header */}
          <div style={{ display: "grid", gridTemplateColumns: "2.5fr 1.4fr 1.2fr 1fr 1.2fr 1fr auto", gap: 0, padding: "12px 20px", background: "#F8FAFC", borderBottom: "1px solid #E4E7EC" }}>
            {["Name", "Mobile", "Village / Booth", "Language", "Reason (summary)", "Priority", ""].map(h => (
              <div key={h} style={{ fontSize: 11, fontWeight: 700, color: "#64748B", textTransform: "uppercase", letterSpacing: "0.06em" }}>{h}</div>
            ))}
          </div>

          {visibleContacts.length === 0 ? (
            <div style={{ padding: 60, textAlign: "center", color: "#94A3B8", fontSize: 14 }}>
              No contacts match your filter.
            </div>
          ) : (
            visibleContacts.map((c, i) => (
              <div
                key={c.id}
                style={{ display: "grid", gridTemplateColumns: "2.5fr 1.4fr 1.2fr 1fr 1.2fr 1fr auto", gap: 0, padding: "14px 20px", alignItems: "center", background: i % 2 === 0 ? "#fff" : "#FAFBFC", borderBottom: "1px solid #F1F5F9", transition: "background 0.1s" }}
                onMouseEnter={e => e.currentTarget.style.background = "#F5E6FF22"}
                onMouseLeave={e => e.currentTarget.style.background = i % 2 === 0 ? "#fff" : "#FAFBFC"}
              >
                {/* Name */}
                <div>
                  <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
                    <div style={{ width: 36, height: 36, borderRadius: 10, background: "#EDE9FE", display: "flex", alignItems: "center", justifyContent: "center", fontSize: 13, fontWeight: 700, color: "#7C3AED", flexShrink: 0 }}>
                      {c.name.split(" ").map(w => w[0]).slice(0, 2).join("")}
                    </div>
                    <div>
                      <div style={{ fontSize: 13, fontWeight: 700, color: "#0F172A" }}>{c.name}</div>
                      <div style={{ fontSize: 11, color: "#94A3B8" }}>Age {c.age} · {c.gender}</div>
                    </div>
                  </div>
                </div>

                {/* Mobile */}
                <div style={{ fontSize: 13, color: "#334155", fontWeight: 500 }}>{c.mobile}</div>

                {/* Village / Booth */}
                <div>
                  <div style={{ fontSize: 13, color: "#334155" }}>{c.village}</div>
                  <div style={{ fontSize: 11, color: "#94A3B8" }}>{c.booth}</div>
                </div>

                {/* Language */}
                <div style={{ fontSize: 12, color: "#64748B", background: "#F1F5F9", padding: "3px 8px", borderRadius: 6, display: "inline-block" }}>{c.language}</div>

                {/* Reason (truncated) */}
                <div style={{ fontSize: 12, color: "#64748B", lineHeight: 1.4, overflow: "hidden", display: "-webkit-box", WebkitLineClamp: 2, WebkitBoxOrient: "vertical" }}>
                  {c.reasonToCall}
                </div>

                {/* Priority */}
                <div>
                  <span style={{ display: "inline-flex", alignItems: "center", gap: 5, background: PRIORITY_COLOR[c.priority], color: PRIORITY_TEXT[c.priority], fontSize: 11, fontWeight: 700, padding: "3px 10px", borderRadius: 999 }}>
                    <span style={{ width: 6, height: 6, borderRadius: "50%", background: PRIORITY_DOT[c.priority] }} />
                    {PRIORITY_LABEL[c.priority]}
                  </span>
                </div>

                {/* Call button */}
                <div>
                  <button
                    onClick={() => startCall(c)}
                    style={{ display: "flex", alignItems: "center", gap: 7, background: "#7C3AED", color: "#fff", border: "none", borderRadius: 8, padding: "9px 18px", fontWeight: 700, fontSize: 13, cursor: "pointer", whiteSpace: "nowrap" }}
                  >
                    <Phone size={14} /> Call
                  </button>
                </div>
              </div>
            ))
          )}
        </div>

        <div style={{ textAlign: "center", marginTop: 16, fontSize: 12, color: "#CBD5E1" }}>
          List refreshes every 2 seconds · Contacts being called by other agents are hidden automatically
        </div>
      </div>

      <style>{`@keyframes pulse { 0%,100%{opacity:1} 50%{opacity:0.4} }`}</style>
    </div>
  );
}
