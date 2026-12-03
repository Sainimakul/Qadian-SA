"use client";

import React, { useState, useEffect, useCallback, useRef } from "react";
import { doLettersApi } from "@/lib/api";
import { BASE_URL } from "@/lib/api/config";
import { toast } from "react-toastify";
import {
  Mail, Search, RefreshCw, Plus, Edit2, Trash2,
  X, Calendar, Paperclip, ExternalLink, Eye,
  Check, FileText, UploadCloud, ChevronLeft, ChevronRight,
  Stamp, AlertCircle, Building2
} from "lucide-react";

const STATUSES = ["Pending", "Issued", "Under Process", "Completed", "Rejected"];

const formatFileSize = (bytes) => {
  if (!bytes || bytes === 0) return "0 B";
  const k = 1024;
  const sizes = ["B", "KB", "MB", "GB"];
  const i = Math.floor(Math.log(bytes) / Math.log(k));
  return parseFloat((bytes / Math.pow(k, i)).toFixed(1)) + " " + sizes[i];
};

const getFileUrl = (url) => {
  if (!url) return "";
  if (url.startsWith("http://") || url.startsWith("https://")) return url;
  const base = (BASE_URL || "").replace(/\/$/, "");
  const path = url.startsWith("/") ? url : `/${url}`;
  return `${base}${path}`;
};

const isImageUrl = (url) => {
  if (!url) return false;
  return /\.(jpg|jpeg|png|webp|gif|svg)(\?.*)?$/i.test(url);
};

