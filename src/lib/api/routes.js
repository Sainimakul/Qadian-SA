export const AUTH = {
  LOGIN: '/api/auth/login',
};

export const TEAMS = {
  LIST:          '/api/teams',
  GET:           (id) => `/api/teams/${id}`,
  CREATE:        '/api/teams',
  UPDATE:        (id) => `/api/teams/${id}`,
  DELETE:        (id) => `/api/teams/${id}`,
  ADD_MEMBER:    (id) => `/api/teams/${id}/members`,
  REMOVE_MEMBER: (id, userId) => `/api/teams/${id}/members/${userId}`,
};

export const USERS = {
  LIST:   '/api/users',
  GET:    (id) => `/api/users/${id}`,
  CREATE: '/api/users',
  UPDATE: (id) => `/api/users/${id}`,
  DELETE: (id) => `/api/users/${id}`,
};

export const VOLUNTEERS = {
  PERF_SUMMARY:  '/api/volunteers/performance/summary',
  PERF_LIST:     '/api/volunteers/performance/list',
  PERF_TOP:      '/api/volunteers/performance/top',
  PERF_BY_BOOTH: '/api/volunteers/performance/by-booth',
  PERF_TREND:    '/api/volunteers/performance/trend',
  PROFILE:      (id) => `/api/volunteers/${id}/profile`,
  BOOTHS:       (id) => `/api/volunteers/${id}/booths`,
  TASKS:        (id) => `/api/volunteers/${id}/tasks`,
  ACTIVITY:     (id) => `/api/volunteers/${id}/activity`,
  INTERACTIONS: (id) => `/api/volunteers/${id}/interactions`,
  ISSUES:       (id) => `/api/volunteers/${id}/issues`,
  SURVEYS:      (id) => `/api/volunteers/${id}/surveys`,
  ATTENDANCE:   (id) => `/api/volunteers/${id}/attendance`,
  NOTES:        (id) => `/api/volunteers/${id}/notes`,
  ADD_NOTE:  '/api/volunteers/notes',
};

export const BOOTHS = {
  LIST:    '/api/booths',
  GET:     (id) => `/api/booths/${id}`,
  STATS:   (id) => `/api/booths/${id}/stats`,
  NOTES:   (id) => `/api/booths/${id}/notes`,
  CREATE:  '/api/booths',
  UPDATE:  (id) => `/api/booths/${id}`,
  DELETE:  (id) => `/api/booths/${id}`,
  ARCHIVE: (id) => `/api/booths/${id}/archive`,
  COVERAGE: (id) => `/api/booths/${id}/coverage`,
  BULK_IMPORT: '/api/booths/bulk-import',

  LOCALITIES:          '/api/booths/localities',
  CREATE_LOCALITY:     '/api/booths/localities',
  UPDATE_LOCALITY:     (id) => `/api/booths/localities/${id}`,
  DELETE_LOCALITY:     (id) => `/api/booths/localities/${id}`,
  LOCALITY_STATS:      (id) => `/api/booths/localities/${id}/stats`,
  LOCALITY_COVERAGE:   (id) => `/api/booths/localities/${id}/coverage`,

  POLLING_STATIONS:        '/api/booths/polling-stations',
  CREATE_POLLING_STATION:  '/api/booths/polling-stations',
  UPDATE_POLLING_STATION:  (id) => `/api/booths/polling-stations/${id}`,
  DELETE_POLLING_STATION:  (id) => `/api/booths/polling-stations/${id}`,
};

export const VOTERS = {
  LIST:            '/api/voters',
  EXPORT:          '/api/voters/export',
  OCCUPATIONS:     '/api/voters/occupations',
  AREA_STATS:      '/api/voters/area-stats',
  GET:             (id) => `/api/voters/${id}`,
  UPDATE:          (id) => `/api/voters/${id}`,
  PATCH:           (id) => `/api/voters/${id}`,
  DELETE:          (id) => `/api/voters/${id}`,
  IMPORT:          '/api/voters/import',
  IMPORTS:         '/api/voters/imports',
  IMPORT_GET:      (id) => `/api/voters/imports/${id}`,
  IMPORT_ROLLBACK: (id) => `/api/voters/imports/${id}/rollback`,
  CONTACT_LOGS:    (id) => `/api/voters/${id}/contact-logs`,
};

