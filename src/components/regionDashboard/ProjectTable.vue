<template>
  <div>
    <q-table flat class="pagination-no-shadow application-table project-table" :data="projects" :columns="columns" row-key="id"
      :pagination.sync="pagination" :rows-per-page-label="$t('Records per page')"
      :no-data-label="$t('regionDashboard.noMatches')">
      <template v-slot:header="props">
        <q-tr class="tableHeader" :props="props">
          <q-th v-for="col in props.cols" :key="col.name" :props="props" :style="col.headerStyle"
            class="font-14 text-black">
            {{ col.label }}
          </q-th>
        </q-tr>
      </template>
      <template v-slot:body="props">
        <q-tr :props="props" class="cursor-pointer" @click="openProject(props.row.id)">
          <q-td v-for="col in props.cols" :key="col.name" :props="props" :style="col.style" class="font-14">
            <template v-if="col.name === 'title'">
              <q-icon v-if="props.row.priority" name="mdi-star" color="primary" size="18px" class="q-mr-xs">
                <q-tooltip>{{ $t("regionDashboard.prioritized") }}</q-tooltip>
              </q-icon>
              <q-tooltip anchor="bottom left" self="top left" content-style="font-size: 14px">{{ col.value }}</q-tooltip>
              <a href="#" class="title-link" @click.prevent>{{ col.value }}</a>
            </template>
            <ProjectStatusBadge v-else-if="col.name === 'status'" :project="badgeProject(props.row)"
              :badge-style="statusBadgeStyle" />
            <template v-else>
              <q-tooltip v-if="col.name === 'municipality' && col.value" anchor="bottom left" self="top left"
                content-style="font-size: 14px">{{ col.value }}</q-tooltip>
              {{ col.value }}
            </template>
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
import applicationFilterOptions from "src/mixins/applicationFilterOptions";
import openProject from "src/mixins/openProject";
import projectListColumns from "src/mixins/projectListColumns";

export default {
  name: "ProjectTable",
  components: { RequestAccessDialog, ProjectStatusBadge },
  mixins: [applicationFilterOptions, openProject, projectListColumns],
  props: {
    projects: { type: Array, required: true },
  },
  data() {
    return {
      // Without a sort column the server's order stays: priorities first, then newest.
      pagination: { sortBy: null, descending: false, page: 1, rowsPerPage: 10 },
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
  },
};
</script>

<style lang="sass" scoped>
// Narrow screens scroll the table sideways instead of squeezing its columns.
.project-table ::v-deep table
  min-width: 960px

.title-link
  color: inherit
  text-decoration: none

  &:hover, &:focus-visible
    text-decoration: underline
</style>
