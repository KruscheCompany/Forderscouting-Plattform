<template>
  <section class="region-card">
    <ProjectFilters :value="filters" :filter-options="filterOptions" :expanded="filtersExpanded"
      @input="$emit('update:filters', $event)" @update:expanded="$emit('update:filtersExpanded', $event)">
      <h2 class="list-title">{{ $t("regionDashboard.projectList") }}</h2>
    </ProjectFilters>
    <ProjectTable :projects="projects" />
  </section>
</template>

<script>
import ProjectFilters from "components/regionDashboard/ProjectFilters.vue";
import ProjectTable from "components/regionDashboard/ProjectTable.vue";

export default {
  name: "ProjectList",
  components: { ProjectFilters, ProjectTable },
  props: {
    projects: { type: Array, required: true },
    filters: { type: Object, required: true },
    filterOptions: { type: Object, required: true },
    filtersExpanded: { type: Boolean, default: false },
  },
};
</script>

<style lang="sass" scoped>
@import "./card"

.list-title
  margin: 0
  font-size: 23px
  line-height: 29px
  font-weight: 700
</style>
