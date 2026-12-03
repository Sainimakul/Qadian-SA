'use client';

import React, { useState } from 'react';
import { Users, Upload } from 'lucide-react';
import BoothCommitteeList from './BoothCommitteeList';
import BoothCommitteeBulkUpload from './BoothCommitteeBulkUpload';
import { useLanguage } from '@/context/LanguageContext';

export default function BoothCommitteePage() {
  const { t } = useLanguage();
  const [activeTab, setActiveTab] = useState('list');
  const [triggerAdd, setTriggerAdd] = useState(0);

  return (
    <div style={{ padding: "24px 32px", maxWidth: "1600px", margin: "0 auto" }}>
      {/* ── Page Header ── */}
      <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", marginBottom: "22px", flexWrap: "wrap", gap: "16px" }}>
        <div>
          <div style={{ display: "flex", alignItems: "center", gap: "10px" }}>
            <div style={{ width: "38px", height: "38px", borderRadius: "10px", backgroundColor: "#2563EB", display: "flex", alignItems: "center", justifyContent: "center", color: "#FFFFFF" }}>
              <Users style={{ width: "22px", height: "22px" }} />
            </div>
            <h1 style={{ fontSize: "22px", fontWeight: "800", color: "#021A32", margin: 0 }}>
              {t("boothCommittee.title")}
            </h1>
          </div>
          <p style={{ fontSize: "13px", color: "#667085", margin: "4px 0 0" }}>
            {t("boothCommittee.subtitle")}
          </p>
        </div>

        <div style={{ display: "flex", gap: "10px" }}>
          <button
            onClick={() => { setActiveTab('list'); setTriggerAdd(n => n + 1); }}
            style={{
              backgroundColor: "#2563EB",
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
              boxShadow: "0 2px 6px rgba(37, 99, 235, 0.25)",
            }}
          >
            <span>{t("boothCommittee.addMember")}</span>
          </button>

          <button
            onClick={() => setActiveTab('bulk')}
            style={{
              backgroundColor: "#059669",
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
              boxShadow: "0 2px 6px rgba(5, 150, 105, 0.25)",
            }}
          >
            <Upload style={{ width: "16px", height: "16px" }} />
            <span>{t("boothCommittee.import")}</span>
          </button>
        </div>
      </div>

      {/* ── Tab Switcher ── */}
      <div style={{ display: "flex", gap: "0", borderBottom: "2px solid #E4E7EC", marginBottom: "24px" }}>
        <button
          onClick={() => setActiveTab('list')}
          style={{
            padding: "12px 20px",
            backgroundColor: "transparent",
            border: "none",
            borderBottom: activeTab === 'list' ? "2px solid #2563EB" : "2px solid transparent",
            color: activeTab === 'list' ? "#2563EB" : "#667085",
            fontSize: "14px",
            fontWeight: activeTab === 'list' ? "700" : "500",
            cursor: "pointer",
            transition: "all 0.2s",
            display: "flex",
            alignItems: "center",
            gap: "8px",
          }}
        >
          <Users style={{ width: "16px", height: "16px" }} />
          {t("boothCommittee.tabMembersList")}
        </button>
        <button
          onClick={() => setActiveTab('bulk')}
          style={{
            padding: "12px 20px",
            backgroundColor: "transparent",
            border: "none",
            borderBottom: activeTab === 'bulk' ? "2px solid #2563EB" : "2px solid transparent",
            color: activeTab === 'bulk' ? "#2563EB" : "#667085",
            fontSize: "14px",
            fontWeight: activeTab === 'bulk' ? "700" : "500",
            cursor: "pointer",
            transition: "all 0.2s",
            display: "flex",
            alignItems: "center",
            gap: "8px",
          }}
        >
          <Upload style={{ width: "16px", height: "16px" }} />
          {t("boothCommittee.tabBulkUpload")}
        </button>
      </div>

      {/* Tab Content */}
      <div>
        {activeTab === 'list' && (
          <BoothCommitteeList
            hideHeader={true}
            onBulkUploadClick={() => setActiveTab('bulk')}
            triggerAdd={triggerAdd}
          />
        )}
        {activeTab === 'bulk' && <BoothCommitteeBulkUpload hideHeader={true} />}
      </div>
    </div>
  );
}
