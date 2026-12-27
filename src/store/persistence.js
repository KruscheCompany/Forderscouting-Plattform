// Lists every page fetches again on mount. Persisting them filled the
// ~5 MB sessionStorage quota for admins, who load every record.
export const TRANSIENT_PATHS = {
  funding: ["fundings", "allFundings"],
  project: [
    "projects",
    "applicationProcess",
    "archivedProjects",
    "prioritizedProjects"
  ],
  userCenter: ["dataOverview", "watchlists"],
  idea: ["summary", "lists", "openId", "current", "lastEvent"]
};

export function reducePersistedState(state, transientPaths = TRANSIENT_PATHS) {
  const reduced = { ...state };
  Object.entries(transientPaths).forEach(([module, keys]) => {
    if (!reduced[module]) return;
    const moduleState = { ...reduced[module] };
    keys.forEach(key => delete moduleState[key]);
    reduced[module] = moduleState;
  });
  return reduced;
}

// vuex-persistedstate writes inside every commit, so a throwing setItem would
// abort the mutation's caller as well.
export function safeSetState(key, state, storage) {
  try {
    storage.setItem(key, JSON.stringify(state));
  } catch (error) {
    console.warn(`Persisting "${key}" failed:`, error);
  }
}
