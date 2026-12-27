<template>
  <div class="columns" :class="{ 'columns--with-bar': isPhone && !isGuest }">
    <IdeaReceivedAnswer v-if="isGuest && isPhone" :idea="idea" />
    <IdeaDescription :idea="idea" :is-guest="isGuest" :collapsible="isGuest && isPhone"
      :show-state="showsStateAtTitle" class="description" />
    <div class="side">
      <IdeaReceivedAnswer v-if="isGuest && !isPhone" :idea="idea" class="answer" />
      <IdeaAnswer v-if="!isGuest && !isPhone" :idea="idea" :decide="decide" class="answer" />
      <IdeaConversation ref="conversation" :idea="idea" :is-guest="isGuest" :send="reply" class="conversation"
        :class="{ 'conversation--long': idea.messages.length > 2 }" />
    </div>

    <template v-if="isPhone && !isGuest">
      <q-page-sticky expand position="bottom" class="bar bg-white">
        <div class="row no-wrap full-width q-pa-sm bar-buttons">
          <q-btn outline no-caps color="primary" icon="forum" class="radius-6" :label="$t('ideas.messages')"
            @click="showConversation" />
          <q-btn unelevated no-caps color="primary" class="col radius-6"
            :label="$t(idea.status === 'open' ? 'ideas.answerIdea' : 'ideas.changeAnswer')" @click="openSheet" />
        </div>
      </q-page-sticky>
      <q-dialog v-model="sheet" maximized transition-show="slide-up" transition-hide="slide-down">
        <q-card class="bg-white">
          <div class="row items-start no-wrap q-px-lg q-pt-lg">
            <p class="col font-16 q-mb-none sheet-title">
              {{ $t("ideas.ideaOf", { name: idea.ownerName }) }}<br /><strong>{{ idea.title }}</strong>
            </p>
            <q-btn v-close-popup flat round dense icon="close" color="primary" :aria-label="$t('ideas.close')" />
          </div>
          <IdeaAnswer flat start-editing :idea="idea" :decide="decideInSheet" :draft="draft" @leave="keepDraft"
            @cancel="closeSheet" />
        </q-card>
      </q-dialog>
    </template>
  </div>
</template>

<script>
import IdeaAnswer from "components/ideas/IdeaAnswer.vue";
import IdeaConversation from "components/ideas/IdeaConversation.vue";
import IdeaDescription from "components/ideas/IdeaDescription.vue";
import IdeaReceivedAnswer from "components/ideas/IdeaReceivedAnswer.vue";

export default {
  name: "IdeaReview",
  components: { IdeaAnswer, IdeaConversation, IdeaDescription, IdeaReceivedAnswer },
  props: {
    idea: { type: Object, required: true },
    isGuest: { type: Boolean, default: false },
    decide: { type: Function, required: true },
    reply: { type: Function, required: true },
  },
  data() {
    // The draft survives closing the sheet, e.g. to read the idea again.
    return { sheet: false, draft: null, isDone: false };
  },
  computed: {
    isPhone() {
      return this.$q.screen.lt.md;
    },
    // Once there is an answer, its card shows the state; on a leader's phone that card is behind a button.
    showsStateAtTitle() {
      return this.idea.status === "open" || (this.isPhone && !this.isGuest);
    },
  },
  methods: {
    openSheet() {
      this.isDone = false;
      this.sheet = true;
    },
    closeSheet() {
      this.isDone = true;
      this.draft = null;
      this.sheet = false;
    },
    keepDraft(draft) {
      if (!this.isDone) this.draft = draft;
    },
    async decideInSheet(decision) {
      const sent = await this.decide(decision);
      if (sent !== false) this.closeSheet();
      return sent;
    },
    showConversation() {
      this.$refs.conversation.$el.scrollIntoView({ behavior: "smooth", block: "start" });
    },
  },
};
</script>

<style lang="sass" scoped>
.columns, .side
  display: flex
  flex-direction: column
  gap: 16px

.columns--with-bar
  padding-bottom: 40px

.conversation
  scroll-margin-top: 80px

.bar
  z-index: 10
  box-shadow: 0 -2px 16px rgba(16, 88, 208, 0.12)

.bar-buttons
  gap: 8px

.sheet-title
  overflow-wrap: anywhere

@media (min-width: 1200px)
  .columns
    flex-direction: row
    align-items: flex-start
    gap: 24px

  .description
    flex: 1.4 1 0
    min-width: 0

  // Stays in view below the fixed top bar while the idea scrolls.
  .side
    position: sticky
    top: 90px
    flex: 1 1 0
    min-width: 340px
    max-height: calc(100vh - 106px)
    overflow-y: auto
    scrollbar-width: thin

  .answer, .conversation
    flex: none

  // Shrinks to the space left beside the answer; its messages scroll.
  .conversation--long
    flex: 0 1 auto
    min-height: 340px
</style>
