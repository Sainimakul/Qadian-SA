"use client";

import React, { useState, useMemo, useEffect } from "react";
import Link from "next/link";
import {
  ChevronLeft,
  ChevronRight,
  ChevronDown,
  Edit,
  MapPin,
  Building2,
  Users,
  User,
  Vote,
  Phone,
  Plus,
  Search,
  Upload,
  Download,
  X,
  Check,
  AlertCircle,
  AlertTriangle,
  Clock,
  Eye,
  FileText,
  Calendar,
  Share2,
  MoreVertical,
  CheckCircle2,
  TrendingUp,
  RefreshCw,
  Radio,
  ShieldCheck,
  Activity,
  Layers,
  ArrowRight
} from "lucide-react";

// ── Realistic Avatar Generator ───────────────────────────────────────────────
function Avatar({ name, size = 32 }) {
  const initials = name
    ? name
        .split(" ")
        .map((n) => n[0])
        .slice(0, 2)
        .join("")
        .toUpperCase()
    : "U";

  const colors = [
    { bg: "#DBEAFE", text: "#1D4ED8" },
    { bg: "#FEF3C7", text: "#B45309" },
    { bg: "#DCFCE7", text: "#15803D" },
    { bg: "#F3E8FF", text: "#7E22CE" },
    { bg: "#FFE4E6", text: "#BE123C" },
    { bg: "#E0F2FE", text: "#0369A1" },
    { bg: "#FFEDD5", text: "#C2410C" },
  ];
  const charCodeSum = (name || "").split("").reduce((acc, c) => acc + c.charCodeAt(0), 0);
  const colorScheme = colors[charCodeSum % colors.length];

  return (
    <div
      style={{
        width: `${size}px`,
        height: `${size}px`,
        borderRadius: "50%",
        backgroundColor: colorScheme.bg,
        color: colorScheme.text,
        display: "flex",
        alignItems: "center",
        justifyContent: "center",
        fontWeight: "700",
        fontSize: `${Math.max(10, Math.floor(size * 0.38))}px`,
        border: "1.5px solid #FFFFFF",
        boxShadow: "0 1px 3px rgba(0,0,0,0.1)",
        flexShrink: 0,
        textTransform: "uppercase",
      }}
      title={name}
    >
      {initials}
    </div>
  );
}

// ── Donut Chart for Reporting Status & Survey ────────────────────────────────
function SvgDonut({
  size = 140,
  strokeWidth = 20,
  data,
  centerTitle,
  centerSub,
  centerRate,
  centerRateLabel,
}) {
  const total = data.reduce((acc, cur) => acc + cur.value, 0) || 1;
  const radius = (size - strokeWidth) / 2;
  const circumference = 2 * Math.PI * radius;

  let accumulated = 0;
  const segments = data.map((d) => {
    const strokeDasharray = `${(d.value / total) * circumference} ${circumference}`;
    const strokeDashoffset = -accumulated * circumference;
    accumulated += d.value / total;
    return {
      ...d,
      strokeDasharray,
      strokeDashoffset,
    };
  });

  return (
    <div
      style={{
        position: "relative",
        width: `${size}px`,
        height: `${size}px`,
        display: "flex",
        alignItems: "center",
        justifyContent: "center",
        flexShrink: 0,
      }}
    >
      <svg width={size} height={size} viewBox={`0 0 ${size} ${size}`}>
        <g transform={`rotate(-90 ${size / 2} ${size / 2})`}>
          {segments.map((seg, i) => (
            <circle
              key={i}
              cx={size / 2}
              cy={size / 2}
              r={radius}
              fill="transparent"
              stroke={seg.color}
              strokeWidth={strokeWidth}
              strokeDasharray={seg.strokeDasharray}
              strokeDashoffset={seg.strokeDashoffset}
              style={{ transition: "stroke-width 0.2s ease" }}
            />
          ))}
        </g>
      </svg>
      <div
        style={{
          position: "absolute",
          inset: 0,
          display: "flex",
          flexDirection: "column",
          alignItems: "center",
          justifyContent: "center",
          pointerEvents: "none",
          textAlign: "center",
        }}
      >
        <span
          style={{
            fontSize: centerRate ? "16px" : "18px",
            fontWeight: "800",
            color: "#0F172A",
            lineHeight: "1.1",
          }}
        >
          {centerTitle}
        </span>
        <span style={{ fontSize: "10px", color: "#64748B", fontWeight: "500", marginTop: "1px" }}>
          {centerSub}
        </span>
        {centerRate && (
          <span style={{ fontSize: "11px", fontWeight: "700", color: "#0F172A", marginTop: "2px" }}>
            {centerRate}
          </span>
        )}
        {centerRateLabel && (
          <span style={{ fontSize: "9px", color: "#64748B" }}>{centerRateLabel}</span>
        )}
      </div>
    </div>
  );
}

// ── Turnout Progress Line Chart (Right Pane) ────────────────────────────────
function TurnoutLineChart() {
  return (
    <div style={{ width: "100%", height: "135px", position: "relative" }}>
      <svg width="100%" height="100%" viewBox="0 0 320 135" preserveAspectRatio="none">
        {/* Y Axis Grid */}
        {[0, 20, 40, 60, 80, 100].map((val) => {
          const y = 110 - (val / 100) * 95;
          return (
            <g key={val}>
              <text x="20" y={y + 3} fill="#94A3B8" fontSize="8" textAnchor="end">
                {val}
              </text>
              <line x1="26" y1={y} x2="315" y2={y} stroke="#F1F5F9" strokeWidth="1" />
            </g>
          );
        })}

        {/* Target Dashed Line (from 20% at 7 AM to 85% at 5 PM) */}
        <line
          x1="35"
          y1="90"
          x2="305"
          y2="28"
          stroke="#94A3B8"
          strokeWidth="1.2"
          strokeDasharray="4 3"
        />

        {/* Turnout Actual Curve */}
        {/* 7 AM (20%) -> 9 AM (38%) -> 11 AM (56.8%) */}
        <path
          d="M 35 91 L 100 74 L 170 56"
          fill="none"
          stroke="#0284C7"
          strokeWidth="2.5"
          strokeLinecap="round"
        />

        {/* Data points */}
        <circle cx="35" cy="91" r="3.5" fill="#0284C7" />
        <circle cx="100" cy="74" r="3.5" fill="#0284C7" />
        <circle cx="170" cy="56" r="4.5" fill="#0284C7" stroke="#FFFFFF" strokeWidth="1.5" />

        {/* 56.8% Callout Box at 11 AM */}
        <g transform="translate(148, 28)">
          <rect width="44" height="18" rx="4" fill="#0F172A" />
          <text x="22" y="12" fill="#FFFFFF" fontSize="8.5" fontWeight="700" textAnchor="middle">
            56.8%
          </text>
          {/* pointer */}
          <polygon points="19,18 22,22 25,18" fill="#0F172A" />
        </g>

        {/* X Axis Time labels */}
        {[
          { label: "7 AM", x: 35 },
          { label: "9 AM", x: 100 },
          { label: "11 AM", x: 170 },
          { label: "1 PM", x: 220 },
          { label: "3 PM", x: 265 },
          { label: "5 PM", x: 305 },
        ].map((t) => (
          <text key={t.label} x={t.x} y="126" fill="#64748B" fontSize="8" textAnchor="middle">
            {t.label}
          </text>
        ))}
      </svg>
    </div>
  );
}

// ── Turnout Bar Chart for Booth Detail View ──────────────────────────────────
function DetailTurnoutBarChart() {
  const bars = [
    { time: "8 AM", pct: 12 },
    { time: "10 AM", pct: 28 },
    { time: "12 PM", pct: 45 },
    { time: "2 PM", pct: 63 },
    { time: "4 PM", pct: 71 },
    { time: "6 PM", pct: 0 },
  ];

  return (
    <div style={{ width: "100%", height: "135px", position: "relative" }}>
      <svg width="100%" height="100%" viewBox="0 0 340 135" preserveAspectRatio="none">
        {[0, 20, 40, 60, 80, 100].map((val) => {
          const y = 108 - (val / 100) * 90;
          return (
            <g key={val}>
              <text x="24" y={y + 3} fill="#94A3B8" fontSize="8.5" textAnchor="end">
                {val}%
              </text>
              <line x1="28" y1={y} x2="335" y2={y} stroke="#F1F5F9" strokeWidth="1" />
            </g>
          );
        })}

        {/* Target 75% dashed line */}
        {(() => {
          const y75 = 108 - (75 / 100) * 90;
          return (
            <g>
              <line x1="28" y1={y75} x2="335" y2={y75} stroke="#94A3B8" strokeWidth="1.2" strokeDasharray="4 3" />
              <text x="332" y={y75 - 4} fill="#64748B" fontSize="8" fontWeight="500" textAnchor="end">
                Target 75%
              </text>
            </g>
          );
        })()}

        {bars.map((b, i) => {
          const x = 45 + i * 48;
          const barHeight = (b.pct / 100) * 90;
          const y = 108 - barHeight;

          return (
            <g key={b.time}>
              {b.pct > 0 && (
                <>
                  <text x={x + 10} y={y - 3} fill="#0F172A" fontSize="8.5" fontWeight="700" textAnchor="middle">
                    {b.pct}%
                  </text>
                  <rect x={x} y={y} width="20" height={barHeight} rx="2" fill="#0284C7" />
                </>
              )}
              <text x={x + 10} y="123" fill="#64748B" fontSize="9" fontWeight="500" textAnchor="middle">
                {b.time}
              </text>
            </g>
          );
        })}
      </svg>
    </div>
  );
}

// ── Map Thumbnail ────────────────────────────────────────────────────────────
function MapThumbnail({ onOpenMap }) {
  return (
    <div
      onClick={onOpenMap}
      style={{
        width: "128px",
        height: "72px",
        borderRadius: "10px",
        overflow: "hidden",
        backgroundColor: "#E0F2FE",
        position: "relative",
        boxShadow: "0 1px 3px rgba(0,0,0,0.08)",
        flexShrink: 0,
        border: "1px solid #BAE6FD",
        cursor: "pointer",
      }}
      title="Click to view full map"
    >
      <svg width="128" height="72" viewBox="0 0 128 72" fill="none">
        <rect width="128" height="72" fill="#E2E8F0" />
        <path d="M0 45 Q 30 40, 60 55 T 128 50 L 128 72 L 0 72 Z" fill="#DCFCE7" />
        <path d="M-10 25 L 140 28" stroke="#FFFFFF" strokeWidth="6" />
        <path d="M48 -5 L 56 75" stroke="#FFFFFF" strokeWidth="7" />
        <path d="M15 50 Q 55 42, 105 52" stroke="#FFFFFF" strokeWidth="5" />
        <g transform="translate(56, 20)">
          <ellipse cx="6" cy="16" rx="5" ry="2" fill="#000000" opacity="0.25" />
          <path d="M6 0 C2.68 0 0 2.68 0 6 C0 10.5 6 16 6 16 C6 16 12 10.5 12 6 C12 2.68 9.32 0 6 0 Z" fill="#0284C7" />
          <circle cx="6" cy="6" r="2.5" fill="#FFFFFF" />
        </g>
      </svg>
      <div
        style={{
          position: "absolute",
          bottom: 0,
          left: 0,
          right: 0,
          backgroundColor: "rgba(255, 255, 255, 0.92)",
          padding: "2px 0",
          textAlign: "center",
          fontSize: "10px",
          fontWeight: "600",
          color: "#0284C7",
          borderTop: "1px solid #E2E8F0",
        }}
      >
        View on Map
      </div>
    </div>
  );
}

// ── School Building Thumbnail ────────────────────────────────────────────────
function SchoolThumbnail() {
  return (
    <div
      style={{
        width: "90px",
        height: "72px",
        borderRadius: "10px",
        overflow: "hidden",
        backgroundColor: "#E2E8F0",
        position: "relative",
        boxShadow: "0 1px 3px rgba(0,0,0,0.08)",
        flexShrink: 0,
        border: "1px solid #CBD5E1",
      }}
    >
      <svg width="90" height="72" viewBox="0 0 90 72" fill="none">
        <rect width="90" height="72" fill="#BAE6FD" />
        <circle cx="75" cy="16" r="8" fill="#FDE047" opacity="0.9" />
        <rect y="50" width="90" height="22" fill="#86EFAC" />
        <rect x="14" y="24" width="62" height="30" rx="1" fill="#DC2626" />
        <polygon points="10,24 45,10 80,24" fill="#991B1B" />
        <rect x="40" y="7" width="10" height="12" fill="#B91C1C" />
        <rect x="20" y="28" width="8" height="9" rx="1" fill="#FEF08A" />
        <rect x="33" y="28" width="8" height="9" rx="1" fill="#FEF08A" />
        <rect x="49" y="28" width="8" height="9" rx="1" fill="#FEF08A" />
        <rect x="62" y="28" width="8" height="9" rx="1" fill="#FEF08A" />
        <rect x="39" y="41" width="12" height="13" rx="1" fill="#78350F" />
      </svg>
    </div>
  );
}

