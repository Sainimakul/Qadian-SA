export const ACTION_LABELS = {
  view:               "View",
  add:                "Add",
  add_for_others:     "Add for Others",
  edit:               "Edit",
  bulk_upload:        "Bulk Upload",
  delete:             "Delete",
  manage:             "Manage",
  checkin:            "Start / End Shift",
  rsvp:               "RSVP",
  request:            "Request",
  request_correction: "Request Correction",
};

export const HOME_WIDGET_ITEMS = [
  {
    key: "home.kpi_stats",
    title: "KPI Stats Card",
    description: "Total Voters, My Localities & Assigned Booths strip",
    icon: "LayoutGrid",
  },
  {
    key: "home.localities",
    title: "My Localities Section",
    description: "Horizontal assigned locality tiles & View All link",
    icon: "MapPin",
  },
  {
    key: "home.today_shift",
    title: "Today's Shift Card",
    description: "Active/scheduled shift card on Home screen",
    icon: "Clock",
  },
  {
    key: "home.live_voting",
    title: "Live Voting & Incidents Cards",
    description: "Active Vote Day and open Booth Incidents cards",
    icon: "Vote",
  },
  {
    key: "home.notifications",
    title: "Header Notification Bell",
    description: "Notification bell & unread badge in Home header",
    icon: "BellPlus",
  },
];

export const BOTTOM_TAB_ITEMS = [
  {
    key: "tab.home",
    title: "Home",
    description: "Main dashboard & quick actions tab",
    icon: "Home",
  },
  {
    key: "tab.voters",
    title: "Voters",
    description: "Electoral roll / voter list tab",
    icon: "FileText",
    moduleKey: "voters",
  },
  {
    key: "tab.team",
    title: "Team",
    description: "Team tab — shows sub-volunteers created by this user",
    icon: "Users",
    moduleKey: "team",
  },
  {
    key: "tab.shifts",
    title: "Shifts",
    description: "Shifts & check-ins tab",
    icon: "Clock",
    moduleKey: "shifts",
  },
  {
    key: "tab.tasks",
    title: "Tasks",
    description: "Tasks tab in bottom bar",
    icon: "ClipboardList",
    moduleKey: "tasks",
  },
  {
    key: "tab.meetings",
    title: "Meetings",
    description: "Meetings tab in bottom bar",
    icon: "CalendarDays",
    moduleKey: "meetings",
  },
  {
    key: "tab.issues",
    title: "Issues",
    description: "Assigned grievances tab",
    icon: "LifeBuoy",
    moduleKey: "grievances",
  },
  {
    key: "tab.do_letters",
    title: "DO Letters",
    description: "DO Letters tab in bottom bar",
    icon: "Mail",
    moduleKey: "do_letters",
  },
  {
    key: "tab.sakhi",
    title: "Sakhi Data",
    description: "Sakhi Data tab in bottom bar",
    icon: "HeartHandshake",
    moduleKey: "sakhi",
  },
  {
    key: "tab.visiting",
    title: "Visiting",
    description: "Visiting Management tab",
    icon: "UserCheck",
    moduleKey: "visiting",
  },
  {
    key: "tab.booth_committee",
    title: "Booth Committee",
    description: "Booth Committee tab in bottom bar",
    icon: "Building2",
    moduleKey: "booth_committee",
  },
  {
    key: "tab.more",
    title: "More",
    description: "More menu, profile & language tab",
    icon: "LayoutGrid",
  },
];

