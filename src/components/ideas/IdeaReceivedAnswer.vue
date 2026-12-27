<template>
  <q-card tag="section" class="bg-white radius-20 shadow-1 q-pa-lg font-16">
    <h3 class="heading font-20 text-weight-bold q-mt-none q-mb-md">{{ $t("ideas.municipalityAnswer") }}</h3>
    <p v-if="!answer" class="q-mb-none">{{ $t(wasAnswered ? "ideas.answerPendingAgain" : "ideas.answerPending") }}</p>
    <template v-else>
      <div class="row items-center state">
        <IdeaStatusChip :status="answer.decision" />
        <span class="font-14 text-blue-grey-10">{{ date }}</span>
      </div>
      <p class="text q-mt-md q-mb-none">{{ answer.text }}</p>
      <template v-if="answer.decision === 'meeting'">
        <IdeaAppointment :message="answer" class="q-mt-md" />
        <q-separator class="q-my-md" />
        <p class="q-mb-none">{{ $t("ideas.replyWithDate") }}</p>
      </template>
    </template>
  </q-card>
</template>

<script>
import IdeaAppointment from "components/ideas/IdeaAppointment.vue";
import IdeaStatusChip from "components/ideas/IdeaStatusChip.vue";
import { formatDate } from "src/utils/ideaDates";
import { lastDecision } from "src/utils/ideas";

export default {
  name: "IdeaReceivedAnswer",
  components: { IdeaAppointment, IdeaStatusChip },
  props: {
    idea: { type: Object, required: true },
  },
  computed: {
    wasAnswered() {
      return Boolean(lastDecision(this.idea.messages));
    },
    answer() {
      return this.idea.status === "open" ? null : lastDecision(this.idea.messages);
    },
    date() {
      return formatDate(this.answer.createdAt, this.$i18n.locale);
    },
  },
};
</script>

<style lang="sass" scoped>
.heading
  line-height: 1.3

.state
  gap: 4px 12px

.text
  white-space: pre-line
  overflow-wrap: anywhere
</style>