export const VOTER_FAMILIES = {
  LIST:          '/api/voter-families',
  GET:           (id) => `/api/voter-families/${id}`,
  CREATE:        '/api/voter-families',
  UPDATE:        (id) => `/api/voter-families/${id}`,
  DELETE:        (id) => `/api/voter-families/${id}`,
  ADD_MEMBER:    (id) => `/api/voter-families/${id}/members`,
  REMOVE_MEMBER: (id, recordId) => `/api/voter-families/${id}/members/${recordId}`,
};

export const AREA_ASSIGNMENTS = {
  LIST:          '/api/area-assignments',
  CREATE:        '/api/area-assignments',
  DELETE:        (id)        => `/api/area-assignments/${id}`,
  CONFLICTS:     '/api/area-assignments/conflicts',
  BATCH_SET:     (userId)    => `/api/area-assignments/user/${userId}`,
  MANAGER_AREAS: (managerId) => `/api/area-assignments/manager/${managerId}/areas`,
};

export const NOTIFICATIONS = {
  LIST:     '/api/notifications',
  UNREAD:   '/api/notifications/unread',
  READ_ALL: '/api/notifications/read-all',
  READ_ONE: (id) => `/api/notifications/${id}/read`,
};

export const SHIFTS = {
  LIST:   '/api/shifts',
  GET:    (id) => `/api/shifts/${id}`,
  CREATE: '/api/shifts',
  UPDATE: (id) => `/api/shifts/${id}`,
  DELETE: (id) => `/api/shifts/${id}`,
};

export const CHECKINS = {
  LIST: '/api/checkins',
};

export const TASKS = {
  LIST:            '/api/tasks',
  MY:              '/api/tasks/my',
  GET:             (id) => `/api/tasks/${id}`,
  CREATE:          '/api/tasks',
  STATUS:          (id) => `/api/tasks/${id}/status`,
  REASSIGN:        (id) => `/api/tasks/${id}/reassign`,
  ESCALATE:        (id) => `/api/tasks/${id}/escalate`,
  CHECKLIST_ITEM:  (id, idx) => `/api/tasks/${id}/checklist/${idx}`,
};

export const TIMESHEETS = {
  LIST:       '/api/timesheets',
  GET:        (id) => `/api/timesheets/${id}`,
  CREATE:     '/api/timesheets',
  SUBMIT:     (id) => `/api/timesheets/${id}/submit`,
  APPROVE:    (id) => `/api/timesheets/${id}/approve`,
  CORRECTION: (id) => `/api/timesheets/${id}/correction`,
};

export const SHIFT_LOCATIONS = {
  RECORD: '/api/shift-locations',
  LIVE:   '/api/shift-locations/live',
  TRAIL:  '/api/shift-locations',
};

export const VOTE_DAYS = {
  LIST:         '/api/vote-days',
  ACTIVE:       '/api/vote-days/active',
  GET:          (id) => `/api/vote-days/${id}`,
  CREATE:       '/api/vote-days',
  STATUS:       (id) => `/api/vote-days/${id}/status`,
  MARK_VOTES:   (id) => `/api/vote-days/${id}/votes`,
  STATS:        (id) => `/api/vote-days/${id}/stats`,
  VOTERS:           (id) => `/api/vote-days/${id}/voters`,
  RECENT:           (id) => `/api/vote-days/${id}/recent`,
  TURNOUT_HISTORY:  (id) => `/api/vote-days/${id}/turnout-history`,
  INCIDENTS:        (id) => `/api/vote-days/${id}/incidents`,
  INCIDENT:         (id, iid) => `/api/vote-days/${id}/incidents/${iid}`,
};

export const MEETINGS = {
  LIST:            '/api/meetings',
  GET:             (id) => `/api/meetings/${id}`,
  CREATE:          '/api/meetings',
  UPDATE:          (id) => `/api/meetings/${id}`,
  DELETE:          (id) => `/api/meetings/${id}`,
  UPLOAD_IMAGE:    '/api/meetings/upload-image',
  RSVP:            (id) => `/api/meetings/${id}/rsvp`,
  START:           (id) => `/api/meetings/${id}/start`,
  ATTENDANCE:      (id) => `/api/meetings/${id}/attendance`,
  MINUTES:         (id) => `/api/meetings/${id}/minutes`,
  FOLLOW_UP_TASKS: (id) => `/api/meetings/${id}/follow-up-tasks`,
};

