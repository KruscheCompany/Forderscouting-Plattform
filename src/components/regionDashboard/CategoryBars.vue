<template>
  <section class="region-card">
    <div class="card-head">
      <p class="card-kicker">{{ $t("regionDashboard.byCategory") }}</p>
      <div class="legend">
        <span><i :style="{ background: colors.requested }"></i>{{ $t("regionDashboard.requested") }}</span>
        <span><i :style="{ background: colors.granted }"></i>{{ $t("regionDashboard.granted") }}</span>
      </div>
    </div>
    <h2 class="card-title">
      <template v-if="topRequested">
        {{ $t("regionDashboard.mostRequested", { category: nameOf(topRequested) }) }}
        <template v-if="topGranted">
          <br />{{ $t("regionDashboard.mostGranted", { category: nameOf(topGranted) }) }}
        </template>
      </template>
      <template v-else>{{ $t("regionDashboard.fundingByCategory") }}</template>
    </h2>

    <div class="filters">
      <q-select v-for="filter in filters" :key="filter.key" class="filter no-shadow"
        :class="{ 'filter--on': values[filter.key].length }" :value="values[filter.key]" :options="filter.options"
        :display-value="displayValue(filter)" :aria-label="filter.label" multiple emit-value map-options dense borderless
        behavior="menu" :menu-offset="[0, 6]" popup-content-class="region-filter-menu" dropdown-icon="expand_more"
        @input="setFilter(filter.key, $event)">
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

    <p v-if="!bars.length && !loading" class="card-empty">{{ $t("regionDashboard.noMatches") }}</p>
    <CategoryBarList v-else class="card-bars" :class="{ 'card-bars--loading': loading }"
      :aria-busy="loading ? 'true' : 'false'" :bars="topBars" />

    <div class="card-foot">
      <span>{{ $t("regionDashboard.multipleCategoriesHint") }}</span>
      <q-btn v-if="bars.length > limit" class="radius-6" outline no-caps dense color="primary" padding="4px 12px"
        :label="$t('regionDashboard.showAllCategories', { count: bars.length })" @click="dialogOpen = true" />
    </div>

    <q-dialog v-model="dialogOpen" transition-show="scale" transition-hide="scale" :maximized="$q.screen.lt.sm">
      <q-card class="dialog shadow-2" :class="{ 'radius-20': !$q.screen.lt.sm }">
        <q-card-section class="row items-start no-wrap">
          <div class="col">
            <div class="font-18 text-weight-600">{{ $t("regionDashboard.byCategory") }}</div>
            <div v-for="filter in activeFilters" :key="filter.key" class="font-14 text-blue-grey-7">
              {{ filter.label }}: {{ filter.selected }}
            </div>
          </div>
          <q-btn v-close-popup flat round dense icon="close" color="grey-7" :aria-label="$t('Close')" />
        </q-card-section>
        <q-card-section class="dialog-body q-pt-none">
          <CategoryTable :bars="allBars" />
        </q-card-section>
        <q-card-section class="font-14 text-blue-grey-7">{{ $t("regionDashboard.multipleCategoriesHint") }}</q-card-section>
      </q-card>
    </q-dialog>
  </section>
</template>

<script>
import projectStatusLabels from "src/mixins/projectStatusLabels";
import CategoryBarList from "components/regionDashboard/CategoryBarList.vue";
import CategoryTable from "components/regionDashboard/CategoryTable.vue";
import { BAR_LIMIT, COLORS, STATUS_GROUPS, visibleBars } from "src/utils/regionDashboard";

const DISTRICT_LEVEL = "districtLevel";
const emptyFilters = () => ({ category: [], municipality: [], status: [], startYear: [], completionYear: [] });

