"use client";

import React, { useState, useEffect, useCallback, useRef } from "react";
import { meetingsApi, usersApi, boothsApi } from "@/lib/api";
import { useLanguage } from "@/context/LanguageContext";
import { useLayout } from "@/context/LayoutContext";
import SearchableSelect from "@/components/ui/SearchableSelect";
import {
  CalendarDays, Plus, X, Check, AlertCircle, Clock, Users,
  MapPin, Video, ChevronLeft, ChevronRight, Edit2, Trash2,
  FileText, ListChecks, RefreshCw, Upload, Loader, CheckCircle,
} from "lucide-react";

const BASE_URL = process.env.NEXT_PUBLIC_API_URL ?? "http://localhost:5006";

// ── Toast ──────────────────────────────────────────────────────────────────────
function Toast({ message, type = "success", onDismiss }) {
  useEffect(() => {
    const t = setTimeout(onDismiss, 4000);
    return () => clearTimeout(t);
  }, [onDismiss]);
  const isErr = type === "error";
  return (
    <div style={{
      position: "fixed", bottom: "24px", left: "50%", transform: "translateX(-50%)",
      zIndex: 9999, display: "flex", alignItems: "center", gap: "10px",
      padding: "12px 18px", borderRadius: "10px", boxShadow: "0 8px 24px rgba(0,0,0,0.15)",
      backgroundColor: isErr ? "#FEF2F2" : "#ECFDF3",
      border: `1px solid ${isErr ? "#FECDCA" : "#A9EFC5"}`,
      minWidth: "260px", maxWidth: "440px",
    }}>
      {isErr
        ? <AlertCircle style={{ width: "16px", height: "16px", color: "#F04438", flexShrink: 0 }} />
        : <CheckCircle  style={{ width: "16px", height: "16px", color: "#059669", flexShrink: 0 }} />}
      <span style={{ fontSize: "13px", fontWeight: "600", color: isErr ? "#B42318" : "#027A48", flex: 1 }}>
        {message}
      </span>
      <button onClick={onDismiss} style={{ background: "none", border: "none", cursor: "pointer", padding: 0, opacity: 0.5 }}>
        <X style={{ width: "13px", height: "13px", color: isErr ? "#B42318" : "#027A48" }} />
      </button>
    </div>
  );
}

function useToast() {
  const [toast, setToast] = useState(null);
  const show = useCallback((message, type = "success") => setToast({ message, type, key: Date.now() }), []);
  const dismiss = useCallback(() => setToast(null), []);
  const node = toast ? <Toast key={toast.key} message={toast.message} type={toast.type} onDismiss={dismiss} /> : null;
  return { showToast: show, toastNode: node };
}

// ── Constants ──────────────────────────────────────────────────────────────────
const STATUS_META = {
  scheduled:    { color: "#0957D0", bg: "#EFF8FF" },
  "in-progress":{ color: "#d97706", bg: "#FFF7ED" },
  completed:    { color: "#059669", bg: "#ECFDF3" },
  cancelled:    { color: "#667085", bg: "#F9FAFB" },
};

const CATEGORY_COLORS = {
  "team-meeting": { color: "#7c3aed", bg: "#F5F3FF" },
  training:       { color: "#0284c7", bg: "#E0F2FE" },
  "field-briefing":{ color: "#c2410c", bg: "#FFF7ED" },
  review:         { color: "#0d9488", bg: "#F0FDFA" },
  other:          { color: "#667085", bg: "#F9FAFB" },
};

function StatusBadge({ status, t }) {
  const key = status === "in-progress" ? "inProgress" : status;
  const m = STATUS_META[status] || STATUS_META.scheduled;
  return (
    <span style={{ fontSize: "11px", fontWeight: "700", color: m.color, backgroundColor: m.bg, padding: "2px 8px", borderRadius: "999px" }}>
      {t(`meetings.${key}`)}
    </span>
  );
}

function CategoryBadge({ category, t }) {
  const keyMap = { "team-meeting": "teamMeeting", "field-briefing": "fieldBriefing" };
  const labelKey = keyMap[category] || category;
  const m = CATEGORY_COLORS[category] || CATEGORY_COLORS.other;
  return (
    <span style={{ fontSize: "11px", fontWeight: "700", color: m.color, backgroundColor: m.bg, padding: "2px 8px", borderRadius: "999px" }}>
      {t(`meetings.${labelKey}`)}
    </span>
  );
}

function Avatar({ name, size = 28 }) {
  const initials = name ? name.split(" ").map(w => w[0]).join("").slice(0, 2).toUpperCase() : "?";
  const colors = ["#0d9488","#0284c7","#7c3aed","#d97706","#c2410c","#059669"];
  const color  = colors[(name?.charCodeAt(0) || 0) % colors.length];
  return (
    <div style={{ width: size, height: size, borderRadius: "50%", backgroundColor: color, display: "flex", alignItems: "center", justifyContent: "center", flexShrink: 0 }}>
      <span style={{ fontSize: size * 0.38, fontWeight: "700", color: "#fff" }}>{initials}</span>
    </div>
  );
}

function Overlay({ onClose, children }) {
  useEffect(() => {
    const onKey = e => { if (e.key === "Escape") onClose(); };
    document.addEventListener("keydown", onKey);
    return () => document.removeEventListener("keydown", onKey);
  }, [onClose]);
  return (
    <div style={{ position: "fixed", inset: 0, backgroundColor: "rgba(2,26,50,0.55)", display: "flex", alignItems: "flex-start", justifyContent: "center", zIndex: 1000, padding: "24px 16px", overflowY: "auto" }}
      onClick={e => { if (e.target === e.currentTarget) onClose(); }}>
      {children}
    </div>
  );
}

function ModalCard({ children, maxWidth = "680px" }) {
  return (
    <div style={{ backgroundColor: "#fff", borderRadius: "12px", width: "100%", maxWidth, boxShadow: "0 20px 60px rgba(0,0,0,0.2)", minHeight: "60vh", maxHeight: "90vh", overflowY: "auto", marginTop: "auto", marginBottom: "auto" }}>
      {children}
    </div>
  );
}

function ModalHeader({ title, onClose }) {
  return (
    <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", padding: "18px 24px", borderBottom: "1px solid #F2F4F7" }}>
      <span style={{ fontSize: "16px", fontWeight: "700", color: "#021A32" }}>{title}</span>
      <button onClick={onClose} style={{ background: "none", border: "none", cursor: "pointer", color: "#98A2B3", padding: "4px", borderRadius: "6px" }}>
        <X style={{ width: "16px", height: "16px" }} />
      </button>
    </div>
  );
}

function inputStyle(err) {
  return {
    width: "100%", padding: "10px 12px", borderRadius: "8px", fontSize: "14px",
    border: `1px solid ${err ? "#F04438" : "#D0D5DD"}`,
    outline: "none", boxSizing: "border-box", color: "#021A32",
    backgroundColor: "#fff",
  };
}

function Label({ children, required }) {
  return (
    <label style={{ fontSize: "13px", fontWeight: "600", color: "#344054", display: "block", marginBottom: "6px" }}>
      {children}{required && <span style={{ color: "#F04438" }}> *</span>}
    </label>
  );
}

