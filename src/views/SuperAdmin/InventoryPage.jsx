"use client";

import React, { useState, useEffect, useCallback, useMemo } from "react";
import { inventoryApi, assetsApi, usersApi } from "@/lib/api";
import { useLanguage } from "@/context/LanguageContext";
import {
  Package, Boxes, Wrench, AlertTriangle, CheckCircle2, XCircle,
  Plus, Search, Filter, ArrowUpRight, ArrowDownLeft, RotateCcw,
  FileText, Download, UploadCloud, RefreshCw, Eye, Edit2, Trash2,
  UserCheck, ShieldAlert, X, Check, Calendar, ChevronRight
} from "lucide-react";

// ── Category and Status Helpers ────────────────────────────────────────────────
const INVENTORY_CATEGORIES = [
  { id: "all", key: "inventory.catAll", label: "All Categories" },
  { id: "pamphlets", key: "inventory.catPamphlets", label: "Pamphlets & Flyers" },
  { id: "materials", key: "inventory.catMaterials", label: "Campaign Materials" },
  { id: "stationery", key: "inventory.catStationery", label: "Stationery" },
  { id: "apparel", key: "inventory.catApparel", label: "Apparel & Caps" },
  { id: "merchandise", key: "inventory.catMerchandise", label: "Merchandise" },
  { id: "other", key: "inventory.catOther", label: "Other" },
];

const ASSET_CATEGORIES = [
  { id: "all", key: "inventory.assetAllTypes", label: "All Types" },
  { id: "laptop", key: "inventory.assetLaptop", label: "Laptops & Computers" },
  { id: "printer", key: "inventory.assetPrinter", label: "Printers" },
  { id: "sound_system", key: "inventory.assetSoundSystem", label: "Sound Systems / PA" },
  { id: "banner_stand", key: "inventory.assetBannerStand", label: "Banners & Stands" },
  { id: "vehicle", key: "inventory.assetVehicle", label: "Vehicles" },
  { id: "camera", key: "inventory.assetCamera", label: "Cameras" },
  { id: "other", key: "inventory.assetOtherEquipment", label: "Other Equipment" },
];

const ASSET_CONDITIONS = {
  new:            { key: "inventory.condNew",            label: "New",            color: "#059669", bg: "#ECFDF3" },
  good:           { key: "inventory.condGood",           label: "Good",           color: "#0957D0", bg: "#EFF8FF" },
  fair:           { key: "inventory.condFair",           label: "Fair",           color: "#D97706", bg: "#FFF7ED" },
  damaged:        { key: "inventory.condDamaged",        label: "Damaged",        color: "#DC2626", bg: "#FEF2F2" },
  lost:           { key: "inventory.condLost",           label: "Lost",           color: "#7F1D1D", bg: "#FEE2E2" },
  decommissioned: { key: "inventory.condDecommissioned", label: "Decommissioned", color: "#667085", bg: "#F2F4F7" },
};

const MOVEMENT_TYPES = {
  purchase:   { key: "inventory.movPurchase",   label: "Purchase",   color: "#059669", bg: "#ECFDF3", icon: ArrowDownLeft },
  issue:      { key: "inventory.movIssue",      label: "Issue",      color: "#0957D0", bg: "#EFF8FF", icon: ArrowUpRight },
  return:     { key: "inventory.movReturn",     label: "Return",     color: "#0891B2", bg: "#ECFEFF", icon: RotateCcw },
  transfer:   { key: "inventory.movTransfer",   label: "Transfer",   color: "#7C3AED", bg: "#F5F3FF", icon: ArrowUpRight },
  "write-off":{ key: "inventory.movWriteOff",   label: "Write-Off",  color: "#DC2626", bg: "#FEF2F2", icon: AlertTriangle },
  adjustment: { key: "inventory.movAdjustment", label: "Adjustment", color: "#D97706", bg: "#FFF7ED", icon: RefreshCw },
};

