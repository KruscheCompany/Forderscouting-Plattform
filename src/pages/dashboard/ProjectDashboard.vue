<template>
  <q-page class="q-mt-lg" :class="$q.screen.gt.sm ? 'q-mx-xl' : 'q-mx-sm'">
    <div class="stat-grid">
      <div v-for="(stat, index) in statistics" :key="index" class="shadow-2 radius-20 q-pa-md stat-card"
        :class="index === 0 ? 'total-projects' : index === 1 ? 'bg-yellow' : ''">
        <p class="font-14 text-blue-grey-10 q-mt-xs q-mb-none text-overflow">{{ stat.title }}</p>
        <p class="stat-value text-weight-bold text-blue q-mb-sm">
          {{ stat.value }}<small v-if="stat.unit">{{ stat.unit }}</small>
          <q-tooltip v-if="stat.exact">{{ stat.exact }}</q-tooltip>
        </p>
      </div>
    </div>
    <ApplicationTableFilters :expanded.sync="filtersExpanded" :search.sync="search"
      :show-landkreis-filter="isAdmin" :landkreis-options="landkreisOptions" :selected-landkreis.sync="adminLandkreis"
      :show-level-filter="isAdmin || isDistrictRole" :level-options="levelOptions" :selected-levels.sync="selection"
      :application-step-options="applicationStepOptions"
      :status-options="statusOptions" :investive-options="investiveOptions" :category-options="categoryOptions"
      :tag-keywords-options="tagKeywordsOptions" :location-options="locationOptions"
      :selected-application-steps.sync="selectedApplicationSteps"
      :selected-status.sync="selectedStatus" :selected-locations.sync="selectedLocations"
      :selected-investive.sync="selectedInvestive" :selected-categories.sync="selectedCategories"
      :tags-keywords.sync="tagsKeywords" class="bg-white radius-20 shadow-1 q-pa-md q-mt-lg q-mb-lg" />

    <priorityTable ref="priorityTable" @removed="onPriorityRemoved" :targets="listTargets" :search="search"
      :filters-expanded="filtersExpanded"
      :selected-application-steps="selectedApplicationSteps" :selected-status="selectedStatus"
      :selected-locations="selectedLocations" :selected-investive="selectedInvestive"
      :selected-categories="selectedCategories" :tags-keywords="tagsKeywords" />
    <projectDashboardTable ref="dashboardTable" @stats="(val) => (statsData = val)" :search="search"
      :filters-expanded="filtersExpanded" :level-filters="levelFilters" :prioritized-in="prioritizedIn"
      @prioritized="onPrioritized" @archived="onProjectArchived"
      :selected-application-steps="selectedApplicationSteps" :selected-status="selectedStatus"
      :selected-locations="selectedLocations" :selected-investive="selectedInvestive"
      :selected-categories="selectedCategories" :tags-keywords="tagsKeywords" />
    <archivedProjectsTable ref="archivedTable" @unarchived="onProjectUnarchived" :search="search"
      :filters-expanded="filtersExpanded" :level-filters="levelFilters"
      :selected-application-steps="selectedApplicationSteps" :selected-status="selectedStatus"
      :selected-locations="selectedLocations" :selected-investive="selectedInvestive"
      :selected-categories="selectedCategories" :tags-keywords="tagsKeywords" />
  </q-page>
</template>