function Field({ label, required, error, children }) {
  return (
    <div style={{ marginBottom: "16px" }}>
      {label && <Label required={required}>{label}</Label>}
      {children}
      {error && <p style={{ fontSize: "12px", color: "#F04438", marginTop: "4px" }}>{error}</p>}
    </div>
  );
}

// ── Image Upload ───────────────────────────────────────────────────────────────
function ImageUploadField({ value, onChange, t, showToast }) {
  const [uploading, setUploading] = useState(false);
  const ref = useRef();

  const handleFile = async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setUploading(true);
    const form = new FormData();
    form.append("image", file);
    const r = await meetingsApi.uploadImage(form);
    setUploading(false);
    if (r?.success) onChange(r.data?.url);
    else showToast(r?.message || "Upload failed", "error");
  };

  return (
    <div>
      {value ? (
        <div style={{ position: "relative", display: "inline-block" }}>
          <img src={`${BASE_URL}${value}`} alt="cover" style={{ width: "120px", height: "80px", objectFit: "cover", borderRadius: "8px", border: "1px solid #E4E7EC" }} />
          <button onClick={() => { onChange(null); }} style={{ position: "absolute", top: "-6px", right: "-6px", width: "20px", height: "20px", borderRadius: "50%", background: "#F04438", border: "none", cursor: "pointer", display: "flex", alignItems: "center", justifyContent: "center" }}>
            <X style={{ width: "10px", height: "10px", color: "#fff" }} />
          </button>
          <button onClick={() => ref.current.click()} style={{ display: "block", marginTop: "6px", fontSize: "12px", color: "#0957D0", background: "none", border: "none", cursor: "pointer" }}>
            {t("meetings.changeImage")}
          </button>
        </div>
      ) : (
        <button onClick={() => ref.current.click()} disabled={uploading}
          style={{ display: "flex", alignItems: "center", gap: "8px", padding: "10px 14px", border: "1px dashed #D0D5DD", borderRadius: "8px", background: "#F9FAFB", cursor: "pointer", fontSize: "13px", color: "#667085" }}>
          {uploading ? <Loader style={{ width: "14px", height: "14px" }} /> : <Upload style={{ width: "14px", height: "14px" }} />}
          {uploading ? "Uploading…" : t("meetings.uploadImage")}
        </button>
      )}
      <input ref={ref} type="file" accept="image/jpeg,image/png,image/webp" style={{ display: "none" }} onChange={handleFile} />
    </div>
  );
}

// ── Attendee Selector ──────────────────────────────────────────────────────────
function AttendeeSelector({ selected, onChange, users, t }) {
  const [search, setSearch] = useState("");
  const filtered = users.filter(u =>
    !selected.includes(u.id) &&
    (`${u.firstName} ${u.lastName} ${u.userCode}`).toLowerCase().includes(search.toLowerCase())
  );

  return (
    <div>
      <div style={{ display: "flex", flexWrap: "wrap", gap: "6px", marginBottom: "8px" }}>
        {selected.map(id => {
          const u = users.find(x => x.id === id);
          if (!u) return null;
          return (
            <span key={id} style={{ display: "flex", alignItems: "center", gap: "6px", padding: "4px 10px", backgroundColor: "#EFF8FF", borderRadius: "999px", fontSize: "12px", color: "#0957D0", fontWeight: "600" }}>
              {u.firstName} {u.lastName}
              <button onClick={() => onChange(selected.filter(x => x !== id))} style={{ background: "none", border: "none", cursor: "pointer", padding: 0, lineHeight: 1 }}>
                <X style={{ width: "10px", height: "10px" }} />
              </button>
            </span>
          );
        })}
      </div>
      <input value={search} onChange={e => setSearch(e.target.value)} placeholder={t("meetings.searchAttendees")} style={inputStyle(false)} />
      {search && filtered.length > 0 && (
        <div style={{ border: "1px solid #E4E7EC", borderRadius: "8px", marginTop: "4px", maxHeight: "160px", overflowY: "auto", backgroundColor: "#fff" }}>
          {filtered.slice(0, 8).map(u => (
            <button key={u.id} onClick={() => { onChange([...selected, u.id]); setSearch(""); }}
              style={{ display: "flex", alignItems: "center", gap: "10px", width: "100%", padding: "8px 12px", background: "none", border: "none", cursor: "pointer", textAlign: "left" }}
              onMouseEnter={e => e.currentTarget.style.backgroundColor = "#F9FAFB"}
              onMouseLeave={e => e.currentTarget.style.backgroundColor = "transparent"}>
              <Avatar name={`${u.firstName} ${u.lastName}`} size={26} />
              <div>
                <div style={{ fontSize: "13px", fontWeight: "600", color: "#021A32" }}>{u.firstName} {u.lastName}</div>
                <div style={{ fontSize: "11px", color: "#667085" }}>{u.userCode} · {u.role}</div>
              </div>
            </button>
          ))}
        </div>
      )}
    </div>
  );
}

// ── Area Invite Selector ───────────────────────────────────────────────────────
function AreaInviteSelector({ value, onChange, t }) {
  const [localities, setLocalities] = useState([]);
  const [search,     setSearch]     = useState("");

  useEffect(() => {
    boothsApi.listLocalities().then(r => {
      if (r?.success) setLocalities(r.data?.localities || []);
    });
  }, []);

  const toggle = (loc) => {
    onChange(
      value.find(l => l.id === loc.id)
        ? value.filter(l => l.id !== loc.id)
        : [...value, loc]
    );
  };

  const trimmed = search.trim();
  const suggestions = trimmed.length > 0
    ? localities.filter(l =>
        !value.find(s => s.id === l.id) &&
        l.name.toLowerCase().includes(trimmed.toLowerCase())
      ).slice(0, 8)
    : [];

  return (
    <div style={{ border: "1px solid #E4E7EC", borderRadius: "8px", padding: "12px", backgroundColor: "#F9FAFB" }}>
      <div style={{ fontSize: "12px", fontWeight: "700", color: "#344054", marginBottom: "8px" }}>
        {t("meetings.inviteByArea")}
      </div>
      {value.length > 0 && (
        <div style={{ display: "flex", flexWrap: "wrap", gap: "5px", marginBottom: "8px" }}>
          {value.map(loc => (
            <span key={loc.id} style={{ display: "flex", alignItems: "center", gap: "5px", padding: "3px 8px", backgroundColor: "#021A32", borderRadius: "999px", fontSize: "12px", color: "#fff", fontWeight: "600" }}>
              {loc.name}
              <button onClick={() => toggle(loc)} style={{ background: "none", border: "none", cursor: "pointer", padding: 0, lineHeight: 1, color: "#fff", opacity: 0.7 }}>
                <X style={{ width: "10px", height: "10px" }} />
              </button>
            </span>
          ))}
        </div>
      )}
      <input
        value={search} onChange={e => setSearch(e.target.value)}
        placeholder={t("meetings.searchArea")}
        style={{ width: "100%", padding: "7px 10px", borderRadius: "6px", border: "1px solid #D0D5DD", fontSize: "13px", boxSizing: "border-box", outline: "none" }}
      />
      {suggestions.length > 0 && (
        <div style={{ display: "flex", flexWrap: "wrap", gap: "6px", marginTop: "8px" }}>
          {suggestions.map(loc => (
            <button key={loc.id} onClick={() => { toggle(loc); setSearch(""); }}
              style={{ padding: "4px 10px", borderRadius: "999px", fontSize: "12px", fontWeight: "600", cursor: "pointer", border: "1px solid #D0D5DD", background: "#fff", color: "#344054" }}>
              {loc.name}
            </button>
          ))}
        </div>
      )}
    </div>
  );
}

