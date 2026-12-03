// ============================================================
//  CONSTITUENCY REGISTRY
//  To switch constituency: set NEXT_PUBLIC_CONSTITUENCY_ID
//  in your .env file (or pm2 env), then restart the server.
//
//  Valid values: "qadian" | "ajnala" | "majitha" | "tarntaran"
//  Default: "qadian"
// ============================================================

const CONSTITUENCIES = {

  // ── Qadian ────────────────────────────────────────────────
  qadian: {
    id: "qadian",
    code: "PB-QAD",
    number: "18",
    district: "Gurdaspur",
    state: "Punjab",
    partyLogo: null,
    en: {
      name: "Qadian",
      fullName: "Qadian Constituency",
      managementTitle: "Qadian Constituency Management",
      tagline: "Serving Every Citizen of Qadian",
      portalTitle: "Qadian Citizen Grievance Portal",
      platformTitle: "Qadian Constituency Management Platform",
      surveyTitle: "Qadian Ground Survey Reports 2026",
      regionDesc: "Qadian, Gurdaspur, Punjab",
      sampleAddress: "VPO Qadian Near Gurudwara",
      sampleSchool: "Govt. Primary School Qadian",
      urbanTitle: "Urban Qadian",
    },
    pa: {
      name: "ਕਾਦੀਆਂ",
      fullName: "ਕਾਦੀਆਂ ਹਲਕਾ",
      assemblyFullName: "ਕਾਦੀਆਂ ਵਿਧਾਨ ਸਭਾ ਹਲਕਾ",
      platformTitle: "ਕਾਦੀਆਂ ਹਲਕਾ ਪ੍ਰਬੰਧਨ ਪਲੇਟਫਾਰਮ",
      portalTitle: "ਕਾਦੀਆਂ ਨਾਗਰਿਕ ਸ਼ਿਕਾਇਤ ਨਿਵਾਰਨ ਪੋਰਟਲ",
      regionDesc: "ਕਾਦੀਆਂ, ਗੁਰਦਾਸਪੁਰ, ਪੰਜਾਬ",
      urbanTitle: "ਸ਼ਹਿਰੀ ਕਾਦੀਆਂ",
    },
    hi: {
      name: "कादियां",
      fullName: "कादियां निर्वाचन क्षेत्र",
      assemblyFullName: "कादियां विधानसभा क्षेत्र",
      platformTitle: "कादियां निर्वाचन क्षेत्र प्रबंधन मंच",
      portalTitle: "कादियां नागरिक शिकायत निवारण पोर्टल",
      regionDesc: "कादियां, गुरदासपुर, पंजाब",
      urbanTitle: "शहरी कादियां",
    },
  },

  // ── Ajnala ────────────────────────────────────────────────
  ajnala: {
    id: "ajnala",
    code: "PB-AJN",
    number: "11",
    district: "Amritsar",
    state: "Punjab",
    partyLogo: "/congress_logo.svg",
    en: {
      name: "Ajnala",
      fullName: "Ajnala Constituency",
      managementTitle: "Ajnala Constituency Management",
      tagline: "Serving Every Citizen of Ajnala",
      portalTitle: "Ajnala Citizen Grievance Portal",
      platformTitle: "Ajnala Constituency Management Platform",
      surveyTitle: "Ajnala Ground Survey Reports 2026",
      regionDesc: "Ajnala, Amritsar, Punjab",
      sampleAddress: "VPO Ajnala Near Gurudwara",
      sampleSchool: "Govt. Primary School Ajnala",
      urbanTitle: "Urban Ajnala",
    },
    pa: {
      name: "ਅਜਨਾਲਾ",
      fullName: "ਅਜਨਾਲਾ ਹਲਕਾ",
      assemblyFullName: "ਅਜਨਾਲਾ ਵਿਧਾਨ ਸਭਾ ਹਲਕਾ",
      platformTitle: "ਅਜਨਾਲਾ ਹਲਕਾ ਪ੍ਰਬੰਧਨ ਪਲੇਟਫਾਰਮ",
      portalTitle: "ਅਜਨਾਲਾ ਨਾਗਰਿਕ ਸ਼ਿਕਾਇਤ ਨਿਵਾਰਨ ਪੋਰਟਲ",
      regionDesc: "ਅਜਨਾਲਾ, ਅੰਮ੍ਰਿਤਸਰ, ਪੰਜਾਬ",
      urbanTitle: "ਸ਼ਹਿਰੀ ਅਜਨਾਲਾ",
    },
    hi: {
      name: "अजनाला",
      fullName: "अजनाला निर्वाचन क्षेत्र",
      assemblyFullName: "अजनाला विधानसभा क्षेत्र",
      platformTitle: "अजनाला निर्वाचन क्षेत्र प्रबंधन मंच",
      portalTitle: "अजनाला नागरिक शिकायत निवारण पोर्टल",
      regionDesc: "अजनाला, अमृतसर, पंजाब",
      urbanTitle: "शहरी अजनाला",
    },
  },

  // ── Majitha ───────────────────────────────────────────────
  majitha: {
    id: "majitha",
    code: "PB-MAJ",
    number: "13",
    district: "Amritsar",
    state: "Punjab",
    partyLogo: "/akali_logo.jpeg",
    en: {
      name: "Majitha",
      fullName: "Majitha Constituency",
      managementTitle: "Majitha Constituency Management",
      tagline: "Serving Every Citizen of Majitha",
      portalTitle: "Majitha Citizen Grievance Portal",
      platformTitle: "Majitha Constituency Management Platform",
      surveyTitle: "Majitha Ground Survey Reports 2026",
      regionDesc: "Majitha, Amritsar, Punjab",
      sampleAddress: "VPO Majitha Near Gurudwara",
      sampleSchool: "Govt. Primary School Majitha",
      urbanTitle: "Urban Majitha",
    },
    pa: {
      name: "ਮਜੀਠਾ",
      fullName: "ਮਜੀਠਾ ਹਲਕਾ",
      assemblyFullName: "ਮਜੀਠਾ ਵਿਧਾਨ ਸਭਾ ਹਲਕਾ",
      platformTitle: "ਮਜੀਠਾ ਹਲਕਾ ਪ੍ਰਬੰਧਨ ਪਲੇਟਫਾਰਮ",
      portalTitle: "ਮਜੀਠਾ ਨਾਗਰਿਕ ਸ਼ਿਕਾਇਤ ਨਿਵਾਰਨ ਪੋਰਟਲ",
      regionDesc: "ਮਜੀਠਾ, ਅੰਮ੍ਰਿਤਸਰ, ਪੰਜਾਬ",
      urbanTitle: "ਸ਼ਹਿਰੀ ਮਜੀਠਾ",
    },
    hi: {
      name: "मजीठा",
      fullName: "मजीठा निर्वाचन क्षेत्र",
      assemblyFullName: "मजीठा विधानसभा क्षेत्र",
      platformTitle: "मजीठा निर्वाचन क्षेत्र प्रबंधन मंच",
      portalTitle: "मजीठा नागरिक शिकायत निवारण पोर्टल",
      regionDesc: "मजीठा, अमृतसर, पंजाब",
      urbanTitle: "शहरी मजीठा",
    },
  },

  // ── Tarn Taran ────────────────────────────────────────────
  tarntaran: {
    id: "tarntaran",
    code: "PB-TRN",
    number: "21",
    district: "Tarn Taran",
    state: "Punjab",
    partyLogo: "/congress_logo.svg",
    en: {
      name: "Tarn Taran",
      fullName: "Tarn Taran Constituency",
      managementTitle: "Tarn Taran Constituency Management",
      tagline: "Serving Every Citizen of Tarn Taran",
      portalTitle: "Tarn Taran Citizen Grievance Portal",
      platformTitle: "Tarn Taran Constituency Management Platform",
      surveyTitle: "Tarn Taran Ground Survey Reports 2026",
      regionDesc: "Tarn Taran, Tarn Taran, Punjab",
      sampleAddress: "VPO Tarn Taran Near Darbar Sahib",
      sampleSchool: "Govt. Primary School Tarn Taran",
      urbanTitle: "Urban Tarn Taran",
    },
    pa: {
      name: "ਤਰਨ ਤਾਰਨ",
      fullName: "ਤਰਨ ਤਾਰਨ ਹਲਕਾ",
      assemblyFullName: "ਤਰਨ ਤਾਰਨ ਵਿਧਾਨ ਸਭਾ ਹਲਕਾ",
      platformTitle: "ਤਰਨ ਤਾਰਨ ਹਲਕਾ ਪ੍ਰਬੰਧਨ ਪਲੇਟਫਾਰਮ",
      portalTitle: "ਤਰਨ ਤਾਰਨ ਨਾਗਰਿਕ ਸ਼ਿਕਾਇਤ ਨਿਵਾਰਨ ਪੋਰਟਲ",
      regionDesc: "ਤਰਨ ਤਾਰਨ, ਤਰਨ ਤਾਰਨ, ਪੰਜਾਬ",
      urbanTitle: "ਸ਼ਹਿਰੀ ਤਰਨ ਤਾਰਨ",
    },
    hi: {
      name: "तरनतारन",
      fullName: "तरनतारन निर्वाचन क्षेत्र",
      assemblyFullName: "तरनतारन विधानसभा क्षेत्र",
      platformTitle: "तरनतारन निर्वाचन क्षेत्र प्रबंधन मंच",
      portalTitle: "तरनतारन नागरिक शिकायत निवारण पोर्टल",
      regionDesc: "तरनतारन, तरनतारन, पंजाब",
      urbanTitle: "शहरी तरनतारन",
    },
  },
};

const activeId = process.env.NEXT_PUBLIC_CONSTITUENCY_ID || "qadian";
export const CONSTITUENCY = CONSTITUENCIES[activeId] || CONSTITUENCIES.qadian;
export default CONSTITUENCY;
