// What a user can choose for the project map. The first option of each is the default.
export const MAP_OPTIONS = {
  background: ["grey", "color"],
  colorBy: ["category", "status"],
  borders: [false, true],
};

// Fills in defaults and drops anything the map does not know.
export function mapSettings(saved) {
  return Object.fromEntries(
    Object.entries(MAP_OPTIONS).map(([key, options]) => {
      const value = saved ? saved[key] : undefined;
      return [key, options.includes(value) ? value : options[0]];
    })
  );
}

// Only what differs from the defaults is saved, so a later change of a default reaches everyone else.
export function changedMapSettings(settings) {
  return Object.fromEntries(Object.entries(settings).filter(([key, value]) => value !== MAP_OPTIONS[key][0]));
}
