<template>
  <q-card tag="article" class="bg-white radius-20 shadow-1 q-pa-lg font-16">
    <div v-if="showState" class="q-mb-sm"><IdeaStatusChip :status="idea.status" /></div>
    <div class="row items-start justify-between head q-mb-sm">
      <h2 class="title heading font-24 text-weight-bold q-my-none">{{ idea.title }}</h2>
      <IdeaEditButton v-if="isGuest && !preview && !collapsible" :idea="idea" />
    </div>
    <p v-if="isGuest && !preview" class="q-mb-none">
      {{ $t("ideas.submittedOn") }} {{ formatDate(idea.createdAt) }}{{ editedText }}
    </p>
    <template v-if="!isGuest">
      <i18n :path="idea.location ? 'ideas.submittedLine' : 'ideas.submittedLineNoPlace'" tag="p" class="q-mb-sm">
        <template v-slot:name><strong>{{ idea.ownerName }}</strong></template>
        <template v-slot:place>{{ idea.location.title }}</template>
        <template v-slot:date>{{ formatDate(idea.createdAt) }}{{ editedText }}</template>
      </i18n>
      <p v-if="!idea.contact" class="q-mb-none">{{ $t(`ideas.guestState.${idea.guestState}`, { name: idea.ownerName }) }}</p>
      <div v-else class="row contact">
        <a v-if="idea.contact.phone" class="text-blue" :href="`tel:${idea.contact.phone}`">
          <q-icon name="phone" size="20px" class="q-mr-sm" />{{ idea.contact.phone }}
        </a>
        <span v-else class="text-grey-7">{{ $t("ideas.noPhone") }}</span>
        <a v-if="idea.contact.email" class="text-blue" :href="`mailto:${idea.contact.email}`">
          <q-icon name="email" size="20px" class="q-mr-sm" />{{ idea.contact.email }}
        </a>
      </div>
    </template>
    <div v-if="collapsible" class="column q-mt-md buttons">
      <q-btn outline no-caps color="primary" class="radius-6" :icon-right="expanded ? 'expand_less' : 'expand_more'"
        :aria-expanded="String(expanded)" :label="$t(expanded ? 'ideas.hideDescription' : 'ideas.showDescription')"
        @click="expanded = !expanded" />
      <IdeaEditButton :idea="idea" />
    </div>

    <div v-show="!collapsible || expanded">
      <section v-for="{ field, label } in texts" :key="field">
        <h3 class="heading font-18 text-weight-bold text-blue">{{ $t(label) }}</h3>
        <p class="user-text q-mb-none">{{ idea[field] }}</p>
      </section>

      <section v-if="has.financialPlan">
        <h3 class="heading font-18 text-weight-bold text-blue">{{ $t("newProjectIdeaForm.financialPlan") }}</h3>
        <p v-if="idea.financialPlan.description" class="user-text q-mb-sm">{{ idea.financialPlan.description }}</p>
        <div v-for="row in rows" :key="row.title" class="amount row justify-between" :class="{ 'text-weight-bold': row.isTotal }">
          <span>{{ row.title }}</span>
          <span>{{ row.value || "0,00" }} €</span>
        </div>
      </section>

      <section v-if="has.timeline">
        <h3 class="heading font-18 text-weight-bold text-blue">{{ $t("newProjectIdeaForm.timeline") }}</h3>
        <p class="user-text q-mb-none">{{ idea.timeline }}</p>
      </section>

      <section v-if="has.uploads">
        <h3 class="heading font-18 text-weight-bold text-blue">{{ $t("ideas.imagesAndDocuments") }}</h3>
        <p v-if="idea.uploadDescription" class="user-text q-mb-sm">{{ idea.uploadDescription }}</p>
        <div v-if="idea.media.length" class="images">
          <figure v-for="image in idea.media" :key="image.id" class="q-ma-none">
            <a :href="fileUrl(image)" target="_blank" rel="noopener noreferrer">
              <img :src="fileUrl(image)" :alt="image.name" class="image radius-10" />
            </a>
            <figcaption class="font-14 text-blue-grey-10 file-name">{{ image.name }}</figcaption>
          </figure>
        </div>
        <div v-if="idea.files.length" class="row contact q-mt-md">
          <a v-for="file in idea.files" :key="file.id" class="text-blue file-name" :href="fileUrl(file)" target="_blank"
            rel="noopener noreferrer">
            <q-icon name="description" size="20px" class="q-mr-sm" />{{ file.name }}
          </a>
        </div>
      </section>

      <section v-if="has.links">
        <h3 class="heading font-18 text-weight-bold text-blue">{{ $t("newProjectIdeaForm.links") }}</h3>
        <div v-for="(link, index) in links" :key="index" class="file-name">
          <template v-if="link.title">{{ link.title }}: </template>
          <a :href="link.url" target="_blank" rel="noopener noreferrer nofollow" class="text-blue">{{ link.url }}</a>
        </div>
      </section>

      <section v-if="isGuest">
        <h3 class="heading font-18 text-weight-bold text-blue">{{ $t("ideas.yourContact") }}</h3>
        <p class="q-mb-xs">{{ ownContact.nameAndPlace }}</p>
        <div class="row contact">
          <span><q-icon name="phone" size="20px" class="q-mr-sm" />{{ ownContact.phone || $t("ideas.noPhone") }}</span>
          <span class="file-name"><q-icon name="email" size="20px" class="q-mr-sm" />{{ ownContact.email }}</span>
        </div>
      </section>

      <template v-if="missing.length">
        <q-separator class="q-mt-lg q-mb-md" />
        <p class="text-blue-grey-10 q-mb-none">{{ $t("ideas.notFilled") }} {{ missing.join(", ") }}</p>
      </template>
    </div>
  </q-card>
