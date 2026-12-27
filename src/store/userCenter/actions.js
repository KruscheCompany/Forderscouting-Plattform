import { pathAfterLogin } from "src/router/afterLogin";
import { api } from "boot/axios";
import { i18n } from "boot/i18n";
import { errorMessage } from "src/utils/errorMessage";
import { browserPreferences, forgetBrowserPreferences } from "src/utils/preferences";
import Cookies from "js-cookie";

const COOKIE_OPTS = {
  expires: 365,
  secure: window.location.protocol === "https:",
  sameSite: "Lax",
};

export async function login(context, payload) {
  const { identifier } = payload;
  const { password } = payload;
  if (!!identifier && !!password) {
    try {
      context.commit("changeLoadingMessages", "Logging you in...");
      const res = await api.post("/api/auth/local", { identifier, password });
      context.commit("setUser", res.data);
      context.commit("changeLoadingMessages", "Getting user details");
      await context.dispatch("getUserDetails");
      await context.dispatch("getUserInfo");
      await context.dispatch("adoptBrowserPreferences");
      context.commit("changeLoadingMessages", "Getting Categories");
      await context.dispatch("category/getCategories", null, { root: true });
      context.commit("changeLoadingMessages", "Getting Tags");
      await context.dispatch("tag/getTags", null, { root: true });
      context.commit("changeLoadingMessages", "Getting Municipalities");
      await context.dispatch("municipality/getMunicipalities", null, {
        root: true
      });
      context.commit("changeLoadingMessages", "Getting users");
      await context.dispatch("getUsers");

      // if (context.getters.isAdmin === true) {
      //   context.commit("changeLoadingMessages", "Getting Fundings");
      //   await context.dispatch("funding/getFundings", null, {
      //     root: true
      //   });
      // }

      context.commit("changeLoadingMessages", "");
      this.$router.push(pathAfterLogin(this.$router.currentRoute.query));
      return true;
    } catch (error) {
      console.log("error :>> ", error.response);
      // TODO add error for too many login requests
      // console.log("error :>> ", error.response);
      // context.dispatch(
      //   "notifications/pushToast",
      //   { kind: "negative", title: error.response.data.error.message },
      //   { root: true }
      // );
      return (
        i18n.t(errorMessage(error)) ||
        "Login failed, please try again in a while"
      );
    }
  }
}

export async function getUserDetails(context) {
  try {
    const res = await api.get("/api/user-details");
    const userDetails = res.data;
    // Users created by hand or by script can lack the notifications component.
    const { notifications } = userDetails;
    if (notifications) {
      delete notifications.id;
      if (notifications.app) delete notifications.app.id;
      if (notifications.email) delete notifications.email.id;
    }
    context.commit("setUserDetails", userDetails);

    const userConsent = userDetails.consent;
    if (userConsent && userConsent.version === "2.0.0") {
      Cookies.set("consent", JSON.stringify(userConsent), COOKIE_OPTS);
      context.commit("changeShowCookieBox", false);
    } else {
      const cookieStr = Cookies.get("consent");
      if (cookieStr) {
        try {
          const cookieConsent = JSON.parse(cookieStr);
          if (cookieConsent.version === "2.0.0") {
            await api.put(`/api/user-details/${userDetails.id}`, { data: { consent: cookieConsent } });
            context.commit("setUserDetails", { ...userDetails, consent: cookieConsent });
            context.commit("changeShowCookieBox", false);
            return;
          }
        } catch (e) {
          // malformed cookie — fall through to show banner
        }
      }
      context.commit("changeShowCookieBox", true);
    }
  } catch (error) {
    console.log("error :>> ", error.response);
    context.dispatch(
        "notifications/pushToast",
        { kind: "negative", title: i18n.t(errorMessage(error)) },
        { root: true }
      );
  }
}

export async function getUserInfo(context) {
  try {
    const res = await api.get("/api/users/me");
    context.commit("setUserInfo", res.data);
  } catch (error) {
    console.log("error :>> ", error.response);
    context.dispatch(
        "notifications/pushToast",
        { kind: "negative", title: i18n.t(errorMessage(error)) },
        { root: true }
      );
  }
}