export default function InventoryPage() {
  const { t } = useLanguage();
  const [activeTab, setActiveTab] = useState("inventory"); // "inventory" | "assets" | "writeoffs" | "reconciliation"

  // ── Stats ───────────────────────────────────────────────────────────────────
  const [invStats, setInvStats] = useState({ totalItems: 0, lowStockCount: 0 });
  const [assetStats, setAssetStats] = useState({ totalAssets: 0, assignedCount: 0, damagedCount: 0 });
  const [pendingWriteOffsCount, setPendingWriteOffsCount] = useState(0);

  // ── Inventory Tab State ─────────────────────────────────────────────────────
  const [inventoryList, setInventoryList] = useState([]);
  const [invLoading, setInvLoading] = useState(false);
  const [invSearch, setInvSearch] = useState("");
  const [invCategory, setInvCategory] = useState("all");
  const [invLowStockOnly, setInvLowStockOnly] = useState(false);
  const [invPage, setInvPage] = useState(1);
  const [invTotalPages, setInvTotalPages] = useState(1);

  // ── Asset Tab State ─────────────────────────────────────────────────────────
  const [assetsList, setAssetsList] = useState([]);
  const [assetLoading, setAssetLoading] = useState(false);
  const [assetSearch, setAssetSearch] = useState("");
  const [assetCategory, setAssetCategory] = useState("all");
  const [assetCondition, setAssetCondition] = useState("all");
  const [assetPage, setAssetPage] = useState(1);
  const [assetTotalPages, setAssetTotalPages] = useState(1);

  // ── Write-Off Queue State ───────────────────────────────────────────────────
  const [writeOffList, setWriteOffList] = useState([]);
  const [writeOffLoading, setWriteOffLoading] = useState(false);

  // ── Reconciliation State ────────────────────────────────────────────────────
  const [reconList, setReconList] = useState([]);
  const [reconLoading, setReconLoading] = useState(false);

  // ── Shared Data (Users) ─────────────────────────────────────────────────────
  const [usersList, setUsersList] = useState([]);

  // ── Modals State ────────────────────────────────────────────────────────────
  const [isAddItemOpen, setIsAddItemOpen] = useState(false);
  const [isRecordMovementOpen, setIsRecordMovementOpen] = useState(false);
  const [selectedItemForMovement, setSelectedItemForMovement] = useState(null);

  const [isItemDetailOpen, setIsItemDetailOpen] = useState(false);
  const [selectedItemDetail, setSelectedItemDetail] = useState(null);

  const [isAddAssetOpen, setIsAddAssetOpen] = useState(false);
  const [isEditAssetOpen, setIsEditAssetOpen] = useState(false);
  const [selectedAsset, setSelectedAsset] = useState(null);

  const [isReportDamageOpen, setIsReportDamageOpen] = useState(false);
  const [selectedAssetForDamage, setSelectedAssetForDamage] = useState(null);

  const [isReviewWriteOffOpen, setIsReviewWriteOffOpen] = useState(false);
  const [selectedWriteOff, setSelectedWriteOff] = useState(null);

  // ── Delete Confirmation Modal State ─────────────────────────────────────────
  const [deleteConfirmation, setDeleteConfirmation] = useState(null);
  const [deleteModalLoading, setDeleteModalLoading] = useState(false);

  // ── Notification Banner / Toast ─────────────────────────────────────────────
  const [feedback, setFeedback] = useState(null);
  const showFeedback = (msg, isErr = false) => {
    setFeedback({ msg, isErr });
    setTimeout(() => setFeedback(null), 4000);
  };

  // ── Fetch Users (for assignment selectors) ──────────────────────────────────
  useEffect(() => {
    usersApi.list({ limit: 100 })
      .then(res => {
        if (res?.success) setUsersList(res.data?.users || []);
      })
      .catch(() => {});
  }, []);

  // ── Load Inventory ──────────────────────────────────────────────────────────
  const loadInventory = useCallback(async () => {
    setInvLoading(true);
    try {
      const params = {
        page: invPage,
        limit: 12,
        search: invSearch,
        category: invCategory === "all" ? undefined : invCategory,
        lowStock: invLowStockOnly ? "true" : undefined,
      };
      const res = await inventoryApi.list(params);
      if (res?.success) {
        setInventoryList(res.data?.items || []);
        setInvStats(res.data?.stats || { totalItems: 0, lowStockCount: 0 });
        setInvTotalPages(res.data?.pagination?.totalPages || 1);
      }
    } catch (err) {
      showFeedback(err.message || t("inventory.failedLoadInventory"), true);
    } finally {
      setInvLoading(false);
    }
  }, [invPage, invSearch, invCategory, invLowStockOnly, t]);

  // ── Load Assets ─────────────────────────────────────────────────────────────
  const loadAssets = useCallback(async () => {
    setAssetLoading(true);
    try {
      const params = {
        page: assetPage,
        limit: 12,
        search: assetSearch,
        category: assetCategory === "all" ? undefined : assetCategory,
        condition: assetCondition === "all" ? undefined : assetCondition,
      };
      const res = await assetsApi.list(params);
      if (res?.success) {
        setAssetsList(res.data?.assets || []);
        setAssetStats(res.data?.stats || { totalAssets: 0, assignedCount: 0, damagedCount: 0 });
        setAssetTotalPages(res.data?.pagination?.totalPages || 1);
      }
    } catch (err) {
      showFeedback(err.message || t("inventory.failedLoadAssets"), true);
    } finally {
      setAssetLoading(false);
    }
  }, [assetPage, assetSearch, assetCategory, assetCondition, t]);

  // ── Load Write-Off Requests ─────────────────────────────────────────────────
  const loadWriteOffs = useCallback(async () => {
    setWriteOffLoading(true);
    try {
      const res = await inventoryApi.listWriteOffRequests({ status: "pending_approval" });
      if (res?.success) {
        setWriteOffList(res.data?.requests || []);
        setPendingWriteOffsCount(res.data?.requests?.length || 0);
      }
    } catch (err) {
      showFeedback(err.message || t("inventory.failedLoadWriteOffs"), true);
    } finally {
      setWriteOffLoading(false);
    }
  }, [t]);

  // ── Load Reconciliation ─────────────────────────────────────────────────────
  const loadReconciliation = useCallback(async () => {
    setReconLoading(true);
    try {
      const res = await inventoryApi.getReconciliation();
      if (res?.success) {
        setReconList(res.data?.report || []);
      }
    } catch (err) {
      showFeedback(err.message || t("inventory.failedLoadReconciliation"), true);
    } finally {
      setReconLoading(false);
    }
  }, [t]);

  useEffect(() => {
    if (activeTab === "inventory") loadInventory();
    if (activeTab === "assets") loadAssets();
    if (activeTab === "writeoffs") loadWriteOffs();
    if (activeTab === "reconciliation") loadReconciliation();
  }, [activeTab, loadInventory, loadAssets, loadWriteOffs, loadReconciliation]);

  // Initial load for write-off badge count
  useEffect(() => {
    inventoryApi.listWriteOffRequests({ status: "pending_approval" })
      .then(res => {
        if (res?.success) setPendingWriteOffsCount(res.data?.requests?.length || 0);
      })
      .catch(() => {});
  }, []);

  // ── Category translation helpers ──────────────────────────────────────────
  const getInvCategoryLabel = useCallback((catId) => {
    const found = INVENTORY_CATEGORIES.find(c => c.id === catId);
    return found ? t(found.key) : catId;
  }, [t]);

  const getAssetCategoryLabel = useCallback((catId) => {
    const found = ASSET_CATEGORIES.find(c => c.id === catId);
    return found ? t(found.key) : catId;
  }, [t]);

  // ── Item Detail Viewer ──────────────────────────────────────────────────────
  const handleOpenItemDetail = async (item) => {
    try {
      const res = await inventoryApi.get(item.id);
      if (res?.success) {
        setSelectedItemDetail(res.data?.item);
        setIsItemDetailOpen(true);
      }
    } catch (err) {
      showFeedback(t("inventory.failedLoadMovements"), true);
    }
  };

  // ── Delete Confirmation Trigger Helpers (Custom Modal) ────────────────────
  const promptDeleteItem = (item) => {
    setDeleteConfirmation({
      type: "item",
      target: item,
      title: t("inventory.deleteItemConfirmTitle"),
      message: t("inventory.deleteItemConfirmMsg").replace("{name}", item.name),
    });
  };

  const promptDeleteAsset = (asset) => {
    setDeleteConfirmation({
      type: "asset",
      target: asset,
      title: t("inventory.deleteAssetConfirmTitle"),
      message: t("inventory.deleteAssetConfirmMsg")
        .replace("{name}", asset.name)
        .replace("{sn}", asset.serialNumber),
    });
  };

  const handleConfirmDelete = async () => {
    if (!deleteConfirmation) return;
    const { type, target } = deleteConfirmation;

    setDeleteModalLoading(true);
    try {
      if (type === "item") {
        const res = await inventoryApi.delete(target.id);
        if (res?.success) {
          showFeedback(t("inventory.itemDeletedSuccess").replace("{name}", target.name));
          setIsItemDetailOpen(false);
          setSelectedItemDetail(null);
          loadInventory();
        } else {
          showFeedback(res?.message || t("inventory.failedToDeleteItem"), true);
        }
      } else if (type === "asset") {
        const res = await assetsApi.delete(target.id);
        if (res?.success) {
          showFeedback(t("inventory.assetDeletedSuccess").replace("{name}", target.name));
          setIsEditAssetOpen(false);
          setSelectedAsset(null);
          loadAssets();
        } else {
          showFeedback(res?.message || t("inventory.failedToDeleteAsset"), true);
        }
      }
    } catch (err) {
      showFeedback(err.message || t("inventory.failedToDelete"), true);
    } finally {
      setDeleteModalLoading(false);
      setDeleteConfirmation(null);
    }
  };

  // ── Export Reconciliation to CSV ────────────────────────────────────────────
  const exportReconciliationCSV = () => {
    if (!reconList || reconList.length === 0) return;
    const headers = [
      t("inventory.thItemName"),
      t("inventory.thCategory"),
      t("inventory.measurementUnit"),
      t("inventory.thOpening"),
      t("inventory.thPurchases"),
      t("inventory.thReturns"),
      t("inventory.thIssued"),
      t("inventory.thWriteOffs"),
      t("inventory.movAdjustment"),
      t("inventory.thNetCalculated"),
      t("inventory.thPhysicalStock"),
      t("inventory.thVariance"),
      t("inventory.lowStockAlerts"),
    ];
    const rows = reconList.map(r => [
      `"${r.name}"`,
      `"${getInvCategoryLabel(r.category)}"`,
      `"${r.unit}"`,
      r.openingBalance,
      r.purchases,
      r.returns,
      r.issues,
      r.writeOffs,
      r.adjustments,
      r.calculatedStock,
      r.physicalStock,
      r.variance,
      r.isLowStock ? "YES" : "NO",
    ]);

    const csvContent = "data:text/csv;charset=utf-8," + [headers.join(","), ...rows.map(e => e.join(","))].join("\n");
    const encodedUri = encodeURI(csvContent);
    const link = document.createElement("a");
    link.setAttribute("href", encodedUri);
    link.setAttribute("download", `Stock_Reconciliation_${new Date().toISOString().slice(0, 10)}.csv`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  return (
    <div style={{ padding: "28px 32px", minHeight: "100vh", backgroundColor: "#F7F9FC" }}>
      {/* ── Top Header ── */}
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start", marginBottom: "24px" }}>
        <div>
          <h1 style={{ fontSize: "24px", fontWeight: "800", color: "#0B132B", margin: 0 }}>
            {t("inventory.title")}
          </h1>
          <p style={{ fontSize: "14px", color: "#667085", marginTop: "4px" }}>
            {t("inventory.subtitle")}
          </p>
        </div>

        {/* Global Action Buttons */}
        <div style={{ display: "flex", gap: "10px" }}>
          {activeTab === "inventory" && (
            <>
              <button
                onClick={() => {
                  setSelectedItemForMovement(null);
                  setIsRecordMovementOpen(true);
                }}
                style={btnSecondary}
              >
                <ArrowUpRight style={{ width: "16px", height: "16px" }} />
                {t("inventory.issueReceiveStock")}
              </button>
              <button
                onClick={() => setIsAddItemOpen(true)}
                style={btnPrimary}
              >
                <Plus style={{ width: "16px", height: "16px" }} />
                {t("inventory.addItem")}
              </button>
            </>
          )}

          {activeTab === "assets" && (
            <button
              onClick={() => setIsAddAssetOpen(true)}
              style={btnPrimary}
            >
              <Plus style={{ width: "16px", height: "16px" }} />
              {t("inventory.registerAsset")}
            </button>
          )}

          {activeTab === "reconciliation" && (
            <button
              onClick={exportReconciliationCSV}
              style={btnSecondary}
            >
              <Download style={{ width: "16px", height: "16px" }} />
              {t("inventory.exportCsv")}
            </button>
          )}
        </div>
      </div>

      {/* ── Feedback Banner ── */}
      {feedback && (
        <div style={{
          padding: "12px 18px", borderRadius: "8px", marginBottom: "20px",
          backgroundColor: feedback.isErr ? "#FEF2F2" : "#ECFDF3",
          border: `1px solid ${feedback.isErr ? "#FECACA" : "#A7F3D0"}`,
          color: feedback.isErr ? "#B91C1C" : "#065F46",
          display: "flex", alignItems: "center", gap: "10px", fontSize: "14px", fontWeight: "600"
        }}>
          {feedback.isErr ? <AlertTriangle style={{ width: "18px", height: "18px" }} /> : <CheckCircle2 style={{ width: "18px", height: "18px" }} />}
          {feedback.msg}
        </div>
      )}

      {/* ── KPI Stat Cards ── */}
      <div style={{ display: "grid", gridTemplateColumns: "repeat(4, 1fr)", gap: "16px", marginBottom: "24px" }}>
        <StatCard
          icon={<Package style={{ width: "20px", height: "20px", color: "#0957D0" }} />}
          bg="#EFF8FF"
          label={t("inventory.totalCatalogItems")}
          value={invStats.totalItems}
          subtext={t("inventory.consumableMaterials")}
        />
        <StatCard
          icon={<AlertTriangle style={{ width: "20px", height: "20px", color: invStats.lowStockCount > 0 ? "#DC2626" : "#059669" }} />}
          bg={invStats.lowStockCount > 0 ? "#FEF2F2" : "#ECFDF3"}
          label={t("inventory.lowStockAlerts")}
          value={invStats.lowStockCount}
          subtext={invStats.lowStockCount > 0 ? t("inventory.belowMinThreshold") : t("inventory.allItemsSafe")}
          isAlert={invStats.lowStockCount > 0}
        />
        <StatCard
          icon={<Boxes style={{ width: "20px", height: "20px", color: "#7C3AED" }} />}
          bg="#F5F3FF"
          label={t("inventory.physicalAssets")}
          value={assetStats.totalAssets}
          subtext={`${assetStats.assignedCount} ${t("inventory.inFieldCustody")}`}
        />
        <StatCard
          icon={<ShieldAlert style={{ width: "20px", height: "20px", color: pendingWriteOffsCount > 0 ? "#D97706" : "#667085" }} />}
          bg={pendingWriteOffsCount > 0 ? "#FFF7ED" : "#F9FAFB"}
          label={t("inventory.pendingWriteOffs")}
          value={pendingWriteOffsCount}
          subtext={t("inventory.awaitingReview")}
        />
      </div>

      {/* ── Main Navigation Tabs ── */}
      <div style={{ display: "flex", gap: "8px", borderBottom: "1px solid #E4E7EC", marginBottom: "20px" }}>
        <TabButton
          active={activeTab === "inventory"}
          onClick={() => setActiveTab("inventory")}
          icon={<Package style={{ width: "16px", height: "16px" }} />}
          label={t("inventory.tabStock")}
          badge={invStats.lowStockCount > 0 ? invStats.lowStockCount : null}
          badgeColor="#DC2626"
        />
        <TabButton
          active={activeTab === "assets"}
          onClick={() => setActiveTab("assets")}
          icon={<Boxes style={{ width: "16px", height: "16px" }} />}
          label={t("inventory.tabAssets")}
        />
        <TabButton
          active={activeTab === "writeoffs"}
          onClick={() => setActiveTab("writeoffs")}
          icon={<AlertTriangle style={{ width: "16px", height: "16px" }} />}
          label={t("inventory.tabWriteOffs")}
          badge={pendingWriteOffsCount > 0 ? pendingWriteOffsCount : null}
          badgeColor="#D97706"
        />
        <TabButton
          active={activeTab === "reconciliation"}
          onClick={() => setActiveTab("reconciliation")}
          icon={<FileText style={{ width: "16px", height: "16px" }} />}
          label={t("inventory.tabReconciliation")}
        />
      </div>

      {/* ──────────────────────────────────────────────────────────────────────── */}
      {/* TAB 1: CONSUMABLE INVENTORY                                             */}
      {/* ──────────────────────────────────────────────────────────────────────── */}
      {activeTab === "inventory" && (
        <div>
          {/* Filters Bar */}
          <div style={filterBarContainer}>
            <div style={{ position: "relative", flex: 1, maxWidth: "340px" }}>
              <Search style={{ position: "absolute", left: "12px", top: "11px", width: "16px", height: "16px", color: "#98A2B3" }} />
              <input
                type="text"
                placeholder={t("inventory.searchItems")}
                value={invSearch}
                onChange={e => { setInvSearch(e.target.value); setInvPage(1); }}
                style={{ ...inputBase, paddingLeft: "36px" }}
              />
            </div>

            <select
              value={invCategory}
              onChange={e => { setInvCategory(e.target.value); setInvPage(1); }}
              style={{ ...inputBase, width: "190px" }}
            >
              {INVENTORY_CATEGORIES.map(c => (
                <option key={c.id} value={c.id}>{t(c.key)}</option>
              ))}
            </select>

            <label style={{ display: "flex", alignItems: "center", gap: "8px", fontSize: "13px", fontWeight: "600", color: "#344054", cursor: "pointer", marginLeft: "auto" }}>
              <input
                type="checkbox"
                checked={invLowStockOnly}
                onChange={e => { setInvLowStockOnly(e.target.checked); setInvPage(1); }}
                style={{ width: "16px", height: "16px", accentColor: "#DC2626" }}
              />
              {t("inventory.showLowStockOnly")}
            </label>
          </div>

          {/* Items Table */}
          <div style={tableCard}>
            <table style={{ width: "100%", borderCollapse: "collapse", textAlign: "left" }}>
              <thead>
                <tr style={{ backgroundColor: "#F9FAFB", borderBottom: "1px solid #EAECF0" }}>
                  <th style={thStyle}>{t("inventory.thItemDetails")}</th>
                  <th style={thStyle}>{t("inventory.thCategory")}</th>
                  <th style={thStyle}>{t("inventory.thLocation")}</th>
                  <th style={thStyle}>{t("inventory.thStockLevel")}</th>
                  <th style={thStyle}>{t("inventory.thCurrentStock")}</th>
                  <th style={thStyle}>{t("inventory.thMinThreshold")}</th>
                  <th style={{ ...thStyle, textAlign: "right" }}>{t("inventory.thActions")}</th>
                </tr>
              </thead>
              <tbody>
                {invLoading ? (
                  <tr>
                    <td colSpan={7} style={{ padding: "40px", textAlign: "center", color: "#667085" }}>
                      {t("inventory.loadingInventory")}
                    </td>
                  </tr>
                ) : inventoryList.length === 0 ? (
                  <tr>
                    <td colSpan={7} style={{ padding: "40px", textAlign: "center", color: "#667085" }}>
                      {t("inventory.noInventoryFound")}
                    </td>
                  </tr>
                ) : (
                  inventoryList.map(item => {
                    const isLow = item.currentStock <= item.minThreshold;
                    const stockRatio = item.minThreshold > 0 ? (item.currentStock / (item.minThreshold * 2)) * 100 : 100;
                    const barColor = isLow ? "#DC2626" : item.currentStock <= item.minThreshold * 1.5 ? "#D97706" : "#059669";

                    return (
                      <tr key={item.id} style={{ borderBottom: "1px solid #F2F4F7" }}>
                        <td style={tdStyle}>
                          <div style={{ fontWeight: "700", color: "#101828", fontSize: "14px" }}>{item.name}</div>
                          {item.supplier && (
                            <div style={{ fontSize: "12px", color: "#667085", marginTop: "2px" }}>
                              {t("inventory.supplierLabel")} {item.supplier}
                            </div>
                          )}
                        </td>
                        <td style={tdStyle}>
                          <span style={categoryPill}>{getInvCategoryLabel(item.category)}</span>
                        </td>
                        <td style={tdStyle}>
                          <span style={{ fontSize: "13px", color: "#475467" }}>{item.storageLocation || t("inventory.centralWarehouse")}</span>
                        </td>
                        <td style={{ ...tdStyle, width: "180px" }}>
                          <div style={{ display: "flex", alignItems: "center", gap: "8px" }}>
                            <div style={{ flex: 1, height: "8px", backgroundColor: "#EAECF0", borderRadius: "999px", overflow: "hidden" }}>
                              <div style={{ height: "100%", width: `${Math.min(100, Math.max(5, stockRatio))}%`, backgroundColor: barColor, borderRadius: "999px" }} />
                            </div>
                            {isLow && (
                              <span style={{ fontSize: "10px", fontWeight: "800", color: "#DC2626", backgroundColor: "#FEF2F2", padding: "1px 6px", borderRadius: "4px" }}>
                                {t("inventory.lowBadge")}
                              </span>
                            )}
                          </div>
                        </td>
                        <td style={tdStyle}>
                          <span style={{ fontSize: "15px", fontWeight: "800", color: isLow ? "#DC2626" : "#101828" }}>
                            {item.currentStock}
                          </span>{" "}
                          <span style={{ fontSize: "12px", color: "#667085" }}>{item.unit}</span>
                        </td>
                        <td style={tdStyle}>
                          <span style={{ fontSize: "13px", color: "#667085" }}>{item.minThreshold} {item.unit}</span>
                        </td>
                        <td style={{ ...tdStyle, textAlign: "right" }}>
                          <div style={{ display: "inline-flex", gap: "6px" }}>
                            <button
                              onClick={() => {
                                setSelectedItemForMovement(item);
                                setIsRecordMovementOpen(true);
                              }}
                              title={t("inventory.tooltipIssueAdd")}
                              style={actionBtn}
                            >
                              <ArrowUpRight style={{ width: "15px", height: "15px", color: "#0957D0" }} />
                              {t("inventory.issueAdd")}
                            </button>
                            <button
                              onClick={() => handleOpenItemDetail(item)}
                              title={t("inventory.tooltipViewDetails")}
                              style={actionBtn}
                            >
                              <Eye style={{ width: "15px", height: "15px", color: "#475467" }} />
                            </button>
                            <button
                              onClick={() => promptDeleteItem(item)}
                              title={t("inventory.tooltipDeleteItem")}
                              style={{ ...actionBtn, color: "#DC2626" }}
                            >
                              <Trash2 style={{ width: "15px", height: "15px" }} />
                            </button>
                          </div>
                        </td>
                      </tr>
                    );
                  })
                )}
              </tbody>
            </table>

            {/* Pagination */}
            {invTotalPages > 1 && (
              <div style={paginationFooter}>
                <button
                  disabled={invPage <= 1}
                  onClick={() => setInvPage(p => Math.max(1, p - 1))}
                  style={invPage <= 1 ? pageBtnDisabled : pageBtn}
                >
                  {t("inventory.previous")}
                </button>
                <span style={{ fontSize: "13px", color: "#475467", fontWeight: "600" }}>
                  {t("inventory.page")} {invPage} {t("inventory.of")} {invTotalPages}
                </span>
                <button
                  disabled={invPage >= invTotalPages}
                  onClick={() => setInvPage(p => Math.min(invTotalPages, p + 1))}
                  style={invPage >= invTotalPages ? pageBtnDisabled : pageBtn}
                >
                  {t("inventory.next")}
                </button>
              </div>
            )}
          </div>
        </div>
      )}

      {/* ──────────────────────────────────────────────────────────────────────── */}
      {/* TAB 2: ASSET REGISTER                                                   */}
      {/* ──────────────────────────────────────────────────────────────────────── */}
      {activeTab === "assets" && (
        <div>
          {/* Filters Bar */}
          <div style={filterBarContainer}>
            <div style={{ position: "relative", flex: 1, maxWidth: "320px" }}>
              <Search style={{ position: "absolute", left: "12px", top: "11px", width: "16px", height: "16px", color: "#98A2B3" }} />
              <input
                type="text"
                placeholder={t("inventory.searchAssets")}
                value={assetSearch}
                onChange={e => { setAssetSearch(e.target.value); setAssetPage(1); }}
                style={{ ...inputBase, paddingLeft: "36px" }}
              />
            </div>

            <select
              value={assetCategory}
              onChange={e => { setAssetCategory(e.target.value); setAssetPage(1); }}
              style={{ ...inputBase, width: "190px" }}
            >
              {ASSET_CATEGORIES.map(c => (
                <option key={c.id} value={c.id}>{t(c.key)}</option>
              ))}
            </select>

            <select
              value={assetCondition}
              onChange={e => { setAssetCondition(e.target.value); setAssetPage(1); }}
              style={{ ...inputBase, width: "160px" }}
            >
              <option value="all">{t("inventory.allConditions")}</option>
              {Object.keys(ASSET_CONDITIONS).map(k => (
                <option key={k} value={k}>{t(ASSET_CONDITIONS[k].key)}</option>
              ))}
            </select>
          </div>

          {/* Assets Table */}
          <div style={tableCard}>
            <table style={{ width: "100%", borderCollapse: "collapse", textAlign: "left" }}>
              <thead>
                <tr style={{ backgroundColor: "#F9FAFB", borderBottom: "1px solid #EAECF0" }}>
                  <th style={thStyle}>{t("inventory.thAssetName")}</th>
                  <th style={thStyle}>{t("inventory.thSerialNumber")}</th>
                  <th style={thStyle}>{t("inventory.thCategory")}</th>
                  <th style={thStyle}>{t("inventory.thCondition")}</th>
                  <th style={thStyle}>{t("inventory.thAssignedCustody")}</th>
                  <th style={thStyle}>{t("inventory.thWarrantyAge")}</th>
                  <th style={{ ...thStyle, textAlign: "right" }}>{t("inventory.thActions")}</th>
                </tr>
              </thead>
              <tbody>
                {assetLoading ? (
                  <tr>
                    <td colSpan={7} style={{ padding: "40px", textAlign: "center", color: "#667085" }}>
                      {t("inventory.loadingAssets")}
                    </td>
                  </tr>
                ) : assetsList.length === 0 ? (
                  <tr>
                    <td colSpan={7} style={{ padding: "40px", textAlign: "center", color: "#667085" }}>
                      {t("inventory.noAssetsFound")}
                    </td>
                  </tr>
                ) : (
                  assetsList.map(asset => {
                    const condMeta = ASSET_CONDITIONS[asset.condition] || ASSET_CONDITIONS.good;
                    return (
                      <tr key={asset.id} style={{ borderBottom: "1px solid #F2F4F7" }}>
                        <td style={tdStyle}>
                          <div style={{ fontWeight: "700", color: "#101828", fontSize: "14px" }}>{asset.name}</div>
                          {asset.notes && (
                            <div style={{ fontSize: "12px", color: "#667085", marginTop: "2px" }}>{asset.notes}</div>
                          )}
                        </td>
                        <td style={tdStyle}>
                          <code style={{ fontSize: "12px", padding: "2px 6px", backgroundColor: "#F2F4F7", borderRadius: "4px", color: "#1D2939", fontWeight: "600" }}>
                            {asset.serialNumber}
                          </code>
                        </td>
                        <td style={tdStyle}>
                          <span style={categoryPill}>{getAssetCategoryLabel(asset.category)}</span>
                        </td>
                        <td style={tdStyle}>
                          <span style={{ fontSize: "11px", fontWeight: "700", color: condMeta.color, backgroundColor: condMeta.bg, padding: "2px 8px", borderRadius: "999px" }}>
                            {t(condMeta.key)}
                          </span>
                        </td>
                        <td style={tdStyle}>
                          {asset.assignedUser ? (
                            <div style={{ display: "flex", alignItems: "center", gap: "6px" }}>
                              <UserCheck style={{ width: "15px", height: "15px", color: "#0957D0" }} />
                              <span style={{ fontSize: "13px", fontWeight: "600", color: "#101828" }}>
                                {asset.assignedUser.firstName} {asset.assignedUser.lastName}
                              </span>
                            </div>
                          ) : (
                            <span style={{ fontSize: "12px", color: "#98A2B3", fontStyle: "italic" }}>
                              {t("inventory.unassignedStorage")}
                            </span>
                          )}
                        </td>
                        <td style={tdStyle}>
                          <span style={{ fontSize: "12px", color: "#475467" }}>
                            {asset.warrantyExpiry ? `${t("inventory.warrantyLabel")} ${asset.warrantyExpiry}` : t("inventory.noWarranty")}
                          </span>
                        </td>
                        <td style={{ ...tdStyle, textAlign: "right" }}>
                          <div style={{ display: "inline-flex", gap: "6px" }}>
                            <button
                              onClick={() => {
                                setSelectedAsset(asset);
                                setIsEditAssetOpen(true);
                              }}
                              title={t("inventory.tooltipReassign")}
                              style={actionBtn}
                            >
                              <Edit2 style={{ width: "14px", height: "14px" }} />
                              {t("inventory.reassign")}
                            </button>
                            <button
                              onClick={() => {
                                setSelectedAssetForDamage(asset);
                                setIsReportDamageOpen(true);
                              }}
                              title={t("inventory.tooltipDamage")}
                              style={{ ...actionBtn, color: "#DC2626" }}
                            >
                              <AlertTriangle style={{ width: "14px", height: "14px" }} />
                              {t("inventory.damage")}
                            </button>
                            <button
                              onClick={() => promptDeleteAsset(asset)}
                              title={t("inventory.tooltipDeleteAsset")}
                              style={{ ...actionBtn, color: "#DC2626" }}
                            >
                              <Trash2 style={{ width: "14px", height: "14px" }} />
                            </button>
                          </div>
                        </td>
                      </tr>
                    );
                  })
                )}
              </tbody>
            </table>

            {/* Pagination */}
            {assetTotalPages > 1 && (
              <div style={paginationFooter}>
                <button
                  disabled={assetPage <= 1}
                  onClick={() => setAssetPage(p => Math.max(1, p - 1))}
                  style={assetPage <= 1 ? pageBtnDisabled : pageBtn}
                >
                  {t("inventory.previous")}
                </button>
                <span style={{ fontSize: "13px", color: "#475467", fontWeight: "600" }}>
                  {t("inventory.page")} {assetPage} {t("inventory.of")} {assetTotalPages}
                </span>
                <button
                  disabled={assetPage >= assetTotalPages}
                  onClick={() => setAssetPage(p => Math.min(assetTotalPages, p + 1))}
                  style={assetPage >= assetTotalPages ? pageBtnDisabled : pageBtn}
                >
                  {t("inventory.next")}
                </button>
              </div>
            )}
          </div>
        </div>
      )}

      {/* ──────────────────────────────────────────────────────────────────────── */}
      {/* TAB 3: WRITE-OFF APPROVAL QUEUE                                         */}
      {/* ──────────────────────────────────────────────────────────────────────── */}
      {activeTab === "writeoffs" && (
        <div>
          <div style={{ ...tableCard, marginTop: "10px" }}>
            <div style={{ padding: "18px 20px", borderBottom: "1px solid #EAECF0", display: "flex", justifyContent: "space-between", alignItems: "center" }}>
              <div>
                <h3 style={{ fontSize: "16px", fontWeight: "700", color: "#101828", margin: 0 }}>
                  {t("inventory.writeOffHeading")}
                </h3>
                <p style={{ fontSize: "13px", color: "#667085", marginTop: "2px" }}>
                  {t("inventory.writeOffSub")}
                </p>
              </div>
              <button onClick={loadWriteOffs} style={btnSecondary}>
                <RefreshCw style={{ width: "14px", height: "14px" }} />
                {t("inventory.refreshQueue")}
              </button>
            </div>

            <table style={{ width: "100%", borderCollapse: "collapse", textAlign: "left" }}>
              <thead>
                <tr style={{ backgroundColor: "#F9FAFB", borderBottom: "1px solid #EAECF0" }}>
                  <th style={thStyle}>{t("inventory.thItem")}</th>
                  <th style={thStyle}>{t("inventory.thQuantity")}</th>
                  <th style={thStyle}>{t("inventory.thRequestedBy")}</th>
                  <th style={thStyle}>{t("inventory.thReasonNotes")}</th>
                  <th style={thStyle}>{t("inventory.thDateRequested")}</th>
                  <th style={{ ...thStyle, textAlign: "right" }}>{t("inventory.thReview")}</th>
                </tr>
              </thead>
              <tbody>
                {writeOffLoading ? (
                  <tr>
                    <td colSpan={6} style={{ padding: "40px", textAlign: "center", color: "#667085" }}>
                      {t("inventory.loadingWriteOffs")}
                    </td>
                  </tr>
                ) : writeOffList.length === 0 ? (
                  <tr>
                    <td colSpan={6} style={{ padding: "40px", textAlign: "center", color: "#059669" }}>
                      <CheckCircle2 style={{ width: "32px", height: "32px", margin: "0 auto 8px auto" }} />
                      {t("inventory.noWriteOffs")}
                    </td>
                  </tr>
                ) : (
                  writeOffList.map(req => (
                    <tr key={req.id} style={{ borderBottom: "1px solid #F2F4F7" }}>
                      <td style={tdStyle}>
                        <div style={{ fontWeight: "700", color: "#101828", fontSize: "14px" }}>
                          {req.item?.name || t("inventory.unknownItem")}
                        </div>
                        <span style={categoryPill}>{getInvCategoryLabel(req.item?.category)}</span>
                      </td>
                      <td style={tdStyle}>
                        <span style={{ fontSize: "15px", fontWeight: "800", color: "#DC2626" }}>
                          {req.quantity}
                        </span>{" "}
                        <span style={{ fontSize: "12px", color: "#667085" }}>{req.item?.unit}</span>
                      </td>
                      <td style={tdStyle}>
                        <span style={{ fontSize: "13px", fontWeight: "600", color: "#344054" }}>
                          {req.fromUser ? `${req.fromUser.firstName} ${req.fromUser.lastName}` : t("inventory.staff")}
                        </span>
                      </td>
                      <td style={tdStyle}>
                        <div style={{ fontSize: "13px", color: "#101828", fontWeight: "600" }}>{req.writeOffReason}</div>
                        {req.notes && <div style={{ fontSize: "12px", color: "#667085", marginTop: "2px" }}>{req.notes}</div>}
                      </td>
                      <td style={tdStyle}>
                        <span style={{ fontSize: "12px", color: "#667085" }}>
                          {new Date(req.createdAt).toLocaleDateString()}
                        </span>
                      </td>
                      <td style={{ ...tdStyle, textAlign: "right" }}>
                        <button
                          onClick={() => {
                            setSelectedWriteOff(req);
                            setIsReviewWriteOffOpen(true);
                          }}
                          style={{ ...btnPrimary, padding: "6px 12px", fontSize: "12px" }}
                        >
                          {t("inventory.reviewDecide")}
                        </button>
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* ──────────────────────────────────────────────────────────────────────── */}
      {/* TAB 4: RECONCILIATION REPORT                                            */}
      {/* ──────────────────────────────────────────────────────────────────────── */}
      {activeTab === "reconciliation" && (
        <div>
          <div style={tableCard}>
            <div style={{ padding: "18px 20px", borderBottom: "1px solid #EAECF0", display: "flex", justifyContent: "space-between", alignItems: "center" }}>
              <div>
                <h3 style={{ fontSize: "16px", fontWeight: "700", color: "#101828", margin: 0 }}>
                  {t("inventory.reconHeading")}
                </h3>
                <p style={{ fontSize: "13px", color: "#667085", marginTop: "2px" }}>
                  {t("inventory.reconSub")}
                </p>
              </div>
              <button onClick={loadReconciliation} style={btnSecondary}>
                <RefreshCw style={{ width: "14px", height: "14px" }} />
                {t("inventory.recalculate")}
              </button>
            </div>

            <table style={{ width: "100%", borderCollapse: "collapse", textAlign: "left" }}>
              <thead>
                <tr style={{ backgroundColor: "#F9FAFB", borderBottom: "1px solid #EAECF0" }}>
                  <th style={thStyle}>{t("inventory.thItemName")}</th>
                  <th style={thStyle}>{t("inventory.thOpening")}</th>
                  <th style={thStyle}>{t("inventory.thPurchases")}</th>
                  <th style={thStyle}>{t("inventory.thReturns")}</th>
                  <th style={thStyle}>{t("inventory.thIssued")}</th>
                  <th style={thStyle}>{t("inventory.thWriteOffs")}</th>
                  <th style={thStyle}>{t("inventory.thNetCalculated")}</th>
                  <th style={thStyle}>{t("inventory.thPhysicalStock")}</th>
                  <th style={{ ...thStyle, textAlign: "right" }}>{t("inventory.thVariance")}</th>
                </tr>
              </thead>
              <tbody>
                {reconLoading ? (
                  <tr>
                    <td colSpan={9} style={{ padding: "40px", textAlign: "center", color: "#667085" }}>
                      {t("inventory.loadingRecon")}
                    </td>
                  </tr>
                ) : reconList.length === 0 ? (
                  <tr>
                    <td colSpan={9} style={{ padding: "40px", textAlign: "center", color: "#667085" }}>
                      {t("inventory.noReconFound")}
                    </td>
                  </tr>
                ) : (
                  reconList.map(r => {
                    const hasVariance = r.variance !== 0;
                    return (
                      <tr key={r.id} style={{ borderBottom: "1px solid #F2F4F7", backgroundColor: hasVariance ? "#FFFBEB" : "transparent" }}>
                        <td style={tdStyle}>
                          <div style={{ fontWeight: "700", color: "#101828", fontSize: "14px" }}>{r.name}</div>
                          <span style={categoryPill}>{getInvCategoryLabel(r.category)}</span>
                        </td>
                        <td style={tdStyle}>{r.openingBalance} {r.unit}</td>
                        <td style={{ ...tdStyle, color: "#059669", fontWeight: "600" }}>+{r.purchases}</td>
                        <td style={{ ...tdStyle, color: "#0891B2", fontWeight: "600" }}>+{r.returns}</td>
                        <td style={{ ...tdStyle, color: "#0957D0", fontWeight: "600" }}>-{r.issues}</td>
                        <td style={{ ...tdStyle, color: "#DC2626", fontWeight: "600" }}>-{r.writeOffs}</td>
                        <td style={{ ...tdStyle, fontWeight: "700", color: "#101828" }}>
                          {r.calculatedStock} {r.unit}
                        </td>
                        <td style={{ ...tdStyle, fontWeight: "800", color: r.isLowStock ? "#DC2626" : "#101828" }}>
                          {r.physicalStock} {r.unit}
                        </td>
                        <td style={{ ...tdStyle, textAlign: "right" }}>
                          {hasVariance ? (
                            <span style={{ fontSize: "12px", fontWeight: "800", color: "#B45309", backgroundColor: "#FEF3C7", padding: "2px 8px", borderRadius: "999px" }}>
                              {r.variance > 0 ? `+${r.variance}` : r.variance} {t("inventory.discrepancy")}
                            </span>
                          ) : (
                            <span style={{ fontSize: "12px", fontWeight: "700", color: "#059669", backgroundColor: "#ECFDF3", padding: "2px 8px", borderRadius: "999px" }}>
                              {t("inventory.matched")}
                            </span>
                          )}
                        </td>
                      </tr>
                    );
                  })
                )}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* ──────────────────────────────────────────────────────────────────────── */}
      {/* MODAL 1: ADD NEW INVENTORY ITEM                                          */}
      {/* ──────────────────────────────────────────────────────────────────────── */}
      {isAddItemOpen && (
        <AddItemModal
          onClose={() => setIsAddItemOpen(false)}
          onSuccess={() => {
            setIsAddItemOpen(false);
            loadInventory();
            showFeedback(t("inventory.itemCreatedSuccess"));
          }}
        />
      )}

      {/* ──────────────────────────────────────────────────────────────────────── */}
      {/* MODAL 2: RECORD STOCK MOVEMENT (Issue / Return / Purchase)              */}
      {/* ──────────────────────────────────────────────────────────────────────── */}
      {isRecordMovementOpen && (
        <RecordMovementModal
          item={selectedItemForMovement}
          inventoryList={inventoryList}
          usersList={usersList}
          onClose={() => setIsRecordMovementOpen(false)}
          onSuccess={() => {
            setIsRecordMovementOpen(false);
            loadInventory();
            showFeedback(t("inventory.movementRecordedSuccess"));
          }}
        />
      )}

      {/* ──────────────────────────────────────────────────────────────────────── */}
      {/* MODAL 3: ITEM DETAIL DRAWER & MOVEMENT HISTORY                          */}
      {/* ──────────────────────────────────────────────────────────────────────── */}
      {isItemDetailOpen && selectedItemDetail && (
        <ItemDetailModal
          item={selectedItemDetail}
          onClose={() => setIsItemDetailOpen(false)}
          onDelete={promptDeleteItem}
        />
      )}

      {/* ──────────────────────────────────────────────────────────────────────── */}
      {/* MODAL 4: ADD PHYSICAL ASSET                                             */}
      {/* ──────────────────────────────────────────────────────────────────────── */}
      {isAddAssetOpen && (
        <AddAssetModal
          usersList={usersList}
          onClose={() => setIsAddAssetOpen(false)}
          onSuccess={() => {
            setIsAddAssetOpen(false);
            loadAssets();
            showFeedback(t("inventory.assetCreatedSuccess"));
          }}
        />
      )}

      {/* ──────────────────────────────────────────────────────────────────────── */}
      {/* MODAL 5: EDIT / REASSIGN ASSET                                          */}
      {/* ──────────────────────────────────────────────────────────────────────── */}
      {isEditAssetOpen && selectedAsset && (
        <EditAssetModal
          asset={selectedAsset}
          usersList={usersList}
          onClose={() => setIsEditAssetOpen(false)}
          onDelete={promptDeleteAsset}
          onSuccess={() => {
            setIsEditAssetOpen(false);
            loadAssets();
            showFeedback(t("inventory.assetUpdatedSuccess"));
          }}
        />
      )}

      {/* ──────────────────────────────────────────────────────────────────────── */}
      {/* MODAL 6: REPORT DAMAGED / LOST ASSET                                    */}
      {/* ──────────────────────────────────────────────────────────────────────── */}
      {isReportDamageOpen && selectedAssetForDamage && (
        <ReportDamageModal
          asset={selectedAssetForDamage}
          onClose={() => setIsReportDamageOpen(false)}
          onSuccess={() => {
            setIsReportDamageOpen(false);
            loadAssets();
            showFeedback(t("inventory.damageReportSuccess"));
          }}
        />
      )}

      {/* ──────────────────────────────────────────────────────────────────────── */}
      {/* MODAL 7: REVIEW WRITE-OFF REQUEST                                       */}
      {/* ──────────────────────────────────────────────────────────────────────── */}
      {isReviewWriteOffOpen && selectedWriteOff && (
        <ReviewWriteOffModal
          writeOff={selectedWriteOff}
          onClose={() => setIsReviewWriteOffOpen(false)}
          onSuccess={() => {
            setIsReviewWriteOffOpen(false);
            loadWriteOffs();
            loadInventory();
            showFeedback(t("inventory.writeOffDecisionSuccess"));
          }}
        />
      )}

      {/* ──────────────────────────────────────────────────────────────────────── */}
      {/* MODAL 8: CUSTOM CONFIRM DELETE MODAL (No Browser Alerts)                */}
      {/* ──────────────────────────────────────────────────────────────────────── */}
      {deleteConfirmation && (
        <ConfirmDeleteModal
          isOpen={!!deleteConfirmation}
          title={deleteConfirmation.title}
          message={deleteConfirmation.message}
          itemName={deleteConfirmation.target?.name}
          loading={deleteModalLoading}
          onConfirm={handleConfirmDelete}
          onClose={() => setDeleteConfirmation(null)}
        />
      )}
    </div>
  );
}

// ──────────────────────────────────────────────────────────────────────────────
// SUB-COMPONENTS & MODALS
// ──────────────────────────────────────────────────────────────────────────────

function StatCard({ icon, bg, label, value, subtext, isAlert = false }) {
  return (
    <div style={{ backgroundColor: "#fff", borderRadius: "12px", border: `1px solid ${isAlert ? "#FCA5A5" : "#E4E7EC"}`, padding: "18px 20px" }}>
      <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between" }}>
        <div style={{ width: "40px", height: "40px", borderRadius: "10px", backgroundColor: bg, display: "flex", alignItems: "center", justifyContent: "center" }}>
          {icon}
        </div>
        <span style={{ fontSize: "24px", fontWeight: "800", color: isAlert ? "#DC2626" : "#0B132B" }}>{value}</span>
      </div>
      <div style={{ marginTop: "12px" }}>
        <div style={{ fontSize: "13px", fontWeight: "600", color: "#475467" }}>{label}</div>
        <div style={{ fontSize: "11px", color: isAlert ? "#B91C1C" : "#98A2B3", marginTop: "2px" }}>{subtext}</div>
      </div>
    </div>
  );
}

function TabButton({ active, onClick, icon, label, badge = null, badgeColor = "#DC2626" }) {
  return (
    <button
      onClick={onClick}
      style={{
        display: "flex", alignItems: "center", gap: "8px",
        padding: "10px 16px", border: "none", backgroundColor: "transparent",
        cursor: "pointer", fontSize: "14px", fontWeight: active ? "700" : "500",
        color: active ? "#0957D0" : "#667085",
        borderBottom: active ? "2px solid #0957D0" : "2px solid transparent",
        marginBottom: "-1px", transition: "all 0.15s ease",
      }}
    >
      {icon}
      {label}
      {badge !== null && (
        <span style={{
          backgroundColor: badgeColor, color: "#fff", fontSize: "11px",
          fontWeight: "800", padding: "1px 6px", borderRadius: "999px"
        }}>
          {badge}
        </span>
      )}
    </button>
  );
}

// ── Modal: Add Inventory Item ─────────────────────────────────────────────────
function AddItemModal({ onClose, onSuccess }) {
  const { t } = useLanguage();
  const [name, setName] = useState("");
  const [category, setCategory] = useState("materials");
  const [unit, setUnit] = useState("pcs");
  const [supplier, setSupplier] = useState("");
  const [openingBalance, setOpeningBalance] = useState("0");
  const [minThreshold, setMinThreshold] = useState("10");
  const [storageLocation, setStorageLocation] = useState("");
  const [description, setDescription] = useState("");
  const [loading, setLoading] = useState(false);
  const [err, setErr] = useState("");

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!name.trim()) return setErr(t("inventory.errItemNameRequired"));
    setLoading(true);
    setErr("");
    try {
      const res = await inventoryApi.create({
        name: name.trim(),
        category,
        unit: unit.trim() || "pcs",
        supplier: supplier.trim() || null,
        openingBalance: parseInt(openingBalance || "0", 10),
        minThreshold: parseInt(minThreshold || "10", 10),
        storageLocation: storageLocation.trim() || null,
        description: description.trim() || null,
      });
      if (res?.success) onSuccess();
      else setErr(res?.message || "Failed to create item");
    } catch (e) {
      setErr(e.message || "Failed to create item");
    } finally {
      setLoading(false);
    }
  };

  return (
    <ModalBackdrop onClose={onClose}>
      <div style={modalCard}>
        <ModalHeader title={t("inventory.addItemTitle")} onClose={onClose} />
        <form onSubmit={handleSubmit} style={{ padding: "20px" }}>
          {err && <div style={formError}>{err}</div>}
          <div style={formGroup}>
            <label style={labelStyle}>{t("inventory.itemName")}</label>
            <input
              type="text"
              required
              value={name}
              onChange={e => setName(e.target.value)}
              placeholder={t("inventory.itemNamePlaceholder")}
              style={inputBase}
            />
          </div>
          <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "12px" }}>
            <div style={formGroup}>
              <label style={labelStyle}>{t("inventory.thCategory")}</label>
              <select value={category} onChange={e => setCategory(e.target.value)} style={inputBase}>
                {INVENTORY_CATEGORIES.filter(c => c.id !== "all").map(c => (
                  <option key={c.id} value={c.id}>{t(c.key)}</option>
                ))}
              </select>
            </div>
            <div style={formGroup}>
              <label style={labelStyle}>{t("inventory.measurementUnit")}</label>
              <input
                type="text"
                value={unit}
                onChange={e => setUnit(e.target.value)}
                placeholder={t("inventory.unitPlaceholder")}
                style={inputBase}
              />
            </div>
          </div>
          <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "12px" }}>
            <div style={formGroup}>
              <label style={labelStyle}>{t("inventory.openingBalance")}</label>
              <input
                type="number"
                min="0"
                value={openingBalance}
                onChange={e => setOpeningBalance(e.target.value)}
                style={inputBase}
              />
            </div>
            <div style={formGroup}>
              <label style={labelStyle}>{t("inventory.minThresholdLabel")}</label>
              <input
                type="number"
                min="1"
                value={minThreshold}
                onChange={e => setMinThreshold(e.target.value)}
                style={inputBase}
              />
            </div>
          </div>
          <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "12px" }}>
            <div style={formGroup}>
              <label style={labelStyle}>{t("inventory.supplierName")}</label>
              <input
                type="text"
                value={supplier}
                onChange={e => setSupplier(e.target.value)}
                placeholder={t("inventory.supplierPlaceholder")}
                style={inputBase}
              />
            </div>
            <div style={formGroup}>
              <label style={labelStyle}>{t("inventory.storageLocation")}</label>
              <input
                type="text"
                value={storageLocation}
                onChange={e => setStorageLocation(e.target.value)}
                placeholder={t("inventory.storageLocationPlaceholder")}
                style={inputBase}
              />
            </div>
          </div>
          <div style={formGroup}>
            <label style={labelStyle}>{t("inventory.descriptionNotes")}</label>
            <textarea
              rows={2}
              value={description}
              onChange={e => setDescription(e.target.value)}
              placeholder={t("inventory.descriptionPlaceholder")}
              style={{ ...inputBase, resize: "vertical" }}
            />
          </div>
          <div style={{ display: "flex", justifyContent: "flex-end", gap: "10px", marginTop: "20px" }}>
            <button type="button" onClick={onClose} style={btnSecondary}>{t("inventory.cancel")}</button>
            <button type="submit" disabled={loading} style={btnPrimary}>
              {loading ? t("inventory.creating") : t("inventory.saveItem")}
            </button>
          </div>
        </form>
      </div>
    </ModalBackdrop>
  );
}

