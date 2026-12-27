<template>
  <div>
    <div class="filter-head">
      <slot />
      <q-space />
      <FilterButton :expanded="expanded" :active-count="activeCount" @update:expanded="$emit('update:expanded', $event)" />
    </div>
    <q-slide-transition>
      <div v-show="expanded" class="filter-slide">
        <div class="filter-panel bg-yellow-2">
          <div class="row q-col-gutter-x-lg">
            <div v-for="filter in filters" :key="filter.key" class="col-12 col-sm-6" :class="columnClass">
              <p class="text-black q-mb-xs font-16">{{ filter.label }}</p>
              <q-select clearable multiple filled emit-value map-options class="no-shadow q-mb-lg input-radius-4"
                color="primary" bg-color="white" :label="$t('Search')" :aria-label="filter.label"
                :options="filter.options" :value="values[filter.key]"
                @input="$emit('input', { ...values, [filter.key]: $event || [] })" />
            </div>
          </div>
          <div v-if="activeCount" class="text-right">
            <q-btn flat no-caps icon="restart_alt" color="primary" class="radius-6"
              :label="$t('regionDashboard.resetFilters')" @click="reset" />
          </div>
        </div>
      </div>
    </q-slide-transition>
  </div>
</template>

<script>
import FilterButton from "components/filters/FilterButton.vue";

export default {
  name: "RegionFilters",
  components: { FilterButton },
  props: {
    // [{ key, label, options: [{ value, label }] }]
    filters: { type: Array, required: true },
    // { [key]: selected values }
    values: { type: Object, required: true },
    expanded: { type: Boolean, default: false },
  },
  computed: {
    activeCount() {
      return Object.values(this.values).filter((selected) => selected.length).length;
    },
    columnClass() {
      return this.filters.length === 2 ? "col-md-6" : "col-md-4";
    },
  },
  methods: {
    reset() {
      this.$emit("input", Object.fromEntries(Object.keys(this.values).map((key) => [key, []])));
    },
  },
};
</script>

<style lang="sass" scoped>
.filter-head
  display: flex
  align-items: center
  gap: 12px

// Reaches to the edges of the card around it, see .region-card.
.filter-slide
  margin: 0 -26px

// Padding and margin sit inside the sliding element: only its height is animated.
.filter-panel
  margin-top: 14px
  padding: 16px 26px
</style>
