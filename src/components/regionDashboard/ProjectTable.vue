<template>
  <div>
    <q-table flat class="pagination-no-shadow project-table" :data="projects" :columns="columns" row-key="id"
      :pagination.sync="pagination" :rows-per-page-label="$t('Records per page')"
      :no-data-label="$t('regionDashboard.noMatches')">
      <template v-slot:body="props">
        <q-tr :props="props" class="cursor-pointer" @click="open(props.row)">
          <q-td v-for="col in props.cols" :key="col.name" :props="props">
            <template v-if="col.name === 'title'">
              <q-icon v-if="props.row.priority" name="mdi-star" color="primary" size="18px" class="q-mr-xs">
                <q-tooltip>{{ $t("regionDashboard.prioritized") }}</q-tooltip>
              </q-icon>
              <a href="#" class="title-link" @click.prevent>{{ col.value }}</a>
            </template>
            <ProjectStatusBadge v-else-if="col.name === 'status'" :project="badgeProject(props.row)" />
            <template v-else>{{ col.value }}</template>
          </q-td>
        </q-tr>
      </template>
    </q-table>
    <RequestAccessDialog :id="requestProjectId" tab="projectIdeas" type="view" :dialogState="requestDialog"
      @update="(requestDialog = $event), (requestProjectId = null)" />
  </div>
</template>

<script>
import RequestAccessDialog from "components/data/RequestAccessDialog.vue";
import ProjectStatusBadge from "components/projectDashboard/ProjectStatusBadge.vue";
import projectListColumns from "src/mixins/projectListColumns";

export default {
  name: "ProjectTable",
  components: { RequestAccessDialog, ProjectStatusBadge },
  mixins: [projectListColumns],
  props: {
    projects: { type: Array, required: true },
  },
  data() {
    return {
      // Without a sort column the server's order stays: priorities first, then newest.
      pagination: { sortBy: null, descending: false, page: 1, rowsPerPage: 10 },
      requestDialog: false,
      requestProjectId: null,
    };
  },
  watch: {
    projects() {
      this.pagination = { ...this.pagination, page: 1 };
    },
  },
  methods: {
    badgeProject({ status }) {
      return { status: status === "inProgress" ? null : status };
    },
    async open({ id }) {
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
</script>

<style lang="sass" scoped>
.project-table
  color: #1b2a78

  ::v-deep
    th
      font-size: 13px
      font-weight: 600
      color: #6b74a0

    td
      font-size: 14px

    th:first-child, td:first-child
      padding-left: 0

    th:last-child, td:last-child
      padding-right: 0

    td:first-child
      min-width: 220px
      white-space: normal
      font-weight: 600

.title-link
  color: inherit
  text-decoration: none

  &:hover, &:focus-visible
    text-decoration: underline
</style>
