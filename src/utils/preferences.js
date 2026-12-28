const isObject = (value) => Boolean(value) && typeof value === "object" && !Array.isArray(value);
const isBoolean = (value) => typeof value === "boolean";
const isString = (value) => typeof value === "string";

const PREFERENCES = {
  language: { fallback: "de", isValid: (value) => ["de", "en"].includes(value) },
  darkMode: { fallback: false, isValid: isBoolean },
  confirmLogout: { fallback: true, isValid: isBoolean },
  dataOverview: { fallback: null, isValid: isObject },
  projectDashboard: { fallback: null, isValid: isObject },
  regionDashboard: { fallback: null, isValid: isObject },
  rowsPerPage: { fallback: {}, isValid: isObject },
  translationSearch: { fallback: "", isValid: isString },
  dismissedRibbonId: { fallback: null, isValid: isString },
  dragHintSeen: { fallback: false, isValid: isBoolean },
  menu: { fallback: {}, isValid: isObject },
};

// Fills in defaults and drops anything the app does not know.
export function preferencesOf(userDetails) {
  const saved = userDetails?.preferences || {};
  return Object.fromEntries(
    Object.entries(PREFERENCES).map(([key, { fallback, isValid }]) => [key, isValid(saved[key]) ? saved[key] : fallback])
  );
}

const BROWSER_KEYS = [
  "lang",
  "darkmode",
  "showLogoutDialog",
  "filters",
  "rowsPerPage20ResetDone",
  "pagination",
  "dismissedSystemRibbonId",
  "fundingCardDragHintSeen",
  "projectDashboardFilters",
];
const dashboardKey = (userId) => `projectDashboardFilters:${userId}`;

function readObject(storage, key) {
  try {
    const value = JSON.parse(storage.getItem(key));
    return isObject(value) ? value : {};
  } catch (error) {
    return {};
  }
}

const ROWS = "RowsPerPage";
const savedRows = (storage) =>
  Object.fromEntries(
    Object.entries(readObject(storage, "pagination"))
      .filter(([key, value]) => key.endsWith(ROWS) && Number.isInteger(value))
      .map(([key, value]) => [key.slice(0, -ROWS.length), value])
  );

// What earlier versions kept in the browser. Left out is what may belong to
// someone else who used the same computer: the "filters" of the data overview
// and which notices were dismissed.
export function browserPreferences(storage, userId) {
  const projectDashboard = readObject(storage, dashboardKey(userId));
  const rowsPerPage = savedRows(storage);
  return {
    ...(storage.getItem("lang") === "en" && { language: "en" }),
    ...(storage.getItem("darkmode") === "true" && { darkMode: true }),
    ...(storage.getItem("showLogoutDialog") === "false" && { confirmLogout: false }),
    ...(Object.keys(projectDashboard).length && { projectDashboard }),
    ...(Object.keys(rowsPerPage).length && { rowsPerPage }),
  };
}

export function forgetBrowserPreferences(storage, userId) {
  [...BROWSER_KEYS, dashboardKey(userId)].forEach((key) => storage.removeItem(key));
}
