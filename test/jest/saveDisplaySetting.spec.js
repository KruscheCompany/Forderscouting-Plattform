jest.mock("boot/axios", () => ({ api: { put: jest.fn() } }));
jest.mock("boot/i18n", () => ({ i18n: { t: (key) => key } }));

global.window = { location: { protocol: "https:" } };
const { api } = require("boot/axios");
const { saveDisplaySetting } = require("src/store/userCenter/actions");

const settle = () => new Promise((resolve) => setImmediate(resolve));

describe("saveDisplaySetting", () => {
  let context;
  let requests;
  const shown = () => context.state.user.userDetails.mapSettings;
  const save = (value) => saveDisplaySetting(context, { key: "mapSettings", value });
  const sent = () => requests.map(({ value }) => value);

  beforeEach(() => {
    requests = [];
    api.put.mockImplementation(
      (url, { data }) =>
        new Promise((resolve, reject) => requests.push({ url, value: data.mapSettings, resolve, reject: () => reject(new Error("x")) }))
    );
    const state = { user: { userDetails: { id: 5, mapSettings: "old" } } };
    context = { state, commit: (_, data) => Object.assign(state.user.userDetails, data), dispatch: jest.fn() };
  });

  test("shows the choice at once and saves it on the own profile", async () => {
    const saving = save("a");
    expect(shown()).toBe("a");
    await settle();
    expect(requests[0].url).toBe("/api/user-details/5");
    requests[0].resolve();
    await saving;
    expect(shown()).toBe("a");
    expect(context.dispatch).not.toHaveBeenCalled();
  });

  test("takes a failed choice back and says so", async () => {
    const saving = save("a");
    await settle();
    requests[0].reject();
    await saving;
    expect(shown()).toBe("old");
    expect(context.dispatch).toHaveBeenCalledTimes(1);
  });

  test("sends quick changes one after the other; an early failure keeps the later choice", async () => {
    const saving = [save("a"), save("b")];
    await settle();
    expect(sent()).toEqual(["a"]);
    requests[0].reject();
    await settle();
    expect(sent()).toEqual(["a", "b"]);
    expect(shown()).toBe("b");
    requests[1].resolve();
    await Promise.all(saving);
    expect(shown()).toBe("b");
  });

  test.each([
    [true, "a"],
    [false, "old"],
  ])("a failed last change goes back to what the server has (first saved: %s)", async (firstSaved, expected) => {
    const saving = [save("a"), save("b")];
    await settle();
    requests[0][firstSaved ? "resolve" : "reject"]();
    await settle();
    requests[1].reject();
    await Promise.all(saving);
    expect(shown()).toBe(expected);
  });

  test("does not write into another user's profile", async () => {
    const saving = save("a");
    await settle();
    context.state.user.userDetails = { id: 6, mapSettings: "theirs" };
    requests[0].reject();
    await saving;
    expect(shown()).toBe("theirs");
  });
});
