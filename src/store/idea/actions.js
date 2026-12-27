import { api } from "boot/axios";
import { i18n } from "boot/i18n";
import { errorMessage } from "src/utils/errorMessage";
import { ideaFormData } from "src/utils/ideas";
import { mayOpen } from "src/router/access";
import { IDEA_ROLES } from "src/router/roles";
import { noSummary } from "./state";

const toast = (context, kind, title) =>
  context.dispatch("notifications/pushToast", { kind, title }, { root: true });

const failed = (context, error) => {
  toast(context, "negative", i18n.t(errorMessage(error)));
  return false;
};

export async function fetchSummary(context) {
  const roleType = context.rootState.userCenter.user?.user?.role?.type;
  if (!mayOpen({ roles: IDEA_ROLES }, roleType)) {
    context.commit("setSummary", noSummary());
    return;
  }
  try {
    const { data } = await api.get("/api/guest-ideas/summary");
    context.commit("setSummary", data);
  } catch (error) {
    // The last known summary stays: a short outage must not close a form or hide the menu entry.
  }
}

export function onLiveEvent(context, { ideaId }) {
  context.commit("setLastEvent", { ideaId, at: Date.now() });
  context.dispatch("fetchSummary");
}

export async function fetchIdeas(context, { status, page = 1 } = {}) {
  try {
    const { data } = await api.get("/api/guest-ideas", { params: { status, page } });
    const { pagination } = data.meta;
    const lastPage = Math.max(1, Math.ceil(pagination.total / pagination.pageSize));
    if (page > lastPage) return fetchIdeas(context, { status, page: lastPage });
    context.commit("setList", { status, data: data.data, pagination });
    return true;
  } catch (error) {
    return failed(context, error);
  }
}

// A response may arrive after another idea was opened.
const show = (context, id, idea) => {
  if (Number(id) === context.state.openId) context.commit("setCurrent", idea);
};

export async function fetchIdea(context, id) {
  context.commit("setOpenId", id);
  try {
    const { data } = await api.get(`/api/guest-ideas/${id}`);
    show(context, data.id, data);
    return data;
  } catch (error) {
    // Any other error keeps the shown idea, and with it the text being typed below it.
    if ([403, 404].includes(error.response?.status)) show(context, id, null);
    return failed(context, error);
  }
}

const saveIdea = async (context, request, message) => {
  try {
    const { data } = await request();
    show(context, data.id, data);
    context.dispatch("fetchSummary");
    if (message) toast(context, "positive", i18n.t(message));
    return data;
  } catch (error) {
    return failed(context, error);
  }
};

export function createIdea(context, form) {
  return saveIdea(context, () => api.post("/api/guest-ideas", ideaFormData(form)), "ideas.submitted");
}

export function updateIdea(context, { id, form }) {
  return saveIdea(context, () => api.put(`/api/guest-ideas/${id}`, ideaFormData(form)), "ideas.updated");
}

export function reply(context, { id, text }) {
  return saveIdea(context, () => api.post(`/api/guest-ideas/${id}/messages`, { text }));
}

export async function decide(context, { id, payload }) {
  try {
    const { data } = await api.post(`/api/guest-ideas/${id}/decision`, payload);
    show(context, data.id, data);
    context.dispatch("fetchSummary");
    toast(context, "positive", i18n.t("ideas.decided"));
    return true;
  } catch (error) {
    failed(context, error);
    // The guest changed the idea in the meantime: show the new version.
    if (error.response?.status === 409) await context.dispatch("fetchIdea", id);
    return false;
  }
}

export async function markRead(context, id) {
  try {
    await api.post(`/api/guest-ideas/${id}/read`);
    await context.dispatch("fetchSummary");
  } catch (error) {
    // The mark stays and is cleared the next time the idea is opened.
  }
}

export async function saveSettings(context, enabled) {
  try {
    const { data } = await api.put("/api/guest-ideas/settings", { enabled });
    context.commit("setSummary", { ...context.state.summary, enabled: data.enabled });
    toast(context, "positive", i18n.t(data.enabled ? "ideas.switchedOn" : "ideas.switchedOff"));
    return true;
  } catch (error) {
    return failed(context, error);
  }
}
