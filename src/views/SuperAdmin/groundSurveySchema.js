// ============================================================
//  GROUND SURVEY SCHEMA
//  Single source of truth that drives BOTH the detail view
//  (read-only tables) and the create/edit form (editable rows).
//  labelKey / titleKey resolve against i18n key `groundSurveys.*`.
// ============================================================

// Basic information fields (flat key/value on the survey record)
export const BASIC_FIELDS = [
  { field: "assemblyName",   labelKey: "assemblyName",   type: "text" },
  { field: "assemblyNumber", labelKey: "assemblyNumber", type: "text" },
  { field: "district",       labelKey: "district",       type: "text" },
  { field: "block",          labelKey: "block",          type: "text" },
  { field: "gramPanchayat",  labelKey: "gramPanchayat",  type: "text" },
  { field: "villageName",    labelKey: "villageName",    type: "text" },
  { field: "boothNumber",    labelKey: "boothNumber",    type: "text" },
  { field: "totalVoters",    labelKey: "totalVoters",    type: "number" },
];

// Repeatable tabular sections — each item is an object with the listed columns
export const TABLE_SECTIONS = [
  {
    key: "panchayatLeadership",
    titleKey: "panchayatLeadership",
    columns: [
      { field: "position",             labelKey: "position" },
      { field: "name",                 labelKey: "name" },
      { field: "mobile",               labelKey: "mobile" },
      { field: "politicalInclination", labelKey: "politicalInclination" },
      { field: "influence",            labelKey: "influence" },
    ],
  },
  {
    key: "casteDemographics",
    titleKey: "casteAnalysis",
    columns: [
      { field: "caste",  labelKey: "caste" },
      { field: "voters", labelKey: "voters", type: "number" },
      { field: "sad",    labelKey: "sad",    type: "number" },
      { field: "inc",    labelKey: "inc",    type: "number" },
      { field: "aap",    labelKey: "aap",    type: "number" },
      { field: "bjp",    labelKey: "bjp",    type: "number" },
      { field: "bsp",    labelKey: "bsp",    type: "number" },
      { field: "oth",    labelKey: "oth",    type: "number" },
    ],
  },
  {
    key: "prominentCandidates",
    titleKey: "prominentCandidates",
    columns: [
      { field: "name",      labelKey: "candidateName" },
      { field: "party",     labelKey: "party" },
      { field: "influence", labelKey: "influencePct" },
    ],
  },
  {
    key: "keyPoliticalWorkers",
    titleKey: "keyWorkers",
    columns: [
      { field: "name",            labelKey: "name" },
      { field: "mobile",          labelKey: "mobile" },
      { field: "party",           labelKey: "party" },
      { field: "areaOfInfluence", labelKey: "areaOfInfluence" },
    ],
  },
  {
    key: "historicalPollingAgents",
    titleKey: "pollingAgents",
    columns: [
      { field: "name",          labelKey: "name" },
      { field: "mobile",        labelKey: "mobile" },
      { field: "party",         labelKey: "party" },
      { field: "assignedBooth", labelKey: "assignedBooth" },
    ],
  },
  {
    key: "dissatisfiedCadre",
    titleKey: "dissatisfiedCadre",
    columns: [
      { field: "name",   labelKey: "name" },
      { field: "mobile", labelKey: "mobile" },
      { field: "party",  labelKey: "party" },
      { field: "reason", labelKey: "reason" },
    ],
  },
  {
    key: "socialMediaGroups",
    titleKey: "socialMedia",
    columns: [
      { field: "name",     labelKey: "groupName" },
      { field: "platform", labelKey: "platform" },
      { field: "members",  labelKey: "members", type: "number" },
      { field: "admin",    labelKey: "admin" },
      { field: "mobile",   labelKey: "mobile" },
    ],
  },
  {
    key: "influencers",
    titleKey: "influencers",
    columns: [
      { field: "category",          labelKey: "category" },
      { field: "name",              labelKey: "name" },
      { field: "mobile",            labelKey: "mobile" },
      { field: "natureOfInfluence", labelKey: "natureOfInfluence" },
    ],
  },
  {
    key: "communityLeaders",
    titleKey: "communityLeaders",
    columns: [
      { field: "name",      labelKey: "name" },
      { field: "community", labelKey: "community" },
      { field: "mobile",    labelKey: "mobile" },
    ],
  },
  {
    key: "religiousGroups",
    titleKey: "religiousGroups",
    columns: [
      { field: "name",      labelKey: "name" },
      { field: "community", labelKey: "community" },
      { field: "position",  labelKey: "position" },
    ],
  },
  {
    key: "sportsGroups",
    titleKey: "sportsGroups",
    columns: [
      { field: "name",      labelKey: "name" },
      { field: "alignment", labelKey: "sport" },
    ],
  },
];

// Repeatable free-text list sections — each item is a plain string
export const LIST_SECTIONS = [
  { key: "villageProblems", titleKey: "villageProblems" },
  { key: "govtSuccesses",   titleKey: "govtSuccesses" },
  { key: "govtFailures",    titleKey: "govtFailures" },
  { key: "mlaSuccesses",    titleKey: "mlaSuccesses" },
  { key: "mlaFailures",     titleKey: "mlaFailures" },
];

// A blank survey object matching the backend createGroundSurvey payload
export function emptySurvey() {
  const base = {
    boothId: null,
    localityId: null,
    strategicAssessment: "",
  };
  BASIC_FIELDS.forEach((f) => { base[f.field] = f.type === "number" ? 0 : ""; });
  TABLE_SECTIONS.forEach((s) => { base[s.key] = []; });
  LIST_SECTIONS.forEach((s) => { base[s.key] = []; });
  return base;
}

// A blank row for a given table section (all columns empty)
export function emptyRow(section) {
  const row = {};
  section.columns.forEach((c) => { row[c.field] = c.type === "number" ? 0 : ""; });
  return row;
}