// ── Meeting Form Modal ─────────────────────────────────────────────────────────
function MeetingFormModal({ meeting, users, onClose, onSaved, t, showToast }) {
  const isEdit = !!meeting;
  const [form, setForm] = useState({
    title:       meeting?.title || "",
    category:    meeting?.category || "team-meeting",
    venue:       meeting?.venue || "",
    onlineLink:  meeting?.onlineLink || "",
    startAt:     meeting?.startAt ? meeting.startAt.slice(0, 16) : "",
    endAt:       meeting?.endAt   ? meeting.endAt.slice(0, 16)   : "",
    agendaEN:    meeting?.agendaEN || "",
    agendaHI:    meeting?.agendaHI || "",
    agendaPA:    meeting?.agendaPA || "",
    imageUrl:    meeting?.imageUrl || null,
    attendeeIds: meeting?.attendees?.map(a => a.userId).filter(id => id !== meeting.organizerId) || [],
    localities:  [],
  });
  const [agendaTab, setAgendaTab] = useState("EN");
  const [errors, setErrors]       = useState({});
  const [saving, setSaving]       = useState(false);
  const [clash, setClash]         = useState(null);

  const set = (k, v) => setForm(f => ({ ...f, [k]: v }));

  const validate = () => {
    const e = {};
    if (!form.title.trim())  e.title   = t("meetings.errTitle");
    if (!form.startAt)       e.startAt = t("meetings.errStart");
    if (!form.endAt)         e.endAt   = t("meetings.errEnd");
    if (form.startAt && form.endAt && new Date(form.endAt) <= new Date(form.startAt)) {
      e.endAt = t("meetings.errEndAfterStart");
    }
    setErrors(e);
    return Object.keys(e).length === 0;
  };

  const handleSubmit = async () => {
    if (!validate()) return;
    setSaving(true);
    setClash(null);
    const body = {
      title:       form.title.trim(),
      category:    form.category,
      venue:       form.venue || null,
      onlineLink:  form.onlineLink || null,
      startAt:     new Date(form.startAt).toISOString(),
      endAt:       new Date(form.endAt).toISOString(),
      agendaEN:    form.agendaEN || null,
      agendaHI:    form.agendaHI || null,
      agendaPA:    form.agendaPA || null,
      imageUrl:    form.imageUrl,
      attendeeIds: form.attendeeIds,
      localityIds: form.localities.map(l => l.id),
    };
    const r = isEdit ? await meetingsApi.update(meeting.id, body) : await meetingsApi.create(body);
    setSaving(false);
    if (r?.success) {
      onSaved();
    } else if (r?.message?.includes("verlap") || r?.message?.includes("collision")) {
      setClash(r.message);
    } else {
      showToast(r?.message || "Save failed", "error");
    }
  };

  const CATEGORIES = ["team-meeting","training","field-briefing","review","other"];
  const categoryOptions = CATEGORIES.map(c => ({
    value: c,
    label: t(`meetings.${c === "team-meeting" ? "teamMeeting" : c === "field-briefing" ? "fieldBriefing" : c}`),
  }));

  return (
    <Overlay onClose={onClose}>
      <ModalCard maxWidth="720px">
        <ModalHeader title={isEdit ? t("meetings.editMeeting") : t("meetings.newMeeting")} onClose={onClose} />
        <div style={{ padding: "20px 24px", maxHeight: "80vh", overflowY: "auto" }}>
          {clash && (
            <div style={{ padding: "10px 14px", backgroundColor: "#FEF2F2", border: "1px solid #FECDCA", borderRadius: "8px", marginBottom: "16px", display: "flex", gap: "8px", alignItems: "flex-start" }}>
              <AlertCircle style={{ width: "14px", height: "14px", color: "#F04438", marginTop: "1px", flexShrink: 0 }} />
              <span style={{ fontSize: "13px", color: "#B42318" }}>{clash}</span>
            </div>
          )}

          {/* Cover image */}
          <Field label={t("meetings.coverImage")}>
            <ImageUploadField value={form.imageUrl} onChange={v => set("imageUrl", v)} t={t} showToast={showToast} />
          </Field>

          <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "16px" }}>
            <Field label={t("meetings.titleLabel")} required error={errors.title} style={{ gridColumn: "1/-1" }}>
              <input value={form.title} onChange={e => set("title", e.target.value)} style={inputStyle(errors.title)} placeholder="Weekly sync…" />
            </Field>
          </div>

          <Field label={t("meetings.categoryLabel")}>
            <SearchableSelect
              value={form.category}
              onChange={v => set("category", v)}
              options={categoryOptions}
              style={{ minWidth: "220px" }}
            />
          </Field>

          <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "16px" }}>
            <Field label={t("meetings.startAt")} required error={errors.startAt}>
              <input type="datetime-local" value={form.startAt} onChange={e => set("startAt", e.target.value)} style={inputStyle(errors.startAt)} />
            </Field>
            <Field label={t("meetings.endAt")} required error={errors.endAt}>
              <input type="datetime-local" value={form.endAt} onChange={e => set("endAt", e.target.value)} style={inputStyle(errors.endAt)} />
            </Field>
          </div>

          <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "16px" }}>
            <Field label={t("meetings.venue")}>
              <input value={form.venue} onChange={e => set("venue", e.target.value)} style={inputStyle(false)} placeholder={t("meetings.venuePlaceholder")} />
            </Field>
            <Field label={t("meetings.onlineLink")}>
              <input value={form.onlineLink} onChange={e => set("onlineLink", e.target.value)} style={inputStyle(false)} placeholder={t("meetings.onlineLinkPlaceholder")} />
            </Field>
          </div>

          {/* Agenda tabs */}
          <Field label="Agenda">
            <div style={{ display: "flex", gap: "4px", marginBottom: "8px" }}>
              {["EN","HI","PA"].map(lang => (
                <button key={lang} onClick={() => setAgendaTab(lang)}
                  style={{ padding: "4px 12px", borderRadius: "6px", border: `1px solid ${agendaTab === lang ? "#0957D0" : "#D0D5DD"}`, background: agendaTab === lang ? "#EFF8FF" : "#fff", color: agendaTab === lang ? "#0957D0" : "#667085", fontSize: "12px", fontWeight: "700", cursor: "pointer" }}>
                  {lang}
                </button>
              ))}
            </div>
            <textarea
              value={agendaTab === "EN" ? form.agendaEN : agendaTab === "HI" ? form.agendaHI : form.agendaPA}
              onChange={e => set(`agenda${agendaTab}`, e.target.value)}
              rows={4}
              style={{ ...inputStyle(false), resize: "vertical" }}
              placeholder={t(`meetings.agenda${agendaTab}`)}
            />
          </Field>

          <Field label={t("meetings.attendees")}>
            <AreaInviteSelector
              value={form.localities}
              onChange={v => set("localities", v)}
              t={t}
            />
            <div style={{ marginTop: "10px" }}>
              <AttendeeSelector selected={form.attendeeIds} onChange={v => set("attendeeIds", v)} users={users} t={t} />
            </div>
          </Field>
        </div>
        <div style={{ padding: "16px 24px", borderTop: "1px solid #F2F4F7", display: "flex", justifyContent: "flex-end", gap: "10px" }}>
          <button onClick={onClose} style={{ padding: "9px 18px", borderRadius: "8px", border: "1px solid #D0D5DD", background: "#fff", color: "#344054", fontSize: "14px", fontWeight: "600", cursor: "pointer" }}>
            Cancel
          </button>
          <button onClick={handleSubmit} disabled={saving}
            style={{ padding: "9px 18px", borderRadius: "8px", border: "none", background: saving ? "#B0C4D8" : "#021A32", color: "#fff", fontSize: "14px", fontWeight: "600", cursor: saving ? "not-allowed" : "pointer", display: "flex", alignItems: "center", gap: "8px" }}>
            {saving && <Loader style={{ width: "14px", height: "14px" }} />}
            {saving ? t("meetings.saving") || "Saving…" : t("meetings.saveBtn")}
          </button>
        </div>
      </ModalCard>
    </Overlay>
  );
}

