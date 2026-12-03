"use client";

import React, { useState, useEffect, useCallback } from "react";
import { visitorLogsApi } from "@/lib/api";
import { toast } from "react-toastify";
import {
  UserCheck, Search, RefreshCw, Plus, Edit2, Trash2,
  X, Phone, MapPin, Calendar, Clock, Eye,
  ChevronLeft, ChevronRight, User, AlertCircle, Building2
} from "lucide-react";

const STATUSES = ["Pending", "In Progress", "Action Taken", "Completed"];

const PURPOSE_CATEGORIES = [
  { key: "personal", label: "Personal Work" },
  { key: "village_development", label: "Village / Pind Development" },
  { key: "police_legal", label: "Police / SHO / Legal" },
  { key: "sanitation_roads", label: "Roads & Sanitation" },
  { key: "financial_help", label: "Financial / Medical Assistance" },
  { key: "grievance", label: "Public Grievance" },
  { key: "do_letter", label: "DO Letter Request" },
  { key: "other", label: "Other" },
];

export default function LocalityVisitingSection({ locality, booths = [], onCountChange }) {
  const localityId = locality?.id;
  const localityName = locality?.name || "";

  // Data
  const [visitors, setVisitors] = useState([]);
  const [totalCount, setTotalCount] = useState(0);
  const [stats, setStats] = useState(null);
  const [loading, setLoading] = useState(true);

  // Filters
  const [selectedBoothFilter, setSelectedBoothFilter] = useState("");
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState("");
  const [categoryFilter, setCategoryFilter] = useState("");
  const [page, setPage] = useState(1);
  const limit = 15;

  // Modals
  const [detailItem, setDetailItem] = useState(null);
  const [editItem, setEditItem] = useState(null);
  const [showAddModal, setShowAddModal] = useState(false);
  const [deleteId, setDeleteId] = useState(null);
  const [saving, setSaving] = useState(false);

  // Form states
  const initialForm = {
    visitorName: "",
    address: "",
    contactNumber: "",
    purposeOfVisit: "",
    purposeCategory: "personal",
    visitDate: new Date().toISOString().slice(0, 16),
    handledByStaff: "",
    status: "Pending",
    boothId: booths[0]?.id || "",
    boothNumber: booths[0]?.boothNumber ? String(booths[0].boothNumber) : "",
    localityName: localityName || "",
    remarks: "",
  };
  const [formData, setFormData] = useState(initialForm);

  const fetchData = useCallback(async () => {
    if (!localityId && !localityName) return;
    setLoading(true);
    try {
      const params = {
        localityId: localityId || undefined,
        localityName: localityName || undefined,
        boothId: selectedBoothFilter || undefined,
        page,
        limit,
        search: search.trim() || undefined,
        status: statusFilter || undefined,
        category: categoryFilter || undefined,
      };

      const [res, statsRes] = await Promise.all([
        visitorLogsApi.list(params),
        visitorLogsApi.stats({
          localityId,
          localityName,
          boothId: selectedBoothFilter || undefined,
        }).catch(() => null),
      ]);

      if (res?.success && res?.data) {
        const list = res.data.visitors || [];
        const count = res.data.total || 0;
        setVisitors(list);
        setTotalCount(count);
        if (!selectedBoothFilter && onCountChange) onCountChange(count);
      }
      if (statsRes?.success && statsRes?.data) {
        setStats(statsRes.data);
      }
    } catch (err) {
      console.error("Failed to load locality visitor logs:", err);
      toast.error(err?.message || "Failed to load visitor logs");
    } finally {
      setLoading(false);
    }
  }, [localityId, localityName, selectedBoothFilter, page, limit, search, statusFilter, categoryFilter, onCountChange]);

  useEffect(() => {
    fetchData();
  }, [fetchData]);

  const handleOpenAdd = () => {
    const defaultBooth = (selectedBoothFilter && booths.find(b => String(b.id) === String(selectedBoothFilter))) || booths[0] || null;
    setFormData({
      ...initialForm,
      localityName: localityName || "",
      boothId: defaultBooth?.id || "",
      boothNumber: defaultBooth?.boothNumber ? String(defaultBooth.boothNumber) : "",
      visitDate: new Date().toISOString().slice(0, 16),
    });
    setShowAddModal(true);
  };

  const handleOpenEdit = (item, e) => {
    if (e) e.stopPropagation();
    setEditItem(item);
    setFormData({
      visitorName: item.visitorName || "",
      address: item.address || "",
      contactNumber: item.contactNumber || "",
      purposeOfVisit: item.purposeOfVisit || "",
      purposeCategory: item.purposeCategory || "personal",
      visitDate: item.visitDate ? new Date(item.visitDate).toISOString().slice(0, 16) : new Date().toISOString().slice(0, 16),
      handledByStaff: item.handledByStaff || "",
      status: item.status || "Pending",
      boothId: item.boothId || "",
      boothNumber: item.boothNumber || "",
      localityName: item.localityName || localityName || "",
      remarks: item.remarks || "",
    });
  };

  const handleSaveAdd = async (e) => {
    e.preventDefault();
    if (!formData.visitorName.trim()) {
      toast.warn("Visitor Name is required");
      return;
    }
    if (!formData.purposeOfVisit.trim()) {
      toast.warn("Purpose of Visit is required");
      return;
    }
    if (!formData.boothNumber) {
      toast.warn("Please select a Booth");
      return;
    }

    setSaving(true);
    try {
      const payload = {
        ...formData,
        visitorName: formData.visitorName.trim(),
        localityName: localityName || formData.localityName || null,
        contactNumber: formData.contactNumber?.trim() || null,
        address: formData.address?.trim() || null,
        handledByStaff: formData.handledByStaff?.trim() || null,
        remarks: formData.remarks?.trim() || null,
      };

      const res = await visitorLogsApi.create(payload);
      if (res?.success) {
        toast.success("Visitor logged successfully");
        setShowAddModal(false);
        fetchData();
      } else {
        toast.error(res?.message || "Failed to log visitor");
      }
    } catch (err) {
      toast.error(err?.message || "Server error");
    } finally {
      setSaving(false);
    }
  };

  const handleSaveEdit = async (e) => {
    e.preventDefault();
    if (!formData.visitorName.trim()) {
      toast.warn("Visitor Name is required");
      return;
    }
    if (!formData.purposeOfVisit.trim()) {
      toast.warn("Purpose of Visit is required");
      return;
    }

    setSaving(true);
    try {
      const payload = {
        ...formData,
        visitorName: formData.visitorName.trim(),
        localityName: localityName || formData.localityName || null,
        contactNumber: formData.contactNumber?.trim() || null,
        address: formData.address?.trim() || null,
        handledByStaff: formData.handledByStaff?.trim() || null,
        remarks: formData.remarks?.trim() || null,
      };

      const res = await visitorLogsApi.update(editItem.id, payload);
      if (res?.success) {
        toast.success("Visitor record updated successfully");
        setEditItem(null);
        if (detailItem?.id === editItem.id) {
          setDetailItem(res.data?.visitor || { ...detailItem, ...payload });
        }
        fetchData();
      } else {
        toast.error(res?.message || "Failed to update record");
      }
    } catch (err) {
      toast.error(err?.message || "Server error");
    } finally {
      setSaving(false);
    }
  };

  const handleConfirmDelete = async () => {
    if (!deleteId) return;
    try {
      const res = await visitorLogsApi.delete(deleteId);
      if (res?.success) {
        toast.success("Visitor record deleted successfully");
        if (detailItem?.id === deleteId) setDetailItem(null);
        setDeleteId(null);
        fetchData();
      } else {
        toast.error(res?.message || "Failed to delete");
      }
    } catch (err) {
      toast.error(err?.message || "Server error");
    }
  };

  const totalPages = Math.ceil(totalCount / limit) || 1;

  const getStatusColor = (st) => {
    switch (st) {
      case "Completed":    return { bg: "#DCFCE7", text: "#15803D" };
      case "Action Taken": return { bg: "#CCFBF1", text: "#0F766E" };
      case "In Progress":  return { bg: "#EFF6FF", text: "#1D4ED8" };
      case "Pending":      return { bg: "#FEF3C7", text: "#B45309" };
      default:             return { bg: "#F1F5F9", text: "#64748B" };
    }
  };

  const getCategoryLabel = (cat) => {
    return PURPOSE_CATEGORIES.find((c) => c.key === cat)?.label || cat || "General";
  };

  return (
    <div style={{ display: "flex", flexDirection: "column", gap: "16px" }}>
      {/* ── Summary Stats Cards ── */}
      <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(180px, 1fr))", gap: "12px" }}>
        <div style={{ background: "#FFFFFF", borderRadius: "10px", padding: "14px 18px", border: "1px solid #E8EDF2", borderLeft: "4px solid #0D9488" }}>
          <div style={{ fontSize: "11px", fontWeight: "700", color: "#64748B", textTransform: "uppercase" }}>Total Visitors</div>
          <div style={{ fontSize: "22px", fontWeight: "800", color: "#0F172A", marginTop: "4px" }}>
            {stats?.total !== undefined ? stats.total : totalCount}
          </div>
          <div style={{ fontSize: "11px", color: "#94A3B8", marginTop: "2px" }}>Across {localityName || "locality"}</div>
        </div>

        <div style={{ background: "#FFFFFF", borderRadius: "10px", padding: "14px 18px", border: "1px solid #E8EDF2", borderLeft: "4px solid #2563EB" }}>
          <div style={{ fontSize: "11px", fontWeight: "700", color: "#64748B", textTransform: "uppercase" }}>Today's Visitors</div>
          <div style={{ fontSize: "22px", fontWeight: "800", color: "#2563EB", marginTop: "4px" }}>
            {stats?.todayCount !== undefined ? stats.todayCount : 0}
          </div>
          <div style={{ fontSize: "11px", color: "#94A3B8", marginTop: "2px" }}>Logged today</div>
        </div>

        <div style={{ background: "#FFFFFF", borderRadius: "10px", padding: "14px 18px", border: "1px solid #E8EDF2", borderLeft: "4px solid #F59E0B" }}>
          <div style={{ fontSize: "11px", fontWeight: "700", color: "#64748B", textTransform: "uppercase" }}>Pending</div>
          <div style={{ fontSize: "22px", fontWeight: "800", color: "#F59E0B", marginTop: "4px" }}>
            {stats?.byStatus?.pending !== undefined ? stats.byStatus.pending : visitors.filter(v => v.status === "Pending").length}
          </div>
          <div style={{ fontSize: "11px", color: "#94A3B8", marginTop: "2px" }}>Awaiting follow-up</div>
        </div>

        <div style={{ background: "#FFFFFF", borderRadius: "10px", padding: "14px 18px", border: "1px solid #E8EDF2", borderLeft: "4px solid #6366F1" }}>
          <div style={{ fontSize: "11px", fontWeight: "700", color: "#64748B", textTransform: "uppercase" }}>In Progress</div>
          <div style={{ fontSize: "22px", fontWeight: "800", color: "#6366F1", marginTop: "4px" }}>
            {stats?.byStatus?.inProgress !== undefined ? stats.byStatus.inProgress : visitors.filter(v => v.status === "In Progress").length}
          </div>
          <div style={{ fontSize: "11px", color: "#94A3B8", marginTop: "2px" }}>Currently being handled</div>
        </div>

        <div style={{ background: "#FFFFFF", borderRadius: "10px", padding: "14px 18px", border: "1px solid #E8EDF2", borderLeft: "4px solid #10B981" }}>
          <div style={{ fontSize: "11px", fontWeight: "700", color: "#64748B", textTransform: "uppercase" }}>Action Taken / Done</div>
          <div style={{ fontSize: "22px", fontWeight: "800", color: "#10B981", marginTop: "4px" }}>
            {stats?.byStatus?.completed !== undefined ? (stats.byStatus.completed + (stats.byStatus.actionTaken || 0)) : visitors.filter(v => v.status === "Completed" || v.status === "Action Taken").length}
          </div>
          <div style={{ fontSize: "11px", color: "#94A3B8", marginTop: "2px" }}>Resolved visits</div>
        </div>
      </div>

      {/* ── Main Container ── */}
      <div style={{ background: "#FFFFFF", borderRadius: "12px", border: "1px solid #E8EDF2", overflow: "hidden" }}>
        {/* Filter Toolbar */}
        <div style={{ padding: "14px 18px", borderBottom: "1px solid #F1F5F9", display: "flex", justifyContent: "space-between", alignItems: "center", flexWrap: "wrap", gap: "10px" }}>
          <div style={{ display: "flex", alignItems: "center", gap: "10px", flexWrap: "wrap", flex: 1 }}>
            {/* Booth Filter in Locality */}
            {booths.length > 0 && (
              <select
                value={selectedBoothFilter}
                onChange={(e) => { setSelectedBoothFilter(e.target.value); setPage(1); }}
                style={{ padding: "7px 10px", fontSize: "12px", fontWeight: "600", border: "1px solid #CBD5E1", borderRadius: "7px", background: "#F8FAFC", outline: "none", color: "#0F172A" }}
              >
                <option value="">All Booths in Locality ({booths.length})</option>
                {booths.map((b) => (
                  <option key={b.id} value={b.id}>
                    Booth #{b.boothNumber}{b.name ? ` — ${b.name}` : ""}
                  </option>
                ))}
              </select>
            )}

            <div style={{ position: "relative", minWidth: "200px", maxWidth: "280px", flex: 1 }}>
              <Search style={{ position: "absolute", left: "10px", top: "50%", transform: "translateY(-50%)", width: "14px", height: "14px", color: "#94A3B8" }} />
              <input
                type="text"
                value={search}
                onChange={(e) => { setSearch(e.target.value); setPage(1); }}
                placeholder="Search visitor name, phone…"
                style={{ width: "100%", padding: "7px 10px 7px 32px", fontSize: "12.5px", border: "1px solid #E2E8F0", borderRadius: "7px", outline: "none", boxSizing: "border-box" }}
              />
            </div>

            <select
              value={statusFilter}
              onChange={(e) => { setStatusFilter(e.target.value); setPage(1); }}
              style={{ padding: "7px 10px", fontSize: "12px", border: "1px solid #E2E8F0", borderRadius: "7px", background: "#FFFFFF", outline: "none" }}
            >
              <option value="">All Statuses</option>
              {STATUSES.map((st) => <option key={st} value={st}>{st}</option>)}
            </select>

            <select
              value={categoryFilter}
              onChange={(e) => { setCategoryFilter(e.target.value); setPage(1); }}
              style={{ padding: "7px 10px", fontSize: "12px", border: "1px solid #E2E8F0", borderRadius: "7px", background: "#FFFFFF", outline: "none" }}
            >
              <option value="">All Purpose Categories</option>
              {PURPOSE_CATEGORIES.map((c) => <option key={c.key} value={c.key}>{c.label}</option>)}
            </select>

            <button
              onClick={fetchData}
              title="Refresh"
              style={{ background: "#F8FAFC", border: "1px solid #E2E8F0", borderRadius: "7px", padding: "7px 10px", cursor: "pointer", display: "flex", alignItems: "center", gap: "4px", fontSize: "12px", color: "#64748B" }}
            >
              <RefreshCw size={13} />
            </button>
          </div>

          <button
            onClick={handleOpenAdd}
            style={{
              background: "#0D9488",
              color: "#FFFFFF",
              border: "none",
              borderRadius: "8px",
              padding: "7px 14px",
              fontSize: "12.5px",
              fontWeight: "700",
              cursor: "pointer",
              display: "flex",
              alignItems: "center",
              gap: "6px",
            }}
          >
            <Plus size={14} /> Add Visitor Log
          </button>
        </div>

        {/* Content */}
        {loading ? (
          <div style={{ padding: "48px", textAlign: "center", color: "#64748B" }}>
            <RefreshCw style={{ width: "22px", height: "22px", animation: "spin 1s linear infinite", margin: "0 auto 8px" }} />
            <div style={{ fontSize: "13px" }}>Loading visitor logs for {localityName}…</div>
          </div>
        ) : visitors.length === 0 ? (
          <div style={{ padding: "50px 20px", textAlign: "center", color: "#94A3B8" }}>
            <UserCheck style={{ width: "36px", height: "36px", color: "#CBD5E1", margin: "0 auto 8px" }} />
            <div style={{ fontSize: "14px", fontWeight: "700", color: "#0F172A" }}>No visitor records found in {localityName}</div>
            <p style={{ fontSize: "12px", color: "#64748B", margin: "4px 0 14px" }}>
              {search || statusFilter || categoryFilter || selectedBoothFilter ? "Try adjusting the filters above." : "Log office visits, public requests, and appointments from this locality."}
            </p>
            <button
              onClick={handleOpenAdd}
              style={{ background: "#F0FDFA", color: "#0D9488", border: "1px solid #CCFBF1", borderRadius: "7px", padding: "6px 14px", fontSize: "12px", fontWeight: "700", cursor: "pointer" }}
            >
              + Add First Visitor Log
            </button>
          </div>
        ) : (
          <div style={{ overflowX: "auto" }}>
            <table style={{ width: "100%", borderCollapse: "collapse" }}>
              <thead>
                <tr style={{ background: "#F8FAFC", borderBottom: "1px solid #E8EDF2" }}>
                  {["Booth", "Visitor Name", "Contact", "Purpose Category", "Purpose of Visit", "Visit Date", "Handled By", "Status", "Actions"].map((h) => (
                    <th key={h} style={{ padding: "10px 14px", textAlign: "left", fontSize: "11.5px", fontWeight: "700", color: "#64748B", whiteSpace: "nowrap" }}>
                      {h}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {visitors.map((item, idx) => {
                  const sc = getStatusColor(item.status);

                  return (
                    <tr
                      key={item.id}
                      onClick={() => setDetailItem(item)}
                      style={{
                        background: idx % 2 === 0 ? "#FFFFFF" : "#FAFBFC",
                        borderBottom: "1px solid #F1F5F9",
                        cursor: "pointer",
                        transition: "background 0.15s",
                      }}
                      onMouseEnter={(e) => { e.currentTarget.style.background = "#F0FDFA"; }}
                      onMouseLeave={(e) => { e.currentTarget.style.background = idx % 2 === 0 ? "#FFFFFF" : "#FAFBFC"; }}
                    >
                      {/* Booth Badge */}
                      <td style={{ padding: "11px 14px", whiteSpace: "nowrap" }}>
                        <span style={{ display: "inline-flex", alignItems: "center", gap: "3px", background: "#CCFBF1", color: "#0F766E", padding: "2px 7px", borderRadius: "5px", fontSize: "11px", fontWeight: "700", border: "1px solid #99F6E4" }}>
                          <Building2 size={11} />
                          <span>#{item.boothNumber?.replace(/\D/g, "") || item.boothNumber || "—"}</span>
                        </span>
                      </td>

                      {/* Visitor Name & Address */}
                      <td style={{ padding: "11px 14px" }}>
                        <div style={{ display: "flex", alignItems: "center", gap: "9px" }}>
                          <div style={{ width: "30px", height: "30px", borderRadius: "50%", background: "#F0FDFA", color: "#0D9488", display: "flex", alignItems: "center", justifyContent: "center", flexShrink: 0, fontWeight: "700", fontSize: "12px" }}>
                            {item.visitorName?.charAt(0)?.toUpperCase() || "V"}
                          </div>
                          <div>
                            <div style={{ fontSize: "13px", fontWeight: "700", color: "#0F172A" }}>{item.visitorName}</div>
                            {item.address && (
                              <div style={{ fontSize: "11px", color: "#64748B", maxWidth: "180px", overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>
                                {item.address}
                              </div>
                            )}
                          </div>
                        </div>
                      </td>

                      {/* Contact */}
                      <td style={{ padding: "11px 14px", fontSize: "12px", color: "#334155" }}>
                        {item.contactNumber ? (
                          <div style={{ display: "flex", alignItems: "center", gap: "4px" }}>
                            <Phone size={11} color="#94A3B8" />
                            <span>{item.contactNumber}</span>
                          </div>
                        ) : (
                          <span style={{ color: "#94A3B8" }}>—</span>
                        )}
                      </td>

                      {/* Purpose Category */}
                      <td style={{ padding: "11px 14px" }}>
                        <span style={{ display: "inline-block", background: "#F1F5F9", color: "#475569", padding: "2px 7px", borderRadius: "4px", fontSize: "11px", fontWeight: "600", whiteSpace: "nowrap" }}>
                          {getCategoryLabel(item.purposeCategory)}
                        </span>
                      </td>

                      {/* Purpose Snippet */}
                      <td style={{ padding: "11px 14px", fontSize: "12.5px", color: "#334155", maxWidth: "220px", overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>
                        {item.purposeOfVisit}
                      </td>

                      {/* Visit Date */}
                      <td style={{ padding: "11px 14px", fontSize: "12px", color: "#64748B", whiteSpace: "nowrap" }}>
                        {new Date(item.visitDate || item.createdAt).toLocaleDateString("en-IN", { day: "numeric", month: "short", year: "numeric" })}
                      </td>

                      {/* Handled By */}
                      <td style={{ padding: "11px 14px", fontSize: "12px", color: "#475569" }}>
                        {item.handledByStaff || "—"}
                      </td>

                      {/* Status */}
                      <td style={{ padding: "11px 14px" }}>
                        <span style={{ display: "inline-block", padding: "2px 8px", borderRadius: "6px", fontSize: "11px", fontWeight: "700", background: sc.bg, color: sc.text }}>
                          {item.status}
                        </span>
                      </td>

                      {/* Actions */}
                      <td style={{ padding: "11px 14px", whiteSpace: "nowrap" }}>
                        <div style={{ display: "flex", gap: "6px" }} onClick={(e) => e.stopPropagation()}>
                          <button
                            onClick={() => setDetailItem(item)}
                            title="View"
                            style={{ background: "#F1F5F9", border: "none", borderRadius: "5px", padding: "5px 7px", cursor: "pointer", color: "#2563EB" }}
                          >
                            <Eye size={13} />
                          </button>
                          <button
                            onClick={(e) => handleOpenEdit(item, e)}
                            title="Edit"
                            style={{ background: "#F1F5F9", border: "none", borderRadius: "5px", padding: "5px 7px", cursor: "pointer", color: "#0F172A" }}
                          >
                            <Edit2 size={13} />
                          </button>
                          <button
                            onClick={(e) => { e.stopPropagation(); setDeleteId(item.id); }}
                            title="Delete"
                            style={{ background: "#FEE2E2", border: "none", borderRadius: "5px", padding: "5px 7px", cursor: "pointer", color: "#DC2626" }}
                          >
                            <Trash2 size={13} />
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

        {/* Pagination Bar */}
        {totalCount > limit && (
          <div style={{ padding: "12px 18px", borderTop: "1px solid #F1F5F9", display: "flex", justifyContent: "space-between", alignItems: "center" }}>
            <span style={{ fontSize: "12px", color: "#64748B" }}>
              Showing {Math.min((page - 1) * limit + 1, totalCount)} to {Math.min(page * limit, totalCount)} of {totalCount} records
            </span>
            <div style={{ display: "flex", gap: "6px" }}>
              <button
                disabled={page <= 1}
                onClick={() => setPage((p) => Math.max(1, p - 1))}
                style={{ padding: "5px 10px", borderRadius: "6px", border: "1px solid #E2E8F0", background: page <= 1 ? "#F1F5F9" : "#FFFFFF", cursor: page <= 1 ? "not-allowed" : "pointer", fontSize: "12px" }}
              >
                <ChevronLeft size={13} />
              </button>
              <span style={{ padding: "5px 10px", fontSize: "12px", fontWeight: "600", color: "#0F172A" }}>
                {page} / {totalPages}
              </span>
              <button
                disabled={page >= totalPages}
                onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
                style={{ padding: "5px 10px", borderRadius: "6px", border: "1px solid #E2E8F0", background: page >= totalPages ? "#F1F5F9" : "#FFFFFF", cursor: page >= totalPages ? "not-allowed" : "pointer", fontSize: "12px" }}
              >
                <ChevronRight size={13} />
              </button>
            </div>
          </div>
        )}
      </div>

      {/* ── View Detail Modal ── */}
      {detailItem && (
        <div style={{ position: "fixed", inset: 0, background: "rgba(0,0,0,0.5)", zIndex: 1100, display: "flex", alignItems: "center", justifyContent: "center", padding: "16px" }} onClick={() => setDetailItem(null)}>
          <div style={{ background: "#FFFFFF", borderRadius: "14px", width: "100%", maxWidth: "560px", maxHeight: "90vh", overflowY: "auto", boxShadow: "0 20px 60px rgba(0,0,0,0.2)" }} onClick={(e) => e.stopPropagation()}>
            <div style={{ padding: "16px 20px", borderBottom: "1px solid #F1F5F9", display: "flex", justifyContent: "space-between", alignItems: "center" }}>
              <div style={{ display: "flex", alignItems: "center", gap: "10px" }}>
                <div style={{ width: "36px", height: "36px", borderRadius: "50%", background: "#F0FDFA", color: "#0D9488", display: "flex", alignItems: "center", justifyContent: "center" }}>
                  <UserCheck size={18} />
                </div>
                <div>
                  <h3 style={{ margin: 0, fontSize: "16px", fontWeight: "800", color: "#0F172A" }}>{detailItem.visitorName}</h3>
                  <div style={{ fontSize: "12px", color: "#64748B" }}>Booth #{detailItem.boothNumber} · {getCategoryLabel(detailItem.purposeCategory)}</div>
                </div>
              </div>
              <button onClick={() => setDetailItem(null)} style={{ background: "none", border: "none", cursor: "pointer", color: "#94A3B8" }}><X size={18} /></button>
            </div>

            <div style={{ padding: "20px" }}>
              <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "12px", marginBottom: "16px" }}>
                <div style={{ background: "#F8FAFC", padding: "10px 12px", borderRadius: "8px" }}>
                  <div style={{ fontSize: "11px", color: "#94A3B8", fontWeight: "600" }}>BOOTH</div>
                  <div style={{ fontSize: "13px", fontWeight: "700", color: "#0F172A", marginTop: "3px" }}>Booth #{detailItem.boothNumber || "—"}</div>
                </div>
                <div style={{ background: "#F8FAFC", padding: "10px 12px", borderRadius: "8px" }}>
                  <div style={{ fontSize: "11px", color: "#94A3B8", fontWeight: "600" }}>CONTACT NUMBER</div>
                  <div style={{ fontSize: "13px", fontWeight: "700", color: "#0F172A", marginTop: "3px" }}>{detailItem.contactNumber || "—"}</div>
                </div>
                <div style={{ background: "#F8FAFC", padding: "10px 12px", borderRadius: "8px" }}>
                  <div style={{ fontSize: "11px", color: "#94A3B8", fontWeight: "600" }}>VISIT DATE & TIME</div>
                  <div style={{ fontSize: "13px", fontWeight: "700", color: "#0F172A", marginTop: "3px" }}>
                    {new Date(detailItem.visitDate || detailItem.createdAt).toLocaleString("en-IN", { dateStyle: "medium", timeStyle: "short" })}
                  </div>
                </div>
                <div style={{ background: "#F8FAFC", padding: "10px 12px", borderRadius: "8px" }}>
                  <div style={{ fontSize: "11px", color: "#94A3B8", fontWeight: "600" }}>STATUS</div>
                  <div style={{ fontSize: "13px", fontWeight: "700", color: "#0F172A", marginTop: "3px" }}>{detailItem.status}</div>
                </div>
                <div style={{ background: "#F8FAFC", padding: "10px 12px", borderRadius: "8px" }}>
                  <div style={{ fontSize: "11px", color: "#94A3B8", fontWeight: "600" }}>HANDLED BY STAFF</div>
                  <div style={{ fontSize: "13px", fontWeight: "700", color: "#0F172A", marginTop: "3px" }}>{detailItem.handledByStaff || "—"}</div>
                </div>
              </div>

              {detailItem.address && (
                <div style={{ background: "#F8FAFC", padding: "12px", borderRadius: "8px", marginBottom: "16px" }}>
                  <div style={{ fontSize: "11px", color: "#94A3B8", fontWeight: "600", marginBottom: "4px" }}>ADDRESS / LOCALITY</div>
                  <div style={{ fontSize: "13px", color: "#334155" }}>{detailItem.address}</div>
                </div>
              )}

              <div style={{ background: "#F8FAFC", padding: "12px", borderRadius: "8px", marginBottom: "16px" }}>
                <div style={{ fontSize: "11px", color: "#94A3B8", fontWeight: "600", marginBottom: "4px" }}>PURPOSE OF VISIT</div>
                <div style={{ fontSize: "13.5px", color: "#0F172A", lineHeight: 1.6 }}>{detailItem.purposeOfVisit}</div>
              </div>

              {detailItem.remarks && (
                <div style={{ background: "#F8FAFC", padding: "12px", borderRadius: "8px", marginBottom: "16px" }}>
                  <div style={{ fontSize: "11px", color: "#94A3B8", fontWeight: "600", marginBottom: "4px" }}>REMARKS / OUTCOME</div>
                  <div style={{ fontSize: "13px", color: "#334155", lineHeight: 1.5 }}>{detailItem.remarks}</div>
                </div>
              )}

              <div style={{ display: "flex", justifyContent: "flex-end", gap: "8px" }}>
                <button
                  onClick={() => { const it = detailItem; setDetailItem(null); handleOpenEdit(it); }}
                  style={{ background: "#2563EB", color: "#FFFFFF", border: "none", borderRadius: "7px", padding: "8px 16px", fontSize: "12.5px", fontWeight: "700", cursor: "pointer", display: "flex", alignItems: "center", gap: "5px" }}
                >
                  <Edit2 size={13} /> Edit Visitor Record
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* ── Add / Edit Modal ── */}
      {(showAddModal || editItem) && (
        <div style={{ position: "fixed", inset: 0, background: "rgba(0,0,0,0.5)", zIndex: 1100, display: "flex", alignItems: "center", justifyContent: "center", padding: "16px" }} onClick={() => { setShowAddModal(false); setEditItem(null); }}>
          <div style={{ background: "#FFFFFF", borderRadius: "14px", width: "100%", maxWidth: "560px", maxHeight: "90vh", overflowY: "auto", boxShadow: "0 20px 60px rgba(0,0,0,0.2)" }} onClick={(e) => e.stopPropagation()}>
            <form onSubmit={editItem ? handleSaveEdit : handleSaveAdd}>
              <div style={{ padding: "16px 20px", borderBottom: "1px solid #F1F5F9", display: "flex", justifyContent: "space-between", alignItems: "center" }}>
                <div>
                  <h3 style={{ margin: 0, fontSize: "16px", fontWeight: "800", color: "#0F172A" }}>
                    {editItem ? "Edit Visitor Record" : "Add Visitor Log"}
                  </h3>
                  <div style={{ fontSize: "12px", color: "#64748B" }}>
                    Locality: {localityName}
                  </div>
                </div>
                <button type="button" onClick={() => { setShowAddModal(false); setEditItem(null); }} style={{ background: "none", border: "none", cursor: "pointer", color: "#94A3B8" }}><X size={18} /></button>
              </div>

              <div style={{ padding: "20px", display: "flex", flexDirection: "column", gap: "14px" }}>
                {/* Booth Selection within Locality */}
                <div>
                  <label style={{ fontSize: "12px", fontWeight: "700", color: "#334155", display: "block", marginBottom: "4px" }}>
                    Select Booth in {localityName} <span style={{ color: "#EF4444" }}>*</span>
                  </label>
                  {booths.length > 0 ? (
                    <select
                      required
                      value={formData.boothId}
                      onChange={(e) => {
                        const b = booths.find(item => String(item.id) === String(e.target.value));
                        setFormData({
                          ...formData,
                          boothId: e.target.value,
                          boothNumber: b?.boothNumber ? String(b.boothNumber) : "",
                        });
                      }}
                      style={{ width: "100%", padding: "8px 10px", fontSize: "13px", border: "1px solid #E2E8F0", borderRadius: "7px", background: "#FFFFFF", outline: "none" }}
                    >
                      {booths.map((b) => (
                        <option key={b.id} value={b.id}>
                          Booth #{b.boothNumber}{b.name ? ` — ${b.name}` : ""}
                        </option>
                      ))}
                    </select>
                  ) : (
                    <input
                      type="text"
                      required
                      value={formData.boothNumber}
                      onChange={(e) => setFormData({ ...formData, boothNumber: e.target.value })}
                      placeholder="Enter Booth Number"
                      style={{ width: "100%", padding: "8px 12px", fontSize: "13px", border: "1px solid #E2E8F0", borderRadius: "7px", outline: "none", boxSizing: "border-box" }}
                    />
                  )}
                </div>

                {/* Visitor Name */}
                <div>
                  <label style={{ fontSize: "12px", fontWeight: "700", color: "#334155", display: "block", marginBottom: "4px" }}>
                    Visitor Name <span style={{ color: "#EF4444" }}>*</span>
                  </label>
                  <input
                    type="text"
                    required
                    value={formData.visitorName}
                    onChange={(e) => setFormData({ ...formData, visitorName: e.target.value })}
                    placeholder="Full name of visitor"
                    style={{ width: "100%", padding: "8px 12px", fontSize: "13px", border: "1px solid #E2E8F0", borderRadius: "7px", outline: "none", boxSizing: "border-box" }}
                  />
                </div>

                {/* Contact & Date in 2 columns */}
                <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "10px" }}>
                  <div>
                    <label style={{ fontSize: "12px", fontWeight: "700", color: "#334155", display: "block", marginBottom: "4px" }}>
                      Contact Number
                    </label>
                    <input
                      type="text"
                      value={formData.contactNumber}
                      onChange={(e) => setFormData({ ...formData, contactNumber: e.target.value })}
                      placeholder="10-digit mobile"
                      style={{ width: "100%", padding: "8px 12px", fontSize: "13px", border: "1px solid #E2E8F0", borderRadius: "7px", outline: "none", boxSizing: "border-box" }}
                    />
                  </div>
                  <div>
                    <label style={{ fontSize: "12px", fontWeight: "700", color: "#334155", display: "block", marginBottom: "4px" }}>
                      Visit Date & Time
                    </label>
                    <input
                      type="datetime-local"
                      value={formData.visitDate}
                      onChange={(e) => setFormData({ ...formData, visitDate: e.target.value })}
                      style={{ width: "100%", padding: "8px 12px", fontSize: "13px", border: "1px solid #E2E8F0", borderRadius: "7px", outline: "none", boxSizing: "border-box" }}
                    />
                  </div>
                </div>

                {/* Address */}
                <div>
                  <label style={{ fontSize: "12px", fontWeight: "700", color: "#334155", display: "block", marginBottom: "4px" }}>
                    Address / Village
                  </label>
                  <input
                    type="text"
                    value={formData.address}
                    onChange={(e) => setFormData({ ...formData, address: e.target.value })}
                    placeholder="Residential address or locality"
                    style={{ width: "100%", padding: "8px 12px", fontSize: "13px", border: "1px solid #E2E8F0", borderRadius: "7px", outline: "none", boxSizing: "border-box" }}
                  />
                </div>

                {/* Purpose Category & Status in 2 columns */}
                <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "10px" }}>
                  <div>
                    <label style={{ fontSize: "12px", fontWeight: "700", color: "#334155", display: "block", marginBottom: "4px" }}>
                      Purpose Category
                    </label>
                    <select
                      value={formData.purposeCategory}
                      onChange={(e) => setFormData({ ...formData, purposeCategory: e.target.value })}
                      style={{ width: "100%", padding: "8px 10px", fontSize: "13px", border: "1px solid #E2E8F0", borderRadius: "7px", background: "#FFFFFF", outline: "none" }}
                    >
                      {PURPOSE_CATEGORIES.map((c) => <option key={c.key} value={c.key}>{c.label}</option>)}
                    </select>
                  </div>
                  <div>
                    <label style={{ fontSize: "12px", fontWeight: "700", color: "#334155", display: "block", marginBottom: "4px" }}>
                      Status
                    </label>
                    <select
                      value={formData.status}
                      onChange={(e) => setFormData({ ...formData, status: e.target.value })}
                      style={{ width: "100%", padding: "8px 10px", fontSize: "13px", border: "1px solid #E2E8F0", borderRadius: "7px", background: "#FFFFFF", outline: "none" }}
                    >
                      {STATUSES.map((st) => <option key={st} value={st}>{st}</option>)}
                    </select>
                  </div>
                </div>

                {/* Purpose of Visit */}
                <div>
                  <label style={{ fontSize: "12px", fontWeight: "700", color: "#334155", display: "block", marginBottom: "4px" }}>
                    Purpose of Visit / Grievance Details <span style={{ color: "#EF4444" }}>*</span>
                  </label>
                  <textarea
                    required
                    rows={3}
                    value={formData.purposeOfVisit}
                    onChange={(e) => setFormData({ ...formData, purposeOfVisit: e.target.value })}
                    placeholder="Details about what the visitor requested, work required, or issue presented…"
                    style={{ width: "100%", padding: "8px 12px", fontSize: "13px", border: "1px solid #E2E8F0", borderRadius: "7px", outline: "none", boxSizing: "border-box", resize: "vertical" }}
                  />
                </div>

                {/* Handled By Staff */}
                <div>
                  <label style={{ fontSize: "12px", fontWeight: "700", color: "#334155", display: "block", marginBottom: "4px" }}>
                    Handled By Staff / Official
                  </label>
                  <input
                    type="text"
                    value={formData.handledByStaff}
                    onChange={(e) => setFormData({ ...formData, handledByStaff: e.target.value })}
                    placeholder="Name of MLA / PA / office staff handling this visit"
                    style={{ width: "100%", padding: "8px 12px", fontSize: "13px", border: "1px solid #E2E8F0", borderRadius: "7px", outline: "none", boxSizing: "border-box" }}
                  />
                </div>

                {/* Remarks */}
                <div>
                  <label style={{ fontSize: "12px", fontWeight: "700", color: "#334155", display: "block", marginBottom: "4px" }}>
                    Remarks / Follow-up Notes
                  </label>
                  <textarea
                    rows={2}
                    value={formData.remarks}
                    onChange={(e) => setFormData({ ...formData, remarks: e.target.value })}
                    placeholder="Action decided or follow-up note…"
                    style={{ width: "100%", padding: "8px 12px", fontSize: "13px", border: "1px solid #E2E8F0", borderRadius: "7px", outline: "none", boxSizing: "border-box", resize: "vertical" }}
                  />
                </div>
              </div>

              {/* Form Footer */}
              <div style={{ padding: "14px 20px", borderTop: "1px solid #F1F5F9", display: "flex", justifyContent: "flex-end", gap: "8px" }}>
                <button
                  type="button"
                  onClick={() => { setShowAddModal(false); setEditItem(null); }}
                  style={{ background: "#F1F5F9", color: "#64748B", border: "none", borderRadius: "7px", padding: "8px 16px", fontSize: "13px", fontWeight: "600", cursor: "pointer" }}
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={saving}
                  style={{ background: "#0D9488", color: "#FFFFFF", border: "none", borderRadius: "7px", padding: "8px 18px", fontSize: "13px", fontWeight: "700", cursor: "pointer", opacity: saving ? 0.6 : 1 }}
                >
                  {saving ? "Saving…" : editItem ? "Update Record" : "Save Log"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* ── Delete Confirmation Modal ── */}
      {deleteId && (
        <div style={{ position: "fixed", inset: 0, background: "rgba(0,0,0,0.5)", zIndex: 1200, display: "flex", alignItems: "center", justifyContent: "center", padding: "16px" }} onClick={() => setDeleteId(null)}>
          <div style={{ background: "#FFFFFF", borderRadius: "12px", padding: "20px", maxWidth: "400px", width: "100%", boxShadow: "0 20px 60px rgba(0,0,0,0.2)" }} onClick={(e) => e.stopPropagation()}>
            <h4 style={{ margin: "0 0 8px", fontSize: "16px", fontWeight: "700", color: "#0F172A" }}>Delete Visitor Record?</h4>
            <p style={{ margin: "0 0 16px", fontSize: "13px", color: "#64748B" }}>
              Are you sure you want to delete this visitor record? This action cannot be undone.
            </p>
            <div style={{ display: "flex", justifyContent: "flex-end", gap: "8px" }}>
              <button onClick={() => setDeleteId(null)} style={{ background: "#F1F5F9", color: "#64748B", border: "none", borderRadius: "7px", padding: "7px 14px", fontSize: "12.5px", fontWeight: "600", cursor: "pointer" }}>Cancel</button>
              <button onClick={handleConfirmDelete} style={{ background: "#DC2626", color: "#FFFFFF", border: "none", borderRadius: "7px", padding: "7px 16px", fontSize: "12.5px", fontWeight: "700", cursor: "pointer" }}>Delete</button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
