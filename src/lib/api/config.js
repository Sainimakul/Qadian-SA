// Always call the API on localhost since frontend and backend are on the same machine.
// Using window.location.hostname would break when accessed from another device on the LAN.
export const BASE_URL        = process.env.NEXT_PUBLIC_API_URL || "http://localhost:5008";
export const REQUEST_TIMEOUT = 15000;
// File uploads (APK builds, bulk imports, images) can take minutes over the network.
export const UPLOAD_TIMEOUT  = 15 * 60 * 1000; // 15 minutes
