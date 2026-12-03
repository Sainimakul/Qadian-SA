"use client";

import React, { useState, useEffect, useRef, useCallback } from "react";
import { useRouter } from "next/navigation";
import { useSelector } from "react-redux";
import { useLanguage } from "@/context/LanguageContext";
import { useLayout } from "@/context/LayoutContext";
import { Search, Bell, ChevronDown, Languages, Edit3, CheckCircle, XCircle, BellOff, Menu, LifeBuoy, ClipboardList, Clock, Package, Shield, Calendar, Megaphone, ChevronRight as ChevronRightIcon } from "lucide-react";
import { notificationsApi } from "@/lib/api";
import { CONSTITUENCY } from "@/config/constituency";

function timeAgo(dateStr, t) {
  const diff = Date.now() - new Date(dateStr).getTime();
  const mins  = Math.floor(diff / 60000);
  if (mins < 1)  return t("notifications.justNow")  || "Just now";
  if (mins < 60) return (t("notifications.minsAgo")  || "{n}m ago").replace("{n}", mins);
  const hrs = Math.floor(mins / 60);
  if (hrs < 24)  return (t("notifications.hoursAgo") || "{n}h ago").replace("{n}", hrs);
  return (t("notifications.daysAgo") || "{n}d ago").replace("{n}", Math.floor(hrs / 24));
}

function NotifIcon({ type }) {
  const base = { width: 32, height: 32, borderRadius: "8px", display: "flex", alignItems: "center", justifyContent: "center", flexShrink: 0 };
  if (type === "correction_request_submitted")
    return <div style={{ ...base, backgroundColor: "#EFF4FF" }}><Edit3 style={{ width: 15, height: 15, color: "#175CD3" }} /></div>;
  if (type === "correction_request_approved")
    return <div style={{ ...base, backgroundColor: "#F0FDF4" }}><CheckCircle style={{ width: 15, height: 15, color: "#16A34A" }} /></div>;
  if (type === "correction_request_rejected")
    return <div style={{ ...base, backgroundColor: "#FFF1F3" }}><XCircle style={{ width: 15, height: 15, color: "#D92D20" }} /></div>;
  if (type?.startsWith("grievance_"))
    return <div style={{ ...base, backgroundColor: "#FEF3F2" }}><LifeBuoy style={{ width: 15, height: 15, color: "#D92D20" }} /></div>;
  if (type?.startsWith("task_"))
    return <div style={{ ...base, backgroundColor: "#F0FDF4" }}><ClipboardList style={{ width: 15, height: 15, color: "#16A34A" }} /></div>;
  if (type?.startsWith("timesheet_"))
    return <div style={{ ...base, backgroundColor: "#FFF7ED" }}><Clock style={{ width: 15, height: 15, color: "#EA580C" }} /></div>;
  if (type?.startsWith("inventory_"))
    return <div style={{ ...base, backgroundColor: "#F5F3FF" }}><Package style={{ width: 15, height: 15, color: "#7C3AED" }} /></div>;
  if (type?.startsWith("asset_"))
    return <div style={{ ...base, backgroundColor: "#FEF3F2" }}><Shield style={{ width: 15, height: 15, color: "#D92D20" }} /></div>;
  if (type?.startsWith("meeting_"))
    return <div style={{ ...base, backgroundColor: "#EFF4FF" }}><Calendar style={{ width: 15, height: 15, color: "#175CD3" }} /></div>;
  if (type === "special_notification")
    return <div style={{ ...base, backgroundColor: "#F5F3FF" }}><Megaphone style={{ width: 15, height: 15, color: "#7C3AED" }} /></div>;
  return <div style={{ ...base, backgroundColor: "#F2F4F7" }}><Bell style={{ width: 15, height: 15, color: "#667085" }} /></div>;
}

function notifRoute(n) {
  const { type, entityType, entityId } = n;
  if (type === "special_notification")            return `/SuperAdmin/special-notifications`;
  if (entityType === "grievance" && entityId) return `/SuperAdmin/grievances?selectedId=${entityId}`;
  if (type?.startsWith("task_")      && entityId) return `/SuperAdmin/tasks`;
  if (type?.startsWith("timesheet_") && entityId) return `/SuperAdmin/timesheets`;
  if (type?.startsWith("inventory_"))             return `/SuperAdmin/inventory`;
  if (type?.startsWith("asset_"))                 return `/SuperAdmin/assets`;
  if (type?.startsWith("meeting_")   && entityId) return `/SuperAdmin/meetings`;
  if (type?.startsWith("correction_"))            return `/SuperAdmin/voters`;
  return null;
}

