"use client";

import React, { useState, useEffect, useCallback, useRef } from "react";
import { useLanguage } from "@/context/LanguageContext";
import { useTheme } from "@/context/ThemeContext";
import { CONSTITUENCY } from "@/config/constituency";
import { whatsappApi, boothsApi } from "@/lib/api";
import { toast } from "react-toastify";
import {
  MessageSquare, Send, CheckCircle2, AlertCircle, RefreshCw,
  PhoneCall, Paperclip, X, FileText, Image as ImageIcon,
  Clock, Check, CheckCheck, Search, Smartphone,
  Info, ShieldCheck, ChevronLeft, ChevronRight, Users,
  MapPin, Tag, UserPlus, History, ArrowLeft, Trash2,
  SlidersHorizontal, CheckCircle, ArrowRight
} from "lucide-react";

function formatBytes(bytes) {
  if (!bytes || bytes === 0) return "0 Bytes";
  const k = 1024;
  const sizes = ["Bytes", "KB", "MB", "GB"];
  const i = Math.floor(Math.log(bytes) / Math.log(k));
  return parseFloat((bytes / Math.pow(k, i)).toFixed(2)) + " " + sizes[i];
}

const QUICK_EMOJIS = ["👏", "🙏", "🏳️", "📍", "🌍", "✅", "⚠️", "🇮🇳", "🤝", "📞"];

