<template>
  <q-page class="q-mt-lg q-pb-xl bg-blue-1" :class="$q.screen.gt.sm ? 'q-mx-xl' : 'q-mx-sm'">
    <div v-if="loading" class="text-center q-pa-xl">
      <q-spinner color="primary" size="3em" />
    </div>
    <p v-else-if="!idea" class="text-center q-pa-xl">{{ $t("ideas.notFound") }}</p>
    <q-banner v-if="idea && hasNews" rounded class="bg-yellow-2 q-mb-md" role="status">
      {{ $t("ideas.hasNews") }}
      <template v-slot:action>
        <q-btn flat no-caps color="primary" :label="$t('ideas.showNews')" @click="refresh" />
      </template>
    </q-banner>
    <IdeaReview v-if="idea" :key="idea.id" :idea="idea" :is-guest="isGuest" :decide="decide" :reply="reply" />
  </q-page>
</template>

<script>
import IdeaReview from "components/ideas/IdeaReview.vue";
import { decisionPayload } from "src/utils/ideas";

export default {
  name: "IdeaView",
  components: { IdeaReview },
  data() {
    return { loading: false, hasNews: false };
  },
  computed: {
    isGuest() {
      return this.$store.getters["userCenter/isGuest"];
    },
    idea() {
      return this.$store.state.idea.current;
    },
  },
  watch: {
    "$route.params.id": "load",
    // Not loaded on its own: the text must not change unnoticed under someone deciding on it.
    "$store.state.idea.lastEvent"(event) {
      if (event && event.ideaId === this.idea?.id) this.hasNews = true;
    },
    idea(next, previous) {
      this.hasNews = false;
      // Admins have no read marks.
      if (next && !this.$store.getters["userCenter/isAdmin"]) this.$store.dispatch("idea/markRead", next.id);
      if (!this.isGuest && next && next.id === previous?.id && next.contentVersion > previous.contentVersion) {
        this.$store.dispatch("notifications/pushToast", { kind: "warning", title: this.$t("ideas.changedMeanwhile") });
      }
    },
  },
  methods: {
    refresh() {
      return this.$store.dispatch("idea/fetchIdea", this.$route.params.id);
    },
    async load() {
      this.loading = true;
      this.$store.commit("idea/setCurrent", null);
      await this.refresh();
      this.loading = false;
    },
    reply(text) {
      return this.$store.dispatch("idea/reply", { id: this.idea.id, text });
    },
    decide(decision) {
      return this.$store.dispatch("idea/decide", {
        id: this.idea.id,
        payload: decisionPayload(decision, this.idea),
      });
    },
  },
  created() {
    this.load();
  },
};
</script>
