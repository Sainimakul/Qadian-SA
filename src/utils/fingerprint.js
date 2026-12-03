/**
 * Generates a privacy-preserving client-side device fingerprint hash (SHA-256)
 * to prevent duplicate ballot/survey stuffing without requiring user authentication.
 */
export async function getDeviceFingerprint() {
  if (typeof window === "undefined") return "server-side";

  try {
    // 1. Gather device & browser entropy components
    const components = [
      navigator.userAgent || "",
      navigator.language || "",
      screen.width || 0,
      screen.height || 0,
      screen.colorDepth || 0,
      new Date().getTimezoneOffset(),
      Intl.DateTimeFormat().resolvedOptions().timeZone || "",
    ];

    // 2. Add 2D Canvas rendering entropy
    try {
      const canvas = document.createElement("canvas");
      canvas.width = 200;
      canvas.height = 50;
      const ctx = canvas.getContext("2d");
      if (ctx) {
        ctx.textBaseline = "top";
        ctx.font = "14px 'Arial', sans-serif";
        ctx.textBaseline = "alphabetic";
        ctx.fillStyle = "#f60";
        ctx.fillRect(125, 1, 62, 20);
        ctx.fillStyle = "#069";
        ctx.fillText("QadianConstituency,2026", 2, 15);
        ctx.fillStyle = "rgba(102, 204, 0, 0.7)";
        ctx.fillText("QadianConstituency,2026", 4, 17);
        components.push(canvas.toDataURL());
      }
    } catch (_) {
      // Ignore canvas errors
    }

    const rawString = components.join("###");

    // 3. Hash components via SubtleCrypto SHA-256
    if (window.crypto && window.crypto.subtle) {
      const encoder = new TextEncoder();
      const data = encoder.encode(rawString);
      const hashBuffer = await window.crypto.subtle.digest("SHA-256", data);
      const hashArray = Array.from(new Uint8Array(hashBuffer));
      const hashHex = hashArray.map((b) => b.toString(16).padStart(2, "0")).join("");
      return hashHex;
    }

    // Fallback: localStorage persistent device ID
    let fallbackId = localStorage.getItem("_survey_fp_id");
    if (!fallbackId) {
      fallbackId = `fp_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;
      localStorage.setItem("_survey_fp_id", fallbackId);
    }
    return fallbackId;
  } catch (err) {
    console.warn("Fingerprint calculation error:", err);
    return `fp_err_${Math.random().toString(36).substr(2, 8)}`;
  }
}
