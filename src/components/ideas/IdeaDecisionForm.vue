<template>
  <form novalidate @submit.prevent="submit">
    <div class="tiles">
      <button v-for="option in decisions" :key="option.value" type="button" class="tile"
        :class="[option.value, { active: decisionType === option.value }]"
        :aria-pressed="String(decisionType === option.value)" @click="decisionType = option.value">
        <q-icon :name="option.icon" size="22px" />
        <span>{{ $t(option.label) }}</span>
      </button>
    </div>

    <p v-if="!decisionType" class="font-14 text-blue-grey-10 q-mt-md q-mb-none">{{ $t("ideas.chooseAnswer") }}</p>
    <template v-else>
      <div class="label"><label :for="`${id}-reason`">{{ $t("ideas.explanation") }}</label><span class="q-ml-xs">({{ $t("ideas.required") }})</span></div>
      <q-input v-model="responseText" :for="`${id}-reason`" outlined autogrow type="textarea" maxlength="20000"
        class="reason no-shadow input-radius-6" :error="attempted && !responseText.trim()"
        :error-message="$t('ideas.explanationMissing')" hide-bottom-space />

      <template v-if="isMeeting">
        <div :id="`${id}-contact`" class="label">{{ $t("ideas.meetBy") }}</div>
        <div class="tiles" role="group" :aria-labelledby="`${id}-contact`">
          <button v-for="option in contactOptions" :key="option.field" type="button" class="tile tile--row ruecksprache"
            :class="{ active: $data[option.field] }" :aria-pressed="String($data[option.field])"
            @click="$data[option.field] = !$data[option.field]">
            <q-icon :name="option.icon" size="20px" />
            <span>{{ $t(option.label) }}</span>
          </button>
        </div>
        <div v-if="attempted && !hasContact" role="alert" class="error">{{ $t("reviewPage.contactOptionRequired") }}</div>

        <div class="label">{{ $t("ideas.dates") }} <span>({{ $t("ideas.datesCount", { count: slots.length, max: maxDates }) }})</span></div>
        <IdeaDateInput v-for="(slot, index) in slots" :key="index" :value="slot" class="q-mb-sm"
          :label="$t('ideas.dateNumber', { number: index + 1 })" :removable="slots.length > 1"
          :error="attempted && (isHalfFilled(slot) || isPast(slot) || !hasDate)" @input="$set(slots, index, $event)"
          @remove="slots.splice(index, 1)" />
        <div v-if="attempted && !datesAreValid" role="alert" class="error q-mb-sm">{{ $t(slots.some(isPast) ? "ideas.datePast" : "ideas.dateMissing") }}</div>
        <q-btn v-if="slots.length < maxDates" flat no-caps dense color="primary" icon="add"
          :label="$t('ideas.addDate')" @click="slots.push(emptySlot())" />
      </template>

      <q-btn type="submit" unelevated no-caps color="primary" class="radius-6 full-width q-mt-md" :loading="submitting"
        :label="$t(`ideas.submitDecision.${decisionType}`)" />
      <p class="font-14 text-blue-grey-10 q-mt-sm q-mb-none">{{ $t("ideas.statusChanges", { status: statusName }) }}</p>
    </template>

    <q-btn v-if="cancelable" outline no-caps color="primary" class="radius-6 full-width q-mt-md"
      :label="$t('ideas.keepAnswer')" @click="$emit('cancel')" />
  </form>
</template>

<script>
import IdeaDateInput from "components/ideas/IdeaDateInput.vue";
import { emptySlot, isComplete, isHalfFilled, isPast, toSlot } from "src/utils/ideaDates";

const DECISIONS = [
  { value: "positiv", label: "ideas.accept", icon: "check_circle", status: "accepted" },
  { value: "negativ", label: "ideas.reject", icon: "cancel", status: "rejected" },
  { value: "ruecksprache", label: "ideas.meet", icon: "event", status: "meeting" },
];
const MAX_DATES = 5;

