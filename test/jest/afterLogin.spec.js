import { loginRoute, pathAfterLogin } from "src/router/afterLogin";

test("the wanted page is opened after login", () => {
  const { name, query } = loginRoute({ fullPath: "/ideas/3?x=1" });
  expect(name).toBe("Login");
  expect(pathAfterLogin(query)).toBe("/ideas/3?x=1");
  expect(loginRoute({ fullPath: "/dashboard" }).query).toEqual({});
});

test.each([undefined, "", "https://evil.example", "//evil.example", "/\\evil.example", "javascript:alert(1)", ["/a", "/b"]])(
  "anything but a page of the app leads to the dashboard: %p",
  (redirect) => expect(pathAfterLogin({ redirect })).toBe("/dashboard")
);