export const MOBILE_MODULES = [
  {
    key: "voters",
    title: "Voters & Electoral Roll",
    description: "Voter directory, booth voter lists, and profile updates",
    icon: "FileText",
    bottomTab: true,
    actions: ["view", "edit"],
  },
  {
    key: "families",
    title: "Voter Families",
    description: "Household grouping, member linking, and family party preferences",
    icon: "Users",
    actions: ["view", "add", "edit", "delete"],
  },
  {
    key: "team",
    title: "Team Management",
    description: "Manage volunteers created by this user",
    icon: "Users",
    bottomTab: true,
    actions: ["view", "add", "edit"],
  },
  {
    key: "shifts",
    title: "Shifts & Check-ins",
    description: "View shifts, schedule for yourself or your team, and check in",
    icon: "Clock",
    bottomTab: true,
    actions: ["view", "add", "add_for_others", "edit", "checkin"],
    actionLabels: { add: "Self Add", add_for_others: "Add for Others" },
  },
  {
    key: "timesheets",
    title: "Timesheets",
    description: "View, submit, and review volunteer timesheets",
    icon: "Clock",
    actions: ["view", "add", "manage"],
    roleActions: {
      volunteer: ["view", "add"],
      manager:   ["view", "add", "manage"],
    },
  },
  {
    key: "tasks",
    title: "Tasks",
    description: "Assigned tasks, checklists, completion, and task management",
    icon: "ClipboardList",
    bottomTab: true,
    actions: ["view", "add", "edit", "manage"],
    roleActions: {
      volunteer: ["view", "edit"],
      manager:   ["view", "add", "edit", "manage"],
    },
  },
  {
    key: "grievances",
    title: "Grievances",
    description: "Assigned & assisted grievances, evidence photos, and status updates",
    icon: "LifeBuoy",
    bottomTab: true,
    actions: ["view", "add", "edit"],
  },
  {
    key: "surveys",
    title: "Field Surveys",
    description: "View assigned surveys and log citizen responses",
    icon: "ClipboardCheck",
    actions: ["view", "add"],
  },
  {
    key: "inventory",
    title: "Inventory & Assets",
    description: "Confirm receipt, request items, and report damaged or lost assets",
    icon: "Package",
    actions: ["view", "edit", "request"],
  },
  {
    key: "meetings",
    title: "Meetings",
    description: "View briefings, RSVP, and create/edit meetings",
    icon: "CalendarDays",
    bottomTab: true,
    actions: ["view", "add", "edit", "rsvp"],
  },
  {
    key: "ground_surveys",
    title: "Ground Surveys",
    description: "Submit booth ground survey reports",
    icon: "FileSpreadsheet",
    actions: ["add"],
  },
  {
    key: "key_persons",
    title: "Key Persons",
    description: "Manage booth workers, leaders, categories, and bulk uploads",
    icon: "Contact",
    actions: ["view", "add", "bulk_upload"],
  },
  {
    key: "do_letters",
    title: "DO Letters",
    description: "Official D.O. letters list, add, and edit",
    icon: "Mail",
    bottomTab: true,
    actions: ["view", "add", "edit", "delete"],
  },
  {
    key: "sakhi",
    title: "MMMDSY Sakhi Data",
    description: "View, add, upload, edit, and delete Sakhi incentive records",
    icon: "HeartHandshake",
    bottomTab: true,
    actions: ["view", "add", "bulk_upload", "edit", "delete"],
  },
  {
    key: "sakhi_beneficiaries",
    title: "Sakhi Beneficiaries",
    description: "Actions for the beneficiaries linked to a Sakhi record",
    icon: "Users",
    actions: ["view", "add", "bulk_upload", "edit", "delete"],
    actionLabels: { add: "Add Manually" },
  },
  {
    key: "visiting",
    title: "Visiting Management",
    description: "Visitor log book list, entry, bulk upload, and edit",
    icon: "UserCheck",
    bottomTab: true,
    actions: ["view", "add", "bulk_upload", "edit", "delete"],
  },
  {
    key: "booth_committee",
    title: "Booth Committee",
    description: "Booth committee member directory, add, and bulk upload",
    icon: "Building2",
    bottomTab: true,
    actions: ["view", "add", "bulk_upload", "edit", "delete"],
  },
];

const SHARED_HOME_DEFAULTS = [
  "home.kpi_stats",
  "home.localities",
  "home.today_shift",
  "home.live_voting",
  "home.notifications",
];

const ALWAYS_ON_MOBILE_PERMISSIONS = [
  "notifications.view",
  "profile.view",
  "profile.edit",
  "profile.request_correction",
];

const BENEFICIARY_PERMISSIONS = [
  "sakhi_beneficiaries.view",
  "sakhi_beneficiaries.add",
  "sakhi_beneficiaries.bulk_upload",
  "sakhi_beneficiaries.edit",
  "sakhi_beneficiaries.delete",
];

