"use client";

import React, { useState, useEffect, useCallback, useRef } from "react";
import { useLanguage } from "@/context/LanguageContext";
import { specialNotificationsApi, usersApi, boothsApi } from "@/lib/api";
import SearchableSelect from "@/components/ui/SearchableSelect";
import { toast } from "react-toastify";
import {
  BellPlus, Bell, Send, Users, User, MapPin, Building2,
  Search, RefreshCw, ChevronLeft, ChevronRight, X, Check,
  Radio, Megaphone, Info, CheckCircle2, AlertCircle, Eye,
} from "lucide-react";

const TARGET_TYPES = [
  { value: "all_managers",   labelKey: "formTarget_all_managers",   icon: Users,     color: "#1D4ED8", bg: "#EFF6FF" },
  { value: "all_volunteers", labelKey: "formTarget_all_volunteers", icon: Users,     color: "#16A34A", bg: "#F0FDF4" },
  { value: "all_users",      labelKey: "formTarget_all_users",      icon: Radio,     color: "#7C3AED", bg: "#F5F3FF" },
  { value: "individual",     labelKey: "formTarget_individual",     icon: User,      color: "#C2410C", bg: "#FFF7ED" },
  { value: "by_locality",    labelKey: "formTarget_by_locality",    icon: Building2, color: "#059669", bg: "#ECFDF5" },
  { value: "by_booth",       labelKey: "formTarget_by_booth",       icon: MapPin,    color: "#B45309", bg: "#FEF3C7" },
];

function formatDate(dateStr) {
  if (!dateStr) return "—";
  const d = new Date(dateStr);
  return d.toLocaleDateString("en-IN", {
    day: "2-digit",
    month: "short",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  });
}

