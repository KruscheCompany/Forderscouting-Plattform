<template>
  <section class="region-card">
    <div class="card-head">
      <p class="card-kicker">{{ $t("regionDashboard.byCategory") }}</p>
      <div class="legend">
        <span><i :style="{ background: colors.requested }"></i>{{ $t("regionDashboard.requested") }}</span>
        <span><i :style="{ background: colors.granted }"></i>{{ $t("regionDashboard.granted") }}</span>
      </div>
    </div>
    <RegionFilters :filters="filters" :values="value" :expanded="expanded" @input="$emit('input', $event)"
      @update:expanded="$emit('update:expanded', $event)">
      <h2 class="card-title">
        <template v-if="topRequested">
          {{ $t("regionDashboard.mostRequested", { category: nameOf(topRequested) }) }}
          <template v-if="topGranted">
            <br />{{ $t("regionDashboard.mostGranted", { category: nameOf(topGranted) }) }}
          </template>
        </template>
        <template v-else>{{ $t("regionDashboard.fundingByCategory") }}</template>
      </h2>
    </RegionFilters>

    <p v-if="!bars.length && !loading" class="card-empty">{{ $t("regionDashboard.noMatches") }}</p>
    <CategoryBarList v-else class="card-bars" :class="{ 'card-bars--loading': loading }"
      :aria-busy="loading ? 'true' : 'false'" :bars="topBars"
      :clickable="clickable" @select="select" />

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
          <CategoryTable :bars="allBars" :clickable="clickable" @select="select" />
        </q-card-section>
        <q-card-section class="font-14 text-blue-grey-7">{{ $t("regionDashboard.multipleCategoriesHint") }}</q-card-section>
      </q-card>
    </q-dialog>
  </section>
</template>

<script>
import regionFilterOptions from "src/mixins/regionFilterOptions";
import CategoryBarList from "components/regionDashboard/CategoryBarList.vue";
import CategoryTable from "components/regionDashboard/CategoryTable.vue";
import RegionFilters from "components/regionDashboard/RegionFilters.vue";
import { BAR_LIMIT, COLORS, DISTRICT_LEVEL, countSelected, offeredFilters, visibleBars } from "src/utils/regionDashboard";

export default {
  name: "CategoryBars",
  components: { CategoryBarList, CategoryTable, RegionFilters },
  mixins: [regionFilterOptions],
  props: {
    // { category, municipality, status, startYear, completionYear }, each a list of selected values
    value: { type: Object, required: true },
    expanded: { type: Boolean, default: false },
    clickable: { type: Boolean, default: false },
  },
  data() {
    return {
      bars: [],
      loading: false,
      dialogOpen: false,
      lastRequest: 0,
      colors: COLORS,
      limit: BAR_LIMIT,
    };
  },
  computed: {
    filters() {
      const { category, municipality, status, startYear, completionYear } = this.regionFilters;
      return [category, municipality, status, startYear, completionYear].filter(Boolean);
    },
    activeFilters() {
      return this.filters
        .filter(({ key }) => this.value[key].length)
        .map(({ key, label, options }) => ({
          key,
          label,
          selected: options
            .filter(({ value }) => this.value[key].includes(value))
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
    select({ bar, granted }) {
      this.dialogOpen = false;
      this.$emit("select", {
        categoryId: bar.id,
        granted,
        filters: this.value,
        title: `${this.nameOf(bar)}: ${this.$t(granted ? "regionDashboard.granted" : "regionDashboard.requested")}`,
        subtitles: this.activeFilters
          .filter(({ key }) => key !== "category")
          .map(({ label, selected }) => `${label}: ${selected}`),
      });
    },
    async fetchBars() {
      const request = ++this.lastRequest;
      const { municipality, ...rest } = this.value;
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
  watch: {
    value: "fetchBars",
  },
  created() {
    const offered = offeredFilters(this.value, this.filters);
    if (countSelected(offered) === countSelected(this.value)) this.fetchBars();
    else this.$emit("input", offered);
  },
};
</script>

<style lang="sass" scoped>
@import "./card"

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
