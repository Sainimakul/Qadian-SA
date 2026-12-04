"use client";

import React, { useState, useEffect, useCallback, useMemo } from "react";
import Link from "next/link";
import { useSelector, useDispatch } from "react-redux";
import { usersApi } from "@/lib/api";
import { SUPERADMIN_ROUTES } from "@/services/sidebarConfig";
import {
  ACTION_LABELS,
  CONFIGURABLE_BOTTOM_TAB_KEYS,
  ROLE_DEFAULT_PERMISSIONS,
  getAllMobilePermissionKeys,
  getMobileOverrideSummary,
  getModulesForRole,
  getTabsForRole,
  resolveMobilePermissions,
  serializeMobilePermissions,
} from "@/config/mobilePermissions";
import { useLanguage } from "@/context/LanguageContext";
import { useLayout } from "@/context/LayoutContext";
import { updateUser } from "@/store/Slices/authSlice";
import { toast } from "react-toastify";
import {
  ShieldCheck, Shield, X, Users, Save, RefreshCw,
  Search, ChevronLeft, ChevronRight, ArrowLeft, ArrowRight,
  LayoutGrid, MapPin, FileText, Clock, CalendarDays,
  ClipboardList, Vote, Package, LifeBuoy, Building2,
  ClipboardCheck, BellPlus, MessageSquare, HeartHandshake,
  Mail, UserCheck, ExternalLink, FileSpreadsheet, Contact,
  RotateCcw, Check, Home
} from "lucide-react";

const ICON_MAP = {
  LayoutGrid, MapPin, Users, FileText, Clock, CalendarDays,
  ClipboardList, Vote, Package, LifeBuoy, Building2,
  ClipboardCheck, BellPlus, MessageSquare, HeartHandshake,
  Mail, UserCheck, ShieldCheck, Shield, FileSpreadsheet, Contact, Home
};

const PAGE_SIZE = 10;

const ALL_ROLES = [
  {
    key: "super_manager",
    label: "Super Manager",
    initials: "SM",
    superAdminOnly: true,
    description: "Select a Super Manager to configure their web admin sidebar access.",
  },
  {
    key: "manager",
    label: "Manager",
    initials: "MG",
    description: "Select a Manager to configure their mobile app permissions and overrides.",
  },
  {
    key: "volunteer",
    label: "Volunteer",
    initials: "VL",
    description: "Select a Volunteer to configure their mobile app permissions and overrides.",
  },
];

const parsePermissions = (raw) => {
  if (Array.isArray(raw)) return raw.filter(Boolean);
  if (typeof raw === "string") {
    const trimmed = raw.trim();
    if (!trimmed) return [];
    if (trimmed.startsWith("[")) {
      try {
        const parsed = JSON.parse(trimmed);
        return Array.isArray(parsed) ? parsed.filter(Boolean) : [];
      } catch {
        return [];
      }
    }
    if (trimmed.startsWith("{") && trimmed.endsWith("}")) {
      return trimmed
        .slice(1, -1)
        .split(",")
        .map(s => s.replace(/^"|"$/g, "").trim())
        .filter(Boolean);
    }
    return trimmed.split(",").map(s => s.trim()).filter(Boolean);
  }
  return [];
};

const normalizePerms = (perms) =>
  [...new Set(parsePermissions(perms))].sort();

const permsEqual = (a, b) =>
  JSON.stringify(normalizePerms(a)) === JSON.stringify(normalizePerms(b));

const getModuleLabel = (item, t) => {
  const translated = t ? t(item.label) : item.title;
  return translated && translated !== item.label ? translated : item.title || item.key;
};

function Pagination({ page, totalPages, total, pageSize, onPage, isMobile }) {
  if (totalPages <= 1) return null;
  const from = (page - 1) * pageSize + 1;
  const to = Math.min(page * pageSize, total);
  return (
    <div style={{
      display: "flex",
      alignItems: "center",
      justifyContent: "space-between",
      padding: isMobile ? "10px 12px" : "12px 20px",
      borderTop: "1px solid #E4E7EC",
      gap: "8px",
      flexWrap: isMobile ? "wrap" : "nowrap",
      backgroundColor: "#FFFFFF",
    }}>
      <span style={{ fontSize: isMobile ? "12px" : "13px", color: "#667085" }}>
        {from}–{to} / {total}
      </span>
      <div style={{ display: "flex", gap: "6px", marginLeft: isMobile ? "auto" : "0" }}>
        <button
          type="button"
          onClick={() => onPage(page - 1)}
          disabled={page === 1}
          style={{ padding: "5px 10px", borderRadius: "6px", border: "1px solid #E4E7EC", background: "none", cursor: page === 1 ? "not-allowed" : "pointer", opacity: page === 1 ? 0.4 : 1 }}
        >
          <ChevronLeft style={{ width: "14px", height: "14px" }} />
        </button>
        <span style={{ padding: "5px 12px", fontSize: isMobile ? "12px" : "13px", color: "#344054", border: "1px solid #E4E7EC", borderRadius: "6px" }}>
          {page} / {totalPages}
        </span>
        <button
          type="button"
          onClick={() => onPage(page + 1)}
          disabled={page === totalPages}
          style={{ padding: "5px 10px", borderRadius: "6px", border: "1px solid #E4E7EC", background: "none", cursor: page === totalPages ? "not-allowed" : "pointer", opacity: page === totalPages ? 0.4 : 1 }}
        >
          <ChevronRight style={{ width: "14px", height: "14px" }} />
        </button>
      </div>
    </div>
  );
}