export async function getUsers(context) {
  try {
    const res = await api.get("/api/users");
    context.commit("setUsers", res.data);
  } catch (error) {
    console.log("error :>> ", error.response);
    context.dispatch(
        "notifications/pushToast",
        { kind: "negative", title: i18n.t(errorMessage(error)) },
        { root: true }
      );
  }
}

export async function inviteUser(context, payload) {
  const { data } = payload;
  if (!!data) {
    try {
      const res = await api.post("/api/users", data);
      console.log("res :>> ", res);
      context.dispatch(
        "notifications/pushToast",
        { kind: "positive", title: i18n.t("Eine Einladung wurde an den User geschickt") },
        { root: true }
      );
      context.dispatch("getUsers");
      // TODO perform add user mutation? Ask Ameen if I should update the table right away
    } catch (error) {
      console.log("error :>> ", error.response);
      context.dispatch(
        "notifications/pushToast",
        { kind: "negative", title: i18n.t(errorMessage(error)) },
        { root: true }
      );
      return false;
    }
  }
}

export async function resetPassword(context, payload) {
  const { data } = payload;
  if (!!data) {
    try {
      await api.post("/api/auth/reset-password", data);
      context.dispatch(
        "notifications/pushToast",
        { kind: "positive", title: i18n.t("Passwort erfolgreich zurück gesetzt. Weiterleitung zum Login") },
        { root: true }
      );
      setTimeout(() => {
        this.$router.push({ path: "/" });
      }, 2000);
    } catch (error) {
      console.log("error :>> ", error.response);
      context.dispatch(
        "notifications/pushToast",
        { kind: "negative", title: i18n.t(errorMessage(error)) },
        { root: true }
      );
      return false;
    }
  }
}

export async function updatePersonalData(context, payload) {
  const { data } = payload;
  const userDetailsId =
    !!context.state.user.userDetails && context.state.user.userDetails.id;
  if (!!data && !!userDetailsId) {
    try {
      const res = await api.put(`/api/user-details/${userDetailsId}`, { data });
      context.dispatch(
        "notifications/pushToast",
        { kind: "positive", title: i18n.t("Userdaten wurden erfolgreich geändert") },
        { root: true }
      );
      context.commit("updatePersonalData", res.data.data);
      context.dispatch("getUserDetails");
      context.dispatch("getUsers");
    } catch (error) {
      console.log("error :>> ", error.response);
      context.dispatch(
        "notifications/pushToast",
        { kind: "negative", title: i18n.t(errorMessage(error)) },
        { root: true }
      );
      return false;
    }
  }
}

// Running saves per user and setting: the value the server has and the latest choice.
const displaySaves = {};

// Saves one display setting on the user's own profile. Shown at once. Quick
// changes are sent one after the other, so the last one wins on the server
// too; if that one fails, the last saved value comes back.
export async function saveDisplaySetting(context, { key, value }) {
  const { id, [key]: current } = context.state.user.userDetails;
  const name = `${id}/${key}`;
  const saves = displaySaves[name] || { saved: current, queue: Promise.resolve() };
  displaySaves[name] = saves;
  saves.latest = value;
  context.commit("updatePersonalData", { [key]: value });

  saves.queue = saves.queue.then(async () => {
    try {
      await api.put(`/api/user-details/${id}`, { data: { [key]: value } });
      saves.saved = value;
    } catch (error) {
      if (saves.latest === value && context.state.user?.userDetails?.id === id) {
        context.commit("updatePersonalData", { [key]: saves.saved });
      }
      context.dispatch(
        "notifications/pushToast",
        { kind: "negative", title: i18n.t(errorMessage(error)) },
        { root: true }
      );
    }
    if (saves.latest === value) delete displaySaves[name];
  });
  await saves.queue;
}

