<template>
  <q-card class="shadow-1 radius-20">
    <q-expansion-item class="shadow-1 overflow-hidden radius-20" :label="$t(
      'projectContent.projectDescription')" header-class="bg-white text-black" v-model="expanded">
      <q-form @validation-error="scrollToInvalidElement" ref="contentDetailsForm">
        <q-tabs v-model="tab" dense class="text-grey" active-color="primary" indicator-color="primary" align="justify"
          narrow-indicator>
          <q-tab v-for="tab in tabs" :key="tab.name" :name="tab.name"
            :label="isRequired(tab.name) ? `${$t(tab.label)} *` : $t(tab.label)"
            :alert="showMissing && missingTabs.includes(tab.name) ? 'red' : false" />
        </q-tabs>

        <q-separator />

        <q-tab-panels v-model="tab" animated>
          <q-tab-panel name="Ausgangssituation">
            <h4 class="font-16 text-blue-grey-10 q-mb-none q-mt-none">
              {{ $t('projectComponents.contentDetails.startingConditionDescription') }}
            </h4>
            <div class="col-12 col-md-8">
              <q-input ref="startingCondition" outlined type="textarea" rows="10" class="no-shadow input-radius-6" :placeholder="$t('projectIdeaPlaceholder.descripeProjectStartingCondition')
                " v-model="localForm.details.startingCondition" :rules="[(val) => !!val || $t('Required')]" />
            </div>
          </q-tab-panel>

          <q-tab-panel name="Projektziele">
            <q-input ref="goals" outlined type="textarea" rows="10" class="no-shadow input-radius-6"
              :placeholder="$t('projectIdeaPlaceholder.describeProjectGoals')" v-model="localForm.details.goals"
              :rules="[(val) => !!val || $t('Required')]" />
          </q-tab-panel>

          <q-tab-panel name="Projektinhalt">
            <q-input ref="content" outlined type="textarea" rows="10" class="no-shadow input-radius-6"
              :placeholder="$t('projectIdeaPlaceholder.descripeProject')" v-model="localForm.details.content"
              :rules="[(val) => !!val || $t('Required')]" />
          </q-tab-panel>

          <q-tab-panel name="Nutzen/Wirkung">
            <q-input ref="valuesAndBenefits" outlined type="textarea" rows="10" class="no-shadow input-radius-6"
              :placeholder="$t('newProjectIdeaForm.projectValue&Benefits')"
              v-model="localForm.details.valuesAndBenefits" :rules="[(val) => !!val || $t('Required')]" />
          </q-tab-panel>

          <q-tab-panel name="Finanzplan">

            <div class="row">
              <div class="col-8 q-pr-sm">
                <h4 class="font-16 text-blue-grey-10 q-mb-none q-mt-none">
                  {{ $t('projectComponents.contentDetails.financingOverview') }}
                </h4>
                <q-input outlined type="textarea" rows="14" class="no-shadow input-radius-6"
                  :placeholder="$t('newProjectIdeaForm.financialPlan')" v-model="localForm.financialPlan.description" />
              </div>
              <div class="col-4">
                <h4 class="font-16 text-blue-grey-10 q-mb-none q-mt-none">
                  {{ $t('projectComponents.contentDetails.financialPlanTitle') }}
                </h4>
                <q-input v-for="(plan, index) in localForm.financialPlan.costAndFinance" :key="index" outlined
                  class="no-shadow input-radius-6 q-mb-md" :label="plan.title" v-model="plan.value" v-money="money"
                  suffix="€" />
              </div>
            </div>

          </q-tab-panel>

          <q-tab-panel name="Zeitplan">

            <h4 class="font-16 text-blue-grey-10 q-mb-none q-mt-none">
              {{ $t('projectComponents.contentDetails.timelineTitle') }}
            </h4>

            <q-input outlined type="textarea" rows="10" class="no-shadow input-radius-6"
              :placeholder="$t('projectIdeaPlaceholder.describeProjectTimeline')"
              v-model="localForm.details.timeline" />

          </q-tab-panel>

          <q-tab-panel name="Uploads">

            <div class="row justify-between">

              <div class="col-12 q-mb-md">
                <h4 class="font-16 text-blue-grey-10 q-mb-none q-mt-none">
                  {{ $t('projectComponents.contentDetails.documentationTitle') }}
                </h4>

                <q-input outlined type="textarea" rows="10" class="no-shadow input-radius-6"
                  :placeholder="$t('projectIdeaPlaceholder.describeProjectDocumentation')"
                  v-model="localForm.details.uploadDescription" />

              </div>

              <div class="col-12">
                <p v-if="isIdea" class="text-grey-7">{{ $t("ideas.fileLimits") }}</p>
                <div class="row q-col-gutter-md">
                  <div class="col-12 col-md-6">
                    <q-file flat v-model="localForm.media" class="uploadInput input-radius-6 text-white"
                      label-color="white" dark bg-color="primary" :label="!!localForm.media && localForm.media.length > 0
                        ? $t('Add Images')
                        : $t('Select Images')
                        " multiple display-value="" append v-bind="uploadLimits.media" @rejected="$emit('files-rejected')">
                      <template v-slot:prepend>
                        <q-icon color="white" class="on-right" name="upload" />
                      </template>
                    </q-file>
                    <div class="q-mt-sm" v-if="localForm.media && localForm.media.length > 0">
                      <div class="q-col-gutter-x-sm row radius-6 shadow-1 q-mt-sm items-center q-pa-sm"
                        v-for="(image, index) in localForm.media" :key="index">
                        <div class="col-auto">
                          <q-avatar rounded size="48px">
                            <q-img :ratio="1" contain :src="imgPreview(image).url" />
                          </q-avatar>
                        </div>
                        <div class="col-8">
                          <q-item-label class="ellipsis" caption>{{
                            imgPreview(image).name
                            }}</q-item-label>
                        </div>
                        <div class="col-auto text-right">
                          <q-btn icon="delete" @click.prevent.stop="removeImg(index)" size="sm" round text-color="red"
                            dense>
                          </q-btn>
                        </div>
                        <div v-if="!isIdea" class="col-12 q-mt-sm">
                          <q-btn :label="!!imgPreview(image).caption
                            ? $t('Edit Caption')
                            : $t('Add Caption')
                            " @click.prevent.stop="addCaption(image, index)" text-color="primary" dense
                            class="radius-6" no-caps flat>
                          </q-btn>
                        </div>
                      </div>
                    </div>
                  </div>
                  <div class="col-12 col-md-6">
                    <q-file flat v-model="localForm.files" class="uploadInput input-radius-6 text-white"
                      label-color="white" dark bg-color="primary" :label="!!localForm.files && localForm.files.length > 0
                        ? $t('Add Files')
                        : $t('Select Files')
                        " multiple display-value="" append v-bind="uploadLimits.files" @rejected="$emit('files-rejected')">
                      <template v-slot:prepend>
                        <q-icon color="white" class="on-right" name="upload" />
                      </template>
                    </q-file>
                    <div class="q-mt-sm" v-if="localForm.files && localForm.files.length > 0">
                      <q-item class="radius-6" v-for="(file, index) in localForm.files" :key="index" clickable>
                        <q-item-section side>
                          <q-avatar rounded size="48px">
                            <small>{{ imgPreview(file).name.split(".")[1] }}</small>
                          </q-avatar>
                        </q-item-section>
                        <q-item-section>
                          <q-item-label class="ellipsis" caption>{{
                            imgPreview(file).name
                            }}</q-item-label>
                        </q-item-section>
                        <q-item-section side>
                          <q-btn icon="delete" @click.prevent.stop="removeFile(index)" size="sm" round text-color="red"
                            dense>
                          </q-btn>
                        </q-item-section>
                      </q-item>
                    </div>
                  </div>
                </div>
              </div>
              <ImageDialog :imageIndex="imageIndex" :image="image" type="project" :document="!!project ? project : null"
                :dialogState="imageDialog" @update="(imageDialog = false), (imageIndex = null), (image = null)"
                @add-caption="updateCaption" />
            </div>
          </q-tab-panel>

          <q-tab-panel name="Links">

            <q-tab-panel name="Links">
              <Links :editing="!!localForm.links ? localForm.links : []" @update:link="updateLinks" />
            </q-tab-panel>

          </q-tab-panel>

        </q-tab-panels>
      </q-form>
    </q-expansion-item>
  </q-card>
