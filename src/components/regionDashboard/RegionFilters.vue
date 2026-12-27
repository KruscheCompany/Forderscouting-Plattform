<template>
  <div class="filters">
    <q-select v-for="filter in filters" :key="filter.key" class="filter no-shadow"
      :class="{ 'filter--on': values[filter.key].length }" :value="values[filter.key]" :options="filter.options"
      :display-value="displayValue(filter)" :aria-label="filter.label" multiple emit-value map-options dense borderless
      behavior="menu" :menu-offset="[0, 6]" popup-content-class="region-filter-menu" dropdown-icon="expand_more"
      @input="$emit('input', { ...values, [filter.key]: $event || [] })">
      <template v-slot:option="scope">
        <q-item v-bind="scope.itemProps" v-on="scope.itemEvents">
          <q-item-section side>
            <q-icon :name="scope.selected ? 'check_box' : 'check_box_outline_blank'" size="20px"
              :color="scope.selected ? 'primary' : 'blue-grey-4'" />
          </q-item-section>
          <q-item-section>{{ scope.opt.label }}</q-item-section>
        </q-item>
      </template>
    </q-select>
    <q-btn v-if="hasFilters" flat round dense icon="restart_alt" color="primary"
      :aria-label="$t('regionDashboard.resetFilters')" @click="reset">
      <q-tooltip>{{ $t("regionDashboard.resetFilters") }}</q-tooltip>
    </q-btn>
  </div>
</template>

<script>
export default {
  name: "RegionFilters",
  props: {
    // [{ key, label, options: [{ value, label }] }]
    filters: { type: Array, required: true },
    // { [key]: selected values }
    values: { type: Object, required: true },
  },
  computed: {
    hasFilters() {
      return Object.values(this.values).some((selected) => selected.length);
    },
  },
  methods: {
    displayValue({ key, label, options }) {
      const selected = this.values[key];
      if (selected.length > 1) return `${label} (${selected.length})`;
      return selected.length ? options.find(({ value }) => value === selected[0])?.label : label;
    },
    reset() {
      this.$emit("input", Object.fromEntries(Object.keys(this.values).map((key) => [key, []])));
    },
  },
};
</script>

<style lang="sass" scoped>
.filters
  display: flex
  flex-wrap: wrap
  align-items: center
  gap: 6px

.filter
  max-width: 100%
  border: 1px solid #dfe4f5
  border-radius: 6px
  background: #fff
  padding: 0 4px 0 10px
  font-size: 13px
  font-weight: 600

  ::v-deep
    .q-field__control, .q-field__marginal
      height: 38px
      min-height: 38px
      background: transparent
      color: #1b2a78

    .q-field__native
      min-height: 38px
      padding: 0
      flex-wrap: nowrap
      color: #1b2a78

      span
        max-width: 200px
        overflow: hidden
        text-overflow: ellipsis
        white-space: nowrap

    .q-field__append
      padding-left: 2px

    .q-select__dropdown-icon
      font-size: 18px

  &.q-field--focused
    border-color: #0050ff

.filter--on
  background: #e7efff
  border-color: #1b2a78
</style>

<style lang="sass">
.region-filter-menu
  min-width: 220px !important
  max-width: 340px
  max-height: 320px
  padding: 6px
  border-radius: 10px
  box-shadow: 0 2px 16px rgba(16, 88, 208, .18)
  color: #1b2a78

  .q-item
    min-height: 38px
    padding: 4px 10px
    border-radius: 6px
    font-size: 14px

  .q-item__section--side
    padding-right: 10px

  .q-item--active
    background: #f4f6fd
    color: #1b2a78
    font-weight: 600
</style>