export const ROLE_DEFAULT_PERMISSIONS = {
  manager: [
    ...ALWAYS_ON_MOBILE_PERMISSIONS,
    ...SHARED_HOME_DEFAULTS,
    "tab.home",
    "tab.voters",
    "tab.team",
    "tab.shifts",
    "tab.more",
    "voters.view",
    "voters.edit",
    "families.view",
    "families.add",
    "families.edit",
    "families.delete",
    "booths.view",
    "team.view",
    "team.add",
    "team.edit",
    "shifts.view",
    "shifts.add",
    "shifts.add_for_others",
    "shifts.edit",
    "shifts.checkin",
    "timesheets.view",
    "timesheets.add",
    "timesheets.manage",
    "tasks.view",
    "tasks.add",
    "tasks.edit",
    "tasks.manage",
    "grievances.view",
    "grievances.add",
    "grievances.edit",
    "surveys.view",
    "surveys.add",
    "inventory.view",
    "inventory.edit",
    "inventory.request",
    "meetings.view",
    "meetings.add",
    "meetings.edit",
    "meetings.rsvp",
    "vote_day.view",
    "vote_day.add",
    "ground_surveys.add",
    "key_persons.view",
    "key_persons.add",
    "key_persons.bulk_upload",
    "do_letters.view",
    "do_letters.add",
    "do_letters.edit",
    "do_letters.delete",
    "sakhi.view",
    "sakhi.add",
    "sakhi.bulk_upload",
    "sakhi.edit",
    "sakhi.delete",
    ...BENEFICIARY_PERMISSIONS,
    "visiting.view",
    "visiting.add",
    "visiting.bulk_upload",
    "visiting.edit",
    "visiting.delete",
    "booth_committee.view",
    "booth_committee.add",
    "booth_committee.bulk_upload",
    "booth_committee.edit",
    "booth_committee.delete",
  ],
  volunteer: [
    ...ALWAYS_ON_MOBILE_PERMISSIONS,
    ...SHARED_HOME_DEFAULTS,
    "tab.home",
    "tab.voters",
    "tab.shifts",
    "tab.more",
    "voters.view",
    "voters.edit",
    "families.view",
    "families.add",
    "families.edit",
    "families.delete",
    "booths.view",
    "shifts.view",
    "shifts.add",
    "shifts.checkin",
    "timesheets.view",
    "timesheets.add",
    "tasks.view",
    "tasks.edit",
    "grievances.view",
    "grievances.add",
    "grievances.edit",
    "surveys.view",
    "surveys.add",
    "inventory.view",
    "inventory.edit",
    "inventory.request",
    "meetings.view",
    "meetings.rsvp",
    "vote_day.view",
    "vote_day.add",
    "ground_surveys.add",
  ],
};

export const CONFIGURABLE_BOTTOM_TAB_KEYS = new Set([
  'tab.home',
  'tab.voters',
  'tab.team',
  'tab.shifts',
  'tab.more',
]);

export function getHomeWidgetsForRole() {
  return HOME_WIDGET_ITEMS;
}

export function getTabsForRole(role) {
  const norm = (role || "").toLowerCase();
  return BOTTOM_TAB_ITEMS.filter(tab => !tab.roles || tab.roles.includes(norm));
}

export function getModulesForRole(role) {
  const norm = (role || "").toLowerCase();
  return MOBILE_MODULES.filter(mod => !mod.roles || mod.roles.includes(norm));
}

export function getAllMobilePermissionKeys(role) {
  const norm = (role || "").toLowerCase();
  const tabKeys = getTabsForRole(role)
    .filter(tab => CONFIGURABLE_BOTTOM_TAB_KEYS.has(tab.key))
    .map(tab => tab.key);
  const modKeys = getModulesForRole(role).flatMap(mod => {
    const actions = (mod.roleActions && mod.roleActions[norm]) || mod.actions;
    return actions.map(action => `${mod.key}.${action}`);
  });
  return [...tabKeys, ...modKeys];
}

