<template>
  <q-btn outline no-caps color="primary" icon="edit" class="radius-6" :label="$t('ideas.editIdea')" @click="edit">
    <IdeaConfirm v-model="asking" :title="$t('ideas.editAgain')" :text="$t('ideas.editAgainHint')"
      :confirm-label="$t('ideas.editIdea')" @confirm="open" />
  </q-btn>
</template>

<script>
import IdeaConfirm from "components/ideas/IdeaConfirm.vue";

export default {
  name: "IdeaEditButton",
  components: { IdeaConfirm },
  props: {
    idea: { type: Object, required: true },
  },
  data() {
    return { asking: false };
  },
  methods: {
    edit() {
      if (this.idea.status === "open") this.open();
      else this.asking = true;
    },
    open() {
      this.$router.push(`/ideas/${this.idea.id}/edit`);
    },
  },
};
</script>
