import { get, post, put, patch, del, upload } from "./methods";
import { AUTH, USERS, VOLUNTEERS, BOOTHS, VOTERS, VOTER_FAMILIES, AREA_ASSIGNMENTS, NOTIFICATIONS, SHIFTS, CHECKINS, SHIFT_LOCATIONS, TASKS, TIMESHEETS, MEETINGS, VOTE_DAYS, SURVEYS, SURVEY_BUILDER, INVENTORY, ASSETS, TEAMS, GRIEVANCES, DASHBOARD, SPECIAL_NOTIFICATIONS, WHATSAPP, SAKHI_INCENTIVES, DO_LETTERS, VISITOR_LOGS, BOOTH_COMMITTEE, APP_VERSION, CALLING_LOCKS, KEY_PERSON_CATEGORIES, KEY_PERSONS } from "./routes";

// ── Auth ──────────────────────────────────────────────────────────────────────
export const authApi = {
  login: (body) => post(AUTH.LOGIN, body),
};

// ── Users ─────────────────────────────────────────────────────────────────────
export const usersApi = {
  list: (params = {}) => {
    const q = new URLSearchParams(params).toString();
    return get(USERS.LIST + (q ? `?${q}` : ""));
  },
  get:    (id)       => get(USERS.GET(id)),
  create: (body)     => post(USERS.CREATE, body),
  update: (id, body) => put(USERS.UPDATE(id), body),
  delete: (id)       => del(USERS.DELETE(id)),
};

// ── Booths & Localities ───────────────────────────────────────────────────────
const qs = (params) => { const q = new URLSearchParams(params).toString(); return q ? `?${q}` : ""; };

export const volunteersApi = {
  perfSummary: (params = {})     => get(VOLUNTEERS.PERF_SUMMARY + qs(params)),
  perfList:    (params = {})     => get(VOLUNTEERS.PERF_LIST + qs(params)),
  perfTop:     (params = {})     => get(VOLUNTEERS.PERF_TOP + qs(params)),
  perfByBooth: (params = {})     => get(VOLUNTEERS.PERF_BY_BOOTH + qs(params)),
  perfTrend:   (params = {})     => get(VOLUNTEERS.PERF_TREND + qs(params)),
  profile:      (id)            => get(VOLUNTEERS.PROFILE(id)),
  booths:       (id)            => get(VOLUNTEERS.BOOTHS(id)),
  tasks:        (id)            => get(VOLUNTEERS.TASKS(id)),
  activity:     (id)            => get(VOLUNTEERS.ACTIVITY(id)),
  interactions: (id)            => get(VOLUNTEERS.INTERACTIONS(id)),
  issues:       (id)            => get(VOLUNTEERS.ISSUES(id)),
  surveys:      (id)            => get(VOLUNTEERS.SURVEYS(id)),
  attendance:   (id)            => get(VOLUNTEERS.ATTENDANCE(id)),
  notes:        (id)            => get(VOLUNTEERS.NOTES(id)),
  addNote:      (body)          => post(VOLUNTEERS.ADD_NOTE, body),
};

