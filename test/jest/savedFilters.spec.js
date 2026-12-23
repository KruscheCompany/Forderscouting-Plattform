import { loadSavedFilters, saveFilters } from "components/projectDashboard/savedFilters";

describe("saved dashboard filters", () => {
  let store;

  beforeEach(() => {
    store = {};
    global.localStorage = {
      getItem: key => (key in store ? store[key] : null),
      setItem: (key, value) => {
        store[key] = String(value);
      },
      removeItem: key => {
        delete store[key];
      }
    };
  });

  afterEach(() => {
    delete global.localStorage;
  });

  it("gives a user back their own filters", () => {
    saveFilters(1, { search: "Schule" });
    expect(loadSavedFilters(1)).toEqual({ search: "Schule" });
  });

  it("never gives a user the filters of another user on the same browser", () => {
    saveFilters(1, { search: "Schule", selectedLocations: [{ id: 5 }] });
    expect(loadSavedFilters(2)).toEqual({});
  });

  it("ignores and removes the entry older versions shared between users", () => {
    store.projectDashboardFilters = JSON.stringify({ search: "fremd" });
    expect(loadSavedFilters(1)).toEqual({});
    expect(store).toEqual({});
  });

  it("starts empty when the entry is broken", () => {
    const log = jest.spyOn(console, "error").mockImplementation(() => {});
    store["projectDashboardFilters:1"] = "{kaputt";
    expect(loadSavedFilters(1)).toEqual({});
    log.mockRestore();
  });

  it("neither saves nor loads without a user", () => {
    saveFilters(undefined, { search: "Schule" });
    expect(store).toEqual({});
    expect(loadSavedFilters(undefined)).toEqual({});
  });
});
