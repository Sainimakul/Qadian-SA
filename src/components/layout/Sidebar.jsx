"use client";

import React from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useLanguage } from "@/context/LanguageContext";
import { useTheme } from "@/context/ThemeContext";
import { useLayout } from "@/context/LayoutContext";
import { useSelector, useDispatch } from "react-redux";
import { logout } from "@/store/Slices/authSlice";
import { tokenStorage } from "@/storage/tokenStorage";
import { LayoutGrid, MapPin, Users, FileText, Settings, LogOut, Clock, CalendarDays, ClipboardList, Vote, Package, LifeBuoy, Building2, ClipboardCheck, X, BellPlus, MessageSquare, HeartHandshake, Mail, UserCheck, ShieldCheck, FileSpreadsheet, Contact } from "lucide-react";
import { CONSTITUENCY } from "@/config/constituency";
import { SUPERADMIN_ROUTES } from "@/services/sidebarConfig";

const BG          = "#021A32";
const ACTIVE_BG   = "#0D2540";
const HOVER_BG    = "#0A1E2E";
const TEXT        = "#98A2B3";
const TEXT_ACTIVE = "#FFFFFF";
const BORDER      = "#0D2540";

const ICON_MAP = { LayoutGrid, MapPin, Users, FileText, Clock, CalendarDays, ClipboardList, Vote, Package, LifeBuoy, Building2, ClipboardCheck, BellPlus, MessageSquare, HeartHandshake, Mail, UserCheck, ShieldCheck, FileSpreadsheet, Contact };

