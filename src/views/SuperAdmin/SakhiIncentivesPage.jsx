"use client";

import React, { useState, useEffect, useCallback, useMemo, useRef } from "react";
import { useSelector } from "react-redux";
import { getSakhiBeneficiaryPermissions } from "@/config/mobilePermissions";
import { useLanguage } from "@/context/LanguageContext";
import { sakhiIncentivesApi, boothsApi } from "@/lib/api";
import { toast } from "react-toastify";
import {
  HeartHandshake, Search, Filter, RefreshCw, Plus, Edit2, Trash2,
  ChevronRight, X, Check, AlertCircle, Phone, MapPin, IndianRupee,
  CheckCircle2, Clock, ThumbsUp, ThumbsDown, Meh, Eye, Upload,
  Building, User, FileText, CheckCircle, Lock, ShieldCheck, Users
} from "lucide-react";
import SakhiBulkUpload from "./SakhiBulkUpload";
import SearchableSelect from "@/components/ui/SearchableSelect";

const WORK_STATUSES = [
  "DONE",
  "PENDING",
  "CALL NOT RECIEVED",
  "CALL BUSY",
  "PAYMENT NOT RECIEVED",
  "NAHI AYE",
  "DONT KNOW",
];

const PERSPECTIVES = ["HAPPY", "NEUTRAL", "NOT HAPPY"];
const PARTIES = ["AAP", "Congress", "SAD", "BJP", "NOT SURE", "Other"];
const QUICK_AMOUNTS = ["5000", "4000", "3500", "3000", "2000", "1000", "500"];

