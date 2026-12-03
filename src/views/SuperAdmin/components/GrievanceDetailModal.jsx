"use client";

import React, { useState, useEffect } from "react";
import { useLanguage } from "@/context/LanguageContext";
import { grievancesApi } from "@/lib/api";
import SearchableSelect from "@/components/ui/SearchableSelect";
import ConfirmModal from "@/components/ui/ConfirmModal";
import { toast } from "react-toastify";
import {
  X, AlertTriangle, Clock, MapPin, Phone, User, Users, UserCheck,
  CheckCircle2, ArrowRight, UploadCloud, RefreshCw,
  FileCheck, ShieldAlert, Sparkles, MessageSquare, ChevronRight
} from "lucide-react";

export default function GrievanceDetailModal({
  grievanceId,
  users = [],
  teams = [],
  onClose,
  onUpdated,
}) {
  const { t } = useLanguage();
  const safeTeams = Array.isArray(teams) ? teams : (teams?.teams || []);
  const safeUsers = Array.isArray(users) ? users : (users?.users || []);
  const [grievance, setGrievance] = useState(null);
  const [loading, setLoading] = useState(true);
  const [activeTab, setActiveTab] = useState("triage"); // 'triage' | 'actions' | 'timeline'

  // Triage state
  const [assigneeType, setAssigneeType] = useState("individual"); // 'individual' | 'team'
  const [selectedOwnerId, setSelectedOwnerId] = useState("");
  const [selectedTeamId, setSelectedTeamId] = useState("");
  const [urgency, setUrgency] = useState("medium");
  const [slaDeadline, setSlaDeadline] = useState("");
  const [createActionTask, setCreateActionTask] = useState(false);
  const [taskTitle, setTaskTitle] = useState("");
  const [checklistText, setChecklistText] = useState("");
  const [assignmentNote, setAssignmentNote] = useState("");
  const [submittingAssign, setSubmittingAssign] = useState(false);

  // Status Action state
  const [actionNextStatus, setActionNextStatus] = useState("");
  const [actionNote, setActionNote] = useState("");
  const [submittingAction, setSubmittingAction] = useState(false);

  // Confirmation Modals state (Web alerts replaced with modals)
  const [showAssignConfirm, setShowAssignConfirm] = useState(false);
  const [showStatusConfirm, setShowStatusConfirm] = useState(false);

  // Photo Lightbox modal
  const [previewPhoto, setPreviewPhoto] = useState(null);

  // Fetch full detail
  const fetchDetail = async () => {
    try {
      setLoading(true);
      const res = await grievancesApi.get(grievanceId);
      if (res?.success && res?.data) {
        const data = res.data;
        setGrievance(data);
        setUrgency(data.urgency || "medium");
        setSelectedOwnerId(data.ownerId || "");
        setSelectedTeamId(data.teamId || "");
        setAssigneeType(data.teamId ? "team" : "individual");
        if (data.slaDeadline) {
          // Format ISO string to datetime-local input: YYYY-MM-DDTHH:mm
          const d = new Date(data.slaDeadline);
          const iso = new Date(d.getTime() - d.getTimezoneOffset() * 60000).toISOString().slice(0, 16);
          setSlaDeadline(iso);
        }
      }
    } catch (err) {
      console.error("Failed to load grievance details:", err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (grievanceId) fetchDetail();
  }, [grievanceId]);

  // SLA Presets helper
  const applySlaPreset = (hours) => {
    const d = new Date(Date.now() + hours * 60 * 60 * 1000);
    const iso = new Date(d.getTime() - d.getTimezoneOffset() * 60000).toISOString().slice(0, 16);
    setSlaDeadline(iso);
  };

  // Trigger assignment validation & open confirmation modal (No native browser alerts)
  const handleAssignPrompt = (e) => {
    e.preventDefault();
    if (assigneeType === "individual" && !selectedOwnerId) {
      toast.warning("Please select a staff member to assign");
      return;
    }
    if (assigneeType === "team" && !selectedTeamId) {
      toast.warning("Please select a functional team to assign");
      return;
    }
    setShowAssignConfirm(true);
  };

  // Submit Triage & Assignment upon modal confirmation
  const handleConfirmAssign = async () => {
    try {
      setSubmittingAssign(true);
      const items = checklistText
        .split("\n")
        .map((s) => s.trim())
        .filter(Boolean);

      const payload = {
        assigneeType,
        ownerId: assigneeType === "individual" ? selectedOwnerId : null,
        teamId: assigneeType === "team" ? selectedTeamId : null,
        urgency,
        slaDeadline: slaDeadline ? new Date(slaDeadline).toISOString() : null,
        createActionTask,
        taskTitle: taskTitle.trim() || undefined,
        checklistItems: items.length > 0 ? items : undefined,
        note: assignmentNote.trim() || undefined,
      };

      const res = await grievancesApi.assign(grievance.id, payload);
      if (res?.success) {
        setShowAssignConfirm(false);
        await fetchDetail();
        if (onUpdated) onUpdated();
        toast.success("Assignment saved and notifications dispatched!");
      } else {
        toast.error(res?.message || "Failed to assign grievance");
      }
    } catch (err) {
      toast.error(err.message || "Failed to assign grievance");
    } finally {
      setSubmittingAssign(false);
    }
  };

  // Trigger Status Advance validation & open confirmation modal
  const handleStatusAdvancePrompt = () => {
    if (!actionNote.trim()) {
      toast.warning("A mandatory note explaining the status change is required.");
      return;
    }
    setShowStatusConfirm(true);
  };

  // Submit Status Advance upon modal confirmation
  const handleConfirmStatusAdvance = async () => {
    try {
      setSubmittingAction(true);
      const payload = {
        nextStatus: actionNextStatus,
        note: actionNote.trim(),
      };
      const res = await grievancesApi.updateStatus(grievance.id, payload);
      if (res?.success) {
        setShowStatusConfirm(false);
        const updatedStatus = actionNextStatus;
        setActionNextStatus("");
        setActionNote("");
        await fetchDetail();
        if (onUpdated) onUpdated();
        toast.success(`Status updated to ${updatedStatus}!`);
      } else {
        toast.error(res?.message || "Failed to update status");
      }
    } catch (err) {
      toast.error(err.message || "Failed to update status");
    } finally {
      setSubmittingAction(false);
    }
  };

  const assignedTargetLabel = assigneeType === "individual"
    ? (() => {
        const u = safeUsers.find((x) => String(x.id) === String(selectedOwnerId));
        return u ? `${u.firstName || ""} ${u.lastName || ""} (${u.role || "Staff"})` : "Selected Staff";
      })()
    : (() => {
        const tm = safeTeams.find((x) => String(x.id) === String(selectedTeamId));
        return tm ? `${tm.name} (${tm.members?.length || 0} members)` : "Selected Team";
      })();

  if (!grievanceId) return null;

  return (
    <div
      style={{
        position: "fixed",
        inset: 0,
        backgroundColor: "rgba(2, 26, 50, 0.75)",
        backdropFilter: "blur(4px)",
        zIndex: 100,
        display: "flex",
        alignItems: "center",
        justifyContent: "center",
        padding: "16px",
      }}
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div
        style={{
          width: "100%",
          maxWidth: "1100px",
          maxHeight: "92vh",
          backgroundColor: "#FFFFFF",
          borderRadius: "16px",
          boxShadow: "0 24px 64px rgba(2, 26, 50, 0.25)",
          display: "flex",
          flexDirection: "column",
          overflow: "hidden",
          border: "1px solid #E4E7EC",
        }}
      >
        {/* Modal Top Header */}
        <div
          style={{
            padding: "16px 24px",
            borderBottom: "1px solid #E4E7EC",
            display: "flex",
            alignItems: "center",
            justifyContent: "space-between",
            backgroundColor: "#F8FAFC",
            flexShrink: 0,
          }}
        >
          <div style={{ display: "flex", alignItems: "center", gap: "12px", flexWrap: "wrap" }}>
            <span
              style={{
                fontFamily: "monospace",
                fontWeight: "700",
                fontSize: "16px",
                color: "#021A32",
                backgroundColor: "#EAECF0",
                padding: "4px 10px",
                borderRadius: "6px",
              }}
            >
              {grievance?.ticketId || "Loading…"}
            </span>

            {grievance?.isAssisted && (
              <span
                style={{
                  fontSize: "11px",
                  fontWeight: "700",
                  backgroundColor: "#EFF4FF",
                  color: "#175CD3",
                  padding: "3px 8px",
                  borderRadius: "20px",
                  display: "flex",
                  alignItems: "center",
                  gap: "4px",
                }}
              >
                <Sparkles style={{ width: "12px", height: "12px" }} />
                {t("grievances.assistedIntakeBadge") || "Assisted by Volunteer"}
              </span>
            )}

            {grievance?.urgency && (
              <span
                style={{
                  fontSize: "11px",
                  fontWeight: "700",
                  textTransform: "uppercase",
                  padding: "3px 8px",
                  borderRadius: "20px",
                  backgroundColor:
                    grievance.urgency === "critical"
                      ? "#FEE4E2"
                      : grievance.urgency === "high"
                      ? "#FEF0C7"
                      : "#E0F2FE",
                  color:
                    grievance.urgency === "critical"
                      ? "#B42318"
                      : grievance.urgency === "high"
                      ? "#B54708"
                      : "#026AA2",
                }}
              >
                {t(`grievances.urgencies.${grievance.urgency}`) || grievance.urgency}
              </span>
            )}

            {grievance?.status && (
              <span
                style={{
                  fontSize: "12px",
                  fontWeight: "600",
                  padding: "3px 10px",
                  borderRadius: "20px",
                  backgroundColor:
                    grievance.status === "resolved" || grievance.status === "closed"
                      ? "#D1FADF"
                      : grievance.status === "new"
                      ? "#FEE4E2"
                      : "#EFF4FF",
                  color:
                    grievance.status === "resolved" || grievance.status === "closed"
                      ? "#027A48"
                      : grievance.status === "new"
                      ? "#B42318"
                      : "#175CD3",
                }}
              >
                {t(`grievances.statuses.${grievance.status}`) || grievance.status}
              </span>
            )}
          </div>

          <button
            onClick={onClose}
            style={{
              background: "none",
              border: "none",
              cursor: "pointer",
              padding: "6px",
              borderRadius: "8px",
              color: "#667085",
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
            }}
          >
            <X style={{ width: "20px", height: "20px" }} />
          </button>
        </div>

        {/* Modal Navigation Tabs */}
        <div
          style={{
            display: "flex",
            gap: "2px",
            borderBottom: "1px solid #E4E7EC",
            padding: "0 24px",
            backgroundColor: "#FFFFFF",
            flexShrink: 0,
          }}
        >
          {[
            { id: "triage", label: t("grievances.tabReportTriage") || "Report & Triage" },
            { id: "actions", label: t("grievances.tabAdvanceStatus") || "Advance Status & Evidence" },
            { id: "timeline", label: `${t("grievances.tabAuditTimeline") || "Audit Timeline"} (${grievance?.events?.length || 0})` },
          ].map((tab) => {
            const active = activeTab === tab.id;
            return (
              <button
                key={tab.id}
                onClick={() => setActiveTab(tab.id)}
                style={{
                  border: "none",
                  borderBottom: active ? "3px solid #021A32" : "3px solid transparent",
                  backgroundColor: "transparent",
                  padding: "12px 16px",
                  fontSize: "13px",
                  fontWeight: active ? "700" : "500",
                  color: active ? "#021A32" : "#667085",
                  cursor: "pointer",
                  transition: "all 0.15s",
                }}
              >
                {tab.label}
              </button>
            );
          })}
        </div>

        {/* Modal Body */}
        <div style={{ flex: 1, overflowY: "auto", padding: "24px" }} className="hide-scrollbar">
          {loading ? (
            <div style={{ padding: "60px", textAlign: "center", color: "#667085" }}>
              <RefreshCw style={{ width: "28px", height: "28px", animation: "spin 1s linear infinite", margin: "0 auto 12px" }} />
              <p>Loading grievance details…</p>
            </div>
          ) : !grievance ? (
            <p>Grievance not found</p>
          ) : (
            <>
              {/* TAB 1: REPORT & TRIAGE */}
              {activeTab === "triage" && (
                <div style={{ display: "grid", gridTemplateColumns: "1.1fr 1fr", gap: "24px" }}>
                  {/* LEFT: Citizen Report */}
                  <div style={{ display: "flex", flexDirection: "column", gap: "16px" }}>
                    {/* Narrative Card */}
                    <div
                      style={{
                        backgroundColor: "#F8FAFC",
                        border: "1px solid #E2E8F0",
                        borderRadius: "12px",
                        padding: "16px",
                      }}
                    >
                      <div style={{ fontSize: "12px", fontWeight: "700", color: "#64748B", textTransform: "uppercase", marginBottom: "8px" }}>
                        {t("grievances.narrative") || "Problem Description"}
                      </div>
                      <p style={{ margin: 0, fontSize: "14px", lineHeight: "1.6", color: "#1E293B", whiteSpace: "pre-wrap" }}>
                        {grievance.narrative}
                      </p>
                    </div>

                    {/* Photos Lightbox */}
                    {grievance.photoUrls && grievance.photoUrls.length > 0 && (
                      <div
                        style={{
                          backgroundColor: "#FFFFFF",
                          border: "1px solid #E2E8F0",
                          borderRadius: "12px",
                          padding: "16px",
                        }}
                      >
                        <div style={{ fontSize: "12px", fontWeight: "700", color: "#64748B", textTransform: "uppercase", marginBottom: "10px" }}>
                          {t("grievances.attachedPhotos") || "Attached Photos"} ({grievance.photoUrls.length})
                        </div>
                        <div style={{ display: "flex", gap: "10px", flexWrap: "wrap" }}>
                          {grievance.photoUrls.map((url, i) => (
                            <img
                              key={i}
                              src={url}
                              alt={`Evidence ${i + 1}`}
                              onClick={() => setPreviewPhoto(url)}
                              style={{
                                width: "90px",
                                height: "90px",
                                objectFit: "cover",
                                borderRadius: "8px",
                                border: "1px solid #CBD5E1",
                                cursor: "pointer",
                                transition: "transform 0.15s",
                              }}
                              onMouseEnter={(e) => (e.currentTarget.style.transform = "scale(1.05)")}
                              onMouseLeave={(e) => (e.currentTarget.style.transform = "scale(1)")}
                            />
                          ))}
                        </div>
                      </div>
                    )}

                    {/* Location & Booth */}
                    <div
                      style={{
                        backgroundColor: "#FFFFFF",
                        border: "1px solid #E2E8F0",
                        borderRadius: "12px",
                        padding: "16px",
                        display: "flex",
                        flexDirection: "column",
                        gap: "10px",
                      }}
                    >
                      <div style={{ display: "flex", alignItems: "flex-start", gap: "10px" }}>
                        <MapPin style={{ width: "18px", height: "18px", color: "#64748B", marginTop: "2px", flexShrink: 0 }} />
                        <div>
                          <div style={{ fontSize: "11px", fontWeight: "700", color: "#64748B", textTransform: "uppercase" }}>
                            {t("grievances.approximateLocation") || "Location"}
                          </div>
                          <div style={{ fontSize: "14px", fontWeight: "600", color: "#1E293B" }}>
                            {grievance.approximateLocation}
                          </div>
                          {grievance.booth && (
                            <div style={{ fontSize: "12px", color: "#475467", marginTop: "4px" }}>
                              Booth #{grievance.booth.boothNumber} - {grievance.booth.name}
                            </div>
                          )}
                        </div>
                      </div>
                    </div>

                    {/* Citizen Details / Anonymity Card */}
                    <div
                      style={{
                        backgroundColor: grievance.isAnonymous ? "#FFF8F0" : "#F8FAFC",
                        border: `1px solid ${grievance.isAnonymous ? "#FEE4E2" : "#E2E8F0"}`,
                        borderRadius: "12px",
                        padding: "16px",
                      }}
                    >
                      <div style={{ fontSize: "12px", fontWeight: "700", color: "#64748B", textTransform: "uppercase", marginBottom: "8px" }}>
                        {t("grievances.citizenInfo") || "Citizen Details"}
                      </div>
                      {grievance.isAnonymous ? (
                        <div style={{ display: "flex", alignItems: "center", gap: "8px", color: "#B54708" }}>
                          <ShieldAlert style={{ width: "18px", height: "18px" }} />
                          <span style={{ fontSize: "13px", fontWeight: "600" }}>Citizen requested anonymity</span>
                        </div>
                      ) : (
                        <div style={{ display: "flex", flexDirection: "column", gap: "6px" }}>
                          <div style={{ display: "flex", alignItems: "center", gap: "8px", fontSize: "13px", color: "#1E293B" }}>
                            <User style={{ width: "16px", height: "16px", color: "#64748B" }} />
                            <span>{grievance.citizenName || "Not provided"}</span>
                          </div>
                          <div style={{ display: "flex", alignItems: "center", gap: "8px", fontSize: "13px", color: "#1E293B" }}>
                            <Phone style={{ width: "16px", height: "16px", color: "#64748B" }} />
                            <span>{grievance.contactPhone || "Not provided"}</span>
                            {grievance.contactPhone && (
                              <a
                                href={`https://wa.me/91${grievance.contactPhone.replace(/\D/g, "")}`}
                                target="_blank"
                                rel="noreferrer"
                                style={{
                                  fontSize: "11px",
                                  color: "#16A34A",
                                  textDecoration: "none",
                                  fontWeight: "700",
                                  marginLeft: "8px",
                                  border: "1px solid #BBF7D0",
                                  padding: "2px 6px",
                                  borderRadius: "4px",
                                }}
                              >
                                WhatsApp
                              </a>
                            )}
                          </div>
                        </div>
                      )}

                      {grievance.submittedBy && (
                        <div style={{ marginTop: "10px", paddingTop: "8px", borderTop: "1px solid #E2E8F0", fontSize: "12px", color: "#64748B" }}>
                          Assisted by: <strong>{grievance.submittedBy.firstName} {grievance.submittedBy.lastName}</strong>
                        </div>
                      )}
                    </div>
                  </div>

                  {/* RIGHT: Triage & Assignment Panel */}
                  <form
                    onSubmit={handleAssignPrompt}
                    style={{
                      backgroundColor: "#FFFFFF",
                      border: "1px solid #CBD5E1",
                      borderRadius: "12px",
                      padding: "20px",
                      display: "flex",
                      flexDirection: "column",
                      gap: "16px",
                    }}
                  >
                    <div style={{ borderBottom: "1px solid #E2E8F0", paddingBottom: "10px" }}>
                      <div style={{ fontSize: "15px", fontWeight: "700", color: "#021A32" }}>
                        {t("grievances.triageSection") || "Triage & Assign"}
                      </div>
                      <div style={{ fontSize: "12px", color: "#64748B" }}>
                        Assign resolution responsibility to a team or individual.
                      </div>
                    </div>

                    {/* Radio: Individual User vs Functional Team */}
                    <div>
                      <label style={{ fontSize: "12px", fontWeight: "700", color: "#334155", display: "block", marginBottom: "8px" }}>
                        {t("grievances.assigneeType") || "Assignment Target"} *
                      </label>
                      <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "10px" }}>
                        <button
                          type="button"
                          onClick={() => setAssigneeType("individual")}
                          style={{
                            border: `2px solid ${assigneeType === "individual" ? "#021A32" : "#E2E8F0"}`,
                            backgroundColor: assigneeType === "individual" ? "#F8FAFC" : "#FFFFFF",
                            padding: "10px",
                            borderRadius: "8px",
                            cursor: "pointer",
                            display: "flex",
                            alignItems: "center",
                            gap: "8px",
                            fontSize: "13px",
                            fontWeight: assigneeType === "individual" ? "700" : "500",
                            color: assigneeType === "individual" ? "#021A32" : "#64748B",
                          }}
                        >
                          <User style={{ width: "16px", height: "16px" }} />
                          <span>{t("grievances.assignIndividual") || "Individual User"}</span>
                        </button>

                        <button
                          type="button"
                          onClick={() => setAssigneeType("team")}
                          style={{
                            border: `2px solid ${assigneeType === "team" ? "#021A32" : "#E2E8F0"}`,
                            backgroundColor: assigneeType === "team" ? "#F8FAFC" : "#FFFFFF",
                            padding: "10px",
                            borderRadius: "8px",
                            cursor: "pointer",
                            display: "flex",
                            alignItems: "center",
                            gap: "8px",
                            fontSize: "13px",
                            fontWeight: assigneeType === "team" ? "700" : "500",
                            color: assigneeType === "team" ? "#021A32" : "#64748B",
                          }}
                        >
                          <Users style={{ width: "16px", height: "16px" }} />
                          <span>{t("grievances.assignTeam") || "Functional Team"}</span>
                        </button>
                      </div>
                    </div>

                    {/* Dropdown: User vs Team */}
                    {assigneeType === "individual" ? (
                      <div>
                        <label style={{ fontSize: "12px", fontWeight: "600", color: "#334155", display: "block", marginBottom: "6px" }}>
                          Select Staff / Volunteer *
                        </label>
                        <SearchableSelect
                          options={safeUsers.map((u) => ({
                            value: u.id,
                            label: `${u.firstName || ""} ${u.lastName || ""} (${u.role || ""}) - ${u.userCode || u.email || ""}`.trim(),
                          }))}
                          value={selectedOwnerId}
                          onChange={(val) => setSelectedOwnerId(val)}
                          placeholder={t("grievances.selectUserPlaceholder") || "Choose staff member..."}
                          searchPlaceholder="Search staff by name, code, role..."
                          height={40}
                          style={{ width: "100%" }}
                        />
                      </div>
                    ) : (
                      <div>
                        <label style={{ fontSize: "12px", fontWeight: "600", color: "#334155", display: "block", marginBottom: "6px" }}>
                          {t("grievances.selectTeamPlaceholder") || "Select Functional Team"} *
                        </label>
                        <SearchableSelect
                          options={safeTeams.map((tm) => ({
                            value: tm.id,
                            label: `${tm.name} (${tm.members?.length || 0} members)`,
                          }))}
                          value={selectedTeamId}
                          onChange={(val) => setSelectedTeamId(val)}
                          placeholder={t("grievances.selectTeamPlaceholder") || "Choose team..."}
                          searchPlaceholder="Search teams by name..."
                          height={40}
                          style={{ width: "100%" }}
                        />
                      </div>
                    )}

                    {/* Urgency & SLA Deadline */}
                    <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "12px" }}>
                      <div>
                        <label style={{ fontSize: "12px", fontWeight: "600", color: "#334155", display: "block", marginBottom: "6px" }}>
                          Urgency Level
                        </label>
                        <SearchableSelect
                          options={[
                            { value: "low", label: "Low (7 days)" },
                            { value: "medium", label: "Medium (48 hours)" },
                            { value: "high", label: "High (24 hours)" },
                            { value: "critical", label: "Critical (12 hours)" },
                          ]}
                          value={urgency}
                          onChange={(val) => setUrgency(val)}
                          placeholder="Select urgency..."
                          searchPlaceholder="Search urgency..."
                          height={38}
                          style={{ width: "100%" }}
                        />
                      </div>

                      <div>
                        <label style={{ fontSize: "12px", fontWeight: "600", color: "#334155", display: "block", marginBottom: "6px" }}>
                          SLA Target Deadline
                        </label>
                        <input
                          type="datetime-local"
                          value={slaDeadline}
                          onChange={(e) => setSlaDeadline(e.target.value)}
                          style={{
                            width: "100%",
                            padding: "8px 10px",
                            borderRadius: "8px",
                            border: "1px solid #CBD5E1",
                            fontSize: "12px",
                          }}
                        />
                        <div style={{ display: "flex", gap: "4px", marginTop: "4px" }}>
                          {[
                            { label: "+12h", h: 12 },
                            { label: "+24h", h: 24 },
                            { label: "+48h", h: 48 },
                            { label: "+7d", h: 168 },
                          ].map((p) => (
                            <button
                              key={p.label}
                              type="button"
                              onClick={() => applySlaPreset(p.h)}
                              style={{
                                border: "1px solid #E2E8F0",
                                background: "#F1F5F9",
                                fontSize: "10px",
                                padding: "2px 6px",
                                borderRadius: "4px",
                                cursor: "pointer",
                              }}
                            >
                              {p.label}
                            </button>
                          ))}
                        </div>
                      </div>
                    </div>

                    {/* Auto-create Action Task Toggle */}
                    <div style={{ backgroundColor: "#F8FAFC", border: "1px solid #E2E8F0", borderRadius: "8px", padding: "12px" }}>
                      <label style={{ display: "flex", alignItems: "center", gap: "8px", cursor: "pointer", fontSize: "13px", fontWeight: "600", color: "#1E293B" }}>
                        <input
                          type="checkbox"
                          checked={createActionTask}
                          onChange={(e) => setCreateActionTask(e.target.checked)}
                          style={{ width: "16px", height: "16px", accentColor: "#021A32" }}
                        />
                        <span>{t("grievances.createTaskToggle") || "Generate linked Task in Task Management"}</span>
                      </label>

                      {createActionTask && (
                        <div style={{ marginTop: "10px", display: "flex", flexDirection: "column", gap: "8px" }}>
                          <input
                            type="text"
                            placeholder={`Resolve Grievance: ${grievance.ticketId} - ${grievance.category}`}
                            value={taskTitle}
                            onChange={(e) => setTaskTitle(e.target.value)}
                            style={{
                              width: "100%",
                              padding: "8px 10px",
                              borderRadius: "6px",
                              border: "1px solid #CBD5E1",
                              fontSize: "12px",
                            }}
                          />
                          <textarea
                            rows={3}
                            placeholder="Checklist items (one per line):&#10;1. Inspect ground area&#10;2. Execute repair&#10;3. Capture completion photo"
                            value={checklistText}
                            onChange={(e) => setChecklistText(e.target.value)}
                            style={{
                              width: "100%",
                              padding: "8px 10px",
                              borderRadius: "6px",
                              border: "1px solid #CBD5E1",
                              fontSize: "12px",
                              fontFamily: "inherit",
                              resize: "vertical",
                            }}
                          />
                        </div>
                      )}
                    </div>

                    {/* Action Note */}
                    <div>
                      <input
                        type="text"
                        placeholder="Optional assignment note..."
                        value={assignmentNote}
                        onChange={(e) => setAssignmentNote(e.target.value)}
                        style={{
                          width: "100%",
                          padding: "8px 10px",
                          borderRadius: "6px",
                          border: "1px solid #CBD5E1",
                          fontSize: "12px",
                        }}
                      />
                    </div>

                    {/* Submit Button */}
                    <button
                      type="submit"
                      disabled={submittingAssign}
                      style={{
                        backgroundColor: "#021A32",
                        color: "#FFFFFF",
                        border: "none",
                        borderRadius: "8px",
                        padding: "12px",
                        fontSize: "14px",
                        fontWeight: "700",
                        cursor: submittingAssign ? "not-allowed" : "pointer",
                        display: "flex",
                        alignItems: "center",
                        justifyContent: "center",
                        gap: "8px",
                        boxShadow: "0 2px 8px rgba(2, 26, 50, 0.2)",
                      }}
                    >
                      {submittingAssign ? "Assigning…" : (t("grievances.saveAssignmentBtn") || "Assign & Dispatch Notification")}
                    </button>
                  </form>
                </div>
              )}

              {/* TAB 2: ADVANCE STATUS & EVIDENCE */}
              {activeTab === "actions" && (
                <div style={{ maxWidth: "700px", margin: "0 auto", display: "flex", flexDirection: "column", gap: "20px" }}>
                  <div style={{ backgroundColor: "#F8FAFC", border: "1px solid #E2E8F0", borderRadius: "12px", padding: "16px" }}>
                    <div style={{ fontSize: "14px", fontWeight: "700", color: "#021A32", marginBottom: "4px" }}>
                      Current Status: <span style={{ textTransform: "capitalize", color: "#175CD3" }}>{grievance.status}</span>
                    </div>
                    <div style={{ fontSize: "12px", color: "#64748B" }}>
                      Select a valid next status to advance the grievance lifecycle. Each transition requires a note.
                    </div>
                  </div>

                  {/* Contextual Action Buttons */}
                  <div>
                    <label style={{ fontSize: "12px", fontWeight: "700", color: "#334155", display: "block", marginBottom: "8px" }}>
                      Permissible Next Actions
                    </label>
                    <div style={{ display: "flex", gap: "10px", flexWrap: "wrap" }}>
                      {grievance.availableTransitions?.map((st) => (
                        <button
                          key={st}
                          type="button"
                          onClick={() => setActionNextStatus(st)}
                          style={{
                            border: `2px solid ${actionNextStatus === st ? "#021A32" : "#CBD5E1"}`,
                            backgroundColor: actionNextStatus === st ? "#021A32" : "#FFFFFF",
                            color: actionNextStatus === st ? "#FFFFFF" : "#1E293B",
                            padding: "10px 16px",
                            borderRadius: "8px",
                            fontSize: "13px",
                            fontWeight: "600",
                            cursor: "pointer",
                            display: "flex",
                            alignItems: "center",
                            gap: "8px",
                          }}
                        >
                          <ArrowRight style={{ width: "14px", height: "14px" }} />
                          <span style={{ textTransform: "capitalize" }}>{t(`grievances.statuses.${st}`) || st}</span>
                        </button>
                      ))}

                      {grievance.availableTransitions?.length === 0 && (
                        <div style={{ fontSize: "13px", color: "#64748B" }}>
                          No further status transitions available for this status.
                        </div>
                      )}
                    </div>
                  </div>

                  {/* Mandatory Note Form */}
                  {actionNextStatus && (
                    <div style={{ backgroundColor: "#FFFFFF", border: "1px solid #CBD5E1", borderRadius: "12px", padding: "20px", display: "flex", flexDirection: "column", gap: "14px" }}>
                      <div style={{ fontSize: "14px", fontWeight: "700", color: "#021A32" }}>
                        Confirm Transition to <span style={{ textTransform: "capitalize", color: "#175CD3" }}>{actionNextStatus}</span>
                      </div>

                      <div>
                        <label style={{ fontSize: "12px", fontWeight: "600", color: "#334155", display: "block", marginBottom: "6px" }}>
                          {t("grievances.actionNotePrompt") || "Action Note (Mandatory)"} *
                        </label>
                        <textarea
                          rows={4}
                          placeholder={t("grievances.actionNotePlaceholder") || "Provide details on what action was taken, work completed, or next steps…"}
                          value={actionNote}
                          onChange={(e) => setActionNote(e.target.value)}
                          required
                          style={{
                            width: "100%",
                            padding: "10px",
                            borderRadius: "8px",
                            border: "1px solid #CBD5E1",
                            fontSize: "13px",
                            fontFamily: "inherit",
                          }}
                        />
                      </div>

                      <div style={{ display: "flex", gap: "10px", justifyContent: "flex-end" }}>
                        <button
                          type="button"
                          onClick={() => setActionNextStatus("")}
                          style={{
                            border: "1px solid #CBD5E1",
                            backgroundColor: "#FFFFFF",
                            padding: "10px 16px",
                            borderRadius: "8px",
                            fontSize: "13px",
                            fontWeight: "600",
                            cursor: "pointer",
                          }}
                        >
                          Cancel
                        </button>
                        <button
                          type="button"
                          disabled={submittingAction}
                          onClick={handleStatusAdvancePrompt}
                          style={{
                            border: "none",
                            backgroundColor: "#16A34A",
                            color: "#FFFFFF",
                            padding: "10px 20px",
                            borderRadius: "8px",
                            fontSize: "13px",
                            fontWeight: "700",
                            cursor: submittingAction ? "not-allowed" : "pointer",
                          }}
                        >
                          {submittingAction ? "Updating…" : `Confirm & Mark ${actionNextStatus}`}
                        </button>
                      </div>
                    </div>
                  )}
                </div>
              )}

              {/* TAB 3: AUDIT TIMELINE */}
              {activeTab === "timeline" && (
                <div style={{ maxWidth: "800px", margin: "0 auto", display: "flex", flexDirection: "column", gap: "16px" }}>
                  <div style={{ fontSize: "14px", fontWeight: "700", color: "#021A32", marginBottom: "8px" }}>
                    {t("grievances.timelineSection") || "Audit Timeline & Field Events"}
                  </div>

                  {grievance.events && grievance.events.length > 0 ? (
                    <div style={{ position: "relative", paddingLeft: "24px" }}>
                      {/* Vertical line */}
                      <div
                        style={{
                          position: "absolute",
                          left: "8px",
                          top: "8px",
                          bottom: "8px",
                          width: "2px",
                          backgroundColor: "#E2E8F0",
                        }}
                      />

                      {grievance.events.map((ev, idx) => (
                        <div key={ev.id || idx} style={{ position: "relative", marginBottom: "20px" }}>
                          {/* Dot */}
                          <div
                            style={{
                              position: "absolute",
                              left: "-20px",
                              top: "4px",
                              width: "10px",
                              height: "10px",
                              borderRadius: "50%",
                              backgroundColor: ev.eventType === "created" ? "#175CD3" : ev.eventType === "assigned" ? "#F59E0B" : "#16A34A",
                              border: "2px solid #FFFFFF",
                              boxShadow: "0 0 0 2px #E2E8F0",
                            }}
                          />

                          <div
                            style={{
                              backgroundColor: "#F8FAFC",
                              border: "1px solid #E2E8F0",
                              borderRadius: "10px",
                              padding: "12px 16px",
                            }}
                          >
                            <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", marginBottom: "4px" }}>
                              <span style={{ fontSize: "13px", fontWeight: "700", color: "#021A32", textTransform: "capitalize" }}>
                                {ev.eventType.replace(/_/g, " ")}
                              </span>
                              <span style={{ fontSize: "11px", color: "#64748B" }}>
                                {new Date(ev.createdAt).toLocaleString()}
                              </span>
                            </div>

                            <div style={{ fontSize: "12px", color: "#475467", marginBottom: "6px" }}>
                              By: <strong>{ev.actor ? `${ev.actor.firstName} ${ev.actor.lastName} (${ev.actor.role})` : ev.actorName || "Citizen"}</strong>
                            </div>

                            {ev.note && (
                              <p style={{ margin: 0, fontSize: "13px", color: "#1E293B", lineHeight: "1.5" }}>
                                {ev.note}
                              </p>
                            )}

                            {ev.attachmentUrls && ev.attachmentUrls.length > 0 && (
                              <div style={{ display: "flex", gap: "8px", marginTop: "10px" }}>
                                {ev.attachmentUrls.map((att, attIdx) => (
                                  <img
                                    key={attIdx}
                                    src={att}
                                    alt="Evidence"
                                    onClick={() => setPreviewPhoto(att)}
                                    style={{
                                      width: "60px",
                                      height: "60px",
                                      objectFit: "cover",
                                      borderRadius: "6px",
                                      cursor: "pointer",
                                      border: "1px solid #CBD5E1",
                                    }}
                                  />
                                ))}
                              </div>
                            )}
                          </div>
                        </div>
                      ))}
                    </div>
                  ) : (
                    <p style={{ color: "#64748B", fontSize: "13px" }}>No events logged yet.</p>
                  )}
                </div>
              )}
            </>
          )}
        </div>

        {/* Modal Footer */}
        <div
          style={{
            padding: "14px 24px",
            borderTop: "1px solid #E4E7EC",
            display: "flex",
            alignItems: "center",
            justifyContent: "space-between",
            backgroundColor: "#F8FAFC",
            flexShrink: 0,
          }}
        >
          <div style={{ fontSize: "12px", color: "#64748B" }}>
            Reported: {grievance?.createdAt ? new Date(grievance.createdAt).toLocaleString() : "—"}
          </div>
          <button
            onClick={onClose}
            style={{
              backgroundColor: "#FFFFFF",
              border: "1px solid #CBD5E1",
              borderRadius: "8px",
              padding: "8px 18px",
              fontSize: "13px",
              fontWeight: "600",
              color: "#334155",
              cursor: "pointer",
            }}
          >
            Close
          </button>
        </div>
      </div>

      {/* Lightbox Modal */}
      {previewPhoto && (
        <div
          style={{
            position: "fixed",
            inset: 0,
            backgroundColor: "rgba(0,0,0,0.85)",
            zIndex: 120,
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            padding: "20px",
          }}
          onClick={() => setPreviewPhoto(null)}
        >
          <img
            src={previewPhoto}
            alt="Preview"
            style={{ maxWidth: "90vw", maxHeight: "90vh", borderRadius: "8px", objectFit: "contain" }}
          />
        </div>
      )}

      {/* Grievance Assignment Confirmation Modal */}
      <ConfirmModal
        isOpen={showAssignConfirm}
        title={t("grievances.confirmAssignTitle") || "Confirm Grievance Assignment"}
        message={
          t("grievances.confirmAssignMsg") ||
          `Are you sure you want to assign ticket ${grievance?.ticketId || ""} to ${
            assigneeType === "individual" ? "the selected staff member" : "the selected functional team"
          }? Notifications will be dispatched immediately.`
        }
        confirmText={t("grievances.confirmAssignBtn") || "Confirm & Assign"}
        cancelText={t("common.cancel") || "Cancel"}
        confirmVariant="primary"
        loading={submittingAssign}
        icon={<UserCheck style={{ width: "22px", height: "22px", color: "#125649" }} />}
        onClose={() => !submittingAssign && setShowAssignConfirm(false)}
        onConfirm={handleConfirmAssign}
      >
        <div style={{ display: "flex", flexDirection: "column", gap: "10px", marginTop: "4px" }}>
          <div
            style={{
              backgroundColor: "#F8FAFC",
              borderRadius: "10px",
              border: "1px solid #E2E8F0",
              padding: "14px",
              display: "flex",
              flexDirection: "column",
              gap: "10px",
              fontSize: "13px",
            }}
          >
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
              <span style={{ color: "#64748B", fontWeight: "500" }}>Ticket ID:</span>
              <span style={{ fontFamily: "monospace", fontWeight: "700", color: "#021A32", backgroundColor: "#EAECF0", padding: "2px 8px", borderRadius: "4px" }}>
                {grievance?.ticketId}
              </span>
            </div>

            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
              <span style={{ color: "#64748B", fontWeight: "500" }}>Category:</span>
              <span style={{ fontWeight: "600", color: "#1E293B" }}>
                {grievance?.category}
              </span>
            </div>

            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start", gap: "10px" }}>
              <span style={{ color: "#64748B", fontWeight: "500", flexShrink: 0 }}>Assignee:</span>
              <span style={{ fontWeight: "700", color: "#021A32", textAlign: "right" }}>
                {assignedTargetLabel}
              </span>
            </div>

            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
              <span style={{ color: "#64748B", fontWeight: "500" }}>Urgency:</span>
              <span
                style={{
                  fontWeight: "700",
                  textTransform: "capitalize",
                  color: urgency === "critical" ? "#D92D20" : urgency === "high" ? "#B7791F" : "#15803D",
                }}
              >
                {urgency}
              </span>
            </div>

            {slaDeadline && (
              <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
                <span style={{ color: "#64748B", fontWeight: "500" }}>SLA Deadline:</span>
                <span style={{ fontWeight: "600", color: "#1E293B" }}>
                  {new Date(slaDeadline).toLocaleString()}
                </span>
              </div>
            )}

            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
              <span style={{ color: "#64748B", fontWeight: "500" }}>Linked Task:</span>
              <span style={{ fontWeight: "600", color: createActionTask ? "#15803D" : "#64748B" }}>
                {createActionTask ? (taskTitle.trim() || `Resolve: ${grievance?.ticketId}`) : "No task"}
              </span>
            </div>

            {assignmentNote.trim() && (
              <div style={{ borderTop: "1px dashed #CBD5E1", paddingTop: "8px", marginTop: "2px" }}>
                <span style={{ color: "#64748B", fontWeight: "500", display: "block", marginBottom: "2px" }}>Note:</span>
                <span style={{ color: "#334155", fontStyle: "italic", fontSize: "12px", wordBreak: "break-word" }}>
                  "{assignmentNote.trim()}"
                </span>
              </div>
            )}
          </div>
        </div>
      </ConfirmModal>

      {/* Status Advance Confirmation Modal */}
      <ConfirmModal
        isOpen={showStatusConfirm}
        title={t("grievances.confirmStatusTitle") || "Confirm Status Transition"}
        message={`Are you sure you want to transition ticket ${grievance?.ticketId || ""} to "${actionNextStatus}"? This transition will be permanently recorded in the audit log.`}
        confirmText={`Confirm & Mark ${actionNextStatus}`}
        cancelText={t("common.cancel") || "Cancel"}
        confirmVariant="success"
        loading={submittingAction}
        icon={<CheckCircle2 style={{ width: "22px", height: "22px", color: "#15803D" }} />}
        onClose={() => !submittingAction && setShowStatusConfirm(false)}
        onConfirm={handleConfirmStatusAdvance}
      >
        <div style={{ display: "flex", flexDirection: "column", gap: "10px", marginTop: "4px" }}>
          <div
            style={{
              backgroundColor: "#F8FAFC",
              borderRadius: "10px",
              border: "1px solid #E2E8F0",
              padding: "14px",
              display: "flex",
              flexDirection: "column",
              gap: "8px",
              fontSize: "13px",
            }}
          >
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
              <span style={{ color: "#64748B", fontWeight: "500" }}>Current Status:</span>
              <span style={{ textTransform: "capitalize", fontWeight: "600", color: "#1E293B" }}>
                {grievance?.status}
              </span>
            </div>
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
              <span style={{ color: "#64748B", fontWeight: "500" }}>New Status:</span>
              <span style={{ textTransform: "capitalize", fontWeight: "700", color: "#15803D" }}>
                {actionNextStatus}
              </span>
            </div>
            {actionNote.trim() && (
              <div style={{ borderTop: "1px dashed #CBD5E1", paddingTop: "8px", marginTop: "2px" }}>
                <span style={{ color: "#64748B", fontWeight: "500", display: "block", marginBottom: "2px" }}>Mandatory Note:</span>
                <span style={{ color: "#334155", fontStyle: "italic", fontSize: "12px", wordBreak: "break-word" }}>
                  "{actionNote.trim()}"
                </span>
              </div>
            )}
          </div>
        </div>
      </ConfirmModal>
    </div>
  );
}
