const PREFIX = "projectDashboardFilters";

const keyOf = userId => `${PREFIX}:${userId}`;

export function loadSavedFilters(userId) {
  // Older versions shared one entry between all users of a browser.
  localStorage.removeItem(PREFIX);
  if (!userId) return {};
  try {
    return JSON.parse(localStorage.getItem(keyOf(userId))) || {};
  } catch (error) {
    console.error("Error loading saved filters:", error);
    return {};
  }
}

export function saveFilters(userId, filters) {
  if (!userId) return;
  try {
    localStorage.setItem(keyOf(userId), JSON.stringify(filters));
  } catch (error) {
    console.error("Error saving filters:", error);
  }
}
