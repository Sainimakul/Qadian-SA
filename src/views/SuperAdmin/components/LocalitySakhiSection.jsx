"use client";

import React, { useState, useEffect, useCallback, useMemo, useRef } from "react";
import { useSelector } from "react-redux";
import { getSakhiBeneficiaryPermissions } from "@/config/mobilePermissions";
import { sakhiIncentivesApi } from "@/lib/api";
import { toast } from "react-toastify";
import {
  HeartHandshake, Search, RefreshCw, Plus, Edit2, Trash2,
  X, Phone, Eye, ThumbsUp, ThumbsDown, Meh, ChevronLeft, ChevronRight,
  Building2, Users, Upload,
} from "lucide-react";

const WORK_STATUSES = ["DONE", "PENDING", "CALL NOT RECIEVED", "CALL BUSY", "PAYMENT NOT RECIEVED", "NAHI AYE", "DONT KNOW"];
const PERSPECTIVES  = ["HAPPY", "NEUTRAL", "NOT HAPPY"];
const PARTIES       = ["AAP", "Congress", "SAD", "BJP", "NOT SURE", "Other"];
const QUICK_AMOUNTS = ["5000", "4000", "3500", "3000", "2000", "1000", "500"];

const WORK_STATUS_COLOR = (s) => { if (s === "DONE") return { bg: "#DCFCE7", color: "#15803D" }; if (s === "PENDING") return { bg: "#FEF3C7", color: "#B45309" }; return { bg: "#F1F5F9", color: "#64748B" }; };
const PERSPECTIVE_COLOR = (p) => { if (p === "HAPPY") return { bg: "#EFF6FF", color: "#1D4ED8" }; if (p === "NOT HAPPY") return { bg: "#FEE2E2", color: "#DC2626" }; return { bg: "#FEF3C7", color: "#B45309" }; };

const InfoCard = ({ label, value, color }) => (
  <div style={{ background: "#F8FAFC", padding: "10px 14px", borderRadius: 10, border: "1px solid #E8EDF2" }}>
    <div style={{ fontSize: 10, fontWeight: 700, color: "#94A3B8", textTransform: "uppercase", marginBottom: 4, letterSpacing: "0.05em" }}>{label}</div>
    <div style={{ fontSize: 14, fontWeight: 700, color: color || "#0F172A" }}>{value || "—"}</div>
  </div>
);

const emptyBeneficiaryForm = { name: "", mobileNumber: "", preferredParty: "AAP", husbandName: "", husbandMobile: "", husbandPreferredParty: "AAP" };

