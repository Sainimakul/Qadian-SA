"use client";

import React, { useState, useEffect } from "react";
import Link from "next/link";
import { useLanguage } from "@/context/LanguageContext";
import PublicLanguageSwitcher from "@/components/public/PublicLanguageSwitcher";
import { surveyBuilderApi } from "@/lib/api";
import { toast } from "react-toastify";
import { getDeviceFingerprint } from "@/utils/fingerprint";
import {
  CheckCircle2,
  AlertCircle,
  Upload,
  Star,
  ShieldCheck,
  Send,
  HelpCircle,
  X,
  FileText,
  Phone,
  User,
  Info,
} from "lucide-react";
import { CONSTITUENCY } from "@/config/constituency";

const UI_TRANSLATIONS = {
  en: {
    constituencyTitle: CONSTITUENCY.en.fullName,
    portalSubtitle: "Citizen Survey Portal",
    anonymousNote: "Anonymous & encrypted feedback. Takes ~3 minutes.",
    textPlaceholder: "Type your response...",
    numericPlaceholder: "Enter numeric value...",
    fileUploaded: "File uploaded successfully",
    fileUploadPrompt: "Click to take photo or upload document",
    fileUploadTypes: "JPEG, PNG, WebP or PDF (Max 10MB)",
    fileUploading: "Uploading...",
    consentFallback: "I consent to the collection and analytical processing of this survey response under the Constituency Data Protection & Citizen Privacy Guidelines.",
    requiredError: "This question is required",
    consentRequiredError: "Please acknowledge this consent checkbox to proceed",
    followUpTitle: "Request Follow-Up from MLA / Constituency Office (Optional)",
    followUpDesc: "Check this box if you would like our office to contact you regarding the feedback or issues submitted in this survey.",
    yourName: "Your Name",
    fullNamePlaceholder: "Full name",
    mobileNumber: "Mobile Number",
    mobilePlaceholder: "10-digit mobile number",
    submitBtn: "Submit Survey",
    submittingBtn: "Submitting Your Response...",
    loadingText: "Loading survey...",
    surveyUnavailable: "Survey Unavailable",
    surveyUnavailablePlatform: `${CONSTITUENCY.en.fullName} Citizen Intelligence Platform`,
    alreadySubmittedTitle: "Response Already Recorded",
    alreadySubmittedDesc: "Thank you! A response has already been submitted for this survey from this device. To prevent duplicate submissions, each citizen device is limited to one entry.",
    alreadySubmittedBadge: "Thank you for actively contributing to your constituency's development!",
    successTitle: "Survey Submitted Successfully!",
    successDesc: "Your feedback has been securely transmitted and recorded. It will directly inform our constituency development programs and public service audits.",
    referenceId: "Reference ID:",
    submittedAt: "Submitted At:",
    successPlatform: `${CONSTITUENCY.en.fullName} Citizen Intelligence Platform`,
  },
  hi: {
    constituencyTitle: CONSTITUENCY.hi.assemblyFullName,
    portalSubtitle: "नागरिक सर्वेक्षण पोर्टल",
    anonymousNote: "गुमनाम और सुरक्षित प्रतिक्रिया। लगभग 3 मिनट लगते हैं।",
    textPlaceholder: "अपनी प्रतिक्रिया दर्ज करें...",
    numericPlaceholder: "संख्यात्मक मान दर्ज करें...",
    fileUploaded: "फ़ाइल सफलतापूर्वक अपलोड हो गई",
    fileUploadPrompt: "फ़ोटो लेने या दस्तावेज़ अपलोड करने के लिए क्लिक करें",
    fileUploadTypes: "JPEG, PNG, WebP या PDF (अधिकतम 10MB)",
    fileUploading: "अपलोड हो रहा है...",
    consentFallback: "मैं निर्वाचन क्षेत्र डेटा सुरक्षा और नागरिक गोपनीयता दिशानिर्देशों के तहत इस सर्वेक्षण प्रतिक्रिया के संग्रह और विश्लेषणात्मक प्रसंस्करण के लिए सहमति देता/देती हूँ।",
    requiredError: "यह प्रश्न अनिवार्य है",
    consentRequiredError: "कृपया आगे बढ़ने के लिए इस सहमति चेकबॉक्स को स्वीकार करें",
    followUpTitle: "विधायक / निर्वाचन क्षेत्र कार्यालय से संपर्क का अनुरोध करें (वैकल्पिक)",
    followUpDesc: "यदि आप चाहते हैं कि हमारा कार्यालय इस सर्वेक्षण में प्रस्तुत प्रतिक्रिया या मुद्दों के संबंध में आपसे संपर्क करे, तो इस बॉक्स को चेक करें।",
    yourName: "आपका नाम",
    fullNamePlaceholder: "पूरा नाम",
    mobileNumber: "मोबाइल नंबर",
    mobilePlaceholder: "10 अंकों का मोबाइल नंबर",
    submitBtn: "सर्वेक्षण जमा करें",
    submittingBtn: "आपकी प्रतिक्रिया जमा हो रही है...",
    loadingText: "सर्वेक्षण लोड हो रहा है...",
    surveyUnavailable: "सर्वेक्षण उपलब्ध नहीं है",
    surveyUnavailablePlatform: `${CONSTITUENCY.hi.assemblyFullName} नागरिक ख़ुफ़िया मंच`,
    alreadySubmittedTitle: "प्रतिक्रिया पहले ही दर्ज की जा चुकी है",
    alreadySubmittedDesc: "धन्यवाद! इस डिवाइस से इस सर्वेक्षण के लिए पहले ही एक प्रतिक्रिया सबमिट की जा चुकी है। डुप्लिकेट सबमिशन को रोकने के लिए, प्रत्येक नागरिक डिवाइस एक ही प्रविष्टि तक सीमित है।",
    alreadySubmittedBadge: "अपने निर्वाचन क्षेत्र के विकास में सक्रिय योगदान देने के लिए धन्यवाद!",
    successTitle: "सर्वेक्षण सफलतापूर्वक सबमिट हो गया!",
    successDesc: "आपकी प्रतिक्रिया सुरक्षित रूप से दर्ज कर ली गई है। यह सीधे हमारे निर्वाचन क्षेत्र विकास कार्यक्रमों और सार्वजनिक सेवा समीक्षाओं में काम आएगी।",
    referenceId: "संदर्भ आईडी:",
    submittedAt: "जमा करने का समय:",
    successPlatform: `${CONSTITUENCY.hi.assemblyFullName} नागरिक ख़ुफ़िया मंच`,
  },
  pa: {
    constituencyTitle: CONSTITUENCY.pa.assemblyFullName,
    portalSubtitle: "ਨਾਗਰਿਕ ਸਰਵੇਖਣ ਪੋਰਟਲ",
    anonymousNote: "ਗੁਪਤ ਅਤੇ ਸੁਰੱਖਿਅਤ ਫੀਡਬੈਕ। ਲਗਭਗ 3 ਮਿੰਟ ਲੱਗਦੇ ਹਨ।",
    textPlaceholder: "ਆਪਣਾ ਜਵਾਬ ਇੱਥੇ ਲਿਖੋ...",
    numericPlaceholder: "ਨੰਬਰ ਦਰਜ ਕਰੋ...",
    fileUploaded: "ਫ਼ਾਈਲ ਸਫਲਤਾਪੂਰਵਕ ਅੱਪਲੋਡ ਹੋ ਗਈ",
    fileUploadPrompt: "ਫ਼ੋਟੋ ਖਿੱਚਣ ਜਾਂ ਦਸਤਾਵੇਜ਼ ਅੱਪਲੋਡ ਕਰਨ ਲਈ ਕਲਿੱਕ ਕਰੋ",
    fileUploadTypes: "JPEG, PNG, WebP ਜਾਂ PDF (ਵੱਧ ਤੋਂ ਵੱਧ 10MB)",
    fileUploading: "ਅੱਪਲੋਡ ਹੋ ਰਿਹਾ ਹੈ...",
    consentFallback: "ਮੈਂ ਹਲਕਾ ਡਾਟਾ ਸੁਰੱਖਿਆ ਅਤੇ ਨਾਗਰਿਕ ਗੋਪਨੀਯਤਾ ਦਿਸ਼ਾ-ਨਿਰਦੇਸ਼ਾਂ ਅਧੀਨ ਇਸ ਸਰਵੇਖਣ ਪ੍ਰਤੀਕਿਰਿਆ ਦੇ ਸੰਗ੍ਰਹਿ ਅਤੇ ਵਿਸ਼ਲੇਸ਼ਣ ਲਈ ਸਹਿਮਤੀ ਦਿੰਦਾ/ਦਿੰਦੀ ਹਾਂ।",
    requiredError: "ਇਹ ਸਵਾਲ ਲਾਜ਼ਮੀ ਹੈ",
    consentRequiredError: "ਅੱਗੇ ਵਧਣ ਲਈ ਕਿਰਪਾ ਕਰਕੇ ਇਸ ਸਹਿਮਤੀ ਬਾਕਸ 'ਤੇ ਨਿਸ਼ਾਨ ਲਗਾਓ",
    followUpTitle: "ਵਿਧਾਇਕ / ਹਲਕਾ ਦਫ਼ਤਰ ਤੋਂ ਸੰਪਰਕ ਦੀ ਬੇਨਤੀ ਕਰੋ (ਵਿਕਲਪਿਕ)",
    followUpDesc: "ਜੇਕਰ ਤੁਸੀਂ ਚਾਹੁੰਦੇ ਹੋ ਕਿ ਸਾਡਾ ਦਫ਼ਤਰ ਇਸ ਸਰਵੇਖਣ ਵਿੱਚ ਦਿੱਤੇ ਸੁਝਾਵਾਂ ਜਾਂ ਮੁੱਦਿਆਂ ਬਾਰੇ ਤੁਹਾਡੇ ਨਾਲ ਸੰਪਰਕ ਕਰੇ, ਤਾਂ ਇਸ ਬਾਕਸ ਨੂੰ ਚੁਣੋ।",
    yourName: "ਤੁਹਾਡਾ ਨਾਂ",
    fullNamePlaceholder: "ਪੂਰਾ ਨਾਂ",
    mobileNumber: "ਮੋਬਾਈਲ ਨੰਬਰ",
    mobilePlaceholder: "10-ਅੰਕਾਂ ਦਾ ਮੋਬਾਈਲ ਨੰਬਰ",
    submitBtn: "ਸਰਵੇਖਣ ਜਮ੍ਹਾਂ ਕਰੋ",
    submittingBtn: "ਤੁਹਾਡਾ ਜਵਾਬ ਜਮ੍ਹਾਂ ਹੋ ਰਿਹਾ ਹੈ...",
    loadingText: "ਸਰਵੇਖਣ ਲੋਡ ਹੋ ਰਿਹਾ ਹੈ...",
    surveyUnavailable: "ਸਰਵੇਖਣ ਉਪਲਬਧ ਨਹੀਂ ਹੈ",
    surveyUnavailablePlatform: `${CONSTITUENCY.pa.fullName} ਨਾਗਰਿਕ ਫੀਡਬੈਕ ਪਲੇਟਫਾਰਮ`,
    alreadySubmittedTitle: "ਜਵਾਬ ਪਹਿਲਾਂ ਹੀ ਦਰਜ ਹੋ ਚੁੱਕਾ ਹੈ",
    alreadySubmittedDesc: "ਧੰਨਵਾਦ! ਇਸ ਡਿਵਾਈਸ ਤੋਂ ਇਸ ਸਰਵੇਖਣ ਲਈ ਪਹਿਲਾਂ ਹੀ ਜਵਾਬ ਜਮ੍ਹਾਂ ਕਰਵਾਇਆ ਜਾ ਚੁੱਕਾ ਹੈ। ਦੁਹਰਾਓ ਰੋਕਣ ਲਈ, ਹਰੇਕ ਨਾਗਰਿਕ ਡਿਵਾਈਸ ਤੋਂ ਸਿਰਫ਼ ਇੱਕ ਹੀ ਐਂਟਰੀ ਹੋ ਸਕਦੀ ਹੈ।",
    alreadySubmittedBadge: "ਆਪਣੇ ਹਲਕੇ ਦੇ ਵਿਕਾਸ ਵਿੱਚ ਸਰਗਰਮ ਯੋਗਦਾਨ ਪਾਉਣ ਲਈ ਧੰਨਵਾਦ!",
    successTitle: "ਸਰਵੇਖਣ ਸਫਲਤਾਪੂਰਵਕ ਜਮ੍ਹਾਂ ਹੋ ਗਿਆ!",
    successDesc: "ਤੁਹਾਡਾ ਫੀਡਬੈਕ ਸੁਰੱਖਿਅਤ ਢੰਗ ਨਾਲ ਦਰਜ ਕਰ ਲਿਆ ਗਿਆ ਹੈ। ਇਹ ਸਾਡੇ ਹਲਕੇ ਦੇ ਵਿਕਾਸ ਕਾਰਜਾਂ ਅਤੇ ਜਨਤਕ ਸੇਵਾਵਾਂ ਨੂੰ ਬਿਹਤਰ ਬਣਾਉਣ ਵਿੱਚ ਮਦਦ ਕਰੇਗਾ।",
    referenceId: "ਹਵਾਲਾ ਨੰਬਰ (ਰੈਫਰੈਂਸ ਆਈਡੀ):",
    submittedAt: "ਜਮ੍ਹਾਂ ਕਰਨ ਦਾ ਸਮਾਂ:",
    successPlatform: `${CONSTITUENCY.pa.fullName} ਨਾਗਰਿਕ ਫੀਡਬੈਕ ਪਲੇਟਫਾਰਮ`,
  },
};

