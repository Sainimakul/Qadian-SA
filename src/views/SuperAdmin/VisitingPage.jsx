"use client";

import React, { useState, useEffect, useCallback, useMemo } from "react";
import { useLanguage } from "@/context/LanguageContext";
import { visitorLogsApi, boothsApi } from "@/lib/api";
import { toast } from "react-toastify";
import {
  UserCheck, Search, Filter, RefreshCw, Plus, Edit2, Trash2,
  ChevronRight, X, Check, AlertCircle, Phone, MapPin, Calendar,
  Clock, CheckCircle2, User, HelpCircle, FileText, Upload,
  Lock, CheckCircle
} from "lucide-react";
import SearchableSelect from "@/components/ui/SearchableSelect";
import VisitorLogBulkUpload from "./VisitorLogBulkUpload";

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

export default function VisitingPage() {
  const { t } = useLanguage();

  // View mode: 'list' or 'bulk'
  const [viewMode, setViewMode] = useState("list");

  // Data state
  const [visitors, setVisitors] = useState([]);
  const [totalCount, setTotalCount] = useState(0);
  const [stats, setStats] = useState(null);
  const [loading, setLoading] = useState(true);
  const [booths, setBooths] = useState([]);
  const [localities, setLocalities] = useState([]);

  // Filters
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState("");
  const [categoryFilter, setCategoryFilter] = useState("");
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
    visitorName: "",
    address: "",
    contactNumber: "",
    purposeOfVisit: "",
    purposeCategory: "personal",
    visitDate: new Date().toISOString().slice(0, 16),
    handledByStaff: "",
    status: "Pending",
    boothId: "",
    boothNumber: "",
    localityId: "",
    localityName: "",
    remarks: "",
  });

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

  // Booth change handler
  const handleBoothChange = (bId) => {
    const b = booths.find((item) => String(item.id) === String(bId));
    if (b) {
      const locId = b.localityId ? String(b.localityId) : (b.locality?.id ? String(b.locality.id) : "");
      const locName = b.locality?.name || b.localityName || "";
      setFormData((prev) => ({
        ...prev,
        boothId: String(b.id),
        boothNumber: String(b.boothNumber || ""),
        localityId: prev.localityId || locId,
        localityName: prev.localityName || locName,
      }));
    } else {
      setFormData((prev) => ({
        ...prev,
        boothId: "",
        boothNumber: "",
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
        category: categoryFilter || undefined,
      };

      const [res, statsRes] = await Promise.all([
        visitorLogsApi.list(params),
        visitorLogsApi.stats().catch(() => null),
      ]);

      if (res?.success && res?.data) {
        setVisitors(res.data.visitors || []);
        setTotalCount(res.data.total || 0);
      }
      if (statsRes?.success && statsRes?.data) {
        setStats(statsRes.data);
      }
    } catch (err) {
      console.error("Failed to load visitor logs:", err);
      toast.error(err?.message || "Failed to load visitor logs");
    } finally {
      setLoading(false);
    }
  }, [page, limit, search, statusFilter, categoryFilter]);

  useEffect(() => {
    fetchData();
  }, [fetchData]);

  // Open Add Modal
  const handleOpenAdd = () => {
    setFormData({
      visitorName: "",
      address: "",
      contactNumber: "",
      purposeOfVisit: "",
      purposeCategory: "personal",
      visitDate: new Date().toISOString().slice(0, 16),
      handledByStaff: "",
      status: "Pending",
      boothId: "",
      boothNumber: "",
      localityId: "",
      localityName: "",
      remarks: "",
    });
    setShowAddModal(true);
  };

  // Open Edit Modal
  const handleOpenEdit = (item, e) => {
    if (e) e.stopPropagation();
    setEditItem(item);

    // Find matching booth by id or boothNumber
    const matchedBooth = booths.find((b) => {
      if (item.boothId && String(b.id) === String(item.boothId)) return true;
      if (item.boothNumber && String(b.boothNumber) === String(item.boothNumber).replace(/\D/g, "")) return true;
      return false;
    });

    const bId = matchedBooth ? String(matchedBooth.id) : (item.boothId ? String(item.boothId) : "");
    const bNum = matchedBooth ? String(matchedBooth.boothNumber) : (item.boothNumber ? String(item.boothNumber) : "");
    const locId = matchedBooth?.localityId
      ? String(matchedBooth.localityId)
      : (matchedBooth?.locality?.id ? String(matchedBooth.locality.id) : "");
    const locName = item.localityName || matchedBooth?.localityName || matchedBooth?.locality?.name || "";

    setFormData({
      visitorName: item.visitorName || "",
      address: item.address || "",
      contactNumber: item.contactNumber || "",
      purposeOfVisit: item.purposeOfVisit || "",
      purposeCategory: item.purposeCategory || "personal",
      visitDate: item.visitDate ? new Date(item.visitDate).toISOString().slice(0, 16) : new Date().toISOString().slice(0, 16),
      handledByStaff: item.handledByStaff || "",
      status: item.status || "Pending",
      boothId: bId,
      boothNumber: bNum,
      localityId: locId,
      localityName: locName,
      remarks: item.remarks || "",
    });
  };

  // Save Add
  const handleSaveAdd = async (e) => {
    e.preventDefault();
    if (!formData.visitorName.trim()) {
      toast.warn("Visitor Name is required");
      return;
    }
    if (!formData.localityId && !formData.localityName) {
      toast.warn("Please select a Locality");
      return;
    }
    if (!formData.boothId && !formData.boothNumber) {
      toast.warn("Please select a Booth");
      return;
    }
    if (!formData.purposeOfVisit.trim()) {
      toast.warn("Purpose of Visit is required");
      return;
    }

    setSaving(true);
    try {
      const res = await visitorLogsApi.create(formData);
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

  // Save Edit
  const handleSaveEdit = async (e) => {
    e.preventDefault();
    if (!formData.visitorName.trim()) {
      toast.warn("Visitor Name is required");
      return;
    }
    if (!formData.localityId && !formData.localityName) {
      toast.warn("Please select a Locality");
      return;
    }
    if (!formData.boothId && !formData.boothNumber) {
      toast.warn("Please select a Booth");
      return;
    }
    if (!formData.purposeOfVisit.trim()) {
      toast.warn("Purpose of Visit is required");
      return;
    }

    setSaving(true);
    try {
      const res = await visitorLogsApi.update(editItem.id, formData);
      if (res?.success) {
        toast.success("Visitor record updated successfully");
        setEditItem(null);
        if (detailItem?.id === editItem.id) {
          setDetailItem(res.data?.visitor || { ...detailItem, ...formData });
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

  return (
    <div style={{ padding: "24px 32px", maxWidth: "1600px", margin: "0 auto" }}>
      {/* ── Page Header ── */}
      <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", marginBottom: "22px", flexWrap: "wrap", gap: "16px" }}>
        <div>
          <div style={{ display: "flex", alignItems: "center", gap: "10px" }}>
            <div style={{ width: "38px", height: "38px", borderRadius: "10px", backgroundColor: "#0D9488", display: "flex", alignItems: "center", justifyContent: "center", color: "#FFFFFF" }}>
              <UserCheck style={{ width: "22px", height: "22px" }} />
            </div>
            <h1 style={{ fontSize: "22px", fontWeight: "800", color: "#021A32", margin: 0 }}>
              {t("visiting.title") || "Visiting Management"}
            </h1>
          </div>
          <p style={{ fontSize: "13px", color: "#667085", margin: "4px 0 0" }}>
            {t("visiting.subtitle") || "Record citizen visits, addresses, contact details, and purpose of visit with resolution status."}
          </p>
        </div>

        <div style={{ display: "flex", gap: "10px" }}>
          <button
            onClick={handleOpenAdd}
            style={{
              backgroundColor: "#0D9488",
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
              boxShadow: "0 2px 6px rgba(13, 148, 136, 0.25)",
            }}
          >
            <Plus style={{ width: "16px", height: "16px" }} />
            <span>{t("visiting.addVisitor") || "Log New Visitor"}</span>
          </button>

          <button
            onClick={() => setViewMode("bulk")}
            style={{
              backgroundColor: "#059669",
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
              boxShadow: "0 2px 6px rgba(5, 150, 105, 0.25)",
            }}
          >
            <Upload style={{ width: "16px", height: "16px" }} />
            <span>Import</span>
          </button>
        </div>
      </div>

      {/* ── View Mode Tabs ── */}
      <div style={{ display: "flex", gap: "24px", borderBottom: "1px solid #E4E7EC", marginBottom: "20px" }}>
        <button
          onClick={() => setViewMode("list")}
          style={{
            padding: "12px 0",
            fontSize: "14px",
            fontWeight: viewMode === "list" ? "700" : "500",
            color: viewMode === "list" ? "#0D9488" : "#667085",
            border: "none",
            background: "transparent",
            cursor: "pointer",
            borderBottom: viewMode === "list" ? "2px solid #0D9488" : "2px solid transparent",
            transition: "all 0.2s",
          }}
        >
          <UserCheck style={{ width: "16px", height: "16px", display: "inline", marginRight: "6px" }} />
          Visitor Records
        </button>
        <button
          onClick={() => setViewMode("bulk")}
          style={{
            padding: "12px 0",
            fontSize: "14px",
            fontWeight: viewMode === "bulk" ? "700" : "500",
            color: viewMode === "bulk" ? "#0D9488" : "#667085",
            border: "none",
            background: "transparent",
            cursor: "pointer",
            borderBottom: viewMode === "bulk" ? "2px solid #0D9488" : "2px solid transparent",
            transition: "all 0.2s",
          }}
        >
          <Upload style={{ width: "16px", height: "16px", display: "inline", marginRight: "6px" }} />
          Bulk Upload
        </button>
      </div>

      {/* ── Bulk Upload View ── */}
      {viewMode === "bulk" && (
        <VisitorLogBulkUpload />
      )}

      {/* ── List View ── */}
      {viewMode === "list" && (
      <>

      {/* ── Top KPI Stat Cards ── */}
      <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(200px, 1fr))", gap: "14px", marginBottom: "20px" }}>
        <div style={{ backgroundColor: "#FFFFFF", padding: "16px 20px", borderRadius: "12px", border: "1px solid #E4E7EC", boxShadow: "0 1px 3px rgba(0,0,0,0.03)" }}>
          <div style={{ fontSize: "12px", color: "#64748B", fontWeight: "600" }}>{t("visiting.kpiTotal") || "Total Visitors Logged"}</div>
          <div style={{ fontSize: "24px", fontWeight: "800", color: "#0F172A", marginTop: "4px" }}>
            {stats?.total ?? totalCount}
          </div>
        </div>

        <div style={{ backgroundColor: "#FFFFFF", padding: "16px 20px", borderRadius: "12px", border: "1px solid #E4E7EC", boxShadow: "0 1px 3px rgba(0,0,0,0.03)" }}>
          <div style={{ fontSize: "12px", color: "#64748B", fontWeight: "600" }}>{t("visiting.kpiToday") || "Today's Visitors"}</div>
          <div style={{ fontSize: "24px", fontWeight: "800", color: "#0D9488", marginTop: "4px" }}>
            {stats?.todayCount ?? "—"}
          </div>
        </div>

        <div style={{ backgroundColor: "#FFFFFF", padding: "16px 20px", borderRadius: "12px", border: "1px solid #E4E7EC", boxShadow: "0 1px 3px rgba(0,0,0,0.03)" }}>
          <div style={{ fontSize: "12px", color: "#64748B", fontWeight: "600" }}>{t("visiting.kpiPending") || "Pending Action"}</div>
          <div style={{ fontSize: "24px", fontWeight: "800", color: "#D97706", marginTop: "4px" }}>
            {stats?.byStatus?.pending ?? "—"}
          </div>
        </div>

        <div style={{ backgroundColor: "#FFFFFF", padding: "16px 20px", borderRadius: "12px", border: "1px solid #E4E7EC", boxShadow: "0 1px 3px rgba(0,0,0,0.03)" }}>
          <div style={{ fontSize: "12px", color: "#64748B", fontWeight: "600" }}>{t("visiting.kpiActionTaken") || "Completed / Handled"}</div>
          <div style={{ fontSize: "24px", fontWeight: "800", color: "#059669", marginTop: "4px" }}>
            {stats?.byStatus?.completed ?? "—"}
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
            placeholder={t("visiting.searchPlaceholder") || "Search by Visitor Name, Contact, Address, Purpose…"}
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
          <option value="">{t("visiting.allStatuses") || "All Statuses"}</option>
          {STATUSES.map((st) => (
            <option key={st} value={st}>{st}</option>
          ))}
        </select>

        {/* Category Filter */}
        <select
          value={categoryFilter}
          onChange={(e) => { setCategoryFilter(e.target.value); setPage(1); }}
          style={{ padding: "8px 12px", borderRadius: "8px", border: "1px solid #D0D5DD", fontSize: "13px", backgroundColor: "#fff" }}
        >
          <option value="">{t("visiting.allCategories") || "All Purpose Categories"}</option>
          {PURPOSE_CATEGORIES.map((c) => (
            <option key={c.key} value={c.key}>{c.label}</option>
          ))}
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
          <div>Loading visitor logs…</div>
        </div>
      ) : visitors.length === 0 ? (
        <div style={{ backgroundColor: "#FFFFFF", padding: "60px", textAlign: "center", borderRadius: "12px", border: "1px solid #E4E7EC", color: "#64748B" }}>
          <UserCheck style={{ width: "36px", height: "36px", color: "#CBD5E1", margin: "0 auto 10px" }} />
          <h3 style={{ fontSize: "16px", fontWeight: "700", color: "#0F172A", margin: "0 0 4px" }}>No visitor records found</h3>
          <p style={{ fontSize: "13px", margin: 0 }}>Try clearing filters or click "Log New Visitor" to record an entry.</p>
        </div>
      ) : (
        <div style={{ display: "flex", flexDirection: "column", gap: "10px" }}>
          {visitors.map((item) => {
            const isCompleted = item.status === "Completed";
            const isActionTaken = item.status === "Action Taken";
            const isInProgress = item.status === "In Progress";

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
                  e.currentTarget.style.borderColor = "#0D9488";
                  e.currentTarget.style.backgroundColor = "#F0FDFA";
                }}
                onMouseLeave={(e) => {
                  e.currentTarget.style.borderColor = "#E2E8F0";
                  e.currentTarget.style.backgroundColor = "#FFFFFF";
                }}
              >
                {/* Horizontal Column 1: Visitor Avatar + Name & Phone */}
                <div style={{ display: "flex", alignItems: "center", gap: "14px", minWidth: "220px", flex: 1.1 }}>
                  <div style={{ width: "42px", height: "42px", borderRadius: "21px", backgroundColor: "#F0FDFA", display: "flex", alignItems: "center", justifyContent: "center", color: "#0D9488", flexShrink: 0 }}>
                    <UserCheck style={{ width: "20px", height: "20px" }} />
                  </div>
                  <div>
                    <div style={{ fontSize: "15px", fontWeight: "800", color: "#0F172A" }}>
                      {item.visitorName}
                    </div>
                    <div style={{ fontSize: "12px", color: "#64748B", display: "flex", alignItems: "center", gap: "4px", marginTop: "2px" }}>
                      <Phone style={{ width: "11px", height: "11px" }} />
                      <span>{item.contactNumber || "No contact"}</span>
                    </div>
                  </div>
                </div>

                {/* Horizontal Column 2: Address & Location */}
                <div style={{ minWidth: "160px", flex: 1 }}>
                  <div style={{ fontSize: "11px", color: "#94A3B8", textTransform: "uppercase", fontWeight: "600" }}>Address / Location</div>
                  <div style={{ fontSize: "13px", fontWeight: "600", color: "#334155", display: "flex", alignItems: "center", gap: "4px", marginTop: "2px" }}>
                    <MapPin style={{ width: "12px", height: "12px", color: "#94A3B8", flexShrink: 0 }} />
                    <span style={{ overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>
                      {item.address || (item.boothNumber ? `Booth #${item.boothNumber}` : "—")}
                    </span>
                  </div>
                </div>

                {/* Horizontal Column 3: Purpose of Visit snippet */}
                <div style={{ minWidth: "200px", flex: 1.4 }}>
                  <div style={{ fontSize: "11px", color: "#94A3B8", textTransform: "uppercase", fontWeight: "600" }}>Purpose of Visit</div>
                  <div style={{ fontSize: "13px", color: "#334155", marginTop: "2px", overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>
                    {item.purposeOfVisit}
                  </div>
                </div>

                {/* Horizontal Column 4: Visit Date */}
                <div style={{ minWidth: "110px", flex: 0.7 }}>
                  <div style={{ fontSize: "11px", color: "#94A3B8", textTransform: "uppercase", fontWeight: "600" }}>Visit Date</div>
                  <div style={{ fontSize: "12px", fontWeight: "600", color: "#334155", marginTop: "2px" }}>
                    {new Date(item.visitDate || item.createdAt).toLocaleDateString("en-IN", { day: "numeric", month: "short", year: "numeric" })}
                  </div>
                </div>

                {/* Horizontal Column 5: Status Pill */}
                <div style={{ minWidth: "110px", flex: 0.7 }}>
                  <div style={{ fontSize: "11px", color: "#94A3B8", textTransform: "uppercase", fontWeight: "600", marginBottom: "3px" }}>Status</div>
                  <span
                    style={{
                      display: "inline-block",
                      padding: "3px 8px",
                      borderRadius: "6px",
                      fontSize: "11px",
                      fontWeight: "700",
                      backgroundColor: isCompleted ? "#DCFCE7" : isActionTaken ? "#CCFBF1" : isInProgress ? "#EFF6FF" : "#FEF3C7",
                      color: isCompleted ? "#15803D" : isActionTaken ? "#0F766E" : isInProgress ? "#1D4ED8" : "#B45309",
                    }}
                  >
                    {item.status}
                  </span>
                </div>

                {/* Horizontal Column 6: Action Buttons (Edit & Delete) */}
                <div style={{ display: "flex", alignItems: "center", gap: "8px", flexShrink: 0 }}>
                  <button
                    onClick={(e) => handleOpenEdit(item, e)}
                    title="Edit Visitor Log"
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
                    title="Delete Visitor Log"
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
            Showing {visitors.length} of {totalCount} records (Page {page} of {totalPages})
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
                <div style={{ fontSize: "18px", fontWeight: "800" }}>{detailItem.visitorName}</div>
                <div style={{ fontSize: "12px", color: "#94A3B8", marginTop: "2px" }}>
                  {detailItem.contactNumber || "No phone provided"}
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
                  <div style={{ fontSize: "14px", fontWeight: "700", color: "#0D9488", marginTop: "4px" }}>{detailItem.status}</div>
                </div>

                <div>
                  <div style={{ fontSize: "11px", color: "#94A3B8", textTransform: "uppercase", fontWeight: "700" }}>Visit Date &amp; Time</div>
                  <div style={{ fontSize: "13px", fontWeight: "600", color: "#0F172A", marginTop: "4px" }}>
                    {new Date(detailItem.visitDate || detailItem.createdAt).toLocaleString("en-IN")}
                  </div>
                </div>

                <div>
                  <div style={{ fontSize: "11px", color: "#94A3B8", textTransform: "uppercase", fontWeight: "700" }}>Visitor Name</div>
                  <div style={{ fontSize: "14px", fontWeight: "600", color: "#0F172A", marginTop: "4px" }}>{detailItem.visitorName}</div>
                </div>

                <div>
                  <div style={{ fontSize: "11px", color: "#94A3B8", textTransform: "uppercase", fontWeight: "700" }}>Contact Number</div>
                  <div style={{ fontSize: "14px", fontWeight: "600", color: "#0F172A", marginTop: "4px" }}>{detailItem.contactNumber || "—"}</div>
                </div>

                <div>
                  <div style={{ fontSize: "11px", color: "#94A3B8", textTransform: "uppercase", fontWeight: "700" }}>Handled By Staff</div>
                  <div style={{ fontSize: "13px", fontWeight: "600", color: "#0F172A", marginTop: "4px" }}>{detailItem.handledByStaff || "—"}</div>
                </div>

                <div>
                  <div style={{ fontSize: "11px", color: "#94A3B8", textTransform: "uppercase", fontWeight: "700" }}>Locality / Area</div>
                  <div style={{ fontSize: "13px", fontWeight: "600", color: "#0F172A", marginTop: "4px", display: "flex", alignItems: "center", gap: "5px" }}>
                    <MapPin style={{ width: "13px", height: "13px", color: "#0D9488" }} />
                    <span>{detailItem.localityName || detailItem.booth?.localityName || "—"}</span>
                  </div>
                </div>

                <div>
                  <div style={{ fontSize: "11px", color: "#94A3B8", textTransform: "uppercase", fontWeight: "700" }}>Booth</div>
                  <div style={{ fontSize: "13px", fontWeight: "600", color: "#0F172A", marginTop: "4px" }}>
                    {detailItem.boothNumber ? (
                      <span style={{ display: "inline-flex", alignItems: "center", gap: "4px", backgroundColor: "#F0FDFA", color: "#0D9488", padding: "2px 8px", borderRadius: "4px", fontWeight: "700" }}>
                        <CheckCircle style={{ width: "12px", height: "12px" }} />
                        {detailItem.boothNumber.toLowerCase().includes("booth") ? detailItem.boothNumber : `Booth #${detailItem.boothNumber}`}
                      </span>
                    ) : "—"}
                  </div>
                </div>
              </div>

              {detailItem.address && (
                <div style={{ backgroundColor: "#F8FAFC", padding: "14px", borderRadius: "8px", border: "1px solid #E2E8F0", marginBottom: "14px" }}>
                  <div style={{ fontSize: "11px", color: "#94A3B8", textTransform: "uppercase", fontWeight: "700", marginBottom: "4px" }}>Address / Pind / Patti</div>
                  <div style={{ fontSize: "13px", color: "#334155", lineHeight: "1.5" }}>{detailItem.address}</div>
                </div>
              )}

              <div style={{ backgroundColor: "#F0FDFA", padding: "16px", borderRadius: "8px", border: "1px solid #CCFBF1", marginBottom: "14px" }}>
                <div style={{ fontSize: "11px", color: "#0F766E", textTransform: "uppercase", fontWeight: "700", marginBottom: "6px" }}>Purpose of Visit</div>
                <div style={{ fontSize: "14px", color: "#134E4A", lineHeight: "1.6", fontWeight: "500" }}>{detailItem.purposeOfVisit}</div>
              </div>

              {detailItem.remarks && (
                <div style={{ backgroundColor: "#F8FAFC", padding: "14px", borderRadius: "8px", border: "1px solid #E2E8F0", marginBottom: "14px" }}>
                  <div style={{ fontSize: "11px", color: "#94A3B8", textTransform: "uppercase", fontWeight: "700", marginBottom: "4px" }}>Action Notes / Remarks</div>
                  <div style={{ fontSize: "13px", color: "#334155", lineHeight: "1.5" }}>{detailItem.remarks}</div>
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
      </>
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
          onClick={() => { setShowAddModal(false); setEditItem(null); }}
        >
          <div
            style={{
              backgroundColor: "#FFFFFF",
              borderRadius: "16px",
              width: "100%",
              maxWidth: "680px",
              maxHeight: "90vh",
              overflowY: "auto",
              padding: "24px",
              boxShadow: "0 20px 40px rgba(0,0,0,0.2)",
            }}
            onClick={(e) => e.stopPropagation()}
          >
            <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", marginBottom: "18px" }}>
              <h2 style={{ fontSize: "18px", fontWeight: "800", color: "#0F172A", margin: 0 }}>
                {editItem ? "Edit Visitor Record" : "Log New Visitor"}
              </h2>
              <button
                onClick={() => { setShowAddModal(false); setEditItem(null); }}
                style={{ background: "none", border: "none", cursor: "pointer", color: "#94A3B8" }}
              >
                <X style={{ width: "20px", height: "20px" }} />
              </button>
            </div>

            <form onSubmit={editItem ? handleSaveEdit : handleSaveAdd}>
              <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "12px", marginBottom: "14px" }}>
                <div>
                  <label style={{ display: "block", fontSize: "12px", fontWeight: "600", color: "#475569", marginBottom: "4px" }}>
                    Visitor Name *
                  </label>
                  <input
                    type="text"
                    required
                    placeholder="e.g. Dilbagh Singh, Kulwant Rai"
                    value={formData.visitorName}
                    onChange={(e) => setFormData({ ...formData, visitorName: e.target.value })}
                    style={{ width: "100%", padding: "8px 10px", borderRadius: "6px", border: "1px solid #D0D5DD", fontSize: "13px" }}
                  />
                </div>

                <div>
                  <label style={{ display: "block", fontSize: "12px", fontWeight: "600", color: "#475569", marginBottom: "4px" }}>
                    Contact Number
                  </label>
                  <input
                    type="text"
                    placeholder="10-digit mobile"
                    value={formData.contactNumber}
                    onChange={(e) => setFormData({ ...formData, contactNumber: e.target.value })}
                    style={{ width: "100%", padding: "8px 10px", borderRadius: "6px", border: "1px solid #D0D5DD", fontSize: "13px" }}
                  />
                </div>
              </div>

              {/* ── Locality & Booth Information (Cascading - just like mobile app) ── */}
              <div
                style={{
                  backgroundColor: "#F8FAFC",
                  border: "1px solid #E2E8F0",
                  borderRadius: "10px",
                  padding: "14px 16px",
                  marginBottom: "14px",
                }}
              >
                <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", marginBottom: "10px" }}>
                  <div style={{ display: "flex", alignItems: "center", gap: "6px" }}>
                    <MapPin style={{ width: "14px", height: "14px", color: "#0D9488" }} />
                    <span style={{ fontSize: "12px", fontWeight: "700", color: "#0F172A", textTransform: "uppercase", letterSpacing: "0.5px" }}>
                      Locality &amp; Booth Information *
                    </span>
                  </div>
                  <span style={{ fontSize: "11px", color: "#64748B" }}>
                    {localities.length > 0 ? `${localities.length} Localities • ${booths.length} Booths` : "Loading areas…"}
                  </span>
                </div>

                <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "12px" }}>
                  <div>
                    <label style={{ display: "block", fontSize: "12px", fontWeight: "600", color: "#334155", marginBottom: "4px" }}>
                      Locality / Village *
                    </label>
                    <SearchableSelect
                      options={localityOptions}
                      value={formData.localityId}
                      onChange={handleLocalityChange}
                      placeholder="Select locality / village…"
                      searchPlaceholder="Search locality…"
                      style={{ width: "100%" }}
                    />
                    {formData.localityName && (
                      <div style={{ fontSize: "11px", color: "#0D9488", marginTop: "4px", fontWeight: "500" }}>
                        Selected: {formData.localityName}
                      </div>
                    )}
                  </div>

                  <div>
                    <label style={{ display: "block", fontSize: "12px", fontWeight: "600", color: "#334155", marginBottom: "4px" }}>
                      Booth Number *
                    </label>
                    <SearchableSelect
                      options={boothSelectOptions}
                      value={formData.boothId}
                      onChange={handleBoothChange}
                      placeholder={
                        formData.localityId
                          ? `Select booth (${boothsForLocality.length} available)…`
                          : "Select locality first…"
                      }
                      searchPlaceholder="Search booth number or name…"
                      disabled={!formData.localityId && boothsForLocality.length === booths.length}
                      style={{ width: "100%" }}
                    />
                    <div style={{ display: "flex", alignItems: "center", gap: "4px", fontSize: "11px", color: "#64748B", marginTop: "4px" }}>
                      <Lock style={{ width: "11px", height: "11px", color: "#94A3B8" }} />
                      <span>Verified list only (cannot be typed manually)</span>
                    </div>
                  </div>
                </div>

                {selectedBoothObj && (
                  <div
                    style={{
                      marginTop: "10px",
                      padding: "8px 12px",
                      borderRadius: "6px",
                      backgroundColor: "#F0FDFA",
                      border: "1px solid #CCFBF1",
                      display: "flex",
                      alignItems: "center",
                      gap: "8px",
                      fontSize: "12px",
                      color: "#0F766E",
                      fontWeight: "500",
                    }}
                  >
                    <CheckCircle style={{ width: "14px", height: "14px", color: "#0D9488", flexShrink: 0 }} />
                    <span>
                      Booth #{selectedBoothObj.boothNumber}
                      {selectedBoothObj.name ? ` — ${selectedBoothObj.name}` : ""}
                      {selectedBoothObj.totalVoters ? ` (${selectedBoothObj.totalVoters} voters)` : ""}
                    </span>
                  </div>
                )}
              </div>

              <div style={{ marginBottom: "14px" }}>
                <label style={{ display: "block", fontSize: "12px", fontWeight: "600", color: "#475569", marginBottom: "4px" }}>
                  Address / Pind / Patti
                </label>
                <input
                  type="text"
                  placeholder="e.g. Bhagatpura patti, Kot Todar Mal, Qadian"
                  value={formData.address}
                  onChange={(e) => setFormData({ ...formData, address: e.target.value })}
                  style={{ width: "100%", padding: "8px 10px", borderRadius: "6px", border: "1px solid #D0D5DD", fontSize: "13px" }}
                />
              </div>

              <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "12px", marginBottom: "14px" }}>
                <div>
                  <label style={{ display: "block", fontSize: "12px", fontWeight: "600", color: "#475569", marginBottom: "4px" }}>
                    Visit Date &amp; Time
                  </label>
                  <input
                    type="datetime-local"
                    value={formData.visitDate}
                    onChange={(e) => setFormData({ ...formData, visitDate: e.target.value })}
                    style={{ width: "100%", padding: "8px 10px", borderRadius: "6px", border: "1px solid #D0D5DD", fontSize: "13px" }}
                  />
                </div>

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
              </div>

              <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "12px", marginBottom: "14px" }}>
                <div>
                  <label style={{ display: "block", fontSize: "12px", fontWeight: "600", color: "#475569", marginBottom: "4px" }}>
                    Handled By Staff / MLA
                  </label>
                  <input
                    type="text"
                    placeholder="Staff name"
                    value={formData.handledByStaff}
                    onChange={(e) => setFormData({ ...formData, handledByStaff: e.target.value })}
                    style={{ width: "100%", padding: "8px 10px", borderRadius: "6px", border: "1px solid #D0D5DD", fontSize: "13px" }}
                  />
                </div>

                <div>
                  <label style={{ display: "block", fontSize: "12px", fontWeight: "600", color: "#475569", marginBottom: "4px" }}>
                    Purpose Category
                  </label>
                  <select
                    value={formData.purposeCategory}
                    onChange={(e) => setFormData({ ...formData, purposeCategory: e.target.value })}
                    style={{ width: "100%", padding: "8px 10px", borderRadius: "6px", border: "1px solid #D0D5DD", fontSize: "13px", backgroundColor: "#fff" }}
                  >
                    {PURPOSE_CATEGORIES.map((c) => (
                      <option key={c.key} value={c.key}>{c.label}</option>
                    ))}
                  </select>
                </div>
              </div>

              <div style={{ marginBottom: "14px" }}>
                <label style={{ display: "block", fontSize: "12px", fontWeight: "600", color: "#475569", marginBottom: "4px" }}>
                  Purpose of Visit *
                </label>
                <textarea
                  rows={3}
                  required
                  placeholder="Detailed description of the issue, grievance or purpose…"
                  value={formData.purposeOfVisit}
                  onChange={(e) => setFormData({ ...formData, purposeOfVisit: e.target.value })}
                  style={{ width: "100%", padding: "8px 10px", borderRadius: "6px", border: "1px solid #D0D5DD", fontSize: "13px" }}
                />
              </div>

              <div style={{ marginBottom: "18px" }}>
                <label style={{ display: "block", fontSize: "12px", fontWeight: "600", color: "#475569", marginBottom: "4px" }}>
                  Action Taken / Remarks
                </label>
                <textarea
                  rows={2}
                  value={formData.remarks}
                  onChange={(e) => setFormData({ ...formData, remarks: e.target.value })}
                  placeholder="Action taken or follow-up note…"
                  style={{ width: "100%", padding: "8px 10px", borderRadius: "6px", border: "1px solid #D0D5DD", fontSize: "13px" }}
                />
              </div>

              <div style={{ display: "flex", justifyContent: "flex-end", gap: "10px" }}>
                <button
                  type="button"
                  onClick={() => { setShowAddModal(false); setEditItem(null); }}
                  style={{ padding: "8px 16px", borderRadius: "6px", border: "1px solid #D0D5DD", backgroundColor: "#fff", cursor: "pointer", fontSize: "13px" }}
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={saving}
                  style={{ padding: "8px 20px", borderRadius: "6px", border: "none", backgroundColor: "#0D9488", color: "#fff", fontWeight: "700", cursor: "pointer", fontSize: "13px" }}
                >
                  {saving ? "Saving…" : editItem ? "Update Record" : "Save Record"}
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
              Are you sure you want to permanently delete this visitor entry? This action cannot be undone.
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
                Delete Record
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