export const SURVEYS = {
  LIST:                  '/api/ground-surveys',
  CREATE:                '/api/ground-surveys',
  LOCALITIES_AND_BOOTHS: '/api/ground-surveys/localities-and-booths',
  ALL_LOCALITIES_BOOTHS: '/api/ground-surveys/all-localities-booths',
  GET:                   (id) => `/api/ground-surveys/${id}`,
  UPDATE:                (id) => `/api/ground-surveys/${id}`,
  UPDATE_MAPPING:        (id) => `/api/ground-surveys/${id}/mapping`,
  CLONE_FOR_BOOTH:       (id) => `/api/ground-surveys/${id}/clone-for-booth`,
  ADD_KEY_PERSON:        '/api/ground-surveys/add-key-person',
};

export const SURVEY_BUILDER = {
  LIST:            '/api/surveys',
  CREATE:          '/api/surveys',
  GET:             (id) => `/api/surveys/${id}`,
  UPDATE:          (id) => `/api/surveys/${id}`,
  PUBLISH:         (id) => `/api/surveys/${id}/publish`,
  CLOSE:           (id) => `/api/surveys/${id}/close`,
  DELETE:          (id) => `/api/surveys/${id}`,
  RESULTS:         (id) => `/api/surveys/${id}/results`,
  PUBLIC_SCHEMA:   (qrToken) => `/api/surveys/public/${qrToken}`,
  SUBMIT_RESPONSE: (id) => `/api/surveys/${id}/responses`,
  BATCH_SYNC:      (id) => `/api/surveys/${id}/responses/batch`,
  UPLOAD:          '/api/surveys/upload',
};

export const INVENTORY = {
  LIST:                   '/api/inventory',
  GET:                    (id) => `/api/inventory/${id}`,
  CREATE:                 '/api/inventory',
  UPDATE:                 (id) => `/api/inventory/${id}`,
  DELETE:                 (id) => `/api/inventory/${id}`,
  MOVEMENTS:              (id) => `/api/inventory/${id}/movements`,
  RECORD_MOVEMENT:        (id) => `/api/inventory/${id}/movements`,
  ACKNOWLEDGE:            (id) => `/api/inventory/movements/${id}/acknowledge`,
  WRITE_OFF_REQUEST:      (id) => `/api/inventory/${id}/write-off-request`,
  WRITE_OFF_REQUESTS:     '/api/inventory/write-off-requests',
  APPROVE_WRITE_OFF:      (id) => `/api/inventory/movements/${id}/approve-write-off`,
  RECONCILIATION:         '/api/inventory/report/reconciliation',
  MY_ITEMS:               '/api/inventory/my-items',
};

export const ASSETS = {
  LIST:         '/api/assets',
  GET:          (id) => `/api/assets/${id}`,
  CREATE:       '/api/assets',
  UPDATE:       (id) => `/api/assets/${id}`,
  DELETE:       (id) => `/api/assets/${id}`,
  REPORT_ISSUE: (id) => `/api/assets/${id}/report-issue`,
  MY_ASSETS:    '/api/assets/my-assets',
};

export const GRIEVANCES = {
  LIST:          '/api/grievances',
  GET:           (id) => `/api/grievances/${id}`,
  CREATE:        '/api/grievances',
  ASSIGN:        (id) => `/api/grievances/${id}/assign`,
  UPDATE_STATUS: (id) => `/api/grievances/${id}/status`,
  ADD_EVENT:     (id) => `/api/grievances/${id}/events`,
  REOPEN:        (id) => `/api/grievances/${id}/reopen`,
  FEEDBACK:      (id) => `/api/grievances/${id}/feedback`,
  PUBLIC_STATUS: (ticketId) => `/api/grievances/status/${ticketId}`,
  AGGREGATE:     '/api/grievances/aggregate',
};


export const DASHBOARD = {
  STATS: '/api/dashboard/stats',
};

export const SPECIAL_NOTIFICATIONS = {
  LIST: '/api/special-notifications',
  SEND: '/api/special-notifications',
  GET:  (id) => `/api/special-notifications/${id}`,
};

export const WHATSAPP = {
  STATUS:        '/api/whatsapp/status',
  NUMBERS:       '/api/whatsapp/numbers',
  SELECT_NUMBER: '/api/whatsapp/select-number',
  RECIPIENTS:    '/api/whatsapp/recipients',
  SEND:          '/api/whatsapp/send',
  MESSAGES:      '/api/whatsapp/messages',
  GET:           (id) => `/api/whatsapp/messages/${id}`,
};

