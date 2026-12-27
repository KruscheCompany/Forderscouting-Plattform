<template>
  <RegionFilters :filters="filters" :values="value" @input="$emit('input', $event)" />
</template>

<script>
import regionFilterOptions from "src/mixins/regionFilterOptions";
import RegionFilters from "components/regionDashboard/RegionFilters.vue";

// The filters that the project list and the map share.
export default {
  name: "ProjectFilters",
  components: { RegionFilters },
  mixins: [regionFilterOptions],
  props: {
    // { status, municipality, category }, each a list of selected values
    value: { type: Object, required: true },
  },
  computed: {
    filters() {
      const { status, municipality, category } = this.regionFilters;
      return [status, municipality, category].filter(Boolean);
    },
  },
};
</script>
