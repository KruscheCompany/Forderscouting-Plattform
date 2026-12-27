<template>
  <section class="region-card">
    <p class="card-kicker">{{ $t("regionDashboard.byStatus") }}</p>
    <h2 class="card-title">{{ $t("regionDashboard.approvedHeadline", { approved: approvedCount, total }) }}</h2>
    <div class="ring-body">
      <div class="ring" aria-hidden="true">
        <svg viewBox="0 0 200 200">
          <circle v-if="!segments.length" cx="100" cy="100" r="82" fill="none" stroke="#eef1fa" stroke-width="34" />
          <circle v-for="segment in segments" :key="segment.status" cx="100" cy="100" r="82" fill="none"
            :class="`text-${getStatusColor(segment.status)}`" stroke="currentColor" stroke-width="34" pathLength="100"
            :stroke-dasharray="`${dashLength(segment)} 100`" :stroke-dashoffset="-segment.start"
            transform="rotate(-90 100 100)" :style="clickable && { cursor: 'pointer' }" @click="select(segment.status)" />
          <circle v-for="radius in [65, 99]" :key="radius" cx="100" cy="100" :r="radius" fill="none"
            stroke="rgba(27, 42, 120, .2)" />
        </svg>
        <div class="ring-center">
          <b>{{ total }}</b>
          <span>{{ $t("regionDashboard.projects") }}</span>
        </div>
      </div>
      <table class="status-table">
        <tbody v-for="group in groups" :key="group.key">
          <tr>
            <th colspan="3" scope="rowgroup">{{ $t(`regionDashboard.${group.key}`) }}</th>
          </tr>
          <tr v-for="item in group.items" :key="item.status">
            <td>
              <i :class="`bg-${getStatusColor(item.status)}`"></i>
              <button v-if="clickable && item.count" type="button" class="status-link" @click="select(item.status)">
                {{ getStatusText(item.status) }}
              </button>
              <template v-else>{{ getStatusText(item.status) }}</template>
            </td>
            <td class="count">{{ item.count }}</td>
            <td class="share">{{ percent(item.percent) }}</td>
          </tr>
        </tbody>
      </table>
    </div>
  </section>
</template>

<script>
import projectStatusLabels from "src/mixins/projectStatusLabels";
import { STATUS_GROUPS, formatShare, ringSegments } from "src/utils/regionDashboard";

const GAP = 0.7;

export default {
  name: "StatusRing",
  mixins: [projectStatusLabels],
  props: {
    statuses: { type: Array, required: true },
    clickable: { type: Boolean, default: false },
  },
  computed: {
    total() {
      return this.statuses.reduce((sum, { count }) => sum + count, 0);
    },
    segments() {
      return ringSegments(this.statuses);
    },
    groups() {
      return STATUS_GROUPS.map(({ key, statuses }) => ({
        key,
        items: statuses.map((status) => this.statuses.find((item) => item.status === status)),
      }));
    },
    approvedCount() {
      return this.groups.find(({ key }) => key === "approved").items.reduce((sum, { count }) => sum + count, 0);
    },
  },
  methods: {
    select(status) {
      if (this.clickable) this.$emit("select", { status, title: this.getStatusText(status) });
    },
    percent(value) {
      return formatShare(value, this.$i18n.locale);
    },
    dashLength({ length }) {
      return this.segments.length > 1 ? Math.max(length - GAP, 0.3) : length;
    },
  },
};
</script>

<style lang="sass" scoped>
@import "./card"

.ring-body
  flex: 1
  display: flex
  flex-wrap: wrap
  align-items: center
  justify-content: center
  gap: 14px 24px

.ring
  position: relative
  width: 180px
  height: 180px
  flex: none

.ring-center
  position: absolute
  inset: 0
  display: flex
  flex-direction: column
  align-items: center
  justify-content: center
  font-size: 13px
  color: #6b74a0

  b
    font-family: Georgia, serif
    font-size: 38px
    line-height: 42px
    color: #1b2a78

.status-table
  flex: 1 1 235px
  max-width: 360px
  border-collapse: collapse
  font-size: 13.5px

  th
    padding: 8px 0 2px
    text-align: left
    font-weight: 700

  td
    padding: 2px 0

  i
    display: inline-block
    width: 12px
    height: 12px
    margin-right: 9px
    border-radius: 4px
    box-shadow: inset 0 0 0 1px rgba(27, 42, 120, .2)
    vertical-align: -1px

  .status-link
    padding: 0
    border: 0
    background: transparent
    color: inherit
    font: inherit
    text-align: left
    text-decoration: underline
    text-decoration-color: #c3cdee
    text-underline-offset: 3px
    cursor: pointer

    &:hover, &:focus-visible
      text-decoration-color: currentColor

  .count, .share
    text-align: right
    white-space: nowrap

  .count
    font-weight: 700
    font-size: 14px

  .share
    width: 60px
    color: #6b74a0
</style>