export default {
  name: "CategoryBars",
  components: { CategoryBarList, CategoryTable },
  mixins: [projectStatusLabels],
  props: {
    filterOptions: { type: Object, required: true },
  },
  data() {
    return {
      bars: [],
      values: emptyFilters(),
      loading: false,
      dialogOpen: false,
      lastRequest: 0,
      colors: COLORS,
      limit: BAR_LIMIT,
    };
  },
  computed: {
    isDistrictRole() {
      return this.$store.getters["userCenter/isDistrictRole"];
    },
    canFilterMunicipality() {
      return this.isDistrictRole || this.$store.getters["userCenter/isAdmin"];
    },
    filters() {
      const years = (list) => list.map((year) => ({ value: String(year), label: String(year) }));
      const records = (list) => list.map(({ id, title }) => ({ value: String(id), label: title }));
      const { categories, municipalities, startYears, completionYears } = this.filterOptions;
      const districtLevel = this.isDistrictRole
        ? [{ value: DISTRICT_LEVEL, label: this.$t("regionDashboard.districtProjects") }]
        : [];
      return [
        { key: "category", label: this.$t("regionDashboard.category"), options: records(categories) },
        ...(this.canFilterMunicipality
          ? [{
              key: "municipality",
              label: this.$t("regionDashboard.municipality"),
              options: [...districtLevel, ...records(municipalities)],
            }]
          : []),
        {
          key: "status",
          label: this.$t("regionDashboard.status"),
          options: STATUS_GROUPS.flatMap(({ statuses }) => statuses).map((status) => ({
            value: status,
            label: this.getStatusText(status),
          })),
        },
        { key: "startYear", label: this.$t("regionDashboard.startYear"), options: years(startYears) },
        { key: "completionYear", label: this.$t("regionDashboard.completionYear"), options: years(completionYears) },
      ];
    },
    hasFilters() {
      return Object.values(this.values).some((selected) => selected.length);
    },
    activeFilters() {
      return this.filters
        .filter(({ key }) => this.values[key].length)
        .map(({ key, label, options }) => ({
          key,
          label,
          selected: options
            .filter(({ value }) => this.values[key].includes(value))
            .map((option) => option.label)
            .join(", "),
        }));
    },
    topBars() {
      return visibleBars(this.bars, false);
    },
    allBars() {
      return visibleBars(this.bars, true);
    },
    topRequested() {
      return this.topBy("requestedFunding");
    },
    topGranted() {
      return this.topBy("grantedFunding");
    },
  },
  methods: {
    topBy(key) {
      const [top] = [...this.bars].sort((a, b) => b[key] - a[key]);
      return top && top[key] > 0 ? top : null;
    },
    nameOf(bar) {
      return bar.id === null ? this.$t("regionDashboard.noCategory") : bar.title;
    },
    displayValue({ key, label, options }) {
      const selected = this.values[key];
      if (selected.length > 1) return `${label} (${selected.length})`;
      return selected.length ? options.find(({ value }) => value === selected[0])?.label : label;
    },
    setFilter(key, value) {
      this.values = { ...this.values, [key]: value || [] };
      this.fetchBars();
    },
    reset() {
      this.values = emptyFilters();
      this.fetchBars();
    },
    async fetchBars() {
      const request = ++this.lastRequest;
      const { municipality, ...rest } = this.values;
      const municipalities = municipality.filter((value) => value !== DISTRICT_LEVEL);
      const params = Object.fromEntries(
        Object.entries({ ...rest, municipality: municipalities })
          .filter(([, selected]) => selected.length)
          .map(([key, selected]) => [key, selected.join(",")])
      );
      if (municipality.includes(DISTRICT_LEVEL)) params.districtLevel = 1;

      this.loading = true;
      try {
        const { data } = await this.$api.get("/api/project/region-dashboard/categories", { params });
        if (request === this.lastRequest) this.bars = data;
      } catch (error) {
        if (request !== this.lastRequest) return;
        this.bars = [];
        this.$store.dispatch("notifications/pushToast", {
          kind: "negative",
          title: this.$t("regionDashboard.loadError"),
        });
      } finally {
        if (request === this.lastRequest) this.loading = false;
      }
    },
  },
  created() {
    this.fetchBars();
  },
};
</script>

<style lang="sass" scoped>
@import "./card"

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

.card-bars
  flex: 1
  transition: opacity .15s

.card-bars--loading
  opacity: .5

.dialog
  width: 760px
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