// ── Meeting Detail / Manage Modal ──────────────────────────────────────────────
function MeetingDetailModal({ meeting, users, onClose, onUpdated, t, showToast }) {
  const [tab, setTab]           = useState("detail");
  const [minutesText, setMinutes] = useState(meeting.minutesText || "");
  const [decisions, setDecisions] = useState(meeting.decisionsJSON || []);
  const [attendance, setAtt]    = useState({});
  const [taskRows, setTaskRows]  = useState([{ title: "", assignedToUserId: "", dueDate: "" }]);
  const [savingMins, setSavingMins] = useState(false);
  const [savingAtt, setSavingAtt]   = useState(false);
  const [savingTasks, setSavingTasks] = useState(false);
  const [starting, setStarting]      = useState(false);

  const attendees = meeting.attendees || [];
  const isCompleted = meeting.status === "completed";
  const isOrganizer = true; // SA always has access

  const rsvpLabel = { pending: t("meetings.rsvpPending"), accepted: t("meetings.rsvpAccepted"), declined: t("meetings.rsvpDeclined") };
  const rsvpColor = { pending: "#667085", accepted: "#059669", declined: "#F04438" };

  const handleStart = async () => {
    setStarting(true);
    await meetingsApi.start(meeting.id);
    setStarting(false);
    onUpdated();
  };

  const handleSaveAtt = async () => {
    setSavingAtt(true);
    const arr = Object.entries(attendance).map(([userId, attended]) => ({ userId, attended }));
    await meetingsApi.recordAttendance(meeting.id, { attendance: arr });
    setSavingAtt(false);
    onUpdated();
  };

  const handleSaveMins = async () => {
    setSavingMins(true);
    const r = await meetingsApi.saveMinutes(meeting.id, { minutesText, decisionsJSON: decisions });
    setSavingMins(false);
    if (r?.success) { showToast(t("meetings.minutesSaved")); onUpdated(); }
    else showToast(r?.message || "Save failed", "error");
  };

  const handleCreateTasks = async () => {
    const valid = taskRows.filter(r => r.title.trim() && r.assignedToUserId);
    if (valid.length === 0) return;
    setSavingTasks(true);
    const r = await meetingsApi.createFollowUpTasks(meeting.id, { tasks: valid });
    setSavingTasks(false);
    if (r?.success) {
      showToast(t("meetings.tasksCreated").replace("{n}", r.data?.tasks?.length || 0));
      onUpdated();
    } else {
      showToast(r?.message || "Failed to create tasks", "error");
    }
  };

  const volunteerOptions = users.filter(u => u.role === "volunteer").map(u => ({
    value: u.id, label: `${u.firstName} ${u.lastName} · ${u.userCode}`,
  }));

  const TABS = [
    { id: "detail", label: "Details", icon: <CalendarDays style={{ width: "13px", height: "13px" }} /> },
    { id: "attendance", label: t("meetings.attendance"), icon: <Users style={{ width: "13px", height: "13px" }} /> },
    { id: "minutes", label: t("meetings.minutesTitle"), icon: <FileText style={{ width: "13px", height: "13px" }} /> },
    { id: "tasks", label: t("meetings.followUpTasks"), icon: <ListChecks style={{ width: "13px", height: "13px" }} /> },
  ];

  return (
    <Overlay onClose={onClose}>
      <ModalCard maxWidth="760px">
        {/* Header with cover image */}
        <div style={{ position: "relative", borderRadius: "16px 16px 0 0", overflow: "hidden" }}>
          {meeting.imageUrl ? (
            <img src={`${BASE_URL}${meeting.imageUrl}`} alt="" style={{ width: "100%", height: "140px", objectFit: "cover" }} />
          ) : (
            <div style={{ height: "10px", backgroundColor: "#EFF8FF" }} />
          )}
          <div style={{ position: "absolute", top: "10px", right: "10px", display: "flex", gap: "6px" }}>
            <button onClick={onClose} style={{ width: "28px", height: "28px", borderRadius: "50%", background: "rgba(255,255,255,0.9)", border: "none", cursor: "pointer", display: "flex", alignItems: "center", justifyContent: "center" }}>
              <X style={{ width: "14px", height: "14px", color: "#344054" }} />
            </button>
          </div>
        </div>

        <div style={{ padding: "20px 24px 0" }}>
          <div style={{ display: "flex", alignItems: "flex-start", justifyContent: "space-between", gap: "12px", marginBottom: "12px" }}>
            <div>
              <div style={{ display: "flex", alignItems: "center", gap: "8px", marginBottom: "6px" }}>
                <StatusBadge status={meeting.status} t={t} />
                <CategoryBadge category={meeting.category} t={t} />
              </div>
              <h2 style={{ fontSize: "20px", fontWeight: "800", color: "#021A32", margin: 0 }}>{meeting.title}</h2>
            </div>
            {meeting.status === "scheduled" && (
              <button onClick={handleStart} disabled={starting}
                style={{ padding: "8px 16px", borderRadius: "8px", border: "none", background: "#021A32", color: "#fff", fontSize: "13px", fontWeight: "600", cursor: "pointer", flexShrink: 0 }}>
                {t("meetings.startMeeting")}
              </button>
            )}
          </div>

          {/* Tab row */}
          <div style={{ display: "flex", gap: "2px", borderBottom: "1px solid #E4E7EC", marginBottom: "0", overflowX: "auto", WebkitOverflowScrolling: "touch" }}>
            {TABS.map(tb => (
              <button key={tb.id} onClick={() => setTab(tb.id)}
                style={{ display: "flex", alignItems: "center", gap: "6px", padding: "9px 14px", background: "none", border: "none", cursor: "pointer", fontSize: "13px", fontWeight: tab === tb.id ? "700" : "500", color: tab === tb.id ? "#021A32" : "#667085", borderBottom: `2px solid ${tab === tb.id ? "#021A32" : "transparent"}`, marginBottom: "-1px" }}>
                {tb.icon}{tb.label}
              </button>
            ))}
          </div>
        </div>

        <div style={{ padding: "20px 24px", maxHeight: "55vh", overflowY: "auto" }}>
          {/* ── DETAIL TAB ── */}
          {tab === "detail" && (
            <div>
              <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "12px", marginBottom: "16px" }}>
                <div style={{ padding: "12px", backgroundColor: "#F9FAFB", borderRadius: "8px" }}>
                  <div style={{ fontSize: "11px", color: "#98A2B3", fontWeight: "700", textTransform: "uppercase", marginBottom: "4px" }}>
                    <Clock style={{ width: "11px", height: "11px", display: "inline", marginRight: "4px" }} />Start
                  </div>
                  <div style={{ fontSize: "14px", fontWeight: "600", color: "#021A32" }}>
                    {new Date(meeting.startAt).toLocaleString("en-IN", { dateStyle: "medium", timeStyle: "short" })}
                  </div>
                </div>
                <div style={{ padding: "12px", backgroundColor: "#F9FAFB", borderRadius: "8px" }}>
                  <div style={{ fontSize: "11px", color: "#98A2B3", fontWeight: "700", textTransform: "uppercase", marginBottom: "4px" }}>
                    <Clock style={{ width: "11px", height: "11px", display: "inline", marginRight: "4px" }} />End
                  </div>
                  <div style={{ fontSize: "14px", fontWeight: "600", color: "#021A32" }}>
                    {new Date(meeting.endAt).toLocaleString("en-IN", { dateStyle: "medium", timeStyle: "short" })}
                  </div>
                </div>
              </div>

              {(meeting.venue || meeting.onlineLink) && (
                <div style={{ display: "flex", gap: "8px", marginBottom: "14px", flexWrap: "wrap" }}>
                  {meeting.venue && (
                    <span style={{ display: "flex", alignItems: "center", gap: "6px", padding: "6px 12px", backgroundColor: "#F9FAFB", borderRadius: "8px", fontSize: "13px", color: "#344054" }}>
                      <MapPin style={{ width: "13px", height: "13px", color: "#667085" }} />{meeting.venue}
                    </span>
                  )}
                  {meeting.onlineLink && (
                    <a href={meeting.onlineLink} target="_blank" rel="noreferrer"
                      style={{ display: "flex", alignItems: "center", gap: "6px", padding: "6px 12px", backgroundColor: "#EFF8FF", borderRadius: "8px", fontSize: "13px", color: "#0957D0", textDecoration: "none" }}>
                      <Video style={{ width: "13px", height: "13px" }} />{t("meetings.online")}
                    </a>
                  )}
                </div>
              )}

              {/* Organiser */}
              {meeting.organizer && (
                <div style={{ marginBottom: "14px" }}>
                  <div style={{ fontSize: "12px", color: "#98A2B3", fontWeight: "700", textTransform: "uppercase", marginBottom: "6px" }}>Organised by</div>
                  <div style={{ display: "flex", alignItems: "center", gap: "8px" }}>
                    <Avatar name={`${meeting.organizer.firstName} ${meeting.organizer.lastName}`} />
                    <div>
                      <div style={{ fontSize: "13px", fontWeight: "600", color: "#021A32" }}>{meeting.organizer.firstName} {meeting.organizer.lastName}</div>
                      <div style={{ fontSize: "11px", color: "#667085" }}>{meeting.organizer.userCode}</div>
                    </div>
                  </div>
                </div>
              )}

              {/* Attendees preview */}
              {attendees.length > 0 && (
                <div style={{ marginBottom: "14px" }}>
                  <div style={{ fontSize: "12px", color: "#98A2B3", fontWeight: "700", textTransform: "uppercase", marginBottom: "8px" }}>
                    {t("meetings.attendeeCount").replace("{n}", attendees.length)}
                  </div>
                  <div style={{ display: "flex", gap: "8px", flexWrap: "wrap" }}>
                    {attendees.slice(0, 6).map(a => (
                      <div key={a.id} style={{ display: "flex", alignItems: "center", gap: "6px", padding: "5px 10px", backgroundColor: "#F9FAFB", borderRadius: "999px" }}>
                        <Avatar name={a.user ? `${a.user.firstName} ${a.user.lastName}` : ""} size={20} />
                        <span style={{ fontSize: "12px", fontWeight: "600", color: "#344054" }}>{a.user?.firstName}</span>
                        <span style={{ fontSize: "11px", fontWeight: "700", color: rsvpColor[a.rsvpStatus] }}>{rsvpLabel[a.rsvpStatus]}</span>
                      </div>
                    ))}
                    {attendees.length > 6 && <span style={{ fontSize: "12px", color: "#667085" }}>+{attendees.length - 6} more</span>}
                  </div>
                </div>
              )}

              {/* Agenda */}
              {(meeting.agendaEN || meeting.agendaHI || meeting.agendaPA) && (
                <div>
                  <div style={{ fontSize: "12px", color: "#98A2B3", fontWeight: "700", textTransform: "uppercase", marginBottom: "8px" }}>Agenda</div>
                  <div style={{ padding: "12px", backgroundColor: "#F9FAFB", borderRadius: "8px", fontSize: "14px", color: "#344054", whiteSpace: "pre-wrap", lineHeight: 1.6 }}>
                    {meeting.agendaEN || meeting.agendaHI || meeting.agendaPA}
                  </div>
                </div>
              )}
            </div>
          )}

          {/* ── ATTENDANCE TAB ── */}
          {tab === "attendance" && (
            <div>
              {attendees.length === 0 ? (
                <p style={{ color: "#667085", fontSize: "14px", textAlign: "center", padding: "24px 0" }}>No attendees</p>
              ) : (
                <div>
                  {attendees.map(a => (
                    <div key={a.id} style={{ display: "flex", alignItems: "center", justifyContent: "space-between", padding: "10px 0", borderBottom: "1px solid #F2F4F7" }}>
                      <div style={{ display: "flex", alignItems: "center", gap: "10px" }}>
                        <Avatar name={a.user ? `${a.user.firstName} ${a.user.lastName}` : ""} />
                        <div>
                          <div style={{ fontSize: "14px", fontWeight: "600", color: "#021A32" }}>{a.user?.firstName} {a.user?.lastName}</div>
                          <div style={{ fontSize: "11px", color: rsvpColor[a.rsvpStatus], fontWeight: "700" }}>{rsvpLabel[a.rsvpStatus]}</div>
                        </div>
                      </div>
                      <div style={{ display: "flex", gap: "8px" }}>
                        <button onClick={() => setAtt(p => ({ ...p, [a.userId]: true }))}
                          style={{ padding: "5px 12px", borderRadius: "6px", border: `1px solid ${attendance[a.userId] === true ? "#059669" : "#D0D5DD"}`, background: attendance[a.userId] === true ? "#ECFDF3" : "#fff", color: attendance[a.userId] === true ? "#059669" : "#344054", fontSize: "12px", fontWeight: "600", cursor: "pointer" }}>
                          ✓ {t("meetings.markAttended")}
                        </button>
                        <button onClick={() => setAtt(p => ({ ...p, [a.userId]: false }))}
                          style={{ padding: "5px 12px", borderRadius: "6px", border: `1px solid ${attendance[a.userId] === false ? "#F04438" : "#D0D5DD"}`, background: attendance[a.userId] === false ? "#FEF2F2" : "#fff", color: attendance[a.userId] === false ? "#F04438" : "#344054", fontSize: "12px", fontWeight: "600", cursor: "pointer" }}>
                          ✗ {t("meetings.markAbsent")}
                        </button>
                      </div>
                    </div>
                  ))}
                  <div style={{ marginTop: "16px", textAlign: "right" }}>
                    <button onClick={handleSaveAtt} disabled={savingAtt}
                      style={{ padding: "9px 18px", borderRadius: "8px", border: "none", background: "#021A32", color: "#fff", fontSize: "14px", fontWeight: "600", cursor: "pointer" }}>
                      {t("meetings.attendance")}
                    </button>
                  </div>
                </div>
              )}
            </div>
          )}

          {/* ── MINUTES TAB ── */}
          {tab === "minutes" && (
            <div>
              <Field label={t("meetings.minutesLabel")}>
                <textarea value={minutesText} onChange={e => setMinutes(e.target.value)} rows={6}
                  style={{ ...inputStyle(false), resize: "vertical" }} placeholder={t("meetings.minutesPlaceholder")} readOnly={isCompleted} />
              </Field>
              <Field label={t("meetings.decisionsLabel")}>
                {decisions.map((d, i) => (
                  <div key={i} style={{ display: "flex", gap: "8px", marginBottom: "8px", alignItems: "center" }}>
                    <input value={typeof d === 'object' ? (d.text ?? '') : (d ?? '')} onChange={e => setDecisions(prev => prev.map((x, j) => j === i ? { text: e.target.value } : x))}
                      style={{ ...inputStyle(false), flex: 1 }} placeholder={`Decision ${i + 1}`} readOnly={isCompleted} />
                    {!isCompleted && (
                      <button onClick={() => setDecisions(p => p.filter((_, j) => j !== i))}
                        style={{ background: "none", border: "none", cursor: "pointer", color: "#F04438" }}>
                        <X style={{ width: "14px", height: "14px" }} />
                      </button>
                    )}
                  </div>
                ))}
                {!isCompleted && (
                  <button onClick={() => setDecisions(p => [...p, { text: "" }])}
                    style={{ display: "flex", alignItems: "center", gap: "6px", padding: "7px 12px", border: "1px dashed #D0D5DD", borderRadius: "8px", background: "#F9FAFB", color: "#667085", fontSize: "13px", cursor: "pointer" }}>
                    <Plus style={{ width: "13px", height: "13px" }} />{t("meetings.addDecision")}
                  </button>
                )}
              </Field>
              {!isCompleted && (
                <div style={{ textAlign: "right" }}>
                  <button onClick={handleSaveMins} disabled={savingMins}
                    style={{ padding: "9px 18px", borderRadius: "8px", border: "none", background: "#021A32", color: "#fff", fontSize: "14px", fontWeight: "600", cursor: "pointer" }}>
                    {savingMins ? "Saving…" : t("meetings.saveMins")}
                  </button>
                </div>
              )}
            </div>
          )}

          {/* ── FOLLOW-UP TASKS TAB ── */}
          {tab === "tasks" && (
            <div>
              {meeting.followUpTasks?.length > 0 && (
                <div style={{ marginBottom: "16px" }}>
                  {meeting.followUpTasks.map(task => (
                    <div key={task.id} style={{ padding: "10px 12px", backgroundColor: "#F9FAFB", borderRadius: "8px", marginBottom: "6px", fontSize: "13px", color: "#344054" }}>
                      <strong>{task.title}</strong>
                      {task.dueDate && <span style={{ marginLeft: "8px", color: "#667085" }}>· due {task.dueDate}</span>}
                    </div>
                  ))}
                </div>
              )}
              {!isCompleted && (
                <div>
                  <div style={{ fontSize: "13px", fontWeight: "600", color: "#344054", marginBottom: "10px" }}>
                    {t("meetings.generateTasks")}
                  </div>
                  {taskRows.map((row, i) => (
                    <div key={i} style={{ display: "grid", gridTemplateColumns: "1fr 1fr auto", gap: "8px", marginBottom: "10px", alignItems: "start" }}>
                      <div>
                        <input value={row.title} onChange={e => setTaskRows(p => p.map((r, j) => j === i ? { ...r, title: e.target.value } : r))}
                          style={inputStyle(false)} placeholder="Task title" />
                      </div>
                      <div>
                        <SearchableSelect
                          value={row.assignedToUserId}
                          onChange={v => setTaskRows(p => p.map((r, j) => j === i ? { ...r, assignedToUserId: v } : r))}
                          options={volunteerOptions}
                          placeholder={t("meetings.assignTo")}
                          style={{ minWidth: "180px" }}
                        />
                      </div>
                      <button onClick={() => setTaskRows(p => p.filter((_, j) => j !== i))}
                        style={{ background: "none", border: "none", cursor: "pointer", color: "#F04438", marginTop: "8px" }}>
                        <X style={{ width: "14px", height: "14px" }} />
                      </button>
                    </div>
                  ))}
                  <div style={{ display: "flex", gap: "10px", justifyContent: "space-between", marginTop: "8px" }}>
                    <button onClick={() => setTaskRows(p => [...p, { title: "", assignedToUserId: "", dueDate: "" }])}
                      style={{ display: "flex", alignItems: "center", gap: "6px", padding: "7px 12px", border: "1px dashed #D0D5DD", borderRadius: "8px", background: "#F9FAFB", color: "#667085", fontSize: "13px", cursor: "pointer" }}>
                      <Plus style={{ width: "13px", height: "13px" }} />Add task
                    </button>
                    <button onClick={handleCreateTasks} disabled={savingTasks}
                      style={{ padding: "9px 18px", borderRadius: "8px", border: "none", background: "#021A32", color: "#fff", fontSize: "14px", fontWeight: "600", cursor: "pointer" }}>
                      {savingTasks ? "Creating…" : t("meetings.generateTasks")}
                    </button>
                  </div>
                </div>
              )}
            </div>
          )}
        </div>
      </ModalCard>
    </Overlay>
  );
}

