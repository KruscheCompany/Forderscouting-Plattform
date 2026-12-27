// Distinct in hue or lightness; a category keeps its colour while its place in the id order stays the same.
const PALETTE = [
  "#0050ff", "#e4572e", "#2e9e5b", "#c98a1f", "#8e44ad", "#00a3a3",
  "#d6336c", "#6b8e23", "#1b2a78", "#a0522d", "#5fa8ff", "#ff9f1c",
  "#7bc96f", "#b388eb", "#7f1d1d", "#0b6e4f", "#f06595", "#8d99ae",
  "#4b5d16", "#3bc9db", "#5c2a9d", "#e0b000", "#b5651d", "#495057",
];
const NO_CATEGORY = { id: null, title: null, color: "#9aa3c0" };

const LATITUDES = [47, 55.2];
const LONGITUDES = [5.5, 15.5];

export function categoryColors(categories) {
  const ids = categories.map(({ id }) => id).sort((a, b) => a - b);
  return new Map(ids.map((id, index) => [id, PALETTE[index % PALETTE.length]]));
}

const isSet = (value) => value !== null && value !== undefined && value !== "";

export const hasPosition = ({ location }) => Boolean(location) && isSet(location.latitude) && isSet(location.longitude);

// A pin has one colour: a category that is filtered for wins, otherwise the first one by name.
function pinCategory(categories, selectedIds) {
  const sorted = [...categories].sort((a, b) => a.title.localeCompare(b.title, "de"));
  return sorted.find(({ id }) => selectedIds.includes(String(id))) || sorted[0] || null;
}

export function categoryGroup({ categories }, colors, selectedIds = []) {
  const category = pinCategory(categories, selectedIds);
  return category ? { id: category.id, title: category.title, color: colors.get(category.id) } : NO_CATEGORY;
}

/** @param {(project: object) => { id, title, color }} groupOf what a pin's colour stands for */
export function mapPins(projects, groupOf) {
  return projects.filter(hasPosition).map((project) => ({
    id: project.id,
    title: project.title,
    village: project.location.title,
    categories: project.categories.map(({ title }) => title),
    group: groupOf(project),
    position: [Number(project.location.latitude), Number(project.location.longitude)],
  }));
}

// One entry per colour on the map, projects without a category last.
export function legendEntries(pins) {
  const entries = new Map();
  for (const { group } of pins) {
    entries.set(group.id, { ...group, count: (entries.get(group.id)?.count || 0) + 1 });
  }
  return [...entries.values()].sort(
    (a, b) => (a.id === null) - (b.id === null) || a.title.localeCompare(b.title, "de")
  );
}

// The ring of a cluster, one slice per category colour.
export function clusterGradient(clusterColors) {
  const counts = new Map();
  clusterColors.forEach((color) => counts.set(color, (counts.get(color) || 0) + 1));
  let start = 0;
  const slices = [...counts].map(([color, count]) => {
    const end = start + (count / clusterColors.length) * 360;
    const slice = `${color} ${start.toFixed(1)}deg ${end.toFixed(1)}deg`;
    start = end;
    return slice;
  });
  return `conic-gradient(${slices.join(", ")})`;
}

// Accepts a German decimal comma. Empty gives null, anything that is no number gives NaN.
export function parseCoordinate(value) {
  if (!isSet(value)) return null;
  const text = String(value).trim().replace(",", ".");
  return text === "" ? null : Number(text);
}

const isWithin = (value, [min, max]) => value >= min && value <= max;

// Both values or neither, inside the bounds the backend accepts too.
export function isValidPosition(latitude, longitude) {
  const [lat, lng] = [parseCoordinate(latitude), parseCoordinate(longitude)];
  if (lat === null && lng === null) return true;
  return lat !== null && lng !== null && isWithin(lat, LATITUDES) && isWithin(lng, LONGITUDES);
}
