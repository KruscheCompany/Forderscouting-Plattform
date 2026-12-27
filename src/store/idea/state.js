export const noSummary = () => ({ enabled: false, count: 0, hasIdeas: false });

export default function() {
  return {
    summary: noSummary(),
    // One page of ideas each: { data, pagination }.
    lists: { open: null, answered: null },
    // The idea on screen; `current` is its content once loaded.
    openId: null,
    current: null,
    // The latest live notification about an idea: { ideaId, at }.
    lastEvent: null
  };
}
