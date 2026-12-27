const DEFAULTS = { language: "de", darkMode: false, confirmLogout: true, dataOverview: null };

const isValid = {
  language: (value) => ["de", "en"].includes(value),
  darkMode: (value) => typeof value === "boolean",
  confirmLogout: (value) => typeof value === "boolean",
  dataOverview: (value) => Boolean(value) && typeof value === "object",
};

// Fills in defaults and drops anything the app does not know.
export function preferencesOf(userDetails) {
  const saved = userDetails?.preferences || {};
  return Object.fromEntries(
    Object.entries(DEFAULTS).map(([key, fallback]) => [key, isValid[key](saved[key]) ? saved[key] : fallback])
  );
}

const BROWSER_KEYS = ["lang", "darkmode", "showLogoutDialog", "filters", "rowsPerPage20ResetDone"];

// What earlier versions kept in the browser. Its "filters" are left out: they
// may belong to someone else who used the same computer.
export function browserPreferences(storage) {
  return {
    ...(storage.getItem("lang") === "en" && { language: "en" }),
    ...(storage.getItem("darkmode") === "true" && { darkMode: true }),
    ...(storage.getItem("showLogoutDialog") === "false" && { confirmLogout: false }),
  };
}

export function forgetBrowserPreferences(storage) {
  BROWSER_KEYS.forEach((key) => storage.removeItem(key));
}
