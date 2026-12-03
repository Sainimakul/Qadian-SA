"use client";

import React, { useState, useRef, useEffect } from "react";
import { createPortal } from "react-dom";
import { Search, ChevronDown, X } from "lucide-react";

/**
 * Searchable dropdown that portals its list into document.body so it is
 * never clipped by overflow:hidden on parent cards or modals.
 */
export default function SearchableSelect({
  options = [],
  value = "",
  onChange,
  placeholder = "Select…",
  searchPlaceholder = "Search…",
  height = 36,
  minWidth = 160,
  maxWidth,
  style = {},
  direction = "auto", // "auto" | "up" | "down"
}) {
  const [open,      setOpen]      = useState(false);
  const [query,     setQuery]     = useState("");
  const [dropRect,  setDropRect]  = useState(null);
  const [mounted,   setMounted]   = useState(false);

  const triggerRef = useRef(null);
  const dropRef    = useRef(null);
  const searchRef  = useRef(null);

  // Hydration guard — portals need the browser DOM
  useEffect(() => { setMounted(true); }, []);

  const selected = options.find(o => String(o.value) === String(value));
  const filtered = query.trim()
    ? options.filter(o => o.label.toLowerCase().includes(query.toLowerCase()))
    : options;

  const openDrop = () => {
    if (!triggerRef.current) return;
    setDropRect(triggerRef.current.getBoundingClientRect());
    setOpen(true);
  };

  const closeDrop = () => {
    setOpen(false);
    setQuery("");
  };

  const select = (val) => {
    onChange(val);
    closeDrop();
  };

  // Auto-focus search when opening
  useEffect(() => {
    if (open) setTimeout(() => searchRef.current?.focus(), 40);
  }, [open]);

  // Outside-click + scroll / resize handlers
  useEffect(() => {
    if (!open) return;

    const onMouseDown = (e) => {
      const insideTrigger = triggerRef.current?.contains(e.target);
      const insideDrop    = dropRef.current?.contains(e.target);
      if (!insideTrigger && !insideDrop) closeDrop();
    };

    const onScroll = () => {
      if (triggerRef.current) setDropRect(triggerRef.current.getBoundingClientRect());
    };

    document.addEventListener("mousedown", onMouseDown);
    window.addEventListener("scroll",      onScroll, true);
    window.addEventListener("resize",      onScroll);

    return () => {
      document.removeEventListener("mousedown", onMouseDown);
      window.removeEventListener("scroll",      onScroll, true);
      window.removeEventListener("resize",      onScroll);
    };
  }, [open]);

  const viewportHeight = typeof window !== "undefined" ? window.innerHeight : 800;
  const viewportWidth  = typeof window !== "undefined" ? window.innerWidth  : 1200;

  // Space relative to viewport
  const spaceBelowViewport = dropRect ? viewportHeight - dropRect.bottom : 300;
  const spaceAboveViewport = dropRect ? dropRect.top : 300;

  // Space relative to any parent scroll container or modal
  let containerBottom = viewportHeight;
  let containerTop = 0;
  if (triggerRef.current && typeof window !== "undefined") {
    let el = triggerRef.current.parentElement;
    while (el && el !== document.body) {
      const computed = window.getComputedStyle(el);
      const isScroll = computed.overflowY === "auto" || computed.overflowY === "scroll";
      const isFixed = computed.position === "fixed";
      if (isScroll || isFixed) {
        const rect = el.getBoundingClientRect();
        containerBottom = Math.min(containerBottom, rect.bottom);
        containerTop = Math.max(containerTop, rect.top);
        break;
      }
      el = el.parentElement;
    }
  }

  const spaceBelow = dropRect ? Math.min(spaceBelowViewport, containerBottom - dropRect.bottom) : 300;
  const spaceAbove = dropRect ? Math.min(spaceAboveViewport, dropRect.top - containerTop) : 300;

  const openUpwards = direction === "up" || (
    direction !== "down" && (
      (spaceBelow < 240 && spaceAbove > spaceBelow) ||
      spaceBelow < 150
    )
  );

  const maxDropHeight = openUpwards
    ? Math.min(260, Math.max(130, Math.min(spaceAboveViewport - 12, spaceAbove - 6)))
    : Math.min(260, Math.max(130, Math.min(spaceBelowViewport - 12, spaceBelow - 6)));

  const portal = mounted && open && dropRect ? createPortal(
    <div
      ref={dropRef}
      style={{
        position:  "fixed",
        ...(openUpwards
          ? { bottom: `${viewportHeight - dropRect.top + 4}px` }
          : { top: `${dropRect.bottom + 4}px` }),
        left:      `${Math.max(8, Math.min(dropRect.left, viewportWidth - Math.max(dropRect.width, 200) - 8))}px`,
        width:     `${Math.max(dropRect.width, 200)}px`,
        maxWidth:  "calc(100vw - 16px)",
        maxHeight: `${maxDropHeight}px`,
        display:   "flex",
        flexDirection: "column",
        background:"#fff",
        border:    "1px solid #E4E7EC",
        borderRadius: "10px",
        boxShadow: openUpwards ? "0 -8px 28px rgba(0,0,0,0.15)" : "0 8px 28px rgba(0,0,0,0.15)",
        zIndex:    99999,
        overflow:  "hidden",
      }}
    >
      {/* Search */}
      <div style={{ padding: "8px", borderBottom: "1px solid #F2F4F7", flexShrink: 0 }}>
        <div style={{ position: "relative" }}>
          <Search style={{ position: "absolute", left: "8px", top: "50%", transform: "translateY(-50%)", width: "12px", height: "12px", color: "#98A2B3", pointerEvents: "none" }} />
          <input
            ref={searchRef}
            value={query}
            onChange={e => setQuery(e.target.value)}
            placeholder={searchPlaceholder}
            onKeyDown={e => e.key === "Escape" && closeDrop()}
            style={{ width: "100%", height: "30px", border: "1px solid #E4E7EC", borderRadius: "6px", paddingLeft: "28px", paddingRight: "8px", fontSize: "12px", outline: "none", boxSizing: "border-box", color: "#344054" }}
          />
        </div>
      </div>

      {/* List */}
      <div style={{ flex: 1, minHeight: 0, overflowY: "auto" }}>
        {filtered.length === 0 ? (
          <div style={{ padding: "16px 12px", textAlign: "center", fontSize: "12px", color: "#98A2B3" }}>No results</div>
        ) : filtered.map(o => {
          const isSel = String(o.value) === String(value);
          return (
            <div
              key={o.value}
              onMouseDown={e => { e.preventDefault(); select(o.value); }}
              style={{ padding: "9px 12px", fontSize: "13px", cursor: "pointer", color: isSel ? "#021A32" : "#344054", background: isSel ? "#EFF8FF" : "#fff", fontWeight: isSel ? "600" : "400", borderBottom: "1px solid #F9FAFB" }}
              onMouseEnter={e => { if (!isSel) e.currentTarget.style.background = "#F9FAFB"; }}
              onMouseLeave={e => { if (!isSel) e.currentTarget.style.background = "#fff"; }}
            >
              {o.label}
            </div>
          );
        })}
      </div>
    </div>,
    document.body
  ) : null;

  return (
    <div
      ref={triggerRef}
      style={{
        position: "relative",
        display:  "inline-flex",
        minWidth: `${minWidth}px`,
        ...(maxWidth ? { maxWidth: `${maxWidth}px` } : {}),
        ...style,
      }}
    >
      {/* Trigger */}
      <div
        onClick={open ? closeDrop : openDrop}
        style={{
          display:     "flex",
          alignItems:  "center",
          width:       "100%",
          height:      `${height}px`,
          border:      "1px solid #E4E7EC",
          borderRadius:"8px",
          padding:     "0 30px 0 10px",
          fontSize:    "13px",
          color:       selected ? "#344054" : "#98A2B3",
          background:  "#fff",
          cursor:      "pointer",
          userSelect:  "none",
          boxSizing:   "border-box",
          position:    "relative",
        }}
      >
        <span style={{ flex: 1, overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>
          {selected ? selected.label : placeholder}
        </span>
        <div style={{ position: "absolute", right: "6px", top: "50%", transform: "translateY(-50%)", display: "flex", alignItems: "center", gap: "2px" }}>
          {value && (
            <span
              onMouseDown={e => { e.stopPropagation(); onChange(""); setOpen(false); }}
              style={{ cursor: "pointer", color: "#98A2B3", lineHeight: 0, padding: "2px" }}
            >
              <X style={{ width: "11px", height: "11px" }} />
            </span>
          )}
          <ChevronDown style={{ width: "13px", height: "13px", color: "#98A2B3", transform: open ? "rotate(180deg)" : "none", transition: "transform 0.15s" }} />
        </div>
      </div>

      {portal}
    </div>
  );
}
