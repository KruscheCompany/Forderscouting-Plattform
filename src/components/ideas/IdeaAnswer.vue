<template>
  <q-card tag="section" class="bg-white q-pa-lg font-16" :class="flat ? 'no-shadow' : 'radius-20 shadow-1'">
    <h3 class="heading font-20 text-weight-bold q-mt-none q-mb-md">{{ title }}</h3>
    <IdeaDecisionForm v-if="isOpen || editing" :initial="initial" :submitting="submitting" :cancelable="!isOpen"
      :phone-available="hasPhone" @submit="submit" @cancel="cancel"
      @leave="$emit('leave', $event)" />
    <template v-else>
      <div><IdeaStatusChip :status="idea.status" /></div>
      <IdeaAppointment v-if="idea.status === 'meeting' && answer" :message="answer" class="q-mt-md" />
      <q-btn outline no-caps color="primary" icon="edit" class="radius-6 full-width q-mt-md"
        :label="$t('ideas.changeAnswer')" @click="editing = true" />
    </template>
  </q-card>
</template>

<script>
import IdeaAppointment from "components/ideas/IdeaAppointment.vue";
import IdeaDecisionForm from "components/ideas/IdeaDecisionForm.vue";
import IdeaStatusChip from "components/ideas/IdeaStatusChip.vue";
import { decisionForm, lastDecision } from "src/utils/ideas";

export default {
  name: "IdeaAnswer",
  components: { IdeaAppointment, IdeaDecisionForm, IdeaStatusChip },
  props: {
    idea: { type: Object, required: true },
    // Resolves to false when sending failed, so that the entries stay.
    decide: { type: Function, required: true },
    // An unfinished answer to go on with, as sent by the "leave" event.
    draft: { type: Object, default: null },
    startEditing: { type: Boolean, default: false },
    flat: { type: Boolean, default: false },
  },
  data() {
    return { editing: this.startEditing, submitting: false };
  },
  computed: {
    isOpen() {
      return this.idea.status === "open";
    },
    hasPhone() {
      return Boolean(this.idea.contact && this.idea.contact.phone);
    },
    answer() {
      return lastDecision(this.idea.messages);
    },
    initial() {
      return this.draft || decisionForm(this.isOpen ? null : this.answer, this.hasPhone);
    },
    title() {
      const isMine = this.isOpen || this.editing || !this.answer || this.answer.own;
      return isMine ? this.$t("ideas.yourAnswer") : this.$t("ideas.answerOf", { name: this.answer.authorName });
    },
  },
  methods: {
    cancel() {
      this.editing = false;
      this.$emit("cancel");
    },
    async submit(decision) {
      this.submitting = true;
      // Keeps the form and its text when the idea turns out to be answered by someone else.
      this.editing = true;
      const sent = await this.decide(decision);
      this.submitting = false;
      if (sent !== false) this.editing = false;
    },
  },
};
</script>

<style lang="sass" scoped>
.heading
  line-height: 1.3
</style>