export default function LocalitySakhiSection({ locality, booths = [], onCountChange }) {
  const user = useSelector(state => state.auth.user);
  const { view: canViewBeneficiaries, add: canAddBeneficiary, edit: canEditBeneficiary, delete: canDeleteBeneficiary, bulk_upload: canBulkUploadBeneficiaries } = getSakhiBeneficiaryPermissions(user);
  const localityId = locality?.id;
  const localityName = locality?.name || "";

  // Data
  const [records, setRecords] = useState([]);
  const [totalCount, setTotalCount] = useState(0);
  const [stats, setStats] = useState(null);
  const [loading, setLoading] = useState(true);

  // Filters
  const [selectedBoothFilter, setSelectedBoothFilter] = useState("");
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState("");
  const [perspectiveFilter, setPerspectiveFilter] = useState("");
  const [page, setPage] = useState(1);
  const limit = 15;

  // Modals
  const [detailItem, setDetailItem] = useState(null);
  const [editItem, setEditItem] = useState(null);
  const [showAddModal, setShowAddModal] = useState(false);
  const [deleteId, setDeleteId] = useState(null);
  const [saving, setSaving] = useState(false);

  // Beneficiary state
  const [beneficiaries, setBeneficiaries]     = useState([]);
  const [bLoading, setBLoading]               = useState(false);
  const [showBeneficiaryModal, setShowBeneficiaryModal] = useState(false);
  const [editBeneficiary, setEditBeneficiary] = useState(null);
  const [deleteBeneficiaryId, setDeleteBeneficiaryId] = useState(null);
  const [bForm, setBForm]                     = useState(emptyBeneficiaryForm);
  const [bSaving, setBSaving]                 = useState(false);

  // Beneficiary bulk upload
  const [showBulkModal, setShowBulkModal]   = useState(false);
  const [bulkFile, setBulkFile]             = useState(null);
  const [bulkPreview, setBulkPreview]       = useState(null);
  const [bulkParsing, setBulkParsing]       = useState(false);
  const [bulkUploading, setBulkUploading]   = useState(false);
  const bulkFileRef = useRef(null);

  // Form State
  const initialForm = {
    constituencyName: "Qadian",
    localityId: localityId || "",
    localityName: localityName || "",
    boothId: booths[0]?.id || "",
    boothNumber: booths[0]?.boothNumber ? String(booths[0].boothNumber) : "",
    sakhiName: "",
    sakhiCode: "",
    mobileNumber: "",
    incentiveAmount: "5000",
    husbandPreference: "AAP",
    votePreference: "AAP",
    workStatus: "DONE",
    personalPerspective: "HAPPY",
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
        workStatus: statusFilter || undefined,
        personalPerspective: perspectiveFilter || undefined,
      };

      const [res, statsRes] = await Promise.all([
        sakhiIncentivesApi.list(params),
        sakhiIncentivesApi.stats({
          localityId,
          localityName,
          boothId: selectedBoothFilter || undefined,
        }).catch(() => null),
      ]);

      if (res?.success && res?.data) {
        const list = res.data.incentives || [];
        const count = res.data.total || 0;
        setRecords(list);
        setTotalCount(count);
        if (!selectedBoothFilter && onCountChange) onCountChange(count);
      }
      if (statsRes?.success && statsRes?.data) {
        setStats(statsRes.data);
      }
    } catch (err) {
      console.error("Failed to load locality Sakhi data:", err);
      toast.error(err?.message || "Failed to load Sakhi data");
    } finally {
      setLoading(false);
    }
  }, [localityId, localityName, selectedBoothFilter, page, limit, search, statusFilter, perspectiveFilter, onCountChange]);

  useEffect(() => {
    fetchData();
  }, [fetchData]);

  const handleOpenAdd = () => {
    const defaultBooth = (selectedBoothFilter && booths.find(b => String(b.id) === String(selectedBoothFilter))) || booths[0] || null;
    setFormData({
      ...initialForm,
      localityId: localityId || "",
      localityName: localityName || "",
      boothId: defaultBooth?.id || "",
      boothNumber: defaultBooth?.boothNumber ? String(defaultBooth.boothNumber) : "",
    });
    setShowAddModal(true);
  };

  const handleOpenEdit = (item, e) => {
    if (e) e.stopPropagation();
    setEditItem(item);
    setBeneficiaries([]);
    fetchBeneficiaries(item.id);
    setFormData({
      constituencyName: item.constituencyName || "Qadian",
      localityId: localityId || "",
      localityName: item.localityName || localityName || "",
      boothId: item.boothId || "",
      boothNumber: item.boothNumber || "",
      sakhiName: item.sakhiName || "",
      sakhiCode: item.sakhiCode || "",
      mobileNumber: item.mobileNumber || "",
      incentiveAmount: String(item.incentiveAmount !== undefined && item.incentiveAmount !== null ? item.incentiveAmount : 5000),
      husbandPreference: item.husbandPreference || "AAP",
      votePreference: item.votePreference || "AAP",
      workStatus: item.workStatus || "DONE",
      personalPerspective: item.personalPerspective || "HAPPY",
      remarks: item.remarks || "",
    });
  };

  const handleSaveAdd = async (e) => {
    e.preventDefault();
    if (!formData.sakhiName.trim()) {
      toast.warn("Sakhi Name is required");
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
        sakhiName: formData.sakhiName.trim(),
        localityName: localityName || formData.localityName || null,
        incentiveAmount: formData.incentiveAmount !== "" ? parseFloat(formData.incentiveAmount) : 5000,
        mobileNumber: formData.mobileNumber?.trim() || null,
        sakhiCode: formData.sakhiCode?.trim() || null,
        remarks: formData.remarks?.trim() || null,
      };

      const res = await sakhiIncentivesApi.create(payload);
      if (res?.success) {
        toast.success("Sakhi record created successfully");
        setShowAddModal(false);
        fetchData();
      } else {
        toast.error(res?.message || "Failed to create Sakhi record");
      }
    } catch (err) {
      toast.error(err?.message || "Server error");
    } finally {
      setSaving(false);
    }
  };

  const handleSaveEdit = async (e) => {
    e.preventDefault();
    if (!formData.sakhiName.trim()) {
      toast.warn("Sakhi Name is required");
      return;
    }
    setSaving(true);
    try {
      const payload = {
        ...formData,
        sakhiName: formData.sakhiName.trim(),
        localityName: localityName || formData.localityName || null,
        incentiveAmount: formData.incentiveAmount !== "" ? parseFloat(formData.incentiveAmount) : 5000,
        mobileNumber: formData.mobileNumber?.trim() || null,
        sakhiCode: formData.sakhiCode?.trim() || null,
        remarks: formData.remarks?.trim() || null,
      };

      const res = await sakhiIncentivesApi.update(editItem.id, payload);
      if (res?.success) {
        toast.success("Sakhi record updated successfully");
        setEditItem(null);
        if (detailItem?.id === editItem.id) {
          setDetailItem(res.data?.incentive || { ...detailItem, ...payload });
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
      const res = await sakhiIncentivesApi.delete(deleteId);
      if (res?.success) {
        toast.success("Sakhi record deleted successfully");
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

  // ── Beneficiary handlers ──
  const fetchBeneficiaries = useCallback(async (sakhiId) => {
    if (!canViewBeneficiaries || !sakhiId) return;
    setBLoading(true);
    try {
      const res = await sakhiIncentivesApi.listBeneficiaries(sakhiId);
      if (res?.success) setBeneficiaries(res.data.beneficiaries || []);
    } catch { /* silent */ }
    finally { setBLoading(false); }
  }, [canViewBeneficiaries]);

  const handleOpenDetail = (item) => { setDetailItem(item); setBeneficiaries([]); fetchBeneficiaries(item.id); };
  const handleOpenAddBeneficiary = () => { setBForm(emptyBeneficiaryForm); setEditBeneficiary(null); setShowBeneficiaryModal(true); };
  const handleOpenEditBeneficiary = (b) => { setEditBeneficiary(b); setBForm({ name: b.name || "", mobileNumber: b.mobileNumber || "", preferredParty: b.preferredParty || "AAP", husbandName: b.husbandName || "", husbandMobile: b.husbandMobile || "", husbandPreferredParty: b.husbandPreferredParty || "AAP" }); setShowBeneficiaryModal(true); };

  const handleSaveBeneficiary = async (e) => {
    e.preventDefault();
    if (editBeneficiary ? !canEditBeneficiary : !canAddBeneficiary) return;
    if (!bForm.name.trim()) { toast.warn("Beneficiary name is required"); return; }
    const sakhiId = editItem?.id || detailItem?.id;
    if (!sakhiId) return;
    setBSaving(true);
    try {
      const res = editBeneficiary
        ? await sakhiIncentivesApi.updateBeneficiary(sakhiId, editBeneficiary.id, bForm)
        : await sakhiIncentivesApi.createBeneficiary(sakhiId, bForm);
      if (res?.success) { toast.success(editBeneficiary ? "Beneficiary updated" : "Beneficiary added"); setShowBeneficiaryModal(false); fetchBeneficiaries(sakhiId); }
      else toast.error(res?.message || "Failed to save");
    } catch (err) { toast.error(err?.message || "Server error"); }
    finally { setBSaving(false); }
  };

  const handleConfirmDeleteBeneficiary = async () => {
    if (!canDeleteBeneficiary || !deleteBeneficiaryId) return;
    const sakhiId = editItem?.id || detailItem?.id;
    if (!sakhiId) return;
    try {
      const res = await sakhiIncentivesApi.deleteBeneficiary(sakhiId, deleteBeneficiaryId);
      if (res?.success) { toast.success("Beneficiary deleted"); setDeleteBeneficiaryId(null); fetchBeneficiaries(sakhiId); }
      else toast.error(res?.message || "Failed to delete");
    } catch (err) { toast.error(err?.message || "Server error"); }
  };

  const handleBulkFileSelect = (e) => { const f = e.target.files?.[0]; if (!f) return; if (!f.name.match(/\.(xlsx|xls|csv)$/i)) { toast.error("Please select a valid Excel file"); return; } setBulkFile(f); setBulkPreview(null); };

  const handleBulkValidate = async () => {
    if (!canBulkUploadBeneficiaries) return;
    const sakhiId = editItem?.id || detailItem?.id;
    if (!bulkFile || !sakhiId) { toast.error("Please select a file"); return; }
    setBulkParsing(true);
    try {
      const fd = new FormData(); fd.append("file", bulkFile);
      const res = await sakhiIncentivesApi.validateBeneficiaryBulk(sakhiId, fd);
      if (!res?.success) { toast.error(res?.message || "Validation failed"); return; }
      setBulkPreview(res.data);
      toast.success(`Parsed ${res.data.total} records — ${res.data.valid} valid, ${res.data.invalid} invalid`);
    } catch (err) { toast.error(err?.message || "Failed to parse file"); }
    finally { setBulkParsing(false); }
  };

  const handleBulkConfirm = async () => {
    if (!canBulkUploadBeneficiaries) return;
    const sakhiId = editItem?.id || detailItem?.id;
    if (!bulkPreview?.validRecords?.length || !sakhiId) { toast.error("No valid records"); return; }
    setBulkUploading(true);
    try {
      const res = await sakhiIncentivesApi.confirmBeneficiaryBulk(sakhiId, { validatedRecords: bulkPreview.validRecords });
      if (res?.success) { toast.success(`${res.data.created} beneficiaries added`); setShowBulkModal(false); setBulkFile(null); setBulkPreview(null); fetchBeneficiaries(sakhiId); }
      else toast.error(res?.message || "Upload failed");
    } catch (err) { toast.error(err?.message || "Upload failed"); }
    finally { setBulkUploading(false); }
  };

  const totalPages = Math.ceil(totalCount / limit) || 1;

  return (
    <div style={{ display: "flex", flexDirection: "column", gap: "16px" }}>
      {/* ── Summary Stats Cards ── */}
      <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(180px, 1fr))", gap: "12px" }}>
        <div style={{ background: "#FFFFFF", borderRadius: "10px", padding: "14px 18px", border: "1px solid #E8EDF2", borderLeft: "4px solid #DB2777" }}>
          <div style={{ fontSize: "11px", fontWeight: "700", color: "#64748B", textTransform: "uppercase" }}>Total Sakhis</div>
          <div style={{ fontSize: "22px", fontWeight: "800", color: "#0F172A", marginTop: "4px" }}>
            {stats?.total !== undefined ? stats.total : totalCount}
          </div>
          <div style={{ fontSize: "11px", color: "#94A3B8", marginTop: "2px" }}>Across {localityName || "locality"}</div>
        </div>

        <div style={{ background: "#FFFFFF", borderRadius: "10px", padding: "14px 18px", border: "1px solid #E8EDF2", borderLeft: "4px solid #059669" }}>
          <div style={{ fontSize: "11px", fontWeight: "700", color: "#64748B", textTransform: "uppercase" }}>Disbursed Amount</div>
          <div style={{ fontSize: "22px", fontWeight: "800", color: "#059669", marginTop: "4px" }}>
            ₹{(stats?.totalDisbursed || records.reduce((s, r) => s + (parseFloat(r.incentiveAmount) || 0), 0)).toLocaleString("en-IN")}
          </div>
          <div style={{ fontSize: "11px", color: "#94A3B8", marginTop: "2px" }}>Total incentives paid</div>
        </div>

        <div style={{ background: "#FFFFFF", borderRadius: "10px", padding: "14px 18px", border: "1px solid #E8EDF2", borderLeft: "4px solid #2563EB" }}>
          <div style={{ fontSize: "11px", fontWeight: "700", color: "#64748B", textTransform: "uppercase" }}>Work Status Done</div>
          <div style={{ fontSize: "22px", fontWeight: "800", color: "#2563EB", marginTop: "4px" }}>
            {stats?.workStatus?.done !== undefined ? stats.workStatus.done : records.filter(r => r.workStatus === "DONE").length}
          </div>
          <div style={{ fontSize: "11px", color: "#94A3B8", marginTop: "2px" }}>Completed calls / work</div>
        </div>

        <div style={{ background: "#FFFFFF", borderRadius: "10px", padding: "14px 18px", border: "1px solid #E8EDF2", borderLeft: "4px solid #F59E0B" }}>
          <div style={{ fontSize: "11px", fontWeight: "700", color: "#64748B", textTransform: "uppercase" }}>Pending Status</div>
          <div style={{ fontSize: "22px", fontWeight: "800", color: "#F59E0B", marginTop: "4px" }}>
            {stats?.workStatus?.pending !== undefined ? stats.workStatus.pending : records.filter(r => r.workStatus === "PENDING").length}
          </div>
          <div style={{ fontSize: "11px", color: "#94A3B8", marginTop: "2px" }}>Follow-up required</div>
        </div>

        <div style={{ background: "#FFFFFF", borderRadius: "10px", padding: "14px 18px", border: "1px solid #E8EDF2", borderLeft: "4px solid #7C3AED" }}>
          <div style={{ fontSize: "11px", fontWeight: "700", color: "#64748B", textTransform: "uppercase" }}>Happy Perspective</div>
          <div style={{ fontSize: "22px", fontWeight: "800", color: "#7C3AED", marginTop: "4px" }}>
            {stats?.perspective?.happy !== undefined ? stats.perspective.happy : records.filter(r => r.personalPerspective === "HAPPY").length}
          </div>
          <div style={{ fontSize: "11px", color: "#94A3B8", marginTop: "2px" }}>Positive voter sentiment</div>
        </div>
      </div>

      {/* ── Main Container ── */}
      <div style={{ background: "#FFFFFF", borderRadius: "12px", border: "1px solid #E8EDF2", overflow: "hidden" }}>
        {/* Header / Filter Toolbar */}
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

            {/* Search Input */}
            <div style={{ position: "relative", minWidth: "200px", maxWidth: "280px", flex: 1 }}>
              <Search style={{ position: "absolute", left: "10px", top: "50%", transform: "translateY(-50%)", width: "14px", height: "14px", color: "#94A3B8" }} />
              <input
                type="text"
                value={search}
                onChange={(e) => { setSearch(e.target.value); setPage(1); }}
                placeholder="Search Sakhi name, phone…"
                style={{ width: "100%", padding: "7px 10px 7px 32px", fontSize: "12.5px", border: "1px solid #E2E8F0", borderRadius: "7px", outline: "none", boxSizing: "border-box" }}
              />
            </div>

            {/* Status Filter */}
            <select
              value={statusFilter}
              onChange={(e) => { setStatusFilter(e.target.value); setPage(1); }}
              style={{ padding: "7px 10px", fontSize: "12px", border: "1px solid #E2E8F0", borderRadius: "7px", background: "#FFFFFF", outline: "none" }}
            >
              <option value="">All Work Statuses</option>
              {WORK_STATUSES.map((st) => <option key={st} value={st}>{st}</option>)}
            </select>

            {/* Perspective Filter */}
            <select
              value={perspectiveFilter}
              onChange={(e) => { setPerspectiveFilter(e.target.value); setPage(1); }}
              style={{ padding: "7px 10px", fontSize: "12px", border: "1px solid #E2E8F0", borderRadius: "7px", background: "#FFFFFF", outline: "none" }}
            >
              <option value="">All Perspectives</option>
              {PERSPECTIVES.map((p) => <option key={p} value={p}>{p}</option>)}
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
              background: "#DB2777",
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
            <Plus size={14} /> Add Sakhi Record
          </button>
        </div>

        {/* Content List */}
        {loading ? (
          <div style={{ padding: "48px", textAlign: "center", color: "#64748B" }}>
            <RefreshCw style={{ width: "22px", height: "22px", animation: "spin 1s linear infinite", margin: "0 auto 8px" }} />
            <div style={{ fontSize: "13px" }}>Loading Sakhi records for {localityName}…</div>
          </div>
        ) : records.length === 0 ? (
          <div style={{ padding: "50px 20px", textAlign: "center", color: "#94A3B8" }}>
            <HeartHandshake style={{ width: "36px", height: "36px", color: "#CBD5E1", margin: "0 auto 8px" }} />
            <div style={{ fontSize: "14px", fontWeight: "700", color: "#0F172A" }}>No Sakhi records found in {localityName}</div>
            <p style={{ fontSize: "12px", color: "#64748B", margin: "4px 0 14px" }}>
              {search || statusFilter || perspectiveFilter || selectedBoothFilter ? "Try adjusting the filters above." : "Add Sakhi records to track workers and incentives for this locality."}
            </p>
            <button
              onClick={handleOpenAdd}
              style={{ background: "#FDF2F8", color: "#DB2777", border: "1px solid #FBCFE8", borderRadius: "7px", padding: "6px 14px", fontSize: "12px", fontWeight: "700", cursor: "pointer" }}
            >
              + Add First Sakhi
            </button>
          </div>
        ) : (
          <div style={{ overflowX: "auto" }}>
            <table style={{ width: "100%", borderCollapse: "collapse" }}>
              <thead>
                <tr style={{ background: "#F8FAFC", borderBottom: "1px solid #E8EDF2" }}>
                  {["Booth", "Sakhi Name", "Contact", "Incentive", "Work Status", "Perspective", "Vote / Husband Pref", "Beneficiaries", "Actions"].map((h) => (
                    <th key={h} style={{ padding: "10px 14px", textAlign: "left", fontSize: "11.5px", fontWeight: "700", color: "#64748B", whiteSpace: "nowrap" }}>
                      {h}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {records.map((item, idx) => {
                  const isDone = item.workStatus === "DONE";
                  const isPending = item.workStatus === "PENDING";
                  const isHappy = item.personalPerspective === "HAPPY";
                  const isNotHappy = item.personalPerspective === "NOT HAPPY";

                  return (
                    <tr
                      key={item.id}
                      onClick={() => handleOpenDetail(item)}
                      style={{ background: idx % 2 === 0 ? "#FFFFFF" : "#FAFBFC", borderBottom: "1px solid #F1F5F9", cursor: "pointer" }}
                      onMouseEnter={(e) => { e.currentTarget.style.background = "#FDF2F8"; }}
                      onMouseLeave={(e) => { e.currentTarget.style.background = idx % 2 === 0 ? "#FFFFFF" : "#FAFBFC"; }}
                    >
                      {/* Booth Badge */}
                      <td style={{ padding: "11px 14px", whiteSpace: "nowrap" }}>
                        <span style={{ display: "inline-flex", alignItems: "center", gap: "3px", background: "#EFF6FF", color: "#2563EB", padding: "2px 7px", borderRadius: "5px", fontSize: "11px", fontWeight: "700", border: "1px solid #BFDBFE" }}>
                          <Building2 size={11} />
                          <span>#{item.boothNumber}</span>
                        </span>
                      </td>

                      {/* Name & Code */}
                      <td style={{ padding: "11px 14px" }}>
                        <div style={{ display: "flex", alignItems: "center", gap: "9px" }}>
                          <div style={{ width: "30px", height: "30px", borderRadius: "50%", background: "#FDF2F8", color: "#DB2777", display: "flex", alignItems: "center", justifyContent: "center", flexShrink: 0, fontWeight: "700", fontSize: "12px" }}>
                            {item.sakhiName?.charAt(0)?.toUpperCase() || "S"}
                          </div>
                          <div>
                            <div style={{ fontSize: "13px", fontWeight: "700", color: "#0F172A" }}>{item.sakhiName}</div>
                            {item.sakhiCode && (
                              <div style={{ fontSize: "11px", color: "#64748B", fontFamily: "monospace" }}>{item.sakhiCode}</div>
                            )}
                          </div>
                        </div>
                      </td>

                      {/* Contact */}
                      <td style={{ padding: "11px 14px", fontSize: "12px", color: "#334155" }}>
                        {item.mobileNumber ? (
                          <div style={{ display: "flex", alignItems: "center", gap: "4px" }}>
                            <Phone size={11} color="#94A3B8" />
                            <span>{item.mobileNumber}</span>
                          </div>
                        ) : (
                          <span style={{ color: "#94A3B8" }}>—</span>
                        )}
                      </td>

                      {/* Incentive */}
                      <td style={{ padding: "11px 14px", fontSize: "13px", fontWeight: "700", color: "#059669", whiteSpace: "nowrap" }}>
                        ₹{Number(item.incentiveAmount || 5000).toLocaleString("en-IN")}
                      </td>

                      {/* Work Status */}
                      <td style={{ padding: "11px 14px" }}>
                        <span
                          style={{
                            display: "inline-block",
                            padding: "2px 8px",
                            borderRadius: "6px",
                            fontSize: "11px",
                            fontWeight: "700",
                            background: isDone ? "#DCFCE7" : isPending ? "#FEF3C7" : "#F1F5F9",
                            color: isDone ? "#15803D" : isPending ? "#B45309" : "#64748B",
                          }}
                        >
                          {item.workStatus}
                        </span>
                      </td>

                      {/* Perspective */}
                      <td style={{ padding: "11px 14px" }}>
                        <span
                          style={{
                            display: "inline-flex",
                            alignItems: "center",
                            gap: "4px",
                            padding: "2px 8px",
                            borderRadius: "6px",
                            fontSize: "11px",
                            fontWeight: "700",
                            background: isHappy ? "#EFF6FF" : isNotHappy ? "#FEE2E2" : "#FEF3C7",
                            color: isHappy ? "#1D4ED8" : isNotHappy ? "#DC2626" : "#B45309",
                          }}
                        >
                          {isHappy ? <ThumbsUp size={10} /> : isNotHappy ? <ThumbsDown size={10} /> : <Meh size={10} />}
                          <span>{item.personalPerspective}</span>
                        </span>
                      </td>

                      {/* Vote / Husband Pref */}
                      <td style={{ padding: "11px 14px" }}>
                        <div style={{ fontSize: 12, fontWeight: 600, color: "#2563EB" }}>{item.votePreference || "AAP"}</div>
                        <div style={{ fontSize: 11, color: "#94A3B8" }}>H: {item.husbandPreference || "AAP"}</div>
                      </td>

                      {/* Beneficiaries */}
                      <td style={{ padding: "11px 14px" }}>
                        <span style={{ display: "inline-flex", alignItems: "center", gap: 4, background: "#F0FDF4", color: "#15803D", fontSize: 11, fontWeight: 700, padding: "2px 8px", borderRadius: 6 }}>
                          <Users size={10} /> {item.beneficiaries?.length ?? "—"}
                        </span>
                      </td>

                      {/* Actions */}
                      <td style={{ padding: "11px 14px", whiteSpace: "nowrap" }}>
                        <div style={{ display: "flex", gap: 6 }} onClick={e => e.stopPropagation()}>
                          <button onClick={() => handleOpenDetail(item)} title="View" style={{ background: "#F1F5F9", border: "none", borderRadius: 5, padding: "5px 7px", cursor: "pointer", color: "#2563EB" }}><Eye size={13} /></button>
                          <button onClick={e => handleOpenEdit(item, e)} title="Edit" style={{ background: "#F1F5F9", border: "none", borderRadius: 5, padding: "5px 7px", cursor: "pointer", color: "#0F172A" }}><Edit2 size={13} /></button>
                          <button onClick={e => { e.stopPropagation(); setDeleteId(item.id); }} title="Delete" style={{ background: "#FEE2E2", border: "none", borderRadius: 5, padding: "5px 7px", cursor: "pointer", color: "#DC2626" }}><Trash2 size={13} /></button>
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

      {/* ── Detail Modal ── */}
      {detailItem && (
        <div style={{ position: "fixed", inset: 0, background: "rgba(0,0,0,0.55)", zIndex: 1100, display: "flex", alignItems: "center", justifyContent: "center", padding: 16 }} onClick={() => setDetailItem(null)}>
          <div style={{ background: "#fff", borderRadius: 16, width: "100%", maxWidth: 700, maxHeight: "92vh", overflowY: "auto", boxShadow: "0 24px 64px rgba(0,0,0,0.25)" }} onClick={e => e.stopPropagation()}>
            <div style={{ padding: "18px 22px", borderBottom: "1px solid #F1F5F9", display: "flex", justifyContent: "space-between", alignItems: "center", background: "linear-gradient(135deg,#FDF2F8,#fff)" }}>
              <div style={{ display: "flex", alignItems: "center", gap: 12 }}>
                <div style={{ width: 42, height: 42, borderRadius: "50%", background: "#FDF2F8", color: "#DB2777", display: "flex", alignItems: "center", justifyContent: "center", border: "2px solid #FBCFE8" }}>
                  <HeartHandshake size={20} />
                </div>
                <div>
                  <h3 style={{ margin: 0, fontSize: 17, fontWeight: 800, color: "#0F172A" }}>{detailItem.sakhiName}</h3>
                  <div style={{ fontSize: 12, color: "#64748B", marginTop: 2 }}>Booth #{detailItem.boothNumber} · {localityName || detailItem.constituencyName}</div>
                </div>
              </div>
              <div style={{ display: "flex", gap: 8 }}>
                <button onClick={() => { const it = detailItem; setDetailItem(null); handleOpenEdit(it); }} style={{ background: "#2563EB", color: "#fff", border: "none", borderRadius: 8, padding: "7px 14px", fontSize: 12.5, fontWeight: 700, cursor: "pointer", display: "flex", alignItems: "center", gap: 5 }}>
                  <Edit2 size={13} /> Edit
                </button>
                <button onClick={() => setDetailItem(null)} style={{ background: "#F1F5F9", border: "none", borderRadius: 8, padding: "7px 10px", cursor: "pointer", color: "#64748B" }}><X size={16} /></button>
              </div>
            </div>
            <div style={{ padding: "20px 22px", display: "flex", flexDirection: "column", gap: 20 }}>
              <div>
                <div style={{ fontSize: 12, fontWeight: 700, color: "#DB2777", textTransform: "uppercase", letterSpacing: "0.06em", marginBottom: 10 }}>Sakhi Information</div>
                <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fill, minmax(180px, 1fr))", gap: 10 }}>
                  <InfoCard label="Booth" value={`Booth #${detailItem.boothNumber}`} />
                  <InfoCard label="Mobile Number" value={detailItem.mobileNumber} />
                  <InfoCard label="Sakhi Code" value={detailItem.sakhiCode} />
                  <InfoCard label="Incentive Amount" value={`₹${Number(detailItem.incentiveAmount || 5000).toLocaleString("en-IN")}`} color="#059669" />
                </div>
              </div>
              <div>
                <div style={{ fontSize: 12, fontWeight: 700, color: "#2563EB", textTransform: "uppercase", letterSpacing: "0.06em", marginBottom: 10 }}>Survey & Preferences</div>
                <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fill, minmax(180px, 1fr))", gap: 10 }}>
                  <InfoCard label="Vote Preference" value={detailItem.votePreference} color="#2563EB" />
                  <InfoCard label="Husband Preference" value={detailItem.husbandPreference} color="#7C3AED" />
                  <div style={{ background: "#F8FAFC", padding: "10px 14px", borderRadius: 10, border: "1px solid #E8EDF2" }}>
                    <div style={{ fontSize: 10, fontWeight: 700, color: "#94A3B8", textTransform: "uppercase", marginBottom: 4 }}>Work Status</div>
                    <span style={{ display: "inline-block", padding: "3px 10px", borderRadius: 6, fontSize: 12, fontWeight: 700, ...WORK_STATUS_COLOR(detailItem.workStatus) }}>{detailItem.workStatus}</span>
                  </div>
                  <div style={{ background: "#F8FAFC", padding: "10px 14px", borderRadius: 10, border: "1px solid #E8EDF2" }}>
                    <div style={{ fontSize: 10, fontWeight: 700, color: "#94A3B8", textTransform: "uppercase", marginBottom: 4 }}>Perspective</div>
                    <span style={{ display: "inline-flex", alignItems: "center", gap: 4, padding: "3px 10px", borderRadius: 6, fontSize: 12, fontWeight: 700, ...PERSPECTIVE_COLOR(detailItem.personalPerspective) }}>
                      {detailItem.personalPerspective === "HAPPY" ? <ThumbsUp size={11} /> : detailItem.personalPerspective === "NOT HAPPY" ? <ThumbsDown size={11} /> : <Meh size={11} />}
                      {detailItem.personalPerspective}
                    </span>
                  </div>
                </div>
                {detailItem.remarks && (
                  <div style={{ background: "#FFFBEB", border: "1px solid #FDE68A", borderRadius: 10, padding: "10px 14px", marginTop: 10 }}>
                    <div style={{ fontSize: 10, fontWeight: 700, color: "#B45309", textTransform: "uppercase", marginBottom: 4 }}>Remarks</div>
                    <div style={{ fontSize: 13, color: "#334155", lineHeight: 1.6 }}>{detailItem.remarks}</div>
                  </div>
                )}
              </div>
              {/* Beneficiaries */}
              <div>
                <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 12 }}>
                  <div style={{ fontSize: 12, fontWeight: 700, color: "#059669", textTransform: "uppercase", letterSpacing: "0.06em", display: "flex", alignItems: "center", gap: 6 }}>
                    <Users size={13} /> Beneficiaries {canViewBeneficiaries && `(${beneficiaries.length})`}
                  </div>
                  <div style={{ display: "flex", gap: 8 }}>
                    {canBulkUploadBeneficiaries && (
                      <button onClick={() => { setShowBulkModal(true); setBulkFile(null); setBulkPreview(null); }} style={{ background: "#F0FDF4", color: "#15803D", border: "1px solid #A7F3D0", borderRadius: 7, padding: "5px 12px", fontSize: 12, fontWeight: 700, cursor: "pointer", display: "flex", alignItems: "center", gap: 5 }}>
                        <Upload size={12} /> Bulk Upload
                      </button>
                    )}
                    {canAddBeneficiary && (
                      <button onClick={handleOpenAddBeneficiary} style={{ background: "#059669", color: "#fff", border: "none", borderRadius: 7, padding: "5px 12px", fontSize: 12, fontWeight: 700, cursor: "pointer", display: "flex", alignItems: "center", gap: 5 }}>
                        <Plus size={12} /> Add Beneficiary
                      </button>
                    )}
                  </div>
                </div>
                {!canViewBeneficiaries ? null : bLoading ? (
                  <div style={{ textAlign: "center", padding: 20, color: "#94A3B8", fontSize: 13 }}>Loading beneficiaries…</div>
                ) : beneficiaries.length === 0 ? (
                  <div style={{ background: "#F8FAFC", border: "1px dashed #CBD5E1", borderRadius: 10, padding: 20, textAlign: "center", color: "#94A3B8" }}>
                    <Users size={24} style={{ margin: "0 auto 8px", color: "#CBD5E1" }} />
                    <div style={{ fontSize: 13, fontWeight: 600, color: "#64748B" }}>No beneficiaries added yet</div>
                    <p style={{ fontSize: 12, margin: "4px 0 0" }}>Add beneficiaries one by one or upload via Excel</p>
                  </div>
                ) : (
                  <div style={{ display: "flex", flexDirection: "column", gap: 8 }}>
                    {beneficiaries.map((b, i) => (
                      <div key={b.id} style={{ background: "#F8FAFC", border: "1px solid #E8EDF2", borderRadius: 10, padding: "12px 14px", display: "flex", justifyContent: "space-between", alignItems: "flex-start" }}>
                        <div style={{ display: "flex", gap: 10, flex: 1 }}>
                          <div style={{ width: 28, height: 28, borderRadius: "50%", background: "#ECFDF5", color: "#059669", display: "flex", alignItems: "center", justifyContent: "center", fontWeight: 700, fontSize: 11, flexShrink: 0 }}>{i + 1}</div>
                          <div style={{ flex: 1 }}>
                            <div style={{ fontSize: 13, fontWeight: 700, color: "#0F172A" }}>{b.name}</div>
                            <div style={{ display: "flex", flexWrap: "wrap", gap: "4px 12px", marginTop: 4 }}>
                              {b.mobileNumber && <span style={{ fontSize: 11, color: "#64748B", display: "flex", alignItems: "center", gap: 3 }}><Phone size={10} />{b.mobileNumber}</span>}
                              {b.preferredParty && <span style={{ fontSize: 11, background: "#EFF6FF", color: "#1D4ED8", padding: "1px 7px", borderRadius: 4, fontWeight: 600 }}>Party: {b.preferredParty}</span>}
                              {b.husbandName && <span style={{ fontSize: 11, color: "#64748B" }}>H: {b.husbandName}</span>}
                              {b.husbandMobile && <span style={{ fontSize: 11, color: "#64748B", display: "flex", alignItems: "center", gap: 3 }}><Phone size={10} />{b.husbandMobile}</span>}
                              {b.husbandPreferredParty && <span style={{ fontSize: 11, background: "#F5F3FF", color: "#7C3AED", padding: "1px 7px", borderRadius: 4, fontWeight: 600 }}>H.Party: {b.husbandPreferredParty}</span>}
                            </div>
                          </div>
                        </div>
                        <div style={{ display: "flex", gap: 6, flexShrink: 0, marginLeft: 10 }}>
                          {canEditBeneficiary && (
                            <button onClick={() => handleOpenEditBeneficiary(b)} style={{ background: "#F1F5F9", border: "none", borderRadius: 5, padding: "5px 7px", cursor: "pointer", color: "#0F172A" }}><Edit2 size={12} /></button>
                          )}
                          {canDeleteBeneficiary && (
                            <button onClick={() => setDeleteBeneficiaryId(b.id)} style={{ background: "#FEE2E2", border: "none", borderRadius: 5, padding: "5px 7px", cursor: "pointer", color: "#DC2626" }}><Trash2 size={12} /></button>
                          )}
                        </div>
                      </div>
                    ))}
                  </div>
                )}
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
                    {editItem ? "Edit Sakhi Record" : "Add Sakhi Record"}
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

                {/* Sakhi Name */}
                <div>
                  <label style={{ fontSize: "12px", fontWeight: "700", color: "#334155", display: "block", marginBottom: "4px" }}>
                    Sakhi Name <span style={{ color: "#EF4444" }}>*</span>
                  </label>
                  <input
                    type="text"
                    required
                    value={formData.sakhiName}
                    onChange={(e) => setFormData({ ...formData, sakhiName: e.target.value })}
                    placeholder="Enter full name of Sakhi"
                    style={{ width: "100%", padding: "8px 12px", fontSize: "13px", border: "1px solid #E2E8F0", borderRadius: "7px", outline: "none", boxSizing: "border-box" }}
                  />
                </div>

                {/* Mobile & Code in 2 columns */}
                <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "10px" }}>
                  <div>
                    <label style={{ fontSize: "12px", fontWeight: "700", color: "#334155", display: "block", marginBottom: "4px" }}>
                      Mobile Number
                    </label>
                    <input
                      type="text"
                      value={formData.mobileNumber}
                      onChange={(e) => setFormData({ ...formData, mobileNumber: e.target.value })}
                      placeholder="10-digit mobile"
                      style={{ width: "100%", padding: "8px 12px", fontSize: "13px", border: "1px solid #E2E8F0", borderRadius: "7px", outline: "none", boxSizing: "border-box" }}
                    />
                  </div>
                  <div>
                    <label style={{ fontSize: "12px", fontWeight: "700", color: "#334155", display: "block", marginBottom: "4px" }}>
                      Sakhi Code
                    </label>
                    <input
                      type="text"
                      value={formData.sakhiCode}
                      onChange={(e) => setFormData({ ...formData, sakhiCode: e.target.value })}
                      placeholder="e.g. SK-001"
                      style={{ width: "100%", padding: "8px 12px", fontSize: "13px", border: "1px solid #E2E8F0", borderRadius: "7px", outline: "none", boxSizing: "border-box" }}
                    />
                  </div>
                </div>

                {/* Incentive Amount */}
                <div>
                  <label style={{ fontSize: "12px", fontWeight: "700", color: "#334155", display: "block", marginBottom: "4px" }}>
                    Incentive Amount (₹)
                  </label>
                  <input
                    type="number"
                    value={formData.incentiveAmount}
                    onChange={(e) => setFormData({ ...formData, incentiveAmount: e.target.value })}
                    style={{ width: "100%", padding: "8px 12px", fontSize: "13px", border: "1px solid #E2E8F0", borderRadius: "7px", outline: "none", boxSizing: "border-box" }}
                  />
                  <div style={{ display: "flex", gap: "6px", marginTop: "6px", flexWrap: "wrap" }}>
                    {QUICK_AMOUNTS.map((amt) => (
                      <button
                        key={amt}
                        type="button"
                        onClick={() => setFormData({ ...formData, incentiveAmount: amt })}
                        style={{ padding: "3px 8px", fontSize: "11px", fontWeight: "600", borderRadius: "5px", border: "1px solid #E2E8F0", background: formData.incentiveAmount === amt ? "#FDF2F8" : "#F8FAFC", color: formData.incentiveAmount === amt ? "#DB2777" : "#64748B", cursor: "pointer" }}
                      >
                        ₹{amt}
                      </button>
                    ))}
                  </div>
                </div>

                {/* Preferences in 2 columns */}
                <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "10px" }}>
                  <div>
                    <label style={{ fontSize: "12px", fontWeight: "700", color: "#334155", display: "block", marginBottom: "4px" }}>
                      Vote Preference
                    </label>
                    <select
                      value={formData.votePreference}
                      onChange={(e) => setFormData({ ...formData, votePreference: e.target.value })}
                      style={{ width: "100%", padding: "8px 10px", fontSize: "13px", border: "1px solid #E2E8F0", borderRadius: "7px", background: "#FFFFFF", outline: "none" }}
                    >
                      {PARTIES.map((p) => <option key={p} value={p}>{p}</option>)}
                    </select>
                  </div>
                  <div>
                    <label style={{ fontSize: "12px", fontWeight: "700", color: "#334155", display: "block", marginBottom: "4px" }}>
                      Husband Preference
                    </label>
                    <select
                      value={formData.husbandPreference}
                      onChange={(e) => setFormData({ ...formData, husbandPreference: e.target.value })}
                      style={{ width: "100%", padding: "8px 10px", fontSize: "13px", border: "1px solid #E2E8F0", borderRadius: "7px", background: "#FFFFFF", outline: "none" }}
                    >
                      {PARTIES.map((p) => <option key={p} value={p}>{p}</option>)}
                    </select>
                  </div>
                </div>

                {/* Work Status & Perspective */}
                <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "10px" }}>
                  <div>
                    <label style={{ fontSize: "12px", fontWeight: "700", color: "#334155", display: "block", marginBottom: "4px" }}>
                      Work Status
                    </label>
                    <select
                      value={formData.workStatus}
                      onChange={(e) => setFormData({ ...formData, workStatus: e.target.value })}
                      style={{ width: "100%", padding: "8px 10px", fontSize: "13px", border: "1px solid #E2E8F0", borderRadius: "7px", background: "#FFFFFF", outline: "none" }}
                    >
                      {WORK_STATUSES.map((ws) => <option key={ws} value={ws}>{ws}</option>)}
                    </select>
                  </div>
                  <div>
                    <label style={{ fontSize: "12px", fontWeight: "700", color: "#334155", display: "block", marginBottom: "4px" }}>
                      Personal Perspective
                    </label>
                    <select
                      value={formData.personalPerspective}
                      onChange={(e) => setFormData({ ...formData, personalPerspective: e.target.value })}
                      style={{ width: "100%", padding: "8px 10px", fontSize: "13px", border: "1px solid #E2E8F0", borderRadius: "7px", background: "#FFFFFF", outline: "none" }}
                    >
                      {PERSPECTIVES.map((pp) => <option key={pp} value={pp}>{pp}</option>)}
                    </select>
                  </div>
                </div>

                {/* Remarks */}
                <div>
                  <label style={{ fontSize: "12px", fontWeight: "700", color: "#334155", display: "block", marginBottom: "4px" }}>
                    Remarks
                  </label>
                  <textarea
                    rows={2}
                    value={formData.remarks}
                    onChange={(e) => setFormData({ ...formData, remarks: e.target.value })}
                    placeholder="Optional notes or feedback…"
                    style={{ width: "100%", padding: "8px 12px", fontSize: "13px", border: "1px solid #E2E8F0", borderRadius: "7px", outline: "none", boxSizing: "border-box", resize: "vertical" }}
                  />
                </div>
              </div>

              {/* ── Beneficiaries section (edit mode only) ── */}
              {editItem && (
                <div style={{ margin: "0 20px 16px", border: "1px solid #D1FAE5", borderRadius: "10px", padding: "14px", background: "#F0FDF4" }}>
                  <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: "10px" }}>
                    <div style={{ fontSize: "12px", fontWeight: "700", color: "#059669", textTransform: "uppercase", letterSpacing: "0.06em", display: "flex", alignItems: "center", gap: "6px" }}>
                      <Users size={13} /> Beneficiaries {canViewBeneficiaries && `(${beneficiaries.length})`}
                    </div>
                    <div style={{ display: "flex", gap: "8px" }}>
                      {canBulkUploadBeneficiaries && (
                        <button type="button" onClick={() => { setShowBulkModal(true); setBulkFile(null); setBulkPreview(null); }} style={{ background: "#fff", color: "#15803D", border: "1px solid #A7F3D0", borderRadius: "6px", padding: "4px 10px", fontSize: "12px", fontWeight: "700", cursor: "pointer", display: "flex", alignItems: "center", gap: "4px" }}>
                          <Upload size={11} /> Bulk
                        </button>
                      )}
                      {canAddBeneficiary && (
                        <button type="button" onClick={handleOpenAddBeneficiary} style={{ background: "#059669", color: "#fff", border: "none", borderRadius: "6px", padding: "4px 10px", fontSize: "12px", fontWeight: "700", cursor: "pointer", display: "flex", alignItems: "center", gap: "4px" }}>
                          <Plus size={11} /> Add
                        </button>
                      )}
                    </div>
                  </div>
                  {!canViewBeneficiaries ? null : bLoading ? (
                    <div style={{ fontSize: "12px", color: "#94A3B8", textAlign: "center", padding: "10px 0" }}>Loading…</div>
                  ) : beneficiaries.length === 0 ? (
                    <div style={{ fontSize: "12px", color: "#94A3B8", textAlign: "center", padding: "10px 0" }}>No beneficiaries added yet.</div>
                  ) : (
                    <div style={{ display: "flex", flexDirection: "column", gap: "6px" }}>
                      {beneficiaries.map((b, i) => (
                        <div key={b.id} style={{ background: "#fff", border: "1px solid #A7F3D0", borderRadius: "8px", padding: "8px 12px", display: "flex", justifyContent: "space-between", alignItems: "flex-start" }}>
                          <div>
                            <div style={{ fontSize: "13px", fontWeight: "700", color: "#0F172A" }}>{i + 1}. {b.name}</div>
                            <div style={{ fontSize: "11px", color: "#64748B", display: "flex", flexWrap: "wrap", gap: "4px 10px", marginTop: "2px" }}>
                              {b.mobileNumber && <span>📱 {b.mobileNumber}</span>}
                              {b.preferredParty && <span style={{ color: "#2563EB", fontWeight: "600" }}>Party: {b.preferredParty}</span>}
                              {b.husbandName && <span>H: {b.husbandName}</span>}
                              {b.husbandMobile && <span>📱 {b.husbandMobile}</span>}
                              {b.husbandPreferredParty && <span style={{ color: "#7C3AED", fontWeight: "600" }}>H.Party: {b.husbandPreferredParty}</span>}
                            </div>
                          </div>
                          <div style={{ display: "flex", gap: "4px", flexShrink: 0, marginLeft: "8px" }}>
                            {canEditBeneficiary && (
                              <button type="button" onClick={() => handleOpenEditBeneficiary(b)} style={{ background: "#F1F5F9", border: "none", borderRadius: "5px", padding: "4px 6px", cursor: "pointer" }}><Edit2 size={11} /></button>
                            )}
                            {canDeleteBeneficiary && (
                              <button type="button" onClick={() => setDeleteBeneficiaryId(b.id)} style={{ background: "#FEE2E2", border: "none", borderRadius: "5px", padding: "4px 6px", cursor: "pointer", color: "#DC2626" }}><Trash2 size={11} /></button>
                            )}
                          </div>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              )}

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
                  style={{ background: "#DB2777", color: "#FFFFFF", border: "none", borderRadius: "7px", padding: "8px 18px", fontSize: "13px", fontWeight: "700", cursor: "pointer", opacity: saving ? 0.6 : 1 }}
                >
                  {saving ? "Saving…" : editItem ? "Update Record" : "Save Record"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* ── Delete Sakhi Confirmation ── */}
      {deleteId && (
        <div style={{ position: "fixed", inset: 0, background: "rgba(0,0,0,0.5)", zIndex: 1200, display: "flex", alignItems: "center", justifyContent: "center", padding: 16 }} onClick={() => setDeleteId(null)}>
          <div style={{ background: "#fff", borderRadius: 12, padding: 20, maxWidth: 400, width: "100%", boxShadow: "0 20px 60px rgba(0,0,0,0.2)" }} onClick={e => e.stopPropagation()}>
            <h4 style={{ margin: "0 0 8px", fontSize: 16, fontWeight: 700, color: "#0F172A" }}>Delete Sakhi Record?</h4>
            <p style={{ margin: "0 0 16px", fontSize: 13, color: "#64748B" }}>This will also delete all beneficiaries linked to this Sakhi. This action cannot be undone.</p>
            <div style={{ display: "flex", justifyContent: "flex-end", gap: 8 }}>
              <button onClick={() => setDeleteId(null)} style={{ background: "#F1F5F9", color: "#64748B", border: "none", borderRadius: 7, padding: "7px 14px", fontSize: 12.5, fontWeight: 600, cursor: "pointer" }}>Cancel</button>
              <button onClick={handleConfirmDelete} style={{ background: "#DC2626", color: "#fff", border: "none", borderRadius: 7, padding: "7px 16px", fontSize: 12.5, fontWeight: 700, cursor: "pointer" }}>Delete</button>
            </div>
          </div>
        </div>
      )}

      {/* ── Add / Edit Beneficiary Modal ── */}
      {showBeneficiaryModal && (editBeneficiary ? canEditBeneficiary : canAddBeneficiary) && (
        <div style={{ position: "fixed", inset: 0, background: "rgba(0,0,0,0.5)", zIndex: 1200, display: "flex", alignItems: "center", justifyContent: "center", padding: 16 }} onClick={() => { setShowBeneficiaryModal(false); setEditBeneficiary(null); }}>
          <div style={{ background: "#fff", borderRadius: 14, width: "100%", maxWidth: 520, maxHeight: "90vh", overflowY: "auto", boxShadow: "0 20px 60px rgba(0,0,0,0.2)" }} onClick={e => e.stopPropagation()}>
            <form onSubmit={handleSaveBeneficiary}>
              <div style={{ padding: "16px 20px", borderBottom: "1px solid #F1F5F9", display: "flex", justifyContent: "space-between", alignItems: "center" }}>
                <div>
                  <h3 style={{ margin: 0, fontSize: 16, fontWeight: 800, color: "#0F172A" }}>{editBeneficiary ? "Edit Beneficiary" : "Add Beneficiary"}</h3>
                  <div style={{ fontSize: 12, color: "#64748B" }}>For: {editItem?.sakhiName || detailItem?.sakhiName}</div>
                </div>
                <button type="button" onClick={() => { setShowBeneficiaryModal(false); setEditBeneficiary(null); }} style={{ background: "none", border: "none", cursor: "pointer", color: "#94A3B8" }}><X size={18} /></button>
              </div>
              <div style={{ padding: 20, display: "flex", flexDirection: "column", gap: 14 }}>
                <div style={{ background: "#F0FDF4", border: "1px solid #A7F3D0", borderRadius: 8, padding: "10px 14px" }}>
                  <div style={{ fontSize: 11, fontWeight: 700, color: "#15803D", textTransform: "uppercase", marginBottom: 2 }}>Beneficiary Details</div>
                </div>
                <div>
                  <label style={{ fontSize: 12, fontWeight: 700, color: "#334155", display: "block", marginBottom: 4 }}>Beneficiary Name <span style={{ color: "#EF4444" }}>*</span></label>
                  <input type="text" required value={bForm.name} onChange={e => setBForm({ ...bForm, name: e.target.value })} placeholder="Full name" style={{ width: "100%", padding: "8px 12px", fontSize: 13, border: "1px solid #E2E8F0", borderRadius: 7, outline: "none", boxSizing: "border-box" }} />
                </div>
                <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 10 }}>
                  <div>
                    <label style={{ fontSize: 12, fontWeight: 700, color: "#334155", display: "block", marginBottom: 4 }}>Mobile Number</label>
                    <input type="text" value={bForm.mobileNumber} onChange={e => setBForm({ ...bForm, mobileNumber: e.target.value })} placeholder="10-digit mobile" style={{ width: "100%", padding: "8px 12px", fontSize: 13, border: "1px solid #E2E8F0", borderRadius: 7, outline: "none", boxSizing: "border-box" }} />
                  </div>
                  <div>
                    <label style={{ fontSize: 12, fontWeight: 700, color: "#334155", display: "block", marginBottom: 4 }}>Preferred Party</label>
                    <select value={bForm.preferredParty} onChange={e => setBForm({ ...bForm, preferredParty: e.target.value })} style={{ width: "100%", padding: "8px 10px", fontSize: 13, border: "1px solid #E2E8F0", borderRadius: 7, background: "#fff", outline: "none" }}>
                      {PARTIES.map(p => <option key={p} value={p}>{p}</option>)}
                    </select>
                  </div>
                </div>
                <div style={{ background: "#F5F3FF", border: "1px solid #DDD6FE", borderRadius: 8, padding: "10px 14px" }}>
                  <div style={{ fontSize: 11, fontWeight: 700, color: "#7C3AED", textTransform: "uppercase" }}>Husband Details</div>
                </div>
                <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 10 }}>
                  <div>
                    <label style={{ fontSize: 12, fontWeight: 700, color: "#334155", display: "block", marginBottom: 4 }}>Husband Name</label>
                    <input type="text" value={bForm.husbandName} onChange={e => setBForm({ ...bForm, husbandName: e.target.value })} placeholder="Husband's name" style={{ width: "100%", padding: "8px 12px", fontSize: 13, border: "1px solid #E2E8F0", borderRadius: 7, outline: "none", boxSizing: "border-box" }} />
                  </div>
                  <div>
                    <label style={{ fontSize: 12, fontWeight: 700, color: "#334155", display: "block", marginBottom: 4 }}>Husband Mobile</label>
                    <input type="text" value={bForm.husbandMobile} onChange={e => setBForm({ ...bForm, husbandMobile: e.target.value })} placeholder="Husband's mobile" style={{ width: "100%", padding: "8px 12px", fontSize: 13, border: "1px solid #E2E8F0", borderRadius: 7, outline: "none", boxSizing: "border-box" }} />
                  </div>
                </div>
                <div>
                  <label style={{ fontSize: 12, fontWeight: 700, color: "#334155", display: "block", marginBottom: 4 }}>Husband Preferred Party</label>
                  <select value={bForm.husbandPreferredParty} onChange={e => setBForm({ ...bForm, husbandPreferredParty: e.target.value })} style={{ width: "100%", padding: "8px 10px", fontSize: 13, border: "1px solid #E2E8F0", borderRadius: 7, background: "#fff", outline: "none" }}>
                    {PARTIES.map(p => <option key={p} value={p}>{p}</option>)}
                  </select>
                </div>
              </div>
              <div style={{ padding: "14px 20px", borderTop: "1px solid #F1F5F9", display: "flex", justifyContent: "flex-end", gap: 8 }}>
                <button type="button" onClick={() => { setShowBeneficiaryModal(false); setEditBeneficiary(null); }} style={{ background: "#F1F5F9", color: "#64748B", border: "none", borderRadius: 7, padding: "8px 16px", fontSize: 13, fontWeight: 600, cursor: "pointer" }}>Cancel</button>
                <button type="submit" disabled={bSaving} style={{ background: "#059669", color: "#fff", border: "none", borderRadius: 7, padding: "8px 18px", fontSize: 13, fontWeight: 700, cursor: "pointer", opacity: bSaving ? 0.6 : 1 }}>
                  {bSaving ? "Saving…" : editBeneficiary ? "Update" : "Add Beneficiary"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* ── Beneficiary Bulk Upload Modal ── */}
      {canBulkUploadBeneficiaries && showBulkModal && (
        <div style={{ position: "fixed", inset: 0, background: "rgba(0,0,0,0.5)", zIndex: 1200, display: "flex", alignItems: "center", justifyContent: "center", padding: 16 }} onClick={() => { if (!bulkUploading) { setShowBulkModal(false); setBulkFile(null); setBulkPreview(null); } }}>
          <div style={{ background: "#fff", borderRadius: 14, width: "100%", maxWidth: 600, maxHeight: "90vh", overflowY: "auto", boxShadow: "0 20px 60px rgba(0,0,0,0.2)" }} onClick={e => e.stopPropagation()}>
            <div style={{ padding: "16px 20px", borderBottom: "1px solid #F1F5F9", display: "flex", justifyContent: "space-between", alignItems: "center" }}>
              <div>
                <h3 style={{ margin: 0, fontSize: 16, fontWeight: 800, color: "#0F172A" }}>Bulk Upload Beneficiaries</h3>
                <div style={{ fontSize: 12, color: "#64748B" }}>For: {detailItem?.sakhiName}</div>
              </div>
              <button onClick={() => { if (!bulkUploading) { setShowBulkModal(false); setBulkFile(null); setBulkPreview(null); } }} style={{ background: "none", border: "none", cursor: "pointer", color: "#94A3B8" }}><X size={18} /></button>
            </div>
            <div style={{ padding: 20, display: "flex", flexDirection: "column", gap: 16 }}>
              <div style={{ background: "#EFF6FF", border: "1px solid #BFDBFE", borderRadius: 10, padding: "12px 16px" }}>
                <div style={{ fontSize: 12, fontWeight: 700, color: "#1D4ED8", marginBottom: 6 }}>Excel Column Headers:</div>
                <div style={{ display: "flex", flexWrap: "wrap", gap: "4px 10px" }}>
                  {["Name", "Mobile Number", "Preferred Party", "Husband Name", "Husband Mobile", "Husband Preferred Party"].map(col => (
                    <span key={col} style={{ background: "#fff", border: "1px solid #BFDBFE", borderRadius: 5, padding: "2px 8px", fontSize: 11, color: "#1D4ED8", fontWeight: 600 }}>{col}</span>
                  ))}
                </div>
                <div style={{ fontSize: 11, color: "#64748B", marginTop: 8 }}>Parties: AAP, Congress, SAD, BJP, NOT SURE, Other · Only Name is required</div>
              </div>
              <div>
                <label style={{ fontSize: 12, fontWeight: 700, color: "#334155", display: "block", marginBottom: 6 }}>Select Excel File</label>
                <input ref={bulkFileRef} type="file" accept=".xlsx,.xls,.csv" onChange={handleBulkFileSelect} style={{ display: "none" }} />
                <div onClick={() => bulkFileRef.current?.click()} style={{ border: "2px dashed #CBD5E1", borderRadius: 10, padding: 20, textAlign: "center", cursor: "pointer", background: "#F8FAFC" }}>
                  <Upload size={22} style={{ color: "#94A3B8", margin: "0 auto 8px" }} />
                  <div style={{ fontSize: 13, fontWeight: 600, color: "#334155" }}>{bulkFile ? bulkFile.name : "Click to select .xlsx / .xls / .csv"}</div>
                  {bulkFile && <div style={{ fontSize: 11, color: "#94A3B8", marginTop: 4 }}>{(bulkFile.size / 1024).toFixed(1)} KB</div>}
                </div>
              </div>
              {bulkFile && !bulkPreview && (
                <button onClick={handleBulkValidate} disabled={bulkParsing} style={{ background: "#2563EB", color: "#fff", border: "none", borderRadius: 8, padding: "10px 18px", fontSize: 13, fontWeight: 700, cursor: "pointer", opacity: bulkParsing ? 0.6 : 1 }}>
                  {bulkParsing ? "Validating…" : "Validate File"}
                </button>
              )}
              {bulkPreview && (
                <div>
                  <div style={{ display: "flex", gap: 10, marginBottom: 12 }}>
                    <div style={{ flex: 1, background: "#F0FDF4", border: "1px solid #A7F3D0", borderRadius: 8, padding: "10px 14px", textAlign: "center" }}>
                      <div style={{ fontSize: 20, fontWeight: 800, color: "#059669" }}>{bulkPreview.valid}</div>
                      <div style={{ fontSize: 11, color: "#64748B" }}>Valid Records</div>
                    </div>
                    <div style={{ flex: 1, background: bulkPreview.invalid > 0 ? "#FEF2F2" : "#F8FAFC", border: `1px solid ${bulkPreview.invalid > 0 ? "#FECACA" : "#E8EDF2"}`, borderRadius: 8, padding: "10px 14px", textAlign: "center" }}>
                      <div style={{ fontSize: 20, fontWeight: 800, color: bulkPreview.invalid > 0 ? "#DC2626" : "#94A3B8" }}>{bulkPreview.invalid}</div>
                      <div style={{ fontSize: 11, color: "#64748B" }}>Invalid Rows</div>
                    </div>
                  </div>
                  {bulkPreview.errors?.length > 0 && (
                    <div style={{ background: "#FEF2F2", border: "1px solid #FECACA", borderRadius: 8, padding: "10px 14px", marginBottom: 12, maxHeight: 150, overflowY: "auto" }}>
                      {bulkPreview.errors.map((e, i) => (
                        <div key={i} style={{ fontSize: 11, color: "#7F1D1D", marginBottom: 3 }}>Row {e.rowIndex}: {e.errors.join(", ")}</div>
                      ))}
                    </div>
                  )}
                  {bulkPreview.valid > 0 && (
                    <button onClick={handleBulkConfirm} disabled={bulkUploading} style={{ width: "100%", background: "#059669", color: "#fff", border: "none", borderRadius: 8, padding: "10px 18px", fontSize: 13, fontWeight: 700, cursor: "pointer", opacity: bulkUploading ? 0.6 : 1 }}>
                      {bulkUploading ? "Uploading…" : `Upload ${bulkPreview.valid} Beneficiaries`}
                    </button>
                  )}
                </div>
              )}
            </div>
          </div>
        </div>
      )}

      {/* ── Delete Beneficiary Confirmation ── */}
      {canDeleteBeneficiary && deleteBeneficiaryId && (
        <div style={{ position: "fixed", inset: 0, background: "rgba(0,0,0,0.5)", zIndex: 1300, display: "flex", alignItems: "center", justifyContent: "center", padding: 16 }} onClick={() => setDeleteBeneficiaryId(null)}>
          <div style={{ background: "#fff", borderRadius: 12, padding: 20, maxWidth: 380, width: "100%", boxShadow: "0 20px 60px rgba(0,0,0,0.2)" }} onClick={e => e.stopPropagation()}>
            <h4 style={{ margin: "0 0 8px", fontSize: 15, fontWeight: 700, color: "#0F172A" }}>Delete Beneficiary?</h4>
            <p style={{ margin: "0 0 16px", fontSize: 13, color: "#64748B" }}>This cannot be undone.</p>
            <div style={{ display: "flex", justifyContent: "flex-end", gap: 8 }}>
              <button onClick={() => setDeleteBeneficiaryId(null)} style={{ background: "#F1F5F9", color: "#64748B", border: "none", borderRadius: 7, padding: "7px 14px", fontSize: 12.5, fontWeight: 600, cursor: "pointer" }}>Cancel</button>
              <button onClick={handleConfirmDeleteBeneficiary} style={{ background: "#DC2626", color: "#fff", border: "none", borderRadius: 7, padding: "7px 16px", fontSize: 12.5, fontWeight: 700, cursor: "pointer" }}>Delete</button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