// ── DATASETS FOR ELECTION DAY COMMAND CENTRE ─────────────────────────────────
const BOOTHS_LIST_DATA = [
  {
    id: 1,
    boothNo: 101,
    station: "Govt. Primary School Qadian",
    electors: "1,120",
    electorsSub: "(582/536/2)",
    votesCast: "792",
    votesCastSub: "(410/380/2)",
    turnoutPct: "70.7%",
    turnoutVal: 70.7,
    turnoutColor: "#10B981",
    remaining: "328",
    statusText: "Our Lead (+120)",
    statusType: "lead",
    lastUpdate: "11:20 AM",
    incidents: "-",
    ward: "Ward 3",
    zone: "Zone 1",
  },
  {
    id: 2,
    boothNo: 102,
    station: "Govt. Senior Secondary School",
    electors: "980",
    electorsSub: "(512/466/2)",
    votesCast: "441",
    votesCastSub: "(242/198/1)",
    turnoutPct: "45.0%",
    turnoutVal: 45.0,
    turnoutColor: "#0284C7",
    remaining: "539",
    statusText: "Close Fight (+12)",
    statusType: "close",
    lastUpdate: "11:25 AM",
    incidents: "-",
    ward: "Ward 3",
    zone: "Zone 1",
  },
  {
    id: 3,
    boothNo: 103,
    station: "Community Centre Ward 3",
    electors: "1,250",
    electorsSub: "(650/598/2)",
    votesCast: "612",
    votesCastSub: "(328/282/2)",
    turnoutPct: "49.0%",
    turnoutVal: 49.0,
    turnoutColor: "#0284C7",
    remaining: "638",
    statusText: "Trailing (-86)",
    statusType: "trailing",
    lastUpdate: "11:15 AM",
    incidents: "1",
    ward: "Ward 3",
    zone: "Zone 1",
  },
  {
    id: 4,
    boothNo: 104,
    station: "Panchayat Ghar Ward 4",
    electors: "1,080",
    electorsSub: "(560/518/2)",
    votesCast: "486",
    votesCastSub: "(260/224/2)",
    turnoutPct: "45.0%",
    turnoutVal: 45.0,
    turnoutColor: "#0284C7",
    remaining: "594",
    statusText: "Our Lead (+45)",
    statusType: "lead",
    lastUpdate: "11:30 AM",
    incidents: "-",
    ward: "Ward 4",
    zone: "Zone 1",
  },
  {
    id: 5,
    boothNo: 105,
    station: "Govt. Middle School Ward 5",
    electors: "1,160",
    electorsSub: "(602/556/2)",
    votesCast: "371",
    votesCastSub: "(196/174/1)",
    turnoutPct: "32.0%",
    turnoutVal: 32.0,
    turnoutColor: "#F97316",
    remaining: "789",
    statusText: "Trailing (-132)",
    statusType: "trailing",
    lastUpdate: "11:10 AM",
    incidents: "-",
    ward: "Ward 5",
    zone: "Zone 2",
  },
  {
    id: 6,
    boothNo: 106,
    station: "Anganwadi Centre Ward 6",
    electors: "940",
    electorsSub: "(488/450/2)",
    votesCast: "612",
    votesCastSub: "(318/292/2)",
    turnoutPct: "65.1%",
    turnoutVal: 65.1,
    turnoutColor: "#10B981",
    remaining: "328",
    statusText: "Our Lead (+210)",
    statusType: "lead",
    lastUpdate: "11:28 AM",
    incidents: "-",
    ward: "Ward 6",
    zone: "Zone 2",
  },
  {
    id: 7,
    boothNo: 107,
    station: "Govt. Primary School Ward 7",
    electors: "1,020",
    electorsSub: "(534/484/2)",
    votesCast: "-",
    votesCastSub: "",
    turnoutPct: "0%",
    turnoutVal: 0,
    turnoutColor: "#94A3B8",
    remaining: "1,020",
    statusText: "Not Reported",
    statusType: "not_reported",
    lastUpdate: "-",
    incidents: "-",
    ward: "Ward 7",
    zone: "Zone 2",
  },
  {
    id: 8,
    boothNo: 108,
    station: "Dispensary Building Ward 8",
    electors: "1,080",
    electorsSub: "(556/522/2)",
    votesCast: "684",
    votesCastSub: "(342/340/2)",
    turnoutPct: "63.3%",
    turnoutVal: 63.3,
    turnoutColor: "#10B981",
    remaining: "396",
    statusText: "Our Lead (+98)",
    statusType: "lead",
    lastUpdate: "11:22 AM",
    incidents: "-",
    ward: "Ward 8",
    zone: "Zone 3",
  },
  {
    id: 9,
    boothNo: 109,
    station: "Govt. College Ward 9",
    electors: "1,240",
    electorsSub: "(638/600/2)",
    votesCast: "881",
    votesCastSub: "(456/423/2)",
    turnoutPct: "71.0%",
    turnoutVal: 71.0,
    turnoutColor: "#10B981",
    remaining: "359",
    statusText: "Our Lead (+156)",
    statusType: "lead",
    lastUpdate: "11:32 AM",
    incidents: "-",
    ward: "Ward 9",
    zone: "Zone 3",
  },
  {
    id: 10,
    boothNo: 110,
    station: "Primary School Ward 10",
    electors: "960",
    electorsSub: "(500/458/2)",
    votesCast: "408",
    votesCastSub: "(212/194/2)",
    turnoutPct: "42.5%",
    turnoutVal: 42.5,
    turnoutColor: "#0284C7",
    remaining: "552",
    statusText: "Close Fight (+8)",
    statusType: "close",
    lastUpdate: "11:18 AM",
    incidents: "1",
    ward: "Ward 10",
    zone: "Zone 4",
  },
  {
    id: 11,
    boothNo: 111,
    station: "Panchayat Bhawan Ward 11",
    electors: "1,100",
    electorsSub: "(572/526/2)",
    votesCast: "724",
    votesCastSub: "(376/346/2)",
    turnoutPct: "65.8%",
    turnoutVal: 65.8,
    turnoutColor: "#10B981",
    remaining: "376",
    statusText: "Our Lead (+210)",
    statusType: "lead",
    lastUpdate: "11:31 AM",
    incidents: "-",
    ward: "Ward 11",
    zone: "Zone 4",
  },
  {
    id: 12,
    boothNo: 112,
    station: "Community Hall Ward 12",
    electors: "1,010",
    electorsSub: "(530/478/2)",
    votesCast: "398",
    votesCastSub: "(208/188/2)",
    turnoutPct: "39.4%",
    turnoutVal: 39.4,
    turnoutColor: "#F97316",
    remaining: "612",
    statusText: "Trailing (-95)",
    statusType: "trailing",
    lastUpdate: "11:19 AM",
    incidents: "-",
    ward: "Ward 12",
    zone: "Zone 5",
  },
];

const RECENT_UPDATES = [
  { time: "11:33 AM", booth: "204", turnout: "58.2%", status: "Reported", reportedBy: "Harpreet (BLM)" },
  { time: "11:32 AM", booth: "109", turnout: "71.0%", status: "Reported", reportedBy: "Sandeep (Volunteer)" },
  { time: "11:31 AM", booth: "111", turnout: "65.8%", status: "Reported", reportedBy: "Maninder (Team Lead)" },
  { time: "11:28 AM", booth: "106", turnout: "65.1%", status: "Reported", reportedBy: "Jagdeep (Volunteer)" },
  { time: "11:25 AM", booth: "102", turnout: "45.0%", status: "Reported", reportedBy: "Rohan (BLM)" },
];

const BOOTHS_NEEDING_ATTENTION = [
  { booth: "107", issue: "No report received", time: "-" },
  { booth: "205", issue: "Low turnout (22%)", time: "10:45 AM" },
  { booth: "312", issue: "Incident reported", time: "10:30 AM" },
  { booth: "418", issue: "Data mismatch", time: "10:19 AM" },
  { booth: "433", issue: "No booth manager", time: "09:50 AM" },
];

const LATEST_INCIDENTS = [
  { time: "11:10 AM", booth: "103", type: "EVM issue", status: "Open" },
  { time: "10:55 AM", booth: "210", type: "Voter intimidation", status: "Resolved" },
  { time: "10:40 AM", booth: "315", type: "Long queue", status: "Open" },
  { time: "10:20 AM", booth: "402", type: "Power outage", status: "Resolved" },
  { time: "09:50 AM", booth: "450", type: "Name missing", status: "Open" },
];

const ZONE_WISE_TURNOUT = [
  { zone: "Zone 1", turnout: "62.4%", pct: 62.4, color: "#10B981" },
  { zone: "Zone 2", turnout: "54.1%", pct: 54.1, color: "#0284C7" },
  { zone: "Zone 3", turnout: "48.7%", pct: 48.7, color: "#0284C7" },
  { zone: "Zone 4", turnout: "61.2%", pct: 61.2, color: "#10B981" },
  { zone: "Zone 5", turnout: "52.8%", pct: 52.8, color: "#0284C7" },
];

// Detail View mock data
const VOTER_CATEGORY_DATA = [
  { label: "AAP (Our Supporters)", count: 412, pct: "36.8%", color: "#0284C7", value: 412 },
  { label: "Akali Dal", count: 238, pct: "21.3%", color: "#F59E0B", value: 238 },
  { label: "Congress", count: 196, pct: "17.5%", color: "#EF4444", value: 196 },
  { label: "BJP", count: 102, pct: "9.1%", color: "#F97316", value: 102 },
  { label: "Neutral", count: 128, pct: "11.4%", color: "#64748B", value: 128 },
  { label: "Others/Undecided", count: 44, pct: "3.9%", color: "#8B5CF6", value: 44 },
];

const SURVEY_SUMMARY_DATA = [
  { label: "Very Likely (Our Supporter)", count: 128, pct: "44.8%", color: "#10B981", value: 128 },
  { label: "Likely", count: 54, pct: "18.9%", color: "#84CC16", value: 54 },
  { label: "Undecided", count: 46, pct: "16.1%", color: "#06B6D4", value: 46 },
  { label: "Against", count: 40, pct: "14.0%", color: "#F97316", value: 40 },
  { label: "No Response", count: 18, pct: "6.3%", color: "#EF4444", value: 18 },
];

const INFLUENTIAL_PERSONS = [
  { id: 1, name: "Ramesh Gupta", influence: "High", category: "Business", status: "Neutral" },
  { id: 2, name: "Adv. Kuldeep Singh", influence: "High", category: "Legal", status: "Under Approach" },
  { id: 3, name: "Principal Verma", influence: "Medium", category: "Education", status: "Positive" },
  { id: 4, name: "Imam Saheb", influence: "Medium", category: "Religious", status: "Neutral" },
  { id: 5, name: "S. Jagjit Singh", influence: "High", category: "Ex-Serviceman", status: "Positive" },
];

const TEAM_MEMBERS = [
  { id: 1, name: "Harpreet Singh", role: "Booth Manager", phone: "98765 43210", status: "Active" },
  { id: 2, name: "Sandeep Kumar", role: "Team Member", phone: "98765 43211", status: "Active" },
  { id: 3, name: "Maninder Kaur", role: "Volunteer", phone: "98765 43212", status: "Active" },
  { id: 4, name: "Rohan Sharma", role: "Volunteer", phone: "98765 43213", status: "On Duty" },
  { id: 5, name: "Gurpreet Singh", role: "Data Entry", phone: "98765 43214", status: "Inactive" },
];

const RECENT_ISSUES = [
  { id: "#324", issue: "Street light not working", status: "Open", reportedOn: "24 Apr" },
  { id: "#318", issue: "Water supply issue", status: "In Progress", reportedOn: "22 Apr" },
  { id: "#301", issue: "Garbage collection", status: "Resolved", reportedOn: "20 Apr" },
  { id: "#298", issue: "Drainage blockage", status: "Open", reportedOn: "19 Apr" },
  { id: "#275", issue: "Pension related issue", status: "Resolved", reportedOn: "15 Apr" },
];

const KEY_PERSONS = [
  { id: 1, name: "S. Baldev Singh", influence: "High", contact: "98765 41001", notes: "Ex-Sarpanch" },
  { id: 2, name: "Master Gurmeet", influence: "Medium", contact: "98765 41002", notes: "School committee" },
  { id: 3, name: "Dr. Rajinder Kaur", influence: "High", contact: "98765 41003", notes: "Local influence" },
  { id: 4, name: "Lakhbir Singh", influence: "Medium", contact: "98765 41004", notes: "Youth leader" },
  { id: 5, name: "Harjit Kaur", influence: "Medium", contact: "98765 41005", notes: "Women group" },
];

const IMPORTANT_NOTES = [
  { id: 1, date: "24 Apr", text: "Meet with school principal for polling arrangements.", author: "Super Admin", category: "Booth", color: "#10B981" },
  { id: 2, date: "20 Apr", text: "Focus on Sikh population in street 4 and 5.", author: "Harpreet (BLM)", category: "Strategy", color: "#10B981" },
  { id: 3, date: "18 Apr", text: "Women self-help group is supportive.", author: "Maninder (Volunteer)", category: "Team", color: "#F59E0B" },
  { id: 4, date: "15 Apr", text: "Need to arrange vehicle for elderly voters.", author: "Sandeep (Team Member)", category: "Strategy", color: "#F59E0B" },
];

const VOTER_LIST = [
  { id: 1, name: "Amarjeet Singh", epicNo: "PQD1234567", gender: "M", age: 45, mobile: "98765 40001", category: "AAP", status: "Confirmed" },
  { id: 2, name: "Paramjit Kaur", epicNo: "PQD1234568", gender: "F", age: 38, mobile: "98765 40002", category: "Congress", status: "Lean" },
  { id: 3, name: "Rakesh Kumar", epicNo: "PQD1234569", gender: "M", age: 52, mobile: "98765 40003", category: "Akali Dal", status: "Not Supportive" },
  { id: 4, name: "Gurpreet Kaur", epicNo: "PQD1234570", gender: "F", age: 41, mobile: "98765 40004", category: "AAP", status: "Confirmed" },
  { id: 5, name: "Sunil Sharma", epicNo: "PQD1234571", gender: "M", age: 29, mobile: "98765 40005", category: "BJP", status: "Neutral" },
];

