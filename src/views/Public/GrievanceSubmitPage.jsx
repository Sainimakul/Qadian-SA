"use client";

import React, { useState, useEffect } from "react";
import Link from "next/link";
import { useLanguage } from "@/context/LanguageContext";
import PublicLanguageSwitcher from "@/components/public/PublicLanguageSwitcher";
import { grievancesApi, boothsApi } from "@/lib/api";
import { toast } from "react-toastify";
import {
  Trash2, Droplets, Zap, Truck, Lightbulb, Waves,
  HeartPulse, GraduationCap, Shield, HelpCircle,
  UploadCloud, CheckCircle2, Copy, Check, Share2,
  ArrowRight, ShieldCheck, Camera, X, AlertCircle, RefreshCw
} from "lucide-react";

const CATEGORIES = [
  { key: "sanitation", icon: Trash2, color: "#16A34A", bg: "#F0FDF4" },
  { key: "water_supply", icon: Droplets, color: "#0284C7", bg: "#F0F9FF" },
  { key: "electricity", icon: Zap, color: "#D97706", bg: "#FFFBEB" },
  { key: "roads_potholes", icon: Truck, color: "#EA580C", bg: "#FFF7ED" },
  { key: "streetlights", icon: Lightbulb, color: "#EAB308", bg: "#FEFCE8" },
  { key: "drainage_sewage", icon: Waves, color: "#0D9488", bg: "#F0FDFA" },
  { key: "public_health", icon: HeartPulse, color: "#E11D48", bg: "#FFF1F2" },
  { key: "education", icon: GraduationCap, color: "#7C3AED", bg: "#F5F3FF" },
  { key: "law_order", icon: Shield, color: "#2563EB", bg: "#EFF6FF" },
  { key: "other", icon: HelpCircle, color: "#64748B", bg: "#F8FAFC" },
];