export const SAKHI_INCENTIVES = {
  LIST:   '/api/sakhi-incentives',
  STATS:  '/api/sakhi-incentives/stats',
  GET:    (id) => `/api/sakhi-incentives/${id}`,
  CREATE: '/api/sakhi-incentives',
  UPDATE: (id) => `/api/sakhi-incentives/${id}`,
  DELETE: (id) => `/api/sakhi-incentives/${id}`,
  BENEFICIARIES_LIST:             (sakhiId) => `/api/sakhi-incentives/${sakhiId}/beneficiaries`,
  BENEFICIARY_CREATE:             (sakhiId) => `/api/sakhi-incentives/${sakhiId}/beneficiaries`,
  BENEFICIARY_UPDATE:             (sakhiId, id) => `/api/sakhi-incentives/${sakhiId}/beneficiaries/${id}`,
  BENEFICIARY_DELETE:             (sakhiId, id) => `/api/sakhi-incentives/${sakhiId}/beneficiaries/${id}`,
  BENEFICIARY_BULK_VALIDATE:      (sakhiId) => `/api/sakhi-incentives/${sakhiId}/beneficiaries/bulk/validate`,
  BENEFICIARY_BULK_CONFIRM:       (sakhiId) => `/api/sakhi-incentives/${sakhiId}/beneficiaries/bulk/confirm`,
};

export const DO_LETTERS = {
  LIST:   '/api/do-letters',
  STATS:  '/api/do-letters/stats',
  GET:    (id) => `/api/do-letters/${id}`,
  CREATE: '/api/do-letters',
  UPLOAD: '/api/do-letters/upload',
  UPDATE: (id) => `/api/do-letters/${id}`,
  DELETE: (id) => `/api/do-letters/${id}`,
};

export const VISITOR_LOGS = {
  LIST:   '/api/visitor-logs',
  STATS:  '/api/visitor-logs/stats',
  GET:    (id) => `/api/visitor-logs/${id}`,
  CREATE: '/api/visitor-logs',
  UPDATE: (id) => `/api/visitor-logs/${id}`,
  DELETE: (id) => `/api/visitor-logs/${id}`,
};

export const BOOTH_COMMITTEE = {
  LIST:              '/api/booth-committee-members',
  GET:               (id) => `/api/booth-committee-members/${id}`,
  CREATE:            '/api/booth-committee-members',
  UPDATE:            (id) => `/api/booth-committee-members/${id}`,
  DELETE:            (id) => `/api/booth-committee-members/${id}`,
  VALIDATE_BULK:     '/api/booth-committee-members/bulk/validate',
  CONFIRM_BULK:      '/api/booth-committee-members/bulk/confirm',
};

export const APP_VERSION = {
  REQUIRED: '/api/app-version/required',
  UPLOAD:   '/api/app-version/upload',
  HISTORY:  '/api/app-version/history',
  DELETE:   (id) => `/api/app-version/${id}`,
};

export const CALLING_LOCKS = {
  LIST:    '/api/calling/locks',
  ACQUIRE: (contactId) => `/api/calling/locks/${contactId}`,
  RELEASE: (contactId) => `/api/calling/locks/${contactId}`,
};

export const KEY_PERSON_CATEGORIES = {
  LIST:   '/api/key-person-categories',
  CREATE: '/api/key-person-categories',
  GET:    (id) => `/api/key-person-categories/${id}`,
  UPDATE: (id) => `/api/key-person-categories/${id}`,
  DELETE: (id) => `/api/key-person-categories/${id}`,
};

export const KEY_PERSONS = {
  LIST:          '/api/key-persons',
  CREATE:        '/api/key-persons',
  BULK_UPLOAD:   '/api/key-persons/bulk-upload',
  BULK_VALIDATE: '/api/key-persons/bulk/validate',
  BULK_CONFIRM:  '/api/key-persons/bulk/confirm',
  BY_BOOTH:      (boothId)     => `/api/key-persons/booth/${boothId}`,
  BY_LOCALITY:   (localityId)  => `/api/key-persons/locality/${localityId}`,
  DELETE:        (id)          => `/api/key-persons/${id}`,
};
