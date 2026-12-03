"use client";

import React, { useState, useEffect, useCallback } from "react";
import { Contact, Upload, List, Trash2, Search } from "lucide-react";
import { toast } from "react-toastify";
import { keyPersonsApi, keyPersonCategoriesApi, boothsApi } from "@/lib/api/endpoints";
import SearchableSelect from "@/components/ui/SearchableSelect";
import KeyPersonBulkUpload from "@/views/SuperAdmin/KeyPersonBulkUpload";
import { useLanguage } from "@/context/LanguageContext";

export default function KeyPersonsPage() {
  const { t } = useLanguage();
  const [tab, setTab] = useState("list");

  const [categories, setCategories] = useState([]);
  const [localities, setLocalities] = useState([]);
  const [booths, setBooths] = useState([]);

  const [fCategory, setFCategory] = useState("");
  const [fLocality, setFLocality] = useState("");
  const [fBooth, setFBooth] = useState("");
  const [search, setSearch] = useState("");

  const [rows, setRows] = useState([]);
  const [loading, setLoading] = useState(false);
  const [page, setPage] = useState(1);
  const [total, setTotal] = useState(0);
  const [totalPages, setTotalPages] = useState(1);

  const [deleteTarget, setDeleteTarget] = useState(null); // key person pending deletion
  const [deleting, setDeleting] = useState(false);

  // Load filter option sources
  useEffect(() => {
    keyPersonCategoriesApi.list().then(r => { if (r?.success) setCategories(r.data?.categories || []); }).catch(() => {});
    boothsApi.list().then(r => {
      if (r?.success) {
        const locs = [...new Map(r.data.booths.map(b => [b.localityId, b.locality])).values()].filter(Boolean);
        setLocalities(locs.map(l => ({ value: l.id, label: l.name })));
        setBooths(r.data.booths || []);
      }
    }).catch(() => {});
  }, []);

  const boothSource = fLocality ? booths.filter(b => b.localityId === fLocality) : booths;
  const boothOptions = [{ value: "", label: "All booths" }, ...boothSource.map(b => ({ value: b.id, label: `#${b.boothNumber} — ${b.name || ""}` }))];
  const localityOptions = [{ value: "", label: "All localities" }, ...localities];
  const categoryOptions = [{ value: "", label: "All categories" }, ...categories.map(c => ({ value: c.id, label: c.label }))];

  const fetchData = useCallback(() => {
    setLoading(true);
    keyPersonsApi.list({ categoryId: fCategory, localityId: fLocality, boothId: fBooth, search, page, limit: 25 })
      .then(r => {
        if (r?.success) {
          setRows(r.data.keyPersons || []);
          setTotal(r.data.total || 0);
          setTotalPages(r.data.totalPages || 1);
        }
      })
      .catch(() => {})
      .finally(() => setLoading(false));
  }, [fCategory, fLocality, fBooth, search, page]);

  useEffect(() => { if (tab === "list") fetchData(); }, [tab, fetchData]);

  const confirmDelete = async () => {
    if (!deleteTarget) return;
    setDeleting(true);
    try {
      const r = await keyPersonsApi.delete(deleteTarget.id);
      if (r?.success) { toast.success("Deleted"); setDeleteTarget(null); fetchData(); }
      else toast.error(r?.message || "Failed to delete");
    } catch { toast.error("Failed to delete"); }
    finally { setDeleting(false); }
  };

  const th   = { padding: "10px 14px", background: "#F8FAFC", fontWeight: 600, color: "#64748B", fontSize: 11.5, textAlign: "left", borderBottom: "1px solid #E8EDF2", whiteSpace: "nowrap" };
  const cell = { padding: "10px 14px", borderBottom: "1px solid #F8FAFC", fontSize: 13, color: "#334155", verticalAlign: "middle" };

  const tabBtn = (active) => ({
    display: "flex", alignItems: "center", gap: 6, padding: "9px 16px", fontSize: 13, fontWeight: 600,
    cursor: "pointer", border: "none", borderRadius: 8, background: active ? "#0A2342" : "#fff",
    color: active ? "#fff" : "#64748B", borderBottom: active ? "none" : "1px solid transparent",
  });

  const detailsOf = (kp) => {
    const fields = kp.category?.fields || [];
    const skip = new Set(["name", "mobile"]);
    return fields.filter(f => !skip.has(f.key) && kp.data?.[f.key])
      .map(f => `${f.label}: ${kp.data[f.key]}`).join(" · ") || "—";
  };

  return (
    <div style={{ padding: 24, maxWidth: 1400, margin: "0 auto" }}>
      <div style={{ display: "flex", alignItems: "center", gap: 10, marginBottom: 20 }}>
        <Contact size={24} color="#0A2342" />
        <h1 style={{ fontSize: 22, fontWeight: 700, color: "#0A2342" }}>{t("nav.keyPersons") || "Key Persons"}</h1>
      </div>

      {/* Tabs */}
      <div style={{ display: "flex", gap: 8, marginBottom: 20, background: "#F1F5F9", padding: 4, borderRadius: 10, width: "fit-content" }}>
        <button style={tabBtn(tab === "list")} onClick={() => setTab("list")}><List size={15} /> All Key Persons</button>
        <button style={tabBtn(tab === "upload")} onClick={() => setTab("upload")}><Upload size={15} /> Bulk Upload</button>
      </div>

      {tab === "list" && (
        <>
          {/* Filters */}
          <div style={{ display: "grid", gridTemplateColumns: "repeat(4, 1fr)", gap: 12, marginBottom: 16 }}>
            <SearchableSelect options={categoryOptions} value={fCategory} onChange={(v) => { setFCategory(v); setPage(1); }} placeholder="All categories" searchPlaceholder="Search category…" height={38} />
            <SearchableSelect options={localityOptions} value={fLocality} onChange={(v) => { setFLocality(v); setFBooth(""); setPage(1); }} placeholder="All localities" searchPlaceholder="Search locality…" height={38} />
            <SearchableSelect options={boothOptions} value={fBooth} onChange={(v) => { setFBooth(v); setPage(1); }} placeholder="All booths" searchPlaceholder="Search booth…" height={38} />
            <div style={{ position: "relative" }}>
              <Search size={15} style={{ position: "absolute", left: 10, top: 11, color: "#94A3B8" }} />
              <input value={search} onChange={e => { setSearch(e.target.value); setPage(1); }} placeholder="Search name / mobile…" style={{ width: "100%", padding: "9px 10px 9px 32px", border: "1px solid #E2E8F0", borderRadius: 8, fontSize: 13, boxSizing: "border-box" }} />
            </div>
          </div>

          {/* Table */}
          <div style={{ background: "#fff", borderRadius: 12, border: "1px solid #E8EDF2", overflow: "hidden" }}>
            <div style={{ overflowX: "auto" }}>
              <table style={{ width: "100%", borderCollapse: "collapse", minWidth: 900 }}>
                <thead><tr>{["Category", "Name", "Mobile", "Booth", "Locality", "Details", ""].map(h => <th key={h} style={th}>{h}</th>)}</tr></thead>
                <tbody>
                  {loading
                    ? <tr><td colSpan={7} style={{ ...cell, textAlign: "center", padding: 40, color: "#94A3B8" }}>Loading…</td></tr>
                    : rows.length === 0
                      ? <tr><td colSpan={7} style={{ ...cell, textAlign: "center", padding: 40, color: "#94A3B8" }}>No key persons found</td></tr>
                      : rows.map((kp, i) => (
                        <tr key={kp.id} style={{ background: i % 2 === 0 ? "#fff" : "#FAFBFC" }}>
                          <td style={{ ...cell, fontWeight: 600 }}>{kp.category?.label || "—"}</td>
                          <td style={cell}>{kp.data?.name || "—"}</td>
                          <td style={{ ...cell, color: "#64748B" }}>{kp.data?.mobile || "—"}</td>
                          <td style={{ ...cell, color: "#64748B" }}>{kp.booth ? `#${kp.booth.boothNumber}` : "—"}</td>
                          <td style={{ ...cell, color: "#64748B" }}>{kp.locality?.name || kp.booth?.locality?.name || "—"}</td>
                          <td style={{ ...cell, color: "#64748B", fontSize: 12, maxWidth: 300 }}>{detailsOf(kp)}</td>
                          <td style={cell}>
                            <button onClick={() => setDeleteTarget(kp)} style={{ background: "none", border: "none", cursor: "pointer", color: "#EF4444" }} title="Delete"><Trash2 size={15} /></button>
                          </td>
                        </tr>
                      ))}
                </tbody>
              </table>
            </div>

            {/* Pagination */}
            {!loading && total > 0 && (
              <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", padding: "12px 16px", borderTop: "1px solid #F1F5F9" }}>
                <span style={{ fontSize: 12, color: "#64748B" }}>{total} total</span>
                <div style={{ display: "flex", gap: 8, alignItems: "center" }}>
                  <button disabled={page <= 1} onClick={() => setPage(p => p - 1)} style={{ padding: "6px 12px", border: "1px solid #E2E8F0", borderRadius: 7, background: "#fff", fontSize: 12, cursor: page <= 1 ? "not-allowed" : "pointer", opacity: page <= 1 ? 0.5 : 1 }}>Prev</button>
                  <span style={{ fontSize: 12, color: "#64748B" }}>Page {page} / {totalPages}</span>
                  <button disabled={page >= totalPages} onClick={() => setPage(p => p + 1)} style={{ padding: "6px 12px", border: "1px solid #E2E8F0", borderRadius: 7, background: "#fff", fontSize: 12, cursor: page >= totalPages ? "not-allowed" : "pointer", opacity: page >= totalPages ? 0.5 : 1 }}>Next</button>
                </div>
              </div>
            )}
          </div>
        </>
      )}

      {tab === "upload" && (
        <KeyPersonBulkUpload embedded onDone={() => { setTab("list"); fetchData(); }} />
      )}

      {/* Delete confirmation modal */}
      {deleteTarget && (
        <div style={{ position: "fixed", inset: 0, background: "rgba(0,0,0,0.45)", display: "flex", alignItems: "center", justifyContent: "center", zIndex: 1000, padding: 16 }}>
          <div style={{ background: "#fff", borderRadius: 14, maxWidth: 420, width: "100%", padding: 24 }}>
            <div style={{ display: "flex", alignItems: "center", gap: 10, marginBottom: 12 }}>
              <div style={{ width: 40, height: 40, borderRadius: 20, background: "#FEF2F2", display: "flex", alignItems: "center", justifyContent: "center" }}>
                <Trash2 size={18} color="#EF4444" />
              </div>
              <h3 style={{ fontSize: 17, fontWeight: 700, color: "#0F172A" }}>Delete Key Person</h3>
            </div>
            <p style={{ fontSize: 14, color: "#64748B", marginBottom: 20, lineHeight: 1.5 }}>
              Are you sure you want to delete <strong style={{ color: "#0F172A" }}>{deleteTarget.data?.name || "this key person"}</strong>
              {deleteTarget.category?.label ? ` (${deleteTarget.category.label})` : ""}? This cannot be undone.
            </p>
            <div style={{ display: "flex", gap: 10 }}>
              <button onClick={() => setDeleteTarget(null)} disabled={deleting} style={{ flex: 1, padding: "10px 0", border: "1px solid #E2E8F0", borderRadius: 8, background: "#fff", fontSize: 13, fontWeight: 600, color: "#64748B", cursor: "pointer" }}>Cancel</button>
              <button onClick={confirmDelete} disabled={deleting} style={{ flex: 1, padding: "10px 0", border: "none", borderRadius: 8, background: "#EF4444", color: "#fff", fontSize: 13, fontWeight: 700, cursor: "pointer", opacity: deleting ? 0.6 : 1 }}>{deleting ? "Deleting…" : "Delete"}</button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