export const boothsApi = {
  // Polling stations
  listPollingStations:  (params = {}) => {
    const q = new URLSearchParams(params).toString();
    return get(BOOTHS.POLLING_STATIONS + (q ? `?${q}` : ""));
  },
  createPollingStation: (body)     => post(BOOTHS.CREATE_POLLING_STATION, body),
  updatePollingStation: (id, body) => put(BOOTHS.UPDATE_POLLING_STATION(id), body),
  deletePollingStation: (id)       => del(BOOTHS.DELETE_POLLING_STATION(id)),

  // Localities
  listLocalities:      ()          => get(BOOTHS.LOCALITIES),
  createLocality:      (body)      => post(BOOTHS.CREATE_LOCALITY, body),
  updateLocality:      (id, body)  => put(BOOTHS.UPDATE_LOCALITY(id), body),
  deleteLocality:      (id)        => del(BOOTHS.DELETE_LOCALITY(id)),
  getLocalityCoverage: (id)        => get(BOOTHS.LOCALITY_COVERAGE(id)),

  // Booths
  list: (params = {}) => {
    const q = new URLSearchParams(params).toString();
    return get(BOOTHS.LIST + (q ? `?${q}` : ""));
  },
  get:              (id)       => get(BOOTHS.GET(id)),
  getStats:         (id)       => get(BOOTHS.STATS(id)),
  getLocalityStats: (id)       => get(BOOTHS.LOCALITY_STATS(id)),
  getNotes:         (id, params = {}) => { const q = new URLSearchParams(params).toString(); return get(BOOTHS.NOTES(id) + (q ? `?${q}` : "")); },
  addNote:          (id, body) => post(BOOTHS.NOTES(id), body),
  create:           (body)     => post(BOOTHS.CREATE, body),
  update:           (id, body) => put(BOOTHS.UPDATE(id), body),
  delete:           (id)       => del(BOOTHS.DELETE(id)),
  archive:          (id, body) => patch(BOOTHS.ARCHIVE(id), body),
  getCoverage:      (id)       => get(BOOTHS.COVERAGE(id)),
  bulkImport:       (formData) => upload(BOOTHS.BULK_IMPORT, formData),
};

// ── Voters ────────────────────────────────────────────────────────────────────
export const votersApi = {
  list: (params = {}) => {
    const q = new URLSearchParams(
      Object.entries(params).filter(([, v]) => v !== undefined && v !== "")
    ).toString();
    return get(VOTERS.LIST + (q ? `?${q}` : ""));
  },
  get:             (id)       => get(VOTERS.GET(id)),
  update:          (id, body) => put(VOTERS.UPDATE(id), body),
  patch:           (id, body) => patch(VOTERS.PATCH(id), body),
  delete:          (id, body) => del(VOTERS.DELETE(id), body),
  import:          (formData) => upload(VOTERS.IMPORT, formData),
  listImports:     ()         => get(VOTERS.IMPORTS),
  getImport:       (id)       => get(VOTERS.IMPORT_GET(id)),
  rollbackImport:  (id)       => post(VOTERS.IMPORT_ROLLBACK(id), {}),
  getContactLogs:  (id)       => get(VOTERS.CONTACT_LOGS(id)),
  addContactLog:   (id, body) => post(VOTERS.CONTACT_LOGS(id), body),
  occupations:     ()         => get(VOTERS.OCCUPATIONS),
  areaStats: (params = {}) => {
    const q = new URLSearchParams(
      Object.entries(params).filter(([, v]) => v !== undefined && v !== "")
    ).toString();
    return get(VOTERS.AREA_STATS + (q ? `?${q}` : ""));
  },
  export: (params = {}) => {
    const q = new URLSearchParams(
      Object.entries(params).filter(([, v]) => v !== undefined && v !== "")
    ).toString();
    return get(VOTERS.EXPORT + (q ? `?${q}` : ""));
  },
};

// ── Voter Families ────────────────────────────────────────────────────────────
export const voterFamiliesApi = {
  list: (params = {}) => {
    const q = new URLSearchParams(
      Object.entries(params).filter(([, v]) => v !== undefined && v !== "")
    ).toString();
    return get(VOTER_FAMILIES.LIST + (q ? `?${q}` : ""));
  },
  get:          (id)            => get(VOTER_FAMILIES.GET(id)),
  create:       (body)          => post(VOTER_FAMILIES.CREATE, body),
  update:       (id, body)      => put(VOTER_FAMILIES.UPDATE(id), body),
  remove:       (id)            => del(VOTER_FAMILIES.DELETE(id)),
  addMember:    (id, recordId, shift = false)  => {
    const body = typeof recordId === 'object' ? recordId : { recordId, shift };
    return post(VOTER_FAMILIES.ADD_MEMBER(id), body);
  },
  removeMember: (id, recordId)  => del(VOTER_FAMILIES.REMOVE_MEMBER(id, recordId)),
};

// ── Notifications ─────────────────────────────────────────────────────────────
export const notificationsApi = {
  list:        (params = {}) => { const q = new URLSearchParams(params).toString(); return get(NOTIFICATIONS.LIST + (q ? `?${q}` : "")); },
  unreadCount: ()    => get(NOTIFICATIONS.UNREAD),
  markRead:    (id)  => patch(NOTIFICATIONS.READ_ONE(id), {}),
  markAllRead: ()    => patch(NOTIFICATIONS.READ_ALL, {}),
};

