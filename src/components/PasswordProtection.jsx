"use client";

import React, { useState, useEffect } from "react";
import { Lock, Eye, EyeOff } from "lucide-react";

const CORRECT_PASSWORD = "Bhanguz@1290";
const STORAGE_KEY = "app_version_auth_v2";

export default function PasswordProtection({ children }) {
  const [isAuthenticated, setIsAuthenticated] = useState(false);
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (typeof window !== "undefined") {
      // Check both sessionStorage and localStorage for persistence
      const sessionStored = sessionStorage.getItem(STORAGE_KEY);
      const localStored = localStorage.getItem(STORAGE_KEY);

      if (sessionStored === "true" || localStored === "true") {
        setIsAuthenticated(true);
      }
      setLoading(false);
    }
  }, []);

  const handleSubmit = (e) => {
    e.preventDefault();
    if (password === CORRECT_PASSWORD) {
      setIsAuthenticated(true);
      if (typeof window !== "undefined") {
        // Store in both for better persistence
        sessionStorage.setItem(STORAGE_KEY, "true");
        localStorage.setItem(STORAGE_KEY, "true");
      }
      setError("");
      setPassword("");
    } else {
      setError("Incorrect password");
      setPassword("");
    }
  };

  if (loading) return null;

  if (!isAuthenticated) {
    return (
      <div style={{ padding: "24px 32px", display: "flex", alignItems: "center", justifyContent: "center", minHeight: "100vh", backgroundColor: "#F9FAFB" }}>
        <div style={{ width: "100%", maxWidth: "400px" }}>
          <div style={{ backgroundColor: "#FFFFFF", borderRadius: "12px", padding: "32px", border: "1px solid #E4E7EC", boxShadow: "0 1px 3px rgba(0,0,0,0.1)" }}>
            <div style={{ display: "flex", justifyContent: "center", marginBottom: "16px" }}>
              <div style={{ backgroundColor: "#EDE9FE", padding: "12px", borderRadius: "10px" }}>
                <Lock style={{ width: "24px", height: "24px", color: "#7C3AED" }} />
              </div>
            </div>

            <h1 style={{ fontSize: "18px", fontWeight: "700", color: "#021A32", textAlign: "center", marginBottom: "8px", margin: "0 0 8px 0" }}>
              Restricted Access
            </h1>
            <p style={{ fontSize: "13px", color: "#667085", textAlign: "center", marginBottom: "24px", margin: "0 0 24px 0" }}>
              Enter password to access App Version Management
            </p>

            <form onSubmit={handleSubmit} style={{ display: "flex", flexDirection: "column", gap: "12px" }}>
              <div>
                <label style={{ fontSize: "13px", fontWeight: "600", color: "#344054", marginBottom: "6px", display: "block" }}>
                  Password
                </label>
                <div style={{ position: "relative" }}>
                  <input
                    type={showPassword ? "text" : "password"}
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder="Enter password"
                    autoFocus
                    style={{
                      width: "100%",
                      padding: "10px 12px",
                      paddingRight: "36px",
                      border: "1px solid #D0D5DD",
                      borderRadius: "8px",
                      fontSize: "13px",
                      boxSizing: "border-box",
                      outline: "none",
                    }}
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword(!showPassword)}
                    style={{
                      position: "absolute",
                      right: "12px",
                      top: "50%",
                      transform: "translateY(-50%)",
                      background: "none",
                      border: "none",
                      cursor: "pointer",
                      padding: "0",
                      display: "flex",
                      alignItems: "center",
                    }}
                  >
                    {showPassword ? (
                      <EyeOff style={{ width: "16px", height: "16px", color: "#667085" }} />
                    ) : (
                      <Eye style={{ width: "16px", height: "16px", color: "#667085" }} />
                    )}
                  </button>
                </div>
              </div>

              {error && (
                <div style={{ backgroundColor: "#FEE2E2", border: "1px solid #FECACA", color: "#DC2626", padding: "8px 12px", borderRadius: "6px", fontSize: "12px", fontWeight: "500" }}>
                  {error}
                </div>
              )}

              <button
                type="submit"
                style={{
                  backgroundColor: "#7C3AED",
                  color: "#FFFFFF",
                  border: "none",
                  borderRadius: "8px",
                  padding: "10px 16px",
                  fontSize: "13px",
                  fontWeight: "700",
                  cursor: "pointer",
                  marginTop: "8px",
                  boxShadow: "0 2px 6px rgba(124, 58, 237, 0.25)",
                }}
              >
                Unlock
              </button>
            </form>
          </div>
        </div>
      </div>
    );
  }

  return children;
}