// ── Meeting Card ───────────────────────────────────────────────────────────────
function MeetingCard({ meeting, onEdit, onDetail, t }) {
  const dur = Math.round((new Date(meeting.endAt) - new Date(meeting.startAt)) / 60000);
  const durLabel = dur >= 60 ? `${Math.floor(dur / 60)}h ${dur % 60 ? (dur % 60) + "m" : ""}`.trim() : `${dur}m`;

  return (
    <div style={{ backgroundColor: "#fff", borderRadius: "12px", border: "1px solid #E4E7EC", overflow: "hidden", cursor: "pointer", transition: "box-shadow 0.15s" }}
      onMouseEnter={e => e.currentTarget.style.boxShadow = "0 4px 16px rgba(0,0,0,0.08)"}
      onMouseLeave={e => e.currentTarget.style.boxShadow = "none"}
      onClick={() => onDetail(meeting)}>
      {meeting.imageUrl && (
        <img src={`${BASE_URL}${meeting.imageUrl}`} alt="" style={{ width: "100%", height: "100px", objectFit: "cover" }} />
      )}
      <div style={{ padding: "14px 16px" }}>
        <div style={{ display: "flex", alignItems: "flex-start", justifyContent: "space-between", gap: "8px", marginBottom: "8px" }}>
          <div style={{ display: "flex", flexWrap: "wrap", gap: "6px" }}>
            <StatusBadge status={meeting.status} t={t} />
            <CategoryBadge category={meeting.category} t={t} />
          </div>
          <button onClick={e => { e.stopPropagation(); onEdit(meeting); }}
            style={{ background: "none", border: "none", cursor: "pointer", color: "#98A2B3", padding: "2px", flexShrink: 0 }}>
            <Edit2 style={{ width: "13px", height: "13px" }} />
          </button>
        </div>

        <div style={{ fontSize: "15px", fontWeight: "700", color: "#021A32", marginBottom: "6px" }}>{meeting.title}</div>

        <div style={{ display: "flex", gap: "12px", marginBottom: "10px" }}>
          <span style={{ display: "flex", alignItems: "center", gap: "4px", fontSize: "12px", color: "#667085" }}>
            <Clock style={{ width: "11px", height: "11px" }} />
            {new Date(meeting.startAt).toLocaleString("en-IN", { day: "numeric", month: "short", hour: "2-digit", minute: "2-digit" })} · {durLabel}
          </span>
        </div>

        {(meeting.venue || meeting.onlineLink) && (
          <div style={{ display: "flex", alignItems: "center", gap: "5px", marginBottom: "8px", fontSize: "12px", color: "#667085" }}>
            {meeting.onlineLink ? <Video style={{ width: "11px", height: "11px" }} /> : <MapPin style={{ width: "11px", height: "11px" }} />}
            {meeting.venue || t("meetings.online")}
          </div>
        )}

        {meeting.organizer && (
          <div style={{ display: "flex", alignItems: "center", gap: "8px", paddingTop: "8px", borderTop: "1px solid #F2F4F7" }}>
            <Avatar name={`${meeting.organizer.firstName} ${meeting.organizer.lastName}`} size={22} />
            <span style={{ fontSize: "12px", color: "#667085" }}>{meeting.organizer.firstName} {meeting.organizer.lastName}</span>
            <span style={{ marginLeft: "auto", fontSize: "12px", color: "#98A2B3" }}>
              <Users style={{ width: "11px", height: "11px", display: "inline", marginRight: "3px" }} />
              {meeting.attendees?.length || 0}
            </span>
          </div>
        )}
      </div>
    </div>
  );
}

