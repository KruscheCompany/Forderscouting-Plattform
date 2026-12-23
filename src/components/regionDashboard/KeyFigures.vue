<template>
  <section class="key-figures">
    <div>
      <div class="figures-head">
        <span class="region">{{ regionName }}</span>
        <span>{{ $t("regionDashboard.asOf", { date: today }) }}</span>
      </div>
      <div class="label">{{ $t("regionDashboard.fundingGranted") }}</div>
      <div class="value value--hero">
        {{ parts(banners.grantedFunding).number }}<small>{{ parts(banners.grantedFunding).unit }}</small>
      </div>
      <div v-if="banners.requestedFunding > 0" class="label">
        {{ $t("regionDashboard.shareOfRequested", { share: grantedShare }) }}
      </div>
    </div>

    <div class="figures-block">
      <div class="investment-head">
        <span class="label">{{ $t("regionDashboard.totalInvestment") }}</span>
        <span class="value">
          {{ parts(banners.totalInvestment).number }}<small>{{ parts(banners.totalInvestment).unit }}</small>
        </span>
      </div>
      <div class="investment-body">
        <div v-if="segments.length" class="stack" aria-hidden="true">
          <div v-for="segment in segments" :key="segment.key" class="stack-part" :class="`stack-part--${segment.key}`"
            :style="{ flexGrow: segment.percent }">
            <div v-if="segment.grantedPercent" class="stack-granted" :style="{ height: segment.grantedPercent + '%' }">
            </div>
          </div>
        </div>
        <div class="investment-list">
          <div v-for="item in investmentItems" :key="item.key">
            <div class="label">
              <i class="dot" :class="`stack-part--${item.key}`"></i>{{ $t(`regionDashboard.${item.key}`) }}
            </div>
            <div class="value">{{ parts(item.amount).number }}<small>{{ parts(item.amount).unit }}</small></div>
          </div>
          <div v-if="banners.grantedFunding > 0" class="label label--granted">
            <i class="dot dot--granted"></i>{{ $t("regionDashboard.ofThatGranted") }}
          </div>
        </div>
      </div>
    </div>

    <div class="figures-block rates">
      <div>
        <div class="label">{{ $t("regionDashboard.successRate") }}</div>
        <div class="value value--rate">{{ successRate }}</div>
        <div class="note">
          {{ $t("regionDashboard.approvedOf", {
            approved: banners.successRate.approved,
            total: banners.successRate.decidedOrSubmitted,
          }) }}
        </div>
      </div>
      <div v-if="banners.approvalTime">
        <div class="label">{{ $t("regionDashboard.averageTime") }}</div>
        <div class="value value--rate">
          <template v-if="duration">
            {{ duration.number }}<small>{{ $t(`regionDashboard.${duration.unit}`) }}</small>
          </template>
          <template v-else>–</template>
        </div>
        <div class="note">
          {{ duration ? $t("regionDashboard.averageTimeNote") : $t("regionDashboard.averageTimeEmpty") }}
        </div>
      </div>
    </div>

    <q-btn to="/project/dashboard" class="all-projects radius-6" unelevated no-caps align="between" icon-right="arrow_forward"
      :label="$t('regionDashboard.showAllProjects', { count: banners.totalProjects })" />
  </section>
</template>

<script>
import { amountParts, durationParts, formatPercent, investmentSegments } from "src/utils/regionDashboard";

export default {
  name: "KeyFigures",
  props: {
    banners: { type: Object, required: true },
    regionName: { type: String, default: "" },
  },
  computed: {
    locale() {
      return this.$i18n.locale;
    },
    today() {
      return new Date().toLocaleDateString(this.locale === "de" ? "de-DE" : "en-GB");
    },
    grantedShare() {
      return formatPercent((this.banners.grantedFunding / this.banners.requestedFunding) * 100, this.locale);
    },
    segments() {
      return investmentSegments(this.banners);
    },
    investmentItems() {
      const other = this.segments.find(({ key }) => key === "otherFunds");
      return [
        { key: "ownFunds", amount: this.banners.ownFunds },
        ...(other ? [other] : []),
        { key: "requestedFunding", amount: this.banners.requestedFunding },
      ];
    },
    successRate() {
      const { percent } = this.banners.successRate;
      return percent === null ? "–" : formatPercent(percent, this.locale);
    },
    duration() {
      return durationParts(this.banners.approvalTime.averageDays, this.locale);
    },
  },
  methods: {
    parts(value) {
      return amountParts(value, this.locale);
    },
  },
};
</script>

<style lang="sass" scoped>
.key-figures
  height: 100%
  border-radius: 16px
  background: #1b2a78
  color: #fff
  padding: 24px 24px 22px
  display: flex
  flex-direction: column
  justify-content: space-between
  gap: 18px

.figures-head
  display: flex
  flex-wrap: wrap
  align-items: baseline
  justify-content: space-between
  gap: 0 10px
  margin-bottom: 12px
  font-size: 13.5px
  color: #c3cdee

.region
  font-size: 15px
  font-weight: 700
  color: #fff

.label
  font-size: 14px
  line-height: 19px
  color: #c3cdee

.label--granted
  color: #f2ec4a

.value
  font-family: Georgia, serif
  font-weight: 700
  font-size: 24px
  line-height: 30px
  white-space: nowrap

  small
    margin-left: 5px
    font-size: 62%

.value--hero
  font-size: 58px
  line-height: 72px

  small
    font-size: 50%

.value--rate
  font-size: 32px
  line-height: 39px

.note
  margin-top: 2px
  font-size: 12.5px
  line-height: 17px
  color: #c3cdee

.figures-block
  border-top: 1px solid #4759c4
  padding-top: 14px

.investment-head
  display: flex
  align-items: baseline
  justify-content: space-between
  gap: 10px
  margin-bottom: 12px

.investment-body
  display: flex
  gap: 16px

.stack
  width: 84px
  min-height: 170px
  flex: none
  display: flex
  flex-direction: column
  gap: 3px
  border-radius: 14px
  overflow: hidden

.stack-part
  flex-basis: 0
  min-height: 6px
  display: flex
  align-items: flex-end

.stack-part--ownFunds
  background: #c98a1f

.stack-part--otherFunds
  background: #4759c4

.stack-part--requestedFunding
  background: #9aa9df

.stack-granted
  width: 100%
  min-height: 3px
  background: #f2ec4a
  border-top: 2px solid #1b2a78

.investment-list
  display: flex
  flex-direction: column
  justify-content: space-between
  gap: 8px

.dot
  display: inline-block
  width: 10px
  height: 10px
  margin-right: 7px
  border-radius: 3px

.dot--granted
  background: #f2ec4a

.rates
  display: grid
  grid-template-columns: minmax(0, 2fr) minmax(0, 3fr)
  gap: 14px

.all-projects
  min-height: 46px
  background: #f2ec4a
  color: #1b2a78
  font-size: 16px
  font-weight: 700
</style>
