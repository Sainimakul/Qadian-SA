"use client";

import React, { useState, useEffect, useCallback, useMemo, useRef } from "react";
import { useLanguage } from "@/context/LanguageContext";
import { doLettersApi, boothsApi } from "@/lib/api";
import { BASE_URL } from "@/lib/api/config";
import { toast } from "react-toastify";
import {
  Mail, Search, Filter, RefreshCw, Plus, Edit2, Trash2,
  ChevronRight, X, Check, AlertCircle, FileText, CheckCircle2,
  Clock, Paperclip, ExternalLink, Calendar, Building, Stamp,
  UploadCloud, Image as ImageIcon, Eye, MapPin, Lock, CheckCircle
} from "lucide-react";
import SearchableSelect from "@/components/ui/SearchableSelect";

const STATUSES = ["Pending", "Issued", "Under Process", "Completed", "Rejected"];

// Helper functions for file attachments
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

const getFileNameFromUrl = (url) => {
  if (!url) return "Attached Document";
  try {
    const parts = url.split("/");
    const last = parts[parts.length - 1];
    return decodeURIComponent(last.split("?")[0]) || "Attached Document";
  } catch {
    return "Attached Document";
  }
};

const isImageUrl = (url) => {
  if (!url) return false;
  return /\.(jpg|jpeg|png|webp|gif|svg)(\?.*)?$/i.test(url);
};

const isPdfUrl = (url) => {
  if (!url) return false;
  return /\.pdf(\?.*)?$/i.test(url);
};

