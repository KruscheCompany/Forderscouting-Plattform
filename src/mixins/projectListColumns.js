import { dateFormatter } from "src/boot/dateFormatter";
import projectStatusLabels from "src/mixins/projectStatusLabels";
import { formatAmount, regionOf } from "src/utils/regionDashboard";

const WIDTHS = { municipality: "14%", updatedAt: "14%", status: "19%", amount: "12%" };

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
      const ellipsis = "overflow: hidden; white-space: nowrap; text-overflow: ellipsis;";
      const width = (value) => ({ style: `width: ${value}; ${ellipsis}`, headerStyle: `width: ${value}` });
      return [
        column("title", { label: this.$t("ProjectDashboard.title"), style: ellipsis }),
        ...(this.showsRegion ? [column("municipality", { field: regionOf, ...width(WIDTHS.municipality) })] : []),
        column("updatedAt", {
          label: this.$t("Speicherdatum"),
          align: "center",
          format: dateFormatter,
          ...width(WIDTHS.updatedAt),
        }),
        column("status", { field: ({ status }) => this.getStatusText(status), ...width(WIDTHS.status) }),
        column("requestedFunding", {
          label: this.$t("regionDashboard.requested"),
          align: "right",
          format: amount,
          ...width(WIDTHS.amount),
        }),
        column("grantedFunding", {
          label: this.$t("regionDashboard.granted"),
          align: "right",
          format: amount,
          ...width(WIDTHS.amount),
        }),
      ];
    },
  },
};