export default function SpecialNotificationsPage() {
  const { t } = useLanguage();

  const tr = useCallback((key, vars) => {
    let val = t(`specialNotifications.${key}`);
    if (!val || val === `specialNotifications.${key}`) {
      val = key;
    }
    if (vars && typeof val === "string") {
      Object.entries(vars).forEach(([k, v]) => {
        val = val.replace(`{${k}}`, v);
      });
    }
    return val;
  }, [t]);

  // List state
  const [notifications, setNotifications] = useState([]);
  const [total, setTotal] = useState(0);
  const [loading, setLoading] = useState(true);
  const [page, setPage] = useState(1);
  const [filterType, setFilterType] = useState("");
  const [search, setSearch] = useState("");
  const [searchInput, setSearchInput] = useState("");
  const limit = 15;

  // Modals state
  const [showSendModal, setShowSendModal] = useState(false);
  const [selectedNotif, setSelectedNotif] = useState(null);
  const [sending, setSending] = useState(false);

  // Send form state
  const [form, setForm] = useState({
    title: "",
    body: "",
    targetType: "all_managers",
    targetUserIds: [],
    targetLocalityId: "",
    targetBoothId: "",
  });
  const [errors, setErrors] = useState({});

  // Reference data for selections
  const [users, setUsers] = useState([]);
  const [localities, setLocalities] = useState([]);
  const [booths, setBooths] = useState([]);

  const searchTimer = useRef(null);

  // Fetch sent special notifications
  const fetchNotifications = useCallback(async () => {
    setLoading(true);
    try {
      const res = await specialNotificationsApi.list({
        page,
        limit,
        ...(filterType ? { targetType: filterType } : {}),
        ...(search ? { search } : {}),
      });
      if (res?.success) {
        setNotifications(res.data.specialNotifications || []);
        setTotal(res.data.total || 0);
      }
    } catch (err) {
      toast.error(tr("errorMsg"));
    } finally {
      setLoading(false);
    }
  }, [page, limit, filterType, search, tr]);

  useEffect(() => {
    fetchNotifications();
  }, [fetchNotifications]);

  // Load reference datasets
  useEffect(() => {
    Promise.all([
      usersApi.list({ limit: 500 }),
      boothsApi.listLocalities(),
      boothsApi.list({ limit: 500 }),
    ]).then(([uRes, lRes, bRes]) => {
      if (uRes?.success) {
        const uList = uRes.data?.users || (Array.isArray(uRes.data) ? uRes.data : []);
        setUsers(uList.filter(u => u.role === "manager" || u.role === "volunteer"));
      }
      if (lRes?.success) {
        const lList = lRes.data?.localities || (Array.isArray(lRes.data) ? lRes.data : []);
        setLocalities(lList);
      }
      if (bRes?.success) {
        const bList = bRes.data?.booths || (Array.isArray(bRes.data) ? bRes.data : []);
        setBooths(bList);
      }
    }).catch(() => {});
  }, []);

  const handleSearchChange = (val) => {
    setSearchInput(val);
    clearTimeout(searchTimer.current);
    searchTimer.current = setTimeout(() => {
      setSearch(val);
      setPage(1);
    }, 350);
  };

  const validate = () => {
    const e = {};
    if (!form.title.trim()) {
      e.title = tr("formTitleRequired");
    }
    if (!form.body.trim()) {
      e.body = tr("formBodyRequired");
    }
    if (!form.targetType) {
      e.targetType = tr("formTargetRequired");
    }
    if (form.targetType === "individual" && form.targetUserIds.length === 0) {
      e.targetUserIds = tr("formUserRequired");
    }
    if (form.targetType === "by_locality" && !form.targetLocalityId) {
      e.targetLocalityId = tr("formLocalityRequired");
    }
    if (form.targetType === "by_booth" && !form.targetBoothId) {
      e.targetBoothId = tr("formBoothRequired");
    }
    setErrors(e);
    return Object.keys(e).length === 0;
  };

  const handleSend = async () => {
    if (!validate()) return;
    setSending(true);
    try {
      const payload = {
        title: form.title.trim(),
        body: form.body.trim(),
        targetType: form.targetType,
        ...(form.targetType === "individual" ? { targetUserIds: form.targetUserIds } : {}),
        ...(form.targetType === "by_locality" ? { targetLocalityId: form.targetLocalityId } : {}),
        ...(form.targetType === "by_booth" ? { targetBoothId: form.targetBoothId } : {}),
      };

      const res = await specialNotificationsApi.send(payload);
      if (res?.success) {
        toast.success(tr("successMsg", { count: res.data?.recipientCount ?? 0 }));
        setShowSendModal(false);
        setForm({
          title: "",
          body: "",
          targetType: "all_managers",
          targetUserIds: [],
          targetLocalityId: "",
          targetBoothId: "",
        });
        setErrors({});
        setPage(1);
        fetchNotifications();
      } else {
        toast.error(res?.message || tr("errorMsg"));
      }
    } catch (err) {
      toast.error(err?.message || tr("errorMsg"));
    } finally {
      setSending(false);
    }
  };

  const userOptions = users.map(u => ({
    value: u.id,
    label: `${u.firstName || ""} ${u.lastName || ""} (${u.role === "manager" ? "Manager" : "Volunteer"}) ${u.userCode ? `· ${u.userCode}` : ""}`.trim(),
  }));

  const localityOptions = localities.map(l => ({
    value: l.id,
    label: l.name,
  }));

  const boothOptions = booths.map(b => ({
    value: b.id,
    label: `Booth #${b.boothNumber} - ${b.name}`,
  }));

  const filterOptions = [
    { value: "", label: tr("filterAll") },
    { value: "all_managers", label: tr("filterAllManagers") },
    { value: "all_volunteers", label: tr("filterAllVolunteers") },
    { value: "all_users", label: tr("filterAllUsers") },
    { value: "individual", label: tr("filterIndividual") },
    { value: "by_locality", label: tr("filterByLocality") },
    { value: "by_booth", label: tr("filterByBooth") },
  ];

  const totalPages = Math.ceil(total / limit) || 1;

  const targetConfig = (type) => {
    return TARGET_TYPES.find(t => t.value === type) || {
      labelKey: `target_${type}`,
      color: "#475467",
      bg: "#F2F4F7",
      icon: Bell,
    };
  };

  // Quick stats
  const managerAlertsCount = notifications.filter(n => n.targetType === "all_managers").length;
  const volunteerAlertsCount = notifications.filter(n => n.targetType === "all_volunteers").length;
  const totalRecipients = notifications.reduce((acc, curr) => acc + (curr.recipientCount || 0), 0);

  return (
    <div style={{ padding: "28px 32px", maxWidth: 1320, margin: "0 auto" }}>
      {/* ── Breadcrumb & Top Header ── */}
      <div style={{ display: "flex", alignItems: "flex-start", justifyContent: "space-between", marginBottom: 24, flexWrap: "wrap", gap: 16 }}>
        <div>
          <div style={{ display: "flex", alignItems: "center", gap: 8, fontSize: "12px", color: "#667085", marginBottom: 6 }}>
            <span>{t("nav.administration") || "Administration"}</span>
            <span>/</span>
            <span style={{ color: "#021A32", fontWeight: 600 }}>{tr("breadcrumb")}</span>
          </div>
          <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
            <div style={{ width: 36, height: 36, borderRadius: 10, background: "#021A32", display: "flex", alignItems: "center", justifyContent: "center", color: "#fff" }}>
              <Megaphone style={{ width: 18, height: 18 }} />
            </div>
            <div>
              <h1 style={{ fontSize: 22, fontWeight: 800, color: "#101828", margin: 0 }}>
                {tr("title")}
              </h1>
              <p style={{ fontSize: 13, color: "#667085", margin: "2px 0 0" }}>
                {tr("subtitle")}
              </p>
            </div>
          </div>
        </div>

        <button
          onClick={() => {
            setForm({
              title: "",
              body: "",
              targetType: "all_managers",
              targetUserIds: [],
              targetLocalityId: "",
              targetBoothId: "",
            });
            setErrors({});
            setShowSendModal(true);
          }}
          style={{
            display: "flex",
            alignItems: "center",
            gap: 8,
            backgroundColor: "#021A32",
            color: "#FFFFFF",
            border: "none",
            borderRadius: 9,
            padding: "10px 18px",
            fontSize: "13px",
            fontWeight: 700,
            cursor: "pointer",
            boxShadow: "0 2px 8px rgba(2, 26, 50, 0.18)",
            transition: "all 0.15s ease",
          }}
          onMouseEnter={e => { e.currentTarget.style.backgroundColor = "#0D2540"; }}
          onMouseLeave={e => { e.currentTarget.style.backgroundColor = "#021A32"; }}
        >
          <BellPlus style={{ width: 16, height: 16 }} />
          <span>{tr("sendNew")}</span>
        </button>
      </div>

      {/* ── Metric Stat Cards ── */}
      <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(220px, 1fr))", gap: 14, marginBottom: 24 }}>
        <div style={{ background: "#FFFFFF", border: "1px solid #EAECF0", borderRadius: 12, padding: "16px 20px" }}>
          <div style={{ fontSize: 12, color: "#667085", fontWeight: 600, marginBottom: 6 }}>
            {tr("stats.totalSent")}
          </div>
          <div style={{ fontSize: 24, fontWeight: 800, color: "#101828" }}>
            {total}
          </div>
        </div>
        <div style={{ background: "#FFFFFF", border: "1px solid #EAECF0", borderRadius: 12, padding: "16px 20px" }}>
          <div style={{ fontSize: 12, color: "#667085", fontWeight: 600, marginBottom: 6 }}>
            {tr("stats.totalRecipients")}
          </div>
          <div style={{ fontSize: 24, fontWeight: 800, color: "#16A34A" }}>
            {totalRecipients}
          </div>
        </div>
        <div style={{ background: "#FFFFFF", border: "1px solid #EAECF0", borderRadius: 12, padding: "16px 20px" }}>
          <div style={{ fontSize: 12, color: "#667085", fontWeight: 600, marginBottom: 6 }}>
            {tr("stats.managerAlerts")}
          </div>
          <div style={{ fontSize: 24, fontWeight: 800, color: "#1D4ED8" }}>
            {managerAlertsCount}
          </div>
        </div>
        <div style={{ background: "#FFFFFF", border: "1px solid #EAECF0", borderRadius: 12, padding: "16px 20px" }}>
          <div style={{ fontSize: 12, color: "#667085", fontWeight: 600, marginBottom: 6 }}>
            {tr("stats.volunteerAlerts")}
          </div>
          <div style={{ fontSize: 24, fontWeight: 800, color: "#7C3AED" }}>
            {volunteerAlertsCount}
          </div>
        </div>
      </div>

      {/* ── Search & Filter Bar with Searchable Dropdown ── */}
      <div style={{ background: "#FFFFFF", border: "1px solid #EAECF0", borderRadius: 12, padding: "14px 18px", marginBottom: 20, display: "flex", alignItems: "center", gap: 12, flexWrap: "wrap" }}>
        {/* Search Input */}
        <div style={{ flex: 1, minWidth: 240, display: "flex", alignItems: "center", gap: 10, background: "#F8FAFC", border: "1px solid #E4E7EC", borderRadius: 8, padding: "0 12px", height: 38 }}>
          <Search style={{ width: 15, height: 15, color: "#98A2B3", flexShrink: 0 }} />
          <input
            value={searchInput}
            onChange={e => handleSearchChange(e.target.value)}
            placeholder={tr("searchPlaceholder")}
            style={{ flex: 1, border: "none", outline: "none", fontSize: 13, background: "transparent", color: "#101828" }}
          />
          {searchInput && (
            <button
              onClick={() => handleSearchChange("")}
              style={{ background: "none", border: "none", cursor: "pointer", color: "#98A2B3", padding: 0 }}
            >
              <X style={{ width: 14, height: 14 }} />
            </button>
          )}
        </div>

        {/* Searchable Target Type Dropdown */}
        <div style={{ display: "flex", alignItems: "center", gap: 6 }}>
          <span style={{ fontSize: 12, color: "#667085", fontWeight: 600 }}>{tr("colTarget")}:</span>
          <SearchableSelect
            options={filterOptions}
            value={filterType}
            onChange={val => {
              setFilterType(val);
              setPage(1);
            }}
            placeholder={tr("filterAll")}
            searchPlaceholder="Search audience…"
            minWidth={200}
            height={38}
          />
        </div>

        {/* Clear Filters */}
        {(filterType || search) && (
          <button
            onClick={() => {
              setFilterType("");
              setSearch("");
              setSearchInput("");
              setPage(1);
            }}
            style={{
              display: "flex",
              alignItems: "center",
              gap: 6,
              background: "#F8FAFC",
              border: "1px solid #EAECF0",
              borderRadius: 8,
              padding: "0 12px",
              height: 38,
              fontSize: 12,
              fontWeight: 600,
              cursor: "pointer",
              color: "#475467",
            }}
          >
            <RefreshCw style={{ width: 13, height: 13 }} />
            {t("common.cancel") || "Clear"}
          </button>
        )}
      </div>

      {/* ── Table of Sent Special Notifications ── */}
      <div style={{ background: "#FFFFFF", border: "1px solid #EAECF0", borderRadius: 12, overflow: "hidden", boxShadow: "0 1px 3px rgba(16, 24, 40, 0.05)" }}>
        {loading ? (
          <div style={{ padding: "64px 20px", textAlign: "center", color: "#98A2B3", fontSize: 13 }}>
            <div style={{ display: "inline-block", width: 24, height: 24, border: "2px solid #E4E7EC", borderTopColor: "#021A32", borderRadius: "50%", animation: "spin 0.8s linear infinite", marginBottom: 12 }} />
            <div>{tr("loading")}</div>
            <style>{`@keyframes spin { 0% { transform: rotate(0deg); } 100% { transform: rotate(360deg); } }`}</style>
          </div>
        ) : notifications.length === 0 ? (
          <div style={{ padding: "72px 20px", textAlign: "center" }}>
            <div style={{ width: 52, height: 52, borderRadius: "50%", background: "#F2F4F7", display: "flex", alignItems: "center", justifyContent: "center", margin: "0 auto 16px", color: "#98A2B3" }}>
              <Bell style={{ width: 24, height: 24 }} />
            </div>
            <p style={{ fontSize: 16, fontWeight: 700, color: "#101828", margin: "0 0 6px" }}>
              {tr("noNotifications")}
            </p>
            <p style={{ fontSize: 13, color: "#667085", margin: "0 auto 20px", maxWidth: 380 }}>
              {tr("noNotificationsSub")}
            </p>
            <button
              onClick={() => setShowSendModal(true)}
              style={{
                display: "inline-flex",
                alignItems: "center",
                gap: 7,
                background: "#021A32",
                color: "#FFFFFF",
                border: "none",
                borderRadius: 8,
                padding: "8px 16px",
                fontSize: 13,
                fontWeight: 600,
                cursor: "pointer",
              }}
            >
              <BellPlus style={{ width: 14, height: 14 }} />
              {tr("sendNew")}
            </button>
          </div>
        ) : (
          <div style={{ overflowX: "auto" }}>
            <table style={{ width: "100%", borderCollapse: "collapse", textAlign: "left" }}>
              <thead>
                <tr style={{ background: "#F8FAFC", borderBottom: "1px solid #EAECF0" }}>
                  <th style={{ padding: "12px 18px", fontSize: 11, fontWeight: 700, color: "#475467", textTransform: "uppercase", letterSpacing: "0.04em", whiteSpace: "nowrap" }}>
                    {tr("colTitle")}
                  </th>
                  <th style={{ padding: "12px 18px", fontSize: 11, fontWeight: 700, color: "#475467", textTransform: "uppercase", letterSpacing: "0.04em" }}>
                    {tr("colMessage")}
                  </th>
                  <th style={{ padding: "12px 18px", fontSize: 11, fontWeight: 700, color: "#475467", textTransform: "uppercase", letterSpacing: "0.04em", whiteSpace: "nowrap" }}>
                    {tr("colTarget")}
                  </th>
                  <th style={{ padding: "12px 18px", fontSize: 11, fontWeight: 700, color: "#475467", textTransform: "uppercase", letterSpacing: "0.04em", textAlign: "center", whiteSpace: "nowrap" }}>
                    {tr("colRecipients")}
                  </th>
                  <th style={{ padding: "12px 18px", fontSize: 11, fontWeight: 700, color: "#475467", textTransform: "uppercase", letterSpacing: "0.04em", whiteSpace: "nowrap" }}>
                    {tr("colSentBy")}
                  </th>
                  <th style={{ padding: "12px 18px", fontSize: 11, fontWeight: 700, color: "#475467", textTransform: "uppercase", letterSpacing: "0.04em", whiteSpace: "nowrap" }}>
                    {tr("colDate")}
                  </th>
                  <th style={{ padding: "12px 18px", width: 44 }}></th>
                </tr>
              </thead>
              <tbody>
                {notifications.map((notif, idx) => {
                  const cfg = targetConfig(notif.targetType);
                  const Icon = cfg.icon;
                  const isLast = idx === notifications.length - 1;

                  return (
                    <tr
                      key={notif.id}
                      style={{
                        borderBottom: isLast ? "none" : "1px solid #F2F4F7",
                        transition: "background-color 0.15s",
                      }}
                      onMouseEnter={e => { e.currentTarget.style.backgroundColor = "#F9FAFB"; }}
                      onMouseLeave={e => { e.currentTarget.style.backgroundColor = "transparent"; }}
                    >
                      {/* Title */}
                      <td style={{ padding: "14px 18px", fontSize: 13, fontWeight: 700, color: "#101828", maxWidth: 220 }}>
                        <div style={{ overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>
                          {notif.title}
                        </div>
                      </td>

                      {/* Message preview */}
                      <td style={{ padding: "14px 18px", fontSize: 13, color: "#475467", maxWidth: 320 }}>
                        <div style={{ overflow: "hidden", textOverflow: "ellipsis", display: "-webkit-box", WebkitLineClamp: 2, WebkitBoxOrient: "vertical", lineHeight: 1.4 }}>
                          {notif.body}
                        </div>
                      </td>

                      {/* Target Audience Badge */}
                      <td style={{ padding: "14px 18px", whiteSpace: "nowrap" }}>
                        <div style={{ display: "inline-flex", alignItems: "center", gap: 6, background: cfg.bg, color: cfg.color, borderRadius: 6, padding: "4px 10px", fontSize: 12, fontWeight: 700 }}>
                          <Icon style={{ width: 13, height: 13 }} />
                          <span>{tr(cfg.labelKey)}</span>
                        </div>
                        {notif.targetLocality && (
                          <div style={{ fontSize: 11, color: "#667085", marginTop: 4, display: "flex", alignItems: "center", gap: 3 }}>
                            <Building2 style={{ width: 11, height: 11 }} />
                            <span>{notif.targetLocality.name}</span>
                          </div>
                        )}
                        {notif.targetBooth && (
                          <div style={{ fontSize: 11, color: "#667085", marginTop: 4, display: "flex", alignItems: "center", gap: 3 }}>
                            <MapPin style={{ width: 11, height: 11 }} />
                            <span>#{notif.targetBooth.boothNumber} {notif.targetBooth.name}</span>
                          </div>
                        )}
                      </td>

                      {/* Recipient Count */}
                      <td style={{ padding: "14px 18px", textAlign: "center" }}>
                        <span style={{ display: "inline-block", background: "#F2F4F7", color: "#101828", borderRadius: 12, padding: "3px 10px", fontSize: 12, fontWeight: 700 }}>
                          {notif.recipientCount || 0}
                        </span>
                      </td>

                      {/* Sender */}
                      <td style={{ padding: "14px 18px", fontSize: 12, color: "#475467", whiteSpace: "nowrap" }}>
                        {notif.sender ? (
                          <div>
                            <div style={{ fontWeight: 600, color: "#101828" }}>
                              {notif.sender.firstName} {notif.sender.lastName}
                            </div>
                            <div style={{ fontSize: 11, color: "#98A2B3" }}>
                              {notif.sender.role}
                            </div>
                          </div>
                        ) : "—"}
                      </td>

                      {/* Date */}
                      <td style={{ padding: "14px 18px", fontSize: 12, color: "#667085", whiteSpace: "nowrap" }}>
                        {formatDate(notif.createdAt)}
                      </td>

                      {/* Action */}
                      <td style={{ padding: "14px 18px", textAlign: "right" }}>
                        <button
                          onClick={() => setSelectedNotif(notif)}
                          title="View Details"
                          style={{
                            background: "none",
                            border: "1px solid #EAECF0",
                            borderRadius: 6,
                            padding: "5px 8px",
                            cursor: "pointer",
                            color: "#475467",
                            display: "inline-flex",
                            alignItems: "center",
                          }}
                        >
                          <Eye style={{ width: 14, height: 14 }} />
                        </button>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}

        {/* ── Pagination ── */}
        {total > 0 && (
          <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", padding: "14px 18px", borderTop: "1px solid #EAECF0", background: "#FAFAFA", flexWrap: "wrap", gap: 10 }}>
            <span style={{ fontSize: 12, color: "#667085" }}>
              {tr("showingResults", {
                from: Math.min((page - 1) * limit + 1, total),
                to: Math.min(page * limit, total),
                total,
              })}
            </span>
            <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
              <button
                onClick={() => setPage(p => Math.max(1, p - 1))}
                disabled={page === 1}
                style={{
                  display: "flex",
                  alignItems: "center",
                  gap: 4,
                  background: "#FFFFFF",
                  border: "1px solid #D0D5DD",
                  borderRadius: 6,
                  padding: "6px 12px",
                  fontSize: 12,
                  fontWeight: 600,
                  color: page === 1 ? "#D0D5DD" : "#344054",
                  cursor: page === 1 ? "not-allowed" : "pointer",
                }}
              >
                <ChevronLeft style={{ width: 14, height: 14 }} />
                <span>Prev</span>
              </button>
              <span style={{ fontSize: 12, color: "#344054", fontWeight: 700, padding: "0 6px" }}>
                {page} / {totalPages}
              </span>
              <button
                onClick={() => setPage(p => Math.min(totalPages, p + 1))}
                disabled={page === totalPages}
                style={{
                  display: "flex",
                  alignItems: "center",
                  gap: 4,
                  background: "#FFFFFF",
                  border: "1px solid #D0D5DD",
                  borderRadius: 6,
                  padding: "6px 12px",
                  fontSize: 12,
                  fontWeight: 600,
                  color: page === totalPages ? "#D0D5DD" : "#344054",
                  cursor: page === totalPages ? "not-allowed" : "pointer",
                }}
              >
                <span>Next</span>
                <ChevronRight style={{ width: 14, height: 14 }} />
              </button>
            </div>
          </div>
        )}
      </div>

      {/* ── Modal: Send New Special Notification ── */}
      {showSendModal && (
        <div style={{ position: "fixed", inset: 0, backgroundColor: "rgba(0,0,0,0.5)", zIndex: 9999, display: "flex", alignItems: "center", justifyContent: "center", padding: 16 }}>
          <div style={{ backgroundColor: "#FFFFFF", borderRadius: 16, width: "100%", maxWidth: 620, maxHeight: "92vh", overflowY: "auto", boxShadow: "0 20px 60px rgba(0,0,0,0.25)", position: "relative" }}>
            {/* Header */}
            <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", padding: "20px 24px", borderBottom: "1px solid #EAECF0" }}>
              <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
                <div style={{ width: 34, height: 34, borderRadius: 8, background: "#EFF6FF", color: "#1D4ED8", display: "flex", alignItems: "center", justifyContent: "center" }}>
                  <Send style={{ width: 16, height: 16 }} />
                </div>
                <div>
                  <h3 style={{ fontSize: 16, fontWeight: 800, color: "#101828", margin: 0 }}>
                    {tr("formTitle")}
                  </h3>
                  <p style={{ fontSize: 12, color: "#667085", margin: "2px 0 0" }}>
                    {tr("formSubtitle")}
                  </p>
                </div>
              </div>
              <button
                onClick={() => { setShowSendModal(false); setErrors({}); }}
                style={{ background: "none", border: "none", cursor: "pointer", color: "#98A2B3", padding: 4 }}
              >
                <X style={{ width: 18, height: 18 }} />
              </button>
            </div>

            {/* Form Content */}
            <div style={{ padding: "24px", display: "flex", flexDirection: "column", gap: 18 }}>
              {/* Title Field */}
              <div>
                <label style={{ display: "block", fontSize: 13, fontWeight: 600, color: "#344054", marginBottom: 6 }}>
                  {tr("formTitleLabel")} <span style={{ color: "#D92D20" }}>*</span>
                </label>
                <input
                  value={form.title}
                  onChange={e => {
                    setForm(f => ({ ...f, title: e.target.value }));
                    setErrors(er => ({ ...er, title: "" }));
                  }}
                  placeholder={tr("formTitlePlaceholder")}
                  style={{
                    width: "100%",
                    height: 40,
                    border: `1px solid ${errors.title ? "#FDA29B" : "#D0D5DD"}`,
                    borderRadius: 8,
                    padding: "0 12px",
                    fontSize: 13,
                    outline: "none",
                    boxSizing: "border-box",
                    color: "#101828",
                  }}
                />
                {errors.title && (
                  <p style={{ fontSize: 11, color: "#D92D20", margin: "4px 0 0" }}>{errors.title}</p>
                )}
              </div>

              {/* Message Body Field */}
              <div>
                <label style={{ display: "block", fontSize: 13, fontWeight: 600, color: "#344054", marginBottom: 6 }}>
                  {tr("formBodyLabel")} <span style={{ color: "#D92D20" }}>*</span>
                </label>
                <textarea
                  value={form.body}
                  onChange={e => {
                    setForm(f => ({ ...f, body: e.target.value }));
                    setErrors(er => ({ ...er, body: "" }));
                  }}
                  placeholder={tr("formBodyPlaceholder")}
                  rows={4}
                  style={{
                    width: "100%",
                    border: `1px solid ${errors.body ? "#FDA29B" : "#D0D5DD"}`,
                    borderRadius: 8,
                    padding: "10px 12px",
                    fontSize: 13,
                    outline: "none",
                    boxSizing: "border-box",
                    resize: "vertical",
                    color: "#101828",
                    fontFamily: "inherit",
                    lineHeight: 1.5,
                  }}
                />
                {errors.body && (
                  <p style={{ fontSize: 11, color: "#D92D20", margin: "4px 0 0" }}>{errors.body}</p>
                )}
              </div>

              {/* Target Audience Selector */}
              <div>
                <label style={{ display: "block", fontSize: 13, fontWeight: 600, color: "#344054", marginBottom: 8 }}>
                  {tr("formTargetLabel")} <span style={{ color: "#D92D20" }}>*</span>
                </label>
                <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(180px, 1fr))", gap: 8 }}>
                  {TARGET_TYPES.map(tt => {
                    const isSelected = form.targetType === tt.value;
                    const Icon = tt.icon;

                    return (
                      <div
                        key={tt.value}
                        onClick={() => {
                          setForm(f => ({
                            ...f,
                            targetType: tt.value,
                            targetUserIds: [],
                            targetLocalityId: "",
                            targetBoothId: "",
                          }));
                          setErrors(er => ({
                            ...er,
                            targetType: "",
                            targetUserIds: "",
                            targetLocalityId: "",
                            targetBoothId: "",
                          }));
                        }}
                        style={{
                          display: "flex",
                          alignItems: "center",
                          gap: 9,
                          border: `1.5px solid ${isSelected ? tt.color : "#EAECF0"}`,
                          borderRadius: 9,
                          padding: "10px 12px",
                          background: isSelected ? tt.bg : "#FFFFFF",
                          cursor: "pointer",
                          transition: "all 0.15s",
                        }}
                      >
                        <div style={{ width: 22, height: 22, borderRadius: 6, background: isSelected ? tt.color : "#F2F4F7", display: "flex", alignItems: "center", justifyContent: "center", color: isSelected ? "#FFFFFF" : "#667085", flexShrink: 0 }}>
                          {isSelected ? <Check style={{ width: 12, height: 12 }} /> : <Icon style={{ width: 12, height: 12 }} />}
                        </div>
                        <span style={{ fontSize: 12, fontWeight: isSelected ? 700 : 500, color: isSelected ? tt.color : "#344054" }}>
                          {tr(tt.labelKey)}
                        </span>
                      </div>
                    );
                  })}
                </div>
                {errors.targetType && (
                  <p style={{ fontSize: 11, color: "#D92D20", margin: "4px 0 0" }}>{errors.targetType}</p>
                )}
              </div>

              {/* Conditional Target: Individual Users Selection */}
              {form.targetType === "individual" && (
                <div style={{ background: "#F8FAFC", border: "1px solid #EAECF0", borderRadius: 10, padding: 14 }}>
                  <label style={{ display: "block", fontSize: 12, fontWeight: 700, color: "#344054", marginBottom: 6 }}>
                    {tr("formSelectUsers")} <span style={{ color: "#D92D20" }}>*</span>
                  </label>
                  <SearchableSelect
                    options={userOptions}
                    value=""
                    onChange={userId => {
                      if (!userId) return;
                      setForm(f => {
                        const cur = f.targetUserIds;
                        return {
                          ...f,
                          targetUserIds: cur.includes(userId) ? cur : [...cur, userId],
                        };
                      });
                      setErrors(er => ({ ...er, targetUserIds: "" }));
                    }}
                    placeholder={tr("formSelectUsers")}
                    searchPlaceholder={tr("formSearchUsers")}
                    style={{ width: "100%" }}
                  />

                  {/* Selected User Chips */}
                  {form.targetUserIds.length > 0 && (
                    <div style={{ display: "flex", flexWrap: "wrap", gap: 6, marginTop: 10 }}>
                      {form.targetUserIds.map(uid => {
                        const u = users.find(x => x.id === uid);
                        return u ? (
                          <span
                            key={uid}
                            style={{
                              display: "inline-flex",
                              alignItems: "center",
                              gap: 6,
                              background: "#EFF6FF",
                              color: "#1D4ED8",
                              borderRadius: 6,
                              padding: "4px 8px",
                              fontSize: 12,
                              fontWeight: 600,
                            }}
                          >
                            <span>{u.firstName} {u.lastName} ({u.role})</span>
                            <button
                              onClick={() => setForm(f => ({ ...f, targetUserIds: f.targetUserIds.filter(id => id !== uid) }))}
                              style={{ background: "none", border: "none", cursor: "pointer", color: "#60A5FA", padding: 0, lineHeight: 1 }}
                            >
                              <X style={{ width: 12, height: 12 }} />
                            </button>
                          </span>
                        ) : null;
                      })}
                    </div>
                  )}
                  {errors.targetUserIds && (
                    <p style={{ fontSize: 11, color: "#D92D20", margin: "6px 0 0" }}>{errors.targetUserIds}</p>
                  )}
                </div>
              )}

              {/* Conditional Target: Locality Selector */}
              {form.targetType === "by_locality" && (
                <div style={{ background: "#F8FAFC", border: "1px solid #EAECF0", borderRadius: 10, padding: 14 }}>
                  <label style={{ display: "block", fontSize: 12, fontWeight: 700, color: "#344054", marginBottom: 6 }}>
                    {tr("formSelectLocality")} <span style={{ color: "#D92D20" }}>*</span>
                  </label>
                  <SearchableSelect
                    options={localityOptions}
                    value={form.targetLocalityId}
                    onChange={val => {
                      setForm(f => ({ ...f, targetLocalityId: val }));
                      setErrors(er => ({ ...er, targetLocalityId: "" }));
                    }}
                    placeholder={tr("formSelectLocality")}
                    searchPlaceholder={tr("formSearchLocality")}
                    style={{ width: "100%" }}
                  />
                  {errors.targetLocalityId && (
                    <p style={{ fontSize: 11, color: "#D92D20", margin: "6px 0 0" }}>{errors.targetLocalityId}</p>
                  )}
                </div>
              )}

              {/* Conditional Target: Booth Selector */}
              {form.targetType === "by_booth" && (
                <div style={{ background: "#F8FAFC", border: "1px solid #EAECF0", borderRadius: 10, padding: 14 }}>
                  <label style={{ display: "block", fontSize: 12, fontWeight: 700, color: "#344054", marginBottom: 6 }}>
                    {tr("formSelectBooth")} <span style={{ color: "#D92D20" }}>*</span>
                  </label>
                  <SearchableSelect
                    options={boothOptions}
                    value={form.targetBoothId}
                    onChange={val => {
                      setForm(f => ({ ...f, targetBoothId: val }));
                      setErrors(er => ({ ...er, targetBoothId: "" }));
                    }}
                    placeholder={tr("formSelectBooth")}
                    searchPlaceholder={tr("formSearchBooth")}
                    style={{ width: "100%" }}
                  />
                  {errors.targetBoothId && (
                    <p style={{ fontSize: 11, color: "#D92D20", margin: "6px 0 0" }}>{errors.targetBoothId}</p>
                  )}
                </div>
              )}
            </div>

            {/* Modal Footer */}
            <div style={{ padding: "16px 24px", borderTop: "1px solid #EAECF0", display: "flex", alignItems: "center", justifyContent: "flex-end", gap: 10, background: "#FAFAFA" }}>
              <button
                onClick={() => { setShowSendModal(false); setErrors({}); }}
                style={{
                  background: "#FFFFFF",
                  border: "1px solid #D0D5DD",
                  borderRadius: 8,
                  padding: "9px 18px",
                  fontSize: 13,
                  fontWeight: 600,
                  cursor: "pointer",
                  color: "#344054",
                }}
              >
                {tr("formCancel")}
              </button>
              <button
                onClick={handleSend}
                disabled={sending}
                style={{
                  display: "flex",
                  alignItems: "center",
                  gap: 8,
                  background: sending ? "#98A2B3" : "#021A32",
                  color: "#FFFFFF",
                  border: "none",
                  borderRadius: 8,
                  padding: "9px 20px",
                  fontSize: 13,
                  fontWeight: 700,
                  cursor: sending ? "not-allowed" : "pointer",
                }}
              >
                <Send style={{ width: 14, height: 14 }} />
                <span>{sending ? tr("formSending") : tr("formSend")}</span>
              </button>
            </div>
          </div>
        </div>
      )}

      {/* ── Modal: Detail View of Selected Special Notification ── */}
      {selectedNotif && (
        <div style={{ position: "fixed", inset: 0, backgroundColor: "rgba(0,0,0,0.5)", zIndex: 9999, display: "flex", alignItems: "center", justifyContent: "center", padding: 16 }}>
          <div style={{ backgroundColor: "#FFFFFF", borderRadius: 14, width: "100%", maxWidth: 520, boxShadow: "0 20px 60px rgba(0,0,0,0.25)", overflow: "hidden" }}>
            <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", padding: "18px 22px", borderBottom: "1px solid #EAECF0" }}>
              <span style={{ fontSize: 15, fontWeight: 800, color: "#101828" }}>
                {tr("breadcrumb")}
              </span>
              <button
                onClick={() => setSelectedNotif(null)}
                style={{ background: "none", border: "none", cursor: "pointer", color: "#98A2B3" }}
              >
                <X style={{ width: 18, height: 18 }} />
              </button>
            </div>
            <div style={{ padding: "20px 22px", display: "flex", flexDirection: "column", gap: 14 }}>
              <div>
                <span style={{ fontSize: 11, fontWeight: 700, color: "#667085", textTransform: "uppercase" }}>{tr("colTitle")}</span>
                <h4 style={{ fontSize: 16, fontWeight: 700, color: "#101828", margin: "4px 0 0" }}>
                  {selectedNotif.title}
                </h4>
              </div>

              <div>
                <span style={{ fontSize: 11, fontWeight: 700, color: "#667085", textTransform: "uppercase" }}>{tr("colMessage")}</span>
                <div style={{ fontSize: 13, color: "#344054", lineHeight: 1.6, background: "#F8FAFC", border: "1px solid #EAECF0", borderRadius: 8, padding: 12, marginTop: 4, whiteSpace: "pre-wrap" }}>
                  {selectedNotif.body}
                </div>
              </div>

              <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 12, paddingTop: 4 }}>
                <div>
                  <span style={{ fontSize: 11, fontWeight: 700, color: "#667085", textTransform: "uppercase" }}>{tr("colTarget")}</span>
                  <div style={{ marginTop: 4 }}>
                    <span style={{ display: "inline-block", background: targetConfig(selectedNotif.targetType).bg, color: targetConfig(selectedNotif.targetType).color, borderRadius: 6, padding: "3px 8px", fontSize: 11, fontWeight: 700 }}>
                      {tr(targetConfig(selectedNotif.targetType).labelKey)}
                    </span>
                  </div>
                </div>
                <div>
                  <span style={{ fontSize: 11, fontWeight: 700, color: "#667085", textTransform: "uppercase" }}>{tr("colRecipients")}</span>
                  <div style={{ fontSize: 14, fontWeight: 700, color: "#101828", marginTop: 4 }}>
                    {selectedNotif.recipientCount || 0}
                  </div>
                </div>
              </div>

              <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 12, borderTop: "1px solid #F2F4F7", paddingTop: 12 }}>
                <div>
                  <span style={{ fontSize: 11, fontWeight: 700, color: "#667085", textTransform: "uppercase" }}>{tr("colSentBy")}</span>
                  <div style={{ fontSize: 12, color: "#344054", fontWeight: 600, marginTop: 2 }}>
                    {selectedNotif.sender ? `${selectedNotif.sender.firstName} ${selectedNotif.sender.lastName}` : "—"}
                  </div>
                </div>
                <div>
                  <span style={{ fontSize: 11, fontWeight: 700, color: "#667085", textTransform: "uppercase" }}>{tr("colDate")}</span>
                  <div style={{ fontSize: 12, color: "#667085", marginTop: 2 }}>
                    {formatDate(selectedNotif.createdAt)}
                  </div>
                </div>
              </div>
            </div>
            <div style={{ padding: "12px 22px", background: "#FAFAFA", borderTop: "1px solid #EAECF0", textAlign: "right" }}>
              <button
                onClick={() => setSelectedNotif(null)}
                style={{ background: "#021A32", color: "#FFFFFF", border: "none", borderRadius: 6, padding: "7px 16px", fontSize: 12, fontWeight: 600, cursor: "pointer" }}
              >
                {t("common.close") || "Close"}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
