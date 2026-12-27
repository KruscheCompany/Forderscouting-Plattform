const HOME = "/dashboard";

// The login page keeps the page someone wanted to open, e.g. from an email.
export const loginRoute = ({ fullPath }) => ({
  name: "Login",
  query: fullPath === HOME ? {} : { redirect: fullPath }
});

// Only pages of this app: "//host" and "/\host" lead to another site.
export const pathAfterLogin = ({ redirect } = {}) =>
  typeof redirect === "string" && /^\/(?![/\\])/.test(redirect) ? redirect : HOME;
