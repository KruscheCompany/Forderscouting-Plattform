<template>
  <q-expansion-item v-model="expanded" @show="fetchArchivedProjects" header-class="bg-red-1 q-px-md"
    expand-icon-class="text-blue" class="q-mt-md q-mb-lg radius-20 shadow-1 overflow-hidden bg-white">
    <template v-slot:header>
      <q-item-section avatar>
        <q-icon name="inventory" color="red-9" />
      </q-item-section>
      <q-item-section>
        <span class="font-16 text-weight-600 text-red-9">{{ $t("ProjectDashboard.archivedApplications") }}</span>
      </q-item-section>
    </template>

    <q-table flat class="pagination-no-shadow application-table" :class="filtersExpanded ? 'yellowBg' : ''"
      :data="archivedProjects" :columns="columns"
      row-key="id" :loading="loading" :table-style="{ tableLayout: 'fixed' }" :pagination="{
        sortBy: 'updatedAt',
        descending: true,
        page: 1,
        rowsPerPage: 10,
      }" :rows-per-page-label="$t('Records per page')" :no-data-label="$t('No data')"
      :no-results-label="$t('No results')" ref="table">
      <template v-slot:header="props">
        <q-tr class="tableHeader" :props="props">
          <q-th v-if="canUnarchive" :style="{ width: actionColumnWidth }" />
          <q-th v-for="col in props.cols" :key="col.name" :props="props" :style="col.headerStyle" class="font-14 text-black">
            {{ col.label }}
          </q-th>
          <q-th :style="{ width: expandColumnWidth }" />
        </q-tr>
      </template>

      <template v-slot:body="props">
        <q-tr :props="props">
          <q-td v-if="canUnarchive" :style="{ width: actionColumnWidth }" class="text-center">
            <div class="row items-center justify-center no-wrap">
              <q-btn v-if="isAdmin || leadsRow(props.row)" size="md" color="blue" round dense flat icon="unarchive" :loading="unarchivingId === props.row.id"
                @click.stop="unarchiveRow(props.row)">
                <q-tooltip>{{ $t('ProjectDashboard.unarchive') }}</q-tooltip>
              </q-btn>
            </div>
          </q-td>
          <q-td v-for="col in props.cols" :key="col.name" :props="props" :style="col.style" class="font-14">
            <template v-if="col.name === 'applicationProcess'">
              <q-badge color="primary" class="text-white q-py-sm q-px-md" :style="stepBadgeStyle" v-if="!props.row.applicationProcessSteps">
                {{ $t("aiFundingCheck") }}
              </q-badge>
              <q-badge :color="getLastCompletedStepColor(props.row.applicationProcessSteps)"
                :text-color="getLastCompletedStepTextColor(props.row.applicationProcessSteps)"
                class="text-white q-py-sm q-px-md" :style="stepBadgeStyle" v-else>
                {{ getLastCompletedStep(props.row.applicationProcessSteps) }}
              </q-badge>
            </template>
            <template v-else-if="col.name === 'status'">
              <project-status-badge :project="props.row" :badge-style="statusBadgeStyle" />
            </template>
            <template v-else>
              <q-tooltip v-if="col.value && ['title', 'location'].includes(col.name)" anchor="bottom left" self="top left"
                content-style="font-size: 14px">
                {{ col.value }}
              </q-tooltip>
              {{ col.value }}
            </template>
          </q-td>
          <q-td :style="{ width: expandColumnWidth }" class="text-center">
            <q-btn size="md" color="blue" round dense @click="toggleExpand(props.row)"
              :icon="isExpanded(props.row) ? 'mdi-chevron-up' : 'mdi-chevron-down'" />
          </q-td>
        </q-tr>
        <FinancialPlanRow :visible="isExpanded(props.row)" :financial-plan="getFinancialPlan(props.row)"
          :colspan="props.cols.length + (canUnarchive ? 2 : 1)"
          :funding-matches="props.row.fundingMatches" :external-id="props.row.external_id" />
      </template>
    </q-table>
  </q-expansion-item>
</template>

<script>
import { dateFormatter } from "src/boot/dateFormatter";
import FinancialPlanRow from "components/projectDashboard/FinancialPlanRow.vue";
import projectStatusLabels from "src/mixins/projectStatusLabels";
import ProjectStatusBadge from "components/projectDashboard/ProjectStatusBadge.vue";
import applicationFilterOptions from "src/mixins/applicationFilterOptions";
import financialPlanExpand from "src/mixins/financialPlanExpand";
import { leadsProject } from "components/projectDashboard/leadsProject";
import { APPLICATION_TABLE_COLUMN_WIDTHS as COLUMN_WIDTHS } from "src/constants/applicationTableColumns";

