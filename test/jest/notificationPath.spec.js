import { notificationPath } from "src/utils/notificationPath";

test("ideas open the idea, everything else the notifications page", () => {
  expect(notificationPath({ type: "guestIdea", ideaId: 3 })).toBe("/ideas/3");
  expect(notificationPath({ type: "guestIdea" })).toBe("/user/notifications");
  expect(notificationPath({ type: "requests" })).toBe("/user/notifications");
  expect(notificationPath(undefined)).toBe("/user/notifications");
});
