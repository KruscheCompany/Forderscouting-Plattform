import {
  DASHBOARD_BLOCKS,
  amountParts,
  drillDownProjects,
  durationParts,
  filterProjects,
  formatShare,
  investmentSegments,
  lineChart,
  regionOf,
  ringSegments,
  visibleBars,
  visibleBlocks,
} from "src/utils/regionDashboard";
import { isFundingTitle, parseAmount } from "src/utils/financialPlan";

describe("amountParts", () => {
  test("shortens millions and spells out smaller amounts", () => {
    expect(amountParts(14900000, "de")).toEqual({ number: "14,9", unit: "Mio. €" });
    expect(amountParts(14900000, "en-us")).toEqual({ number: "€14.9", unit: "M" });
    expect(amountParts(2000, "de")).toEqual({ number: "2.000", unit: "€" });
    expect(amountParts(2000, "en-us")).toEqual({ number: "€2,000", unit: "" });
    expect(amountParts(0, "de")).toEqual({ number: "0", unit: "€" });
  });

  test("an amount that rounds up to a million is not shown as 1.000.000", () => {
    expect(amountParts(999999.6, "de")).toEqual({ number: "1,0", unit: "Mio. €" });
  });
});

test("formatShare does not round to none or all", () => {
  expect([0, 0.5, 25.4, 99.5, 100].map((value) => formatShare(value, "de"))).toEqual([
    "0 %",
    "< 1 %",
    "25 %",
    "> 99 %",
    "100 %",
  ]);
});

describe("durationParts", () => {
  test("uses days for short and months for long durations", () => {
    expect(durationParts(12.4, "de")).toEqual({ number: "12", unit: "days" });
    expect(durationParts(200, "de")).toEqual({ number: "6,6", unit: "months" });
    expect(durationParts(null, "de")).toBeNull();
  });
});

describe("investmentSegments", () => {
  test("shows what own funds and funding leave open as other funds", () => {
    const segments = investmentSegments({
      totalInvestment: 100,
      ownFunds: 30,
      requestedFunding: 60,
      grantedFunding: 15,
    });
    expect(segments.map(({ key, amount, percent }) => [key, amount, percent])).toEqual([
      ["ownFunds", 30, 30],
      ["otherFunds", 10, 10],
      ["requestedFunding", 60, 60],
    ]);
    expect(segments[2].grantedPercent).toBe(25);
  });

  test("plans that add up to more than the investment have no other funds", () => {
    const segments = investmentSegments({ totalInvestment: 50, ownFunds: 50, requestedFunding: 50, grantedFunding: 0 });
    expect(segments.map((s) => [s.key, s.percent])).toEqual([
      ["ownFunds", 50],
      ["requestedFunding", 50],
    ]);
  });

  test("no amounts give no segments", () => {
    expect(investmentSegments({ totalInvestment: 0, ownFunds: 0, requestedFunding: 0, grantedFunding: 0 })).toEqual([]);
  });
});

describe("visibleBars", () => {
  const bars = Array.from({ length: 10 }, (_, i) => ({ id: i, requestedFunding: 100 - i * 10, grantedFunding: 10 }));

  test("limits the list and scales to the largest bar", () => {
    const shown = visibleBars(bars, false);
    expect(shown).toHaveLength(8);
    expect(shown[0]).toMatchObject({ requestedPercent: 100, grantedPercent: 10 });
    expect(visibleBars(bars, true)).toHaveLength(10);
  });

  test("bars without money have no width", () => {
    expect(visibleBars([{ id: 1, requestedFunding: 0, grantedFunding: 0 }], false)[0].requestedPercent).toBe(0);
  });
});

describe("ringSegments", () => {
  test("places the parts one after the other and skips empty ones", () => {
    const segments = ringSegments([
      { status: "inProgress", count: 3 },
      { status: "completed", count: 0 },
      { status: "grantNotice", count: 1 },
    ]);
    expect(segments.map(({ status, start, length }) => [status, start, length])).toEqual([
      ["inProgress", 0, 75],
      ["grantNotice", 75, 25],
    ]);
  });
});

describe("lineChart", () => {
  const years = [
    { year: 2025, ownFunds: 0, grantedFunding: 100 },
    { year: 2026, ownFunds: 50, grantedFunding: 50 },
    { year: 2027, ownFunds: 100, grantedFunding: 0 },
  ];

  test("spreads the years and splits the lines at the current year", () => {
    const chart = lineChart(years, 2026);
    expect(chart.points.map((p) => p.x)).toEqual([0, 50, 100]);
    expect(chart.points.map((p) => p.planned)).toEqual([false, false, true]);
    expect(chart.granted.past.match(/[ML]/g)).toEqual(["M", "L"]);
    expect(chart.granted.planned.match(/[ML]/g)).toEqual(["M", "L"]);
  });

  test("all years in the future give only a planned line", () => {
    const chart = lineChart(years, 2020);
    expect(chart.granted.past).toBe("");
    expect(chart.granted.planned.match(/[ML]/g)).toHaveLength(3);
  });

  test("a single year sits in the middle and amounts of zero do not divide by zero", () => {
    const [point] = lineChart([{ year: 2026, ownFunds: 0, grantedFunding: 0 }], 2026).points;
    expect(point).toMatchObject({ x: 50, ownY: 100, grantedY: 100 });
  });

  test("many years label only some of them", () => {
    const many = Array.from({ length: 30 }, (_, i) => ({ year: 2015 + i, ownFunds: 1, grantedFunding: 1 }));
    const labelled = lineChart(many, 2026).points.filter((p) => p.labelled);
    expect(labelled.length).toBeLessThanOrEqual(10);
    expect(labelled[0].year).toBe(2015);
    expect(lineChart(many, 2026, 4).points.filter((p) => p.labelled).length).toBeLessThanOrEqual(4);
  });
});

