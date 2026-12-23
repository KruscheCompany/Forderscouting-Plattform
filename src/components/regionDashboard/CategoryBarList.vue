<template>
  <ul class="bars">
    <li v-for="bar in bars" :key="String(bar.id)" class="bar-row">
      <span class="bar-name">{{ bar.id === null ? $t("regionDashboard.noCategory") : bar.title }}</span>
      <span class="bar-pair">
        <span class="bar-line">
          <span class="sr-only">{{ $t("regionDashboard.requested") }}</span>
          <i :style="barStyle(bar.requestedPercent, colors.requested)"></i>
          <b>{{ format(bar.requestedFunding) }}</b>
        </span>
        <span class="bar-line">
          <span class="sr-only">{{ $t("regionDashboard.granted") }}</span>
          <i :style="barStyle(bar.grantedPercent, colors.granted)"></i>
          <b>{{ format(bar.grantedFunding) }}</b>
        </span>
      </span>
    </li>
  </ul>
</template>

<script>
import { COLORS, formatAmount } from "src/utils/regionDashboard";

export default {
  name: "CategoryBarList",
  props: {
    bars: { type: Array, required: true },
  },
  data() {
    return { colors: COLORS };
  },
  methods: {
    format(value) {
      return formatAmount(value, this.$i18n.locale);
    },
    barStyle(percent, background) {
      return { width: `calc((100% - 110px) * ${percent / 100})`, minWidth: percent > 0 ? "3px" : 0, background };
    },
  },
};
</script>

<style lang="sass" scoped>
@import "./card"

.bars
  flex: 1
  margin: 0
  padding: 0
  list-style: none
  display: flex
  flex-direction: column
  justify-content: space-between
  gap: 8px

.bar-row
  display: grid
  grid-template-columns: 190px minmax(0, 1fr)
  align-items: center
  gap: 14px

.bar-name
  font-size: 14.5px
  line-height: 19px
  font-weight: 600
  overflow-wrap: anywhere

.bar-pair
  display: flex
  flex-direction: column
  gap: 2px
  border-left: 1px solid #c3cdee
  padding: 3px 0

.bar-line
  display: flex
  align-items: center
  gap: 8px
  height: 17px

  i
    height: 15px
    flex: none
    border-radius: 0 7px 7px 0
    transition: width .25s

  b
    font-size: 13.5px
    white-space: nowrap

@media (max-width: 600px)
  .bar-row
    grid-template-columns: minmax(0, 1fr)
    gap: 2px
</style>
