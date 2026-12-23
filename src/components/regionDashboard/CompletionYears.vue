<template>
  <section class="region-card">
    <p class="card-kicker">{{ $t("regionDashboard.byCompletionYear") }}</p>
    <h2 class="card-title">{{ headline }}</h2>

    <p v-if="!years.length" class="card-empty">{{ $t("regionDashboard.noCompletionYears") }}</p>
    <template v-else>
      <div class="readout" aria-live="polite">
        <b class="readout-year">{{ selected.year }}</b>
        <q-badge v-if="selected.planned" class="planned" :label="$t('regionDashboard.planned')" />
        <span><i :style="{ background: colors.granted }"></i>{{ $t("regionDashboard.fundingReceived") }}
          <b>{{ format(selected.grantedFunding) }}</b></span>
        <span><i :style="{ background: colors.ownFunds }"></i>{{ $t("regionDashboard.ownFunds") }}
          <b>{{ format(selected.ownFunds) }}</b></span>
      </div>

      <div class="plot">
        <div v-for="line in chart.gridlines" :key="line.value" class="gridline" :style="{ top: line.y + '%' }">
          {{ format(line.value) }}
        </div>
        <div class="plot-area">
          <svg viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true">
            <template v-for="line in lines">
              <path :key="line.key + '-past'" :d="line.past" fill="none" :stroke="line.color" stroke-width="2.5"
                stroke-linejoin="round" vector-effect="non-scaling-stroke" />
              <path :key="line.key + '-planned'" :d="line.planned" fill="none" :stroke="line.color" stroke-width="2.5"
                stroke-linejoin="round" stroke-dasharray="3 5" vector-effect="non-scaling-stroke" />
            </template>
          </svg>
          <div class="guide" :style="{ left: selected.x + '%' }"></div>
          <template v-for="point in chart.points">
            <i :key="point.year + '-own'" class="point"
              :style="{ left: point.x + '%', top: point.ownY + '%', background: colors.ownFunds }"></i>
            <i :key="point.year + '-granted'" class="point"
              :style="{ left: point.x + '%', top: point.grantedY + '%', background: colors.granted }"></i>
          </template>
          <button v-for="point in chart.points" :key="point.year" type="button" class="year"
            :class="{ 'year--on': point.year === selected.year }" :style="{ left: point.x + '%', width: hitWidth }"
            :aria-label="yearLabel(point)" @mouseenter="selectedYear = point.year" @focus="selectedYear = point.year"
            @click="selectedYear = point.year">
            <span v-if="showsLabel(point)">{{ point.year }}</span>
          </button>
        </div>
      </div>

      <div class="card-foot">
        <span v-if="hasPlanned">{{ $t("regionDashboard.plannedHint", { year: currentYear }) }}</span>
        <span v-if="data.projectsWithoutYear">
          {{ $t("regionDashboard.withoutYearHint", { count: data.projectsWithoutYear }) }}
        </span>
      </div>
    </template>
  </section>
</template>

<script>
import { COLORS, formatAmount, lineChart } from "src/utils/regionDashboard";

export default {
  name: "CompletionYears",
  props: {
    data: { type: Object, required: true },
  },
  data() {
    return {
      selectedYear: null,
      currentYear: new Date().getFullYear(),
      colors: COLORS,
    };
  },
  computed: {
    years() {
      return this.data.years;
    },
    maxLabels() {
      return this.$q.screen.lt.sm ? 4 : 10;
    },
    chart() {
      return lineChart(this.years, this.currentYear, this.maxLabels);
    },
    lines() {
      return [
        { key: "own", color: COLORS.ownFunds, ...this.chart.own },
        { key: "granted", color: COLORS.granted, ...this.chart.granted },
      ];
    },
    strongest() {
      const [top] = [...this.chart.points].sort((a, b) => b.grantedFunding - a.grantedFunding);
      return top && top.grantedFunding > 0 ? top : null;
    },
    selected() {
      return (
        this.chart.points.find(({ year }) => year === this.selectedYear) || this.strongest || this.chart.points[0]
      );
    },
    headline() {
      if (!this.strongest) return this.$t("regionDashboard.fundsByCompletionYear");
      const { year, planned, grantedFunding } = this.strongest;
      return this.$t(planned ? "regionDashboard.strongestYearPlanned" : "regionDashboard.strongestYear", {
        year,
        amount: this.format(grantedFunding),
      });
    },
    hasPlanned() {
      return this.chart.points.some(({ planned }) => planned);
    },
    hitWidth() {
      return `${100 / Math.max(this.years.length - 1, 1)}%`;
    },
  },
  methods: {
    showsLabel({ year, labelled }) {
      const distance = Math.abs(year - this.selected.year);
      const crowded = this.years.length > this.maxLabels && distance === 1;
      return distance === 0 || (labelled && !crowded);
    },
    format(value) {
      return formatAmount(value, this.$i18n.locale);
    },
    yearLabel({ year, grantedFunding, ownFunds }) {
      return [
        year,
        `${this.$t("regionDashboard.fundingReceived")} ${this.format(grantedFunding)}`,
        `${this.$t("regionDashboard.ownFunds")} ${this.format(ownFunds)}`,
      ].join(", ");
    },
  },
};
</script>

<style lang="sass" scoped>
@import "./card"

.readout
  display: flex
  flex-wrap: wrap
  align-items: center
  gap: 4px 18px
  font-size: 13.5px

  b
    margin-left: 5px
    font-size: 14px
    white-space: nowrap

  .readout-year
    margin-left: 0
    font-family: Georgia, serif
    font-size: 19px

  i
    display: inline-block
    width: 12px
    height: 12px
    margin-right: 7px
    border-radius: 4px
    vertical-align: -1px

.planned
  border-radius: 6px
  background: #eef1fa
  color: #1b2a78
  padding: 5px 8px
  font-size: 13px
  font-weight: 600

.plot
  position: relative
  flex: 1
  min-height: 170px
  margin-bottom: 30px
  border-bottom: 1px solid #e4e9f7

.gridline
  position: absolute
  left: 0
  right: 0
  border-top: 1px solid #e4e9f7
  font-size: 12px
  line-height: 16px
  color: #6b74a0

.plot-area
  position: absolute
  top: 0
  bottom: 0
  left: 90px
  right: 24px

  svg
    position: absolute
    width: 100%
    height: 100%
    overflow: visible

.guide
  position: absolute
  top: 0
  bottom: 0
  border-left: 1px solid #1b2a78

.point
  position: absolute
  width: 12px
  height: 12px
  margin: -6px 0 0 -6px
  border-radius: 50%
  border: 2px solid #fff

.year
  position: absolute
  top: 0
  bottom: -30px
  transform: translateX(-50%)
  border: 0
  padding: 0
  background: transparent
  cursor: pointer
  display: flex
  align-items: flex-end
  justify-content: center
  font: 600 12.5px "Open Sans", sans-serif
  color: #6b74a0

  &:focus
    outline: none

  &:focus-visible span
    outline: 3px solid #0050ff
    outline-offset: 2px

  span
    position: relative
    z-index: 1
    border-radius: 6px
    padding: 2px 6px

.year--on span
  z-index: 2
  background: #1b2a78
  color: #fff
</style>
