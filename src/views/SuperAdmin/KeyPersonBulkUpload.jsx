"use client";

import React, { useState, useEffect } from "react";
import { Upload, AlertCircle, CheckCircle, X, Plus } from "lucide-react";
import { toast } from "react-toastify";
import { boothsApi, keyPersonsApi } from "@/lib/api/endpoints";
import SearchableSelect from "@/components/ui/SearchableSelect";

const EXPECTED_COLUMNS = [
  "Category (श्रेणी)",
  "Contact Name (नाम)",
  "Mobile Number (मोबाइल)",
  "Party Leaning (राजनीतिक झुकाव)",
  "Voter List Status (मतदाता सूची)",
  "Local Ground Issues & Political Feedback",
];

export default function KeyPersonBulkUpload({ boothId: fixedBoothId, localityId: fixedLocalityId, onClose, onDone, embedded = false }) {
  const [localities, setLocalities] = useState([]);
  const [booths, setBooths] = useState([]);
  const [selectedLocality, setSelectedLocality] = useState(fixedLocalityId || "");
  const [selectedBooth, setSelectedBooth] = useState(fixedBoothId || "");
  const [file, setFile] = useState(null);
  const [validating, setValidating] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [previewData, setPreviewData] = useState(null);

  useEffect(() => {
    boothsApi.list().then(res => {
      if (res.success) {
        const locs = [...new Map(res.data.booths.map(b => [b.localityId, b.locality])).values()].filter(Boolean);
        setLocalities(locs.map(l => ({ value: l.id, label: l.name })));
        setBooths(res.data.booths || []);
      }
    });
  }, []);

  const boothOptions = selectedLocality
    ? booths.filter(b => b.localityId === selectedLocality).map(b => ({ value: b.id, label: `#${b.boothNumber} — ${b.name || ""}` }))
    : [];

  const handleFileSelect = (e) => {
    const f = e.target.files?.[0];
    if (!f) return;
    if (!f.name.match(/\.(xlsx|xls|csv)$/i)) { toast.error("Please select a valid Excel/CSV file"); return; }
    setFile(f);
    setPreviewData(null);
  };

  const parseAndValidate = async () => {
    if (!file || !selectedBooth) { toast.error("Please select a booth and an Excel file"); return; }
    setValidating(true);
    try {
      const formData = new FormData();
      formData.append("file", file);
      formData.append("boothId", selectedBooth);
      const res = await keyPersonsApi.bulkValidate(formData);
      if (!res.success) { toast.error(res.message || "Validation failed"); return; }
      setPreviewData(res.data);
      toast.success(`Parsed ${res.data.total} rows`);
    } catch (err) {
      console.error("Validate error:", err);
      toast.error("Failed to parse file");
    } finally {
      setValidating(false);
    }
  };

  const confirmUpload = async () => {
    if (!previewData?.validRecords?.length) { toast.error("No valid records to upload"); return; }
    setUploading(true);
    try {
      const res = await keyPersonsApi.bulkConfirm({ boothId: selectedBooth, validatedRecords: previewData.validRecords });
      if (res.success) {
        toast.success(res.message || `${res.data.created} key persons uploaded`);
        setFile(null);
        setPreviewData(null);
        if (onDone) onDone();
      } else {
        toast.error(res.message || "Upload failed");
      }
    } catch (err) {
      toast.error("Upload failed");
    } finally {
      setUploading(false);
    }
  };

  const box = { background: "#F9FAFB", border: "1px solid #E4E7EC", borderRadius: 10, padding: 16, marginBottom: 16 };
  const label = { fontSize: 12, fontWeight: 600, color: "#98A2B3", textTransform: "uppercase", letterSpacing: "0.04em", marginBottom: 8 };

  const body = (
      <div style={{ background: "#fff", borderRadius: 12, maxWidth: 820, width: "100%", maxHeight: embedded ? "none" : "90vh", overflowY: "auto", padding: 24, margin: embedded ? "0 auto" : undefined, border: embedded ? "1px solid #E4E7EC" : undefined }}>
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 20 }}>
          <h2 style={{ fontSize: 18, fontWeight: 700, color: "#021A32" }}>📊 Key Persons Bulk Upload</h2>
          {!embedded && <button onClick={onClose} style={{ background: "none", border: "none", cursor: "pointer", color: "#64748B" }}><X size={20} /></button>}
        </div>

        {!fixedBoothId && (
          <>
            <div style={box}>
              <div style={label}>Step 1: Select Village / Locality</div>
              <SearchableSelect options={localities} value={selectedLocality} onChange={(v) => { setSelectedLocality(v); setSelectedBooth(""); }} placeholder="Select locality…" searchPlaceholder="Search locality…" height={38} />
            </div>
            {selectedLocality && (
              <div style={box}>
                <div style={label}>Step 2: Select Booth</div>
                <SearchableSelect options={boothOptions} value={selectedBooth} onChange={setSelectedBooth} placeholder={boothOptions.length === 0 ? "No booths found" : "Select booth…"} searchPlaceholder="Search booth…" height={38} disabled={boothOptions.length === 0} />
              </div>
            )}
          </>
        )}

        {selectedBooth && (
          <div style={box}>
            <div style={label}>{fixedBoothId ? "Upload Excel File" : "Step 3: Upload Excel File"}</div>

            <div style={{ background: "#ECFDF3", border: "1px solid #A7F3D0", borderRadius: 8, padding: 12, marginBottom: 12 }}>
              <div style={{ fontWeight: 600, color: "#065F46", marginBottom: 8, fontSize: 13 }}>Expected columns (Village / Booth / Block are ignored — booth chosen above):</div>
              <div style={{ display: "grid", gridTemplateColumns: "repeat(2, 1fr)", gap: 6, fontSize: 12, color: "#059669" }}>
                {EXPECTED_COLUMNS.map(c => <div key={c}>✓ {c}</div>)}
              </div>
            </div>

            <label style={{ display: "block", padding: "12px 16px", border: "2px dashed #D0D5DD", borderRadius: 8, textAlign: "center", cursor: "pointer", background: file ? "#EFF8FF" : "#fff" }}>
              <input type="file" accept=".xlsx,.xls,.csv" onChange={handleFileSelect} style={{ display: "none" }} disabled={validating} />
              <span style={{ fontSize: 13, fontWeight: 600, color: file ? "#175CD3" : "#667085" }}>
                <Upload style={{ width: 16, height: 16, display: "inline", marginRight: 6 }} />
                {file ? file.name : "Click to select Excel file"}
              </span>
            </label>

            {file && (
              <button onClick={parseAndValidate} disabled={validating} style={{ marginTop: 12, width: "100%", padding: "10px 20px", background: "#021A32", color: "#fff", border: "none", borderRadius: 8, cursor: "pointer", fontWeight: 600, fontSize: 14, opacity: validating ? 0.5 : 1 }}>
                {validating ? "Parsing & Validating…" : "Parse & Validate"}
              </button>
            )}
          </div>
        )}

        {previewData && (
          <div style={{ marginTop: 16, paddingTop: 20, borderTop: "1px solid #E4E7EC" }}>
            <h3 style={{ fontSize: 16, fontWeight: 700, color: "#021A32", marginBottom: 16 }}>Preview & Validation</h3>

            <div style={{ display: "grid", gridTemplateColumns: "repeat(3, 1fr)", gap: 12, marginBottom: 20 }}>
              {[["Total Rows", previewData.total, "#021A32"], ["Valid", previewData.valid, "#027A48"], ["Invalid", previewData.invalid, previewData.invalid > 0 ? "#D92D20" : "#027A48"]].map(([l, v, c]) => (
                <div key={l} style={{ background: "#F9FAFB", border: "1px solid #E4E7EC", borderRadius: 10, padding: 12, textAlign: "center" }}>
                  <div style={{ fontSize: 11, color: "#98A2B3", fontWeight: 500, marginBottom: 4 }}>{l}</div>
                  <div style={{ fontSize: 24, fontWeight: 700, color: c }}>{v}</div>
                </div>
              ))}
            </div>

            {/* Category summary */}
            {previewData.categorySummary?.length > 0 && (
              <div style={{ marginBottom: 16 }}>
                <div style={{ fontSize: 13, fontWeight: 600, color: "#344054", marginBottom: 8 }}>Categories in this file</div>
                <div style={{ display: "flex", flexDirection: "column", gap: 8 }}>
                  {previewData.categorySummary.map((c) => (
                    <div key={c.categoryName} style={{ display: "flex", alignItems: "center", justifyContent: "space-between", padding: "10px 12px", borderRadius: 8, background: c.exists ? "#EFF8FF" : "#FFFAEB", border: `1px solid ${c.exists ? "#B2DDFF" : "#FDE68A"}` }}>
                      <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
                        {c.exists
                          ? <CheckCircle size={16} color="#175CD3" />
                          : <Plus size={16} color="#B54708" />}
                        <span style={{ fontWeight: 600, fontSize: 13, color: "#0F172A" }}>{c.label}</span>
                        <span style={{ fontSize: 11, fontWeight: 600, color: c.exists ? "#175CD3" : "#B54708" }}>
                          {c.exists ? "Already exists" : "Will be created"}
                        </span>
                      </div>
                      <span style={{ fontSize: 13, fontWeight: 700, color: "#344054" }}>{c.count} {c.count === 1 ? "record" : "records"}</span>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {/* Errors */}
            {previewData.errors?.length > 0 && (
              <div style={{ marginBottom: 16 }}>
                <div style={{ fontSize: 13, fontWeight: 600, color: "#D92D20", marginBottom: 8 }}>
                  <AlertCircle style={{ width: 14, height: 14, display: "inline", marginRight: 4 }} />
                  Skipped rows ({previewData.errors.length})
                </div>
                <div style={{ background: "#FEF2F2", border: "1px solid #FECACA", borderRadius: 8, padding: 12, maxHeight: 220, overflowY: "auto" }}>
                  {previewData.errors.map((err, idx) => (
                    <div key={idx} style={{ padding: 8, marginBottom: 8, background: "#fff", borderLeft: "3px solid #D92D20", borderRadius: 4, fontSize: 12 }}>
                      <div style={{ fontWeight: 600, color: "#D92D20" }}>Row {err.rowIndex}</div>
                      {err.errors.map((e, i) => <div key={i} style={{ marginLeft: 12, color: "#667085" }}>• {e}</div>)}
                    </div>
                  ))}
                </div>
              </div>
            )}

            {previewData.valid > 0 && (
              <button onClick={confirmUpload} disabled={uploading} style={{ width: "100%", padding: "10px 20px", background: "#027A48", color: "#fff", border: "none", borderRadius: 8, cursor: "pointer", fontWeight: 600, fontSize: 14, opacity: uploading ? 0.5 : 1 }}>
                {uploading ? "Uploading…" : `✓ Confirm & Upload ${previewData.valid} Records`}
              </button>
            )}
          </div>
        )}
      </div>
  );

  if (embedded) return body;

  return (
    <div style={{ position: "fixed", inset: 0, background: "rgba(0,0,0,0.5)", display: "flex", alignItems: "center", justifyContent: "center", zIndex: 1000, padding: 20 }}>
      {body}
    </div>
  );
}
