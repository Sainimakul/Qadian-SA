"use client";

import React, { useState, useEffect, use } from "react";
import Link from "next/link";
import { useLanguage } from "@/context/LanguageContext";
import PublicLanguageSwitcher from "@/components/public/PublicLanguageSwitcher";
import { grievancesApi } from "@/lib/api";
import { toast } from "react-toastify";
import {
  Star, CheckCircle2, ArrowRight, LifeBuoy, AlertCircle, RefreshCw
} from "lucide-react";

export default function GrievanceFeedbackPage({ params }) {
  const unwrappedParams = use(params);
  const ticketId = unwrappedParams.ticketId;
  const { t } = useLanguage();

  const [rating, setRating] = useState(5);
  const [hoverRating, setHoverRating] = useState(0);
  const [note, setNote] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [submitted, setSubmitted] = useState(false);
  const [error, setError] = useState(null);

  const RATING_LABELS = {
    1: t("grievances.rating1") || "Very Dissatisfied",
    2: t("grievances.rating2") || "Dissatisfied",
    3: t("grievances.rating3") || "Neutral",
    4: t("grievances.rating4") || "Satisfied",
    5: t("grievances.rating5") || "Very Satisfied",
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!rating) {
      toast.warning("Please select a star rating between 1 and 5.");
      return;
    }

    try {
      setSubmitting(true);
      setError(null);
      const res = await grievancesApi.submitFeedback(ticketId, {
        rating,
        note: note.trim() || undefined,
      });

      if (res?.success) {
        setSubmitted(true);
      } else {
        setError(res?.message || "Failed to submit feedback.");
      }
    } catch (err) {
      setError(err.message || "Failed to submit feedback.");
    } finally {
      setSubmitting(false);
    }
  };

  const currentScore = hoverRating || rating;

  return (
    <div style={{ minHeight: "100vh", backgroundColor: "#F7F9FC", display: "flex", flexDirection: "column" }}>
      {/* ── Top Header ── */}
      <header
        style={{
          backgroundColor: "#021A32",
          borderBottom: "1px solid #0D2540",
          padding: "16px 24px",
          display: "flex",
          alignItems: "center",
          justifyContent: "space-between",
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

        <PublicLanguageSwitcher />
      </header>

      {/* ── Main Container ── */}
      <main style={{ flex: 1, padding: "40px 16px", maxWidth: "600px", margin: "0 auto", width: "100%" }}>
        {submitted ? (
          <div
            style={{
              backgroundColor: "#FFFFFF",
              border: "1px solid #E2E8F0",
              borderRadius: "20px",
              padding: "48px 32px",
              textAlign: "center",
              boxShadow: "0 12px 36px rgba(2, 26, 50, 0.08)",
            }}
          >
            <div
              style={{
                width: "64px",
                height: "64px",
                borderRadius: "50%",
                backgroundColor: "#D1FADF",
                color: "#027A48",
                display: "flex",
                alignItems: "center",
                justifyContent: "center",
                margin: "0 auto 20px",
              }}
            >
              <CheckCircle2 style={{ width: "36px", height: "36px" }} />
            </div>

            <h2 style={{ fontSize: "22px", fontWeight: "800", color: "#021A32", margin: "0 0 10px" }}>
              {t("grievances.feedbackSubmittedSuccess") || "Thank you for rating our service!"}
            </h2>
            <p style={{ fontSize: "14px", color: "#64748B", margin: "0 0 28px" }}>
              Your feedback on Ticket <strong>{ticketId}</strong> has been saved. Your response helps our field teams maintain high service quality across Qadian.
            </p>

            <Link
              href="/grievances/new"
              style={{
                backgroundColor: "#021A32",
                color: "#FFFFFF",
                padding: "12px 24px",
                borderRadius: "10px",
                fontSize: "14px",
                fontWeight: "700",
                textDecoration: "none",
                display: "inline-flex",
                alignItems: "center",
                gap: "8px",
              }}
            >
              <span>Return to Public Portal</span>
              <ArrowRight style={{ width: "16px", height: "16px" }} />
            </Link>
          </div>
        ) : (
          <div
            style={{
              backgroundColor: "#FFFFFF",
              border: "1px solid #E2E8F0",
              borderRadius: "16px",
              padding: "32px",
              boxShadow: "0 8px 32px rgba(2, 26, 50, 0.06)",
            }}
          >
            <div style={{ textAlign: "center", marginBottom: "28px" }}>
              <span
                style={{
                  fontFamily: "monospace",
                  fontWeight: "700",
                  fontSize: "13px",
                  color: "#175CD3",
                  backgroundColor: "#EFF4FF",
                  padding: "4px 10px",
                  borderRadius: "6px",
                  display: "inline-block",
                  marginBottom: "10px",
                }}
              >
                Ticket #{ticketId}
              </span>
              <h1 style={{ fontSize: "20px", fontWeight: "800", color: "#021A32", margin: "0 0 6px" }}>
                {t("grievances.feedbackHeading") || "Rate Your Resolution Experience"}
              </h1>
              <p style={{ fontSize: "13px", color: "#64748B", margin: 0 }}>
                {t("grievances.feedbackSubheading") || "How satisfied are you with the resolution provided by the administration?"}
              </p>
            </div>

            <form onSubmit={handleSubmit} style={{ display: "flex", flexDirection: "column", gap: "24px" }}>
              {/* Star Rating Component */}
              <div style={{ display: "flex", flexDirection: "column", alignItems: "center", gap: "10px" }}>
                <div style={{ display: "flex", gap: "8px" }}>
                  {[1, 2, 3, 4, 5].map((star) => {
                    const isFilled = star <= currentScore;
                    return (
                      <button
                        key={star}
                        type="button"
                        onClick={() => setRating(star)}
                        onMouseEnter={() => setHoverRating(star)}
                        onMouseLeave={() => setHoverRating(0)}
                        style={{
                          border: "none",
                          background: "none",
                          cursor: "pointer",
                          padding: "6px",
                          transition: "transform 0.15s",
                        }}
                      >
                        <Star
                          style={{
                            width: "36px",
                            height: "36px",
                            fill: isFilled ? "#EAB308" : "none",
                            color: isFilled ? "#EAB308" : "#CBD5E1",
                          }}
                        />
                      </button>
                    );
                  })}
                </div>

                <div style={{ fontSize: "15px", fontWeight: "700", color: "#021A32", minHeight: "22px" }}>
                  {RATING_LABELS[currentScore] || ""}
                </div>
              </div>

              {/* Feedback Comment Textarea */}
              <div>
                <label style={{ fontSize: "13px", fontWeight: "700", color: "#1E293B", display: "block", marginBottom: "6px" }}>
                  Additional Comments (Optional)
                </label>
                <textarea
                  rows={4}
                  placeholder={
                    t("grievances.feedbackCommentsPlaceholder") ||
                    "Share any comments on the work quality, response time, or volunteer conduct…"
                  }
                  value={note}
                  onChange={(e) => setNote(e.target.value)}
                  style={{
                    width: "100%",
                    padding: "12px",
                    borderRadius: "10px",
                    border: "1px solid #CBD5E1",
                    fontSize: "13px",
                    fontFamily: "inherit",
                    lineHeight: "1.5",
                  }}
                />
              </div>

              {error && (
                <div
                  style={{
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
                  <AlertCircle style={{ width: "16px", height: "16px", flexShrink: 0 }} />
                  <span>{error}</span>
                </div>
              )}

              {/* Submit Button */}
              <button
                type="submit"
                disabled={submitting}
                style={{
                  backgroundColor: "#021A32",
                  color: "#FFFFFF",
                  border: "none",
                  borderRadius: "10px",
                  padding: "14px",
                  fontSize: "15px",
                  fontWeight: "700",
                  cursor: submitting ? "not-allowed" : "pointer",
                  display: "flex",
                  alignItems: "center",
                  justifyContent: "center",
                  gap: "8px",
                  boxShadow: "0 2px 8px rgba(2, 26, 50, 0.2)",
                }}
              >
                {submitting ? (
                  <>
                    <RefreshCw style={{ width: "16px", height: "16px", animation: "spin 1s linear infinite" }} />
                    <span>Submitting Rating…</span>
                  </>
                ) : (
                  <span>{t("grievances.submitFeedbackBtn") || "Submit Rating"}</span>
                )}
              </button>
            </form>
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
