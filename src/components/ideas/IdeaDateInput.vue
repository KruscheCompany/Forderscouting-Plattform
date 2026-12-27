<template>
  <q-input outlined dense readonly class="date no-shadow input-radius-6" :value="text" :placeholder="$t('ideas.pickDate')"
    :aria-label="label" :error="error" hide-bottom-space no-error-icon @click="open" @keydown.enter.prevent="open">
    <template v-slot:prepend>
      <q-icon name="event" color="primary" class="cursor-pointer" />
    </template>
    <template v-if="removable" v-slot:append>
      <q-btn flat round dense icon="close" color="grey-7" :aria-label="`${label}: ${$t('ideas.removeDate')}`"
        @click.stop="$emit('remove')" />
    </template>
    <q-popup-proxy ref="popup" no-parent-event transition-show="scale" transition-hide="scale">
      <q-date v-if="step === 'date'" :value="value.date" mask="YYYY-MM-DD" first-day-of-week="1" :locale="names"
        :options="isUpcoming" @input="pickDate" />
      <q-time v-else :value="value.time" mask="HH:mm" format24h @input="pickTime">
        <div class="row items-center justify-end">
          <q-btn v-close-popup flat no-caps color="primary" :label="$t('ideas.done')" />
        </div>
      </q-time>
    </q-popup-proxy>
  </q-input>
</template>

<script>
import { date } from "quasar";
import { pickerLocale, slotText } from "src/utils/ideaDates";

export default {
  name: "IdeaDateInput",
  props: {
    // { date: "YYYY-MM-DD", time: "HH:mm" }
    value: { type: Object, required: true },
    label: { type: String, required: true },
    removable: { type: Boolean, default: false },
    error: { type: Boolean, default: false },
  },
  data() {
    return { step: "date" };
  },
  computed: {
    text() {
      const text = slotText(this.value, this.$i18n.locale);
      return text && !this.value.time ? `${text}, ${this.$t("ideas.timeMissing")}` : text;
    },
    names() {
      return pickerLocale(this.$i18n.locale);
    },
  },
  methods: {
    isUpcoming: (day) => day >= date.formatDate(Date.now(), "YYYY/MM/DD"),
    open() {
      this.step = "date";
      this.$refs.popup.show();
    },
    // QDate sends null when the chosen day is clicked again.
    pickDate(day) {
      if (day) this.$emit("input", { ...this.value, date: day });
      this.step = "time";
    },
    pickTime(time) {
      if (time) this.$emit("input", { ...this.value, time });
    },
  },
};
</script>

<style lang="sass" scoped>
// Quasar draws read-only fields with a dashed border.
.date ::v-deep .q-field__control:before
  border-style: solid !important
</style>
