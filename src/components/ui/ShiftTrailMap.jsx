"use client";

import { useEffect, useRef, useState } from "react";

// Leaflet must not run during SSR — this component is always loaded with `ssr: false`
export default function ShiftTrailMap({ trail = [], visits = [], height = 480 }) {
  const mapRef       = useRef(null);  // DOM node
  const leafRef      = useRef(null);  // L namespace
  const mapInst      = useRef(null);  // Leaflet map instance (created once)
  const layerGroup   = useRef(null);  // LayerGroup for all dynamic layers
  const boundsSetRef = useRef(false); // fit bounds only on first data render
  const [mapReady, setMapReady] = useState(false);

  // ── create map once on mount ───────────────────────────────────────────────
  useEffect(() => {
    if (!mapRef.current) return;
    let cancelled = false;

    import("leaflet").then((L) => {
      if (cancelled || !mapRef.current) return;

      const Lf = leafRef.current = L.default ?? L;

      if (!document.querySelector("#leaflet-css")) {
        const link = document.createElement("link");
        link.id   = "leaflet-css";
        link.rel  = "stylesheet";
        link.href = "https://unpkg.com/leaflet@1.9.4/dist/leaflet.css";
        document.head.appendChild(link);
      }

      delete Lf.Icon.Default.prototype._getIconUrl;
      Lf.Icon.Default.mergeOptions({
        iconRetinaUrl: "https://unpkg.com/leaflet@1.9.4/dist/images/marker-icon-2x.png",
        iconUrl:       "https://unpkg.com/leaflet@1.9.4/dist/images/marker-icon.png",
        shadowUrl:     "https://unpkg.com/leaflet@1.9.4/dist/images/marker-shadow.png",
      });

      const map = Lf.map(mapRef.current, { zoomControl: true, scrollWheelZoom: true });
      mapInst.current = map;

      Lf.tileLayer("https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png", {
        attribution: "© OpenStreetMap contributors",
        maxZoom: 19,
      }).addTo(map);

      layerGroup.current = Lf.layerGroup().addTo(map);
      setMapReady(true);
    });

    return () => {
      cancelled = true;
      boundsSetRef.current = false;
      setMapReady(false);
      if (mapInst.current) {
        try { mapInst.current.remove(); } catch { /* already removed */ }
        mapInst.current  = null;
        layerGroup.current = null;
      }
    };
  }, []); // intentionally empty — map is created once per mount

  // ── update markers/polyline whenever data changes ──────────────────────────
  // The map itself is never recreated — only the layer contents are swapped.
  useEffect(() => {
    const map = mapInst.current;
    const Lf  = leafRef.current;
    const lg  = layerGroup.current;
    if (!map || !Lf || !lg) return;

    lg.clearLayers();

    const validTrail  = trail.filter(p => p.latitude  != null && p.longitude != null);
    const validVisits = visits.filter(v => v.latitude != null && v.longitude != null);

    const allPoints = [
      ...validTrail.map(p  => [p.latitude,  p.longitude]),
      ...validVisits.map(v => [v.latitude,  v.longitude]),
    ];
    if (!allPoints.length) return;

    // polyline
    if (validTrail.length > 1) {
      Lf.polyline(validTrail.map(p => [p.latitude, p.longitude]), {
        color: "#2563EB", weight: 3, opacity: 0.8,
      }).addTo(lg);
    }

    // start marker (green S)
    if (validTrail.length > 0) {
      const start     = validTrail[0];
      const startIcon = Lf.divIcon({
        className: "",
        html: `<div style="width:28px;height:28px;border-radius:50%;background:#027A48;border:3px solid #fff;box-shadow:0 2px 6px rgba(0,0,0,.35);display:flex;align-items:center;justify-content:center;color:#fff;font-size:13px;font-weight:700;">S</div>`,
        iconSize: [28, 28], iconAnchor: [14, 14],
      });
      Lf.marker([start.latitude, start.longitude], { icon: startIcon })
        .addTo(lg)
        .bindPopup(`<b>Shift started</b><br>${new Date(start.recordedAt).toLocaleTimeString([], { timeStyle: "short" })}`);
    }

    // current position marker (blue pulse)
    if (validTrail.length > 0) {
      const last    = validTrail[validTrail.length - 1];
      const nowIcon = Lf.divIcon({
        className: "",
        html: `<div style="width:16px;height:16px;border-radius:50%;background:#2563EB;border:3px solid #fff;box-shadow:0 0 0 4px rgba(37,99,235,.25);"></div>`,
        iconSize: [16, 16], iconAnchor: [8, 8],
      });
      Lf.marker([last.latitude, last.longitude], { icon: nowIcon })
        .addTo(lg)
        .bindPopup(`<b>Last seen</b><br>${new Date(last.recordedAt).toLocaleTimeString([], { timeStyle: "short" })}${last.accuracy ? `<br>±${Math.round(last.accuracy)}m` : ""}`);
    }

    // field-visit markers (red numbered)
    validVisits.forEach((v, i) => {
      const visitIcon = Lf.divIcon({
        className: "",
        html: `<div style="width:24px;height:24px;border-radius:50%;background:#D92D20;border:3px solid #fff;box-shadow:0 2px 6px rgba(0,0,0,.35);display:flex;align-items:center;justify-content:center;color:#fff;font-size:11px;font-weight:700;">${i + 1}</div>`,
        iconSize: [24, 24], iconAnchor: [12, 12],
      });
      const boothLabel = v.booth ? (v.booth.name || `Booth ${v.booth.boothNumber}`) : "Field visit";
      Lf.marker([v.latitude, v.longitude], { icon: visitIcon })
        .addTo(lg)
        .bindPopup(`<b>Visit #${i + 1}</b><br>${boothLabel}<br>${new Date(v.timestamp).toLocaleTimeString([], { timeStyle: "short" })}`);
    });

    // fit bounds only on first render — don't disrupt the user's pan/zoom after that
    if (!boundsSetRef.current) {
      try {
        map.invalidateSize();
        const bounds = Lf.latLngBounds(allPoints);
        if (bounds.isValid()) {
          map.fitBounds(bounds, { padding: [32, 32] });
          boundsSetRef.current = true;
        }
      } catch { /* invalid bounds — skip */ }
    } else {
      try { map.invalidateSize(); } catch {}
    }
  }, [trail, visits, mapReady]);

  return (
    <div style={{ position: "relative", width: "100%", height }}>
      <div ref={mapRef} style={{ width: "100%", height: "100%" }} />

      {/* legend */}
      <div style={{
        position: "absolute", bottom: 24, left: 10, zIndex: 1000,
        background: "rgba(255,255,255,.92)", borderRadius: 8, padding: "8px 12px",
        fontSize: 12, color: "#344054", boxShadow: "0 1px 6px rgba(0,0,0,.15)",
        display: "flex", flexDirection: "column", gap: 5,
      }}>
        <LegendItem color="#027A48" label="Start" />
        <LegendItem color="#2563EB" label="Current position" isLine />
        <LegendItem color="#D92D20" label="Field visit" />
      </div>
    </div>
  );
}

function LegendItem({ color, label, isLine }) {
  return (
    <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
      {isLine ? (
        <svg width={20} height={12}>
          <line x1={0} y1={6} x2={20} y2={6} stroke={color} strokeWidth={3} />
          <circle cx={10} cy={6} r={4} fill={color} />
        </svg>
      ) : (
        <div style={{ width: 14, height: 14, borderRadius: "50%", background: color, border: "2px solid #fff", boxShadow: "0 0 0 1px " + color }} />
      )}
      <span>{label}</span>
    </div>
  );
}
