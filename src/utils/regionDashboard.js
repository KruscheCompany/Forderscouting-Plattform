export const COLORS = {
  requested: "#6b7fd7",
  granted: "#1b2a78",
  ownFunds: "#c98a1f",
};

export const STATUS_GROUPS = [
  { key: "beforeDecision", statuses: ["inProgress", "sentToFunding"] },
  { key: "approved", statuses: ["grantNotice", "inImplementation", "completed"] },
  { key: "stoppedOrRejected", statuses: ["stoppedOrPostponed", "rejectionNotice"] },
];

export const BAR_LIMIT = 8;
const MILLION = 1000000;
const DAYS_PER_MONTH = 365.25 / 12;
const MONTHS_FROM_DAYS = 60;

const isGerman = (locale) => locale === "de";

const formatNumber = (value, locale, digits = 0) =>
  new Intl.NumberFormat(isGerman(locale) ? "de-DE" : "en-GB", {
    minimumFractionDigits: digits,
    maximumFractionDigits: digits,
  }).format(value);

// Split so that the unit can be set smaller than the number.
export function amountParts(value, locale) {
  const inMillions = Math.round(value) >= MILLION;
  const number = inMillions ? formatNumber(value / MILLION, locale, 1) : formatNumber(value, locale);
  if (isGerman(locale)) return { number, unit: inMillions ? "Mio. €" : "€" };
  return { number: `€${number}`, unit: inMillions ? "M" : "" };
}

export function formatAmount(value, locale) {
  const { number, unit } = amountParts(value, locale);
  return unit ? `${number} ${unit}` : number;
}

export function formatPercent(value, locale) {
  const number = formatNumber(value, locale);
  return isGerman(locale) ? `${number} %` : `${number}%`;
}

// Rounding must not turn "nearly none" into 0 % or "nearly all" into 100 %.
export function formatShare(value, locale) {
  if (value > 0 && value < 1) return `< ${formatPercent(1, locale)}`;
  if (value > 99 && value < 100) return `> ${formatPercent(99, locale)}`;
  return formatPercent(value, locale);
}

export function durationParts(days, locale) {
  if (days === null || days === undefined) return null;
  if (days < MONTHS_FROM_DAYS) return { number: formatNumber(days, locale), unit: "days" };
  return { number: formatNumber(days / DAYS_PER_MONTH, locale, 1), unit: "months" };
}

const percentOf = (part, total) => (total > 0 ? (part / total) * 100 : 0);

export function investmentSegments({ totalInvestment, ownFunds, requestedFunding, grantedFunding }) {
  const otherFunds = Math.max(totalInvestment - ownFunds - requestedFunding, 0);
  const total = ownFunds + otherFunds + requestedFunding;
  return [
    { key: "ownFunds", amount: ownFunds },
    { key: "otherFunds", amount: otherFunds },
    {
      key: "requestedFunding",
      amount: requestedFunding,
      grantedPercent: percentOf(grantedFunding, requestedFunding),
    },
  ]
    .filter((segment) => segment.amount > 0)
    .map((segment) => ({ ...segment, percent: percentOf(segment.amount, total) }));
}

export function visibleBars(bars, showAll) {
  const max = Math.max(0, ...bars.map((bar) => bar.requestedFunding));
  return (showAll ? bars : bars.slice(0, BAR_LIMIT)).map((bar) => ({
    ...bar,
    requestedPercent: percentOf(bar.requestedFunding, max),
    grantedPercent: percentOf(bar.grantedFunding, max),
  }));
}

export function ringSegments(statuses) {
  const total = statuses.reduce((sum, { count }) => sum + count, 0);
  let start = 0;
  return statuses
    .filter(({ count }) => count > 0)
    .map((item) => {
      const segment = { ...item, start, length: percentOf(item.count, total) };
      start += segment.length;
      return segment;
    });
}

const pathOf = (points, key) =>
  points.length < 2 ? "" : points.map((point, i) => `${i ? "L" : "M"}${point.x} ${point[key]}`).join(" ");

const roundedStep = (max) => {
  const magnitude = 10 ** Math.floor(Math.log10(max));
  return [0.5, 1, 2.5, 5].map((factor) => factor * magnitude).find((step) => max / step <= 3) || 5 * magnitude;
};

// Coordinates are percentages of the plot area.
export function lineChart(years, currentYear, maxLabels = 10) {
  const max = Math.max(0, ...years.flatMap(({ ownFunds, grantedFunding }) => [ownFunds, grantedFunding])) * 1.12;
  const y = (value) => 100 - percentOf(value, max);
  const labelEvery = Math.ceil(years.length / maxLabels);

  const points = years.map((item, index) => ({
    ...item,
    x: years.length === 1 ? 50 : (index / (years.length - 1)) * 100,
    ownY: y(item.ownFunds),
    grantedY: y(item.grantedFunding),
    planned: item.year > currentYear,
    labelled: index % labelEvery === 0,
  }));

  const past = points.filter((point) => !point.planned);
  const planned = [...past.slice(-1), ...points.filter((point) => point.planned)];
  const step = max > 0 ? roundedStep(max) : 0;

  return {
    points,
    granted: { past: pathOf(past, "grantedY"), planned: pathOf(planned, "grantedY") },
    own: { past: pathOf(past, "ownY"), planned: pathOf(planned, "ownY") },
    gridlines: step ? [1, 2, 3].map((i) => i * step).filter((value) => value < max).map((value) => ({ value, y: y(value) })) : [],
  };
}