// ── Shifts ────────────────────────────────────────────────────────────────────
export const shiftsApi = {
  list: (params = {}) => {
    const q = new URLSearchParams(
      Object.entries(params).filter(([, v]) => v !== undefined && v !== "")
    ).toString();
    return get(SHIFTS.LIST + (q ? `?${q}` : ""));
  },
  get:    (id)       => get(SHIFTS.GET(id)),
  create: (body)     => post(SHIFTS.CREATE, body),
  update: (id, body) => put(SHIFTS.UPDATE(id), body),
  delete: (id)       => del(SHIFTS.DELETE(id)),
};

// ── CheckIns ──────────────────────────────────────────────────────────────────
export const checkinsApi = {
  list: (params = {}) => {
    const q = new URLSearchParams(
      Object.entries(params).filter(([, v]) => v !== undefined && v !== "")
    ).toString();
    return get(CHECKINS.LIST + (q ? `?${q}` : ""));
  },
};

// ── Shift Locations ───────────────────────────────────────────────────────────
export const shiftLocationsApi = {
  live:  ()            => get(SHIFT_LOCATIONS.LIVE),
  trail: (params = {}) => {
    const q = new URLSearchParams(
      Object.entries(params).filter(([, v]) => v !== undefined && v !== "")
    ).toString();
    return get(SHIFT_LOCATIONS.TRAIL + (q ? `?${q}` : ""));
  },
  trailWithVisits: (shiftId) => {
    const q = new URLSearchParams({ shiftId, withVisits: "true" }).toString();
    return get(SHIFT_LOCATIONS.TRAIL + `?${q}`);
  },
};

// ── Tasks ─────────────────────────────────────────────────────────────────────
export const tasksApi = {
  list: (params = {}) => {
    const q = new URLSearchParams(Object.entries(params).filter(([, v]) => v !== undefined && v !== "")).toString();
    return get(TASKS.LIST + (q ? `?${q}` : ""));
  },
  get:           (id)       => get(TASKS.GET(id)),
  create:        (body)     => post(TASKS.CREATE, body),
  updateStatus:  (id, body) => patch(TASKS.STATUS(id), body),
  reassign:      (id, body) => post(TASKS.REASSIGN(id), body),
  escalate:      (id, body) => post(TASKS.ESCALATE(id), body),
  toggleChecklist: (id, idx) => post(TASKS.CHECKLIST_ITEM(id, idx), {}),
};

// ── Timesheets ────────────────────────────────────────────────────────────────
export const timesheetsApi = {
  list: (params = {}) => {
    const q = new URLSearchParams(Object.entries(params).filter(([, v]) => v !== undefined && v !== "")).toString();
    return get(TIMESHEETS.LIST + (q ? `?${q}` : ""));
  },
  get:            (id)       => get(TIMESHEETS.GET(id)),
  create:         (body)     => post(TIMESHEETS.CREATE, body),
  submit:         (id)       => post(TIMESHEETS.SUBMIT(id), {}),
  approve:        (id)       => patch(TIMESHEETS.APPROVE(id), {}),
  requestCorrection: (id, body) => post(TIMESHEETS.CORRECTION(id), body),
};

// ── Meetings ──────────────────────────────────────────────────────────────────
export const meetingsApi = {
  list: (params = {}) => {
    const q = new URLSearchParams(Object.entries(params).filter(([, v]) => v !== undefined && v !== "")).toString();
    return get(MEETINGS.LIST + (q ? `?${q}` : ""));
  },
  get:              (id)       => get(MEETINGS.GET(id)),
  create:           (body)     => post(MEETINGS.CREATE, body),
  update:           (id, body) => put(MEETINGS.UPDATE(id), body),
  cancel:           (id)       => del(MEETINGS.DELETE(id)),
  uploadImage:      (form)     => upload(MEETINGS.UPLOAD_IMAGE, form),
  rsvp:             (id, body) => post(MEETINGS.RSVP(id), body),
  start:            (id)       => post(MEETINGS.START(id), {}),
  recordAttendance: (id, body) => post(MEETINGS.ATTENDANCE(id), body),
  saveMinutes:      (id, body) => post(MEETINGS.MINUTES(id), body),
  createFollowUpTasks: (id, body) => post(MEETINGS.FOLLOW_UP_TASKS(id), body),
};

