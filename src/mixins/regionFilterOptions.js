import projectStatusLabels from "src/mixins/projectStatusLabels";
import { DISTRICT_LEVEL, STATUS_GROUPS } from "src/utils/regionDashboard";

const years = (list) => list.map((year) => ({ value: String(year), label: String(year) }));
const records = (list) => list.map(({ id, title }) => ({ value: String(id), label: title }));

// The filters of the Region-Dashboard, built from the overview's `filterOptions`.
export default {
  mixins: [projectStatusLabels],
  props: {
    filterOptions: { type: Object, required: true },
  },
  computed: {
    isDistrictRole() {
      return this.$store.getters["userCenter/isDistrictRole"];
    },
    severalMunicipalities() {
      return this.isDistrictRole || this.$store.getters["userCenter/isAdmin"];
    },
    regionFilters() {
      const { categories, municipalities, startYears, completionYears } = this.filterOptions;
      const filter = (key, options) => ({ key, label: this.$t(`regionDashboard.${key}`), options });
      const districtLevel = this.isDistrictRole
        ? [{ value: DISTRICT_LEVEL, label: this.$t("regionDashboard.districtProjects") }]
        : [];
      return {
        category: filter("category", records(categories)),
        municipality: this.severalMunicipalities
          ? filter("municipality", [...districtLevel, ...records(municipalities)])
          : null,
        status: filter(
          "status",
          STATUS_GROUPS.flatMap(({ statuses }) => statuses).map((status) => ({
            value: status,
            label: this.getStatusText(status),
          }))
        ),
        startYear: filter("startYear", years(startYears)),
        completionYear: filter("completionYear", years(completionYears)),
      };
    },
  },
};
