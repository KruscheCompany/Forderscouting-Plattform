<template>
  <div>
    <q-dialog :value="value" transition-show="scale" transition-hide="scale" :maximized="$q.screen.lt.sm"
      @input="$emit('input', $event)">
      <q-card class="dialog shadow-2" :class="{ 'radius-20': !$q.screen.lt.sm }">
        <q-card-section class="row items-start no-wrap">
          <div class="col">
            <div class="font-18 text-weight-600">{{ title }}</div>
            <div v-for="line in lines" :key="line" class="font-14 text-blue-grey-7">{{ line }}</div>
          </div>
          <q-btn flat round dense icon="print" color="primary" class="q-mr-sm" :disable="!projects.length"
            :aria-label="$t('regionDashboard.print')" @click="$refs.print.print()">
            <q-tooltip>{{ $t("regionDashboard.print") }}</q-tooltip>
          </q-btn>
          <q-btn v-close-popup flat round dense icon="close" color="grey-7" :aria-label="$t('Close')" />
        </q-card-section>
        <q-card-section class="dialog-body q-pt-none">
          <ProjectTable :projects="projects" />
        </q-card-section>
      </q-card>
    </q-dialog>
    <ProjectListPrint ref="print" :title="title" :lines="lines" :projects="projects" />
  </div>
</template>

<script>
import ProjectListPrint from "components/regionDashboard/ProjectListPrint.vue";
import ProjectTable from "components/regionDashboard/ProjectTable.vue";
import { formatAmount } from "src/utils/regionDashboard";

export default {
  name: "ProjectsDialog",
  components: { ProjectListPrint, ProjectTable },
  props: {
    value: { type: Boolean, default: false },
    title: { type: String, default: "" },
    subtitles: { type: Array, default: () => [] },
    projects: { type: Array, required: true },
  },
  computed: {
    lines() {
      const sum = (key) =>
        formatAmount(this.projects.reduce((total, project) => total + project[key], 0), this.$i18n.locale);
      return [
        ...this.subtitles,
        [
          `${this.$t("regionDashboard.projects")}: ${this.projects.length}`,
          `${this.$t("regionDashboard.requested")}: ${sum("requestedFunding")}`,
          `${this.$t("regionDashboard.granted")}: ${sum("grantedFunding")}`,
        ].join(" · "),
      ];
    },
  },
};
</script>

<style lang="sass" scoped>
.dialog
  width: 1000px
  max-width: 94vw
  max-height: 86vh
  display: flex
  flex-direction: column
  color: #1b2a78

.q-dialog__inner--maximized .dialog
  max-width: 100vw
  max-height: 100vh

.dialog-body
  flex: 1 1 auto
  min-height: 0
  overflow-y: auto
</style>
