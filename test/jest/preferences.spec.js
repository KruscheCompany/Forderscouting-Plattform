jest.mock("boot/axios", () => ({ api: { put: jest.fn() } }));
jest.mock("boot/i18n", () => ({ i18n: { t: (key) => key } }));

global.window = { location: { protocol: "https:" } };
const { adoptBrowserPreferences, savePreferences } = require("src/store/userCenter/actions");
const { preferencesOf } = require("src/utils/preferences");

const DEFAULTS = {
  language: "de",
  darkMode: false,
  confirmLogout: true,
  dataOverview: null,
  projectDashboard: null,
  regionDashboard: null,
  rowsPerPage: {},
  translationSearch: "",
  dismissedRibbonId: null,
  dragHintSeen: false,
  menu: {},
};

describe("preferencesOf", () => {
  test("nothing saved gives the defaults", () => {
    expect([undefined, {}, { preferences: null }].map(preferencesOf)).toEqual([DEFAULTS, DEFAULTS, DEFAULTS]);
  });

  test("saved values win, invalid and unknown ones are ignored", () => {
    const preferences = { language: "fr", darkMode: true, confirmLogout: false, dataOverview: { name: "x" }, rowsPerPage: [1], old: 1 };
    expect(preferencesOf({ preferences })).toEqual({
      ...DEFAULTS,
      darkMode: true,
      confirmLogout: false,
      dataOverview: { name: "x" },
    });
  });
});

describe("savePreferences", () => {
  test("keeps the other preferences", () => {
    const context = { state: { user: { userDetails: { id: 5, preferences: { language: "en" } } } }, dispatch: jest.fn() };
    savePreferences(context, { darkMode: true });
    expect(context.dispatch).toHaveBeenCalledWith("saveDisplaySetting", {
      key: "preferences",
      value: { language: "en", darkMode: true },
    });
  });

  test("does nothing after the logout", () => {
    const context = { state: { user: null }, dispatch: jest.fn() };
    savePreferences(context, { darkMode: true });
    expect(context.dispatch).not.toHaveBeenCalled();
  });
});

describe("adoptBrowserPreferences", () => {
  let items;
  let details;
  let context;
  let saveFails;
  const old = { lang: "en", darkmode: "true", showLogoutDialog: "false", filters: '{"name":"someone else"}', dismissedSystemRibbonId: "4" };

  beforeEach(() => {
    items = { ...old, other: "stays" };
    global.localStorage = { getItem: (key) => items[key] ?? null, removeItem: (key) => delete items[key] };
    details = { id: 5, preferences: null };
    saveFails = false;
    context = {
      state: { user: { user: { id: 9 }, userDetails: details } },
      dispatch: jest.fn(async (action, payload) => {
        if (action === "getUserDetails") details.preferences = { language: "de" };
        if (action === "savePreferences" && !saveFails) details.preferences = { ...details.preferences, ...payload };
      }),
    };
  });
  afterEach(() => delete global.localStorage);

  test("moves the settings to the profile, but nothing that may be someone else's, and clears them here", async () => {
    await adoptBrowserPreferences(context);
    expect(details.preferences).toEqual({ language: "en", darkMode: true, confirmLogout: false });
    expect(items).toEqual({ other: "stays" });
  });

  test("never overwrites what the profile already has", async () => {
    details.preferences = { language: "de" };
    await adoptBrowserPreferences(context);
    expect(details.preferences).toEqual({ language: "de", darkMode: true, confirmLogout: false });
    expect(items).toEqual({ other: "stays" });
  });

  test("a session from before this version loads the profile first", async () => {
    delete details.preferences;
    await adoptBrowserPreferences(context);
    expect(context.dispatch.mock.calls[0]).toEqual(["getUserDetails"]);
    expect(details.preferences.language).toBe("de");
  });

  test("keeps the browser's copy when saving fails", async () => {
    saveFails = true;
    await adoptBrowserPreferences(context);
    expect(items).toMatchObject(old);
  });

  test("saves nothing when the browser only has defaults", async () => {
    items = { lang: "de", darkmode: "false" };
    await adoptBrowserPreferences(context);
    expect(context.dispatch).not.toHaveBeenCalled();
    expect(items).toEqual({});
  });

  test("moves the user's own dashboard filters and the page sizes, not those of others", async () => {
    items = {
      "projectDashboardFilters:9": '{"search":"Schule"}',
      "projectDashboardFilters:8": '{"search":"someone else"}',
      pagination: '{"rolesPage":3,"rolesRowsPerPage":50,"statsRowsPerPage":0,"translationsSearchTerm":"x"}',
    };
    await adoptBrowserPreferences(context);
    expect(details.preferences).toEqual({ projectDashboard: { search: "Schule" }, rowsPerPage: { roles: 50, stats: 0 } });
    expect(Object.keys(items)).toEqual(["projectDashboardFilters:8"]);
  });

  test("broken entries are ignored", async () => {
    items = { "projectDashboardFilters:9": "{kaputt", pagination: "null" };
    await adoptBrowserPreferences(context);
    expect(context.dispatch).not.toHaveBeenCalled();
    expect(items).toEqual({});
  });
});
