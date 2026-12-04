export const GENERIC_SOURCE_ICONS = {
  landkreis: "account_balance",
  stiftung: "volunteer_activism",
  default: "flag"
};

// Sources that have no file in public/funding-sources on purpose: asking for
// one would only cost a 404 and a broken image before the icon shows.
const NO_BUNDLED_LOGO = new Set(["landkreis", "stiftung"]);

export function resolveFundingSourceLogo(source, apiBaseUrl) {
  const bundled = NO_BUNDLED_LOGO.has(source.key) ? null : `/funding-sources/${source.key}.svg`;
  if (source.logoUrl) {
    return { primary: `${apiBaseUrl}${source.logoUrl}`, fallback: bundled };
  }
  return { primary: bundled, fallback: null };
}

// Changes only when what is shown changes, not when a parent passes a new
// array with the same sources (e.g. `[source]` in a template).
export function fundingSourcesSignature(sources) {
  return (sources || [])
    .map(source => `${source.key}:${source.logoUrl || source.logo?.url || ""}`)
    .join("|");
}
