// ============================================================
//  THEME — Edit this file to change the entire app appearance
//  Source: Qadian / Design Foundation v0.1
// ============================================================

import { CONSTITUENCY } from "@/config/constituency";

const theme = {

  // ── Brand ────────────────────────────────────────────────
  name:      CONSTITUENCY.en.fullName,
  title:     CONSTITUENCY.en.managementTitle,
  subtitle:  "Administration & Operations Portal",
  tagline:   CONSTITUENCY.en.tagline,
  badge:     "SuperAdmin",
  logo: {
    image:      "/logo.jpeg",
    imageLight: "/logo.jpeg",
    icon:       "Landmark",
    text:       CONSTITUENCY.en.name,
    mark:       "QC",
  },

  // ── Colors ───────────────────────────────────────────────
  colors: {
    // Primary
    primary:             "#021A32",   // Deep Navy
    primaryHover:        "#125649",   // Dark Green hover
    primaryLight:        "#E8F4F0",   // Mint tint
    primaryForeground:   "#FFFFFF",

    // Secondary
    secondary:           "#125649",
    secondaryHover:      "#0D3F35",
    secondaryLight:      "#E8F4F0",
    secondaryForeground: "#FFFFFF",

    // Accent
    accent:              "#175CD3",   // Information Blue
    accentHover:         "#1348A8",
    accentLight:         "#EFF4FF",

    // Page background & text
    background:          "#F7F9FC",   // Main background
    foreground:          "#182230",   // Primary text

    // Cards / surfaces
    surface:             "#FFFFFF",
    surfaceHover:        "#F7F9FC",
    surfaceMuted:        "#F7F9FC",

    // Sidebar
    sidebar:             "#021A32",   // Same as primary
    sidebarHover:        "#0D2540",
    sidebarActive:       "#125649",
    sidebarText:         "#98A2B3",
    sidebarTextActive:   "#FFFFFF",
    sidebarBorder:       "#0D2540",

    // Header
    header:              "#FFFFFF",
    headerBorder:        "#E4E7EC",

    // Borders
    border:              "#E4E7EC",
    borderFocus:         "#175CD3",

    // Text
    textPrimary:         "#182230",   // Primary text
    textSecondary:       "#667085",   // Secondary text
    textMuted:           "#98A2B3",   // Muted text

    // Status
    success:             "#15803D",
    warning:             "#B7791F",
    danger:              "#D92D20",
    info:                "#175CD3",
  },

  // ── Typography ───────────────────────────────────────────
  font: {
    sans:    "Inter, ui-sans-serif, system-ui, sans-serif",
    mono:    "ui-monospace, monospace",
    weight: {
      regular:   "400",
      semibold:  "600",
      bold:      "700",
    },
    size: {
      supporting: "0.75rem",    // 12px — context and metadata
      body:       "0.875rem",   // 14px — service information
      card:       "1.0625rem",  // 17px — card heading
      section:    "1.375rem",   // 22px — section heading
      page:       "1.875rem",   // 30px — page title
    },
  },

  // ── Spacing (8px rhythm) ─────────────────────────────────
  spacing: {
    "1": "4px",
    "2": "8px",
    "4": "16px",
    "6": "24px",
    "8": "32px",
    "12": "48px",
  },

  // ── Radius ───────────────────────────────────────────────
  radius: {
    sm:      "4px",
    md:      "8px",    // controls & buttons
    lg:      "12px",   // cards
    full:    "9999px", // badges
  },

  // ── Layout ───────────────────────────────────────────────
  layout: {
    sidebarWidth:  "250px",
    headerHeight:  "68px",
    desktopMax:    "1440px",
    mobileWidth:   "390px",
    mobileHeight:  "844px",
  },

  // ── Shadows ──────────────────────────────────────────────
  shadow: {
    sm:  "0 1px 2px 0 rgb(0 0 0 / 0.05)",
    md:  "0 4px 6px -1px rgb(0 0 0 / 0.07), 0 2px 4px -2px rgb(0 0 0 / 0.05)",
    lg:  "0 10px 15px -3px rgb(0 0 0 / 0.08), 0 4px 6px -4px rgb(0 0 0 / 0.05)",
  },

  // ── Status labels ────────────────────────────────────────
  statusColors: {
    new:                   "#175CD3",
    acknowledged:          "#667085",
    assigned:              "#667085",
    inProgress:            "#175CD3",
    awaitingExternalAgency:"#B7791F",
    resolved:              "#15803D",
    closed:                "#667085",
    reopened:              "#667085",
  },
};

export default theme;
