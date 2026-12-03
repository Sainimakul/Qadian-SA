"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useDispatch } from "react-redux";
import { loginSuccess } from "@/store/Slices/authSlice";
import { useTheme } from "@/context/ThemeContext";
import { useLanguage } from "@/context/LanguageContext";
import { ShieldCheck, MapPin, FileText, Lock, ChevronDown, Languages } from "lucide-react";
import { CONSTITUENCY } from "@/config/constituency";
import { tokenStorage } from "@/storage/tokenStorage";
import { authApi } from "@/lib/api";
import { toast } from "react-toastify";
import { getFirstPermittedRoute } from "@/services/sidebarConfig";

export default function LoginPage() {
  const router   = useRouter();
  const dispatch = useDispatch();
  const { theme } = useTheme();
  const { t, langCode, switchLanguage, languageList } = useLanguage();

  const [identifier, setIdentifier]     = useState("");
  const [password, setPassword]         = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading]           = useState(false);
  const [error, setError]               = useState("");
  const [langOpen, setLangOpen]         = useState(false);

  const currentLang = languageList?.find(l => l.code === langCode)?.label || "English";

  const handleSubmit = async (e) => {
    e.preventDefault();
    const id = identifier.trim();
    if (!id || !password.trim()) { setError("Please enter your email or user code and password."); return; }
    setLoading(true);
    setError("");

    const body = id.includes("@") ? { email: id, password } : { userCode: id, password };
    const res = await authApi.login(body);
    setLoading(false);

    if (!res.success) {
      setError(res.message || "Invalid credentials. Please try again.");
      return;
    }

    const { token, user } = res.data;

    if (user.role === "calling_team") {
      setError("Calling team members should use the Calling Team Portal. Redirecting...");
      setTimeout(() => router.push("/CallingTeam/login"), 1500);
      return;
    }

    if (!["superadmin", "super_manager", "manager", "volunteer"].includes(user.role)) {
      setError("Invalid role for this portal.");
      return;
    }

    const fullUser = {
      ...user,
      fullName: `${user.firstName} ${user.lastName}`.trim(),
    };
    tokenStorage.setToken(token);
    dispatch(loginSuccess({ token, user: fullUser }));
    toast.success(`Welcome back, ${user.firstName || "Admin"}!`);
    const destination = getFirstPermittedRoute(fullUser) || "/SuperAdmin/Dashboard";
    router.push(destination);
  };

  return (
    <>
      <style>{`
        .login-page {
          min-height: 100vh;
          display: flex;
          flex-direction: column;
          background: #FFFFFF;
          font-family: Inter, ui-sans-serif, system-ui, sans-serif;
        }
        .login-header {
          height: 60px;
          background: #FFFFFF;
          border-bottom: 1px solid #E4E7EC;
          display: flex;
          align-items: center;
          justify-content: space-between;
          padding: 0 28px;
          flex-shrink: 0;
          position: sticky;
          top: 0;
          z-index: 10;
        }
        .login-body {
          flex: 1;
          display: flex;
        }
        .login-left {
          width: 44%;
          background: #FFFFFF;
          padding: 72px 64px;
          display: flex;
          flex-direction: column;
          justify-content: space-between;
          border-right: 1px solid #E4E7EC;
        }
        .login-right {
          flex: 1;
          display: flex;
          align-items: center;
          justify-content: center;
          padding: 72px 64px;
          background: #F7F9FC;
        }
        .login-form-box {
          width: 100%;
          max-width: 440px;
        }
        .login-footer {
          background: #FFFFFF;
          border-top: 1px solid #E4E7EC;
          padding: 16px 28px;
          display: flex;
          justify-content: space-between;
          align-items: center;
          flex-shrink: 0;
          gap: 16px;
        }
        .login-footer-links {
          display: flex;
          gap: 24px;
        }
        /* ── Tablet (≤ 1024px) ── */
        @media (max-width: 1024px) {
          .login-left {
            width: 40%;
            padding: 48px 40px;
          }
          .login-right {
            padding: 48px 40px;
          }
        }
        /* ── Mobile (≤ 768px): hide left panel, full-width form ── */
        @media (max-width: 768px) {
          .login-left {
            display: none;
          }
          .login-right {
            padding: 40px 20px;
            background: #FFFFFF;
          }
          .login-header {
            padding: 0 20px;
          }
          .login-footer {
            flex-direction: column;
            align-items: flex-start;
            padding: 14px 20px;
            gap: 8px;
          }
          .login-footer-links {
            gap: 16px;
          }
        }
        /* ── Small mobile (≤ 480px) ── */
        @media (max-width: 480px) {
          .login-right {
            padding: 28px 16px;
          }
          .login-footer-links {
            flex-wrap: wrap;
            gap: 12px;
          }
        }
        .lang-option:hover { background: #F2F4F7 !important; }
        .field-input:focus  { border-color: #021A32 !important; outline: none; }
        .submit-btn:hover:not(:disabled) { background: #0D2540 !important; }
        .nav-link:hover { background: #F7F9FC !important; }
      `}</style>

      <div className="login-page">

        {/* ── Header ── */}
        <header className="login-header">
          <div style={{ display: "flex", alignItems: "center", gap: "10px" }}>
            <div style={{ width: "42px", height: "42px", borderRadius: "10px", overflow: "hidden", flexShrink: 0, backgroundColor: CONSTITUENCY.partyLogo ? "#FFFFFF" : "#E8A820" }}>
              <img src={CONSTITUENCY.partyLogo || theme?.logo?.image} alt={theme?.logo?.text || CONSTITUENCY.en.name} style={{ width: "100%", height: "100%", objectFit: "contain" }} onError={e => { e.currentTarget.style.display = "none"; }} />
            </div>
            <div>
              <div style={{ fontSize: "15px", fontWeight: "700", color: "#021A32", lineHeight: "1.1" }}>{theme?.logo?.text || CONSTITUENCY.en.name}</div>
              <div style={{ fontSize: "11px", color: "#667085", lineHeight: "1.2" }}>Constituency Management</div>
            </div>
          </div>

          <div style={{ display: "flex", alignItems: "center", gap: "20px" }}>
            <div style={{ position: "relative" }}>
              <button onClick={() => setLangOpen(!langOpen)} style={{ display: "flex", alignItems: "center", gap: "6px", fontSize: "14px", color: "#182230", background: "none", border: "none", cursor: "pointer", padding: "4px 0" }}>
                <Languages style={{ width: "16px", height: "16px", color: "#667085" }} />
                <span style={{ display: "none" }} className="lang-label-desktop">{currentLang}</span>
                <span style={{ display: "block" }}>{currentLang}</span>
                <ChevronDown style={{ width: "14px", height: "14px", color: "#667085" }} />
              </button>
              {langOpen && (
                <div style={{ position: "absolute", right: 0, top: "calc(100% + 6px)", backgroundColor: "#FFFFFF", border: "1px solid #E4E7EC", borderRadius: "8px", boxShadow: "0 4px 16px rgba(0,0,0,0.1)", zIndex: 50, minWidth: "140px", overflow: "hidden" }}>
                  {languageList?.map(l => (
                    <button key={l.code} className="lang-option" onClick={() => { switchLanguage(l.code); setLangOpen(false); }} style={{ display: "block", width: "100%", textAlign: "left", padding: "9px 16px", fontSize: "14px", color: "#182230", backgroundColor: langCode === l.code ? "#F2F4F7" : "transparent", fontWeight: langCode === l.code ? "600" : "400", border: "none", cursor: "pointer" }}>
                      {l.label}
                    </button>
                  ))}
                </div>
              )}
            </div>
          </div>
        </header>

        {/* ── Body ── */}
        <div className="login-body">

          {/* Left panel */}
          <div className="login-left">
            <div>
              <div style={{ display: "inline-flex", alignItems: "center", gap: "7px", fontSize: "11px", fontWeight: "600", letterSpacing: "0.05em", color: "#182230", textTransform: "uppercase", border: "1px solid #D0D5DD", padding: "5px 12px", borderRadius: "4px", marginBottom: "28px" }}>
                <span style={{ width: "7px", height: "7px", borderRadius: "50%", backgroundColor: "#021A32", flexShrink: 0 }} />
                {t("auth.authorizedStaff")}
              </div>

              <h1 style={{ fontSize: "clamp(24px, 3vw, 34px)", fontWeight: "700", color: "#021A32", lineHeight: "1.2", margin: "0 0 16px", letterSpacing: "-0.02em" }}>
                {t("auth.heroTitle")}
              </h1>
              <p style={{ fontSize: "15px", color: "#667085", lineHeight: "1.65", margin: "0 0 40px" }}>
                {t("auth.heroDesc")}
              </p>

              <div style={{ height: "1px", backgroundColor: "#E4E7EC", marginBottom: "40px" }} />

              <div style={{ display: "flex", flexDirection: "column", gap: "28px" }}>
                {[
                  { icon: ShieldCheck, title: t("auth.mfa"),        desc: t("auth.mfaDetail") },
                  { icon: MapPin,      title: t("auth.roleAccess"), desc: t("auth.roleDetail") },
                  { icon: FileText,    title: t("auth.accountable"),desc: t("auth.accountableDetail") },
                ].map(({ icon: Icon, title, desc }) => (
                  <div key={title} style={{ display: "flex", gap: "14px", alignItems: "flex-start" }}>
                    <div style={{ flexShrink: 0, width: "36px", height: "36px", borderRadius: "8px", border: "1px solid #E4E7EC", backgroundColor: "#FFFFFF", display: "flex", alignItems: "center", justifyContent: "center" }}>
                      <Icon style={{ width: "16px", height: "16px", color: "#667085" }} />
                    </div>
                    <div>
                      <div style={{ fontSize: "14px", fontWeight: "700", color: "#182230", marginBottom: "3px" }}>{title}</div>
                      <div style={{ fontSize: "13px", color: "#667085", lineHeight: "1.55" }}>{desc}</div>
                    </div>
                  </div>
                ))}
              </div>
            </div>

            <div style={{ marginTop: "56px" }}>
              <p style={{ fontSize: "13px", color: "#98A2B3", margin: "0 0 5px" }}>{t("auth.publicLink")}</p>
              <a href="#" style={{ fontSize: "14px", fontWeight: "700", color: "#182230", textDecoration: "none" }}>
                {t("auth.publicLinkBtn")} ↗
              </a>
              <p style={{ fontSize: "12px", color: "#98A2B3", margin: "4px 0 0" }}>{t("auth.publicLinkSub")}</p>
            </div>
          </div>

          {/* Right panel — form */}
          <div className="login-right">
            <div className="login-form-box">

              <div style={{ display: "flex", alignItems: "center", gap: "7px", fontSize: "11px", fontWeight: "700", letterSpacing: "0.08em", color: "#667085", textTransform: "uppercase", marginBottom: "20px" }}>
                <Lock style={{ width: "13px", height: "13px" }} />
                {t("auth.badge")}
              </div>

              <h2 style={{ fontSize: "clamp(24px, 4vw, 32px)", fontWeight: "700", color: "#021A32", margin: "0 0 8px", letterSpacing: "-0.02em" }}>
                {t("auth.signIn")}
              </h2>
              <p style={{ fontSize: "15px", color: "#667085", margin: "0 0 32px" }}>
                {t("auth.subtitle")}
              </p>

              {error && (
                <div style={{ padding: "10px 14px", borderRadius: "8px", backgroundColor: "#FEF2F2", border: "1px solid #FECACA", color: "#D92D20", fontSize: "13px", marginBottom: "20px" }}>
                  {error}
                </div>
              )}

              <form onSubmit={handleSubmit}>
                {/* Email or User Code */}
                <div style={{ marginBottom: "20px" }}>
                  <label style={{ display: "block", fontSize: "14px", fontWeight: "500", color: "#182230", marginBottom: "6px" }}>
                    {t("auth.emailOrCode")} · <span style={{ fontWeight: "400", color: "#667085" }}>{t("common.required")}</span>
                  </label>
                  <input
                    type="text" value={identifier} onChange={e => setIdentifier(e.target.value)}
                    placeholder={t("auth.emailOrCodePlaceholder")} required
                    className="field-input"
                    style={{ width: "100%", height: "44px", padding: "0 14px", fontSize: "14px", color: "#182230", backgroundColor: "#FFFFFF", border: "1px solid #D0D5DD", borderRadius: "8px", boxSizing: "border-box" }}
                  />
                </div>

                {/* Password */}
                <div style={{ marginBottom: "8px" }}>
                  <label style={{ display: "block", fontSize: "14px", fontWeight: "500", color: "#182230", marginBottom: "6px" }}>
                    {t("auth.password")} · <span style={{ fontWeight: "400", color: "#667085" }}>{t("common.required")}</span>
                  </label>
                  <div style={{ position: "relative" }}>
                    <input
                      type={showPassword ? "text" : "password"} value={password}
                      onChange={e => setPassword(e.target.value)}
                      placeholder={t("auth.passwordPlaceholder")} required
                      className="field-input"
                      style={{ width: "100%", height: "44px", padding: "0 60px 0 14px", fontSize: "14px", color: "#182230", backgroundColor: "#FFFFFF", border: "1px solid #D0D5DD", borderRadius: "8px", boxSizing: "border-box" }}
                    />
                    <button type="button" onClick={() => setShowPassword(!showPassword)} style={{ position: "absolute", right: "14px", top: "50%", transform: "translateY(-50%)", background: "none", border: "none", cursor: "pointer", fontSize: "13px", fontWeight: "600", color: "#667085", padding: 0 }}>
                      {showPassword ? t("auth.hide") : t("auth.show")}
                    </button>
                  </div>
                </div>

                <div style={{ textAlign: "right", marginBottom: "24px" }}>
                  <button type="button" style={{ fontSize: "14px", fontWeight: "600", color: "#182230", background: "none", border: "none", cursor: "pointer", padding: 0 }}>
                    {t("auth.forgotPassword")}
                  </button>
                </div>

                {/* MFA notice */}
                <div style={{ padding: "14px 16px", borderRadius: "8px", backgroundColor: "#FFFBF0", border: "1px solid #EDE0A8", display: "flex", gap: "12px", alignItems: "flex-start", marginBottom: "24px" }}>
                  <ShieldCheck style={{ width: "17px", height: "17px", color: "#182230", flexShrink: 0, marginTop: "1px" }} />
                  <div>
                    <div style={{ fontSize: "14px", fontWeight: "600", color: "#182230", marginBottom: "4px" }}>{t("auth.mfaNotice")}</div>
                    <div style={{ fontSize: "13px", color: "#667085", lineHeight: "1.5" }}>{t("auth.mfaDesc")}</div>
                  </div>
                </div>

                <button type="submit" disabled={loading} className="submit-btn" style={{ width: "100%", height: "48px", display: "flex", alignItems: "center", justifyContent: "center", gap: "8px", backgroundColor: "#021A32", color: "#FFFFFF", fontSize: "15px", fontWeight: "600", border: "none", borderRadius: "8px", cursor: loading ? "not-allowed" : "pointer", opacity: loading ? 0.75 : 1, marginBottom: "16px", transition: "background 0.15s" }}>
                  {loading ? t("common.loading") : <>→ &nbsp;{t("auth.signInBtn")}</>}
                </button>
              </form>

              <p style={{ fontSize: "13px", color: "#98A2B3", textAlign: "center", margin: "0 0 24px", lineHeight: "1.5" }}>
                {t("auth.securityNote")}
              </p>

              <div style={{ height: "1px", backgroundColor: "#E4E7EC", margin: "0 0 20px" }} />

              <p style={{ fontSize: "14px", color: "#667085", textAlign: "center", margin: "0 0 20px" }}>
                {t("auth.noAccess")}
              </p>

            </div>
          </div>
        </div>

        {/* ── Footer ── */}
        <footer className="login-footer">
          <span style={{ fontSize: "13px", color: "#98A2B3" }}>{t("footer.platform")}</span>
          <div className="login-footer-links">
            {["footer.privacy", "footer.accessibility", "footer.help"].map(k => (
              <a key={k} href="#" style={{ fontSize: "13px", color: "#667085", textDecoration: "none" }}>{t(k)}</a>
            ))}
          </div>
        </footer>
      </div>
    </>
  );
}