export function savePreferences(context, changes) {
  const details = context.state.user?.userDetails;
  // A page that saves while it closes may do so after the logout.
  if (!details?.id) return;
  return context.dispatch("saveDisplaySetting", {
    key: "preferences",
    value: { ...details.preferences, ...changes },
  });
}

// Moves the settings that earlier versions kept in the browser to the user's profile, once.
export async function adoptBrowserPreferences(context) {
  const preferences = () => context.state.user?.userDetails?.preferences;
  // A session from before this version does not know the field yet.
  if (preferences() === undefined) await context.dispatch("getUserDetails");
  if (preferences() === undefined) return;

  const userId = context.state.user.user?.id;
  const found = Object.entries(browserPreferences(localStorage, userId)).filter(([key]) => !(key in (preferences() || {})));
  if (found.length) {
    await context.dispatch("savePreferences", Object.fromEntries(found));
    if (!found.every(([key]) => key in (preferences() || {}))) return;
  }
  forgetBrowserPreferences(localStorage, userId);
}

export async function updateUser(context, payload) {
  const data = payload;
  if (!!data.id && !!data.data) {
    try {
      const res = await api.put(`/api/users/${data.id}`, { data: data.data });
      context.dispatch(
        "notifications/pushToast",
        { kind: "positive", title: i18n.t("Userdaten wurden erfolgreich geändert") },
        { root: true }
      );
      context.dispatch("getUserDetails");
      context.dispatch("getUserInfo");
      context.dispatch("getUsers");
    } catch (error) {
      console.log("error :>> ", error.response);
      context.dispatch(
        "notifications/pushToast",
        { kind: "negative", title: i18n.t(errorMessage(error)) },
        { root: true }
      );
      return false;
    }
  }
}

export async function transferData(context, payload) {
  const id = payload.selectedUser;
  const { data } = payload;
  console.log("id :>> ", id);
  console.log("data :>> ", data);

  const dataString = data.toString();
  console.log("dataString", dataString);

  if (!!id && data.length > 0) {
    try {
      const res = await api.get(
        `/api/user/transfer/${id}?data=${dataString}${
          payload.hasOwnProperty("fromId") ? `&fromId=${payload.fromId}` : ""
        }`
      );
      context.dispatch(
        "notifications/pushToast",
        { kind: "positive", title: i18n.t("Userdaten wurden transferiert") },
        { root: true }
      );
      console.log("res", res);
      // context.dispatch("getUserDetails");
      // this.$router.push({ path: "/Administation/User/" });
    } catch (error) {
      console.log("error :>> ", error.response);
      context.dispatch(
        "notifications/pushToast",
        { kind: "negative", title: i18n.t(errorMessage(error)) },
        { root: true }
      );
      return false;
    }
  }
}

export async function manageRequest(context, payload) {
  console.log("payload", payload);
  const { id } = payload;
  const { val } = payload;
  if (!!id) {
    try {
      const res = await api.put(`/api/requests/${id}`, {
        data: { approved: val }
      });
      console.log("res :>> ", res);
      // context.commit("setDataOverview", res.data);
    } catch (error) {
      console.log("error :>> ", error.response);
      context.dispatch(
        "notifications/pushToast",
        { kind: "negative", title: i18n.t(errorMessage(error)) },
        { root: true }
      );
    }
  }
}
export async function deleteGuestRequest(context, payload) {
  const { id } = payload;
  if (!!id) {
    try {
      const res = await api.delete(`/api/guest-requests/${id}`);
    } catch (error) {
      console.log("error :>> ", error.response);
      context.dispatch(
        "notifications/pushToast",
        { kind: "negative", title: i18n.t(errorMessage(error)) },
        { root: true }
      );
    }
  }
}

//Mark notification as read
export async function markNotificationAsRead(context, payload) {
  if (!!payload) {
    try {
      const res = await api.post(`/api/read-notifications`, payload);
      console.log("res :>> ", res);
      context.dispatch("getUserDetails");
    }
    catch (error) {
      console.log("error :>> ", error.response);
      context.dispatch(
        "notifications/pushToast",
        { kind: "negative", title: i18n.t(errorMessage(error)) },
        { root: true }
      );
    }
  }
}

