"use client";

import React, { useState, useEffect } from "react";
import { Upload, AlertCircle, CheckCircle, Download, X } from "lucide-react";
import { toast } from "react-toastify";
import { boothsApi } from "@/lib/api";
import { post } from "@/lib/api/methods";
import SearchableSelect from "@/components/ui/SearchableSelect";

export default function VisitorLogBulkUpload() {
  const [localities, setLocalities] = useState([]);
  const [booths, setBooths] = useState([]);
  const [selectedLocality, setSelectedLocality] = useState("");
  const [selectedBooth, setSelectedBooth] = useState("");
  const [file, setFile] = useState(null);
  const [parsing, setParsing] = useState(false);
  const [validating, setValidating] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [previewData, setPreviewData] = useState(null);
  const [allowedValues, setAllowedValues] = useState(null);

  // Load booths
  useEffect(() => {
    boothsApi.list().then(res => {
      if (res.success) {
        const locs = [...new Map(res.data.booths.map(b => [b.localityId, b.locality])).values()].filter(Boolean);
        setLocalities(locs.map(l => ({ value: l.id, label: l.name })));
        setBooths(res.data.booths || []);
      }
    });
  }, []);

  // Filter booths by locality
  const boothOptions = selectedLocality
    ? booths
        .filter(b => b.localityId === selectedLocality)
        .map(b => ({ value: b.id, label: `#${b.boothNumber} — ${b.name}` }))
    : [];

  const handleFileSelect = (e) => {
    const selectedFile = e.target.files?.[0];
    if (!selectedFile) return;

    if (!selectedFile.name.match(/\.(xlsx|xls|csv)$/)) {
      toast.error("Please select a valid Excel file (.xlsx, .xls, or .csv)");
      return;
    }

    setFile(selectedFile);
    setPreviewData(null);
  };

  const parseExcelFile = async () => {
    if (!file || !selectedBooth) {
      toast.error("Please select both booth and Excel file");
      return;
    }

    setParsing(true);
    setValidating(true);

    try {
      // Send file to backend for parsing and validation
      const formData = new FormData();
      formData.append("file", file);
      formData.append("boothId", selectedBooth);

      const response = await post("/api/visitor-logs/bulk/validate", formData, {
        headers: { "Content-Type": "multipart/form-data" },
      });

      if (!response.success) {
        toast.error(response.message || "Validation failed");
        setValidating(false);
        setParsing(false);
        return;
      }

      setPreviewData(response.data);
      setAllowedValues(response.data.allowedValues);
      toast.success(`Parsed ${response.data.total} records`);
    } catch (err) {
      console.error("Parse error:", err);
      toast.error("Failed to parse file");
    } finally {
      setParsing(false);
      setValidating(false);
    }
  };

  const handleConfirmUpload = async () => {
    if (!previewData?.validRecords || previewData.validRecords.length === 0) {
      toast.error("No valid records to upload");
      return;
    }

    setUploading(true);
    try {
      const response = await post("/api/visitor-logs/bulk/confirm", {
        validatedRecords: previewData.validRecords,
      });

      if (response.success) {
        toast.success(`${response.data.created} records uploaded successfully!`);
        // Reset form
        setFile(null);
        setSelectedBooth("");
        setPreviewData(null);
        setAllowedValues(null);
      } else {
        toast.error(response.message || "Upload failed");
      }
    } catch (err) {
      toast.error("Upload failed");
    } finally {
      setUploading(false);
    }
  };

  const downloadTemplate = () => {
    const headers = [
      "visitorName",
      "purposeOfVisit",
      "address",
      "contactNumber",
      "purposeCategory",
      "visitDate",
      "handledByStaff",
      "status",
      "remarks",
    ];

    const templateRow = [
      "Visitor Name",
      "Purpose description",
      "Street address",
      "+919876543210",
      "Personal Work",
      new Date().toISOString().slice(0, 16),
      "Staff name",
      "Pending",
      "Optional remarks",
    ];

    const csv = [headers.join(","), templateRow.join(",")].join("\n");
    const blob = new Blob([csv], { type: "text/csv;charset=utf-8;" });
    const link = document.createElement("a");
    link.href = URL.createObjectURL(blob);
    link.download = "visitor_logs_template.csv";
    link.click();
  };

  return (
    <div style={{ maxWidth: "1000px", margin: "0 auto", padding: "24px" }}>
      <style>{`
        .upload-container {
          background: #fff;
          border: 1px solid #E4E7EC;
          border-radius: 12px;
          padding: 24px;
        }
        .section-title {
          font-size: 18px;
          font-weight: 700;
          color: #021A32;
          margin-bottom: 20px;
        }
        .step-box {
          background: #F9FAFB;
          border: 1px solid #E4E7EC;
          border-radius: 10px;
          padding: 16px;
          margin-bottom: 16px;
        }
        .step-label {
          font-size: 12px;
          font-weight: 600;
          color: #98A2B3;
          text-transform: uppercase;
          letter-spacing: 0.04em;
          margin-bottom: 8px;
        }
        .select-wrapper {
          margin-bottom: 16px;
        }
        .file-input-wrapper {
          display: flex;
          gap: 12px;
          margin-top: 12px;
        }
        .btn-primary {
          padding: 10px 20px;
          background: #021A32;
          color: #fff;
          border: none;
          border-radius: 8px;
          cursor: pointer;
          font-weight: 600;
          font-size: 14px;
        }
        .btn-primary:hover:not(:disabled) {
          background: #0D2540;
        }
        .btn-primary:disabled {
          opacity: 0.5;
          cursor: not-allowed;
        }
        .btn-secondary {
          padding: 10px 20px;
          background: #fff;
          color: #021A32;
          border: 1px solid #D0D5DD;
          border-radius: 8px;
          cursor: pointer;
          font-weight: 600;
          font-size: 14px;
        }
        .btn-secondary:hover {
          background: #F9FAFB;
        }
        .btn-success {
          padding: 10px 20px;
          background: #027A48;
          color: #fff;
          border: none;
          border-radius: 8px;
          cursor: pointer;
          font-weight: 600;
          font-size: 14px;
        }
        .btn-success:hover:not(:disabled) {
          background: #065F46;
        }
        .btn-success:disabled {
          opacity: 0.5;
          cursor: not-allowed;
        }
        .allowed-columns {
          background: #ECFDF3;
          border: 1px solid #A7F3D0;
          border-radius: 8px;
          padding: 12px;
          margin-top: 12px;
        }
        .allowed-columns-title {
          font-weight: 600;
          color: #065F46;
          margin-bottom: 8px;
          font-size: 13px;
        }
        .column-list {
          display: grid;
          grid-template-columns: repeat(2, 1fr);
          gap: 8px;
          font-size: 12px;
          color: #059669;
        }
        .preview-section {
          margin-top: 24px;
          padding-top: 24px;
          border-top: 1px solid #E4E7EC;
        }
        .preview-stats {
          display: grid;
          grid-template-columns: repeat(3, 1fr);
          gap: 12px;
          margin-bottom: 20px;
        }
        .stat-card {
          background: #F9FAFB;
          border: 1px solid #E4E7EC;
          border-radius: 10px;
          padding: 12px;
          text-align: center;
        }
        .stat-label {
          font-size: 11px;
          color: #98A2B3;
          font-weight: 500;
          margin-bottom: 4px;
        }
        .stat-value {
          font-size: 24px;
          font-weight: 700;
          color: #021A32;
        }
        .error-list {
          background: #FEF2F2;
          border: 1px solid #FECACA;
          border-radius: 8px;
          padding: 12px;
          margin-bottom: 16px;
          max-height: 300px;
          overflow-y: auto;
        }
        .error-item {
          padding: 8px;
          margin-bottom: 8px;
          background: #fff;
          border-left: 3px solid #D92D20;
          border-radius: 4px;
          font-size: 12px;
          color: #344054;
        }
        .error-row {
          font-weight: 600;
          color: #D92D20;
          margin-bottom: 2px;
        }
        .allowed-values {
          background: #FFFAEB;
          border: 1px solid #FDE68A;
          border-radius: 8px;
          padding: 12px;
          margin-top: 12px;
        }
        .allowed-values-title {
          font-weight: 600;
          color: #B54708;
          margin-bottom: 8px;
          font-size: 13px;
        }
        .value-grid {
          display: grid;
          grid-template-columns: repeat(2, 1fr);
          gap: 12px;
          font-size: 12px;
        }
        .value-category {
          background: #fff;
          padding: 8px;
          border-radius: 6px;
          border: 1px solid #FDE68A;
        }
        .category-label {
          font-weight: 600;
          color: #B54708;
          margin-bottom: 4px;
          font-size: 11px;
        }
        .category-values {
          color: #92400E;
          font-size: 11px;
          line-height: 1.4;
        }
      `}</style>

      <div className="upload-container">
        <h2 className="section-title">📊 Sakhi Data Bulk Upload</h2>

        {/* Step 1: Locality Selection */}
        <div className="step-box">
          <div className="step-label">Step 1: Select Locality</div>
          <SearchableSelect
            options={localities}
            value={selectedLocality}
            onChange={setSelectedLocality}
            placeholder="Select locality…"
            searchPlaceholder="Search locality…"
            height={38}
          />
        </div>

        {/* Step 2: Booth Selection */}
        {selectedLocality && (
          <div className="step-box">
            <div className="step-label">Step 2: Select Booth</div>
            <SearchableSelect
              options={boothOptions}
              value={selectedBooth}
              onChange={setSelectedBooth}
              placeholder={boothOptions.length === 0 ? "No booths found" : "Select booth…"}
              searchPlaceholder="Search booth…"
              height={38}
              disabled={boothOptions.length === 0}
            />
          </div>
        )}

        {/* Step 3: File Upload */}
        {selectedBooth && (
          <div className="step-box">
            <div className="step-label">Step 3: Upload Excel File</div>

            <div style={{ marginBottom: "12px" }}>
              <label style={{ fontSize: "13px", color: "#667085", display: "block", marginBottom: "8px" }}>
                📋 Allowed Columns (Excel should have these headers):
              </label>
              <div className="allowed-columns">
                <div className="column-list">
                  <div>✓ visitorName (required)</div>
                  <div>✓ purposeOfVisit (required)</div>
                  <div>✓ address (optional)</div>
                  <div>✓ contactNumber (optional)</div>
                  <div>✓ purposeCategory (optional)</div>
                  <div>✓ visitDate (optional)</div>
                  <div>✓ handledByStaff (optional)</div>
                  <div>✓ status (optional)</div>
                  <div>✓ remarks (optional)</div>
                </div>
              </div>
            </div>

            <div className="file-input-wrapper">
              <label
                style={{
                  flex: 1,
                  padding: "12px 16px",
                  border: "2px dashed #D0D5DD",
                  borderRadius: "8px",
                  textAlign: "center",
                  cursor: "pointer",
                  background: file ? "#EFF8FF" : "#FFFFFF",
                  transition: "all 0.2s",
                }}
              >
                <input
                  type="file"
                  accept=".xlsx,.xls,.csv"
                  onChange={handleFileSelect}
                  style={{ display: "none" }}
                  disabled={parsing || validating}
                />
                <div style={{ fontSize: "13px", fontWeight: "600", color: file ? "#175CD3" : "#667085" }}>
                  <Upload style={{ width: "16px", height: "16px", display: "inline", marginRight: "6px" }} />
                  {file ? file.name : "Click to select Excel file"}
                </div>
              </label>

              <button onClick={downloadTemplate} className="btn-secondary" title="Download template">
                <Download style={{ width: "14px", height: "14px", marginRight: "4px" }} />
                Template
              </button>
            </div>

            {file && (
              <button
                onClick={parseExcelFile}
                className="btn-primary"
                disabled={parsing || validating}
                style={{ marginTop: "12px", width: "100%" }}
              >
                {parsing ? "Parsing…" : validating ? "Validating…" : "Parse & Validate"}
              </button>
            )}

            {/* Allowed Values Reference */}
            {selectedBooth && (
              <div className="allowed-values">
                <div className="allowed-values-title">📋 Reference: Allowed Values</div>
                <div className="value-grid">
                  <div className="value-category">
                    <div className="category-label">Status:</div>
                    <div className="category-values">Pending, In Progress, Action Taken, Completed</div>
                  </div>
                  <div className="value-category">
                    <div className="category-label">Contact Format:</div>
                    <div className="category-values">10-15 digits (e.g., 9876543210 or +919876543210)</div>
                  </div>
                  <div className="value-category">
                    <div className="category-label">Purpose Categories:</div>
                    <div className="category-values">Personal Work, Village Development, Police/Legal, Sanitation, Financial Help, Grievance, DO Letter, Other</div>
                  </div>
                </div>
              </div>
            )}
          </div>
        )}

        {/* Preview Section */}
        {previewData && (
          <div className="preview-section">
            <h3 className="section-title">📊 Preview & Validation Results</h3>

            <div className="preview-stats">
              <div className="stat-card">
                <div className="stat-label">Total Records</div>
                <div className="stat-value">{previewData.total}</div>
              </div>
              <div className="stat-card">
                <div className="stat-label">✓ Valid</div>
                <div className="stat-value" style={{ color: "#027A48" }}>{previewData.valid}</div>
              </div>
              <div className="stat-card">
                <div className="stat-label">✗ Invalid</div>
                <div className="stat-value" style={{ color: previewData.invalid > 0 ? "#D92D20" : "#027A48" }}>
                  {previewData.invalid}
                </div>
              </div>
            </div>

            {/* Errors */}
            {previewData.errors.length > 0 && (
              <div>
                <label style={{ fontSize: "13px", fontWeight: "600", color: "#D92D20", display: "block", marginBottom: "8px" }}>
                  <AlertCircle style={{ width: "14px", height: "14px", display: "inline", marginRight: "4px" }} />
                  Errors Found ({previewData.errors.length} rows)
                </label>
                <div className="error-list">
                  {previewData.errors.map((err, idx) => (
                    <div key={idx} className="error-item">
                      <div className="error-row">Row {err.rowIndex}: {err.data.sakhiName || "Unknown"}</div>
                      {err.errors.map((e, i) => (
                        <div key={i} style={{ marginLeft: "12px", color: "#667085" }}>• {e}</div>
                      ))}
                    </div>
                  ))}
                </div>
              </div>
            )}

            {/* Valid Records Summary */}
            {previewData.valid > 0 && (
              <div style={{ marginTop: "16px", padding: "12px", background: "#ECFDF3", borderRadius: "8px", border: "1px solid #A7F3D0" }}>
                <div style={{ fontSize: "13px", fontWeight: "600", color: "#065F46", marginBottom: "8px" }}>
                  <CheckCircle style={{ width: "14px", height: "14px", display: "inline", marginRight: "4px" }} />
                  Ready to Upload ({previewData.valid} valid records)
                </div>
                <button
                  onClick={handleConfirmUpload}
                  className="btn-success"
                  disabled={uploading}
                  style={{ marginTop: "8px", width: "100%" }}
                >
                  {uploading ? "Uploading…" : `✓ Confirm & Upload ${previewData.valid} Records`}
                </button>
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  );
}
