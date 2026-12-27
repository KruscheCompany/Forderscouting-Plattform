<template>
  <q-page class="region-dashboard q-my-lg" :class="$q.screen.gt.sm ? 'q-mx-xl' : 'q-mx-sm'">
    <div v-if="loading" class="state">
      <q-spinner color="primary" size="3em" />
    </div>
    <div v-else-if="!overview" class="state">
      <p>{{ $t("regionDashboard.loadError") }}</p>
      <q-btn no-caps unelevated color="primary" class="radius-6" :label="$t('regionDashboard.retry')" @click="fetchOverview" />
    </div>
    <template v-else>
      <div v-if="canPresent" class="toolbar">
        <PresentationMenu :visible="visible" @hide="hideBlocks" />
      </div>
      <p v-if="!visible.length" class="state">{{ $t("regionDashboard.allHidden") }}</p>
      <div class="grid">
        <KeyFigures v-if="shows('figures')" :class="{ 'grid-figures': shows('categories') }" :banners="overview.banners"
          :region-name="regionName" />
        <CategoryBars v-if="shows('categories')" v-model="chartFilters" :expanded.sync="chartFiltersExpanded"
          :class="{ 'grid-bars': shows('figures') }"
          :filter-options="overview.filterOptions" :clickable="Boolean(projects)" @select="openDrillDown" />
        <StatusRing v-if="shows('statuses')" :class="{ 'grid-half': shows('years') }" :statuses="overview.statuses"
          :clickable="Boolean(projects)" @select="openDrillDown" />
        <CompletionYears v-if="shows('years')" :class="{ 'grid-half': shows('statuses') }"
          :data="overview.completionYears" />
        <template v-if="!isGuest && (shows('projects') || shows('map'))">
          <template v-if="projects">
            <ProjectList v-if="shows('projects')" :projects="filteredProjects" :filters.sync="listFilters"
              :filters-expanded.sync="listFiltersExpanded"
              :filter-options="overview.filterOptions" />
            <ProjectMap v-if="shows('map')" :projects="filteredProjects" :categories="overview.filterOptions.categories"
              :selected-categories="listFilters.category">
              <ProjectFilters v-if="!shows('projects')" slot="filters" v-model="listFilters"
                :expanded.sync="listFiltersExpanded"
                :filter-options="overview.filterOptions" />
            </ProjectMap>
          </template>
          <div v-else-if="projectsFailed" class="state">
            <p>{{ $t("regionDashboard.listLoadError") }}</p>
            <q-btn no-caps unelevated color="primary" class="radius-6" :label="$t('regionDashboard.retry')"
              @click="fetchProjects" />
          </div>
        </template>
      </div>
      <ProjectsDialog v-if="!isGuest" v-model="dialogOpen" :title="drillDown.title" :subtitles="drillDown.subtitles"
        :projects="drillDownList" />
    </template>
  </q-page>
</template>

<script>
import KeyFigures from "components/regionDashboard/KeyFigures.vue";
import CategoryBars from "components/regionDashboard/CategoryBars.vue";
import StatusRing from "components/regionDashboard/StatusRing.vue";
import CompletionYears from "components/regionDashboard/CompletionYears.vue";
import PresentationMenu from "components/regionDashboard/PresentationMenu.vue";
import ProjectFilters from "components/regionDashboard/ProjectFilters.vue";
import ProjectMap from "components/regionDashboard/ProjectMap.vue";
import ProjectList from "components/regionDashboard/ProjectList.vue";
import ProjectsDialog from "components/regionDashboard/ProjectsDialog.vue";
import savedFilters from "src/mixins/savedFilters";
import { preferencesOf } from "src/utils/preferences";
import {
  DASHBOARD_BLOCKS,
  drillDownProjects,
  filterProjects,
  restoreFilters,
  visibleBlocks,
} from "src/utils/regionDashboard";

const CHART_FILTERS = ["category", "municipality", "status", "startYear", "completionYear"];
const LIST_FILTERS = ["status", "municipality", "category"];

export default {
  name: "RegionDashboard",
  mixins: [savedFilters("regionDashboard")],
  components: {
    KeyFigures,
    CategoryBars,
    StatusRing,
    CompletionYears,
    PresentationMenu,
    ProjectFilters,
    ProjectList,
    ProjectMap,
    ProjectsDialog,
  },
  data() {
    const saved = preferencesOf(this.$store.state.userCenter.user?.userDetails).regionDashboard;
    return {
      overview: null,
      loading: false,
      projects: null,
      projectsFailed: false,
      chartFilters: restoreFilters(saved?.chartFilters, CHART_FILTERS),
      chartFiltersExpanded: saved?.chartFiltersExpanded === true,
      listFilters: restoreFilters(saved?.listFilters, LIST_FILTERS),
      listFiltersExpanded: saved?.listFiltersExpanded === true,
      dialogOpen: false,
      drillDown: {},
    };
  },
  computed: {
    filtersToSave() {
      const { chartFilters, chartFiltersExpanded, listFilters, listFiltersExpanded } = this;
      return { chartFilters, chartFiltersExpanded, listFilters, listFiltersExpanded };
    },
    isGuest() {
      return this.$store.getters["userCenter/isGuest"];
    },
    canPresent() {
      return ["isAdmin", "isLeader", "isDistrictLeader"].some((role) => this.$store.getters[`userCenter/${role}`]);
    },
    visible() {
      if (!this.canPresent) return DASHBOARD_BLOCKS;
      return visibleBlocks(this.$store.state.userCenter.user?.userDetails?.hiddenDashboardBlocks);
    },
    filteredProjects() {
      return filterProjects(this.projects, this.listFilters);
    },
    drillDownList() {
      return this.projects && this.drillDown.title ? drillDownProjects(this.projects, this.drillDown) : [];
    },
    regionName() {
      if (this.$store.getters["userCenter/isAdmin"]) return this.$t("regionDashboard.allRegions");
      const detail = this.$store.state.userCenter.user?.userDetails;
      if (this.isGuest) return detail?.assignedLocation?.title || "";
      const region = this.$store.getters["userCenter/isDistrictRole"] ? detail?.landkreis : detail?.municipality;
      return region?.title || "";
    },
  },
  methods: {
    shows(block) {
      return this.visible.includes(block);
    },
    hideBlocks(blocks) {
      this.$store.dispatch("userCenter/saveDisplaySetting", { key: "hiddenDashboardBlocks", value: blocks });
    },
    openDrillDown(selection) {
      this.drillDown = selection;
      this.dialogOpen = true;
    },
    async fetchProjects() {
      this.projectsFailed = false;
      try {
        const { data } = await this.$api.get("/api/project/region-dashboard/projects");
        this.projects = data;
      } catch (error) {
        this.projectsFailed = true;
      }
    },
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
    if (!this.isGuest) this.fetchProjects();
  },
};
</script>

<style lang="sass" scoped>
.state
  padding: 80px 0
  text-align: center

.toolbar
  display: flex
  justify-content: flex-end
  margin-bottom: 12px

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