// ══════════════════════════════════════════════════════════════════════════════
//  MAIN COMPONENT (Controls list vs specific booth detail)
// ══════════════════════════════════════════════════════════════════════════════
export default function NewBoothsPage() {
  // Selected booth: null means we are on the Live Command Centre list page
  // When a booth object is selected, the detailed booth page is rendered!
  const [selectedBooth, setSelectedBooth] = useState(null);

  // List filters
  const [searchTerm, setSearchTerm] = useState("");
  const [selectedZone, setSelectedZone] = useState("All Zones");
  const [selectedStatus, setSelectedStatus] = useState("All Status");
  const [sortOption, setSortOption] = useState("Turnout %");
  const [pollingDay, setPollingDay] = useState("26 Apr 2024 (Polling Day)");

  // Detail view state
  const [activeTab, setActiveTab] = useState("Overview");
  const [showUpdateModal, setShowUpdateModal] = useState(false);
  const [showAddMemberModal, setShowAddMemberModal] = useState(false);
  const [showAddIssueModal, setShowAddIssueModal] = useState(false);
  const [showAddPersonModal, setShowAddPersonModal] = useState(false);
  const [showAddNoteModal, setShowAddNoteModal] = useState(false);
  const [showMapModal, setShowMapModal] = useState(false);
  const [selectedVoter, setSelectedVoter] = useState(null);
  const [selectedNoteCategory, setSelectedNoteCategory] = useState("All");

  // Filtered Booths in table
  const filteredBooths = useMemo(() => {
    return BOOTHS_LIST_DATA.filter((b) => {
      const matchSearch =
        searchTerm === "" ||
        b.station.toLowerCase().includes(searchTerm.toLowerCase()) ||
        String(b.boothNo).includes(searchTerm);
      const matchZone = selectedZone === "All Zones" || b.zone === selectedZone;
      const matchStatus =
        selectedStatus === "All Status" ||
        (selectedStatus === "Lead" && b.statusType === "lead") ||
        (selectedStatus === "Close Fight" && b.statusType === "close") ||
        (selectedStatus === "Trailing" && b.statusType === "trailing") ||
        (selectedStatus === "Not Reported" && b.statusType === "not_reported");
      return matchSearch && matchZone && matchStatus;
    });
  }, [searchTerm, selectedZone, selectedStatus]);

  // Handler to open specific booth
  const handleOpenBooth = (booth) => {
    setSelectedBooth(booth);
    window.scrollTo({ top: 0, behavior: "smooth" });
  };

  // Handler to return to command centre
  const handleBackToList = () => {
    setSelectedBooth(null);
    window.scrollTo({ top: 0, behavior: "smooth" });
  };

  // ────────────────────────────────────────────────────────────────────────────
  //  VIEW 1: DETAILED BOOTH VIEW (WhatsApp Image 2026-10-30 at 1.39.21 PM.jpeg)
  // ────────────────────────────────────────────────────────────────────────────
  if (selectedBooth) {
    const boothNo = selectedBooth.boothNo || 101;
    const stationName = selectedBooth.station || "Govt. Primary School Qadian";
    const ward = selectedBooth.ward || "Ward 3";
    const zone = selectedBooth.zone || "Zone 1";

    return (
      <div
        style={{
          backgroundColor: "#F8FAFC",
          minHeight: "100vh",
          fontFamily: "'Inter', -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif",
          color: "#0F172A",
          padding: "16px 24px 40px",
        }}
      >
        {/* Breadcrumb Navigation: Clicking '< Booths' returns to Command Centre */}
        <div
          style={{
            display: "flex",
            alignItems: "center",
            gap: "6px",
            fontSize: "12px",
            color: "#64748B",
            marginBottom: "12px",
          }}
        >
          <button
            onClick={handleBackToList}
            style={{
              background: "none",
              border: "none",
              padding: 0,
              color: "#0284C7",
              cursor: "pointer",
              display: "flex",
              alignItems: "center",
              gap: "2px",
              fontWeight: "600",
            }}
          >
            <ChevronLeft style={{ width: "14px", height: "14px" }} />
            <span>Booths</span>
          </button>
          <ChevronRight style={{ width: "12px", height: "12px", color: "#94A3B8" }} />
          <span style={{ color: "#0F172A", fontWeight: "600" }}>Booth {boothNo}</span>
        </div>

        {/* Top Header Row (Title & Metric Strip) */}
        <div
          style={{
            display: "flex",
            flexWrap: "wrap",
            alignItems: "center",
            justifyContent: "space-between",
            gap: "18px",
            backgroundColor: "#FFFFFF",
            padding: "16px 20px",
            borderRadius: "14px",
            border: "1px solid #E2E8F0",
            boxShadow: "0 1px 3px rgba(0,0,0,0.03)",
            marginBottom: "16px",
          }}
        >
          <div>
            <div style={{ display: "flex", alignItems: "center", gap: "10px" }}>
              <h1
                style={{
                  fontSize: "24px",
                  fontWeight: "800",
                  color: "#0F172A",
                  margin: 0,
                  letterSpacing: "-0.02em",
                }}
              >
                Booth {boothNo}
              </h1>
              <span
                style={{
                  backgroundColor: "#DCFCE7",
                  color: "#15803D",
                  fontSize: "12px",
                  fontWeight: "700",
                  padding: "2px 10px",
                  borderRadius: "9999px",
                }}
              >
                Active
              </span>
            </div>
            <p style={{ margin: "4px 0 0", fontSize: "13px", color: "#64748B", fontWeight: "500" }}>
              {stationName} | {ward} | {zone}
            </p>
          </div>

          {/* Right Metrics Strip */}
          <div style={{ display: "flex", alignItems: "center", flexWrap: "wrap", gap: "20px" }}>
            <div style={{ textAlign: "left", minWidth: "90px" }}>
              <div style={{ fontSize: "20px", fontWeight: "800", color: "#0F172A", lineHeight: 1.1 }}>
                1,120
              </div>
              <div style={{ fontSize: "11px", color: "#64748B", fontWeight: "500", marginTop: "2px" }}>
                Total Electors
              </div>
            </div>

            <div style={{ width: "1px", height: "32px", backgroundColor: "#E2E8F0" }} />

            <div style={{ textAlign: "left", minWidth: "90px" }}>
              <div style={{ fontSize: "20px", fontWeight: "800", color: "#0F172A", lineHeight: 1.1 }}>
                792
              </div>
              <div style={{ display: "flex", alignItems: "center", gap: "6px", marginTop: "2px" }}>
                <span style={{ fontSize: "11px", color: "#64748B", fontWeight: "500" }}>Votes Cast</span>
                <span style={{ fontSize: "12px", color: "#16A34A", fontWeight: "700" }}>70.7%</span>
              </div>
            </div>

            <div style={{ width: "1px", height: "32px", backgroundColor: "#E2E8F0" }} />

            <div style={{ textAlign: "left", minWidth: "90px" }}>
              <div style={{ fontSize: "20px", fontWeight: "800", color: "#EF4444", lineHeight: 1.1 }}>
                328
              </div>
              <div style={{ display: "flex", alignItems: "center", gap: "6px", marginTop: "2px" }}>
                <span style={{ fontSize: "11px", color: "#64748B", fontWeight: "500" }}>Remaining</span>
                <span style={{ fontSize: "12px", color: "#EF4444", fontWeight: "700" }}>29.3%</span>
              </div>
            </div>

            <div style={{ width: "1px", height: "32px", backgroundColor: "#E2E8F0" }} />

            <div style={{ textAlign: "left", minWidth: "110px" }}>
              <div style={{ fontSize: "11px", color: "#16A34A", fontWeight: "700" }}>Our Prospective</div>
              <div style={{ fontSize: "20px", fontWeight: "800", color: "#0F172A", lineHeight: 1.1, marginTop: "1px" }}>
                412
              </div>
              <div style={{ fontSize: "11px", color: "#64748B", fontWeight: "500" }}>36.8% of total</div>
            </div>

            <div style={{ width: "1px", height: "32px", backgroundColor: "#E2E8F0" }} />

            <div style={{ textAlign: "left", minWidth: "130px", fontSize: "11px" }}>
              <div style={{ display: "flex", alignItems: "center", gap: "3px", color: "#64748B", fontWeight: "500" }}>
                <span>Last Updated</span>
                <ChevronDown style={{ width: "12px", height: "12px" }} />
              </div>
              <div style={{ fontWeight: "700", color: "#0F172A", marginTop: "1px", fontSize: "12px" }}>
                Today, 11:20 AM
              </div>
              <div style={{ display: "flex", alignItems: "center", gap: "3px", color: "#64748B", marginTop: "1px" }}>
                <span>Reported by</span>
              </div>
              <div style={{ display: "flex", alignItems: "center", gap: "3px", fontWeight: "600", color: "#334155" }}>
                <span>Harpreet (BLM)</span>
                <ChevronDown style={{ width: "12px", height: "12px" }} />
              </div>
            </div>

            <button
              onClick={() => setShowUpdateModal(true)}
              style={{
                backgroundColor: "#0284C7",
                color: "#FFFFFF",
                border: "none",
                borderRadius: "8px",
                padding: "10px 18px",
                display: "flex",
                alignItems: "center",
                gap: "8px",
                fontSize: "13px",
                fontWeight: "600",
                cursor: "pointer",
                boxShadow: "0 2px 4px rgba(2, 132, 199, 0.25)",
              }}
            >
              <Edit style={{ width: "14px", height: "14px" }} />
              <span>Update Booth</span>
            </button>
          </div>
        </div>

        {/* Tabs Bar */}
        <div
          style={{
            display: "flex",
            alignItems: "center",
            gap: "24px",
            borderBottom: "1px solid #E2E8F0",
            marginBottom: "20px",
            overflowX: "auto",
          }}
        >
          {[
            "Overview",
            "Voter List",
            "Our Prospects",
            "Team",
            "Key Persons",
            "Issues",
            "Surveys",
            "Notes",
            "Activity Log",
          ].map((tab) => {
            const isActive = activeTab === tab;
            return (
              <button
                key={tab}
                onClick={() => setActiveTab(tab)}
                style={{
                  background: "none",
                  border: "none",
                  padding: "8px 4px 12px",
                  fontSize: "13px",
                  fontWeight: isActive ? "700" : "500",
                  color: isActive ? "#0284C7" : "#64748B",
                  cursor: "pointer",
                  borderBottom: isActive ? "2.5px solid #0284C7" : "2.5px solid transparent",
                  whiteSpace: "nowrap",
                }}
              >
                {tab}
              </button>
            );
          })}
        </div>

        {/* Detail Cards Grid */}
        <div style={{ display: "flex", flexDirection: "column", gap: "20px" }}>
          {/* Row 1 */}
          <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(320px, 1fr))", gap: "20px" }}>
            {/* Card 1: Booth Info */}
            <div style={{ backgroundColor: "#FFFFFF", borderRadius: "12px", padding: "16px 18px", border: "1px solid #E2E8F0" }}>
              <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", marginBottom: "12px" }}>
                <h3 style={{ margin: 0, fontSize: "14px", fontWeight: "700" }}>Booth Information</h3>
                <button
                  onClick={() => setShowUpdateModal(true)}
                  style={{ backgroundColor: "#FFFFFF", color: "#0284C7", border: "1px solid #BAE6FD", borderRadius: "6px", padding: "3px 12px", fontSize: "12px", fontWeight: "600", cursor: "pointer" }}
                >
                  Edit
                </button>
              </div>
              <div style={{ display: "flex", alignItems: "flex-start", gap: "12px", marginBottom: "14px" }}>
                <SchoolThumbnail />
                <div style={{ flex: 1, minWidth: 0 }}>
                  <div style={{ fontSize: "13px", fontWeight: "700", color: "#0F172A", lineHeight: "1.3" }}>
                    {stationName}
                  </div>
                  <div style={{ fontSize: "11px", color: "#64748B", marginTop: "3px" }}>
                    School Road, {ward}, Qadian
                  </div>
                </div>
                <MapThumbnail onOpenMap={() => setShowMapModal(true)} />
              </div>
              <div style={{ display: "flex", flexDirection: "column", gap: "7px", fontSize: "12px" }}>
                <div style={{ display: "flex", alignItems: "center", gap: "8px", color: "#475569" }}>
                  <User style={{ width: "14px", height: "14px", color: "#64748B" }} />
                  <span>Booth No: {boothNo}</span>
                </div>
                <div style={{ display: "flex", alignItems: "center", gap: "8px", color: "#475569" }}>
                  <Building2 style={{ width: "14px", height: "14px", color: "#64748B" }} />
                  <span>{ward} | {zone}</span>
                </div>
                <div style={{ display: "flex", alignItems: "center", gap: "8px", color: "#475569" }}>
                  <Vote style={{ width: "14px", height: "14px", color: "#64748B" }} />
                  <span>Polling Station: {boothNo}</span>
                </div>
                <div style={{ display: "flex", alignItems: "flex-start", gap: "8px", color: "#475569" }}>
                  <Users style={{ width: "14px", height: "14px", color: "#64748B", marginTop: "2px" }} />
                  <div>
                    <div>Total Electors: 1,120</div>
                    <div style={{ fontSize: "11px", color: "#64748B", marginTop: "2px" }}>
                      Male: 582 | Female: 536 | Others: 2
                    </div>
                  </div>
                </div>
              </div>
            </div>

            {/* Card 2: Turnout Progress */}
            <div style={{ backgroundColor: "#FFFFFF", borderRadius: "12px", padding: "16px 18px", border: "1px solid #E2E8F0" }}>
              <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", marginBottom: "8px" }}>
                <h3 style={{ margin: 0, fontSize: "14px", fontWeight: "700" }}>Turnout Progress (Election Day)</h3>
                <div style={{ display: "flex", alignItems: "center", gap: "12px", fontSize: "11px" }}>
                  <div style={{ display: "flex", alignItems: "center", gap: "4px" }}>
                    <span style={{ width: "8px", height: "8px", backgroundColor: "#0284C7", display: "inline-block", borderRadius: "1px" }} />
                    <span style={{ color: "#64748B" }}>Votes Cast</span>
                  </div>
                  <div style={{ display: "flex", alignItems: "center", gap: "4px" }}>
                    <span style={{ color: "#94A3B8", fontWeight: "bold" }}>---</span>
                    <span style={{ color: "#64748B" }}>Our Target</span>
                  </div>
                </div>
              </div>
              <DetailTurnoutBarChart />
            </div>

            {/* Card 3: Voter Category */}
            <div style={{ backgroundColor: "#FFFFFF", borderRadius: "12px", padding: "16px 18px", border: "1px solid #E2E8F0" }}>
              <div style={{ marginBottom: "12px" }}>
                <h3 style={{ margin: 0, fontSize: "14px", fontWeight: "700" }}>Voter Category (Survey Data)</h3>
              </div>
              <div style={{ display: "flex", alignItems: "center", gap: "16px" }}>
                <SvgDonut
                  size={130}
                  strokeWidth={20}
                  data={VOTER_CATEGORY_DATA}
                  centerTitle="1,120"
                  centerSub="Total Electors"
                />
                <div style={{ flex: 1, display: "flex", flexDirection: "column", gap: "6px" }}>
                  {VOTER_CATEGORY_DATA.map((cat) => (
                    <div key={cat.label} style={{ display: "flex", alignItems: "center", justifyContent: "space-between", fontSize: "11px" }}>
                      <div style={{ display: "flex", alignItems: "center", gap: "6px" }}>
                        <span style={{ width: "7px", height: "7px", borderRadius: "50%", backgroundColor: cat.color, display: "inline-block" }} />
                        <span style={{ color: "#334155", fontWeight: "500" }}>{cat.label}</span>
                      </div>
                      <div style={{ fontWeight: "700", color: "#0F172A" }}>
                        {cat.count} <span style={{ color: "#64748B", fontWeight: "500" }}>({cat.pct})</span>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          </div>

          {/* Row 2: 3 Columns Grid */}
          <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(320px, 1fr))", gap: "20px" }}>
            {/* Column 1 */}
            <div style={{ display: "flex", flexDirection: "column", gap: "20px" }}>
              <div style={{ backgroundColor: "#FFFFFF", borderRadius: "12px", padding: "16px 18px", border: "1px solid #E2E8F0" }}>
                <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", marginBottom: "12px" }}>
                  <h3 style={{ margin: 0, fontSize: "14px", fontWeight: "700" }}>Our Prospective Votes</h3>
                  <span style={{ fontSize: "12px", color: "#0284C7", fontWeight: "600", cursor: "pointer" }}>View All</span>
                </div>
                <div style={{ display: "grid", gridTemplateColumns: "repeat(4, 1fr)", gap: "10px" }}>
                  <div>
                    <div style={{ display: "flex", alignItems: "center", gap: "5px" }}>
                      <span style={{ width: "8px", height: "8px", borderRadius: "50%", backgroundColor: "#10B981" }} />
                      <span style={{ fontSize: "18px", fontWeight: "800", color: "#0F172A" }}>412</span>
                    </div>
                    <div style={{ fontSize: "11px", fontWeight: "600", color: "#334155" }}>Confirmed</div>
                    <div style={{ fontSize: "10px", color: "#64748B" }}>36.8%</div>
                  </div>
                  <div>
                    <div style={{ display: "flex", alignItems: "center", gap: "5px" }}>
                      <span style={{ width: "8px", height: "8px", borderRadius: "1px", backgroundColor: "#0284C7" }} />
                      <span style={{ fontSize: "18px", fontWeight: "800", color: "#0F172A" }}>86</span>
                    </div>
                    <div style={{ fontSize: "11px", fontWeight: "600", color: "#334155" }}>Likely</div>
                    <div style={{ fontSize: "10px", color: "#64748B" }}>7.7%</div>
                  </div>
                  <div>
                    <div style={{ display: "flex", alignItems: "center", gap: "5px" }}>
                      <span style={{ width: "8px", height: "8px", borderRadius: "50%", backgroundColor: "#F59E0B" }} />
                      <span style={{ fontSize: "18px", fontWeight: "800", color: "#0F172A" }}>156</span>
                    </div>
                    <div style={{ fontSize: "11px", fontWeight: "600", color: "#334155" }}>Lean</div>
                    <div style={{ fontSize: "10px", color: "#64748B" }}>13.9%</div>
                  </div>
                  <div>
                    <div style={{ display: "flex", alignItems: "center", gap: "5px" }}>
                      <span style={{ width: "8px", height: "8px", borderRadius: "50%", backgroundColor: "#EF4444" }} />
                      <span style={{ fontSize: "18px", fontWeight: "800", color: "#0F172A" }}>466</span>
                    </div>
                    <div style={{ fontSize: "11px", fontWeight: "600", color: "#334155" }}>Not Supportive</div>
                    <div style={{ fontSize: "10px", color: "#64748B" }}>41.6%</div>
                  </div>
                </div>
              </div>

              {/* Influential Persons */}
              <div style={{ backgroundColor: "#FFFFFF", borderRadius: "12px", padding: "16px 18px", border: "1px solid #E2E8F0" }}>
                <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", marginBottom: "12px" }}>
                  <h3 style={{ margin: 0, fontSize: "14px", fontWeight: "700" }}>Influential Persons (Can Make Impact)</h3>
                  <span style={{ fontSize: "12px", color: "#0284C7", fontWeight: "600", cursor: "pointer" }}>View All</span>
                </div>
                <table style={{ width: "100%", borderCollapse: "collapse", fontSize: "12px" }}>
                  <thead>
                    <tr style={{ color: "#64748B", borderBottom: "1px solid #F1F5F9" }}>
                      <th style={{ textAlign: "left", padding: "6px 8px 8px 0" }}>Name</th>
                      <th style={{ textAlign: "left", padding: "6px 8px" }}>Influence</th>
                      <th style={{ textAlign: "left", padding: "6px 8px" }}>Category</th>
                      <th style={{ textAlign: "left", padding: "6px 0 8px 8px" }}>Status</th>
                    </tr>
                  </thead>
                  <tbody>
                    {INFLUENTIAL_PERSONS.map((person) => (
                      <tr key={person.id} style={{ borderBottom: "1px solid #F8FAFC" }}>
                        <td style={{ padding: "8px 8px 8px 0" }}>
                          <div style={{ display: "flex", alignItems: "center", gap: "8px" }}>
                            <Avatar name={person.name} size={26} />
                            <span style={{ fontWeight: "600", color: "#0F172A" }}>{person.name}</span>
                          </div>
                        </td>
                        <td style={{ padding: "8px" }}>
                          <span style={{ backgroundColor: person.influence === "High" ? "#FFE4E6" : "#FEF3C7", color: person.influence === "High" ? "#E11D48" : "#D97706", fontSize: "10px", fontWeight: "700", padding: "2px 8px", borderRadius: "4px" }}>
                            {person.influence}
                          </span>
                        </td>
                        <td style={{ padding: "8px", color: "#475569" }}>{person.category}</td>
                        <td style={{ padding: "8px 0 8px 8px" }}>
                          <span style={{ backgroundColor: person.status === "Positive" ? "#DCFCE7" : person.status === "Under Approach" ? "#E0F2FE" : "#F1F5F9", color: person.status === "Positive" ? "#15803D" : person.status === "Under Approach" ? "#0369A1" : "#64748B", fontSize: "10px", fontWeight: "600", padding: "2px 8px", borderRadius: "4px" }}>
                            {person.status}
                          </span>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>

            {/* Column 2 */}
            <div style={{ display: "flex", flexDirection: "column", gap: "20px" }}>
              <div style={{ backgroundColor: "#FFFFFF", borderRadius: "12px", padding: "16px 18px", border: "1px solid #E2E8F0" }}>
                <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", marginBottom: "12px" }}>
                  <h3 style={{ margin: 0, fontSize: "14px", fontWeight: "700" }}>Team Assigned to Booth</h3>
                  <button onClick={() => setShowAddMemberModal(true)} style={{ backgroundColor: "#F0F9FF", color: "#0284C7", border: "1px solid #BAE6FD", borderRadius: "6px", padding: "3px 10px", fontSize: "11px", fontWeight: "600", cursor: "pointer", display: "flex", alignItems: "center", gap: "4px" }}>
                    <Plus style={{ width: "12px", height: "12px" }} />
                    <span>Add Member</span>
                  </button>
                </div>
                <table style={{ width: "100%", borderCollapse: "collapse", fontSize: "12px" }}>
                  <thead>
                    <tr style={{ color: "#64748B", borderBottom: "1px solid #F1F5F9" }}>
                      <th style={{ textAlign: "left", padding: "6px 8px 8px 0" }}>Name</th>
                      <th style={{ textAlign: "left", padding: "6px 8px" }}>Role</th>
                      <th style={{ textAlign: "left", padding: "6px 8px" }}>Phone</th>
                      <th style={{ textAlign: "left", padding: "6px 0 8px 8px" }}>Status</th>
                    </tr>
                  </thead>
                  <tbody>
                    {TEAM_MEMBERS.map((member) => (
                      <tr key={member.id} style={{ borderBottom: "1px solid #F8FAFC" }}>
                        <td style={{ padding: "8px 8px 8px 0" }}>
                          <div style={{ display: "flex", alignItems: "center", gap: "8px" }}>
                            <Avatar name={member.name} size={26} />
                            <span style={{ fontWeight: "600", color: "#0F172A" }}>{member.name}</span>
                          </div>
                        </td>
                        <td style={{ padding: "8px", color: "#475569" }}>{member.role}</td>
                        <td style={{ padding: "8px", color: "#475569", fontFamily: "monospace" }}>{member.phone}</td>
                        <td style={{ padding: "8px 0 8px 8px" }}>
                          <div style={{ display: "flex", alignItems: "center", gap: "5px" }}>
                            <span style={{ width: "6px", height: "6px", borderRadius: "50%", backgroundColor: member.status === "Active" ? "#10B981" : member.status === "On Duty" ? "#F59E0B" : "#94A3B8" }} />
                            <span style={{ fontSize: "11px", fontWeight: "500" }}>{member.status}</span>
                          </div>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>

              {/* Recent Issues */}
              <div style={{ backgroundColor: "#FFFFFF", borderRadius: "12px", padding: "16px 18px", border: "1px solid #E2E8F0" }}>
                <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", marginBottom: "12px" }}>
                  <h3 style={{ margin: 0, fontSize: "14px", fontWeight: "700" }}>Recent Issues in Booth</h3>
                  <div style={{ display: "flex", alignItems: "center", gap: "10px" }}>
                    <button onClick={() => setShowAddIssueModal(true)} style={{ backgroundColor: "#F0F9FF", color: "#0284C7", border: "1px solid #BAE6FD", borderRadius: "6px", padding: "3px 10px", fontSize: "11px", fontWeight: "600", cursor: "pointer", display: "flex", alignItems: "center", gap: "4px" }}>
                      <Plus style={{ width: "12px", height: "12px" }} />
                      <span>Add Issue</span>
                    </button>
                    <span style={{ fontSize: "12px", color: "#0284C7", fontWeight: "600", cursor: "pointer" }}>View All</span>
                  </div>
                </div>
                <table style={{ width: "100%", borderCollapse: "collapse", fontSize: "12px" }}>
                  <thead>
                    <tr style={{ color: "#64748B", borderBottom: "1px solid #F1F5F9" }}>
                      <th style={{ textAlign: "left", padding: "6px 8px 8px 0" }}>#</th>
                      <th style={{ textAlign: "left", padding: "6px 8px" }}>Issue</th>
                      <th style={{ textAlign: "left", padding: "6px 8px" }}>Status</th>
                      <th style={{ textAlign: "left", padding: "6px 0 8px 8px" }}>Reported On</th>
                    </tr>
                  </thead>
                  <tbody>
                    {RECENT_ISSUES.map((issue) => (
                      <tr key={issue.id} style={{ borderBottom: "1px solid #F8FAFC" }}>
                        <td style={{ padding: "8px 8px 8px 0", fontWeight: "700" }}>{issue.id}</td>
                        <td style={{ padding: "8px", color: "#334155" }}>{issue.issue}</td>
                        <td style={{ padding: "8px" }}>
                          <span style={{ fontSize: "11px", fontWeight: "500", color: issue.status === "Open" ? "#DC2626" : issue.status === "In Progress" ? "#0369A1" : "#15803D" }}>
                            {issue.status}
                          </span>
                        </td>
                        <td style={{ padding: "8px 0 8px 8px", color: "#64748B" }}>{issue.reportedOn}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>

            {/* Column 3 */}
            <div style={{ display: "flex", flexDirection: "column", gap: "20px" }}>
              <div style={{ backgroundColor: "#FFFFFF", borderRadius: "12px", padding: "16px 18px", border: "1px solid #E2E8F0" }}>
                <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", marginBottom: "12px" }}>
                  <h3 style={{ margin: 0, fontSize: "14px", fontWeight: "700" }}>Key Persons (Our Supporters)</h3>
                  <button onClick={() => setShowAddPersonModal(true)} style={{ backgroundColor: "#F0F9FF", color: "#0284C7", border: "1px solid #BAE6FD", borderRadius: "6px", padding: "3px 10px", fontSize: "11px", fontWeight: "600", cursor: "pointer", display: "flex", alignItems: "center", gap: "4px" }}>
                    <Plus style={{ width: "12px", height: "12px" }} />
                    <span>Add Person</span>
                  </button>
                </div>
                <table style={{ width: "100%", borderCollapse: "collapse", fontSize: "12px" }}>
                  <thead>
                    <tr style={{ color: "#64748B", borderBottom: "1px solid #F1F5F9" }}>
                      <th style={{ textAlign: "left", padding: "6px 8px 8px 0" }}>Name</th>
                      <th style={{ textAlign: "left", padding: "6px 8px" }}>Influence</th>
                      <th style={{ textAlign: "left", padding: "6px 8px" }}>Contact</th>
                      <th style={{ textAlign: "left", padding: "6px 0 8px 8px" }}>Notes</th>
                    </tr>
                  </thead>
                  <tbody>
                    {KEY_PERSONS.map((person) => (
                      <tr key={person.id} style={{ borderBottom: "1px solid #F8FAFC" }}>
                        <td style={{ padding: "8px 8px 8px 0" }}>
                          <div style={{ display: "flex", alignItems: "center", gap: "8px" }}>
                            <Avatar name={person.name} size={26} />
                            <span style={{ fontWeight: "600", color: "#0F172A" }}>{person.name}</span>
                          </div>
                        </td>
                        <td style={{ padding: "8px" }}>
                          <span style={{ backgroundColor: person.influence === "High" ? "#FFE4E6" : "#FEF3C7", color: person.influence === "High" ? "#E11D48" : "#D97706", fontSize: "10px", fontWeight: "700", padding: "2px 8px", borderRadius: "4px" }}>
                            {person.influence}
                          </span>
                        </td>
                        <td style={{ padding: "8px", color: "#475569", fontFamily: "monospace" }}>{person.contact}</td>
                        <td style={{ padding: "8px 0 8px 8px", color: "#64748B" }}>{person.notes}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>

              {/* Important Notes */}
              <div style={{ backgroundColor: "#FFFFFF", borderRadius: "12px", padding: "16px 18px", border: "1px solid #E2E8F0" }}>
                <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", marginBottom: "12px" }}>
                  <h3 style={{ margin: 0, fontSize: "14px", fontWeight: "700" }}>Important Notes</h3>
                  <button onClick={() => setShowAddNoteModal(true)} style={{ backgroundColor: "#F0F9FF", color: "#0284C7", border: "1px solid #BAE6FD", borderRadius: "6px", padding: "3px 10px", fontSize: "11px", fontWeight: "600", cursor: "pointer" }}>
                    Add Note
                  </button>
                </div>
                <div style={{ display: "flex", alignItems: "center", gap: "6px", marginBottom: "14px" }}>
                  {["All", "Booth", "Team", "Strategy"].map((cat) => (
                    <button
                      key={cat}
                      onClick={() => setSelectedNoteCategory(cat)}
                      style={{
                        backgroundColor: selectedNoteCategory === cat ? "#0284C7" : "#F1F5F9",
                        color: selectedNoteCategory === cat ? "#FFFFFF" : "#64748B",
                        border: "none",
                        borderRadius: "9999px",
                        padding: "3px 12px",
                        fontSize: "11px",
                        fontWeight: selectedNoteCategory === cat ? "700" : "500",
                        cursor: "pointer",
                      }}
                    >
                      {cat}
                    </button>
                  ))}
                </div>
                <div style={{ display: "flex", flexDirection: "column", gap: "12px" }}>
                  {IMPORTANT_NOTES.filter((n) => selectedNoteCategory === "All" || n.category === selectedNoteCategory).map((note) => (
                    <div key={note.id} style={{ display: "flex", alignItems: "flex-start", justifyContent: "space-between", gap: "10px", fontSize: "12px" }}>
                      <div style={{ display: "flex", alignItems: "flex-start", gap: "8px", flex: 1 }}>
                        <span style={{ width: "7px", height: "7px", borderRadius: "50%", backgroundColor: note.color, display: "inline-block", marginTop: "5px", flexShrink: 0 }} />
                        <span style={{ color: "#64748B", fontWeight: "500", flexShrink: 0 }}>{note.date}</span>
                        <span style={{ color: "#334155", fontWeight: "500" }}>{note.text}</span>
                      </div>
                      <div style={{ fontSize: "11px", color: "#64748B", flexShrink: 0 }}>{note.author}</div>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          </div>

          {/* Row 3: Voter List & Survey Summary */}
          <div style={{ display: "grid", gridTemplateColumns: "2fr 1fr", gap: "20px" }}>
            <div style={{ backgroundColor: "#FFFFFF", borderRadius: "12px", padding: "16px 18px", border: "1px solid #E2E8F0" }}>
              <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", marginBottom: "14px" }}>
                <h3 style={{ margin: 0, fontSize: "14px", fontWeight: "700" }}>Voter List (1,120)</h3>
                <button style={{ backgroundColor: "#FFFFFF", color: "#0284C7", border: "1px solid #BAE6FD", borderRadius: "6px", padding: "5px 10px", fontSize: "11px", fontWeight: "600", cursor: "pointer", display: "flex", alignItems: "center", gap: "4px" }}>
                  <Download style={{ width: "12px", height: "12px" }} />
                  <span>Export</span>
                </button>
              </div>
              <table style={{ width: "100%", borderCollapse: "collapse", fontSize: "12px" }}>
                <thead>
                  <tr style={{ color: "#64748B", borderBottom: "1px solid #E2E8F0", fontSize: "11px" }}>
                    <th style={{ textAlign: "left", padding: "8px 6px" }}>#</th>
                    <th style={{ textAlign: "left", padding: "8px 8px" }}>Name</th>
                    <th style={{ textAlign: "left", padding: "8px 8px" }}>EPIC No.</th>
                    <th style={{ textAlign: "left", padding: "8px 8px" }}>Gender</th>
                    <th style={{ textAlign: "left", padding: "8px 8px" }}>Age</th>
                    <th style={{ textAlign: "left", padding: "8px 8px" }}>Category</th>
                    <th style={{ textAlign: "left", padding: "8px 8px" }}>Status</th>
                    <th style={{ textAlign: "center", padding: "8px 0" }}>Action</th>
                  </tr>
                </thead>
                <tbody>
                  {VOTER_LIST.map((v) => (
                    <tr key={v.id} style={{ borderBottom: "1px solid #F1F5F9" }}>
                      <td style={{ padding: "9px 6px", color: "#64748B" }}>{v.id}</td>
                      <td style={{ padding: "9px 8px", fontWeight: "600" }}>{v.name}</td>
                      <td style={{ padding: "9px 8px", fontFamily: "monospace", color: "#475569" }}>{v.epicNo}</td>
                      <td style={{ padding: "9px 8px" }}>{v.gender}</td>
                      <td style={{ padding: "9px 8px" }}>{v.age}</td>
                      <td style={{ padding: "9px 8px" }}>
                        <span style={{ backgroundColor: "#DBEAFE", color: "#1D4ED8", fontSize: "11px", fontWeight: "600", padding: "2px 8px", borderRadius: "4px" }}>
                          {v.category}
                        </span>
                      </td>
                      <td style={{ padding: "9px 8px" }}>
                        <span style={{ fontSize: "11px", fontWeight: "500", color: v.status === "Confirmed" ? "#15803D" : v.status === "Lean" ? "#B45309" : "#DC2626" }}>
                          {v.status}
                        </span>
                      </td>
                      <td style={{ padding: "9px 0", textAlign: "center" }}>
                        <button onClick={() => setSelectedVoter(v)} style={{ backgroundColor: "#FFFFFF", color: "#0284C7", border: "1px solid #BAE6FD", borderRadius: "4px", padding: "2px 10px", fontSize: "11px", fontWeight: "600", cursor: "pointer" }}>
                          View
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            {/* Survey Summary */}
            <div style={{ backgroundColor: "#FFFFFF", borderRadius: "12px", padding: "16px 18px", border: "1px solid #E2E8F0" }}>
              <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", marginBottom: "12px" }}>
                <h3 style={{ margin: 0, fontSize: "14px", fontWeight: "700" }}>Survey Summary (This Booth)</h3>
                <span style={{ fontSize: "12px", color: "#0284C7", fontWeight: "600", cursor: "pointer" }}>View Details</span>
              </div>
              <div style={{ display: "flex", alignItems: "center", gap: "16px" }}>
                <SvgDonut
                  size={140}
                  strokeWidth={20}
                  data={SURVEY_SUMMARY_DATA}
                  centerTitle="286"
                  centerSub="Responses"
                  centerRate="25.5%"
                  centerRateLabel="Response Rate"
                />
                <div style={{ flex: 1, display: "flex", flexDirection: "column", gap: "8px" }}>
                  {SURVEY_SUMMARY_DATA.map((item) => (
                    <div key={item.label} style={{ display: "flex", alignItems: "center", justifyContent: "space-between", fontSize: "11px" }}>
                      <div style={{ display: "flex", alignItems: "center", gap: "6px" }}>
                        <span style={{ width: "7px", height: "7px", borderRadius: "50%", backgroundColor: item.color }} />
                        <span style={{ color: "#334155", fontWeight: "500" }}>{item.label}</span>
                      </div>
                      <div style={{ fontWeight: "700", color: "#0F172A" }}>
                        {item.count} <span style={{ color: "#64748B", fontWeight: "500" }}>({item.pct})</span>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* Voter Details Modal */}
        {selectedVoter && (
          <div style={{ position: "fixed", inset: 0, backgroundColor: "rgba(0,0,0,0.5)", display: "flex", alignItems: "center", justifyContent: "center", zIndex: 100, padding: "16px" }}>
            <div style={{ backgroundColor: "#FFFFFF", borderRadius: "14px", width: "100%", maxWidth: "440px", padding: "24px" }}>
              <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", marginBottom: "16px" }}>
                <h3 style={{ margin: 0, fontSize: "16px", fontWeight: "800" }}>Voter Details</h3>
                <button onClick={() => setSelectedVoter(null)} style={{ background: "none", border: "none", cursor: "pointer", color: "#64748B" }}>
                  <X style={{ width: "18px", height: "18px" }} />
                </button>
              </div>
              <div style={{ display: "flex", alignItems: "center", gap: "14px", marginBottom: "16px" }}>
                <Avatar name={selectedVoter.name} size={48} />
                <div>
                  <h4 style={{ margin: 0, fontSize: "16px", fontWeight: "700" }}>{selectedVoter.name}</h4>
                  <div style={{ fontSize: "12px", color: "#64748B", fontFamily: "monospace" }}>EPIC: {selectedVoter.epicNo}</div>
                </div>
              </div>
              <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "10px", fontSize: "12px", backgroundColor: "#F8FAFC", padding: "12px", borderRadius: "8px" }}>
                <div>
                  <span style={{ color: "#64748B" }}>Gender / Age:</span>
                  <div style={{ fontWeight: "600" }}>{selectedVoter.gender} • {selectedVoter.age} yrs</div>
                </div>
                <div>
                  <span style={{ color: "#64748B" }}>Mobile:</span>
                  <div style={{ fontWeight: "600", fontFamily: "monospace" }}>{selectedVoter.mobile}</div>
                </div>
                <div>
                  <span style={{ color: "#64748B" }}>Category:</span>
                  <div style={{ fontWeight: "700", color: "#0284C7" }}>{selectedVoter.category}</div>
                </div>
                <div>
                  <span style={{ color: "#64748B" }}>Status:</span>
                  <div style={{ fontWeight: "700", color: "#16A34A" }}>{selectedVoter.status}</div>
                </div>
              </div>
              <div style={{ display: "flex", justifyContent: "flex-end", marginTop: "18px" }}>
                <button onClick={() => setSelectedVoter(null)} style={{ backgroundColor: "#0284C7", color: "#FFFFFF", border: "none", borderRadius: "6px", padding: "7px 18px", fontSize: "13px", fontWeight: "600", cursor: "pointer" }}>
                  Close
                </button>
              </div>
            </div>
          </div>
        )}
      </div>
    );
  }

  // ────────────────────────────────────────────────────────────────────────────
  //  VIEW 2: ELECTION DAY COMMAND CENTRE (WhatsApp Image 2026-10-30 at 1.32.15 PM.jpeg)
  // ────────────────────────────────────────────────────────────────────────────
  return (
    <div
      style={{
        backgroundColor: "#F8FAFC",
        minHeight: "100vh",
        fontFamily: "'Inter', -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif",
        color: "#0F172A",
        padding: "16px 24px 40px",
      }}
    >
      {/* ── TOP HEADER ROW ─────────────────────────────────────────────────── */}
      <div
        style={{
          display: "flex",
          flexWrap: "wrap",
          alignItems: "center",
          justifyContent: "space-between",
          gap: "14px",
          marginBottom: "16px",
        }}
      >
        {/* Left: Constituency Title, Subtitle, Pulsing LIVE badge, Last update */}
        <div>
          <div style={{ display: "flex", alignItems: "center", gap: "10px" }}>
            <h1
              style={{
                fontSize: "22px",
                fontWeight: "800",
                color: "#0F172A",
                margin: 0,
                letterSpacing: "-0.02em",
              }}
            >
              Qadian Constituency
            </h1>
            <div
              style={{
                backgroundColor: "#EF4444",
                color: "#FFFFFF",
                fontSize: "11px",
                fontWeight: "800",
                padding: "2px 8px",
                borderRadius: "4px",
                letterSpacing: "0.05em",
                display: "flex",
                alignItems: "center",
                gap: "4px",
              }}
            >
              <span
                style={{
                  width: "6px",
                  height: "6px",
                  borderRadius: "50%",
                  backgroundColor: "#FFFFFF",
                  display: "inline-block",
                }}
              />
              <span>LIVE</span>
            </div>
            <div style={{ display: "flex", alignItems: "center", gap: "5px", fontSize: "12px", color: "#64748B" }}>
              <span>Last Updated: 26 Apr 2024, 11:35 AM</span>
              <RefreshCw style={{ width: "13px", height: "13px", color: "#64748B", cursor: "pointer" }} />
            </div>
          </div>
          <p style={{ margin: "2px 0 0", fontSize: "13px", color: "#0284C7", fontWeight: "600" }}>
            Election Day Command Centre
          </p>
        </div>

        {/* Right: Date filter, Zone filter, Super Admin profile */}
        <div style={{ display: "flex", alignItems: "center", gap: "12px", flexWrap: "wrap" }}>
          {/* Date / Polling Day Dropdown */}
          <div
            style={{
              display: "flex",
              alignItems: "center",
              gap: "6px",
              backgroundColor: "#FFFFFF",
              border: "1px solid #CBD5E1",
              borderRadius: "8px",
              padding: "6px 12px",
              fontSize: "12px",
              color: "#334155",
              fontWeight: "500",
            }}
          >
            <Calendar style={{ width: "14px", height: "14px", color: "#64748B" }} />
            <span>{pollingDay}</span>
            <ChevronDown style={{ width: "12px", height: "12px", color: "#94A3B8" }} />
          </div>

          {/* Zone Filter */}
          <div
            style={{
              display: "flex",
              alignItems: "center",
              gap: "6px",
              backgroundColor: "#FFFFFF",
              border: "1px solid #CBD5E1",
              borderRadius: "8px",
              padding: "6px 12px",
              fontSize: "12px",
              color: "#334155",
              fontWeight: "500",
            }}
          >
            <span>{selectedZone}</span>
            <ChevronDown style={{ width: "12px", height: "12px", color: "#94A3B8" }} />
          </div>

          {/* Admin Avatar Pill */}
          <div
            style={{
              display: "flex",
              alignItems: "center",
              gap: "10px",
              backgroundColor: "#FFFFFF",
              border: "1px solid #E2E8F0",
              borderRadius: "9999px",
              padding: "4px 14px 4px 6px",
            }}
          >
            <Avatar name="Super Admin" size={30} />
            <div style={{ lineHeight: "1.2" }}>
              <div style={{ fontSize: "12px", fontWeight: "700", color: "#0F172A" }}>Super Admin</div>
              <div style={{ fontSize: "10px", color: "#64748B" }}>Qadian</div>
            </div>
          </div>
        </div>
      </div>

      {/* ── 6 KPI SUMMARY METRICS ROW ────────────────────────────────────────── */}
      <div
        style={{
          display: "grid",
          gridTemplateColumns: "repeat(auto-fit, minmax(170px, 1fr))",
          gap: "14px",
          marginBottom: "20px",
        }}
      >
        {/* KPI 1: Total Booths */}
        <div
          style={{
            backgroundColor: "#FFFFFF",
            borderRadius: "12px",
            padding: "14px 16px",
            border: "1px solid #E2E8F0",
            boxShadow: "0 1px 3px rgba(0,0,0,0.02)",
            display: "flex",
            flexDirection: "column",
            justifyContent: "space-between",
          }}
        >
          <div style={{ display: "flex", alignItems: "flex-start", gap: "10px" }}>
            <div
              style={{
                width: "36px",
                height: "36px",
                borderRadius: "8px",
                backgroundColor: "#10B981",
                display: "flex",
                alignItems: "center",
                justifyContent: "center",
                color: "#FFFFFF",
                flexShrink: 0,
              }}
            >
              <ShieldCheck style={{ width: "20px", height: "20px" }} />
            </div>
            <div>
              <div style={{ fontSize: "22px", fontWeight: "800", color: "#0F172A", lineHeight: 1.1 }}>512</div>
              <div style={{ fontSize: "11px", color: "#64748B", fontWeight: "500", marginTop: "2px" }}>
                Total Booths
              </div>
            </div>
          </div>
          <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", fontSize: "11px", marginTop: "12px" }}>
            <span style={{ color: "#15803D", fontWeight: "600" }}>498 Reported</span>
            <span style={{ color: "#EF4444", fontWeight: "600" }}>14 Pending</span>
          </div>
        </div>

        {/* KPI 2: Registered Electors */}
        <div
          style={{
            backgroundColor: "#FFFFFF",
            borderRadius: "12px",
            padding: "14px 16px",
            border: "1px solid #E2E8F0",
            boxShadow: "0 1px 3px rgba(0,0,0,0.02)",
            display: "flex",
            flexDirection: "column",
            justifyContent: "space-between",
          }}
        >
          <div style={{ display: "flex", alignItems: "flex-start", gap: "10px" }}>
            <div
              style={{
                width: "36px",
                height: "36px",
                borderRadius: "8px",
                backgroundColor: "#2563EB",
                display: "flex",
                alignItems: "center",
                justifyContent: "center",
                color: "#FFFFFF",
                flexShrink: 0,
              }}
            >
              <Users style={{ width: "20px", height: "20px" }} />
            </div>
            <div>
              <div style={{ fontSize: "22px", fontWeight: "800", color: "#0F172A", lineHeight: 1.1 }}>6,12,480</div>
              <div style={{ fontSize: "11px", color: "#64748B", fontWeight: "500", marginTop: "2px" }}>
                Registered Electors
              </div>
            </div>
          </div>
          <div style={{ marginTop: "10px" }}>
            <div style={{ fontSize: "11px", color: "#0284C7", fontWeight: "600", marginBottom: "4px" }}>
              56.8% Turnout
            </div>
            <div style={{ height: "4px", backgroundColor: "#E2E8F0", borderRadius: "9999px", overflow: "hidden" }}>
              <div style={{ width: "56.8%", height: "100%", backgroundColor: "#0284C7" }} />
            </div>
          </div>
        </div>

        {/* KPI 3: Votes Cast */}
        <div
          style={{
            backgroundColor: "#FFFFFF",
            borderRadius: "12px",
            padding: "14px 16px",
            border: "1px solid #E2E8F0",
            boxShadow: "0 1px 3px rgba(0,0,0,0.02)",
            display: "flex",
            flexDirection: "column",
            justifyContent: "space-between",
          }}
        >
          <div style={{ display: "flex", alignItems: "flex-start", gap: "10px" }}>
            <div
              style={{
                width: "36px",
                height: "36px",
                borderRadius: "8px",
                backgroundColor: "#8B5CF6",
                display: "flex",
                alignItems: "center",
                justifyContent: "center",
                color: "#FFFFFF",
                flexShrink: 0,
              }}
            >
              <Vote style={{ width: "20px", height: "20px" }} />
            </div>
            <div>
              <div style={{ fontSize: "22px", fontWeight: "800", color: "#0F172A", lineHeight: 1.1 }}>3,48,260</div>
              <div style={{ fontSize: "11px", color: "#64748B", fontWeight: "500", marginTop: "2px" }}>
                Votes Cast
              </div>
            </div>
          </div>
          <div style={{ marginTop: "10px" }}>
            <div style={{ height: "4px", backgroundColor: "#E2E8F0", borderRadius: "9999px", overflow: "hidden" }}>
              <div style={{ width: "56.8%", height: "100%", backgroundColor: "#8B5CF6" }} />
            </div>
          </div>
        </div>

        {/* KPI 4: Remaining Electors */}
        <div
          style={{
            backgroundColor: "#FFFFFF",
            borderRadius: "12px",
            padding: "14px 16px",
            border: "1px solid #E2E8F0",
            boxShadow: "0 1px 3px rgba(0,0,0,0.02)",
            display: "flex",
            flexDirection: "column",
            justifyContent: "space-between",
          }}
        >
          <div style={{ display: "flex", alignItems: "flex-start", gap: "10px" }}>
            <div
              style={{
                width: "36px",
                height: "36px",
                borderRadius: "8px",
                backgroundColor: "#F97316",
                display: "flex",
                alignItems: "center",
                justifyContent: "center",
                color: "#FFFFFF",
                flexShrink: 0,
              }}
            >
              <User style={{ width: "20px", height: "20px" }} />
            </div>
            <div>
              <div style={{ fontSize: "22px", fontWeight: "800", color: "#0F172A", lineHeight: 1.1 }}>2,64,220</div>
              <div style={{ fontSize: "11px", color: "#64748B", fontWeight: "500", marginTop: "2px" }}>
                Remaining Electors
              </div>
            </div>
          </div>
          <div style={{ marginTop: "10px" }}>
            <div style={{ fontSize: "11px", color: "#F97316", fontWeight: "600", marginBottom: "4px" }}>
              43.2%
            </div>
            <div style={{ height: "4px", backgroundColor: "#E2E8F0", borderRadius: "9999px", overflow: "hidden" }}>
              <div style={{ width: "43.2%", height: "100%", backgroundColor: "#F97316" }} />
            </div>
          </div>
        </div>

        {/* KPI 5: Booths Reporting */}
        <div
          style={{
            backgroundColor: "#FFFFFF",
            borderRadius: "12px",
            padding: "14px 16px",
            border: "1px solid #E2E8F0",
            boxShadow: "0 1px 3px rgba(0,0,0,0.02)",
            display: "flex",
            flexDirection: "column",
            justifyContent: "space-between",
          }}
        >
          <div style={{ display: "flex", alignItems: "flex-start", gap: "10px" }}>
            <div
              style={{
                width: "36px",
                height: "36px",
                borderRadius: "8px",
                backgroundColor: "#10B981",
                display: "flex",
                alignItems: "center",
                justifyContent: "center",
                color: "#FFFFFF",
                flexShrink: 0,
              }}
            >
              <Radio style={{ width: "20px", height: "20px" }} />
            </div>
            <div>
              <div style={{ fontSize: "22px", fontWeight: "800", color: "#0F172A", lineHeight: 1.1 }}>498</div>
              <div style={{ fontSize: "11px", color: "#64748B", fontWeight: "500", marginTop: "2px" }}>
                Booths Reporting
              </div>
            </div>
          </div>
          <div style={{ marginTop: "10px" }}>
            <div style={{ fontSize: "11px", color: "#15803D", fontWeight: "600", marginBottom: "4px" }}>
              97.3%
            </div>
            <div style={{ height: "4px", backgroundColor: "#E2E8F0", borderRadius: "9999px", overflow: "hidden" }}>
              <div style={{ width: "97.3%", height: "100%", backgroundColor: "#10B981" }} />
            </div>
          </div>
        </div>

        {/* KPI 6: Pending Reports & Reported Incidents */}
        <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "10px" }}>
          {/* Pending Reports */}
          <div
            style={{
              backgroundColor: "#FFFFFF",
              borderRadius: "12px",
              padding: "10px 12px",
              border: "1px solid #E2E8F0",
              boxShadow: "0 1px 3px rgba(0,0,0,0.02)",
            }}
          >
            <div style={{ display: "flex", alignItems: "center", gap: "6px" }}>
              <div
                style={{
                  width: "28px",
                  height: "28px",
                  borderRadius: "6px",
                  backgroundColor: "#FEE2E2",
                  color: "#EF4444",
                  display: "flex",
                  alignItems: "center",
                  justifyContent: "center",
                }}
              >
                <Clock style={{ width: "16px", height: "16px" }} />
              </div>
              <div style={{ fontSize: "18px", fontWeight: "800", color: "#0F172A" }}>14</div>
            </div>
            <div style={{ fontSize: "10px", color: "#64748B", marginTop: "4px" }}>Pending Reports</div>
            <div style={{ fontSize: "10px", color: "#EF4444", fontWeight: "700", marginTop: "2px" }}>2.7%</div>
          </div>

          {/* Reported Incidents */}
          <div
            style={{
              backgroundColor: "#FFFFFF",
              borderRadius: "12px",
              padding: "10px 12px",
              border: "1px solid #E2E8F0",
              boxShadow: "0 1px 3px rgba(0,0,0,0.02)",
            }}
          >
            <div style={{ display: "flex", alignItems: "center", gap: "6px" }}>
              <div
                style={{
                  width: "28px",
                  height: "28px",
                  borderRadius: "6px",
                  backgroundColor: "#FEE2E2",
                  color: "#EF4444",
                  display: "flex",
                  alignItems: "center",
                  justifyContent: "center",
                }}
              >
                <AlertTriangle style={{ width: "16px", height: "16px" }} />
              </div>
              <div style={{ fontSize: "18px", fontWeight: "800", color: "#0F172A" }}>8</div>
            </div>
            <div style={{ fontSize: "10px", color: "#64748B", marginTop: "4px" }}>Reported Incidents</div>
            <div style={{ fontSize: "9.5px", color: "#64748B", fontWeight: "600", marginTop: "2px" }}>
              <span style={{ color: "#16A34A" }}>3 Res</span> | <span style={{ color: "#EF4444" }}>5 Open</span>
            </div>
          </div>
        </div>
      </div>

      {/* ── TWO COLUMN MAIN LAYOUT ───────────────────────────────────────────── */}
      <div style={{ display: "grid", gridTemplateColumns: "2.3fr 1fr", gap: "20px" }}>
        {/* ── LEFT PANE: Booth Wise Live Status Table & Bottom 3 cards ───────── */}
        <div style={{ display: "flex", flexDirection: "column", gap: "20px" }}>
          {/* Booth Wise Live Status Card */}
          <div
            style={{
              backgroundColor: "#FFFFFF",
              borderRadius: "14px",
              padding: "18px 20px",
              border: "1px solid #E2E8F0",
              boxShadow: "0 1px 3px rgba(0,0,0,0.02)",
            }}
          >
            {/* Header with Export & Refresh */}
            <div
              style={{
                display: "flex",
                alignItems: "center",
                justifyContent: "space-between",
                marginBottom: "14px",
              }}
            >
              <h2 style={{ fontSize: "16px", fontWeight: "800", color: "#0F172A", margin: 0 }}>
                Booth Wise Live Status
              </h2>
              <div style={{ display: "flex", alignItems: "center", gap: "8px" }}>
                <button
                  style={{
                    backgroundColor: "#FFFFFF",
                    color: "#0284C7",
                    border: "1px solid #BAE6FD",
                    borderRadius: "6px",
                    padding: "6px 12px",
                    fontSize: "12px",
                    fontWeight: "600",
                    cursor: "pointer",
                    display: "flex",
                    alignItems: "center",
                    gap: "5px",
                  }}
                >
                  <Download style={{ width: "13px", height: "13px" }} />
                  <span>Export</span>
                </button>
                <button
                  style={{
                    backgroundColor: "#0284C7",
                    color: "#FFFFFF",
                    border: "none",
                    borderRadius: "6px",
                    padding: "6px 14px",
                    fontSize: "12px",
                    fontWeight: "600",
                    cursor: "pointer",
                    display: "flex",
                    alignItems: "center",
                    gap: "5px",
                  }}
                >
                  <RefreshCw style={{ width: "13px", height: "13px" }} />
                  <span>Refresh</span>
                </button>
              </div>
            </div>

            {/* Filter controls bar */}
            <div
              style={{
                display: "flex",
                alignItems: "center",
                gap: "10px",
                flexWrap: "wrap",
                marginBottom: "16px",
              }}
            >
              {/* Search box */}
              <div style={{ position: "relative", flex: 1, minWidth: "200px" }}>
                <Search
                  style={{
                    position: "absolute",
                    left: "10px",
                    top: "50%",
                    transform: "translateY(-50%)",
                    width: "14px",
                    height: "14px",
                    color: "#94A3B8",
                  }}
                />
                <input
                  type="text"
                  placeholder="Search booth no, polling station or area..."
                  value={searchTerm}
                  onChange={(e) => setSearchTerm(e.target.value)}
                  style={{
                    width: "100%",
                    boxSizing: "border-box",
                    padding: "7px 12px 7px 32px",
                    fontSize: "12px",
                    border: "1px solid #E2E8F0",
                    borderRadius: "8px",
                    outline: "none",
                  }}
                />
              </div>

              {/* All Zones Dropdown */}
              <select
                value={selectedZone}
                onChange={(e) => setSelectedZone(e.target.value)}
                style={{
                  padding: "7px 10px",
                  fontSize: "12px",
                  border: "1px solid #E2E8F0",
                  borderRadius: "8px",
                  backgroundColor: "#FFFFFF",
                  color: "#475569",
                  outline: "none",
                  cursor: "pointer",
                }}
              >
                <option>All Zones</option>
                <option>Zone 1</option>
                <option>Zone 2</option>
                <option>Zone 3</option>
                <option>Zone 4</option>
                <option>Zone 5</option>
              </select>

              {/* All Status Dropdown */}
              <select
                value={selectedStatus}
                onChange={(e) => setSelectedStatus(e.target.value)}
                style={{
                  padding: "7px 10px",
                  fontSize: "12px",
                  border: "1px solid #E2E8F0",
                  borderRadius: "8px",
                  backgroundColor: "#FFFFFF",
                  color: "#475569",
                  outline: "none",
                  cursor: "pointer",
                }}
              >
                <option>All Status</option>
                <option>Lead</option>
                <option>Close Fight</option>
                <option>Trailing</option>
                <option>Not Reported</option>
              </select>

              {/* Sort by Dropdown */}
              <select
                value={sortOption}
                onChange={(e) => setSortOption(e.target.value)}
                style={{
                  padding: "7px 10px",
                  fontSize: "12px",
                  border: "1px solid #E2E8F0",
                  borderRadius: "8px",
                  backgroundColor: "#FFFFFF",
                  color: "#475569",
                  outline: "none",
                  cursor: "pointer",
                }}
              >
                <option>Sort by: Turnout %</option>
                <option>Sort by: Booth No</option>
                <option>Sort by: Votes Cast</option>
              </select>
            </div>

            {/* Table */}
            <div style={{ overflowX: "auto" }}>
              <table style={{ width: "100%", borderCollapse: "collapse", fontSize: "12px" }}>
                <thead>
                  <tr style={{ color: "#64748B", borderBottom: "1px solid #E2E8F0", fontSize: "11px" }}>
                    <th style={{ textAlign: "left", padding: "8px 6px 8px 0" }}>#</th>
                    <th style={{ textAlign: "left", padding: "8px 6px" }}>Booth No.</th>
                    <th style={{ textAlign: "left", padding: "8px 8px" }}>Polling Station / Area</th>
                    <th style={{ textAlign: "left", padding: "8px 6px" }}>Electors (M/F/O)</th>
                    <th style={{ textAlign: "left", padding: "8px 6px" }}>Votes Cast (M/F/O)</th>
                    <th style={{ textAlign: "left", padding: "8px 8px" }}>Turnout %</th>
                    <th style={{ textAlign: "left", padding: "8px 6px" }}>Remaining</th>
                    <th style={{ textAlign: "left", padding: "8px 8px" }}>Our Booth Status</th>
                    <th style={{ textAlign: "left", padding: "8px 6px" }}>Last Update</th>
                    <th style={{ textAlign: "center", padding: "8px 6px" }}>Incidents</th>
                    <th style={{ textAlign: "center", padding: "8px 0 8px 6px" }}>Action</th>
                  </tr>
                </thead>
                <tbody>
                  {filteredBooths.map((row) => {
                    const isLead = row.statusType === "lead";
                    const isClose = row.statusType === "close";
                    const isTrailing = row.statusType === "trailing";

                    return (
                      <tr
                        key={row.id}
                        style={{
                          borderBottom: "1px solid #F1F5F9",
                          cursor: "pointer",
                          transition: "background-color 0.1s ease",
                        }}
                        onClick={() => handleOpenBooth(row)}
                        onMouseOver={(e) => (e.currentTarget.style.backgroundColor = "#F8FAFC")}
                        onMouseOut={(e) => (e.currentTarget.style.backgroundColor = "transparent")}
                      >
                        <td style={{ padding: "10px 6px 10px 0", color: "#64748B" }}>{row.id}</td>
                        <td style={{ padding: "10px 6px", fontWeight: "700", color: "#0F172A" }}>
                          {row.boothNo}
                        </td>
                        <td style={{ padding: "10px 8px", color: "#1E293B", fontWeight: "500" }}>
                          {row.station}
                        </td>
                        <td style={{ padding: "10px 6px" }}>
                          <div style={{ fontWeight: "700", color: "#0F172A" }}>{row.electors}</div>
                          {row.electorsSub && (
                            <div style={{ fontSize: "10px", color: "#64748B" }}>{row.electorsSub}</div>
                          )}
                        </td>
                        <td style={{ padding: "10px 6px" }}>
                          <div style={{ fontWeight: "700", color: "#0F172A" }}>{row.votesCast}</div>
                          {row.votesCastSub && (
                            <div style={{ fontSize: "10px", color: "#64748B" }}>{row.votesCastSub}</div>
                          )}
                        </td>
                        <td style={{ padding: "10px 8px", minWidth: "100px" }}>
                          <div style={{ fontWeight: "700", color: "#0F172A", marginBottom: "3px" }}>
                            {row.turnoutPct}
                          </div>
                          <div
                            style={{
                              height: "4px",
                              backgroundColor: "#E2E8F0",
                              borderRadius: "9999px",
                              overflow: "hidden",
                            }}
                          >
                            <div
                              style={{
                                width: `${row.turnoutVal}%`,
                                height: "100%",
                                backgroundColor: row.turnoutColor,
                              }}
                            />
                          </div>
                        </td>
                        <td style={{ padding: "10px 6px", color: "#475569" }}>{row.remaining}</td>
                        <td style={{ padding: "10px 8px" }}>
                          <span
                            style={{
                              backgroundColor: isLead
                                ? "#DCFCE7"
                                : isClose
                                ? "#E0F2FE"
                                : isTrailing
                                ? "#FFE4E6"
                                : "#F1F5F9",
                              color: isLead
                                ? "#15803D"
                                : isClose
                                ? "#0369A1"
                                : isTrailing
                                ? "#BE123C"
                                : "#64748B",
                              fontSize: "11px",
                              fontWeight: "700",
                              padding: "3px 8px",
                              borderRadius: "4px",
                              whiteSpace: "nowrap",
                            }}
                          >
                            {row.statusText}
                          </span>
                        </td>
                        <td style={{ padding: "10px 6px", color: "#64748B", whiteSpace: "nowrap" }}>
                          {row.lastUpdate}
                        </td>
                        <td style={{ padding: "10px 6px", textAlign: "center" }}>
                          {row.incidents !== "-" ? (
                            <span
                              style={{
                                width: "18px",
                                height: "18px",
                                borderRadius: "50%",
                                backgroundColor: "#EF4444",
                                color: "#FFFFFF",
                                fontSize: "10px",
                                fontWeight: "800",
                                display: "inline-flex",
                                alignItems: "center",
                                justifyContent: "center",
                              }}
                            >
                              {row.incidents}
                            </span>
                          ) : (
                            <span style={{ color: "#94A3B8" }}>-</span>
                          )}
                        </td>
                        <td style={{ padding: "10px 0 10px 6px", textAlign: "center" }}>
                          <button
                            onClick={(e) => {
                              e.stopPropagation();
                              handleOpenBooth(row);
                            }}
                            style={{
                              backgroundColor: "#FFFFFF",
                              color: "#0284C7",
                              border: "1px solid #BAE6FD",
                              borderRadius: "4px",
                              padding: "3px 12px",
                              fontSize: "11px",
                              fontWeight: "600",
                              cursor: "pointer",
                            }}
                          >
                            View
                          </button>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>

            {/* Pagination footer */}
            <div
              style={{
                display: "flex",
                flexWrap: "wrap",
                alignItems: "center",
                justifyContent: "space-between",
                gap: "12px",
                marginTop: "16px",
                fontSize: "12px",
                color: "#64748B",
              }}
            >
              <div>Showing 1 to 12 of 512 booths</div>

              <div style={{ display: "flex", alignItems: "center", gap: "4px" }}>
                <button
                  style={{
                    border: "1px solid #E2E8F0",
                    background: "#FFFFFF",
                    borderRadius: "4px",
                    width: "26px",
                    height: "26px",
                    cursor: "pointer",
                    display: "flex",
                    alignItems: "center",
                    justifyContent: "center",
                    color: "#64748B",
                  }}
                >
                  &lt;
                </button>
                <button
                  style={{
                    border: "none",
                    background: "#0284C7",
                    color: "#FFFFFF",
                    borderRadius: "4px",
                    width: "26px",
                    height: "26px",
                    fontWeight: "700",
                    cursor: "pointer",
                  }}
                >
                  1
                </button>
                {[2, 3, 4, 5].map((page) => (
                  <button
                    key={page}
                    style={{
                      border: "1px solid #E2E8F0",
                      background: "#FFFFFF",
                      borderRadius: "4px",
                      width: "26px",
                      height: "26px",
                      cursor: "pointer",
                      color: "#475569",
                    }}
                  >
                    {page}
                  </button>
                ))}
                <span>...</span>
                <button
                  style={{
                    border: "1px solid #E2E8F0",
                    background: "#FFFFFF",
                    borderRadius: "4px",
                    width: "26px",
                    height: "26px",
                    cursor: "pointer",
                    color: "#475569",
                  }}
                >
                  43
                </button>
                <button
                  style={{
                    border: "1px solid #E2E8F0",
                    background: "#FFFFFF",
                    borderRadius: "4px",
                    width: "26px",
                    height: "26px",
                    cursor: "pointer",
                    display: "flex",
                    alignItems: "center",
                    justifyContent: "center",
                    color: "#64748B",
                  }}
                >
                  &gt;
                </button>
              </div>

              <select
                style={{
                  padding: "4px 8px",
                  fontSize: "11px",
                  border: "1px solid #E2E8F0",
                  borderRadius: "6px",
                  backgroundColor: "#FFFFFF",
                  color: "#475569",
                  outline: "none",
                  cursor: "pointer",
                }}
              >
                <option>12 per page</option>
                <option>25 per page</option>
                <option>50 per page</option>
              </select>
            </div>
          </div>

          {/* ── BOTTOM 3 SUMMARY CARDS ─────────────────────────────────────── */}
          <div style={{ display: "grid", gridTemplateColumns: "repeat(3, 1fr)", gap: "16px" }}>
            {/* Card A: Recent Booth Updates */}
            <div
              style={{
                backgroundColor: "#FFFFFF",
                borderRadius: "12px",
                padding: "14px 16px",
                border: "1px solid #E2E8F0",
                boxShadow: "0 1px 3px rgba(0,0,0,0.02)",
              }}
            >
              <div
                style={{
                  display: "flex",
                  alignItems: "center",
                  justifyContent: "space-between",
                  marginBottom: "10px",
                }}
              >
                <h3 style={{ margin: 0, fontSize: "13px", fontWeight: "700" }}>Recent Booth Updates</h3>
                <span style={{ fontSize: "11px", color: "#0284C7", fontWeight: "600", cursor: "pointer" }}>
                  View All
                </span>
              </div>
              <table style={{ width: "100%", borderCollapse: "collapse", fontSize: "11px" }}>
                <thead>
                  <tr style={{ color: "#64748B", borderBottom: "1px solid #F1F5F9" }}>
                    <th style={{ textAlign: "left", padding: "4px 4px 4px 0" }}>Time</th>
                    <th style={{ textAlign: "left", padding: "4px" }}>Booth</th>
                    <th style={{ textAlign: "left", padding: "4px" }}>Turnout</th>
                    <th style={{ textAlign: "left", padding: "4px" }}>Status</th>
                    <th style={{ textAlign: "left", padding: "4px 0 4px 4px" }}>Reported By</th>
                  </tr>
                </thead>
                <tbody>
                  {RECENT_UPDATES.map((u, i) => (
                    <tr key={i} style={{ borderBottom: "1px solid #F8FAFC" }}>
                      <td style={{ padding: "6px 4px 6px 0", color: "#64748B" }}>{u.time}</td>
                      <td style={{ padding: "6px 4px", fontWeight: "700" }}>{u.booth}</td>
                      <td style={{ padding: "6px 4px", fontWeight: "600" }}>{u.turnout}</td>
                      <td style={{ padding: "6px 4px", color: "#16A34A", fontWeight: "600" }}>{u.status}</td>
                      <td style={{ padding: "6px 0 6px 4px", color: "#64748B" }}>{u.reportedBy}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            {/* Card B: Booths Needing Attention */}
            <div
              style={{
                backgroundColor: "#FFFFFF",
                borderRadius: "12px",
                padding: "14px 16px",
                border: "1px solid #E2E8F0",
                boxShadow: "0 1px 3px rgba(0,0,0,0.02)",
              }}
            >
              <div
                style={{
                  display: "flex",
                  alignItems: "center",
                  justifyContent: "space-between",
                  marginBottom: "10px",
                }}
              >
                <h3 style={{ margin: 0, fontSize: "13px", fontWeight: "700" }}>Booths Needing Attention</h3>
                <span style={{ fontSize: "11px", color: "#0284C7", fontWeight: "600", cursor: "pointer" }}>
                  View All
                </span>
              </div>
              <table style={{ width: "100%", borderCollapse: "collapse", fontSize: "11px" }}>
                <thead>
                  <tr style={{ color: "#64748B", borderBottom: "1px solid #F1F5F9" }}>
                    <th style={{ textAlign: "left", padding: "4px 4px 4px 0" }}>Booth</th>
                    <th style={{ textAlign: "left", padding: "4px" }}>Issue</th>
                    <th style={{ textAlign: "left", padding: "4px 0 4px 4px" }}>Time</th>
                  </tr>
                </thead>
                <tbody>
                  {BOOTHS_NEEDING_ATTENTION.map((b, i) => (
                    <tr key={i} style={{ borderBottom: "1px solid #F8FAFC" }}>
                      <td style={{ padding: "6px 4px 6px 0", fontWeight: "700" }}>{b.booth}</td>
                      <td style={{ padding: "6px 4px" }}>
                        <div style={{ display: "flex", alignItems: "center", gap: "4px", color: "#DC2626" }}>
                          <AlertTriangle style={{ width: "12px", height: "12px", flexShrink: 0 }} />
                          <span>{b.issue}</span>
                        </div>
                      </td>
                      <td style={{ padding: "6px 0 6px 4px", color: "#64748B" }}>{b.time}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            {/* Card C: Latest Incidents */}
            <div
              style={{
                backgroundColor: "#FFFFFF",
                borderRadius: "12px",
                padding: "14px 16px",
                border: "1px solid #E2E8F0",
                boxShadow: "0 1px 3px rgba(0,0,0,0.02)",
              }}
            >
              <div
                style={{
                  display: "flex",
                  alignItems: "center",
                  justifyContent: "space-between",
                  marginBottom: "10px",
                }}
              >
                <h3 style={{ margin: 0, fontSize: "13px", fontWeight: "700" }}>Latest Incidents</h3>
                <span style={{ fontSize: "11px", color: "#0284C7", fontWeight: "600", cursor: "pointer" }}>
                  View All
                </span>
              </div>
              <table style={{ width: "100%", borderCollapse: "collapse", fontSize: "11px" }}>
                <thead>
                  <tr style={{ color: "#64748B", borderBottom: "1px solid #F1F5F9" }}>
                    <th style={{ textAlign: "left", padding: "4px 4px 4px 0" }}>Time</th>
                    <th style={{ textAlign: "left", padding: "4px" }}>Booth</th>
                    <th style={{ textAlign: "left", padding: "4px" }}>Type</th>
                    <th style={{ textAlign: "left", padding: "4px 0 4px 4px" }}>Status</th>
                  </tr>
                </thead>
                <tbody>
                  {LATEST_INCIDENTS.map((inc, i) => (
                    <tr key={i} style={{ borderBottom: "1px solid #F8FAFC" }}>
                      <td style={{ padding: "6px 4px 6px 0", color: "#64748B" }}>{inc.time}</td>
                      <td style={{ padding: "6px 4px", fontWeight: "700" }}>{inc.booth}</td>
                      <td style={{ padding: "6px 4px", color: "#334155" }}>{inc.type}</td>
                      <td style={{ padding: "6px 0 6px 4px" }}>
                        <div style={{ display: "flex", alignItems: "center", gap: "4px" }}>
                          <span
                            style={{
                              width: "6px",
                              height: "6px",
                              borderRadius: "50%",
                              backgroundColor: inc.status === "Open" ? "#EF4444" : "#10B981",
                            }}
                          />
                          <span
                            style={{
                              color: inc.status === "Open" ? "#DC2626" : "#15803D",
                              fontWeight: "600",
                            }}
                          >
                            {inc.status}
                          </span>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </div>

        {/* ── RIGHT PANE: 4 Visual Analytics Cards ───────────────────────────── */}
        <div style={{ display: "flex", flexDirection: "column", gap: "16px" }}>
          {/* Card 1: Turnout Progress */}
          <div
            style={{
              backgroundColor: "#FFFFFF",
              borderRadius: "14px",
              padding: "16px 18px",
              border: "1px solid #E2E8F0",
              boxShadow: "0 1px 3px rgba(0,0,0,0.02)",
            }}
          >
            <div
              style={{
                display: "flex",
                alignItems: "center",
                justifyContent: "space-between",
                marginBottom: "6px",
              }}
            >
              <h3 style={{ margin: 0, fontSize: "14px", fontWeight: "700" }}>Turnout Progress</h3>
              <span style={{ fontSize: "11px", color: "#0284C7", fontWeight: "600", cursor: "pointer" }}>
                View Chart
              </span>
            </div>
            {/* Legend */}
            <div style={{ display: "flex", alignItems: "center", gap: "12px", fontSize: "10.5px", marginBottom: "8px" }}>
              <div style={{ display: "flex", alignItems: "center", gap: "4px" }}>
                <span style={{ width: "7px", height: "7px", borderRadius: "50%", backgroundColor: "#0284C7" }} />
                <span style={{ color: "#64748B" }}>Turnout %</span>
              </div>
              <div style={{ display: "flex", alignItems: "center", gap: "4px" }}>
                <span style={{ color: "#94A3B8", fontWeight: "bold" }}>---</span>
                <span style={{ color: "#64748B" }}>Our Target %</span>
              </div>
            </div>
            <TurnoutLineChart />
          </div>

          {/* Card 2: Party Position (Booths Reporting) */}
          <div
            style={{
              backgroundColor: "#FFFFFF",
              borderRadius: "14px",
              padding: "16px 18px",
              border: "1px solid #E2E8F0",
              boxShadow: "0 1px 3px rgba(0,0,0,0.02)",
            }}
          >
            <div
              style={{
                display: "flex",
                alignItems: "center",
                justifyContent: "space-between",
                marginBottom: "12px",
              }}
            >
              <h3 style={{ margin: 0, fontSize: "14px", fontWeight: "700" }}>Party Position (Booths Reporting)</h3>
              <span style={{ fontSize: "11px", color: "#0284C7", fontWeight: "600", cursor: "pointer" }}>
                View Details
              </span>
            </div>

            {/* Horizontal Multi-colored bar */}
            <div
              style={{
                height: "12px",
                borderRadius: "4px",
                overflow: "hidden",
                display: "flex",
                width: "100%",
                marginBottom: "14px",
              }}
            >
              <div style={{ width: "42.6%", backgroundColor: "#0284C7" }} title="AAP: 42.6%" />
              <div style={{ width: "24.1%", backgroundColor: "#F59E0B" }} title="Akali Dal: 24.1%" />
              <div style={{ width: "18.7%", backgroundColor: "#10B981" }} title="Congress: 18.7%" />
              <div style={{ width: "9.8%", backgroundColor: "#F97316" }} title="BJP: 9.8%" />
              <div style={{ width: "4.8%", backgroundColor: "#8B5CF6" }} title="Others: 4.8%" />
            </div>

            {/* Party Tallies Grid */}
            <div style={{ display: "grid", gridTemplateColumns: "repeat(5, 1fr)", gap: "6px", textAlign: "center" }}>
              <div>
                <div style={{ display: "flex", alignItems: "center", justifyContent: "center", gap: "3px", fontSize: "10px", color: "#334155" }}>
                  <span style={{ width: "6px", height: "6px", borderRadius: "50%", backgroundColor: "#0284C7" }} />
                  <span>AAP</span>
                </div>
                <div style={{ fontSize: "12px", fontWeight: "800", color: "#0F172A", marginTop: "2px" }}>42.6%</div>
                <div style={{ fontSize: "10px", color: "#64748B" }}>212</div>
              </div>
              <div>
                <div style={{ display: "flex", alignItems: "center", justifyContent: "center", gap: "3px", fontSize: "10px", color: "#334155" }}>
                  <span style={{ width: "6px", height: "6px", borderRadius: "50%", backgroundColor: "#F59E0B" }} />
                  <span>Akali Dal</span>
                </div>
                <div style={{ fontSize: "12px", fontWeight: "800", color: "#0F172A", marginTop: "2px" }}>24.1%</div>
                <div style={{ fontSize: "10px", color: "#64748B" }}>120</div>
              </div>
              <div>
                <div style={{ display: "flex", alignItems: "center", justifyContent: "center", gap: "3px", fontSize: "10px", color: "#334155" }}>
                  <span style={{ width: "6px", height: "6px", borderRadius: "50%", backgroundColor: "#10B981" }} />
                  <span>Congress</span>
                </div>
                <div style={{ fontSize: "12px", fontWeight: "800", color: "#0F172A", marginTop: "2px" }}>18.7%</div>
                <div style={{ fontSize: "10px", color: "#64748B" }}>93</div>
              </div>
              <div>
                <div style={{ display: "flex", alignItems: "center", justifyContent: "center", gap: "3px", fontSize: "10px", color: "#334155" }}>
                  <span style={{ width: "6px", height: "6px", borderRadius: "50%", backgroundColor: "#F97316" }} />
                  <span>BJP</span>
                </div>
                <div style={{ fontSize: "12px", fontWeight: "800", color: "#0F172A", marginTop: "2px" }}>9.8%</div>
                <div style={{ fontSize: "10px", color: "#64748B" }}>49</div>
              </div>
              <div>
                <div style={{ display: "flex", alignItems: "center", justifyContent: "center", gap: "3px", fontSize: "10px", color: "#334155" }}>
                  <span style={{ width: "6px", height: "6px", borderRadius: "50%", backgroundColor: "#8B5CF6" }} />
                  <span>Others</span>
                </div>
                <div style={{ fontSize: "12px", fontWeight: "800", color: "#0F172A", marginTop: "2px" }}>4.8%</div>
                <div style={{ fontSize: "10px", color: "#64748B" }}>24</div>
              </div>
            </div>
          </div>

          {/* Card 3: Booth Reporting Status */}
          <div
            style={{
              backgroundColor: "#FFFFFF",
              borderRadius: "14px",
              padding: "16px 18px",
              border: "1px solid #E2E8F0",
              boxShadow: "0 1px 3px rgba(0,0,0,0.02)",
            }}
          >
            <h3 style={{ margin: "0 0 12px 0", fontSize: "14px", fontWeight: "700" }}>Booth Reporting Status</h3>
            <div style={{ display: "flex", alignItems: "center", justifyContent: "space-around" }}>
              <SvgDonut
                size={120}
                strokeWidth={18}
                data={[
                  { value: 498, color: "#10B981" },
                  { value: 14, color: "#EF4444" },
                ]}
                centerTitle="512"
                centerSub="Total Booths"
              />
              <div style={{ display: "flex", flexDirection: "column", gap: "10px", fontSize: "12px" }}>
                <div style={{ display: "flex", alignItems: "center", gap: "6px" }}>
                  <span style={{ width: "8px", height: "8px", borderRadius: "50%", backgroundColor: "#10B981" }} />
                  <span style={{ color: "#334155" }}>Reported</span>
                  <span style={{ fontWeight: "700", color: "#0F172A" }}>498 (97.3%)</span>
                </div>
                <div style={{ display: "flex", alignItems: "center", gap: "6px" }}>
                  <span style={{ width: "8px", height: "8px", borderRadius: "50%", backgroundColor: "#EF4444" }} />
                  <span style={{ color: "#334155" }}>Pending</span>
                  <span style={{ fontWeight: "700", color: "#0F172A" }}>14 (2.7%)</span>
                </div>
              </div>
            </div>
          </div>

          {/* Card 4: Zone Wise Turnout */}
          <div
            style={{
              backgroundColor: "#FFFFFF",
              borderRadius: "14px",
              padding: "16px 18px",
              border: "1px solid #E2E8F0",
              boxShadow: "0 1px 3px rgba(0,0,0,0.02)",
            }}
          >
            <div
              style={{
                display: "flex",
                alignItems: "center",
                justifyContent: "space-between",
                marginBottom: "12px",
              }}
            >
              <h3 style={{ margin: 0, fontSize: "14px", fontWeight: "700" }}>Zone Wise Turnout</h3>
              <span style={{ fontSize: "11px", color: "#0284C7", fontWeight: "600", cursor: "pointer" }}>
                View All
              </span>
            </div>
            <div style={{ display: "flex", flexDirection: "column", gap: "10px" }}>
              {ZONE_WISE_TURNOUT.map((z) => (
                <div key={z.zone} style={{ display: "flex", alignItems: "center", gap: "10px", fontSize: "12px" }}>
                  <span style={{ width: "50px", color: "#334155", fontWeight: "500", flexShrink: 0 }}>
                    {z.zone}
                  </span>
                  <div style={{ flex: 1, height: "8px", backgroundColor: "#E2E8F0", borderRadius: "9999px", overflow: "hidden" }}>
                    <div style={{ width: `${z.pct}%`, height: "100%", backgroundColor: z.color }} />
                  </div>
                  <span style={{ width: "42px", textAlign: "right", fontWeight: "700", color: "#0F172A", flexShrink: 0 }}>
                    {z.turnout}
                  </span>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
