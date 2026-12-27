<template>
  <q-page class="q-mt-lg bg-blue-1" :class="$q.screen.gt.sm ? 'q-mx-md' : 'q-mx-sm'">
    <div v-if="loading" class="text-center q-pa-xl">
      <q-spinner color="primary" size="3em" />
    </div>
    <p v-else-if="!form" class="text-center q-pa-xl">{{ $t("ideas.notFound") }}</p>
    <p v-else-if="isClosed" class="text-center q-pa-xl">{{ $t("ideas.disabledHint") }}</p>
    <template v-else>
      <q-toolbar class="bg-blue text-white shadow-2 radius-top-20">
        <q-tabs value="idea" shrink stretch active-color="yellow" content-class="custom-borders" inline-label>
          <q-tab name="idea" :label="$t(isEditing ? 'ideas.editIdea' : 'ideas.newIdea')" />
        </q-tabs>
      </q-toolbar>
      <q-stepper :value="step" header-nav animated color="primary" class="shadow-2"
        :class="{ 'radius-bottom-20': $q.screen.gt.xs }" @input="goTo">
        <q-step v-for="{ name, title, icon } in steps" :key="name" :name="name" :icon="icon" active-color="yellow"
          :title="$q.screen.gt.xs ? $t(title) : ''" :done="name === 'describe' && step === 'review'"
          :header-nav="!saving" />
      </q-stepper>
      <div v-if="$q.screen.xs"
        class="bg-white text-center text-caption text-primary q-py-xs q-px-md radius-bottom-20 shadow-2">
        {{ $t(steps.find(({ name }) => name === step).title) }}
      </div>

      <q-banner v-if="reopens" rounded class="bg-orange-1 q-mt-md">{{ $t("ideas.reopenHint") }}</q-banner>

      <div v-show="step === 'describe'">
        <ProjectGeneralInfo ref="general" variant="idea" current-tab="project">
          <p class="text-grey-7 q-pb-md">
            {{ $t("ideas.detailsNotice") }}
            <template v-if="!hasPhone">
              {{ $t("ideas.phoneMissing") }}
              <router-link to="/user/settings">{{ $t("ideas.toProfile") }}</router-link>
            </template>
          </p>
        </ProjectGeneralInfo>
        <ProjectContentDetails ref="details" variant="idea" current-tab="project" class="q-my-md"
          @files-rejected="warn('ideas.fileRejected')" />
        <p class="text-grey-7 q-px-md">{{ $t("ideas.requiredHint") }}</p>
      </div>
      <div v-if="step === 'review'" class="q-mt-md">
        <p class="q-px-md">{{ $t(isEditing ? "ideas.reviewEditHint" : "ideas.reviewHint") }}</p>
        <IdeaDescription is-guest preview :idea="preview" />
      </div>

      <q-card class="shadow-1 radius-20 bg-white q-pa-lg q-mt-lg q-mb-xl">
        <q-btn v-if="step === 'describe'" no-caps size="16px" color="primary" class="text-white q-px-xl q-py-sm full-width"
          :label="$t('ideas.next')" @click="goTo('review')" />
        <template v-else>
          <q-btn no-caps size="16px" color="primary" class="text-white q-px-xl q-py-sm full-width" :loading="saving"
            :label="$t(isEditing ? 'ideas.save' : 'ideas.submit')" @click="submit" />
          <q-btn flat no-caps color="primary" class="q-mt-sm full-width" icon="edit" :disable="saving"
            :label="$t('ideas.change')" @click="goTo('describe')" />
        </template>
      </q-card>
    </template>
    <IdeaConfirm v-model="asking" :title="$t('ideas.leaveForm')" :text="$t('ideas.leaveFormHint')"
      :confirm-label="$t('ideas.leave')" :cancel-label="$t('ideas.keepWriting')" @confirm="leave" />
  </q-page>
</template>

<script>
import IdeaConfirm from "components/ideas/IdeaConfirm.vue";
import IdeaDescription from "components/ideas/IdeaDescription.vue";
import ProjectContentDetails from "components/projects/create/ProjectContentDetails.vue";
import ProjectGeneralInfo from "components/projects/create/ProjectGeneralInfo.vue";
import { emptyIdeaForm, formSnapshot, fromProjectForm, ideaToForm, safeUrl, toProjectForm } from "src/utils/ideas";

const MAX_FILES = 10;

