import projectStatusLabels, { PROJECT_STATUS_META } from "src/mixins/projectStatusLabels";
import applicationFilterOptions from "src/mixins/applicationFilterOptions";
import { STATUS_GROUPS } from "src/utils/regionDashboard";
import de from "src/i18n/de/index.json";
import en from "src/i18n/en-us/index.json";

const textIn = (messages, key) => messages[key] || key.split(".").reduce((node, part) => node && node[part], messages);
const vm = (messages) => ({ ...projectStatusLabels.methods, $t: (key) => textIn(messages, key) });
const statuses = Object.keys(PROJECT_STATUS_META);

test("a project without a status is in progress", () => {
  const { getStatusColor, getStatusIcon } = projectStatusLabels.methods;
  expect(vm(de).getStatusText(null)).toBe("In Bearbeitung");
  expect(getStatusColor(null)).toBe(getStatusColor("inProgress"));
  expect(getStatusIcon(null)).toBe(getStatusIcon("inProgress"));
});

test("every status has its own colour and a name in both languages", () => {
  expect(new Set(statuses.map((status) => PROJECT_STATUS_META[status].color)).size).toBe(statuses.length);
  for (const messages of [de, en]) {
    const names = statuses.map((status) => vm(messages).getStatusText(status));
    expect(names.every(Boolean)).toBe(true);
    expect(new Set(names).size).toBe(statuses.length);
  }
  expect(vm(en).getStatusText("grantNotice")).toBe("Grant notice");
});

test("filters and region dashboard offer exactly the known statuses", () => {
  const options = applicationFilterOptions.computed.statusOptions.call(vm(de));
  expect(options.map(({ value }) => value).sort()).toEqual([...statuses].sort());
  expect(options.find(({ value }) => value === "sentToFunding").title).toBe("in Beantragung");
  expect(STATUS_GROUPS.flatMap((group) => group.statuses).sort()).toEqual([...statuses].sort());
});