test("the funding row is recognised in both languages the form saves", () => {
  expect(isFundingTitle("Fördermittel")).toBe(true);
  expect(isFundingTitle("Grants")).toBe(true);
  expect(isFundingTitle("Eigenmittel")).toBe(false);
});

test("parseAmount reads the German number format", () => {
  expect(["178.278.000,50", "2.000", "0,00", "", undefined].map(parseAmount)).toEqual([178278000.5, 2000, 0, 0, 0]);
});

describe("project list", () => {
  const CLIMATE = { id: 1, title: "Klimaschutz" };
  const CULTURE = { id: 2, title: "Kultur" };
  const VILLAGE = { id: 10, title: "Musterdorf" };
  const DISTRICT = { id: 3, title: "Musterkreis" };
  const row = (overrides) => ({
    status: "inProgress",
    categories: [CLIMATE],
    municipality: VILLAGE,
    landkreis: null,
    startYear: 2025,
    completionYear: 2027,
    ...overrides,
  });
  const PROJECTS = [
    row({ id: 1 }),
    row({ id: 2, status: "grantNotice", categories: [CLIMATE, CULTURE] }),
    row({ id: 3, status: "completed", municipality: { id: 11, title: "Seeheim" }, startYear: 2024 }),
    row({ id: 4, status: "stoppedOrPostponed", municipality: null, landkreis: DISTRICT }),
    row({ id: 5, status: "rejectionNotice", categories: [], completionYear: null }),
  ];
  const ids = (projects) => projects.map(({ id }) => id);

  test("without filters every project stays, in the given order", () => {
    expect(ids(filterProjects(PROJECTS, {}))).toEqual([1, 2, 3, 4, 5]);
    expect(ids(filterProjects(PROJECTS, { status: [], category: [] }))).toEqual([1, 2, 3, 4, 5]);
  });

  test("values of one filter widen, different filters narrow", () => {
    expect(ids(filterProjects(PROJECTS, { status: ["inProgress", "completed"] }))).toEqual([1, 3]);
    expect(ids(filterProjects(PROJECTS, { status: ["inProgress", "completed"], municipality: ["11"] }))).toEqual([3]);
    expect(ids(filterProjects(PROJECTS, { category: ["2"] }))).toEqual([2]);
    expect(ids(filterProjects(PROJECTS, { startYear: ["2024"], completionYear: ["2027"] }))).toEqual([3]);
  });

  test("the district level only matches projects without a municipality", () => {
    expect(ids(filterProjects(PROJECTS, { municipality: ["districtLevel"] }))).toEqual([4]);
    expect(ids(filterProjects(PROJECTS, { municipality: ["districtLevel", "11"] }))).toEqual([3, 4]);
  });

  test("a status drill-down lists exactly that status", () => {
    expect(ids(drillDownProjects(PROJECTS, { status: "grantNotice" }))).toEqual([2]);
  });

  test("the two bars of a category give different lists", () => {
    expect(ids(drillDownProjects(PROJECTS, { categoryId: 1, granted: false }))).toEqual([1, 2, 3, 4]);
    expect(ids(drillDownProjects(PROJECTS, { categoryId: 1, granted: true }))).toEqual([2, 3]);
  });

  test("a bar respects the chart's other filters but not its category filter", () => {
    const filters = { category: ["1", "2"], municipality: ["10"] };
    expect(ids(drillDownProjects(PROJECTS, { categoryId: 1, granted: false, filters }))).toEqual([1, 2]);
  });

  test("the bar without a category lists projects without one", () => {
    expect(ids(drillDownProjects(PROJECTS, { categoryId: null, granted: false }))).toEqual([5]);
  });

  test("a district project is shown with its Landkreis", () => {
    expect(PROJECTS.slice(2, 4).map(regionOf)).toEqual(["Seeheim", "Musterkreis"]);
  });
});

describe("presentation view", () => {
  test("shows everything until something is hidden", () => {
    expect(visibleBlocks(undefined)).toEqual(DASHBOARD_BLOCKS);
    expect(visibleBlocks(null)).toEqual(DASHBOARD_BLOCKS);
  });

  test("leaves out hidden blocks and ignores unknown ones", () => {
    expect(visibleBlocks(["projects", "gone"])).toEqual(["figures", "categories", "statuses", "years", "map"]);
  });
});

describe("saved filters", () => {
  const { countSelected, offeredFilters, restoreFilters } = require("src/utils/regionDashboard");

  test("missing or broken saved filters become empty lists, unknown keys are dropped", () => {
    expect(restoreFilters(null, ["status", "category"])).toEqual({ status: [], category: [] });
    expect(restoreFilters({ status: ["completed"], category: "3", old: ["x"] }, ["status", "category"])).toEqual({
      status: ["completed"],
      category: [],
    });
  });

  test("values and filters that are no longer offered are dropped", () => {
    const filters = [{ key: "category", options: [{ value: "1" }, { value: "2" }] }];
    const values = { category: ["1", "9"], municipality: ["4"] };
    expect(offeredFilters(values, filters)).toEqual({ category: ["1"], municipality: [] });
    expect(countSelected(values)).toBe(3);
  });
});