export default function DoLettersPage() {
  const { t } = useLanguage();

  // Data state
  const [letters, setLetters] = useState([]);
  const [totalCount, setTotalCount] = useState(0);
  const [stats, setStats] = useState(null);
  const [loading, setLoading] = useState(true);
  const [booths, setBooths] = useState([]);
  const [localities, setLocalities] = useState([]);

  // Filters
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState("");
  const [stampFilter, setStampFilter] = useState("");
  const [page, setPage] = useState(1);
  const limit = 20;

  // Modals
  const [detailItem, setDetailItem] = useState(null);
  const [editItem, setEditItem] = useState(null);
  const [showAddModal, setShowAddModal] = useState(false);
  const [deleteId, setDeleteId] = useState(null);
  const [saving, setSaving] = useState(false);

  // Form states
  const [formData, setFormData] = useState({
    doNumber: "",
    beneficiaryName: "",
    boothId: "",
    boothNumber: "",
    localityId: "",
    localityName: "",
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
  });
  const [selectedFile, setSelectedFile] = useState(null);
  const [filePreviewUrl, setFilePreviewUrl] = useState(null);
  const [isDragging, setIsDragging] = useState(false);
  const fileInputRef = useRef(null);

  // Preview cleanup for selected image
  useEffect(() => {
    if (!selectedFile) {
      setFilePreviewUrl(null);
      return;
    }
    if (selectedFile.type?.startsWith("image/")) {
      const url = URL.createObjectURL(selectedFile);
      setFilePreviewUrl(url);
      return () => URL.revokeObjectURL(url);
    } else {
      setFilePreviewUrl(null);
    }
  }, [selectedFile]);

  // Handle file selection with validation
  const handleFileChange = (file) => {
    if (!file) return;
    const MAX_SIZE = 10 * 1024 * 1024; // 10MB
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

  const handleDragOver = (e) => {
    e.preventDefault();
    e.stopPropagation();
    setIsDragging(true);
  };

  const handleDragLeave = (e) => {
    e.preventDefault();
    e.stopPropagation();
    setIsDragging(false);
  };

  const handleDrop = (e) => {
    e.preventDefault();
    e.stopPropagation();
    setIsDragging(false);
    const files = e.dataTransfer?.files;
    if (files && files.length > 0) {
      handleFileChange(files[0]);
    }
  };

  // Load booth and locality options (uncapped - fetches all 234+ booths)
  useEffect(() => {
    Promise.all([
      boothsApi.list().catch(() => null),
      boothsApi.listLocalities().catch(() => null),
    ]).then(([boothRes, locRes]) => {
      const boothMap = new Map();

      if (boothRes?.success && Array.isArray(boothRes?.data?.booths)) {
        boothRes.data.booths.forEach((b) => {
          if (b && b.id) {
            const locId = b.localityId || b.locality?.id || null;
            const locName = b.localityName || b.locality?.name || null;
            boothMap.set(String(b.id), {
              ...b,
              localityId: locId,
              localityName: locName,
              locality: b.locality || (locId && locName ? { id: locId, name: locName } : null),
            });
          }
        });
      }

      if (locRes?.success && Array.isArray(locRes?.data?.localities)) {
        setLocalities(locRes.data.localities);

        locRes.data.localities.forEach((loc) => {
          if (loc && Array.isArray(loc.booths)) {
            loc.booths.forEach((b) => {
              if (b && b.id) {
                const existing = boothMap.get(String(b.id));
                if (existing) {
                  if (!existing.localityId) existing.localityId = loc.id;
                  if (!existing.localityName) existing.localityName = loc.name;
                  if (!existing.locality) existing.locality = { id: loc.id, name: loc.name };
                } else {
                  boothMap.set(String(b.id), {
                    ...b,
                    localityId: loc.id,
                    localityName: loc.name,
                    locality: { id: loc.id, name: loc.name },
                  });
                }
              }
            });
          }
        });
      }

      const allMergedBooths = Array.from(boothMap.values()).sort((a, b) => {
        const numA = parseInt(String(a.boothNumber).replace(/\D/g, ""), 10) || 0;
        const numB = parseInt(String(b.boothNumber).replace(/\D/g, ""), 10) || 0;
        return numA - numB;
      });

      setBooths(allMergedBooths);
    });
  }, []);

  // Derived unique localities
  const localityOptions = useMemo(() => {
    const list = [];
    const seen = new Set();

    localities.forEach((loc) => {
      if (loc?.id && !seen.has(String(loc.id))) {
        seen.add(String(loc.id));
        list.push({ value: String(loc.id), label: loc.name });
      }
    });

    booths.forEach((b) => {
      const locId = b.localityId || b.locality?.id;
      const locName = b.localityName || b.locality?.name;
      if (locId && locName && !seen.has(String(locId))) {
        seen.add(String(locId));
        list.push({ value: String(locId), label: locName });
      }
    });

    return list.sort((a, b) => a.label.localeCompare(b.label));
  }, [localities, booths]);

  // Derived booths filtered by selected locality (if selected)
  const boothsForLocality = useMemo(() => {
    if (!formData.localityId && !formData.localityName) {
      return booths;
    }

    const targetLocId = formData.localityId ? String(formData.localityId).trim().toLowerCase() : "";
    const targetLocName = formData.localityName ? String(formData.localityName).trim().toLowerCase() : "";

    const filtered = booths.filter((b) => {
      const bLocId = b.localityId ? String(b.localityId).trim().toLowerCase() : "";
      const bObjLocId = b.locality?.id ? String(b.locality.id).trim().toLowerCase() : "";
      const bLocName = (b.localityName || b.locality?.name || "").trim().toLowerCase();

      if (targetLocId && (bLocId === targetLocId || bObjLocId === targetLocId)) {
        return true;
      }
      if (targetLocName && bLocName && (bLocName === targetLocName || bLocName.includes(targetLocName) || targetLocName.includes(bLocName))) {
        return true;
      }
      return false;
    });

    if (filtered.length > 0) return filtered;

    if (formData.localityId) {
      const locObj = localities.find(
        (l) => String(l.id).toLowerCase() === targetLocId || l.name?.toLowerCase() === targetLocName
      );
      if (locObj && Array.isArray(locObj.booths) && locObj.booths.length > 0) {
        return locObj.booths;
      }
    }

    return [];
  }, [booths, localities, formData.localityId, formData.localityName]);

  // Options for Booth dropdown
  const boothSelectOptions = useMemo(() => {
    return boothsForLocality.map((b) => ({
      value: String(b.id),
      label: `Booth #${b.boothNumber}${b.name ? ` — ${b.name}` : ""}${b.totalVoters ? ` (${b.totalVoters} voters)` : ""}`,
      boothNumber: b.boothNumber,
      boothName: b.name,
    }));
  }, [boothsForLocality]);

  // Current selected booth object
  const selectedBoothObj = useMemo(() => {
    if (!formData.boothId) return null;
    return booths.find((b) => String(b.id) === String(formData.boothId)) || null;
  }, [booths, formData.boothId]);

  // Locality change handler: automatically resets booth
  const handleLocalityChange = (locId) => {
    const loc = localityOptions.find((l) => String(l.value) === String(locId));
    setFormData((prev) => ({
      ...prev,
      localityId: locId ? String(locId) : "",
      localityName: loc?.label || "",
      boothId: "",
      boothNumber: "",
    }));
  };

  // Booth change handler: auto formats boothNumber and sets locality if not already set
  const handleBoothChange = (bId) => {
    const b = booths.find((item) => String(item.id) === String(bId));
    if (b) {
      const formattedNumber = b.boothNumber !== undefined && b.boothNumber !== null
        ? `Booth Number ${b.boothNumber}`
        : "";
      const locId = b.localityId ? String(b.localityId) : (b.locality?.id ? String(b.locality.id) : "");
      const locName = b.locality?.name || b.localityName || "";
      setFormData((prev) => ({
        ...prev,
        boothId: String(b.id),
        boothNumber: formattedNumber,
        localityId: prev.localityId || locId,
        localityName: prev.localityName || locName,
      }));
    }
  };

  // Fetch list & stats
  const fetchData = useCallback(async () => {
    setLoading(true);
    try {
      const params = {
        page,
        limit,
        search: search.trim() || undefined,
        status: statusFilter || undefined,
        hasStamp: stampFilter !== "" ? stampFilter : undefined,
      };

      const [res, statsRes] = await Promise.all([
        doLettersApi.list(params),
        doLettersApi.stats().catch(() => null),
      ]);

      if (res?.success && res?.data) {
        setLetters(res.data.letters || []);
        setTotalCount(res.data.total || 0);
      }
      if (statsRes?.success && statsRes?.data) {
        setStats(statsRes.data);
      }
    } catch (err) {
      console.error("Failed to load DO letters:", err);
      toast.error(err?.message || "Failed to load DO letters");
    } finally {
      setLoading(false);
    }
  }, [page, limit, search, statusFilter, stampFilter]);

  useEffect(() => {
    fetchData();
  }, [fetchData]);

  // Open Add Modal
  const handleOpenAdd = () => {
    setFormData({
      doNumber: "",
      beneficiaryName: "",
      boothId: "",
      boothNumber: "",
      localityId: "",
      localityName: "",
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
    });
    setSelectedFile(null);
    setShowAddModal(true);
  };

  // Open Edit Modal
  const handleOpenEdit = (item, e) => {
    if (e) e.stopPropagation();
    setEditItem(item);

    const matchedBooth = booths.find(
      (b) => String(b.id) === String(item.boothId) ||
             (item.boothNumber && String(b.boothNumber) === String(item.boothNumber).replace(/\D/g, ""))
    );

    const locId = matchedBooth?.localityId || matchedBooth?.locality?.id || "";
    const locName = item.localityName || matchedBooth?.locality?.name || matchedBooth?.localityName || "";

    setFormData({
      doNumber: item.doNumber || "",
      beneficiaryName: item.beneficiaryName || "",
      boothId: item.boothId ? String(item.boothId) : (matchedBooth?.id ? String(matchedBooth.id) : ""),
      boothNumber: item.boothNumber || (matchedBooth?.boothNumber ? `Booth Number ${matchedBooth.boothNumber}` : ""),
      localityId: locId ? String(locId) : "",
      localityName: locName || "",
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

  // Save Add
  const handleSaveAdd = async (e) => {
    e.preventDefault();
    if (!formData.doNumber.trim()) {
      toast.warn("DO Number is required");
      return;
    }
    if (!formData.beneficiaryName.trim()) {
      toast.warn("Beneficiary Name / Applicant is required");
      return;
    }
    if (!formData.localityId && !formData.localityName) {
      toast.warn("Please select a Locality");
      return;
    }
    if (!formData.boothNumber.trim()) {
      toast.warn("Please select a Booth");
      return;
    }

    setSaving(true);
    try {
      const data = new FormData();
      Object.entries(formData).forEach(([k, v]) => {
        if (v !== undefined && v !== null && k !== "localityId") data.append(k, String(v));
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

  // Save Edit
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

  // Confirm Delete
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

  return (
    <div style={{ padding: "24px 32px", maxWidth: "1600px", margin: "0 auto" }}>
      {/* ── Page Header ── */}
      <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", marginBottom: "22px", flexWrap: "wrap", gap: "16px" }}>
        <div>
          <div style={{ display: "flex", alignItems: "center", gap: "10px" }}>
            <div style={{ width: "38px", height: "38px", borderRadius: "10px", backgroundColor: "#D97706", display: "flex", alignItems: "center", justifyContent: "center", color: "#FFFFFF" }}>
              <Mail style={{ width: "22px", height: "22px" }} />
            </div>
            <h1 style={{ fontSize: "22px", fontWeight: "800", color: "#021A32", margin: 0 }}>
              {t("doLetters.title") || "DO Letter Management"}
            </h1>
          </div>
          <p style={{ fontSize: "13px", color: "#667085", margin: "4px 0 0" }}>
            {t("doLetters.subtitle") || "Track official D.O. letters, beneficiaries, stamp status, and document attachments."}
          </p>
        </div>

        <button
          onClick={handleOpenAdd}
          style={{
            backgroundColor: "#D97706",
            color: "#FFFFFF",
            border: "none",
            borderRadius: "8px",
            padding: "9px 18px",
            fontSize: "13px",
            fontWeight: "700",
            cursor: "pointer",
            display: "flex",
            alignItems: "center",
            gap: "8px",
            boxShadow: "0 2px 6px rgba(217, 119, 6, 0.25)",
          }}
        >
          <Plus style={{ width: "16px", height: "16px" }} />
          <span>{t("doLetters.addLetter") || "Add DO Letter"}</span>
        </button>
      </div>

      {/* ── Top KPI Stat Cards ── */}
      <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(200px, 1fr))", gap: "14px", marginBottom: "20px" }}>
        <div style={{ backgroundColor: "#FFFFFF", padding: "16px 20px", borderRadius: "12px", border: "1px solid #E4E7EC", boxShadow: "0 1px 3px rgba(0,0,0,0.03)" }}>
          <div style={{ fontSize: "12px", color: "#64748B", fontWeight: "600" }}>{t("doLetters.kpiTotal") || "Total DO Letters"}</div>
          <div style={{ fontSize: "24px", fontWeight: "800", color: "#0F172A", marginTop: "4px" }}>
            {stats?.total ?? totalCount}
          </div>
        </div>

        <div style={{ backgroundColor: "#FFFFFF", padding: "16px 20px", borderRadius: "12px", border: "1px solid #E4E7EC", boxShadow: "0 1px 3px rgba(0,0,0,0.03)" }}>
          <div style={{ fontSize: "12px", color: "#64748B", fontWeight: "600" }}>{t("doLetters.kpiWithStamp") || "Stamped & Verified"}</div>
          <div style={{ fontSize: "24px", fontWeight: "800", color: "#059669", marginTop: "4px" }}>
            {stats?.stamped ?? "—"}
          </div>
        </div>

        <div style={{ backgroundColor: "#FFFFFF", padding: "16px 20px", borderRadius: "12px", border: "1px solid #E4E7EC", boxShadow: "0 1px 3px rgba(0,0,0,0.03)" }}>
          <div style={{ fontSize: "12px", color: "#64748B", fontWeight: "600" }}>{t("doLetters.kpiPending") || "Pending Action"}</div>
          <div style={{ fontSize: "24px", fontWeight: "800", color: "#D97706", marginTop: "4px" }}>
            {stats?.byStatus?.pending ?? "—"}
          </div>
        </div>

        <div style={{ backgroundColor: "#FFFFFF", padding: "16px 20px", borderRadius: "12px", border: "1px solid #E4E7EC", boxShadow: "0 1px 3px rgba(0,0,0,0.03)" }}>
          <div style={{ fontSize: "12px", color: "#64748B", fontWeight: "600" }}>{t("doLetters.kpiIssued") || "Completed / Issued"}</div>
          <div style={{ fontSize: "24px", fontWeight: "800", color: "#2563EB", marginTop: "4px" }}>
            {(stats?.byStatus?.completed || 0) + (stats?.byStatus?.issued || 0)}
          </div>
        </div>
      </div>

      {/* ── Filters Bar ── */}
      <div style={{ backgroundColor: "#FFFFFF", padding: "14px 18px", borderRadius: "12px", border: "1px solid #E4E7EC", marginBottom: "18px", display: "flex", flexWrap: "wrap", gap: "10px", alignItems: "center" }}>
        {/* Search */}
        <div style={{ flex: 1, minWidth: "260px", position: "relative" }}>
          <Search style={{ position: "absolute", left: "12px", top: "50%", transform: "translateY(-50%)", width: "15px", height: "15px", color: "#98A2B3" }} />
          <input
            type="text"
            placeholder={t("doLetters.searchPlaceholder") || "Search by DO No., Beneficiary Name, Department, Subject…"}
            value={search}
            onChange={(e) => { setSearch(e.target.value); setPage(1); }}
            style={{ width: "100%", padding: "8px 12px 8px 36px", borderRadius: "8px", border: "1px solid #D0D5DD", fontSize: "13px", outline: "none" }}
          />
        </div>

        {/* Status Filter */}
        <select
          value={statusFilter}
          onChange={(e) => { setStatusFilter(e.target.value); setPage(1); }}
          style={{ padding: "8px 12px", borderRadius: "8px", border: "1px solid #D0D5DD", fontSize: "13px", backgroundColor: "#fff" }}
        >
          <option value="">{t("doLetters.allStatuses") || "All Statuses"}</option>
          {STATUSES.map((st) => (
            <option key={st} value={st}>{st}</option>
          ))}
        </select>

        {/* Stamp Filter */}
        <select
          value={stampFilter}
          onChange={(e) => { setStampFilter(e.target.value); setPage(1); }}
          style={{ padding: "8px 12px", borderRadius: "8px", border: "1px solid #D0D5DD", fontSize: "13px", backgroundColor: "#fff" }}
        >
          <option value="">{t("doLetters.allStampOptions") || "All Stamp Options"}</option>
          <option value="true">{t("doLetters.stampedOnly") || "Stamped (With Stamp)"}</option>
          <option value="false">{t("doLetters.withoutStamp") || "Without Stamp"}</option>
        </select>

        {/* Refresh */}
        <button
          onClick={fetchData}
          title="Refresh"
          style={{ padding: "8px 12px", borderRadius: "8px", border: "1px solid #D0D5DD", backgroundColor: "#F8FAFC", cursor: "pointer", display: "flex", alignItems: "center", color: "#475569" }}
        >
          <RefreshCw style={{ width: "14px", height: "14px" }} />
        </button>
      </div>

      {/* ── Horizontal List Cards Design (As Requested) ── */}
      {loading ? (
        <div style={{ padding: "60px", textAlign: "center", color: "#64748B" }}>
          <RefreshCw style={{ width: "24px", height: "24px", animation: "spin 1s linear infinite", margin: "0 auto 10px" }} />
          <div>Loading DO Letters…</div>
        </div>
      ) : letters.length === 0 ? (
        <div style={{ backgroundColor: "#FFFFFF", padding: "60px", textAlign: "center", borderRadius: "12px", border: "1px solid #E4E7EC", color: "#64748B" }}>
          <Mail style={{ width: "36px", height: "36px", color: "#CBD5E1", margin: "0 auto 10px" }} />
          <h3 style={{ fontSize: "16px", fontWeight: "700", color: "#0F172A", margin: "0 0 4px" }}>No DO letters found</h3>
          <p style={{ fontSize: "13px", margin: 0 }}>Try clearing filters or click "Add DO Letter" to record a new one.</p>
        </div>
      ) : (
        <div style={{ display: "flex", flexDirection: "column", gap: "10px" }}>
          {letters.map((item) => {
            const isCompleted = item.status === "Completed";
            const isIssued = item.status === "Issued";
            const isUnderProcess = item.status === "Under Process";

            return (
              <div
                key={item.id}
                onClick={() => setDetailItem(item)}
                style={{
                  backgroundColor: "#FFFFFF",
                  border: "1px solid #E2E8F0",
                  borderRadius: "12px",
                  padding: "16px 20px",
                  display: "flex",
                  alignItems: "center",
                  justifyContent: "space-between",
                  cursor: "pointer",
                  transition: "all 0.15s ease",
                  boxShadow: "0 1px 3px rgba(0,0,0,0.03)",
                  flexWrap: "wrap",
                  gap: "14px",
                }}
                onMouseEnter={(e) => {
                  e.currentTarget.style.borderColor = "#D97706";
                  e.currentTarget.style.backgroundColor = "#FFFBEB";
                }}
                onMouseLeave={(e) => {
                  e.currentTarget.style.borderColor = "#E2E8F0";
                  e.currentTarget.style.backgroundColor = "#FFFFFF";
                }}
              >
                {/* Horizontal Column 1: DO Number & Beneficiary */}
                <div style={{ display: "flex", alignItems: "center", gap: "14px", minWidth: "240px", flex: 1.2 }}>
                  <div style={{ width: "42px", height: "42px", borderRadius: "21px", backgroundColor: "#FEF3C7", display: "flex", alignItems: "center", justifyContent: "center", color: "#D97706", flexShrink: 0 }}>
                    <Mail style={{ width: "20px", height: "20px" }} />
                  </div>
                  <div>
                    <div style={{ display: "flex", alignItems: "center", gap: "8px" }}>
                      <span style={{ fontSize: "16px", fontWeight: "800", color: "#0F172A" }}>
                        DO #{item.doNumber}
                      </span>
                      {item.hasStamp ? (
                        <span style={{ display: "inline-flex", alignItems: "center", gap: "3px", backgroundColor: "#DCFCE7", color: "#15803D", fontSize: "10px", fontWeight: "700", padding: "2px 6px", borderRadius: "4px" }}>
                          <Check style={{ width: "10px", height: "10px" }} /> Stamped
                        </span>
                      ) : (
                        <span style={{ backgroundColor: "#F1F5F9", color: "#94A3B8", fontSize: "10px", fontWeight: "600", padding: "2px 6px", borderRadius: "4px" }}>
                          Unstamped
                        </span>
                      )}
                    </div>
                    <div style={{ fontSize: "13px", color: "#475569", fontWeight: "600", marginTop: "2px" }}>
                      {item.beneficiaryName}
                    </div>
                  </div>
                </div>

                {/* Horizontal Column 2: Department & Addressed To */}
                <div style={{ minWidth: "150px", flex: 0.9 }}>
                  <div style={{ fontSize: "11px", color: "#94A3B8", textTransform: "uppercase", fontWeight: "600" }}>Department / Authority</div>
                  <div style={{ fontSize: "13px", fontWeight: "600", color: "#334155", marginTop: "2px" }}>
                    {item.department || item.addressedTo || "—"}
                  </div>
                </div>

                {/* Horizontal Column 3: Date */}
                <div style={{ minWidth: "110px", flex: 0.7 }}>
                  <div style={{ fontSize: "11px", color: "#94A3B8", textTransform: "uppercase", fontWeight: "600" }}>Letter Date</div>
                  <div style={{ fontSize: "13px", fontWeight: "600", color: "#334155", marginTop: "2px", display: "flex", alignItems: "center", gap: "4px" }}>
                    <Calendar style={{ width: "12px", height: "12px", color: "#94A3B8" }} />
                    <span>{item.date || "—"}</span>
                  </div>
                </div>

                {/* Horizontal Column 4: Document Attachment Indicator */}
                <div style={{ minWidth: "120px", flex: 0.7 }}>
                  <div style={{ fontSize: "11px", color: "#94A3B8", textTransform: "uppercase", fontWeight: "600", marginBottom: "3px" }}>Document</div>
                  {item.documentUrl ? (
                    <span style={{ display: "inline-flex", alignItems: "center", gap: "4px", color: "#2563EB", fontSize: "12px", fontWeight: "600" }}>
                      <Paperclip style={{ width: "13px", height: "13px" }} />
                      <span>Attached</span>
                    </span>
                  ) : (
                    <span style={{ color: "#94A3B8", fontSize: "12px" }}>None</span>
                  )}
                </div>

                {/* Horizontal Column 5: Status Badge */}
                <div style={{ minWidth: "120px", flex: 0.8 }}>
                  <div style={{ fontSize: "11px", color: "#94A3B8", textTransform: "uppercase", fontWeight: "600", marginBottom: "3px" }}>Status</div>
                  <span
                    style={{
                      display: "inline-block",
                      padding: "3px 8px",
                      borderRadius: "6px",
                      fontSize: "11px",
                      fontWeight: "700",
                      backgroundColor: isCompleted ? "#DCFCE7" : isIssued ? "#EFF6FF" : isUnderProcess ? "#FFEDD5" : "#FEF3C7",
                      color: isCompleted ? "#15803D" : isIssued ? "#1D4ED8" : isUnderProcess ? "#C2410C" : "#B45309",
                    }}
                  >
                    {item.status}
                  </span>
                </div>

                {/* Horizontal Column 6: Action Buttons (Edit & Delete) */}
                <div style={{ display: "flex", alignItems: "center", gap: "8px", flexShrink: 0 }}>
                  <button
                    onClick={(e) => handleOpenEdit(item, e)}
                    title="Edit DO Letter"
                    style={{
                      backgroundColor: "#F1F5F9",
                      border: "1px solid #E2E8F0",
                      borderRadius: "6px",
                      padding: "6px 10px",
                      cursor: "pointer",
                      display: "flex",
                      alignItems: "center",
                      gap: "4px",
                      fontSize: "12px",
                      fontWeight: "600",
                      color: "#0F172A",
                    }}
                  >
                    <Edit2 style={{ width: "13px", height: "13px", color: "#2563EB" }} />
                    <span>Edit</span>
                  </button>

                  <button
                    onClick={(e) => { e.stopPropagation(); setDeleteId(item.id); }}
                    title="Delete DO Letter"
                    style={{
                      backgroundColor: "#FEE2E2",
                      border: "1px solid #FECACA",
                      borderRadius: "6px",
                      padding: "6px 10px",
                      cursor: "pointer",
                      display: "flex",
                      alignItems: "center",
                      gap: "4px",
                      fontSize: "12px",
                      fontWeight: "600",
                      color: "#DC2626",
                    }}
                  >
                    <Trash2 style={{ width: "13px", height: "13px" }} />
                    <span>Delete</span>
                  </button>

                  <ChevronRight style={{ width: "16px", height: "16px", color: "#94A3B8", marginLeft: "4px" }} />
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* Pagination */}
      {totalPages > 1 && (
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginTop: "20px" }}>
          <div style={{ fontSize: "13px", color: "#64748B" }}>
            Showing {letters.length} of {totalCount} records (Page {page} of {totalPages})
          </div>
          <div style={{ display: "flex", gap: "6px" }}>
            <button
              disabled={page <= 1}
              onClick={() => setPage(p => Math.max(1, p - 1))}
              style={{ padding: "6px 12px", borderRadius: "6px", border: "1px solid #D0D5DD", backgroundColor: "#fff", cursor: page <= 1 ? "not-allowed" : "pointer" }}
            >
              Previous
            </button>
            <button
              disabled={page >= totalPages}
              onClick={() => setPage(p => Math.min(totalPages, p + 1))}
              style={{ padding: "6px 12px", borderRadius: "6px", border: "1px solid #D0D5DD", backgroundColor: "#fff", cursor: page >= totalPages ? "not-allowed" : "pointer" }}
            >
              Next
            </button>
          </div>
        </div>
      )}

      {/* ── Centered Whole Details Dialog (On Click) ── */}
      {detailItem && (
        <div
          style={{
            position: "fixed",
            inset: 0,
            backgroundColor: "rgba(0,0,0,0.55)",
            backdropFilter: "blur(3px)",
            zIndex: 100,
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            padding: "20px",
          }}
          onClick={() => setDetailItem(null)}
        >
          <div
            style={{
              width: "100%",
              maxWidth: "680px",
              backgroundColor: "#FFFFFF",
              borderRadius: "16px",
              maxHeight: "90vh",
              display: "flex",
              flexDirection: "column",
              boxShadow: "0 20px 45px rgba(0,0,0,0.25)",
              overflow: "hidden",
            }}
            onClick={(e) => e.stopPropagation()}
          >
            {/* Header */}
            <div style={{ padding: "20px 24px", borderBottom: "1px solid #E2E8F0", display: "flex", alignItems: "center", justifyContent: "space-between", backgroundColor: "#0A2342", color: "#fff" }}>
              <div>
                <div style={{ fontSize: "18px", fontWeight: "800" }}>DO Letter #{detailItem.doNumber}</div>
                <div style={{ fontSize: "13px", color: "#94A3B8", marginTop: "2px" }}>
                  Beneficiary: {detailItem.beneficiaryName}
                </div>
              </div>
              <button
                onClick={() => setDetailItem(null)}
                style={{ background: "rgba(255,255,255,0.15)", border: "none", color: "#fff", borderRadius: "6px", padding: "6px", cursor: "pointer" }}
              >
                <X style={{ width: "18px", height: "18px" }} />
              </button>
            </div>

            {/* Content */}
            <div style={{ padding: "24px", flex: 1, overflowY: "auto" }}>
              <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "16px", marginBottom: "20px" }}>
                <div>
                  <div style={{ fontSize: "11px", color: "#94A3B8", textTransform: "uppercase", fontWeight: "700" }}>Status</div>
                  <div style={{ fontSize: "14px", fontWeight: "700", color: "#0F172A", marginTop: "4px" }}>{detailItem.status}</div>
                </div>

                <div>
                  <div style={{ fontSize: "11px", color: "#94A3B8", textTransform: "uppercase", fontWeight: "700" }}>Letter Date</div>
                  <div style={{ fontSize: "14px", fontWeight: "600", color: "#0F172A", marginTop: "4px" }}>{detailItem.date || "—"}</div>
                </div>

                <div>
                  <div style={{ fontSize: "11px", color: "#94A3B8", textTransform: "uppercase", fontWeight: "700" }}>Beneficiary Name</div>
                  <div style={{ fontSize: "14px", fontWeight: "600", color: "#0F172A", marginTop: "4px" }}>{detailItem.beneficiaryName}</div>
                </div>

                <div>
                  <div style={{ fontSize: "11px", color: "#94A3B8", textTransform: "uppercase", fontWeight: "700" }}>Locality</div>
                  <div style={{ fontSize: "14px", fontWeight: "600", color: "#0F172A", marginTop: "4px" }}>{detailItem.localityName || "—"}</div>
                </div>

                <div>
                  <div style={{ fontSize: "11px", color: "#94A3B8", textTransform: "uppercase", fontWeight: "700" }}>Booth</div>
                  <div style={{ fontSize: "14px", fontWeight: "600", color: "#0F172A", marginTop: "4px" }}>{detailItem.boothNumber || "—"}</div>
                </div>

                <div>
                  <div style={{ fontSize: "11px", color: "#94A3B8", textTransform: "uppercase", fontWeight: "700" }}>Department</div>
                  <div style={{ fontSize: "14px", fontWeight: "600", color: "#0F172A", marginTop: "4px" }}>{detailItem.department || "—"}</div>
                </div>

                <div>
                  <div style={{ fontSize: "11px", color: "#94A3B8", textTransform: "uppercase", fontWeight: "700" }}>Addressed To</div>
                  <div style={{ fontSize: "14px", fontWeight: "600", color: "#0F172A", marginTop: "4px" }}>{detailItem.addressedTo || "—"}</div>
                </div>

                <div>
                  <div style={{ fontSize: "11px", color: "#94A3B8", textTransform: "uppercase", fontWeight: "700" }}>Stamp Status</div>
                  <div style={{ fontSize: "13px", fontWeight: "700", color: detailItem.hasStamp ? "#15803D" : "#D97706", marginTop: "4px" }}>
                    {detailItem.hasStamp ? "Official Stamp Applied" : "Pending Stamp"}
                  </div>
                </div>
              </div>

              {detailItem.stampInfo && (
                <div style={{ backgroundColor: "#F0FDF4", padding: "12px 14px", borderRadius: "8px", border: "1px solid #BBF7D0", marginBottom: "14px" }}>
                  <div style={{ fontSize: "11px", color: "#15803D", textTransform: "uppercase", fontWeight: "700", marginBottom: "2px" }}>Stamp Details</div>
                  <div style={{ fontSize: "13px", color: "#166534" }}>{detailItem.stampInfo}</div>
                </div>
              )}

              {detailItem.subject && (
                <div style={{ backgroundColor: "#F8FAFC", padding: "14px", borderRadius: "8px", border: "1px solid #E2E8F0", marginBottom: "14px" }}>
                  <div style={{ fontSize: "11px", color: "#94A3B8", textTransform: "uppercase", fontWeight: "700", marginBottom: "4px" }}>Subject</div>
                  <div style={{ fontSize: "13px", color: "#334155", lineHeight: "1.5" }}>{detailItem.subject}</div>
                </div>
              )}

              {detailItem.remarks && (
                <div style={{ backgroundColor: "#F8FAFC", padding: "14px", borderRadius: "8px", border: "1px solid #E2E8F0", marginBottom: "14px" }}>
                  <div style={{ fontSize: "11px", color: "#94A3B8", textTransform: "uppercase", fontWeight: "700", marginBottom: "4px" }}>Remarks / Notes</div>
                  <div style={{ fontSize: "13px", color: "#334155", lineHeight: "1.5" }}>{detailItem.remarks}</div>
                </div>
              )}

              {detailItem.documentUrl && (
                <div style={{ marginTop: "16px" }}>
                  <div style={{ fontSize: "11px", color: "#94A3B8", textTransform: "uppercase", fontWeight: "700", marginBottom: "6px" }}>Attached Document / Image</div>
                  <a
                    href={getFileUrl(detailItem.documentUrl)}
                    target="_blank"
                    rel="noreferrer"
                    style={{
                      display: "flex",
                      alignItems: "center",
                      justifyContent: "space-between",
                      backgroundColor: "#EFF6FF",
                      border: "1px solid #BFDBFE",
                      borderRadius: "8px",
                      padding: "12px 16px",
                      color: "#2563EB",
                      textDecoration: "none",
                      fontWeight: "700",
                      fontSize: "13px",
                    }}
                  >
                    <div style={{ display: "flex", alignItems: "center", gap: "8px" }}>
                      {isPdfUrl(detailItem.documentUrl) ? (
                        <FileText style={{ width: "18px", height: "18px", color: "#DC2626" }} />
                      ) : isImageUrl(detailItem.documentUrl) ? (
                        <ImageIcon style={{ width: "18px", height: "18px", color: "#2563EB" }} />
                      ) : (
                        <FileText style={{ width: "18px", height: "18px" }} />
                      )}
                      <span>{detailItem.originalFileName || getFileNameFromUrl(detailItem.documentUrl)}</span>
                    </div>
                    <ExternalLink style={{ width: "16px", height: "16px" }} />
                  </a>
                </div>
              )}
            </div>

            {/* Footer with Edit and Delete Buttons */}
            <div style={{ padding: "16px 24px", borderTop: "1px solid #E2E8F0", display: "flex", gap: "10px", justifyContent: "flex-end", backgroundColor: "#F8FAFC" }}>
              <button
                onClick={(e) => handleOpenEdit(detailItem, e)}
                style={{
                  backgroundColor: "#2563EB",
                  color: "#fff",
                  border: "none",
                  borderRadius: "8px",
                  padding: "9px 16px",
                  fontSize: "13px",
                  fontWeight: "700",
                  cursor: "pointer",
                  display: "flex",
                  alignItems: "center",
                  gap: "6px",
                }}
              >
                <Edit2 style={{ width: "14px", height: "14px" }} />
                <span>Edit Record</span>
              </button>

              <button
                onClick={() => setDeleteId(detailItem.id)}
                style={{
                  backgroundColor: "#DC2626",
                  color: "#fff",
                  border: "none",
                  borderRadius: "8px",
                  padding: "9px 16px",
                  fontSize: "13px",
                  fontWeight: "700",
                  cursor: "pointer",
                  display: "flex",
                  alignItems: "center",
                  gap: "6px",
                }}
              >
                <Trash2 style={{ width: "14px", height: "14px" }} />
                <span>Delete</span>
              </button>
            </div>
          </div>
        </div>
      )}

      {/* ── Add / Edit Modal ── */}
      {(showAddModal || editItem) && (
        <div
          style={{
            position: "fixed",
            inset: 0,
            backgroundColor: "rgba(0,0,0,0.5)",
            backdropFilter: "blur(2px)",
            zIndex: 110,
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            padding: "20px",
          }}
          onClick={() => { setShowAddModal(false); setEditItem(null); setSelectedFile(null); }}
        >
          <div
            style={{
              backgroundColor: "#FFFFFF",
              borderRadius: "16px",
              width: "100%",
              maxWidth: "680px",
              maxHeight: "92vh",
              overflowY: "auto",
              padding: "24px",
              boxShadow: "0 20px 40px rgba(0,0,0,0.2)",
            }}
            onClick={(e) => e.stopPropagation()}
          >
            <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", marginBottom: "18px" }}>
              <h2 style={{ fontSize: "18px", fontWeight: "800", color: "#0F172A", margin: 0 }}>
                {editItem ? "Edit DO Letter" : "Add New DO Letter"}
              </h2>
              <button
                onClick={() => { setShowAddModal(false); setEditItem(null); setSelectedFile(null); }}
                style={{ background: "none", border: "none", cursor: "pointer", color: "#94A3B8" }}
              >
                <X style={{ width: "20px", height: "20px" }} />
              </button>
            </div>

            <form onSubmit={editItem ? handleSaveEdit : handleSaveAdd}>
              <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "12px", marginBottom: "14px" }}>
                <div>
                  <label style={{ display: "block", fontSize: "12px", fontWeight: "600", color: "#475569", marginBottom: "4px" }}>
                    DO Number *
                  </label>
                  <input
                    type="text"
                    required
                    placeholder="e.g. 31, 32, 33"
                    value={formData.doNumber}
                    onChange={(e) => setFormData({ ...formData, doNumber: e.target.value })}
                    style={{ width: "100%", padding: "8px 10px", borderRadius: "6px", border: "1px solid #D0D5DD", fontSize: "13px" }}
                  />
                </div>

                <div>
                  <label style={{ display: "block", fontSize: "12px", fontWeight: "600", color: "#475569", marginBottom: "4px" }}>
                    Letter Date *
                  </label>
                  <input
                    type="date"
                    required
                    value={formData.date}
                    onChange={(e) => setFormData({ ...formData, date: e.target.value })}
                    style={{ width: "100%", padding: "8px 10px", borderRadius: "6px", border: "1px solid #D0D5DD", fontSize: "13px" }}
                  />
                </div>
              </div>

              <div style={{ marginBottom: "14px" }}>
                <label style={{ display: "block", fontSize: "12px", fontWeight: "600", color: "#475569", marginBottom: "4px" }}>
                  Beneficiary Name / Applicant *
                </label>
                <input
                  type="text"
                  required
                  placeholder="e.g. Anupreet Singh, Deepak Kumar"
                  value={formData.beneficiaryName}
                  onChange={(e) => setFormData({ ...formData, beneficiaryName: e.target.value })}
                  style={{ width: "100%", padding: "8px 10px", borderRadius: "6px", border: "1px solid #D0D5DD", fontSize: "13px" }}
                />
              </div>

              {/* ── Locality & Booth Information (Compulsory - Cascading) ── */}
              <div style={{ backgroundColor: "#F8FAFC", border: "1px solid #E2E8F0", borderRadius: "10px", padding: "14px", marginBottom: "14px" }}>
                <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", marginBottom: "10px" }}>
                  <div style={{ display: "flex", alignItems: "center", gap: "6px" }}>
                    <MapPin style={{ width: "15px", height: "15px", color: "#DB2777" }} />
                    <span style={{ fontSize: "12px", fontWeight: "700", color: "#0F172A" }}>
                      Locality & Booth Information
                    </span>
                  </div>
                  <span style={{ fontSize: "10px", fontWeight: "700", color: "#EF4444", backgroundColor: "#FEF2F2", padding: "2px 6px", borderRadius: "8px", border: "1px solid #FECACA" }}>
                    Compulsory
                  </span>
                </div>

                <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "10px", marginBottom: "8px" }}>
                  <div>
                    <label style={{ display: "block", fontSize: "11px", fontWeight: "600", color: "#475569", marginBottom: "4px" }}>
                      Locality <span style={{ color: "#EF4444" }}>*</span>
                    </label>
                    <SearchableSelect
                      options={localityOptions}
                      value={formData.localityId}
                      onChange={handleLocalityChange}
                      placeholder="Select Locality…"
                      searchPlaceholder="Search locality…"
                      height={36}
                      style={{ width: "100%" }}
                    />
                  </div>

                  <div>
                    <label style={{ display: "block", fontSize: "11px", fontWeight: "600", color: "#475569", marginBottom: "4px" }}>
                      Booth <span style={{ color: "#EF4444" }}>*</span>
                    </label>
                    <SearchableSelect
                      options={boothSelectOptions}
                      value={formData.boothId}
                      onChange={handleBoothChange}
                      placeholder={
                        formData.localityId
                          ? (boothSelectOptions.length > 0 ? "Select Booth…" : "No booths found")
                          : "Select Locality First…"
                      }
                      searchPlaceholder="Search booth number or name…"
                      height={36}
                      style={{ width: "100%" }}
                    />
                  </div>
                </div>

                {formData.boothId || selectedBoothObj ? (
                  <div style={{ display: "flex", alignItems: "center", gap: "6px", backgroundColor: "#ECFDF5", border: "1px solid #A7F3D0", padding: "5px 8px", borderRadius: "6px", color: "#065F46", fontSize: "11px", fontWeight: "600" }}>
                    <CheckCircle style={{ width: "13px", height: "13px", color: "#059669", flexShrink: 0 }} />
                    <span>
                      Selected: {formData.boothNumber}
                      {selectedBoothObj?.name ? ` — ${selectedBoothObj.name}` : ""}
                    </span>
                  </div>
                ) : (
                  <div style={{ fontSize: "11px", color: "#94A3B8" }}>
                    Select locality to filter booths, or pick booth directly.
                  </div>
                )}
              </div>

              <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "12px", marginBottom: "14px" }}>
                <div>
                  <label style={{ display: "block", fontSize: "12px", fontWeight: "600", color: "#475569", marginBottom: "4px" }}>
                    Department
                  </label>
                  <input
                    type="text"
                    placeholder="e.g. Police, Revenue, Municipal"
                    value={formData.department}
                    onChange={(e) => setFormData({ ...formData, department: e.target.value })}
                    style={{ width: "100%", padding: "8px 10px", borderRadius: "6px", border: "1px solid #D0D5DD", fontSize: "13px" }}
                  />
                </div>

                <div>
                  <label style={{ display: "block", fontSize: "12px", fontWeight: "600", color: "#475569", marginBottom: "4px" }}>
                    Addressed To
                  </label>
                  <input
                    type="text"
                    placeholder="e.g. SHO, DC Office, Tehsildar"
                    value={formData.addressedTo}
                    onChange={(e) => setFormData({ ...formData, addressedTo: e.target.value })}
                    style={{ width: "100%", padding: "8px 10px", borderRadius: "6px", border: "1px solid #D0D5DD", fontSize: "13px" }}
                  />
                </div>
              </div>

              <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "12px", marginBottom: "14px" }}>
                <div>
                  <label style={{ display: "block", fontSize: "12px", fontWeight: "600", color: "#475569", marginBottom: "4px" }}>
                    Status
                  </label>
                  <select
                    value={formData.status}
                    onChange={(e) => setFormData({ ...formData, status: e.target.value })}
                    style={{ width: "100%", padding: "8px 10px", borderRadius: "6px", border: "1px solid #D0D5DD", fontSize: "13px", backgroundColor: "#fff" }}
                  >
                    {STATUSES.map((st) => (
                      <option key={st} value={st}>{st}</option>
                    ))}
                  </select>
                </div>

                <div>
                  <label style={{ display: "block", fontSize: "12px", fontWeight: "600", color: "#475569", marginBottom: "4px" }}>
                    Stamp Applied?
                  </label>
                  <select
                    value={formData.hasStamp ? "true" : "false"}
                    onChange={(e) => setFormData({ ...formData, hasStamp: e.target.value === "true" })}
                    style={{ width: "100%", padding: "8px 10px", borderRadius: "6px", border: "1px solid #D0D5DD", fontSize: "13px", backgroundColor: "#fff" }}
                  >
                    <option value="true">Yes — Stamped</option>
                    <option value="false">No — Unstamped / Pending</option>
                  </select>
                </div>
              </div>

              <div style={{ marginBottom: "14px" }}>
                <label style={{ display: "block", fontSize: "12px", fontWeight: "600", color: "#475569", marginBottom: "4px" }}>
                  Stamp Details / Seal Info
                </label>
                <input
                  type="text"
                  placeholder="e.g. Official stamp signed by MLA Secretariat"
                  value={formData.stampInfo}
                  onChange={(e) => setFormData({ ...formData, stampInfo: e.target.value })}
                  style={{ width: "100%", padding: "8px 10px", borderRadius: "6px", border: "1px solid #D0D5DD", fontSize: "13px" }}
                />
              </div>

              <div style={{ marginBottom: "14px" }}>
                <label style={{ display: "block", fontSize: "12px", fontWeight: "600", color: "#475569", marginBottom: "4px" }}>
                  Subject
                </label>
                <input
                  type="text"
                  placeholder="Brief subject of DO letter…"
                  value={formData.subject}
                  onChange={(e) => setFormData({ ...formData, subject: e.target.value })}
                  style={{ width: "100%", padding: "8px 10px", borderRadius: "6px", border: "1px solid #D0D5DD", fontSize: "13px" }}
                />
              </div>

              {/* Upload Document / Image */}
              <div style={{ marginBottom: "16px" }}>
                <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", marginBottom: "6px" }}>
                  <label style={{ fontSize: "12px", fontWeight: "600", color: "#475569" }}>
                    Attach DO Letter Document / Image
                  </label>
                  <span style={{ fontSize: "11px", color: "#94A3B8" }}>
                    PDF, JPG, PNG, WEBP (Max 10MB)
                  </span>
                </div>

                {/* Hidden File Input */}
                <input
                  ref={fileInputRef}
                  type="file"
                  accept="image/jpeg,image/png,image/webp,image/gif,application/pdf"
                  onChange={(e) => {
                    if (e.target.files?.[0]) {
                      handleFileChange(e.target.files[0]);
                    }
                    e.target.value = "";
                  }}
                  style={{ display: "none" }}
                />

                {/* State 1: A new file is chosen by user (pending save) */}
                {selectedFile ? (
                  <div
                    style={{
                      border: "1.5px solid #93C5FD",
                      backgroundColor: "#F0F9FF",
                      borderRadius: "10px",
                      padding: "12px 14px",
                      display: "flex",
                      alignItems: "center",
                      justifyContent: "space-between",
                      gap: "12px",
                      boxShadow: "0 1px 3px rgba(37, 99, 235, 0.08)",
                    }}
                  >
                    <div style={{ display: "flex", alignItems: "center", gap: "12px", minWidth: 0, flex: 1 }}>
                      {/* Thumbnail or Icon */}
                      {filePreviewUrl ? (
                        <img
                          src={filePreviewUrl}
                          alt="Preview"
                          style={{
                            width: "48px",
                            height: "48px",
                            objectFit: "cover",
                            borderRadius: "8px",
                            border: "1px solid #BFDBFE",
                            flexShrink: 0,
                          }}
                        />
                      ) : (
                        <div
                          style={{
                            width: "48px",
                            height: "48px",
                            borderRadius: "8px",
                            backgroundColor: selectedFile.type === "application/pdf" || selectedFile.name.toLowerCase().endsWith(".pdf") ? "#FEE2E2" : "#DBEAFE",
                            display: "flex",
                            flexDirection: "column",
                            alignItems: "center",
                            justifyContent: "center",
                            flexShrink: 0,
                            border: `1px solid ${selectedFile.type === "application/pdf" || selectedFile.name.toLowerCase().endsWith(".pdf") ? "#FECACA" : "#BFDBFE"}`,
                          }}
                        >
                          <FileText
                            style={{
                              width: "22px",
                              height: "22px",
                              color: selectedFile.type === "application/pdf" || selectedFile.name.toLowerCase().endsWith(".pdf") ? "#DC2626" : "#2563EB",
                            }}
                          />
                          <span
                            style={{
                              fontSize: "9px",
                              fontWeight: "700",
                              color: selectedFile.type === "application/pdf" || selectedFile.name.toLowerCase().endsWith(".pdf") ? "#DC2626" : "#2563EB",
                              lineHeight: 1,
                              marginTop: "2px",
                              textTransform: "uppercase",
                            }}
                          >
                            {selectedFile.type === "application/pdf" || selectedFile.name.toLowerCase().endsWith(".pdf") ? "PDF" : "FILE"}
                          </span>
                        </div>
                      )}

                      {/* File Details */}
                      <div style={{ minWidth: 0, flex: 1 }}>
                        <div
                          style={{
                            fontSize: "13px",
                            fontWeight: "700",
                            color: "#0F172A",
                            whiteSpace: "nowrap",
                            overflow: "hidden",
                            textOverflow: "ellipsis",
                          }}
                          title={selectedFile.name}
                        >
                          {selectedFile.name}
                        </div>
                        <div style={{ display: "flex", alignItems: "center", gap: "8px", marginTop: "3px", flexWrap: "wrap" }}>
                          <span style={{ fontSize: "11px", color: "#64748B", fontWeight: "500" }}>
                            {formatFileSize(selectedFile.size)}
                          </span>
                          <span
                            style={{
                              fontSize: "10px",
                              fontWeight: "700",
                              padding: "2px 7px",
                              borderRadius: "999px",
                              backgroundColor: formData.documentUrl ? "#FEF3C7" : "#DCFCE7",
                              color: formData.documentUrl ? "#92400E" : "#166534",
                              border: `1px solid ${formData.documentUrl ? "#FDE68A" : "#BBF7D0"}`,
                              display: "inline-flex",
                              alignItems: "center",
                              gap: "4px",
                            }}
                          >
                            {formData.documentUrl ? "Replaces existing file" : "Ready to upload"}
                          </span>
                        </div>
                      </div>
                    </div>

                    {/* Actions */}
                    <div style={{ display: "flex", alignItems: "center", gap: "6px", flexShrink: 0 }}>
                      <button
                        type="button"
                        onClick={() => fileInputRef.current?.click()}
                        style={{
                          backgroundColor: "#FFFFFF",
                          border: "1px solid #D0D5DD",
                          color: "#374151",
                          padding: "6px 10px",
                          borderRadius: "6px",
                          fontSize: "12px",
                          fontWeight: "600",
                          cursor: "pointer",
                          display: "inline-flex",
                          alignItems: "center",
                          gap: "4px",
                        }}
                        title="Choose another file"
                      >
                        <RefreshCw style={{ width: "13px", height: "13px" }} />
                        <span>Change</span>
                      </button>
                      <button
                        type="button"
                        onClick={() => setSelectedFile(null)}
                        style={{
                          backgroundColor: "#FEF2F2",
                          border: "1px solid #FECACA",
                          color: "#DC2626",
                          padding: "6px 10px",
                          borderRadius: "6px",
                          fontSize: "12px",
                          fontWeight: "600",
                          cursor: "pointer",
                          display: "inline-flex",
                          alignItems: "center",
                          gap: "4px",
                        }}
                        title={formData.documentUrl ? "Keep existing file" : "Remove file"}
                      >
                        <X style={{ width: "13px", height: "13px" }} />
                        <span>{formData.documentUrl ? "Revert" : "Remove"}</span>
                      </button>
                    </div>
                  </div>
                ) : formData.documentUrl ? (
                  /* State 2: Existing attachment exists on record, no new file selected */
                  <div>
                    <div
                      style={{
                        border: "1px solid #E2E8F0",
                        backgroundColor: "#F8FAFC",
                        borderRadius: "10px",
                        padding: "12px 14px",
                        display: "flex",
                        alignItems: "center",
                        justifyContent: "space-between",
                        gap: "12px",
                      }}
                    >
                      <div style={{ display: "flex", alignItems: "center", gap: "12px", minWidth: 0, flex: 1 }}>
                        <div
                          style={{
                            width: "44px",
                            height: "44px",
                            borderRadius: "8px",
                            backgroundColor: isPdfUrl(formData.documentUrl) ? "#FEE2E2" : "#EFF6FF",
                            display: "flex",
                            alignItems: "center",
                            justifyContent: "center",
                            flexShrink: 0,
                            border: `1px solid ${isPdfUrl(formData.documentUrl) ? "#FECACA" : "#BFDBFE"}`,
                          }}
                        >
                          {isPdfUrl(formData.documentUrl) ? (
                            <FileText style={{ width: "22px", height: "22px", color: "#DC2626" }} />
                          ) : isImageUrl(formData.documentUrl) ? (
                            <ImageIcon style={{ width: "22px", height: "22px", color: "#2563EB" }} />
                          ) : (
                            <FileText style={{ width: "22px", height: "22px", color: "#2563EB" }} />
                          )}
                        </div>

                        <div style={{ minWidth: 0, flex: 1 }}>
                          <div
                            style={{
                              fontSize: "13px",
                              fontWeight: "700",
                              color: "#0F172A",
                              whiteSpace: "nowrap",
                              overflow: "hidden",
                              textOverflow: "ellipsis",
                            }}
                            title={formData.originalFileName || getFileNameFromUrl(formData.documentUrl)}
                          >
                            {formData.originalFileName || getFileNameFromUrl(formData.documentUrl)}
                          </div>
                          <div style={{ display: "flex", alignItems: "center", gap: "6px", marginTop: "3px" }}>
                            <span
                              style={{
                                display: "inline-flex",
                                alignItems: "center",
                                gap: "4px",
                                fontSize: "10px",
                                fontWeight: "700",
                                color: "#065F46",
                                backgroundColor: "#ECFDF5",
                                border: "1px solid #A7F3D0",
                                padding: "2px 7px",
                                borderRadius: "999px",
                              }}
                            >
                              <CheckCircle2 style={{ width: "11px", height: "11px", color: "#059669" }} />
                              Attached on Record
                            </span>
                            <span style={{ fontSize: "11px", color: "#94A3B8" }}>
                              {isPdfUrl(formData.documentUrl) ? "PDF Document" : isImageUrl(formData.documentUrl) ? "Image" : "Document"}
                            </span>
                          </div>
                        </div>
                      </div>

                      <div style={{ display: "flex", alignItems: "center", gap: "6px", flexShrink: 0 }}>
                        <a
                          href={getFileUrl(formData.documentUrl)}
                          target="_blank"
                          rel="noreferrer"
                          style={{
                            backgroundColor: "#EFF6FF",
                            border: "1px solid #BFDBFE",
                            color: "#2563EB",
                            padding: "6px 12px",
                            borderRadius: "6px",
                            fontSize: "12px",
                            fontWeight: "600",
                            textDecoration: "none",
                            display: "inline-flex",
                            alignItems: "center",
                            gap: "5px",
                          }}
                        >
                          <Eye style={{ width: "13px", height: "13px" }} />
                          <span>View</span>
                        </a>
                        <button
                          type="button"
                          onClick={() => fileInputRef.current?.click()}
                          style={{
                            backgroundColor: "#FFFFFF",
                            border: "1px solid #D0D5DD",
                            color: "#374151",
                            padding: "6px 12px",
                            borderRadius: "6px",
                            fontSize: "12px",
                            fontWeight: "600",
                            cursor: "pointer",
                            display: "inline-flex",
                            alignItems: "center",
                            gap: "5px",
                          }}
                        >
                          <RefreshCw style={{ width: "13px", height: "13px" }} />
                          <span>Replace</span>
                        </button>
                      </div>
                    </div>

                    {/* Quick drag-and-drop replacement strip */}
                    <div
                      onDragOver={handleDragOver}
                      onDragLeave={handleDragLeave}
                      onDrop={handleDrop}
                      onClick={() => fileInputRef.current?.click()}
                      style={{
                        marginTop: "8px",
                        border: isDragging ? "1.5px dashed #2563EB" : "1px dashed #D0D5DD",
                        backgroundColor: isDragging ? "#EFF6FF" : "#FAFAFA",
                        borderRadius: "8px",
                        padding: "8px 12px",
                        textAlign: "center",
                        cursor: "pointer",
                        display: "flex",
                        alignItems: "center",
                        justifyContent: "center",
                        gap: "6px",
                        color: isDragging ? "#2563EB" : "#64748B",
                        fontSize: "11px",
                        transition: "all 0.15s ease",
                      }}
                    >
                      <UploadCloud style={{ width: "14px", height: "14px", color: isDragging ? "#2563EB" : "#94A3B8" }} />
                      <span>{isDragging ? "Drop file to replace" : "Or drag & drop a new file here to replace"}</span>
                    </div>
                  </div>
                ) : (
                  /* State 3: No file attached and no file selected -> Dropzone */
                  <div
                    onDragOver={handleDragOver}
                    onDragLeave={handleDragLeave}
                    onDrop={handleDrop}
                    onClick={() => fileInputRef.current?.click()}
                    style={{
                      border: isDragging ? "2px dashed #2563EB" : "2px dashed #CBD5E1",
                      backgroundColor: isDragging ? "#EFF6FF" : "#F8FAFC",
                      borderRadius: "12px",
                      padding: "20px 16px",
                      textAlign: "center",
                      cursor: "pointer",
                      transition: "all 0.2s ease",
                      display: "flex",
                      flexDirection: "column",
                      alignItems: "center",
                      justifyContent: "center",
                    }}
                  >
                    <div
                      style={{
                        width: "42px",
                        height: "42px",
                        borderRadius: "50%",
                        backgroundColor: isDragging ? "#DBEAFE" : "#EFF6FF",
                        display: "flex",
                        alignItems: "center",
                        justifyContent: "center",
                        marginBottom: "8px",
                        transition: "all 0.2s ease",
                      }}
                    >
                      <UploadCloud
                        style={{
                          width: "22px",
                          height: "22px",
                          color: "#2563EB",
                        }}
                      />
                    </div>
                    <div style={{ fontSize: "13px", fontWeight: "600", color: "#1E293B" }}>
                      {isDragging ? "Drop file to upload" : "Click to browse or drag & drop file here"}
                    </div>
                    <div style={{ fontSize: "11px", color: "#64748B", marginTop: "3px" }}>
                      Supports PDF, PNG, JPG, or WEBP up to 10MB
                    </div>
                    <button
                      type="button"
                      style={{
                        marginTop: "10px",
                        backgroundColor: "#FFFFFF",
                        border: "1px solid #D0D5DD",
                        borderRadius: "6px",
                        padding: "5px 14px",
                        fontSize: "12px",
                        fontWeight: "600",
                        color: "#374151",
                        cursor: "pointer",
                        display: "inline-flex",
                        alignItems: "center",
                        gap: "6px",
                        boxShadow: "0 1px 2px rgba(0,0,0,0.04)",
                        pointerEvents: "none",
                      }}
                    >
                      <Paperclip style={{ width: "13px", height: "13px", color: "#64748B" }} />
                      <span>Choose File</span>
                    </button>
                  </div>
                )}
              </div>

              <div style={{ marginBottom: "18px" }}>
                <label style={{ display: "block", fontSize: "12px", fontWeight: "600", color: "#475569", marginBottom: "4px" }}>
                  Remarks / Tracking Notes
                </label>
                <textarea
                  rows={2}
                  value={formData.remarks}
                  onChange={(e) => setFormData({ ...formData, remarks: e.target.value })}
                  placeholder="Optional remarks…"
                  style={{ width: "100%", padding: "8px 10px", borderRadius: "6px", border: "1px solid #D0D5DD", fontSize: "13px" }}
                />
              </div>

              <div style={{ display: "flex", justifyContent: "flex-end", gap: "10px" }}>
                <button
                  type="button"
                  onClick={() => { setShowAddModal(false); setEditItem(null); setSelectedFile(null); }}
                  style={{ padding: "8px 16px", borderRadius: "6px", border: "1px solid #D0D5DD", backgroundColor: "#fff", cursor: "pointer", fontSize: "13px" }}
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={saving}
                  style={{ padding: "8px 20px", borderRadius: "6px", border: "none", backgroundColor: "#D97706", color: "#fff", fontWeight: "700", cursor: "pointer", fontSize: "13px" }}
                >
                  {saving ? "Saving…" : editItem ? "Update DO Letter" : "Create DO Letter"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* ── Delete Confirmation Dialog ── */}
      {deleteId && (
        <div
          style={{
            position: "fixed",
            inset: 0,
            backgroundColor: "rgba(0,0,0,0.5)",
            zIndex: 120,
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            padding: "20px",
          }}
          onClick={() => setDeleteId(null)}
        >
          <div
            style={{ backgroundColor: "#FFFFFF", borderRadius: "12px", padding: "24px", maxWidth: "420px", width: "100%", boxShadow: "0 10px 25px rgba(0,0,0,0.2)" }}
            onClick={(e) => e.stopPropagation()}
          >
            <div style={{ display: "flex", alignItems: "center", gap: "10px", color: "#DC2626", marginBottom: "12px" }}>
              <AlertCircle style={{ width: "24px", height: "24px" }} />
              <h3 style={{ fontSize: "16px", fontWeight: "700", margin: 0 }}>Confirm Delete</h3>
            </div>
            <p style={{ fontSize: "13px", color: "#475569", margin: "0 0 20px", lineHeight: "1.5" }}>
              Are you sure you want to permanently delete this DO Letter? This action cannot be undone.
            </p>
            <div style={{ display: "flex", justifyContent: "flex-end", gap: "10px" }}>
              <button
                onClick={() => setDeleteId(null)}
                style={{ padding: "8px 14px", borderRadius: "6px", border: "1px solid #D0D5DD", backgroundColor: "#fff", cursor: "pointer", fontSize: "13px" }}
              >
                Cancel
              </button>
              <button
                onClick={handleConfirmDelete}
                style={{ padding: "8px 18px", borderRadius: "6px", border: "none", backgroundColor: "#DC2626", color: "#fff", fontWeight: "700", cursor: "pointer", fontSize: "13px" }}
              >
                Delete Letter
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