export default function PermissionsPage() {
  const dispatch = useDispatch();
  const { t } = useLanguage();
  const { isMobile } = useLayout();
  const { user: currentUser } = useSelector(state => state.auth);

  const isSuperAdmin = currentUser?.role === "superadmin";
  const currentUserPerms = useMemo(() => parsePermissions(currentUser?.permissions), [currentUser?.permissions]);
  const canAccessPermissions = isSuperAdmin
    || (currentUser?.role === "super_manager" && currentUserPerms.includes("permissions"));

  const availableRoles = useMemo(
    () => ALL_ROLES.filter(r => !r.superAdminOnly || isSuperAdmin),
    [isSuperAdmin]
  );

  const [loadingUsers, setLoadingUsers] = useState(true);
  const [roleUsers, setRoleUsers] = useState([]);
  const [selectedRoleKey, setSelectedRoleKey] = useState("super_manager");
  const [selectedUserId, setSelectedUserId] = useState(null);
  const [searchQuery, setSearchQuery] = useState("");
  const [page, setPage] = useState(1);
  const [permissions, setPermissions] = useState([]);
  const [initialPermissions, setInitialPermissions] = useState([]);
  const [saving, setSaving] = useState(false);

  const effectiveRoleKey = useMemo(
    () => (availableRoles.some(r => r.key === selectedRoleKey) ? selectedRoleKey : availableRoles[0]?.key || "manager"),
    [availableRoles, selectedRoleKey]
  );

  const selectedRole = availableRoles.find(r => r.key === effectiveRoleKey) || availableRoles[0];

  const fetchAllUsersPaginated = useCallback(async (baseParams = {}) => {
    const collected = [];
    let currentPage = 1;
    let totalPages = 1;

    do {
      const res = await usersApi.list({ ...baseParams, page: currentPage, limit: 100 });
      if (!res?.success) {
        return { success: false, message: res?.message, users: [] };
      }
      const batch = Array.isArray(res.data?.users) ? res.data.users : [];
      collected.push(...batch);
      const total = Number(res.data?.total ?? batch.length);
      totalPages = Number(res.data?.pages ?? Math.max(1, Math.ceil(total / 100)));
      if (batch.length === 0) break;
      currentPage += 1;
    } while (currentPage <= totalPages);

    return { success: true, users: collected };
  }, []);

  const loadRoleUsers = useCallback(async () => {
    if (!canAccessPermissions) return;
    setLoadingUsers(true);
    try {
      const targetRoles = availableRoles.map(r => r.key);
      const results = await Promise.all(
        targetRoles.map(role => fetchAllUsersPaginated({ role }))
      );

      let merged = results.flatMap(result => result.users);
      const failed = results.find(result => !result.success);

      if (failed && isSuperAdmin) {
        const fallback = await fetchAllUsersPaginated({});
        if (!fallback.success) {
          toast.error(fallback.message || "Failed to load users.");
          return;
        }
        merged = fallback.users;
      } else if (failed) {
        toast.error(failed.message || "Failed to load users.");
      }

      const allowedSet = new Set(targetRoles);
      const seenIds = new Set();
      const normalized = [];

      for (const u of merged) {
        const role = (u.role || "").toLowerCase();
        if (!allowedSet.has(role) || seenIds.has(u.id)) continue;
        seenIds.add(u.id);
        normalized.push({ ...u, role, permissions: parsePermissions(u.permissions) });
      }

      setRoleUsers(normalized);
    } catch {
      toast.error("Failed to load users.");
    } finally {
      setLoadingUsers(false);
    }
  }, [availableRoles, canAccessPermissions, fetchAllUsersPaginated, isSuperAdmin]);

  useEffect(() => {
    loadRoleUsers();
  }, [loadRoleUsers]);

  const usersForSelectedRole = useMemo(
    () => roleUsers.filter(u => (u.role || "").toLowerCase() === effectiveRoleKey),
    [roleUsers, effectiveRoleKey]
  );

  const filteredUsers = useMemo(() => {
    if (!searchQuery.trim()) return usersForSelectedRole;
    const q = searchQuery.toLowerCase();
    return usersForSelectedRole.filter(u => {
      const fullName = `${u.firstName || ""} ${u.lastName || ""}`.toLowerCase();
      const code = (u.userCode || "").toLowerCase();
      const email = (u.email || "").toLowerCase();
      return fullName.includes(q) || code.includes(q) || email.includes(q);
    });
  }, [usersForSelectedRole, searchQuery]);

  const totalPages = Math.max(1, Math.ceil(filteredUsers.length / PAGE_SIZE));
  const safePage = Math.min(page, totalPages);
  const paginatedUsers = useMemo(() => {
    const start = (safePage - 1) * PAGE_SIZE;
    return filteredUsers.slice(start, start + PAGE_SIZE);
  }, [filteredUsers, safePage]);

  const selectedUser = useMemo(
    () => usersForSelectedRole.find(u => u.id === selectedUserId) || null,
    [usersForSelectedRole, selectedUserId]
  );

  const isMobileRoleSelected = selectedUser
    ? selectedUser.role === "manager" || selectedUser.role === "volunteer"
    : false;

  const mobileModulesForSelectedUser = useMemo(
    () => (selectedUser && isMobileRoleSelected ? getModulesForRole(selectedUser.role) : []),
    [selectedUser, isMobileRoleSelected]
  );

  const mobileTabsForSelectedUser = useMemo(
    () => (selectedUser && isMobileRoleSelected
      ? getTabsForRole(selectedUser.role).filter(tab => CONFIGURABLE_BOTTOM_TAB_KEYS.has(tab.key))
      : []),
    [selectedUser, isMobileRoleSelected]
  );

  const handleSelectRole = (roleKey) => {
    setSelectedRoleKey(roleKey);
    setSelectedUserId(null);
    setSearchQuery("");
    setPage(1);
    setPermissions([]);
    setInitialPermissions([]);
  };

  const handleSelectUser = (user) => {
    const role = (user.role || "").toLowerCase();
    const resolved = (role === "manager" || role === "volunteer")
      ? resolveMobilePermissions(role, user.permissions)
      : parsePermissions(user.permissions);

    setSelectedUserId(user.id);
    setPermissions(resolved);
    setInitialPermissions(resolved);
  };

  const handleBackToUsers = () => {
    setSelectedUserId(null);
    setPermissions([]);
    setInitialPermissions([]);
  };

  const togglePermission = (key) => {
    setPermissions(prev =>
      prev.includes(key) ? prev.filter(k => k !== key) : [...prev, key]
    );
  };

  const toggleTabPermission = (tab) => {
    setPermissions(prev => {
      const isEnabled = prev.includes(tab.key);
      if (isEnabled) {
        return prev.filter(k => k !== tab.key);
      }
      const next = [...prev, tab.key];
      if (tab.moduleKey) {
        const hasModuleAccess =
          next.includes(`${tab.moduleKey}.view`) ||
          next.includes(`${tab.moduleKey}.add`) ||
          next.includes(`${tab.moduleKey}.add_for_others`) ||
          next.includes(`${tab.moduleKey}.bulk_upload`);
        if (!hasModuleAccess) {
          next.push(`${tab.moduleKey}.view`);
        }
      }
      return next;
    });
  };

  const handleSelectAll = () => {
    if (isMobileRoleSelected && selectedUser) {
      setPermissions(getAllMobilePermissionKeys(selectedUser.role));
    } else {
      setPermissions(SUPERADMIN_ROUTES.map(item => item.key));
    }
  };

  const handleDeselectAll = () => {
    setPermissions([]);
  };

  const handleResetToRoleDefaults = () => {
    if (!isMobileRoleSelected || !selectedUser) return;
    setPermissions(resolveMobilePermissions(selectedUser.role));
  };

  const handleReset = () => {
    setPermissions(initialPermissions);
  };

  const handleSave = async () => {
    if (!canAccessPermissions || !selectedUserId || !selectedUser) return;
    if (!availableRoles.some(role => role.key === selectedUser.role)) return;
    setSaving(true);
    try {
      const payload = isMobileRoleSelected
        ? serializeMobilePermissions(selectedUser.role, permissions)
        : permissions;

      const res = await usersApi.update(selectedUserId, { permissions: payload });
      if (res.success) {
        toast.success(`Permissions saved for ${selectedUser?.firstName || "user"}!`);
        setInitialPermissions([...permissions]);
        setRoleUsers(prev =>
          prev.map(u => (u.id === selectedUserId ? { ...u, permissions: [...payload] } : u))
        );
        if (currentUser && currentUser.id === selectedUserId) {
          dispatch(updateUser({ permissions: [...payload] }));
        }
      } else {
        toast.error(res.message || "Failed to update permissions.");
      }
    } catch {
      toast.error("An error occurred while saving permissions.");
    } finally {
      setSaving(false);
    }
  };

  const hasChanges = selectedUser ? !permsEqual(permissions, initialPermissions) : false;

  const renderUserPermissionSummary = (user, compact = false) => {
    if (user.role === "manager" || user.role === "volunteer") {
      const summary = getMobileOverrideSummary(user.role, user.permissions);
      const modules = getModulesForRole(user.role);
      const activeModuleLabels = modules
        .filter(mod => mod.actions.some(a => summary.effective.includes(`${mod.key}.${a}`)))
        .map(mod => mod.title);

      return (
        <div style={{ display: "flex", flexDirection: "column", gap: "6px" }}>
          <div style={{ display: "flex", flexWrap: "wrap", gap: "5px", alignItems: "center" }}>
            {summary.isDefault ? (
              <span style={{ backgroundColor: "#F0FDF4", color: "#15803D", borderRadius: "6px", padding: "2px 8px", fontSize: "11px", fontWeight: "600" }}>
                Role Defaults
              </span>
            ) : (
              <>
                {summary.granted.length > 0 && (
                  <span style={{ backgroundColor: "#EFF8FF", color: "#175CD3", borderRadius: "6px", padding: "2px 8px", fontSize: "11px", fontWeight: "600" }}>
                    +{summary.granted.length} granted
                  </span>
                )}
                {summary.revoked.length > 0 && (
                  <span style={{ backgroundColor: "#FEF3F2", color: "#B42318", borderRadius: "6px", padding: "2px 8px", fontSize: "11px", fontWeight: "600" }}>
                    −{summary.revoked.length} revoked
                  </span>
                )}
              </>
            )}
          </div>
          {!compact && activeModuleLabels.length > 0 && (
            <div style={{ display: "flex", flexWrap: "wrap", gap: "5px", maxWidth: "460px" }}>
              {activeModuleLabels.slice(0, 3).map(label => (
                <span key={label} style={{ backgroundColor: "#F2F4F7", color: "#344054", borderRadius: "6px", padding: "3px 8px", fontSize: "11px", fontWeight: "500" }}>
                  {label}
                </span>
              ))}
              {activeModuleLabels.length > 3 && (
                <span style={{ fontSize: "11px", color: "#667085", padding: "3px 4px", fontWeight: "500" }}>
                  +{activeModuleLabels.length - 3} more
                </span>
              )}
            </div>
          )}
        </div>
      );
    }

    const userPerms = parsePermissions(user.permissions);
    const permittedItems = SUPERADMIN_ROUTES.filter(item => userPerms.includes(item.key));

    if (permittedItems.length === 0) {
      return <span style={{ fontSize: "12px", color: "#98A2B3" }}>No permissions assigned</span>;
    }

    return (
      <div style={{ display: "flex", flexWrap: "wrap", gap: "5px", maxWidth: "460px" }}>
        {permittedItems.slice(0, 4).map(item => (
          <span
            key={item.key}
            style={{
              backgroundColor: "#F2F4F7",
              color: "#344054",
              borderRadius: "6px",
              padding: "3px 8px",
              fontSize: compact ? "11px" : "12px",
              fontWeight: "500",
            }}
          >
            {getModuleLabel(item, t)}
          </span>
        ))}
        {permittedItems.length > 4 && (
          <span style={{ fontSize: compact ? "11px" : "12px", color: "#667085", padding: "3px 4px", fontWeight: "500" }}>
            +{permittedItems.length - 4} more
          </span>
        )}
      </div>
    );
  };

  const getUserPermCountText = (user) => {
    if (user.role === "manager" || user.role === "volunteer") {
      const summary = getMobileOverrideSummary(user.role, user.permissions);
      return `${summary.activeCount} / ${summary.totalCount}`;
    }
    const userPerms = parsePermissions(user.permissions);
    const permittedItems = SUPERADMIN_ROUTES.filter(item => userPerms.includes(item.key));
    return `${permittedItems.length} / ${SUPERADMIN_ROUTES.length}`;
  };

  if (!currentUser) {
    return <p role="status" style={{ padding: "24px", color: "#667085" }}>Loading permissions…</p>;
  }

  if (!canAccessPermissions) {
    return (
      <div style={{ padding: "40px 24px", textAlign: "center" }}>
        <div style={{ maxWidth: "480px", margin: "0 auto", backgroundColor: "#fff", border: "1px solid #E4E7EC", borderRadius: "12px", padding: "32px 24px" }}>
          <Shield style={{ width: "48px", height: "48px", color: "#D92D20", margin: "0 auto 16px" }} />
          <h2 style={{ fontSize: "18px", fontWeight: "700", color: "#182230", marginBottom: "8px" }}>Access Denied</h2>
          <p style={{ fontSize: "14px", color: "#667085", marginBottom: "20px" }}>
            You do not have permission to manage user access rights.
          </p>
          <Link
            href="/SuperAdmin/Dashboard"
            style={{
              display: "inline-flex",
              alignItems: "center",
              gap: "8px",
              padding: "9px 16px",
              borderRadius: "8px",
              backgroundColor: "#021A32",
              color: "#FFFFFF",
              fontSize: "14px",
              fontWeight: "600",
              textDecoration: "none",
            }}
          >
            Back to Dashboard
          </Link>
        </div>
      </div>
    );
  }

  return (
    <div style={{ padding: isMobile ? "16px 12px" : "24px 32px", minWidth: 0 }}>
      {/* Page Header */}
      <div style={{ marginBottom: "20px", display: "flex", alignItems: "center", justifyContent: "space-between", flexWrap: "wrap", gap: "12px" }}>
        <div style={{ display: "flex", alignItems: "center", gap: "12px" }}>
          <div style={{ width: "38px", height: "38px", borderRadius: "10px", backgroundColor: "#EFF8FF", display: "flex", alignItems: "center", justifyContent: "center", flexShrink: 0 }}>
            <ShieldCheck style={{ width: "22px", height: "22px", color: "#175CD3" }} />
          </div>
          <div>
            <h1 style={{ fontSize: isMobile ? "18px" : "22px", fontWeight: "700", color: "#182230", margin: 0 }}>
              Permission Management
            </h1>
            <p style={{ fontSize: "13px", color: "#667085", margin: "2px 0 0" }}>
              Select a role on the left, then click a user on the right to manage their permissions.
            </p>
          </div>
        </div>

        <Link
          href="/SuperAdmin/users"
          style={{
            display: "inline-flex",
            alignItems: "center",
            gap: "6px",
            fontSize: "13px",
            fontWeight: "600",
            color: "#175CD3",
            textDecoration: "none",
            backgroundColor: "#EFF8FF",
            padding: "8px 14px",
            borderRadius: "8px",
          }}
        >
          <span>Users Page</span>
          <ExternalLink style={{ width: "14px", height: "14px" }} />
        </Link>
      </div>

      {loadingUsers ? (
        <div style={{ padding: "80px 0", textAlign: "center", color: "#667085" }}>
          <RefreshCw style={{ width: "24px", height: "24px", animation: "spin 1s linear infinite", margin: "0 auto 12px", color: "#175CD3" }} />
          <div>Loading Roles &amp; Users…</div>
        </div>
      ) : (
        <div style={{
          display: "flex",
          flexDirection: isMobile ? "column" : "row",
          gap: "20px",
          alignItems: "flex-start",
        }}>
          {/* ════════ LEFT SIDE: Roles List ════════ */}
          <div style={{
            width: isMobile ? "100%" : "290px",
            flexShrink: 0,
            backgroundColor: "#FFFFFF",
            border: "1px solid #E4E7EC",
            borderRadius: "12px",
            boxShadow: "0 1px 3px rgba(16, 24, 40, 0.05)",
            overflow: "hidden",
          }}>
            <div style={{ padding: "16px 18px", borderBottom: "1px solid #E4E7EC", backgroundColor: "#FFFFFF" }}>
              <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between" }}>
                <div style={{ display: "flex", alignItems: "center", gap: "8px" }}>
                  <ShieldCheck style={{ width: "16px", height: "16px", color: "#175CD3" }} />
                  <span style={{ fontSize: "14px", fontWeight: "700", color: "#182230" }}>Roles</span>
                </div>
                <span style={{ fontSize: "11px", fontWeight: "600", color: "#7C3AED", backgroundColor: "#F5F3FF", padding: "2px 8px", borderRadius: "999px" }}>
                  {availableRoles.length} {availableRoles.length === 1 ? "role" : "roles"}
                </span>
              </div>
            </div>

            <div>
              {availableRoles.map(role => {
                const isSelected = role.key === effectiveRoleKey;
                const countForRole = roleUsers.filter(u => (u.role || "").toLowerCase() === role.key).length;

                return (
                  <div
                    key={role.key}
                    onClick={() => handleSelectRole(role.key)}
                    style={{
                      padding: "14px 16px",
                      display: "flex",
                      alignItems: "center",
                      gap: "12px",
                      cursor: "pointer",
                      backgroundColor: isSelected ? "#EFF8FF" : "#FFFFFF",
                      borderLeft: isSelected ? "3px solid #175CD3" : "3px solid transparent",
                      borderBottom: "1px solid #F2F4F7",
                      transition: "all 0.15s ease",
                    }}
                    onMouseEnter={e => {
                      if (!isSelected) e.currentTarget.style.backgroundColor = "#F9FAFB";
                    }}
                    onMouseLeave={e => {
                      if (!isSelected) e.currentTarget.style.backgroundColor = "#FFFFFF";
                    }}
                  >
                    <div style={{
                      width: "40px",
                      height: "40px",
                      borderRadius: "9px",
                      backgroundColor: isSelected ? "#175CD3" : "#021A32",
                      color: "#FFFFFF",
                      display: "flex",
                      alignItems: "center",
                      justifyContent: "center",
                      fontSize: "13px",
                      fontWeight: "700",
                      flexShrink: 0,
                    }}>
                      {role.initials}
                    </div>

                    <div style={{ flex: 1, minWidth: 0 }}>
                      <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", gap: "6px" }}>
                        <span style={{ fontSize: "14px", fontWeight: isSelected ? "700" : "600", color: isSelected ? "#175CD3" : "#182230" }}>
                          {role.label}
                        </span>
                        <span style={{ fontSize: "11px", fontWeight: "600", color: "#667085", backgroundColor: "#F2F4F7", padding: "1px 7px", borderRadius: "999px", flexShrink: 0 }}>
                          {countForRole}
                        </span>
                      </div>
                      <div style={{ fontSize: "11px", color: "#667085", marginTop: "3px" }}>
                        {countForRole} {countForRole === 1 ? "user" : "users"} in this role
                      </div>
                    </div>

                    <ChevronRight style={{ width: "16px", height: "16px", color: isSelected ? "#175CD3" : "#D0D5DD", flexShrink: 0 }} />
                  </div>
                );
              })}
            </div>
          </div>

          {/* ════════ RIGHT SIDE: Users List OR Selected User Permissions ════════ */}
          <div style={{ flex: 1, minWidth: 0, width: isMobile ? "100%" : "auto" }}>
            {!selectedUser ? (
              /* ── USERS LIST FOR SELECTED ROLE ── */
              <div style={{
                backgroundColor: "#FFFFFF",
                border: "1px solid #E4E7EC",
                borderRadius: "12px",
                boxShadow: "0 1px 3px rgba(16, 24, 40, 0.05)",
                overflow: "hidden",
              }}>
                {/* Header & Search */}
                <div style={{
                  padding: isMobile ? "14px 16px" : "16px 20px",
                  borderBottom: "1px solid #F2F4F7",
                  display: "flex",
                  flexDirection: isMobile ? "column" : "row",
                  alignItems: isMobile ? "stretch" : "center",
                  justifyContent: "space-between",
                  gap: "12px",
                }}>
                  <div>
                    <div style={{ display: "flex", alignItems: "center", gap: "8px", flexWrap: "wrap" }}>
                      <span style={{ fontSize: "15px", fontWeight: "700", color: "#182230" }}>
                        {selectedRole.label} Users
                      </span>
                      <span style={{ fontSize: "11px", fontWeight: "600", color: "#7C3AED", backgroundColor: "#F5F3FF", padding: "2px 8px", borderRadius: "999px" }}>
                        {usersForSelectedRole.length} {usersForSelectedRole.length === 1 ? "user" : "users"}
                      </span>
                    </div>
                    <div style={{ fontSize: "12px", color: "#667085", marginTop: "2px" }}>
                      {selectedRole.description}
                    </div>
                  </div>

                  {usersForSelectedRole.length > 0 && (
                    <div style={{ position: "relative", width: isMobile ? "100%" : "260px" }}>
                      <Search style={{ width: "14px", height: "14px", color: "#98A2B3", position: "absolute", left: "10px", top: "50%", transform: "translateY(-50%)", pointerEvents: "none" }} />
                      <input
                        type="text"
                        value={searchQuery}
                        onChange={e => { setSearchQuery(e.target.value); setPage(1); }}
                        placeholder="Search by name, email or code…"
                        style={{
                          width: "100%",
                          height: "36px",
                          paddingLeft: "32px",
                          paddingRight: searchQuery ? "28px" : "10px",
                          borderRadius: "8px",
                          border: "1px solid #E4E7EC",
                          fontSize: "13px",
                          color: "#182230",
                          outline: "none",
                          boxSizing: "border-box",
                        }}
                      />
                      {searchQuery && (
                        <button
                          type="button"
                          onClick={() => { setSearchQuery(""); setPage(1); }}
                          style={{
                            position: "absolute",
                            right: "8px",
                            top: "50%",
                            transform: "translateY(-50%)",
                            border: "none",
                            background: "none",
                            cursor: "pointer",
                            padding: "2px",
                            display: "flex",
                            color: "#98A2B3",
                          }}
                        >
                          <X style={{ width: "14px", height: "14px" }} />
                        </button>
                      )}
                    </div>
                  )}
                </div>

                {/* Empty / Filtered / List Body */}
                {usersForSelectedRole.length === 0 ? (
                  <div style={{ padding: "48px 20px", textAlign: "center" }}>
                    <div style={{ width: "48px", height: "48px", borderRadius: "12px", backgroundColor: "#F5F3FF", display: "flex", alignItems: "center", justifyContent: "center", margin: "0 auto 12px" }}>
                      <Users style={{ width: "24px", height: "24px", color: "#7C3AED" }} />
                    </div>
                    <div style={{ fontSize: "15px", fontWeight: "700", color: "#182230", marginBottom: "6px" }}>
                      No {selectedRole.label} Users Found
                    </div>
                    <p style={{ fontSize: "13px", color: "#667085", maxWidth: "420px", margin: "0 auto 18px", lineHeight: 1.5 }}>
                      Create a user with the <strong>{selectedRole.label}</strong> role on the Users page to manage their permissions here.
                    </p>
                    <Link
                      href="/SuperAdmin/users"
                      style={{
                        display: "inline-flex",
                        alignItems: "center",
                        gap: "6px",
                        padding: "9px 16px",
                        borderRadius: "8px",
                        backgroundColor: "#021A32",
                        color: "#FFFFFF",
                        fontSize: "13px",
                        fontWeight: "600",
                        textDecoration: "none",
                      }}
                    >
                      <span>Go to Users Page</span>
                      <ArrowRight style={{ width: "14px", height: "14px" }} />
                    </Link>
                  </div>
                ) : filteredUsers.length === 0 ? (
                  <div style={{ padding: "40px 16px", textAlign: "center", fontSize: "13px", color: "#98A2B3" }}>
                    No matching users found
                  </div>
                ) : isMobile ? (
                  <div style={{ display: "flex", flexDirection: "column", gap: "10px", padding: "12px", backgroundColor: "#F9FAFB" }}>
                    {paginatedUsers.map(user => {
                      const initials = `${user.firstName?.[0] || ""}${user.lastName?.[0] || ""}`.toUpperCase() || selectedRole.initials;

                      return (
                        <div
                          key={user.id}
                          onClick={() => handleSelectUser(user)}
                          style={{
                            backgroundColor: "#FFFFFF",
                            border: "1px solid #E4E7EC",
                            borderRadius: "10px",
                            padding: "14px",
                            cursor: "pointer",
                          }}
                        >
                          <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", gap: "10px" }}>
                            <div style={{ display: "flex", alignItems: "center", gap: "10px", minWidth: 0 }}>
                              <div style={{
                                width: "36px",
                                height: "36px",
                                borderRadius: "8px",
                                backgroundColor: "#EFF8FF",
                                color: "#175CD3",
                                display: "flex",
                                alignItems: "center",
                                justifyContent: "center",
                                fontSize: "12px",
                                fontWeight: "700",
                                flexShrink: 0,
                              }}>
                                {initials}
                              </div>
                              <div style={{ minWidth: 0 }}>
                                <div style={{ fontSize: "14px", fontWeight: "600", color: "#182230", whiteSpace: "nowrap", overflow: "hidden", textOverflow: "ellipsis" }}>
                                  {user.firstName} {user.lastName}
                                </div>
                                <div style={{ fontSize: "12px", color: "#667085", whiteSpace: "nowrap", overflow: "hidden", textOverflow: "ellipsis" }}>
                                  {user.email}
                                </div>
                              </div>
                            </div>

                            <ChevronRight style={{ width: "16px", height: "16px", color: "#98A2B3", flexShrink: 0 }} />
                          </div>

                          <div style={{ marginTop: "8px", display: "flex", alignItems: "center", gap: "8px", fontSize: "11px", color: "#667085" }}>
                            {user.userCode && (
                              <span style={{ fontFamily: "monospace", backgroundColor: "#F2F4F7", padding: "2px 6px", borderRadius: "4px", color: "#475467" }}>
                                {user.userCode}
                              </span>
                            )}
                            <span>{getUserPermCountText(user)} permissions</span>
                          </div>

                          <div style={{ marginTop: "10px", paddingTop: "10px", borderTop: "1px solid #F2F4F7" }}>
                            {renderUserPermissionSummary(user, true)}
                          </div>
                        </div>
                      );
                    })}
                  </div>
                ) : (
                  <div style={{ overflowX: "auto", width: "100%" }}>
                    <table style={{ width: "100%", borderCollapse: "collapse" }}>
                      <thead>
                        <tr style={{ backgroundColor: "#F9FAFB" }}>
                          <th style={{ padding: "10px 18px", textAlign: "left", fontSize: "11px", fontWeight: "600", color: "#667085", letterSpacing: "0.04em", textTransform: "uppercase", borderBottom: "1px solid #E4E7EC", whiteSpace: "nowrap" }}>User</th>
                          <th style={{ padding: "10px 16px", textAlign: "left", fontSize: "11px", fontWeight: "600", color: "#667085", letterSpacing: "0.04em", textTransform: "uppercase", borderBottom: "1px solid #E4E7EC", whiteSpace: "nowrap" }}>Code</th>
                          <th style={{ padding: "10px 16px", textAlign: "left", fontSize: "11px", fontWeight: "600", color: "#667085", letterSpacing: "0.04em", textTransform: "uppercase", borderBottom: "1px solid #E4E7EC" }}>Permissions</th>
                          <th style={{ padding: "10px 16px", textAlign: "left", fontSize: "11px", fontWeight: "600", color: "#667085", letterSpacing: "0.04em", textTransform: "uppercase", borderBottom: "1px solid #E4E7EC", whiteSpace: "nowrap" }}>Count</th>
                          <th style={{ padding: "10px 18px", textAlign: "right", fontSize: "11px", fontWeight: "600", color: "#667085", letterSpacing: "0.04em", textTransform: "uppercase", borderBottom: "1px solid #E4E7EC", whiteSpace: "nowrap" }}></th>
                        </tr>
                      </thead>
                      <tbody>
                        {paginatedUsers.map(user => {
                          const initials = `${user.firstName?.[0] || ""}${user.lastName?.[0] || ""}`.toUpperCase() || selectedRole.initials;

                          return (
                            <tr
                              key={user.id}
                              onClick={() => handleSelectUser(user)}
                              style={{ borderBottom: "1px solid #F2F4F7", cursor: "pointer" }}
                              onMouseEnter={e => { e.currentTarget.style.backgroundColor = "#F9FAFB"; }}
                              onMouseLeave={e => { e.currentTarget.style.backgroundColor = "transparent"; }}
                            >
                              <td style={{ padding: "14px 18px", verticalAlign: "middle", whiteSpace: "nowrap" }}>
                                <div style={{ display: "flex", alignItems: "center", gap: "10px" }}>
                                  <div style={{
                                    width: "36px",
                                    height: "36px",
                                    borderRadius: "8px",
                                    backgroundColor: "#EFF8FF",
                                    color: "#175CD3",
                                    display: "flex",
                                    alignItems: "center",
                                    justifyContent: "center",
                                    fontSize: "12px",
                                    fontWeight: "700",
                                    flexShrink: 0,
                                  }}>
                                    {initials}
                                  </div>
                                  <div>
                                    <div style={{ fontSize: "14px", fontWeight: "600", color: "#182230" }}>
                                      {user.firstName} {user.lastName}
                                    </div>
                                    <div style={{ fontSize: "12px", color: "#98A2B3" }}>
                                      {user.email}
                                    </div>
                                  </div>
                                </div>
                              </td>

                              <td style={{ padding: "14px 16px", verticalAlign: "middle", whiteSpace: "nowrap" }}>
                                <span style={{ fontSize: "12px", color: "#667085", fontFamily: "monospace" }}>
                                  {user.userCode || "—"}
                                </span>
                              </td>

                              <td style={{ padding: "14px 16px", verticalAlign: "middle" }}>
                                {renderUserPermissionSummary(user, false)}
                              </td>

                              <td style={{ padding: "14px 16px", verticalAlign: "middle", whiteSpace: "nowrap" }}>
                                <span style={{ fontSize: "13px", fontWeight: "600", color: "#182230" }}>
                                  {getUserPermCountText(user)}
                                </span>
                              </td>

                              <td style={{ padding: "14px 18px", verticalAlign: "middle", textAlign: "right", whiteSpace: "nowrap" }}>
                                <span style={{
                                  display: "inline-flex",
                                  alignItems: "center",
                                  gap: "4px",
                                  fontSize: "12px",
                                  fontWeight: "600",
                                  color: "#175CD3",
                                }}>
                                  <span>Permissions</span>
                                  <ChevronRight style={{ width: "14px", height: "14px" }} />
                                </span>
                              </td>
                            </tr>
                          );
                        })}
                      </tbody>
                    </table>
                  </div>
                )}

                <Pagination
                  page={safePage}
                  totalPages={totalPages}
                  total={filteredUsers.length}
                  pageSize={PAGE_SIZE}
                  onPage={setPage}
                  isMobile={isMobile}
                />
              </div>
            ) : (
              /* ── SELECTED USER PERMISSIONS VIEW ── */
              <div style={{ display: "flex", flexDirection: "column", gap: "16px" }}>
                {/* User Summary & Actions Card */}
                <div style={{
                  backgroundColor: "#FFFFFF",
                  border: "1px solid #E4E7EC",
                  borderRadius: "12px",
                  padding: isMobile ? "14px 16px" : "18px 24px",
                  boxShadow: "0 1px 3px rgba(16, 24, 40, 0.05)",
                }}>
                  <div style={{ marginBottom: "14px" }}>
                    <button
                      type="button"
                      onClick={handleBackToUsers}
                      style={{
                        display: "inline-flex",
                        alignItems: "center",
                        gap: "6px",
                        padding: "5px 10px",
                        borderRadius: "6px",
                        border: "1px solid #E4E7EC",
                        backgroundColor: "#F9FAFB",
                        color: "#344054",
                        fontSize: "12px",
                        fontWeight: "600",
                        cursor: "pointer",
                      }}
                    >
                      <ArrowLeft style={{ width: "13px", height: "13px" }} />
                      <span>Back to {selectedRole.label} Users</span>
                    </button>
                  </div>

                  <div style={{ display: "flex", flexDirection: isMobile ? "column" : "row", alignItems: isMobile ? "flex-start" : "center", justifyContent: "space-between", gap: "14px" }}>
                    <div style={{ display: "flex", alignItems: "center", gap: "12px" }}>
                      <div style={{
                        width: "44px",
                        height: "44px",
                        borderRadius: "10px",
                        backgroundColor: "#021A32",
                        color: "#FFFFFF",
                        display: "flex",
                        alignItems: "center",
                        justifyContent: "center",
                        fontSize: "15px",
                        fontWeight: "700",
                        flexShrink: 0,
                      }}>
                        {`${selectedUser.firstName?.[0] || ""}${selectedUser.lastName?.[0] || ""}`.toUpperCase() || selectedRole.initials}
                      </div>
                      <div>
                        <div style={{ display: "flex", alignItems: "center", gap: "8px", flexWrap: "wrap" }}>
                          <span style={{ fontSize: "16px", fontWeight: "700", color: "#182230" }}>
                            {selectedUser.firstName} {selectedUser.lastName}
                          </span>
                          {selectedUser.userCode && (
                            <span style={{ fontSize: "11px", fontFamily: "monospace", color: "#475467", backgroundColor: "#F2F4F7", padding: "2px 6px", borderRadius: "4px" }}>
                              {selectedUser.userCode}
                            </span>
                          )}
                          <span style={{ fontSize: "11px", fontWeight: "600", color: "#7C3AED", backgroundColor: "#F5F3FF", padding: "2px 8px", borderRadius: "999px" }}>
                            {selectedRole.label}
                          </span>
                        </div>
                        <div style={{ fontSize: "12px", color: "#667085", marginTop: "2px" }}>
                          {selectedUser.email} {selectedUser.phone ? `• ${selectedUser.phone}` : ""}
                        </div>
                      </div>
                    </div>

                    <div style={{ display: "flex", alignItems: "center", gap: "8px", flexWrap: "wrap", width: isMobile ? "100%" : "auto" }}>
                      <button
                        type="button"
                        onClick={handleSelectAll}
                        style={{
                          padding: "7px 12px",
                          borderRadius: "6px",
                          border: "1px solid #E4E7EC",
                          backgroundColor: "#FFFFFF",
                          color: "#344054",
                          fontSize: "12px",
                          fontWeight: "600",
                          cursor: "pointer",
                        }}
                      >
                        Select All
                      </button>
                      <button
                        type="button"
                        onClick={handleDeselectAll}
                        style={{
                          padding: "7px 12px",
                          borderRadius: "6px",
                          border: "1px solid #E4E7EC",
                          backgroundColor: "#FFFFFF",
                          color: "#344054",
                          fontSize: "12px",
                          fontWeight: "600",
                          cursor: "pointer",
                        }}
                      >
                        Clear All
                      </button>
                      {isMobileRoleSelected && (
                        <button
                          type="button"
                          onClick={handleResetToRoleDefaults}
                          style={{
                            display: "inline-flex",
                            alignItems: "center",
                            gap: "5px",
                            padding: "7px 12px",
                            borderRadius: "6px",
                            border: "1px solid #E4E7EC",
                            backgroundColor: "#F9FAFB",
                            color: "#344054",
                            fontSize: "12px",
                            fontWeight: "600",
                            cursor: "pointer",
                          }}
                        >
                          <RotateCcw style={{ width: "12px", height: "12px" }} />
                          <span>Role Defaults</span>
                        </button>
                      )}
                      {hasChanges && (
                        <button
                          type="button"
                          onClick={handleReset}
                          style={{
                            padding: "7px 12px",
                            borderRadius: "6px",
                            border: "1px solid #E4E7EC",
                            backgroundColor: "#FFFFFF",
                            color: "#667085",
                            fontSize: "12px",
                            fontWeight: "500",
                            cursor: "pointer",
                          }}
                        >
                          Undo
                        </button>
                      )}
                      <button
                        type="button"
                        onClick={handleSave}
                        disabled={saving}
                        style={{
                          display: "inline-flex",
                          alignItems: "center",
                          gap: "6px",
                          padding: "8px 18px",
                          borderRadius: "8px",
                          backgroundColor: "#175CD3",
                          color: "#FFFFFF",
                          border: "none",
                          fontSize: "13px",
                          fontWeight: "600",
                          cursor: saving ? "not-allowed" : "pointer",
                          opacity: saving ? 0.7 : 1,
                          boxShadow: "0 1px 2px rgba(16, 24, 40, 0.05)",
                          flex: isMobile ? 1 : "none",
                          justifyContent: "center",
                        }}
                      >
                        {saving ? (
                          <>
                            <RefreshCw style={{ width: "14px", height: "14px", animation: "spin 1s linear infinite" }} />
                            <span>Saving…</span>
                          </>
                        ) : (
                          <>
                            <Save style={{ width: "14px", height: "14px" }} />
                            <span>Save Permissions</span>
                          </>
                        )}
                      </button>
                    </div>
                  </div>

                  <div style={{ marginTop: "14px", paddingTop: "12px", borderTop: "1px solid #F2F4F7", display: "flex", alignItems: "center", justifyContent: "space-between", flexWrap: "wrap", gap: "8px" }}>
                    <div style={{ fontSize: "13px", color: "#344054" }}>
                      {isMobileRoleSelected ? (
                        <>
                          Active Mobile Permissions: <strong style={{ color: "#175CD3" }}>{permissions.length}</strong> of{" "}
                          <strong>{getAllMobilePermissionKeys(selectedUser.role).length}</strong> actions permitted
                        </>
                      ) : (
                        <>
                          Active Sidebar Access: <strong style={{ color: "#175CD3" }}>{permissions.length}</strong> of{" "}
                          <strong>{SUPERADMIN_ROUTES.length}</strong> modules permitted
                        </>
                      )}
                    </div>
                    {hasChanges && (
                      <span style={{ fontSize: "12px", color: "#B54708", fontWeight: "600", backgroundColor: "#FFFAEB", padding: "2px 8px", borderRadius: "4px" }}>
                        Unsaved changes
                      </span>
                    )}
                  </div>
                </div>

                {/* Permissions Grid: Mobile Tabs + Modules OR Super Manager Sidebar */}
                {isMobileRoleSelected ? (
                  <div style={{ display: "flex", flexDirection: "column", gap: "16px" }}>
                    {/* Bottom Bar Tab Icons Card */}
                    <div style={{
                      backgroundColor: "#FFFFFF",
                      border: "1px solid #E4E7EC",
                      borderRadius: "12px",
                      padding: isMobile ? "14px" : "20px",
                      boxShadow: "0 1px 3px rgba(16, 24, 40, 0.05)",
                    }}>
                      <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", flexWrap: "wrap", gap: "8px", marginBottom: "4px" }}>
                        <div style={{ fontSize: "14px", fontWeight: "700", color: "#182230" }}>
                          Bottom Bar Tab Icons
                        </div>
                        <span style={{ fontSize: "11px", fontWeight: "600", color: "#7C3AED", backgroundColor: "#F5F3FF", padding: "2px 8px", borderRadius: "999px" }}>
                          {mobileTabsForSelectedUser.filter(tab => permissions.includes(tab.key)).length} selected (max 5 shown on bar)
                        </span>
                      </div>
                      <div style={{ fontSize: "12px", color: "#667085", marginBottom: "14px" }}>
                        Choose which navigation tab icons appear in the mobile bottom bar for <strong>{selectedUser.firstName} {selectedUser.lastName}</strong>.
                      </div>

                      <div style={{
                        display: "grid",
                        gridTemplateColumns: isMobile ? "1fr" : "repeat(auto-fill, minmax(220px, 1fr))",
                        gap: "10px",
                      }}>
                        {mobileTabsForSelectedUser.map(tab => {
                          const Icon = ICON_MAP[tab.icon] || LayoutGrid;
                          const roleDefaults = new Set(ROLE_DEFAULT_PERMISSIONS[selectedUser.role] || []);
                          const isChecked = permissions.includes(tab.key);
                          const isDefault = roleDefaults.has(tab.key);
                          const isGrantedOverride = !isDefault && isChecked;
                          const isRevokedOverride = isDefault && !isChecked;

                          return (
                            <div
                              key={tab.key}
                              onClick={() => toggleTabPermission(tab)}
                              style={{
                                backgroundColor: isChecked ? "#F8FBFF" : isRevokedOverride ? "#FEF3F2" : "#FFFFFF",
                                border: `1.5px solid ${isChecked ? "#175CD3" : isRevokedOverride ? "#FDA29B" : "#E4E7EC"}`,
                                borderRadius: "10px",
                                padding: "10px 12px",
                                display: "flex",
                                alignItems: "center",
                                justifyContent: "space-between",
                                gap: "10px",
                                cursor: "pointer",
                                transition: "all 0.15s ease",
                              }}
                            >
                              <div style={{ display: "flex", alignItems: "center", gap: "10px", minWidth: 0 }}>
                                <div style={{
                                  width: "32px",
                                  height: "32px",
                                  borderRadius: "8px",
                                  backgroundColor: isChecked ? "#EFF8FF" : "#F2F4F7",
                                  color: isChecked ? "#175CD3" : "#667085",
                                  display: "flex",
                                  alignItems: "center",
                                  justifyContent: "center",
                                  flexShrink: 0,
                                }}>
                                  <Icon style={{ width: "16px", height: "16px" }} />
                                </div>
                                <div style={{ minWidth: 0 }}>
                                  <div style={{ display: "flex", alignItems: "center", gap: "5px" }}>
                                    <span style={{ fontSize: "13px", fontWeight: "600", color: isChecked ? "#182230" : "#475467" }}>
                                      {tab.title}
                                    </span>
                                    {isGrantedOverride && (
                                      <span style={{ fontSize: "10px", fontWeight: "700", color: "#175CD3" }}>+</span>
                                    )}
                                    {isRevokedOverride && (
                                      <span style={{ fontSize: "10px", fontWeight: "700", color: "#B42318" }}>−</span>
                                    )}
                                  </div>
                                  <div style={{ fontSize: "11px", color: "#98A2B3", whiteSpace: "nowrap", overflow: "hidden", textOverflow: "ellipsis" }}>
                                    {tab.description}
                                  </div>
                                </div>
                              </div>

                              <div
                                style={{
                                  width: "34px",
                                  height: "20px",
                                  borderRadius: "10px",
                                  backgroundColor: isChecked ? "#175CD3" : "#D0D5DD",
                                  position: "relative",
                                  flexShrink: 0,
                                }}
                              >
                                <div
                                  style={{
                                    width: "16px",
                                    height: "16px",
                                    borderRadius: "50%",
                                    backgroundColor: "#FFFFFF",
                                    position: "absolute",
                                    top: "2px",
                                    left: isChecked ? "16px" : "2px",
                                    transition: "left 0.2s",
                                    boxShadow: "0 1px 2px rgba(0,0,0,0.15)",
                                  }}
                                />
                              </div>
                            </div>
                          );
                        })}
                      </div>
                    </div>

                    {/* Mobile Modules Card */}
                    <div style={{
                      backgroundColor: "#FFFFFF",
                      border: "1px solid #E4E7EC",
                      borderRadius: "12px",
                      padding: isMobile ? "14px" : "20px",
                      boxShadow: "0 1px 3px rgba(16, 24, 40, 0.05)",
                    }}>
                      <div style={{ fontSize: "14px", fontWeight: "700", color: "#182230", marginBottom: "4px" }}>
                        Mobile App Module Permissions
                      </div>
                      <div style={{ fontSize: "12px", color: "#667085", marginBottom: "16px" }}>
                        Toggle specific actions for <strong>{selectedUser.firstName} {selectedUser.lastName}</strong> independently per module (View, Add, Edit, Delete, etc.).
                      </div>

                    <div style={{
                      display: "grid",
                      gridTemplateColumns: isMobile ? "1fr" : "repeat(auto-fill, minmax(320px, 1fr))",
                      gap: "12px",
                    }}>
                      {mobileModulesForSelectedUser.map(mod => {
                        const Icon = ICON_MAP[mod.icon] || LayoutGrid;
                        const roleDefaults = new Set(ROLE_DEFAULT_PERMISSIONS[selectedUser.role] || []);
                        const visibleActions = (mod.roleActions && mod.roleActions[selectedUser.role]) || mod.actions;
                        const activeActionCount = visibleActions.filter(a =>
                          permissions.includes(`${mod.key}.${a}`)
                        ).length;
                        const anyActive = activeActionCount > 0;

                        return (
                          <div
                            key={mod.key}
                            style={{
                              backgroundColor: anyActive ? "#F8FBFF" : "#FFFFFF",
                              border: `1.5px solid ${anyActive ? "#B2DDFF" : "#E4E7EC"}`,
                              borderRadius: "10px",
                              padding: "14px",
                              display: "flex",
                              flexDirection: "column",
                              gap: "12px",
                            }}
                          >
                            <div style={{ display: "flex", alignItems: "flex-start", justifyContent: "space-between", gap: "10px" }}>
                              <div style={{ display: "flex", alignItems: "center", gap: "10px", minWidth: 0 }}>
                                <div style={{
                                  width: "36px",
                                  height: "36px",
                                  borderRadius: "8px",
                                  backgroundColor: anyActive ? "#EFF8FF" : "#F2F4F7",
                                  color: anyActive ? "#175CD3" : "#667085",
                                  display: "flex",
                                  alignItems: "center",
                                  justifyContent: "center",
                                  flexShrink: 0,
                                }}>
                                  <Icon style={{ width: "18px", height: "18px" }} />
                                </div>
                                <div style={{ minWidth: 0 }}>
                                  <div style={{ display: "flex", alignItems: "center", gap: "6px", flexWrap: "wrap" }}>
                                    <span style={{ fontSize: "13px", fontWeight: "700", color: "#182230" }}>
                                      {mod.title}
                                    </span>
                                    {mod.bottomTab && (
                                      <span style={{ fontSize: "10px", fontWeight: "600", color: "#7C3AED", backgroundColor: "#F5F3FF", padding: "1px 6px", borderRadius: "999px" }}>
                                        Bottom Bar
                                      </span>
                                    )}
                                  </div>
                                  <div style={{ fontSize: "11px", color: "#667085", marginTop: "2px" }}>
                                    {mod.description}
                                  </div>
                                </div>
                              </div>

                              <span style={{ fontSize: "11px", fontWeight: "600", color: anyActive ? "#175CD3" : "#98A2B3", flexShrink: 0 }}>
                                {activeActionCount}/{visibleActions.length}
                              </span>
                            </div>

                            <div style={{ display: "flex", flexWrap: "wrap", gap: "6px" }}>
                              {visibleActions.map(action => {
                                const permKey = `${mod.key}.${action}`;
                                const isChecked = permissions.includes(permKey);
                                const isDefault = roleDefaults.has(permKey);
                                const isGrantedOverride = !isDefault && isChecked;
                                const isRevokedOverride = isDefault && !isChecked;

                                return (
                                  <button
                                    key={permKey}
                                    type="button"
                                    onClick={() => togglePermission(permKey)}
                                    style={{
                                      display: "inline-flex",
                                      alignItems: "center",
                                      gap: "5px",
                                      padding: "5px 10px",
                                      borderRadius: "999px",
                                      fontSize: "12px",
                                      fontWeight: "600",
                                      cursor: "pointer",
                                      border: isChecked
                                        ? "1px solid #175CD3"
                                        : isRevokedOverride
                                        ? "1px solid #FDA29B"
                                        : "1px solid #D0D5DD",
                                      backgroundColor: isChecked
                                        ? "#175CD3"
                                        : isRevokedOverride
                                        ? "#FEF3F2"
                                        : "#FFFFFF",
                                      color: isChecked
                                        ? "#FFFFFF"
                                        : isRevokedOverride
                                        ? "#B42318"
                                        : "#475467",
                                      transition: "all 0.15s ease",
                                    }}
                                  >
                                    {isChecked && <Check style={{ width: "12px", height: "12px" }} />}
                                    <span>{mod.actionLabels?.[action] || ACTION_LABELS[action] || action}</span>
                                    {isGrantedOverride && (
                                      <span style={{ fontSize: "10px", opacity: 0.9 }}>+</span>
                                    )}
                                    {isRevokedOverride && (
                                      <span style={{ fontSize: "10px" }}>−</span>
                                    )}
                                  </button>
                                );
                              })}
                            </div>
                          </div>
                        );
                      })}
                    </div>
                    </div>
                  </div>
                ) : (
                  <div style={{
                    backgroundColor: "#FFFFFF",
                    border: "1px solid #E4E7EC",
                    borderRadius: "12px",
                    padding: isMobile ? "14px" : "20px",
                    boxShadow: "0 1px 3px rgba(16, 24, 40, 0.05)",
                  }}>
                    <div style={{ fontSize: "14px", fontWeight: "700", color: "#182230", marginBottom: "4px" }}>
                      Sidebar Menu Permissions
                    </div>
                    <div style={{ fontSize: "12px", color: "#667085", marginBottom: "16px" }}>
                      Click any sidebar item to toggle access for <strong>{selectedUser.firstName} {selectedUser.lastName}</strong>.
                    </div>

                    <div style={{
                      display: "grid",
                      gridTemplateColumns: isMobile ? "1fr" : "repeat(auto-fill, minmax(260px, 1fr))",
                      gap: "12px",
                    }}>
                      {SUPERADMIN_ROUTES.map(item => {
                        const Icon = ICON_MAP[item.icon] || LayoutGrid;
                        const isChecked = permissions.includes(item.key);
                        const displayTitle = getModuleLabel(item, t);

                        return (
                          <div
                            key={item.key}
                            onClick={() => togglePermission(item.key)}
                            style={{
                              backgroundColor: isChecked ? "#F8FBFF" : "#FFFFFF",
                              border: `1.5px solid ${isChecked ? "#175CD3" : "#E4E7EC"}`,
                              borderRadius: "10px",
                              padding: "12px 14px",
                              display: "flex",
                              alignItems: "center",
                              justifyContent: "space-between",
                              gap: "12px",
                              cursor: "pointer",
                              boxShadow: isChecked ? "0 2px 5px rgba(23, 92, 211, 0.08)" : "none",
                              transition: "all 0.15s ease",
                            }}
                            onMouseEnter={e => {
                              if (!isChecked) e.currentTarget.style.borderColor = "#98A2B3";
                            }}
                            onMouseLeave={e => {
                              if (!isChecked) e.currentTarget.style.borderColor = "#E4E7EC";
                            }}
                          >
                            <div style={{ display: "flex", alignItems: "center", gap: "10px", minWidth: 0 }}>
                              <div style={{
                                width: "36px",
                                height: "36px",
                                borderRadius: "8px",
                                backgroundColor: isChecked ? "#EFF8FF" : "#F2F4F7",
                                color: isChecked ? "#175CD3" : "#667085",
                                display: "flex",
                                alignItems: "center",
                                justifyContent: "center",
                                flexShrink: 0,
                              }}>
                                <Icon style={{ width: "18px", height: "18px" }} />
                              </div>
                              <div style={{ minWidth: 0 }}>
                                <div style={{ fontSize: "13px", fontWeight: "600", color: isChecked ? "#182230" : "#475467", whiteSpace: "nowrap", overflow: "hidden", textOverflow: "ellipsis" }}>
                                  {displayTitle}
                                </div>
                                <div style={{ fontSize: "11px", color: "#98A2B3", fontFamily: "monospace", marginTop: "1px" }}>
                                  {item.path}
                                </div>
                              </div>
                            </div>

                            {/* Toggle Switch */}
                            <div
                              style={{
                                width: "38px",
                                height: "22px",
                                borderRadius: "11px",
                                backgroundColor: isChecked ? "#175CD3" : "#D0D5DD",
                                position: "relative",
                                transition: "background-color 0.2s",
                                flexShrink: 0,
                              }}
                            >
                              <div
                                style={{
                                  width: "18px",
                                  height: "18px",
                                  borderRadius: "50%",
                                  backgroundColor: "#FFFFFF",
                                  position: "absolute",
                                  top: "2px",
                                  left: isChecked ? "18px" : "2px",
                                  transition: "left 0.2s",
                                  boxShadow: "0 1px 3px rgba(0,0,0,0.15)",
                                }}
                              />
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  </div>
                )}

                {/* Bottom Action Bar if changes present */}
                {hasChanges && (
                  <div style={{
                    backgroundColor: "#EFF8FF",
                    border: "1px solid #B2DDFF",
                    borderRadius: "10px",
                    padding: "12px 18px",
                    display: "flex",
                    alignItems: "center",
                    justifyContent: "space-between",
                    gap: "12px",
                    flexWrap: "wrap",
                  }}>
                    <div style={{ fontSize: "13px", color: "#175CD3", fontWeight: "500" }}>
                      You have unsaved permission changes for <strong>{selectedUser.firstName} {selectedUser.lastName}</strong>.
                    </div>
                    <button
                      type="button"
                      onClick={handleSave}
                      disabled={saving}
                      style={{
                        padding: "8px 18px",
                        borderRadius: "6px",
                        backgroundColor: "#175CD3",
                        color: "#FFFFFF",
                        border: "none",
                        fontSize: "13px",
                        fontWeight: "600",
                        cursor: saving ? "not-allowed" : "pointer",
                        display: "flex",
                        alignItems: "center",
                        gap: "6px",
                      }}
                    >
                      {saving ? "Saving…" : "Save Now"}
                    </button>
                  </div>
                )}
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
