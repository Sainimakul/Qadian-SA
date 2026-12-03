"use client";

import React, { useState, useEffect, useCallback, Suspense } from "react";
import { useSearchParams } from "next/navigation";
import { useLanguage } from "@/context/LanguageContext";
import { grievancesApi, usersApi, teamsApi, boothsApi } from "@/lib/api";
import SearchableSelect from "@/components/ui/SearchableSelect";
import GrievanceDetailModal from "./components/GrievanceDetailModal";
import GrievanceAnalyticsView from "./components/GrievanceAnalyticsView";
import { toast } from "react-toastify";
import {
  LifeBuoy, Search, Filter, RefreshCw, AlertTriangle, Clock,
  MapPin, CheckCircle2, ChevronLeft, ChevronRight, Copy, Check,
  Plus, Users, User, ArrowUpRight, ShieldAlert, Sparkles, X
} from "lucide-react";

// Wrap inner content to safely use useSearchParams()
export default function GrievancesPage() {
  return (
    <Suspense fallback={<div style={{ padding: "40px", textAlign: "center" }}>Loading Grievances Desk…</div>}>
      <GrievancesContent />
    </Suspense>
  );
}

function GrievancesContent() {
  const { t } = useLanguage();
  const searchParams = useSearchParams();

  // Active top-level tab
  const [activeView, setActiveView] = useState("desk"); // 'desk' | 'analytics'

  // Data state
  const [grievances, setGrievances] = useState([]);
  const [totalCount, setTotalCount] = useState(0);
  const [loading, setLoading] = useState(true);
  const [stats, setStats] = useState(null);

  // Filter state
  const [search, setSearch] = useState("");
  const [selectedStatus, setSelectedStatus] = useState("");
  const [selectedCategory, setSelectedCategory] = useState("");
  const [selectedUrgency, setSelectedUrgency] = useState("");
  const [selectedBoothId, setSelectedBoothId] = useState("");
  const [onlySlaBreached, setOnlySlaBreached] = useState(false);
  const [page, setPage] = useState(1);
  const limit = 20;

  // External reference data
  const [users, setUsers] = useState([]);
  const [teams, setTeams] = useState([]);
  const [booths, setBooths] = useState([]);
  const [localities, setLocalities] = useState([]);

  // Modal states
  const [selectedGrievanceId, setSelectedGrievanceId] = useState(null);
  const [showWalkInModal, setShowWalkInModal] = useState(false);
  const [copiedId, setCopiedId] = useState(null);

  // Deep-linking from notification click
  useEffect(() => {
    const selectedIdFromUrl = searchParams.get("selectedId");
    if (selectedIdFromUrl) {
      setSelectedGrievanceId(selectedIdFromUrl);
    }
  }, [searchParams]);

  // Load supporting options (Users, Teams, Booths, Localities)
  useEffect(() => {
    usersApi.list({ limit: 100 }).then((res) => {
      if (res?.success && res?.data?.users) setUsers(res.data.users);
    }).catch(() => {});

    teamsApi.list().then((res) => {
      if (res?.success && res?.data) {
        setTeams(res.data.teams || (Array.isArray(res.data) ? res.data : []));
      }
    }).catch(() => {});

    boothsApi.listLocalities().then((res) => {
      if (res?.success && res?.data?.localities) setLocalities(res.data.localities);
    }).catch(() => {});

    boothsApi.list({ limit: 200 }).then((res) => {
      if (res?.success && res?.data?.booths) setBooths(res.data.booths);
    }).catch(() => {});
  }, []);

  // Fetch KPI statistics
  const fetchStats = async () => {
    try {
      const res = await grievancesApi.aggregate();
      if (res?.success && res?.data) {
        setStats(res.data);
      }
    } catch (err) {
      console.error("Failed to load aggregate stats:", err);
    }
  };

  // Fetch grievances list
  const fetchGrievances = useCallback(async () => {
    try {
      setLoading(true);
      const params = {
        page,
        limit,
        search: search.trim() || undefined,
        status: selectedStatus || undefined,
        category: selectedCategory || undefined,
        urgency: selectedUrgency || undefined,
        boothId: selectedBoothId || undefined,
        isSlaBreached: onlySlaBreached ? "true" : undefined,
      };

      const res = await grievancesApi.list(params);
      if (res?.success && res?.data) {
        setGrievances(res.data.grievances || []);
        setTotalCount(res.data.pagination?.total || 0);
      }
    } catch (err) {
      console.error("Failed to fetch grievances:", err);
    } finally {
      setLoading(false);
    }
  }, [page, search, selectedStatus, selectedCategory, selectedUrgency, selectedBoothId, onlySlaBreached]);

  useEffect(() => {
    fetchGrievances();
    fetchStats();
  }, [fetchGrievances]);

  // Copy Ticket ID helper
  const handleCopy = (ticketId, e) => {
    e.stopPropagation();
    navigator.clipboard.writeText(ticketId);
    setCopiedId(ticketId);
    setTimeout(() => setCopiedId(null), 2000);
  };

  // Status badges
  const getStatusBadge = (status) => {
    const meta = {
      new: { bg: "#FEE4E2", text: "#B42318" },
      acknowledged: { bg: "#FEF0C7", text: "#B54708" },
      assigned: { bg: "#EFF4FF", text: "#175CD3" },
      in_progress: { bg: "#E0F2FE", text: "#026AA2" },
      awaiting_external_agency: { bg: "#F4EBFF", text: "#6941C6" },
      resolved: { bg: "#D1FADF", text: "#027A48" },
      closed: { bg: "#F2F4F7", text: "#344054" },
      reopened: { bg: "#FEE4E2", text: "#B42318" },
    };
    const s = meta[status] || { bg: "#F2F4F7", text: "#475467" };
    return (
      <span
        style={{
          display: "inline-block",
          padding: "3px 8px",
          borderRadius: "12px",
          fontSize: "11px",
          fontWeight: "700",
          backgroundColor: s.bg,
          color: s.text,
          textTransform: "capitalize",
        }}
      >
        {t(`grievances.statuses.${status}`) || status.replace(/_/g, " ")}
      </span>
    );
  };

  // Urgency badges
  const getUrgencyBadge = (urgency) => {
    const meta = {
      critical: { bg: "#FEE4E2", text: "#B42318" },
      high: { bg: "#FEF0C7", text: "#B54708" },
      medium: { bg: "#E0F2FE", text: "#026AA2" },
      low: { bg: "#F2F4F7", text: "#475467" },
    };
    const u = meta[urgency] || meta.medium;
    return (
      <span
        style={{
          display: "inline-block",
          padding: "2px 8px",
          borderRadius: "6px",
          fontSize: "10px",
          fontWeight: "800",
          textTransform: "uppercase",
          letterSpacing: "0.04em",
          backgroundColor: u.bg,
          color: u.text,
        }}
      >
        {urgency}
      </span>
    );
  };

  const totalPages = Math.ceil(totalCount / limit) || 1;

  return (
    <div style={{ padding: "24px 32px", maxWidth: "1600px", margin: "0 auto" }}>
      {/* ── Page Header ── */}
      <div
        style={{
          display: "flex",
          alignItems: "center",
          justifyContent: "space-between",
          marginBottom: "24px",
          flexWrap: "wrap",
          gap: "16px",
        }}
      >
        <div>
          <div style={{ display: "flex", alignItems: "center", gap: "10px" }}>
            <div
              style={{
                width: "36px",
                height: "36px",
                borderRadius: "10px",
                backgroundColor: "#021A32",
                display: "flex",
                alignItems: "center",
                justifyContent: "center",
                color: "#FFFFFF",
              }}
            >
              <LifeBuoy style={{ width: "20px", height: "20px" }} />
            </div>
            <h1 style={{ fontSize: "22px", fontWeight: "800", color: "#021A32", margin: 0 }}>
              {t("grievances.deskTitle") || "Citizen Grievance & Resolution Desk"}
            </h1>
          </div>
          <p style={{ fontSize: "13px", color: "#667085", margin: "4px 0 0" }}>
            {t("grievances.deskSubtitle") || "Track, triage, and coordinate resolution of citizen complaints across Qadian."}
          </p>
        </div>

        {/* Action Controls */}
        <div style={{ display: "flex", alignItems: "center", gap: "10px" }}>
          {/* View switcher pills */}
          <div style={{ display: "flex", backgroundColor: "#EAECF0", padding: "3px", borderRadius: "8px" }}>
            <button
              onClick={() => setActiveView("desk")}
              style={{
                border: "none",
                backgroundColor: activeView === "desk" ? "#FFFFFF" : "transparent",
                color: activeView === "desk" ? "#021A32" : "#64748B",
                fontWeight: activeView === "desk" ? "700" : "500",
                fontSize: "13px",
                padding: "6px 14px",
                borderRadius: "6px",
                cursor: "pointer",
                boxShadow: activeView === "desk" ? "0 1px 3px rgba(0,0,0,0.1)" : "none",
              }}
            >
              {t("grievances.activeComplaints") || "Active Complaints"}
            </button>
            <button
              onClick={() => setActiveView("analytics")}
              style={{
                border: "none",
                backgroundColor: activeView === "analytics" ? "#FFFFFF" : "transparent",
                color: activeView === "analytics" ? "#021A32" : "#64748B",
                fontWeight: activeView === "analytics" ? "700" : "500",
                fontSize: "13px",
                padding: "6px 14px",
                borderRadius: "6px",
                cursor: "pointer",
                boxShadow: activeView === "analytics" ? "0 1px 3px rgba(0,0,0,0.1)" : "none",
              }}
            >
              {t("grievances.analyticsTab") || "Analytics & Heatmap"}
            </button>
          </div>

          {/* Log Assisted Complaint button */}
          <button
            onClick={() => setShowWalkInModal(true)}
            style={{
              backgroundColor: "#021A32",
              color: "#FFFFFF",
              border: "none",
              borderRadius: "8px",
              padding: "8px 16px",
              fontSize: "13px",
              fontWeight: "700",
              cursor: "pointer",
              display: "flex",
              alignItems: "center",
              gap: "6px",
              boxShadow: "0 2px 6px rgba(2, 26, 50, 0.2)",
            }}
          >
            <Plus style={{ width: "16px", height: "16px" }} />
            <span>{t("grievances.logAssistedComplaint") || "Log Assisted Complaint"}</span>
          </button>
        </div>
      </div>

      {/* ── View 1: Active Complaints Desk ── */}
      {activeView === "desk" ? (
        <>
          {/* KPI Stat Cards */}
          <div
            style={{
              display: "grid",
              gridTemplateColumns: "repeat(auto-fit, minmax(180px, 1fr))",
              gap: "14px",
              marginBottom: "20px",
            }}
          >
            {[
              {
                label: t("grievances.totalComplaints") || "Total Complaints",
                val: stats?.total || totalCount,
                color: "#021A32",
              },
              {
                label: t("grievances.newUnassigned") || "New / Unassigned",
                val: stats?.byStatus?.new || 0,
                color: "#B42318",
              },
              {
                label: t("grievances.inProgress") || "Work In Progress",
                val: (stats?.byStatus?.assigned || 0) + (stats?.byStatus?.in_progress || 0),
                color: "#175CD3",
              },
              {
                label: t("grievances.slaBreached") || "SLA Overdue",
                val: stats?.slaBreachedCount || 0,
                color: "#D92D20",
              },
              {
                label: t("grievances.resolvedClosed") || "Resolved & Closed",
                val: (stats?.byStatus?.resolved || 0) + (stats?.byStatus?.closed || 0),
                color: "#027A48",
              },
            ].map((k, i) => (
              <div
                key={i}
                style={{
                  backgroundColor: "#FFFFFF",
                  border: "1px solid #E4E7EC",
                  borderRadius: "12px",
                  padding: "16px",
                  boxShadow: "0 1px 3px rgba(16, 24, 40, 0.05)",
                }}
              >
                <div style={{ fontSize: "11px", fontWeight: "700", color: "#667085", textTransform: "uppercase" }}>
                  {k.label}
                </div>
                <div style={{ fontSize: "24px", fontWeight: "800", color: k.color, marginTop: "6px" }}>
                  {k.val}
                </div>
              </div>
            ))}
          </div>

          {/* Filter Bar */}
          <div
            style={{
              backgroundColor: "#FFFFFF",
              border: "1px solid #E4E7EC",
              borderRadius: "12px",
              padding: "16px",
              marginBottom: "16px",
              display: "flex",
              flexDirection: "column",
              gap: "12px",
              boxShadow: "0 1px 3px rgba(16, 24, 40, 0.05)",
            }}
          >
            {/* Top row: search + dropdowns */}
            <div style={{ display: "flex", alignItems: "center", gap: "10px", flexWrap: "wrap" }}>
              {/* Search */}
              <div style={{ flex: 1, minWidth: "260px", position: "relative" }}>
                <Search
                  style={{
                    position: "absolute",
                    left: "12px",
                    top: "50%",
                    transform: "translateY(-50%)",
                    width: "15px",
                    height: "15px",
                    color: "#98A2B3",
                  }}
                />
                <input
                  type="text"
                  placeholder={t("grievances.searchPlaceholder") || "Search by Ticket ID, narrative, citizen name or location..."}
                  value={search}
                  onChange={(e) => {
                    setSearch(e.target.value);
                    setPage(1);
                  }}
                  style={{
                    width: "100%",
                    padding: "8px 12px 8px 36px",
                    borderRadius: "8px",
                    border: "1px solid #D0D5DD",
                    fontSize: "13px",
                    outline: "none",
                  }}
                />
              </div>

              {/* Category dropdown */}
              <select
                value={selectedCategory}
                onChange={(e) => {
                  setSelectedCategory(e.target.value);
                  setPage(1);
                }}
                style={{
                  padding: "8px 12px",
                  borderRadius: "8px",
                  border: "1px solid #D0D5DD",
                  fontSize: "13px",
                  backgroundColor: "#FFFFFF",
                }}
              >
                <option value="">{t("grievances.allCategories") || "All Categories"}</option>
                {[
                  "sanitation", "water_supply", "electricity", "roads_potholes",
                  "streetlights", "drainage_sewage", "public_health", "education",
                  "law_order", "public_safety", "other",
                ].map((cat) => (
                  <option key={cat} value={cat}>
                    {t(`grievances.categories.${cat}`) || cat.replace(/_/g, " ")}
                  </option>
                ))}
              </select>

              {/* Urgency dropdown */}
              <select
                value={selectedUrgency}
                onChange={(e) => {
                  setSelectedUrgency(e.target.value);
                  setPage(1);
                }}
                style={{
                  padding: "8px 12px",
                  borderRadius: "8px",
                  border: "1px solid #D0D5DD",
                  fontSize: "13px",
                  backgroundColor: "#FFFFFF",
                }}
              >
                <option value="">{t("grievances.allUrgencies") || "All Urgencies"}</option>
                <option value="critical">{t("grievances.urgencies.critical") || "Critical (12h)"}</option>
                <option value="high">{t("grievances.urgencies.high") || "High (24h)"}</option>
                <option value="medium">{t("grievances.urgencies.medium") || "Medium (48h)"}</option>
                <option value="low">{t("grievances.urgencies.low") || "Low (7d)"}</option>
              </select>

              {/* Booth filter */}
              <select
                value={selectedBoothId}
                onChange={(e) => {
                  setSelectedBoothId(e.target.value);
                  setPage(1);
                }}
                style={{
                  padding: "8px 12px",
                  borderRadius: "8px",
                  border: "1px solid #D0D5DD",
                  fontSize: "13px",
                  backgroundColor: "#FFFFFF",
                  maxWidth: "200px",
                }}
              >
                <option value="">{t("grievances.allBooths") || "All Booths"}</option>
                {booths.map((b) => (
                  <option key={b.id} value={b.id}>
                    #{b.boothNumber} - {b.name}
                  </option>
                ))}
              </select>

              {/* SLA Overdue checkbox */}
              <label style={{ display: "flex", alignItems: "center", gap: "6px", fontSize: "13px", color: "#344054", cursor: "pointer" }}>
                <input
                  type="checkbox"
                  checked={onlySlaBreached}
                  onChange={(e) => {
                    setOnlySlaBreached(e.target.checked);
                    setPage(1);
                  }}
                  style={{ accentColor: "#D92D20" }}
                />
                <span style={{ fontWeight: onlySlaBreached ? "700" : "500", color: onlySlaBreached ? "#D92D20" : "inherit" }}>
                  {t("grievances.slaOverdueOnly") || "SLA Overdue Only"}
                </span>
              </label>

              {/* Refresh button */}
              <button
                onClick={() => {
                  fetchGrievances();
                  fetchStats();
                }}
                title={t("common.refresh") || "Refresh List"}
                style={{
                  border: "1px solid #D0D5DD",
                  background: "#FFFFFF",
                  padding: "8px",
                  borderRadius: "8px",
                  cursor: "pointer",
                  color: "#667085",
                  display: "flex",
                  alignItems: "center",
                  justifyContent: "center",
                }}
              >
                <RefreshCw style={{ width: "15px", height: "15px" }} />
              </button>
            </div>

            {/* Status Filter Pills */}
            <div style={{ display: "flex", gap: "6px", flexWrap: "wrap", borderTop: "1px solid #F2F4F7", paddingTop: "10px" }}>
              {[
                { key: "", label: t("grievances.allStatuses") || "All Statuses" },
                { key: "new", label: t("grievances.statuses.new") || "New" },
                { key: "acknowledged", label: t("grievances.statuses.acknowledged") || "Acknowledged" },
                { key: "assigned", label: t("grievances.statuses.assigned") || "Assigned" },
                { key: "in_progress", label: t("grievances.statuses.in_progress") || "In Progress" },
                { key: "awaiting_external_agency", label: t("grievances.statuses.awaiting_external_agency") || "Awaiting Agency" },
                { key: "resolved", label: t("grievances.statuses.resolved") || "Resolved" },
                { key: "closed", label: t("grievances.statuses.closed") || "Closed" },
                { key: "reopened", label: t("grievances.statuses.reopened") || "Reopened" },
              ].map((st) => {
                const isSelected = selectedStatus === st.key;
                return (
                  <button
                    key={st.key}
                    type="button"
                    onClick={() => {
                      setSelectedStatus(st.key);
                      setPage(1);
                    }}
                    style={{
                      border: "none",
                      borderRadius: "6px",
                      padding: "4px 10px",
                      fontSize: "12px",
                      fontWeight: isSelected ? "700" : "500",
                      backgroundColor: isSelected ? "#021A32" : "#F2F4F7",
                      color: isSelected ? "#FFFFFF" : "#475467",
                      cursor: "pointer",
                      transition: "all 0.15s ease",
                    }}
                  >
                    {st.label}
                  </button>
                );
              })}
            </div>
          </div>

          {/* Grievances Data Table */}
          <div
            style={{
              backgroundColor: "#FFFFFF",
              border: "1px solid #E4E7EC",
              borderRadius: "12px",
              boxShadow: "0 1px 3px rgba(16, 24, 40, 0.05)",
              overflow: "hidden",
            }}
          >
            <div style={{ overflowX: "auto" }}>
              <table style={{ width: "100%", borderCollapse: "collapse", fontSize: "13px" }}>
                <thead>
                  <tr style={{ backgroundColor: "#F8FAFC", borderBottom: "1px solid #E4E7EC", textAlign: "left" }}>
                    <th style={{ padding: "12px 16px", color: "#475467", fontWeight: "700" }}>{t("grievances.ticketId") || "Ticket ID"}</th>
                    <th style={{ padding: "12px 16px", color: "#475467", fontWeight: "700" }}>{t("grievances.category") || "Category"}</th>
                    <th style={{ padding: "12px 16px", color: "#475467", fontWeight: "700" }}>{t("grievances.urgency") || "Urgency"}</th>
                    <th style={{ padding: "12px 16px", color: "#475467", fontWeight: "700" }}>{t("grievances.areaBooth") || "Location / Booth"}</th>
                    <th style={{ padding: "12px 16px", color: "#475467", fontWeight: "700" }}>{t("grievances.assignedTo") || "Assigned To"}</th>
                    <th style={{ padding: "12px 16px", color: "#475467", fontWeight: "700" }}>{t("grievances.status") || "Status"}</th>
                    <th style={{ padding: "12px 16px", color: "#475467", fontWeight: "700" }}>{t("grievances.slaStatus") || "SLA Status"}</th>
                    <th style={{ padding: "12px 16px", color: "#475467", fontWeight: "700" }}>{t("grievances.reported") || "Reported"}</th>
                    <th style={{ padding: "12px 16px", color: "#475467", fontWeight: "700", textAlign: "right" }}>{t("grievances.action") || "Action"}</th>
                  </tr>
                </thead>
                <tbody>
                  {loading ? (
                    <tr>
                      <td colSpan={9} style={{ padding: "40px", textAlign: "center", color: "#667085" }}>
                        <RefreshCw style={{ width: "20px", height: "20px", animation: "spin 1s linear infinite", margin: "0 auto 8px" }} />
                        <p style={{ margin: 0 }}>{t("grievances.loadingGrievances") || "Loading grievances…"}</p>
                      </td>
                    </tr>
                  ) : grievances.length === 0 ? (
                    <tr>
                      <td colSpan={9} style={{ padding: "48px", textAlign: "center", color: "#667085" }}>
                        <LifeBuoy style={{ width: "32px", height: "32px", color: "#CBD5E1", margin: "0 auto 8px" }} />
                        <p style={{ fontWeight: "600", margin: "0 0 4px", color: "#1E293B" }}>{t("grievances.noGrievancesFound") || "No grievances found"}</p>
                        <p style={{ fontSize: "12px", margin: 0 }}>{t("grievances.noGrievancesSub") || "Try clearing filters or search query."}</p>
                      </td>
                    </tr>
                  ) : (
                    grievances.map((g) => (
                      <tr
                        key={g.id}
                        onClick={() => setSelectedGrievanceId(g.id)}
                        style={{
                          borderBottom: "1px solid #F2F4F7",
                          cursor: "pointer",
                          transition: "background-color 0.15s",
                        }}
                        onMouseEnter={(e) => (e.currentTarget.style.backgroundColor = "#F8FAFC")}
                        onMouseLeave={(e) => (e.currentTarget.style.backgroundColor = "transparent")}
                      >
                        {/* Ticket ID */}
                        <td style={{ padding: "12px 16px" }}>
                          <div style={{ display: "flex", alignItems: "center", gap: "6px" }}>
                            <span style={{ fontFamily: "monospace", fontWeight: "700", color: "#021A32" }}>
                              {g.ticketId}
                            </span>
                            <button
                              type="button"
                              onClick={(e) => handleCopy(g.ticketId, e)}
                              title={t("grievances.copyTicketId") || "Copy Ticket ID"}
                              style={{
                                border: "none",
                                background: "none",
                                padding: "2px",
                                cursor: "pointer",
                                color: copiedId === g.ticketId ? "#16A34A" : "#98A2B3",
                              }}
                            >
                              {copiedId === g.ticketId ? (
                                <Check style={{ width: "13px", height: "13px" }} />
                              ) : (
                                <Copy style={{ width: "13px", height: "13px" }} />
                              )}
                            </button>
                          </div>
                          {g.isAssisted && (
                            <span style={{ fontSize: "10px", color: "#175CD3", fontWeight: "600" }}>
                              {t("grievances.assistedByStaff") || "Assisted by staff"}
                            </span>
                          )}
                        </td>

                        {/* Category */}
                        <td style={{ padding: "12px 16px", fontWeight: "600", color: "#1E293B", textTransform: "capitalize" }}>
                          {t(`grievances.categories.${g.category}`) || g.category.replace(/_/g, " ")}
                        </td>

                        {/* Urgency */}
                        <td style={{ padding: "12px 16px" }}>{getUrgencyBadge(g.urgency)}</td>

                        {/* Location / Booth */}
                        <td style={{ padding: "12px 16px", maxWidth: "220px" }}>
                          <div style={{ fontSize: "13px", color: "#1E293B", whiteSpace: "nowrap", overflow: "hidden", textOverflow: "ellipsis" }}>
                            {g.approximateLocation}
                          </div>
                          {g.booth && (
                            <div style={{ fontSize: "11px", color: "#64748B" }}>
                              Booth #{g.booth.boothNumber}
                            </div>
                          )}
                        </td>

                        {/* Assigned To */}
                        <td style={{ padding: "12px 16px" }}>
                          {g.team ? (
                            <div style={{ display: "flex", alignItems: "center", gap: "6px", color: "#6941C6", fontWeight: "600" }}>
                              <Users style={{ width: "14px", height: "14px" }} />
                              <span>{g.team.name}</span>
                            </div>
                          ) : g.owner ? (
                            <div style={{ display: "flex", alignItems: "center", gap: "6px", color: "#175CD3" }}>
                              <User style={{ width: "14px", height: "14px" }} />
                              <span style={{ fontWeight: "600" }}>{g.owner.firstName} {g.owner.lastName}</span>
                            </div>
                          ) : (
                            <span style={{ color: "#98A2B3", fontStyle: "italic", fontSize: "12px" }}>
                              {t("grievances.unassigned") || "Unassigned"}
                            </span>
                          )}
                        </td>

                        {/* Status */}
                        <td style={{ padding: "12px 16px" }}>{getStatusBadge(g.status)}</td>

                        {/* SLA Countdown */}
                        <td style={{ padding: "12px 16px" }}>
                          {['resolved', 'closed'].includes(g.status) ? (
                            <span style={{ fontSize: "11px", color: "#16A34A", fontWeight: "600" }}>
                              {t("grievances.completed") || "Completed"}
                            </span>
                          ) : g.isSlaBreached ? (
                            <span
                              style={{
                                display: "inline-flex",
                                alignItems: "center",
                                gap: "4px",
                                backgroundColor: "#FEE4E2",
                                color: "#B42318",
                                padding: "2px 6px",
                                borderRadius: "4px",
                                fontSize: "11px",
                                fontWeight: "800",
                              }}
                            >
                              <AlertTriangle style={{ width: "12px", height: "12px" }} />
                              {t("grievances.breached") || "BREACHED"}
                            </span>
                          ) : g.hoursRemaining !== null ? (
                            <span style={{ fontSize: "12px", color: "#027A48", fontWeight: "600" }}>
                              {(t("grievances.hoursRemaining") || "{h}h remaining").replace("{h}", g.hoursRemaining)}
                            </span>
                          ) : (
                            <span style={{ color: "#98A2B3" }}>—</span>
                          )}
                        </td>

                        {/* Reported Date */}
                        <td style={{ padding: "12px 16px", color: "#64748B", fontSize: "12px", whiteSpace: "nowrap" }}>
                          {new Date(g.createdAt).toLocaleDateString()}
                        </td>

                        {/* Action */}
                        <td style={{ padding: "12px 16px", textAlign: "right" }}>
                          <button
                            type="button"
                            onClick={(e) => {
                              e.stopPropagation();
                              setSelectedGrievanceId(g.id);
                            }}
                            style={{
                              backgroundColor: "#F2F4F7",
                              border: "1px solid #D0D5DD",
                              borderRadius: "6px",
                              padding: "4px 10px",
                              fontSize: "12px",
                              fontWeight: "600",
                              color: "#344054",
                              cursor: "pointer",
                            }}
                          >
                            {t("grievances.viewAndTriage") || "View & Triage"}
                          </button>
                        </td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>

            {/* Pagination Controls */}
            <div
              style={{
                display: "flex",
                alignItems: "center",
                justifyContent: "space-between",
                padding: "12px 16px",
                borderTop: "1px solid #E4E7EC",
                backgroundColor: "#FFFFFF",
              }}
            >
              <div style={{ fontSize: "13px", color: "#475467" }}>
                {t("grievances.showing") || "Showing"} <strong>{grievances.length}</strong> {t("grievances.of") || "of"} <strong>{totalCount}</strong> {t("grievances.grievancesCount") || "grievances"}
              </div>

              <div style={{ display: "flex", alignItems: "center", gap: "8px" }}>
                <button
                  type="button"
                  disabled={page <= 1}
                  onClick={() => setPage((p) => Math.max(1, p - 1))}
                  style={{
                    border: "1px solid #D0D5DD",
                    backgroundColor: "#FFFFFF",
                    borderRadius: "6px",
                    padding: "6px 12px",
                    fontSize: "12px",
                    fontWeight: "600",
                    color: page <= 1 ? "#98A2B3" : "#344054",
                    cursor: page <= 1 ? "not-allowed" : "pointer",
                    display: "flex",
                    alignItems: "center",
                    gap: "4px",
                  }}
                >
                  <ChevronLeft style={{ width: "14px", height: "14px" }} />
                  {t("common.previous") || t("grievances.previous") || "Previous"}
                </button>

                <span style={{ fontSize: "12px", fontWeight: "600", color: "#344054" }}>
                  {t("grievances.page") || "Page"} {page} {t("grievances.of") || "of"} {totalPages}
                </span>

                <button
                  type="button"
                  disabled={page >= totalPages}
                  onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
                  style={{
                    border: "1px solid #D0D5DD",
                    backgroundColor: "#FFFFFF",
                    borderRadius: "6px",
                    padding: "6px 12px",
                    fontSize: "12px",
                    fontWeight: "600",
                    color: page >= totalPages ? "#98A2B3" : "#344054",
                    cursor: page >= totalPages ? "not-allowed" : "pointer",
                    display: "flex",
                    alignItems: "center",
                    gap: "4px",
                  }}
                >
                  {t("common.next") || t("grievances.next") || "Next"}
                  <ChevronRight style={{ width: "14px", height: "14px" }} />
                </button>
              </div>
            </div>
          </div>
        </>
      ) : (
        /* ── View 2: Analytics & Heatmap View ── */
        <GrievanceAnalyticsView />
      )}

      {/* ── Grievance Detail & Triage Modal ── */}
      {selectedGrievanceId && (
        <GrievanceDetailModal
          grievanceId={selectedGrievanceId}
          users={users}
          teams={teams}
          onClose={() => setSelectedGrievanceId(null)}
          onUpdated={() => {
            fetchGrievances();
            fetchStats();
          }}
        />
      )}

      {/* ── Walk-In Assisted Intake Modal ── */}
      {showWalkInModal && (
        <WalkInComplaintModal
          localities={localities}
          booths={booths}
          onClose={() => setShowWalkInModal(false)}
          onCreated={() => {
            fetchGrievances();
            fetchStats();
            setShowWalkInModal(false);
          }}
        />
      )}
    </div>
  );
}

// ── Walk-in Assisted Intake Modal ─────────────────────────────────────────────
function WalkInComplaintModal({ localities = [], booths = [], onClose, onCreated }) {
  const { t } = useLanguage();
  const [category, setCategory] = useState("sanitation");
  const [narrative, setNarrative] = useState("");
  const [localityId, setLocalityId] = useState("");
  const [location, setLocation] = useState("");
  const [boothId, setBoothId] = useState("");
  const [urgency, setUrgency] = useState("medium");
  const [citizenName, setCitizenName] = useState("");
  const [contactPhone, setContactPhone] = useState("");
  const [isAnonymous, setIsAnonymous] = useState(false);
  const [submitting, setSubmitting] = useState(false);

  const categoryOptions = [
    { value: "sanitation", label: t("grievances.categories.sanitation") || "Sanitation & Garbage" },
    { value: "water_supply", label: t("grievances.categories.water_supply") || "Water Supply & Leakage" },
    { value: "electricity", label: t("grievances.categories.electricity") || "Electricity & Power Cut" },
    { value: "roads_potholes", label: t("grievances.categories.roads_potholes") || "Roads & Potholes" },
    { value: "streetlights", label: t("grievances.categories.streetlights") || "Streetlights & Lighting" },
    { value: "drainage_sewage", label: t("grievances.categories.drainage_sewage") || "Drainage & Sewer Overflow" },
    { value: "public_health", label: t("grievances.categories.public_health") || "Public Health & Hospitals" },
    { value: "education", label: t("grievances.categories.education") || "Schools & Education" },
    { value: "law_order", label: t("grievances.categories.law_order") || "Law & Order / Safety" },
    { value: "public_safety", label: t("grievances.categories.public_safety") || "Public Safety" },
    { value: "other", label: t("grievances.categories.other") || "Other Civic Issues" },
  ];

  const localityOptions = (localities || []).map((l) => ({
    value: l.id,
    label: `${l.name} (${l.type || "Urban"})`,
  }));

  const filteredBooths = localityId
    ? (booths || []).filter((b) => b.localityId === localityId)
    : (booths || []);

  const boothOptions = [
    { value: "", label: `-- ${t("grievances.selectBoothPlaceholder") || "None / General Area (Optional)"} --` },
    ...filteredBooths.map((b) => ({
      value: b.id,
      label: `Booth #${b.boothNumber} - ${b.name}`,
    })),
  ];

  const urgencyOptions = [
    { value: "low", label: t("grievances.urgencies.low") || "Low (7d)" },
    { value: "medium", label: t("grievances.urgencies.medium") || "Medium (48h)" },
    { value: "high", label: t("grievances.urgencies.high") || "High (24h)" },
    { value: "critical", label: t("grievances.urgencies.critical") || "Critical (12h)" },
  ];

  const handleLocalityChange = (newLocId) => {
    setLocalityId(newLocId);
    if (boothId) {
      const match = (booths || []).find((b) => b.id === boothId);
      if (match && match.localityId !== newLocId) {
        setBoothId("");
      }
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!localityId) {
      toast.warning("Locality is compulsory. Please select a locality.");
      return;
    }
    if (!narrative.trim() || !location.trim()) {
      toast.warning("Narrative and location are required.");
      return;
    }

    try {
      setSubmitting(true);
      const payload = {
        category,
        narrative: narrative.trim(),
        approximateLocation: location.trim(),
        localityId,
        boothId: boothId || undefined,
        urgency,
        citizenName: citizenName.trim() || undefined,
        contactPhone: contactPhone.trim() || undefined,
        isAnonymous,
      };

      const res = await grievancesApi.create(payload);
      if (res?.success) {
        toast.success(`Grievance registered! Ticket ID: ${res.data?.ticketId}`);
        onCreated();
      } else {
        toast.error(res?.message || "Failed to register complaint");
      }
    } catch (err) {
      toast.error(err.message || "Submission failed");
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div
      style={{
        position: "fixed",
        inset: 0,
        backgroundColor: "rgba(2, 26, 50, 0.75)",
        backdropFilter: "blur(4px)",
        zIndex: 110,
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
          maxWidth: "620px",
          backgroundColor: "#FFFFFF",
          borderRadius: "16px",
          boxShadow: "0 24px 64px rgba(2, 26, 50, 0.25)",
          overflow: "hidden",
        }}
      >
        <div style={{ padding: "16px 20px", borderBottom: "1px solid #E2E8F0", display: "flex", alignItems: "center", justifyContent: "space-between", backgroundColor: "#F8FAFC" }}>
          <div style={{ fontSize: "16px", fontWeight: "700", color: "#021A32" }}>
            {t("grievances.walkInModalTitle") || "Log Walk-In / Phone Desk Complaint"}
          </div>
          <button onClick={onClose} style={{ border: "none", background: "none", cursor: "pointer", color: "#64748B" }}>
            <X style={{ width: "20px", height: "20px" }} />
          </button>
        </div>

        <form onSubmit={handleSubmit} style={{ padding: "20px", display: "flex", flexDirection: "column", gap: "14px" }}>
          {/* Category Searchable Dropdown */}
          <div>
            <label style={{ fontSize: "12px", fontWeight: "600", color: "#334155", display: "block", marginBottom: "4px" }}>
              {t("grievances.categoryRequired") || "Category *"}
            </label>
            <SearchableSelect
              options={categoryOptions}
              value={category}
              onChange={(val) => setCategory(val)}
              placeholder="Select issue category..."
              searchPlaceholder="Search categories..."
              height={38}
              style={{ width: "100%" }}
            />
          </div>

          {/* Narrative */}
          <div>
            <label style={{ fontSize: "12px", fontWeight: "600", color: "#334155", display: "block", marginBottom: "4px" }}>
              {t("grievances.narrativeRequired") || "Complaint Narrative *"}
            </label>
            <textarea
              rows={3}
              required
              value={narrative}
              onChange={(e) => setNarrative(e.target.value)}
              placeholder={t("grievances.narrativePlaceholderWalkIn") || "Describe what the citizen reported..."}
              style={{ width: "100%", padding: "8px 10px", borderRadius: "8px", border: "1px solid #CBD5E1", fontSize: "13px" }}
            />
          </div>

          {/* Area & Location: Locality (Compulsory) and Booth (Optional) */}
          <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "12px" }}>
            <div>
              <label style={{ fontSize: "12px", fontWeight: "600", color: "#021A32", display: "flex", alignItems: "center", gap: "4px", marginBottom: "4px" }}>
                <span>{t("grievances.locality") || "Locality"}</span>
                <span style={{ color: "#D92D20", fontWeight: "700" }}>* (Compulsory)</span>
              </label>
              <SearchableSelect
                options={localityOptions}
                value={localityId}
                onChange={handleLocalityChange}
                placeholder={t("grievances.selectLocalityPlaceholder") || "Choose Locality..."}
                searchPlaceholder="Search localities..."
                height={38}
                style={{ width: "100%" }}
              />
            </div>
            <div>
              <label style={{ fontSize: "12px", fontWeight: "600", color: "#334155", display: "block", marginBottom: "4px" }}>
                {t("grievances.boothOptional") || "Booth (Optional)"}
              </label>
              <SearchableSelect
                options={boothOptions}
                value={boothId}
                onChange={(val) => setBoothId(val)}
                placeholder={t("grievances.selectBoothPlaceholder") || "Select booth (optional)..."}
                searchPlaceholder="Search polling booths..."
                height={38}
                style={{ width: "100%" }}
              />
            </div>
          </div>

          {/* Location Landmark */}
          <div>
            <label style={{ fontSize: "12px", fontWeight: "600", color: "#334155", display: "block", marginBottom: "4px" }}>
              {t("grievances.locationRequired") || "Location / Landmark *"}
            </label>
            <input
              type="text"
              required
              value={location}
              onChange={(e) => setLocation(e.target.value)}
              placeholder={t("grievances.locationPlaceholderWalkIn") || "e.g. Near Gurdwara, Ward 4 Main Bazaar"}
              style={{ width: "100%", padding: "8px 10px", borderRadius: "8px", border: "1px solid #CBD5E1", fontSize: "13px" }}
            />
          </div>

          {/* Citizen Details */}
          <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "12px" }}>
            <div>
              <label style={{ fontSize: "12px", fontWeight: "600", color: "#334155", display: "block", marginBottom: "4px" }}>
                {t("grievances.citizenFullName") || "Citizen Name"}
              </label>
              <input
                type="text"
                value={citizenName}
                onChange={(e) => setCitizenName(e.target.value)}
                placeholder={t("grievances.citizenNamePlaceholderWalkIn") || "Citizen name"}
                style={{ width: "100%", padding: "8px 10px", borderRadius: "8px", border: "1px solid #CBD5E1", fontSize: "13px" }}
              />
            </div>
            <div>
              <label style={{ fontSize: "12px", fontWeight: "600", color: "#334155", display: "block", marginBottom: "4px" }}>
                {t("grievances.citizenPhoneLabel") || "Citizen Mobile Number"}
              </label>
              <input
                type="tel"
                value={contactPhone}
                onChange={(e) => setContactPhone(e.target.value)}
                placeholder={t("grievances.citizenPhonePlaceholderWalkIn") || "10-digit number"}
                style={{ width: "100%", padding: "8px 10px", borderRadius: "8px", border: "1px solid #CBD5E1", fontSize: "13px" }}
              />
            </div>
          </div>

          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", flexWrap: "wrap", gap: "10px" }}>
            <label style={{ display: "flex", alignItems: "center", gap: "6px", fontSize: "12px", color: "#475467", cursor: "pointer" }}>
              <input type="checkbox" checked={isAnonymous} onChange={(e) => setIsAnonymous(e.target.checked)} />
              <span>{t("grievances.anonymousLabel") || "Mark anonymous to field workers"}</span>
            </label>
            <div style={{ minWidth: "160px" }}>
              <SearchableSelect
                options={urgencyOptions}
                value={urgency}
                onChange={(val) => setUrgency(val)}
                placeholder="Select urgency..."
                searchPlaceholder="Search urgencies..."
                height={34}
                style={{ width: "160px" }}
              />
            </div>
          </div>

          <div style={{ display: "flex", justifyContent: "flex-end", gap: "10px", marginTop: "10px" }}>
            <button type="button" onClick={onClose} style={{ padding: "8px 14px", border: "1px solid #CBD5E1", background: "#FFFFFF", borderRadius: "8px", fontSize: "13px", cursor: "pointer" }}>
              {t("common.cancel") || t("grievances.cancel") || "Cancel"}
            </button>
            <button
              type="submit"
              disabled={submitting}
              style={{
                backgroundColor: "#021A32",
                color: "#FFFFFF",
                border: "none",
                borderRadius: "8px",
                padding: "8px 18px",
                fontSize: "13px",
                fontWeight: "700",
                cursor: submitting ? "not-allowed" : "pointer",
                boxShadow: "0 1px 3px rgba(2, 26, 50, 0.2)",
              }}
            >
              {submitting ? (t("grievances.registering") || "Logging…") : (t("grievances.registerComplaintBtn") || "Log Complaint")}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