export default function GrievanceSubmitPage() {
  const { t } = useLanguage();

  // Form state
  const [selectedCat, setSelectedCat] = useState("sanitation");
  const [narrative, setNarrative] = useState("");
  const [location, setLocation] = useState("");
  const [boothId, setBoothId] = useState("");
  const [urgency, setUrgency] = useState("medium");
  const [citizenName, setCitizenName] = useState("");
  const [contactPhone, setContactPhone] = useState("");
  const [isAnonymous, setIsAnonymous] = useState(false);
  const [consent, setConsent] = useState(false);

  // Photos state
  const [selectedFiles, setSelectedFiles] = useState([]);
  const [filePreviews, setFilePreviews] = useState([]);

  // Submission state
  const [submitting, setSubmitting] = useState(false);
  const [submittedTicket, setSubmittedTicket] = useState(null);
  const [copied, setCopied] = useState(false);

  // Booth options
  const [booths, setBooths] = useState([]);

  useEffect(() => {
    boothsApi.list({ limit: 100 }).then((res) => {
      if (res?.success && res?.data?.booths) setBooths(res.data.booths);
    }).catch(() => {});
  }, []);

  // Handle Photo Picker
  const handlePhotoSelect = (e) => {
    const files = Array.from(e.target.files || []);
    if (!files.length) return;

    if (selectedFiles.length + files.length > 3) {
      toast.warning("You can upload a maximum of 3 photos.");
      return;
    }

    const validFiles = [];
    const newPreviews = [];

    for (const file of files) {
      if (file.size > 5 * 1024 * 1024) {
        toast.warning(`File ${file.name} exceeds the 5MB size limit.`);
        continue;
      }
      validFiles.push(file);
      newPreviews.push(URL.createObjectURL(file));
    }

    setSelectedFiles((prev) => [...prev, ...validFiles]);
    setFilePreviews((prev) => [...prev, ...newPreviews]);
  };

  const removePhoto = (index) => {
    setSelectedFiles((prev) => prev.filter((_, i) => i !== index));
    setFilePreviews((prev) => prev.filter((_, i) => i !== index));
  };

  // Handle Submit
  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!narrative.trim()) {
      toast.warning("Please describe your problem.");
      return;
    }
    if (!location.trim()) {
      toast.warning("Please provide the approximate location or landmark.");
      return;
    }
    if (!consent) {
      toast.warning("Please confirm the verification checkbox before submitting.");
      return;
    }

    try {
      setSubmitting(true);
      const formData = new FormData();
      formData.append("category", selectedCat);
      formData.append("narrative", narrative.trim());
      formData.append("approximateLocation", location.trim());
      if (boothId) formData.append("boothId", boothId);
      formData.append("urgency", urgency);
      if (citizenName.trim()) formData.append("citizenName", citizenName.trim());
      if (contactPhone.trim()) formData.append("contactPhone", contactPhone.trim());
      formData.append("isAnonymous", String(isAnonymous));

      selectedFiles.forEach((f) => {
        formData.append("photos", f);
      });

      const res = await grievancesApi.create(formData);
      if (res?.success && res?.data) {
        setSubmittedTicket(res.data);
      } else {
        toast.error(res?.message || "Failed to submit grievance. Please try again.");
      }
    } catch (err) {
      toast.error(err.message || "Failed to submit grievance");
    } finally {
      setSubmitting(false);
    }
  };

  const handleCopyTicket = () => {
    if (!submittedTicket?.ticketId) return;
    navigator.clipboard.writeText(submittedTicket.ticketId);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  return (
    <div style={{ minHeight: "100vh", backgroundColor: "#F7F9FC", display: "flex", flexDirection: "column" }}>
      {/* ── Public Top Header ── */}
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
            href="/grievances/status"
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
            {t("grievances.publicStatusTab") || "Track Ticket"}
          </Link>
        </div>
      </header>

      {/* ── Body Container ── */}
      <main style={{ flex: 1, padding: "32px 16px", maxWidth: "800px", margin: "0 auto", width: "100%" }}>
        {/* SUBMISSION CONFIRMATION VIEW */}
        {submittedTicket ? (
          <div
            style={{
              backgroundColor: "#FFFFFF",
              border: "1px solid #E2E8F0",
              borderRadius: "20px",
              padding: "40px 32px",
              boxShadow: "0 12px 36px rgba(2, 26, 50, 0.08)",
              textAlign: "center",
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

            <h2 style={{ fontSize: "24px", fontWeight: "800", color: "#021A32", margin: "0 0 8px" }}>
              {t("grievances.successTitle") || "Complaint Registered Successfully!"}
            </h2>
            <p style={{ fontSize: "14px", color: "#64748B", maxWidth: "500px", margin: "0 auto 28px" }}>
              {t("grievances.successSubtitle") || "Your unique Ticket ID has been generated. Please keep this code safe to check your issue's resolution progress."}
            </p>

            {/* Ticket ID Box */}
            <div
              style={{
                backgroundColor: "#F8FAFC",
                border: "2px dashed #CBD5E1",
                borderRadius: "12px",
                padding: "20px",
                maxWidth: "420px",
                margin: "0 auto 28px",
                display: "flex",
                flexDirection: "column",
                alignItems: "center",
                gap: "12px",
              }}
            >
              <div style={{ fontSize: "12px", fontWeight: "700", color: "#64748B", textTransform: "uppercase", letterSpacing: "0.06em" }}>
                Your Ticket ID
              </div>
              <div style={{ fontSize: "28px", fontWeight: "800", fontFamily: "monospace", color: "#021A32", letterSpacing: "0.05em" }}>
                {submittedTicket.ticketId}
              </div>
              <button
                type="button"
                onClick={handleCopyTicket}
                style={{
                  border: "1px solid #CBD5E1",
                  backgroundColor: "#FFFFFF",
                  padding: "6px 14px",
                  borderRadius: "6px",
                  fontSize: "12px",
                  fontWeight: "600",
                  color: "#021A32",
                  cursor: "pointer",
                  display: "flex",
                  alignItems: "center",
                  gap: "6px",
                }}
              >
                {copied ? <Check style={{ width: "14px", height: "14px", color: "#16A34A" }} /> : <Copy style={{ width: "14px", height: "14px" }} />}
                <span>{copied ? (t("grievances.copied") || "Copied!") : (t("grievances.copyTicketId") || "Copy Ticket ID")}</span>
              </button>
            </div>

            {/* Action Buttons */}
            <div style={{ display: "flex", gap: "12px", justifyContent: "center", flexWrap: "wrap" }}>
              <a
                href={`https://wa.me/?text=${encodeURIComponent(
                  `Sat Sri Akaal / Namaste, my complaint regarding ${submittedTicket.category} has been registered with Qadian Constituency. Ticket ID: ${submittedTicket.ticketId}. Track status at: ${window.location.origin}/grievances/status`
                )}`}
                target="_blank"
                rel="noreferrer"
                style={{
                  backgroundColor: "#16A34A",
                  color: "#FFFFFF",
                  padding: "12px 22px",
                  borderRadius: "10px",
                  fontSize: "14px",
                  fontWeight: "700",
                  textDecoration: "none",
                  display: "flex",
                  alignItems: "center",
                  gap: "8px",
                }}
              >
                <Share2 style={{ width: "16px", height: "16px" }} />
                <span>{t("grievances.shareOnWhatsapp") || "Share on WhatsApp"}</span>
              </a>

              <Link
                href={`/grievances/status?ticketId=${submittedTicket.ticketId}`}
                style={{
                  backgroundColor: "#021A32",
                  color: "#FFFFFF",
                  padding: "12px 22px",
                  borderRadius: "10px",
                  fontSize: "14px",
                  fontWeight: "700",
                  textDecoration: "none",
                  display: "flex",
                  alignItems: "center",
                  gap: "8px",
                }}
              >
                <span>{t("grievances.trackStatusNow") || "Track Status Now"}</span>
                <ArrowRight style={{ width: "16px", height: "16px" }} />
              </Link>
            </div>

            <div style={{ marginTop: "24px" }}>
              <button
                type="button"
                onClick={() => {
                  setSubmittedTicket(null);
                  setNarrative("");
                  setLocation("");
                  setSelectedFiles([]);
                  setFilePreviews([]);
                  setConsent(false);
                }}
                style={{
                  background: "none",
                  border: "none",
                  fontSize: "13px",
                  color: "#64748B",
                  textDecoration: "underline",
                  cursor: "pointer",
                }}
              >
                Submit another grievance
              </button>
            </div>
          </div>
        ) : (
          /* CIVIC SUBMISSION FORM */
          <div
            style={{
              backgroundColor: "#FFFFFF",
              border: "1px solid #E2E8F0",
              borderRadius: "16px",
              boxShadow: "0 8px 32px rgba(2, 26, 50, 0.06)",
              overflow: "hidden",
            }}
          >
            {/* Form Top Title */}
            <div style={{ padding: "24px 28px 16px", borderBottom: "1px solid #F1F5F9" }}>
              <h1 style={{ fontSize: "20px", fontWeight: "800", color: "#021A32", margin: "0 0 6px" }}>
                {t("grievances.publicNewTab") || "Report a Civic Issue"}
              </h1>
              <p style={{ fontSize: "13px", color: "#64748B", margin: 0 }}>
                {t("grievances.publicPortalSubtitle") || "Your complaint will be forwarded directly to the constituency desk and monitored for SLA compliance."}
              </p>
            </div>

            <form onSubmit={handleSubmit} style={{ padding: "28px", display: "flex", flexDirection: "column", gap: "22px" }}>
              {/* Category Cards */}
              <div>
                <label style={{ fontSize: "13px", fontWeight: "700", color: "#1E293B", display: "block", marginBottom: "10px" }}>
                  1. {t("grievances.selectCategory") || "Select Issue Category"} *
                </label>
                <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fill, minmax(130px, 1fr))", gap: "10px" }}>
                  {CATEGORIES.map((cat) => {
                    const isSelected = selectedCat === cat.key;
                    const Icon = cat.icon;
                    return (
                      <button
                        key={cat.key}
                        type="button"
                        onClick={() => setSelectedCat(cat.key)}
                        style={{
                          border: `2px solid ${isSelected ? "#021A32" : "#E2E8F0"}`,
                          backgroundColor: isSelected ? "#F8FAFC" : "#FFFFFF",
                          borderRadius: "10px",
                          padding: "12px 10px",
                          cursor: "pointer",
                          display: "flex",
                          flexDirection: "column",
                          alignItems: "center",
                          gap: "8px",
                          textAlign: "center",
                          transition: "all 0.15s ease",
                        }}
                      >
                        <div
                          style={{
                            width: "36px",
                            height: "36px",
                            borderRadius: "8px",
                            backgroundColor: cat.bg,
                            display: "flex",
                            alignItems: "center",
                            justifyContent: "center",
                            color: cat.color,
                          }}
                        >
                          <Icon style={{ width: "20px", height: "20px" }} />
                        </div>
                        <span
                          style={{
                            fontSize: "11px",
                            fontWeight: isSelected ? "700" : "500",
                            color: isSelected ? "#021A32" : "#475467",
                            lineHeight: "1.2",
                          }}
                        >
                          {t(`grievances.categories.${cat.key}`) || cat.key.replace(/_/g, " ")}
                        </span>
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Narrative Textarea */}
              <div>
                <label style={{ fontSize: "13px", fontWeight: "700", color: "#1E293B", display: "block", marginBottom: "6px" }}>
                  2. {t("grievances.narrative") || "Problem Description"} *
                </label>
                <textarea
                  rows={4}
                  required
                  placeholder={
                    t("grievances.narrativePlaceholder") ||
                    "Describe the issue in detail. Mention exact landmarks, street numbers, or affected households…"
                  }
                  value={narrative}
                  onChange={(e) => setNarrative(e.target.value)}
                  style={{
                    width: "100%",
                    padding: "12px",
                    borderRadius: "10px",
                    border: "1px solid #CBD5E1",
                    fontSize: "13px",
                    fontFamily: "inherit",
                    lineHeight: "1.5",
                    outline: "none",
                  }}
                />
              </div>

              {/* Photos Upload Dropzone */}
              <div>
                <label style={{ fontSize: "13px", fontWeight: "700", color: "#1E293B", display: "block", marginBottom: "6px" }}>
                  3. {t("grievances.uploadPhotos") || "Upload Photos (Up to 3, max 5MB each)"}
                </label>
                <div
                  style={{
                    border: "2px dashed #CBD5E1",
                    borderRadius: "12px",
                    padding: "20px",
                    textAlign: "center",
                    backgroundColor: "#F8FAFC",
                    position: "relative",
                  }}
                >
                  <input
                    type="file"
                    accept="image/jpeg,image/png,image/webp"
                    multiple
                    onChange={handlePhotoSelect}
                    style={{
                      position: "absolute",
                      inset: 0,
                      opacity: 0,
                      cursor: "pointer",
                    }}
                  />
                  <UploadCloud style={{ width: "32px", height: "32px", color: "#94A3B8", margin: "0 auto 8px" }} />
                  <div style={{ fontSize: "13px", fontWeight: "600", color: "#021A32" }}>
                    {t("grievances.dragDropText") || "Click or drag photos here to upload"}
                  </div>
                  <div style={{ fontSize: "11px", color: "#64748B", marginTop: "2px" }}>
                    JPEG, PNG, or WebP up to 5MB (Max 3 photos)
                  </div>
                </div>

                {/* Thumbnail Previews */}
                {filePreviews.length > 0 && (
                  <div style={{ display: "flex", gap: "10px", marginTop: "12px", flexWrap: "wrap" }}>
                    {filePreviews.map((src, idx) => (
                      <div key={idx} style={{ position: "relative" }}>
                        <img
                          src={src}
                          alt="Upload preview"
                          style={{
                            width: "80px",
                            height: "80px",
                            objectFit: "cover",
                            borderRadius: "8px",
                            border: "1px solid #CBD5E1",
                          }}
                        />
                        <button
                          type="button"
                          onClick={() => removePhoto(idx)}
                          style={{
                            position: "absolute",
                            top: "-6px",
                            right: "-6px",
                            backgroundColor: "#D92D20",
                            color: "#FFFFFF",
                            border: "none",
                            borderRadius: "50%",
                            width: "20px",
                            height: "20px",
                            cursor: "pointer",
                            display: "flex",
                            alignItems: "center",
                            justifyContent: "center",
                          }}
                        >
                          <X style={{ width: "12px", height: "12px" }} />
                        </button>
                      </div>
                    ))}
                  </div>
                )}
              </div>

              {/* Location & Booth Selection */}
              <div style={{ display: "grid", gridTemplateColumns: "1.2fr 1fr", gap: "16px" }}>
                <div>
                  <label style={{ fontSize: "13px", fontWeight: "700", color: "#1E293B", display: "block", marginBottom: "6px" }}>
                    4. {t("grievances.approximateLocation") || "Location / Landmark"} *
                  </label>
                  <input
                    type="text"
                    required
                    placeholder={t("grievances.locationPlaceholder") || "e.g., Near Gurdwara Sahib, Ward 5, Main Bazaar"}
                    value={location}
                    onChange={(e) => setLocation(e.target.value)}
                    style={{
                      width: "100%",
                      padding: "10px 12px",
                      borderRadius: "8px",
                      border: "1px solid #CBD5E1",
                      fontSize: "13px",
                      outline: "none",
                    }}
                  />
                </div>

                <div>
                  <label style={{ fontSize: "13px", fontWeight: "700", color: "#1E293B", display: "block", marginBottom: "6px" }}>
                    Polling Booth (Optional)
                  </label>
                  <select
                    value={boothId}
                    onChange={(e) => setBoothId(e.target.value)}
                    style={{
                      width: "100%",
                      padding: "10px 12px",
                      borderRadius: "8px",
                      border: "1px solid #CBD5E1",
                      fontSize: "13px",
                      backgroundColor: "#FFFFFF",
                    }}
                  >
                    <option value="">-- Select village or booth --</option>
                    {booths.map((b) => (
                      <option key={b.id} value={b.id}>
                        #{b.boothNumber} - {b.name}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              {/* Contact Details (Optional) */}
              <div style={{ backgroundColor: "#F8FAFC", border: "1px solid #E2E8F0", borderRadius: "12px", padding: "16px" }}>
                <div style={{ fontSize: "13px", fontWeight: "700", color: "#1E293B", marginBottom: "10px" }}>
                  5. {t("grievances.contactDetailsOptional") || "Contact Details (Optional)"}
                </div>
                <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "12px" }}>
                  <div>
                    <input
                      type="text"
                      placeholder={t("grievances.citizenNamePlaceholder") || "Your Name"}
                      value={citizenName}
                      onChange={(e) => setCitizenName(e.target.value)}
                      style={{
                        width: "100%",
                        padding: "8px 12px",
                        borderRadius: "8px",
                        border: "1px solid #CBD5E1",
                        fontSize: "13px",
                      }}
                    />
                  </div>
                  <div>
                    <input
                      type="tel"
                      placeholder={t("grievances.citizenPhonePlaceholder") || "10-digit mobile number"}
                      value={contactPhone}
                      onChange={(e) => setContactPhone(e.target.value)}
                      style={{
                        width: "100%",
                        padding: "8px 12px",
                        borderRadius: "8px",
                        border: "1px solid #CBD5E1",
                        fontSize: "13px",
                      }}
                    />
                  </div>
                </div>

                <div style={{ marginTop: "12px" }}>
                  <label style={{ display: "flex", alignItems: "center", gap: "8px", cursor: "pointer", fontSize: "12px", color: "#475467" }}>
                    <input
                      type="checkbox"
                      checked={isAnonymous}
                      onChange={(e) => setIsAnonymous(e.target.checked)}
                      style={{ accentColor: "#021A32" }}
                    />
                    <span>{t("grievances.anonymousCheckbox") || "Keep my identity anonymous from local field workers"}</span>
                  </label>
                </div>
              </div>

              {/* Consent Checkbox */}
              <div>
                <label style={{ display: "flex", alignItems: "flex-start", gap: "10px", cursor: "pointer", fontSize: "12px", color: "#334155", lineHeight: "1.4" }}>
                  <input
                    type="checkbox"
                    required
                    checked={consent}
                    onChange={(e) => setConsent(e.target.checked)}
                    style={{ marginTop: "2px", accentColor: "#021A32" }}
                  />
                  <span>
                    {t("grievances.consentCheckbox") ||
                      "I certify that this is a genuine civic issue and consent to contact regarding resolution."}
                  </span>
                </label>
              </div>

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
                  transition: "opacity 0.2s",
                }}
              >
                {submitting ? (
                  <>
                    <RefreshCw style={{ width: "16px", height: "16px", animation: "spin 1s linear infinite" }} />
                    <span>{t("grievances.submittingComplaint") || "Submitting Complaint…"}</span>
                  </>
                ) : (
                  <span>{t("grievances.submitComplaintBtn") || "Submit Complaint"}</span>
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
