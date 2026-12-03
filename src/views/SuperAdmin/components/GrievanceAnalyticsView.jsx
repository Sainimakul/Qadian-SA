"use client";

import React, { useState, useEffect } from "react";
import { useLanguage } from "@/context/LanguageContext";
import { grievancesApi } from "@/lib/api";
import { BarChart3, AlertOctagon, CheckCircle2, Star, TrendingUp, RefreshCw } from "lucide-react";

export default function GrievanceAnalyticsView() {
  const { t } = useLanguage();
  const [stats, setStats] = useState(null);
  const [loading, setLoading] = useState(true);

  const fetchStats = async () => {
    try {
      setLoading(true);
      const res = await grievancesApi.aggregate();
      if (res?.success && res?.data) {
        setStats(res.data);
      }
    } catch (err) {
      console.error("Failed to load aggregate statistics:", err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchStats();
  }, []);

  if (loading) {
    return (
      <div style={{ padding: "60px", textAlign: "center", color: "#667085" }}>
        <RefreshCw style={{ width: "24px", height: "24px", animation: "spin 1s linear infinite", margin: "0 auto 10px" }} />
        <p>{t("grievances.loadingAnalytics") || "Loading analytics…"}</p>
      </div>
    );
  }

  if (!stats) return <p>{t("common.noData") || "No data available"}</p>;

  const total = stats.total || 0;
  const resolvedCount = (stats.byStatus?.resolved || 0) + (stats.byStatus?.closed || 0);
  const resolutionRate = total > 0 ? Math.round((resolvedCount / total) * 100) : 0;
  const slaBreachedCount = stats.slaBreachedCount || 0;
  const slaComplianceRate = total > 0 ? Math.max(0, Math.round(((total - slaBreachedCount) / total) * 100)) : 100;

  return (
    <div style={{ display: "flex", flexDirection: "column", gap: "24px", padding: "4px 0" }}>
      {/* KPI Cards Row */}
      <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(220px, 1fr))", gap: "16px" }}>
        <div style={{ backgroundColor: "#FFFFFF", border: "1px solid #E2E8F0", borderRadius: "12px", padding: "18px" }}>
          <div style={{ fontSize: "12px", fontWeight: "700", color: "#64748B", textTransform: "uppercase" }}>
            {t("grievances.totalComplaints") || "Total Complaints"}
          </div>
          <div style={{ fontSize: "28px", fontWeight: "800", color: "#021A32", marginTop: "6px" }}>
            {total}
          </div>
          <div style={{ fontSize: "12px", color: "#64748B", marginTop: "4px" }}>
            {t("grievances.acrossAllAreas") || "Across all polling areas"}
          </div>
        </div>

        <div style={{ backgroundColor: "#FFFFFF", border: "1px solid #E2E8F0", borderRadius: "12px", padding: "18px" }}>
          <div style={{ fontSize: "12px", fontWeight: "700", color: "#64748B", textTransform: "uppercase" }}>
            {t("grievances.resolutionRate") || "Resolution Rate"}
          </div>
          <div style={{ fontSize: "28px", fontWeight: "800", color: "#16A34A", marginTop: "6px" }}>
            {resolutionRate}%
          </div>
          <div style={{ fontSize: "12px", color: "#64748B", marginTop: "4px" }}>
            {(t("grievances.resolvedOfTotal") || "{resolved} of {total} resolved")
              .replace("{resolved}", resolvedCount)
              .replace("{total}", total)}
          </div>
        </div>

        <div style={{ backgroundColor: "#FFFFFF", border: "1px solid #E2E8F0", borderRadius: "12px", padding: "18px" }}>
          <div style={{ fontSize: "12px", fontWeight: "700", color: "#64748B", textTransform: "uppercase" }}>
            {t("grievances.slaCompliance") || "SLA Compliance"}
          </div>
          <div style={{ fontSize: "28px", fontWeight: "800", color: slaComplianceRate >= 85 ? "#16A34A" : "#D92D20", marginTop: "6px" }}>
            {slaComplianceRate}%
          </div>
          <div style={{ fontSize: "12px", color: "#64748B", marginTop: "4px" }}>
            {(t("grievances.ticketsOverdue") || "{count} tickets overdue").replace("{count}", slaBreachedCount)}
          </div>
        </div>

        <div style={{ backgroundColor: "#FFFFFF", border: "1px solid #E2E8F0", borderRadius: "12px", padding: "18px" }}>
          <div style={{ fontSize: "12px", fontWeight: "700", color: "#64748B", textTransform: "uppercase" }}>
            {t("grievances.citizenSatisfaction") || "Citizen Satisfaction"}
          </div>
          <div style={{ fontSize: "28px", fontWeight: "800", color: "#EAB308", marginTop: "6px", display: "flex", alignItems: "center", gap: "6px" }}>
            <span>{stats.satisfaction?.averageRating || "—"}</span>
            <Star style={{ width: "22px", height: "22px", fill: "#EAB308", color: "#EAB308" }} />
          </div>
          <div style={{ fontSize: "12px", color: "#64748B", marginTop: "4px" }}>
            {(t("grievances.basedOnReviews") || "Based on {count} reviews").replace("{count}", stats.satisfaction?.totalRatings || 0)}
          </div>
        </div>
      </div>

      {/* Charts Grid */}
      <div style={{ display: "grid", gridTemplateColumns: "1.2fr 1fr", gap: "24px" }}>
        {/* Category Breakdown */}
        <div style={{ backgroundColor: "#FFFFFF", border: "1px solid #E2E8F0", borderRadius: "12px", padding: "20px" }}>
          <div style={{ fontSize: "15px", fontWeight: "700", color: "#021A32", marginBottom: "16px" }}>
            {t("grievances.categoryBreakdown") || "Complaints by Civic Category"}
          </div>

          <div style={{ display: "flex", flexDirection: "column", gap: "12px" }}>
            {Object.entries(stats.byCategory || {}).map(([cat, count]) => {
              const pct = total > 0 ? Math.round((count / total) * 100) : 0;
              return (
                <div key={cat}>
                  <div style={{ display: "flex", justifyContent: "space-between", fontSize: "13px", marginBottom: "4px" }}>
                    <span style={{ fontWeight: "600", color: "#1E293B", textTransform: "capitalize" }}>
                      {t(`grievances.categories.${cat}`) || cat.replace(/_/g, " ")}
                    </span>
                    <span style={{ color: "#64748B", fontWeight: "700" }}>{count} ({pct}%)</span>
                  </div>
                  <div style={{ height: "8px", backgroundColor: "#F1F5F9", borderRadius: "4px", overflow: "hidden" }}>
                    <div
                      style={{
                        height: "100%",
                        width: `${pct}%`,
                        backgroundColor: "#021A32",
                        borderRadius: "4px",
                        transition: "width 0.4s ease",
                      }}
                    />
                  </div>
                </div>
              );
            })}
            {Object.keys(stats.byCategory || {}).length === 0 && (
              <p style={{ color: "#64748B", fontSize: "13px" }}>No categories reported yet.</p>
            )}
          </div>
        </div>

        {/* Urgency & Status Breakdown */}
        <div style={{ display: "flex", flexDirection: "column", gap: "20px" }}>
          <div style={{ backgroundColor: "#FFFFFF", border: "1px solid #E2E8F0", borderRadius: "12px", padding: "20px" }}>
            <div style={{ fontSize: "15px", fontWeight: "700", color: "#021A32", marginBottom: "16px" }}>
              Urgency Distribution
            </div>
            <div style={{ display: "flex", flexDirection: "column", gap: "10px" }}>
              {[
                { key: "critical", color: "#D92D20" },
                { key: "high", color: "#F59E0B" },
                { key: "medium", color: "#0284C7" },
                { key: "low", color: "#64748B" },
              ].map(({ key, color }) => {
                const count = stats.byUrgency?.[key] || 0;
                const pct = total > 0 ? Math.round((count / total) * 100) : 0;
                return (
                  <div key={key}>
                    <div style={{ display: "flex", justifyContent: "space-between", fontSize: "12px", marginBottom: "3px" }}>
                      <span style={{ textTransform: "capitalize", fontWeight: "600", color: "#1E293B" }}>
                        {t(`grievances.urgencies.${key}`) || key}
                      </span>
                      <span style={{ fontWeight: "700", color }}>{count} ({pct}%)</span>
                    </div>
                    <div style={{ height: "6px", backgroundColor: "#F1F5F9", borderRadius: "3px", overflow: "hidden" }}>
                      <div style={{ height: "100%", width: `${pct}%`, backgroundColor: color, borderRadius: "3px" }} />
                    </div>
                  </div>
                );
              })}
            </div>
          </div>

          <div style={{ backgroundColor: "#FFFFFF", border: "1px solid #E2E8F0", borderRadius: "12px", padding: "20px" }}>
            <div style={{ fontSize: "15px", fontWeight: "700", color: "#021A32", marginBottom: "12px" }}>
              Status Breakdown
            </div>
            <div style={{ display: "flex", flexWrap: "wrap", gap: "8px" }}>
              {Object.entries(stats.byStatus || {}).map(([st, cnt]) => (
                <div
                  key={st}
                  style={{
                    backgroundColor: "#F8FAFC",
                    border: "1px solid #E2E8F0",
                    padding: "6px 12px",
                    borderRadius: "8px",
                    fontSize: "12px",
                  }}
                >
                  <span style={{ color: "#64748B", textTransform: "capitalize" }}>{st.replace(/_/g, " ")}: </span>
                  <strong style={{ color: "#021A32" }}>{cnt}</strong>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>

      {/* Heatmap / Booth Hotspot Table */}
      <div style={{ backgroundColor: "#FFFFFF", border: "1px solid #E2E8F0", borderRadius: "12px", padding: "20px" }}>
        <div style={{ fontSize: "15px", fontWeight: "700", color: "#021A32", marginBottom: "6px" }}>
          {t("grievances.boothHotspots") || "Polling Booth Hotspots"}
        </div>
        <div style={{ fontSize: "12px", color: "#64748B", marginBottom: "16px" }}>
          {t("grievances.boothHotspotsSub") || "Areas generating highest volume of civic complaints"}
        </div>

        <div style={{ overflowX: "auto" }}>
          <table style={{ width: "100%", borderCollapse: "collapse", fontSize: "13px" }}>
            <thead>
              <tr style={{ backgroundColor: "#F8FAFC", borderBottom: "2px solid #E2E8F0", textAlign: "left" }}>
                <th style={{ padding: "10px 14px", color: "#475467" }}>{t("booths.detail.boothNumber") || "Booth #"}</th>
                <th style={{ padding: "10px 14px", color: "#475467" }}>{t("booths.detail.name") || "Booth Name"}</th>
                <th style={{ padding: "10px 14px", color: "#475467" }}>{t("grievances.totalComplaints") || "Grievances Reported"}</th>
                <th style={{ padding: "10px 14px", color: "#475467" }}>{t("grievances.shareOfTotal") || "Share of Total"}</th>
              </tr>
            </thead>
            <tbody>
              {(stats.byBooth || []).map((b) => {
                const pct = total > 0 ? Math.round((b.count / total) * 100) : 0;
                return (
                  <tr key={b.boothId} style={{ borderBottom: "1px solid #F1F5F9" }}>
                    <td style={{ padding: "12px 14px", fontWeight: "700", color: "#021A32" }}>
                      #{b.boothNumber || "—"}
                    </td>
                    <td style={{ padding: "12px 14px", color: "#1E293B" }}>{b.boothName || "—"}</td>
                    <td style={{ padding: "12px 14px", fontWeight: "700", color: "#175CD3" }}>{b.count}</td>
                    <td style={{ padding: "12px 14px" }}>
                      <div style={{ display: "flex", alignItems: "center", gap: "8px" }}>
                        <div style={{ width: "100px", height: "6px", backgroundColor: "#F1F5F9", borderRadius: "3px", overflow: "hidden" }}>
                          <div style={{ width: `${pct}%`, height: "100%", backgroundColor: "#021A32" }} />
                        </div>
                        <span style={{ fontSize: "11px", color: "#64748B" }}>{pct}%</span>
                      </div>
                    </td>
                  </tr>
                );
              })}
              {(!stats.byBooth || stats.byBooth.length === 0) && (
                <tr>
                  <td colSpan={4} style={{ padding: "20px", textAlign: "center", color: "#94A3B8" }}>
                    No booth-associated complaints recorded.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
