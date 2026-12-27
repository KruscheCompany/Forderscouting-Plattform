import { formatDate } from "src/utils/ideaDates";

// The one source for names and colours of idea statuses.
export const IDEA_STATUS_META = {
  open: { label: "ideas.status.open", color: "yellow", textColor: "black", icon: "help_outline" },
  accepted: { label: "ideas.status.accepted", color: "green", textColor: "white", icon: "check" },
  rejected: { label: "ideas.status.rejected", color: "red", textColor: "white", icon: "clear" },
  meeting: { label: "ideas.status.meeting", color: "blue", textColor: "white", icon: "event" },
};

const COST_ROWS = ["Gesamtinvestition", "Fördermittel", "Eigenmittel", "Drittmittel"];
const TEXTS = ["title", "startingCondition", "goals", "content", "valuesAndBenefits", "timeline", "uploadDescription"];

const REQUIRED_DETAILS = ["startingCondition", "goals", "content", "valuesAndBenefits"];

export const missingDetails = (form) => REQUIRED_DETAILS.filter((field) => !(form[field] || "").trim());

const emptyPlan = () => ({ description: "", costAndFinance: COST_ROWS.map((title) => ({ title, value: "" })) });

export const emptyIdeaForm = () => ({
  ...Object.fromEntries(TEXTS.map((field) => [field, ""])),
  financialPlan: emptyPlan(),
  links: [],
  media: [],
  files: [],
  newMedia: [],
  newFiles: [],
});

export const ideaToForm = (idea) => ({
  ...emptyIdeaForm(),
  ...Object.fromEntries(TEXTS.map((field) => [field, idea[field] || ""])),
  financialPlan: {
    description: idea.financialPlan?.description || "",
    costAndFinance: idea.financialPlan?.costAndFinance?.length
      ? idea.financialPlan.costAndFinance.map(({ title, value }) => ({ title, value }))
      : emptyPlan().costAndFinance,
  },
  links: idea.links.map(({ title, link }) => ({ title, link })),
  media: [...idea.media],
  files: [...idea.files],
  // Lets the server refuse an edit of a version that has changed since.
  contentVersion: idea.contentVersion,
});

// v-money turns an empty amount into "0,00".
const hasAmount = (value) => /[1-9]/.test(value || "");

export const isEmptyPlan = (plan) =>
  !plan || (!plan.description && !(plan.costAndFinance || []).some(({ value }) => hasAmount(value)));

// To find out whether a form has been changed.
export const formSnapshot = ({ financialPlan, newMedia, newFiles, ...rest }) => {
  const names = (files) => (files || []).map(({ name }) => name);
  return JSON.stringify([
    Object.entries(rest).sort(([a], [b]) => a.localeCompare(b)),
    financialPlan.description || "",
    financialPlan.costAndFinance.map(({ title, value }) => [title, hasAmount(value) ? value : ""]),
    names(newMedia),
    names(newFiles),
  ]);
};

export function ideaFormData(form) {
  const body = new FormData();
  body.append(
    "data",
    JSON.stringify({
      ...Object.fromEntries(TEXTS.map((field) => [field, form[field]])),
      financialPlan: isEmptyPlan(form.financialPlan) ? null : form.financialPlan,
      links: form.links,
      keepMedia: form.media.map(({ id }) => id),
      keepFiles: form.files.map(({ id }) => id),
      contentVersion: form.contentVersion,
    })
  );
  (form.newMedia || []).forEach((file) => body.append("files.media", file));
  (form.newFiles || []).forEach((file) => body.append("files.files", file));
  return body;
}

const DETAIL_TEXTS = TEXTS.filter((field) => field !== "title");
const isStored = (file) => Boolean(file.id);

// The project components keep texts under `details`, and stored and new files in one list.
export const toProjectForm = (form) => ({
  title: form.title,
  details: Object.fromEntries(DETAIL_TEXTS.map((field) => [field, form[field]])),
  financialPlan: {
    description: form.financialPlan.description,
    costAndFinance: form.financialPlan.costAndFinance.map((row) => ({ ...row })),
  },
  links: form.links.map((link) => ({ ...link })),
  media: [...form.media, ...form.newMedia],
  files: [...form.files, ...form.newFiles],
});

export const fromProjectForm = ({ title, details, financialPlan, links, media, files }) => ({
  title,
  ...details,
  financialPlan,
  links,
  media: (media || []).filter(isStored),
  files: (files || []).filter(isStored),
  newMedia: (media || []).filter((file) => !isStored(file)),
  newFiles: (files || []).filter((file) => !isStored(file)),
});

// Files that are not uploaded yet already have a full address.
export const fileUrl = ({ url }) => (url.startsWith("blob:") ? url : `${process.env.VUE_APP_MAIN_URL}${url}`);

// The decision form gives local times ("2027-01-10 10:30") without a zone,
// which the server would read in its own.
const toIso = (localTime) => new Date(localTime.replace(" ", "T")).toISOString();

export const decisionPayload = (decision, { contentVersion, status }) => ({
  ...decision,
  suggestedDates: decision.suggestedDates ? decision.suggestedDates.map(toIso) : null,
  // Lets the server refuse an answer to a state that has changed since.
  contentVersion,
  currentStatus: status,
});

export const safeUrl = (url) => (/^https?:\/\//i.test(url || "") ? url : null);

const DECISION_TYPES = { accepted: "positiv", rejected: "negativ", meeting: "ruecksprache" };

const isDecision = ({ kind }) => kind === "decision";
const isEdit = ({ kind }) => kind === "edited";
const last = (list) => list[list.length - 1] || null;

export const lastDecision = (messages) => last(messages.filter(isDecision));
export const lastEdit = (messages) => last(messages.filter(isEdit));

// What the answer form starts with: nothing, or the answer that is being changed.
export const decisionForm = (message, hasPhone) => ({
  decisionType: message ? DECISION_TYPES[message.decision] : null,
  responseText: message ? message.text : "",
  wantsPhoneCall: Boolean(hasPhone && message && message.wantsPhoneCall),
  wantsOnsiteMeeting: message && message.decision === "meeting" ? Boolean(message.wantsOnsiteMeeting) : true,
  suggestedDates: (message && message.suggestedDates) || [],
});

// Messages with the start of each new day and whether an edit reopened the idea.
export const conversationOf = (messages) => {
  let day = null;
  let isAnswered = false;
  return messages.map((message) => {
    const date = new Date(message.createdAt).toDateString();
    const entry = { ...message, startsDay: date !== day, reopened: isEdit(message) && isAnswered };
    day = date;
    if (isDecision(message)) isAnswered = true;
    if (isEdit(message)) isAnswered = false;
    return entry;
  });
};

const TOTAL_ROW = "Gesamtinvestition";

export const planRows = (plan) => {
  const rows = plan.costAndFinance || [];
  const isTotal = ({ title }) => title === TOTAL_ROW;
  return [...rows.filter((row) => !isTotal(row)), ...rows.filter(isTotal)].map((row) => ({ ...row, isTotal: isTotal(row) }));
};

export const placeAndDate = ({ location, createdAt }, locale) =>
  [location && location.title, formatDate(createdAt, locale)].filter(Boolean).join(", ");
