import { api } from "boot/axios";

export async function getFundingSources(context) {
  try {
    const res = await api.get(
      "/api/funding-sources?pagination[pageSize]=100&populate=logo&sort=id:asc"
    );
    const raw = Array.isArray(res.data?.data) ? res.data.data : [];
    const sources = raw.map(entry => {
      const attrs = entry.attributes || entry;
      const logo = attrs.logo?.data;
      return {
        id: entry.id,
        key: attrs.key,
        title: attrs.title,
        logoUrl: logo?.attributes?.url || null
      };
    });
    context.commit("setFundingSources", sources);
  } catch (error) {
    console.error("error :>> ", error);
  }
}