// ── Modal: Record Stock Movement ──────────────────────────────────────────────
function RecordMovementModal({ item, inventoryList, usersList, onClose, onSuccess }) {
  const { t } = useLanguage();
  const [selectedItemId, setSelectedItemId] = useState(item?.id || (inventoryList[0]?.id || ""));
  const [type, setType] = useState("issue"); // purchase, issue, return, transfer, adjustment
  const [quantity, setQuantity] = useState("50");
  const [toUserId, setToUserId] = useState("");
  const [notes, setNotes] = useState("");
  const [file, setFile] = useState(null);
  const [loading, setLoading] = useState(false);
  const [err, setErr] = useState("");

  const selectedItemObj = item || inventoryList.find(i => i.id === selectedItemId);

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!selectedItemId) return setErr(t("inventory.errSelectItem"));
    const qty = parseInt(quantity, 10);
    if (isNaN(qty) || qty <= 0) return setErr(t("inventory.errQuantityPositive"));

    setLoading(true);
    setErr("");
    try {
      const formData = new FormData();
      formData.append("type", type);
      formData.append("quantity", qty.toString());
      if (toUserId) formData.append("toUserId", toUserId);
      if (notes.trim()) formData.append("notes", notes.trim());
      if (file) formData.append("receipt", file);

      const res = await inventoryApi.recordMovement(selectedItemId, formData);
      if (res?.success) onSuccess();
      else setErr(res?.message || "Failed to record movement");
    } catch (e) {
      setErr(e.message || "Failed to record movement");
    } finally {
      setLoading(false);
    }
  };

  return (
    <ModalBackdrop onClose={onClose}>
      <div style={modalCard}>
        <ModalHeader title={t("inventory.recordMovementTitle")} onClose={onClose} />
        <form onSubmit={handleSubmit} style={{ padding: "20px" }}>
          {err && <div style={formError}>{err}</div>}

          <div style={formGroup}>
            <label style={labelStyle}>{t("inventory.selectItem")}</label>
            {item ? (
              <div style={{ padding: "10px 12px", backgroundColor: "#F9FAFB", borderRadius: "8px", fontWeight: "700", color: "#101828", border: "1px solid #EAECF0" }}>
                {item.name} ({t("inventory.currentStock")}: {item.currentStock} {item.unit})
              </div>
            ) : (
              <select value={selectedItemId} onChange={e => setSelectedItemId(e.target.value)} style={inputBase}>
                {inventoryList.map(i => (
                  <option key={i.id} value={i.id}>{i.name} ({t("inventory.currentStock")}: {i.currentStock} {i.unit})</option>
                ))}
              </select>
            )}
          </div>

          <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "12px" }}>
            <div style={formGroup}>
              <label style={labelStyle}>{t("inventory.movementType")}</label>
              <select value={type} onChange={e => setType(e.target.value)} style={inputBase}>
                <option value="issue">{t("inventory.issueOption")}</option>
                <option value="purchase">{t("inventory.purchaseOption")}</option>
                <option value="return">{t("inventory.returnOption")}</option>
                <option value="transfer">{t("inventory.transferOption")}</option>
                <option value="adjustment">{t("inventory.adjustmentOption")}</option>
              </select>
            </div>
            <div style={formGroup}>
              <label style={labelStyle}>{t("inventory.quantity")} ({selectedItemObj?.unit || "units"})</label>
              <input
                type="number"
                min="1"
                required
                value={quantity}
                onChange={e => setQuantity(e.target.value)}
                style={inputBase}
              />
            </div>
          </div>

          {(type === "issue" || type === "transfer") && (
            <div style={formGroup}>
              <label style={labelStyle}>{t("inventory.recipientStaff")}</label>
              <select value={toUserId} onChange={e => setToUserId(e.target.value)} style={inputBase}>
                <option value="">{t("inventory.chooseRecipient")}</option>
                {usersList.map(u => (
                  <option key={u.id} value={u.id}>{u.firstName} {u.lastName} ({u.role} · {u.userCode || u.phone})</option>
                ))}
              </select>
              <div style={{ fontSize: "11px", color: "#667085", marginTop: "4px" }}>
                {t("inventory.recipientNotice")}
              </div>
            </div>
          )}

          <div style={formGroup}>
            <label style={labelStyle}>{t("inventory.attachReceipt")}</label>
            <input
              type="file"
              accept="image/*"
              onChange={e => setFile(e.target.files[0] || null)}
              style={inputBase}
            />
          </div>

          <div style={formGroup}>
            <label style={labelStyle}>{t("inventory.movementNotes")}</label>
            <textarea
              rows={2}
              value={notes}
              onChange={e => setNotes(e.target.value)}
              placeholder={t("inventory.movementNotesPlaceholder")}
              style={{ ...inputBase, resize: "vertical" }}
            />
          </div>

          <div style={{ display: "flex", justifyContent: "flex-end", gap: "10px", marginTop: "20px" }}>
            <button type="button" onClick={onClose} style={btnSecondary}>{t("inventory.cancel")}</button>
            <button type="submit" disabled={loading} style={btnPrimary}>
              {loading ? t("inventory.recording") : t("inventory.confirmMovement")}
            </button>
          </div>
        </form>
      </div>
    </ModalBackdrop>
  );
}

