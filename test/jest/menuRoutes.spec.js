import { mayOpen, showInMenu } from "src/router/access";
import routes from "src/router/routes";

const children = routes.flatMap(route => route.children || []);
const route = path => children.find(child => child.path === path);
const summary = (enabled, hasIdeas) => ({ enabled, hasIdeas, count: 0 });
const shown = (path, roleType, ideaSummary = summary(false, false)) =>
  showInMenu(route(path), { roleType, ideaSummary });

test("pages without roles behave as before", () => {
  expect(shown("/dashboard", "guest")).toBe(true);
  expect(shown("/dashboard", "admin")).toBe(true);
  expect(shown("/federal-states", "leader")).toBe(false);
  expect(shown("/federal-states", "admin")).toBe(true);
  expect(shown("/network", "admin")).toBe(false);
  expect(mayOpen(route("/dashboard").meta, "authenticated")).toBe(true);
});

test.each(["authenticated", "landkreis_leader", "landkreis_user", undefined])("%s has no ideas", role => {
  expect(shown("/ideas", role, summary(true, true))).toBe(false);
  expect(mayOpen(route("/ideas").meta, role)).toBe(false);
  expect(mayOpen(route("/ideas/:id").meta, role)).toBe(false);
});

test("a guest sees the entry when ideas are accepted or they already have some", () => {
  expect(shown("/ideas", "guest", summary(true, false))).toBe(true);
  expect(shown("/ideas", "guest", summary(false, true))).toBe(true);
  expect(shown("/ideas", "guest", summary(false, false))).toBe(false);
});

test("leaders and admins always see it: the leader switches the feature on there", () => {
  expect(shown("/ideas", "leader")).toBe(true);
  expect(shown("/ideas", "admin")).toBe(true);
});

test("only guests write ideas", () => {
  ["/ideas/new", "/ideas/:id/edit"].forEach(path => {
    expect(mayOpen(route(path).meta, "guest")).toBe(true);
    expect(mayOpen(route(path).meta, "leader")).toBe(false);
    expect(mayOpen(route(path).meta, "admin")).toBe(false);
  });
});

test("/ideas/new is matched before /ideas/:id", () => {
  expect(children.indexOf(route("/ideas/new"))).toBeLessThan(children.indexOf(route("/ideas/:id")));
});
