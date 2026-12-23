// Non-admins get `isGuest` from GET /api/users, admins get the role itself.
const isGuest = user => !!user.isGuest || user.role?.type === "guest";

const municipalityIdOf = user =>
  (isGuest(user) ? user.user_detail?.assignedLocation?.municipality : user.user_detail?.municipality)?.id;

// Same rule as `sameAdministration` in the API's user-detail controller: the same
// municipality, or the same Landkreis when neither user has a municipality.
function sameAdministration(owner, user) {
  const from = municipalityIdOf(owner);
  const to = municipalityIdOf(user);
  if (from || to) return from === to;
  if (isGuest(owner)) return false;
  const landkreisId = owner.user_detail?.landkreis?.id;
  return !!landkreisId && landkreisId === user.user_detail?.landkreis?.id;
}

// Who may receive the owner's data: never a guest or the owner. The API lets
// admins hand a single document to any administration (`anyAdministration`), then
// `owner` can be left out.
export function transferRecipients(users, owner, { anyAdministration = false } = {}) {
  return (users || []).filter(
    user =>
      !isGuest(user) &&
      String(user.id) !== String(owner?.id) &&
      (anyAdministration || (!!owner && sameAdministration(owner, user)))
  );
}
