export const SUPERADMIN_ROUTES = [
  { key: "overview",    label: "nav.overview",    title: "Overview",                path: "/SuperAdmin/Dashboard",   icon: "LayoutGrid" },
  { key: "booths",      label: "nav.booths",      title: "Booths",                  path: "/SuperAdmin/booths",      icon: "MapPin" },
  { key: "localities",  label: "nav.localities",  title: "Localities",              path: "/SuperAdmin/localities",  icon: "Building2" },
  { key: "users",       label: "nav.users",       title: "Users",                   path: "/SuperAdmin/users",       icon: "Users" },
  { key: "permissions", label: "nav.permissions", title: "Permission Management", path: "/SuperAdmin/permissions", icon: "ShieldCheck" },
  { key: "voters",      label: "nav.voters",      title: "Electoral Roll",          path: "/SuperAdmin/voters",      icon: "FileText" },
  { key: "shifts",      label: "nav.shifts",      title: "Shifts",                  path: "/SuperAdmin/shifts",      icon: "Clock" },
  { key: "tasks",       label: "nav.tasks",       title: "Tasks",                   path: "/SuperAdmin/tasks",       icon: "ClipboardList" },
  { key: "meetings",    label: "nav.meetings",    title: "Meetings",                path: "/SuperAdmin/meetings",    icon: "CalendarDays" },
  { key: "boothCommittee", label: "nav.boothCommittee", title: "Booth Committee", path: "/SuperAdmin/booth-committee", icon: "Users" },
  { key: "inventory",   label: "nav.inventory",   title: "Inventory",               path: "/SuperAdmin/inventory",   icon: "Package" },
  { key: "grievances",  label: "nav.grievances",  title: "Grievances",              path: "/SuperAdmin/grievances",  icon: "LifeBuoy" },
  { key: "surveys",     label: "nav.surveys",     title: "Surveys",                 path: "/SuperAdmin/surveys",     icon: "ClipboardCheck" },
  { key: "groundSurveys", label: "nav.groundSurveys", title: "Ground Surveys",        path: "/SuperAdmin/ground-surveys", icon: "FileSpreadsheet" },
  { key: "keyPersons",  label: "nav.keyPersons",  title: "Key Persons",             path: "/SuperAdmin/key-persons", icon: "Contact" },
  { key: "voteDay",     label: "nav.voteDay",     title: "Voting Day",              path: "/SuperAdmin/vote-day",    icon: "Vote" },
  { key: "specialNotifications", label: "nav.specialNotifications", title: "Special Notifications", path: "/SuperAdmin/special-notifications", icon: "BellPlus" },
  { key: "whatsapp",    label: "nav.whatsapp",    title: "WhatsApp Message",        path: "/SuperAdmin/whatsapp",    icon: "MessageSquare" },
  { key: "sakhiIncentives", label: "nav.sakhiIncentives", title: "MMMDSY Sakhi Incentive", path: "/SuperAdmin/sakhi-incentives", icon: "HeartHandshake" },
  { key: "doLetters",       label: "nav.doLetters",       title: "DO Letter Management",   path: "/SuperAdmin/do-letters",       icon: "Mail" },
  { key: "visiting",        label: "nav.visiting",        title: "Visiting Management",    path: "/SuperAdmin/visiting",        icon: "UserCheck" },
  { key: "appVersions",     label: "nav.appVersions",     title: "App Manager", path: "/SuperAdmin/app-versions",    icon: "Package" },
];

export const ROUTE_PATH_MAP = [
  { prefix: "/SuperAdmin/Dashboard", key: "overview" },
  { prefix: "/SuperAdmin/booths", key: "booths" },
  { prefix: "/SuperAdmin/new-booths", key: "booths" },
  { prefix: "/SuperAdmin/localities", key: "localities" },
  { prefix: "/SuperAdmin/users", key: "users" },
  { prefix: "/SuperAdmin/volunteers", key: "users" },
  { prefix: "/SuperAdmin/teams-volunteers", key: "users" },
  { prefix: "/SuperAdmin/permissions", key: "permissions" },
  { prefix: "/SuperAdmin/voters", key: "voters" },
  { prefix: "/SuperAdmin/shifts", key: "shifts" },
  { prefix: "/SuperAdmin/tasks", key: "tasks" },
  { prefix: "/SuperAdmin/meetings", key: "meetings" },
  { prefix: "/SuperAdmin/booth-committee", key: "boothCommittee" },
  { prefix: "/SuperAdmin/inventory", key: "inventory" },
  { prefix: "/SuperAdmin/grievances", key: "grievances" },
  { prefix: "/SuperAdmin/surveys", key: "surveys" },
  { prefix: "/SuperAdmin/ground-surveys", key: "groundSurveys" },
  { prefix: "/SuperAdmin/key-persons", key: "keyPersons" },
  { prefix: "/SuperAdmin/vote-day", key: "voteDay" },
  { prefix: "/SuperAdmin/special-notifications", key: "specialNotifications" },
  { prefix: "/SuperAdmin/whatsapp", key: "whatsapp" },
  { prefix: "/SuperAdmin/sakhi-incentives", key: "sakhiIncentives" },
  { prefix: "/SuperAdmin/do-letters", key: "doLetters" },
  { prefix: "/SuperAdmin/visiting", key: "visiting" },
  { prefix: "/SuperAdmin/app-versions", key: "appVersions" },
];

export function checkRoutePermission(pathname, user) {
  if (!user) return true; // If user not loaded yet, allow initial layout frame
  if (user.role === "superadmin") return true;
  if (user.role === "calling_team") return false;

  // Settings & notifications pages are available to any authenticated user
  if (pathname.startsWith("/SuperAdmin/settings")) return true;
  if (pathname.startsWith("/SuperAdmin/notifications")) return true;

  if (user.role === "super_manager") {
    const match = ROUTE_PATH_MAP.find(m => pathname === m.prefix || pathname.startsWith(m.prefix + "/"));
    if (!match) {
      if (pathname === "/SuperAdmin" || pathname === "/SuperAdmin/") {
        const userPerms = Array.isArray(user.permissions) ? user.permissions : [];
        return userPerms.includes("overview");
      }
      return false;
    }

    if (match.superAdminOnly) return false;
    const userPerms = Array.isArray(user.permissions) ? user.permissions : [];
    return userPerms.includes(match.key);
  }

  return true;
}

export function getFirstPermittedRoute(user) {
  if (!user || user.role === "superadmin") return "/SuperAdmin/Dashboard";
  if (user.role === "super_manager") {
    const userPerms = Array.isArray(user.permissions) ? user.permissions : [];
    const firstRoute = SUPERADMIN_ROUTES.find(r => !r.superAdminOnly && userPerms.includes(r.key));
    return firstRoute ? firstRoute.path : null;
  }
  return "/SuperAdmin/Dashboard";
}
