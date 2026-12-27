const intlLocale = (locale) => (/^en/i.test(locale || "") ? "en-GB" : "de-DE");
const format = (value, locale, options) => new Intl.DateTimeFormat(intlLocale(locale), options).format(new Date(value));

const DATE = { day: "2-digit", month: "2-digit", year: "numeric" };
const TIME = { hour: "2-digit", minute: "2-digit" };

export const formatDate = (value, locale) => format(value, locale, DATE);
export const formatTime = (value, locale) => format(value, locale, TIME);
export const formatDay = (value, locale) => format(value, locale, { day: "numeric", month: "long", year: "numeric" });

const formatWeekday = (value, locale) => format(value, locale, { weekday: "short", ...DATE });

export const formatAppointment = (value, locale) => {
  const text = `${formatWeekday(value, locale)}, ${formatTime(value, locale)}`;
  return intlLocale(locale) === "de-DE" ? `${text} Uhr` : text;
};

// A date suggestion while it is being picked: { date: "YYYY-MM-DD", time: "HH:mm" }.
export const emptySlot = () => ({ date: "", time: "" });

const twoDigits = (number) => String(number).padStart(2, "0");

export const toSlot = (value) => {
  const at = new Date(value);
  return {
    date: [at.getFullYear(), twoDigits(at.getMonth() + 1), twoDigits(at.getDate())].join("-"),
    time: `${twoDigits(at.getHours())}:${twoDigits(at.getMinutes())}`,
  };
};

export const isComplete = ({ date, time }) => Boolean(date && time);
export const isHalfFilled = ({ date, time }) => Boolean(date) !== Boolean(time);

export const isPast = (slot) => isComplete(slot) && new Date(`${slot.date}T${slot.time}`) < new Date();

export const slotText = ({ date, time }, locale) => {
  if (!date) return "";
  return time ? formatAppointment(`${date}T${time}`, locale) : formatWeekday(`${date}T00:00`, locale);
};

// Names of days and months for QDate.
export const pickerLocale = (locale) => {
  const days = (weekday) => [...Array(7).keys()].map((day) => format(new Date(2023, 0, 1 + day), locale, { weekday }));
  const months = (month) => [...Array(12).keys()].map((index) => format(new Date(2023, index, 1), locale, { month }));
  return { days: days("long"), daysShort: days("short"), months: months("long"), monthsShort: months("short") };
};