export function Sidebar() {
  const pathname  = usePathname();
  const router    = useRouter();
  const dispatch  = useDispatch();
  const { t }     = useLanguage();
  const { theme } = useTheme();
  const { sidebarOpen, isMobile, closeSidebar } = useLayout();
  const { user }  = useSelector(state => state.auth);

  const currentUser = user || (typeof window !== "undefined" ? tokenStorage.getUser() : null);

  const visibleRoutes = SUPERADMIN_ROUTES.filter(route => {
    if (!currentUser || currentUser.role === "superadmin") return true;
    if (currentUser.role === "super_manager") {
      if (route.superAdminOnly) return false;
      const perms = Array.isArray(currentUser.permissions) ? currentUser.permissions : [];
      return perms.includes(route.key);
    }
    return !route.superAdminOnly;
  });

  const handleLogout = () => {
    tokenStorage.clearTokens();
    dispatch(logout());
    router.push("/login");
  };

  const isActive = (path) => pathname === path || pathname.startsWith(path + "/");

  const navItemStyle = (active) => ({
    display: "flex",
    alignItems: "center",
    gap: "10px",
    padding: "10px 12px",
    borderRadius: "8px",
    textDecoration: "none",
    backgroundColor: active ? ACTIVE_BG : "transparent",
    color: active ? TEXT_ACTIVE : TEXT,
    fontSize: "14px",
    fontWeight: active ? "600" : "400",
    transition: "background-color 0.15s",
    marginBottom: "2px",
  });

  return (
    <>
      {/* ── Mobile backdrop overlay ── */}
      {isMobile && sidebarOpen && (
        <div
          onClick={closeSidebar}
          style={{
            position: "fixed",
            inset: 0,
            backgroundColor: "rgba(0, 0, 0, 0.6)",
            backdropFilter: "blur(2px)",
            zIndex: 49,
          }}
        />
      )}

      <aside
        className="hide-scrollbar"
        style={{
          width: "260px",
          flexShrink: 0,
          backgroundColor: BG,
          display: "flex",
          flexDirection: "column",
          borderRight: `1px solid ${BORDER}`,
          height: "100vh",
          position: isMobile ? "fixed" : "sticky",
          top: 0,
          left: 0,
          bottom: 0,
          zIndex: isMobile ? 50 : 20,
          overflowY: "auto",
          transform: isMobile ? (sidebarOpen ? "translateX(0)" : "translateX(-100%)") : "none",
          transition: isMobile ? "transform 0.25s cubic-bezier(0.4, 0, 0.2, 1)" : "none",
          boxShadow: isMobile && sidebarOpen ? "8px 0 24px rgba(0,0,0,0.35)" : "none",
        }}
      >
        {/* ── Brand ── */}
        <div style={{ padding: "18px 18px", borderBottom: `1px solid ${BORDER}`, display: "flex", alignItems: "center", justifyContent: "space-between" }}>
          <Link
            href="/SuperAdmin/Dashboard"
            onClick={() => { if (isMobile) closeSidebar(); }}
            style={{ display: "flex", alignItems: "center", gap: "12px", textDecoration: "none", minWidth: 0, flex: 1 }}
          >
            <div style={{ width: "40px", height: "40px", borderRadius: "10px", overflow: "hidden", flexShrink: 0, backgroundColor: CONSTITUENCY.partyLogo ? "#FFFFFF" : "#E8A820" }}>
              <img src={CONSTITUENCY.partyLogo || theme?.logo?.image} alt={theme?.logo?.text || CONSTITUENCY.en.name} style={{ width: "100%", height: "100%", objectFit: "contain" }} onError={e => { e.currentTarget.style.display = "none"; }} />
            </div>
            <div style={{ minWidth: 0, flex: 1 }}>
              <div style={{ fontSize: "15px", fontWeight: "700", color: "#FFFFFF", lineHeight: "1.2" }}>{theme?.logo?.text || CONSTITUENCY.en.name}</div>
              <div style={{ fontSize: "11px", color: TEXT, lineHeight: "1.4", marginTop: "1px", whiteSpace: "nowrap", overflow: "hidden", textOverflow: "ellipsis" }}>Constituency Management</div>
            </div>
          </Link>

          {/* Close button on mobile */}
          {isMobile && (
            <button
              onClick={closeSidebar}
              style={{
                border: "none",
                background: "rgba(255, 255, 255, 0.1)",
                borderRadius: "8px",
                padding: "6px",
                color: "#FFFFFF",
                cursor: "pointer",
                display: "flex",
                alignItems: "center",
                justifyContent: "center",
                flexShrink: 0,
                marginLeft: "8px",
              }}
              aria-label="Close sidebar"
            >
              <X style={{ width: "18px", height: "18px" }} />
            </button>
          )}
        </div>

        {/* ── Navigation ── */}
        <div style={{ padding: "20px 16px", flex: 1 }}>
          <div style={{ fontSize: "10px", fontWeight: "700", letterSpacing: "0.1em", textTransform: "uppercase", color: TEXT, marginBottom: "12px", paddingLeft: "10px", opacity: 0.6 }}>
            {t("nav.administration")}
          </div>

          {visibleRoutes.map(route => {
            const Icon   = ICON_MAP[route.icon] || LayoutGrid;
            const active = isActive(route.path);
            const translated = t(route.label);
            const labelText = (translated && translated !== route.label)
              ? translated
              : (route.title || route.label);
            return (
              <Link
                key={route.key}
                href={route.path}
                onClick={() => { if (isMobile) closeSidebar(); }}
                style={navItemStyle(active)}
                onMouseEnter={e => { if (!active) e.currentTarget.style.backgroundColor = HOVER_BG; }}
                onMouseLeave={e => { if (!active) e.currentTarget.style.backgroundColor = "transparent"; }}
              >
                <Icon style={{ width: "16px", height: "16px", flexShrink: 0 }} />
                <span>{labelText}</span>
              </Link>
            );
          })}
        </div>

        {/* ── Footer ── */}
        <div style={{ padding: "12px 16px", borderTop: `1px solid ${BORDER}` }}>
          {/* <Link
            href="/SuperAdmin/settings"
            onClick={() => { if (isMobile) closeSidebar(); }}
            style={navItemStyle(isActive("/SuperAdmin/settings"))}
            onMouseEnter={e => e.currentTarget.style.backgroundColor = HOVER_BG}
            onMouseLeave={e => e.currentTarget.style.backgroundColor = isActive("/SuperAdmin/settings") ? ACTIVE_BG : "transparent"}
          >
            <Settings style={{ width: "16px", height: "16px", flexShrink: 0 }} />
            <span>{t("nav.settings")}</span>
          </Link> */}

          <button
            onClick={handleLogout}
            style={{ display: "flex", alignItems: "center", gap: "10px", width: "100%", padding: "10px 12px", borderRadius: "8px", border: "none", backgroundColor: "transparent", cursor: "pointer", color: "#D92D20", fontSize: "14px", marginBottom: "2px" }}
            onMouseEnter={e => e.currentTarget.style.backgroundColor = "rgba(217,45,32,0.12)"}
            onMouseLeave={e => e.currentTarget.style.backgroundColor = "transparent"}
          >
            <LogOut style={{ width: "16px", height: "16px", flexShrink: 0 }} />
            <span>{t("nav.logout")}</span>
          </button>
        </div>
      </aside>
    </>
  );
}

export default Sidebar;