</template>

<script>
import IdeaEditButton from "components/ideas/IdeaEditButton.vue";
import IdeaStatusChip from "components/ideas/IdeaStatusChip.vue";
import { formatDate } from "src/utils/ideaDates";
import { fileUrl, isEmptyPlan, lastEdit, planRows, safeUrl } from "src/utils/ideas";

const TEXTS = [
  { field: "startingCondition", label: "projectComponents.contentDetailsView.tabs.Ausgangssituation" },
  { field: "goals", label: "projectComponents.contentDetailsView.tabs.Projektziele" },
  { field: "content", label: "projectComponents.contentDetailsView.tabs.Projektinhalt" },
  { field: "valuesAndBenefits", label: "projectComponents.contentDetailsView.tabs.Nutzen/Wirkung" },
];
const OPTIONAL = {
  financialPlan: "newProjectIdeaForm.financialPlan",
  timeline: "newProjectIdeaForm.timeline",
  uploads: "ideas.imagesAndDocuments",
  links: "newProjectIdeaForm.links",
};

export default {
  name: "IdeaDescription",
  components: { IdeaEditButton, IdeaStatusChip },
  props: {
    idea: { type: Object, required: true },
    isGuest: { type: Boolean, default: false },
    showState: { type: Boolean, default: false },
    // Not sent yet: no dates.
    preview: { type: Boolean, default: false },
    // The texts are behind a button.
    collapsible: { type: Boolean, default: false },
  },
  data() {
    return { expanded: false };
  },
  computed: {
    texts: () => TEXTS,
    editedText() {
      const edit = lastEdit(this.idea.messages);
      return edit ? `, ${this.$t("ideas.editedOn", { date: this.formatDate(edit.createdAt) })}` : "";
    },
    // Guests see their own profile; the server sends no contact block to them.
    ownContact() {
      const { user, userDetails } = this.$store.state.userCenter.user || {};
      const place = this.idea.location || userDetails?.assignedLocation;
      return {
        nameAndPlace: [userDetails?.fullName || user?.username, place?.title].filter(Boolean).join(", "),
        phone: userDetails?.phone,
        email: user?.email,
      };
    },
    rows() {
      return planRows(this.idea.financialPlan);
    },
    links() {
      return this.idea.links.map(({ title, link }) => ({ title, url: safeUrl(link) })).filter(({ url }) => url);
    },
    has() {
      const { financialPlan, timeline, uploadDescription, media, files } = this.idea;
      return {
        financialPlan: !isEmptyPlan(financialPlan),
        timeline: Boolean(timeline),
        uploads: Boolean(uploadDescription || media.length || files.length),
        links: this.links.length > 0,
      };
    },
    missing() {
      return Object.keys(OPTIONAL).filter((key) => !this.has[key]).map((key) => this.$t(OPTIONAL[key]));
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
section
  margin-top: 24px

.heading
  line-height: 1.3
  overflow-wrap: anywhere

h3.heading
  margin: 0 0 4px

.user-text
  white-space: pre-line
  overflow-wrap: anywhere

.head
  gap: 8px

.title
  flex: 1 1 240px

.buttons
  gap: 8px

.contact
  gap: 4px 28px

.file-name
  overflow-wrap: anywhere

.amount
  padding: 6px 0

.amount:not(:last-child)
  border-bottom: 1px solid rgba(0, 0, 0, 0.12)

.images
  display: grid
  grid-template-columns: repeat(2, minmax(0, 1fr))
  gap: 16px

.image
  display: block
  width: 100%
  aspect-ratio: 4 / 3
  object-fit: cover
</style>
