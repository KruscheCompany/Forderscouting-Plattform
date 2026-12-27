import {
  missingDetails,
  conversationOf,
  decisionForm,
  lastDecision,
  planRows,
  toProjectForm,
  fromProjectForm,
  IDEA_STATUS_META,
  decisionPayload,
  emptyIdeaForm,
  formSnapshot,
  ideaFormData,
  ideaToForm,
  isEmptyPlan,
  safeUrl,
} from "src/utils/ideas";

const IDEA = {
  id: 3,
  title: "Spielplatz",
  startingCondition: "a",
  goals: "b",
  content: "c",
  valuesAndBenefits: "d",
  timeline: null,
  uploadDescription: "Fotos",
  financialPlan: { description: "Plan", costAndFinance: [{ title: "Gesamtinvestition", value: "10,00" }] },
  links: [{ title: "Seite", link: "https://a.de" }],
  media: [{ id: 7, name: "foto.jpg" }],
  files: [{ id: 8, name: "plan.pdf" }],
  status: "accepted",
};
const dataOf = form => JSON.parse(ideaFormData(form).get("data"));

test("every status has a label, colours and an icon", () => {
  expect(Object.keys(IDEA_STATUS_META)).toEqual(["open", "accepted", "rejected", "meeting"]);
  Object.entries(IDEA_STATUS_META).forEach(([status, meta]) => {
    expect(meta).toEqual({
      label: `ideas.status.${status}`,
      color: expect.any(String),
      textColor: expect.any(String),
      icon: expect.any(String)
    });
  });
});

test("editing and saving without changes keeps every field", () => {
  const { id, status, media, files, ...content } = IDEA;
  expect(dataOf(ideaToForm(IDEA))).toEqual({ ...content, timeline: "", keepMedia: [7], keepFiles: [8] });
});

test("the form is a copy: typing does not change the stored idea", () => {
  const form = ideaToForm(IDEA);
  form.links[0].title = "x";
  form.financialPlan.costAndFinance[0].value = "99";
  expect(IDEA.links[0].title).toBe("Seite");
  expect(IDEA.financialPlan.costAndFinance[0].value).toBe("10,00");
});

test("new files are sent in their field, stored ones as ids to keep", () => {
  const photo = new Blob(["x"], { type: "image/png" });
  const document = new Blob(["y"], { type: "application/pdf" });
  const form = ideaToForm(IDEA);
  form.newMedia = [photo];
  form.newFiles = [document, document];
  form.media = [];
  const body = ideaFormData(form);
  expect(body.getAll("files.media")).toHaveLength(1);
  expect(body.getAll("files.files")).toHaveLength(2);
  expect(JSON.parse(body.get("data"))).toMatchObject({ keepMedia: [], keepFiles: [8] });
});

test("an idea without a financial plan gets the four rows to fill in", () => {
  expect(ideaToForm({ ...IDEA, financialPlan: null }).financialPlan).toEqual(emptyIdeaForm().financialPlan);
  expect(emptyIdeaForm().financialPlan.costAndFinance).toHaveLength(4);
});

test("an untouched financial plan is not sent; the money field turns empty into 0,00", () => {
  const form = emptyIdeaForm();
  expect(dataOf(form).financialPlan).toBeNull();
  form.financialPlan.costAndFinance.forEach(row => (row.value = "0,00"));
  expect(isEmptyPlan(form.financialPlan)).toBe(true);
  form.financialPlan.costAndFinance[0].value = "0,50";
  expect(isEmptyPlan(form.financialPlan)).toBe(false);
});

test("suggested dates carry their time zone", () => {
  const payload = decisionPayload(
    { decisionType: "ruecksprache", responseText: "x", wantsOnsiteMeeting: true, suggestedDates: ["2027-01-10 10:30"] },
    { contentVersion: 4, status: "open" }
  );
  expect(payload).toMatchObject({ decisionType: "ruecksprache", responseText: "x", contentVersion: 4, currentStatus: "open" });
  expect(payload.suggestedDates).toEqual([new Date(2027, 0, 10, 10, 30).toISOString()]);
  expect(decisionPayload({ decisionType: "positiv", suggestedDates: null }, { contentVersion: 1, status: "open" }).suggestedDates).toBeNull();
});

test("only web addresses become links", () => {
  expect(safeUrl("https://a.de/x")).toBe("https://a.de/x");
  expect(safeUrl("javascript:alert(1)")).toBeNull();
  expect(safeUrl("a.de")).toBeNull();
});