// ── Modal: Item Detail & Movement History ─────────────────────────────────────
function ItemDetailModal({ item, onClose, onDelete }) {
  const { t } = useLanguage();
  return (
    <ModalBackdrop onClose={onClose}>
      <div style={{ ...modalCard, maxWidth: "720px" }}>
        <ModalHeader title={`${t("inventory.itemDetailsTitle")}: ${item.name}`} onClose={onClose} />
        <div style={{ padding: "20px" }}>
          {/* Item Meta Summary */}
          <div style={{ display: "grid", gridTemplateColumns: "repeat(3, 1fr)", gap: "12px", backgroundColor: "#F9FAFB", padding: "16px", borderRadius: "10px", marginBottom: "20px" }}>
            <div>
              <div style={{ fontSize: "11px", color: "#667085", textTransform: "uppercase", fontWeight: "700" }}>{t("inventory.currentStock")}</div>
              <div style={{ fontSize: "20px", fontWeight: "800", color: item.currentStock <= item.minThreshold ? "#DC2626" : "#101828", marginTop: "2px" }}>
                {item.currentStock} {item.unit}
              </div>
            </div>
            <div>
              <div style={{ fontSize: "11px", color: "#667085", textTransform: "uppercase", fontWeight: "700" }}>{t("inventory.thresholdLevel")}</div>
              <div style={{ fontSize: "16px", fontWeight: "700", color: "#344054", marginTop: "2px" }}>
                {item.minThreshold} {item.unit}
              </div>
            </div>
            <div>
              <div style={{ fontSize: "11px", color: "#667085", textTransform: "uppercase", fontWeight: "700" }}>{t("inventory.storageLocation")}</div>
              <div style={{ fontSize: "14px", fontWeight: "600", color: "#344054", marginTop: "2px" }}>
                {item.storageLocation || t("inventory.centralHub")}
              </div>
            </div>
          </div>

          <h4 style={{ fontSize: "14px", fontWeight: "700", color: "#101828", marginBottom: "12px" }}>
            {t("inventory.recentMovementsTitle")}
          </h4>

          {(!item.movements || item.movements.length === 0) ? (
            <div style={{ padding: "20px", textAlign: "center", color: "#667085", backgroundColor: "#F9FAFB", borderRadius: "8px" }}>
              {t("inventory.noMovementsYet")}
            </div>
          ) : (
            <div style={{ border: "1px solid #EAECF0", borderRadius: "8px", overflow: "hidden" }}>
              <table style={{ width: "100%", borderCollapse: "collapse", textAlign: "left", fontSize: "13px" }}>
                <thead>
                  <tr style={{ backgroundColor: "#F9FAFB", borderBottom: "1px solid #EAECF0" }}>
                    <th style={thStyle}>{t("inventory.thType")}</th>
                    <th style={thStyle}>{t("inventory.thQuantity")}</th>
                    <th style={thStyle}>{t("inventory.thFromTo")}</th>
                    <th style={thStyle}>{t("inventory.thStatus")}</th>
                    <th style={thStyle}>{t("inventory.thDate")}</th>
                  </tr>
                </thead>
                <tbody>
                  {item.movements.map(m => {
                    const mMeta = MOVEMENT_TYPES[m.type] || MOVEMENT_TYPES.adjustment;
                    return (
                      <tr key={m.id} style={{ borderBottom: "1px solid #F2F4F7" }}>
                        <td style={tdStyle}>
                          <span style={{ fontSize: "11px", fontWeight: "700", color: mMeta.color, backgroundColor: mMeta.bg, padding: "2px 8px", borderRadius: "999px" }}>
                            {t(mMeta.key)}
                          </span>
                        </td>
                        <td style={{ ...tdStyle, fontWeight: "700" }}>
                          {m.type === "issue" || m.type === "transfer" || m.type === "write-off" ? `-${m.quantity}` : `+${m.quantity}`} {item.unit}
                        </td>
                        <td style={tdStyle}>
                          {m.toUser ? `${t("inventory.toPrefix")} ${m.toUser.firstName} ${m.toUser.lastName}` : (m.fromUser ? `${t("inventory.byPrefix")} ${m.fromUser.firstName}` : t("inventory.system"))}
                        </td>
                        <td style={tdStyle}>
                          <span style={{ fontSize: "11px", color: m.status === "acknowledged" ? "#059669" : (m.status === "pending_acknowledgement" ? "#D97706" : "#475467") }}>
                            {m.status === "acknowledged" ? t("inventory.statusAcknowledged") : (m.status === "pending_acknowledgement" ? t("inventory.statusPendingAck") : m.status.replace("_", " "))}
                          </span>
                        </td>
                        <td style={{ ...tdStyle, color: "#667085" }}>
                          {new Date(m.createdAt).toLocaleDateString()}
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}

          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginTop: "24px", paddingTop: "16px", borderTop: "1px solid #EAECF0" }}>
            {onDelete ? (
              <button
                type="button"
                onClick={() => onDelete(item)}
                style={{
                  display: "inline-flex", alignItems: "center", gap: "6px",
                  backgroundColor: "#FEF2F2", color: "#DC2626", border: "1px solid #FECACA",
                  borderRadius: "8px", padding: "8px 14px", fontSize: "13px", fontWeight: "700",
                  cursor: "pointer", transition: "all 0.15s ease",
                }}
              >
                <Trash2 style={{ width: "15px", height: "15px" }} />
                {t("inventory.deleteItemBtn")}
              </button>
            ) : <div />}

            <button onClick={onClose} style={btnSecondary}>{t("inventory.close")}</button>
          </div>
        </div>
      </div>
    </ModalBackdrop>
  );
}

// ── Modal: Add Asset ──────────────────────────────────────────────────────────
function AddAssetModal({ usersList, onClose, onSuccess }) {
  const { t } = useLanguage();
  const [name, setName] = useState("");
  const [serialNumber, setSerialNumber] = useState("");
  const [category, setCategory] = useState("electronics");
  const [condition, setCondition] = useState("good");
  const [assignedToUserId, setAssignedToUserId] = useState("");
  const [purchaseDate, setPurchaseDate] = useState("");
  const [warrantyExpiry, setWarrantyExpiry] = useState("");
  const [notes, setNotes] = useState("");
  const [loading, setLoading] = useState(false);
  const [err, setErr] = useState("");

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!name.trim()) return setErr(t("inventory.errAssetNameRequired"));
    if (!serialNumber.trim()) return setErr(t("inventory.errSerialRequired"));

    setLoading(true);
    setErr("");
    try {
      const res = await assetsApi.create({
        name: name.trim(),
        serialNumber: serialNumber.trim(),
        category,
        condition,
        assignedToUserId: assignedToUserId || null,
        purchaseDate: purchaseDate || null,
        warrantyExpiry: warrantyExpiry || null,
        notes: notes.trim() || null,
      });
      if (res?.success) onSuccess();
      else setErr(res?.message || "Failed to create asset");
    } catch (e) {
      setErr(e.message || "Failed to create asset");
    } finally {
      setLoading(false);
    }
  };

  return (
    <ModalBackdrop onClose={onClose}>
      <div style={modalCard}>
        <ModalHeader title={t("inventory.registerAssetTitle")} onClose={onClose} />
        <form onSubmit={handleSubmit} style={{ padding: "20px" }}>
          {err && <div style={formError}>{err}</div>}
          <div style={formGroup}>
            <label style={labelStyle}>{t("inventory.assetName")}</label>
            <input
              type="text"
              required
              value={name}
              onChange={e => setName(e.target.value)}
              placeholder={t("inventory.assetNamePlaceholder")}
              style={inputBase}
            />
          </div>
          <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "12px" }}>
            <div style={formGroup}>
              <label style={labelStyle}>{t("inventory.serialNumber")}</label>
              <input
                type="text"
                required
                value={serialNumber}
                onChange={e => setSerialNumber(e.target.value)}
                placeholder={t("inventory.serialNumberPlaceholder")}
                style={inputBase}
              />
            </div>
            <div style={formGroup}>
              <label style={labelStyle}>{t("inventory.thCategory")}</label>
              <select value={category} onChange={e => setCategory(e.target.value)} style={inputBase}>
                {ASSET_CATEGORIES.filter(c => c.id !== "all").map(c => (
                  <option key={c.id} value={c.id}>{t(c.key)}</option>
                ))}
              </select>
            </div>
          </div>
          <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "12px" }}>
            <div style={formGroup}>
              <label style={labelStyle}>{t("inventory.thCondition")}</label>
              <select value={condition} onChange={e => setCondition(e.target.value)} style={inputBase}>
                {Object.keys(ASSET_CONDITIONS).map(k => (
                  <option key={k} value={k}>{t(ASSET_CONDITIONS[k].key)}</option>
                ))}
              </select>
            </div>
            <div style={formGroup}>
              <label style={labelStyle}>{t("inventory.assignCustodyOptional")}</label>
              <select value={assignedToUserId} onChange={e => setAssignedToUserId(e.target.value)} style={inputBase}>
                <option value="">{t("inventory.inCentralStorage")}</option>
                {usersList.map(u => (
                  <option key={u.id} value={u.id}>{u.firstName} {u.lastName} ({u.role})</option>
                ))}
              </select>
            </div>
          </div>
          <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "12px" }}>
            <div style={formGroup}>
              <label style={labelStyle}>{t("inventory.purchaseDate")}</label>
              <input
                type="date"
                value={purchaseDate}
                onChange={e => setPurchaseDate(e.target.value)}
                style={inputBase}
              />
            </div>
            <div style={formGroup}>
              <label style={labelStyle}>{t("inventory.warrantyExpiry")}</label>
              <input
                type="date"
                value={warrantyExpiry}
                onChange={e => setWarrantyExpiry(e.target.value)}
                style={inputBase}
              />
            </div>
          </div>
          <div style={formGroup}>
            <label style={labelStyle}>{t("inventory.notesAccessories")}</label>
            <textarea
              rows={2}
              value={notes}
              onChange={e => setNotes(e.target.value)}
              placeholder={t("inventory.notesAccessoriesPlaceholder")}
              style={{ ...inputBase, resize: "vertical" }}
            />
          </div>
          <div style={{ display: "flex", justifyContent: "flex-end", gap: "10px", marginTop: "20px" }}>
            <button type="button" onClick={onClose} style={btnSecondary}>{t("inventory.cancel")}</button>
            <button type="submit" disabled={loading} style={btnPrimary}>
              {loading ? t("inventory.registering") : t("inventory.saveAsset")}
            </button>
          </div>
        </form>
      </div>
    </ModalBackdrop>
  );
}

