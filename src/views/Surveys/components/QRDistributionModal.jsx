"use client";

import React, { useState, useRef } from "react";
import {
  X,
  Copy,
  Check,
  Download,
  ExternalLink,
  QrCode,
  Share2,
} from "lucide-react";

export default function QRDistributionModal({ survey, isOpen, onClose }) {
  const [copied, setCopied] = useState(false);
  const [downloading, setDownloading] = useState(false);
  const inputRef = useRef(null);

  if (!isOpen || !survey) return null;

  const origin = typeof window !== "undefined" ? window.location.origin : "";
  const publicUrl = `${origin}/survey/${survey.qrToken || ""}`;
  const qrImageUrl = `https://api.qrserver.com/v1/create-qr-code/?size=400x400&margin=15&data=${encodeURIComponent(publicUrl)}`;

  const handleCopyLink = async () => {
    let success = false;
    try {
      if (navigator.clipboard && window.isSecureContext) {
        await navigator.clipboard.writeText(publicUrl);
        success = true;
      }
    } catch (_) {}

    if (!success) {
      try {
        if (inputRef.current) {
          inputRef.current.select();
          inputRef.current.setSelectionRange(0, 99999);
          success = document.execCommand("copy");
        } else {
          const ta = document.createElement("textarea");
          ta.value = publicUrl;
          ta.style.position = "fixed";
          ta.style.left = "-9999px";
          document.body.appendChild(ta);
          ta.focus();
          ta.select();
          success = document.execCommand("copy");
          document.body.removeChild(ta);
        }
      } catch (err) {
        console.error("Copy fallback failed:", err);
      }
    }

    if (success) {
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    }
  };

  const handleDownloadQR = async () => {
    try {
      setDownloading(true);
      const res = await fetch(qrImageUrl);
      const blob = await res.blob();
      const url = window.URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url;
      a.download = `survey-qr-${survey.title?.toLowerCase().replace(/[^a-z0-9]/g, "-") || "qadian"}.png`;
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      window.URL.revokeObjectURL(url);
    } catch (err) {
      console.error("Failed to download QR code:", err);
    } finally {
      setDownloading(false);
    }
  };

  return (
    <div
      style={{
        position: "fixed",
        inset: 0,
        zIndex: 9999,
        background: "rgba(15, 23, 42, 0.75)",
        backdropFilter: "blur(4px)",
        display: "flex",
        alignItems: "center",
        justifyContent: "center",
        padding: 16,
      }}
    >
      <div
        style={{
          background: "#fff",
          width: "100%",
          maxWidth: 480,
          borderRadius: 16,
          boxShadow: "0 25px 50px -12px rgba(0, 0, 0, 0.25)",
          overflow: "hidden",
        }}
      >
        {/* Header */}
        <div
          style={{
            padding: "16px 20px",
            background: "#021A32",
            color: "#fff",
            display: "flex",
            alignItems: "center",
            justifyContent: "space-between",
          }}
        >
          <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
            <QrCode size={20} color="#38BDF8" />
            <span style={{ fontSize: 16, fontWeight: 700 }}>Survey QR & Distribution Kit</span>
          </div>
          <button
            type="button"
            onClick={onClose}
            style={{
              border: "none",
              background: "transparent",
              color: "#94A3B8",
              cursor: "pointer",
            }}
          >
            <X size={20} />
          </button>
        </div>

        {/* Content */}
        <div style={{ padding: "24px 20px", textAlign: "center" }}>
          <h3 style={{ fontSize: 17, fontWeight: 700, color: "#0F172A", margin: "0 0 6px 0" }}>
            {survey.title}
          </h3>
          <p style={{ fontSize: 12, color: "#64748B", margin: "0 0 20px 0" }}>
            Scan the QR code below or distribute the link to collect responses from citizens.
          </p>

          {/* QR Code Frame */}
          <div
            style={{
              display: "inline-block",
              padding: 16,
              background: "#fff",
              borderRadius: 14,
              border: "2px solid #E2E8F0",
              boxShadow: "0 4px 12px rgba(0,0,0,0.06)",
              marginBottom: 20,
            }}
          >
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src={qrImageUrl}
              alt="Survey QR Code"
              width={220}
              height={220}
              style={{ display: "block", borderRadius: 8 }}
            />
          </div>

          {/* Shareable Link Box */}
          <div
            style={{
              display: "flex",
              alignItems: "center",
              gap: 8,
              background: "#F8FAFC",
              border: "1px solid #CBD5E1",
              borderRadius: 8,
              padding: "8px 12px",
              marginBottom: 20,
            }}
          >
            <input
              ref={inputRef}
              type="text"
              readOnly
              value={publicUrl}
              style={{
                flex: 1,
                border: "none",
                background: "transparent",
                fontSize: 12,
                color: "#334155",
                outline: "none",
                overflow: "hidden",
                textOverflow: "ellipsis",
              }}
            />
            <button
              type="button"
              onClick={handleCopyLink}
              style={{
                display: "inline-flex",
                alignItems: "center",
                gap: 4,
                padding: "6px 12px",
                background: copied ? "#10B981" : "#021A32",
                color: "#fff",
                border: "none",
                borderRadius: 6,
                fontSize: 12,
                fontWeight: 600,
                cursor: "pointer",
                transition: "background-color 0.15s",
              }}
            >
              {copied ? <Check size={14} /> : <Copy size={14} />}
              {copied ? "Copied!" : "Copy"}
            </button>
          </div>

          {/* Action Buttons */}
          <div style={{ display: "flex", gap: 10 }}>
            <button
              type="button"
              onClick={handleDownloadQR}
              disabled={downloading}
              style={{
                flex: 1,
                display: "inline-flex",
                alignItems: "center",
                justifyContent: "center",
                gap: 6,
                padding: "10px 0",
                background: "#021A32",
                color: "#fff",
                border: "none",
                borderRadius: 8,
                fontSize: 13,
                fontWeight: 600,
                cursor: "pointer",
              }}
            >
              <Download size={16} />
              {downloading ? "Downloading..." : "Download PNG (Print)"}
            </button>

            <a
              href={publicUrl}
              target="_blank"
              rel="noopener noreferrer"
              style={{
                display: "inline-flex",
                alignItems: "center",
                justifyContent: "center",
                gap: 6,
                padding: "10px 18px",
                background: "#F1F5F9",
                color: "#334155",
                border: "1px solid #CBD5E1",
                borderRadius: 8,
                fontSize: 13,
                fontWeight: 600,
                textDecoration: "none",
              }}
            >
              <ExternalLink size={16} />
              Test Form
            </a>
          </div>
        </div>
      </div>
    </div>
  );
}
