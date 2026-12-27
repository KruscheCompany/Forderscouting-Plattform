import { APPLICATION_STATUSES, FOLLOW_UP_STATUSES, PROJECT_STATUS_META } from "src/mixins/projectStatusLabels";

const FILTER_STATUSES = [...APPLICATION_STATUSES, ...FOLLOW_UP_STATUSES, "inProgress"];

// Shared filter-option lists for the project-dashboard tables
// (Table.vue, PriorityTable.vue, ArchivedTable.vue) so the option
// text/values stay identical across all three.
export default {
  computed: {
    statusOptions() {
      return FILTER_STATUSES.map((status) => ({ value: status, title: this.$t(PROJECT_STATUS_META[status].label) }));
    },
    investiveOptions() {
      return [
        { value: true, title: this.$t('Investive') },
        { value: false, title: this.$t('Non-Investive') },
      ];
    },
    applicationStepOptions() {
      return [
        { value: "aiFundingCheck", title: this.$t('aiFundingCheck') },
        { value: "projectDevelopment", title: this.$t('projectDevelopment') },
        { value: "application", title: this.$t('application') },
      ];
    },
    stepBadgeStyle() {
      const maxLen = Math.max(...this.applicationStepOptions.map(o => (o.title || '').length));
      return { minWidth: `min(${maxLen * 7.5 + 40}px, 100%)`, maxWidth: '100%', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap', justifyContent: 'center' };
    },
    statusBadgeStyle() {
      const maxLen = Math.max(...this.statusOptions.map(o => (o.title || '').length));
      return { minWidth: `min(${maxLen * 7.5 + 40}px, 100%)`, maxWidth: '100%', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap', justifyContent: 'center' };
    },
  },
};