test("an edit names the version it started from, a new idea has none", () => {
  const sent = (form) => JSON.parse(ideaFormData(form).get("data"));
  expect(sent(ideaToForm({ ...IDEA, contentVersion: 4 })).contentVersion).toBe(4);
  expect(sent(emptyIdeaForm())).not.toHaveProperty("contentVersion");
});

test("missing details are listed in the order of the tabs, blanks count as missing", () => {
  expect(missingDetails(emptyIdeaForm())).toEqual(["startingCondition", "goals", "content", "valuesAndBenefits"]);
  expect(missingDetails({ ...emptyIdeaForm(), startingCondition: "a", goals: "  ", content: "c", valuesAndBenefits: "d" })).toEqual(["goals"]);
});

test("an idea survives the way through the project components", () => {
  const added = { name: "neu.png" };
  const form = { ...ideaToForm(IDEA), newMedia: [added] };
  const { contentVersion, ...rest } = form;
  const project = toProjectForm(form);
  expect(project.details).not.toHaveProperty("title");
  expect(project.media).toEqual([...form.media, added]);
  expect(fromProjectForm(project)).toEqual(rest);
});

test("the project components start without file lists", () => {
  expect(fromProjectForm({ title: "", details: {}, links: [], media: null, files: null })).toMatchObject({
    media: [], files: [], newMedia: [], newFiles: [],
  });
});

describe("answer form", () => {
  test("starts empty, with the meeting on site preselected", () => {
    expect(decisionForm(null, true)).toEqual({
      decisionType: null, responseText: "", wantsPhoneCall: false, wantsOnsiteMeeting: true, suggestedDates: [],
    });
  });

  test("starts with the last answer when it is changed", () => {
    const messages = [
      { kind: "decision", decision: "rejected", text: "Nein" },
      { kind: "decision", decision: "meeting", text: "Doch", wantsPhoneCall: true, wantsOnsiteMeeting: false, suggestedDates: ["2027-01-11T15:00:00.000Z"] },
      { kind: "reply", text: "Gut" },
    ];
    expect(decisionForm(lastDecision(messages), true)).toEqual({
      decisionType: "ruecksprache", responseText: "Doch", wantsPhoneCall: true, wantsOnsiteMeeting: false, suggestedDates: ["2027-01-11T15:00:00.000Z"],
    });
    expect(decisionForm(lastDecision(messages), false).wantsPhoneCall).toBe(false);
  });
});

test("conversation: one separator per day, an edit reopens only an answered idea", () => {
  const at = (day, hour) => new Date(2027, 0, day, hour).toISOString();
  const shown = conversationOf([
    { kind: "edited", createdAt: at(1, 9) },
    { kind: "decision", createdAt: at(1, 10) },
    { kind: "edited", createdAt: at(2, 9) },
    { kind: "edited", createdAt: at(2, 10) },
  ]);
  expect(shown.map(({ startsDay }) => startsDay)).toEqual([true, false, true, false]);
  expect(shown.map(({ reopened }) => reopened)).toEqual([false, false, true, false]);
});

test("the total is the last row of the financial plan", () => {
  const costAndFinance = ["Gesamtinvestition", "Fördermittel", "Eigenmittel"].map((title) => ({ title, value: "1,00" }));
  expect(planRows({ costAndFinance }).map(({ title, isTotal }) => [title, isTotal])).toEqual([
    ["Fördermittel", false], ["Eigenmittel", false], ["Gesamtinvestition", true],
  ]);
  expect(planRows({})).toEqual([]);
});

test("a form counts as changed by texts, amounts and files, not by empty amounts", () => {
  const form = (over) => ({ ...emptyIdeaForm(), ...over });
  const plan = (value) => ({ description: "", costAndFinance: [{ title: "Eigenmittel", value }] });
  const same = (a, b) => formSnapshot(form(a)) === formSnapshot(form(b));
  expect(same({}, {})).toBe(true);
  expect(same({ financialPlan: plan("") }, { financialPlan: plan("0,00") })).toBe(true);
  expect(same({ financialPlan: plan("") }, { financialPlan: plan("1,00") })).toBe(false);
  expect(same({}, { title: "x" })).toBe(false);
  expect(same({}, { newFiles: [{ name: "a.pdf" }] })).toBe(false);
});
