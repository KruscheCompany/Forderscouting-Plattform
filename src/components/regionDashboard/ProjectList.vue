<template>
  <section class="region-card">
    <h2 class="list-title">{{ $t("regionDashboard.projectList") }}</h2>
    <RegionFilters :filters="filters" :values="values" @input="values = $event" />
    <ProjectTable :projects="filtered" />
  </section>
</template>

<script>
import regionFilterOptions from "src/mixins/regionFilterOptions";
import ProjectTable from "components/regionDashboard/ProjectTable.vue";
import RegionFilters from "components/regionDashboard/RegionFilters.vue";
import { filterProjects } from "src/utils/regionDashboard";

export default {
  name: "ProjectList",
  components: { ProjectTable, RegionFilters },
  mixins: [regionFilterOptions],
  props: {
    projects: { type: Array, required: true },
  },
  data() {
    return { values: { status: [], municipality: [], category: [] } };
  },
  computed: {
    filters() {
      const { status, municipality, category } = this.regionFilters;
      return [status, municipality, category].filter(Boolean);
    },
    filtered() {
      return filterProjects(this.projects, this.values);
    },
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
