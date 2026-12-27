import {
  categoryColors,
  categoryGroup,
  clusterGradient,
  isValidPosition,
  legendEntries,
  mapPins,
  parseCoordinate,
} from "src/utils/projectMap";
import { MAP_OPTIONS, changedMapSettings, mapSettings } from "src/utils/mapSettings";

const CULTURE = { id: 10, title: "Kultur" };
const CLIMATE = { id: 7, title: "Klimaschutz" };
const VIOEL = { id: 1, title: "Viöl", latitude: 54.56887, longitude: 9.18056 };
const project = (overrides) => ({ id: 1, title: "Idee", categories: [CULTURE], location: VIOEL, ...overrides });
const colors = categoryColors([CULTURE, CLIMATE]);
const byCategory = (project) => categoryGroup(project, colors);

test("a category's colour does not depend on the order of the list", () => {
  expect(categoryColors([CLIMATE, CULTURE])).toEqual(colors);
  expect(colors.get(7)).not.toBe(colors.get(10));
});

describe("mapPins", () => {
  test("leaves out projects without a location or without coordinates", () => {
    const pins = mapPins(
      [
        project(),
        project({ id: 2, location: null }),
        project({ id: 3, location: { id: 2, title: "Hooge", latitude: null, longitude: null } }),
      ],
      byCategory
    );
    expect(pins.map(({ id }) => id)).toEqual([1]);
    expect(pins[0]).toMatchObject({ village: "Viöl", position: [54.56887, 9.18056] });
  });

  test("several categories: the first by name gives the colour, a filtered one wins", () => {
    const both = project({ categories: [CULTURE, CLIMATE] });
    expect(categoryGroup(both, colors)).toEqual({ ...CLIMATE, color: colors.get(7) });
    expect(categoryGroup(both, colors, ["10"])).toEqual({ ...CULTURE, color: colors.get(10) });
    expect(mapPins([both], byCategory)[0].categories).toEqual(["Kultur", "Klimaschutz"]);
  });
});

test("the legend lists each colour on the map once, without category last", () => {
  const pins = mapPins(
    [project({ categories: [] }), project({ id: 2 }), project({ id: 3 }), project({ id: 4, categories: [CLIMATE] })],
    byCategory
  );
  expect(legendEntries(pins).map(({ title, count }) => [title, count])).toEqual([
    ["Klimaschutz", 1],
    ["Kultur", 2],
    [null, 1],
  ]);
});

test("a cluster's ring has one slice per colour", () => {
  expect(clusterGradient(["red", "blue", "red", "red"])).toBe(
    "conic-gradient(red 0.0deg 270.0deg, blue 270.0deg 360.0deg)"
  );
});

test("coordinates may use a decimal comma", () => {
  expect(parseCoordinate("54,56")).toBe(54.56);
  expect([null, undefined, " "].map(parseCoordinate)).toEqual([null, null, null]);
});

test.each([
  [null, "", true],
  ["54,56", 9.18, true],
  [54.56, null, false],
  [9.18, 54.56, false],
  ["abc", 9, false],
])("isValidPosition(%p, %p) is %p", (latitude, longitude, valid) => {
  expect(isValidPosition(latitude, longitude)).toBe(valid);
});

describe("map settings", () => {
  const DEFAULTS = { background: "grey", colorBy: "category", borders: false };

  test("nothing saved gives the defaults", () => {
    expect([undefined, null, {}].map(mapSettings)).toEqual([DEFAULTS, DEFAULTS, DEFAULTS]);
  });

  test("saved choices win, unknown ones are ignored", () => {
    expect(mapSettings({ background: "color", borders: true, colorBy: "gone", old: 1 })).toEqual({
      ...DEFAULTS,
      background: "color",
      borders: true,
    });
  });

  test("only differences from the defaults are saved", () => {
    expect(changedMapSettings({ ...DEFAULTS, borders: true })).toEqual({ borders: true });
    expect(changedMapSettings(DEFAULTS)).toEqual({});
    expect(Object.keys(MAP_OPTIONS)).toEqual(Object.keys(DEFAULTS));
  });
});