// ── Area Assignments ──────────────────────────────────────────────────────────
export const areaAssignmentsApi = {
  list: (params = {}) => {
    const qs = new URLSearchParams(
      Object.entries(params).filter(([, v]) => v !== undefined && v !== "")
    ).toString();
    return get(AREA_ASSIGNMENTS.LIST + (qs ? `?${qs}` : ""));
  },
  myBooths:        (userId)               => get(`/api/area-assignments/my-booths${userId ? `?userId=${userId}` : ''}`),
  create:          (body)                  => post(AREA_ASSIGNMENTS.CREATE, body),
  delete:          (id)                    => del(AREA_ASSIGNMENTS.DELETE(id)),
  conflicts:       ()                      => get(AREA_ASSIGNMENTS.CONFLICTS),
  batchSet:        (userId, assignments)   => put(AREA_ASSIGNMENTS.BATCH_SET(userId), { assignments }),
  getManagerAreas: (managerId)             => get(AREA_ASSIGNMENTS.MANAGER_AREAS(managerId)),
};

// ── Vote Days ─────────────────────────────────────────────────────────────────
export const voteDayApi = {
  list:       ()           => get(VOTE_DAYS.LIST),
  getActive:  ()           => get(VOTE_DAYS.ACTIVE),
  get:        (id)         => get(VOTE_DAYS.GET(id)),
  create:     (body)       => post(VOTE_DAYS.CREATE, body),
  setStatus:  (id, status) => patch(VOTE_DAYS.STATUS(id), { status }),
  markVotes:  (id, votes)  => post(VOTE_DAYS.MARK_VOTES(id), { votes }),
  getStats:   (id)         => get(VOTE_DAYS.STATS(id)),
  getVoters:  (id, params = {}) => {
    const qs = new URLSearchParams(
      Object.entries(params).filter(([, v]) => v !== undefined && v !== '')
    ).toString();
    return get(VOTE_DAYS.VOTERS(id) + (qs ? `?${qs}` : ''));
  },
  getRecent:         (id)         => get(VOTE_DAYS.RECENT(id)),
  getTurnoutHistory: (id)         => get(VOTE_DAYS.TURNOUT_HISTORY(id)),
  listIncidents:     (id, params = {}) => {
    const qs = new URLSearchParams(Object.entries(params).filter(([, v]) => v !== undefined && v !== '')).toString();
    return get(VOTE_DAYS.INCIDENTS(id) + (qs ? `?${qs}` : ''));
  },
  createIncident:  (id, body)        => post(VOTE_DAYS.INCIDENTS(id), body),
  updateIncident:  (id, iid, body)   => patch(VOTE_DAYS.INCIDENT(id, iid), body),
};

// ── Ground Surveys ────────────────────────────────────────────────────────────
export const surveysApi = {
  list: (params = {}) => {
    const qs = new URLSearchParams(
      Object.entries(params).filter(([, v]) => v !== undefined && v !== '')
    ).toString();
    return get(SURVEYS.LIST + (qs ? `?${qs}` : ''));
  },
  getLocalitiesAndBooths:    ()           => get(SURVEYS.LOCALITIES_AND_BOOTHS),
  getAllLocalitiesAndBooths:  ()           => get(SURVEYS.ALL_LOCALITIES_BOOTHS),
  get:                       (id)         => get(SURVEYS.GET(id)),
  create:                    (body)       => post(SURVEYS.CREATE, body),
  update:                    (id, body)   => put(SURVEYS.UPDATE(id), body),
  updateMapping:             (id, body)   => patch(SURVEYS.UPDATE_MAPPING(id), body),
  cloneForBooth:             (id, body)   => post(SURVEYS.CLONE_FOR_BOOTH(id), body),
  addKeyPerson:              (body)       => post(SURVEYS.ADD_KEY_PERSON, body),
};