export default {
  name: "ArchivedProjectsTable",
  mixins: [projectStatusLabels, applicationFilterOptions, financialPlanExpand],
  components: {
    FinancialPlanRow,
    ProjectStatusBadge,
  },
  props: {
    search: { type: String, default: "" },
    levelFilters: { type: Object, default: () => ({}) },
    selectedApplicationSteps: { type: Array, default: null },
    selectedStatus: { type: Array, default: null },
    selectedLocations: { type: Array, default: null },
    selectedInvestive: { type: Array, default: null },
    selectedCategories: { type: Array, default: null },
    tagsKeywords: { type: Array, default: null },
    filtersExpanded: { type: Boolean, default: false },
  },
  data() {
    return {
      expanded: false,
      loading: false,
      fetched: false,
      searchTimeout: null,
      unarchivingId: null,
    };
  },
  computed: {
    archivedProjects() {
      return this.$store.state.project.archivedProjects;
    },
    isAdmin() {
      return this.$store.getters["userCenter/isAdmin"];
    },
    isLeader() {
      return this.$store.getters["userCenter/isLeader"];
    },
    isDistrictLeader() {
      return this.$store.getters["userCenter/isDistrictLeader"];
    },
    userDetails() {
      return (this.$store.state.userCenter.user && this.$store.state.userCenter.user.userDetails) || {};
    },
    canUnarchive() {
      return this.isAdmin || this.isLeader || this.isDistrictLeader;
    },
    expandColumnWidth() {
      return COLUMN_WIDTHS.expand;
    },
    actionColumnWidth() {
      return COLUMN_WIDTHS.action;
    },
    columns() {
      return [
        {
          name: "title",
          required: true,
          label: this.$t("ProjectDashboard.title"),
          align: "left",
          field: "title",
          sortable: true,
          style: "overflow: hidden; white-space: nowrap; text-overflow: ellipsis;",
        },
        {
          name: "updatedAt",
          align: "center",
          label: this.$t("Speicherdatum"),
          field: "updatedAt",
          sortable: true,
          format: (val) => (val ? dateFormatter(val) : ""),
          style: `width: ${COLUMN_WIDTHS.updatedAt}`,
          headerStyle: `width: ${COLUMN_WIDTHS.updatedAt}`,
        },
        {
          name: "location",
          align: "left",
          label: this.$t("ProjectDashboard.locations"),
          field: row => row.info?.location,
          sortable: true,
          style: `width: ${COLUMN_WIDTHS.location}; overflow: hidden; white-space: nowrap; text-overflow: ellipsis;`,
          headerStyle: `width: ${COLUMN_WIDTHS.location}`,
        },
        {
          name: "applicationProcess",
          align: "left",
          label: this.$t("ProjectDashboard.applicationProcess"),
          field: "applicationProcessSteps",
          sortable: true,
          style: `width: ${COLUMN_WIDTHS.applicationProcess}`,
          headerStyle: `width: ${COLUMN_WIDTHS.applicationProcess}`,
        },
        {
          name: "status",
          align: "left",
          label: this.$t("ProjectDashboard.status"),
          field: "status",
          sortable: true,
          style: `width: ${COLUMN_WIDTHS.status}`,
          headerStyle: `width: ${COLUMN_WIDTHS.status}`,
        },
      ];
    }
  },
  methods: {
    leadsRow(row) {
      return leadsProject(row, this.userDetails, { isLeader: this.isLeader, isDistrictLeader: this.isDistrictLeader });
    },
    async fetchArchivedProjects() {
      if (this.fetched) {
        return;
      }
      this.loading = true;
      this.fetched = true;
      await this.applyFilters();
      this.loading = false;
    },
    async applyFilters() {
      const filters = {};

      const searchValue = this.search || '';
      if (searchValue.trim() && searchValue.trim().length >= 3) {
        filters.search = searchValue.trim();
      }

      Object.assign(filters, this.levelFilters);

      if (this.selectedLocations && this.selectedLocations.length) {
        filters.location = this.selectedLocations.map(item => item.title || item).join(',');
      }

      if (this.selectedStatus && this.selectedStatus.length) {
        filters.status = this.selectedStatus.map(item => item.value !== undefined ? item.value : item).join(',');
      }

      if (this.selectedInvestive && this.selectedInvestive.length) {
        filters.investive = this.selectedInvestive.map(item => item.value !== undefined ? item.value : item).join(',');
      }

      if (this.selectedCategories && this.selectedCategories.length) {
        filters.categories = this.selectedCategories.map(item => item.id || item).join(',');
      }

      if (this.tagsKeywords && this.tagsKeywords.length) {
        filters.tags = this.tagsKeywords.map(item => item.id || item).join(',');
      }

      if (this.selectedApplicationSteps && this.selectedApplicationSteps.length) {
        filters.applicationStep = this.selectedApplicationSteps.map(item => item.value || item).join(',');
      }

      await this.$store.dispatch("project/getArchivedProjects", filters);
    },
    reload() {
      if (this.fetched) this.applyFilters();
    },
    async unarchiveRow(row) {
      this.unarchivingId = row.id;
      const result = await this.$store.dispatch("project/unarchiveProjectIdea", { id: row.id });
      this.unarchivingId = null;
      if (result !== false) {
        await this.applyFilters();
        this.$emit("unarchived");
      }
    },
  },
  watch: {
    search: {
      handler: function (val) {
        if (!this.fetched) return;
        clearTimeout(this.searchTimeout);
        const searchValue = val || '';
        if (searchValue.trim().length >= 3 || searchValue.trim() === '') {
          this.searchTimeout = setTimeout(() => {
            this.applyFilters();
          }, 500);
        }
      }
    },
    levelFilters() {
      if (!this.fetched) return;
      this.applyFilters();
    },
    selectedLocations() {
      if (!this.fetched) return;
      this.applyFilters();
    },
    selectedStatus() {
      if (!this.fetched) return;
      this.applyFilters();
    },
    selectedInvestive() {
      if (!this.fetched) return;
      this.applyFilters();
    },
    selectedCategories() {
      if (!this.fetched) return;
      this.applyFilters();
    },
    tagsKeywords() {
      if (!this.fetched) return;
      this.applyFilters();
    },
    selectedApplicationSteps() {
      if (!this.fetched) return;
      this.applyFilters();
    },
  },
};
</script>
