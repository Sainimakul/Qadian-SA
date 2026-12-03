"use client";

import React, { useState, useEffect, useCallback, useMemo, useRef } from "react";
import { useParams, useRouter } from "next/navigation";
import {
  ArrowLeft, Save, Plus, Trash2, ChevronDown, RefreshCw,
  CheckCircle2, AlertCircle,
} from "lucide-react";
import { surveysApi } from "@/lib/api/endpoints";
import { useLanguage } from "@/context/LanguageContext";
import { useLayout } from "@/context/LayoutContext";
import {
  BASIC_FIELDS, TABLE_SECTIONS, LIST_SECTIONS, emptySurvey, emptyRow,
} from "@/views/SuperAdmin/groundSurveySchema";

// ── Searchable single-select ────────────────────────────────────────────────
function SearchableSelect({ label, placeholder, options, value, onChange, getLabel }) {
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState("");
  const ref = useRef(null);

  const selected = useMemo(() => options.find((o) => String(o.id) === String(value)), [options, value]);
  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return options;
    return options.filter((o) => getLabel(o).toLowerCase().includes(q));
  }, [options, query, getLabel]);

  useEffect(() => {
    function onClick(e) { if (ref.current && !ref.current.contains(e.target)) setOpen(false); }
    document.addEventListener("mousedown", onClick);
    return () => document.removeEventListener("mousedown", onClick);
  }, []);

  return (
    <div ref={ref} style={{ position: "relative", width: "100%" }}>
      <label style={{ display: "block", fontSize: 11, fontWeight: 700, color: "#475569", textTransform: "uppercase", letterSpacing: 0.3, marginBottom: 5 }}>{label}</label>
      <button type="button" onClick={() => setOpen((p) => !p)}
        style={{ width: "100%", background: "#fff", border: "1px solid #E2E8F0", borderRadius: 8, padding: "9px 12px", fontSize: 13, textAlign: "left", display: "flex", alignItems: "center", justifyContent: "space-between", cursor: "pointer", color: selected ? "#0F172A" : "#94A3B8" }}>
        <span style={{ overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>{selected ? getLabel(selected) : placeholder}</span>
        <ChevronDown size={15} color="#94A3B8" />
      </button>
      {open && (
        <div style={{ position: "absolute", zIndex: 50, marginTop: 4, width: "100%", background: "#fff", border: "1px solid #E2E8F0", borderRadius: 8, boxShadow: "0 8px 24px rgba(0,0,0,0.12)", overflow: "hidden" }}>
          <div style={{ padding: 8, borderBottom: "1px solid #F1F5F9", background: "#F8FAFC" }}>
            <input autoFocus value={query} onChange={(e) => setQuery(e.target.value)} placeholder="..."
              style={{ width: "100%", padding: "7px 10px", fontSize: 13, border: "1px solid #E2E8F0", borderRadius: 6, outline: "none" }} />
          </div>
          <div style={{ maxHeight: 220, overflowY: "auto" }}>
            {filtered.length === 0 ? (
              <div style={{ padding: 12, fontSize: 12, color: "#94A3B8", textAlign: "center" }}>—</div>
            ) : filtered.map((o) => (
              <div key={o.id} onClick={() => { onChange(o); setOpen(false); setQuery(""); }}
                style={{ padding: "9px 12px", fontSize: 13, cursor: "pointer", color: "#334155", background: String(o.id) === String(value) ? "#EFF6FF" : "transparent" }}>
                {getLabel(o)}
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}

function Card({ title, action, children, overflowVisible = false }) {
  return (
    <div style={{ background: "#fff", borderRadius: 12, border: "1px solid #E8EDF2", overflow: overflowVisible ? "visible" : "hidden", marginBottom: 16, position: "relative", zIndex: overflowVisible ? 20 : "auto" }}>
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", padding: "12px 16px", borderBottom: "1px solid #F1F5F9" }}>
        <span style={{ fontWeight: 700, fontSize: 13.5, color: "#0F172A" }}>{title}</span>
        {action}
      </div>
      <div style={{ padding: 16 }}>{children}</div>
    </div>
  );
}

function RequiredMark() {
  return <span style={{ color: "#DC2626", marginLeft: 2 }}>*</span>;
}

function AddBtn({ label, onClick }) {
  return (
    <button type="button" onClick={onClick}
      style={{ display: "inline-flex", alignItems: "center", gap: 5, padding: "5px 11px", borderRadius: 6, fontSize: 12, fontWeight: 600, cursor: "pointer", background: "#EFF6FF", color: "#2563EB", border: "1px solid #DBEAFE" }}>
      <Plus size={13} /> {label}
    </button>
  );
}

const inputStyle = { width: "100%", padding: "8px 10px", fontSize: 13, border: "1px solid #E2E8F0", borderRadius: 6, outline: "none" };

// ── Table section editor ────────────────────────────────────────────────────
function TableSectionEditor({ section, rows, onChange, t }) {
  const update = (i, field, val) => {
    const next = rows.map((r, idx) => (idx === i ? { ...r, [field]: val } : r));
    onChange(next);
  };
  return (
    <div style={{ display: "flex", flexDirection: "column", gap: 10 }}>
      {rows.length === 0 && <p style={{ fontSize: 12, color: "#94A3B8", fontStyle: "italic", margin: 0 }}>{t("groundSurveys.noRows")}</p>}
      {rows.map((row, i) => (
        <div key={i} style={{ display: "grid", gridTemplateColumns: `repeat(${section.columns.length}, minmax(90px, 1fr)) 34px`, gap: 8, alignItems: "end", background: "#F8FAFC", padding: 10, borderRadius: 8, border: "1px solid #F1F5F9" }}>
          {section.columns.map((c) => (
            <div key={c.field}>
              {i === 0 && <div style={{ fontSize: 10, fontWeight: 700, color: "#94A3B8", textTransform: "uppercase", marginBottom: 4 }}>{t(`groundSurveys.fields.${c.labelKey}`)}</div>}
              <input
                type={c.type === "number" ? "number" : "text"}
                value={row[c.field] ?? ""}
                onChange={(e) => update(i, c.field, e.target.value)}
                style={inputStyle}
              />
            </div>
          ))}
          <button type="button" onClick={() => onChange(rows.filter((_, idx) => idx !== i))}
            title={t("groundSurveys.remove")}
            style={{ height: 34, width: 34, borderRadius: 6, border: "1px solid #FECACA", background: "#FEF2F2", color: "#DC2626", cursor: "pointer", display: "flex", alignItems: "center", justifyContent: "center" }}>
            <Trash2 size={14} />
          </button>
        </div>
      ))}
    </div>
  );
}

// ── Free-text list editor ───────────────────────────────────────────────────
function ListSectionEditor({ items, onChange, t }) {
  const update = (i, val) => onChange(items.map((it, idx) => (idx === i ? val : it)));
  return (
    <div style={{ display: "flex", flexDirection: "column", gap: 8 }}>
      {items.length === 0 && <p style={{ fontSize: 12, color: "#94A3B8", fontStyle: "italic", margin: 0 }}>{t("groundSurveys.noRows")}</p>}
      {items.map((it, i) => (
        <div key={i} style={{ display: "flex", gap: 8, alignItems: "center" }}>
          <span style={{ fontSize: 12, fontWeight: 700, color: "#2563EB", width: 18 }}>{i + 1}.</span>
          <input value={it} onChange={(e) => update(i, e.target.value)} placeholder={t("groundSurveys.itemPlaceholder")} style={inputStyle} />
          <button type="button" onClick={() => onChange(items.filter((_, idx) => idx !== i))}
            style={{ height: 34, width: 34, borderRadius: 6, border: "1px solid #FECACA", background: "#FEF2F2", color: "#DC2626", cursor: "pointer", display: "flex", alignItems: "center", justifyContent: "center", flexShrink: 0 }}>
            <Trash2 size={14} />
          </button>
        </div>
      ))}
    </div>
  );
}

export default function GroundSurveyFormPage() {
  const { t } = useLanguage();
  const { isMobile } = useLayout();
  const params = useParams();
  const router = useRouter();
  const editId = params?.id || null;

  const [form, setForm] = useState(emptySurvey());
  const [localities, setLocalities] = useState([]);
  const [loading, setLoading] = useState(Boolean(editId));
  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState(null);

  const setField = (field, val) => setForm((f) => ({ ...f, [field]: val }));

  // Load locality/booth options
  useEffect(() => {
    surveysApi.getAllLocalitiesAndBooths().then((res) => {
      if (res?.success) setLocalities(res.data?.localities || []);
    }).catch(() => {});
  }, []);

  // Load survey when editing
  useEffect(() => {
    if (!editId) return;
    setLoading(true);
    surveysApi.get(editId).then((res) => {
      if (res?.success && res.data) {
        const base = emptySurvey();
        setForm({ ...base, ...res.data });
      }
    }).finally(() => setLoading(false));
  }, [editId]);

  const boothOptions = useMemo(() => {
    const loc = localities.find((l) => String(l.id) === String(form.localityId));
    return (loc?.booths || []).map((b) => ({ ...b }));
  }, [localities, form.localityId]);

  const sanitize = useCallback(() => {
    const out = { ...form };
    BASIC_FIELDS.forEach((f) => { if (f.type === "number") out[f.field] = Number(out[f.field]) || 0; });
    TABLE_SECTIONS.forEach((s) => {
      out[s.key] = (out[s.key] || []).map((row) => {
        const r = { ...row };
        s.columns.forEach((c) => { if (c.type === "number") r[c.field] = Number(r[c.field]) || 0; });
        return r;
      });
    });
    LIST_SECTIONS.forEach((s) => { out[s.key] = (out[s.key] || []).filter((x) => String(x).trim() !== ""); });
    return out;
  }, [form]);

  const handleSave = async () => {
    if (!form.localityId || !form.boothId) {
      setMessage({ type: "error", text: t("groundSurveys.basicRequired") });
      window.scrollTo({ top: 0, behavior: "smooth" });
      return;
    }
    setSaving(true);
    setMessage(null);
    try {
      const body = sanitize();
      const res = editId ? await surveysApi.update(editId, body) : await surveysApi.create(body);
      if (res?.success) {
        const newId = res.data?.id || editId;
        router.push(`/SuperAdmin/ground-surveys/${newId}`);
      } else {
        setMessage({ type: "error", text: res?.message || t("groundSurveys.saveError") });
      }
    } catch {
      setMessage({ type: "error", text: t("groundSurveys.saveError") });
    } finally {
      setSaving(false);
    }
  };

  if (loading) {
    return (
      <div style={{ display: "flex", flexDirection: "column", alignItems: "center", justifyContent: "center", height: "60vh" }}>
        <RefreshCw size={28} className="animate-spin" color="#94A3B8" />
        <p style={{ fontSize: 13, color: "#64748B", marginTop: 10 }}>{t("groundSurveys.loading")}</p>
      </div>
    );
  }

  return (
    <div style={{ padding: isMobile ? "16px" : "24px 28px", maxWidth: 1100, margin: "0 auto" }}>
      {/* Header */}
      <button onClick={() => router.push(editId ? `/SuperAdmin/ground-surveys/${editId}` : "/SuperAdmin/ground-surveys")}
        style={{ display: "inline-flex", alignItems: "center", gap: 6, color: "#2563EB", background: "none", border: "none", fontSize: 13, fontWeight: 600, cursor: "pointer", marginBottom: 14 }}>
        <ArrowLeft size={14} /> {editId ? t("groundSurveys.backToList") : t("groundSurveys.backToList")}
      </button>

      <div style={{ display: "flex", flexWrap: "wrap", gap: 12, justifyContent: "space-between", alignItems: "center", marginBottom: 20 }}>
        <div>
          <h1 style={{ fontSize: 22, fontWeight: 800, color: "#0F172A", margin: 0 }}>
            {editId ? t("groundSurveys.edit") : t("groundSurveys.createTitle")}
          </h1>
          <p style={{ fontSize: 13, color: "#64748B", margin: "4px 0 0" }}>{t("groundSurveys.createSubtitle")}</p>
        </div>
        <div style={{ display: "flex", gap: 10 }}>
          <button onClick={() => router.push(editId ? `/SuperAdmin/ground-surveys/${editId}` : "/SuperAdmin/ground-surveys")}
            style={{ padding: "9px 16px", borderRadius: 8, fontSize: 13, fontWeight: 600, cursor: "pointer", background: "#fff", color: "#475569", border: "1px solid #E2E8F0" }}>
            {t("groundSurveys.cancel")}
          </button>
          <button onClick={handleSave} disabled={saving}
            style={{ display: "flex", alignItems: "center", gap: 6, padding: "9px 18px", borderRadius: 8, fontSize: 13, fontWeight: 700, cursor: "pointer", background: "#2563EB", color: "#fff", border: "none", opacity: saving ? 0.6 : 1 }}>
            {saving ? <RefreshCw size={14} className="animate-spin" /> : <Save size={14} />}
            {saving ? t("groundSurveys.saving") : t("groundSurveys.save")}
          </button>
        </div>
      </div>

      {message && (
        <div style={{ display: "flex", alignItems: "center", gap: 8, padding: "10px 14px", borderRadius: 8, marginBottom: 16, fontSize: 13, fontWeight: 600, background: message.type === "error" ? "#FEF2F2" : "#F0FDF4", color: message.type === "error" ? "#DC2626" : "#15803D", border: `1px solid ${message.type === "error" ? "#FECACA" : "#BBF7D0"}` }}>
          {message.type === "error" ? <AlertCircle size={15} /> : <CheckCircle2 size={15} />}
          {message.text}
        </div>
      )}

      {/* Locality / booth anchor */}
      <Card overflowVisible title={<>{t("groundSurveys.selectLocality")} / {t("groundSurveys.selectBooth")}<RequiredMark /></>}>
        <p style={{ fontSize: 12, color: "#94A3B8", margin: "0 0 12px" }}>{t("groundSurveys.localityBoothHint")}</p>
        <div style={{ display: "grid", gridTemplateColumns: isMobile ? "1fr" : "1fr 1fr", gap: 14 }}>
          <SearchableSelect
            label={<>{t("groundSurveys.selectLocality")}<RequiredMark /></>}
            placeholder={t("groundSurveys.selectLocality")}
            options={localities}
            value={form.localityId}
            getLabel={(o) => o.name || "—"}
            onChange={(o) => setForm((f) => ({ ...f, localityId: o.id, boothId: null, villageName: f.villageName || o.name || "" }))}
          />
          <SearchableSelect
            label={<>{t("groundSurveys.selectBooth")}<RequiredMark /></>}
            placeholder={t("groundSurveys.selectBooth")}
            options={boothOptions}
            value={form.boothId}
            getLabel={(o) => `${o.boothNumber || ""}${o.name ? ` — ${o.name}` : ""}`.trim() || "—"}
            onChange={(o) => setForm((f) => ({ ...f, boothId: o.id, boothNumber: f.boothNumber || o.boothNumber || "" }))}
          />
        </div>
      </Card>

      {/* Basic info */}
      <Card title={t("groundSurveys.sections.basicInfo")}>
        <div style={{ display: "grid", gridTemplateColumns: isMobile ? "1fr" : "repeat(auto-fill, minmax(220px, 1fr))", gap: 14 }}>
          {BASIC_FIELDS.map((f) => (
            <div key={f.field}>
              <label style={{ display: "block", fontSize: 11, fontWeight: 700, color: "#475569", textTransform: "uppercase", letterSpacing: 0.3, marginBottom: 5 }}>
                {t(`groundSurveys.fields.${f.labelKey}`)}
              </label>
              <input
                type={f.type === "number" ? "number" : "text"}
                value={form[f.field] ?? ""}
                onChange={(e) => setField(f.field, e.target.value)}
                style={inputStyle}
              />
            </div>
          ))}
        </div>
      </Card>

      {/* Free-text list sections */}
      {LIST_SECTIONS.map((s) => (
        <Card key={s.key} title={t(`groundSurveys.sections.${s.titleKey}`)}
          action={<AddBtn label={t("groundSurveys.addItem")} onClick={() => setField(s.key, [...(form[s.key] || []), ""])} />}>
          <ListSectionEditor items={form[s.key] || []} onChange={(v) => setField(s.key, v)} t={t} />
        </Card>
      ))}

      {/* Table sections */}
      {TABLE_SECTIONS.map((s) => (
        <Card key={s.key} title={t(`groundSurveys.sections.${s.titleKey}`)}
          action={<AddBtn label={t("groundSurveys.addRow")} onClick={() => setField(s.key, [...(form[s.key] || []), emptyRow(s)])} />}>
          <TableSectionEditor section={s} rows={form[s.key] || []} onChange={(v) => setField(s.key, v)} t={t} />
        </Card>
      ))}

      {/* Strategic assessment */}
      <Card title={t("groundSurveys.sections.strategicAssessment")}>
        <textarea
          value={form.strategicAssessment || ""}
          onChange={(e) => setField("strategicAssessment", e.target.value)}
          rows={5}
          style={{ ...inputStyle, resize: "vertical", lineHeight: 1.5 }}
        />
      </Card>

      {/* Bottom save */}
      <div style={{ display: "flex", justifyContent: "flex-end", gap: 10, marginTop: 8, marginBottom: 32 }}>
        <button onClick={handleSave} disabled={saving}
          style={{ display: "flex", alignItems: "center", gap: 6, padding: "10px 20px", borderRadius: 8, fontSize: 13, fontWeight: 700, cursor: "pointer", background: "#2563EB", color: "#fff", border: "none", opacity: saving ? 0.6 : 1 }}>
          {saving ? <RefreshCw size={14} className="animate-spin" /> : <Save size={14} />}
          {saving ? t("groundSurveys.saving") : t("groundSurveys.save")}
        </button>
      </div>
    </div>
  );
}