// ── Dynamic Survey Builder (Module 05) ────────────────────────────────────────
export const surveyBuilderApi = {
  list: (params = {}) => {
    const qs = new URLSearchParams(
      Object.entries(params).filter(([, v]) => v !== undefined && v !== '')
    ).toString();
    return get(SURVEY_BUILDER.LIST + (qs ? `?${qs}` : ''));
  },
  create:         (body)       => post(SURVEY_BUILDER.CREATE, body),
  get:            (id)         => get(SURVEY_BUILDER.GET(id)),
  update:         (id, body)   => put(SURVEY_BUILDER.UPDATE(id), body),
  publish:        (id)         => post(SURVEY_BUILDER.PUBLISH(id)),
  close:          (id)         => post(SURVEY_BUILDER.CLOSE(id)),
  delete:         (id)         => del(SURVEY_BUILDER.DELETE(id)),
  getResults:     (id, params = {}) => {
    const qs = new URLSearchParams(
      Object.entries(params).filter(([, v]) => v !== undefined && v !== '')
    ).toString();
    return get(SURVEY_BUILDER.RESULTS(id) + (qs ? `?${qs}` : ''));
  },
  getPublicSchema:(qrToken)    => get(SURVEY_BUILDER.PUBLIC_SCHEMA(qrToken)),
  submitResponse: (id, body)   => post(SURVEY_BUILDER.SUBMIT_RESPONSE(id), body),
  batchSync:      (id, body)   => post(SURVEY_BUILDER.BATCH_SYNC(id), body),
  uploadFile:     (formData)   => upload(SURVEY_BUILDER.UPLOAD, formData),
};

// ── Inventory & Consumables ───────────────────────────────────────────────────
export const inventoryApi = {
  list: (params = {}) => {
    const qs = new URLSearchParams(
      Object.entries(params).filter(([, v]) => v !== undefined && v !== '')
    ).toString();
    return get(INVENTORY.LIST + (qs ? `?${qs}` : ''));
  },
  get:             (id) => get(INVENTORY.GET(id)),
  create:          (body) => post(INVENTORY.CREATE, body),
  update:          (id, body) => put(INVENTORY.UPDATE(id), body),
  delete:          (id) => del(INVENTORY.DELETE(id)),
  recordMovement:  (id, body) => (body instanceof FormData ? upload(INVENTORY.RECORD_MOVEMENT(id), body) : post(INVENTORY.RECORD_MOVEMENT(id), body)),
  getMovements:    (id, params = {}) => {
    const qs = new URLSearchParams(
      Object.entries(params).filter(([, v]) => v !== undefined && v !== '')
    ).toString();
    return get(INVENTORY.MOVEMENTS(id) + (qs ? `?${qs}` : ''));
  },
  acknowledge:     (id) => post(INVENTORY.ACKNOWLEDGE(id)),
  requestWriteOff: (id, body) => (body instanceof FormData ? upload(INVENTORY.WRITE_OFF_REQUEST(id), body) : post(INVENTORY.WRITE_OFF_REQUEST(id), body)),
  listWriteOffRequests: (params = {}) => {
    const qs = new URLSearchParams(
      Object.entries(params).filter(([, v]) => v !== undefined && v !== '')
    ).toString();
    return get(INVENTORY.WRITE_OFF_REQUESTS + (qs ? `?${qs}` : ''));
  },
  approveWriteOff: (id, body) => patch(INVENTORY.APPROVE_WRITE_OFF(id), body),
  getReconciliation: (params = {}) => {
    const qs = new URLSearchParams(
      Object.entries(params).filter(([, v]) => v !== undefined && v !== '')
    ).toString();
    return get(INVENTORY.RECONCILIATION + (qs ? `?${qs}` : ''));
  },
  myItems:         () => get(INVENTORY.MY_ITEMS),
};

// ── Teams ─────────────────────────────────────────────────────────────────────
export const teamsApi = {
  list:         ()           => get(TEAMS.LIST),
  get:          (id)         => get(TEAMS.GET(id)),
  create:       (body)       => post(TEAMS.CREATE, body),
  update:       (id, body)   => patch(TEAMS.UPDATE(id), body),
  delete:       (id)         => del(TEAMS.DELETE(id)),
  addMember:    (id, userId) => post(TEAMS.ADD_MEMBER(id), { userId }),
  removeMember: (id, userId) => del(TEAMS.REMOVE_MEMBER(id, userId)),
};

