<template>
  <RegionFilters :filters="filters" :values="value" :expanded="expanded" @input="$emit('input', $event)"
    @update:expanded="$emit('update:expanded', $event)">
    <slot />
  </RegionFilters>
</template>

<script>
import regionFilterOptions from "src/mixins/regionFilterOptions";
import { countSelected, offeredFilters } from "src/utils/regionDashboard";
import RegionFilters from "components/regionDashboard/RegionFilters.vue";

// The filters that the project list and the map share.
export default {
  name: "ProjectFilters",
  components: { RegionFilters },
  mixins: [regionFilterOptions],
  props: {
    // { status, municipality, category }, each a list of selected values
    value: { type: Object, required: true },
    expanded: { type: Boolean, default: false },
  },
  computed: {
    filters() {
      const { status, municipality, category } = this.regionFilters;
      return [status, municipality, category].filter(Boolean);
    },
  },
  created() {
    const offered = offeredFilters(this.value, this.filters);
    if (countSelected(offered) !== countSelected(this.value)) this.$emit("input", offered);
  },
};
</script>