export async function getDataOverview(context) {
  try {
    const res = await api.get("/api/user/overview");
    context.commit("setDataOverview", res.data);
  } catch (error) {
    console.log("error :>> ", error.response);
    context.dispatch(
        "notifications/pushToast",
        { kind: "negative", title: i18n.t(errorMessage(error)) },
        { root: true }
      );
  }
}

export async function getWatchlists(context) {
  try {
    const res = await api.get("/api/watchlists");
    context.commit("setWatchlists", res.data);
  } catch (error) {
    console.log("error :>> ", error.response);
    context.dispatch(
        "notifications/pushToast",
        { kind: "negative", title: i18n.t(errorMessage(error)) },
        { root: true }
      );
  }
}

export async function logout(context) {
  this.$router.push({ path: "/" });
  context.commit("setUser", null);
  context.commit("setUsers", []);
  context.commit("clearDataOverview", []);
  context.commit("setWatchlists", []);
  context.commit("project/setProjectIdeas", [], { root: true });
  context.commit("project/setSpecificProject", null, { root: true });
  context.commit("tag/setTags", [], { root: true });
  context.commit("municipality/setMunicipalities", [], { root: true });
  context.commit("category/setCategories", [], { root: true });
  context.commit("funding/setFundings", [], { root: true });
  context.commit("funding/setAllFundings", [], { root: true });
  context.commit("funding/setSpecificFunding", null, { root: true });
  context.commit("funding/setFundingsWithArchived", [], { root: true });
  context.commit("idea/reset", null, { root: true });
  sessionStorage.clear();
}

export async function forgotPassword(context) {
  try {
    await api.post("/api/auth/forgot-password", {
      email: context.state.user.user.email
    });
    context.dispatch(
        "notifications/pushToast",
        { kind: "positive", title: i18n.t("Ein Link für die Zurücksetzung Ihres Passwortes wurde an Ihre Email geschickt") },
        { root: true }
      );
  } catch (error) {
    console.log("error :>> ", error.response);
    context.dispatch(
        "notifications/pushToast",
        { kind: "negative", title: i18n.t(errorMessage(error)) },
        { root: true }
      );
    return false;
  }
}
export async function uploadProfile(context, payload) {
  if (payload.img && payload.id) {
    let formData = new FormData();
    formData.append("ref", "api::user-detail.user-detail");
    formData.append("refId", payload.id);
    formData.append("field", "profile");
    formData.append("files", payload.img);
    try {
      const fileRes = await api.post("api/upload", formData, {
        headers: {
          "Content-Type": "multipart/form-data"
        }
      });
      context.dispatch("getUserDetails");
      console.log("fileRes", fileRes);
    } catch (error) {
      context.dispatch(
        "notifications/pushToast",
        { kind: "negative", title: i18n.t(errorMessage(error)) },
        { root: true }
      );
      return false;
    }
  }
}
//delete profile image
export async function deleteProfile(context, payload) {
  if (payload) {
    try {
      const res = await api.delete(`/api/upload/files/${payload}`);
      context.dispatch("getUserDetails");
      console.log("res", res);
    } catch (error) {
      console.log("error.response", error.response);
      context.dispatch(
        "notifications/pushToast",
        { kind: "negative", title: i18n.t(errorMessage(error)) },
        { root: true }
      );
    }
  }
}
export async function deleteUser(context, payload) {
  if (payload) {
    try {
      const res = await api.delete(`/api/users/${payload.id}`);
      if (!payload.admin) context.dispatch("logout");
      context.dispatch(
        "notifications/pushToast",
        { kind: "positive", title: i18n.t("Benutzer wurde gelöscht.") },
        { root: true }
      );
    } catch (error) {
      console.log("error.response", error.response);
      context.dispatch(
        "notifications/pushToast",
        { kind: "negative", title: i18n.t(errorMessage(error)) },
        { root: true }
      );
      return false;
    }
  }
}