// ── Asset Register ────────────────────────────────────────────────────────────
export const assetsApi = {
  list: (params = {}) => {
    const qs = new URLSearchParams(
      Object.entries(params).filter(([, v]) => v !== undefined && v !== '')
    ).toString();
    return get(ASSETS.LIST + (qs ? `?${qs}` : ''));
  },
  get:         (id) => get(ASSETS.GET(id)),
  create:      (body) => post(ASSETS.CREATE, body),
  update:      (id, body) => patch(ASSETS.UPDATE(id), body),
  delete:      (id) => del(ASSETS.DELETE(id)),
  reportIssue: (id, body) => (body instanceof FormData ? upload(ASSETS.REPORT_ISSUE(id), body) : post(ASSETS.REPORT_ISSUE(id), body)),
  myAssets:    () => get(ASSETS.MY_ASSETS),
};

// ── Grievances & Resolution Desk ──────────────────────────────────────────────
export const grievancesApi = {
  list: (params = {}) => {
    const qs = new URLSearchParams(
      Object.entries(params).filter(([, v]) => v !== undefined && v !== '' && v !== null)
    ).toString();
    return get(GRIEVANCES.LIST + (qs ? `?${qs}` : ''));
  },
  get:             (id) => get(GRIEVANCES.GET(id)),
  create:          (body) => (body instanceof FormData ? upload(GRIEVANCES.CREATE, body) : post(GRIEVANCES.CREATE, body)),
  assign:          (id, body) => post(GRIEVANCES.ASSIGN(id), body),
  updateStatus:    (id, body) => patch(GRIEVANCES.UPDATE_STATUS(id), body),
  addEvent:        (id, body) => (body instanceof FormData ? upload(GRIEVANCES.ADD_EVENT(id), body) : post(GRIEVANCES.ADD_EVENT(id), body)),
  reopen:          (id, body) => post(GRIEVANCES.REOPEN(id), body),
  submitFeedback:  (id, body) => post(GRIEVANCES.FEEDBACK(id), body),
  getPublicStatus: (ticketId) => get(GRIEVANCES.PUBLIC_STATUS(ticketId)),
  aggregate:       () => get(GRIEVANCES.AGGREGATE),
};

// ── Dashboard ─────────────────────────────────────────────────────────────────
export const dashboardApi = {
  stats: () => get(DASHBOARD.STATS),
};

// ── Special Notifications ─────────────────────────────────────────────────────
export const specialNotificationsApi = {
  list: (params = {}) => {
    const qs = new URLSearchParams(
      Object.entries(params).filter(([, v]) => v !== undefined && v !== '' && v !== null)
    ).toString();
    return get(SPECIAL_NOTIFICATIONS.LIST + (qs ? `?${qs}` : ''));
  },
  send: (body) => post(SPECIAL_NOTIFICATIONS.SEND, body),
  get:  (id)   => get(SPECIAL_NOTIFICATIONS.GET(id)),
};

// ── WhatsApp ──────────────────────────────────────────────────────────────────
export const whatsappApi = {
  status:       ()            => get(WHATSAPP.STATUS),
  numbers:      ()            => get(WHATSAPP.NUMBERS),
  selectNumber: (numberId)    => post(WHATSAPP.SELECT_NUMBER, { numberId }),
  recipients:   (params = {}) => {
    const query = new URLSearchParams(
      Object.entries(params).filter(([, v]) => v !== undefined && v !== '' && v !== null)
    ).toString();
    return get(WHATSAPP.RECIPIENTS + (query ? `?${query}` : ''));
  },
  send:         (formData)    => upload(WHATSAPP.SEND, formData),
  messages:     (params = {}) => {
    const query = new URLSearchParams(
      Object.entries(params).filter(([, v]) => v !== undefined && v !== '' && v !== null)
    ).toString();
    return get(WHATSAPP.MESSAGES + (query ? `?${query}` : ''));
  },
  get:          (id)          => get(WHATSAPP.GET(id)),
};

