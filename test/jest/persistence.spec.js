import Vue from "vue";
import Vuex from "vuex";
import createPersistedState from "vuex-persistedstate";
import {
  reducePersistedState,
  safeSetState,
  TRANSIENT_PATHS
} from "src/store/persistence";

Vue.use(Vuex);

const fakeStorage = ({ quota = Infinity } = {}) => {
  const items = {};
  return {
    items,
    getItem: key => (key in items ? items[key] : null),
    setItem: (key, value) => {
      if (String(value).length > quota) {
        const error = new Error("Setting the value exceeded the quota.");
        error.name = "QuotaExceededError";
        throw error;
      }
      items[key] = String(value);
    },
    removeItem: key => delete items[key]
  };
};

const fullState = () => ({
  idea: { summary: { count: 1 }, lists: { open: { data: [{ id: 20 }] } }, openId: 20, current: { id: 20 }, lastEvent: null },
  userCenter: {
    user: { jwt: "token", userDetails: { id: 1 } },
    users: [{ id: 1 }],
    dataOverview: [{ id: 2 }],
    watchlists: [{ id: 3 }],
    showCookieBox: false
  },
  funding: { fundings: [{ id: 4 }], allFundings: [{ id: 5 }], funding: { id: 6 } },
  project: {
    projects: [{ id: 7 }],
    project: { id: 8 },
    applicationProcess: [{ id: 9 }],
    archivedProjects: [{ id: 10 }],
    prioritizedProjects: [{ id: 11 }],
    tempCategories: [{ id: 12 }]
  },
  ai: { fundingMatches: [{ external_id: "13" }] }
});

describe("reducePersistedState", () => {
  it("drops the lists pages fetch again on mount", () => {
    const reduced = reducePersistedState(fullState());

    Object.entries(TRANSIENT_PATHS).forEach(([module, keys]) => {
      keys.forEach(key => expect(reduced[module]).not.toHaveProperty(key));
    });
  });

  it("keeps the session and the in-progress project state", () => {
    const reduced = reducePersistedState(fullState());

    expect(reduced.userCenter.user).toEqual({ jwt: "token", userDetails: { id: 1 } });
    expect(reduced.userCenter.users).toEqual([{ id: 1 }]);
    expect(reduced.funding.funding).toEqual({ id: 6 });
    expect(reduced.project.project).toEqual({ id: 8 });
    expect(reduced.project.tempCategories).toEqual([{ id: 12 }]);
    expect(reduced.ai.fundingMatches).toEqual([{ external_id: "13" }]);
  });

  it("does not modify the live store state", () => {
    const state = fullState();
    reducePersistedState(state);

    expect(state.funding.fundings).toEqual([{ id: 4 }]);
    expect(state.project.projects).toEqual([{ id: 7 }]);
  });

  it("skips modules that are not registered", () => {
    expect(reducePersistedState({ general: { loading: false } })).toEqual({
      general: { loading: false }
    });
  });
});

describe("safeSetState", () => {
  it("writes the state as JSON", () => {
    const storage = fakeStorage();
    safeSetState("amt-viot", { a: 1 }, storage);

    expect(storage.items["amt-viot"]).toBe('{"a":1}');
  });

  it("does not throw when the storage quota is exceeded", () => {
    const warn = jest.spyOn(console, "warn").mockImplementation(() => {});
    const storage = fakeStorage({ quota: 5 });

    expect(() => safeSetState("amt-viot", { long: "x".repeat(20) }, storage)).not.toThrow();
    expect(warn).toHaveBeenCalled();
    warn.mockRestore();
  });
});

describe("persisted store", () => {
  const createStore = storage =>
    new Vuex.Store({
      modules: {
        funding: {
          namespaced: true,
          state: { fundings: [], funding: {} },
          mutations: {
            setFundings: (state, payload) => { state.fundings = payload; }
          }
        }
      },
      plugins: [
        createPersistedState({
          key: "amt-viot",
          storage,
          reducer: state => reducePersistedState(state),
          setState: safeSetState
        })
      ]
    });

  it("commits even when sessionStorage is full", () => {
    const warn = jest.spyOn(console, "warn").mockImplementation(() => {});
    const store = createStore(fakeStorage({ quota: 10 }));
    const fundings = [{ id: 1, description: "x".repeat(100) }];

    expect(() => store.commit("funding/setFundings", fundings)).not.toThrow();
    expect(store.state.funding.fundings).toEqual(fundings);
    warn.mockRestore();
  });

  it("does not write the funding list to sessionStorage", () => {
    const storage = fakeStorage();
    const store = createStore(storage);
    store.commit("funding/setFundings", [{ id: 1, description: "x".repeat(100) }]);

    expect(JSON.parse(storage.items["amt-viot"])).toEqual({ funding: { funding: {} } });
  });
});
