// The form saves the row titles in the language the creator's UI was set to.
const FUNDING_TITLES = ["Fördermittel", "Grants"];

export const isFundingTitle = (title) => FUNDING_TITLES.includes(title);

// German format: dot = thousands separator, comma = decimals.
export const parseAmount = (value) =>
  parseFloat(String(value || 0).replace(/\./g, "").replace(",", ".")) || 0;
