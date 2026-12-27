import { preferencesOf } from "src/utils/preferences";

// Remembers in the user's account how many rows the q-table with ref="table" shows.
export default (name) => ({
  mounted() {
    // The small lists on the start page have a fixed length.
    if (this.isInPage === false) return;
    const saved = () => preferencesOf(this.$store.state.userCenter.user?.userDetails).rowsPerPage;

    this.$nextTick(() => {
      const { table } = this.$refs;
      if (!table) return;
      if (Number.isInteger(saved()[name])) table.setPagination({ page: 1, rowsPerPage: saved()[name] });
      this.$watch(
        () => table.computedPagination.rowsPerPage,
        (rows) => this.$store.dispatch("userCenter/savePreferences", { rowsPerPage: { ...saved(), [name]: rows } })
      );
    });
  },
});
