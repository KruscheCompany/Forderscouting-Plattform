// A project of the Landkreis itself. Its level is fixed: the API refuses a municipality for it.
export function isDistrictLevelProject(project) {
  return !!project?.landkreis && !project.municipality;
}

// The municipality whose Orte the form offers, null for all Orte the user may use.
export function locationParentId({ project, picked = null, userDetails, isAdmin = false, isDistrictRole = false }) {
  if (isAdmin) return picked;
  if (project) return project.municipality?.id || null;
  // A municipality left over on a district user's profile must not win over the picked one.
  if (isDistrictRole) return picked;
  return userDetails?.municipality?.id || picked;
}
