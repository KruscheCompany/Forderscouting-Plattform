import { showInMenu } from "src/router/access";
import { MENU_GROUPS, buildMenu } from "src/router/menu";
import routes from "src/router/routes";

const children = routes.find(({ path }) => path === "/dashboard").children;
const menuFor = (roleType) =>
  buildMenu(
    children.filter((link) =>
      showInMenu(link, { roleType, ideaSummary: { enabled: true, hasIdeas: false, count: 0 } })
    )
  );
const paths = (links) => links.map(({ path }) => path);

const DAILY = ["/dashboard", "/project/dashboard", "/region/dashboard", "/ideas", "/overview", "/watchlist"];

test("an admin gets the daily pages and two groups", () => {
  const { links, groups } = menuFor("admin");
  expect(paths(links)).toEqual(DAILY);
  expect(groups.map(({ id, links }) => [id, paths(links)])).toEqual([
    ["regions", ["/federal-states", "/landkreise", "/Administation/Areas", "/locations"]],
    [
      "administration",
      ["/Administation/User", "/catkeytags", "/Administation/Announcements", "/email-center", "/translations", "/stats"],
    ],
  ]);
});

test.each(["leader", "guest"])("%s gets plain links only", (role) => {
  const { links, groups } = menuFor(role);
  expect(paths(links)).toEqual([...DAILY, "/Administation/Areas"]);
  expect(groups).toEqual([]);
});

test.each(["authenticated", "landkreis_leader", "landkreis_user"])("%s gets the same without ideas", (role) => {
  const { links, groups } = menuFor(role);
  expect(paths(links)).toEqual([...DAILY.filter((path) => path !== "/ideas"), "/Administation/Areas"]);
  expect(groups).toEqual([]);
});

test("a menu page that is in no group is still shown", () => {
  expect(paths(buildMenu([{ path: "/new" }]).links)).toEqual(["/new"]);
});

test("every grouped page exists in the menu", () => {
  const shown = paths(children.filter(({ meta }) => meta.showInNavigation));
  MENU_GROUPS.flatMap((group) => group.paths).forEach((path) => expect(shown).toContain(path));
});
