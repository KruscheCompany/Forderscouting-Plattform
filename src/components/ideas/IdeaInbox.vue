<template>
  <div>
    <div class="row items-center justify-between header q-mb-lg">
      <h2 class="headline font-24 text-weight-bold q-my-none">{{ headline }}</h2>
      <q-btn-toggle v-model="tab" unelevated no-caps rounded color="white" text-color="primary" toggle-color="primary"
        class="shadow-1" :options="tabs" />
    </div>

    <div v-if="loading" class="text-center q-pa-xl">
      <q-spinner color="primary" size="3em" />
    </div>
    <template v-else>
      <q-card v-if="isEmpty" class="bg-white radius-20 shadow-1 q-pa-xl q-mb-lg font-16">
        <p class="q-mb-none">{{ $t(tab === "answered" ? "ideas.noneAnswered" : "ideas.noneOpen") }}</p>
        <q-btn v-if="tab === 'open' && hasIdeas" outline no-caps color="primary" class="radius-6 q-mt-md"
          :label="$t('ideas.showAnswered')" @click="tab = 'answered'" />
      </q-card>

      <section v-for="{ status, unread, rest, pagination } in sections" :key="status">
        <template v-if="unread.length">
          <h3 class="section-title font-18 text-weight-bold">
            <span class="unread bg-red q-mr-sm" />{{ $t("ideas.unreadSection") }}
          </h3>
          <div class="cards q-mb-lg">
            <IdeaCard v-for="idea in unread" :key="idea.id" :idea="idea" />
          </div>
        </template>
        <template v-if="rest.length">
          <h3 class="section-title font-18 text-weight-bold">{{ $t(restTitle(status)) }}</h3>
          <IdeaRows :ideas="rest" class="q-mb-lg" />
        </template>
        <IdeaPager :pagination="pagination" @page="fetch(status, $event)" />
      </section>
    </template>

    <template v-if="isLeader">
      <q-separator class="q-mb-sm" />
      <div class="row items-center justify-between">
        <span class="font-16 text-blue-grey-10">{{ $t(enabled ? "ideas.switchOnHint" : "ideas.switchOffHint") }}</span>
        <q-toggle :value="enabled" left-label color="primary" :disable="saving" :label="$t('ideas.switchLabel')"
          @input="save" />
      </div>
    </template>
  </div>
</template>

<script>
import IdeaCard from "components/ideas/IdeaCard.vue";
import IdeaPager from "components/ideas/IdeaPager.vue";
import IdeaRows from "components/ideas/IdeaRows.vue";

const STATUSES = { open: ["open"], answered: ["answered"], all: ["open", "answered"] };

export default {
  name: "IdeaInbox",
  components: { IdeaCard, IdeaPager, IdeaRows },
  data() {
    return { tab: "open", loading: false, saving: false };
  },
  computed: {
    isLeader() {
      return this.$store.getters["userCenter/isLeader"];
    },
    enabled() {
      return this.$store.getters["idea/summary"].enabled;
    },
    hasIdeas() {
      return this.$store.getters["idea/summary"].hasIdeas;
    },
    tabs() {
      return Object.keys(STATUSES).map((value) => ({ value, label: this.$t(`ideas.tabs.${value}`) }));
    },
    lists() {
      return this.$store.state.idea.lists;
    },
    sections() {
      return STATUSES[this.tab]
        .filter((status) => this.lists[status])
        .map((status) => {
          const { data, pagination } = this.lists[status];
          // Only ideas waiting for an answer get a card; elsewhere a dot marks what is new.
          const isCard = (idea) => status === "open" && idea.unread;
          return {
            status,
            unread: data.filter(isCard),
            rest: data.filter((idea) => !isCard(idea)),
            pagination,
          };
        });
    },
    isEmpty() {
      return this.sections.length > 0 && this.sections.every(({ pagination }) => !pagination.total);
    },
    headline() {
      const [section] = this.sections;
      if (!section) return this.$t("ideas.title");
      const { total } = section.pagination;
      if (section.status === "answered") return this.$tc("ideas.answeredCount", total);
      if (!total && !this.hasIdeas) return this.$t("ideas.noIdeas");
      return this.$tc("ideas.openCount", total);
    },
  },
  watch: {
    tab: "load",
    "$store.state.idea.lastEvent"(event) {
      if (event) this.refresh();
    },
  },
  methods: {
    restTitle(status) {
      if (status === "answered") return "ideas.tabs.answered";
      // Admins have no read marks.
      return this.isLeader ? "ideas.readSection" : "ideas.openSection";
    },
    fetch(status, page) {
      return this.$store.dispatch("idea/fetchIdeas", { status, page });
    },
    refresh() {
      return Promise.all(
        STATUSES[this.tab].map((status) => this.fetch(status, this.lists[status]?.pagination.page || 1))
      );
    },
    async load() {
      this.loading = true;
      await Promise.all(STATUSES[this.tab].map((status) => this.fetch(status, 1)));
      this.loading = false;
    },
    async save(enabled) {
      this.saving = true;
      await this.$store.dispatch("idea/saveSettings", enabled);
      this.saving = false;
    },
  },
  created() {
    this.load();
  },
};
</script>

<style lang="sass" scoped>
.header
  gap: 12px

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

.cards
  display: grid
  grid-template-columns: repeat(auto-fill, minmax(min(100%, 400px), 1fr))
  gap: 16px
</style>
