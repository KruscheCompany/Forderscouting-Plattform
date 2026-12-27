jest.mock("boot/axios", () => ({ api: { put: jest.fn() } }));
jest.mock("boot/i18n", () => ({ i18n: { t: (key) => key } }));

global.window = { location: { protocol: "https:" } };
const { adoptBrowserPreferences, savePreferences } = require("src/store/userCenter/actions");
const { preferencesOf } = require("src/utils/preferences");

const DEFAULTS = { language: "de", darkMode: false, confirmLogout: true, dataOverview: null };

describe("preferencesOf", () => {
  test("nothing saved gives the defaults", () => {
    expect([undefined, {}, { preferences: null }].map(preferencesOf)).toEqual([DEFAULTS, DEFAULTS, DEFAULTS]);
  });

  test("saved values win, invalid and unknown ones are ignored", () => {
    const preferences = { language: "fr", darkMode: true, confirmLogout: false, dataOverview: { name: "x" }, old: 1 };
    expect(preferencesOf({ preferences })).toEqual({
      language: "de",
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
  const old = { lang: "en", darkmode: "true", showLogoutDialog: "false", filters: '{"name":"someone else"}' };

  beforeEach(() => {
    items = { ...old, pagination: "{}" };
    global.localStorage = { getItem: (key) => items[key] ?? null, removeItem: (key) => delete items[key] };
    details = { id: 5, preferences: null };
    saveFails = false;
    context = {
      state: { user: { userDetails: details } },
      dispatch: jest.fn(async (action, payload) => {
        if (action === "getUserDetails") details.preferences = { language: "de" };
        if (action === "savePreferences" && !saveFails) details.preferences = payload;
      }),
    };
  });
  afterEach(() => delete global.localStorage);

  test("moves the settings to the profile, but not the filters, and clears them here", async () => {
    await adoptBrowserPreferences(context);
    expect(details.preferences).toEqual({ language: "en", darkMode: true, confirmLogout: false });
    expect(items).toEqual({ pagination: "{}" });
  });

  test("never overwrites what the profile already has", async () => {
    details.preferences = { language: "de" };
    await adoptBrowserPreferences(context);
    expect(details.preferences).toEqual({ language: "de" });
    expect(items).toEqual({ pagination: "{}" });
  });

  test("a session from before this version loads the profile first", async () => {
    delete details.preferences;
    await adoptBrowserPreferences(context);
    expect(context.dispatch.mock.calls).toEqual([["getUserDetails"]]);
    expect(details.preferences).toEqual({ language: "de" });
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
});