<script>
import projectDashboardTable from "components/projectDashboard/Table.vue";
import archivedProjectsTable from "components/projectDashboard/ArchivedTable.vue";
import priorityTable from "components/projectDashboard/PriorityTable.vue";
import ApplicationTableFilters from "components/projectDashboard/ApplicationTableFilters.vue";
import { ownListTarget } from "components/projectDashboard/ownListTarget";
import { preferencesOf } from "src/utils/preferences";
import { parseAmount } from "src/utils/financialPlan";
import { amountParts } from "src/utils/regionDashboard";
import applicationFilterOptions from "src/mixins/applicationFilterOptions";
export default {
  name: "projectDashboard",
  mixins: [applicationFilterOptions],
  data() {
    return {
      statsData: {},
      filtersExpanded: false,
      search: "",
      selectedCategories: null,
      selectedStatus: null,
      selectedInvestive: null,
      // Landkreis / Verwaltung filter: [{ value: "landkreis:3"|"municipality:12", type, id, title }]
      selection: [],
      adminLandkreis: null,
      selectedLocations: null,
      selectedApplicationSteps: null,
      tagsKeywords: null,
    };
  },
  components: {
    projectDashboardTable,
    archivedProjectsTable,
    priorityTable,
    ApplicationTableFilters,
  },
  computed: {
    isAdmin() {
      return this.$store.getters["userCenter/isAdmin"];
    },
    isDistrictRole() {
      return this.$store.getters["userCenter/isDistrictRole"];
    },
    userDetails() {
      return (this.$store.state.userCenter.user && this.$store.state.userCenter.user.userDetails) || {};
    },
    landkreisOptions() {
      return [...(this.$store.state.landkreis.landkreise || [])].sort((a, b) => a.title.localeCompare(b.title));
    },
    // The Landkreis whose entries the level filter offers: the admin's choice
    // or a district user's own.
    filterLandkreis() {
      if (this.isAdmin) return this.adminLandkreis;
      return this.isDistrictRole ? this.userDetails.landkreis || null : null;
    },
    filterLandkreisMunicipalities() {
      if (!this.filterLandkreis) return [];
      if (!this.isAdmin) return this.filterLandkreis.municipalities || [];
      const ids = (this.filterLandkreis.municipalities || []).map((m) => (m && m.id) || m);
      return (this.municipalityOptions || []).filter((m) => ids.includes(m.id));
    },
    levelOptions() {
      const municipalityEntry = (m) => ({ value: `municipality:${m.id}`, type: "municipality", id: m.id, title: m.title });
      if (!this.filterLandkreis) {
        return this.isAdmin ? (this.municipalityOptions || []).map(municipalityEntry) : [];
      }
      const landkreis = this.filterLandkreis;
      return [
        { value: "header:landkreis", header: true, title: this.$t("ProjectDashboard.levelGroupLandkreis") },
        {
          value: `landkreis:${landkreis.id}`,
          type: "landkreis",
          id: landkreis.id,
          title: `${landkreis.title} (${this.$t("ProjectDashboard.districtProjects")})`,
          listTitle: landkreis.title,
        },
        { value: "header:municipalities", header: true, title: this.$t("ProjectDashboard.levelGroupMunicipalities") },
        ...[...this.filterLandkreisMunicipalities]
          .sort((a, b) => a.title.localeCompare(b.title))
          .map(municipalityEntry),
      ];
    },
    levelFilters() {
      const filters = {};
      const municipalityIds = this.selection.filter((e) => e.type === "municipality").map((e) => e.id);
      if (municipalityIds.length) filters.municipality = municipalityIds.join(",");
      const district = this.selection.find((e) => e.type === "landkreis");
      if (district) filters.districtLevel = district.id;
      if (this.isAdmin && this.adminLandkreis) filters.landkreis = this.adminLandkreis.id;
      return filters;
    },
    // The priority lists shown: one per selected entry, else the user's own.
    listTargets() {
      const target = (type, item, title) => ({ type, id: item.id, title: title || item.title });
      if (this.selection.length) {
        return this.selection.map((e) => target(e.type, e, e.listTitle));
      }
      if (this.filterLandkreis) return [target("landkreis", this.filterLandkreis)];
      if (this.isAdmin) return [];
      const own = ownListTarget(this.userDetails, { isGuest: this.$store.getters["userCenter/isGuest"] });
      return own ? [own] : [];
    },
    // Admins and district roles tell the table which lists are shown, so it
    // hides only those lists' projects; municipal roles keep the default.
    prioritizedIn() {
      if (!this.isAdmin && !this.isDistrictRole) return undefined;
      return this.listTargets.map((t) => `${t.type}:${t.id}`).join(",");
    },
    filtersToSave() {
      return {
        search: this.search || "",
        selectedCategories: this.selectedCategories || null,
        selectedStatus: this.selectedStatus || null,
        selectedInvestive: this.selectedInvestive || null,
        selectedLocations: this.selectedLocations || null,
        selection: this.selection,
        adminLandkreis: this.adminLandkreis || null,
        selectedApplicationSteps: this.selectedApplicationSteps || null,
        tagsKeywords: this.tagsKeywords || null,
        expanded: this.filtersExpanded,
      };
    },
    categoryOptions() {
      return this.$store.state.category.categoriesSimplified;
    },
    tagKeywordsOptions() {
      return this.$store.state.tag.tagsSimplified;
    },
    locationOptions() {
      return this.$store.state.municipality.locationsSimplified;
    },
    municipalityOptions() {
      return this.$store.state.municipality.municipalitiesSimplified;
    },
    statistics() {
      return [
        {
          title: this.$t("ProjectDashboard.totalProjects"),
          value: this.stats?.totalProjects,
        },
        {
          title: this.$t("ProjectDashboard.activeProjects"),
          value: this.stats?.activeProjects,
        },
        {
          title: this.$t("ProjectDashboard.totalInvestment"),
          ...this.amountStat(this.stats?.financialSums.gesamtinvestition),
        },
        {
          title: this.$t("ProjectDashboard.grants"),
          ...this.amountStat(this.stats?.financialSums.foerdermittel),
        },
        {
          title: this.$t("ProjectDashboard.ownFunds"),
          ...this.amountStat(this.stats?.financialSums.Eigenmittel),
        },
        {
          title: this.$t("ProjectDashboard.thirdPartyFunds"),
          ...this.amountStat(this.stats?.financialSums.Drittmittel),
        },
      ];
    },
    stats() {
      return this.$store.state.project.projectDashboardStats;
    }
  },
  methods: {
    amountStat(sum) {
      const { number, unit } = amountParts(parseAmount(sum), this.$i18n.locale);
      return { value: number, unit, exact: this.formatCurrency(sum) };
    },
    async getCategories() {
      await this.$store.dispatch("category/getSimplifiedCategories");
    },
    async getTags() {
      await this.$store.dispatch("tag/getSimplifiedTags");
    },
    async getMunicipalities() {
      await this.$store.dispatch("municipality/getSimplifiedMunicipalities");
    },
    async getLocations() {
      const params = {};
      if (this.levelFilters.municipality) params.municipalityId = this.levelFilters.municipality;
      await this.$store.dispatch("municipality/getLocationsByMunicipality", params);
    },
    saveFilters() {
      clearTimeout(this.saveTimer);
      this.saveTimer = null;
      this.$store.dispatch("userCenter/savePreferences", { projectDashboard: this.filtersToSave });
    },
    saveFiltersSoon() {
      clearTimeout(this.saveTimer);
      this.saveTimer = setTimeout(this.saveFilters, 1000);
    },
    dropUnofferedSelection() {
      // Until the municipalities are loaded, a restored selection would look unoffered.
      if (!this.isAdmin || !(this.municipalityOptions || []).length) return;
      const offered = this.levelOptions.map((o) => o.value);
      const kept = this.selection.filter((e) => offered.includes(e.value));
      if (kept.length !== this.selection.length) this.selection = kept;
    },
    onPriorityRemoved() {
      this.$refs.dashboardTable.getProjects();
      this.$refs.dashboardTable.updateDashboardStats();
    },
    onPrioritized() {
      this.$refs.priorityTable.reload();
    },
    onProjectArchived() {
      this.$refs.archivedTable.reload();
    },
    onProjectUnarchived() {
      this.$refs.dashboardTable.getProjects();
      this.$refs.dashboardTable.updateDashboardStats();
      this.$refs.priorityTable.reload();
    },
    formatCurrency(value) {
      if (!value || value === '') {
        return 0;
      }

      // Convert to number if it's a string
      const numValue = typeof value === 'string' ? parseFloat(value.replace(/[.,]/g, match => match === ',' ? '.' : '')) : value;

      if (isNaN(numValue)) {
        return value; // Return original value if not a number
      }

      // Format using German locale (thousands: ".", decimal: ",")
      return new Intl.NumberFormat('de-DE', {
        style: 'currency',
        currency: 'EUR',
        minimumFractionDigits: 2,
        maximumFractionDigits: 2
      }).format(numValue);
    },
  },
  created() {
    try {
      const savedFilters = preferencesOf(this.userDetails).projectDashboard || {};

      if (savedFilters.search) this.search = savedFilters.search;
      if (savedFilters.selectedCategories) this.selectedCategories = savedFilters.selectedCategories;
      if (savedFilters.selectedStatus) this.selectedStatus = savedFilters.selectedStatus;
      if (savedFilters.selectedInvestive) this.selectedInvestive = savedFilters.selectedInvestive;
      if (savedFilters.selectedLocations) this.selectedLocations = savedFilters.selectedLocations;
      if (this.isAdmin && Array.isArray(savedFilters.selection)) this.selection = savedFilters.selection;
      // The user's Landkreis may have changed since: keep only what it still offers.
      if (this.isDistrictRole && Array.isArray(savedFilters.selection)) {
        const offered = this.levelOptions.map((o) => o.value);
        this.selection = savedFilters.selection.filter((e) => e && offered.includes(e.value));
      }
      if (this.isAdmin && savedFilters.adminLandkreis) this.adminLandkreis = savedFilters.adminLandkreis;
      if (savedFilters.tagsKeywords) this.tagsKeywords = savedFilters.tagsKeywords;
      if (savedFilters.selectedApplicationSteps) this.selectedApplicationSteps = savedFilters.selectedApplicationSteps;
      if (savedFilters.expanded !== undefined) this.filtersExpanded = savedFilters.expanded;
    } catch (error) {
      console.error("Error loading saved filters:", error);
    }
  },
  mounted() {
    this.getCategories();
    this.getTags();

    if (this.isAdmin) {
      this.getMunicipalities();
      this.$store.dispatch("landkreis/getLandkreise");
    }

    this.getLocations();
  },
  watch: {
    "levelFilters.municipality"() {
      this.getLocations();
    },
    adminLandkreis: "dropUnofferedSelection",
    municipalityOptions: "dropUnofferedSelection",
    // Not only on destroy: a page reload never destroys the component.
    filtersToSave: "saveFiltersSoon",
  },
  beforeDestroy() {
    if (this.saveTimer) this.saveFilters();
  },
};
</script>

<style lang="scss">
.total-projects {
  background: #bfd3ff;

  p {
    color: black !important;
  }
}

.stat-grid {
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(150px, 1fr));
  gap: 16px;
}

.stat-card {
  min-height: 105px;
}

.stat-value {
  font-size: 24px;
  white-space: nowrap;

  small {
    margin-left: 5px;
    font-size: 60%;
  }

  @media (max-width: 599px) {
    font-size: 18px;
  }
}
</style>
