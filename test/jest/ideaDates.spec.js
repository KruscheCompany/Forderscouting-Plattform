import { formatAppointment, formatDay, isComplete, isHalfFilled, isPast, pickerLocale, slotText, toSlot } from "src/utils/ideaDates";

test("appointments name the weekday, in the language of the app", () => {
  const at = new Date(2027, 0, 11, 16, 0);
  expect(formatAppointment(at, "de")).toBe("Mo., 11.01.2027, 16:00 Uhr");
  expect(formatAppointment(at, "en-us")).toBe("Mon, 11/01/2027, 16:00");
  expect(formatDay(at, "de")).toBe("11. Januar 2027");
});

test("a sent date comes back as the same local date and time", () => {
  expect(toSlot(new Date(2027, 0, 5, 9, 5).toISOString())).toEqual({ date: "2027-01-05", time: "09:05" });
});

test("a slot counts only with date and time", () => {
  const [empty, half, full] = [{ date: "", time: "" }, { date: "2027-01-11", time: "" }, { date: "2027-01-11", time: "16:00" }];
  expect([empty, half, full].map(isComplete)).toEqual([false, false, true]);
  expect([empty, half, full].map(isHalfFilled)).toEqual([false, true, false]);
  expect([empty, half, full].map((slot) => slotText(slot, "de"))).toEqual(["", "Mo., 11.01.2027", "Mo., 11.01.2027, 16:00 Uhr"]);
});

test("picker weeks start with Sunday, as QDate expects", () => {
  const { days, daysShort, months, monthsShort } = pickerLocale("de");
  expect(days[0]).toBe("Sonntag");
  expect(months[2]).toBe("März");
  expect([daysShort.length, monthsShort.length]).toEqual([7, 12]);
});

test("a date is past only when it is complete", () => {
  expect(isPast({ date: "2020-01-01", time: "10:00" })).toBe(true);
  expect(isPast({ date: "2020-01-01", time: "" })).toBe(false);
  expect(isPast({ date: "2999-01-01", time: "10:00" })).toBe(false);
});