// ── Modal: Edit / Reassign Asset ──────────────────────────────────────────────
function EditAssetModal({ asset, usersList, onClose, onDelete, onSuccess }) {
  const { t } = useLanguage();
  const [assignedToUserId, setAssignedToUserId] = useState(asset.assignedToUserId || "");
  const [condition, setCondition] = useState(asset.condition || "good");
  const [notes, setNotes] = useState(asset.notes || "");
  const [loading, setLoading] = useState(false);
  const [err, setErr] = useState("");

  const getAssetCategoryLabel = (catId) => {
    const found = ASSET_CATEGORIES.find(c => c.id === catId);
    return found ? t(found.key) : catId;
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setLoading(true);
    setErr("");
    try {
      const res = await assetsApi.update(asset.id, {
        assignedToUserId: assignedToUserId || null,
        condition,
        notes: notes.trim() || null,
      });
      if (res?.success) onSuccess();
      else setErr(res?.message || "Failed to update asset");
    } catch (e) {
      setErr(e.message || "Failed to update asset");
    } finally {
      setLoading(false);
    }
  };

  return (
    <ModalBackdrop onClose={onClose}>
      <div style={modalCard}>
        <ModalHeader title={`${t("inventory.reassignAssetTitle")}: ${asset.name}`} onClose={onClose} />
        <form onSubmit={handleSubmit} style={{ padding: "20px" }}>
          {err && <div style={formError}>{err}</div>}
          <div style={{ marginBottom: "16px", padding: "12px", backgroundColor: "#F9FAFB", borderRadius: "8px", fontSize: "13px" }}>
            <div><strong>{t("inventory.serialPrefix")}</strong> {asset.serialNumber}</div>
            <div><strong>{t("inventory.categoryPrefix")}</strong> {getAssetCategoryLabel(asset.category)}</div>
          </div>

          <div style={formGroup}>
            <label style={labelStyle}>{t("inventory.assignedCustodyLabel")}</label>
            <select value={assignedToUserId} onChange={e => setAssignedToUserId(e.target.value)} style={inputBase}>
              <option value="">{t("inventory.noUserCentral")}</option>
              {usersList.map(u => (
                <option key={u.id} value={u.id}>{u.firstName} {u.lastName} ({u.role})</option>
              ))}
            </select>
          </div>

          <div style={formGroup}>
            <label style={labelStyle}>{t("inventory.thCondition")}</label>
            <select value={condition} onChange={e => setCondition(e.target.value)} style={inputBase}>
              {Object.keys(ASSET_CONDITIONS).map(k => (
                <option key={k} value={k}>{t(ASSET_CONDITIONS[k].key)}</option>
              ))}
            </select>
          </div>

          <div style={formGroup}>
            <label style={labelStyle}>{t("inventory.descriptionNotes")}</label>
            <textarea
              rows={2}
              value={notes}
              onChange={e => setNotes(e.target.value)}
              style={{ ...inputBase, resize: "vertical" }}
            />
          </div>

          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginTop: "20px", paddingTop: "14px", borderTop: "1px solid #EAECF0" }}>
            {onDelete ? (
              <button
                type="button"
                onClick={() => {
                  onClose();
                  onDelete(asset);
                }}
                style={{
                  display: "inline-flex", alignItems: "center", gap: "6px",
                  backgroundColor: "#FEF2F2", color: "#DC2626", border: "1px solid #FECACA",
                  borderRadius: "8px", padding: "8px 12px", fontSize: "12px", fontWeight: "700",
                  cursor: "pointer",
                }}
              >
                <Trash2 style={{ width: "14px", height: "14px" }} />
                {t("inventory.deleteAssetBtn")}
              </button>
            ) : <div />}

            <div style={{ display: "flex", gap: "10px" }}>
              <button type="button" onClick={onClose} style={btnSecondary}>{t("inventory.cancel")}</button>
              <button type="submit" disabled={loading} style={btnPrimary}>
                {loading ? t("inventory.updating") : t("inventory.saveChanges")}
              </button>
            </div>
          </div>
        </form>
      </div>
    </ModalBackdrop>
  );
}

