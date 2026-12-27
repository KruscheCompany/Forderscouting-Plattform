const SAVE_DELAY = 1000;

// Saves the component's `filtersToSave` in the user's account, as the preference `name`.
export default (name) => ({
  methods: {
    saveFilters() {
      clearTimeout(this.saveTimer);
      this.saveTimer = null;
      this.$store.dispatch("userCenter/savePreferences", { [name]: this.filtersToSave });
    },
    saveFiltersSoon() {
      clearTimeout(this.saveTimer);
      this.saveTimer = setTimeout(this.saveFilters, SAVE_DELAY);
    },
  },
  watch: {
    // Not only on destroy: a page reload never destroys the component.
    filtersToSave: "saveFiltersSoon",
  },
  beforeDestroy() {
    if (this.saveTimer) this.saveFilters();
  },
});