</template>

<script>
import ImageDialog from "components/ImageDialog.vue";
import Links from "components/projects/create/Links.vue";
import { scroll } from "quasar";
import { VMoney } from "v-money";
import { missingDetails } from "src/utils/ideas";
const { getScrollTarget, setScrollPosition } = scroll;

const TAB_OF_FIELD = {
  startingCondition: "Ausgangssituation",
  goals: "Projektziele",
  content: "Projektinhalt",
  valuesAndBenefits: "Nutzen/Wirkung",
  financialPlan: "Finanzplan",
  timeline: "Zeitplan",
  uploadDescription: "Uploads",
  links: "Links"
};

const MAX_IDEA_FILE_SIZE = 10 * 1024 * 1024;
const IDEA_UPLOAD_LIMITS = {
  media: { accept: ".jpg,.jpeg,.png,.webp", maxFileSize: MAX_IDEA_FILE_SIZE },
  files: { accept: ".pdf,.doc,.docx,.xls,.xlsx,.odt,.ods", maxFileSize: MAX_IDEA_FILE_SIZE }
};

export default {
  name: "ProjectContentDetails",
  directives: {
    money: VMoney
  },
  emits: ['open-document-preview', 'update:form-data', 'switch-to-tab', 'files-rejected'],
  props: {
    // "idea": the short version for project ideas of guests.
    variant: {
      type: String,
      default: "project"
    },
    project: {
      type: Object,
      default: () => ({})
    },
    currentTab: {
      type: String,
      default: null,
      required: true
    },
    formData: {
      type: Object,
      default: () => ({})
    }
  },
  data() {
    return {
      tab: "Ausgangssituation",
      showMissing: false,
      money: {
        thousands: ".",
        decimal: ",",
        suffix: "",
        precision: 2,
        masked: false
      },
      tabs: [
        { name: "Ausgangssituation", label: "newProjectIdeaForm.projectStartingCondition" },
        { name: "Projektziele", label: "newProjectIdeaForm.projectGoals" },
        { name: "Projektinhalt", label: "newProjectIdeaForm.projectContent" },
        { name: "Nutzen/Wirkung", label: "newProjectIdeaForm.projectValue&Benefits" },
        { name: "Finanzplan", label: "newProjectIdeaForm.financialPlan" },
        { name: "Zeitplan", label: "newProjectIdeaForm.timeline" },
        { name: "Uploads", label: "newProjectIdeaForm.uploads" },
        { name: "Links", label: "newProjectIdeaForm.links" },
      ],
      expanded: this.currentTab === "project",
      imageIndex: null,
      image: null,
      imageDialog: false,
      // Local form data that syncs with parent
      localForm: {
        details: {
          startingCondition: "",
          content: "",
          goals: "",
          valuesAndBenefits: "",
          timeline: "",
          uploadDescription: "",
        },
        financialPlan: {
          description: "",
          costAndFinance: [
            { title: this.$t('ProjectDashboard.totalInvestment'), value: "" },
            { title: this.$t('ProjectDashboard.grants'), value: "" },
            { title: this.$t('ProjectDashboard.ownFunds'), value: "" },
            { title: this.$t('ProjectDashboard.thirdPartyFunds'), value: "" }
          ]
        },
        links: [],
        media: null,
        files: null,
      },
      taxonomySuggestTimeout: null,
    };
  },
  components: {
    ImageDialog,
    Links
  },
  computed: {
    isIdea() {
      return this.variant === "idea";
    },
    uploadLimits() {
      return this.isIdea ? IDEA_UPLOAD_LIMITS : { media: {}, files: {} };
    },
    missingTabs() {
      return missingDetails(this.localForm.details).map((field) => TAB_OF_FIELD[field]);
    },
    appUrl() {
      return process.env.VUE_APP_MAIN_URL;
    },
  },
  watch: {
    currentTab(newTab) {
      this.expanded = newTab === "project";
    },
    "localForm.details.content"(val) {
      clearTimeout(this.taxonomySuggestTimeout);
      if (this.isIdea || !val || val.length < 30) return;
      this.taxonomySuggestTimeout = setTimeout(() => {
        this.$store.dispatch("ai/suggestTaxonomy", { content: val });
      }, 1500);
    },
  },
  beforeDestroy() {
    clearTimeout(this.taxonomySuggestTimeout);
  },
  methods: {
    emitFormData() {
      this.$emit('update:form-data', this.localForm);
    },
    getCurrentFormData() {
      // Method to be called by parent to get current form data
      return this.localForm;
    },
    updateLinks(links) {
      this.localForm.links = links;
    },
    switchToTab(tabName) {
      this.tab = tabName;
      // Also expand the component if it's collapsed
      this.expanded = true;
    },
    isRequired(tabName) {
      return this.isIdea && missingDetails({}).some((field) => TAB_OF_FIELD[field] === tabName);
    },
    // Only the open tab is in the page, so the form alone would miss texts in the others.
    async validateAllTexts() {
      this.showMissing = true;
      if (!this.missingTabs.length) return true;
      const missing = missingDetails(this.localForm.details);
      const field = missing.find((name) => TAB_OF_FIELD[name] === this.tab) || missing[0];
      this.switchToTab(TAB_OF_FIELD[field]);
      await this.$nextTick();
      this.$refs[field].validate();
      return false;
    },
    async validateForm() {
      if (this.isIdea) return this.validateAllTexts();
      if (this.$refs.contentDetailsForm) {
        const isValid = await this.$refs.contentDetailsForm.validate();

        if (!isValid) {
          // Find which tab has the validation error and switch to it
          const validationComponents = this.$refs.contentDetailsForm.getValidationComponents();

          // Find the first invalid field and switch to its tab
          for (const component of validationComponents) {
            if (component.validate && !component.validate()) {
              // Try to determine which field this is based on v-model or other attributes
              const vModel = component.$attrs?.['v-model'] || component.$vnode?.data?.model?.expression;

              if (vModel) {
                // Extract field name from v-model (e.g., "localForm.details.startingCondition" -> "startingCondition")
                const fieldName = vModel.split('.').pop();
                const targetTab = TAB_OF_FIELD[fieldName];

                if (targetTab) {
                  this.switchToTab(targetTab);
                  break;
                }
              }
            }
          }
        }

        return isValid;
      }
      return false;
    },
    scrollToInvalidElement(ref) {
      const el = ref.$el;
      const target = getScrollTarget(el);
      const offset = el.offsetTop - 100; // Add some offset for better visibility
      const duration = 500;
      setScrollPosition(target, offset, duration);
    },
    updateCaption(value, index) {
      if (this.localForm.media && this.localForm.media[index]) {
        this.localForm.media[index].caption = value;
      }
    },
    addCaption(image, index) {
      this.imageDialog = true;
      this.imageIndex = index;
      this.image = image;
    },
    imgPreview(val) {
      return {
        url: !!val.id ? `${this.appUrl}${val.url}` : URL.createObjectURL(val),
        name: val.name,
        caption: val.caption,
      };
    },
    removeImg(index) {
      if (this.localForm.media) {
        this.localForm.media.splice(index, 1);
      }
    },
    removeFile(index) {
      if (this.localForm.files) {
        this.localForm.files.splice(index, 1);
      }
    },
    formatLinkUrl(link) {
      const linkParts = link.split('://');
      if (linkParts[0].substring(0, 5) === 'https') {
        return link;
      } else if (linkParts[0].substring(0, 4) === 'http') {
        return link;
      } else {
        return `http://${link}`;
      }
    },
    async handleOpenDocumentPreview(file) {
      this.$emit('open-document-preview', file);
    },
    setData(formData) {
      const { startingCondition,
        content,
        goals,
        valuesAndBenefits,
        timeline,
        uploadDescription } = formData.details;

      this.localForm = {
        details: {
          startingCondition: startingCondition || "",
          content: content || "",
          goals: goals || "",
          valuesAndBenefits: valuesAndBenefits || "",
          timeline: timeline || "",
          uploadDescription: uploadDescription || "",
        },
        financialPlan: formData.financialPlan || {
          description: "",
          costAndFinance: [
            { title: this.$t('ProjectDashboard.totalInvestment'), value: "" },
            { title: this.$t('ProjectDashboard.grants'), value: "" },
            { title: this.$t('ProjectDashboard.ownFunds'), value: "" },
            { title: this.$t('ProjectDashboard.thirdPartyFunds'), value: "" }
          ]
        },
        links: formData.links || [],
        media: formData.media || null,
        files: formData.files || null,
      }
    },
  }
};
</script>

<style lang="scss" scoped>
.text-block {
  white-space: pre-line;
}
</style>
