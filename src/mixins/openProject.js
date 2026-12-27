// Opens a project's read-only view, or the request dialog if the user may not see it.
export default {
  data() {
    return { requestDialog: false, requestProjectId: null };
  },
  methods: {
    async openProject(id) {
      const { accessGranted, financialPlan } = await this.$store.dispatch("project/validateApplicationAccess", id);
      if (!accessGranted) {
        this.requestProjectId = id;
        this.requestDialog = true;
        return;
      }
      if (financialPlan) this.$store.commit("project/setFinancialPlan", financialPlan);
      this.$router.push({ path: `/application/process/view/${id}` });
    },
  },
};
