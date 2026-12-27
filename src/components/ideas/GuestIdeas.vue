<template>
  <div>
    <div v-if="loading" class="text-center q-pa-xl">
      <q-spinner color="primary" size="3em" />
    </div>
    <q-card v-else-if="isEmpty" class="bg-white radius-20 shadow-1 q-pa-xl font-16">
      <h2 class="headline font-24 text-weight-bold q-mt-none q-mb-sm">{{ $t("ideas.guestEmpty") }}</h2>
      <p class="q-mb-none">{{ $t(enabled ? "ideas.guestIntro" : "ideas.disabledHint") }}</p>
      <q-btn v-if="enabled" unelevated no-caps color="primary" class="radius-6 q-mt-md" icon="add" to="/ideas/new"
        :label="$t('ideas.newIdea')" />
    </q-card>
    <template v-else>
      <div class="row items-center justify-between header q-mb-lg">
        <div class="intro">
          <h2 class="headline font-24 text-weight-bold q-my-none">{{ headline }}</h2>
          <p class="font-16 text-blue-grey-10 q-mb-none">
            {{ enabled ? $t("ideas.guestIntro") : `${$t("ideas.disabledHint")} ${$t("ideas.disabledKeep")}` }}
          </p>
        </div>
        <q-btn v-if="enabled" unelevated no-caps color="primary" class="radius-6"
          :class="{ 'full-width': $q.screen.xs }" icon="add" to="/ideas/new" :label="$t('ideas.newIdea')" />
      </div>

      <section v-if="unread.length" class="q-mb-lg">
        <h3 class="section-title font-18 text-weight-bold">
          <span class="unread bg-red q-mr-sm" />{{ $t("ideas.unreadSection") }}
        </h3>
        <IdeaNewsCard v-for="idea in unread" :key="idea.id" :idea="idea" />
      </section>

      <section v-for="{ status, title, rest, pagination } in sections" :key="status">
        <template v-if="rest.length">
          <h3 class="section-title font-18 text-weight-bold">{{ $t(title) }}</h3>
          <IdeaRows is-guest :ideas="rest" class="q-mb-lg" />
        </template>
        <IdeaPager :pagination="pagination" @page="fetch(status, $event)" />
      </section>
    </template>
  </div>
</template>

<script>
import IdeaNewsCard from "components/ideas/IdeaNewsCard.vue";
import IdeaPager from "components/ideas/IdeaPager.vue";
import IdeaRows from "components/ideas/IdeaRows.vue";

const SECTIONS = [
  { status: "open", title: "ideas.openSection" },
  { status: "answered", title: "ideas.tabs.answered" },
];

export default {
  name: "GuestIdeas",
  components: { IdeaNewsCard, IdeaPager, IdeaRows },
  data() {
    return { loading: false };
  },
  computed: {
    enabled() {
      return this.$store.getters["idea/summary"].enabled;
    },
    sections() {
      const { lists } = this.$store.state.idea;
      return SECTIONS.filter(({ status }) => lists[status]).map(({ status, title }) => {
        const { data, pagination } = lists[status];
        return { status, title, pagination, unread: data.filter((idea) => idea.unread), rest: data.filter((idea) => !idea.unread) };
      });
    },
    unread() {
      return this.sections.flatMap(({ unread }) => unread);
    },
    isEmpty() {
      return this.sections.length === SECTIONS.length && this.sections.every(({ pagination }) => !pagination.total);
    },
    headline() {
      const { count } = this.$store.getters["idea/summary"];
      return count ? this.$tc("ideas.newsCount", count) : this.$t("ideas.yourIdeas");
    },
  },
  watch: {
    "$store.state.idea.lastEvent"(event) {
      if (event) this.sections.forEach(({ status, pagination }) => this.fetch(status, pagination.page));
    },
  },
  methods: {
    fetch(status, page) {
      return this.$store.dispatch("idea/fetchIdeas", { status, page });
    },
  },
  async created() {
    this.loading = true;
    await Promise.all(SECTIONS.map(({ status }) => this.fetch(status, 1)));
    this.loading = false;
  },
};
</script>

<style lang="sass" scoped>
.header
  gap: 12px

.intro
  flex: 1 1 300px

.headline
  line-height: 1.3

.section-title
  margin: 0 0 12px
  font-family: "Open Sans", sans-serif !important
  line-height: 1.5
  letter-spacing: 0

.unread
  display: inline-block
  width: 12px
  height: 12px
  border-radius: 50%
</style>
