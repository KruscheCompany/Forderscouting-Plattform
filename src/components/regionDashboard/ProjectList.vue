<template>
  <section class="region-card">
    <h2 class="list-title">{{ $t("regionDashboard.projectList") }}</h2>
    <slot name="filters" />
    <ProjectTable :projects="projects" />
  </section>
</template>

<script>
import ProjectTable from "components/regionDashboard/ProjectTable.vue";

export default {
  name: "ProjectList",
  components: { ProjectTable },
  props: {
    projects: { type: Array, required: true },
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