export default function SakhiIncentivesPage() {
  const user = useSelector(state => state.auth.user);
  const { view: canViewBeneficiaries, add: canAddBeneficiary, edit: canEditBeneficiary, delete: canDeleteBeneficiary, bulk_upload: canBulkUploadBeneficiaries } = getSakhiBeneficiaryPermissions(user);
  const { t } = useLanguage();

  // View mode: 'list' or 'bulk'
  const [viewMode, setViewMode] = useState("list");

  // Data state
  const [records, setRecords] = useState([]);
  const [totalCount, setTotalCount] = useState(0);
  const [stats, setStats] = useState(null);
  const [loading, setLoading] = useState(true);
  const [booths, setBooths] = useState([]);
  const [localities, setLocalities] = useState([]);

  // Filters
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState("");
  const [perspectiveFilter, setPerspectiveFilter] = useState("");
  const [boothFilter, setBoothFilter] = useState("");
  const [page, setPage] = useState(1);
  const limit = 20;

  // Modals
  const [detailItem, setDetailItem] = useState(null);
  const [editItem, setEditItem] = useState(null);
  const [showAddModal, setShowAddModal] = useState(false);
  const [deleteId, setDeleteId] = useState(null);
  const [saving, setSaving] = useState(false);

  // Beneficiary state
  const emptyBForm = { name: "", mobileNumber: "", preferredParty: "AAP", husbandName: "", husbandMobile: "", husbandPreferredParty: "AAP" };
  const [beneficiaries, setBeneficiaries] = useState([]);
  const [bLoading, setBLoading] = useState(false);
  const [showBeneficiaryModal, setShowBeneficiaryModal] = useState(false);
  const [editBeneficiary, setEditBeneficiary] = useState(null);
  const [deleteBeneficiaryId, setDeleteBeneficiaryId] = useState(null);
  const [bForm, setBForm] = useState(emptyBForm);
  const [bSaving, setBSaving] = useState(false);
  const [showBulkBModal, setShowBulkBModal] = useState(false);
  const [bulkBFile, setBulkBFile] = useState(null);
  const [bulkBPreview, setBulkBPreview] = useState(null);
  const [bulkBParsing, setBulkBParsing] = useState(false);
  const [bulkBUploading, setBulkBUploading] = useState(false);
  const bulkBFileRef = useRef(null);

  // Form states (Add / Edit) - matching mobile app structure
  const [formData, setFormData] = useState({
    constituencyName: "Qadian",
    localityId: "",
    localityName: "",
    boothNumber: "",
    boothId: "",
    sakhiName: "",
    sakhiCode: "",
    mobileNumber: "",
    incentiveAmount: "5000",
    husbandPreference: "AAP",
    votePreference: "AAP",
    workStatus: "DONE",
    personalPerspective: "HAPPY",
    remarks: "",
  });

  // Load booth and locality options (Call boothsApi.list without pagination to get all 234+ booths)
  useEffect(() => {
    Promise.all([
      boothsApi.list().catch(() => null),
      boothsApi.listLocalities().catch(() => null),
    ]).then(([boothRes, locRes]) => {
      const boothMap = new Map();

      // 1. Add all booths from boothsApi.list()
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

      // 2. Also ensure localities from listLocalities are registered and attach any of their embedded booths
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

  // Derived unique localities (from both localities table and booths)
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

      // Check ID match
      if (targetLocId && (bLocId === targetLocId || bObjLocId === targetLocId)) {
        return true;
      }
      // Check Name match
      if (targetLocName && bLocName && (bLocName === targetLocName || bLocName.includes(targetLocName) || targetLocName.includes(bLocName))) {
        return true;
      }
      return false;
    });

    if (filtered.length > 0) return filtered;

    // Fallback: Check in localities table embedded booths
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
        workStatus: statusFilter || undefined,
        personalPerspective: perspectiveFilter || undefined,
        boothNumber: boothFilter || undefined,
      };

      const [res, statsRes] = await Promise.all([
        sakhiIncentivesApi.list(params),
        sakhiIncentivesApi.stats().catch(() => null),
      ]);

      if (res?.success && res?.data) {
        setRecords(res.data.incentives || []);
        setTotalCount(res.data.total || 0);
      }
      if (statsRes?.success && statsRes?.data) {
        setStats(statsRes.data);
      }
    } catch (err) {
      console.error("Failed to load Sakhi incentives:", err);
      toast.error(err?.message || "Failed to load Sakhi incentives");
    } finally {
      setLoading(false);
    }
  }, [page, limit, search, statusFilter, perspectiveFilter, boothFilter]);

  useEffect(() => {
    fetchData();
  }, [fetchData]);

  // Open Add Modal
  const handleOpenAdd = () => {
    setFormData({
      constituencyName: "Qadian",
      localityId: "",
      localityName: "",
      boothNumber: "",
      boothId: "",
      sakhiName: "",
      sakhiCode: "",
      mobileNumber: "",
      incentiveAmount: "5000",
      husbandPreference: "AAP",
      votePreference: "AAP",
      workStatus: "DONE",
      personalPerspective: "HAPPY",
      remarks: "",
    });
    setBeneficiaries([]);
    setShowAddModal(true);
  };

  // Open Edit Modal
  const handleOpenEdit = (rec, e) => {
    if (e) e.stopPropagation();
    setEditItem(rec);
    setBeneficiaries([]);
    fetchBeneficiaries(rec.id);

    const matchedBooth = booths.find(
      (b) => String(b.id) === String(rec.boothId) ||
             (rec.boothNumber && String(b.boothNumber) === String(rec.boothNumber).replace(/\D/g, ""))
    );

    const locId = rec.booth?.localityId || rec.booth?.locality?.id || matchedBooth?.localityId || matchedBooth?.locality?.id || "";
    const locName = rec.booth?.locality?.name || matchedBooth?.locality?.name || "";

    setFormData({
      constituencyName: rec.constituencyName || "Qadian",
      localityId: locId ? String(locId) : "",
      localityName: locName || "",
      boothNumber: rec.boothNumber || (matchedBooth?.boothNumber ? `Booth Number ${matchedBooth.boothNumber}` : ""),
      boothId: rec.boothId ? String(rec.boothId) : (matchedBooth?.id ? String(matchedBooth.id) : ""),
      sakhiName: rec.sakhiName || "",
      sakhiCode: rec.sakhiCode || "",
      mobileNumber: rec.mobileNumber || "",
      incentiveAmount: String(rec.incentiveAmount !== undefined && rec.incentiveAmount !== null ? rec.incentiveAmount : 5000),
      husbandPreference: rec.husbandPreference || "AAP",
      votePreference: rec.votePreference || "AAP",
      workStatus: rec.workStatus || "DONE",
      personalPerspective: rec.personalPerspective || "HAPPY",
      remarks: rec.remarks || "",
    });
  };

  // Save Add
  const handleSaveAdd = async (e) => {
    e.preventDefault();
    if (!formData.localityId && !formData.boothId) {
      toast.warn("Please select a Locality and Booth (compulsory)");
      return;
    }
    if (!formData.boothNumber.trim()) {
      toast.warn("Booth selection is required");
      return;
    }
    if (!formData.sakhiName.trim()) {
      toast.warn("Sakhi Name is required");
      return;
    }

    setSaving(true);
    try {
      const payload = {
        constituencyName: formData.constituencyName?.trim() || "Qadian",
        boothNumber: formData.boothNumber.trim(),
        boothId: formData.boothId || null,
        localityName: formData.localityName || null,
        sakhiName: formData.sakhiName.trim(),
        sakhiCode: formData.sakhiCode?.trim() || null,
        mobileNumber: formData.mobileNumber?.trim() || null,
        incentiveAmount: formData.incentiveAmount !== "" ? parseFloat(formData.incentiveAmount) : 5000,
        husbandPreference: formData.husbandPreference || "AAP",
        votePreference: formData.votePreference || "AAP",
        workStatus: formData.workStatus || "DONE",
        personalPerspective: formData.personalPerspective || "HAPPY",
        remarks: formData.remarks?.trim() || null,
      };

      const res = await sakhiIncentivesApi.create(payload);
      if (res?.success) {
        toast.success("Sakhi incentive record created successfully");
        setShowAddModal(false);
        fetchData();
      } else {
        toast.error(res?.message || "Failed to create record");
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
    if (!formData.boothNumber.trim()) {
      toast.warn("Booth is required");
      return;
    }
    if (!formData.sakhiName.trim()) {
      toast.warn("Sakhi Name is required");
      return;
    }
    setSaving(true);
    try {
      const payload = {
        constituencyName: formData.constituencyName?.trim() || "Qadian",
        boothNumber: formData.boothNumber.trim(),
        boothId: formData.boothId || null,
        localityName: formData.localityName || null,
        sakhiName: formData.sakhiName.trim(),
        sakhiCode: formData.sakhiCode?.trim() || null,
        mobileNumber: formData.mobileNumber?.trim() || null,
        incentiveAmount: formData.incentiveAmount !== "" ? parseFloat(formData.incentiveAmount) : 5000,
        husbandPreference: formData.husbandPreference || "AAP",
        votePreference: formData.votePreference || "AAP",
        workStatus: formData.workStatus || "DONE",
        personalPerspective: formData.personalPerspective || "HAPPY",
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

  // Handle Delete
  const handleConfirmDelete = async () => {
    if (!deleteId) return;
    try {
      const res = await sakhiIncentivesApi.delete(deleteId);
      if (res?.success) {
        toast.success("Record deleted successfully");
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

  // ── Beneficiary functions ──
  const fetchBeneficiaries = useCallback(async (sakhiId) => {
    if (!canViewBeneficiaries || !sakhiId) return;
    setBLoading(true);
    try {
      const res = await sakhiIncentivesApi.listBeneficiaries(sakhiId);
      if (res?.success) setBeneficiaries(res.data?.beneficiaries || []);
    } catch { /* silent */ }
    finally { setBLoading(false); }
  }, [canViewBeneficiaries]);

  const handleOpenAddBeneficiary = () => { setBForm(emptyBForm); setEditBeneficiary(null); setShowBeneficiaryModal(true); };
  const handleOpenEditBeneficiary = (b) => {
    setEditBeneficiary(b);
    setBForm({ name: b.name || "", mobileNumber: b.mobileNumber || "", preferredParty: b.preferredParty || "AAP", husbandName: b.husbandName || "", husbandMobile: b.husbandMobile || "", husbandPreferredParty: b.husbandPreferredParty || "AAP" });
    setShowBeneficiaryModal(true);
  };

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

  const handleBulkBValidate = async () => {
    if (!canBulkUploadBeneficiaries) return;
    const sakhiId = editItem?.id || detailItem?.id;
    if (!bulkBFile || !sakhiId) { toast.error("Please select a file"); return; }
    setBulkBParsing(true);
    try {
      const fd = new FormData(); fd.append("file", bulkBFile);
      const res = await sakhiIncentivesApi.validateBeneficiaryBulk(sakhiId, fd);
      if (!res?.success) { toast.error(res?.message || "Validation failed"); return; }
      setBulkBPreview(res.data);
      toast.success(`Parsed ${res.data.total} records — ${res.data.valid} valid, ${res.data.invalid} invalid`);
    } catch (err) { toast.error(err?.message || "Failed to parse file"); }
    finally { setBulkBParsing(false); }
  };

  const handleBulkBConfirm = async () => {
    if (!canBulkUploadBeneficiaries) return;
    const sakhiId = editItem?.id || detailItem?.id;
    if (!bulkBPreview?.validRecords?.length || !sakhiId) { toast.error("No valid records"); return; }
    setBulkBUploading(true);
    try {
      const res = await sakhiIncentivesApi.confirmBeneficiaryBulk(sakhiId, { validatedRecords: bulkBPreview.validRecords });
      if (res?.success) { toast.success(`${res.data.created} beneficiaries added`); setShowBulkBModal(false); setBulkBFile(null); setBulkBPreview(null); fetchBeneficiaries(sakhiId); }
      else toast.error(res?.message || "Upload failed");
    } catch (err) { toast.error(err?.message || "Upload failed"); }
    finally { setBulkBUploading(false); }
  };

  const totalPages = Math.ceil(totalCount / limit) || 1;

  return (
    <div style={{ padding: "24px 32px", maxWidth: "1600px", margin: "0 auto" }}>
      {/* ── Page Header ── */}
      <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", marginBottom: "22px", flexWrap: "wrap", gap: "16px" }}>
        <div>
          <div style={{ display: "flex", alignItems: "center", gap: "10px" }}>
            <div style={{ width: "38px", height: "38px", borderRadius: "10px", backgroundColor: "#DB2777", display: "flex", alignItems: "center", justifyContent: "center", color: "#FFFFFF" }}>
              <HeartHandshake style={{ width: "22px", height: "22px" }} />
            </div>
            <h1 style={{ fontSize: "22px", fontWeight: "800", color: "#021A32", margin: 0 }}>
              {t("sakhiIncentives.title") || "MMMDSY Incentive Disbursement (Sakhi-wise)"}
            </h1>
          </div>
          <p style={{ fontSize: "13px", color: "#667085", margin: "4px 0 0" }}>
            {t("sakhiIncentives.subtitle") || "Track Sakhi incentive disbursements, work verification, preferences, and personal perspectives."}
          </p>
        </div>

        <div style={{ display: "flex", gap: "10px" }}>
          <button
            onClick={handleOpenAdd}
            style={{
              backgroundColor: "#DB2777",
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
              boxShadow: "0 2px 6px rgba(219, 39, 119, 0.25)",
            }}
          >
            <Plus style={{ width: "16px", height: "16px" }} />
            <span>{t("sakhiIncentives.addRecord") || "Add Sakhi Record"}</span>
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

      {/* ── Tab Switcher ── */}
      <div style={{ display: "flex", gap: "0", borderBottom: "2px solid #E4E7EC", marginBottom: "24px" }}>
        <button
          onClick={() => setViewMode("list")}
          style={{
            padding: "12px 20px",
            backgroundColor: "transparent",
            border: "none",
            borderBottom: viewMode === "list" ? "2px solid #DB2777" : "2px solid transparent",
            color: viewMode === "list" ? "#DB2777" : "#667085",
            fontSize: "14px",
            fontWeight: viewMode === "list" ? "700" : "500",
            cursor: "pointer",
            transition: "all 0.2s",
            display: "flex",
            alignItems: "center",
            gap: "8px",
          }}
        >
          <HeartHandshake style={{ width: "16px", height: "16px" }} />
          Sakhi Records
        </button>
        <button
          onClick={() => setViewMode("bulk")}
          style={{
            padding: "12px 20px",
            backgroundColor: "transparent",
            border: "none",
            borderBottom: viewMode === "bulk" ? "2px solid #DB2777" : "2px solid transparent",
            color: viewMode === "bulk" ? "#DB2777" : "#667085",
            fontSize: "14px",
            fontWeight: viewMode === "bulk" ? "700" : "500",
            cursor: "pointer",
            transition: "all 0.2s",
            display: "flex",
            alignItems: "center",
            gap: "8px",
          }}
        >
          <Upload style={{ width: "16px", height: "16px" }} />
          Bulk Upload
        </button>
      </div>

      {/* ── Bulk Upload View ── */}
      {viewMode === "bulk" && (
        <SakhiBulkUpload />
      )}

      {/* ── List View ── */}
      {viewMode === "list" && (
        <>
      {/* ── Top KPI Stat Cards ── */}
      <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(200px, 1fr))", gap: "14px", marginBottom: "20px" }}>
        <div style={{ backgroundColor: "#FFFFFF", padding: "16px 20px", borderRadius: "12px", border: "1px solid #E4E7EC", boxShadow: "0 1px 3px rgba(0,0,0,0.03)" }}>
          <div style={{ fontSize: "12px", color: "#64748B", fontWeight: "600" }}>{t("sakhiIncentives.kpiTotal") || "Total Sakhis"}</div>
          <div style={{ fontSize: "24px", fontWeight: "800", color: "#0F172A", marginTop: "4px" }}>
            {stats?.total ?? totalCount}
          </div>
        </div>

        <div style={{ backgroundColor: "#FFFFFF", padding: "16px 20px", borderRadius: "12px", border: "1px solid #E4E7EC", boxShadow: "0 1px 3px rgba(0,0,0,0.03)" }}>
          <div style={{ fontSize: "12px", color: "#64748B", fontWeight: "600" }}>{t("sakhiIncentives.kpiTotalDisbursed") || "Total Disbursed"}</div>
          <div style={{ fontSize: "24px", fontWeight: "800", color: "#059669", marginTop: "4px" }}>
            ₹{stats?.totalDisbursed ? Number(stats.totalDisbursed).toLocaleString("en-IN") : "—"}
          </div>
        </div>

        <div style={{ backgroundColor: "#FFFFFF", padding: "16px 20px", borderRadius: "12px", border: "1px solid #E4E7EC", boxShadow: "0 1px 3px rgba(0,0,0,0.03)" }}>
          <div style={{ fontSize: "12px", color: "#64748B", fontWeight: "600" }}>{t("sakhiIncentives.kpiVerifiedDone") || 'Verified "Done"'}</div>
          <div style={{ fontSize: "24px", fontWeight: "800", color: "#2563EB", marginTop: "4px" }}>
            {stats?.workStatus?.done ?? "—"}
          </div>
        </div>

        <div style={{ backgroundColor: "#FFFFFF", padding: "16px 20px", borderRadius: "12px", border: "1px solid #E4E7EC", boxShadow: "0 1px 3px rgba(0,0,0,0.03)" }}>
          <div style={{ fontSize: "12px", color: "#64748B", fontWeight: "600" }}>{t("sakhiIncentives.kpiHappyPerspective") || "Happy Perspective"}</div>
          <div style={{ fontSize: "24px", fontWeight: "800", color: "#D97706", marginTop: "4px" }}>
            {stats?.perspective?.happy ?? "—"}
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
            placeholder={t("sakhiIncentives.searchPlaceholder") || "Search by Sakhi Name, Code, Mobile, or Booth…"}
            value={search}
            onChange={(e) => { setSearch(e.target.value); setPage(1); }}
            style={{ width: "100%", padding: "8px 12px 8px 36px", borderRadius: "8px", border: "1px solid #D0D5DD", fontSize: "13px", outline: "none" }}
          />
        </div>

        {/* Work Status Filter */}
        <select
          value={statusFilter}
          onChange={(e) => { setStatusFilter(e.target.value); setPage(1); }}
          style={{ padding: "8px 12px", borderRadius: "8px", border: "1px solid #D0D5DD", fontSize: "13px", backgroundColor: "#fff" }}
        >
          <option value="">{t("sakhiIncentives.allWorkStatuses") || "All Work Statuses"}</option>
          {WORK_STATUSES.map((ws) => (
            <option key={ws} value={ws}>{ws}</option>
          ))}
        </select>

        {/* Perspective Filter */}
        <select
          value={perspectiveFilter}
          onChange={(e) => { setPerspectiveFilter(e.target.value); setPage(1); }}
          style={{ padding: "8px 12px", borderRadius: "8px", border: "1px solid #D0D5DD", fontSize: "13px", backgroundColor: "#fff" }}
        >
          <option value="">{t("sakhiIncentives.allPerspectives") || "All Perspectives"}</option>
          {PERSPECTIVES.map((p) => (
            <option key={p} value={p}>{p}</option>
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
          <div>Loading Sakhi records…</div>
        </div>
      ) : records.length === 0 ? (
        <div style={{ backgroundColor: "#FFFFFF", padding: "60px", textAlign: "center", borderRadius: "12px", border: "1px solid #E4E7EC", color: "#64748B" }}>
          <HeartHandshake style={{ width: "36px", height: "36px", color: "#CBD5E1", margin: "0 auto 10px" }} />
          <h3 style={{ fontSize: "16px", fontWeight: "700", color: "#0F172A", margin: "0 0 4px" }}>No Sakhi records found</h3>
          <p style={{ fontSize: "13px", margin: 0 }}>Try clearing filters or click "Add Sakhi Record" to create one.</p>
        </div>
      ) : (
        <div style={{ display: "flex", flexDirection: "column", gap: "10px" }}>
          {records.map((item) => {
            const isDone = item.workStatus === "DONE";
            const isPending = item.workStatus === "PENDING";
            const isHappy = item.personalPerspective === "HAPPY";
            const isNotHappy = item.personalPerspective === "NOT HAPPY";

            return (
              <div
                key={item.id}
                onClick={() => { setDetailItem(item); setBeneficiaries([]); fetchBeneficiaries(item.id); }}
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
                  e.currentTarget.style.borderColor = "#DB2777";
                  e.currentTarget.style.backgroundColor = "#FDF2F8";
                }}
                onMouseLeave={(e) => {
                  e.currentTarget.style.borderColor = "#E2E8F0";
                  e.currentTarget.style.backgroundColor = "#FFFFFF";
                }}
              >
                {/* Horizontal Column 1: Avatar + Name + Booth */}
                <div style={{ display: "flex", alignItems: "center", gap: "14px", minWidth: "240px", flex: 1.2 }}>
                  <div style={{ width: "42px", height: "42px", borderRadius: "21px", backgroundColor: "#FDF2F8", display: "flex", alignItems: "center", justifyContent: "center", color: "#DB2777", flexShrink: 0 }}>
                    <HeartHandshake style={{ width: "20px", height: "20px" }} />
                  </div>
                  <div>
                    <div style={{ fontSize: "15px", fontWeight: "800", color: "#0F172A" }}>
                      {item.sakhiName}
                    </div>
                    <div style={{ fontSize: "12px", color: "#64748B", display: "flex", alignItems: "center", gap: "6px", marginTop: "2px" }}>
                      <span style={{ fontWeight: "600", color: "#0F172A" }}>{item.boothNumber}</span>
                      <span>·</span>
                      <span>{item.constituencyName}</span>
                      {item.sakhiCode && (
                        <>
                          <span>·</span>
                          <span style={{ fontFamily: "monospace", fontSize: "11px", backgroundColor: "#F1F5F9", padding: "1px 5px", borderRadius: "4px" }}>
                            {item.sakhiCode}
                          </span>
                        </>
                      )}
                    </div>
                  </div>
                </div>

                {/* Horizontal Column 2: Mobile & Contact */}
                <div style={{ minWidth: "140px", flex: 0.8 }}>
                  <div style={{ fontSize: "11px", color: "#94A3B8", textTransform: "uppercase", fontWeight: "600" }}>Contact</div>
                  <div style={{ fontSize: "13px", fontWeight: "600", color: "#334155", display: "flex", alignItems: "center", gap: "4px", marginTop: "2px" }}>
                    <Phone style={{ width: "12px", height: "12px", color: "#94A3B8" }} />
                    <span>{item.mobileNumber || "—"}</span>
                  </div>
                </div>

                {/* Horizontal Column 3: Incentive Amount */}
                <div style={{ minWidth: "130px", flex: 0.8 }}>
                  <div style={{ fontSize: "11px", color: "#94A3B8", textTransform: "uppercase", fontWeight: "600" }}>Incentive Disbursed</div>
                  <div style={{ fontSize: "14px", fontWeight: "800", color: "#059669", marginTop: "2px" }}>
                    ₹{Number(item.incentiveAmount || 5000).toLocaleString("en-IN")}
                  </div>
                </div>

                {/* Horizontal Column 4: Preferences */}
                <div style={{ minWidth: "130px", flex: 0.8 }}>
                  <div style={{ fontSize: "11px", color: "#94A3B8", textTransform: "uppercase", fontWeight: "600" }}>Vote / Husband Pref</div>
                  <div style={{ fontSize: "12px", fontWeight: "600", color: "#2563EB", marginTop: "2px" }}>
                    {item.votePreference || "AAP"} / {item.husbandPreference || "AAP"}
                  </div>
                </div>

                {/* Horizontal Column 5: Work Status Badge */}
                <div style={{ minWidth: "130px", flex: 0.8 }}>
                  <div style={{ fontSize: "11px", color: "#94A3B8", textTransform: "uppercase", fontWeight: "600", marginBottom: "3px" }}>Work Status</div>
                  <span
                    style={{
                      display: "inline-block",
                      padding: "3px 8px",
                      borderRadius: "6px",
                      fontSize: "11px",
                      fontWeight: "700",
                      backgroundColor: isDone ? "#DCFCE7" : isPending ? "#FEF3C7" : "#F1F5F9",
                      color: isDone ? "#15803D" : isPending ? "#B45309" : "#475569",
                    }}
                  >
                    {item.workStatus}
                  </span>
                </div>

                {/* Horizontal Column 6: Perspective Pill */}
                <div style={{ minWidth: "110px", flex: 0.7 }}>
                  <div style={{ fontSize: "11px", color: "#94A3B8", textTransform: "uppercase", fontWeight: "600", marginBottom: "3px" }}>Perspective</div>
                  <span
                    style={{
                      display: "inline-block",
                      padding: "3px 8px",
                      borderRadius: "12px",
                      fontSize: "11px",
                      fontWeight: "700",
                      backgroundColor: isHappy ? "#DCFCE7" : isNotHappy ? "#FEE2E2" : "#FEF3C7",
                      color: isHappy ? "#15803D" : isNotHappy ? "#B91C1C" : "#B45309",
                    }}
                  >
                    {item.personalPerspective || "HAPPY"}
                  </span>
                </div>

                {/* Horizontal Column 7: Action Buttons (Edit & Delete) */}
                <div style={{ display: "flex", alignItems: "center", gap: "8px", flexShrink: 0 }}>
                  <button
                    onClick={(e) => handleOpenEdit(item, e)}
                    title="Edit Sakhi Record"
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
                    title="Delete Sakhi Record"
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
            Showing {records.length} of {totalCount} records (Page {page} of {totalPages})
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
                <div style={{ fontSize: "18px", fontWeight: "800" }}>{detailItem.sakhiName}</div>
                <div style={{ fontSize: "12px", color: "#94A3B8", marginTop: "2px" }}>
                  {detailItem.boothNumber} · {detailItem.constituencyName}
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
                  <div style={{ fontSize: "11px", color: "#94A3B8", textTransform: "uppercase", fontWeight: "700" }}>Constituency</div>
                  <div style={{ fontSize: "14px", fontWeight: "600", color: "#0F172A", marginTop: "2px" }}>{detailItem.constituencyName}</div>
                </div>

                <div>
                  <div style={{ fontSize: "11px", color: "#94A3B8", textTransform: "uppercase", fontWeight: "700" }}>Locality</div>
                  <div style={{ fontSize: "14px", fontWeight: "600", color: "#0F172A", marginTop: "2px" }}>
                    {detailItem.booth?.locality?.name || detailItem.localityName || "—"}
                  </div>
                </div>

                <div>
                  <div style={{ fontSize: "11px", color: "#94A3B8", textTransform: "uppercase", fontWeight: "700" }}>Booth</div>
                  <div style={{ fontSize: "14px", fontWeight: "600", color: "#0F172A", marginTop: "2px" }}>{detailItem.boothNumber}</div>
                </div>

                <div>
                  <div style={{ fontSize: "11px", color: "#94A3B8", textTransform: "uppercase", fontWeight: "700" }}>Sakhi Code</div>
                  <div style={{ fontSize: "14px", fontWeight: "600", color: "#0F172A", marginTop: "2px", fontFamily: "monospace" }}>
                    {detailItem.sakhiCode || "—"}
                  </div>
                </div>

                <div>
                  <div style={{ fontSize: "11px", color: "#94A3B8", textTransform: "uppercase", fontWeight: "700" }}>Mobile Number</div>
                  <div style={{ fontSize: "14px", fontWeight: "600", color: "#0F172A", marginTop: "2px" }}>
                    {detailItem.mobileNumber || "—"}
                  </div>
                </div>

                <div>
                  <div style={{ fontSize: "11px", color: "#94A3B8", textTransform: "uppercase", fontWeight: "700" }}>Incentive Disbursed</div>
                  <div style={{ fontSize: "18px", fontWeight: "800", color: "#059669", marginTop: "2px" }}>
                    ₹{Number(detailItem.incentiveAmount || 5000).toLocaleString("en-IN")}
                  </div>
                </div>

                <div>
                  <div style={{ fontSize: "11px", color: "#94A3B8", textTransform: "uppercase", fontWeight: "700" }}>Work Status</div>
                  <div style={{ fontSize: "13px", fontWeight: "700", color: detailItem.workStatus === "DONE" ? "#15803D" : "#B45309", marginTop: "4px" }}>
                    {detailItem.workStatus}
                  </div>
                </div>

                <div>
                  <div style={{ fontSize: "11px", color: "#94A3B8", textTransform: "uppercase", fontWeight: "700" }}>Personal Perspective</div>
                  <div style={{ fontSize: "13px", fontWeight: "700", color: detailItem.personalPerspective === "HAPPY" ? "#15803D" : "#B91C1C", marginTop: "4px" }}>
                    {detailItem.personalPerspective || "HAPPY"}
                  </div>
                </div>

                <div>
                  <div style={{ fontSize: "11px", color: "#94A3B8", textTransform: "uppercase", fontWeight: "700" }}>Vote Preference</div>
                  <div style={{ fontSize: "13px", fontWeight: "600", color: "#2563EB", marginTop: "4px" }}>
                    {detailItem.votePreference || "AAP"}
                  </div>
                </div>

                <div>
                  <div style={{ fontSize: "11px", color: "#94A3B8", textTransform: "uppercase", fontWeight: "700" }}>Husband Preference</div>
                  <div style={{ fontSize: "13px", fontWeight: "600", color: "#2563EB", marginTop: "4px" }}>
                    {detailItem.husbandPreference || "AAP"}
                  </div>
                </div>

                <div>
                  <div style={{ fontSize: "11px", color: "#94A3B8", textTransform: "uppercase", fontWeight: "700" }}>Created On</div>
                  <div style={{ fontSize: "12px", color: "#64748B", marginTop: "4px" }}>
                    {new Date(detailItem.createdAt).toLocaleString("en-IN")}
                  </div>
                </div>
              </div>

              {detailItem.remarks && (
                <div style={{ marginTop: "14px", backgroundColor: "#F8FAFC", padding: "14px", borderRadius: "8px", border: "1px solid #E2E8F0" }}>
                  <div style={{ fontSize: "11px", color: "#94A3B8", textTransform: "uppercase", fontWeight: "700", marginBottom: "4px" }}>
                    Remarks / Field Notes
                  </div>
                  <div style={{ fontSize: "13px", color: "#334155", lineHeight: "1.5" }}>{detailItem.remarks}</div>
                </div>
              )}

              {/* ── Beneficiaries ── */}
              <div style={{ marginTop: "20px", borderTop: "1px solid #E2E8F0", paddingTop: "16px" }}>
                <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: "12px" }}>
                  <div style={{ fontSize: "12px", fontWeight: "700", color: "#059669", textTransform: "uppercase", letterSpacing: "0.06em", display: "flex", alignItems: "center", gap: "6px" }}>
                    <Users style={{ width: "13px", height: "13px" }} /> Beneficiaries {canViewBeneficiaries && `(${beneficiaries.length})`}
                  </div>
                  <div style={{ display: "flex", gap: "8px" }}>
                    {canBulkUploadBeneficiaries && (
                      <button onClick={() => { setShowBulkBModal(true); setBulkBFile(null); setBulkBPreview(null); }} style={{ background: "#F0FDF4", color: "#15803D", border: "1px solid #A7F3D0", borderRadius: "7px", padding: "5px 12px", fontSize: "12px", fontWeight: "700", cursor: "pointer", display: "flex", alignItems: "center", gap: "5px" }}>
                        <Upload style={{ width: "12px", height: "12px" }} /> Bulk Upload
                      </button>
                    )}
                    {canAddBeneficiary && (
                      <button onClick={handleOpenAddBeneficiary} style={{ background: "#059669", color: "#fff", border: "none", borderRadius: "7px", padding: "5px 12px", fontSize: "12px", fontWeight: "700", cursor: "pointer", display: "flex", alignItems: "center", gap: "5px" }}>
                        <Plus style={{ width: "12px", height: "12px" }} /> Add Beneficiary
                      </button>
                    )}
                  </div>
                </div>
                {!canViewBeneficiaries ? null : bLoading ? (
                  <div style={{ textAlign: "center", padding: "20px", color: "#94A3B8", fontSize: "13px" }}>Loading beneficiaries…</div>
                ) : beneficiaries.length === 0 ? (
                  <div style={{ background: "#F8FAFC", border: "1px dashed #CBD5E1", borderRadius: "10px", padding: "20px", textAlign: "center", color: "#94A3B8" }}>
                    <Users style={{ width: "24px", height: "24px", margin: "0 auto 6px" }} />
                    <div style={{ fontSize: "13px", fontWeight: "600", color: "#64748B" }}>No beneficiaries added yet</div>
                  </div>
                ) : (
                  <div style={{ display: "flex", flexDirection: "column", gap: "8px" }}>
                    {beneficiaries.map((b, i) => (
                      <div key={b.id} style={{ background: "#F8FAFC", border: "1px solid #E2E8F0", borderRadius: "10px", padding: "10px 14px", display: "flex", justifyContent: "space-between", alignItems: "flex-start" }}>
                        <div>
                          <div style={{ fontSize: "13px", fontWeight: "700", color: "#0F172A" }}>{i + 1}. {b.name}</div>
                          <div style={{ fontSize: "11px", color: "#64748B", display: "flex", flexWrap: "wrap", gap: "4px 10px", marginTop: "3px" }}>
                            {b.mobileNumber && <span style={{ display: "flex", alignItems: "center", gap: "3px" }}><Phone style={{ width: "10px", height: "10px" }} /> {b.mobileNumber}</span>}
                            {b.preferredParty && <span style={{ color: "#2563EB", fontWeight: "600" }}>Party: {b.preferredParty}</span>}
                            {b.husbandName && <span>H: {b.husbandName}</span>}
                            {b.husbandMobile && <span style={{ display: "flex", alignItems: "center", gap: "3px" }}><Phone style={{ width: "10px", height: "10px" }} /> {b.husbandMobile}</span>}
                            {b.husbandPreferredParty && <span style={{ color: "#7C3AED", fontWeight: "600" }}>H.Party: {b.husbandPreferredParty}</span>}
                          </div>
                        </div>
                        <div style={{ display: "flex", gap: "6px", flexShrink: 0, marginLeft: "10px" }}>
                          {canEditBeneficiary && (
                            <button onClick={() => handleOpenEditBeneficiary(b)} style={{ background: "#F1F5F9", border: "none", borderRadius: "6px", padding: "5px 8px", cursor: "pointer", color: "#0F172A" }}><Edit2 style={{ width: "12px", height: "12px" }} /></button>
                          )}
                          {canDeleteBeneficiary && (
                            <button onClick={() => setDeleteBeneficiaryId(b.id)} style={{ background: "#FEE2E2", border: "none", borderRadius: "6px", padding: "5px 8px", cursor: "pointer", color: "#DC2626" }}><Trash2 style={{ width: "12px", height: "12px" }} /></button>
                          )}
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>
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

      {/* ── Add / Edit Modal (Matching Mobile App Experience) ── */}
      {(showAddModal || editItem) && (
        <div
          style={{
            position: "fixed",
            inset: 0,
            backgroundColor: "rgba(0,0,0,0.55)",
            backdropFilter: "blur(3px)",
            zIndex: 110,
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            padding: "16px",
          }}
          onClick={() => { setShowAddModal(false); setEditItem(null); }}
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
              boxShadow: "0 20px 45px rgba(0,0,0,0.25)",
            }}
            onClick={(e) => e.stopPropagation()}
          >
            {/* Modal Header */}
            <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", marginBottom: "20px", borderBottom: "1px solid #F1F5F9", paddingBottom: "16px" }}>
              <div style={{ display: "flex", alignItems: "center", gap: "12px" }}>
                <div style={{ width: "40px", height: "40px", borderRadius: "10px", backgroundColor: "#FDF2F8", display: "flex", alignItems: "center", justifyContent: "center", color: "#DB2777" }}>
                  <HeartHandshake style={{ width: "22px", height: "22px" }} />
                </div>
                <div>
                  <h2 style={{ fontSize: "18px", fontWeight: "800", color: "#0F172A", margin: 0 }}>
                    {editItem ? "Edit Sakhi Incentive Record" : "Add New Sakhi Incentive Record"}
                  </h2>
                  <p style={{ fontSize: "12px", color: "#64748B", margin: "2px 0 0" }}>
                    MMMDSY Incentive Disbursement & Survey Details
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => { setShowAddModal(false); setEditItem(null); }}
                style={{ background: "#F1F5F9", border: "none", borderRadius: "8px", width: "32px", height: "32px", display: "flex", alignItems: "center", justifyContent: "center", cursor: "pointer", color: "#64748B" }}
              >
                <X style={{ width: "18px", height: "18px" }} />
              </button>
            </div>

            <form onSubmit={editItem ? handleSaveEdit : handleSaveAdd}>
              {/* ── Section 1: Locality & Booth Information (Compulsory - Cannot be typed) ── */}
              <div style={{ backgroundColor: "#F8FAFC", border: "1px solid #E2E8F0", borderRadius: "12px", padding: "16px", marginBottom: "16px" }}>
                <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", marginBottom: "12px" }}>
                  <div style={{ display: "flex", alignItems: "center", gap: "8px" }}>
                    <MapPin style={{ width: "16px", height: "16px", color: "#DB2777" }} />
                    <span style={{ fontSize: "13px", fontWeight: "700", color: "#0F172A" }}>
                      1. Locality & Booth Information
                    </span>
                  </div>
                  <span style={{ fontSize: "11px", fontWeight: "700", color: "#EF4444", backgroundColor: "#FEF2F2", padding: "2px 8px", borderRadius: "10px", border: "1px solid #FECACA" }}>
                    Compulsory
                  </span>
                </div>

                {/* Constituency (Read-only) + Locality Selector */}
                <div style={{ display: "grid", gridTemplateColumns: "1fr 2fr", gap: "12px", marginBottom: "12px" }}>
                  <div>
                    <label style={{ display: "block", fontSize: "12px", fontWeight: "600", color: "#475569", marginBottom: "5px" }}>
                      Constituency
                    </label>
                    <div style={{ display: "flex", alignItems: "center", gap: "6px", backgroundColor: "#EEF2F6", border: "1px solid #D0D5DD", borderRadius: "8px", padding: "8px 12px", height: "38px" }}>
                      <Lock style={{ width: "13px", height: "13px", color: "#64748B" }} />
                      <span style={{ fontSize: "13px", fontWeight: "600", color: "#334155" }}>{formData.constituencyName || "Qadian"}</span>
                    </div>
                  </div>

                  <div>
                    <label style={{ display: "block", fontSize: "12px", fontWeight: "600", color: "#475569", marginBottom: "5px" }}>
                      Locality <span style={{ color: "#EF4444" }}>*</span>
                    </label>
                    <SearchableSelect
                      options={localityOptions}
                      value={formData.localityId}
                      onChange={handleLocalityChange}
                      placeholder="Select Locality (Required)…"
                      searchPlaceholder="Search locality by name…"
                      height={38}
                      style={{ width: "100%" }}
                    />
                  </div>
                </div>

                {/* Booth Selector (Dependent on Locality) */}
                <div style={{ marginBottom: "8px" }}>
                  <label style={{ display: "block", fontSize: "12px", fontWeight: "600", color: "#475569", marginBottom: "5px" }}>
                    Booth <span style={{ color: "#EF4444" }}>*</span>
                  </label>
                  <SearchableSelect
                    options={boothSelectOptions}
                    value={formData.boothId}
                    onChange={handleBoothChange}
                    placeholder={
                      formData.localityId
                        ? (boothSelectOptions.length > 0 ? "Select Booth from list (Required)…" : "No booths found for this locality")
                        : "Select Locality First to see Booths…"
                    }
                    searchPlaceholder="Search booth number or name…"
                    height={38}
                    style={{ width: "100%" }}
                  />

                  {formData.boothId || selectedBoothObj ? (
                    <div style={{ display: "flex", alignItems: "center", gap: "6px", marginTop: "8px", backgroundColor: "#ECFDF5", border: "1px solid #A7F3D0", padding: "6px 10px", borderRadius: "6px", color: "#065F46", fontSize: "12px", fontWeight: "600" }}>
                      <CheckCircle style={{ width: "15px", height: "15px", color: "#059669", flexShrink: 0 }} />
                      <span>
                        Selected: {formData.boothNumber}
                        {selectedBoothObj?.name ? ` — ${selectedBoothObj.name}` : ""}
                        {selectedBoothObj?.totalVoters ? ` (${selectedBoothObj.totalVoters} voters)` : ""}
                      </span>
                    </div>
                  ) : (
                    <div style={{ fontSize: "11px", color: "#94A3B8", marginTop: "5px" }}>
                      Booth number is selected from the verified list above and cannot be typed manually.
                    </div>
                  )}
                </div>
              </div>

              {/* ── Section 2: Sakhi Details ── */}
              <div style={{ backgroundColor: "#F8FAFC", border: "1px solid #E2E8F0", borderRadius: "12px", padding: "16px", marginBottom: "16px" }}>
                <div style={{ display: "flex", alignItems: "center", gap: "8px", marginBottom: "12px" }}>
                  <User style={{ width: "16px", height: "16px", color: "#DB2777" }} />
                  <span style={{ fontSize: "13px", fontWeight: "700", color: "#0F172A" }}>
                    2. Sakhi Details
                  </span>
                </div>

                {/* Sakhi Name */}
                <div style={{ marginBottom: "12px" }}>
                  <label style={{ display: "block", fontSize: "12px", fontWeight: "600", color: "#475569", marginBottom: "5px" }}>
                    Sakhi Name <span style={{ color: "#EF4444" }}>*</span>
                  </label>
                  <input
                    type="text"
                    required
                    placeholder="e.g. Amandeep Kaur, Gurvinder Kaur"
                    value={formData.sakhiName}
                    onChange={(e) => setFormData({ ...formData, sakhiName: e.target.value })}
                    style={{ width: "100%", padding: "9px 12px", borderRadius: "8px", border: "1px solid #D0D5DD", fontSize: "13px", backgroundColor: "#fff", outline: "none" }}
                  />
                </div>

                {/* Sakhi Code + Mobile Number */}
                <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "12px", marginBottom: "14px" }}>
                  <div>
                    <label style={{ display: "block", fontSize: "12px", fontWeight: "600", color: "#475569", marginBottom: "5px" }}>
                      Sakhi Code
                    </label>
                    <input
                      type="text"
                      placeholder="e.g. MSS00600104"
                      value={formData.sakhiCode}
                      onChange={(e) => setFormData({ ...formData, sakhiCode: e.target.value.toUpperCase() })}
                      style={{ width: "100%", padding: "9px 12px", borderRadius: "8px", border: "1px solid #D0D5DD", fontSize: "13px", backgroundColor: "#fff", outline: "none", fontFamily: "monospace" }}
                    />
                  </div>

                  <div>
                    <label style={{ display: "block", fontSize: "12px", fontWeight: "600", color: "#475569", marginBottom: "5px" }}>
                      Sakhi Mobile Number
                    </label>
                    <div style={{ position: "relative" }}>
                      <Phone style={{ position: "absolute", left: "10px", top: "50%", transform: "translateY(-50%)", width: "14px", height: "14px", color: "#94A3B8" }} />
                      <input
                        type="text"
                        placeholder="10-digit mobile"
                        value={formData.mobileNumber}
                        onChange={(e) => setFormData({ ...formData, mobileNumber: e.target.value })}
                        style={{ width: "100%", padding: "9px 12px 9px 32px", borderRadius: "8px", border: "1px solid #D0D5DD", fontSize: "13px", backgroundColor: "#fff", outline: "none" }}
                      />
                    </div>
                  </div>
                </div>

                {/* Incentive Disbursed with Quick Preset Chips */}
                <div>
                  <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", marginBottom: "6px" }}>
                    <label style={{ fontSize: "12px", fontWeight: "600", color: "#475569" }}>
                      Incentive Disbursed (₹)
                    </label>
                    <span style={{ fontSize: "11px", color: "#64748B" }}>
                      Click quick amount or type below
                    </span>
                  </div>

                  {/* Preset Buttons */}
                  <div style={{ display: "flex", flexWrap: "wrap", gap: "6px", marginBottom: "10px" }}>
                    {QUICK_AMOUNTS.map((amt) => {
                      const isSelected = String(formData.incentiveAmount) === amt;
                      return (
                        <button
                          key={amt}
                          type="button"
                          onClick={() => setFormData({ ...formData, incentiveAmount: amt })}
                          style={{
                            padding: "6px 12px",
                            borderRadius: "6px",
                            border: isSelected ? "1px solid #DB2777" : "1px solid #D0D5DD",
                            backgroundColor: isSelected ? "#DB2777" : "#FFFFFF",
                            color: isSelected ? "#FFFFFF" : "#334155",
                            fontSize: "12px",
                            fontWeight: isSelected ? "700" : "500",
                            cursor: "pointer",
                            transition: "all 0.15s ease",
                          }}
                        >
                          ₹{Number(amt).toLocaleString("en-IN")}{amt === "5000" ? " (Standard)" : ""}
                        </button>
                      );
                    })}
                  </div>

                  {/* Custom Amount Input */}
                  <div style={{ display: "flex", alignItems: "center", gap: "8px" }}>
                    <div style={{ position: "relative", flex: 1 }}>
                      <IndianRupee style={{ position: "absolute", left: "10px", top: "50%", transform: "translateY(-50%)", width: "14px", height: "14px", color: "#059669" }} />
                      <input
                        type="number"
                        placeholder="e.g. 5000"
                        value={formData.incentiveAmount}
                        onChange={(e) => setFormData({ ...formData, incentiveAmount: e.target.value })}
                        style={{ width: "100%", padding: "8px 12px 8px 30px", borderRadius: "8px", border: "1px solid #D0D5DD", fontSize: "13px", backgroundColor: "#fff", outline: "none", fontWeight: "700", color: "#059669" }}
                      />
                    </div>
                    <span style={{ fontSize: "11px", color: "#64748B" }}>Custom amount</span>
                  </div>
                </div>
              </div>

              {/* ── Section 3: Survey & Political Preferences ── */}
              <div style={{ backgroundColor: "#F8FAFC", border: "1px solid #E2E8F0", borderRadius: "12px", padding: "16px", marginBottom: "20px" }}>
                <div style={{ display: "flex", alignItems: "center", gap: "8px", marginBottom: "12px" }}>
                  <FileText style={{ width: "16px", height: "16px", color: "#DB2777" }} />
                  <span style={{ fontSize: "13px", fontWeight: "700", color: "#0F172A" }}>
                    3. Survey & Preferences
                  </span>
                </div>

                {/* Vote Preference + Husband Preference */}
                <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "12px", marginBottom: "12px" }}>
                  <div>
                    <label style={{ display: "block", fontSize: "12px", fontWeight: "600", color: "#475569", marginBottom: "5px" }}>
                      Vote Preference
                    </label>
                    <select
                      value={formData.votePreference}
                      onChange={(e) => setFormData({ ...formData, votePreference: e.target.value })}
                      style={{ width: "100%", padding: "9px 12px", borderRadius: "8px", border: "1px solid #D0D5DD", fontSize: "13px", backgroundColor: "#fff", outline: "none" }}
                    >
                      {PARTIES.map((p) => (
                        <option key={p} value={p}>{p}</option>
                      ))}
                    </select>
                  </div>

                  <div>
                    <label style={{ display: "block", fontSize: "12px", fontWeight: "600", color: "#475569", marginBottom: "5px" }}>
                      Husband Preference
                    </label>
                    <select
                      value={formData.husbandPreference}
                      onChange={(e) => setFormData({ ...formData, husbandPreference: e.target.value })}
                      style={{ width: "100%", padding: "9px 12px", borderRadius: "8px", border: "1px solid #D0D5DD", fontSize: "13px", backgroundColor: "#fff", outline: "none" }}
                    >
                      {PARTIES.map((p) => (
                        <option key={p} value={p}>{p}</option>
                      ))}
                    </select>
                  </div>
                </div>

                {/* Work Status + Personal Perspective */}
                <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "12px", marginBottom: "12px" }}>
                  <div>
                    <label style={{ display: "block", fontSize: "12px", fontWeight: "600", color: "#475569", marginBottom: "5px" }}>
                      Work Status
                    </label>
                    <select
                      value={formData.workStatus}
                      onChange={(e) => setFormData({ ...formData, workStatus: e.target.value })}
                      style={{ width: "100%", padding: "9px 12px", borderRadius: "8px", border: "1px solid #D0D5DD", fontSize: "13px", backgroundColor: "#fff", outline: "none" }}
                    >
                      {WORK_STATUSES.map((ws) => (
                        <option key={ws} value={ws}>{ws}</option>
                      ))}
                    </select>
                  </div>

                  <div>
                    <label style={{ display: "block", fontSize: "12px", fontWeight: "600", color: "#475569", marginBottom: "5px" }}>
                      Person Prospective (Perspective)
                    </label>
                    <select
                      value={formData.personalPerspective}
                      onChange={(e) => setFormData({ ...formData, personalPerspective: e.target.value })}
                      style={{ width: "100%", padding: "9px 12px", borderRadius: "8px", border: "1px solid #D0D5DD", fontSize: "13px", backgroundColor: "#fff", outline: "none" }}
                    >
                      {PERSPECTIVES.map((p) => (
                        <option key={p} value={p}>{p}</option>
                      ))}
                    </select>
                  </div>
                </div>

                {/* Remarks / Field Notes */}
                <div>
                  <label style={{ display: "block", fontSize: "12px", fontWeight: "600", color: "#475569", marginBottom: "5px" }}>
                    Remarks / Calling Notes (Optional)
                  </label>
                  <textarea
                    rows={2}
                    value={formData.remarks}
                    onChange={(e) => setFormData({ ...formData, remarks: e.target.value })}
                    placeholder="Any feedback, calling notes, or observations…"
                    style={{ width: "100%", padding: "9px 12px", borderRadius: "8px", border: "1px solid #D0D5DD", fontSize: "13px", backgroundColor: "#fff", outline: "none", resize: "vertical" }}
                  />
                </div>
              </div>

              {/* ── Section 4: Beneficiaries (edit mode only) ── */}
              {editItem && (
                <div style={{ backgroundColor: "#F0FDF4", border: "1px solid #D1FAE5", borderRadius: "12px", padding: "16px", marginBottom: "20px" }}>
                  <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: "12px" }}>
                    <div style={{ display: "flex", alignItems: "center", gap: "8px" }}>
                      <Users style={{ width: "16px", height: "16px", color: "#059669" }} />
                      <span style={{ fontSize: "13px", fontWeight: "700", color: "#059669" }}>4. Beneficiaries {canViewBeneficiaries && `(${beneficiaries.length})`}</span>
                    </div>
                    <div style={{ display: "flex", gap: "8px" }}>
                      {canBulkUploadBeneficiaries && (
                        <button type="button" onClick={() => { setShowBulkBModal(true); setBulkBFile(null); setBulkBPreview(null); }} style={{ background: "#fff", color: "#15803D", border: "1px solid #A7F3D0", borderRadius: "7px", padding: "5px 12px", fontSize: "12px", fontWeight: "700", cursor: "pointer", display: "flex", alignItems: "center", gap: "5px" }}>
                          <Upload style={{ width: "12px", height: "12px" }} /> Bulk
                        </button>
                      )}
                      {canAddBeneficiary && (
                        <button type="button" onClick={handleOpenAddBeneficiary} style={{ background: "#059669", color: "#fff", border: "none", borderRadius: "7px", padding: "5px 12px", fontSize: "12px", fontWeight: "700", cursor: "pointer", display: "flex", alignItems: "center", gap: "5px" }}>
                          <Plus style={{ width: "12px", height: "12px" }} /> Add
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
                              <button type="button" onClick={() => handleOpenEditBeneficiary(b)} style={{ background: "#F1F5F9", border: "none", borderRadius: "5px", padding: "4px 6px", cursor: "pointer" }}><Edit2 style={{ width: "11px", height: "11px" }} /></button>
                            )}
                            {canDeleteBeneficiary && (
                              <button type="button" onClick={() => setDeleteBeneficiaryId(b.id)} style={{ background: "#FEE2E2", border: "none", borderRadius: "5px", padding: "4px 6px", cursor: "pointer", color: "#DC2626" }}><Trash2 style={{ width: "11px", height: "11px" }} /></button>
                            )}
                          </div>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              )}

              {/* Modal Footer */}
              <div style={{ display: "flex", justifyContent: "flex-end", gap: "12px", borderTop: "1px solid #F1F5F9", paddingTop: "16px" }}>
                <button
                  type="button"
                  onClick={() => { setShowAddModal(false); setEditItem(null); }}
                  style={{
                    padding: "9px 18px",
                    borderRadius: "8px",
                    border: "1px solid #D0D5DD",
                    backgroundColor: "#FFFFFF",
                    color: "#334155",
                    fontSize: "13px",
                    fontWeight: "600",
                    cursor: "pointer",
                  }}
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={saving}
                  style={{
                    padding: "9px 24px",
                    borderRadius: "8px",
                    border: "none",
                    backgroundColor: "#DB2777",
                    color: "#FFFFFF",
                    fontWeight: "700",
                    fontSize: "13px",
                    cursor: saving ? "not-allowed" : "pointer",
                    boxShadow: "0 2px 6px rgba(219, 39, 119, 0.3)",
                    display: "flex",
                    alignItems: "center",
                    gap: "8px",
                    opacity: saving ? 0.7 : 1,
                  }}
                >
                  {saving ? (
                    <>
                      <RefreshCw style={{ width: "14px", height: "14px", animation: "spin 1s linear infinite" }} />
                      <span>Saving…</span>
                    </>
                  ) : (
                    <span>{editItem ? "Update Sakhi Record" : "Save Sakhi Record"}</span>
                  )}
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
              Are you sure you want to permanently delete this Sakhi incentive record? This action cannot be undone.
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

      {/* ── Add / Edit Beneficiary Modal ── */}
      {showBeneficiaryModal && (editBeneficiary ? canEditBeneficiary : canAddBeneficiary) && (
        <div style={{ position: "fixed", inset: 0, background: "rgba(0,0,0,0.55)", zIndex: 1200, display: "flex", alignItems: "center", justifyContent: "center", padding: "16px" }} onClick={() => { setShowBeneficiaryModal(false); setEditBeneficiary(null); }}>
          <div style={{ background: "#fff", borderRadius: "14px", width: "100%", maxWidth: "520px", maxHeight: "90vh", overflowY: "auto", boxShadow: "0 20px 60px rgba(0,0,0,0.2)" }} onClick={(e) => e.stopPropagation()}>
            <form onSubmit={handleSaveBeneficiary}>
              <div style={{ padding: "16px 20px", borderBottom: "1px solid #F1F5F9", display: "flex", justifyContent: "space-between", alignItems: "center" }}>
                <div>
                  <h3 style={{ margin: 0, fontSize: "16px", fontWeight: "800", color: "#0F172A" }}>{editBeneficiary ? "Edit Beneficiary" : "Add Beneficiary"}</h3>
                  <div style={{ fontSize: "12px", color: "#64748B" }}>For: {editItem?.sakhiName || detailItem?.sakhiName}</div>
                </div>
                <button type="button" onClick={() => { setShowBeneficiaryModal(false); setEditBeneficiary(null); }} style={{ background: "none", border: "none", cursor: "pointer", color: "#94A3B8" }}><X style={{ width: "18px", height: "18px" }} /></button>
              </div>
              <div style={{ padding: "16px 20px", display: "flex", flexDirection: "column", gap: "12px" }}>
                <div style={{ fontSize: "11px", color: "#64748B", fontWeight: "600" }}>Name, mobile, and party preference of the beneficiary</div>
                <div>
                  <label style={{ fontSize: "12px", fontWeight: "700", color: "#334155", display: "block", marginBottom: "4px" }}>Beneficiary Name <span style={{ color: "#EF4444" }}>*</span></label>
                  <input type="text" required value={bForm.name} onChange={e => setBForm({ ...bForm, name: e.target.value })} placeholder="Full name" style={{ width: "100%", padding: "8px 12px", fontSize: "13px", border: "1px solid #E2E8F0", borderRadius: "7px", outline: "none", boxSizing: "border-box" }} />
                </div>
                <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "10px" }}>
                  <div>
                    <label style={{ fontSize: "12px", fontWeight: "700", color: "#334155", display: "block", marginBottom: "4px" }}>Mobile Number</label>
                    <input type="text" value={bForm.mobileNumber} onChange={e => setBForm({ ...bForm, mobileNumber: e.target.value })} placeholder="10-digit" style={{ width: "100%", padding: "8px 12px", fontSize: "13px", border: "1px solid #E2E8F0", borderRadius: "7px", outline: "none", boxSizing: "border-box" }} />
                  </div>
                  <div>
                    <label style={{ fontSize: "12px", fontWeight: "700", color: "#334155", display: "block", marginBottom: "4px" }}>Preferred Party</label>
                    <select value={bForm.preferredParty} onChange={e => setBForm({ ...bForm, preferredParty: e.target.value })} style={{ width: "100%", padding: "8px 10px", fontSize: "13px", border: "1px solid #E2E8F0", borderRadius: "7px", background: "#fff", outline: "none" }}>
                      {PARTIES.map(p => <option key={p} value={p}>{p}</option>)}
                    </select>
                  </div>
                </div>
                <div style={{ borderTop: "1px solid #F1F5F9", paddingTop: "10px", fontSize: "11px", fontWeight: "700", color: "#64748B" }}>Husband Details (optional)</div>
                <div>
                  <label style={{ fontSize: "12px", fontWeight: "700", color: "#334155", display: "block", marginBottom: "4px" }}>Husband Name</label>
                  <input type="text" value={bForm.husbandName} onChange={e => setBForm({ ...bForm, husbandName: e.target.value })} placeholder="Husband's full name" style={{ width: "100%", padding: "8px 12px", fontSize: "13px", border: "1px solid #E2E8F0", borderRadius: "7px", outline: "none", boxSizing: "border-box" }} />
                </div>
                <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "10px" }}>
                  <div>
                    <label style={{ fontSize: "12px", fontWeight: "700", color: "#334155", display: "block", marginBottom: "4px" }}>Husband Mobile</label>
                    <input type="text" value={bForm.husbandMobile} onChange={e => setBForm({ ...bForm, husbandMobile: e.target.value })} placeholder="10-digit" style={{ width: "100%", padding: "8px 12px", fontSize: "13px", border: "1px solid #E2E8F0", borderRadius: "7px", outline: "none", boxSizing: "border-box" }} />
                  </div>
                  <div>
                    <label style={{ fontSize: "12px", fontWeight: "700", color: "#334155", display: "block", marginBottom: "4px" }}>Husband Party</label>
                    <select value={bForm.husbandPreferredParty} onChange={e => setBForm({ ...bForm, husbandPreferredParty: e.target.value })} style={{ width: "100%", padding: "8px 10px", fontSize: "13px", border: "1px solid #E2E8F0", borderRadius: "7px", background: "#fff", outline: "none" }}>
                      {PARTIES.map(p => <option key={p} value={p}>{p}</option>)}
                    </select>
                  </div>
                </div>
              </div>
              <div style={{ padding: "14px 20px", borderTop: "1px solid #F1F5F9", display: "flex", justifyContent: "flex-end", gap: "8px" }}>
                <button type="button" onClick={() => { setShowBeneficiaryModal(false); setEditBeneficiary(null); }} style={{ background: "#F1F5F9", color: "#64748B", border: "none", borderRadius: "7px", padding: "8px 16px", fontSize: "13px", fontWeight: "600", cursor: "pointer" }}>Cancel</button>
                <button type="submit" disabled={bSaving} style={{ background: "#059669", color: "#fff", border: "none", borderRadius: "7px", padding: "8px 18px", fontSize: "13px", fontWeight: "700", cursor: "pointer", opacity: bSaving ? 0.6 : 1 }}>
                  {bSaving ? "Saving…" : editBeneficiary ? "Update" : "Add Beneficiary"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* ── Delete Beneficiary Confirmation ── */}
      {canDeleteBeneficiary && deleteBeneficiaryId && (
        <div style={{ position: "fixed", inset: 0, background: "rgba(0,0,0,0.5)", zIndex: 1300, display: "flex", alignItems: "center", justifyContent: "center", padding: "20px" }} onClick={() => setDeleteBeneficiaryId(null)}>
          <div style={{ background: "#fff", borderRadius: "12px", padding: "24px", maxWidth: "400px", width: "100%", boxShadow: "0 10px 25px rgba(0,0,0,0.2)" }} onClick={(e) => e.stopPropagation()}>
            <div style={{ display: "flex", alignItems: "center", gap: "10px", color: "#DC2626", marginBottom: "12px" }}>
              <AlertCircle style={{ width: "22px", height: "22px" }} />
              <h3 style={{ fontSize: "15px", fontWeight: "700", margin: 0 }}>Delete Beneficiary?</h3>
            </div>
            <p style={{ fontSize: "13px", color: "#475569", margin: "0 0 20px" }}>This will permanently remove this beneficiary.</p>
            <div style={{ display: "flex", justifyContent: "flex-end", gap: "8px" }}>
              <button onClick={() => setDeleteBeneficiaryId(null)} style={{ padding: "7px 14px", borderRadius: "6px", border: "1px solid #D0D5DD", background: "#fff", cursor: "pointer", fontSize: "13px" }}>Cancel</button>
              <button onClick={handleConfirmDeleteBeneficiary} style={{ padding: "7px 16px", borderRadius: "6px", border: "none", background: "#DC2626", color: "#fff", fontWeight: "700", cursor: "pointer", fontSize: "13px" }}>Delete</button>
            </div>
          </div>
        </div>
      )}

      {/* ── Bulk Beneficiary Upload Modal ── */}
      {canBulkUploadBeneficiaries && showBulkBModal && (
        <div style={{ position: "fixed", inset: 0, background: "rgba(0,0,0,0.55)", zIndex: 1200, display: "flex", alignItems: "center", justifyContent: "center", padding: "16px" }} onClick={() => setShowBulkBModal(false)}>
          <div style={{ background: "#fff", borderRadius: "14px", width: "100%", maxWidth: "580px", maxHeight: "90vh", overflowY: "auto", boxShadow: "0 20px 60px rgba(0,0,0,0.2)" }} onClick={(e) => e.stopPropagation()}>
            <div style={{ padding: "16px 20px", borderBottom: "1px solid #F1F5F9", display: "flex", justifyContent: "space-between", alignItems: "center" }}>
              <div>
                <h3 style={{ margin: 0, fontSize: "16px", fontWeight: "800", color: "#0F172A" }}>Bulk Upload Beneficiaries</h3>
                <div style={{ fontSize: "12px", color: "#64748B" }}>For: {editItem?.sakhiName || detailItem?.sakhiName}</div>
              </div>
              <button onClick={() => setShowBulkBModal(false)} style={{ background: "none", border: "none", cursor: "pointer", color: "#94A3B8" }}><X style={{ width: "18px", height: "18px" }} /></button>
            </div>
            <div style={{ padding: "16px 20px", display: "flex", flexDirection: "column", gap: "14px" }}>
              <div style={{ background: "#F8FAFC", border: "1px dashed #CBD5E1", borderRadius: "10px", padding: "16px", textAlign: "center" }}>
                <Upload style={{ width: "24px", height: "24px", color: "#94A3B8", margin: "0 auto 8px" }} />
                <div style={{ fontSize: "13px", color: "#64748B", marginBottom: "8px" }}>Upload Excel file with beneficiary data</div>
                <input ref={bulkBFileRef} type="file" accept=".xlsx,.xls,.csv" style={{ display: "none" }} onChange={(e) => { const f = e.target.files?.[0]; if (!f) return; if (!f.name.match(/\.(xlsx|xls|csv)$/i)) { toast.error("Please select a valid Excel file"); return; } setBulkBFile(f); setBulkBPreview(null); }} />
                <button type="button" onClick={() => bulkBFileRef.current?.click()} style={{ background: "#2563EB", color: "#fff", border: "none", borderRadius: "7px", padding: "7px 16px", fontSize: "13px", fontWeight: "700", cursor: "pointer" }}>
                  {bulkBFile ? bulkBFile.name : "Choose File"}
                </button>
              </div>
              {bulkBFile && !bulkBPreview && (
                <button type="button" onClick={handleBulkBValidate} disabled={bulkBParsing} style={{ background: "#F59E0B", color: "#fff", border: "none", borderRadius: "7px", padding: "9px 18px", fontSize: "13px", fontWeight: "700", cursor: "pointer", opacity: bulkBParsing ? 0.6 : 1 }}>
                  {bulkBParsing ? "Parsing…" : "Validate File"}
                </button>
              )}
              {bulkBPreview && (
                <div>
                  <div style={{ display: "flex", gap: "10px", marginBottom: "10px" }}>
                    <span style={{ background: "#DCFCE7", color: "#15803D", fontWeight: "700", fontSize: "12px", padding: "3px 10px", borderRadius: "6px" }}>{bulkBPreview.valid} valid</span>
                    {bulkBPreview.invalid > 0 && <span style={{ background: "#FEE2E2", color: "#DC2626", fontWeight: "700", fontSize: "12px", padding: "3px 10px", borderRadius: "6px" }}>{bulkBPreview.invalid} invalid</span>}
                  </div>
                  {bulkBPreview.errors?.length > 0 && (
                    <div style={{ background: "#FEF2F2", border: "1px solid #FECACA", borderRadius: "8px", padding: "10px", marginBottom: "10px", maxHeight: "120px", overflowY: "auto" }}>
                      {bulkBPreview.errors.map((err, i) => <div key={i} style={{ fontSize: "11px", color: "#DC2626" }}>Row {err.row}: {err.error}</div>)}
                    </div>
                  )}
                  {bulkBPreview.valid > 0 && (
                    <button type="button" onClick={handleBulkBConfirm} disabled={bulkBUploading} style={{ background: "#059669", color: "#fff", border: "none", borderRadius: "7px", padding: "9px 18px", fontSize: "13px", fontWeight: "700", cursor: "pointer", width: "100%", opacity: bulkBUploading ? 0.6 : 1 }}>
                      {bulkBUploading ? "Uploading…" : `Confirm Upload (${bulkBPreview.valid} beneficiaries)`}
                    </button>
                  )}
                </div>
              )}
            </div>
          </div>
        </div>
      )}
        </>
      )}
    </div>
  );
}
