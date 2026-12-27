import { dateFormatter } from "src/boot/dateFormatter";
import projectStatusLabels from "src/mixins/projectStatusLabels";
import { formatAmount, regionOf } from "src/utils/regionDashboard";

// The columns of the Region-Dashboard's project list, shared by the table and its printout.
export default {
  mixins: [projectStatusLabels],
  computed: {
    showsRegion() {
      return this.$store.getters["userCenter/isDistrictRole"] || this.$store.getters["userCenter/isAdmin"];
    },
    columns() {
      const amount = (value) => (value ? formatAmount(value, this.$i18n.locale) : "–");
      const column = (name, options) => ({
        name,
        label: this.$t(`regionDashboard.${name}`),
        field: name,
        align: "left",
        sortable: true,
        ...options,
      });
      return [
        column("title", { label: this.$t("ProjectDashboard.title") }),
        ...(this.showsRegion ? [column("municipality", { field: regionOf })] : []),
        column("updatedAt", { label: this.$t("Speicherdatum"), format: dateFormatter }),
        column("status", { field: ({ status }) => this.getStatusText(status) }),
        column("requestedFunding", { label: this.$t("regionDashboard.requested"), align: "right", format: amount }),
        column("grantedFunding", { label: this.$t("regionDashboard.granted"), align: "right", format: amount }),
      ];
    },
  },
};
