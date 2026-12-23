<template>
  <div>
    <div class="priority-table">
      <div class="row items-center q-gutter-x-sm q-px-md q-pt-md q-pb-sm priority-selector-border">
        <span class="font-14 text-weight-600 text-blue-grey-10">{{ target.title }}</span>
        <q-chip v-if="!editable" dense square icon="mdi-lock-outline" color="blue-grey-1" text-color="blue-grey-8"
          class="font-12">
          {{ $t("ProjectDashboard.readOnlyList") }}
          <q-tooltip anchor="top middle" self="bottom middle" max-width="280px">
            {{ $t("ProjectDashboard.readOnlyListHint") }}
          </q-tooltip>
        </q-chip>
      </div>
      <div v-if="loading" class="text-center q-pa-xl">
        <q-spinner color="primary" size="2em" />
      </div>
      <div v-else-if="localList.length === 0" class="priority-empty-state q-pa-xl text-center">
        <q-icon name="mdi-star-off-outline" size="40px" color="grey-5" />
        <p class="text-blue-grey-7 font-14 q-mt-sm q-mb-none">{{ $t("ProjectDashboard.noPrioritizedProjects") }}</p>
      </div>
      <q-table v-else flat class="pagination-no-shadow application-table" :class="filtersExpanded ? 'yellowBg' : ''"
        :data="filteredList" :columns="columns"
        row-key="id" :table-style="{ tableLayout: 'fixed' }" :pagination.sync="pagination"
        :rows-per-page-label="$t('Records per page')"
        :no-data-label="$t('No data')" :no-results-label="$t('No results')" hide-bottom>
        <template v-slot:header="props">
          <q-tr class="tableHeader" :props="props">
            <q-th v-if="editable" :style="{ width: actionColumnWidth }" />
            <q-th v-for="col in props.cols" :key="col.name" :props="props" :style="col.headerStyle" class="font-14 text-black">
              {{ col.label }}
            </q-th>
            <q-th :style="{ width: expandColumnWidth }" />
          </q-tr>
        </template>
        <template v-slot:body="props">
          <q-tr :props="props" class="priority-row" :draggable="editable && !isSorted"
            @dragstart="onRowDragStart(props.row)" @dragover.prevent @drop="onRowDrop(props.row)">
            <q-td v-if="editable" :style="{ width: actionColumnWidth }" class="text-center">
              <div class="row items-center justify-center no-wrap">
                <q-btn flat dense round size="md" icon="mdi-drag" color="grey-8" :ripple="false"
                  :class="isSorted ? 'text-grey-5' : 'drag-handle cursor-pointer'" />
                <q-btn flat dense round size="md" icon="close" color="grey-8"
                  :title="$t('ProjectDashboard.removeFromPriorityList')" @click.stop="remove(props.row)" />
              </div>
            </q-td>
            <q-td v-for="col in props.cols" :key="col.name" :props="props" :style="col.style" class="font-14 cursor-pointer"
              @click="view(props.row.project)">
              <template v-if="col.name === 'applicationProcess'">
                <q-badge color="primary" class="text-white q-py-sm q-px-md" :style="stepBadgeStyle" v-if="!props.row.project.applicationProcessSteps">
                  {{ $t("aiFundingCheck") }}
                </q-badge>
                <q-badge :color="getLastCompletedStepColor(props.row.project.applicationProcessSteps)"
                  :text-color="getLastCompletedStepTextColor(props.row.project.applicationProcessSteps)"
                  class="text-white q-py-sm q-px-md" :style="stepBadgeStyle" v-else>
                  {{ getLastCompletedStep(props.row.project.applicationProcessSteps) }}
                </q-badge>
              </template>
              <template v-else-if="col.name === 'status'">
                <project-status-badge :project="props.row.project" :badge-style="statusBadgeStyle" />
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
              <q-btn size="md" color="blue" round dense @click.stop="toggleExpand(props.row)"
                :icon="isExpanded(props.row) ? 'mdi-chevron-up' : 'mdi-chevron-down'" />
            </q-td>
          </q-tr>
          <FinancialPlanRow :visible="isExpanded(props.row)" :financial-plan="getFinancialPlan(props.row)"
            :colspan="props.cols.length + (editable ? 2 : 1)"
            :funding-matches="props.row.project.fundingMatches" :external-id="props.row.project.external_id" />
        </template>
      </q-table>
    </div>
    <RequestAccessDialog :id="requestProjectId" tab="projectIdeas" type="view" :dialogState="requestDialog"
      @update="(requestDialog = $event), (requestProjectId = null)" />
  </div>