export default function PublicSurveyPage({ qrToken }) {
  const { langCode } = useLanguage();
  const ui = UI_TRANSLATIONS[langCode] || UI_TRANSLATIONS.en;

  // State
  const [surveyData, setSurveyData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [errorMsg, setErrorMsg] = useState("");
  const [formAnswers, setFormAnswers] = useState({});
  const [uploadingFiles, setUploadingFiles] = useState({});

  // Follow-up & Consent
  const [followUpConsent, setFollowUpConsent] = useState(false);
  const [contactName, setContactName] = useState("");
  const [contactPhone, setContactPhone] = useState("");
  const [mandatoryConsent, setMandatoryConsent] = useState(false);

  // Submission State
  const [submitting, setSubmitting] = useState(false);
  const [submittedResult, setSubmittedResult] = useState(null);
  const [alreadySubmitted, setAlreadySubmitted] = useState(false);
  const [validationErrors, setValidationErrors] = useState({});

  // Load survey schema by QR token
  useEffect(() => {
    if (!qrToken) return;

    setLoading(true);
    surveyBuilderApi
      .getPublicSchema(qrToken)
      .then((res) => {
        if (res?.success && res.data) {
          setSurveyData(res.data);
        } else {
          setErrorMsg(res?.message || "Survey not found or is no longer active");
        }
      })
      .catch((err) => {
        setErrorMsg(err.message || "Unable to load survey. Please check the link.");
      })
      .finally(() => setLoading(false));
  }, [qrToken]);

  // Multilingual text helper
  const getLabel = (obj) => {
    if (!obj) return "";
    if (typeof obj === "string") return obj;
    const direct = obj[langCode];
    if (direct && typeof direct === "string" && direct.trim()) return direct;
    const fallbackEn = obj.en;
    if (fallbackEn && typeof fallbackEn === "string" && fallbackEn.trim()) return fallbackEn;
    const values = Object.values(obj).filter((v) => typeof v === "string" && v.trim());
    return values[0] || "";
  };

  // Answer change handler
  const handleAnswerChange = (questionId, value) => {
    setFormAnswers((prev) => ({
      ...prev,
      [questionId]: value,
    }));
    // Clear validation error if answered
    if (validationErrors[questionId]) {
      setValidationErrors((prev) => {
        const next = { ...prev };
        delete next[questionId];
        return next;
      });
    }
  };

  // File upload handler
  const handleFileUpload = async (questionId, e) => {
    const file = e.target.files?.[0];
    if (!file) return;

    setUploadingFiles((prev) => ({ ...prev, [questionId]: true }));
    try {
      const formData = new FormData();
      formData.append("file", file);
      const res = await surveyBuilderApi.uploadFile(formData);
      if (res?.success && res.data?.fileUrl) {
        handleAnswerChange(questionId, res.data.fileUrl);
      } else {
        toast.error(res?.message || "Failed to upload file");
      }
    } catch (err) {
      toast.error(err.message || "Failed to upload file");
    } finally {
      setUploadingFiles((prev) => ({ ...prev, [questionId]: false }));
    }
  };

  // Evaluate conditional visibility for question
  const isQuestionVisible = (q) => {
    if (!q.conditionalOnQuestionId) return true;

    const parentVal = formAnswers[q.conditionalOnQuestionId];
    if (parentVal === undefined || parentVal === null) return false;

    const targetVal =
      typeof q.conditionalOnValue === "string"
        ? q.conditionalOnValue.toLowerCase().trim()
        : q.conditionalOnValue?.value?.toLowerCase()?.trim();

    if (Array.isArray(parentVal)) {
      return parentVal.map((v) => String(v).toLowerCase().trim()).includes(targetVal);
    }

    return String(parentVal).toLowerCase().trim() === targetVal;
  };

  // Form submission
  const handleSubmit = async (e) => {
    e.preventDefault();

    if (!surveyData) return;

    // Validate required questions
    const errors = {};
    const visibleQuestions = (surveyData.questions || []).filter(isQuestionVisible);

    visibleQuestions.forEach((q) => {
      if (q.isRequired) {
        const val = formAnswers[q.id];
        if (val === undefined || val === null || val === "" || (Array.isArray(val) && val.length === 0)) {
          errors[q.id] = ui.requiredError;
        }
      }
      if (q.type === "consent_checkbox" && !formAnswers[q.id]) {
        errors[q.id] = ui.consentRequiredError;
      }
    });

    if (Object.keys(errors).length > 0) {
      setValidationErrors(errors);
      window.scrollTo({ top: 100, behavior: "smooth" });
      return;
    }

    setSubmitting(true);
    setErrorMsg("");

    try {
      const fingerprint = await getDeviceFingerprint();

      // Format answers payload
      const answersPayload = visibleQuestions
        .map((q) => {
          const val = formAnswers[q.id];
          if (val === undefined || val === null) return null;

          const ans = { questionId: q.id };
          if (q.type === "single_choice" || q.type === "multi_choice") {
            ans.selectedOptions = Array.isArray(val) ? val : [val];
          } else if (q.type === "numeric" || q.type === "rating") {
            ans.numericValue = val !== "" ? Number(val) : null;
          } else if (q.type === "file_upload") {
            ans.fileUrl = val;
          } else if (q.type === "consent_checkbox") {
            ans.textValue = val ? "true" : "false";
          } else {
            ans.textValue = String(val);
          }
          return ans;
        })
        .filter(Boolean);

      const payload = {
        surveyVersionId: surveyData.surveyVersionId,
        deviceFingerprint: fingerprint,
        followUpConsent,
        contactName: followUpConsent ? contactName : null,
        contactPhone: followUpConsent ? contactPhone : null,
        answers: answersPayload,
      };

      const res = await surveyBuilderApi.submitResponse(surveyData.surveyId, payload);
      if (res?.success) {
        setSubmittedResult({
          receiptId: res.data?.responseSetId || "REF-" + Date.now().toString(36).toUpperCase(),
          submittedAt: res.data?.submittedAt || new Date().toISOString(),
        });
      } else {
        if (res?.message?.includes("already been recorded") || res?.message?.includes("already submitted")) {
          setAlreadySubmitted(true);
        } else {
          setErrorMsg(res?.message || "Failed to submit survey response");
        }
      }
    } catch (err) {
      if (err.response?.status === 409 || err.message?.includes("already been recorded")) {
        setAlreadySubmitted(true);
      } else {
        setErrorMsg(err.message || "An unexpected error occurred during submission");
      }
    } finally {
      setSubmitting(false);
    }
  };

  // Loading State
  if (loading) {
    return (
      <div style={{ minHeight: "100vh", display: "flex", alignItems: "center", justifyContent: "center", background: "#F8FAFC", fontFamily: "sans-serif" }}>
        <div style={{ textAlign: "center", color: "#64748B" }}>
          <div style={{ width: 36, height: 36, border: "3px solid #E2E8F0", borderTopColor: "#021A32", borderRadius: "50%", margin: "0 auto 12px auto", animation: "spin 1s linear infinite" }} />
          <div style={{ fontSize: 14, fontWeight: 600 }}>{ui.loadingText}</div>
        </div>
      </div>
    );
  }

  // Error State (Invalid or Closed Survey)
  if (errorMsg && !surveyData) {
    return (
      <div style={{ minHeight: "100vh", display: "flex", alignItems: "center", justifyContent: "center", background: "#F8FAFC", padding: 16, fontFamily: "sans-serif" }}>
        <div style={{ maxWidth: 440, width: "100%", background: "#fff", border: "1px solid #E2E8F0", borderRadius: 16, padding: "32px 24px", textAlign: "center", boxShadow: "0 4px 12px rgba(0,0,0,0.05)" }}>
          <AlertCircle size={44} color="#EF4444" style={{ margin: "0 auto 12px auto" }} />
          <h2 style={{ fontSize: 18, fontWeight: 800, color: "#0F172A", margin: "0 0 8px 0" }}>
            {ui.surveyUnavailable}
          </h2>
          <p style={{ fontSize: 13, color: "#64748B", margin: "0 0 20px 0", lineHeight: 1.5 }}>
            {errorMsg}
          </p>
          <div style={{ fontSize: 12, color: "#94A3B8" }}>
            {ui.surveyUnavailablePlatform}
          </div>
        </div>
      </div>
    );
  }

  // Already Submitted State (Device Deduplication)
  if (alreadySubmitted) {
    return (
      <div style={{ minHeight: "100vh", display: "flex", alignItems: "center", justifyContent: "center", background: "#F8FAFC", padding: 16, fontFamily: "sans-serif" }}>
        <div style={{ maxWidth: 440, width: "100%", background: "#fff", border: "1px solid #BAE6FD", borderRadius: 16, padding: "36px 24px", textAlign: "center", boxShadow: "0 4px 14px rgba(0,0,0,0.05)" }}>
          <CheckCircle2 size={48} color="#0284C7" style={{ margin: "0 auto 14px auto" }} />
          <h2 style={{ fontSize: 20, fontWeight: 800, color: "#0F172A", margin: "0 0 8px 0" }}>
            {ui.alreadySubmittedTitle}
          </h2>
          <p style={{ fontSize: 13, color: "#475569", margin: "0 0 20px 0", lineHeight: 1.6 }}>
            {ui.alreadySubmittedDesc}
          </p>
          <div style={{ background: "#F0F9FF", border: "1px solid #E0F2FE", borderRadius: 10, padding: "12px 16px", fontSize: 12, color: "#0369A1" }}>
            {ui.alreadySubmittedBadge}
          </div>
        </div>
      </div>
    );
  }

  // Success Confirmation Screen
  if (submittedResult) {
    return (
      <div style={{ minHeight: "100vh", display: "flex", alignItems: "center", justifyContent: "center", background: "#F8FAFC", padding: 16, fontFamily: "sans-serif" }}>
        <div style={{ maxWidth: 480, width: "100%", background: "#fff", border: "1px solid #BBF7D0", borderRadius: 16, padding: "36px 26px", textAlign: "center", boxShadow: "0 8px 24px rgba(0,0,0,0.06)" }}>
          <div style={{ width: 64, height: 64, borderRadius: "50%", background: "#DCFCE7", color: "#16A34A", display: "flex", alignItems: "center", justifyContent: "center", margin: "0 auto 16px auto" }}>
            <CheckCircle2 size={36} />
          </div>

          <h2 style={{ fontSize: 22, fontWeight: 800, color: "#0F172A", margin: "0 0 8px 0" }}>
            {ui.successTitle}
          </h2>
          <p style={{ fontSize: 13, color: "#475569", margin: "0 0 24px 0", lineHeight: 1.6 }}>
            {ui.successDesc}
          </p>

          {/* Reference Receipt */}
          <div style={{ background: "#F8FAFC", border: "1px solid #E2E8F0", borderRadius: 10, padding: "14px 16px", marginBottom: 24, textAlign: "left" }}>
            <div style={{ display: "flex", justifyContent: "space-between", fontSize: 12, marginBottom: 4 }}>
              <span style={{ color: "#64748B" }}>{ui.referenceId}</span>
              <span style={{ fontWeight: 700, color: "#0F172A", fontFamily: "monospace" }}>
                {submittedResult.receiptId.slice(0, 16)}...
              </span>
            </div>
            <div style={{ display: "flex", justifyContent: "space-between", fontSize: 12 }}>
              <span style={{ color: "#64748B" }}>{ui.submittedAt}</span>
              <span style={{ fontWeight: 600, color: "#0F172A" }}>
                {new Date(submittedResult.submittedAt).toLocaleString(langCode === "pa" ? "pa-IN" : langCode === "hi" ? "hi-IN" : "en-IN")}
              </span>
            </div>
          </div>

          <div style={{ fontSize: 12, color: "#94A3B8" }}>
            {ui.successPlatform}
          </div>
        </div>
      </div>
    );
  }

  const questions = surveyData.questions || [];

  return (
    <div style={{ minHeight: "100vh", background: "#F1F5F9", paddingBottom: 60, fontFamily: "sans-serif" }}>
      {/* ── Top Header Banner with Branding & Language Switcher ── */}
      <header
        style={{
          background: "#021A32",
          color: "#fff",
          padding: "14px 20px",
          borderBottom: "3px solid #1E3A8A",
          boxShadow: "0 2px 8px rgba(0,0,0,0.1)",
        }}
      >
        <div
          style={{
            maxWidth: 680,
            margin: "0 auto",
            display: "flex",
            justifyContent: "space-between",
            alignItems: "center",
          }}
        >
          <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
            <div style={{ width: 32, height: 32, borderRadius: 8, background: "#1E3A8A", color: "#38BDF8", display: "flex", alignItems: "center", justifyContent: "center", fontWeight: 800, fontSize: 14 }}>
              QC
            </div>
            <div>
              <div style={{ fontSize: 13, fontWeight: 700, color: "#fff" }}>{ui.constituencyTitle}</div>
              <div style={{ fontSize: 11, color: "#94A3B8" }}>{ui.portalSubtitle}</div>
            </div>
          </div>

          <PublicLanguageSwitcher />
        </div>
      </header>

      {/* ── Form Container ── */}
      <main style={{ maxWidth: 680, margin: "24px auto 0 auto", padding: "0 16px" }}>
        {/* Survey Title & Description Card */}
        <div
          style={{
            background: "#fff",
            borderRadius: 14,
            padding: "24px 22px",
            borderTop: "6px solid #021A32",
            boxShadow: "0 1px 4px rgba(0,0,0,0.05)",
            marginBottom: 20,
          }}
        >
          <h1 style={{ fontSize: 22, fontWeight: 800, color: "#0F172A", margin: "0 0 10px 0" }}>
            {surveyData.title}
          </h1>
          {surveyData.description && (
            <p style={{ fontSize: 13, color: "#475569", margin: 0, lineHeight: 1.6 }}>
              {getLabel(surveyData.description)}
            </p>
          )}
          <div style={{ display: "flex", alignItems: "center", gap: 6, marginTop: 14, fontSize: 11, color: "#64748B" }}>
            <ShieldCheck size={14} color="#16A34A" />
            <span>{ui.anonymousNote}</span>
          </div>
        </div>

        {errorMsg && (
          <div
            style={{
              padding: "12px 16px",
              background: "#FEF2F2",
              border: "1px solid #FCA5A5",
              borderRadius: 10,
              color: "#B91C1C",
              fontSize: 13,
              marginBottom: 16,
              display: "flex",
              alignItems: "center",
              gap: 8,
            }}
          >
            <AlertCircle size={16} />
            {errorMsg}
          </div>
        )}

        {/* ── Form Questions ── */}
        <form onSubmit={handleSubmit}>
          {questions.map((q, idx) => {
            if (!isQuestionVisible(q)) return null;

            const val = formAnswers[q.id];
            const hasError = Boolean(validationErrors[q.id]);

            return (
              <div
                key={q.id || idx}
                style={{
                  background: "#fff",
                  borderRadius: 12,
                  padding: "20px 22px",
                  marginBottom: 16,
                  boxShadow: "0 1px 3px rgba(0,0,0,0.04)",
                  border: hasError ? "1px solid #EF4444" : "1px solid #E2E8F0",
                }}
              >
                {/* Prompt */}
                <label style={{ fontSize: 15, fontWeight: 700, color: "#1E293B", display: "block", marginBottom: 4 }}>
                  <span>{idx + 1}. </span>
                  <span>{getLabel(q.label)}</span>
                  {q.isRequired && <span style={{ color: "#EF4444", marginLeft: 4 }}>*</span>}
                </label>

                {/* Optional Help Text */}
                {q.helpText && (
                  <div style={{ fontSize: 12, color: "#64748B", marginBottom: 12 }}>
                    {getLabel(q.helpText)}
                  </div>
                )}

                {/* ── Type 1: Text Response ── */}
                {q.type === "text" && (
                  <textarea
                    rows={3}
                    value={val || ""}
                    onChange={(e) => handleAnswerChange(q.id, e.target.value)}
                    placeholder={ui.textPlaceholder}
                    style={{
                      width: "100%",
                      padding: "10px 14px",
                      fontSize: 14,
                      borderRadius: 8,
                      border: "1px solid #CBD5E1",
                      outline: "none",
                      resize: "vertical",
                    }}
                  />
                )}

                {/* ── Type 2: Single Choice ── */}
                {q.type === "single_choice" && (
                  <div style={{ display: "flex", flexDirection: "column", gap: 10, marginTop: 8 }}>
                    {(q.options || []).map((opt) => (
                      <label
                        key={opt.id || opt.value}
                        style={{
                          display: "flex",
                          alignItems: "center",
                          gap: 12,
                          padding: "10px 14px",
                          borderRadius: 8,
                          border: val === opt.value ? "2px solid #021A32" : "1px solid #CBD5E1",
                          background: val === opt.value ? "#F8FAFC" : "#fff",
                          cursor: "pointer",
                          fontSize: 14,
                          color: "#1E293B",
                          transition: "border-color 0.1s",
                        }}
                      >
                        <input
                          type="radio"
                          name={`q_${q.id}`}
                          value={opt.value}
                          checked={val === opt.value}
                          onChange={() => handleAnswerChange(q.id, opt.value)}
                          style={{ cursor: "pointer", width: 16, height: 16 }}
                        />
                        <span style={{ fontWeight: val === opt.value ? 700 : 500 }}>
                          {getLabel(opt.label)}
                        </span>
                      </label>
                    ))}
                  </div>
                )}

                {/* ── Type 3: Multi-Choice ── */}
                {q.type === "multi_choice" && (
                  <div style={{ display: "flex", flexDirection: "column", gap: 10, marginTop: 8 }}>
                    {(q.options || []).map((opt) => {
                      const checked = Array.isArray(val) && val.includes(opt.value);
                      return (
                        <label
                          key={opt.id || opt.value}
                          style={{
                            display: "flex",
                            alignItems: "center",
                            gap: 12,
                            padding: "10px 14px",
                            borderRadius: 8,
                            border: checked ? "2px solid #021A32" : "1px solid #CBD5E1",
                            background: checked ? "#F8FAFC" : "#fff",
                            cursor: "pointer",
                            fontSize: 14,
                            color: "#1E293B",
                          }}
                        >
                          <input
                            type="checkbox"
                            checked={checked}
                            onChange={(e) => {
                              const current = Array.isArray(val) ? [...val] : [];
                              if (e.target.checked) current.push(opt.value);
                              else {
                                const i = current.indexOf(opt.value);
                                if (i > -1) current.splice(i, 1);
                              }
                              handleAnswerChange(q.id, current);
                            }}
                            style={{ cursor: "pointer", width: 16, height: 16 }}
                          />
                          <span style={{ fontWeight: checked ? 700 : 500 }}>
                            {getLabel(opt.label)}
                          </span>
                        </label>
                      );
                    })}
                  </div>
                )}

                {/* ── Type 4: Rating Scale ── */}
                {q.type === "rating" && (
                  <div style={{ display: "flex", gap: 8, marginTop: 8, flexWrap: "wrap" }}>
                    {Array.from({ length: q.maxRating || 5 }).map((_, rIdx) => {
                      const starNum = rIdx + 1;
                      const active = (val || 0) >= starNum;
                      return (
                        <button
                          key={starNum}
                          type="button"
                          onClick={() => handleAnswerChange(q.id, starNum)}
                          style={{
                            border: "none",
                            background: "transparent",
                            cursor: "pointer",
                            padding: 4,
                          }}
                        >
                          <Star
                            size={34}
                            fill={active ? "#F59E0B" : "transparent"}
                            color={active ? "#F59E0B" : "#CBD5E1"}
                          />
                        </button>
                      );
                    })}
                  </div>
                )}

                {/* ── Type 5: Numeric ── */}
                {q.type === "numeric" && (
                  <input
                    type="number"
                    value={val || ""}
                    onChange={(e) => handleAnswerChange(q.id, e.target.value)}
                    placeholder={ui.numericPlaceholder}
                    style={{
                      width: "100%",
                      padding: "10px 14px",
                      fontSize: 14,
                      borderRadius: 8,
                      border: "1px solid #CBD5E1",
                      outline: "none",
                    }}
                  />
                )}

                {/* ── Type 6: Date ── */}
                {q.type === "date" && (
                  <input
                    type="date"
                    value={val || ""}
                    onChange={(e) => handleAnswerChange(q.id, e.target.value)}
                    style={{
                      width: "100%",
                      padding: "10px 14px",
                      fontSize: 14,
                      borderRadius: 8,
                      border: "1px solid #CBD5E1",
                      outline: "none",
                    }}
                  />
                )}

                {/* ── Type 7: File Upload ── */}
                {q.type === "file_upload" && (
                  <div>
                    {val ? (
                      <div style={{ display: "flex", alignItems: "center", gap: 10, padding: "10px 14px", background: "#F0FDF4", border: "1px solid #BBF7D0", borderRadius: 8 }}>
                        <CheckCircle2 size={18} color="#16A34A" />
                        <span style={{ fontSize: 13, color: "#166534", flex: 1, overflow: "hidden", textOverflow: "ellipsis" }}>
                          {ui.fileUploaded}
                        </span>
                        <button
                          type="button"
                          onClick={() => handleAnswerChange(q.id, null)}
                          style={{ border: "none", background: "transparent", color: "#64748B", cursor: "pointer" }}
                        >
                          <X size={16} />
                        </button>
                      </div>
                    ) : (
                      <label
                        style={{
                          display: "flex",
                          flexDirection: "column",
                          alignItems: "center",
                          justifyContent: "center",
                          padding: "24px 0",
                          border: "2px dashed #CBD5E1",
                          borderRadius: 8,
                          background: "#F8FAFC",
                          cursor: "pointer",
                        }}
                      >
                        <Upload size={24} color="#64748B" style={{ marginBottom: 6 }} />
                        <span style={{ fontSize: 13, color: "#475569", fontWeight: 600 }}>
                          {uploadingFiles[q.id] ? ui.fileUploading : ui.fileUploadPrompt}
                        </span>
                        <span style={{ fontSize: 11, color: "#94A3B8", marginTop: 2 }}>
                          {ui.fileUploadTypes}
                        </span>
                        <input
                          type="file"
                          accept="image/*,application/pdf"
                          onChange={(e) => handleFileUpload(q.id, e)}
                          style={{ display: "none" }}
                          disabled={uploadingFiles[q.id]}
                        />
                      </label>
                    )}
                  </div>
                )}

                {/* ── Type 8: Consent Checkbox ── */}
                {q.type === "consent_checkbox" && (
                  <label
                    style={{
                      display: "flex",
                      alignItems: "flex-start",
                      gap: 12,
                      padding: "14px 16px",
                      borderRadius: 10,
                      background: "#FEF3C7",
                      border: "1px solid #FCD34D",
                      cursor: "pointer",
                      fontSize: 13,
                      color: "#92400E",
                      lineHeight: 1.5,
                    }}
                  >
                    <input
                      type="checkbox"
                      checked={Boolean(val)}
                      onChange={(e) => handleAnswerChange(q.id, e.target.checked)}
                      style={{ marginTop: 2, cursor: "pointer", width: 16, height: 16 }}
                    />
                    <span>
                      {getLabel(q.label) || ui.consentFallback}
                    </span>
                  </label>
                )}

                {/* Error message */}
                {hasError && (
                  <div style={{ fontSize: 12, color: "#EF4444", marginTop: 6, fontWeight: 600 }}>
                    {validationErrors[q.id]}
                  </div>
                )}
              </div>
            );
          })}

          {/* ── Optional Follow-up Consent & Contact Card ── */}
          <div
            style={{
              background: "#fff",
              borderRadius: 14,
              padding: "20px 22px",
              border: "1px solid #E2E8F0",
              boxShadow: "0 1px 3px rgba(0,0,0,0.04)",
              marginBottom: 24,
            }}
          >
            <label
              style={{
                display: "flex",
                alignItems: "flex-start",
                gap: 12,
                cursor: "pointer",
              }}
            >
              <input
                type="checkbox"
                checked={followUpConsent}
                onChange={(e) => setFollowUpConsent(e.target.checked)}
                style={{ marginTop: 3, cursor: "pointer", width: 16, height: 16 }}
              />
              <div>
                <div style={{ fontSize: 14, fontWeight: 700, color: "#0F172A" }}>
                  {ui.followUpTitle}
                </div>
                <div style={{ fontSize: 12, color: "#64748B", marginTop: 2, lineHeight: 1.4 }}>
                  {ui.followUpDesc}
                </div>
              </div>
            </label>

            {followUpConsent && (
              <div style={{ marginTop: 16, paddingTop: 16, borderTop: "1px solid #F1F5F9", display: "grid", gridTemplateColumns: "1fr 1fr", gap: 12 }}>
                <div>
                  <label style={{ fontSize: 12, fontWeight: 600, color: "#475569", display: "block", marginBottom: 4 }}>
                    {ui.yourName}
                  </label>
                  <input
                    type="text"
                    value={contactName}
                    onChange={(e) => setContactName(e.target.value)}
                    placeholder={ui.fullNamePlaceholder}
                    style={{
                      width: "100%",
                      padding: "8px 12px",
                      fontSize: 13,
                      borderRadius: 6,
                      border: "1px solid #CBD5E1",
                      outline: "none",
                    }}
                  />
                </div>
                <div>
                  <label style={{ fontSize: 12, fontWeight: 600, color: "#475569", display: "block", marginBottom: 4 }}>
                    {ui.mobileNumber}
                  </label>
                  <input
                    type="tel"
                    value={contactPhone}
                    onChange={(e) => setContactPhone(e.target.value)}
                    placeholder={ui.mobilePlaceholder}
                    style={{
                      width: "100%",
                      padding: "8px 12px",
                      fontSize: 13,
                      borderRadius: 6,
                      border: "1px solid #CBD5E1",
                      outline: "none",
                    }}
                  />
                </div>
              </div>
            )}
          </div>

          {/* ── Submit Action ── */}
          <button
            type="submit"
            disabled={submitting}
            style={{
              width: "100%",
              padding: "14px 0",
              background: "#021A32",
              color: "#fff",
              border: "none",
              borderRadius: 10,
              fontSize: 15,
              fontWeight: 700,
              cursor: submitting ? "not-allowed" : "pointer",
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
              gap: 8,
              boxShadow: "0 4px 12px rgba(2, 26, 50, 0.2)",
              opacity: submitting ? 0.7 : 1,
            }}
          >
            <Send size={18} />
            {submitting ? ui.submittingBtn : ui.submitBtn}
          </button>
        </form>
      </main>
    </div>
  );
}