// ── Sakhi Incentives (MMMDSY) ─────────────────────────────────────────────────
export const sakhiIncentivesApi = {
  list: (params = {}) => {
    const qs = new URLSearchParams(
      Object.entries(params).filter(([, v]) => v !== undefined && v !== '' && v !== null)
    ).toString();
    return get(`${SAKHI_INCENTIVES.LIST}${qs ? `?${qs}` : ''}`);
  },
  stats:  (params = {}) => {
    const qs = new URLSearchParams(
      Object.entries(params).filter(([, v]) => v !== undefined && v !== '' && v !== null)
    ).toString();
    return get(`${SAKHI_INCENTIVES.STATS}${qs ? `?${qs}` : ''}`);
  },
  get:    (id)       => get(SAKHI_INCENTIVES.GET(id)),
  create: (body)     => post(SAKHI_INCENTIVES.CREATE, body),
  update: (id, body) => put(SAKHI_INCENTIVES.UPDATE(id), body),
  delete: (id)       => del(SAKHI_INCENTIVES.DELETE(id)),

  // Beneficiary methods
  listBeneficiaries:        (sakhiId)         => get(SAKHI_INCENTIVES.BENEFICIARIES_LIST(sakhiId)),
  createBeneficiary:        (sakhiId, body)   => post(SAKHI_INCENTIVES.BENEFICIARY_CREATE(sakhiId), body),
  updateBeneficiary:        (sakhiId, id, body) => put(SAKHI_INCENTIVES.BENEFICIARY_UPDATE(sakhiId, id), body),
  deleteBeneficiary:        (sakhiId, id)     => del(SAKHI_INCENTIVES.BENEFICIARY_DELETE(sakhiId, id)),
  validateBeneficiaryBulk:  (sakhiId, formData) => post(SAKHI_INCENTIVES.BENEFICIARY_BULK_VALIDATE(sakhiId), formData, { headers: { 'Content-Type': 'multipart/form-data' } }),
  confirmBeneficiaryBulk:   (sakhiId, body)   => post(SAKHI_INCENTIVES.BENEFICIARY_BULK_CONFIRM(sakhiId), body),
};

// ── DO Letters ────────────────────────────────────────────────────────────────
export const doLettersApi = {
  list: (params = {}) => {
    const qs = new URLSearchParams(
      Object.entries(params).filter(([, v]) => v !== undefined && v !== '' && v !== null)
    ).toString();
    return get(`${DO_LETTERS.LIST}${qs ? `?${qs}` : ''}`);
  },
  stats:  (params = {}) => {
    const qs = new URLSearchParams(
      Object.entries(params).filter(([, v]) => v !== undefined && v !== '' && v !== null)
    ).toString();
    return get(`${DO_LETTERS.STATS}${qs ? `?${qs}` : ''}`);
  },
  get:    (id)       => get(DO_LETTERS.GET(id)),
  create: (formDataOrBody) => {
    if (typeof FormData !== 'undefined' && formDataOrBody instanceof FormData) {
      return upload(DO_LETTERS.CREATE, formDataOrBody);
    }
    return post(DO_LETTERS.CREATE, formDataOrBody);
  },
  update: (id, formDataOrBody) => {
    if (typeof FormData !== 'undefined' && formDataOrBody instanceof FormData) {
      return upload(DO_LETTERS.UPDATE(id), formDataOrBody);
    }
    return put(DO_LETTERS.UPDATE(id), formDataOrBody);
  },
  delete: (id)       => del(DO_LETTERS.DELETE(id)),
  uploadFile: (formData) => upload(DO_LETTERS.UPLOAD, formData),
};

