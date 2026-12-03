"use client";

import React, { useState, useEffect, useRef, useMemo } from "react";
import Link from "next/link";
import {
  Search,
  FileText,
  MapPin,
  CheckCircle2,
  AlertCircle,
  ArrowLeft,
  RefreshCw,
  Save,
  ChevronDown,
  Phone,
  LayoutGrid,
  Copy,
  PlusCircle,
} from "lucide-react";
import { surveysApi } from "@/lib/api/endpoints";
import { CONSTITUENCY } from "@/config/constituency";

// ─────────────────────────────────────────────────────────────
// Searchable Select Component for Locality and Booth
// ─────────────────────────────────────────────────────────────
function SearchableSelect({
  label,
  placeholder,
  options = [],
  value,
  onChange,
  displayField = "name",
  idField = "id",
}) {
  const [isOpen, setIsOpen] = useState(false);
  const [query, setQuery] = useState("");
  const dropdownRef = useRef(null);

  const selectedItem = useMemo(() => {
    return options.find((opt) => String(opt[idField]) === String(value));
  }, [options, value, idField]);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return options;
    return options.filter((opt) => {
      const name = (opt[displayField] || "").toLowerCase();
      const boothNum = (opt.boothNumber || "").toString().toLowerCase();
      return name.includes(q) || boothNum.includes(q);
    });
  }, [options, query, displayField]);

  useEffect(() => {
    function handleClickOutside(e) {
      if (dropdownRef.current && !dropdownRef.current.contains(e.target)) {
        setIsOpen(false);
      }
    }
    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, []);

  return (
    <div ref={dropdownRef} className="relative w-full">
      <label className="block text-xs font-bold text-gray-700 uppercase tracking-wider mb-1">
        {label}
      </label>
      <button
        type="button"
        onClick={() => setIsOpen((prev) => !prev)}
        className="w-full bg-white border border-gray-300 rounded-md px-3 py-2 text-sm text-left flex items-center justify-between hover:border-gray-400 focus:outline-none focus:ring-1 focus:ring-blue-500"
      >
        <span className={selectedItem ? "text-gray-900 font-medium truncate" : "text-gray-400 truncate"}>
          {selectedItem
            ? `${selectedItem[displayField] || ""}${
                selectedItem.boothNumber ? ` (Booth ${selectedItem.boothNumber})` : ""
              }`
            : placeholder}
        </span>
        <ChevronDown className="w-4 h-4 text-gray-500 ml-2 flex-shrink-0" />
      </button>

      {isOpen && (
        <div className="absolute z-50 mt-1 w-full bg-white border border-gray-300 rounded-md shadow-lg overflow-hidden">
          <div className="p-2 border-b border-gray-200 bg-gray-50">
            <input
              type="text"
              autoFocus
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Search..."
              className="w-full px-2.5 py-1.5 text-sm border border-gray-300 rounded focus:outline-none focus:ring-1 focus:ring-blue-500 bg-white"
            />
          </div>
          <div className="max-h-60 overflow-y-auto">
            <button
              type="button"
              onClick={() => {
                onChange(null);
                setIsOpen(false);
                setQuery("");
              }}
              className="w-full text-left px-3 py-2 text-xs text-gray-500 hover:bg-gray-100 border-b border-gray-100"
            >
              — Clear Selection —
            </button>
            {filtered.length === 0 ? (
              <div className="px-3 py-3 text-xs text-gray-400 text-center">No options found</div>
            ) : (
              filtered.map((opt) => {
                const isSelected = String(opt[idField]) === String(value);
                return (
                  <button
                    key={opt[idField]}
                    type="button"
                    onClick={() => {
                      onChange(opt[idField]);
                      setIsOpen(false);
                      setQuery("");
                    }}
                    className={`w-full text-left px-3 py-2 text-sm hover:bg-blue-50 flex items-center justify-between ${
                      isSelected ? "bg-blue-50 font-semibold text-blue-900" : "text-gray-800"
                    }`}
                  >
                    <span className="truncate">
                      {opt[displayField] || "Unnamed"}
                      {opt.boothNumber && (
                        <span className="ml-2 text-xs text-gray-500 font-normal">
                          (Booth {opt.boothNumber})
                        </span>
                      )}
                    </span>
                    {opt.type && (
                      <span className="text-[10px] uppercase text-gray-400 bg-gray-100 px-1.5 py-0.5 rounded ml-2">
                        {opt.type}
                      </span>
                    )}
                  </button>
                );
              })
            )}
          </div>
        </div>
      )}
    </div>
  );
}

// ─────────────────────────────────────────────────────────────
// Word Document Clean Section Header & Table Helpers
// ─────────────────────────────────────────────────────────────
function CollapsibleSection({ number, title, children, defaultOpen = true }) {
  const [open, setOpen] = React.useState(defaultOpen);
  return (
    <div className="mt-6">
      <button
        onClick={() => setOpen(o => !o)}
        className="w-full border border-black bg-gray-100 px-4 py-2 flex items-center justify-between hover:bg-gray-200 transition-colors"
      >
        <h2 className="text-sm font-bold uppercase tracking-wide text-black text-left">
          {number ? `Section ${number}: ` : ""}{title}
        </h2>
        <span className={`text-xs text-gray-600 transition-transform duration-200 ${open ? "rotate-180" : ""}`}>▼</span>
      </button>
      {open && <div>{children}</div>}
    </div>
  );
}