export default function LocalityDoLettersSection({ locality, booths = [], onCountChange }) {
  const localityId = locality?.id;
  const localityName = locality?.name || "";

  // Data
  const [letters, setLetters] = useState([]);
  const [totalCount, setTotalCount] = useState(0);
  const [stats, setStats] = useState(null);
  const [loading, setLoading] = useState(true);

  // Filters
  const [selectedBoothFilter, setSelectedBoothFilter] = useState("");
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState("");
  const [stampFilter, setStampFilter] = useState("");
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
    doNumber: "",
    beneficiaryName: "",
    boothId: booths[0]?.id || "",
    boothNumber: booths[0]?.boothNumber ? `Booth Number ${booths[0].boothNumber}` : "",
    localityName: localityName || "",
    date: new Date().toISOString().slice(0, 10),
    addressedTo: "",
    department: "",
    subject: "",
    status: "Pending",
    hasStamp: false,
    stampInfo: "",
    documentUrl: "",
    originalFileName: "",
    remarks: "",
  };
  const [formData, setFormData] = useState(initialForm);
  const [selectedFile, setSelectedFile] = useState(null);
  const fileInputRef = useRef(null);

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
        hasStamp: stampFilter !== "" ? stampFilter : undefined,
      };

      const [res, statsRes] = await Promise.all([
        doLettersApi.list(params),
        doLettersApi.stats({
          localityId,
          localityName,
          boothId: selectedBoothFilter || undefined,
        }).catch(() => null),
      ]);

      if (res?.success && res?.data) {
        const list = res.data.letters || [];
        const count = res.data.total || 0;
        setLetters(list);
        setTotalCount(count);
        if (!selectedBoothFilter && onCountChange) onCountChange(count);
      }
      if (statsRes?.success && statsRes?.data) {
        setStats(statsRes.data);
      }
    } catch (err) {
      console.error("Failed to load locality DO letters:", err);
      toast.error(err?.message || "Failed to load DO letters");
    } finally {
      setLoading(false);
    }
  }, [localityId, localityName, selectedBoothFilter, page, limit, search, statusFilter, stampFilter, onCountChange]);

  useEffect(() => {
    fetchData();
  }, [fetchData]);

  const handleOpenAdd = () => {
    const defaultBooth = (selectedBoothFilter && booths.find(b => String(b.id) === String(selectedBoothFilter))) || booths[0] || null;
    setFormData({
      ...initialForm,
      localityName: localityName || "",
      boothId: defaultBooth?.id || "",
      boothNumber: defaultBooth?.boothNumber ? `Booth Number ${defaultBooth.boothNumber}` : "",
      date: new Date().toISOString().slice(0, 10),
    });
    setSelectedFile(null);
    setShowAddModal(true);
  };

  const handleOpenEdit = (item, e) => {
    if (e) e.stopPropagation();
    setEditItem(item);
    setFormData({
      doNumber: item.doNumber || "",
      beneficiaryName: item.beneficiaryName || "",
      boothId: item.boothId || "",
      boothNumber: item.boothNumber || "",
      localityName: item.localityName || localityName || "",
      date: item.date || new Date().toISOString().slice(0, 10),
      addressedTo: item.addressedTo || "",
      department: item.department || "",
      subject: item.subject || "",
      status: item.status || "Pending",
      hasStamp: Boolean(item.hasStamp),
      stampInfo: item.stampInfo || "",
      documentUrl: item.documentUrl || "",
      originalFileName: item.originalFileName || "",
      remarks: item.remarks || "",
    });
    setSelectedFile(null);
  };

  const handleFileChange = (file) => {
    if (!file) return;
    const MAX_SIZE = 10 * 1024 * 1024;
    if (file.size > MAX_SIZE) {
      toast.warn("File is too large. Maximum size is 10MB.");
      return;
    }
    const isImage = file.type?.startsWith("image/");
    const isPdf = file.type === "application/pdf" || file.name.toLowerCase().endsWith(".pdf");
    if (!isImage && !isPdf) {
      toast.warn("Please upload a PDF document or an image file (PNG, JPG, WEBP).");
      return;
    }
    setSelectedFile(file);
  };

  const handleSaveAdd = async (e) => {
    e.preventDefault();
    if (!formData.doNumber.trim()) {
      toast.warn("DO Number is required");
      return;
    }
    if (!formData.beneficiaryName.trim()) {
      toast.warn("Beneficiary Name is required");
      return;
    }
    if (!formData.boothNumber) {
      toast.warn("Please select a Booth");
      return;
    }

    setSaving(true);
    try {
      const data = new FormData();
      Object.entries(formData).forEach(([k, v]) => {
        if (v !== undefined && v !== null) data.append(k, String(v));
      });
      if (selectedFile) {
        data.append("file", selectedFile);
      }

      const res = await doLettersApi.create(data);
      if (res?.success) {
        toast.success("DO Letter recorded successfully");
        setShowAddModal(false);
        setSelectedFile(null);
        fetchData();
      } else {
        toast.error(res?.message || "Failed to create DO letter");
      }
    } catch (err) {
      toast.error(err?.message || "Server error");
    } finally {
      setSaving(false);
    }
  };

  const handleSaveEdit = async (e) => {
    e.preventDefault();
    if (!formData.doNumber.trim()) {
      toast.warn("DO Number is required");
      return;
    }
    setSaving(true);
    try {
      const data = new FormData();
      Object.entries(formData).forEach(([k, v]) => {
        if (v !== undefined && v !== null) data.append(k, String(v));
      });
      if (selectedFile) {
        data.append("file", selectedFile);
      }

      const res = await doLettersApi.update(editItem.id, data);
      if (res?.success) {
        toast.success("DO Letter updated successfully");
        setEditItem(null);
        setSelectedFile(null);
        if (detailItem?.id === editItem.id) {
          setDetailItem(res.data?.letter || { ...detailItem, ...formData });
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
      const res = await doLettersApi.delete(deleteId);
      if (res?.success) {
        toast.success("DO Letter deleted successfully");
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
      case "Issued":       return { bg: "#E0F2FE", text: "#0284C7" };
      case "Under Process":return { bg: "#FEF3C7", text: "#B45309" };
      case "Rejected":     return { bg: "#FEE2E2", text: "#DC2626" };
      default:             return { bg: "#F1F5F9", text: "#64748B" };
    }
  };

  return (
    <div style={{ display: "flex", flexDirection: "column", gap: "16px" }}>
      {/* ── Summary Stats Cards ── */}
      <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(180px, 1fr))", gap: "12px" }}>
        <div style={{ background: "#FFFFFF", borderRadius: "10px", padding: "14px 18px", border: "1px solid #E8EDF2", borderLeft: "4px solid #D97706" }}>
          <div style={{ fontSize: "11px", fontWeight: "700", color: "#64748B", textTransform: "uppercase" }}>Total Letters</div>
          <div style={{ fontSize: "22px", fontWeight: "800", color: "#0F172A", marginTop: "4px" }}>
            {stats?.total !== undefined ? stats.total : totalCount}
          </div>
          <div style={{ fontSize: "11px", color: "#94A3B8", marginTop: "2px" }}>Across {localityName || "locality"}</div>
        </div>

        <div style={{ background: "#FFFFFF", borderRadius: "10px", padding: "14px 18px", border: "1px solid #E8EDF2", borderLeft: "4px solid #059669" }}>
          <div style={{ fontSize: "11px", fontWeight: "700", color: "#64748B", textTransform: "uppercase" }}>Stamped Letters</div>
          <div style={{ fontSize: "22px", fontWeight: "800", color: "#059669", marginTop: "4px" }}>
            {stats?.stamped !== undefined ? stats.stamped : letters.filter(l => l.hasStamp).length}
          </div>
          <div style={{ fontSize: "11px", color: "#94A3B8", marginTop: "2px" }}>With official stamp</div>
        </div>

        <div style={{ background: "#FFFFFF", borderRadius: "10px", padding: "14px 18px", border: "1px solid #E8EDF2", borderLeft: "4px solid #F59E0B" }}>
          <div style={{ fontSize: "11px", fontWeight: "700", color: "#64748B", textTransform: "uppercase" }}>Pending</div>
          <div style={{ fontSize: "22px", fontWeight: "800", color: "#F59E0B", marginTop: "4px" }}>
            {stats?.byStatus?.pending !== undefined ? stats.byStatus.pending : letters.filter(l => l.status === "Pending").length}
          </div>
          <div style={{ fontSize: "11px", color: "#94A3B8", marginTop: "2px" }}>Awaiting issue</div>
        </div>

        <div style={{ background: "#FFFFFF", borderRadius: "10px", padding: "14px 18px", border: "1px solid #E8EDF2", borderLeft: "4px solid #2563EB" }}>
          <div style={{ fontSize: "11px", fontWeight: "700", color: "#64748B", textTransform: "uppercase" }}>Issued / In Process</div>
          <div style={{ fontSize: "22px", fontWeight: "800", color: "#2563EB", marginTop: "4px" }}>
            {stats?.byStatus?.issued !== undefined ? (stats.byStatus.issued + (stats.byStatus.underProcess || 0)) : letters.filter(l => l.status === "Issued" || l.status === "Under Process").length}
          </div>
          <div style={{ fontSize: "11px", color: "#94A3B8", marginTop: "2px" }}>Active in department</div>
        </div>

        <div style={{ background: "#FFFFFF", borderRadius: "10px", padding: "14px 18px", border: "1px solid #E8EDF2", borderLeft: "4px solid #10B981" }}>
          <div style={{ fontSize: "11px", fontWeight: "700", color: "#64748B", textTransform: "uppercase" }}>Completed</div>
          <div style={{ fontSize: "22px", fontWeight: "800", color: "#10B981", marginTop: "4px" }}>
            {stats?.byStatus?.completed !== undefined ? stats.byStatus.completed : letters.filter(l => l.status === "Completed").length}
          </div>
          <div style={{ fontSize: "11px", color: "#94A3B8", marginTop: "2px" }}>Resolution reached</div>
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
                placeholder="Search DO #, applicant, subject…"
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
              value={stampFilter}
              onChange={(e) => { setStampFilter(e.target.value); setPage(1); }}
              style={{ padding: "7px 10px", fontSize: "12px", border: "1px solid #E2E8F0", borderRadius: "7px", background: "#FFFFFF", outline: "none" }}
            >
              <option value="">All Stamp States</option>
              <option value="true">Stamped</option>
              <option value="false">Unstamped</option>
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
              background: "#D97706",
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
            <Plus size={14} /> Add DO Letter
          </button>
        </div>

        {/* Content */}
        {loading ? (
          <div style={{ padding: "48px", textAlign: "center", color: "#64748B" }}>
            <RefreshCw style={{ width: "22px", height: "22px", animation: "spin 1s linear infinite", margin: "0 auto 8px" }} />
            <div style={{ fontSize: "13px" }}>Loading DO letters for {localityName}…</div>
          </div>
        ) : letters.length === 0 ? (
          <div style={{ padding: "50px 20px", textAlign: "center", color: "#94A3B8" }}>
            <Mail style={{ width: "36px", height: "36px", color: "#CBD5E1", margin: "0 auto 8px" }} />
            <div style={{ fontSize: "14px", fontWeight: "700", color: "#0F172A" }}>No DO letters found in {localityName}</div>
            <p style={{ fontSize: "12px", color: "#64748B", margin: "4px 0 14px" }}>
              {search || statusFilter || stampFilter || selectedBoothFilter ? "Try adjusting the filters above." : "Record official DO letters for beneficiaries from this locality."}
            </p>
            <button
              onClick={handleOpenAdd}
              style={{ background: "#FEF3C7", color: "#D97706", border: "1px solid #FDE68A", borderRadius: "7px", padding: "6px 14px", fontSize: "12px", fontWeight: "700", cursor: "pointer" }}
            >
              + Add First DO Letter
            </button>
          </div>
        ) : (
          <div style={{ overflowX: "auto" }}>
            <table style={{ width: "100%", borderCollapse: "collapse" }}>
              <thead>
                <tr style={{ background: "#F8FAFC", borderBottom: "1px solid #E8EDF2" }}>
                  {["Booth", "DO Number", "Beneficiary Name", "Department / Addressed To", "Date", "Document", "Status", "Actions"].map((h) => (
                    <th key={h} style={{ padding: "10px 14px", textAlign: "left", fontSize: "11.5px", fontWeight: "700", color: "#64748B", whiteSpace: "nowrap" }}>
                      {h}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {letters.map((item, idx) => {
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
                      onMouseEnter={(e) => { e.currentTarget.style.background = "#FFFBEB"; }}
                      onMouseLeave={(e) => { e.currentTarget.style.background = idx % 2 === 0 ? "#FFFFFF" : "#FAFBFC"; }}
                    >
                      {/* Booth Badge */}
                      <td style={{ padding: "11px 14px", whiteSpace: "nowrap" }}>
                        <span style={{ display: "inline-flex", alignItems: "center", gap: "3px", background: "#FEF3C7", color: "#D97706", padding: "2px 7px", borderRadius: "5px", fontSize: "11px", fontWeight: "700", border: "1px solid #FDE68A" }}>
                          <Building2 size={11} />
                          <span>#{item.boothNumber?.replace(/\D/g, "") || item.boothNumber || "—"}</span>
                        </span>
                      </td>

                      {/* DO Number & Stamp */}
                      <td style={{ padding: "11px 14px" }}>
                        <div style={{ display: "flex", alignItems: "center", gap: "8px" }}>
                          <span style={{ fontSize: "13px", fontWeight: "800", color: "#0F172A" }}>
                            #{item.doNumber}
                          </span>
                          {item.hasStamp ? (
                            <span style={{ display: "inline-flex", alignItems: "center", gap: "2px", background: "#DCFCE7", color: "#15803D", fontSize: "10px", fontWeight: "700", padding: "1px 5px", borderRadius: "4px" }}>
                              <Check size={10} /> Stamped
                            </span>
                          ) : (
                            <span style={{ background: "#F1F5F9", color: "#94A3B8", fontSize: "10px", fontWeight: "600", padding: "1px 5px", borderRadius: "4px" }}>
                              Unstamped
                            </span>
                          )}
                        </div>
                      </td>

                      {/* Beneficiary */}
                      <td style={{ padding: "11px 14px" }}>
                        <div style={{ fontSize: "13px", fontWeight: "700", color: "#0F172A" }}>{item.beneficiaryName}</div>
                        {item.subject && (
                          <div style={{ fontSize: "11px", color: "#64748B", maxWidth: "220px", overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>
                            {item.subject}
                          </div>
                        )}
                      </td>

                      {/* Department / Addressed To */}
                      <td style={{ padding: "11px 14px", fontSize: "12px", color: "#334155" }}>
                        <div>{item.department || item.addressedTo || "—"}</div>
                        {item.department && item.addressedTo && (
                          <div style={{ fontSize: "11px", color: "#94A3B8" }}>{item.addressedTo}</div>
                        )}
                      </td>

                      {/* Date */}
                      <td style={{ padding: "11px 14px", fontSize: "12px", color: "#64748B", whiteSpace: "nowrap" }}>
                        {item.date || "—"}
                      </td>

                      {/* Document Attachment */}
                      <td style={{ padding: "11px 14px", whiteSpace: "nowrap" }}>
                        {item.documentUrl ? (
                          <a
                            href={getFileUrl(item.documentUrl)}
                            target="_blank"
                            rel="noreferrer"
                            onClick={(e) => e.stopPropagation()}
                            style={{ display: "inline-flex", alignItems: "center", gap: "4px", color: "#2563EB", fontSize: "12px", fontWeight: "600", textDecoration: "none" }}
                          >
                            <Paperclip size={12} />
                            <span>View File</span>
                          </a>
                        ) : (
                          <span style={{ fontSize: "11px", color: "#94A3B8" }}>None</span>
                        )}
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
          <div style={{ background: "#FFFFFF", borderRadius: "14px", width: "100%", maxWidth: "600px", maxHeight: "90vh", overflowY: "auto", boxShadow: "0 20px 60px rgba(0,0,0,0.2)" }} onClick={(e) => e.stopPropagation()}>
            <div style={{ padding: "16px 20px", borderBottom: "1px solid #F1F5F9", display: "flex", justifyContent: "space-between", alignItems: "center" }}>
              <div style={{ display: "flex", alignItems: "center", gap: "10px" }}>
                <div style={{ width: "36px", height: "36px", borderRadius: "50%", background: "#FEF3C7", color: "#D97706", display: "flex", alignItems: "center", justifyContent: "center" }}>
                  <Mail size={18} />
                </div>
                <div>
                  <h3 style={{ margin: 0, fontSize: "16px", fontWeight: "800", color: "#0F172A" }}>DO #{detailItem.doNumber}</h3>
                  <div style={{ fontSize: "12px", color: "#64748B" }}>Beneficiary: {detailItem.beneficiaryName} · {itemBoothText(detailItem, localityName)}</div>
                </div>
              </div>
              <button onClick={() => setDetailItem(null)} style={{ background: "none", border: "none", cursor: "pointer", color: "#94A3B8" }}><X size={18} /></button>
            </div>

            <div style={{ padding: "20px" }}>
              <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "12px", marginBottom: "16px" }}>
                <div style={{ background: "#F8FAFC", padding: "10px 12px", borderRadius: "8px" }}>
                  <div style={{ fontSize: "11px", color: "#94A3B8", fontWeight: "600" }}>BOOTH / LOCALITY</div>
                  <div style={{ fontSize: "13px", fontWeight: "700", color: "#0F172A", marginTop: "3px" }}>{itemBoothText(detailItem, localityName)}</div>
                </div>
                <div style={{ background: "#F8FAFC", padding: "10px 12px", borderRadius: "8px" }}>
                  <div style={{ fontSize: "11px", color: "#94A3B8", fontWeight: "600" }}>STATUS</div>
                  <div style={{ fontSize: "13px", fontWeight: "700", color: "#0F172A", marginTop: "3px" }}>{detailItem.status}</div>
                </div>
                <div style={{ background: "#F8FAFC", padding: "10px 12px", borderRadius: "8px" }}>
                  <div style={{ fontSize: "11px", color: "#94A3B8", fontWeight: "600" }}>DEPARTMENT / AUTHORITY</div>
                  <div style={{ fontSize: "13px", fontWeight: "700", color: "#0F172A", marginTop: "3px" }}>{detailItem.department || "—"}</div>
                </div>
                <div style={{ background: "#F8FAFC", padding: "10px 12px", borderRadius: "8px" }}>
                  <div style={{ fontSize: "11px", color: "#94A3B8", fontWeight: "600" }}>LETTER DATE</div>
                  <div style={{ fontSize: "13px", fontWeight: "700", color: "#0F172A", marginTop: "3px" }}>{detailItem.date || "—"}</div>
                </div>
              </div>

              {/* Stamp Info */}
              <div style={{ background: detailItem.hasStamp ? "#DCFCE7" : "#F8FAFC", padding: "12px", borderRadius: "8px", marginBottom: "16px", border: detailItem.hasStamp ? "1px solid #BBF7D0" : "1px solid #E2E8F0" }}>
                <div style={{ display: "flex", alignItems: "center", gap: "6px" }}>
                  <Stamp size={14} color={detailItem.hasStamp ? "#15803D" : "#94A3B8"} />
                  <span style={{ fontSize: "12.5px", fontWeight: "700", color: detailItem.hasStamp ? "#15803D" : "#64748B" }}>
                    {detailItem.hasStamp ? "Official Stamp Applied" : "No Stamp Applied"}
                  </span>
                </div>
                {detailItem.stampInfo && (
                  <div style={{ fontSize: "12px", color: "#166534", marginTop: "4px" }}>{detailItem.stampInfo}</div>
                )}
              </div>

              {detailItem.subject && (
                <div style={{ background: "#F8FAFC", padding: "12px", borderRadius: "8px", marginBottom: "16px" }}>
                  <div style={{ fontSize: "11px", color: "#94A3B8", fontWeight: "600", marginBottom: "4px" }}>SUBJECT / PURPOSE</div>
                  <div style={{ fontSize: "13px", color: "#334155", lineHeight: 1.5 }}>{detailItem.subject}</div>
                </div>
              )}

              {detailItem.remarks && (
                <div style={{ background: "#F8FAFC", padding: "12px", borderRadius: "8px", marginBottom: "16px" }}>
                  <div style={{ fontSize: "11px", color: "#94A3B8", fontWeight: "600", marginBottom: "4px" }}>REMARKS</div>
                  <div style={{ fontSize: "13px", color: "#334155", lineHeight: 1.5 }}>{detailItem.remarks}</div>
                </div>
              )}

              {detailItem.documentUrl && (
                <div style={{ border: "1px solid #E2E8F0", borderRadius: "8px", padding: "14px", marginBottom: "16px" }}>
                  <div style={{ fontSize: "12px", fontWeight: "700", color: "#0F172A", marginBottom: "10px", display: "flex", justifyContent: "space-between", alignItems: "center" }}>
                    <span>Attached Document</span>
                    <a
                      href={getFileUrl(detailItem.documentUrl)}
                      target="_blank"
                      rel="noreferrer"
                      style={{ fontSize: "12px", color: "#2563EB", fontWeight: "600", textDecoration: "none", display: "flex", alignItems: "center", gap: "4px" }}
                    >
                      <ExternalLink size={12} /> Open in new tab
                    </a>
                  </div>
                  {isImageUrl(detailItem.documentUrl) ? (
                    <div style={{ maxHeight: "300px", overflow: "hidden", borderRadius: "6px", display: "flex", justifyContent: "center", background: "#F8FAFC" }}>
                      <img
                        src={getFileUrl(detailItem.documentUrl)}
                        alt="DO Letter Document"
                        style={{ maxWidth: "100%", maxHeight: "300px", objectFit: "contain" }}
                      />
                    </div>
                  ) : (
                    <div style={{ padding: "20px", background: "#F8FAFC", borderRadius: "6px", textAlign: "center" }}>
                      <FileText size={32} color="#D97706" style={{ margin: "0 auto 8px" }} />
                      <div style={{ fontSize: "13px", fontWeight: "600", color: "#0F172A" }}>{detailItem.originalFileName || "PDF Document"}</div>
                    </div>
                  )}
                </div>
              )}

              <div style={{ display: "flex", justifyContent: "flex-end", gap: "8px" }}>
                <button
                  onClick={() => { const it = detailItem; setDetailItem(null); handleOpenEdit(it); }}
                  style={{ background: "#2563EB", color: "#FFFFFF", border: "none", borderRadius: "7px", padding: "8px 16px", fontSize: "12.5px", fontWeight: "700", cursor: "pointer", display: "flex", alignItems: "center", gap: "5px" }}
                >
                  <Edit2 size={13} /> Edit DO Letter
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* ── Add / Edit Modal ── */}
      {(showAddModal || editItem) && (
        <div style={{ position: "fixed", inset: 0, background: "rgba(0,0,0,0.5)", zIndex: 1100, display: "flex", alignItems: "center", justifyContent: "center", padding: "16px" }} onClick={() => { setShowAddModal(false); setEditItem(null); }}>
          <div style={{ background: "#FFFFFF", borderRadius: "14px", width: "100%", maxWidth: "620px", maxHeight: "90vh", overflowY: "auto", boxShadow: "0 20px 60px rgba(0,0,0,0.2)" }} onClick={(e) => e.stopPropagation()}>
            <form onSubmit={editItem ? handleSaveEdit : handleSaveAdd}>
              <div style={{ padding: "16px 20px", borderBottom: "1px solid #F1F5F9", display: "flex", justifyContent: "space-between", alignItems: "center" }}>
                <div>
                  <h3 style={{ margin: 0, fontSize: "16px", fontWeight: "800", color: "#0F172A" }}>
                    {editItem ? "Edit DO Letter" : "Add DO Letter"}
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
                          boothNumber: b?.boothNumber ? `Booth Number ${b.boothNumber}` : "",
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

                {/* DO Number & Beneficiary */}
                <div style={{ display: "grid", gridTemplateColumns: "1fr 1.4fr", gap: "10px" }}>
                  <div>
                    <label style={{ fontSize: "12px", fontWeight: "700", color: "#334155", display: "block", marginBottom: "4px" }}>
                      DO Number <span style={{ color: "#EF4444" }}>*</span>
                    </label>
                    <input
                      type="text"
                      required
                      value={formData.doNumber}
                      onChange={(e) => setFormData({ ...formData, doNumber: e.target.value })}
                      placeholder="e.g. 104"
                      style={{ width: "100%", padding: "8px 12px", fontSize: "13px", border: "1px solid #E2E8F0", borderRadius: "7px", outline: "none", boxSizing: "border-box" }}
                    />
                  </div>
                  <div>
                    <label style={{ fontSize: "12px", fontWeight: "700", color: "#334155", display: "block", marginBottom: "4px" }}>
                      Beneficiary / Applicant <span style={{ color: "#EF4444" }}>*</span>
                    </label>
                    <input
                      type="text"
                      required
                      value={formData.beneficiaryName}
                      onChange={(e) => setFormData({ ...formData, beneficiaryName: e.target.value })}
                      placeholder="Applicant full name"
                      style={{ width: "100%", padding: "8px 12px", fontSize: "13px", border: "1px solid #E2E8F0", borderRadius: "7px", outline: "none", boxSizing: "border-box" }}
                    />
                  </div>
                </div>

                {/* Date & Department */}
                <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "10px" }}>
                  <div>
                    <label style={{ fontSize: "12px", fontWeight: "700", color: "#334155", display: "block", marginBottom: "4px" }}>
                      Letter Date
                    </label>
                    <input
                      type="date"
                      value={formData.date}
                      onChange={(e) => setFormData({ ...formData, date: e.target.value })}
                      style={{ width: "100%", padding: "8px 12px", fontSize: "13px", border: "1px solid #E2E8F0", borderRadius: "7px", outline: "none", boxSizing: "border-box" }}
                    />
                  </div>
                  <div>
                    <label style={{ fontSize: "12px", fontWeight: "700", color: "#334155", display: "block", marginBottom: "4px" }}>
                      Department
                    </label>
                    <input
                      type="text"
                      value={formData.department}
                      onChange={(e) => setFormData({ ...formData, department: e.target.value })}
                      placeholder="e.g. Health, Electricity, Police"
                      style={{ width: "100%", padding: "8px 12px", fontSize: "13px", border: "1px solid #E2E8F0", borderRadius: "7px", outline: "none", boxSizing: "border-box" }}
                    />
                  </div>
                </div>

                {/* Addressed To & Status */}
                <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "10px" }}>
                  <div>
                    <label style={{ fontSize: "12px", fontWeight: "700", color: "#334155", display: "block", marginBottom: "4px" }}>
                      Addressed To (Official)
                    </label>
                    <input
                      type="text"
                      value={formData.addressedTo}
                      onChange={(e) => setFormData({ ...formData, addressedTo: e.target.value })}
                      placeholder="e.g. Deputy Commissioner"
                      style={{ width: "100%", padding: "8px 12px", fontSize: "13px", border: "1px solid #E2E8F0", borderRadius: "7px", outline: "none", boxSizing: "border-box" }}
                    />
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

                {/* Stamp Checkbox & Stamp Info */}
                <div style={{ background: "#F8FAFC", padding: "12px", borderRadius: "8px", border: "1px solid #E2E8F0" }}>
                  <label style={{ display: "flex", alignItems: "center", gap: "8px", fontSize: "13px", fontWeight: "700", color: "#0F172A", cursor: "pointer" }}>
                    <input
                      type="checkbox"
                      checked={formData.hasStamp}
                      onChange={(e) => setFormData({ ...formData, hasStamp: e.target.checked })}
                      style={{ width: "16px", height: "16px", cursor: "pointer" }}
                    />
                    <span>Has Official Stamp Applied</span>
                  </label>
                  {formData.hasStamp && (
                    <input
                      type="text"
                      value={formData.stampInfo}
                      onChange={(e) => setFormData({ ...formData, stampInfo: e.target.value })}
                      placeholder="Stamp details (e.g. Stamped by MLA Office / DC Office)"
                      style={{ width: "100%", marginTop: "8px", padding: "7px 10px", fontSize: "12.5px", border: "1px solid #E2E8F0", borderRadius: "6px", outline: "none", boxSizing: "border-box" }}
                    />
                  )}
                </div>

                {/* Subject */}
                <div>
                  <label style={{ fontSize: "12px", fontWeight: "700", color: "#334155", display: "block", marginBottom: "4px" }}>
                    Subject / Description
                  </label>
                  <textarea
                    rows={2}
                    value={formData.subject}
                    onChange={(e) => setFormData({ ...formData, subject: e.target.value })}
                    placeholder="Brief description of the request / letter purpose"
                    style={{ width: "100%", padding: "8px 12px", fontSize: "13px", border: "1px solid #E2E8F0", borderRadius: "7px", outline: "none", boxSizing: "border-box", resize: "vertical" }}
                  />
                </div>

                {/* File Attachment */}
                <div>
                  <label style={{ fontSize: "12px", fontWeight: "700", color: "#334155", display: "block", marginBottom: "4px" }}>
                    Attach Letter Document (PDF / Image)
                  </label>
                  <input
                    type="file"
                    ref={fileInputRef}
                    accept="image/*,application/pdf"
                    onChange={(e) => handleFileChange(e.target.files?.[0])}
                    style={{ display: "none" }}
                  />
                  <div
                    onClick={() => fileInputRef.current?.click()}
                    style={{
                      border: "2px dashed #CBD5E1",
                      borderRadius: "8px",
                      padding: "16px",
                      textAlign: "center",
                      cursor: "pointer",
                      background: "#F8FAFC",
                    }}
                  >
                    <UploadCloud size={24} color="#D97706" style={{ margin: "0 auto 4px" }} />
                    <div style={{ fontSize: "12.5px", fontWeight: "600", color: "#0F172A" }}>
                      {selectedFile ? selectedFile.name : formData.originalFileName || "Click to upload document file"}
                    </div>
                    <div style={{ fontSize: "11px", color: "#94A3B8" }}>
                      {selectedFile ? formatFileSize(selectedFile.size) : "PDF, JPG, PNG up to 10MB"}
                    </div>
                  </div>
                </div>

                {/* Remarks */}
                <div>
                  <label style={{ fontSize: "12px", fontWeight: "700", color: "#334155", display: "block", marginBottom: "4px" }}>
                    Remarks
                  </label>
                  <input
                    type="text"
                    value={formData.remarks}
                    onChange={(e) => setFormData({ ...formData, remarks: e.target.value })}
                    placeholder="Internal remarks or tracking notes"
                    style={{ width: "100%", padding: "8px 12px", fontSize: "13px", border: "1px solid #E2E8F0", borderRadius: "7px", outline: "none", boxSizing: "border-box" }}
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
                  style={{ background: "#D97706", color: "#FFFFFF", border: "none", borderRadius: "7px", padding: "8px 18px", fontSize: "13px", fontWeight: "700", cursor: "pointer", opacity: saving ? 0.6 : 1 }}
                >
                  {saving ? "Saving…" : editItem ? "Update DO Letter" : "Save DO Letter"}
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
            <h4 style={{ margin: "0 0 8px", fontSize: "16px", fontWeight: "700", color: "#0F172A" }}>Delete DO Letter?</h4>
            <p style={{ margin: "0 0 16px", fontSize: "13px", color: "#64748B" }}>
              Are you sure you want to delete this DO Letter? This action cannot be undone.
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

function itemBoothText(item, locName) {
  const b = item.boothNumber?.replace(/\D/g, "") || item.boothNumber;
  if (b) return `Booth #${b} · ${locName || item.localityName || ""}`;
  return locName || item.localityName || "—";
}