export default function WhatsAppMessagePage() {
  const { t, language } = useLanguage();
  const { theme } = useTheme();

  // ── Localization Helper ─────────────────────────────────────────────────────
  const tr = useCallback((key, vars = {}) => {
    let val = t(`whatsapp.${key}`);
    if (!val || val === `whatsapp.${key}`) {
      val = key;
    }
    if (vars && typeof val === "string") {
      Object.entries(vars).forEach(([k, v]) => {
        val = val.replaceAll(`{${k}}`, v);
      });
    }
    return val;
  }, [t]);

  const constInfo = CONSTITUENCY[language] || CONSTITUENCY.en;
  const constituencyName = constInfo?.name || "Qadian";

  function formatDate(dateStr) {
    if (!dateStr) return "—";
    const d = new Date(dateStr);
    const locale = language === "pa" ? "pa-IN" : language === "hi" ? "hi-IN" : "en-IN";
    return d.toLocaleDateString(locale, {
      day: "2-digit",
      month: "short",
      year: "numeric",
      hour: "2-digit",
      minute: "2-digit",
    });
  }

  // ── View Mode: 'composer' | 'history' | 'select_number' ─────────────────────
  const [viewMode, setViewMode] = useState("composer");

  // ── Connection State (Relaya API) ───────────────────────────────────────────
  const [connection, setConnection] = useState({
    status: "disconnected",
    isConfigured: true,
    phoneNumber: null,
    selectedNumber: null,
    numbers: [],
    error: null,
    lastConnectedAt: null,
  });
  const [isSelectingNumber, setIsSelectingNumber] = useState(false);

  // ── Mode: 'list' (Audience List) vs 'single' (Single Number) ────────────────
  const [dispatchMode, setDispatchMode] = useState("list");

  // ── Recipient Lists State ───────────────────────────────────────────────────
  const [targetSource, setTargetSource] = useState("all_volunteers");
  const [localities, setLocalities] = useState([]);
  const [booths, setBooths] = useState([]);
  const [selectedLocalityId, setSelectedLocalityId] = useState("");
  const [selectedBoothId, setSelectedBoothId] = useState("");
  const [keyPersonCategory, setKeyPersonCategory] = useState("all");
  const [recipientList, setRecipientList] = useState([]);
  const [listLoading, setListLoading] = useState(false);
  const [campaignReference, setCampaignReference] = useState("");

  // Modals for Recipient Management
  const [showAddContactModal, setShowAddContactModal] = useState(false);
  const [showRecipientsDrawer, setShowRecipientsDrawer] = useState(false);
  const [customName, setCustomName] = useState("");
  const [customPhone, setCustomPhone] = useState("");

  // Single Direct Mode
  const [countryCode, setCountryCode] = useState("+91");
  const [phoneInput, setPhoneInput] = useState("");
  const [singleRecipientName, setSingleRecipientName] = useState("");

  // Composer content
  const [messageText, setMessageText] = useState("");
  const [mediaFile, setMediaFile] = useState(null);
  const [mediaPreview, setMediaPreview] = useState(null);
  const [isSending, setIsSending] = useState(false);
  const fileInputRef = useRef(null);

  // ── Message History State ───────────────────────────────────────────────────
  const [messages, setMessages] = useState([]);
  const [totalMessages, setTotalMessages] = useState(0);
  const [historyLoading, setHistoryLoading] = useState(true);
  const [page, setPage] = useState(1);
  const [search, setSearch] = useState("");
  const [searchInput, setSearchInput] = useState("");
  const [statusFilter, setStatusFilter] = useState("all");
  const [selectedMessage, setSelectedMessage] = useState(null);
  const limit = 15;

  // ── Load Localities and Booths for Filters ──────────────────────────────────
  useEffect(() => {
    boothsApi.listLocalities()
      .then((res) => {
        const list = res?.data?.localities || res?.localities || (Array.isArray(res?.data) ? res.data : []);
        setLocalities(Array.isArray(list) ? list : []);
      })
      .catch((e) => console.error("Failed to load localities", e));

    boothsApi.list({ limit: 500 })
      .then((res) => {
        const list = res?.data?.booths || res?.booths || (Array.isArray(res?.data) ? res.data : []);
        setBooths(Array.isArray(list) ? list : []);
      })
      .catch((e) => console.error("Failed to load booths", e));
  }, []);

  const availableBooths = selectedLocalityId
    ? booths.filter((b) => String(b.localityId) === String(selectedLocalityId))
    : booths;

  // ── Status Polling (Relaya API) ─────────────────────────────────────────────
  const fetchStatus = useCallback(async (quiet = false) => {
    try {
      const res = await whatsappApi.status();
      const data = res?.data || res;
      const newStatus = data?.status || "disconnected";

      setConnection({
        status: newStatus,
        isConfigured: data?.isConfigured !== false,
        phoneNumber: data?.phoneNumber || null,
        selectedNumber: data?.selectedNumber || null,
        numbers: Array.isArray(data?.numbers) ? data.numbers : [],
        error: data?.error || null,
        lastConnectedAt: data?.lastConnectedAt || null,
      });

      return data;
    } catch (err) {
      if (!quiet) console.error("Failed to fetch WhatsApp status", err);
      return null;
    }
  }, []);

  // ── Select Relaya Number ────────────────────────────────────────────────────
  const handleSelectNumber = async (numberId) => {
    setIsSelectingNumber(true);
    try {
      const res = await whatsappApi.selectNumber(numberId);
      const number = res?.data || res;
      toast.success(`Active number switched to ${number?.label || number?.phoneNumber || 'selected phone'}`);
      await fetchStatus();
      setViewMode("composer");
    } catch (err) {
      toast.error(err?.message || "Failed to switch WhatsApp number");
    } finally {
      setIsSelectingNumber(false);
    }
  };

  // ── Fetch Messages History ──────────────────────────────────────────────────
  const fetchMessages = useCallback(async (targetPage = page, quiet = false) => {
    if (!quiet) setHistoryLoading(true);
    try {
      const params = { page: targetPage, limit };
      if (search.trim()) params.search = search.trim();
      if (statusFilter !== "all") params.status = statusFilter;

      const res = await whatsappApi.messages(params);
      const data = res?.data || res;
      setMessages(data?.messages || []);
      setTotalMessages(data?.total || 0);
    } catch (err) {
      console.error("Failed to fetch messages", err);
    } finally {
      if (!quiet) setHistoryLoading(false);
    }
  }, [page, search, statusFilter]);

  // Initial load
  useEffect(() => {
    fetchStatus();
    fetchMessages(1);
  }, [fetchStatus, fetchMessages]);

  // Sync polling
  useEffect(() => {
    const interval = setInterval(() => {
      fetchMessages(page, true);
      fetchStatus(true);
    }, 5000);
    return () => clearInterval(interval);
  }, [fetchMessages, fetchStatus, page]);

  // ── Fetch Recipient List ────────────────────────────────────────────────────
  const loadRecipientAudience = useCallback(async () => {
    setListLoading(true);
    try {
      const params = { targetType: targetSource };
      if (selectedLocalityId) params.localityId = selectedLocalityId;
      if (selectedBoothId) params.boothId = selectedBoothId;
      if (targetSource === "key_persons" && keyPersonCategory !== "all") {
        params.category = keyPersonCategory;
      }

      const res = await whatsappApi.recipients(params);
      const data = res?.data || res;
      const list = data?.recipients || [];

      // Dismiss duplicate phone numbers
      const unique = [];
      const seen = new Set();
      list.forEach((item) => {
        const raw = String(item.phone || "").replace(/\D/g, "");
        if (raw.length >= 10 && !seen.has(raw)) {
          seen.add(raw);
          unique.push({
            id: item.id || raw,
            name: item.name || "Recipient",
            phone: item.phone,
            role: item.role || "Member",
            source: item.source || targetSource,
          });
        }
      });

      setRecipientList(unique);
    } catch (err) {
      toast.error(err?.message || "Failed to load recipient audience");
    } finally {
      setListLoading(false);
    }
  }, [targetSource, selectedLocalityId, selectedBoothId, keyPersonCategory]);

  useEffect(() => {
    if (connection.status === "connected" && dispatchMode === "list") {
      loadRecipientAudience();
    }
  }, [targetSource, selectedLocalityId, selectedBoothId, keyPersonCategory, dispatchMode, connection.status, loadRecipientAudience]);

  // ── Add Custom Person ───────────────────────────────────────────────────────
  const handleAddCustomPerson = (e) => {
    if (e && e.preventDefault) e.preventDefault();
    const cleaned = customPhone.replace(/\D/g, "");
    if (cleaned.length < 10) {
      toast.error("Please enter a valid 10-digit phone number");
      return;
    }

    const exists = recipientList.some(
      (r) => String(r.phone).replace(/\D/g, "").slice(-10) === cleaned.slice(-10)
    );
    if (exists) {
      toast.warning("This phone number is already present in the list.");
      return;
    }

    const formatted = cleaned.length === 10 ? `+91${cleaned}` : `+${cleaned}`;
    const newPerson = {
      id: `custom-${Date.now()}`,
      name: customName.trim() || "Custom Recipient",
      phone: formatted,
      role: "Individually Added",
      source: "Manual",
    };

    setRecipientList((prev) => [...prev, newPerson]);
    setCustomName("");
    setCustomPhone("");
    setShowAddContactModal(false);
    toast.success(`Added ${newPerson.name} (${formatted})`);
  };

  const handleRemoveRecipient = (id) => {
    setRecipientList((prev) => prev.filter((r) => r.id !== id));
  };

  // ── File Attachment ─────────────────────────────────────────────────────────
  const handleFileChange = (e) => {
    const file = e.target.files?.[0];
    if (!file) return;

    if (file.size > 16 * 1024 * 1024) {
      toast.error("File size exceeds 16 MB limit");
      return;
    }

    setMediaFile(file);
    if (file.type.startsWith("image/")) {
      const url = URL.createObjectURL(file);
      setMediaPreview(url);
    } else {
      setMediaPreview(null);
    }
  };

  const removeAttachment = () => {
    if (mediaPreview) URL.revokeObjectURL(mediaPreview);
    setMediaFile(null);
    setMediaPreview(null);
    if (fileInputRef.current) fileInputRef.current.value = "";
  };

  const addEmoji = (emoji) => {
    setMessageText((prev) => prev + emoji);
  };

  // ── Send Message ────────────────────────────────────────────────────────────
  const handleSend = async (e) => {
    if (e && e.preventDefault) e.preventDefault();

    if (connection.status !== "connected") {
      toast.warning(tr("errorNotConnected"));
      return;
    }

    if (!messageText.trim() && !mediaFile) {
      toast.error("Please provide either message text or a file attachment.");
      return;
    }

    const formData = new FormData();
    if (messageText.trim()) formData.append("messageContent", messageText.trim());
    if (mediaFile) formData.append("media", mediaFile);

    if (dispatchMode === "list") {
      if (recipientList.length === 0) {
        toast.error("Recipient list is empty. Select an audience first.");
        return;
      }
      formData.append("targetListName", campaignReference.trim() || targetSource.replace("_", " "));
      formData.append("recipients", JSON.stringify(recipientList));
    } else {
      const cleaned = phoneInput.replace(/\D/g, "");
      if (cleaned.length < 10) {
        toast.error("Please enter a valid recipient phone number.");
        return;
      }
      const fullRecipient = countryCode.replace("+", "") + cleaned;
      formData.append("recipientNumber", fullRecipient);
      if (singleRecipientName.trim()) {
        formData.append("recipientName", singleRecipientName.trim());
      }
    }

    setIsSending(true);
    try {
      const res = await whatsappApi.send(formData);
      toast.success(res?.message || tr("sentSuccessToast"));
      setMessageText("");
      removeAttachment();
      if (dispatchMode === "single") {
        setPhoneInput("");
        setSingleRecipientName("");
      }
      fetchMessages(1);
    } catch (err) {
      toast.error(err?.message || "Failed to send WhatsApp message");
    } finally {
      setIsSending(false);
    }
  };

  // ── Status Badges ───────────────────────────────────────────────────────────
  const getStatusBadge = (status) => {
    switch (status) {
      case "submitted":
        return (
          <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-semibold bg-slate-100 text-slate-700">
            <Clock className="w-3.5 h-3.5 text-slate-500" />
            Queued
          </span>
        );
      case "accepted":
        return (
          <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-semibold bg-blue-50 text-blue-700">
            <Check className="w-3.5 h-3.5 text-blue-600" />
            Sent
          </span>
        );
      case "delivered":
        return (
          <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-semibold bg-emerald-50 text-emerald-700">
            <CheckCheck className="w-3.5 h-3.5 text-emerald-600" />
            Delivered
          </span>
        );
      case "read":
        return (
          <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-semibold bg-teal-50 text-teal-800">
            <CheckCheck className="w-3.5 h-3.5 text-cyan-600" />
            Read
          </span>
        );
      case "failed":
        return (
          <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-semibold bg-rose-50 text-rose-700">
            <AlertCircle className="w-3.5 h-3.5 text-rose-600" />
            Failed
          </span>
        );
      default:
        return <span className="text-xs text-slate-500 capitalize">{status}</span>;
    }
  };

  const totalPages = Math.ceil(totalMessages / limit) || 1;
  const currentTotalRecipients = dispatchMode === "list" ? recipientList.length : (phoneInput.trim() ? 1 : 0);

  return (
    <div className="min-h-screen bg-[#F4F6FB] pb-12 text-slate-800">

      {/* ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
          MINIMAL, CLEAN TOP WHATSAPP BAR
      ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━ */}
      <header className="bg-white border-b border-slate-200/80 px-4 sm:px-8 py-3.5 sticky top-0 z-20">
        <div className="max-w-6xl mx-auto flex items-center justify-between gap-4">
          
          {/* Left: Minimal Clean Status */}
          <div className="flex items-center gap-3 min-w-0">
            <div
              className="w-8 h-8 rounded-lg flex items-center justify-center shrink-0 shadow-sm"
              style={{ backgroundColor: "#25D366", color: "#FFFFFF" }}
            >
              <MessageSquare className="w-4 h-4 fill-white text-white" />
            </div>
            <div className="flex items-center gap-2 flex-wrap min-w-0">
              <h1 className="text-base font-bold text-slate-900 tracking-tight whitespace-nowrap">
                WhatsApp Message
              </h1>
              {connection.status === "connected" ? (
                <div className="flex items-center gap-1.5 text-xs text-slate-600">
                  <span className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse" />
                  <span className="font-semibold text-emerald-700">Connected</span>
                  {connection.phoneNumber && (
                    <span className="font-mono text-slate-800">
                      ({connection.phoneNumber}{connection.selectedNumber?.type === "linked" ? " · Personal Phone" : ""})
                    </span>
                  )}
                </div>
              ) : (
                <div className="flex items-center gap-1.5 text-xs text-amber-700 bg-amber-50 px-2 py-0.5 rounded-md">
                  <span className="w-2 h-2 rounded-full bg-amber-500" />
                  Disconnected
                </div>
              )}
            </div>
          </div>

          {/* Right: Minimal Switcher */}
          <div className="flex items-center gap-2 shrink-0">
            <div className="bg-slate-100 p-1 rounded-xl flex items-center">
              <button
                type="button"
                onClick={() => setViewMode("composer")}
                className={`px-3.5 py-1.5 rounded-lg text-xs font-bold transition-all cursor-pointer ${
                  viewMode === "composer"
                    ? "bg-white text-slate-900 shadow-sm"
                    : "text-slate-600 hover:text-slate-900"
                }`}
              >
                Compose
              </button>
              <button
                type="button"
                onClick={() => { setViewMode("history"); fetchMessages(1); }}
                className={`px-3.5 py-1.5 rounded-lg text-xs font-bold transition-all cursor-pointer ${
                  viewMode === "history"
                    ? "bg-white text-slate-900 shadow-sm"
                    : "text-slate-600 hover:text-slate-900"
                }`}
              >
                History {totalMessages > 0 && `(${totalMessages})`}
              </button>
            </div>

            <button
              type="button"
              onClick={() => setViewMode("select_number")}
              className="text-xs font-semibold text-slate-600 hover:text-slate-900 px-3 py-1.5 rounded-xl border border-slate-200 bg-white hover:bg-slate-50 transition cursor-pointer"
              title="Change active phone number"
            >
              Switch Phone
            </button>
          </div>

        </div>
      </header>

      {/* ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
          VIEW A: COMPOSER
      ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━ */}
      {viewMode === "composer" && (
        <main className="max-w-6xl mx-auto px-4 sm:px-6 py-6 space-y-5">
          
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-stretch">

            {/* ── LEFT CARD: RECIPIENTS (Cols 5) ────────────────────────────── */}
            <div className="lg:col-span-5 bg-white rounded-2xl border border-slate-200/90 shadow-[0_2px_8px_rgba(0,0,0,0.04)] p-6 flex flex-col justify-between">
              <div className="space-y-5">
                
                {/* Header: Icon + Title */}
                <div className="flex items-center gap-2.5">
                  <div className="w-7 h-7 rounded-lg flex items-center justify-center" style={{ color: "#1E3A8A" }}>
                    <Users className="w-6 h-6 stroke-[2.5]" style={{ color: "#1E3A8A" }} />
                  </div>
                  <h2 className="text-xl font-bold text-[#0F172A] tracking-tight">
                    Recipients
                  </h2>
                </div>

                {/* Mode Switcher Toggle (Audience List vs Single Number) */}
                <div className="grid grid-cols-2 gap-2">
                  <button
                    type="button"
                    onClick={() => setDispatchMode("list")}
                    className="flex items-center justify-center gap-2 py-2.5 px-4 rounded-xl text-sm font-semibold transition-all shadow-sm cursor-pointer"
                    style={
                      dispatchMode === "list"
                        ? { backgroundColor: "#2563EB", color: "#FFFFFF" }
                        : { backgroundColor: "#F1F5F9", color: "#334155" }
                    }
                  >
                    <Users className="w-4 h-4" style={{ color: dispatchMode === "list" ? "#FFFFFF" : "#334155" }} />
                    <span style={{ color: dispatchMode === "list" ? "#FFFFFF" : "#334155" }}>Audience List</span>
                  </button>

                  <button
                    type="button"
                    onClick={() => setDispatchMode("single")}
                    className="flex items-center justify-center gap-2 py-2.5 px-4 rounded-xl text-sm font-semibold transition-all shadow-sm cursor-pointer"
                    style={
                      dispatchMode === "single"
                        ? { backgroundColor: "#2563EB", color: "#FFFFFF" }
                        : { backgroundColor: "#F1F5F9", color: "#334155" }
                    }
                  >
                    <PhoneCall className="w-4 h-4" style={{ color: dispatchMode === "single" ? "#FFFFFF" : "#334155" }} />
                    <span style={{ color: dispatchMode === "single" ? "#FFFFFF" : "#334155" }}>Single Number</span>
                  </button>
                </div>

                {dispatchMode === "list" ? (
                  <>
                    {/* Select Audience */}
                    <div>
                      <label className="block text-sm font-bold text-slate-900 mb-2">
                        Select Audience
                      </label>
                      <select
                        value={targetSource}
                        onChange={(e) => {
                          setTargetSource(e.target.value);
                          setSelectedLocalityId("");
                          setSelectedBoothId("");
                          setKeyPersonCategory("all");
                        }}
                        className="w-full text-sm font-medium bg-white border border-slate-200 rounded-xl px-4 py-3 text-slate-800 outline-none focus:ring-2 focus:ring-blue-500/30 focus:border-blue-500 transition cursor-pointer appearance-none bg-[url('data:image/svg+xml;charset=US-ASCII,%3Csvg%20xmlns%3D%22http%3A%2F%2Fwww.w3.org%2F2000%2Fsvg%22%20width%3D%22292.4%22%20height%3D%22292.4%22%3E%3Cpath%20fill%3D%22%2364748B%22%20d%3D%22M287%2069.4a17.6%2017.6%200%200%200-13-5.4H18.4c-5%200-9.3%201.8-12.9%205.4A17.6%2017.6%200%200%200%200%2082.2c0%205%201.8%209.3%205.4%2012.9l128%20127.9c3.6%203.6%207.8%205.4%2012.8%205.4s9.2-1.8%2012.8-5.4L287%2095c3.5-3.5%205.4-7.8%205.4-12.8%200-5-1.9-9.2-5.4-12.8z%22%2F%3E%3C%2Fsvg%3E')] bg-[length:10px_10px] bg-[right_16px_center] bg-no-repeat pr-10"
                      >
                        <option value="all_volunteers">All Volunteers</option>
                        <option value="all_managers">All Managers</option>
                        <option value="super_managers">Super Managers</option>
                        <option value="all_staff">All Staff (Super Managers, Managers & Volunteers)</option>
                        <option value="area_staff">Area Staff</option>
                        <option value="key_persons">Key Personnel</option>
                        <option value="booth_committee">Booth Committee Members</option>
                        <option value="previous_recipients">Previous Dispatched Numbers</option>
                      </select>
                    </div>

                    {/* Filter by Area & Ward */}
                    <div>
                      <label className="text-sm font-bold text-slate-900 mb-2 flex items-center gap-1.5">
                        <MapPin className="w-4 h-4 text-slate-700" />
                        Filter by Area & Ward
                      </label>
                      <div className="grid grid-cols-2 gap-2.5">
                        {/* Locality Dropdown */}
                        <select
                          value={selectedLocalityId}
                          onChange={(e) => {
                            setSelectedLocalityId(e.target.value);
                            setSelectedBoothId("");
                          }}
                          className="w-full text-xs font-medium bg-white border border-slate-200 rounded-xl px-3 py-3 text-slate-800 outline-none focus:ring-2 focus:ring-blue-500/30 focus:border-blue-500 transition cursor-pointer appearance-none bg-[url('data:image/svg+xml;charset=US-ASCII,%3Csvg%20xmlns%3D%22http%3A%2F%2Fwww.w3.org%2F2000%2Fsvg%22%20width%3D%22292.4%22%20height%3D%22292.4%22%3E%3Cpath%20fill%3D%22%2364748B%22%20d%3D%22M287%2069.4a17.6%2017.6%200%200%200-13-5.4H18.4c-5%200-9.3%201.8-12.9%205.4A17.6%2017.6%200%200%200%200%2082.2c0%205%201.8%209.3%205.4%2012.9l128%20127.9c3.6%203.6%207.8%205.4%2012.8%205.4s9.2-1.8%2012.8-5.4L287%2095c3.5-3.5%205.4-7.8%205.4-12.8%200-5-1.9-9.2-5.4-12.8z%22%2F%3E%3C%2Fsvg%3E')] bg-[length:9px_9px] bg-[right_12px_center] bg-no-repeat pr-8 truncate"
                        >
                          <option value="">All Localities / Wards</option>
                          {localities.map((loc) => (
                            <option key={loc.id} value={loc.id}>
                              {loc.name} {loc.type ? `(${loc.type})` : ""}
                            </option>
                          ))}
                        </select>

                        {/* Booth Dropdown */}
                        <select
                          value={selectedBoothId}
                          onChange={(e) => setSelectedBoothId(e.target.value)}
                          className="w-full text-xs font-medium bg-white border border-slate-200 rounded-xl px-3 py-3 text-slate-800 outline-none focus:ring-2 focus:ring-blue-500/30 focus:border-blue-500 transition cursor-pointer appearance-none bg-[url('data:image/svg+xml;charset=US-ASCII,%3Csvg%20xmlns%3D%22http%3A%2F%2Fwww.w3.org%2F2000%2Fsvg%22%20width%3D%22292.4%22%20height%3D%22292.4%22%3E%3Cpath%20fill%3D%22%2364748B%22%20d%3D%22M287%2069.4a17.6%2017.6%200%200%200-13-5.4H18.4c-5%200-9.3%201.8-12.9%205.4A17.6%2017.6%200%200%200%200%2082.2c0%205%201.8%209.3%205.4%2012.9l128%20127.9c3.6%203.6%207.8%205.4%2012.8%205.4s9.2-1.8%2012.8-5.4L287%2095c3.5-3.5%205.4-7.8%205.4-12.8%200-5-1.9-9.2-5.4-12.8z%22%2F%3E%3C%2Fsvg%3E')] bg-[length:9px_9px] bg-[right_12px_center] bg-no-repeat pr-8 truncate"
                        >
                          <option value="">All Booths</option>
                          {availableBooths.map((b) => (
                            <option key={b.id} value={b.id}>
                              #{b.boothNumber} - {b.name}
                            </option>
                          ))}
                        </select>
                      </div>
                    </div>

                    {/* Campaign Reference (Optional) */}
                    <div>
                      <label className="text-sm font-bold text-slate-900 mb-2 flex items-center gap-1.5">
                        <Tag className="w-4 h-4 text-slate-700" />
                        Campaign Reference (Optional)
                      </label>
                      <input
                        type="text"
                        placeholder="Enter campaign name..."
                        value={campaignReference}
                        onChange={(e) => setCampaignReference(e.target.value)}
                        className="w-full text-sm px-4 py-3 border border-slate-200 rounded-xl text-slate-900 placeholder:text-slate-400 outline-none focus:ring-2 focus:ring-blue-500/30 focus:border-blue-500 transition bg-white"
                      />
                    </div>

                    {/* Unique Recipients Loaded Box */}
                    <div
                      onClick={() => setShowRecipientsDrawer(true)}
                      className="cursor-pointer rounded-xl px-4 py-3 flex items-center justify-between transition group border"
                      style={{ backgroundColor: "#EFF6FF", borderColor: "#BFDBFE" }}
                    >
                      <div className="flex items-center gap-2.5 text-sm font-semibold" style={{ color: "#1E3A8A" }}>
                        <Users className="w-4 h-4" style={{ color: "#2563EB" }} />
                        <span style={{ color: "#1E3A8A" }}>{recipientList.length} unique recipients loaded</span>
                      </div>
                      <span className="text-xs font-bold" style={{ color: "#2563EB" }}>
                        View List
                      </span>
                    </div>

                    {/* Add Contact Button */}
                    <button
                      type="button"
                      onClick={() => setShowAddContactModal(true)}
                      className="w-full py-3 px-4 border font-bold text-sm rounded-xl transition flex items-center justify-center gap-2 shadow-sm cursor-pointer"
                      style={{ backgroundColor: "#FFFFFF", borderColor: "#2563EB", color: "#2563EB" }}
                    >
                      <span className="text-base leading-none font-bold" style={{ color: "#2563EB" }}>+</span>
                      <span style={{ color: "#2563EB" }}>Add Contact to Recipient List</span>
                    </button>
                  </>
                ) : (
                  /* Single Number Mode */
                  <div className="space-y-4 pt-2">
                    <div>
                      <label className="block text-sm font-bold text-slate-900 mb-2">
                        Recipient Phone Number <span className="text-rose-500">*</span>
                      </label>
                      <div className="flex rounded-xl overflow-hidden border border-slate-200 focus-within:ring-2 focus-within:ring-blue-500/30 focus-within:border-blue-500 transition">
                        <select
                          value={countryCode}
                          onChange={(e) => setCountryCode(e.target.value)}
                          className="bg-slate-50 px-3 py-3 text-sm font-bold text-slate-700 border-r border-slate-200 outline-none"
                        >
                          <option value="+91">🇮🇳 +91</option>
                          <option value="+1">🇺🇸 +1</option>
                          <option value="+44">🇬🇧 +44</option>
                          <option value="+971">🇦🇪 +971</option>
                          <option value="+1">🇨🇦 +1</option>
                        </select>
                        <input
                          type="tel"
                          placeholder="98765 43210"
                          value={phoneInput}
                          onChange={(e) => setPhoneInput(e.target.value.replace(/\D/g, "").slice(0, 10))}
                          className="flex-1 px-4 py-3 text-sm text-slate-900 outline-none font-mono tracking-wider bg-white placeholder:text-slate-300"
                        />
                      </div>
                    </div>

                    <div>
                      <label className="block text-sm font-bold text-slate-900 mb-2">
                        Recipient Name (Optional)
                      </label>
                      <input
                        type="text"
                        placeholder="e.g. Gurpreet Singh"
                        value={singleRecipientName}
                        onChange={(e) => setSingleRecipientName(e.target.value)}
                        className="w-full text-sm px-4 py-3 border border-slate-200 rounded-xl text-slate-900 outline-none focus:ring-2 focus:ring-blue-500/30 focus:border-blue-500 transition"
                      />
                    </div>
                  </div>
                )}

              </div>
            </div>

            {/* ── RIGHT CARD: MESSAGE CONTENT (Cols 7) ──────────────────────── */}
            <div className="lg:col-span-7 bg-white rounded-2xl border border-slate-200/90 shadow-[0_2px_8px_rgba(0,0,0,0.04)] p-6 flex flex-col justify-between space-y-4">
              
              <div className="space-y-4">
                {/* Header: Title + Green Anti-Ban Badge */}
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-2.5">
                    <div className="w-7 h-7 rounded-lg flex items-center justify-center" style={{ color: "#1E3A8A" }}>
                      <MessageSquare className="w-6 h-6 stroke-[2.5]" style={{ color: "#1E3A8A" }} />
                    </div>
                    <h2 className="text-xl font-bold text-[#0F172A] tracking-tight">
                      Message Content
                    </h2>
                  </div>

                  {/* Anti-Ban Safe Queue Badge */}
                  <div
                    className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-bold border"
                    style={{ backgroundColor: "#DCFCE7", color: "#166534", borderColor: "#BBF7D0" }}
                  >
                    <CheckCircle2 className="w-3.5 h-3.5" style={{ color: "#16A34A" }} />
                    <span>Anti-Ban Safe Queue</span>
                    <Info className="w-3.5 h-3.5 opacity-80" style={{ color: "#166534" }} />
                  </div>
                </div>

                {/* Quick Emojis Toolbar */}
                <div className="flex items-center gap-2 flex-wrap">
                  <span className="text-xs font-bold text-slate-900 mr-1">Quick Emojis:</span>
                  {QUICK_EMOJIS.map((emoji) => (
                    <button
                      key={emoji}
                      type="button"
                      onClick={() => addEmoji(emoji)}
                      className="w-8 h-8 rounded-xl border border-slate-200 hover:border-blue-400 hover:bg-blue-50/40 flex items-center justify-center text-sm transition shadow-[0_1px_2px_rgba(0,0,0,0.02)] cursor-pointer"
                    >
                      {emoji}
                    </button>
                  ))}
                </div>

                {/* Textarea */}
                <div className="relative">
                  <textarea
                    rows={6}
                    placeholder="Type your message here..."
                    value={messageText}
                    onChange={(e) => setMessageText(e.target.value)}
                    className="w-full rounded-2xl border border-slate-200 p-4 text-sm text-slate-900 placeholder:text-slate-400 focus:ring-2 focus:ring-blue-500/30 focus:border-blue-500 outline-none transition resize-none leading-relaxed"
                  />
                  <div className="text-right text-xs text-slate-400 mt-1 pr-1">
                    {messageText.length} characters
                  </div>
                </div>

                {/* Attachment Dropzone Box */}
                {!mediaFile ? (
                  <div
                    onClick={() => fileInputRef.current?.click()}
                    className="cursor-pointer border-2 border-dashed border-slate-200 hover:border-blue-400 hover:bg-blue-50/20 rounded-2xl p-5 text-center transition group bg-[#FAFBFC]"
                  >
                    <Paperclip className="w-6 h-6 mx-auto mb-1.5 text-slate-500 group-hover:text-blue-600 transition" />
                    <p className="text-sm font-bold text-slate-800 group-hover:text-blue-900 transition">
                      Attach File (Image, PDF, Excel, Video)
                    </p>
                    <p className="text-xs text-slate-400 mt-1">
                      Max 16 MB · Images (JPG, PNG), Documents (PDF, DOCX, XLSX), Video
                    </p>
                  </div>
                ) : (
                  <div className="flex items-center gap-3 p-3.5 bg-blue-50/70 border border-blue-200 rounded-2xl">
                    {mediaPreview ? (
                      <img src={mediaPreview} alt="Preview" className="w-12 h-12 rounded-xl object-cover border border-blue-200 shrink-0" />
                    ) : (
                      <div className="w-12 h-12 rounded-xl bg-blue-100 text-blue-600 flex items-center justify-center shrink-0">
                        <FileText className="w-6 h-6" />
                      </div>
                    )}
                    <div className="min-w-0 flex-1">
                      <p className="text-sm font-bold text-slate-900 truncate">{mediaFile.name}</p>
                      <p className="text-xs text-slate-500">{formatBytes(mediaFile.size)} · {mediaFile.type || "file"}</p>
                    </div>
                    <button
                      type="button"
                      onClick={removeAttachment}
                      className="p-1.5 text-slate-400 hover:text-rose-600 hover:bg-rose-50 rounded-xl transition cursor-pointer"
                    >
                      <X className="w-4 h-4" />
                    </button>
                  </div>
                )}
                <input
                  ref={fileInputRef}
                  type="file"
                  onChange={handleFileChange}
                  accept="image/jpeg,image/png,image/webp,application/pdf,application/msword,application/vnd.openxmlformats-officedocument.wordprocessingml.document,application/vnd.ms-excel,application/vnd.openxmlformats-officedocument.spreadsheetml.sheet,text/plain,video/mp4"
                  className="hidden"
                />

                {/* Linked Device Safe Dispatch Banner */}
                <div
                  className="p-3.5 border rounded-2xl flex items-center gap-3 text-xs"
                  style={{ backgroundColor: "#FFFBEB", borderColor: "#FDE68A", color: "#92400E" }}
                >
                  <div className="w-7 h-7 rounded-lg flex items-center justify-center shrink-0" style={{ color: "#D97706" }}>
                    <ShieldCheck className="w-5 h-5 stroke-[2.2]" style={{ color: "#D97706" }} />
                  </div>
                  <div>
                    <span className="font-bold">Linked Device Safe Dispatch:</span> Messages are sent with a safe 10–20 second gap per contact to protect your personal WhatsApp account from bulk bans.
                  </div>
                </div>

              </div>
            </div>

          </div>

          {/* ── BOTTOM ACTION BAR ─────────────────────────────────────────── */}
          <div className="bg-white rounded-2xl border border-slate-200/90 shadow-[0_2px_8px_rgba(0,0,0,0.04)] px-6 py-4 flex flex-col sm:flex-row items-center justify-between gap-4">
            
            {/* Total Recipients Count */}
            <div className="flex items-center gap-2 text-base font-bold text-slate-900">
              <Users className="w-5 h-5 text-slate-700" />
              <span>Total Recipients: {currentTotalRecipients}</span>
            </div>

            {/* Primary Action Button */}
            <button
              type="button"
              onClick={handleSend}
              disabled={isSending || connection.status !== "connected" || currentTotalRecipients === 0}
              className="w-full sm:w-auto inline-flex items-center justify-center gap-2.5 px-7 py-3 text-sm font-bold rounded-xl transition-all shadow-md hover:shadow-lg disabled:opacity-40 disabled:cursor-not-allowed cursor-pointer active:scale-[0.99]"
              style={{
                backgroundColor: (isSending || connection.status !== "connected" || currentTotalRecipients === 0) ? "#9CA3AF" : "#16A34A",
                color: "#FFFFFF",
              }}
            >
              {isSending ? (
                <>
                  <RefreshCw className="w-4 h-4 animate-spin text-white" />
                  <span style={{ color: "#FFFFFF" }}>Sending via WhatsApp…</span>
                </>
              ) : (
                <>
                  <Send className="w-4 h-4 fill-white text-white" />
                  <span style={{ color: "#FFFFFF" }}>
                    Send WhatsApp Message ({currentTotalRecipients} {currentTotalRecipients === 1 ? "Recipient" : "Recipients"})
                  </span>
                  <ArrowRight className="w-4 h-4 stroke-[2.5] text-white" />
                </>
              )}
            </button>

          </div>

        </main>
      )}

      {/* ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
          VIEW B: MESSAGE HISTORY
      ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━ */}
      {viewMode === "history" && (
        <main className="max-w-6xl mx-auto px-4 sm:px-6 py-6 space-y-5">
          
          {/* Search & Status Filters */}
          <div className="bg-white rounded-2xl border border-slate-200 shadow-sm p-4">
            <div className="flex flex-col sm:flex-row sm:items-center gap-3">
              <form
                onSubmit={(e) => {
                  e.preventDefault();
                  setSearch(searchInput);
                  setPage(1);
                  fetchMessages(1);
                }}
                className="relative flex-1"
              >
                <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
                <input
                  type="text"
                  placeholder="Search by recipient phone, name, or content…"
                  value={searchInput}
                  onChange={(e) => setSearchInput(e.target.value)}
                  className="w-full pl-10 pr-4 py-2.5 text-sm rounded-xl border border-slate-200 text-slate-900 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-blue-500/30 transition"
                />
              </form>

              <div className="flex items-center gap-2">
                <select
                  value={statusFilter}
                  onChange={(e) => { setStatusFilter(e.target.value); setPage(1); }}
                  className="px-3.5 py-2.5 text-sm rounded-xl border border-slate-200 text-slate-700 bg-white font-medium outline-none"
                >
                  <option value="all">All Statuses</option>
                  <option value="submitted">Queued</option>
                  <option value="accepted">Sent</option>
                  <option value="delivered">Delivered</option>
                  <option value="read">Read</option>
                  <option value="failed">Failed</option>
                </select>

                <button
                  type="button"
                  onClick={() => fetchMessages(page)}
                  className="p-2.5 rounded-xl border border-slate-200 text-slate-600 hover:bg-slate-50 transition cursor-pointer"
                >
                  <RefreshCw className="w-4 h-4" />
                </button>
              </div>
            </div>
          </div>

          {/* Messages Table/Cards */}
          <div className="bg-white rounded-2xl border border-slate-200 shadow-sm overflow-hidden">
            {historyLoading ? (
              <div className="py-20 text-center text-slate-400 text-sm">
                <RefreshCw className="w-6 h-6 animate-spin mx-auto mb-2 text-blue-500" />
                Loading message history…
              </div>
            ) : messages.length === 0 ? (
              <div className="py-20 text-center text-slate-400 text-sm">
                No message records found.
              </div>
            ) : (
              <div className="divide-y divide-slate-100">
                {messages.map((msg) => (
                  <div
                    key={msg.id}
                    onClick={() => setSelectedMessage(msg)}
                    className="p-4 sm:p-5 flex items-start gap-4 hover:bg-slate-50/80 transition cursor-pointer group"
                  >
                    <div className={`w-10 h-10 rounded-xl flex items-center justify-center shrink-0 mt-0.5 ${
                      msg.isBatch 
                        ? "bg-blue-100 text-blue-700" 
                        : msg.status === "failed" 
                        ? "bg-rose-100 text-rose-600"
                        : "bg-slate-100 text-slate-500"
                    }`}>
                      {msg.isBatch ? <Users className="w-5 h-5" /> : <MessageSquare className="w-5 h-5" />}
                    </div>

                    <div className="flex-1 min-w-0">
                      <div className="flex items-start justify-between gap-3">
                        <div className="min-w-0">
                          {msg.isBatch ? (
                            <div className="flex items-center gap-2 flex-wrap">
                              <span className="text-sm font-bold text-slate-900">
                                {msg.targetListName || "Batch Dispatch"}
                              </span>
                              <span className="px-2.5 py-0.5 rounded-full text-xs font-bold bg-blue-100 text-blue-800">
                                👥 {msg.recipientCount || msg.recipients?.length || 1} recipients
                              </span>
                            </div>
                          ) : (
                            <div className="flex items-center gap-2">
                              <span className="text-sm font-bold text-slate-900 font-mono">
                                {msg.recipientNumber}
                              </span>
                              {msg.recipientName && (
                                <span className="text-xs text-slate-500">({msg.recipientName})</span>
                              )}
                            </div>
                          )}

                          <p className="text-sm text-slate-600 mt-1 line-clamp-2">
                            {msg.messageContent || <span className="italic text-slate-400">Media attachment only</span>}
                          </p>

                          {msg.mediaOriginalName && (
                            <div className="flex items-center gap-1.5 mt-1 text-xs text-blue-600 font-medium">
                              <Paperclip className="w-3.5 h-3.5" />
                              <span className="truncate max-w-[240px]">{msg.mediaOriginalName}</span>
                            </div>
                          )}
                        </div>

                        <div className="text-right shrink-0 space-y-1">
                          {getStatusBadge(msg.status)}
                          <div className="text-[11px] text-slate-400">
                            {formatDate(msg.sentAt || msg.createdAt)}
                          </div>
                        </div>
                      </div>

                      {msg.isBatch && msg.statusCounts && (
                        <div className="flex items-center gap-2 mt-2.5 text-xs text-slate-500 flex-wrap">
                          {msg.statusCounts.read > 0 && (
                            <span className="bg-teal-50 text-teal-800 px-2 py-0.5 rounded-md border border-teal-200 font-semibold">
                              ✓ {msg.statusCounts.read} Read
                            </span>
                          )}
                          {msg.statusCounts.delivered > 0 && (
                            <span className="bg-emerald-50 text-emerald-800 px-2 py-0.5 rounded-md border border-emerald-200 font-semibold">
                              ✓ {msg.statusCounts.delivered} Delivered
                            </span>
                          )}
                          {msg.statusCounts.accepted > 0 && (
                            <span className="bg-blue-50 text-blue-800 px-2 py-0.5 rounded-md border border-blue-200 font-semibold">
                              ✓ {msg.statusCounts.accepted} Sent
                            </span>
                          )}
                          {msg.statusCounts.failed > 0 && (
                            <span className="bg-rose-50 text-rose-800 px-2 py-0.5 rounded-md border border-rose-200 font-semibold">
                              ✕ {msg.statusCounts.failed} Failed
                            </span>
                          )}
                        </div>
                      )}
                    </div>
                  </div>
                ))}
              </div>
            )}

            {/* Pagination */}
            {totalPages > 1 && (
              <div className="px-5 py-3 border-t border-slate-100 flex items-center justify-between text-xs text-slate-500">
                <span>Page {page} of {totalPages}</span>
                <div className="flex items-center gap-1">
                  <button
                    disabled={page <= 1}
                    onClick={() => { setPage(page - 1); fetchMessages(page - 1); }}
                    className="p-1.5 rounded-lg border border-slate-200 disabled:opacity-40 cursor-pointer"
                  >
                    <ChevronLeft className="w-4 h-4" />
                  </button>
                  <button
                    disabled={page >= totalPages}
                    onClick={() => { setPage(page + 1); fetchMessages(page + 1); }}
                    className="p-1.5 rounded-lg border border-slate-200 disabled:opacity-40 cursor-pointer"
                  >
                    <ChevronRight className="w-4 h-4" />
                  </button>
                </div>
              </div>
            )}
          </div>

        </main>
      )}

      {/* ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
          VIEW C: RELAYA NUMBER SELECTOR
      ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━ */}
      {viewMode === "select_number" && (
        <main className="max-w-4xl mx-auto px-4 sm:px-6 py-8 space-y-6">
          <div className="flex items-center justify-between">
            <div>
              <button
                type="button"
                onClick={() => setViewMode("composer")}
                className="inline-flex items-center gap-1.5 text-xs font-semibold text-slate-500 hover:text-slate-800 mb-2 transition cursor-pointer"
              >
                <ArrowLeft className="w-3.5 h-3.5" />
                Back to Composer
              </button>
              <h2 className="text-xl font-bold text-slate-900 tracking-tight">
                Select Active WhatsApp Number
              </h2>
            </div>
            <button
              type="button"
              onClick={() => fetchStatus()}
              className="p-2 rounded-xl border border-slate-200 bg-white hover:bg-slate-50 cursor-pointer"
            >
              <RefreshCw className="w-4 h-4" />
            </button>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {connection.numbers.map((num) => {
              const isActive = connection.selectedNumber?.id === num.id;
              return (
                <div
                  key={num.id}
                  className={`p-5 rounded-2xl border transition bg-white shadow-sm flex flex-col justify-between ${
                    isActive ? "border-emerald-500 ring-2 ring-emerald-500/20" : "border-slate-200 hover:border-slate-300"
                  }`}
                >
                  <div>
                    <div className="flex items-center justify-between mb-2">
                      <span className="text-base font-bold font-mono text-slate-900">{num.phoneNumber}</span>
                      <span
                        className="text-[11px] font-bold px-2 py-0.5 rounded-full border"
                        style={
                          num.type === "linked"
                            ? { backgroundColor: "#ECFDF5", color: "#065F46", borderColor: "#A7F3D0" }
                            : { backgroundColor: "#EFF6FF", color: "#1E40AF", borderColor: "#BFDBFE" }
                        }
                      >
                        {num.type === "linked" ? "Personal Linked Phone" : "Cloud API"}
                      </span>
                    </div>
                    <p className="text-xs text-slate-500">{num.label || "Main Number"}</p>
                  </div>

                  <div className="pt-4 mt-4 border-t border-slate-100 flex items-center justify-between">
                    {isActive ? (
                      <span className="text-xs font-bold text-emerald-600 flex items-center gap-1">
                        <CheckCircle2 className="w-4 h-4" /> Active
                      </span>
                    ) : (
                      <span className="text-xs text-slate-400">Ready</span>
                    )}

                    <button
                      type="button"
                      disabled={isActive || isSelectingNumber}
                      onClick={() => handleSelectNumber(num.id)}
                      className="px-4 py-2 text-xs font-bold rounded-xl transition cursor-pointer"
                      style={
                        isActive
                          ? { backgroundColor: "#F1F5F9", color: "#94A3B8" }
                          : { backgroundColor: "#16A34A", color: "#FFFFFF" }
                      }
                    >
                      {isActive ? "Active Number" : "Use This Number"}
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        </main>
      )}

      {/* ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
          MODAL: ADD CONTACT TO RECIPIENT LIST
      ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━ */}
      {showAddContactModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
          <div className="absolute inset-0 bg-slate-900/40 backdrop-blur-sm" onClick={() => setShowAddContactModal(false)} />
          <div className="relative w-full max-w-md bg-white rounded-2xl shadow-2xl border border-slate-200 p-6 z-10 space-y-4">
            <div className="flex items-center justify-between border-b border-slate-100 pb-3">
              <h3 className="text-base font-bold text-slate-900 flex items-center gap-2">
                <UserPlus className="w-5 h-5 text-blue-600" />
                Add Contact to Recipient List
              </h3>
              <button onClick={() => setShowAddContactModal(false)} className="text-slate-400 hover:text-slate-600 cursor-pointer">
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleAddCustomPerson} className="space-y-3.5">
              <div>
                <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1">
                  Full Name (Optional)
                </label>
                <input
                  type="text"
                  placeholder="e.g. Gurpreet Singh"
                  value={customName}
                  onChange={(e) => setCustomName(e.target.value)}
                  className="w-full text-sm px-3.5 py-2.5 border border-slate-200 rounded-xl outline-none focus:ring-2 focus:ring-blue-500/30"
                />
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1">
                  Phone Number (10 digits) <span className="text-rose-500">*</span>
                </label>
                <div className="flex rounded-xl border border-slate-200 overflow-hidden focus-within:ring-2 focus-within:ring-blue-500/30">
                  <span className="bg-slate-50 px-3 py-2.5 text-xs font-bold text-slate-600 border-r border-slate-200">
                    +91
                  </span>
                  <input
                    type="tel"
                    placeholder="98765 43210"
                    value={customPhone}
                    onChange={(e) => setCustomPhone(e.target.value.replace(/\D/g, "").slice(0, 10))}
                    className="flex-1 px-3.5 py-2.5 text-sm outline-none font-mono tracking-wider"
                    autoFocus
                  />
                </div>
              </div>

              <div className="pt-2 flex items-center justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setShowAddContactModal(false)}
                  className="px-4 py-2.5 text-xs font-semibold text-slate-600 hover:bg-slate-100 rounded-xl transition cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-5 py-2.5 text-xs font-bold rounded-xl transition shadow-sm cursor-pointer"
                  style={{ backgroundColor: "#2563EB", color: "#FFFFFF" }}
                >
                  + Add to List
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
          DRAWER: LOADED RECIPIENTS LIST
      ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━ */}
      {showRecipientsDrawer && (
        <div className="fixed inset-0 z-50 flex justify-end">
          <div className="absolute inset-0 bg-slate-900/40 backdrop-blur-sm" onClick={() => setShowRecipientsDrawer(false)} />
          <div className="relative w-full max-w-md bg-white shadow-2xl flex flex-col h-full z-10">
            <div className="px-6 py-4 border-b border-slate-200 flex items-center justify-between bg-slate-50">
              <div>
                <h3 className="text-base font-bold text-slate-900">
                  Loaded Recipients ({recipientList.length})
                </h3>
                <p className="text-xs text-slate-500">Duplicates are automatically filtered</p>
              </div>
              <button onClick={() => setShowRecipientsDrawer(false)} className="text-slate-400 hover:text-slate-600 p-1 cursor-pointer">
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="flex-1 overflow-y-auto p-4 space-y-2">
              {recipientList.length === 0 ? (
                <div className="py-16 text-center text-slate-400 text-sm">
                  No recipients currently loaded in list.
                </div>
              ) : (
                recipientList.map((r) => (
                  <div key={r.id} className="p-3 bg-slate-50 border border-slate-200/80 rounded-xl flex items-center justify-between">
                    <div>
                      <div className="text-sm font-bold text-slate-900">{r.name}</div>
                      <div className="text-xs font-mono text-slate-500">{r.phone}</div>
                      {r.role && <div className="text-[10px] text-slate-400 mt-0.5">{r.role}</div>}
                    </div>
                    <button
                      type="button"
                      onClick={() => handleRemoveRecipient(r.id)}
                      className="p-1.5 text-slate-400 hover:text-rose-600 hover:bg-rose-50 rounded-lg transition cursor-pointer"
                      title="Remove contact"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                ))
              )}
            </div>

            <div className="p-4 border-t border-slate-200 flex items-center justify-between bg-slate-50">
              {recipientList.length > 0 && (
                <button
                  type="button"
                  onClick={() => setRecipientList([])}
                  className="text-xs font-bold text-rose-600 hover:text-rose-800 cursor-pointer"
                >
                  Clear All
                </button>
              )}
              <button
                type="button"
                onClick={() => setShowRecipientsDrawer(false)}
                className="px-5 py-2 text-xs font-bold text-white bg-slate-800 hover:bg-slate-900 rounded-xl ml-auto cursor-pointer"
              >
                Done
              </button>
            </div>
          </div>
        </div>
      )}

      {/* ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
          DRAWER: BATCH / MESSAGE DETAILS
      ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━ */}
      {selectedMessage && (
        <div className="fixed inset-0 z-50 flex justify-end">
          <div className="absolute inset-0 bg-slate-900/40 backdrop-blur-sm" onClick={() => setSelectedMessage(null)} />
          <div className="relative w-full max-w-lg bg-white shadow-2xl flex flex-col h-full z-10">
            <div className="px-6 py-4 border-b border-slate-200 flex items-center justify-between bg-slate-50">
              <h3 className="text-base font-bold text-slate-900">
                {selectedMessage.isBatch ? "Batch Dispatch Details" : "Message Details"}
              </h3>
              <button onClick={() => setSelectedMessage(null)} className="text-slate-400 hover:text-slate-600 p-1 cursor-pointer">
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="flex-1 overflow-y-auto p-6 space-y-4">
              <div>
                <label className="block text-xs font-bold text-slate-500 uppercase tracking-wider mb-1">
                  Message Content
                </label>
                <div className="p-4 bg-slate-50 border border-slate-200 rounded-xl text-sm text-slate-800 whitespace-pre-wrap">
                  {selectedMessage.messageContent || "(Media attachment only)"}
                </div>
              </div>

              {selectedMessage.mediaPath && (
                <div>
                  <label className="block text-xs font-bold text-slate-500 uppercase tracking-wider mb-1">
                    Attachment
                  </label>
                  <a
                    href={selectedMessage.mediaPath}
                    target="_blank"
                    rel="noreferrer"
                    className="inline-flex items-center gap-2 text-sm text-blue-600 font-semibold hover:underline p-3 bg-blue-50 border border-blue-200 rounded-xl"
                  >
                    <Paperclip className="w-4 h-4" />
                    {selectedMessage.mediaOriginalName || "View File"}
                  </a>
                </div>
              )}

              {selectedMessage.isBatch && Array.isArray(selectedMessage.recipients) && (
                <div>
                  <label className="block text-xs font-bold text-slate-500 uppercase tracking-wider mb-2">
                    Recipients ({selectedMessage.recipients.length})
                  </label>
                  <div className="max-h-80 overflow-y-auto border border-slate-200 rounded-xl divide-y divide-slate-100 bg-white">
                    {selectedMessage.recipients.map((rcp, idx) => (
                      <div key={rcp.id || idx} className="p-3 flex items-center justify-between text-xs">
                        <div>
                          <div className="font-bold text-slate-900 font-mono">{rcp.recipientNumber}</div>
                          {rcp.recipientName && <div className="text-slate-500">{rcp.recipientName}</div>}
                        </div>
                        <div>{getStatusBadge(rcp.status)}</div>
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </div>

            <div className="p-4 border-t border-slate-200 bg-slate-50">
              <button
                type="button"
                onClick={() => setSelectedMessage(null)}
                className="w-full py-2.5 text-xs font-bold text-slate-700 bg-white border border-slate-200 rounded-xl hover:bg-slate-100 cursor-pointer"
              >
                Close
              </button>
            </div>
          </div>
        </div>
      )}

    </div>
  );
}
