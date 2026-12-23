// The priority list a non-admin without a level filter sees: that of their own
// municipality. A guest's municipality is derived from their location by the
// server, so `resolved` decides; the stored one is only used until it is loaded.
export function ownListTarget(userDetails, { isGuest = false } = {}) {
  const { resolved, municipality: stored, landkreis } = userDetails || {};
  const municipality = resolved ? resolved.municipality : stored;
  if (municipality) return { type: "municipality", id: municipality.id, title: municipality.title };
  // TRANSITIONAL: old landkreis-only users read the district list until an admin
  // has moved them to a district role. Remove together with the API's fallback.
  if (landkreis && !isGuest) return { type: "landkreis", id: landkreis.id, title: landkreis.title };
  return null;
}
