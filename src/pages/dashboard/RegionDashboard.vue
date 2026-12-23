<template>
  <q-page class="region-dashboard q-my-lg" :class="$q.screen.gt.sm ? 'q-mx-xl' : 'q-mx-sm'">
    <div v-if="loading" class="state">
      <q-spinner color="primary" size="3em" />
    </div>
    <div v-else-if="!overview" class="state">
      <p>{{ $t("regionDashboard.loadError") }}</p>
      <q-btn no-caps unelevated color="primary" class="radius-6" :label="$t('regionDashboard.retry')" @click="fetchOverview" />
    </div>
    <div v-else class="grid">
      <KeyFigures class="grid-figures" :banners="overview.banners" :region-name="regionName" />
      <CategoryBars class="grid-bars" :filter-options="overview.filterOptions" />
      <StatusRing class="grid-half" :statuses="overview.statuses" />
      <CompletionYears class="grid-half" :data="overview.completionYears" />
    </div>
  </q-page>
</template>

<script>
import KeyFigures from "components/regionDashboard/KeyFigures.vue";
import CategoryBars from "components/regionDashboard/CategoryBars.vue";
import StatusRing from "components/regionDashboard/StatusRing.vue";
import CompletionYears from "components/regionDashboard/CompletionYears.vue";

export default {
  name: "RegionDashboard",
  components: { KeyFigures, CategoryBars, StatusRing, CompletionYears },
  data() {
    return {
      overview: null,
      loading: false,
    };
  },
  computed: {
    regionName() {
      if (this.$store.getters["userCenter/isAdmin"]) return this.$t("regionDashboard.allRegions");
      const detail = this.$store.state.userCenter.user?.userDetails;
      if (this.$store.getters["userCenter/isGuest"]) return detail?.assignedLocation?.title || "";
      const region = this.$store.getters["userCenter/isDistrictRole"] ? detail?.landkreis : detail?.municipality;
      return region?.title || "";
    },
  },
  methods: {
    async fetchOverview() {
      this.loading = true;
      try {
        const { data } = await this.$api.get("/api/project/region-dashboard");
        this.overview = data;
      } catch (error) {
        this.overview = null;
      } finally {
        this.loading = false;
      }
    },
  },
  created() {
    this.fetchOverview();
  },
};
</script>

<style lang="sass" scoped>
.state
  padding: 80px 0
  text-align: center

.grid
  display: grid
  grid-template-columns: repeat(12, minmax(0, 1fr))
  gap: 16px

  > *
    grid-column: span 12

@media (min-width: 1100px)
  .grid
    > .grid-figures
      grid-column: span 4

    > .grid-bars
      grid-column: span 8

    > .grid-half
      grid-column: span 6
</style>
