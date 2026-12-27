<template>
  <q-markup-table flat class="category-table" :separator="$q.screen.lt.sm ? 'none' : 'horizontal'">
    <thead>
      <tr>
        <th class="text-left">{{ $t("regionDashboard.category") }}</th>
        <th v-if="!$q.screen.lt.sm" class="col-bars"></th>
        <th class="text-right"><i :style="{ background: colors.requested }"></i>{{ $t("regionDashboard.requested") }}</th>
        <th class="text-right"><i :style="{ background: colors.granted }"></i>{{ $t("regionDashboard.granted") }}</th>
      </tr>
    </thead>
    <tbody>
      <tr v-for="bar in bars" :key="String(bar.id)">
        <td class="text-left name">{{ bar.id === null ? $t("regionDashboard.noCategory") : bar.title }}</td>
        <td v-if="!$q.screen.lt.sm" class="col-bars">
          <span :style="{ width: bar.requestedPercent + '%', background: colors.requested }"></span>
          <span :style="{ width: bar.grantedPercent + '%', background: colors.granted }"></span>
        </td>
        <td class="text-right amount" :class="{ 'amount--none': !bar.requestedFunding }">
          <button v-if="clickable && bar.requestedFunding" type="button" class="amount-link"
            @click="$emit('select', { bar, granted: false })">{{ format(bar.requestedFunding) }}</button>
          <template v-else>{{ format(bar.requestedFunding) }}</template>
        </td>
        <td class="text-right amount" :class="{ 'amount--none': !bar.grantedFunding }">
          <button v-if="clickable && bar.grantedFunding" type="button" class="amount-link"
            @click="$emit('select', { bar, granted: true })">{{ format(bar.grantedFunding) }}</button>
          <template v-else>{{ format(bar.grantedFunding) }}</template>
        </td>
      </tr>
    </tbody>
  </q-markup-table>
</template>

<script>
import { COLORS, formatAmount } from "src/utils/regionDashboard";

export default {
  name: "CategoryTable",
  props: {
    bars: { type: Array, required: true },
    clickable: { type: Boolean, default: false },
  },
  data() {
    return { colors: COLORS };
  },
  methods: {
    format(value) {
      return value ? formatAmount(value, this.$i18n.locale) : "–";
    },
  },
};
</script>

<style lang="sass" scoped>
.category-table
  color: #1b2a78

  ::v-deep table
    table-layout: auto

  th
    position: sticky
    top: 0
    z-index: 1
    background: #fff
    height: 40px
    padding: 0 12px
    font-size: 13px
    font-weight: 600
    color: #6b74a0

    i
      display: inline-block
      width: 10px
      height: 10px
      margin-right: 6px
      border-radius: 3px

  td
    height: 40px
    padding: 6px 12px
    font-size: 14px

  th:first-child, td:first-child
    padding-left: 0

  th:last-child, td:last-child
    padding-right: 0

  .name
    white-space: normal
    font-weight: 600

  .amount
    font-weight: 600
    white-space: nowrap

  .amount-link
    padding: 4px 0
    border: 0
    background: transparent
    color: inherit
    font: inherit
    text-decoration: underline
    text-decoration-color: #c3cdee
    text-underline-offset: 3px
    cursor: pointer

    &:hover, &:focus-visible
      text-decoration-color: currentColor

  .amount--none
    font-weight: 400
    color: #9aa3c6

  .col-bars
    width: 40%

    span
      display: block
      height: 6px
      border-radius: 0 3px 3px 0

      + span
        margin-top: 3px
</style>