// ── Main Page ──────────────────────────────────────────────────────────────────
export default function MeetingsPage() {
  const { isMobile } = useLayout();
  const { t } = useLanguage();
  const { showToast, toastNode } = useToast();

  const PAGE_SIZE = 20;

  const [meetings, setMeetings] = useState([]);
  const [total, setTotal]       = useState(0);
  const [page, setPage]         = useState(1);
  const [loading, setLoading]   = useState(true);
  const [users, setUsers]       = useState([]);

  const [filterStatus, setFilterStatus]   = useState("");
  const [filterCategory, setFilterCategory] = useState("");

  const [showForm, setShowForm]     = useState(false);
  const [editTarget, setEditTarget] = useState(null);
  const [detailTarget, setDetailTarget] = useState(null);

  const STATUSES   = ["scheduled","in-progress","completed","cancelled"];
  const CATEGORIES = ["team-meeting","training","field-briefing","review","other"];

  const totalPages = Math.max(1, Math.ceil(total / PAGE_SIZE));

  const fetchMeetings = useCallback(async () => {
    setLoading(true);
    const params = { limit: PAGE_SIZE, offset: (page - 1) * PAGE_SIZE };
    if (filterStatus)   params.status   = filterStatus;
    if (filterCategory) params.category = filterCategory;

    const r = await meetingsApi.list(params);
    if (r?.success) {
      setMeetings(r.data?.meetings || []);
      setTotal(r.data?.total || 0);
    }
    setLoading(false);
  }, [page, filterStatus, filterCategory]);

  useEffect(() => { fetchMeetings(); }, [fetchMeetings]);

  useEffect(() => {
    usersApi.list({ limit: 200 }).then(r => {
      if (r?.success) setUsers(r.data?.users || []);
    });
  }, []);

  const onFilterChange = (setter) => (val) => { setter(val); setPage(1); };

  const statusOptions = [
    { value: "", label: t("meetings.filterStatus") },
    ...STATUSES.map(s => {
      const key = s === "in-progress" ? "inProgress" : s;
      return { value: s, label: t(`meetings.${key}`) };
    }),
  ];

  const categoryOptions = [
    { value: "", label: t("meetings.filterCategory") },
    ...CATEGORIES.map(c => ({
      value: c,
      label: t(`meetings.${c === "team-meeting" ? "teamMeeting" : c === "field-briefing" ? "fieldBriefing" : c}`),
    })),
  ];

  return (
    <div style={{ padding: isMobile ? "16px" : "24px", backgroundColor: "#F9FAFB", minHeight: "100vh" }}>
      {/* Header */}
      <div style={{ display: "flex", flexDirection: isMobile ? "column" : "row", alignItems: isMobile ? "stretch" : "flex-start", justifyContent: "space-between", gap: isMobile ? "12px" : "16px", marginBottom: "24px" }}>
        <div>
          <h1 style={{ fontSize: isMobile ? "20px" : "24px", fontWeight: "800", color: "#021A32", margin: 0 }}>{t("meetings.title")}</h1>
          <p style={{ fontSize: "14px", color: "#667085", marginTop: "4px" }}>{t("meetings.subtitle")} · {total} total</p>
        </div>
        <div style={{ display: "flex", gap: "8px", justifyContent: isMobile ? "space-between" : "flex-start" }}>
          <button onClick={() => fetchMeetings(true)} disabled={loading}
            style={{ padding: "9px 12px", borderRadius: "8px", border: "1px solid #D0D5DD", background: "#fff", cursor: "pointer" }}>
            <RefreshCw style={{ width: "14px", height: "14px", color: "#667085" }} />
          </button>
          <button onClick={() => { setEditTarget(null); setShowForm(true); }}
            style={{ display: "flex", alignItems: "center", justifyContent: "center", flex: isMobile ? 1 : "initial", gap: "8px", padding: "9px 16px", borderRadius: "8px", border: "none", background: "#021A32", color: "#fff", fontSize: "14px", fontWeight: "600", cursor: "pointer" }}>
            <Plus style={{ width: "15px", height: "15px" }} />{t("meetings.newMeeting")}
          </button>
        </div>
      </div>

      {/* Filters */}
      <div style={{ display: "flex", gap: "10px", marginBottom: "20px", flexWrap: "wrap", flexDirection: isMobile ? "column" : "row" }}>
        <SearchableSelect
          value={filterStatus} onChange={onFilterChange(setFilterStatus)}
          options={statusOptions}
          placeholder={t("meetings.filterStatus")}
          style={{ minWidth: isMobile ? "100%" : "160px" }}
        />
        <SearchableSelect
          value={filterCategory} onChange={onFilterChange(setFilterCategory)}
          options={categoryOptions}
          placeholder={t("meetings.filterCategory")}
          style={{ minWidth: isMobile ? "100%" : "180px" }}
        />
      </div>

      {/* Table */}
      <div style={{ backgroundColor: "#fff", border: "1px solid #E4E7EC", borderRadius: "12px", overflow: "hidden" }}>
        {loading ? (
          <div style={{ padding: "48px", textAlign: "center", color: "#98A2B3" }}>
            <Loader style={{ width: "24px", height: "24px", margin: "0 auto" }} />
          </div>
        ) : meetings.length === 0 ? (
          <div style={{ padding: "64px", textAlign: "center" }}>
            <CalendarDays style={{ width: "40px", height: "40px", color: "#D0D5DD", marginBottom: "12px" }} />
            <p style={{ color: "#98A2B3", margin: 0, fontSize: "14px" }}>{t("meetings.noMeetings")}</p>
          </div>
        ) : (
          <div style={{ overflowX: "auto", width: "100%", WebkitOverflowScrolling: "touch" }}>
            <table style={{ width: "100%", minWidth: isMobile ? "680px" : "100%", borderCollapse: "collapse" }}>
              <thead>
                <tr style={{ backgroundColor: "#F9FAFB" }}>
                  {[t("meetings.titleLabel"), t("meetings.organiser"), t("meetings.startAt"), t("meetings.duration"), t("meetings.attendees"), t("meetings.status"), ""].map((h, i) => (
                    <th key={i} style={{ padding: "10px 16px", textAlign: "left", fontSize: "12px", fontWeight: "600", color: "#667085", borderBottom: "1px solid #E4E7EC", whiteSpace: "nowrap" }}>{h}</th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {meetings.map(m => {
                  const dur = Math.round((new Date(m.endAt) - new Date(m.startAt)) / 60000);
                  const durLabel = dur >= 60 ? `${Math.floor(dur / 60)}h${dur % 60 ? ` ${dur % 60}m` : ""}` : `${dur}m`;
                  return (
                    <tr key={m.id} style={{ borderBottom: "1px solid #F2F4F7", cursor: "pointer" }}
                      onMouseEnter={e => e.currentTarget.style.backgroundColor = "#F9FAFB"}
                      onMouseLeave={e => e.currentTarget.style.backgroundColor = "transparent"}
                      onClick={() => setDetailTarget(m)}>
                      <td style={{ padding: "12px 16px", minWidth: "180px" }}>
                        <div style={{ fontWeight: "600", fontSize: "13px", color: "#021A32" }}>{m.title}</div>
                        <div style={{ marginTop: "3px" }}><CategoryBadge category={m.category} t={t} /></div>
                      </td>
                      <td style={{ padding: "12px 16px", whiteSpace: "nowrap" }}>
                        {m.organizer ? (
                          <div style={{ display: "flex", alignItems: "center", gap: "8px" }}>
                            <Avatar name={`${m.organizer.firstName} ${m.organizer.lastName}`} size={26} />
                            <div>
                              <div style={{ fontSize: "13px", fontWeight: "600", color: "#021A32" }}>{m.organizer.firstName} {m.organizer.lastName}</div>
                              <div style={{ fontSize: "11px", color: "#98A2B3" }}>{m.organizer.userCode}</div>
                            </div>
                          </div>
                        ) : <span style={{ color: "#98A2B3", fontSize: "13px" }}>—</span>}
                      </td>
                      <td style={{ padding: "12px 16px", fontSize: "13px", color: "#344054", whiteSpace: "nowrap" }}>
                        {new Date(m.startAt).toLocaleString("en-IN", { day: "numeric", month: "short", year: "numeric", hour: "2-digit", minute: "2-digit" })}
                      </td>
                      <td style={{ padding: "12px 16px", fontSize: "13px", color: "#344054", whiteSpace: "nowrap" }}>{durLabel}</td>
                      <td style={{ padding: "12px 16px", fontSize: "13px", color: "#344054", whiteSpace: "nowrap" }}>
                        <div style={{ display: "flex", alignItems: "center", gap: "4px" }}>
                          <Users style={{ width: "12px", height: "12px", color: "#98A2B3" }} />
                          {m.attendees?.length || 0}
                        </div>
                      </td>
                      <td style={{ padding: "12px 16px", whiteSpace: "nowrap" }}><StatusBadge status={m.status} t={t} /></td>
                      <td style={{ padding: "12px 16px", whiteSpace: "nowrap" }}>
                        <div style={{ display: "flex", gap: "8px", alignItems: "center" }} onClick={e => e.stopPropagation()}>
                          {m.status === "scheduled" && (
                            <button title="Edit" onClick={() => { setEditTarget(m); setShowForm(true); }}
                              style={{ background: "none", border: "none", cursor: "pointer", color: "#667085" }}>
                              <Edit2 style={{ width: "15px", height: "15px" }} />
                            </button>
                          )}
                          <button title="View" onClick={() => setDetailTarget(m)}
                            style={{ background: "none", border: "none", cursor: "pointer", color: "#2563EB" }}>
                            <ChevronRight style={{ width: "15px", height: "15px" }} />
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {totalPages > 1 && !loading && (
        <div style={{ display: "flex", flexDirection: isMobile ? "column" : "row", alignItems: isMobile ? "flex-start" : "center", justifyContent: "space-between", gap: isMobile ? "10px" : "0", padding: "12px 20px", borderTop: "1px solid #E4E7EC", backgroundColor: "#fff", borderRadius: "0 0 12px 12px", marginTop: "-1px" }}>
          <span style={{ fontSize: "13px", color: "#667085" }}>
            {(page - 1) * PAGE_SIZE + 1}–{Math.min(page * PAGE_SIZE, total)} / {total}
          </span>
          <div style={{ display: "flex", gap: "6px" }}>
            <button onClick={() => setPage(p => p - 1)} disabled={page === 1}
              style={{ padding: "5px 10px", borderRadius: "6px", border: "1px solid #E4E7EC", background: "none", cursor: page === 1 ? "not-allowed" : "pointer", opacity: page === 1 ? 0.4 : 1 }}>
              <ChevronLeft style={{ width: "14px", height: "14px" }} />
            </button>
            <span style={{ padding: "5px 14px", fontSize: "13px", color: "#344054", border: "1px solid #E4E7EC", borderRadius: "6px" }}>{page} / {totalPages}</span>
            <button onClick={() => setPage(p => p + 1)} disabled={page === totalPages}
              style={{ padding: "5px 10px", borderRadius: "6px", border: "1px solid #E4E7EC", background: "none", cursor: page === totalPages ? "not-allowed" : "pointer", opacity: page === totalPages ? 0.4 : 1 }}>
              <ChevronRight style={{ width: "14px", height: "14px" }} />
            </button>
          </div>
        </div>
      )}

      {/* Modals */}
      {showForm && (
        <MeetingFormModal
          meeting={editTarget}
          users={users}
          t={t}
          showToast={showToast}
          onClose={() => { setShowForm(false); setEditTarget(null); }}
          onSaved={() => { setShowForm(false); setEditTarget(null); fetchMeetings(true); }}
        />
      )}
      {detailTarget && (
        <MeetingDetailModal
          meeting={detailTarget}
          users={users}
          t={t}
          showToast={showToast}
          onClose={() => setDetailTarget(null)}
          onUpdated={() => { setDetailTarget(null); fetchMeetings(true); }}
        />
      )}

      {/* Toast */}
      {toastNode}
    </div>
  );
}