// ── Modal: Report Damaged / Lost Asset ────────────────────────────────────────
function ReportDamageModal({ asset, onClose, onSuccess }) {
  const { t } = useLanguage();
  const [condition, setCondition] = useState("damaged");
  const [notes, setNotes] = useState("");
  const [file, setFile] = useState(null);
  const [loading, setLoading] = useState(false);
  const [err, setErr] = useState("");

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!notes.trim()) return setErr(t("inventory.errNotesRequired"));
    setLoading(true);
    setErr("");
    try {
      const formData = new FormData();
      formData.append("condition", condition);
      formData.append("notes", notes.trim());
      if (file) formData.append("photo", file);

      const res = await assetsApi.reportIssue(asset.id, formData);
      if (res?.success) onSuccess();
      else setErr(res?.message || "Failed to submit report");
    } catch (e) {
      setErr(e.message || "Failed to submit report");
    } finally {
      setLoading(false);
    }
  };

  return (
    <ModalBackdrop onClose={onClose}>
      <div style={modalCard}>
        <ModalHeader title={`${t("inventory.reportDamageTitle")}: ${asset.name}`} onClose={onClose} />
        <form onSubmit={handleSubmit} style={{ padding: "20px" }}>
          {err && <div style={formError}>{err}</div>}
          <div style={{ padding: "10px 12px", backgroundColor: "#FEF2F2", border: "1px solid #FECACA", borderRadius: "8px", marginBottom: "16px", fontSize: "13px", color: "#B91C1C" }}>
            {t("inventory.reportDamageAlert")}
          </div>

          <div style={formGroup}>
            <label style={labelStyle}>{t("inventory.reportAs")}</label>
            <select value={condition} onChange={e => setCondition(e.target.value)} style={inputBase}>
              <option value="damaged">{t("inventory.damagedBroken")}</option>
              <option value="lost">{t("inventory.lostMissing")}</option>
            </select>
          </div>

          <div style={formGroup}>
            <label style={labelStyle}>{t("inventory.attachDamagePhoto")}</label>
            <input
              type="file"
              accept="image/*"
              onChange={e => setFile(e.target.files[0] || null)}
              style={inputBase}
            />
          </div>

          <div style={formGroup}>
            <label style={labelStyle}>{t("inventory.incidentNotes")}</label>
            <textarea
              rows={3}
              required
              value={notes}
              onChange={e => setNotes(e.target.value)}
              placeholder={t("inventory.incidentNotesPlaceholder")}
              style={{ ...inputBase, resize: "vertical" }}
            />
          </div>

          <div style={{ display: "flex", justifyContent: "flex-end", gap: "10px", marginTop: "20px" }}>
            <button type="button" onClick={onClose} style={btnSecondary}>{t("inventory.cancel")}</button>
            <button type="submit" disabled={loading} style={{ ...btnPrimary, backgroundColor: "#DC2626" }}>
              {loading ? t("inventory.submitting") : t("inventory.submitDamageReport")}
            </button>
          </div>
        </form>
      </div>
    </ModalBackdrop>
  );
}

