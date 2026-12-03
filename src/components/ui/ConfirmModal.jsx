"use client";

import React, { useEffect } from "react";
import { X, AlertTriangle, CheckCircle2, Trash2, HelpCircle, Loader2 } from "lucide-react";

export default function ConfirmModal({
  isOpen,
  title = "Confirm Action",
  message,
  children,
  confirmText = "Confirm",
  cancelText = "Cancel",
  confirmVariant = "primary", // "primary" | "danger" | "warning" | "success"
  loading = false,
  icon,
  onConfirm,
  onClose,
}) {
  useEffect(() => {
    if (!isOpen) return;
    const handleKeyDown = (e) => {
      if (e.key === "Escape" && !loading) {
        onClose();
      }
    };
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [isOpen, loading, onClose]);

  if (!isOpen) return null;

  const variantStyles = {
    primary: {
      btnBg: "#021A32",
      btnHover: "#0D2540",
      btnText: "#FFFFFF",
      iconBg: "#E8F4F0",
      iconColor: "#125649",
      defaultIcon: <HelpCircle style={{ width: "22px", height: "22px", color: "#125649" }} />,
    },
    danger: {
      btnBg: "#D92D20",
      btnHover: "#B42318",
      btnText: "#FFFFFF",
      iconBg: "#FEE4E2",
      iconColor: "#D92D20",
      defaultIcon: <Trash2 style={{ width: "22px", height: "22px", color: "#D92D20" }} />,
    },
    warning: {
      btnBg: "#B7791F",
      btnHover: "#975A16",
      btnText: "#FFFFFF",
      iconBg: "#FEF0C7",
      iconColor: "#B7791F",
      defaultIcon: <AlertTriangle style={{ width: "22px", height: "22px", color: "#B7791F" }} />,
    },
    success: {
      btnBg: "#15803D",
      btnHover: "#166534",
      btnText: "#FFFFFF",
      iconBg: "#DCFCE7",
      iconColor: "#15803D",
      defaultIcon: <CheckCircle2 style={{ width: "22px", height: "22px", color: "#15803D" }} />,
    },
  };

  const v = variantStyles[confirmVariant] || variantStyles.primary;

  return (
    <div
      style={{
        position: "fixed",
        inset: 0,
        backgroundColor: "rgba(2, 26, 50, 0.65)",
        backdropFilter: "blur(4px)",
        zIndex: 10000,
        display: "flex",
        alignItems: "center",
        justifyContent: "center",
        padding: "16px",
      }}
      onClick={(e) => {
        if (e.target === e.currentTarget && !loading) {
          onClose();
        }
      }}
    >
      <div
        role="dialog"
        aria-modal="true"
        style={{
          backgroundColor: "#FFFFFF",
          borderRadius: "14px",
          width: "100%",
          maxWidth: "480px",
          boxShadow: "0 24px 64px rgba(2, 26, 50, 0.25)",
          border: "1px solid #E4E7EC",
          overflow: "hidden",
          animation: "confirmModalFadeIn 0.15s ease-out",
        }}
      >
        {/* Header */}
        <div
          style={{
            padding: "20px 24px 16px 24px",
            display: "flex",
            alignItems: "flex-start",
            gap: "14px",
          }}
        >
          <div
            style={{
              width: "42px",
              height: "42px",
              borderRadius: "10px",
              backgroundColor: v.iconBg,
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
              flexShrink: 0,
            }}
          >
            {icon || v.defaultIcon}
          </div>
          <div style={{ flex: 1, minWidth: 0, paddingTop: "2px" }}>
            <h3
              style={{
                fontSize: "16px",
                fontWeight: "700",
                color: "#182230",
                margin: 0,
                lineHeight: "1.3",
              }}
            >
              {title}
            </h3>
            {message && (
              <p
                style={{
                  fontSize: "13px",
                  color: "#475467",
                  margin: "6px 0 0 0",
                  lineHeight: "1.5",
                }}
              >
                {message}
              </p>
            )}
          </div>
          <button
            type="button"
            onClick={onClose}
            disabled={loading}
            aria-label="Close"
            style={{
              background: "none",
              border: "none",
              padding: "4px",
              cursor: loading ? "not-allowed" : "pointer",
              color: "#98A2B3",
              borderRadius: "6px",
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
            }}
          >
            <X style={{ width: "18px", height: "18px" }} />
          </button>
        </div>

        {/* Custom Body / Details */}
        {children && (
          <div
            style={{
              padding: "0 24px 16px 24px",
            }}
          >
            {children}
          </div>
        )}

        {/* Footer Actions */}
        <div
          style={{
            padding: "14px 24px",
            borderTop: "1px solid #F2F4F7",
            backgroundColor: "#F8FAFC",
            display: "flex",
            justifyContent: "flex-end",
            alignItems: "center",
            gap: "10px",
          }}
        >
          <button
            type="button"
            onClick={onClose}
            disabled={loading}
            style={{
              padding: "9px 16px",
              borderRadius: "8px",
              border: "1px solid #D0D5DD",
              backgroundColor: "#FFFFFF",
              color: "#344054",
              fontSize: "13px",
              fontWeight: "600",
              cursor: loading ? "not-allowed" : "pointer",
              opacity: loading ? 0.6 : 1,
            }}
          >
            {cancelText}
          </button>

          <button
            type="button"
            onClick={onConfirm}
            disabled={loading}
            style={{
              padding: "9px 20px",
              borderRadius: "8px",
              border: "none",
              backgroundColor: v.btnBg,
              color: v.btnText,
              fontSize: "13px",
              fontWeight: "600",
              cursor: loading ? "not-allowed" : "pointer",
              display: "flex",
              alignItems: "center",
              gap: "8px",
              boxShadow: "0 1px 3px rgba(0,0,0,0.1)",
              opacity: loading ? 0.75 : 1,
            }}
          >
            {loading && <Loader2 style={{ width: "14px", height: "14px", animation: "spin 1s linear infinite" }} />}
            <span>{confirmText}</span>
          </button>
        </div>
      </div>
    </div>
  );
}
