<template>
  <q-card class="card column bg-white radius-20 shadow-1 q-pa-lg">
    <div class="row no-wrap justify-between">
      <div class="col">
        <IdeaStatusChip :status="idea.status" />
        <h3 class="title font-20 text-weight-bold q-mt-sm q-mb-none">{{ idea.title }}</h3>
      </div>
      <img v-if="idea.image" :src="fileUrl(idea.image)" alt="" class="image radius-10 q-ml-md" />
    </div>
    <p class="excerpt font-16 q-mt-md q-mb-none">{{ idea.excerpt }}</p>
    <p v-if="idea.reopened" class="font-14 text-blue-grey-10 q-mt-md q-mb-none">
      <q-icon name="edit" size="18px" class="q-mr-xs" />
      {{ $t(`ideas.reopened.${idea.reopened.decision}`, { date: formatDate(idea.reopened.at) }) }}
    </p>
    <div class="footer row items-end justify-between q-pt-md">
      <div class="col-12 col-sm font-16">
        <div class="text-weight-bold">{{ idea.ownerName }}</div>
        <div>{{ placeAndDate }}</div>
      </div>
      <q-btn unelevated no-caps color="primary" class="radius-6" :to="`/ideas/${idea.id}`"
        :label="$t('ideas.readAndAnswer')" :aria-label="`${$t('ideas.readAndAnswer')}: ${idea.title}`" />
    </div>
  </q-card>
</template>

<script>
import IdeaStatusChip from "components/ideas/IdeaStatusChip.vue";
import { formatDate } from "src/utils/ideaDates";
import { fileUrl, placeAndDate } from "src/utils/ideas";

export default {
  name: "IdeaCard",
  components: { IdeaStatusChip },
  props: {
    idea: { type: Object, required: true },
  },
  computed: {
    placeAndDate() {
      return placeAndDate(this.idea, this.$i18n.locale);
    },
  },
  methods: {
    fileUrl,
    formatDate(value) {
      return formatDate(value, this.$i18n.locale);
    },
  },
};
</script>

<style lang="sass" scoped>
.card
  height: 100%

.title
  line-height: 1.3
  overflow-wrap: anywhere

.image
  width: 136px
  height: 102px
  object-fit: cover

.excerpt
  display: -webkit-box
  -webkit-box-orient: vertical
  -webkit-line-clamp: 4
  overflow: hidden
  overflow-wrap: anywhere

.footer
  margin-top: auto
  gap: 12px
</style>
