"use client";

import React, { useEffect } from "react";
import { usePathname, useRouter } from "next/navigation";
import { useSelector, useDispatch } from "react-redux";
import Sidebar from "@/components/layout/Sidebar";
import Header from "@/components/layout/Header";
import { LayoutContextProvider } from "@/context/LayoutContext";
import { loginSuccess } from "@/store/Slices/authSlice";
import { tokenStorage } from "@/storage/tokenStorage";
import { checkRoutePermission, getFirstPermittedRoute } from "@/services/sidebarConfig";

export default function SuperAdminLayout({ children }) {
  const router = useRouter();
  const pathname = usePathname();
  const dispatch = useDispatch();
  const { user } = useSelector(state => state.auth);

  useEffect(() => {
    if (!user) {
      const saved = tokenStorage.getUser();
      const token = tokenStorage.getToken();
      if (saved && token) {
        dispatch(loginSuccess({ token, user: saved }));
      }
    }
  }, [user, dispatch]);

  useEffect(() => {
    if (user && user.role === "calling_team") {
      router.push("/CallingTeam/Dashboard");
      return;
    }
  }, [user, router]);

  const currentUser = user || (typeof window !== "undefined" ? tokenStorage.getUser() : null);
  const hasPermission = checkRoutePermission(pathname, currentUser);

  // If user does not have permission for the requested page, redirect them to their first permitted sidebar option
  useEffect(() => {
    if (currentUser && !hasPermission) {
      const firstAllowed = getFirstPermittedRoute(currentUser);
      if (firstAllowed && pathname !== firstAllowed) {
        router.replace(firstAllowed);
      }
    }
  }, [currentUser, hasPermission, pathname, router]);

  if (user && user.role === "calling_team") {
    return (
      <div style={{ display: "flex", alignItems: "center", justifyContent: "center", minHeight: "100vh", backgroundColor: "#F9FAFB" }}>
        <div style={{ textAlign: "center", color: "#667085" }}>Redirecting to your portal...</div>
      </div>
    );
  }

  return (
    <LayoutContextProvider role="superadmin" isSuperAdmin={true}>
      <div style={{ display: "flex", height: "100vh", overflow: "hidden", backgroundColor: "#F7F9FC" }}>
        <Sidebar />
        <div style={{ flex: 1, display: "flex", flexDirection: "column", overflow: "hidden", minWidth: 0 }}>
          <Header />
          <main style={{ flex: 1, overflowY: "auto", padding: "0" }} className="hide-scrollbar">
            {hasPermission ? children : (
              <div style={{ flex: 1, height: "100%", minHeight: "100%", width: "100%", backgroundColor: "#F7F9FC" }} />
            )}
          </main>
        </div>
      </div>
    </LayoutContextProvider>
  );
}
