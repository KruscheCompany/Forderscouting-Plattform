export function isSignedIn(state) {
  return !!(state.user && state.user.jwt) || false;
}

export function isAdmin(state) {
  const signedIn = isSignedIn(state);
  if (signedIn) {
    return (
      !!(
        state.user &&
        state.user.user &&
        state.user.user.role.type === "admin"
      ) || false
    );
  } else {
    return false;
  }
}

export function isGuest(state) {
  const signedIn = isSignedIn(state);
  if (signedIn) {
    return (
      !!(
        state.user &&
        state.user.user &&
        state.user.user.role.type === "guest"
      ) || false
    );
  } else {
    return false;
  }
}

export function isLeader(state) {
  const signedIn = isSignedIn(state);
  if (signedIn) {
    return (
      !!(
        state.user &&
        state.user.user &&
        state.user.user.role.type === "leader"
      ) || false
    );
  } else {
    return false;
  }
}

function hasRoleType(state, type) {
  return isSignedIn(state) && state.user?.user?.role?.type === type;
}

export function isDistrictLeader(state) {
  return hasRoleType(state, "landkreis_leader");
}

export function isDistrictUser(state) {
  return hasRoleType(state, "landkreis_user");
}

export function isDistrictRole(state) {
  return isDistrictLeader(state) || isDistrictUser(state);
}