// ── Visitor Logs (Visiting Management) ────────────────────────────────────────
export const visitorLogsApi = {
  list: (params = {}) => {
    const qs = new URLSearchParams(
      Object.entries(params).filter(([, v]) => v !== undefined && v !== '' && v !== null)
    ).toString();
    return get(`${VISITOR_LOGS.LIST}${qs ? `?${qs}` : ''}`);
  },
  stats:  (params = {}) => {
    const qs = new URLSearchParams(
      Object.entries(params).filter(([, v]) => v !== undefined && v !== '' && v !== null)
    ).toString();
    return get(`${VISITOR_LOGS.STATS}${qs ? `?${qs}` : ''}`);
  },
  get:    (id)       => get(VISITOR_LOGS.GET(id)),
  create: (body)     => post(VISITOR_LOGS.CREATE, body),
  update: (id, body) => put(VISITOR_LOGS.UPDATE(id), body),
  delete: (id)       => del(VISITOR_LOGS.DELETE(id)),
};

// ── Booth Committee ──────────────────────────────────────────────────────────
export const boothCommitteeApi = {
  list: (params = {}) => {
    const q = new URLSearchParams(params).toString();
    return get(BOOTH_COMMITTEE.LIST + (q ? `?${q}` : ""));
  },
  get:    (id)       => get(BOOTH_COMMITTEE.GET(id)),
  create: (body)     => post(BOOTH_COMMITTEE.CREATE, body),
  update: (id, body) => put(BOOTH_COMMITTEE.UPDATE(id), body),
  delete: (id)       => del(BOOTH_COMMITTEE.DELETE(id)),
  validateBulk: (body) => post(BOOTH_COMMITTEE.VALIDATE_BULK, body),
  confirmBulk:  (body) => post(BOOTH_COMMITTEE.CONFIRM_BULK, body),
};

// ── App Version ───────────────────────────────────────────────────────────────
export const appVersionApi = {
  getRequired: async () => {
    const res = await get(APP_VERSION.REQUIRED);
    if (res?.success) return res.data;
    throw new Error(res?.message || 'Failed to fetch required version');
  },
  upload: async (formData) => {
    const res = await upload(APP_VERSION.UPLOAD, formData);
    if (res?.success) return res.data;
    throw new Error(res?.message || 'Failed to upload version');
  },
  getHistory: async () => {
    const res = await get(APP_VERSION.HISTORY);
    if (res?.success) return res.data || [];
    throw new Error(res?.message || 'Failed to fetch version history');
  },
  delete: async (id) => {
    const res = await del(APP_VERSION.DELETE(id));
    if (res?.success) return res.data;
    throw new Error(res?.message || 'Failed to delete version');
  },
};

export const callingLocksApi = {
  list:    ()                        => get(CALLING_LOCKS.LIST),
  acquire: (contactId, body)         => post(CALLING_LOCKS.ACQUIRE(contactId), body),
  release: (contactId, agentId)      => del(`${CALLING_LOCKS.RELEASE(contactId)}?agentId=${agentId}`),
};

export const keyPersonCategoriesApi = {
  list:   ()           => get(KEY_PERSON_CATEGORIES.LIST),
  get:    (id)         => get(KEY_PERSON_CATEGORIES.GET(id)),
  create: (body)       => post(KEY_PERSON_CATEGORIES.CREATE, body),
  update: (id, body)   => put(KEY_PERSON_CATEGORIES.UPDATE(id), body),
  delete: (id)         => del(KEY_PERSON_CATEGORIES.DELETE(id)),
};

export const keyPersonsApi = {
  list: (params = {}) => {
    const qs = new URLSearchParams(Object.entries(params).filter(([, v]) => v !== undefined && v !== '' && v !== null)).toString();
    return get(KEY_PERSONS.LIST + (qs ? `?${qs}` : ''));
  },
  add:            (body)         => post(KEY_PERSONS.CREATE, body),
  bulkUpload:     (body)         => post(KEY_PERSONS.BULK_UPLOAD, body),
  bulkValidate:   (formData)     => post(KEY_PERSONS.BULK_VALIDATE, formData, { headers: { "Content-Type": "multipart/form-data" } }),
  bulkConfirm:    (body)         => post(KEY_PERSONS.BULK_CONFIRM, body),
  listByBooth:    (boothId)      => get(KEY_PERSONS.BY_BOOTH(boothId)),
  listByLocality: (localityId)   => get(KEY_PERSONS.BY_LOCALITY(localityId)),
  delete:         (id)           => del(KEY_PERSONS.DELETE(id)),
};
