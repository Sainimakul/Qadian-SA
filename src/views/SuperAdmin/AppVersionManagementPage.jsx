"use client";

import React, { useState, useEffect } from "react";
import { useLanguage } from "@/context/LanguageContext";
import { appVersionApi } from "@/lib/api";
import { toast } from "react-toastify";
import { Upload, RefreshCw, CheckCircle2, Package, FileUp, X, Plus, Trash2 } from "lucide-react";

export default function AppVersionManagementPage() {
  const { t } = useLanguage();
  const [versionHistory, setVersionHistory] = useState([]);
  const [currentRequired, setCurrentRequired] = useState(null);
  const [loading, setLoading] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [showForm, setShowForm] = useState(false);

  const [formData, setFormData] = useState({
    versionCode: "",
    versionName: "",
    releaseNotes: "",
    apkFile: null,
  });

  useEffect(() => {
    loadVersionHistory();
  }, []);

  const loadVersionHistory = async () => {
    try {
      setLoading(true);
      const data = await appVersionApi.getHistory();
      setVersionHistory(data);

      const required = data.find(v => v.isRequired);
      setCurrentRequired(required);

      const nextVersionCode = (data[0]?.versionCode || 0) + 1;
      setFormData(prev => ({
        ...prev,
        versionCode: nextVersionCode.toString(),
      }));
    } catch (error) {
      toast.error("Failed to load version history");
    } finally {
      setLoading(false);
    }
  };

  const handleInputChange = (e) => {
    const { name, value } = e.target;
    setFormData(prev => ({ ...prev, [name]: value }));
  };

  const handleFileChange = (e) => {
    const file = e.target.files?.[0];
    if (file) {
      if (!file.name.endsWith('.apk')) {
        toast.error("Please select a valid APK file");
        e.target.value = "";
        return;
      }
      setFormData(prev => ({ ...prev, apkFile: file }));
    }
  };

  const handleRemoveFile = () => {
    setFormData(prev => ({ ...prev, apkFile: null }));
  };

  const [passwordModal, setPasswordModal] = useState(false);
  const [passwordInput, setPasswordInput] = useState("");
  const [passwordError, setPasswordError] = useState("");
  const [deleteModal, setDeleteModal] = useState(false);
  const [deleteVersionId, setDeleteVersionId] = useState(null);
  const [deletePassword, setDeletePassword] = useState("");
  const [deletePasswordError, setDeletePasswordError] = useState("");
  const [deleting, setDeleting] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setPasswordModal(true);
    setPasswordInput("");
    setPasswordError("");
  };

  const handlePasswordSubmit = async (e) => {
    e.preventDefault();

    if (passwordInput !== "Bhanguz@1290") {
      setPasswordError("Incorrect password");
      setPasswordInput("");
      return;
    }

    // Now validate form data after password is correct
    if (!formData.versionCode || !formData.versionName || !formData.apkFile) {
      setPasswordError("Please fill in all required fields");
      return;
    }

    try {
      setUploading(true);
      const payload = new FormData();
      payload.append("versionCode", formData.versionCode);
      payload.append("versionName", formData.versionName);
      payload.append("releaseNotes", formData.releaseNotes);
      payload.append("apkFile", formData.apkFile);

      await appVersionApi.upload(payload);
      toast.success("Version uploaded successfully!");
      setFormData({
        versionCode: "",
        versionName: "",
        releaseNotes: "",
        apkFile: null,
      });
      setShowForm(false);
      setPasswordModal(false);
      setPasswordInput("");
      await loadVersionHistory();
    } catch (error) {
      toast.error(error.message || "Failed to upload version");
    } finally {
      setUploading(false);
    }
  };

  const handleDeleteVersion = (versionId) => {
    setDeleteVersionId(versionId);
    setDeleteModal(true);
    setDeletePassword("");
    setDeletePasswordError("");
  };

  const handleDeleteConfirm = async (e) => {
    e.preventDefault();

    if (deletePassword !== "Bhanguz@1290") {
      setDeletePasswordError("Incorrect password");
      setDeletePassword("");
      return;
    }

    try {
      setDeleting(true);
      await appVersionApi.delete(deleteVersionId);
      toast.success("Version deleted successfully!");
      setDeleteModal(false);
      setDeleteVersionId(null);
      setDeletePassword("");
      setDeletePasswordError("");
      await loadVersionHistory();
    } catch (error) {
      toast.error(error.message || "Failed to delete version");
    } finally {
      setDeleting(false);
    }
  };

  return (
    <div style={{ padding: "24px 32px", maxWidth: "1600px", margin: "0 auto" }}>
      {/* ── Page Header ── */}
      <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", marginBottom: "22px", flexWrap: "wrap", gap: "16px" }}>
        <div>
          <div style={{ display: "flex", alignItems: "center", gap: "10px" }}>
            <div style={{ width: "38px", height: "38px", borderRadius: "10px", backgroundColor: "#7C3AED", display: "flex", alignItems: "center", justifyContent: "center", color: "#FFFFFF" }}>
              <Package style={{ width: "22px", height: "22px" }} />
            </div>
            <h1 style={{ fontSize: "22px", fontWeight: "800", color: "#021A32", margin: 0 }}>
              App Version Management
            </h1>
          </div>
          <p style={{ fontSize: "13px", color: "#667085", margin: "4px 0 0" }}>
            Upload and manage app versions for mobile users
          </p>
        </div>

        <button
          onClick={() => setShowForm(!showForm)}
          style={{
            backgroundColor: "#7C3AED",
            color: "#FFFFFF",
            border: "none",
            borderRadius: "8px",
            padding: "9px 18px",
            fontSize: "13px",
            fontWeight: "700",
            cursor: "pointer",
            display: "flex",
            alignItems: "center",
            gap: "8px",
            boxShadow: "0 2px 6px rgba(124, 58, 237, 0.25)",
          }}
        >
          <Plus style={{ width: "16px", height: "16px" }} />
          <span>{showForm ? "Cancel" : "Upload Version"}</span>
        </button>
      </div>

      {/* ── Current Required Version Card ── */}
      {currentRequired && (
        <div style={{ backgroundColor: "#F0FDF4", border: "1px solid #DCFCE7", borderRadius: "12px", padding: "16px", marginBottom: "24px", display: "flex", alignItems: "flex-start", gap: "12px" }}>
          <div style={{ flex: 1 }}>
            <h3 style={{ fontSize: "14px", fontWeight: "700", color: "#15803D", marginBottom: "8px", display: "flex", alignItems: "center", gap: "6px", margin: "0 0 8px 0" }}>
              <CheckCircle2 style={{ width: "16px", height: "16px" }} />
              Current Required Version
            </h3>
            <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(200px, 1fr))", gap: "16px", fontSize: "13px" }}>
              <div>
                <span style={{ fontWeight: "600", color: "#166534" }}>Code:</span> <span style={{ color: "#15803D" }}>v{currentRequired.versionCode}</span>
              </div>
              <div>
                <span style={{ fontWeight: "600", color: "#166534" }}>Name:</span> <span style={{ color: "#15803D" }}>{currentRequired.versionName}</span>
              </div>
              <div>
                <span style={{ fontWeight: "600", color: "#166534" }}>Updated:</span> <span style={{ color: "#15803D" }}>{new Date(currentRequired.updatedAt).toLocaleDateString()}</span>
              </div>
              {currentRequired.releaseNotes && (
                <div>
                  <span style={{ fontWeight: "600", color: "#166534" }}>Notes:</span> <span style={{ color: "#15803D" }}>{currentRequired.releaseNotes}</span>
                </div>
              )}
            </div>
          </div>
        </div>
      )}

      {/* ── Upload Form (Collapsible) ── */}
      {showForm && (
        <div style={{ backgroundColor: "#FFFFFF", borderRadius: "12px", padding: "20px", border: "1px solid #E4E7EC", marginBottom: "24px" }}>
          <h2 style={{ fontSize: "16px", fontWeight: "700", color: "#021A32", marginBottom: "16px", display: "flex", alignItems: "center", gap: "8px" }}>
            <Upload style={{ width: "18px", height: "18px" }} />
            Upload New Version
          </h2>

          <form onSubmit={handleSubmit} style={{ display: "flex", flexDirection: "column", gap: "14px" }}>
            {/* Version Code */}
            <div>
              <label style={{ fontSize: "13px", fontWeight: "600", color: "#344054", marginBottom: "6px", display: "block" }}>
                Version Code
              </label>
              <input
                type="number"
                name="versionCode"
                value={formData.versionCode}
                onChange={handleInputChange}
                placeholder="e.g., 2"
                required
                style={{
                  width: "100%",
                  padding: "10px 12px",
                  border: "1px solid #D0D5DD",
                  borderRadius: "8px",
                  fontSize: "13px",
                  boxSizing: "border-box",
                  outline: "none",
                }}
              />
            </div>

            {/* Version Name */}
            <div>
              <label style={{ fontSize: "13px", fontWeight: "600", color: "#344054", marginBottom: "6px", display: "block" }}>
                Version Name
              </label>
              <input
                type="text"
                name="versionName"
                value={formData.versionName}
                onChange={handleInputChange}
                placeholder="e.g., 1.1"
                required
                style={{
                  width: "100%",
                  padding: "10px 12px",
                  border: "1px solid #D0D5DD",
                  borderRadius: "8px",
                  fontSize: "13px",
                  boxSizing: "border-box",
                  outline: "none",
                }}
              />
            </div>

            {/* APK File Upload */}
            <div>
              <label style={{ fontSize: "13px", fontWeight: "600", color: "#344054", marginBottom: "6px", display: "block" }}>
                APK File
              </label>
              {formData.apkFile ? (
                <div style={{
                  display: "flex",
                  alignItems: "center",
                  justifyContent: "space-between",
                  padding: "10px 12px",
                  border: "1px solid #D0D5DD",
                  borderRadius: "8px",
                  backgroundColor: "#F9FAFB",
                }}>
                  <div style={{ display: "flex", alignItems: "center", gap: "8px", flex: 1 }}>
                    <FileUp style={{ width: "16px", height: "16px", color: "#7C3AED" }} />
                    <span style={{ fontSize: "13px", color: "#344054", fontWeight: "500" }}>
                      {formData.apkFile.name}
                    </span>
                    <span style={{ fontSize: "12px", color: "#667085" }}>
                      ({(formData.apkFile.size / 1024 / 1024).toFixed(2)} MB)
                    </span>
                  </div>
                  <button
                    type="button"
                    onClick={handleRemoveFile}
                    style={{
                      background: "none",
                      border: "none",
                      cursor: "pointer",
                      padding: "0",
                      display: "flex",
                      alignItems: "center",
                    }}
                  >
                    <X style={{ width: "16px", height: "16px", color: "#667085" }} />
                  </button>
                </div>
              ) : (
                <label style={{
                  display: "flex",
                  alignItems: "center",
                  justifyContent: "center",
                  padding: "24px 12px",
                  border: "2px dashed #D0D5DD",
                  borderRadius: "8px",
                  backgroundColor: "#FAFBFC",
                  cursor: "pointer",
                  transition: "all 0.2s",
                }}>
                  <div style={{ textAlign: "center" }}>
                    <Upload style={{ width: "24px", height: "24px", color: "#7C3AED", margin: "0 auto 8px" }} />
                    <div style={{ fontSize: "13px", fontWeight: "600", color: "#344054", marginBottom: "2px" }}>
                      Click to upload APK
                    </div>
                    <div style={{ fontSize: "12px", color: "#667085" }}>
                      or drag and drop
                    </div>
                  </div>
                  <input
                    type="file"
                    name="apkFile"
                    onChange={handleFileChange}
                    accept=".apk"
                    required
                    style={{ display: "none" }}
                  />
                </label>
              )}
            </div>

            {/* Release Notes */}
            <div>
              <label style={{ fontSize: "13px", fontWeight: "600", color: "#344054", marginBottom: "6px", display: "block" }}>
                Release Notes (optional)
              </label>
              <textarea
                name="releaseNotes"
                value={formData.releaseNotes}
                onChange={handleInputChange}
                placeholder="What's new in this version?"
                rows="3"
                style={{
                  width: "100%",
                  padding: "10px 12px",
                  border: "1px solid #D0D5DD",
                  borderRadius: "8px",
                  fontSize: "13px",
                  boxSizing: "border-box",
                  outline: "none",
                  fontFamily: "inherit",
                }}
              />
            </div>

            {/* Submit Button */}
            <button
              type="submit"
              disabled={uploading}
              style={{
                backgroundColor: uploading ? "#D4B5FD" : "#7C3AED",
                color: "#FFFFFF",
                border: "none",
                borderRadius: "8px",
                padding: "10px 16px",
                fontSize: "13px",
                fontWeight: "700",
                cursor: uploading ? "not-allowed" : "pointer",
                display: "flex",
                alignItems: "center",
                justifyContent: "center",
                gap: "8px",
                boxShadow: "0 2px 6px rgba(124, 58, 237, 0.25)",
              }}
            >
              {uploading ? (
                <>
                  <RefreshCw style={{ width: "16px", height: "16px", animation: "spin 1s linear infinite" }} />
                  <span>Uploading...</span>
                </>
              ) : (
                <>
                  <Upload style={{ width: "16px", height: "16px" }} />
                  <span>Upload Version</span>
                </>
              )}
            </button>
          </form>
        </div>
      )}

      {/* ── Version History ── */}
      <div style={{ backgroundColor: "#FFFFFF", borderRadius: "12px", padding: "20px", border: "1px solid #E4E7EC" }}>
        <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", marginBottom: "16px" }}>
          <h2 style={{ fontSize: "16px", fontWeight: "700", color: "#021A32", display: "flex", alignItems: "center", gap: "8px", margin: 0 }}>
            <Package style={{ width: "18px", height: "18px" }} />
            Version History
          </h2>
          <button
            onClick={loadVersionHistory}
            disabled={loading}
            style={{
              background: "none",
              border: "none",
              cursor: "pointer",
              padding: "6px",
              display: "flex",
              alignItems: "center",
              opacity: loading ? 0.5 : 1,
            }}
          >
            <RefreshCw style={{ width: "16px", height: "16px", animation: loading ? "spin 1s linear infinite" : "none" }} />
          </button>
        </div>

        {loading ? (
          <div style={{ textAlign: "center", padding: "32px 0", color: "#667085" }}>
            <RefreshCw style={{ width: "24px", height: "24px", animation: "spin 1s linear infinite", margin: "0 auto 12px" }} />
            Loading...
          </div>
        ) : versionHistory.length === 0 ? (
          <div style={{ textAlign: "center", padding: "32px 0", color: "#667085", fontSize: "13px" }}>
            No versions uploaded yet
          </div>
        ) : (
          <div style={{ overflowX: "auto" }}>
            <table style={{ width: "100%", borderCollapse: "collapse", fontSize: "13px" }}>
              <thead>
                <tr style={{ borderBottom: "1px solid #E4E7EC" }}>
                  <th style={{ textAlign: "left", padding: "12px 0", fontWeight: "700", color: "#344054", fontSize: "12px" }}>Code</th>
                  <th style={{ textAlign: "left", padding: "12px 0", fontWeight: "700", color: "#344054", fontSize: "12px" }}>Name</th>
                  <th style={{ textAlign: "left", padding: "12px 0", fontWeight: "700", color: "#344054", fontSize: "12px" }}>Status</th>
                  <th style={{ textAlign: "left", padding: "12px 0", fontWeight: "700", color: "#344054", fontSize: "12px" }}>Updated</th>
                </tr>
              </thead>
              <tbody>
                {versionHistory.map((version) => (
                  <tr key={version.id} style={{ borderBottom: "1px solid #F2F4F7" }}>
                    <td style={{ padding: "12px 0", color: "#021A32", fontWeight: "600", fontFamily: "monospace" }}>v{version.versionCode}</td>
                    <td style={{ padding: "12px 0", color: "#021A32" }}>{version.versionName}</td>
                    <td style={{ padding: "12px 0" }}>
                      {version.isRequired ? (
                        <span style={{ display: "inline-flex", alignItems: "center", gap: "4px", backgroundColor: "#DCFCE7", color: "#15803D", padding: "4px 8px", borderRadius: "6px", fontSize: "12px", fontWeight: "600" }}>
                          <CheckCircle2 style={{ width: "12px", height: "12px" }} />
                          Required
                        </span>
                      ) : (
                        <span style={{ display: "inline-flex", alignItems: "center", gap: "4px", backgroundColor: "#F3F4F6", color: "#6B7280", padding: "4px 8px", borderRadius: "6px", fontSize: "12px", fontWeight: "600" }}>
                          Optional
                        </span>
                      )}
                    </td>
                    <td style={{ padding: "12px 0", color: "#667085" }}>
                      {new Date(version.updatedAt).toLocaleDateString()}
                    </td>
                    <td style={{ padding: "12px 0" }}>
                      <button
                        onClick={() => handleDeleteVersion(version.id)}
                        style={{
                          background: "none",
                          border: "none",
                          cursor: "pointer",
                          padding: "4px 8px",
                          borderRadius: "6px",
                          display: "flex",
                          alignItems: "center",
                          gap: "4px",
                          color: "#DC2626",
                          fontSize: "12px",
                          fontWeight: "600",
                          transition: "all 0.2s",
                        }}
                        onMouseEnter={(e) => e.target.style.backgroundColor = "#FEE2E2"}
                        onMouseLeave={(e) => e.target.style.backgroundColor = "transparent"}
                      >
                        <Trash2 style={{ width: "14px", height: "14px" }} />
                        Delete
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* ── Delete Version Modal ── */}
      {deleteModal && (
        <div style={{
          position: "fixed",
          inset: 0,
          backgroundColor: "rgba(0, 0, 0, 0.5)",
          display: "flex",
          alignItems: "center",
          justifyContent: "center",
          zIndex: 50,
        }}>
          <div style={{
            backgroundColor: "#FFFFFF",
            borderRadius: "12px",
            padding: "24px",
            maxWidth: "400px",
            width: "90%",
            border: "1px solid #E4E7EC",
            boxShadow: "0 4px 12px rgba(0, 0, 0, 0.15)",
          }}>
            <h2 style={{ fontSize: "16px", fontWeight: "700", color: "#021A32", marginBottom: "8px", margin: "0 0 8px 0" }}>
              Delete Version
            </h2>
            <p style={{ fontSize: "13px", color: "#667085", marginBottom: "16px", margin: "0 0 16px 0" }}>
              Enter password to confirm deletion
            </p>

            <form onSubmit={handleDeleteConfirm} style={{ display: "flex", flexDirection: "column", gap: "12px" }}>
              <div>
                <label style={{ fontSize: "13px", fontWeight: "600", color: "#344054", marginBottom: "6px", display: "block" }}>
                  Password
                </label>
                <input
                  type="password"
                  value={deletePassword}
                  onChange={(e) => {
                    setDeletePassword(e.target.value);
                    setDeletePasswordError("");
                  }}
                  placeholder="Enter password"
                  autoFocus
                  style={{
                    width: "100%",
                    padding: "10px 12px",
                    border: `1px solid ${deletePasswordError ? "#F87171" : "#D0D5DD"}`,
                    borderRadius: "8px",
                    fontSize: "13px",
                    boxSizing: "border-box",
                    outline: "none",
                    backgroundColor: deletePasswordError ? "#FEF2F2" : "#FFFFFF",
                  }}
                />
              </div>

              {deletePasswordError && (
                <div style={{
                  backgroundColor: "#FEE2E2",
                  border: "1px solid #FECACA",
                  color: "#DC2626",
                  padding: "8px 12px",
                  borderRadius: "6px",
                  fontSize: "12px",
                  fontWeight: "500",
                }}>
                  {deletePasswordError}
                </div>
              )}

              <div style={{ display: "flex", gap: "12px", marginTop: "8px" }}>
                <button
                  type="button"
                  onClick={() => {
                    setDeleteModal(false);
                    setDeleteVersionId(null);
                    setDeletePassword("");
                    setDeletePasswordError("");
                  }}
                  style={{
                    flex: 1,
                    backgroundColor: "#F3F4F6",
                    color: "#374151",
                    border: "none",
                    borderRadius: "8px",
                    padding: "10px 16px",
                    fontSize: "13px",
                    fontWeight: "600",
                    cursor: "pointer",
                  }}
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={deleting}
                  style={{
                    flex: 1,
                    backgroundColor: deleting ? "#FECACA" : "#DC2626",
                    color: "#FFFFFF",
                    border: "none",
                    borderRadius: "8px",
                    padding: "10px 16px",
                    fontSize: "13px",
                    fontWeight: "600",
                    cursor: deleting ? "not-allowed" : "pointer",
                  }}
                >
                  {deleting ? "Deleting..." : "Delete"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* ── Password Protection Modal ── */}
      {passwordModal && (
        <div style={{
          position: "fixed",
          inset: 0,
          backgroundColor: "rgba(0, 0, 0, 0.5)",
          display: "flex",
          alignItems: "center",
          justifyContent: "center",
          zIndex: 50,
        }}>
          <div style={{
            backgroundColor: "#FFFFFF",
            borderRadius: "12px",
            padding: "24px",
            maxWidth: "400px",
            width: "90%",
            border: "1px solid #E4E7EC",
            boxShadow: "0 4px 12px rgba(0, 0, 0, 0.15)",
          }}>
            <h2 style={{ fontSize: "16px", fontWeight: "700", color: "#021A32", marginBottom: "8px", margin: "0 0 8px 0" }}>
              Confirm Upload
            </h2>
            <p style={{ fontSize: "13px", color: "#667085", marginBottom: "16px", margin: "0 0 16px 0" }}>
              Enter the access password to confirm version upload
            </p>

            <form onSubmit={handlePasswordSubmit} style={{ display: "flex", flexDirection: "column", gap: "12px" }}>
              <div>
                <label style={{ fontSize: "13px", fontWeight: "600", color: "#344054", marginBottom: "6px", display: "block" }}>
                  Password
                </label>
                <input
                  type="password"
                  value={passwordInput}
                  onChange={(e) => {
                    setPasswordInput(e.target.value);
                    setPasswordError("");
                  }}
                  placeholder="Enter password"
                  autoFocus
                  style={{
                    width: "100%",
                    padding: "10px 12px",
                    border: `1px solid ${passwordError ? "#F87171" : "#D0D5DD"}`,
                    borderRadius: "8px",
                    fontSize: "13px",
                    boxSizing: "border-box",
                    outline: "none",
                    backgroundColor: passwordError ? "#FEF2F2" : "#FFFFFF",
                  }}
                />
              </div>

              {passwordError && (
                <div style={{
                  backgroundColor: "#FEE2E2",
                  border: "1px solid #FECACA",
                  color: "#DC2626",
                  padding: "8px 12px",
                  borderRadius: "6px",
                  fontSize: "12px",
                  fontWeight: "500",
                }}>
                  {passwordError}
                </div>
              )}

              <div style={{ display: "flex", gap: "12px", marginTop: "8px" }}>
                <button
                  type="button"
                  onClick={() => {
                    setPasswordModal(false);
                    setPasswordInput("");
                    setPasswordError("");
                  }}
                  style={{
                    flex: 1,
                    backgroundColor: "#F3F4F6",
                    color: "#374151",
                    border: "none",
                    borderRadius: "8px",
                    padding: "10px 16px",
                    fontSize: "13px",
                    fontWeight: "600",
                    cursor: "pointer",
                  }}
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={uploading}
                  style={{
                    flex: 1,
                    backgroundColor: uploading ? "#D4B5FD" : "#7C3AED",
                    color: "#FFFFFF",
                    border: "none",
                    borderRadius: "8px",
                    padding: "10px 16px",
                    fontSize: "13px",
                    fontWeight: "600",
                    cursor: uploading ? "not-allowed" : "pointer",
                  }}
                >
                  {uploading ? "Uploading..." : "Confirm"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      <style>{`
        @keyframes spin {
          from { transform: rotate(0deg); }
          to { transform: rotate(360deg); }
        }
      `}</style>
    </div>
  );
}