// Apply saved Manage Beneficiaries overrides to the split permissions.
function applyLegacyBeneficiaryPermissions(effective, stored) {
  const legacyKey = 'sakhi.manage';
  const legacyGrant = effective.has(legacyKey);
  const legacyRevoke = stored.some(token => token.startsWith('-') && token.slice(1).trim() === legacyKey);
  if (!legacyGrant && !legacyRevoke) return effective;

  const explicitKeys = new Set(stored.map(token => token.replace(/^[+-]/, '').trim()));
  for (const key of BENEFICIARY_PERMISSIONS) {
    if (explicitKeys.has(key)) continue;
    if (legacyGrant && (key !== 'sakhi_beneficiaries.bulk_upload' || effective.has('sakhi.bulk_upload'))) {
      effective.add(key);
    } else {
      effective.delete(key);
    }
  }
  effective.delete(legacyKey);
  return effective;
}

/**
 * Resolve effective mobile permission list for a manager/volunteer from stored
 * user.permissions (supports empty array -> role defaults, +/- overrides, or flat arrays).
 */
export function resolveMobilePermissions(role, rawPermissions = []) {
  const normRole = (role || "").toLowerCase();
  const defaults = ROLE_DEFAULT_PERMISSIONS[normRole] || [];
  const validKeys = new Set(getAllMobilePermissionKeys(normRole));
  const list = Array.isArray(rawPermissions)
    ? rawPermissions.map(p => (typeof p === "string" ? p.trim() : "")).filter(Boolean)
    : [];

  if (list.length === 0) {
    return defaults.filter(k => validKeys.has(k));
  }

  const hasOverrideTokens = list.some(p => p.startsWith("+") || p.startsWith("-"));
  if (hasOverrideTokens) {
    const effective = new Set(defaults);
    list.forEach(token => {
      if (token.startsWith("-")) {
        effective.delete(token.slice(1).trim());
      } else if (token.startsWith("+")) {
        effective.add(token.slice(1).trim());
      } else {
        effective.add(token);
      }
    });
    return Array.from(applyLegacyBeneficiaryPermissions(effective, list)).filter(k => validKeys.has(k));
  }

  return Array.from(applyLegacyBeneficiaryPermissions(new Set(list), list)).filter(k => validKeys.has(k));
}

/**
 * Serialize active mobile permissions as minimal +/- override tokens relative
 * to ROLE_DEFAULT_PERMISSIONS[role].
 * Returns [] when the selection matches the role's defaults exactly.
 */
export function serializeMobilePermissions(role, activePermissions = []) {
  const normRole = (role || "").toLowerCase();
  const defaults = new Set(ROLE_DEFAULT_PERMISSIONS[normRole] || []);
  const active = new Set(activePermissions);
  const validKeys = getAllMobilePermissionKeys(normRole);

  const tokens = [];
  for (const key of validKeys) {
    const inDefault = defaults.has(key);
    const inActive = active.has(key);
    if (!inDefault && inActive) {
      tokens.push(`+${key}`);
    } else if (inDefault && !inActive) {
      tokens.push(`-${key}`);
    }
  }
  return tokens;
}

export function getMobileOverrideSummary(role, rawPermissions = []) {
  const normRole = (role || "").toLowerCase();
  const defaults = new Set(resolveMobilePermissions(normRole));
  const effective = resolveMobilePermissions(normRole, rawPermissions);
  const effectiveSet = new Set(effective);
  const allKeys = getAllMobilePermissionKeys(normRole);

  const granted = effective.filter(k => !defaults.has(k));
  const revoked = Array.from(defaults).filter(k => !effectiveSet.has(k));

  return {
    effective,
    granted,
    revoked,
    activeCount: effective.length,
    totalCount: allKeys.length,
    isDefault: granted.length === 0 && revoked.length === 0,
  };
}

export function getSakhiBeneficiaryPermissions(user) {
  const role = user?.role;
  const stored = Array.isArray(user?.permissions) ? user.permissions : [];
  const unrestricted = role === "superadmin" || role === "super_manager" || stored.includes("*");
  const effective = new Set(resolveMobilePermissions(role, stored));
  return Object.fromEntries(BENEFICIARY_PERMISSIONS.map(key => [
    key.split(".")[1], unrestricted || effective.has(key),
  ]));
}
