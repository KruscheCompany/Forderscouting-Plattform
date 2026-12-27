<template>
  <q-card class="bg-white radius-20 shadow-1 overflow-hidden">
    <q-list separator>
      <q-item v-for="idea in ideas" :key="idea.id" clickable :to="`/ideas/${idea.id}`" class="q-py-md q-px-lg">
        <q-item-section>
          <q-item-label lines="2" class="font-16 text-weight-bold">
            <span v-if="idea.unread" role="img" class="unread bg-red q-mr-sm" :aria-label="$t('ideas.unread')" />{{ idea.title }}
          </q-item-label>
          <q-item-label :lines="isGuest ? 2 : 1" class="font-14 text-blue-grey-10">{{ excerptOf(idea) }}</q-item-label>
          <q-item-label v-if="$q.screen.lt.md" class="font-14">{{ detailsOf(idea).join(isGuest ? " " : ", ") }}</q-item-label>
        </q-item-section>
        <q-item-section v-if="$q.screen.gt.sm" class="author font-14">
          <div v-for="line in detailsOf(idea)" :key="line">{{ line }}</div>
        </q-item-section>
        <q-item-section side class="status">
          <IdeaStatusChip :status="idea.status" />
        </q-item-section>
      </q-item>
    </q-list>
  </q-card>
</template>

<script>
import IdeaStatusChip from "components/ideas/IdeaStatusChip.vue";
import { formatDate } from "src/utils/ideaDates";
import { placeAndDate } from "src/utils/ideas";

export default {
  name: "IdeaRows",
  components: { IdeaStatusChip },
  props: {
    ideas: { type: Array, required: true },
    // Guests see the answer and its date instead of the author.
    isGuest: { type: Boolean, default: false },
  },
  methods: {
    excerptOf({ answer, excerpt }) {
      return answer ? `${this.$t("ideas.answerPrefix")} ${answer.text}` : excerpt;
    },
    detailsOf(idea) {
      const { locale } = this.$i18n;
      if (!this.isGuest) return [idea.ownerName, placeAndDate(idea, locale)];
      return idea.answer
        ? [this.$t("ideas.answeredOn"), formatDate(idea.answer.createdAt, locale)]
        : [this.$t("ideas.submittedOn"), formatDate(idea.createdAt, locale)];
    },
  },
};
</script>

<style lang="sass" scoped>
.author
  flex: 0 0 236px
  padding-left: 16px
  overflow-wrap: anywhere

.status
  min-width: 150px

.unread
  display: inline-block
  width: 10px
  height: 10px
  border-radius: 50%

@media (max-width: 599px)
  .status
    min-width: 0
</style>
