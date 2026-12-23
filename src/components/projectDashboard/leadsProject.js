// Whether the user leads this project's priority list and archive: a municipal
// leader their municipality's projects, a district leader the projects of the
// Landkreis itself. The API applies the same rule.
export function leadsProject(project, userDetails, { isLeader = false, isDistrictLeader = false } = {}) {
  const { municipality, landkreis } = project || {};
  if (isLeader) return !!municipality && municipality.id === userDetails?.municipality?.id;
  if (isDistrictLeader) return !municipality && !!landkreis && landkreis.id === userDetails?.landkreis?.id;
  return false;
}