export default function SurveyViewerPage() {
  const [surveys, setSurveys] = useState([]);
  const [loadingSurveys, setLoadingSurveys] = useState(false);
  const [searchTerm, setSearchTerm] = useState("");

  // Selected report detail
  const [selectedId, setSelectedId] = useState(null);
  const [surveyDetail, setSurveyDetail] = useState(null);
  const [loadingDetail, setLoadingDetail] = useState(false);

  // All database localities & booths for mapping dropdowns
  const [allLocalities, setAllLocalities] = useState([]);

  // Mapping edit fields for selected report
  const [editLocalityId, setEditLocalityId] = useState(null);
  const [editBoothId, setEditBoothId] = useState(null);
  const [savingMapping, setSavingMapping] = useState(false);
  const [saveMessage, setSaveMessage] = useState(null);

  // Multi-booth duplication state
  const [showCloneForm, setShowCloneForm] = useState(false);
  const [cloneBoothId, setCloneBoothId] = useState(null);
  const [cloning, setCloning] = useState(false);
  const [cloneMessage, setCloneMessage] = useState(null);

  // 1. Load Survey Reports List
  const fetchSurveys = async (q = "") => {
    setLoadingSurveys(true);
    try {
      const params = {};
      if (q.trim()) params.search = q.trim();
      const res = await surveysApi.list(params);
      if (res && res.success) {
        setSurveys(res.data || []);
      }
    } catch (err) {
      console.error("fetchSurveys error:", err);
    } finally {
      setLoadingSurveys(false);
    }
  };

  // 2. Load all available Localities and Booths from DB
  const fetchAllLocalitiesAndBooths = async () => {
    try {
      const res = await surveysApi.getAllLocalitiesAndBooths();
      if (res && res.success && res.data) {
        setAllLocalities(res.data.localities || []);
      }
    } catch (err) {
      console.error("fetchAllLocalitiesAndBooths error:", err);
    }
  };

  useEffect(() => {
    fetchSurveys("");
    fetchAllLocalitiesAndBooths();
  }, []);

  // 3. Load detail when a card is clicked
  useEffect(() => {
    if (!selectedId) {
      setSurveyDetail(null);
      return;
    }
    const fetchDetail = async () => {
      setLoadingDetail(true);
      setSaveMessage(null);
      setCloneMessage(null);
      setShowCloneForm(false);
      setCloneBoothId(null);
      try {
        const res = await surveysApi.get(selectedId);
        if (res && res.success) {
          const data = res.data;
          setSurveyDetail(data);
          setEditLocalityId(data.localityId || null);
          setEditBoothId(data.boothId || null);
        }
      } catch (err) {
        console.error("fetchDetail error:", err);
      } finally {
        setLoadingDetail(false);
      }
    };
    fetchDetail();
  }, [selectedId]);

  // Derived available booths based on selected locality
  const availableBoothsForMapping = useMemo(() => {
    if (editLocalityId) {
      const selectedLoc = allLocalities.find(
        (loc) => String(loc.id) === String(editLocalityId)
      );
      if (selectedLoc && Array.isArray(selectedLoc.booths)) {
        return selectedLoc.booths;
      }
    }
    // If no locality selected, list all booths across all localities
    return allLocalities.flatMap((loc) =>
      (loc.booths || []).map((b) => ({
        ...b,
        name: b.name || `${loc.name} - Booth ${b.boothNumber}`,
      }))
    );
  }, [allLocalities, editLocalityId]);

  // 4. Handle Save Mapping (updates localityId and boothId)
  const handleSaveMapping = async () => {
    if (!selectedId) return;
    setSavingMapping(true);
    setSaveMessage(null);
    try {
      const res = await surveysApi.updateMapping(selectedId, {
        localityId: editLocalityId,
        boothId: editBoothId,
      });
      if (res && res.success) {
        setSaveMessage({ type: "success", text: "Locality & Booth linked successfully!" });
        // Update local surveyDetail
        setSurveyDetail((prev) => ({
          ...prev,
          localityId: editLocalityId,
          boothId: editBoothId,
          locality: res.data?.locality || prev?.locality,
          booth: res.data?.booth || prev?.booth,
        }));
        // Update in list
        setSurveys((prev) =>
          prev.map((s) =>
            s.id === selectedId
              ? {
                  ...s,
                  localityId: editLocalityId,
                  boothId: editBoothId,
                }
              : s
          )
        );
      } else {
        setSaveMessage({ type: "error", text: res?.message || "Failed to update mapping" });
      }
    } catch (err) {
      setSaveMessage({ type: "error", text: err.message || "Network error while saving" });
    } finally {
      setSavingMapping(false);
    }
  };

  // 5. Handle Clone Survey for Additional Booth (for sheets with multiple booths)
  const handleCloneForBooth = async () => {
    if (!selectedId) return;
    if (!cloneBoothId) {
      setCloneMessage({
        type: "error",
        text: "Please select an additional booth to assign this survey data to.",
      });
      return;
    }
    setCloning(true);
    setCloneMessage(null);
    try {
      const res = await surveysApi.cloneForBooth(selectedId, {
        localityId: editLocalityId,
        boothId: cloneBoothId,
      });
      if (res && res.success && res.data) {
        const newSurvey = res.data;
        setCloneMessage({
          type: "success",
          text: `Success! New survey created for Booth ${newSurvey.boothNumber || ""}`,
          newId: newSurvey.id,
        });
        // Add to surveys list at the top
        setSurveys((prev) => [newSurvey, ...prev]);
        setCloneBoothId(null);
      } else {
        setCloneMessage({
          type: "error",
          text: res?.message || "Failed to create survey for booth",
        });
      }
    } catch (err) {
      setCloneMessage({
        type: "error",
        text: err.message || "Network error while creating duplicate survey",
      });
    } finally {
      setCloning(false);
    }
  };

  // Filter surveys by search
  const filteredSurveys = useMemo(() => {
    if (!searchTerm.trim()) return surveys;
    const q = searchTerm.toLowerCase();
    return surveys.filter(
      (s) =>
        (s.villageName && s.villageName.toLowerCase().includes(q)) ||
        (s.gramPanchayat && s.gramPanchayat.toLowerCase().includes(q)) ||
        (s.boothNumber && s.boothNumber.toString().includes(q)) ||
        (s.sourceFile && s.sourceFile.toLowerCase().includes(q))
    );
  }, [surveys, searchTerm]);

  return (
    <div className="min-h-screen bg-gray-100 text-gray-900 font-sans">
      {/* ── Top Header ── */}
      <header className="sticky top-0 z-30 bg-white border-b border-gray-300 shadow-sm px-4 sm:px-8 py-3 flex items-center justify-between">
        <div className="flex items-center gap-3">
          <Link
            href="/"
            className="flex items-center gap-1 text-xs font-semibold uppercase tracking-wider text-gray-600 hover:text-black transition"
          >
            <ArrowLeft className="w-4 h-4" /> Back
          </Link>
          <div className="h-5 w-px bg-gray-300" />
          <div>
            <h1 className="text-base font-bold text-gray-900 leading-tight">
              Qadian Ground Survey Reports 2026
            </h1>
            <p className="text-xs text-gray-500">
              120 Master Intelligence Documents • Verification &amp; Mapping
            </p>
          </div>
        </div>

        <div className="flex items-center gap-3">
          <span className="text-xs font-semibold px-3 py-1 rounded bg-gray-100 border border-gray-300 text-gray-700">
            Total: {surveys.length} Reports
          </span>
          <button
            onClick={() => {
              setSearchTerm("");
              fetchSurveys("");
              fetchAllLocalitiesAndBooths();
            }}
            className="flex items-center gap-1.5 text-xs font-medium text-gray-700 hover:text-black bg-gray-100 hover:bg-gray-200 border border-gray-300 px-3 py-1.5 rounded transition"
          >
            <RefreshCw className={`w-3.5 h-3.5 ${loadingSurveys ? "animate-spin" : ""}`} />
            Refresh
          </button>
        </div>
      </header>

      {/* ── Main Layout ── */}
      <div className="max-w-7xl mx-auto px-4 sm:px-6 py-6">
        {/* If no survey selected, show ALL reports in clean cards grid */}
        {!selectedId ? (
          <div>
            {/* Search Bar */}
            <div className="mb-6 flex flex-col sm:flex-row gap-3 items-center justify-between bg-white p-4 rounded-lg border border-gray-300 shadow-sm">
              <div className="relative w-full sm:w-96">
                <Search className="w-4 h-4 text-gray-400 absolute left-3 top-3" />
                <input
                  type="text"
                  value={searchTerm}
                  onChange={(e) => setSearchTerm(e.target.value)}
                  placeholder="Search village name, booth number, file..."
                  className="w-full pl-9 pr-3 py-2 text-sm border border-gray-300 rounded focus:outline-none focus:ring-1 focus:ring-blue-500"
                />
              </div>
              <div className="text-xs text-gray-500 font-medium">
                Showing <span className="font-bold text-gray-900">{filteredSurveys.length}</span> of{" "}
                {surveys.length} reports
              </div>
            </div>

            {loadingSurveys ? (
              <div className="flex flex-col items-center justify-center py-20 bg-white rounded-lg border border-gray-300">
                <RefreshCw className="w-8 h-8 animate-spin text-gray-400 mb-2" />
                <p className="text-sm text-gray-600">Loading survey reports...</p>
              </div>
            ) : filteredSurveys.length === 0 ? (
              <div className="text-center py-20 bg-white rounded-lg border border-gray-300 text-gray-500 text-sm">
                No reports matched your search.
              </div>
            ) : (
              <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-4">
                {filteredSurveys.map((survey) => {
                  const isLinked = Boolean(survey.localityId && survey.boothId);
                  return (
                    <div
                      key={survey.id}
                      onClick={() => setSelectedId(survey.id)}
                      className="bg-white border border-gray-300 rounded-lg p-4 cursor-pointer hover:border-black hover:shadow-md transition flex flex-col justify-between"
                    >
                      <div>
                        <div className="flex items-start justify-between gap-2">
                          <h3 className="text-sm font-bold text-gray-900 truncate">
                            {survey.villageName || survey.gramPanchayat || "Unnamed Village"}
                          </h3>
                          {isLinked ? (
                            <span className="flex-shrink-0 inline-flex items-center gap-1 text-[11px] font-semibold text-green-700 bg-green-50 border border-green-200 px-1.5 py-0.5 rounded">
                              <CheckCircle2 className="w-3 h-3 text-green-600" />
                              Linked
                            </span>
                          ) : (
                            <span className="flex-shrink-0 text-[11px] font-medium text-amber-700 bg-amber-50 border border-amber-200 px-1.5 py-0.5 rounded">
                              Unlinked
                            </span>
                          )}
                        </div>

                        <div className="mt-2 space-y-1 text-xs text-gray-600">
                          <div>
                            <span className="font-semibold text-gray-700">Booth: </span>
                            {survey.boothNumber || "—"}
                          </div>
                          <div>
                            <span className="font-semibold text-gray-700">Total Voters: </span>
                            {survey.totalVoters ? survey.totalVoters.toLocaleString() : "—"}
                          </div>
                          <div>
                            <span className="font-semibold text-gray-700">Block: </span>
                            {survey.block || "—"}
                          </div>
                        </div>
                      </div>

                      <div className="mt-3 pt-2 border-t border-gray-100 flex items-center justify-between text-[11px] text-gray-400">
                        <span className="truncate">{survey.sourceFile}</span>
                        <span className="text-blue-600 font-semibold flex-shrink-0 ml-2">
                          View →
                        </span>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        ) : (
          /* ── Report Document View ── */
          <div>
            {/* Navigation & Mapping Bar at Top */}
            <div className="sticky top-16 z-20 bg-white border border-gray-300 rounded-lg p-4 mb-6 shadow-sm">
              <div className="flex flex-col lg:flex-row items-start lg:items-center justify-between gap-4 border-b border-gray-200 pb-4">
                <button
                  type="button"
                  onClick={() => setSelectedId(null)}
                  className="flex items-center gap-2 text-sm font-bold text-blue-700 hover:text-blue-900"
                >
                  <ArrowLeft className="w-4 h-4" /> Back to All Survey Cards
                </button>

                <div className="text-xs text-gray-600">
                  <span className="font-bold text-gray-900">Current Report: </span>
                  {surveyDetail?.villageName || "—"} (Booth {surveyDetail?.boothNumber || "—"}) —{" "}
                  <span className="font-mono text-gray-500">{surveyDetail?.sourceFile}</span>
                </div>
              </div>

              {/* Locality & Booth Mapping Form */}
              <div className="mt-4 bg-gray-50 border border-gray-200 rounded p-3">
                <div className="text-xs font-bold text-gray-800 uppercase tracking-wider mb-2 flex items-center gap-1.5">
                  <MapPin className="w-4 h-4 text-blue-600" />
                  Link this Report to Database Locality &amp; Booth
                </div>

                <div className="grid grid-cols-1 md:grid-cols-12 gap-3 items-end">
                  {/* Search Locality */}
                  <div className="md:col-span-5">
                    <SearchableSelect
                      label="Search & Select Locality / Village:"
                      placeholder="Type or select locality..."
                      options={allLocalities}
                      value={editLocalityId}
                      onChange={(id) => {
                        setEditLocalityId(id);
                        // Reset booth if selected booth does not belong to new locality
                        setEditBoothId(null);
                      }}
                      displayField="name"
                      idField="id"
                    />
                  </div>

                  {/* Search Booth */}
                  <div className="md:col-span-4">
                    <SearchableSelect
                      label="Search & Select Booth:"
                      placeholder="Type or select booth number..."
                      options={availableBoothsForMapping}
                      value={editBoothId}
                      onChange={(id) => setEditBoothId(id)}
                      displayField="name"
                      idField="id"
                    />
                  </div>

                  {/* Save Button */}
                  <div className="md:col-span-3 flex items-center gap-2">
                    <button
                      type="button"
                      onClick={handleSaveMapping}
                      disabled={savingMapping}
                      className="w-full bg-blue-600 hover:bg-blue-700 text-white text-xs font-bold uppercase tracking-wider py-2.5 px-4 rounded transition flex items-center justify-center gap-1.5 disabled:opacity-50"
                    >
                      {savingMapping ? (
                        <>
                          <RefreshCw className="w-3.5 h-3.5 animate-spin" />
                          Saving...
                        </>
                      ) : (
                        <>
                          <Save className="w-3.5 h-3.5" />
                          Save Mapping
                        </>
                      )}
                    </button>
                  </div>
                </div>

                {/* Status alert */}
                {saveMessage && (
                  <div
                    className={`mt-2 text-xs font-semibold flex items-center gap-1.5 ${
                      saveMessage.type === "success" ? "text-green-700" : "text-red-700"
                    }`}
                  >
                    {saveMessage.type === "success" ? (
                      <CheckCircle2 className="w-4 h-4 text-green-600" />
                    ) : (
                      <AlertCircle className="w-4 h-4 text-red-600" />
                    )}
                    {saveMessage.text}
                  </div>
                )}

                {/* ── Multi-Booth Option: Duplicate survey for another booth ── */}
                <div className="mt-4 pt-3 border-t border-gray-200">
                  <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                    <div>
                      <p className="text-xs font-bold text-gray-800 uppercase tracking-wider flex items-center gap-1.5">
                        <Copy className="w-3.5 h-3.5 text-purple-600" />
                        Multiple Booths in this Village?
                      </p>
                      <p className="text-[11px] text-gray-500">
                        Create a copy of this entire survey report linked to an additional booth.
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={() => {
                        setShowCloneForm((prev) => !prev);
                        setCloneMessage(null);
                      }}
                      className="text-xs font-semibold px-3 py-1.5 rounded border border-purple-300 text-purple-700 bg-purple-50 hover:bg-purple-100 transition flex items-center gap-1.5 flex-shrink-0"
                    >
                      <PlusCircle className="w-3.5 h-3.5" />
                      {showCloneForm ? "Close Duplicate Panel" : "Assign to Another Booth"}
                    </button>
                  </div>

                  {showCloneForm && (
                    <div className="mt-3 p-3 bg-purple-50/60 border border-purple-200 rounded-md">
                      <div className="grid grid-cols-1 md:grid-cols-12 gap-3 items-end">
                        <div className="md:col-span-8">
                          <SearchableSelect
                            label="Select Additional Booth:"
                            placeholder="Type to search and select another booth..."
                            options={availableBoothsForMapping}
                            value={cloneBoothId}
                            onChange={(id) => setCloneBoothId(id)}
                            displayField="name"
                            idField="id"
                          />
                        </div>
                        <div className="md:col-span-4">
                          <button
                            type="button"
                            onClick={handleCloneForBooth}
                            disabled={cloning || !cloneBoothId}
                            className="w-full bg-purple-700 hover:bg-purple-800 text-white text-xs font-bold uppercase tracking-wider py-2.5 px-4 rounded transition flex items-center justify-center gap-1.5 disabled:opacity-50"
                          >
                            {cloning ? (
                              <>
                                <RefreshCw className="w-3.5 h-3.5 animate-spin" />
                                Creating...
                              </>
                            ) : (
                              <>
                                <PlusCircle className="w-3.5 h-3.5" />
                                Create for This Booth
                              </>
                            )}
                          </button>
                        </div>
                      </div>

                      {cloneMessage && (
                        <div
                          className={`mt-2 text-xs font-semibold flex items-center justify-between gap-1.5 p-2 rounded ${
                            cloneMessage.type === "success"
                              ? "bg-green-100 text-green-900 border border-green-300"
                              : "bg-red-50 text-red-700 border border-red-200"
                          }`}
                        >
                          <div className="flex items-center gap-1.5">
                            {cloneMessage.type === "success" ? (
                              <CheckCircle2 className="w-4 h-4 text-green-600 flex-shrink-0" />
                            ) : (
                              <AlertCircle className="w-4 h-4 text-red-600 flex-shrink-0" />
                            )}
                            {cloneMessage.text}
                          </div>
                          {cloneMessage.newId && (
                            <button
                              type="button"
                              onClick={() => setSelectedId(cloneMessage.newId)}
                              className="underline font-bold text-blue-700 hover:text-blue-900 ml-2"
                            >
                              Open New Report →
                            </button>
                          )}
                        </div>
                      )}
                    </div>
                  )}
                </div>
              </div>
            </div>

            {loadingDetail ? (
              <div className="flex flex-col items-center justify-center py-20 bg-white border border-gray-300 rounded-lg">
                <RefreshCw className="w-8 h-8 animate-spin text-gray-400 mb-2" />
                <p className="text-sm text-gray-600">Loading document...</p>
              </div>
            ) : !surveyDetail ? (
              <div className="text-center py-20 bg-white border border-gray-300 rounded-lg text-gray-500 text-sm">
                Survey report not found.
              </div>
            ) : (
              /* ── Clean Word Document Canvas ── */
              <div className="bg-white border border-gray-300 shadow-lg rounded-sm max-w-4xl mx-auto p-8 sm:p-12">
                {/* Document Heading */}
                <div className="text-center border-b-2 border-black pb-4 mb-6">
                  <h1 className="text-xl sm:text-2xl font-bold uppercase tracking-wide text-black">
                    GNX Media Booth Level Survey Report 2026
                  </h1>
                  <p className="text-sm text-gray-700 font-semibold mt-1">
                    Assembly Constituency: {surveyDetail.assemblyName || CONSTITUENCY.en.name} (
                    {surveyDetail.assemblyNumber || CONSTITUENCY.number}) — District:{" "}
                    {surveyDetail.district || CONSTITUENCY.district}
                  </p>
                  <p className="text-xs text-gray-500 mt-0.5">
                    Source File: <span className="font-mono">{surveyDetail.sourceFile}</span>
                  </p>
                </div>

                {/* ── SECTION 1: Basic Information Table ── */}
                <CollapsibleSection number="1" title="Basic Information">
                  <div className="overflow-x-auto">
                    <table className="w-full text-sm border-collapse border border-black">
                      <tbody>
                        <tr className="border-b border-black">
                          <td className="border-r border-black p-2 font-bold bg-gray-100 w-1/4">Assembly Name</td>
                          <td className="border-r border-black p-2 w-1/4">{surveyDetail.assemblyName || "—"}</td>
                          <td className="border-r border-black p-2 font-bold bg-gray-100 w-1/4">Assembly Number</td>
                          <td className="p-2 w-1/4">{surveyDetail.assemblyNumber || "—"}</td>
                        </tr>
                        <tr className="border-b border-black">
                          <td className="border-r border-black p-2 font-bold bg-gray-100">District</td>
                          <td className="border-r border-black p-2">{surveyDetail.district || "—"}</td>
                          <td className="border-r border-black p-2 font-bold bg-gray-100">Block</td>
                          <td className="p-2">{surveyDetail.block || "—"}</td>
                        </tr>
                        <tr className="border-b border-black">
                          <td className="border-r border-black p-2 font-bold bg-gray-100">Gram Panchayat</td>
                          <td className="border-r border-black p-2">{surveyDetail.gramPanchayat || "—"}</td>
                          <td className="border-r border-black p-2 font-bold bg-gray-100">Village / Ward Name</td>
                          <td className="p-2 font-semibold text-black">{surveyDetail.villageName || "—"}</td>
                        </tr>
                        <tr className="border-b border-black">
                          <td className="border-r border-black p-2 font-bold bg-gray-100">Booth Number</td>
                          <td className="border-r border-black p-2 font-bold text-black">{surveyDetail.boothNumber || "—"}</td>
                          <td className="border-r border-black p-2 font-bold bg-gray-100">Total Voters</td>
                          <td className="p-2 font-bold text-black">{surveyDetail.totalVoters ? surveyDetail.totalVoters.toLocaleString() : "—"}</td>
                        </tr>
                        <tr className="border-b border-black bg-yellow-50/50">
                          <td className="border-r border-black p-2 font-bold bg-gray-100">Locality ID (DB)</td>
                          <td className="border-r border-black p-2 font-mono text-xs text-gray-800 break-all">
                            {surveyDetail.localityId ? <span className="text-green-800 font-semibold">{surveyDetail.localityId}</span> : <span className="text-red-600 italic">Not Linked</span>}
                          </td>
                          <td className="border-r border-black p-2 font-bold bg-gray-100">Booth ID (DB)</td>
                          <td className="p-2 font-mono text-xs text-gray-800 break-all">
                            {surveyDetail.boothId ? <span className="text-green-800 font-semibold">{surveyDetail.boothId}</span> : <span className="text-red-600 italic">Not Linked</span>}
                          </td>
                        </tr>
                        <tr>
                          <td className="border-r border-black p-2 font-bold bg-gray-100">Linked Locality Name</td>
                          <td className="border-r border-black p-2 text-xs font-semibold text-gray-900">{surveyDetail.locality?.name || "—"}</td>
                          <td className="border-r border-black p-2 font-bold bg-gray-100">Linked Booth Details</td>
                          <td className="p-2 text-xs font-semibold text-gray-900">
                            {surveyDetail.booth ? `Booth ${surveyDetail.booth.boothNumber} (${surveyDetail.booth.name || ""})` : "—"}
                          </td>
                        </tr>
                      </tbody>
                    </table>
                  </div>
                </CollapsibleSection>

                {/* ── SECTION 2: Panchayat Leadership ── */}
                <CollapsibleSection number="2" title="Panchayat Leadership & Local Representatives">
                  <div className="overflow-x-auto">
                    <table className="w-full text-sm border-collapse border border-black">
                      <thead className="bg-gray-100 border-b border-black font-bold">
                        <tr>
                          <th className="border-r border-black p-2 text-left">Position</th>
                          <th className="border-r border-black p-2 text-left">Name</th>
                          <th className="border-r border-black p-2 text-left">Mobile</th>
                          <th className="border-r border-black p-2 text-left">Political Inclination</th>
                          <th className="p-2 text-left">Influence</th>
                        </tr>
                      </thead>
                      <tbody>
                        {surveyDetail.panchayatLeadership && surveyDetail.panchayatLeadership.length > 0 ? (
                          surveyDetail.panchayatLeadership.map((item, i) => (
                            <tr key={i} className="border-b border-black last:border-b-0">
                              <td className="border-r border-black p-2 font-medium">{item.position || "—"}</td>
                              <td className="border-r border-black p-2 font-semibold">{item.name || "—"}</td>
                              <td className="border-r border-black p-2">
                                {item.mobile ? <a href={`tel:${item.mobile}`} className="text-blue-700 flex items-center gap-1"><Phone className="w-3 h-3" />{item.mobile}</a> : "—"}
                              </td>
                              <td className="border-r border-black p-2">{item.politicalInclination || "—"}</td>
                              <td className="p-2">{item.influence || "—"}</td>
                            </tr>
                          ))
                        ) : (
                          <tr><td colSpan={5} className="p-3 text-center text-xs text-gray-500 italic">No leadership data recorded in document</td></tr>
                        )}
                      </tbody>
                    </table>
                  </div>
                </CollapsibleSection>

                {/* ── SECTION 3: Caste-Wise Voter & Party Inclination ── */}
                <CollapsibleSection number="3" title="Caste-Wise Voter & Party Inclination Analysis">
                  <div className="overflow-x-auto">
                    <table className="w-full text-sm border-collapse border border-black">
                      <thead className="bg-gray-100 border-b border-black font-bold text-center">
                        <tr>
                          <th className="border-r border-black p-2 text-left">Caste / Community</th>
                          <th className="border-r border-black p-2 text-right">Voters</th>
                          <th className="border-r border-black p-2 text-right">SAD</th>
                          <th className="border-r border-black p-2 text-right">INC</th>
                          <th className="border-r border-black p-2 text-right">AAP</th>
                          <th className="border-r border-black p-2 text-right">BJP</th>
                          <th className="border-r border-black p-2 text-right">BSP</th>
                          <th className="p-2 text-right">OTH</th>
                        </tr>
                      </thead>
                      <tbody>
                        {surveyDetail.casteDemographics && surveyDetail.casteDemographics.length > 0 ? (
                          surveyDetail.casteDemographics.map((c, i) => (
                            <tr key={i} className="border-b border-black last:border-b-0 text-center">
                              <td className="border-r border-black p-2 text-left font-medium">{c.caste || "—"}</td>
                              <td className="border-r border-black p-2 text-right font-bold">{c.voters || 0}</td>
                              <td className="border-r border-black p-2 text-right">{c.sad || 0}</td>
                              <td className="border-r border-black p-2 text-right">{c.inc || 0}</td>
                              <td className="border-r border-black p-2 text-right font-bold text-black">{c.aap || 0}</td>
                              <td className="border-r border-black p-2 text-right">{c.bjp || 0}</td>
                              <td className="border-r border-black p-2 text-right">{c.bsp || 0}</td>
                              <td className="p-2 text-right">{c.oth || 0}</td>
                            </tr>
                          ))
                        ) : (
                          <tr><td colSpan={8} className="p-3 text-center text-xs text-gray-500 italic">No caste demographic breakdown recorded</td></tr>
                        )}
                      </tbody>
                    </table>
                  </div>
                </CollapsibleSection>

                {/* ── SECTION 3(1): Major Village Problems ── */}
                <CollapsibleSection number="3(1)" title="Major Village Problems / Key Election Issues">
                  <div className="border border-black p-4 space-y-2">
                    {surveyDetail.villageProblems && surveyDetail.villageProblems.length > 0 ? (
                      surveyDetail.villageProblems.map((prob, i) => (
                        <div key={i} className="flex gap-2 text-sm leading-relaxed">
                          <span className="font-bold text-black">{i + 1}.</span>
                          <span className="text-gray-900 whitespace-pre-line">{prob}</span>
                        </div>
                      ))
                    ) : (
                      <p className="text-xs text-gray-500 italic">No specific issues listed</p>
                    )}
                  </div>
                </CollapsibleSection>

                {/* ── SECTIONS 3(A) & 3(B): State Govt Successes & Failures ── */}
                <CollapsibleSection number="3(A-B)" title="State Govt Successes & Failures">
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    <div>
                      <div className="border border-black bg-gray-100 px-3 py-1.5 text-xs font-bold uppercase">Section 3(A): Key Successes of State Govt</div>
                      <div className="border border-t-0 border-black p-3 space-y-1.5 min-h-[120px]">
                        {surveyDetail.govtSuccesses && surveyDetail.govtSuccesses.length > 0 ? (
                          surveyDetail.govtSuccesses.map((item, i) => (
                            <div key={i} className="flex gap-2 text-xs leading-relaxed">
                              <span className="font-bold">•</span>
                              <span className="text-gray-900 whitespace-pre-line">{item}</span>
                            </div>
                          ))
                        ) : <p className="text-xs text-gray-500 italic">None recorded</p>}
                      </div>
                    </div>
                    <div>
                      <div className="border border-black bg-gray-100 px-3 py-1.5 text-xs font-bold uppercase">Section 3(B): Key Failures of State Govt</div>
                      <div className="border border-t-0 border-black p-3 space-y-1.5 min-h-[120px]">
                        {surveyDetail.govtFailures && surveyDetail.govtFailures.length > 0 ? (
                          surveyDetail.govtFailures.map((item, i) => (
                            <div key={i} className="flex gap-2 text-xs leading-relaxed">
                              <span className="font-bold">•</span>
                              <span className="text-gray-900 whitespace-pre-line">{item}</span>
                            </div>
                          ))
                        ) : <p className="text-xs text-gray-500 italic">None recorded</p>}
                      </div>
                    </div>
                  </div>
                </CollapsibleSection>

                {/* ── SECTIONS 3(C) & 3(D): MLA Successes & Failures ── */}
                <CollapsibleSection number="3(C-D)" title="MLA Successes & Failures">
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    <div>
                      <div className="border border-black bg-gray-100 px-3 py-1.5 text-xs font-bold uppercase">Section 3(C): Key Successes of MLA</div>
                      <div className="border border-t-0 border-black p-3 space-y-1.5 min-h-[120px]">
                        {surveyDetail.mlaSuccesses && surveyDetail.mlaSuccesses.length > 0 ? (
                          surveyDetail.mlaSuccesses.map((item, i) => (
                            <div key={i} className="flex gap-2 text-xs leading-relaxed">
                              <span className="font-bold">•</span>
                              <span className="text-gray-900 whitespace-pre-line">{item}</span>
                            </div>
                          ))
                        ) : <p className="text-xs text-gray-500 italic">None recorded</p>}
                      </div>
                    </div>
                    <div>
                      <div className="border border-black bg-gray-100 px-3 py-1.5 text-xs font-bold uppercase">Section 3(D): Key Failures of MLA</div>
                      <div className="border border-t-0 border-black p-3 space-y-1.5 min-h-[120px]">
                        {surveyDetail.mlaFailures && surveyDetail.mlaFailures.length > 0 ? (
                          surveyDetail.mlaFailures.map((item, i) => (
                            <div key={i} className="flex gap-2 text-xs leading-relaxed">
                              <span className="font-bold">•</span>
                              <span className="text-gray-900 whitespace-pre-line">{item}</span>
                            </div>
                          ))
                        ) : <p className="text-xs text-gray-500 italic">None recorded</p>}
                      </div>
                    </div>
                  </div>
                </CollapsibleSection>

                {/* ── SECTION 4: Prominent Candidates ── */}
                <CollapsibleSection number="4" title="Prominent Candidates">
                  <div className="overflow-x-auto">
                    <table className="w-full text-sm border-collapse border border-black">
                      <thead className="bg-gray-100 border-b border-black font-bold">
                        <tr>
                          <th className="border-r border-black p-2 text-left">Candidate Name</th>
                          <th className="border-r border-black p-2 text-left">Party</th>
                          <th className="p-2 text-right">Influence %</th>
                        </tr>
                      </thead>
                      <tbody>
                        {surveyDetail.prominentCandidates && surveyDetail.prominentCandidates.length > 0 ? (
                          surveyDetail.prominentCandidates.map((c, i) => (
                            <tr key={i} className="border-b border-black last:border-b-0">
                              <td className="border-r border-black p-2 font-semibold">{c.name || "—"}</td>
                              <td className="border-r border-black p-2">{c.party || "—"}</td>
                              <td className="p-2 text-right font-bold">{c.influence || "—"}</td>
                            </tr>
                          ))
                        ) : (
                          <tr><td colSpan={3} className="p-3 text-center text-xs text-gray-500 italic">No candidate data recorded</td></tr>
                        )}
                      </tbody>
                    </table>
                  </div>
                </CollapsibleSection>

                {/* ── SECTION 5: Key Political Workers ── */}
                <CollapsibleSection number="5" title="Key Political Workers">
                  <div className="overflow-x-auto">
                    <table className="w-full text-sm border-collapse border border-black">
                      <thead className="bg-gray-100 border-b border-black font-bold">
                        <tr>
                          <th className="border-r border-black p-2 text-left">Name</th>
                          <th className="border-r border-black p-2 text-left">Mobile</th>
                          <th className="border-r border-black p-2 text-left">Party</th>
                          <th className="p-2 text-left">Area of Influence</th>
                        </tr>
                      </thead>
                      <tbody>
                        {surveyDetail.keyPoliticalWorkers && surveyDetail.keyPoliticalWorkers.length > 0 ? (
                          surveyDetail.keyPoliticalWorkers.map((w, i) => (
                            <tr key={i} className="border-b border-black last:border-b-0">
                              <td className="border-r border-black p-2 font-semibold">{w.name || "—"}</td>
                              <td className="border-r border-black p-2">
                                {w.mobile ? <a href={`tel:${w.mobile}`} className="text-blue-700 flex items-center gap-1"><Phone className="w-3 h-3" />{w.mobile}</a> : "—"}
                              </td>
                              <td className="border-r border-black p-2">{w.party || "—"}</td>
                              <td className="p-2">{w.areaOfInfluence || "—"}</td>
                            </tr>
                          ))
                        ) : (
                          <tr><td colSpan={4} className="p-3 text-center text-xs text-gray-500 italic">No worker records in document</td></tr>
                        )}
                      </tbody>
                    </table>
                  </div>
                </CollapsibleSection>

                {/* ── SECTION 6: Historical Polling Agents ── */}
                <CollapsibleSection number="6" title="Historical Polling Agents">
                  <div className="overflow-x-auto">
                    <table className="w-full text-sm border-collapse border border-black">
                      <thead className="bg-gray-100 border-b border-black font-bold">
                        <tr>
                          <th className="border-r border-black p-2 text-left">Name</th>
                          <th className="border-r border-black p-2 text-left">Mobile</th>
                          <th className="border-r border-black p-2 text-left">Party</th>
                          <th className="p-2 text-left">Assigned Booth</th>
                        </tr>
                      </thead>
                      <tbody>
                        {surveyDetail.historicalPollingAgents && surveyDetail.historicalPollingAgents.length > 0 ? (
                          surveyDetail.historicalPollingAgents.map((a, i) => (
                            <tr key={i} className="border-b border-black last:border-b-0">
                              <td className="border-r border-black p-2 font-semibold">{a.name || "—"}</td>
                              <td className="border-r border-black p-2">
                                {a.mobile ? <a href={`tel:${a.mobile}`} className="text-blue-700 flex items-center gap-1"><Phone className="w-3 h-3" />{a.mobile}</a> : "—"}
                              </td>
                              <td className="border-r border-black p-2">{a.party || "—"}</td>
                              <td className="p-2">{a.assignedBooth || "—"}</td>
                            </tr>
                          ))
                        ) : (
                          <tr><td colSpan={4} className="p-3 text-center text-xs text-gray-500 italic">No polling agent records in document</td></tr>
                        )}
                      </tbody>
                    </table>
                  </div>
                </CollapsibleSection>

                {/* ── SECTION 7: Dissatisfied Cadre ── */}
                <CollapsibleSection number="7" title="Dissatisfied Cadre">
                  <div className="overflow-x-auto">
                    <table className="w-full text-sm border-collapse border border-black">
                      <thead className="bg-gray-100 border-b border-black font-bold">
                        <tr>
                          <th className="border-r border-black p-2 text-left">Name</th>
                          <th className="border-r border-black p-2 text-left">Mobile</th>
                          <th className="border-r border-black p-2 text-left">Party</th>
                          <th className="p-2 text-left">Reason for Dissatisfaction</th>
                        </tr>
                      </thead>
                      <tbody>
                        {surveyDetail.dissatisfiedCadre && surveyDetail.dissatisfiedCadre.length > 0 ? (
                          surveyDetail.dissatisfiedCadre.map((d, i) => (
                            <tr key={i} className="border-b border-black last:border-b-0">
                              <td className="border-r border-black p-2 font-semibold">{d.name || "—"}</td>
                              <td className="border-r border-black p-2">{d.mobile || "—"}</td>
                              <td className="border-r border-black p-2">{d.party || "—"}</td>
                              <td className="p-2 text-xs">{d.reason || "—"}</td>
                            </tr>
                          ))
                        ) : (
                          <tr><td colSpan={4} className="p-3 text-center text-xs text-gray-500 italic">No dissatisfied cadre recorded</td></tr>
                        )}
                      </tbody>
                    </table>
                  </div>
                </CollapsibleSection>

                {/* ── SECTION 8: Social Media Groups ── */}
                <CollapsibleSection number="8" title="Social Media Groups">
                  <div className="overflow-x-auto">
                    <table className="w-full text-sm border-collapse border border-black">
                      <thead className="bg-gray-100 border-b border-black font-bold">
                        <tr>
                          <th className="border-r border-black p-2 text-left">Group Name</th>
                          <th className="border-r border-black p-2 text-left">Platform</th>
                          <th className="border-r border-black p-2 text-right">Members</th>
                          <th className="border-r border-black p-2 text-left">Admin</th>
                          <th className="p-2 text-left">Mobile</th>
                        </tr>
                      </thead>
                      <tbody>
                        {surveyDetail.socialMediaGroups && surveyDetail.socialMediaGroups.length > 0 ? (
                          surveyDetail.socialMediaGroups.map((g, i) => (
                            <tr key={i} className="border-b border-black last:border-b-0">
                              <td className="border-r border-black p-2 font-semibold">{g.name || g.groupName || "—"}</td>
                              <td className="border-r border-black p-2">{g.platform || "—"}</td>
                              <td className="border-r border-black p-2 text-right">{g.members || "—"}</td>
                              <td className="border-r border-black p-2 text-xs">{g.admin || "—"}</td>
                              <td className="p-2 text-xs">{g.mobile || "—"}</td>
                            </tr>
                          ))
                        ) : (
                          <tr><td colSpan={5} className="p-3 text-center text-xs text-gray-500 italic">No social media groups recorded</td></tr>
                        )}
                      </tbody>
                    </table>
                  </div>
                </CollapsibleSection>

                {/* ── SECTION 9: Influencers / Key Personalities ── */}
                <CollapsibleSection number="9" title="Influencers / Key Personalities">
                  <div className="overflow-x-auto">
                    <table className="w-full text-sm border-collapse border border-black">
                      <thead className="bg-gray-100 border-b border-black font-bold">
                        <tr>
                          <th className="border-r border-black p-2 text-left">Category</th>
                          <th className="border-r border-black p-2 text-left">Name</th>
                          <th className="border-r border-black p-2 text-left">Mobile</th>
                          <th className="p-2 text-left">Nature of Influence</th>
                        </tr>
                      </thead>
                      <tbody>
                        {surveyDetail.influencers && surveyDetail.influencers.length > 0 ? (
                          surveyDetail.influencers.map((inf, i) => (
                            <tr key={i} className="border-b border-black last:border-b-0">
                              <td className="border-r border-black p-2">{inf.category || "—"}</td>
                              <td className="border-r border-black p-2 font-semibold">{inf.name || "—"}</td>
                              <td className="border-r border-black p-2">{inf.mobile || "—"}</td>
                              <td className="p-2 text-xs">{inf.natureOfInfluence || "—"}</td>
                            </tr>
                          ))
                        ) : (
                          <tr><td colSpan={4} className="p-3 text-center text-xs text-gray-500 italic">No influencers recorded</td></tr>
                        )}
                      </tbody>
                    </table>
                  </div>
                </CollapsibleSection>

                {/* ── SECTIONS 10, 11, 12: Community, Religious & Sports Groups ── */}
                <CollapsibleSection number="10-12" title="Community, Religious & Sports Groups">
                  <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                    <div>
                      <div className="border border-black bg-gray-100 px-3 py-1.5 text-xs font-bold uppercase">Section 10: Community Leaders</div>
                      <div className="border border-t-0 border-black p-3 space-y-2 text-xs min-h-[120px]">
                        {surveyDetail.communityLeaders && surveyDetail.communityLeaders.length > 0 ? (
                          surveyDetail.communityLeaders.map((c, i) => (
                            <div key={i} className="border-b border-gray-200 pb-1.5 last:border-0">
                              <p className="font-bold">{c.name || "—"}</p>
                              <p className="text-gray-600">Community: {c.community || "—"}</p>
                              <p className="text-gray-600">Mobile: {c.mobile || "—"}</p>
                            </div>
                          ))
                        ) : <p className="text-gray-500 italic">None</p>}
                      </div>
                    </div>
                    <div>
                      <div className="border border-black bg-gray-100 px-3 py-1.5 text-xs font-bold uppercase">Section 11: Religious Groups</div>
                      <div className="border border-t-0 border-black p-3 space-y-2 text-xs min-h-[120px]">
                        {surveyDetail.religiousGroups && surveyDetail.religiousGroups.length > 0 ? (
                          surveyDetail.religiousGroups.map((r, i) => (
                            <div key={i} className="border-b border-gray-200 pb-1.5 last:border-0">
                              <p className="font-bold">{r.name || "—"}</p>
                              <p className="text-gray-600">Community: {r.community || "—"}</p>
                              <p className="text-gray-600">Position: {r.position || "—"}</p>
                            </div>
                          ))
                        ) : <p className="text-gray-500 italic">None</p>}
                      </div>
                    </div>
                    <div>
                      <div className="border border-black bg-gray-100 px-3 py-1.5 text-xs font-bold uppercase">Section 12: Sports Groups</div>
                      <div className="border border-t-0 border-black p-3 space-y-2 text-xs min-h-[120px]">
                        {surveyDetail.sportsGroups && surveyDetail.sportsGroups.length > 0 ? (
                          surveyDetail.sportsGroups.map((s, i) => (
                            <div key={i} className="border-b border-gray-200 pb-1.5 last:border-0">
                              <p className="font-bold">{s.name || "—"}</p>
                              <p className="text-gray-600">Sport: {s.alignment || s.sport || "—"}</p>
                            </div>
                          ))
                        ) : <p className="text-gray-500 italic">None</p>}
                      </div>
                    </div>
                  </div>
                </CollapsibleSection>

                {/* ── Strategic Assessment ── */}
                {surveyDetail.strategicAssessment && (
                  <CollapsibleSection number="" title="Strategic Assessment & Ground Intelligence">
                    <div className="border border-black p-4 text-sm leading-relaxed whitespace-pre-line bg-gray-50">
                      {surveyDetail.strategicAssessment}
                    </div>
                  </CollapsibleSection>
                )}
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  );
}
