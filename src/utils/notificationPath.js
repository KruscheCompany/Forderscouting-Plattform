// The page a notification leads to, for toasts and browser notifications.
export function notificationPath(payload) {
  return payload?.type === "guestIdea" && payload.ideaId ? `/ideas/${payload.ideaId}` : "/user/notifications";
}
