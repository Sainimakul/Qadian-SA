"use client";

import React, { useEffect, useState, useCallback, useRef } from "react";
import dynamic from "next/dynamic";
import { useRouter } from "next/navigation";
import { useSelector } from "react-redux";
import { usersApi, boothsApi, teamsApi, areaAssignmentsApi, shiftsApi } from "@/lib/api";
import { useLanguage } from "@/context/LanguageContext";
import { useLayout } from "@/context/LayoutContext";
import SearchableSelect from "@/components/ui/SearchableSelect";
import ConfirmModal from "@/components/ui/ConfirmModal";
import { toast } from "react-toastify";
import { post, del } from "@/lib/api/methods";
import {
  Plus, Pencil, Trash2, X, Search, Eye,
  Shield, Users, UserCheck, ChevronLeft, ChevronRight, MapPin, User,
  CheckCircle, XCircle, Clock, UsersRound, BarChart3, Calendar,
  Phone, Mail,
} from "lucide-react";
import { get, patch } from "@/lib/api/methods";

const ShiftTrailMap = dynamic(
  () => import("@/components/ui/ShiftTrailMap"),
  { ssr: false, loading: () => <div style={{ height: 320, display: "flex", alignItems: "center", justifyContent: "center", color: "#98A2B3" }}>Loading map…</div> }
);

const ROLE_COLORS = {
  superadmin:    { bg: "#EFF8FF", text: "#175CD3" },
  super_manager: { bg: "#F5F3FF", text: "#7C3AED" },
  manager:       { bg: "#F0FDF4", text: "#16A34A" },
  volunteer:     { bg: "#FFF7ED", text: "#C2410C" },
  calling_team:  { bg: "#F5E6FF", text: "#7C3AED" },
};

const PAGE_SIZE = 10;

