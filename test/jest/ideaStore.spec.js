import Vuex from "vuex";
import Vue from "vue";
import { api } from "boot/axios";
import idea from "src/store/idea";
import { reducePersistedState } from "src/store/persistence";

jest.mock("boot/axios", () => ({ api: { get: jest.fn(), post: jest.fn(), put: jest.fn() } }));
jest.mock("boot/i18n", () => ({ i18n: { t: (key) => key } }));

Vue.use(Vuex);

let store;
let toasts;
const page = (data, number, total) => ({ data: { data, meta: { pagination: { page: number, pageSize: 20, total } } } });

beforeEach(() => {
  jest.resetAllMocks();
  toasts = [];
  store = new Vuex.Store({
    modules: {
      idea: { ...idea, state: typeof idea.state === "function" ? idea.state() : idea.state },
      userCenter: { namespaced: true, state: { user: { user: { role: { type: "leader" } } } } },
      notifications: { namespaced: true, actions: { pushToast: (context, toast) => { toasts.push(toast); } } },
    },
  });
});

test("nothing of the ideas is written to the browser storage", async () => {
  api.get.mockResolvedValueOnce(page([{ id: 1, ownerName: "Maren" }], 1, 1)).mockResolvedValueOnce({ data: { id: 1 } });
  await store.dispatch("idea/fetchIdeas", { status: "open" });
  await store.dispatch("idea/fetchIdea", 1);
  expect(store.state.idea.lists.open.data).toHaveLength(1);
  expect(reducePersistedState(store.state).idea).toEqual({});
});

test("a failed summary request keeps the last one", async () => {
  api.get.mockResolvedValueOnce({ data: { enabled: true, count: 2, hasIdeas: true } }).mockRejectedValueOnce(new Error("offline"));
  await store.dispatch("idea/fetchSummary");
  await store.dispatch("idea/fetchSummary");
  expect(store.state.idea.summary).toEqual({ enabled: true, count: 2, hasIdeas: true });
});

test("a page that no longer exists leads to the last one", async () => {
  api.get.mockResolvedValueOnce(page([], 2, 20)).mockResolvedValueOnce(page([{ id: 1 }], 1, 20));
  await store.dispatch("idea/fetchIdeas", { status: "answered", page: 2 });
  expect(api.get.mock.calls[1][1].params).toEqual({ status: "answered", page: 1 });
  expect(store.state.idea.lists.answered.pagination.page).toBe(1);
});

test("a late response does not replace the idea opened since", async () => {
  let answer;
  api.get.mockResolvedValueOnce({ data: { id: 1 } }).mockResolvedValueOnce({ data: { id: 2 } }).mockResolvedValue({ data: {} });
  api.post.mockReturnValueOnce(new Promise((resolve) => { answer = resolve; }));
  await store.dispatch("idea/fetchIdea", "1");
  const reply = store.dispatch("idea/reply", { id: 1, text: "x" });
  await store.dispatch("idea/fetchIdea", "2");
  answer({ data: { id: 1, messages: [{}] } });
  await reply;
  expect(store.state.idea.current).toEqual({ id: 2 });
});

test("409 on a decision: says why and shows the new version", async () => {
  api.get.mockResolvedValueOnce({ data: { id: 1, contentVersion: 1 } }).mockResolvedValueOnce({ data: { id: 1, contentVersion: 2 } });
  api.post.mockRejectedValueOnce({ response: { status: 409, data: { error: { message: "outdated" } } } });
  await store.dispatch("idea/fetchIdea", 1);
  expect(await store.dispatch("idea/decide", { id: 1, payload: {} })).toBe(false);
  expect(toasts).toHaveLength(1);
  expect(store.state.idea.current.contentVersion).toBe(2);
});
