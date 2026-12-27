<template>
  <q-page class="q-my-lg" :class="$q.screen.gt.sm ? 'q-mx-xl' : 'q-mx-sm'">
    <GuestIdeas v-if="isGuest" />
    <IdeaInbox v-else />
  </q-page>
</template>

<script>
import GuestIdeas from "components/ideas/GuestIdeas.vue";
import IdeaInbox from "components/ideas/IdeaInbox.vue";

export default {
  name: "Ideas",
  components: { GuestIdeas, IdeaInbox },
  computed: {
    isGuest() {
      return this.$store.getters["userCenter/isGuest"];
    },
  },
  created() {
    this.$store.dispatch("idea/fetchSummary");
  },
};
</script>