export default {
  name: "IdeaForm",
  components: { IdeaConfirm, IdeaDescription, ProjectContentDetails, ProjectGeneralInfo },
  data() {
    return {
      form: null,
      step: "describe",
      preview: null,
      previewUrls: [],
      loading: false,
      saving: false,
      reopens: false,
      // Decided once: the form must not close under someone writing.
      isClosed: false,
      savedState: null,
      asking: false,
      nextPath: null,
      steps: [
        { name: "describe", title: "ideas.stepDescribe", icon: "description" },
        { name: "review", title: "ideas.stepReview", icon: "send" },
      ],
    };
  },
  computed: {
    isEditing() {
      return Boolean(this.$route.params.id);
    },
    hasPhone() {
      return Boolean(this.$store.state.userCenter.user?.userDetails?.phone);
    },
  },
  methods: {
    fillFields() {
      const project = toProjectForm(this.form);
      this.$refs.general.setData({ title: project.title });
      this.$refs.details.setData(project);
    },
    readFields() {
      const { title } = this.$refs.general.getCurrentFormData();
      const content = this.$refs.details.getCurrentFormData();
      Object.assign(this.form, fromProjectForm({ ...content, title }));
    },
    hasChanges() {
      if (!this.savedState || !this.$refs.details) return false;
      this.readFields();
      return formSnapshot(this.form) !== this.savedState;
    },
    leave() {
      this.savedState = null;
      this.$router.push(this.nextPath);
    },
    warn(key) {
      this.$store.dispatch("notifications/pushToast", { kind: "negative", title: this.$t(key) });
      return false;
    },
    async isComplete() {
      this.readFields();
      const { form } = this;
      const { details } = this.$refs;
      const hasDetails = await details.validateForm();
      const hasTitle = await this.$refs.general.validateForm();
      if (!hasTitle || !hasDetails) return this.warn("ideas.missingDetails");
      if (form.links.some(({ title, link }) => !title || !safeUrl(link))) {
        details.switchToTab("Links");
        return this.warn("ideas.invalidLink");
      }
      const fileCount = [form.media, form.files, form.newMedia, form.newFiles].reduce((sum, list) => sum + (list || []).length, 0);
      if (fileCount > MAX_FILES) {
        details.switchToTab("Uploads");
        return this.warn("ideas.tooManyFiles");
      }
      return true;
    },
    async goTo(step) {
      if (step === this.step || (step === "review" && !(await this.isComplete()))) return;
      if (step === "review") this.buildPreview();
      this.step = step;
      window.scrollTo(0, 0);
    },
    buildPreview() {
      this.releasePreview();
      const { form } = this;
      const added = (files) =>
        (files || []).map((file, index) => {
          const url = URL.createObjectURL(file);
          this.previewUrls.push(url);
          return { id: `new-${index}`, name: file.name, url };
        });
      this.preview = {
        ...form,
        media: [...form.media, ...added(form.newMedia)],
        files: [...form.files, ...added(form.newFiles)],
      };
    },
    releasePreview() {
      this.previewUrls.forEach((url) => URL.revokeObjectURL(url));
      this.previewUrls = [];
    },
    async submit() {
      if (this.saving) return;
      this.saving = true;
      const { form } = this;
      const saved = await (this.isEditing
        ? this.$store.dispatch("idea/updateIdea", { id: this.$route.params.id, form })
        : this.$store.dispatch("idea/createIdea", form));
      this.saving = false;
      if (!saved) return;
      this.savedState = null;
      this.$router.replace(`/ideas/${saved.id}`);
    },
  },
  beforeRouteLeave(to, from, next) {
    const isSignedIn = this.$store.getters["userCenter/isSignedIn"];
    if (!isSignedIn || !this.hasChanges()) return next();
    this.nextPath = to.fullPath;
    this.asking = true;
    return next(false);
  },
  async created() {
    this.loading = true;
    if (this.isEditing) {
      const idea = await this.$store.dispatch("idea/fetchIdea", this.$route.params.id);
      if (idea) {
        this.form = ideaToForm(idea);
        this.reopens = idea.status !== "open";
      }
    } else {
      await this.$store.dispatch("idea/fetchSummary");
      this.form = emptyIdeaForm();
      this.isClosed = !this.$store.getters["idea/summary"].enabled;
    }
    this.loading = false;
    await this.$nextTick();
    if (!this.$refs.details) return;
    this.fillFields();
    await this.$nextTick();
    this.readFields();
    this.savedState = formSnapshot(this.form);
  },
  beforeDestroy() {
    this.releasePreview();
  },
};
</script>

<style lang="scss" src="../../css/application-process.scss"></style>
