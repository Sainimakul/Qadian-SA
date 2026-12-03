"use client";

import React, { useState, useEffect, useCallback } from "react";
import { Bell, CheckCheck, ChevronLeft, ChevronRight } from "lucide-react";
import { toast } from "react-toastify";
import { notificationsApi } from "@/lib/api";

const PAGE_SIZE = 20;

export default function NotificationsPage() {
  const [notifications, setNotifications] = useState([]);
  const [loading, setLoading] = useState(false);
  const [page, setPage] = useState(1);
  const [total, setTotal] = useState(0);
  const [unreadCount, setUnreadCount] = useState(0);

  const totalPages = Math.max(1, Math.ceil(total / PAGE_SIZE));

  const fetchData = useCallback(() => {
    setLoading(true);
    notificationsApi.list({ limit: PAGE_SIZE, offset: (page - 1) * PAGE_SIZE })
      .then(res => {
        if (res?.success) {
          setNotifications(res.data?.notifications ?? []);
          setTotal(res.data?.total ?? 0);
          setUnreadCount(res.data?.unreadCount ?? 0);
        }
      })
      .catch(() => {})
      .finally(() => setLoading(false));
  }, [page]);

  useEffect(() => { fetchData(); }, [fetchData]);

  const handleMarkAll = async () => {
    try {
      const res = await notificationsApi.markAllRead();
      if (res?.success) { toast.success("All notifications marked as read"); fetchData(); }
      else toast.error(res?.message || "Failed");
    } catch { toast.error("Failed to mark all read"); }
  };

  const handleMarkOne = async (n) => {
    if (n.isRead) return;
    try {
      const res = await notificationsApi.markRead(n.id);
      if (res?.success) fetchData();
    } catch { /* ignore */ }
  };

  const fmt = (d) => d ? new Date(d).toLocaleString([], { month: "short", day: "numeric", year: "numeric", hour: "2-digit", minute: "2-digit" }) : "";

  return (
    <div style={{ padding: 24, maxWidth: 900, margin: "0 auto" }}>
      <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", marginBottom: 20 }}>
        <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
          <Bell size={24} color="#0A2342" />
          <h1 style={{ fontSize: 22, fontWeight: 700, color: "#0A2342" }}>Notifications</h1>
          {unreadCount > 0 && (
            <span style={{ fontSize: 12, fontWeight: 700, background: "#EFF8FF", color: "#0957D0", borderRadius: 999, padding: "3px 10px" }}>
              {unreadCount} new
            </span>
          )}
        </div>
        {unreadCount > 0 && (
          <button onClick={handleMarkAll} style={{ display: "flex", alignItems: "center", gap: 6, background: "#fff", color: "#0A2342", border: "1px solid #D0D5DD", borderRadius: 8, padding: "8px 14px", fontSize: 13, fontWeight: 600, cursor: "pointer" }}>
            <CheckCheck size={15} /> Mark all read
          </button>
        )}
      </div>

      <div style={{ background: "#fff", borderRadius: 14, border: "1px solid #E4E7EC", overflow: "hidden" }}>
        {loading ? (
          <div style={{ padding: 48, textAlign: "center", color: "#94A3B8", fontSize: 13 }}>Loading…</div>
        ) : notifications.length === 0 ? (
          <div style={{ padding: 56, textAlign: "center" }}>
            <Bell style={{ width: 32, height: 32, color: "#D0D5DD", margin: "0 auto 10px", display: "block" }} />
            <div style={{ fontSize: 14, color: "#98A2B3" }}>No notifications yet</div>
          </div>
        ) : notifications.map((n, i) => (
          <div
            key={n.id || i}
            onClick={() => handleMarkOne(n)}
            style={{ display: "flex", gap: 12, padding: "14px 20px", borderBottom: i < notifications.length - 1 ? "1px solid #F2F4F7" : "none", alignItems: "flex-start", cursor: n.isRead ? "default" : "pointer", background: n.isRead ? "#fff" : "#FAFCFF" }}
          >
            <span style={{ width: 9, height: 9, borderRadius: "50%", background: n.isRead ? "#D0D5DD" : "#0957D0", marginTop: 5, flexShrink: 0, display: "inline-block" }} />
            <div style={{ flex: 1, minWidth: 0 }}>
              <div style={{ fontSize: 14, fontWeight: n.isRead ? 400 : 600, color: "#182230" }}>{n.title || n.message || "Notification"}</div>
              {n.body && <div style={{ fontSize: 12.5, color: "#667085", marginTop: 2 }}>{n.body}</div>}
              <div style={{ fontSize: 11, color: "#98A2B3", marginTop: 4 }}>{fmt(n.createdAt)}</div>
            </div>
          </div>
        ))}
      </div>

      {/* Pagination */}
      {total > 0 && (
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginTop: 16 }}>
          <span style={{ fontSize: 12, color: "#64748B" }}>{total} total</span>
          <div style={{ display: "flex", gap: 8, alignItems: "center" }}>
            <button disabled={page <= 1 || loading} onClick={() => setPage(p => p - 1)} style={{ display: "flex", alignItems: "center", gap: 4, padding: "7px 12px", border: "1px solid #E2E8F0", borderRadius: 8, background: "#fff", fontSize: 12, fontWeight: 600, color: "#344054", cursor: page <= 1 ? "not-allowed" : "pointer", opacity: page <= 1 ? 0.5 : 1 }}>
              <ChevronLeft size={14} /> Prev
            </button>
            <span style={{ fontSize: 12, color: "#64748B" }}>Page {page} / {totalPages}</span>
            <button disabled={page >= totalPages || loading} onClick={() => setPage(p => p + 1)} style={{ display: "flex", alignItems: "center", gap: 4, padding: "7px 12px", border: "1px solid #E2E8F0", borderRadius: 8, background: "#fff", fontSize: 12, fontWeight: 600, color: "#344054", cursor: page >= totalPages ? "not-allowed" : "pointer", opacity: page >= totalPages ? 0.5 : 1 }}>
              Next <ChevronRight size={14} />
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
