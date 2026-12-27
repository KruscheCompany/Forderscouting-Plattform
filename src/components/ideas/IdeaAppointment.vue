<template>
  <div>
    <div class="text-weight-bold">{{ contact }}</div>
    <div v-for="suggestion in message.suggestedDates || []" :key="suggestion">
      <q-icon name="event" size="20px" color="primary" class="q-mr-sm" />{{ formatDate(suggestion) }}
    </div>
  </div>
</template>

<script>
import { formatAppointment } from "src/utils/ideaDates";

export default {
  name: "IdeaAppointment",
  props: {
    message: { type: Object, required: true },
  },
  computed: {
    contact() {
      const { wantsOnsiteMeeting, wantsPhoneCall } = this.message;
      return [wantsOnsiteMeeting && this.$t("ideas.onsite"), wantsPhoneCall && this.$t("ideas.phoneCall")]
        .filter(Boolean)
        .join(", ");
    },
  },
  methods: {
    formatDate(value) {
      return formatAppointment(value, this.$i18n.locale);
    },
  },
};
</script>