// ── Modal: Review Write-Off Decision ──────────────────────────────────────────
function ReviewWriteOffModal({ writeOff, onClose, onSuccess }) {
  const { t } = useLanguage();
  const [decision, setDecision] = useState("approve");
  const [notes, setNotes] = useState("");
  const [loading, setLoading] = useState(false);
  const [err, setErr] = useState("");

  const handleSubmit = async (e) => {
    e.preventDefault();
    setLoading(true);
    setErr("");
    try {
      const res = await inventoryApi.approveWriteOff(writeOff.id, {
        decision,
        notes: notes.trim() || undefined,
      });
      if (res?.success) onSuccess();
      else setErr(res?.message || "Failed to record decision");
    } catch (e) {
      setErr(e.message || "Failed to record decision");
    } finally {
      setLoading(false);
    }
  };

  return (
    <ModalBackdrop onClose={onClose}>
      <div style={modalCard}>
        <ModalHeader title={t("inventory.reviewWriteOffTitle")} onClose={onClose} />
        <form onSubmit={handleSubmit} style={{ padding: "20px" }}>
          {err && <div style={formError}>{err}</div>}

          <div style={{ padding: "14px", backgroundColor: "#F9FAFB", borderRadius: "8px", marginBottom: "16px", fontSize: "13px" }}>
            <div><strong>{t("inventory.thItem")}:</strong> {writeOff.item?.name}</div>
            <div><strong>{t("inventory.quantityRequested")}</strong> {writeOff.quantity} {writeOff.item?.unit}</div>
            <div><strong>{t("inventory.reasonLabel")}</strong> {writeOff.writeOffReason}</div>
            {writeOff.notes && <div><strong>{t("inventory.notesLabel")}</strong> {writeOff.notes}</div>}
            {writeOff.receiptUrl && (
              <div style={{ marginTop: "8px" }}>
                <a href={writeOff.receiptUrl} target="_blank" rel="noopener noreferrer" style={{ color: "#0957D0", fontWeight: "700" }}>
                  {t("inventory.viewReceiptPhoto")}
                </a>
              </div>
            )}
          </div>

          <div style={formGroup}>
            <label style={labelStyle}>{t("inventory.superAdminDecision")}</label>
            <div style={{ display: "flex", gap: "12px", marginTop: "6px" }}>
              <label style={{ display: "flex", alignItems: "center", gap: "6px", cursor: "pointer", fontSize: "14px", fontWeight: "600", color: "#059669" }}>
                <input
                  type="radio"
                  name="decision"
                  value="approve"
                  checked={decision === "approve"}
                  onChange={() => setDecision("approve")}
                />
                {t("inventory.approveDeduct").replace("{qty}", writeOff.quantity)}
              </label>
              <label style={{ display: "flex", alignItems: "center", gap: "6px", cursor: "pointer", fontSize: "14px", fontWeight: "600", color: "#DC2626" }}>
                <input
                  type="radio"
                  name="decision"
                  value="reject"
                  checked={decision === "reject"}
                  onChange={() => setDecision("reject")}
                />
                {t("inventory.rejectRequest")}
              </label>
            </div>
          </div>

          <div style={formGroup}>
            <label style={labelStyle}>{t("inventory.decisionNotes")}</label>
            <textarea
              rows={2}
              value={notes}
              onChange={e => setNotes(e.target.value)}
              placeholder={t("inventory.decisionNotesPlaceholder")}
              style={{ ...inputBase, resize: "vertical" }}
            />
          </div>

          <div style={{ display: "flex", justifyContent: "flex-end", gap: "10px", marginTop: "20px" }}>
            <button type="button" onClick={onClose} style={btnSecondary}>{t("inventory.cancel")}</button>
            <button
              type="submit"
              disabled={loading}
              style={{ ...btnPrimary, backgroundColor: decision === "approve" ? "#059669" : "#DC2626" }}
            >
              {loading ? t("inventory.processing") : (decision === "approve" ? t("inventory.confirmApproval") : t("inventory.confirmRejection"))}
            </button>
          </div>
        </form>
      </div>
    </ModalBackdrop>
  );
}