</template>
<script>
import { dateFormatter } from "src/boot/dateFormatter";
import RequestAccessDialog from "components/data/RequestAccessDialog.vue";
import FinancialPlanRow from "components/projectDashboard/FinancialPlanRow.vue";
import projectStatusLabels from "src/mixins/projectStatusLabels";
import ProjectStatusBadge from "components/projectDashboard/ProjectStatusBadge.vue";
import applicationFilterOptions from "src/mixins/applicationFilterOptions";
import financialPlanExpand from "src/mixins/financialPlanExpand";
import { APPLICATION_TABLE_COLUMN_WIDTHS as COLUMN_WIDTHS } from "src/constants/applicationTableColumns";
export default {
  name: "PriorityList",
  mixins: [projectStatusLabels, applicationFilterOptions, financialPlanExpand],
  components: {
    RequestAccessDialog,
    FinancialPlanRow,
    ProjectStatusBadge,
  },
  props: {
    // { type: "landkreis" | "municipality", id, title }
    target: { type: Object, required: true },
    editable: { type: Boolean, default: false },
    search: { type: String, default: "" },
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
      loading: false,
      localList: [],
      requestDialog: false,
      requestProjectId: null,
      dragRow: null,
      pagination: {
        sortBy: null,
        descending: false,
        page: 1,
        rowsPerPage: 0,
      },
    };
  },
  computed: {
    isAdmin() {
      return this.$store.getters["userCenter/isAdmin"];
    },
    isSorted() {
      return !!this.pagination.sortBy;
    },
    expandColumnWidth() {
      return COLUMN_WIDTHS.expand;
    },
    actionColumnWidth() {
      return COLUMN_WIDTHS.action;
    },
    filteredList() {
      const searchTerm = (this.search || "").trim().toLowerCase();
      const statusValues = (this.selectedStatus || []).map((item) => (item.value !== undefined ? item.value : item));
      const stepValues = (this.selectedApplicationSteps || []).map((item) => item.value || item);
      const categoryIds = (this.selectedCategories || []).map((item) => item.id || item);
      const tagIds = (this.tagsKeywords || []).map((item) => item.id || item);
      const locationTitles = (this.selectedLocations || []).map((item) => item.title || item);
      const investiveValues = (this.selectedInvestive || []).map((item) => (item.value !== undefined ? item.value : item));
      return this.localList.filter((row) => {
        const project = row.project || {};
        if (searchTerm.length >= 3 && !(project.title || "").toLowerCase().includes(searchTerm)) {
          return false;
        }
        if (statusValues.length && !statusValues.includes(project.status)) {
          return false;
        }
        if (stepValues.length && !stepValues.includes(this.getLastCompletedStepValue(project.applicationProcessSteps))) {
          return false;
        }
        if (categoryIds.length) {
          const projectCategoryIds = (project.categories || []).map((c) => c.id);
          if (!categoryIds.some((id) => projectCategoryIds.includes(id))) return false;
        }
        if (tagIds.length) {
          const projectTagIds = (project.tags || []).map((t) => t.id);
          if (!tagIds.some((id) => projectTagIds.includes(id))) return false;
        }
        if (locationTitles.length && !locationTitles.includes(project.info?.location)) {
          return false;
        }
        if (investiveValues.length) {
          const details = project.details || {};
          const matches = investiveValues.some((v) => (v === true ? !!details.investive : v === false ? !!details.nonInvestive : false));
          if (!matches) return false;
        }
        return true;
      });
    },
    columns() {
      return [
        {
          name: "title",
          required: true,
          label: this.$t("ProjectDashboard.title"),
          align: "left",
          field: (row) => row.project.title,
          sortable: true,
          style: "overflow: hidden; white-space: nowrap; text-overflow: ellipsis;",
        },
        {
          name: "updatedAt",
          align: "center",
          label: this.$t("Speicherdatum"),
          field: (row) => row.project.updatedAt,
          sortable: true,
          format: (val) => (val ? this.formatDate(val) : ""),
          style: `width: ${COLUMN_WIDTHS.updatedAt}`,
          headerStyle: `width: ${COLUMN_WIDTHS.updatedAt}`,
        },
        {
          name: "location",
          align: "left",
          label: this.$t("ProjectDashboard.locations"),
          field: (row) => row.project.info?.location,
          sortable: true,
          style: `width: ${COLUMN_WIDTHS.location}; overflow: hidden; white-space: nowrap; text-overflow: ellipsis;`,
          headerStyle: `width: ${COLUMN_WIDTHS.location}`,
        },
        {
          name: "applicationProcess",
          align: "left",
          label: this.$t("ProjectDashboard.applicationProcess"),
          field: (row) => this.getLastCompletedStep(row.project.applicationProcessSteps),
          sortable: true,
          style: `width: ${COLUMN_WIDTHS.applicationProcess}`,
          headerStyle: `width: ${COLUMN_WIDTHS.applicationProcess}`,
        },
        {
          name: "status",
          align: "left",
          label: this.$t("ProjectDashboard.status"),
          field: (row) => this.getStatusLabel(row.project),
          sortable: true,
          style: `width: ${COLUMN_WIDTHS.status}`,
          headerStyle: `width: ${COLUMN_WIDTHS.status}`,
        },
      ];
    },
    loggedInUser() {
      return (
        !!this.$store.state.userCenter.user &&
        this.$store.state.userCenter.user.user
      );
    },
  },
  watch: {
    target: {
      immediate: true,
      handler(next, previous) {
        if (previous && next.type === previous.type && next.id === previous.id) return;
        this.fetchList();
      },
    },
  },
  methods: {
    resolveProject(row) {
      return row.project;
    },
    async fetchList() {
      this.loading = true;
      const query =
        this.target.type === "landkreis" ? { landkreisId: this.target.id } : { municipalityId: this.target.id };
      const entries = await this.$store.dispatch("project/getPrioritizedProjects", query);
      this.localList = [...(entries || [])];
      this.loading = false;
      this.$emit("loaded", this.localList.length);
    },
    async remove(row) {
      await this.$store.dispatch("project/removeFromPriorityList", { id: row.id });
      await this.fetchList();
      this.$emit("removed");
    },
    async persistOrder() {
      const order = this.localList.map((row) => row.id);
      const saved = await this.$store.dispatch("project/reorderPriorityList", { order });
      if (saved === false) await this.fetchList();
    },
    onRowDragStart(row) {
      this.dragRow = row;
    },
    onRowDrop(targetRow) {
      if (!this.dragRow || this.dragRow.id === targetRow.id) return;
      const from = this.localList.findIndex((row) => row.id === this.dragRow.id);
      const to = this.localList.findIndex((row) => row.id === targetRow.id);
      const list = [...this.localList];
      const [moved] = list.splice(from, 1);
      list.splice(to, 0, moved);
      this.localList = list;
      this.dragRow = null;
      this.persistOrder();
    },
    formatDate(val) {
      return dateFormatter(val);
    },
    async view(project) {
      const id = project && project.id;
      if (!id) return;
      try {
        const validationResult = await this.$store.dispatch("project/validateApplicationAccess", id);
        if (validationResult.financialPlan) {
          this.$store.commit("project/setFinancialPlan", validationResult.financialPlan);
        }
        if (validationResult.accessGranted) {
          this.$router.push({ path: `/application/process/view/${id}` });
        } else {
          this.requestProjectId = id;
          this.requestDialog = true;
        }
      } catch (error) {
        console.error("Error in view function:", error);
        // API call failed - fall back to a best-effort client-side check using data
        // already on hand. Defaults to requiring access approval (fail closed) unless
        // the user is clearly the owner, an admin, or the project is open to all users.
        const isOwner = !!project.owner && !!this.loggedInUser && project.owner.id === this.loggedInUser.id;
        if (this.isAdmin || isOwner || project.visibility === "all users") {
          this.$router.push({ path: `/application/process/view/${id}` });
          return;
        }
        if (project.visibility === "listed only") {
          const hasReaderAccess =
            !!project.readers &&
            project.readers.some((user) => !!this.loggedInUser && user.id === this.loggedInUser.id);
          const hasEditorAccess =
            !!project.editors &&
            project.editors.some((user) => !!this.loggedInUser && user.id === this.loggedInUser.id);
          if (hasReaderAccess || hasEditorAccess) {
            this.$router.push({ path: `/application/process/view/${id}` });
            return;
          }
        }
        this.requestProjectId = id;
        this.requestDialog = true;
      }
    },
  },
};
</script>

<style lang="scss" scoped>
.priority-selector-border {
  border-bottom: 1px solid rgba(18, 54, 115, 0.1);
}

.priority-row:hover {
  background: $grey-1;
}

</style>
