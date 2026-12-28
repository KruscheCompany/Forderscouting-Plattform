export const MENU_GROUPS = [
  {
    id: "regions",
    title: "menu.regions",
    icon: "/icons/Municipality.svg",
    paths: ["/federal-states", "/landkreise", "/Administation/Areas", "/locations"],
  },
  {
    id: "administration",
    title: "menu.administration",
    icon: "/icons/Administration.svg",
    paths: [
      "/Administation/User",
      "/catkeytags",
      "/Administation/Announcements",
      "/email-center",
      "/translations",
      "/stats",
    ],
  },
];

// Takes the links a user may see. A group with a single visible link becomes a plain link.
export function buildMenu(visibleLinks) {
  const groups = MENU_GROUPS.map(({ paths, ...group }) => ({
    ...group,
    links: paths.map((path) => visibleLinks.find((link) => link.path === path)).filter(Boolean),
  })).filter(({ links }) => links.length > 1);
  const grouped = groups.flatMap(({ links }) => links);
  return { links: visibleLinks.filter((link) => !grouped.includes(link)), groups };
}