// ── Modal: Custom Confirmation Modal (No Web Alerts) ─────────────────────────
function ConfirmDeleteModal({ isOpen, title, message, itemName, loading, onConfirm, onClose }) {
  const { t } = useLanguage();
  if (!isOpen) return null;

  return (
    <ModalBackdrop onClose={onClose}>
      <div style={{ ...modalCard, maxWidth: "440px", padding: "26px", textAlign: "center" }}>
        {/* Warning Icon Badge */}
        <div style={{
          width: "56px", height: "56px", borderRadius: "50%",
          backgroundColor: "#FEE4E2", display: "flex", alignItems: "center",
          justifyContent: "center", margin: "0 auto 16px auto",
        }}>
          <AlertTriangle style={{ width: "28px", height: "28px", color: "#D92D20" }} />
        </div>

        <h3 style={{ fontSize: "18px", fontWeight: "800", color: "#101828", margin: "0 0 8px 0" }}>
          {title || t("inventory.confirmDeleteDefaultTitle")}
        </h3>

        <p style={{ fontSize: "14px", color: "#475467", lineHeight: 1.5, margin: "0 0 16px 0" }}>
          {message}
        </p>

        {itemName && (
          <div style={{
            backgroundColor: "#F9FAFB", border: "1px solid #EAECF0",
            borderRadius: "8px", padding: "10px 14px", marginBottom: "20px",
            fontSize: "14px", fontWeight: "700", color: "#1D2939",
          }}>
            {itemName}
          </div>
        )}

        <div style={{ display: "flex", gap: "12px", justifyContent: "center" }}>
          <button
            type="button"
            disabled={loading}
            onClick={onClose}
            style={{ ...btnSecondary, flex: 1, justifyContent: "center", padding: "10px 16px" }}
          >
            {t("inventory.cancel")}
          </button>
          <button
            type="button"
            disabled={loading}
            onClick={onConfirm}
            style={{
              display: "inline-flex", alignItems: "center", justifyContent: "center", gap: "6px",
              backgroundColor: "#D92D20", color: "#fff", border: "none",
              borderRadius: "8px", padding: "10px 16px", fontSize: "13px",
              fontWeight: "700", cursor: loading ? "not-allowed" : "pointer", flex: 1,
            }}
          >
            {loading ? (
              <RefreshCw style={{ width: "16px", height: "16px" }} />
            ) : (
              <Trash2 style={{ width: "16px", height: "16px" }} />
            )}
            {loading ? t("inventory.deleting") : t("inventory.yesDelete")}
          </button>
        </div>
      </div>
    </ModalBackdrop>
  );
}

// ── Generic Modal Backdrop & Header ───────────────────────────────────────────
function ModalBackdrop({ onClose, children }) {
  useEffect(() => {
    const onKey = e => { if (e.key === "Escape") onClose(); };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [onClose]);

  return (
    <div
      onClick={e => { if (e.target === e.currentTarget) onClose(); }}
      style={{
        position: "fixed", inset: 0, backgroundColor: "rgba(11, 19, 43, 0.65)",
        backdropFilter: "blur(2px)", zIndex: 1000, display: "flex",
        alignItems: "center", justifyContent: "center", padding: "16px"
      }}
    >
      {children}
    </div>
  );
}

function ModalHeader({ title, onClose }) {
  return (
    <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", padding: "16px 20px", borderBottom: "1px solid #EAECF0" }}>
      <h3 style={{ fontSize: "16px", fontWeight: "700", color: "#101828", margin: 0 }}>{title}</h3>
      <button onClick={onClose} style={{ background: "none", border: "none", cursor: "pointer", color: "#98A2B3", padding: "4px" }}>
        <X style={{ width: "18px", height: "18px" }} />
      </button>
    </div>
  );
}

// ──────────────────────────────────────────────────────────────────────────────
// STYLES
// ──────────────────────────────────────────────────────────────────────────────

const btnPrimary = {
  display: "inline-flex", alignItems: "center", gap: "6px",
  backgroundColor: "#0957D0", color: "#fff", border: "none",
  borderRadius: "8px", padding: "8px 16px", fontSize: "13px",
  fontWeight: "700", cursor: "pointer", transition: "all 0.15s ease",
};

const btnSecondary = {
  display: "inline-flex", alignItems: "center", gap: "6px",
  backgroundColor: "#fff", color: "#344054", border: "1px solid #D0D5DD",
  borderRadius: "8px", padding: "8px 16px", fontSize: "13px",
  fontWeight: "600", cursor: "pointer", transition: "all 0.15s ease",
};

const actionBtn = {
  display: "inline-flex", alignItems: "center", gap: "4px",
  backgroundColor: "#fff", border: "1px solid #EAECF0",
  borderRadius: "6px", padding: "5px 9px", fontSize: "12px",
  fontWeight: "600", color: "#344054", cursor: "pointer",
};

const filterBarContainer = {
  display: "flex", alignItems: "center", gap: "12px",
  backgroundColor: "#fff", padding: "12px 16px",
  borderRadius: "10px", border: "1px solid #E4E7EC",
  marginBottom: "16px", flexWrap: "wrap",
};

const inputBase = {
  width: "100%", padding: "8px 12px", borderRadius: "8px",
  border: "1px solid #D0D5DD", fontSize: "13px", color: "#101828",
  backgroundColor: "#fff", outline: "none", boxSizing: "border-box",
};

const tableCard = {
  backgroundColor: "#fff", borderRadius: "12px",
  border: "1px solid #E4E7EC", overflow: "hidden",
  boxShadow: "0 1px 3px rgba(16, 24, 40, 0.05)",
};

const thStyle = {
  padding: "12px 16px", fontSize: "12px", fontWeight: "700",
  color: "#475467", textTransform: "uppercase", letterSpacing: "0.03em",
};

const tdStyle = {
  padding: "14px 16px", verticalAlign: "middle",
};

const categoryPill = {
  display: "inline-block", fontSize: "11px", fontWeight: "700",
  color: "#344054", backgroundColor: "#F2F4F7",
  padding: "2px 8px", borderRadius: "6px", textTransform: "capitalize",
};

const paginationFooter = {
  display: "flex", alignItems: "center", justifyContent: "space-between",
  padding: "14px 20px", borderTop: "1px solid #EAECF0",
  backgroundColor: "#F9FAFB",
};

const pageBtn = {
  padding: "6px 14px", backgroundColor: "#fff", border: "1px solid #D0D5DD",
  borderRadius: "6px", fontSize: "12px", fontWeight: "600", color: "#344054",
  cursor: "pointer",
};

const pageBtnDisabled = {
  ...pageBtn, opacity: 0.5, cursor: "not-allowed",
};

const modalCard = {
  backgroundColor: "#fff", borderRadius: "14px",
  width: "100%", maxWidth: "560px", maxHeight: "90vh",
  overflowY: "auto", boxShadow: "0 20px 40px rgba(0,0,0,0.25)",
};

const formGroup = {
  marginBottom: "14px",
};

const labelStyle = {
  display: "block", fontSize: "12px", fontWeight: "700",
  color: "#344054", marginBottom: "5px",
};

const formError = {
  padding: "8px 12px", backgroundColor: "#FEF2F2",
  border: "1px solid #FECACA", borderRadius: "6px",
  color: "#B91C1C", fontSize: "13px", fontWeight: "600",
  marginBottom: "14px",
};