export default {
  name: "IdeaDecisionForm",
  components: { IdeaDateInput },
  props: {
    // Values to start with, see decisionForm() in src/utils/ideas.js.
    initial: { type: Object, required: true },
    phoneAvailable: { type: Boolean, default: false },
    submitting: { type: Boolean, default: false },
    cancelable: { type: Boolean, default: false },
  },
  data() {
    const { suggestedDates, slots, ...values } = this.initial;
    return {
      ...values,
      slots: slots || (suggestedDates.length ? suggestedDates.map(toSlot) : [emptySlot()]),
      attempted: false,
    };
  },
  computed: {
    decisions: () => DECISIONS,
    maxDates: () => MAX_DATES,
    id() {
      return `idea-answer-${this._uid}`;
    },
    contactOptions() {
      return [
        { field: "wantsOnsiteMeeting", label: "ideas.onsite", icon: "place" },
        ...(this.phoneAvailable ? [{ field: "wantsPhoneCall", label: "ideas.phoneCall", icon: "phone" }] : []),
      ];
    },
    isMeeting() {
      return this.decisionType === "ruecksprache";
    },
    hasContact() {
      return this.wantsOnsiteMeeting || this.wantsPhoneCall;
    },
    hasDate() {
      return this.slots.some(isComplete);
    },
    datesAreValid() {
      return this.hasDate && !this.slots.some(isHalfFilled) && !this.slots.some(isPast);
    },
    statusName() {
      return this.$t(`ideas.status.${DECISIONS.find(({ value }) => value === this.decisionType).status}`);
    },
  },
  watch: {
    decisionType() {
      this.attempted = false;
    },
  },
  methods: {
    emptySlot,
    isHalfFilled,
    isPast,
    submit() {
      this.attempted = true;
      if (this.submitting || !this.decisionType || !this.responseText.trim()) return;
      if (this.isMeeting && !(this.hasContact && this.datesAreValid)) return;
      this.$emit("submit", {
        decisionType: this.decisionType,
        responseText: this.responseText,
        wantsPhoneCall: this.isMeeting && this.wantsPhoneCall,
        wantsOnsiteMeeting: this.isMeeting && this.wantsOnsiteMeeting,
        suggestedDates: this.isMeeting ? this.slots.filter(isComplete).map(({ date, time }) => `${date} ${time}`) : null,
      });
    },
  },
  beforeDestroy() {
    const { decisionType, responseText, wantsPhoneCall, wantsOnsiteMeeting, slots } = this;
    this.$emit("leave", { decisionType, responseText, wantsPhoneCall, wantsOnsiteMeeting, slots });
  },
};
</script>

<style lang="scss" scoped>
.tiles {
  display: flex;
  gap: 8px;
}

// The same tiles as in the Vorprüfung answer form.
.tile {
  flex: 1;
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  gap: 6px;
  min-width: 0;
  padding: 16px 6px;
  border-radius: 12px;
  border: 1.5px solid rgba(18, 54, 115, 0.14);
  background: #fff;
  color: #555555;
  cursor: pointer;
  font-family: inherit;
  font-size: 0.82rem;
  font-weight: 600;
  transition: border-color 0.15s, background-color 0.15s, color 0.15s;
}

.tile--row {
  flex-direction: row;
  padding: 10px 6px;
}

.tile:hover {
  border-color: rgba(18, 54, 115, 0.3);
}

.tile:focus-visible {
  outline: 2px solid $primary;
  outline-offset: 2px;
}

.tile.positiv.active {
  border-color: #49b812;
  background: rgba(73, 184, 18, 0.09);
  color: #2a6b08;
}

.tile.negativ.active {
  border-color: #d60000;
  background: rgba(214, 0, 0, 0.07);
  color: #d60000;
}

.tile.ruecksprache.active {
  border-color: #16428b;
  background: rgba(22, 66, 139, 0.07);
  color: #16428b;
}

.label {
  margin: 16px 0 6px;
  font-size: 14px;
  font-weight: 600;

  span {
    font-weight: 400;
  }
}

.reason ::v-deep textarea {
  min-height: 72px;
}

.error {
  margin-top: 4px;
  font-size: 0.75rem;
  color: $negative;
}
</style>