function Modal({ title, onClose, children, wide, extraWide }) {
  const { isMobile } = useLayout();
  return (
    <div style={{
      position: "fixed",
      inset: 0,
      backgroundColor: "rgba(0,0,0,0.45)",
      zIndex: 100,
      display: "flex",
      alignItems: isMobile ? "flex-end" : "center",
      justifyContent: "center",
      padding: isMobile ? "0" : "16px",
    }}>
      <div style={{
        backgroundColor: "#fff",
        borderRadius: isMobile ? "16px 16px 0 0" : "12px",
        width: "100%",
        maxWidth: isMobile ? "100%" : (extraWide ? "780px" : wide ? "560px" : "440px"),
        boxShadow: "0 20px 60px rgba(0,0,0,0.2)",
        minHeight: isMobile ? "auto" : "50vh",
        maxHeight: isMobile ? "92vh" : "90vh",
        overflowY: "auto",
        display: "flex",
        flexDirection: "column",
      }}>
        <div style={{
          display: "flex",
          alignItems: "center",
          justifyContent: "space-between",
          padding: isMobile ? "14px 16px" : "18px 24px",
          borderBottom: "1px solid #E4E7EC",
          position: "sticky",
          top: 0,
          backgroundColor: "#fff",
          zIndex: 10,
        }}>
          <span style={{ fontSize: isMobile ? "15px" : "16px", fontWeight: "700", color: "#182230" }}>{title}</span>
          <button onClick={onClose} style={{ background: "none", border: "none", cursor: "pointer", color: "#98A2B3", padding: "4px", display: "flex", alignItems: "center" }} aria-label="Close">
            <X style={{ width: "18px", height: "18px" }} />
          </button>
        </div>
        <div style={{ padding: isMobile ? "16px" : "24px", flex: 1 }}>{children}</div>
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

function ErrorBox({ children }) {
  return <div style={{ backgroundColor: "#FEF2F2", border: "1px solid #FECACA", borderRadius: "8px", padding: "10px 14px", marginBottom: "16px", fontSize: "13px", color: "#D92D20" }}>{children}</div>;
}

function RoleBadge({ role, t }) {
  const c = ROLE_COLORS[role] || ROLE_COLORS.volunteer;
  const fallback = { superadmin: "Super Admin", super_manager: "Super Manager", manager: "Manager", volunteer: "Volunteer" };
  const label = !role
    ? "—"
    : (t ? (t(`users.roles.${role}`) || role) : (fallback[role] || role));
  return <span style={{ backgroundColor: c.bg, color: c.text, fontSize: "12px", fontWeight: "600", padding: "2px 10px", borderRadius: "999px" }}>{label}</span>;
}

function Initials({ name, size = 34 }) {
  const parts = (name || "").split(" ").filter(Boolean);
  const init  = parts.map(p => p[0]).join("").slice(0, 2).toUpperCase() || "?";
  return (
    <div style={{ width: `${size}px`, height: `${size}px`, borderRadius: "8px", backgroundColor: "#021A32", display: "flex", alignItems: "center", justifyContent: "center", fontSize: size < 38 ? "12px" : "14px", fontWeight: "700", color: "#fff", flexShrink: 0 }}>
      {init}
    </div>
  );
}

function Avatar({ user, size = 34 }) {
  if (user?.profileImage) {
    return <img src={user.profileImage} alt="" style={{ width: `${size}px`, height: `${size}px`, borderRadius: "8px", objectFit: "cover", flexShrink: 0 }} />;
  }
  const name = `${user?.firstName || ""} ${user?.lastName || ""}`.trim();
  if (name) {
    return <Initials name={name} size={size} />;
  }
  // Generic person silhouette
  const iconSize = Math.round(size * 0.55);
  return (
    <div style={{ width: `${size}px`, height: `${size}px`, borderRadius: "8px", backgroundColor: "#021A32", display: "flex", alignItems: "center", justifyContent: "center", flexShrink: 0 }}>
      <User style={{ width: `${iconSize}px`, height: `${iconSize}px`, color: "rgba(255,255,255,0.5)" }} />
    </div>
  );
}

function StatusDot({ user, t }) {
  if (user.isBlocked)   return <span style={{ fontSize: "12px", color: "#D92D20", fontWeight: "600" }}>{t ? t("users.userStatus.blocked")   : "Blocked"}</span>;
  if (user.isSuspended) return <span style={{ fontSize: "12px", color: "#B54708", fontWeight: "600" }}>{t ? t("users.userStatus.suspended") : "Suspended"}</span>;
  return                       <span style={{ fontSize: "12px", color: "#027A48", fontWeight: "600" }}>{t ? t("users.userStatus.active")    : "Active"}</span>;
}

function Pagination({ page, totalPages, total, pageSize, onPage }) {
  const { isMobile } = useLayout();
  if (totalPages <= 1) return null;
  const from = (page - 1) * pageSize + 1;
  const to   = Math.min(page * pageSize, total);
  return (
    <div style={{
      display: "flex",
      alignItems: "center",
      justifyContent: "space-between",
      padding: isMobile ? "10px 12px" : "12px 20px",
      borderTop: "1px solid #E4E7EC",
      gap: "8px",
      flexWrap: isMobile ? "wrap" : "nowrap"
    }}>
      <span style={{ fontSize: isMobile ? "12px" : "13px", color: "#667085" }}>{from}–{to} / {total}</span>
      <div style={{ display: "flex", gap: "6px", marginLeft: isMobile ? "auto" : "0" }}>
        <button onClick={() => onPage(page - 1)} disabled={page === 1} style={{ padding: "5px 10px", borderRadius: "6px", border: "1px solid #E4E7EC", background: "none", cursor: page === 1 ? "not-allowed" : "pointer", opacity: page === 1 ? 0.4 : 1 }}>
          <ChevronLeft style={{ width: "14px", height: "14px" }} />
        </button>
        <span style={{ padding: "5px 12px", fontSize: isMobile ? "12px" : "13px", color: "#344054", border: "1px solid #E4E7EC", borderRadius: "6px" }}>{page} / {totalPages}</span>
        <button onClick={() => onPage(page + 1)} disabled={page === totalPages} style={{ padding: "5px 10px", borderRadius: "6px", border: "1px solid #E4E7EC", background: "none", cursor: page === totalPages ? "not-allowed" : "pointer", opacity: page === totalPages ? 0.4 : 1 }}>
          <ChevronRight style={{ width: "14px", height: "14px" }} />
        </button>
      </div>
    </div>
  );
}

function StatCard({ icon, label, value, sub, accent, isMobile }) {
  return (
    <div style={{ backgroundColor: "#fff", border: "1px solid #E4E7EC", borderRadius: "12px", padding: isMobile ? "12px" : "18px 20px", display: "flex", alignItems: "center", gap: isMobile ? "10px" : "14px" }}>
      <div style={{ width: isMobile ? "36px" : "44px", height: isMobile ? "36px" : "44px", borderRadius: "10px", backgroundColor: accent + "18", display: "flex", alignItems: "center", justifyContent: "center", flexShrink: 0 }}>
        {icon}
      </div>
      <div style={{ minWidth: 0 }}>
        <div style={{ fontSize: isMobile ? "11px" : "12px", color: "#667085", fontWeight: "500", marginBottom: "3px", whiteSpace: "nowrap", overflow: "hidden", textOverflow: "ellipsis" }}>{label}</div>
        <div style={{ fontSize: isMobile ? "20px" : "24px", fontWeight: "700", color: "#182230", lineHeight: 1 }}>{value}</div>
        {sub && <div style={{ fontSize: isMobile ? "10px" : "11px", color: "#98A2B3", marginTop: "3px", overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>{sub}</div>}
      </div>
    </div>
  );
}

function UserCard({ u, localities = [], onDetail, onEdit, onDelete, onUnassign, t }) {
  const asns = u.assignments || [];
  const allLocalityLevel = asns.length > 0 && asns.every(a => !a.boothId && a.localityId);
  const isAllLocalities = allLocalityLevel && asns.length >= localities.length && localities.length > 1;

  return (
    <div
      style={{
        backgroundColor: "#fff",
        border: "1px solid #E4E7EC",
        borderRadius: "12px",
        padding: "14px 16px",
        display: "flex",
        flexDirection: "column",
        gap: "12px",
        boxShadow: "0 1px 3px rgba(16, 24, 40, 0.05)",
      }}
    >
      {/* Top Identity Header */}
      <div style={{ display: "flex", alignItems: "flex-start", justifyContent: "space-between", gap: "10px" }}>
        <div style={{ display: "flex", alignItems: "center", gap: "12px", minWidth: 0 }}>
          <Avatar user={u} size={42} />
          <div style={{ minWidth: 0 }}>
            <div style={{ display: "flex", alignItems: "center", gap: "6px", flexWrap: "wrap" }}>
              <span style={{ fontSize: "14px", fontWeight: "700", color: "#182230", wordBreak: "break-word" }}>
                {u.firstName} {u.lastName}
              </span>
              {u.userCode && (
                <span style={{ fontSize: "11px", fontFamily: "monospace", color: "#475467", backgroundColor: "#F2F4F7", padding: "1px 6px", borderRadius: "4px" }}>
                  {u.userCode}
                </span>
              )}
            </div>
            <div style={{ fontSize: "12px", color: "#667085", marginTop: "2px", wordBreak: "break-all" }}>
              {u.role === "volunteer" && u.manager ? (
                <span>
                  Under <strong style={{ color: "#344054" }}>{u.manager.firstName} {u.manager.lastName}</strong>
                </span>
              ) : (
                u.email
              )}
            </div>
          </div>
        </div>

        <div style={{ display: "flex", flexDirection: "column", alignItems: "flex-end", gap: "4px", flexShrink: 0 }}>
          <RoleBadge role={u.role} t={t} />
          <StatusDot user={u} t={t} />
        </div>
      </div>

      {/* Extra contact info if available (phone or email when under manager) */}
      {(u.phone || (u.role === "volunteer" && u.manager && u.email)) && (
        <div style={{ display: "flex", flexWrap: "wrap", gap: "12px", fontSize: "12px", color: "#667085", borderTop: "1px solid #F2F4F7", paddingTop: "8px" }}>
          {u.role === "volunteer" && u.manager && u.email && (
            <div style={{ display: "flex", alignItems: "center", gap: "5px" }}>
              <Mail style={{ width: "12px", height: "12px", color: "#98A2B3" }} />
              <span>{u.email}</span>
            </div>
          )}
          {u.phone && (
            <div style={{ display: "flex", alignItems: "center", gap: "5px" }}>
              <Phone style={{ width: "12px", height: "12px", color: "#98A2B3" }} />
              <span>{u.phone}</span>
            </div>
          )}
        </div>
      )}

      {/* Area Assignments Section */}
      <div style={{ backgroundColor: "#F9FAFB", border: "1px solid #F2F4F7", borderRadius: "8px", padding: "10px 12px" }}>
        <div style={{ fontSize: "11px", fontWeight: "700", color: "#667085", textTransform: "uppercase", letterSpacing: "0.04em", marginBottom: "6px", display: "flex", alignItems: "center", gap: "5px" }}>
          <MapPin style={{ width: "12px", height: "12px", color: "#175CD3" }} />
          <span>{t ? t("users.table.assignments") : "Area Assignments"}</span>
        </div>
        <div style={{ display: "flex", flexWrap: "wrap", gap: "6px", alignItems: "center" }}>
          {asns.length === 0 ? (
            <span style={{ fontSize: "12px", color: "#98A2B3", fontStyle: "italic" }}>
              {t ? t("users.table.unassigned") : "Unassigned"}
            </span>
          ) : isAllLocalities ? (
            <span style={{ display: "inline-flex", alignItems: "center", gap: "5px", backgroundColor: "#ECFDF5", border: "1px solid #A7F3D0", borderRadius: "6px", padding: "3px 10px", fontSize: "12px", color: "#059669", fontWeight: "600" }}>
              <MapPin style={{ width: "11px", height: "11px" }} />
              {t ? t("users.form.addAllLocalities") || "All Localities" : "All Localities"}
            </span>
          ) : (
            <>
              {asns.slice(0, 4).map(a => (
                <span
                  key={a.id}
                  style={{
                    display: "inline-flex",
                    alignItems: "center",
                    gap: "5px",
                    backgroundColor: "#fff",
                    border: "1px solid #D0D5DD",
                    borderRadius: "6px",
                    padding: "3px 8px",
                    fontSize: "12px",
                    color: "#344054",
                    fontWeight: "500"
                  }}
                >
                  <span>{a.booth ? `#${a.booth.boothNumber}` : a.locality?.name}</span>
                  <button
                    type="button"
                    onClick={(e) => { e.stopPropagation(); onUnassign(a.id); }}
                    title="Remove assignment"
                    style={{ background: "none", border: "none", cursor: "pointer", padding: "1px", lineHeight: 0, color: "#98A2B3", display: "flex", alignItems: "center" }}
                  >
                    <X style={{ width: "11px", height: "11px" }} />
                  </button>
                </span>
              ))}
              {asns.length > 4 && (
                <span style={{ fontSize: "12px", color: "#667085", fontWeight: "500" }}>
                  +{asns.length - 4} more
                </span>
              )}
            </>
          )}
        </div>
      </div>

      {/* Footer Action Buttons */}
      <div style={{ display: "flex", gap: "8px", paddingTop: "2px" }}>
        <button
          type="button"
          onClick={() => onDetail(u)}
          style={{
            flex: 1,
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            gap: "5px",
            padding: "8px 12px",
            border: "1px solid #D0D5DD",
            borderRadius: "8px",
            backgroundColor: "#fff",
            fontSize: "13px",
            fontWeight: "600",
            color: "#344054",
            cursor: "pointer",
            boxShadow: "0 1px 2px rgba(16, 24, 40, 0.05)"
          }}
        >
          <Eye style={{ width: "14px", height: "14px", color: "#667085" }} />
          <span>{t ? t("common.view") : "View"}</span>
        </button>
        <button
          type="button"
          onClick={() => onEdit(u)}
          style={{
            flex: 1,
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            gap: "5px",
            padding: "8px 12px",
            border: "1px solid #021A32",
            borderRadius: "8px",
            backgroundColor: "#021A32",
            fontSize: "13px",
            fontWeight: "600",
            color: "#fff",
            cursor: "pointer",
            boxShadow: "0 1px 2px rgba(16, 24, 40, 0.05)"
          }}
        >
          <Pencil style={{ width: "13px", height: "13px" }} />
          <span>{t ? t("common.edit") || "Edit" : "Edit"}</span>
        </button>
        <button
          type="button"
          onClick={() => onDelete(u)}
          title="Delete User"
          style={{
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            padding: "8px 12px",
            border: "1px solid #FECACA",
            borderRadius: "8px",
            backgroundColor: "#FEF2F2",
            color: "#D92D20",
            cursor: "pointer"
          }}
        >
          <Trash2 style={{ width: "14px", height: "14px" }} />
        </button>
      </div>
    </div>
  );
}

const AVAIL_COLORS = {
  available:   { bg: "#ECFDF3", text: "#027A48" },
  "on-leave":  { bg: "#FFFAEB", text: "#B54708" },
  unavailable: { bg: "#FEF2F2", text: "#D92D20" },
};

const CR_STATUS_COLORS = {
  pending:  { bg: "#FFFAEB", text: "#B54708" },
  approved: { bg: "#ECFDF3", text: "#027A48" },
  rejected: { bg: "#FEF2F2", text: "#D92D20" },
};

function CorrectionStatusBadge({ status, t }) {
  const c = CR_STATUS_COLORS[status] || CR_STATUS_COLORS.pending;
  const labels = { pending: "statusPending", approved: "statusApproved", rejected: "statusRejected" };
  return (
    <span style={{ backgroundColor: c.bg, color: c.text, fontSize: "11px", fontWeight: "600", padding: "2px 8px", borderRadius: "999px" }}>
      {t ? t(`users.corrections.${labels[status]}`) : status}
    </span>
  );
}

function fmtShiftDate(dateStr) {
  if (!dateStr) return "—";
  return new Date(dateStr).toLocaleDateString([], { dateStyle: "medium" });
}

function fmtShiftTime(dateStr) {
  if (!dateStr) return "—";
  return new Date(dateStr).toLocaleTimeString([], { timeStyle: "short" });
}

function fmtShiftDateTime(dateStr) {
  if (!dateStr) return "—";
  return new Date(dateStr).toLocaleString([], { dateStyle: "short", timeStyle: "short" });
}

function shiftDuration(start, end) {
  if (!start || !end) return "—";
  const ms = new Date(end) - new Date(start);
  const h  = Math.floor(ms / 3600000);
  const m  = Math.floor((ms % 3600000) / 60000);
  return h > 0 ? `${h}h ${m}m` : `${m}m`;
}

const SHIFT_STATUS_COLORS = {
  scheduled: { bg: "#EFF8FF", text: "#175CD3" },
  active:    { bg: "#ECFDF3", text: "#027A48" },
  completed: { bg: "#F0FDF4", text: "#15803D" },
  missed:    { bg: "#FFF1F3", text: "#C01048" },
};

function ShiftStatusBadge({ status, t }) {
  const c = SHIFT_STATUS_COLORS[status] || SHIFT_STATUS_COLORS.scheduled;
  const label = status === "active"
    ? (t ? t("shifts.active") || "Going On" : "Going On")
    : (t ? (t(`shifts.${status}`) || status) : status);
  return (
    <span style={{ backgroundColor: c.bg, color: c.text, fontSize: "11px", fontWeight: "600", padding: "2px 8px", borderRadius: "999px", display: "inline-flex", alignItems: "center", gap: "5px" }}>
      {status === "active" && (
        <span style={{ width: "6px", height: "6px", borderRadius: "50%", backgroundColor: "#027A48" }} />
      )}
      {label}
    </span>
  );
}

function ShiftTimelineItem({ color, bg, label, time, notes }) {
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

function ShiftDetailView({ shift, onBack, t }) {
  const [detail, setDetail]   = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let active = true;
    shiftsApi.get(shift.id).then(res => {
      if (!active) return;
      if (res.success) setDetail(res.data);
      setLoading(false);
    }).catch(() => {
      if (active) setLoading(false);
    });
    return () => { active = false; };
  }, [shift.id]);

  if (loading) {
    return (
      <div style={{ textAlign: "center", padding: "48px 0", color: "#98A2B3", fontSize: "13px" }}>
        Loading shift details & map…
      </div>
    );
  }

  if (!detail || !detail.shift) {
    return (
      <div style={{ textAlign: "center", padding: "32px 0" }}>
        <p style={{ color: "#D92D20", fontSize: "13px" }}>Failed to load shift details.</p>
        <button
          onClick={onBack}
          style={{ padding: "6px 14px", borderRadius: "6px", border: "1px solid #D0D5DD", background: "none", cursor: "pointer", fontSize: "12px", marginTop: "8px" }}
        >
          {t ? t("common.back") || "Back to Shifts" : "Back to Shifts"}
        </button>
      </div>
    );
  }

  const { shift: s, checkins = [], trail = [] } = detail;
  const startCI = checkins.find(c => c.type === "shift-start");
  const endCI   = checkins.find(c => c.type === "shift-end");
  const visits  = checkins.filter(c => c.type === "field-visit");

  const fmtTs = (ts) => ts ? new Date(ts).toLocaleString([], { dateStyle: "short", timeStyle: "short" }) : "—";

  const validCheckinPoints = checkins
    .filter(c => c.latitude != null && c.longitude != null)
    .map(c => ({
      latitude: c.latitude,
      longitude: c.longitude,
      recordedAt: c.timestamp,
    }));
  const mapTrail = trail.length > 0 ? trail : validCheckinPoints;
  const hasMapPoints = mapTrail.length > 0 || visits.some(v => v.latitude != null && v.longitude != null);

  return (
    <div>
      {/* Top back & status bar */}
      <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", marginBottom: "16px" }}>
        <button
          onClick={onBack}
          style={{ display: "flex", alignItems: "center", gap: "6px", background: "none", border: "1px solid #D0D5DD", borderRadius: "8px", padding: "6px 12px", cursor: "pointer", fontSize: "13px", fontWeight: "600", color: "#344054" }}
        >
          <ChevronLeft style={{ width: "16px", height: "16px" }} />
          {t ? t("common.back") || "Back to Shifts" : "Back to Shifts"}
        </button>
        <ShiftStatusBadge status={s.status} t={t} />
      </div>

      {/* Summary info cards */}
      <div style={{ display: "grid", gridTemplateColumns: "repeat(3, 1fr)", gap: "10px", marginBottom: "18px" }}>
        <div style={{ backgroundColor: "#F9FAFB", border: "1px solid #F2F4F7", borderRadius: "8px", padding: "12px 14px" }}>
          <div style={{ fontSize: "11px", color: "#98A2B3", fontWeight: "500", textTransform: "uppercase", letterSpacing: "0.04em", marginBottom: "4px" }}>
            Booth / Area
          </div>
          <div style={{ fontSize: "13px", color: "#182230", fontWeight: "600" }}>
            {s.booth ? `Booth #${s.booth.boothNumber} — ${s.booth.name}` : "General Area"}
          </div>
        </div>
        <div style={{ backgroundColor: "#F9FAFB", border: "1px solid #F2F4F7", borderRadius: "8px", padding: "12px 14px" }}>
          <div style={{ fontSize: "11px", color: "#98A2B3", fontWeight: "500", textTransform: "uppercase", letterSpacing: "0.04em", marginBottom: "4px" }}>
            Scheduled
          </div>
          <div style={{ fontSize: "13px", color: "#182230", fontWeight: "600" }}>
            {fmtShiftDateTime(s.scheduledStart)}
          </div>
          <div style={{ fontSize: "11px", color: "#667085" }}>
            to {fmtShiftTime(s.scheduledEnd)} ({shiftDuration(s.scheduledStart, s.scheduledEnd)})
          </div>
        </div>
        <div style={{ backgroundColor: "#F9FAFB", border: "1px solid #F2F4F7", borderRadius: "8px", padding: "12px 14px" }}>
          <div style={{ fontSize: "11px", color: "#98A2B3", fontWeight: "500", textTransform: "uppercase", letterSpacing: "0.04em", marginBottom: "4px" }}>
            Activity
          </div>
          <div style={{ fontSize: "13px", color: "#182230", fontWeight: "600" }}>
            {visits.length} field visit{visits.length !== 1 ? "s" : ""}
          </div>
          <div style={{ fontSize: "11px", color: "#667085" }}>
            {checkins.length} check-in{checkins.length !== 1 ? "s" : ""} total
          </div>
        </div>
      </div>

      {s.notes && (
        <div style={{ marginBottom: "16px", padding: "10px 14px", backgroundColor: "#F9FAFB", border: "1px solid #E4E7EC", borderRadius: "8px", fontSize: "12px", color: "#475467" }}>
          <strong>Note:</strong> {s.notes}
        </div>
      )}

      {/* Timeline */}
      <div style={{ marginBottom: "20px" }}>
        <div style={{ fontSize: "12px", fontWeight: "700", color: "#344054", textTransform: "uppercase", letterSpacing: ".5px", marginBottom: "12px" }}>
          {t ? t("shifts.timeline") || "Timeline" : "Timeline"}
        </div>
        {checkins.length === 0 ? (
          <p style={{ fontSize: "13px", color: "#98A2B3", margin: 0 }}>
            {t ? t("shifts.noCheckins") || "No check-ins recorded for this shift yet." : "No check-ins recorded for this shift yet."}
          </p>
        ) : (
          <div style={{ position: "relative", paddingLeft: "24px" }}>
            <div style={{ position: "absolute", left: "7px", top: "8px", bottom: "8px", width: "2px", backgroundColor: "#E4E7EC" }} />

            {startCI && (
              <ShiftTimelineItem
                color="#027A48" bg="#ECFDF3"
                label={t ? t("shifts.checkInTime") || "Shift Started" : "Shift Started"}
                time={fmtTs(startCI.timestamp)}
              />
            )}

            {visits.map((v, i) => {
              const notesText = [v.purpose, v.notes].filter(Boolean).join(" — ");
              return (
                <ShiftTimelineItem
                  key={v.id}
                  color="#D92D20" bg="#FEF2F2"
                  label={`${t ? t("shifts.fieldVisitAt") || "Field Visit" : "Field Visit"} #${i + 1}${v.booth ? ` — ${v.booth.name || "Booth #" + v.booth.boothNumber}` : ""}`}
                  time={fmtTs(v.timestamp)}
                  notes={notesText || undefined}
                />
              );
            })}

            {endCI && (
              <ShiftTimelineItem
                color="#175CD3" bg="#EFF8FF"
                label={t ? t("shifts.checkOutTime") || "Shift Ended" : "Shift Ended"}
                time={fmtTs(endCI.timestamp)}
              />
            )}
          </div>
        )}
      </div>

      {/* Map Section */}
      <div>
        <div style={{ fontSize: "12px", fontWeight: "700", color: "#344054", textTransform: "uppercase", letterSpacing: ".5px", marginBottom: "10px" }}>
          {t ? t("shifts.trailMap") || "Shift Trail & Map" : "Shift Trail & Map"}
        </div>
        {!hasMapPoints ? (
          <div style={{ padding: "28px", textAlign: "center", border: "1px dashed #E4E7EC", borderRadius: "10px", color: "#98A2B3", fontSize: "13px" }}>
            {t ? t("shifts.noTrail") || "No GPS trail or location coordinates recorded for this shift." : "No GPS trail or location coordinates recorded for this shift."}
          </div>
        ) : (
          <div style={{ border: "1px solid #E4E7EC", borderRadius: "10px", overflow: "hidden" }}>
            <ShiftTrailMap
              trail={mapTrail}
              visits={visits.map(v => ({ ...v, recordedAt: v.timestamp }))}
              height={340}
            />
          </div>
        )}
      </div>
    </div>
  );
}

function UserDetailModal({ user: initialUser, localities = [], onClose, onEdit, onUserUpdated, t }) {
  const { isMobile } = useLayout();
  const [user, setUser]           = useState(initialUser);
  const [activeTab, setActiveTab] = useState("info");
  const [perf, setPerf]           = useState(null);
  const [corrections, setCorrections] = useState(null);
  const [shifts, setShifts]       = useState(null);
  const [shiftsLoading, setShiftsLoading] = useState(false);
  const [shiftFilter, setShiftFilter] = useState("all");
  const [selectedShift, setSelectedShift] = useState(null);
  const [reviewingId, setReviewingId] = useState(null);
  const [reviewNote, setReviewNote]   = useState("");
  const [actionLoading, setActionLoading] = useState(false);
  const loadedTabs = useRef(new Set());

  // Refresh user data to ensure latest assignments are present
  useEffect(() => {
    get(`/api/users/${initialUser.id}`).then(r => {
      if (r.success && r.data?.user) {
        setUser(r.data.user);
      }
    });
  }, [initialUser.id]);

  useEffect(() => {
    if (activeTab === "shifts" && !loadedTabs.current.has("shifts")) {
      loadedTabs.current.add("shifts");
      setShiftsLoading(true);
      shiftsApi.list({ userId: user.id, limit: 100 }).then(r => {
        setShiftsLoading(false);
        if (r.success) setShifts(r.data?.shifts || []);
        else setShifts([]);
      }).catch(() => {
        setShiftsLoading(false);
        setShifts([]);
      });
    }
    if (activeTab === "performance" && !loadedTabs.current.has("performance")) {
      loadedTabs.current.add("performance");
      get(`/api/users/${user.id}/performance`).then(r => {
        if (r.success) setPerf(r.data);
      });
    }
    if (activeTab === "corrections" && !loadedTabs.current.has("corrections")) {
      loadedTabs.current.add("corrections");
      get(`/api/users/correction-requests?requesterId=${user.id}`).then(r => {
        if (r.success) setCorrections(r.data.correctionRequests ?? []);
      });
    }
  }, [activeTab, user.id]);

  const handleReview = async (crId, action) => {
    setActionLoading(true);
    const res = await patch(`/api/users/correction-requests/${crId}`, { action, reviewNote });
    setActionLoading(false);
    if (res.success) {
      setCorrections(prev => prev.map(c => c.id === crId ? { ...c, status: action === "approve" ? "approved" : "rejected", reviewNote } : c));
      setReviewingId(null);
      setReviewNote("");
      if (action === "approve") {
        const userRes = await get(`/api/users/${user.id}`);
        if (userRes.success) {
          setUser(userRes.data.user);
          onUserUpdated?.(userRes.data.user);
        }
      }
    }
  };

  const tabs = [
    { key: "info",         label: t ? t("users.detail.tabInfo")         : "Info" },
    { key: "shifts",       label: t ? t("users.detail.tabShifts")       : "Shifts" },
    { key: "performance",  label: t ? t("users.detail.tabPerformance")  : "Performance" },
    { key: "corrections",  label: t ? t("users.detail.tabCorrections")  : "Corrections" },
  ];

  const availLabel = user.availabilityStatus
    ? (t ? t(`users.availability.${user.availabilityStatus}`) : user.availabilityStatus)
    : null;
  const availColor = AVAIL_COLORS[user.availabilityStatus] || AVAIL_COLORS.available;

  // Check if user has all localities assigned (just like in create and edit user)
  const asns = user.assignments || [];
  const allLocalityIds = new Set((localities || []).map(l => l.id));
  const allLocalityLevel = asns.length > 0 && asns.every(a => a.localityId && !a.boothId);
  const coversAll = allLocalityLevel && (
    localities && localities.length > 0
      ? (asns.every(a => allLocalityIds.has(a.localityId)) && asns.length >= allLocalityIds.size)
      : false
  );

  const filteredShifts = (shifts || []).filter(s => {
    if (shiftFilter === "all") return true;
    if (shiftFilter === "active") return s.status === "active";
    if (shiftFilter === "completed") return s.status === "completed";
    if (shiftFilter === "scheduled") return s.status === "scheduled";
    return s.status === shiftFilter;
  });

  return (
    <Modal title={`${user.firstName} ${user.lastName}`} onClose={onClose} extraWide>
      {/* Header */}
      <div style={{
        display: "flex",
        alignItems: isMobile ? "flex-start" : "center",
        gap: isMobile ? "12px" : "16px",
        marginBottom: "20px",
        flexDirection: isMobile ? "column" : "row"
      }}>
        <Avatar user={user} size={isMobile ? 46 : 52} />
        <div>
          <div style={{ fontSize: isMobile ? "16px" : "18px", fontWeight: "700", color: "#182230" }}>{user.firstName} {user.lastName}</div>
          <div style={{ fontSize: "13px", color: "#667085", marginTop: "2px" }}>{user.email}</div>
          <div style={{ marginTop: "6px", display: "flex", gap: "8px", alignItems: "center", flexWrap: "wrap" }}>
            <RoleBadge role={user.role} t={t} />
            <StatusDot user={user} t={t} />
            {user.userCode && <span style={{ fontSize: "12px", color: "#98A2B3", fontFamily: "monospace" }}>{user.userCode}</span>}
            {availLabel && (
              <span style={{ backgroundColor: availColor.bg, color: availColor.text, fontSize: "11px", fontWeight: "600", padding: "2px 8px", borderRadius: "999px" }}>
                {availLabel}
              </span>
            )}
          </div>
        </div>
      </div>

      {/* Tabs */}
      <div style={{
        display: "flex",
        gap: "0",
        borderBottom: "1px solid #E4E7EC",
        marginBottom: "20px",
        overflowX: "auto",
        scrollbarWidth: "none",
        WebkitOverflowScrolling: "touch"
      }}>
        {tabs.map(tab => (
          <button key={tab.key} onClick={() => { setActiveTab(tab.key); setSelectedShift(null); }} style={{
            padding: isMobile ? "8px 12px" : "8px 16px", background: "none", border: "none", cursor: "pointer",
            fontSize: "13px", fontWeight: activeTab === tab.key ? "700" : "500",
            color: activeTab === tab.key ? "#021A32" : "#667085",
            borderBottom: activeTab === tab.key ? "2px solid #021A32" : "2px solid transparent",
            marginBottom: "-1px",
            whiteSpace: "nowrap",
            flexShrink: 0,
          }}>
            {tab.label}
          </button>
        ))}
      </div>

      {/* Info tab */}
      {activeTab === "info" && (
        <>
          <div style={{
            display: "grid",
            gridTemplateColumns: isMobile ? "repeat(auto-fit, minmax(130px, 1fr))" : "repeat(3,1fr)",
            gap: isMobile ? "8px" : "10px",
            marginBottom: "20px"
          }}>
            {[
              { label: t ? t("users.detail.phone")       : "Phone",       value: user.phone || (t ? t("users.detail.notSet") : "Not set") },
              { label: t ? t("users.detail.joined")      : "Joined",      value: new Date(user.createdAt).toLocaleDateString() },
              { label: t ? t("users.detail.assignments") : "Assignments", value: coversAll ? (t ? t("users.form.addAllLocalities") || "All Localities" : "All Localities") : (asns.length || 0) },
              ...(user.role === "volunteer" ? [{
                label: "Manager",
                value: user.manager ? `${user.manager.firstName} ${user.manager.lastName}` : "Unassigned",
              }] : []),
              {
                label: t ? t("users.detail.deviceToken") : "Device Token",
                value: user.deviceToken
                  ? (t ? t("users.detail.deviceRegistered")    : "Registered")
                  : (t ? t("users.detail.deviceNotRegistered") : "Not registered"),
              },
              {
                label: t ? t("users.detail.onboarding") : "Onboarding",
                value: user.onboardingAcknowledgedAt
                  ? `${t ? t("users.detail.onboardingDone") : "Done"} ${new Date(user.onboardingAcknowledgedAt).toLocaleDateString()}`
                  : (t ? t("users.detail.onboardingPending") : "Pending"),
              },
            ].map(item => (
              <div key={item.label} style={{ backgroundColor: "#F9FAFB", border: "1px solid #F2F4F7", borderRadius: "8px", padding: "12px 14px" }}>
                <div style={{ fontSize: "11px", color: "#98A2B3", fontWeight: "500", marginBottom: "4px", textTransform: "uppercase", letterSpacing: "0.04em" }}>{item.label}</div>
                <div style={{ fontSize: "13px", color: "#182230", fontWeight: "600" }}>{item.value}</div>
              </div>
            ))}
          </div>

          {/* Area Assignments */}
          {asns.length > 0 ? (
            <div style={{ marginBottom: "20px" }}>
              <div style={{ fontSize: "12px", fontWeight: "700", color: "#667085", textTransform: "uppercase", letterSpacing: "0.04em", marginBottom: "10px" }}>
                {t ? t("users.detail.areaAssignments") : "Area Assignments"}
              </div>
              {coversAll ? (
                <div style={{ display: "flex", alignItems: "center", gap: "12px", backgroundColor: "#ECFDF5", border: "1px solid #A7F3D0", borderRadius: "10px", padding: "14px 16px" }}>
                  <div style={{ width: "32px", height: "32px", borderRadius: "8px", backgroundColor: "#D1FAE5", display: "flex", alignItems: "center", justifyContent: "center", flexShrink: 0 }}>
                    <MapPin style={{ width: "16px", height: "16px", color: "#059669" }} />
                  </div>
                  <div>
                    <div style={{ fontSize: "13px", fontWeight: "700", color: "#065F46" }}>
                      {t ? t("users.form.addAllLocalities") || "All Localities" : "All Localities"}
                    </div>
                    <div style={{ fontSize: "12px", color: "#059669", marginTop: "2px" }}>
                      {t ? t("users.form.allBooths") || "All booths in every locality" : "All booths in every locality"}
                    </div>
                  </div>
                </div>
              ) : (
                <div style={{ border: "1px solid #E4E7EC", borderRadius: "10px", overflow: "hidden" }}>
                  {asns.map((a, i) => (
                    <div key={a.id} style={{ display: "flex", alignItems: "center", gap: "12px", padding: "11px 14px", borderBottom: i < asns.length - 1 ? "1px solid #F2F4F7" : "none" }}>
                      <div style={{ width: "30px", height: "30px", borderRadius: "8px", backgroundColor: a.booth ? "#EFF8FF" : "#ECFDF3", display: "flex", alignItems: "center", justifyContent: "center" }}>
                        <MapPin style={{ width: "13px", height: "13px", color: a.booth ? "#175CD3" : "#027A48" }} />
                      </div>
                      <div>
                        <div style={{ fontSize: "13px", fontWeight: "600", color: "#182230" }}>
                          {a.booth ? `Booth #${a.booth.boothNumber} — ${a.booth.name}` : a.locality?.name}
                        </div>
                        <div style={{ fontSize: "11px", color: "#98A2B3" }}>
                          {a.booth ? (t ? t("users.detail.boothAssignment") : "Booth assignment") : (t ? t("users.detail.localityAssignment") : "Locality assignment")}
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          ) : (
            <div style={{ marginBottom: "20px" }}>
              <div style={{ fontSize: "12px", fontWeight: "700", color: "#667085", textTransform: "uppercase", letterSpacing: "0.04em", marginBottom: "8px" }}>
                {t ? t("users.detail.areaAssignments") : "Area Assignments"}
              </div>
              <span style={{ fontSize: "13px", color: "#98A2B3" }}>{t ? t("users.form.noAreasAssigned") || "No areas assigned yet" : "No areas assigned yet"}</span>
            </div>
          )}

          {/* Skills */}
          <div style={{ marginBottom: "20px" }}>
            <div style={{ fontSize: "12px", fontWeight: "700", color: "#667085", textTransform: "uppercase", letterSpacing: "0.04em", marginBottom: "8px" }}>
              {t ? t("users.detail.skills") : "Skills"}
            </div>
            {user.skills?.length > 0 ? (
              <div style={{ display: "flex", flexWrap: "wrap", gap: "6px" }}>
                {user.skills.map((s, i) => (
                  <span key={i} style={{ backgroundColor: "#EFF8FF", color: "#175CD3", fontSize: "12px", fontWeight: "500", padding: "3px 10px", borderRadius: "999px" }}>{s}</span>
                ))}
              </div>
            ) : (
              <span style={{ fontSize: "13px", color: "#98A2B3" }}>{t ? t("users.detail.noSkills") : "No skills listed"}</span>
            )}
          </div>
        </>
      )}

      {/* Shifts tab */}
      {activeTab === "shifts" && (
        <div>
          {selectedShift ? (
            <ShiftDetailView shift={selectedShift} onBack={() => setSelectedShift(null)} t={t} />
          ) : (
            <>
              {/* Filter pills */}
              <div style={{ display: "flex", gap: "8px", marginBottom: "16px", flexWrap: "wrap", alignItems: "center" }}>
                {[
                  { key: "all", label: "All" },
                  { key: "active", label: "Going On" },
                  { key: "completed", label: "Completed" },
                  { key: "scheduled", label: "Scheduled" },
                ].map(f => {
                  const count = shifts ? (
                    f.key === "all" ? shifts.length : shifts.filter(s => s.status === f.key).length
                  ) : 0;
                  return (
                    <button
                      key={f.key}
                      onClick={() => setShiftFilter(f.key)}
                      style={{
                        padding: "5px 12px",
                        borderRadius: "999px",
                        border: "1px solid " + (shiftFilter === f.key ? "#021A32" : "#D0D5DD"),
                        backgroundColor: shiftFilter === f.key ? "#021A32" : "#fff",
                        color: shiftFilter === f.key ? "#fff" : "#344054",
                        fontSize: "12px",
                        fontWeight: "600",
                        cursor: "pointer",
                        display: "flex",
                        alignItems: "center",
                        gap: "6px",
                      }}
                    >
                      {f.label}
                      <span style={{
                        padding: "1px 6px",
                        borderRadius: "999px",
                        fontSize: "10px",
                        backgroundColor: shiftFilter === f.key ? "rgba(255,255,255,0.2)" : "#F2F4F7",
                        color: shiftFilter === f.key ? "#fff" : "#667085",
                      }}>
                        {count}
                      </span>
                    </button>
                  );
                })}
              </div>

              {shiftsLoading ? (
                <div style={{ textAlign: "center", padding: "40px 0", color: "#98A2B3", fontSize: "13px" }}>
                  Loading shifts…
                </div>
              ) : filteredShifts.length === 0 ? (
                <div style={{ textAlign: "center", padding: "40px 0", border: "1px dashed #E4E7EC", borderRadius: "10px", color: "#98A2B3", fontSize: "13px" }}>
                  {shifts && shifts.length > 0 ? "No shifts match this filter." : "No shifts assigned to this user."}
                </div>
              ) : (
                <div style={{ display: "flex", flexDirection: "column", gap: "10px" }}>
                  {filteredShifts.map(s => (
                    <div
                      key={s.id}
                      onClick={() => setSelectedShift(s)}
                      style={{
                        border: "1px solid",
                        borderColor: s.status === "active" ? "#A7F3D0" : "#E4E7EC",
                        borderRadius: "10px",
                        padding: "14px 16px",
                        backgroundColor: s.status === "active" ? "#F9FEFA" : "#fff",
                        cursor: "pointer",
                        display: "flex",
                        alignItems: "center",
                        justifyContent: "space-between",
                        transition: "all 0.15s ease",
                      }}
                      onMouseEnter={e => {
                        e.currentTarget.style.backgroundColor = s.status === "active" ? "#F0FDF4" : "#F9FAFB";
                        e.currentTarget.style.boxShadow = "0 2px 8px rgba(0,0,0,0.06)";
                      }}
                      onMouseLeave={e => {
                        e.currentTarget.style.backgroundColor = s.status === "active" ? "#F9FEFA" : "#fff";
                        e.currentTarget.style.boxShadow = "none";
                      }}
                    >
                      <div style={{ display: "flex", alignItems: "center", gap: "12px", minWidth: 0, flex: 1 }}>
                        <div style={{
                          width: "36px", height: "36px", borderRadius: "8px",
                          backgroundColor: s.status === "active" ? "#ECFDF3" : s.status === "completed" ? "#F0FDF4" : "#EFF8FF",
                          display: "flex", alignItems: "center", justifyContent: "center", flexShrink: 0,
                        }}>
                          <Clock style={{
                            width: "18px", height: "18px",
                            color: s.status === "active" ? "#027A48" : s.status === "completed" ? "#15803D" : "#175CD3"
                          }} />
                        </div>
                        <div style={{ minWidth: 0 }}>
                          <div style={{ display: "flex", alignItems: "center", gap: "8px", flexWrap: "wrap", marginBottom: "3px" }}>
                            <span style={{ fontSize: "14px", fontWeight: "600", color: "#182230" }}>
                              {fmtShiftDate(s.scheduledStart)}
                            </span>
                            <ShiftStatusBadge status={s.status} t={t} />
                          </div>
                          <div style={{ fontSize: "12px", color: "#667085", display: "flex", alignItems: "center", gap: "10px", flexWrap: "wrap" }}>
                            <span>{fmtShiftTime(s.scheduledStart)} – {fmtShiftTime(s.scheduledEnd)} ({shiftDuration(s.scheduledStart, s.scheduledEnd)})</span>
                            {s.booth && (
                              <span style={{ display: "inline-flex", alignItems: "center", gap: "3px" }}>
                                <MapPin style={{ width: "11px", height: "11px", color: "#98A2B3" }} />
                                Booth #{s.booth.boothNumber} — {s.booth.name}
                              </span>
                            )}
                          </div>
                          {s.notes && (
                            <div style={{ fontSize: "11px", color: "#98A2B3", marginTop: "2px", overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>
                              {s.notes}
                            </div>
                          )}
                        </div>
                      </div>

                      <div style={{ display: "flex", alignItems: "center", gap: "4px", color: "#175CD3", fontSize: "12px", fontWeight: "600", flexShrink: 0, marginLeft: "12px" }}>
                        View Details & Map <ChevronRight style={{ width: "15px", height: "15px" }} />
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </>
          )}
        </div>
      )}

      {/* Performance tab */}
      {activeTab === "performance" && (
        <div>
          {!perf ? (
            <div style={{ textAlign: "center", padding: "32px 0", color: "#98A2B3", fontSize: "13px" }}>Loading…</div>
          ) : (
            <>
              <div style={{ display: "grid", gridTemplateColumns: "repeat(3,1fr)", gap: "12px", marginBottom: "16px" }}>
                {[
                  { label: t ? t("users.performance.taskCompletion") : "Task Completion", value: `${perf.taskCompletionRate}%` },
                  { label: t ? t("users.performance.attendance")     : "Attendance",      value: `${perf.attendancePercent}%` },
                  { label: t ? t("users.performance.checkIns")       : "Check-ins",       value: perf.checkInCount },
                ].map(item => (
                  <div key={item.label} style={{ backgroundColor: "#F9FAFB", border: "1px solid #F2F4F7", borderRadius: "10px", padding: "16px", textAlign: "center" }}>
                    <div style={{ fontSize: "26px", fontWeight: "700", color: "#182230" }}>{item.value}</div>
                    <div style={{ fontSize: "11px", color: "#98A2B3", marginTop: "4px" }}>{item.label}</div>
                  </div>
                ))}
              </div>
              <div style={{ backgroundColor: "#FFFAEB", border: "1px solid #FDE68A", borderRadius: "8px", padding: "10px 14px", fontSize: "12px", color: "#B54708" }}>
                {t ? t("users.performance.noData") : "Performance data not yet available. Will populate after TASK-04/09."}
              </div>
            </>
          )}
        </div>
      )}

      {/* Corrections tab */}
      {activeTab === "corrections" && (
        <div>
          {corrections === null ? (
            <div style={{ textAlign: "center", padding: "32px 0", color: "#98A2B3", fontSize: "13px" }}>Loading…</div>
          ) : corrections.length === 0 ? (
            <div style={{ textAlign: "center", padding: "32px 0", color: "#98A2B3", fontSize: "13px" }}>
              {t ? t("users.corrections.empty") : "No correction requests."}
            </div>
          ) : (
            <div style={{ display: "flex", flexDirection: "column", gap: "10px" }}>
              {corrections.map(cr => (
                <div key={cr.id} style={{ border: "1px solid #E4E7EC", borderRadius: "10px", overflow: "hidden" }}>
                  <div style={{ padding: "12px 14px", display: "flex", alignItems: "flex-start", gap: "12px" }}>
                    <div style={{ flex: 1, minWidth: 0 }}>
                      <div style={{ display: "flex", alignItems: "center", gap: "8px", marginBottom: "6px" }}>
                        <span style={{ fontSize: "12px", fontWeight: "700", color: "#344054", backgroundColor: "#F2F4F7", padding: "2px 8px", borderRadius: "6px" }}>{cr.fieldName}</span>
                        <CorrectionStatusBadge status={cr.status} t={t} />
                        <span style={{ fontSize: "11px", color: "#98A2B3" }}>{new Date(cr.createdAt).toLocaleDateString()}</span>
                      </div>
                      <div style={{ fontSize: "13px", color: "#667085", marginBottom: "2px" }}>
                        <span style={{ color: "#98A2B3" }}>{t ? t("users.corrections.currentValue") : "Current"}:</span>{" "}
                        <span style={{ color: "#182230" }}>{cr.currentValue || "—"}</span>
                        <span style={{ margin: "0 6px", color: "#D0D5DD" }}>→</span>
                        <span style={{ color: "#021A32", fontWeight: "600" }}>{cr.proposedValue}</span>
                      </div>
                      {cr.reason && <div style={{ fontSize: "12px", color: "#98A2B3" }}>{cr.reason}</div>}
                    </div>
                    {cr.status === "pending" && reviewingId !== cr.id && (
                      <button onClick={() => setReviewingId(cr.id)} style={{ fontSize: "12px", padding: "5px 12px", borderRadius: "6px", border: "1px solid #D0D5DD", background: "none", cursor: "pointer", color: "#344054", whiteSpace: "nowrap" }}>
                        {t ? t("users.corrections.review") : "Review"}
                      </button>
                    )}
                  </div>
                  {reviewingId === cr.id && (
                    <div style={{ padding: "12px 14px", borderTop: "1px solid #F2F4F7", backgroundColor: "#F9FAFB" }}>
                      <input
                        value={reviewNote}
                        onChange={e => setReviewNote(e.target.value)}
                        placeholder={t ? t("users.corrections.notePlaceholder") : "Add a review note…"}
                        style={{ width: "100%", height: "34px", border: "1px solid #D0D5DD", borderRadius: "6px", padding: "0 10px", fontSize: "13px", marginBottom: "8px", boxSizing: "border-box" }}
                      />
                      <div style={{ display: "flex", gap: "8px" }}>
                        <button onClick={() => handleReview(cr.id, "approve")} disabled={actionLoading} style={{ flex: 1, padding: "7px 0", borderRadius: "6px", border: "none", backgroundColor: "#027A48", color: "#fff", fontSize: "12px", fontWeight: "600", cursor: actionLoading ? "not-allowed" : "pointer", opacity: actionLoading ? 0.7 : 1 }}>
                          {actionLoading ? "…" : (t ? t("users.corrections.approve") : "Approve")}
                        </button>
                        <button onClick={() => handleReview(cr.id, "reject")} disabled={actionLoading} style={{ flex: 1, padding: "7px 0", borderRadius: "6px", border: "none", backgroundColor: "#D92D20", color: "#fff", fontSize: "12px", fontWeight: "600", cursor: actionLoading ? "not-allowed" : "pointer", opacity: actionLoading ? 0.7 : 1 }}>
                          {actionLoading ? "…" : (t ? t("users.corrections.reject") : "Reject")}
                        </button>
                        <button onClick={() => { setReviewingId(null); setReviewNote(""); }} style={{ padding: "7px 12px", borderRadius: "6px", border: "1px solid #D0D5DD", background: "none", fontSize: "12px", cursor: "pointer", color: "#667085" }}>
                          ✕
                        </button>
                      </div>
                    </div>
                  )}
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {/* Footer */}
      <div style={{ display: "flex", gap: "10px", justifyContent: "flex-end", marginTop: "20px", paddingTop: "16px", borderTop: "1px solid #F2F4F7", flexWrap: "wrap" }}>
        <button onClick={onClose} style={{ padding: "8px 16px", borderRadius: "8px", border: "1px solid #D0D5DD", background: "none", cursor: "pointer", fontSize: "13px", color: "#344054", flex: isMobile ? "1" : "none" }}>
          {t ? t("users.detail.close") : "Close"}
        </button>
        <button onClick={() => { onClose(); onEdit(user); }} style={{ padding: "8px 16px", borderRadius: "8px", border: "none", backgroundColor: "#021A32", color: "#fff", fontSize: "13px", fontWeight: "600", cursor: "pointer", flex: isMobile ? "1" : "none" }}>
          {t ? t("users.detail.editUser") : "Edit User"}
        </button>
      </div>
    </Modal>
  );
}

const inputStyle  = { width: "100%", height: "38px", border: "1px solid #D0D5DD", borderRadius: "8px", padding: "0 12px", fontSize: "14px", color: "#182230", outline: "none", boxSizing: "border-box" };
const selectStyle = { ...inputStyle, appearance: "none", cursor: "pointer" };

// asnRows: [{ localityId, localityName, allBooths: bool, boothIds: string[], availableBooths: [{id,boothNumber,name}] }]
function UserModal({ initial, onClose, onSave, managers, localities, booths, isSuperManager, t }) {
  const { isMobile } = useLayout();
  const isEdit = !!initial;
  const [form, setForm] = useState({
    firstName:          initial?.firstName          || "",
    lastName:           initial?.lastName           || "",
    email:              initial?.email              || "",
    phone:              initial?.phone              || "",
    role:               initial?.role               || "volunteer",
    password:           "",
    isBlocked:          initial?.isBlocked          || false,
    isSuspended:        initial?.isSuspended        || false,
    profileImage:       initial?.profileImage       || "",
    managerId:          initial?.managerId          || "",
    skillsInput:        (initial?.skills || []).join(", "),
    availabilityStatus: initial?.availabilityStatus || "available",
  });
  const [saving, setSaving]           = useState(false);
  const [error, setError]             = useState("");
  const [asnRows, setAsnRows]         = useState([]);
  const [allLocalities, setAllLocalities] = useState(false); // true = all localities / all booths
  const [managerAreas, setManagerAreas]   = useState(null);  // null = not loaded yet
  const [addingLoc, setAddingLoc]     = useState(false);
  const [pickedLocId, setPickedLocId] = useState("");
  const set = (k, v) => setForm(p => ({ ...p, [k]: v }));

  // Load existing assignments when editing
  useEffect(() => {
    if (!isEdit || !initial?.id) return;
    areaAssignmentsApi.list({ userId: initial.id }).then(res => {
      if (!res.success) return;
      const rows = res.data.assignments || [];
      // If every row is a locality-level assignment covering all known localities → "All Localities" mode
      const allLocalityIds = new Set(localities.map(l => l.id));
      const allLocalityLevel = rows.length > 0 && rows.every(a => a.localityId && !a.boothId);
      const coversAll = allLocalityLevel && rows.every(a => allLocalityIds.has(a.localityId)) && rows.length >= allLocalityIds.size;
      if (coversAll) { setAllLocalities(true); setAsnRows([]); return; }

      // Group into asnRows
      const locMap = {};
      for (const a of rows) {
        if (a.localityId && !a.boothId) {
          const locId = a.localityId;
          if (!locMap[locId]) locMap[locId] = { localityId: locId, localityName: a.locality?.name || locId, allBooths: true, boothIds: [] };
          else locMap[locId].allBooths = true;
        } else if (a.boothId && a.booth) {
          const locId = a.booth.localityId || a.booth.locality?.id || "unknown";
          const locName = a.booth.locality?.name || "";
          if (!locMap[locId]) locMap[locId] = { localityId: locId, localityName: locName, allBooths: false, boothIds: [] };
          if (!locMap[locId].allBooths) locMap[locId].boothIds.push(a.boothId);
        }
      }
      const result = Object.values(locMap).map(row => ({
        ...row,
        availableBooths: booths.filter(b => b.localityId === row.localityId),
      }));
      setAsnRows(result);
    });
  }, [isEdit, initial?.id]); // eslint-disable-line react-hooks/exhaustive-deps

  // For volunteers: load manager's areas when managerId changes
  useEffect(() => {
    if (form.role !== "volunteer") {
      // Managers handle their own asnRows via the edit-load effect — don't touch them here
      setManagerAreas(null);
      return;
    }
    if (!form.managerId) {
      setManagerAreas(null);
      setAsnRows([]);
      return;
    }
    areaAssignmentsApi.getManagerAreas(form.managerId).then(res => {
      if (res.success) {
        setManagerAreas(res.data.localities || []);
        // Keep only rows that fall within the manager's areas
        setAsnRows(prev => {
          const validLocIds = new Set((res.data.localities || []).map(l => l.id));
          return prev.filter(r => validLocIds.has(r.localityId));
        });
      } else {
        setManagerAreas([]);
        setAsnRows([]);
      }
    });
  }, [form.role, form.managerId]); // eslint-disable-line react-hooks/exhaustive-deps

  const handleImagePick = (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (file.size > 5 * 1024 * 1024) { setError("Image must be under 5 MB"); return; }
    const reader = new FileReader();
    reader.onload = (ev) => set("profileImage", ev.target.result);
    reader.readAsDataURL(file);
  };

  const handleSave = async () => {
    if (!form.firstName.trim() || !form.lastName.trim() || !form.email.trim()) {
      setError(t ? t("users.form.fieldsRequired") : "First name, last name and email are required"); return;
    }
    if (!isEdit && !form.password.trim()) {
      setError(t ? t("users.form.passwordRequired") : "Password is required for new users"); return;
    }
    if (form.role === "volunteer" && !form.managerId) {
      setError(t ? t("users.form.selectManager") || "Select a manager for this volunteer" : "Select a manager for this volunteer"); return;
    }

    // Auto-commit locality if currently selected in dropdown but not yet added via Add button
    let currentAsnRows = [...asnRows];
    if (addingLoc && pickedLocId && !currentAsnRows.some(r => r.localityId === pickedLocId)) {
      const loc = (form.role === "volunteer" && managerAreas)
        ? managerAreas.find(l => l.id === pickedLocId)
        : localities.find(l => l.id === pickedLocId);
      const newRow = {
        localityId: pickedLocId,
        localityName: loc?.name || pickedLocId,
        allBooths: true,
        boothIds: [],
        availableBooths: (form.role === "volunteer" && loc && !loc.allBooths)
          ? (loc.booths || [])
          : booths.filter(b => b.localityId === pickedLocId),
      };
      currentAsnRows.push(newRow);
      setAsnRows(currentAsnRows);
      setPickedLocId("");
      setAddingLoc(false);
    }

    // Localities are compulsory for editing and creating manager or volunteer
    if (form.role === "manager" || form.role === "volunteer") {
      if (!allLocalities && currentAsnRows.length === 0) {
        setError(t ? t("users.form.localityRequired") || "At least one locality assignment is compulsory" : "At least one locality assignment is compulsory");
        return;
      }
    }

    setSaving(true);
    const skills = form.skillsInput.split(",").map(s => s.trim()).filter(Boolean);
    const payload = { ...form, skills };
    delete payload.skillsInput;
    if (!payload.password) delete payload.password;
    if (!payload.managerId) delete payload.managerId;
    const res = isEdit ? await usersApi.update(initial.id, payload) : await usersApi.create(payload);
    if (!res.success) { setSaving(false); setError(res.message || "Failed to save"); return; }

    // Save area assignments for manager or volunteer roles
    const targetUserId = isEdit ? initial.id : res.data?.user?.id;
    if (targetUserId && (form.role === "manager" || form.role === "volunteer")) {
      let assignments = [];
      if (allLocalities) {
        // All localities, all booths
        assignments = localities.map(l => ({ localityId: l.id }));
      } else {
        for (const row of currentAsnRows) {
          if (row.allBooths || row.boothIds.length === 0) {
            assignments.push({ localityId: row.localityId });
          } else {
            for (const bid of row.boothIds) assignments.push({ boothId: bid });
          }
        }
      }
      await areaAssignmentsApi.batchSet(targetUserId, assignments);
    }

    setSaving(false);
    onSave();
  };

  // Area assignment helpers
  const addLocalityRow = (locId = pickedLocId) => {
    const idToAdd = locId || pickedLocId;
    if (!idToAdd) return;
    if (asnRows.some(r => r.localityId === idToAdd)) { setPickedLocId(""); setAddingLoc(false); return; }
    const loc = (form.role === "volunteer" && managerAreas)
      ? managerAreas.find(l => l.id === idToAdd)
      : localities.find(l => l.id === idToAdd);
    const newRow = {
      localityId: idToAdd,
      localityName: loc?.name || idToAdd,
      allBooths: true,
      boothIds: [],
      availableBooths: (form.role === "volunteer" && loc && !loc.allBooths)
        ? (loc.booths || [])
        : booths.filter(b => b.localityId === idToAdd),
    };
    setAsnRows(prev => [...prev, newRow]);
    setPickedLocId("");
    setAddingLoc(false);
    setError("");
  };

  const addAllLocalities = () => {
    setAllLocalities(true);
    setAsnRows([]);
    setAddingLoc(false);
    setPickedLocId("");
  };

  const removeRow = (locId) => setAsnRows(prev => prev.filter(r => r.localityId !== locId));

  const toggleAllBooths = (locId, val) => setAsnRows(prev => prev.map(r =>
    r.localityId === locId ? { ...r, allBooths: val, boothIds: val ? [] : r.boothIds } : r
  ));

  const toggleBooth = (locId, boothId) => setAsnRows(prev => prev.map(r => {
    if (r.localityId !== locId) return r;
    const ids = r.boothIds.includes(boothId) ? r.boothIds.filter(id => id !== boothId) : [...r.boothIds, boothId];
    return { ...r, boothIds: ids };
  }));

  // Available localities to add (not already added)
  const addedLocIds = new Set(asnRows.map(r => r.localityId));
  const availableToAdd = form.role === "volunteer"
    ? (managerAreas || []).filter(l => !addedLocIds.has(l.id)).map(l => ({ value: l.id, label: l.name }))
    : localities.filter(l => !addedLocIds.has(l.id)).map(l => ({ value: l.id, label: l.name }));

  return (
    <Modal title={isEdit ? (t ? t("users.form.editUser") : "Edit User") : (t ? t("users.form.addUser") : "Add User")} onClose={onClose} extraWide>
      {error && <ErrorBox>{error}</ErrorBox>}

      {/* Profile photo */}
      <div style={{ display: "flex", alignItems: "center", gap: "16px", marginBottom: "20px" }}>
        <div style={{ position: "relative" }}>
          <Avatar user={form} size={56} />
          <label htmlFor="img-pick" style={{ position: "absolute", inset: 0, borderRadius: "8px", cursor: "pointer", display: "flex", alignItems: "center", justifyContent: "center", backgroundColor: "rgba(0,0,0,0.3)", opacity: 0, transition: "opacity 0.15s" }}
            onMouseEnter={e => e.currentTarget.style.opacity = 1}
            onMouseLeave={e => e.currentTarget.style.opacity = 0}>
            <span style={{ color: "#fff", fontSize: "10px", fontWeight: "700", textAlign: "center" }}>Change</span>
          </label>
          <input id="img-pick" type="file" accept="image/*" onChange={handleImagePick} style={{ display: "none" }} />
        </div>
        <div style={{ fontSize: "12px", color: "#667085" }}>
          <div style={{ fontWeight: "600", marginBottom: "2px" }}>Profile Photo</div>
          <div>Click the avatar to upload an image.</div>
          {form.profileImage && (
            <button onClick={() => set("profileImage", "")} style={{ marginTop: "4px", background: "none", border: "none", color: "#D92D20", fontSize: "11px", cursor: "pointer", padding: 0 }}>Remove photo</button>
          )}
        </div>
      </div>

      <div style={{ display: "grid", gridTemplateColumns: isMobile ? "1fr" : "1fr 1fr", gap: isMobile ? "0" : "0 16px" }}>
        <Field label={t ? t("users.form.firstName") : "First Name"} required><input style={inputStyle} value={form.firstName} onChange={e => set("firstName", e.target.value)} /></Field>
        <Field label={t ? t("users.form.lastName")  : "Last Name"}  required><input style={inputStyle} value={form.lastName}  onChange={e => set("lastName",  e.target.value)} /></Field>
        <div style={{ gridColumn: "1 / -1" }}>
          <Field label={t ? t("users.form.email") : "Email"} required>
            <input style={inputStyle} type="email" value={form.email} onChange={e => set("email", e.target.value)} disabled={isEdit} />
          </Field>
        </div>
        <Field label={t ? t("users.form.phone") : "Phone"}>
          <input style={inputStyle} type="tel" value={form.phone} onChange={e => set("phone", e.target.value)} placeholder={t ? t("users.form.phonePlaceholder") : "+91 98765 43210"} />
        </Field>
        <Field label={t ? t("users.form.role") : "Role"}>
          <select style={selectStyle} value={form.role} onChange={e => { set("role", e.target.value); if (e.target.value !== "volunteer") set("managerId", ""); }}>
            <option value="volunteer">{t ? t("users.form.volunteer")  : "Volunteer"}</option>
            <option value="manager">{t ? t("users.form.manager")      : "Manager"}</option>
            <option value="calling_team">{t ? t("users.form.callingTeam") : "Calling Team"}</option>
            {!isSuperManager && (
              <>
                <option value="super_manager">{t ? t("users.form.super_manager") || "Super Manager" : "Super Manager"}</option>
                <option value="superadmin">{t ? t("users.form.superadmin"): "Super Admin"}</option>
              </>
            )}
          </select>
        </Field>
        {form.role === "volunteer" && (
          <div style={{ gridColumn: "1 / -1" }}>
            <Field label={t ? t("users.form.manager") : "Manager"} required>
              <SearchableSelect
                options={managers.map(m => ({ value: m.id, label: `${m.firstName} ${m.lastName}` + (m.userCode ? ` (${m.userCode})` : "") }))}
                value={form.managerId}
                onChange={v => { set("managerId", v); setAsnRows([]); }}
                placeholder={t ? t("users.form.selectManager") : "Select manager…"}
                searchPlaceholder={t ? t("users.form.searchManager") : "Search manager…"}
                height={38} minWidth={100} style={{ width: "100%" }}
              />
            </Field>
          </div>
        )}

        {/* ── Area Assignments section (placed higher up directly after role/manager so user sees it immediately) ── */}
        {(form.role === "manager" || form.role === "volunteer") && (
          <div style={{ gridColumn: "1 / -1", marginTop: "4px", marginBottom: "16px", paddingTop: "14px", borderTop: "1px solid #F2F4F7" }}>
            <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", marginBottom: "12px", flexWrap: "wrap", gap: "8px" }}>
              <div style={{ display: "flex", alignItems: "center", gap: "6px" }}>
                <div style={{ fontSize: "12px", fontWeight: "700", color: "#667085", textTransform: "uppercase", letterSpacing: "0.04em" }}>
                  {t ? t("users.form.areaAssignments") : "Area Assignments"}
                </div>
                <span style={{ color: "#D92D20", fontWeight: "700", fontSize: "14px" }} title="Compulsory">*</span>
                <span style={{ fontSize: "11px", fontWeight: "600", color: "#D92D20", backgroundColor: "#FEF3F2", padding: "1px 6px", borderRadius: "4px" }}>
                  {t ? t("users.form.compulsory") || "Compulsory" : "Compulsory"}
                </span>
              </div>
              {/* Add buttons — hidden when "All Localities" mode is active */}
              {!allLocalities && (form.role === "manager" || (form.role === "volunteer" && form.managerId)) && availableToAdd.length > 0 && (
                <div style={{ display: "flex", gap: "6px", flexWrap: "wrap" }}>
                  {availableToAdd.length > 1 && (
                    <button type="button" onClick={addAllLocalities} style={{ padding: "5px 10px", borderRadius: "6px", border: "1px solid #D0D5DD", background: "#F9FAFB", cursor: "pointer", fontSize: "12px", color: "#344054" }}>
                      {t ? t("users.form.addAllLocalities") : "All Localities"}
                    </button>
                  )}
                  {!addingLoc && (
                    <button type="button" onClick={() => setAddingLoc(true)} style={{ display: "flex", alignItems: "center", gap: "5px", padding: "5px 10px", borderRadius: "6px", border: "1px solid #D0D5DD", background: "none", cursor: "pointer", fontSize: "12px", color: "#344054" }}>
                      <Plus style={{ width: "12px", height: "12px" }} />
                      {t ? t("users.form.addLocality") : "Add Locality"}
                    </button>
                  )}
                </div>
              )}
            </div>

            {/* "All Localities" summary badge */}
            {allLocalities && (
              <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", backgroundColor: "#ECFDF5", border: "1px solid #A7F3D0", borderRadius: "10px", padding: "12px 16px" }}>
                <div style={{ display: "flex", alignItems: "center", gap: "10px" }}>
                  <MapPin style={{ width: "15px", height: "15px", color: "#059669" }} />
                  <div>
                    <div style={{ fontSize: "13px", fontWeight: "700", color: "#065F46" }}>
                      {t ? t("users.form.addAllLocalities") : "All Localities"}
                    </div>
                    <div style={{ fontSize: "12px", color: "#059669", marginTop: "2px" }}>
                      {t ? t("users.form.allBooths") : "All booths in every locality"}
                    </div>
                  </div>
                </div>
                <button type="button" onClick={() => { setAllLocalities(false); setAsnRows([]); }} style={{ background: "none", border: "none", cursor: "pointer", color: "#D92D20", padding: "2px" }}>
                  <X style={{ width: "15px", height: "15px" }} />
                </button>
              </div>
            )}

            {/* Volunteer: show hint when no manager selected */}
            {!allLocalities && form.role === "volunteer" && !form.managerId && (
              <div style={{ fontSize: "13px", color: "#98A2B3", textAlign: "center", padding: "16px 0" }}>
                {t ? t("users.form.selectManagerFirst") : "Select a manager first to see available areas"}
              </div>
            )}

            {/* Volunteer: manager selected but no areas */}
            {!allLocalities && form.role === "volunteer" && form.managerId && managerAreas !== null && managerAreas.length === 0 && (
              <div style={{ fontSize: "13px", color: "#98A2B3", textAlign: "center", padding: "16px 0" }}>
                {t ? t("users.form.managerHasNoAreas") : "Selected manager has no areas assigned"}
              </div>
            )}

            {/* Add locality picker row */}
            {!allLocalities && addingLoc && (
              <div style={{ display: "flex", gap: "8px", marginBottom: "12px", alignItems: "center", flexWrap: "wrap" }}>
                <div style={{ flex: isMobile ? "1 1 100%" : "1 1 200px", minWidth: 0 }}>
                  <SearchableSelect
                    options={availableToAdd}
                    value={pickedLocId}
                    onChange={(val) => {
                      if (val) {
                        addLocalityRow(val);
                      } else {
                        setPickedLocId("");
                      }
                    }}
                    placeholder={t ? t("users.assign.selectLocality") : "Select locality…"}
                    searchPlaceholder={t ? t("users.assign.searchLocality") : "Search locality…"}
                    height={36} minWidth={100} style={{ width: "100%" }}
                    direction="auto"
                  />
                </div>
                <div style={{ display: "flex", gap: "6px" }}>
                  <button type="button" onClick={() => addLocalityRow(pickedLocId)} disabled={!pickedLocId} style={{ padding: "7px 14px", borderRadius: "6px", border: "none", backgroundColor: pickedLocId ? "#021A32" : "#E4E7EC", color: pickedLocId ? "#fff" : "#98A2B3", fontSize: "12px", fontWeight: "600", cursor: pickedLocId ? "pointer" : "not-allowed" }}>
                    Add
                  </button>
                  <button type="button" onClick={() => { setAddingLoc(false); setPickedLocId(""); }} style={{ padding: "7px 10px", borderRadius: "6px", border: "1px solid #E4E7EC", background: "none", cursor: "pointer", color: "#667085" }}>
                    <X style={{ width: "13px", height: "13px" }} />
                  </button>
                </div>
              </div>
            )}

            {/* Empty state: clear notice that locality is compulsory */}
            {!allLocalities && asnRows.length === 0 && !addingLoc && (form.role === "manager" || (form.role === "volunteer" && form.managerId && managerAreas !== null && managerAreas.length > 0)) && (
              <div style={{
                fontSize: "13px",
                color: "#B42318",
                backgroundColor: "#FEF3F2",
                border: "1px dashed #FECDCA",
                borderRadius: "10px",
                textAlign: "center",
                padding: "16px",
                display: "flex",
                flexDirection: "column",
                alignItems: "center",
                gap: "4px"
              }}>
                <div style={{ fontWeight: "600" }}>
                  ⚠ {t ? t("users.form.localityCompulsoryNotice") || "Locality assignment is compulsory" : "Locality assignment is compulsory"}
                </div>
                <div style={{ fontSize: "12px", color: "#667085" }}>
                  {t ? t("users.form.localityCompulsoryHint") || "Please assign at least one locality or click \"All Localities\" to continue." : "Please assign at least one locality or click \"All Localities\" to continue."}
                </div>
              </div>
            )}

            {/* Individual locality rows */}
            <div style={{ display: "flex", flexDirection: "column", gap: "8px" }}>
              {!allLocalities && asnRows.map(row => (
                <div key={row.localityId} style={{ border: "1px solid #E4E7EC", borderRadius: "10px", padding: "12px 14px" }}>
                  <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", marginBottom: "8px" }}>
                    <div style={{ display: "flex", alignItems: "center", gap: "7px" }}>
                      <MapPin style={{ width: "13px", height: "13px", color: "#175CD3" }} />
                      <span style={{ fontSize: "13px", fontWeight: "600", color: "#182230" }}>{row.localityName}</span>
                    </div>
                    <button type="button" onClick={() => removeRow(row.localityId)} title={t ? t("users.form.removeLocality") : "Remove locality"} style={{ background: "none", border: "none", cursor: "pointer", color: "#D92D20", padding: "2px" }}>
                      <X style={{ width: "14px", height: "14px" }} />
                    </button>
                  </div>

                  {/* Booth scope: all or specific */}
                  <div style={{ display: "flex", flexDirection: "column", gap: "6px" }}>
                    <label style={{ display: "flex", alignItems: "center", gap: "7px", fontSize: "13px", color: "#344054", cursor: "pointer" }}>
                      <input type="radio" checked={row.allBooths} onChange={() => toggleAllBooths(row.localityId, true)} />
                      {t ? t("users.form.allBooths") : "All booths in this locality"}
                    </label>
                    {row.availableBooths?.length > 0 && (
                      <label style={{ display: "flex", alignItems: "center", gap: "7px", fontSize: "13px", color: "#344054", cursor: "pointer" }}>
                        <input type="radio" checked={!row.allBooths} onChange={() => toggleAllBooths(row.localityId, false)} />
                        {t ? t("users.form.specificBooths") : "Specific booths"}
                      </label>
                    )}
                    {!row.allBooths && row.availableBooths?.length > 0 && (
                      <div style={{ marginLeft: "20px", display: "flex", flexWrap: "wrap", gap: "6px", marginTop: "4px" }}>
                        {row.availableBooths.map(b => {
                          const selected = row.boothIds.includes(b.id);
                          return (
                            <button type="button" key={b.id} onClick={() => toggleBooth(row.localityId, b.id)} style={{ padding: "3px 10px", borderRadius: "999px", fontSize: "12px", fontWeight: "500", cursor: "pointer", border: "1px solid " + (selected ? "#021A32" : "#D0D5DD"), backgroundColor: selected ? "#021A32" : "#fff", color: selected ? "#fff" : "#344054" }}>
                              #{b.boothNumber} {b.name}
                            </button>
                          );
                        })}
                      </div>
                    )}
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}

        <div style={{ gridColumn: "1 / -1" }}>
          <Field label={isEdit ? (t ? t("users.form.newPassword") : "New Password (leave blank to keep)") : (t ? t("users.form.password") : "Password")} required={!isEdit}>
            <input style={inputStyle} type="password" value={form.password} onChange={e => set("password", e.target.value)}
              placeholder={isEdit ? (t ? t("users.form.newPasswordPlaceholder") : "Leave blank to keep current") : (t ? t("users.form.passwordPlaceholder") : "Min 8 characters")} />
          </Field>
        </div>
        <div style={{ gridColumn: "1 / -1" }}>
          <Field label={t ? t("users.form.skills") : "Skills"}>
            <input style={inputStyle} value={form.skillsInput} onChange={e => set("skillsInput", e.target.value)}
              placeholder={t ? t("users.form.skillsPlaceholder") : "e.g. canvassing, data entry"} />
          </Field>
        </div>
        <Field label={t ? t("users.form.availability") : "Availability"}>
          <select style={selectStyle} value={form.availabilityStatus} onChange={e => set("availabilityStatus", e.target.value)}>
            <option value="available">{t ? t("users.availability.available")   : "Available"}</option>
            <option value="on-leave">{t ? t('users.availability.on-leave')     : "On Leave"}</option>
            <option value="unavailable">{t ? t("users.availability.unavailable") : "Unavailable"}</option>
          </select>
        </Field>
        {isEdit && (
          <div style={{ gridColumn: "1 / -1", display: "flex", gap: "20px" }}>
            <label style={{ display: "flex", alignItems: "center", gap: "8px", fontSize: "13px", color: "#344054", cursor: "pointer" }}>
              <input type="checkbox" checked={form.isBlocked}   onChange={e => set("isBlocked",   e.target.checked)} /> {t ? t("users.form.isBlocked") : "Blocked"}
            </label>
            <label style={{ display: "flex", alignItems: "center", gap: "8px", fontSize: "13px", color: "#344054", cursor: "pointer" }}>
              <input type="checkbox" checked={form.isSuspended} onChange={e => set("isSuspended", e.target.checked)} /> {t ? t("users.form.isSuspended") : "Suspended"}
            </label>
          </div>
        )}
      </div>

      <div style={{ display: "flex", gap: "10px", justifyContent: "flex-end", marginTop: "20px", flexWrap: "wrap" }}>
        <button type="button" onClick={onClose} style={{ padding: "8px 16px", borderRadius: "8px", border: "1px solid #D0D5DD", background: "none", cursor: "pointer", fontSize: "14px", color: "#344054", flex: isMobile ? "1" : "none" }}>
          {t ? t("users.form.cancel") : "Cancel"}
        </button>
        <button type="button" onClick={handleSave} disabled={saving} style={{ padding: "8px 20px", borderRadius: "8px", border: "none", backgroundColor: "#021A32", color: "#fff", fontSize: "14px", fontWeight: "600", cursor: saving ? "not-allowed" : "pointer", opacity: saving ? 0.7 : 1, flex: isMobile ? "1" : "none" }}>
          {saving ? (t ? t("users.form.saving") : "Saving…") : (t ? t("users.form.save") : "Save")}
        </button>
      </div>
    </Modal>
  );
}

function AssignModal({ user, booths, localities, onClose, onSave, t }) {
  const { isMobile } = useLayout();
  const [type, setType]         = useState("booth");
  const [boothId, setBoothId]   = useState("");
  const [locId, setLocId]       = useState("");
  const [saving, setSaving]     = useState(false);
  const [error, setError]       = useState("");
  const [conflict, setConflict] = useState(null);

  const handleSave = async () => {
    if (type === "booth"    && !boothId) { setError(t ? t("users.assign.boothRequired")    : "Select a booth");    return; }
    if (type === "locality" && !locId)   { setError(t ? t("users.assign.localityRequired") : "Select a locality"); return; }
    setSaving(true);
    setError(""); setConflict(null);
    const res = await post("/api/area-assignments", {
      userId:     user.id,
      boothId:    type === "booth"    ? boothId : undefined,
      localityId: type === "locality" ? locId   : undefined,
    });
    setSaving(false);
    if (res.success) onSave();
    else if (res.data?.existing) setConflict(res.data.existing);
    else setError(res.message || "Failed to assign");
  };

  const localityOptions = localities.map(l => ({ value: l.id, label: l.name }));
  const locFilterOpts   = [{ value: "", label: t ? t("users.assign.allLocalities") : "All localities" }, ...localityOptions];
  const visibleBooths   = locId ? booths.filter(b => b.localityId === locId) : booths;
  const boothOptions    = visibleBooths.map(b => ({ value: b.id, label: `#${b.boothNumber} — ${b.name}` }));

  return (
    <Modal title={`${t ? t("users.assign.assignTo") : "Assign"} — ${user.firstName} ${user.lastName}`} onClose={onClose} wide>
      {error && <ErrorBox>{error}</ErrorBox>}
      {conflict && (
        <div style={{ backgroundColor: "#FFFAEB", border: "1px solid #FDE68A", borderRadius: "8px", padding: "12px 14px", marginBottom: "16px", fontSize: "13px", color: "#B54708" }}>
          <div style={{ fontWeight: "600", marginBottom: "4px" }}>⚠ Already assigned</div>
          <div>
            {user.firstName} {user.lastName} is already assigned to{" "}
            <strong>
              {conflict.booth
                ? `Booth #${conflict.booth.boothNumber} — ${conflict.booth.name}`
                : conflict.locality?.name || "this area"}
            </strong>.
          </div>
          <div style={{ marginTop: "6px", color: "#92400E" }}>
            Remove that assignment first, then assign to a new area.
          </div>
        </div>
      )}
      <Field label={t ? t("users.assign.assignTo") : "Assignment type"}>
        <div style={{ display: "flex", gap: "12px", marginBottom: "4px" }}>
          {[["booth", t ? t("users.assign.booth") : "Booth"], ["locality", t ? t("users.assign.locality") : "Locality"]].map(([v, l]) => (
            <label key={v} style={{ display: "flex", alignItems: "center", gap: "6px", fontSize: "14px", cursor: "pointer", fontWeight: type === v ? "600" : "400" }}>
              <input type="radio" checked={type === v} onChange={() => { setType(v); setBoothId(""); if (v === "booth") setLocId(""); }} /> {l}
            </label>
          ))}
        </div>
      </Field>
      {type === "booth" ? (
        <>
          <Field label={t ? t("users.assign.filterLocality") : "Filter by locality (optional)"}>
            <SearchableSelect options={locFilterOpts} value={locId} onChange={v => { setLocId(v); setBoothId(""); }}
              placeholder={t ? t("users.assign.allLocalities") : "All localities"}
              searchPlaceholder={t ? t("users.assign.searchLocality") : "Search locality…"}
              height={38} minWidth={100} style={{ width: "100%" }} direction="auto" />
          </Field>
          <Field label={t ? t("users.assign.booth") : "Booth"} required>
            <SearchableSelect options={boothOptions} value={boothId} onChange={setBoothId}
              placeholder={visibleBooths.length === 0 ? (t ? t("users.assign.noBooths") : "No booths in this locality") : (t ? t("users.assign.selectBooth") : "Select booth")}
              searchPlaceholder={t ? t("users.assign.searchBooth") : "Search by number or name…"}
              height={38} minWidth={100} style={{ width: "100%" }} direction="auto" />
            {locId && visibleBooths.length === 0 && (
              <button
                type="button"
                onClick={() => setType("locality")}
                style={{ marginTop: "8px", fontSize: "13px", color: "#0957D0", background: "none", border: "none", cursor: "pointer", padding: 0, textDecoration: "underline" }}>
                Assign this ward only (no booth)
              </button>
            )}
          </Field>
        </>
      ) : (
        <Field label={t ? t("users.assign.locality") : "Locality"} required>
          <SearchableSelect options={localityOptions} value={locId} onChange={setLocId}
            placeholder={t ? t("users.assign.selectLocality") : "Select locality"}
            searchPlaceholder={t ? t("users.assign.searchLocality") : "Search locality…"}
            height={38} minWidth={100} style={{ width: "100%" }} direction="auto" />
        </Field>
      )}
      <div style={{ display: "flex", gap: "10px", justifyContent: "flex-end", marginTop: "12px", flexWrap: "wrap" }}>
        <button type="button" onClick={onClose} style={{ padding: "8px 16px", borderRadius: "8px", border: "1px solid #D0D5DD", background: "none", cursor: "pointer", fontSize: "14px", color: "#344054", flex: isMobile ? "1" : "none" }}>
          {t ? t("users.assign.cancel") : "Cancel"}
        </button>
        <button type="button" onClick={handleSave} disabled={saving} style={{ padding: "8px 20px", borderRadius: "8px", border: "none", backgroundColor: "#021A32", color: "#fff", fontSize: "14px", fontWeight: "600", cursor: saving ? "not-allowed" : "pointer", opacity: saving ? 0.7 : 1, flex: isMobile ? "1" : "none" }}>
          {saving ? (t ? t("users.assign.assigning") : "Assigning…") : (t ? t("users.assign.assign") : "Assign")}
        </button>
      </div>
    </Modal>
  );
}

function ConfirmDelete({ label, onClose, onConfirm, loading, t }) {
  const { isMobile } = useLayout();
  return (
    <Modal title={t ? t("users.confirmDelete.title") : "Confirm Delete"} onClose={onClose}>
      <p style={{ fontSize: "14px", color: "#344054", marginBottom: "20px" }}>
        {t ? t("users.confirmDelete.message") : "This cannot be undone."} <strong>{label}</strong>
      </p>
      <div style={{ display: "flex", gap: "10px", justifyContent: "flex-end", flexWrap: "wrap" }}>
        <button type="button" onClick={onClose} style={{ padding: "8px 16px", borderRadius: "8px", border: "1px solid #D0D5DD", background: "none", cursor: "pointer", fontSize: "14px", flex: isMobile ? "1" : "none" }}>
          {t ? t("users.confirmDelete.cancel") : "Cancel"}
        </button>
        <button type="button" onClick={onConfirm} disabled={loading} style={{ padding: "8px 20px", borderRadius: "8px", border: "none", backgroundColor: "#D92D20", color: "#fff", fontSize: "14px", fontWeight: "600", cursor: loading ? "not-allowed" : "pointer", opacity: loading ? 0.7 : 1, flex: isMobile ? "1" : "none" }}>
          {loading ? (t ? t("users.confirmDelete.deleting") : "Deleting…") : (t ? t("users.confirmDelete.delete") : "Delete")}
        </button>
      </div>
    </Modal>
  );
}

function CorrectionsQueue({ t, onApproval }) {
  const { isMobile } = useLayout();
  const [rows, setRows]         = useState(null);
  const [statusFilter, setStatusFilter] = useState("pending");
  const [reviewingId, setReviewingId]   = useState(null);
  const [reviewNote, setReviewNote]     = useState("");
  const [actionLoading, setActionLoading] = useState(false);

  const load = useCallback(async () => {
    const params = statusFilter ? `?status=${statusFilter}` : "";
    const res = await get(`/api/users/correction-requests${params}`);
    if (res.success) setRows(res.data.correctionRequests ?? []);
  }, [statusFilter]);

  useEffect(() => { load(); }, [load]);

  const handleReview = async (crId, action) => {
    setActionLoading(true);
    const res = await patch(`/api/users/correction-requests/${crId}`, { action, reviewNote });
    setActionLoading(false);
    if (res.success) {
      setRows(prev => prev.map(r => r.id === crId
        ? { ...r, status: action === "approve" ? "approved" : "rejected", reviewNote }
        : r
      ));
      setReviewingId(null);
      setReviewNote("");
      if (action === "approve") onApproval?.();
    }
  };

  return (
    <div style={{ backgroundColor: "#fff", border: "1px solid #E4E7EC", borderRadius: "12px", overflow: "hidden" }}>
      <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", padding: "14px 20px", borderBottom: "1px solid #F2F4F7" }}>
        <div style={{ fontSize: "14px", fontWeight: "700", color: "#182230" }}>
          {t ? t("users.corrections.title") : "Correction Requests"}
        </div>
        <div style={{ display: "flex", gap: "6px" }}>
          {[["pending", t ? t("users.corrections.statusPending") : "Pending"], ["", t ? t("users.corrections.all") : "All"]].map(([v, l]) => (
            <button key={v} onClick={() => setStatusFilter(v)} style={{
              padding: "5px 12px", borderRadius: "6px", fontSize: "12px", fontWeight: "600", cursor: "pointer",
              border: "1px solid " + (statusFilter === v ? "#021A32" : "#E4E7EC"),
              backgroundColor: statusFilter === v ? "#021A32" : "transparent",
              color: statusFilter === v ? "#fff" : "#667085",
            }}>{l}</button>
          ))}
        </div>
      </div>

      {rows === null ? (
        <div style={{ padding: "48px", textAlign: "center", color: "#98A2B3", fontSize: "13px" }}>Loading…</div>
      ) : rows.length === 0 ? (
        <div style={{ padding: "48px", textAlign: "center", color: "#98A2B3", fontSize: "14px" }}>
          {t ? t("users.corrections.empty") : "No correction requests."}
        </div>
      ) : isMobile ? (
        <div style={{ display: "flex", flexDirection: "column", gap: "10px", padding: "12px", backgroundColor: "#F9FAFB" }}>
          {rows.map(cr => (
            <div key={cr.id} style={{ backgroundColor: "#fff", border: "1px solid #E4E7EC", borderRadius: "12px", padding: "14px", display: "flex", flexDirection: "column", gap: "10px", boxShadow: "0 1px 3px rgba(16, 24, 40, 0.04)" }}>
              <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start", gap: "8px" }}>
                <div>
                  <div style={{ fontSize: "14px", fontWeight: "600", color: "#182230" }}>
                    {cr.requester?.firstName} {cr.requester?.lastName}
                  </div>
                  <div style={{ fontSize: "11px", color: "#98A2B3", fontFamily: "monospace" }}>{cr.requester?.userCode}</div>
                </div>
                <div style={{ display: "flex", flexDirection: "column", alignItems: "flex-end", gap: "4px" }}>
                  <CorrectionStatusBadge status={cr.status} t={t} />
                  <span style={{ fontSize: "11px", color: "#98A2B3" }}>{new Date(cr.createdAt).toLocaleDateString()}</span>
                </div>
              </div>

              <div style={{ backgroundColor: "#F9FAFB", border: "1px solid #F2F4F7", borderRadius: "8px", padding: "10px 12px", display: "flex", flexDirection: "column", gap: "6px" }}>
                <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between" }}>
                  <span style={{ fontSize: "11px", fontWeight: "700", color: "#667085", textTransform: "uppercase" }}>Field</span>
                  <span style={{ fontSize: "12px", fontWeight: "700", backgroundColor: "#E4E7EC", color: "#344054", padding: "2px 8px", borderRadius: "6px" }}>{cr.fieldName}</span>
                </div>
                <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", fontSize: "12px" }}>
                  <span style={{ color: "#667085" }}>Current:</span>
                  <span style={{ color: "#667085" }}>{cr.currentValue || "—"}</span>
                </div>
                <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", fontSize: "12px" }}>
                  <span style={{ color: "#344054", fontWeight: "600" }}>Proposed:</span>
                  <span style={{ color: "#182230", fontWeight: "700" }}>{cr.proposedValue}</span>
                </div>
                {cr.reason && (
                  <div style={{ fontSize: "12px", color: "#667085", borderTop: "1px dashed #EAECF0", paddingTop: "6px", marginTop: "2px" }}>
                    <strong>{t ? t("users.corrections.reason") : "Reason"}:</strong> {cr.reason}
                  </div>
                )}
              </div>

              {cr.status === "pending" && (
                reviewingId === cr.id ? (
                  <div style={{ display: "flex", flexDirection: "column", gap: "8px", backgroundColor: "#F9FAFB", padding: "10px", borderRadius: "8px" }}>
                    <input
                      value={reviewNote}
                      onChange={e => setReviewNote(e.target.value)}
                      placeholder={t ? t("users.corrections.notePlaceholder") : "Add a review note…"}
                      style={{ width: "100%", height: "34px", border: "1px solid #D0D5DD", borderRadius: "6px", padding: "0 10px", fontSize: "13px", boxSizing: "border-box" }}
                    />
                    <div style={{ display: "flex", gap: "6px" }}>
                      <button onClick={() => handleReview(cr.id, "approve")} disabled={actionLoading} style={{ flex: 1, padding: "7px 10px", borderRadius: "6px", border: "none", backgroundColor: "#027A48", color: "#fff", fontSize: "12px", fontWeight: "600", cursor: actionLoading ? "not-allowed" : "pointer" }}>
                        {actionLoading ? "…" : (t ? t("users.corrections.approve") : "Approve")}
                      </button>
                      <button onClick={() => handleReview(cr.id, "reject")} disabled={actionLoading} style={{ flex: 1, padding: "7px 10px", borderRadius: "6px", border: "none", backgroundColor: "#D92D20", color: "#fff", fontSize: "12px", fontWeight: "600", cursor: actionLoading ? "not-allowed" : "pointer" }}>
                        {actionLoading ? "…" : (t ? t("users.corrections.reject") : "Reject")}
                      </button>
                      <button onClick={() => setReviewingId(null)} style={{ padding: "7px 10px", borderRadius: "6px", border: "1px solid #D0D5DD", background: "#fff", color: "#667085", fontSize: "12px", cursor: "pointer" }}>
                        Cancel
                      </button>
                    </div>
                  </div>
                ) : (
                  <button onClick={() => setReviewingId(cr.id)} style={{ width: "100%", padding: "7px 12px", borderRadius: "6px", border: "1px solid #D0D5DD", background: "#fff", cursor: "pointer", fontSize: "12px", fontWeight: "600", color: "#344054" }}>
                    Review Request
                  </button>
                )
              )}
            </div>
          ))}
        </div>
      ) : (
        <div style={{ overflowX: "auto", width: "100%", WebkitOverflowScrolling: "touch" }}>
          <table style={{ width: "100%", minWidth: "100%", borderCollapse: "collapse" }}>
            <thead>
              <tr style={{ backgroundColor: "#F9FAFB" }}>
                {[t ? t("users.corrections.submittedBy") : "Staff", t ? t("users.corrections.field") : "Field", t ? t("users.corrections.currentValue") : "Current", t ? t("users.corrections.proposedValue") : "Proposed", t ? t("users.corrections.status") : "Status", t ? t("users.corrections.submittedAt") : "Date", ""].map((h, i) => (
                  <th key={i} style={{ padding: "9px 14px", textAlign: "left", fontSize: "11px", fontWeight: "600", color: "#667085", textTransform: "uppercase", letterSpacing: "0.04em", borderBottom: "1px solid #E4E7EC", whiteSpace: "nowrap" }}>{h}</th>
                ))}
              </tr>
            </thead>
            <tbody>
              {rows.map(cr => (
                <React.Fragment key={cr.id}>
                  <tr style={{ borderBottom: reviewingId === cr.id ? "none" : "1px solid #F2F4F7" }}>
                    <td style={{ padding: "12px 14px" }}>
                      <div style={{ fontSize: "13px", fontWeight: "600", color: "#182230" }}>
                        {cr.requester?.firstName} {cr.requester?.lastName}
                      </div>
                      <div style={{ fontSize: "11px", color: "#98A2B3", fontFamily: "monospace" }}>{cr.requester?.userCode}</div>
                    </td>
                    <td style={{ padding: "12px 14px" }}>
                      <span style={{ fontSize: "12px", fontWeight: "700", backgroundColor: "#F2F4F7", color: "#344054", padding: "2px 8px", borderRadius: "6px" }}>{cr.fieldName}</span>
                    </td>
                    <td style={{ padding: "12px 14px", fontSize: "13px", color: "#667085" }}>{cr.currentValue || "—"}</td>
                    <td style={{ padding: "12px 14px", fontSize: "13px", fontWeight: "600", color: "#182230" }}>{cr.proposedValue}</td>
                    <td style={{ padding: "12px 14px" }}><CorrectionStatusBadge status={cr.status} t={t} /></td>
                    <td style={{ padding: "12px 14px", fontSize: "12px", color: "#98A2B3", whiteSpace: "nowrap" }}>{new Date(cr.createdAt).toLocaleDateString()}</td>
                    <td style={{ padding: "12px 14px" }}>
                      {cr.status === "pending" && reviewingId !== cr.id && (
                        <button onClick={() => setReviewingId(cr.id)} style={{ padding: "5px 12px", borderRadius: "6px", border: "1px solid #D0D5DD", background: "none", cursor: "pointer", fontSize: "12px", color: "#344054" }}>
                          Review
                        </button>
                      )}
                    </td>
                  </tr>
                  {reviewingId === cr.id && (
                    <tr style={{ borderBottom: "1px solid #F2F4F7" }}>
                      <td colSpan={7} style={{ padding: "10px 14px", backgroundColor: "#F9FAFB" }}>
                        {cr.reason && <div style={{ fontSize: "12px", color: "#667085", marginBottom: "8px" }}><strong>{t ? t("users.corrections.reason") : "Reason"}:</strong> {cr.reason}</div>}
                        <div style={{ display: "flex", gap: "8px", alignItems: "center", flexWrap: isMobile ? "wrap" : "nowrap" }}>
                          <input value={reviewNote} onChange={e => setReviewNote(e.target.value)}
                            placeholder={t ? t("users.corrections.notePlaceholder") : "Add a review note…"}
                            style={{ flex: 1, minWidth: isMobile ? "100%" : "200px", height: "34px", border: "1px solid #D0D5DD", borderRadius: "6px", padding: "0 10px", fontSize: "13px" }} />
                          <button onClick={() => handleReview(cr.id, "approve")} disabled={actionLoading} style={{ padding: "7px 14px", borderRadius: "6px", border: "none", backgroundColor: "#027A48", color: "#fff", fontSize: "12px", fontWeight: "600", cursor: actionLoading ? "not-allowed" : "pointer", opacity: actionLoading ? 0.7 : 1 }}>
                            {actionLoading ? "…" : (t ? t("users.corrections.approve") : "Approve")}
                          </button>
                          <button onClick={() => handleReview(cr.id, "reject")} disabled={actionLoading} style={{ padding: "7px 14px", borderRadius: "6px", border: "none", backgroundColor: "#D92D20", color: "#fff", fontSize: "12px", fontWeight: "600", cursor: actionLoading ? "not-allowed" : "pointer", opacity: actionLoading ? 0.7 : 1 }}>
                            {actionLoading ? "…" : (t ? t("users.corrections.reject") : "Reject")}
                          </button>
                          <button onClick={() => setReviewingId(null)} style={{ padding: "7px 12px", borderRadius: "6px", border: "1px solid #D0D5DD", background: "#fff", color: "#667085", fontSize: "12px", cursor: "pointer" }}>
                            Cancel
                          </button>
                        </div>
                      </td>
                    </tr>
                  )}
                </React.Fragment>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}

// ── Teams View ────────────────────────────────────────────────────────────────
function AvatarStack({ members, max = 4 }) {
  const shown = members.slice(0, max);
  const extra = members.length - max;
  return (
    <div style={{ display: "flex", alignItems: "center" }}>
      {shown.map((m, i) => (
        <div key={m.id} style={{ width: "28px", height: "28px", borderRadius: "50%", border: "2px solid #fff", marginLeft: i === 0 ? 0 : "-8px", zIndex: max - i, backgroundColor: "#021A32", display: "flex", alignItems: "center", justifyContent: "center", fontSize: "10px", fontWeight: "700", color: "#fff", overflow: "hidden", flexShrink: 0 }}>
          {m.profileImage
            ? <img src={m.profileImage} alt="" style={{ width: "100%", height: "100%", objectFit: "cover" }} />
            : `${(m.firstName?.[0] || "")}${(m.lastName?.[0] || "")}`.toUpperCase()
          }
        </div>
      ))}
      {extra > 0 && (
        <div style={{ width: "28px", height: "28px", borderRadius: "50%", border: "2px solid #fff", marginLeft: "-8px", backgroundColor: "#F2F4F7", display: "flex", alignItems: "center", justifyContent: "center", fontSize: "10px", fontWeight: "700", color: "#667085", flexShrink: 0 }}>
          +{extra}
        </div>
      )}
      {members.length === 0 && <span style={{ fontSize: "12px", color: "#98A2B3", fontStyle: "italic" }}>No members</span>}
    </div>
  );
}

function AssignmentPicker({ assignType, setAssignType, localityId, setLocalityId, boothId, setBoothId, localities, booths }) {
  const localityOptions = [
    { value: "", label: "Select locality…" },
    ...(localities || []).map(l => ({ value: l.id, label: l.name })),
  ];
  const boothOptions = [
    { value: "", label: "Select booth…" },
    ...(booths || []).map(b => ({ value: b.id, label: `#${b.boothNumber} — ${b.name}` })),
  ];
  return (
    <div style={{ marginBottom: "18px" }}>
      <div style={{ fontSize: "11px", fontWeight: "700", color: "#98A2B3", textTransform: "uppercase", letterSpacing: "0.06em", marginBottom: "8px" }}>Assignment</div>
      <div style={{ display: "flex", gap: "6px", marginBottom: "10px" }}>
        {[["none","None"],["locality","Locality"],["booth","Booth"]].map(([v, label]) => (
          <button key={v} onClick={() => setAssignType(v)} style={{ padding: "5px 14px", borderRadius: "999px", border: "1px solid", fontSize: "12px", fontWeight: "600", cursor: "pointer", borderColor: assignType === v ? "#021A32" : "#D0D5DD", backgroundColor: assignType === v ? "#021A32" : "#fff", color: assignType === v ? "#fff" : "#667085" }}>
            {label}
          </button>
        ))}
      </div>
      {assignType === "locality" && (
        <SearchableSelect options={localityOptions} value={localityId} onChange={setLocalityId} placeholder="Select locality…" searchPlaceholder="Search localities…" height={36} />
      )}
      {assignType === "booth" && (
        <SearchableSelect options={boothOptions} value={boothId} onChange={setBoothId} placeholder="Select booth…" searchPlaceholder="Search booths…" height={36} />
      )}
    </div>
  );
}

function TeamDetailModal({ team: initialTeam, allUsers, localities, booths, onClose, onUpdated }) {
  const { isMobile } = useLayout();
  const [team, setTeam]           = useState(initialTeam);
  const [editing, setEditing]     = useState(false);
  const [editName, setEditName]   = useState(initialTeam.name);
  const [editDesc, setEditDesc]   = useState(initialTeam.description || "");
  const [editAssignType, setEditAssignType] = useState(
    initialTeam.boothId ? "booth" : initialTeam.localityId ? "locality" : "none"
  );
  const [editLocalityId, setEditLocalityId] = useState(initialTeam.localityId || "");
  const [editBoothId,    setEditBoothId]    = useState(initialTeam.boothId    || "");
  const [saving, setSaving]       = useState(false);
  const [addUserId, setAddUserId] = useState("");
  const [adding, setAdding]       = useState(false);
  const [removing, setRemoving]   = useState(null);
  const [err, setErr]             = useState("");

  const memberIds = new Set((team.members || []).map(m => m.id));
  const addableUsers = allUsers.filter(u => !memberIds.has(u.id) && u.role !== "superadmin");
  const addOptions = [
    { value: "", label: "Select a user to add…" },
    ...addableUsers.map(u => ({ value: u.id, label: `${u.firstName} ${u.lastName} (${u.role})` })),
  ];

  const handleSave = async () => {
    if (!editName.trim()) return setErr("Team name is required");
    setSaving(true);
    const payload = {
      name: editName.trim(),
      description: editDesc.trim() || null,
      localityId: editAssignType === "locality" ? editLocalityId || null : null,
      boothId:    editAssignType === "booth"    ? editBoothId    || null : null,
    };
    const res = await teamsApi.update(team.id, payload);
    setSaving(false);
    if (res.success) { setTeam(res.data.team); setEditing(false); onUpdated(res.data.team); }
    else setErr(res.error || "Failed to save");
  };

  const handleCancelEdit = () => {
    setEditing(false);
    setEditName(team.name);
    setEditDesc(team.description || "");
    setEditAssignType(team.boothId ? "booth" : team.localityId ? "locality" : "none");
    setEditLocalityId(team.localityId || "");
    setEditBoothId(team.boothId || "");
  };

  const handleAdd = async () => {
    if (!addUserId) return;
    setAdding(true);
    const res = await teamsApi.addMember(team.id, addUserId);
    setAdding(false);
    if (res.success) { setTeam(res.data.team); setAddUserId(""); onUpdated(res.data.team); }
    else setErr(res.error || "Failed to add member");
  };

  const handleRemove = async (userId) => {
    setRemoving(userId);
    const res = await teamsApi.removeMember(team.id, userId);
    setRemoving(null);
    if (res.success) { setTeam(res.data.team); onUpdated(res.data.team); }
  };

  const assignmentLabel = team.booth
    ? `Booth #${team.booth.boothNumber} — ${team.booth.name}`
    : team.locality
    ? `Locality: ${team.locality.name}`
    : null;

  return (
    <div style={{ position: "fixed", inset: 0, backgroundColor: "rgba(0,0,0,0.45)", zIndex: 100, display: "flex", alignItems: "center", justifyContent: "center", padding: "16px" }}>
      <div style={{ backgroundColor: "#fff", borderRadius: "14px", width: "100%", maxWidth: "520px", maxHeight: "88vh", display: "flex", flexDirection: "column", boxShadow: "0 20px 60px rgba(0,0,0,0.2)" }}>
        {/* Header */}
        <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", padding: "18px 22px", borderBottom: "1px solid #E4E7EC", flexShrink: 0 }}>
          <div style={{ display: "flex", alignItems: "center", gap: "10px" }}>
            <div style={{ width: "36px", height: "36px", borderRadius: "9px", backgroundColor: "#EFF8FF", display: "flex", alignItems: "center", justifyContent: "center" }}>
              <UsersRound style={{ width: "18px", height: "18px", color: "#175CD3" }} />
            </div>
            {editing ? (
              <input value={editName} onChange={e => setEditName(e.target.value)} style={{ fontSize: "16px", fontWeight: "700", color: "#182230", border: "1px solid #D0D5DD", borderRadius: "7px", padding: "4px 10px", outline: "none" }} />
            ) : (
              <span style={{ fontSize: "16px", fontWeight: "700", color: "#182230" }}>{team.name}</span>
            )}
          </div>
          <div style={{ display: "flex", gap: "6px" }}>
            {editing
              ? <>
                  <button onClick={handleCancelEdit} style={{ padding: "5px 12px", borderRadius: "7px", border: "1px solid #E4E7EC", background: "#fff", cursor: "pointer", fontSize: "12px", color: "#667085" }}>Cancel</button>
                  <button onClick={handleSave} disabled={saving} style={{ padding: "5px 12px", borderRadius: "7px", border: "none", background: "#021A32", cursor: "pointer", fontSize: "12px", color: "#fff", fontWeight: "600" }}>{saving ? "Saving…" : "Save"}</button>
                </>
              : <button onClick={() => setEditing(true)} style={{ padding: "5px 10px", borderRadius: "7px", border: "1px solid #E4E7EC", background: "#fff", cursor: "pointer", display: "flex", alignItems: "center", gap: "4px", fontSize: "12px", color: "#344054" }}>
                  <Pencil style={{ width: "12px", height: "12px" }} /> Edit
                </button>
            }
            <button onClick={onClose} style={{ background: "none", border: "none", cursor: "pointer", color: "#98A2B3", padding: "4px" }}><X style={{ width: "18px", height: "18px" }} /></button>
          </div>
        </div>

        <div style={{ flex: 1, overflowY: "auto", padding: "20px 22px" }}>
          {err && <div style={{ backgroundColor: "#FEF2F2", border: "1px solid #FECACA", borderRadius: "8px", padding: "8px 12px", marginBottom: "14px", fontSize: "13px", color: "#D92D20" }}>{err}</div>}

          {/* Description */}
          <div style={{ marginBottom: "18px" }}>
            {editing ? (
              <textarea value={editDesc} onChange={e => setEditDesc(e.target.value)} placeholder="Team description (optional)" rows={2} style={{ width: "100%", border: "1px solid #D0D5DD", borderRadius: "8px", padding: "8px 12px", fontSize: "13px", resize: "vertical", outline: "none", boxSizing: "border-box", color: "#182230" }} />
            ) : (
              <p style={{ fontSize: "13px", color: team.description ? "#344054" : "#98A2B3", fontStyle: team.description ? "normal" : "italic", margin: 0 }}>{team.description || "No description"}</p>
            )}
          </div>

          {/* Assignment */}
          {editing ? (
            <AssignmentPicker
              assignType={editAssignType} setAssignType={setEditAssignType}
              localityId={editLocalityId} setLocalityId={setEditLocalityId}
              boothId={editBoothId} setBoothId={setEditBoothId}
              localities={localities} booths={booths}
            />
          ) : assignmentLabel ? (
            <div style={{ display: "flex", alignItems: "center", gap: "7px", backgroundColor: "#F0F7FF", border: "1px solid #BFDBFE", borderRadius: "8px", padding: "8px 12px", marginBottom: "18px" }}>
              <MapPin style={{ width: "13px", height: "13px", color: "#0957D0", flexShrink: 0 }} />
              <span style={{ fontSize: "12px", fontWeight: "600", color: "#0957D0" }}>{assignmentLabel}</span>
            </div>
          ) : null}

          {/* Add member */}
          <div style={{ display: "flex", gap: "8px", marginBottom: "18px" }}>
            <div style={{ flex: 1 }}>
              <SearchableSelect options={addOptions} value={addUserId} onChange={setAddUserId} placeholder="Add a member…" searchPlaceholder="Search users…" height={36} />
            </div>
            <button onClick={handleAdd} disabled={!addUserId || adding} style={{ padding: "0 14px", borderRadius: "8px", border: "none", backgroundColor: "#021A32", color: "#fff", fontSize: "13px", fontWeight: "600", cursor: addUserId ? "pointer" : "not-allowed", opacity: addUserId ? 1 : 0.5, flexShrink: 0 }}>
              {adding ? "Adding…" : "Add"}
            </button>
          </div>

          {/* Member list */}
          <div style={{ fontSize: "11px", fontWeight: "700", color: "#98A2B3", textTransform: "uppercase", letterSpacing: "0.06em", marginBottom: "10px" }}>
            Members ({(team.members || []).length})
          </div>
          {(team.members || []).length === 0 ? (
            <div style={{ padding: "24px", textAlign: "center", color: "#98A2B3", fontSize: "13px", fontStyle: "italic", border: "1px dashed #E4E7EC", borderRadius: "10px" }}>No members yet. Add someone above.</div>
          ) : (
            <div style={{ display: "flex", flexDirection: "column", gap: "8px" }}>
              {(team.members || []).map(m => (
                <div key={m.id} style={{ display: "flex", alignItems: "center", gap: "10px", padding: "8px 12px", border: "1px solid #F2F4F7", borderRadius: "9px", backgroundColor: "#FAFAFA" }}>
                  <div style={{ width: "32px", height: "32px", borderRadius: "8px", backgroundColor: "#021A32", display: "flex", alignItems: "center", justifyContent: "center", fontSize: "11px", fontWeight: "700", color: "#fff", flexShrink: 0, overflow: "hidden" }}>
                    {m.profileImage ? <img src={m.profileImage} alt="" style={{ width: "100%", height: "100%", objectFit: "cover" }} /> : `${m.firstName?.[0] || ""}${m.lastName?.[0] || ""}`.toUpperCase()}
                  </div>
                  <div style={{ flex: 1, minWidth: 0 }}>
                    <div style={{ fontSize: "13px", fontWeight: "600", color: "#182230" }}>{m.firstName} {m.lastName}</div>
                    <div style={{ fontSize: "11px", color: "#98A2B3" }}>{m.role} {m.userCode ? `· ${m.userCode}` : ""}</div>
                  </div>
                  <button onClick={() => handleRemove(m.id)} disabled={removing === m.id} style={{ padding: "4px 8px", borderRadius: "6px", border: "1px solid #FECACA", backgroundColor: "#FEF2F2", color: "#D92D20", fontSize: "11px", cursor: "pointer", flexShrink: 0 }}>
                    {removing === m.id ? "…" : "Remove"}
                  </button>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

function TeamsView({ allUsers, localities, booths }) {
  const { isMobile } = useLayout();
  const { t } = useLanguage();
  const router = useRouter();
  const [teams, setTeams]             = useState(null);
  const [createModal, setCreateModal] = useState(false);
  const [newName, setNewName]         = useState("");
  const [newDesc, setNewDesc]         = useState("");
  const [newAssignType, setNewAssignType]   = useState("none");
  const [newLocalityId, setNewLocalityId]   = useState("");
  const [newBoothId,    setNewBoothId]      = useState("");
  const [creating, setCreating]       = useState(false);
  const [createErr, setCreateErr]     = useState("");
  const [activeTeam, setActiveTeam]   = useState(null);
  const [deletingId, setDeletingId]   = useState(null);
  const [teamToDelete, setTeamToDelete] = useState(null);
  const [deletingTeam, setDeletingTeam] = useState(false);

  const load = useCallback(async () => {
    const res = await teamsApi.list();
    if (res.success) setTeams(res.data.teams ?? []);
  }, []);

  useEffect(() => { load(); }, [load]);

  const handleCreate = async () => {
    if (!newName.trim()) return setCreateErr("Team name is required");
    setCreating(true);
    const res = await teamsApi.create({
      name: newName.trim(),
      description: newDesc.trim() || null,
      localityId: newAssignType === "locality" ? newLocalityId || null : null,
      boothId:    newAssignType === "booth"    ? newBoothId    || null : null,
    });
    setCreating(false);
    if (res.success) {
      setTeams(prev => [...(prev || []), res.data.team]);
      setNewName(""); setNewDesc(""); setNewAssignType("none"); setNewLocalityId(""); setNewBoothId(""); setCreateModal(false); setCreateErr("");
      toast.success("Team created successfully");
    } else {
      setCreateErr(res.error || "Failed to create team");
      toast.error(res.error || "Failed to create team");
    }
  };

  const confirmDeleteTeam = async () => {
    if (!teamToDelete) return;
    setDeletingTeam(true);
    try {
      const res = await teamsApi.delete(teamToDelete.id);
      if (res?.success !== false) {
        setTeams(prev => (prev || []).filter(t => t.id !== teamToDelete.id));
        if (activeTeam?.id === teamToDelete.id) setActiveTeam(null);
        toast.success("Team deleted successfully");
        setTeamToDelete(null);
      } else {
        toast.error(res?.error || "Failed to delete team");
      }
    } catch (err) {
      toast.error(err.message || "Failed to delete team");
    } finally {
      setDeletingTeam(false);
    }
  };

  const handleUpdated = (updatedTeam) => {
    setTeams(prev => (prev || []).map(t => t.id === updatedTeam.id ? updatedTeam : t));
    if (activeTeam?.id === updatedTeam.id) setActiveTeam(updatedTeam);
  };

  return (
    <div>
      {/* Create Team modal */}
      {createModal && (
        <div style={{ position: "fixed", inset: 0, backgroundColor: "rgba(0,0,0,0.45)", zIndex: 100, display: "flex", alignItems: "center", justifyContent: "center", padding: "16px" }}>
          <div style={{ backgroundColor: "#fff", borderRadius: "14px", width: "100%", maxWidth: "460px", boxShadow: "0 20px 60px rgba(0,0,0,0.2)", padding: "24px", maxHeight: "90vh", overflowY: "auto" }}>
            <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", marginBottom: "20px" }}>
              <span style={{ fontSize: "15px", fontWeight: "700", color: "#182230" }}>Create Team</span>
              <button onClick={() => { setCreateModal(false); setCreateErr(""); setNewAssignType("none"); }} style={{ background: "none", border: "none", cursor: "pointer", color: "#98A2B3" }}><X style={{ width: "18px", height: "18px" }} /></button>
            </div>
            {createErr && <div style={{ backgroundColor: "#FEF2F2", border: "1px solid #FECACA", borderRadius: "8px", padding: "8px 12px", marginBottom: "14px", fontSize: "13px", color: "#D92D20" }}>{createErr}</div>}
            <div style={{ marginBottom: "14px" }}>
              <label style={{ display: "block", fontSize: "13px", fontWeight: "600", color: "#344054", marginBottom: "6px" }}>Team Name <span style={{ color: "#D92D20" }}>*</span></label>
              <input value={newName} onChange={e => setNewName(e.target.value)} placeholder="e.g. Alpha Team" style={{ width: "100%", border: "1px solid #D0D5DD", borderRadius: "8px", padding: "8px 12px", fontSize: "13px", outline: "none", boxSizing: "border-box", color: "#182230" }} />
            </div>
            <div style={{ marginBottom: "14px" }}>
              <label style={{ display: "block", fontSize: "13px", fontWeight: "600", color: "#344054", marginBottom: "6px" }}>Description <span style={{ color: "#98A2B3", fontWeight: "400" }}>(optional)</span></label>
              <textarea value={newDesc} onChange={e => setNewDesc(e.target.value)} placeholder="What is this team for?" rows={2} style={{ width: "100%", border: "1px solid #D0D5DD", borderRadius: "8px", padding: "8px 12px", fontSize: "13px", resize: "vertical", outline: "none", boxSizing: "border-box", color: "#182230" }} />
            </div>
            <AssignmentPicker
              assignType={newAssignType} setAssignType={setNewAssignType}
              localityId={newLocalityId} setLocalityId={setNewLocalityId}
              boothId={newBoothId} setBoothId={setNewBoothId}
              localities={localities} booths={booths}
            />
            <div style={{ display: "flex", gap: "10px", justifyContent: "flex-end" }}>
              <button onClick={() => { setCreateModal(false); setCreateErr(""); setNewAssignType("none"); }} style={{ padding: "8px 16px", borderRadius: "8px", border: "1px solid #E4E7EC", background: "#fff", cursor: "pointer", fontSize: "13px", color: "#344054" }}>Cancel</button>
              <button onClick={handleCreate} disabled={creating} style={{ padding: "8px 20px", borderRadius: "8px", border: "none", backgroundColor: "#021A32", color: "#fff", fontSize: "13px", fontWeight: "600", cursor: "pointer" }}>{creating ? "Creating…" : "Create Team"}</button>
            </div>
          </div>
        </div>
      )}

      {/* Team detail modal */}
      {activeTeam && (
        <TeamDetailModal
          team={activeTeam}
          allUsers={allUsers}
          localities={localities}
          booths={booths}
          onClose={() => setActiveTeam(null)}
          onUpdated={handleUpdated}
        />
      )}

      {/* Header row */}
      <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", marginBottom: "16px" }}>
        <div style={{ fontSize: "13px", color: "#667085" }}>
          {teams === null ? "Loading…" : `${teams.length} team${teams.length !== 1 ? "s" : ""}`}
        </div>
        <button onClick={() => setCreateModal(true)} style={{ display: "flex", alignItems: "center", gap: "6px", padding: "8px 14px", borderRadius: "8px", border: "none", backgroundColor: "#021A32", color: "#fff", fontSize: "13px", fontWeight: "600", cursor: "pointer" }}>
          <Plus style={{ width: "14px", height: "14px" }} /> New Team
        </button>
      </div>

      {/* Teams grid */}
      {teams === null ? (
        <div style={{ padding: "60px", textAlign: "center", color: "#98A2B3", fontSize: "13px" }}>Loading teams…</div>
      ) : teams.length === 0 ? (
        <div style={{ padding: "60px 24px", textAlign: "center", border: "1px dashed #E4E7EC", borderRadius: "12px" }}>
          <UsersRound style={{ width: "36px", height: "36px", color: "#D0D5DD", marginBottom: "12px" }} />
          <div style={{ fontSize: "15px", fontWeight: "600", color: "#344054", marginBottom: "6px" }}>No teams yet</div>
          <div style={{ fontSize: "13px", color: "#98A2B3", marginBottom: "16px" }}>Create your first team and assign volunteers and managers to it.</div>
          <button onClick={() => setCreateModal(true)} style={{ padding: "8px 20px", borderRadius: "8px", border: "none", backgroundColor: "#021A32", color: "#fff", fontSize: "13px", fontWeight: "600", cursor: "pointer" }}>Create Team</button>
        </div>
      ) : (
        <div style={{ display: "grid", gridTemplateColumns: isMobile ? "1fr" : "repeat(auto-fill, minmax(280px, 1fr))", gap: "14px" }}>
          {teams.map(team => {
            const members = team.members || [];
            return (
            <div key={team.id}
              style={{ backgroundColor: "#fff", border: "1px solid #E4E7EC", borderRadius: "12px", padding: "18px 20px", cursor: "pointer", transition: "box-shadow 0.15s", display: "flex", flexDirection: "column", gap: "12px" }}
              onClick={() => setActiveTeam(team)}
              onMouseEnter={e => e.currentTarget.style.boxShadow = "0 4px 16px rgba(0,0,0,0.08)"}
              onMouseLeave={e => e.currentTarget.style.boxShadow = "none"}
            >
              {/* Header */}
              <div style={{ display: "flex", alignItems: "flex-start", justifyContent: "space-between" }}>
                <div style={{ display: "flex", alignItems: "center", gap: "10px" }}>
                  <div style={{ width: "40px", height: "40px", borderRadius: "10px", backgroundColor: "#EFF8FF", display: "flex", alignItems: "center", justifyContent: "center", flexShrink: 0, border: "1px solid #BFDBFE" }}>
                    <UsersRound style={{ width: "19px", height: "19px", color: "#175CD3" }} />
                  </div>
                  <div>
                    <div style={{ fontSize: "15px", fontWeight: "700", color: "#182230" }}>{team.name}</div>
                    <div style={{ fontSize: "11px", color: "#98A2B3", marginTop: "2px" }}>{members.length} member{members.length !== 1 ? "s" : ""}</div>
                  </div>
                </div>
                <div style={{ display: "flex", alignItems: "center", gap: "6px", flexShrink: 0 }}>
                  <button
                    onClick={e => { e.stopPropagation(); router.push(`/SuperAdmin/teams-volunteers?teamId=${team.id}`); }}
                    title="View performance"
                    style={{ padding: "5px 8px", borderRadius: "6px", border: "1px solid #BFDBFE", backgroundColor: "#EFF8FF", color: "#175CD3", cursor: "pointer", display: "flex", alignItems: "center", gap: "4px", fontSize: "11px", fontWeight: "600" }}
                  >
                    <BarChart3 style={{ width: "13px", height: "13px" }} /> Stats
                  </button>
                  <button
                    onClick={e => { e.stopPropagation(); setTeamToDelete(team); }}
                    disabled={deletingTeam && teamToDelete?.id === team.id}
                    style={{ padding: "5px", borderRadius: "6px", border: "1px solid #FECACA", backgroundColor: "#FEF2F2", color: "#D92D20", cursor: "pointer", display: "flex", alignItems: "center" }}
                  >
                    <Trash2 style={{ width: "13px", height: "13px" }} />
                  </button>
                </div>
              </div>

              {/* Description */}
              {team.description && (
                <div style={{ fontSize: "12px", color: "#667085", overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>{team.description}</div>
              )}

              {/* Assignment badge */}
              <div style={{ display: "flex", alignItems: "center", gap: "5px" }}>
                {(team.booth || team.locality)
                  ? <div style={{ display: "inline-flex", alignItems: "center", gap: "5px", backgroundColor: "#F0F7FF", border: "1px solid #BFDBFE", borderRadius: "6px", padding: "3px 8px", maxWidth: "100%", overflow: "hidden" }}>
                      <MapPin style={{ width: "11px", height: "11px", color: "#0957D0", flexShrink: 0 }} />
                      <span style={{ fontSize: "11px", fontWeight: "600", color: "#0957D0", overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>
                        {team.booth ? `Booth #${team.booth.boothNumber}` : team.locality?.name}
                      </span>
                    </div>
                  : <span style={{ fontSize: "11px", color: "#D0D5DD", fontStyle: "italic" }}>No area assigned</span>
                }
              </div>

              {/* Divider */}
              <div style={{ borderTop: "1px solid #F2F4F7" }} />

              {/* Member list */}
              {members.length === 0
                ? <div style={{ fontSize: "12px", color: "#98A2B3", fontStyle: "italic", textAlign: "center", padding: "4px 0" }}>No members yet</div>
                : <div style={{ display: "flex", flexDirection: "column", gap: "6px" }}>
                    {members.slice(0, 4).map(m => (
                      <div key={m.id} style={{ display: "flex", alignItems: "center", gap: "8px" }}>
                        <div style={{ width: "26px", height: "26px", borderRadius: "50%", backgroundColor: "#021A32", display: "flex", alignItems: "center", justifyContent: "center", fontSize: "10px", fontWeight: "700", color: "#fff", flexShrink: 0 }}>
                          {`${(m.firstName?.[0] || "")}${(m.lastName?.[0] || "")}`.toUpperCase() || "?"}
                        </div>
                        <div style={{ flex: 1, minWidth: 0 }}>
                          <div style={{ fontSize: "12px", fontWeight: "600", color: "#182230", overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>{m.firstName} {m.lastName}</div>
                          <div style={{ fontSize: "10px", color: "#98A2B3", textTransform: "capitalize" }}>{m.role}</div>
                        </div>
                        <span style={{ fontSize: "10px", fontWeight: "600", padding: "2px 6px", borderRadius: "999px", backgroundColor: m.availabilityStatus === "available" ? "#ECFDF5" : "#F2F4F7", color: m.availabilityStatus === "available" ? "#027A48" : "#667085", flexShrink: 0 }}>
                          {m.availabilityStatus === "available" ? "Active" : m.availabilityStatus || "—"}
                        </span>
                      </div>
                    ))}
                    {members.length > 4 && (
                      <div style={{ fontSize: "11px", color: "#667085", textAlign: "center" }}>+{members.length - 4} more</div>
                    )}
                  </div>
              }
            </div>
            );
          })}

          {/* Add team card */}
          <div
            onClick={() => setCreateModal(true)}
            style={{ border: "1.5px dashed #D0D5DD", borderRadius: "12px", padding: "18px 20px", cursor: "pointer", display: "flex", flexDirection: "column", alignItems: "center", justifyContent: "center", gap: "8px", minHeight: "120px" }}
            onMouseEnter={e => { e.currentTarget.style.borderColor = "#021A32"; e.currentTarget.style.backgroundColor = "#F9FAFB"; }}
            onMouseLeave={e => { e.currentTarget.style.borderColor = "#D0D5DD"; e.currentTarget.style.backgroundColor = "transparent"; }}
          >
            <Plus style={{ width: "20px", height: "20px", color: "#98A2B3" }} />
            <span style={{ fontSize: "13px", fontWeight: "600", color: "#667085" }}>New Team</span>
          </div>
        </div>
      )}

      {/* Delete Team Confirmation Modal */}
      <ConfirmModal
        isOpen={Boolean(teamToDelete)}
        title={t ? t("teams.deleteConfirmTitle") || "Delete Team" : "Delete Team"}
        message={
          teamToDelete
            ? `Are you sure you want to delete "${teamToDelete.name}"? Members will be unassigned.`
            : ""
        }
        confirmText={t ? t("teams.deleteConfirmBtn") || "Delete Team" : "Delete Team"}
        cancelText={t ? t("common.cancel") || "Cancel" : "Cancel"}
        confirmVariant="danger"
        loading={deletingTeam}
        icon={<Trash2 style={{ width: "22px", height: "22px", color: "#D92D20" }} />}
        onClose={() => !deletingTeam && setTeamToDelete(null)}
        onConfirm={confirmDeleteTeam}
      />
    </div>
  );
}

export default function UsersPage() {
  const { isMobile } = useLayout();
  const { t } = useLanguage();
  const currentUser = useSelector(state => state.auth?.user);
  const isSuperManager = currentUser?.role === "super_manager";

  const [pageView, setPageView] = useState("staff");

  // Paginated table data
  const [users,       setUsers]       = useState([]);
  const [total,       setTotal]       = useState(0);
  const [loading,     setLoading]     = useState(true);

  // Static data (for stat cards + assign modal)
  const [allUsers,    setAllUsers]    = useState([]);
  const [booths,      setBooths]      = useState([]);
  const [localities,  setLocalities]  = useState([]);

  // Filters
  const [search,         setSearch]         = useState("");
  const [debouncedSearch, setDebouncedSearch] = useState("");
  const [filterRole,     setFilterRole]     = useState("");
  const [filterStat,     setFilterStat]     = useState("");
  const [filterLocality, setFilterLocality] = useState("");
  const [filterBooth,    setFilterBooth]    = useState("");
  const [page,           setPage]           = useState(1);

  const [userModal,    setUserModal]    = useState(null);
  const [userDetail,   setUserDetail]   = useState(null);
  const [assignModal,  setAssignModal]  = useState(null);
  const [deleteTarget, setDeleteTarget] = useState(null);
  const [deleting,     setDeleting]     = useState(false);

  // Debounce text search
  useEffect(() => {
    const timer = setTimeout(() => setDebouncedSearch(search), 400);
    return () => clearTimeout(timer);
  }, [search]);

  // Deep-link: /SuperAdmin/users?edit=<userId> opens that user's edit modal
  useEffect(() => {
    if (typeof window === "undefined" || !allUsers.length) return;
    const editId = new URLSearchParams(window.location.search).get("edit");
    if (!editId) return;
    const u = allUsers.find((x) => x.id === editId);
    if (u) {
      setUserModal(u);
      // Clear the param so it doesn't re-open on later renders
      const url = new URL(window.location.href);
      url.searchParams.delete("edit");
      window.history.replaceState({}, "", url);
    }
  }, [allUsers]);

  // Load static supporting data (booths, localities, all-user counts)
  const loadStatic = useCallback(async () => {
    const [aRes, bRes, lRes] = await Promise.all([
      usersApi.list({ limit: 1000 }),
      boothsApi.list(),
      boothsApi.listLocalities(),
    ]);
    if (aRes.success) setAllUsers(aRes.data?.users ?? []);
    if (bRes.success) setBooths(bRes.data?.booths ?? []);
    if (lRes.success) setLocalities(lRes.data?.localities ?? []);
  }, []);

  // Load paginated + filtered users
  const loadUsers = useCallback(async () => {
    setLoading(true);
    const params = { page, limit: PAGE_SIZE };
    if (debouncedSearch) params.search     = debouncedSearch;
    if (filterRole)      params.role       = filterRole;
    if (filterStat)      params.status     = filterStat;
    if (filterLocality)  params.localityId = filterLocality;
    if (filterBooth)     params.boothId    = filterBooth;
    const res = await usersApi.list(params);
    if (res.success) {
      setUsers(res.data?.users  ?? []);
      setTotal(res.data?.total  ?? 0);
    }
    setLoading(false);
  }, [page, debouncedSearch, filterRole, filterStat, filterLocality, filterBooth]);

  useEffect(() => { loadStatic(); }, [loadStatic]);
  useEffect(() => { loadUsers();  }, [loadUsers]);

  const refresh = () => { loadStatic(); loadUsers(); };

  const handleDelete = async () => {
    if (!deleteTarget) return;
    setDeleting(true);
    try {
      const res = await usersApi.delete(deleteTarget.id);
      if (res?.success !== false) {
        setDeleteTarget(null);
        refresh();
        toast.success("User deleted successfully");
      } else {
        toast.error(res?.error || "Failed to delete user");
      }
    } catch (err) {
      toast.error(err.message || "Failed to delete user");
    } finally {
      setDeleting(false);
    }
  };

  const handleUnassign = async (assignmentId) => {
    await del(`/api/area-assignments/${assignmentId}`);
    refresh();
  };

  const totalPages  = Math.ceil(total / PAGE_SIZE);
  const countByRole = (role) => allUsers.filter(u => u.role === role).length;

  const roleOptions = [
    { value: "",           label: t("users.roles.all") },
    { value: "manager",    label: t("users.roles.manager") },
    { value: "super_manager", label: t("users.roles.super_manager") || "Super Manager" },
    { value: "volunteer",  label: t("users.roles.volunteer") },
    { value: "calling_team", label: t("users.roles.calling_team") || "Calling Team" },
    ...(!isSuperManager ? [{ value: "superadmin", label: t("users.roles.superadmin") }] : []),
  ];
  const statusOptions = [
    { value: "",          label: t("users.statuses.all") },
    { value: "active",    label: t("users.statuses.active") },
    { value: "blocked",   label: t("users.statuses.blocked") },
    { value: "suspended", label: t("users.statuses.suspended") },
  ];
  const localityFilterOptions = [
    { value: "", label: "All localities" },
    ...localities.map(l => ({ value: l.id, label: l.name })),
  ];
  const boothsInFilter    = filterLocality ? booths.filter(b => b.localityId === filterLocality) : booths;
  const boothFilterOptions = [
    { value: "", label: "All booths" },
    ...boothsInFilter.map(b => ({ value: b.id, label: `#${b.boothNumber} — ${b.name}` })),
  ];
  const hasFilters = search || filterRole || filterStat || filterLocality || filterBooth;
  const clearFilters = () => { setSearch(""); setFilterRole(""); setFilterStat(""); setFilterLocality(""); setFilterBooth(""); setPage(1); };

  return (
    <div style={{ padding: isMobile ? "14px 12px" : "28px 32px", flex: 1, minWidth: 0 }}>
      <div style={{ fontSize: "12px", color: "#98A2B3", marginBottom: "6px" }}>{t("users.breadcrumb")}</div>

      <div style={{
        display: "flex",
        flexDirection: isMobile ? "column" : "row",
        alignItems: isMobile ? "stretch" : "flex-start",
        justifyContent: "space-between",
        gap: isMobile ? "12px" : "16px",
        marginBottom: isMobile ? "16px" : "24px"
      }}>
        <div>
          <h1 style={{ fontSize: isMobile ? "18px" : "22px", fontWeight: "700", color: "#182230", margin: 0 }}>{t("users.title")}</h1>
          <p style={{ fontSize: isMobile ? "12px" : "13px", color: "#667085", margin: "4px 0 0" }}>{t("users.subtitle")}</p>
        </div>
        <button onClick={() => setUserModal("new")} style={{ display: "flex", alignItems: "center", justifyContent: "center", gap: "6px", padding: isMobile ? "8px 14px" : "8px 16px", borderRadius: "8px", border: "none", backgroundColor: "#021A32", fontSize: "13px", fontWeight: "600", color: "#fff", cursor: "pointer", width: isMobile ? "100%" : "auto" }}>
          <Plus style={{ width: "15px", height: "15px" }} /> {t("users.addUser")}
        </button>
      </div>

      <div style={{ display: "grid", gridTemplateColumns: isMobile ? "repeat(2, 1fr)" : (isSuperManager ? "repeat(3, 1fr)" : "repeat(4, 1fr)"), gap: isMobile ? "8px" : "14px", marginBottom: isMobile ? "16px" : "24px" }}>
        <StatCard icon={<Users     style={{ width: "18px", height: "18px", color: "#021A32" }} />} label={t("users.stats.totalStaff")}  value={allUsers.filter(u => u.role !== "superadmin").length} sub={t("users.stats.totalUsers").replace("{n}", allUsers.length)} accent="#021A32" isMobile={isMobile} />
        <StatCard icon={<Shield    style={{ width: "18px", height: "18px", color: "#16A34A" }} />} label={t("users.stats.managers")}    value={countByRole("manager")}    sub={t("users.stats.areaSupervisors")} accent="#16A34A" isMobile={isMobile} />
        <StatCard icon={<UserCheck style={{ width: "18px", height: "18px", color: "#C2410C" }} />} label={t("users.stats.volunteers")}  value={countByRole("volunteer")}  sub={t("users.stats.fieldWorkers")}   accent="#C2410C" isMobile={isMobile} />
        {!isSuperManager && (
          <StatCard icon={<Shield    style={{ width: "18px", height: "18px", color: "#175CD3" }} />} label={t("users.stats.superAdmins")} value={countByRole("superadmin")} sub={t("users.stats.fullAccess")}     accent="#175CD3" isMobile={isMobile} />
        )}
      </div>

      {/* Page view tabs */}
      <div style={{ display: "flex", gap: "0", borderBottom: "1px solid #E4E7EC", marginBottom: "16px", overflowX: "auto", scrollbarWidth: "none" }}>
        {[
          { key: "staff",       label: t("users.title") || "Staff" },
          { key: "corrections", label: t("users.corrections.title") || "Correction Requests" },
          { key: "teams",       label: "Teams" },
        ].map(tab => (
          <button key={tab.key} onClick={() => setPageView(tab.key)} style={{
            padding: isMobile ? "8px 14px" : "9px 18px", background: "none", border: "none", cursor: "pointer",
            fontSize: "13px", fontWeight: pageView === tab.key ? "700" : "500",
            color: pageView === tab.key ? "#021A32" : "#667085",
            borderBottom: pageView === tab.key ? "2px solid #021A32" : "2px solid transparent",
            marginBottom: "-1px",
            whiteSpace: "nowrap",
          }}>{tab.label}</button>
        ))}
      </div>

      {pageView === "corrections" && <CorrectionsQueue t={t} onApproval={() => { loadUsers(); loadStatic(); }} />}
      {pageView === "teams" && <TeamsView allUsers={allUsers} localities={localities} booths={booths} />}

      {pageView === "staff" && <div style={{ backgroundColor: "#fff", border: "1px solid #E4E7EC", borderRadius: "12px", overflow: "hidden" }}>
        <div style={{ display: "flex", gap: "10px", padding: isMobile ? "10px 12px" : "14px 20px", borderBottom: "1px solid #F2F4F7", alignItems: "center", flexWrap: "wrap" }}>
          <div style={{ position: "relative", flex: isMobile ? "1 1 100%" : "1 1 200px", maxWidth: isMobile ? "100%" : "280px" }}>
            <Search style={{ position: "absolute", left: "10px", top: "50%", transform: "translateY(-50%)", width: "14px", height: "14px", color: "#98A2B3", pointerEvents: "none" }} />
            <input style={{ height: "36px", border: "1px solid #E4E7EC", borderRadius: "8px", padding: "0 10px 0 32px", fontSize: "13px", outline: "none", width: "100%", boxSizing: "border-box", color: "#182230" }} placeholder={t("users.filters.search")} value={search} onChange={e => { setSearch(e.target.value); setPage(1); }} />
          </div>
          <SearchableSelect options={roleOptions}           value={filterRole}     onChange={v => { setFilterRole(v);     setPage(1); }} placeholder={t("users.roles.all")}     searchPlaceholder={t("users.filters.searchRole")}   height={36} minWidth={130} style={isMobile ? { flex: "1 1 calc(50% - 6px)" } : {}} />
          <SearchableSelect options={statusOptions}         value={filterStat}     onChange={v => { setFilterStat(v);     setPage(1); }} placeholder={t("users.statuses.all")} searchPlaceholder={t("users.filters.searchStatus")} height={36} minWidth={140} style={isMobile ? { flex: "1 1 calc(50% - 6px)" } : {}} />
          <SearchableSelect options={localityFilterOptions} value={filterLocality} onChange={v => { setFilterLocality(v); setFilterBooth(""); setPage(1); }} placeholder="All localities" searchPlaceholder="Search locality…" height={36} minWidth={150} style={isMobile ? { flex: "1 1 calc(50% - 6px)" } : {}} />
          <SearchableSelect options={boothFilterOptions}    value={filterBooth}    onChange={v => { setFilterBooth(v);    setPage(1); }} placeholder="All booths"    searchPlaceholder="Search booth…"    height={36} minWidth={150} style={isMobile ? { flex: "1 1 calc(50% - 6px)", opacity: filterLocality ? 1 : 0.6 } : { opacity: filterLocality ? 1 : 0.6 }} />
          {hasFilters && (
            <button onClick={clearFilters} style={{ height: "36px", padding: "0 12px", borderRadius: "8px", border: "1px solid #FECACA", backgroundColor: "#FEF2F2", color: "#D92D20", fontSize: "12px", fontWeight: "500", cursor: "pointer", whiteSpace: "nowrap", flex: isMobile ? "1 1 100%" : "none" }}>✕ {t("users.filters.clear")}</button>
          )}
          <span style={{ marginLeft: isMobile ? "0" : "auto", fontSize: "12px", color: "#98A2B3", width: isMobile ? "100%" : "auto" }}>{total} {t("users.resultsText")}</span>
        </div>

        {isMobile ? (
          <div style={{ display: "flex", flexDirection: "column", gap: "10px", padding: "12px", backgroundColor: "#F9FAFB" }}>
            {loading ? (
              <div style={{ padding: "48px 16px", textAlign: "center", color: "#98A2B3", fontSize: "13px" }}>
                {t("users.table.loading")}
              </div>
            ) : users.length === 0 ? (
              <div style={{ padding: "48px 16px", textAlign: "center", backgroundColor: "#fff", borderRadius: "12px", border: "1px solid #E4E7EC" }}>
                <div style={{ color: "#667085", fontSize: "14px", fontWeight: "500" }}>
                  {hasFilters ? t("users.table.noUsersFilter") : t("users.table.noUsers")}
                </div>
              </div>
            ) : (
              users.map(u => (
                <UserCard
                  key={u.id}
                  u={u}
                  localities={localities}
                  onDetail={setUserDetail}
                  onEdit={setUserModal}
                  onDelete={setDeleteTarget}
                  onUnassign={handleUnassign}
                  t={t}
                />
              ))
            )}
          </div>
        ) : (
          <div style={{ overflowX: "auto", width: "100%", WebkitOverflowScrolling: "touch" }}>
            <table style={{ width: "100%", borderCollapse: "collapse" }}>
              <thead>
                <tr style={{ backgroundColor: "#F9FAFB" }}>
                  {[t("users.table.user"), t("users.table.role"), t("users.table.code"), t("users.table.assignments"), t("users.table.status"), ""].map(h => (
                    <th key={h} style={{ padding: "10px 16px", textAlign: "left", fontSize: "11px", fontWeight: "600", color: "#667085", letterSpacing: "0.04em", textTransform: "uppercase", borderBottom: "1px solid #E4E7EC", whiteSpace: "nowrap" }}>{h}</th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {loading ? (
                  <tr><td colSpan={6} style={{ padding: "48px", textAlign: "center", color: "#98A2B3" }}>{t("users.table.loading")}</td></tr>
                ) : users.length === 0 ? (
                  <tr><td colSpan={6} style={{ padding: "48px", textAlign: "center" }}>
                    <div style={{ color: "#667085", fontSize: "14px", fontWeight: "500" }}>{hasFilters ? t("users.table.noUsersFilter") : t("users.table.noUsers")}</div>
                  </td></tr>
                ) : users.map(u => (
                  <tr key={u.id} style={{ borderBottom: "1px solid #F2F4F7" }}
                    onMouseEnter={e => e.currentTarget.style.backgroundColor = "#FAFAFA"}
                    onMouseLeave={e => e.currentTarget.style.backgroundColor = "transparent"}
                  >
                    <td style={{ padding: "12px 16px" }}>
                      <div style={{ display: "flex", alignItems: "center", gap: "10px" }}>
                        <Avatar user={u} />
                        <div>
                          <div style={{ fontSize: "14px", fontWeight: "600", color: "#182230" }}>{u.firstName} {u.lastName}</div>
                          <div style={{ fontSize: "12px", color: "#98A2B3" }}>
                            {u.role === "volunteer" && u.manager
                              ? <span>Under <span style={{ color: "#344054", fontWeight: "500" }}>{u.manager.firstName} {u.manager.lastName}</span></span>
                              : u.email}
                          </div>
                        </div>
                      </div>
                    </td>
                    <td style={{ padding: "12px 16px" }}><RoleBadge role={u.role} t={t} /></td>
                    <td style={{ padding: "12px 16px", fontSize: "12px", color: "#667085", fontFamily: "monospace" }}>{u.userCode}</td>
                    <td style={{ padding: "12px 16px" }}>
                      <div style={{ display: "flex", flexWrap: "wrap", gap: "4px" }}>
                        {(() => {
                          const asns = u.assignments || [];
                          if (asns.length === 0) return <span style={{ fontSize: "12px", color: "#C0C7D0" }}>{t("users.table.unassigned")}</span>;
                          // If all are locality-level (no booth), collapse to "All Localities"
                          const allLocalityLevel = asns.every(a => !a.boothId && a.localityId);
                          if (allLocalityLevel && asns.length >= localities.length && localities.length > 1) {
                            return (
                              <span style={{ display: "inline-flex", alignItems: "center", gap: "4px", backgroundColor: "#ECFDF5", border: "1px solid #A7F3D0", borderRadius: "6px", padding: "2px 10px", fontSize: "12px", color: "#059669", fontWeight: "600" }}>
                                <MapPin style={{ width: "10px", height: "10px" }} />
                                All Localities
                              </span>
                            );
                          }
                          // Show up to 3 chips then "+N more"
                          const chips = asns.slice(0, 3);
                          const extra = asns.length - 3;
                          return <>
                            {chips.map(a => (
                              <span key={a.id} style={{ display: "inline-flex", alignItems: "center", gap: "4px", backgroundColor: "#F2F4F7", borderRadius: "6px", padding: "2px 8px", fontSize: "12px", color: "#344054" }}>
                                {a.booth ? `#${a.booth.boothNumber}` : a.locality?.name}
                                <button onClick={() => handleUnassign(a.id)} style={{ background: "none", border: "none", cursor: "pointer", padding: 0, lineHeight: 0, color: "#98A2B3" }}>
                                  <X style={{ width: "10px", height: "10px" }} />
                                </button>
                              </span>
                            ))}
                            {extra > 0 && <span style={{ fontSize: "12px", color: "#667085" }}>+{extra} more</span>}
                          </>;
                        })()}
                      </div>
                    </td>
                    <td style={{ padding: "12px 16px" }}><StatusDot user={u} t={t} /></td>
                    <td style={{ padding: "12px 16px" }}>
                      <div style={{ display: "flex", gap: "6px", justifyContent: "flex-end" }}>
                        <button onClick={() => setUserDetail(u)}   style={{ display: "flex", alignItems: "center", gap: "4px", padding: "5px 10px", border: "1px solid #E4E7EC", borderRadius: "6px", background: "none", cursor: "pointer", fontSize: "12px", color: "#344054" }}><Eye    style={{ width: "12px", height: "12px" }} /> {t("common.view")}</button>
                        <button onClick={() => setUserModal(u)}    style={{ display: "flex", alignItems: "center", padding: "5px 8px", border: "1px solid #E4E7EC", borderRadius: "6px", background: "none", cursor: "pointer", color: "#667085" }}><Pencil style={{ width: "13px", height: "13px" }} /></button>
                        <button onClick={() => setDeleteTarget(u)} style={{ display: "flex", alignItems: "center", padding: "5px 8px", border: "1px solid #FECACA", borderRadius: "6px", background: "none", cursor: "pointer", color: "#D92D20" }}><Trash2 style={{ width: "13px", height: "13px" }} /></button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
        <Pagination page={page} totalPages={totalPages} total={total} pageSize={PAGE_SIZE} onPage={setPage} />
      </div>}

      {userDetail   && <UserDetailModal user={userDetail} localities={localities} onClose={() => setUserDetail(null)}  onEdit={u => { setUserDetail(null); setUserModal(u); }} onUserUpdated={updated => { setUserDetail(updated); setUsers(prev => prev.map(u => u.id === updated.id ? { ...u, ...updated } : u)); }} t={t} />}
      {userModal    && <UserModal       initial={userModal === "new" ? null : userModal} onClose={() => setUserModal(null)}    onSave={() => { setUserModal(null);    refresh(); }} managers={allUsers.filter(u => u.role === "manager")} localities={localities} booths={booths} isSuperManager={isSuperManager} t={t} />}
      {assignModal  && <AssignModal     user={assignModal}  booths={booths} localities={localities} onClose={() => setAssignModal(null)}  onSave={() => { setAssignModal(null);  refresh(); }} t={t} />}
      {deleteTarget && <ConfirmDelete   label={`${deleteTarget.firstName} ${deleteTarget.lastName}`} onClose={() => setDeleteTarget(null)} onConfirm={handleDelete} loading={deleting} t={t} />}
    </div>
  );
}
