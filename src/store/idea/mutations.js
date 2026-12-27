import initialState from "./state";

export function setSummary(state, summary) {
  state.summary = summary;
}

export function setList(state, { status, data, pagination }) {
  state.lists[status] = { data, pagination };
}

export function setCurrent(state, idea) {
  state.current = idea;
}

export function setOpenId(state, id) {
  state.openId = Number(id);
}

export function setLastEvent(state, event) {
  state.lastEvent = event;
}

export function reset(state) {
  Object.assign(state, initialState());
}
