// `meta.roles` limits a page to these role types; pages without it are open to everyone signed in.
export const mayOpen = (meta, roleType) => !meta.roles || meta.roles.includes(roleType);

export function showInMenu({ path, meta }, { roleType, ideaSummary }) {
  if (meta.showInNavigation !== true || !mayOpen(meta, roleType)) return false;
  if (meta.requireAdmin && roleType !== "admin") return false;
  if (path === "/ideas" && roleType === "guest") return ideaSummary.enabled || ideaSummary.hasIdeas;
  return true;
}