export function Header() {
  const router = useRouter();
  const { user } = useSelector(s => s.auth);
  const { t, langCode, switchLanguage, languageList } = useLanguage();
  const { toggleSidebar, isMobile } = useLayout();

  const [langOpen,      setLangOpen]      = useState(false);
  const [notifOpen,     setNotifOpen]     = useState(false);
  const [unreadCount,   setUnreadCount]   = useState(0);
  const [notifications, setNotifications] = useState([]);
  const [notifLoading,  setNotifLoading]  = useState(false);
  const [notifHasMore,  setNotifHasMore]  = useState(false);
  const [notifLoadingMore, setNotifLoadingMore] = useState(false);

  const notifRef = useRef(null);
  const langRef  = useRef(null);

  const currentLang  = languageList?.find(l => l.code === langCode)?.label || "English";
  const initials     = user?.fullName
    ? user.fullName.split(" ").map(w => w[0]).join("").slice(0, 2).toUpperCase()
    : "SA";
  const displayName  = user?.fullName || "Super Admin";
  const roleMap      = { superadmin: "Super Admin", super_manager: "Super Manager", manager: "Manager", volunteer: "Volunteer" };
  const displayRole  = roleMap[user?.role] ?? (user?.role || "Super Admin");

  // Poll unread count on mount and every 60s
  const fetchUnread = useCallback(() => {
    notificationsApi.unreadCount().then(res => {
      if (res?.success) setUnreadCount(res.data?.count ?? 0);
    }).catch(() => {});
  }, []);

  useEffect(() => {
    fetchUnread();
    const interval = setInterval(fetchUnread, 60000);
    return () => clearInterval(interval);
  }, [fetchUnread]);

  // When dropdown opens: fetch list then mark all read
  useEffect(() => {
    if (!notifOpen) return;
    setNotifLoading(true);
    notificationsApi.list().then(res => {
      if (res?.success) {
        setNotifications(res.data?.notifications ?? []);
        setNotifHasMore(res.data?.hasMore ?? false);
        setUnreadCount(0);
        notificationsApi.markAllRead().catch(() => {});
      }
    }).catch(() => {}).finally(() => setNotifLoading(false));
  }, [notifOpen]);

  const loadMoreNotifs = () => {
    if (notifLoadingMore) return;
    setNotifLoadingMore(true);
    notificationsApi.list({ offset: notifications.length }).then(res => {
      if (res?.success) {
        setNotifications(prev => [...prev, ...(res.data?.notifications ?? [])]);
        setNotifHasMore(res.data?.hasMore ?? false);
      }
    }).catch(() => {}).finally(() => setNotifLoadingMore(false));
  };

  // Close dropdowns on outside click
  useEffect(() => {
    function onClickOutside(e) {
      if (notifRef.current && !notifRef.current.contains(e.target)) setNotifOpen(false);
      if (langRef.current  && !langRef.current.contains(e.target))  setLangOpen(false);
    }
    document.addEventListener("mousedown", onClickOutside);
    return () => document.removeEventListener("mousedown", onClickOutside);
  }, []);

  const badgeLabel = unreadCount > 9 ? "9+" : String(unreadCount);

  return (
    <header style={{ height: "56px", backgroundColor: "#FFFFFF", borderBottom: "1px solid #E4E7EC", display: "flex", alignItems: "center", gap: isMobile ? "8px" : "16px", padding: isMobile ? "0 12px" : "0 20px", flexShrink: 0, position: "sticky", top: 0, zIndex: 30 }}>

      {/* Hamburger button on mobile */}
      {isMobile && (
        <button
          onClick={toggleSidebar}
          style={{
            border: "1px solid #E4E7EC",
            background: "#F7F9FC",
            borderRadius: "8px",
            width: "36px",
            height: "36px",
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            cursor: "pointer",
            color: "#182230",
            flexShrink: 0,
          }}
          aria-label="Toggle navigation menu"
        >
          <Menu style={{ width: "18px", height: "18px" }} />
        </button>
      )}

      {/* Constituency name — desktop only */}
      {!isMobile && (
        <div style={{ display: "flex", flexDirection: "column", flexShrink: 0, lineHeight: 1.2 }}>
          <span style={{ fontSize: "13px", fontWeight: "700", color: "#182230", whiteSpace: "nowrap" }}>
            {t("superAdminDash.title") || CONSTITUENCY.en.fullName}
          </span>
          <span style={{ fontSize: "11px", color: "#667085", whiteSpace: "nowrap" }}>
            {t("superAdminDash.subtitle") || "Super Admin Dashboard"}
          </span>
        </div>
      )}

      {/* Search */}
      <div style={{ flex: 1, maxWidth: isMobile ? "180px" : "420px" }}>
        <div style={{ display: "flex", alignItems: "center", gap: "8px", height: "36px", backgroundColor: "#F7F9FC", border: "1px solid #E4E7EC", borderRadius: "8px", padding: "0 10px" }}>
          <Search style={{ width: "15px", height: "15px", color: "#98A2B3", flexShrink: 0 }} />
          <input type="text" placeholder={isMobile ? (t("common.search") || "Search…") : (t("common.searchPlaceholder") || "Search authorized records and modules")} style={{ flex: 1, border: "none", background: "none", outline: "none", fontSize: "13px", color: "#667085", minWidth: 0 }} />
          {!isMobile && (
            <div style={{ display: "flex", alignItems: "center", gap: "2px", flexShrink: 0 }}>
              <kbd style={{ fontSize: "10px", color: "#98A2B3", background: "#EDEFF3", border: "1px solid #D0D5DD", borderRadius: "4px", padding: "1px 5px", fontFamily: "monospace" }}>⌘</kbd>
              <kbd style={{ fontSize: "10px", color: "#98A2B3", background: "#EDEFF3", border: "1px solid #D0D5DD", borderRadius: "4px", padding: "1px 5px", fontFamily: "monospace" }}>K</kbd>
            </div>
          )}
        </div>
      </div>

      {/* Right controls */}
      <div style={{ marginLeft: "auto", display: "flex", alignItems: "center", gap: "4px" }}>

        {/* Language */}
        <div ref={langRef} style={{ position: "relative" }}>
          <button
            onClick={() => { setLangOpen(p => !p); setNotifOpen(false); }}
            style={{ display: "flex", alignItems: "center", gap: "6px", height: "36px", padding: isMobile ? "0 6px" : "0 10px", borderRadius: "8px", border: "none", backgroundColor: "transparent", cursor: "pointer", fontSize: "13px", color: "#182230" }}
          >
            <Languages style={{ width: "15px", height: "15px", color: "#667085" }} />
            {!isMobile && <span>{currentLang}</span>}
            <ChevronDown style={{ width: "13px", height: "13px", color: "#98A2B3" }} />
          </button>
          {langOpen && (
            <div style={{ position: "absolute", right: 0, top: "calc(100% + 4px)", backgroundColor: "#FFFFFF", border: "1px solid #E4E7EC", borderRadius: "8px", boxShadow: "0 4px 16px rgba(0,0,0,0.1)", zIndex: 50, minWidth: "140px", overflow: "hidden" }}>
              {languageList?.map(l => (
                <button key={l.code} onClick={() => { switchLanguage(l.code); setLangOpen(false); }}
                  style={{ display: "block", width: "100%", textAlign: "left", padding: "8px 14px", fontSize: "13px", color: "#182230", backgroundColor: langCode === l.code ? "#F2F4F7" : "transparent", fontWeight: langCode === l.code ? "600" : "400", border: "none", cursor: "pointer" }}>
                  {l.label}
                </button>
              ))}
            </div>
          )}
        </div>

        {/* Notifications bell */}
        <div ref={notifRef} style={{ position: "relative" }}>
          <button
            onClick={() => { setNotifOpen(p => !p); setLangOpen(false); }}
            style={{ position: "relative", display: "flex", alignItems: "center", justifyContent: "center", width: "36px", height: "36px", borderRadius: "8px", border: "none", backgroundColor: notifOpen ? "#F2F4F7" : "transparent", cursor: "pointer", color: "#667085" }}
          >
            <Bell style={{ width: "18px", height: "18px" }} />
            {unreadCount > 0 && (
              <span style={{ position: "absolute", top: "4px", right: "4px", minWidth: "16px", height: "16px", borderRadius: "8px", backgroundColor: "#021A32", color: "#FFFFFF", fontSize: "10px", fontWeight: "700", display: "flex", alignItems: "center", justifyContent: "center", padding: "0 4px", lineHeight: 1 }}>
                {badgeLabel}
              </span>
            )}
          </button>

          {/* Dropdown panel */}
          {notifOpen && (
            <div style={{ position: "absolute", right: isMobile ? "-40px" : "0", top: "calc(100% + 8px)", width: isMobile ? "300px" : "360px", maxHeight: "480px", backgroundColor: "#FFFFFF", border: "1px solid #E4E7EC", borderRadius: "12px", boxShadow: "0 8px 32px rgba(0,0,0,0.12)", zIndex: 50, display: "flex", flexDirection: "column", overflow: "hidden" }}>

              {/* Panel header */}
              <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", padding: "14px 16px 10px", borderBottom: "1px solid #F2F4F7", flexShrink: 0 }}>
                <span style={{ fontSize: "14px", fontWeight: "700", color: "#101828" }}>{t("notifications.title") || "Notifications"}</span>
              </div>

              {/* List */}
              <div style={{ overflowY: "auto", flex: 1, maxHeight: 400 }}>
                {notifLoading ? (
                  <div style={{ padding: "32px 16px", textAlign: "center", fontSize: "13px", color: "#98A2B3" }}>Loading…</div>
                ) : notifications.length === 0 ? (
                  <div style={{ padding: "40px 16px", textAlign: "center" }}>
                    <BellOff style={{ width: 28, height: 28, color: "#D0D5DD", margin: "0 auto 8px" }} />
                    <p style={{ fontSize: "13px", color: "#98A2B3", margin: 0 }}>{t("notifications.empty") || "No notifications"}</p>
                  </div>
                ) : (
                  notifications.map(n => {
                    const route = notifRoute(n);
                    return (
                      <div
                        key={n.id}
                        onClick={() => { if (route) { router.push(route); setNotifOpen(false); } }}
                        style={{
                          display: "flex",
                          alignItems: "flex-start",
                          gap: "12px",
                          padding: "12px 16px",
                          backgroundColor: n.isRead ? "#FFFFFF" : "#F9FAFB",
                          borderBottom: "1px solid #F2F4F7",
                          cursor: route ? "pointer" : "default",
                          transition: "background-color 0.15s",
                        }}
                        onMouseEnter={e => { if (route) e.currentTarget.style.backgroundColor = "#F2F4F7"; }}
                        onMouseLeave={e => { if (route) e.currentTarget.style.backgroundColor = n.isRead ? "#FFFFFF" : "#F9FAFB"; }}
                      >
                        <div style={{ width: "6px", height: "6px", borderRadius: "50%", backgroundColor: n.isRead ? "transparent" : "#175CD3", marginTop: "5px", flexShrink: 0 }} />
                        <NotifIcon type={n.type} />
                        <div style={{ flex: 1, minWidth: 0 }}>
                          <p style={{ margin: 0, fontSize: "13px", fontWeight: "600", color: "#182230", lineHeight: "1.3" }}>{n.title}</p>
                          {n.body && <p style={{ margin: "2px 0 0", fontSize: "12px", color: "#667085", lineHeight: "1.4" }}>{n.body}</p>}
                          <p style={{ margin: "4px 0 0", fontSize: "11px", color: "#98A2B3" }}>{timeAgo(n.createdAt, t)}</p>
                        </div>
                        {route && <ChevronRightIcon style={{ width: 13, height: 13, color: "#CBD5E1", flexShrink: 0, marginTop: 4 }} />}
                      </div>
                    );
                  })
                )}
              </div>
              {notifHasMore && (
                <div style={{ padding: "10px 16px", borderTop: "1px solid #F2F4F7", textAlign: "center" }}>
                  <button onClick={loadMoreNotifs} disabled={notifLoadingMore}
                    style={{ fontSize: "12px", color: "#175CD3", fontWeight: 600, background: "none", border: "none", cursor: "pointer", padding: "4px 0", opacity: notifLoadingMore ? 0.6 : 1 }}>
                    {notifLoadingMore ? "Loading…" : (t("notifications.loadMore") || "Load more")}
                  </button>
                </div>
              )}
            </div>
          )}
        </div>

        {/* Divider */}
        <div style={{ width: "1px", height: "24px", backgroundColor: "#E4E7EC", margin: "0 4px" }} />

        {/* User avatar + name */}
        <div style={{ display: "flex", alignItems: "center", gap: "10px", padding: "0 4px" }}>
          <div style={{ width: "34px", height: "34px", borderRadius: "8px", backgroundColor: "#021A32", display: "flex", alignItems: "center", justifyContent: "center", fontSize: "13px", fontWeight: "700", color: "#FFFFFF", flexShrink: 0 }}>
            {initials}
          </div>
          {!isMobile && (
            <div style={{ textAlign: "left" }}>
              <div style={{ fontSize: "13px", fontWeight: "600", color: "#182230", lineHeight: "1.15" }}>{displayName}</div>
              <div style={{ fontSize: "11px", color: "#667085", lineHeight: "1.2" }}>{displayRole}</div>
            </div>
          )}
        </div>
      </div>
    </header>
  );
}

export default Header;
