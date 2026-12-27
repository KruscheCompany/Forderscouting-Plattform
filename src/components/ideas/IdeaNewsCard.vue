<template>
  <q-card class="bg-white radius-20 shadow-1 q-pa-lg q-mb-md font-16">
    <div class="columns">
      <div class="main">
        <IdeaStatusChip :status="idea.status" />
        <h3 class="title font-20 text-weight-bold q-mt-sm q-mb-sm">{{ idea.title }}</h3>
        <template v-if="news">
          <p class="q-mb-sm">
            <strong>{{ $t(isDecision ? "ideas.municipalityAnswer" : "ideas.municipalityMessage") }}</strong>, {{ date }}
          </p>
          <p class="text q-mb-none">{{ news.text }}</p>
        </template>
      </div>
      <div class="side">
        <IdeaAppointment v-if="isDecision && news.decision === 'meeting'" :message="news" class="q-mb-md" />
        <q-btn unelevated no-caps color="primary" class="radius-6 full-width" :to="`/ideas/${idea.id}`" :label="openLabel"
          :aria-label="`${openLabel}: ${idea.title}`" />
      </div>
    </div>
  </q-card>
</template>

<script>
import IdeaAppointment from "components/ideas/IdeaAppointment.vue";
import IdeaStatusChip from "components/ideas/IdeaStatusChip.vue";
import { formatDate } from "src/utils/ideaDates";

export default {
  name: "IdeaNewsCard",
  components: { IdeaAppointment, IdeaStatusChip },
  props: {
    idea: { type: Object, required: true },
  },
  computed: {
    news() {
      return this.idea.news;
    },
    isDecision() {
      return Boolean(this.news && this.news.kind === "decision");
    },
    date() {
      return formatDate(this.news.createdAt, this.$i18n.locale);
    },
    openLabel() {
      return this.$t(this.isDecision ? "ideas.openAnswer" : "ideas.openMessage");
    },
  },
};
</script>

<style lang="sass" scoped>
.columns
  display: flex
  flex-wrap: wrap
  align-items: flex-end
  gap: 16px 32px

.main
  flex: 1 1 300px
  min-width: 0

.side
  flex: 0 1 280px

.title
  line-height: 1.3
  overflow-wrap: anywhere

.text
  overflow-wrap: anywhere

@media (max-width: 1023px)
  .side
    flex: 1 1 100%
</style>
