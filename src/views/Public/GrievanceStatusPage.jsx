"use client";

import React, { useState, useEffect, Suspense } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { useLanguage } from "@/context/LanguageContext";
import PublicLanguageSwitcher from "@/components/public/PublicLanguageSwitcher";
import { grievancesApi } from "@/lib/api";
import {
  Search, CheckCircle2, Clock, MapPin, ArrowRight,
  ShieldCheck, AlertTriangle, Star, RefreshCw, LifeBuoy
} from "lucide-react";

export default function GrievanceStatusPage() {
  return (
    <Suspense fallback={<div style={{ padding: "40px", textAlign: "center" }}>Loading tracker…</div>}>
      <StatusContent />
    </Suspense>
  );
}

function StatusContent() {
  const { t } = useLanguage();
  const searchParams = useSearchParams();

  const [ticketInput, setTicketInput] = useState("");
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);

  const fetchStatus = async (tid) => {
    if (!tid?.trim()) return;
    try {
      setLoading(true);
      setError(null);
      const res = await grievancesApi.getPublicStatus(tid.trim().toUpperCase());
      if (res?.success && res?.data) {
        setData(res.data);
      } else {
        setError(res?.message || "No grievance found with this Ticket ID.");
        setData(null);
      }
    } catch (err) {
      setError(err.message || "Failed to look up ticket status.");
      setData(null);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    const tid = searchParams.get("ticketId");
    if (tid) {
      setTicketInput(tid);
      fetchStatus(tid);
    }
  }, [searchParams]);

  const handleSearch = (e) => {
    e.preventDefault();
    fetchStatus(ticketInput);
  };

  // Stepper steps map
  const STEPS = [
    { key: "submitted", label: t("grievances.stepperSubmitted") || "Submitted" },
    { key: "acknowledged", label: t("grievances.stepperAcknowledged") || "Acknowledged" },
    { key: "assigned", label: t("grievances.stepperAssigned") || "Assigned" },
    { key: "in_progress", label: t("grievances.stepperInProgress") || "In Progress" },
    { key: "resolved", label: t("grievances.stepperResolved") || "Resolved" },
    { key: "closed", label: t("grievances.stepperClosed") || "Closed" },
  ];

  const getActiveStepIndex = (status) => {
    switch (status) {
      case "new":
        return 0;
      case "acknowledged":
        return 1;
      case "assigned":
        return 2;
      case "in_progress":
      case "awaiting_external_agency":
        return 3;
      case "resolved":
        return 4;
      case "closed":
        return 5;
      case "reopened":
        return 2;
      default:
        return 0;
    }
  };

  const activeIndex = data ? getActiveStepIndex(data.status) : -1;

  return (
    <div style={{ minHeight: "100vh", backgroundColor: "#F7F9FC", display: "flex", flexDirection: "column" }}>
      {/* ── Header ── */}
      <header
        style={{
          backgroundColor: "#021A32",
          borderBottom: "1px solid #0D2540",
          padding: "16px 24px",
          display: "flex",
          alignItems: "center",
          justifyContent: "space-between",
          flexWrap: "wrap",
          gap: "12px",
        }}
      >
        <div style={{ display: "flex", alignItems: "center", gap: "12px" }}>
          <div
            style={{
              width: "40px",
              height: "40px",
              borderRadius: "10px",
              backgroundColor: "#E8A820",
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
              color: "#021A32",
              fontWeight: "800",
              fontSize: "18px",
            }}
          >
            Q
          </div>
          <div>
            <div style={{ fontSize: "16px", fontWeight: "800", color: "#FFFFFF" }}>
              Qadian Constituency
            </div>
            <div style={{ fontSize: "12px", color: "#98A2B3" }}>
              {t("grievances.publicPortalTitle") || "Citizen Grievance & Resolution Desk"}
            </div>
          </div>
        </div>

        <div style={{ display: "flex", alignItems: "center", gap: "14px" }}>
          <PublicLanguageSwitcher />
          <Link
            href="/grievances/new"
            style={{
              fontSize: "13px",
              fontWeight: "600",
              color: "#FFFFFF",
              backgroundColor: "rgba(255, 255, 255, 0.12)",
              padding: "6px 14px",
              borderRadius: "8px",
              textDecoration: "none",
            }}
          >
            + {t("grievances.publicNewTab") || "Report an Issue"}
          </Link>
        </div>
      </header>

      {/* ── Main Container ── */}
      <main style={{ flex: 1, padding: "32px 16px", maxWidth: "800px", margin: "0 auto", width: "100%" }}>
        {/* Search Card */}
        <div
          style={{
            backgroundColor: "#FFFFFF",
            border: "1px solid #E2E8F0",
            borderRadius: "16px",
            padding: "24px",
            boxShadow: "0 4px 16px rgba(2, 26, 50, 0.05)",
            marginBottom: "24px",
          }}
        >
          <h1 style={{ fontSize: "18px", fontWeight: "800", color: "#021A32", margin: "0 0 6px" }}>
            {t("grievances.publicStatusTab") || "Track Your Grievance"}
          </h1>
          <p style={{ fontSize: "13px", color: "#64748B", margin: "0 0 16px" }}>
            {t("grievances.enterTicketPrompt") || "Enter your Ticket ID (e.g., QD-2026-00001):"}
          </p>

          <form onSubmit={handleSearch} style={{ display: "flex", gap: "10px" }}>
            <div style={{ flex: 1, position: "relative" }}>
              <input
                type="text"
                placeholder="QD-2026-XXXXX"
                value={ticketInput}
                onChange={(e) => setTicketInput(e.target.value)}
                style={{
                  width: "100%",
                  padding: "12px 16px",
                  borderRadius: "10px",
                  border: "2px solid #CBD5E1",
                  fontSize: "15px",
                  fontFamily: "monospace",
                  fontWeight: "700",
                  color: "#021A32",
                  outline: "none",
                  textTransform: "uppercase",
                }}
              />
            </div>
            <button
              type="submit"
              disabled={loading}
              style={{
                backgroundColor: "#021A32",
                color: "#FFFFFF",
                border: "none",
                borderRadius: "10px",
                padding: "0 24px",
                fontSize: "14px",
                fontWeight: "700",
                cursor: loading ? "not-allowed" : "pointer",
                display: "flex",
                alignItems: "center",
                gap: "8px",
              }}
            >
              {loading ? (
                <RefreshCw style={{ width: "16px", height: "16px", animation: "spin 1s linear infinite" }} />
              ) : (
                <Search style={{ width: "16px", height: "16px" }} />
              )}
              <span>{t("grievances.trackBtn") || "Check Status"}</span>
            </button>
          </form>

          {error && (
            <div
              style={{
                marginTop: "16px",
                padding: "12px 16px",
                backgroundColor: "#FEE4E2",
                border: "1px solid #FECDCA",
                borderRadius: "8px",
                color: "#B42318",
                fontSize: "13px",
                display: "flex",
                alignItems: "center",
                gap: "8px",
              }}
            >
              <AlertTriangle style={{ width: "16px", height: "16px", flexShrink: 0 }} />
              <span>{error}</span>
            </div>
          )}
        </div>

        {/* STATUS RESULT */}
        {data && (
          <div style={{ display: "flex", flexDirection: "column", gap: "20px" }}>
            {/* Resolution Feedback Banner (If Eligible) */}
            {data.isFeedbackEligible && (
              <div
                style={{
                  backgroundColor: "#FEFCE8",
                  border: "1px solid #FEF08A",
                  borderRadius: "14px",
                  padding: "18px 20px",
                  display: "flex",
                  alignItems: "center",
                  justifyContent: "space-between",
                  flexWrap: "wrap",
                  gap: "12px",
                }}
              >
                <div>
                  <div style={{ fontSize: "14px", fontWeight: "700", color: "#854D0E" }}>
                    Your complaint has been marked as resolved!
                  </div>
                  <div style={{ fontSize: "12px", color: "#A16207", marginTop: "2px" }}>
                    Please take 10 seconds to share your satisfaction rating with our field team.
                  </div>
                </div>

                <Link
                  href={`/grievances/${data.ticketId}/feedback`}
                  style={{
                    backgroundColor: "#CA8A04",
                    color: "#FFFFFF",
                    padding: "8px 16px",
                    borderRadius: "8px",
                    fontSize: "13px",
                    fontWeight: "700",
                    textDecoration: "none",
                    display: "flex",
                    alignItems: "center",
                    gap: "6px",
                  }}
                >
                  <Star style={{ width: "14px", height: "14px" }} />
                  <span>Rate Resolution</span>
                </Link>
              </div>
            )}

            {/* Stepper Progress Bar */}
            <div
              style={{
                backgroundColor: "#FFFFFF",
                border: "1px solid #E2E8F0",
                borderRadius: "16px",
                padding: "24px 20px",
                boxShadow: "0 2px 8px rgba(0,0,0,0.04)",
              }}
            >
              <div style={{ fontSize: "12px", fontWeight: "700", color: "#64748B", textTransform: "uppercase", marginBottom: "20px" }}>
                Resolution Progress Lifecycle
              </div>

              <div
                style={{
                  display: "grid",
                  gridTemplateColumns: `repeat(${STEPS.length}, 1fr)`,
                  position: "relative",
                  gap: "6px",
                }}
              >
                {STEPS.map((step, idx) => {
                  const isDone = idx < activeIndex;
                  const isCurrent = idx === activeIndex;
                  return (
                    <div
                      key={step.key}
                      style={{
                        display: "flex",
                        flexDirection: "column",
                        alignItems: "center",
                        textAlign: "center",
                        position: "relative",
                      }}
                    >
                      {/* Step Circle */}
                      <div
                        style={{
                          width: "32px",
                          height: "32px",
                          borderRadius: "50%",
                          backgroundColor: isDone || isCurrent ? "#021A32" : "#F1F5F9",
                          color: isDone || isCurrent ? "#FFFFFF" : "#94A3B8",
                          display: "flex",
                          alignItems: "center",
                          justifyContent: "center",
                          fontSize: "12px",
                          fontWeight: "700",
                          border: isCurrent ? "3px solid #E8A820" : "none",
                          boxShadow: isCurrent ? "0 0 0 3px rgba(232, 168, 32, 0.25)" : "none",
                          marginBottom: "8px",
                          zIndex: 2,
                        }}
                      >
                        {isDone ? <CheckCircle2 style={{ width: "16px", height: "16px" }} /> : idx + 1}
                      </div>

                      <div
                        style={{
                          fontSize: "11px",
                          fontWeight: isCurrent ? "800" : isDone ? "600" : "500",
                          color: isCurrent ? "#021A32" : isDone ? "#334155" : "#94A3B8",
                          lineHeight: "1.2",
                        }}
                      >
                        {step.label}
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>

            {/* Ticket Overview Card */}
            <div
              style={{
                backgroundColor: "#FFFFFF",
                border: "1px solid #E2E8F0",
                borderRadius: "16px",
                padding: "24px",
                boxShadow: "0 2px 8px rgba(0,0,0,0.04)",
              }}
            >
              <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", marginBottom: "16px", flexWrap: "wrap", gap: "10px" }}>
                <div>
                  <span style={{ fontSize: "11px", fontWeight: "700", color: "#64748B", textTransform: "uppercase" }}>
                    Ticket
                  </span>
                  <div style={{ fontSize: "20px", fontWeight: "800", fontFamily: "monospace", color: "#021A32" }}>
                    {data.ticketId}
                  </div>
                </div>

                <div
                  style={{
                    padding: "4px 12px",
                    borderRadius: "20px",
                    fontSize: "12px",
                    fontWeight: "700",
                    textTransform: "capitalize",
                    backgroundColor: data.status === "resolved" ? "#D1FADF" : "#EFF4FF",
                    color: data.status === "resolved" ? "#027A48" : "#175CD3",
                  }}
                >
                  {t(`grievances.statuses.${data.status}`) || data.status.replace(/_/g, " ")}
                </div>
              </div>

              <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "16px", borderTop: "1px solid #F1F5F9", paddingTop: "16px" }}>
                <div>
                  <div style={{ fontSize: "11px", color: "#64748B", textTransform: "uppercase", fontWeight: "700" }}>Category</div>
                  <div style={{ fontSize: "14px", fontWeight: "600", color: "#1E293B", marginTop: "2px", textTransform: "capitalize" }}>
                    {t(`grievances.categories.${data.category}`) || data.category.replace(/_/g, " ")}
                  </div>
                </div>

                <div>
                  <div style={{ fontSize: "11px", color: "#64748B", textTransform: "uppercase", fontWeight: "700" }}>Location</div>
                  <div style={{ fontSize: "14px", fontWeight: "600", color: "#1E293B", marginTop: "2px" }}>
                    {data.approximateLocation}
                  </div>
                </div>

                <div>
                  <div style={{ fontSize: "11px", color: "#64748B", textTransform: "uppercase", fontWeight: "700" }}>Submitted Date</div>
                  <div style={{ fontSize: "13px", color: "#1E293B", marginTop: "2px" }}>
                    {new Date(data.createdAt).toLocaleDateString()}
                  </div>
                </div>

                <div>
                  <div style={{ fontSize: "11px", color: "#64748B", textTransform: "uppercase", fontWeight: "700" }}>Urgency</div>
                  <div style={{ fontSize: "13px", fontWeight: "600", textTransform: "capitalize", color: "#1E293B", marginTop: "2px" }}>
                    {data.urgency}
                  </div>
                </div>
              </div>
            </div>

            {/* Public Timeline Card */}
            <div
              style={{
                backgroundColor: "#FFFFFF",
                border: "1px solid #E2E8F0",
                borderRadius: "16px",
                padding: "24px",
                boxShadow: "0 2px 8px rgba(0,0,0,0.04)",
              }}
            >
              <div style={{ fontSize: "14px", fontWeight: "700", color: "#021A32", marginBottom: "16px" }}>
                Public Status Updates
              </div>

              {data.timeline && data.timeline.length > 0 ? (
                <div style={{ display: "flex", flexDirection: "column", gap: "14px" }}>
                  {data.timeline.map((ev, i) => (
                    <div
                      key={i}
                      style={{
                        padding: "12px 16px",
                        backgroundColor: "#F8FAFC",
                        borderRadius: "10px",
                        borderLeft: "3px solid #021A32",
                      }}
                    >
                      <div style={{ display: "flex", justifyContent: "space-between", fontSize: "12px", color: "#64748B", marginBottom: "4px" }}>
                        <strong style={{ color: "#021A32", textTransform: "capitalize" }}>
                          {ev.eventType.replace(/_/g, " ")}
                        </strong>
                        <span>{new Date(ev.createdAt).toLocaleString()}</span>
                      </div>
                      <p style={{ margin: 0, fontSize: "13px", color: "#334155" }}>
                        {ev.note || "Status advanced."}
                      </p>
                    </div>
                  ))}
                </div>
              ) : (
                <p style={{ color: "#64748B", fontSize: "13px", margin: 0 }}>No status updates recorded yet.</p>
              )}
            </div>
          </div>
        )}
      </main>

      {/* ── Footer ── */}
      <footer style={{ padding: "20px", textAlign: "center", fontSize: "12px", color: "#98A2B3", borderTop: "1px solid #E2E8F0" }}>
        © {new Date().getFullYear()} Qadian Constituency Management Office · Public Citizen Services
      </footer>
    </div>
  );
}
