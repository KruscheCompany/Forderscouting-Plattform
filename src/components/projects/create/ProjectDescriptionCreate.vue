<template>
  <div>
    <!-- Project General Information -->
    <ProjectGeneralInfo ref="generalInfoRef" :current-tab="currentTab" :form-data="form"
      @update:form-data="updateGeneralInfo"
      @update:selected-municipality="selectedMunicipality = $event"
      @update:owner-user="ownerUser = $event" />

    <!-- Project Content Details -->
    <ProjectContentDetails ref="contentDetailsRef" class="q-my-md" :current-tab="currentTab" :form-data="form"
      @update:form-data="updateContentDetails" />

    <!-- Categories, Tags & Investive/Non-Investive -->
    <ProjectCategorizationCreate ref="categorizationRef" :current-tab="currentTab" :form-data="form"
      @update:form-data="updateCategorization" />

    <!-- Warning Dialog for Starting Condition Changes -->
    <StartingConditionWarningDialog :modelValue="showWarningDialog" :loading="isLoading"
      @confirm="proceedWithSubmission" @cancel="cancelSubmission" />
  </div>
</template>

<script>
import ProjectGeneralInfo from 'src/components/projects/create/ProjectGeneralInfo.vue';
import ProjectContentDetails from 'src/components/projects/create/ProjectContentDetails.vue';
import ProjectCategorizationCreate from 'src/components/projects/create/ProjectCategorizationCreate.vue';
import StartingConditionWarningDialog from 'src/components/dialogs/StartingConditionWarningDialog.vue';
import { scroll } from "quasar";

const { getScrollTarget, setScrollPosition } = scroll;

export default {
  name: "ProjectDescriptionCreate",
  emits: ['project-created'],
  components: {
    ProjectGeneralInfo,
    ProjectContentDetails,
    ProjectCategorizationCreate,
    StartingConditionWarningDialog
  },
  props: {
    currentTab: {
      type: String,
      default: "project"
    }
  },
  data() {
    return {
      isLoading: false,
      editing: true,
      showWarningDialog: false,
      originalStartingCondition: "", // Store original value for comparison
      startingConditionReset: false, // Track if starting condition was reset via warning dialog
      // Combined form data structure
      form: {
        title: "",
        visibility: "",
        info: {
          location: "",
        },
        details: {
          startingCondition: "",
          content: "",
          goals: "",
          valuesAndBenefits: "",
          investive: true,
          nonInvestive: false,
          timeline: "",
          uploadsDescription: "",
        },
        financialPlan: {
          description: "",
          costAndFinance: [
            { title: "Gesamtinvestition", value: "" },
            { title: "Fördermittel", value: "" },
            { title: "Eigenmittel", value: "" },
            { title: "Drittmittel", value: "" }
          ]
        },
        editors: [],
        categories: [],
        tags: [],
        links: [],
        media: null,
        files: null,
      },
      selectedMunicipality: null,
      ownerUser: null,
      resetSteps: [
        { name: 'project', title: 'Project Description', icon: 'description', done: true },
        { name: 'fundingCheck', title: 'Funding Check', icon: 'monetization_on', done: false },
        { name: 'qAndA', title: 'Open Questions', icon: 'help_outline', done: false },
        { name: 'aptitude', title: 'Aptitude', icon: 'check_circle', done: false },
        { name: 'decision', title: 'Basic decision', icon: 'gavel', done: false }
      ]
    };
  },
  computed: {
    isDistrictRole() {
      return this.$store.getters["userCenter/isDistrictRole"];
    },
    project() {
      return this.$store.getters["project/getProject"];
    },
    userDetails() {
      return (
        this.$store.state.userCenter.user && this.$store.state.userCenter.user.userDetails
      );
    },
    user() {
      return this.$store.state.userCenter.user.user;
    },
  },
  methods: {
    targetMunicipalityId() {
      if (this.selectedMunicipality) return this.selectedMunicipality;
      if (this.editing) return this.project.municipality?.id || null;
      // A district role picked the Landkreis itself; ignore any stray municipality on the profile.
      if (this.isDistrictRole) return null;
      return this.userDetails.municipality?.id || null;
    },
    updateGeneralInfo(data) {
      this.form = { ...this.form, ...data, details: { ...this.form.details, ...data.details } };
    },
    updateContentDetails(data) {
      this.form = { ...this.form, ...data, details: { ...this.form.details, ...data.details } };
    },
    updateCategorization(data) {
      this.form = { ...this.form, ...data, details: { ...this.form.details, ...data.details } };
    },
    async getGeneralInfoData() {
      // Get the current localForm data from ProjectGeneralInfo component
      if (this.$refs.generalInfoRef && typeof this.$refs.generalInfoRef.getCurrentFormData === 'function') {
        return this.$refs.generalInfoRef.getCurrentFormData();
      }
      return {};
    },
    async getContentDetailsData() {
      // Get the current form data from ProjectContentDetails component
      if (this.$refs.contentDetailsRef && typeof this.$refs.contentDetailsRef.getCurrentFormData === 'function') {
        return await this.$refs.contentDetailsRef.getCurrentFormData();
      }
      return {};
    },
    async getCategorizationData() {
      // Get the current form data from ProjectCategorizationCreate component
      if (this.$refs.categorizationRef && typeof this.$refs.categorizationRef.getCurrentFormData === 'function') {
        return this.$refs.categorizationRef.getCurrentFormData();
      }
      return {};
    },
    async validateForm() {
      const [generalInfoValid, contentDetailsValid, categorizationValid] = await Promise.all([
        this.$refs.generalInfoRef.validateForm(),
        this.$refs.contentDetailsRef.validateForm(),
        this.$refs.categorizationRef.validateForm()
      ]);

      if (!generalInfoValid) {
        this.scrollToInvalidElement(this.$refs.generalInfoRef);
      } else if (!contentDetailsValid) {
        this.scrollToInvalidElement(this.$refs.contentDetailsRef);
      } else if (!categorizationValid) {
        this.scrollToInvalidElement(this.$refs.categorizationRef);
      }

      return generalInfoValid && contentDetailsValid && categorizationValid;
    },
    scrollToInvalidElement(ref) {
      const el = ref.$el;
      const target = getScrollTarget(el);
      const offset = el.offsetTop - 100;
      const duration = 500;
      setScrollPosition(target, offset, duration);
    },
    async checkOptionalParameters() {
      if (!this.project) {
        // Clean up any deprecated fields that might exist
        const deprecatedFields = ['plannedStart', 'plannedEnd', 'fundingGuideline', 'municipality', 'estimatedCosts'];
        deprecatedFields.forEach(field => {
          if (this.form.hasOwnProperty(field)) {
            delete this.form[field];
          }
        });

        const deprecatedInfoFields = ['contactName', 'phone', 'email', 'streetNo', 'postalCode'];
        deprecatedInfoFields.forEach(field => {
          if (this.form.info && this.form.info.hasOwnProperty(field)) {
            delete this.form.info[field];
          }
        });

        const deprecatedDetailsFields = ['partner', 'status'];
        deprecatedDetailsFields.forEach(field => {
          if (this.form.details && this.form.details.hasOwnProperty(field)) {
            delete this.form.details[field];
          }
        });
      }
    },
    async submitProject(steps) {
      this.isLoading = true;

      try {
        // Get the latest data from child components before validation/submission
        const generalInfoData = await this.getGeneralInfoData();
        const contentDetailsData = await this.getContentDetailsData();
        const categorizationData = await this.getCategorizationData();

        // Merge the latest data from child components
        this.form = {
          ...this.form,
          ...generalInfoData,
          ...contentDetailsData,
          ...categorizationData,
          details: {
            ...this.form.details,
            ...generalInfoData.details,
            ...contentDetailsData.details,
            ...categorizationData.details,
          },
          fundingCheckSteps: steps
        };

        // Check if we're editing and starting condition has changed
        if (this.editing && this.hasStartingConditionChanged(contentDetailsData)) {
          this.showWarningDialog = true;
          this.isLoading = false;
          return; // Exit early, will continue in proceedWithSubmission
        }

        // Continue with normal submission
        await this.performSubmission();

      } catch (error) {
        this.handleSubmissionError(error);
      }
    },

    hasStartingConditionChanged(contentDetailsData) {
      const currentStartingCondition = contentDetailsData?.details?.startingCondition || "";
      return this.originalStartingCondition !== currentStartingCondition;
    },

    async proceedWithSubmission() {
      try {
        this.isLoading = true;
        this.showWarningDialog = false;
        this.startingConditionReset = true;

        if (this.project?.id) {
          const resetSucceeded = await this.$store.dispatch('project/resetVorpruefungTickets', {
            projectId: this.project.id
          });
          if (!resetSucceeded) {
            this.startingConditionReset = false;
            this.isLoading = false;
            return;
          }
        }

        // Reset funding match and open questions, and reset the relevant steps
        this.form = {
          ...this.form,
          fundingMatches: null,
          questions: null,
          fundingCheckSteps: this.getResetSteps(),
        };
        this.form.details.investive = JSON.parse(JSON.stringify(this.form.details.investive));
        this.form.details.nonInvestive = JSON.parse(JSON.stringify(this.form.details.nonInvestive));

        await this.performSubmission();
      } catch (error) {
        this.handleSubmissionError(error);
      }
    },

    getResetSteps() {
      const currentSteps = this.project?.fundingCheckSteps || this.resetSteps;

      return currentSteps.map(step => {
        if (['fundingCheck', 'qAndA', 'aptitude'].includes(step.name)) {
          return { ...step, done: false, inProgress: false };
        }
        return { ...step, inProgress: false };
      });
    },

    cancelSubmission() {
      this.isLoading = false;
      this.showWarningDialog = false;
    },

    async performSubmission() {
      // Validate both forms
      const isValid = await this.validateForm();

      if (isValid) {
        // All validations passed, prepare data for submission
        await this.checkOptionalParameters();

        // Tags not yet created in the backend (id: null, from an AI suggestion) are only
        // created now - at save/publish time - not the moment they're selected in the form.
        this.form.tags = await this.$store.dispatch("tag/resolvePendingTags", this.form.tags);

        const { archived, ...loadedProject } = this.editing ? this.project || {} : {};
        const projectData = {
          ...loadedProject,
          ...this.form,
          published: true,
          details: {
            ...(this.editing ? this.project.details : {}),
            ...this.form.details,
          },
          info: {
            ...(this.editing ? this.project.info : {}),
            ...this.form.info,
            ...(this.editing
              ? {}
              : {
                  contactName: this.userDetails.fullName,
                  phone: this.userDetails.phone,
                  email: this.user.email,
                  streetNo: this.userDetails.streetNo,
                  postalCode: this.userDetails.postalCode,
                }),
          },
          municipality: this.targetMunicipalityId(),
          owner: (this.user && this.user.id) || null,
          ...(!this.editing && this.ownerUser && { ownerUser: this.ownerUser }),
        };

        // Submit to store
        let res;
        if (this.editing) {
          res = await this.$store.dispatch("project/editProjectIdea", {
            id: this.project.id,
            projectData
          });
        } else {
          res = await this.$store.dispatch("project/createNewProjectIdea", {
            projectData,
          });
        }
        // The store has already shown the error.
        if (!res) return;
        const projectId = res.data && res.data.id;

        if (this.startingConditionReset) {
          await this.$store.dispatch('project/updateLocalProjectState', {
            data: { fundingCheckSteps: projectData.fundingCheckSteps }
          });
        }

        // Check if the response indicates success
        if (res && res.data && projectId) {
          // Handle success (redirect, show notification, etc.)
          this.$store.dispatch("notifications/pushToast", { kind: "positive", title: this.$t('Project successfully created') });

          // Emit event to parent with project data
          this.$emit('project-created', {
            id: projectId,
            projectData: projectData,
            hasStartingConditionChanged: this.startingConditionReset
          });

        } else if (this.editing) {
          // For editing, success might not return data but still be successful
          this.$store.dispatch("notifications/pushToast", { kind: "positive", title: this.$t('Project successfully updated') });

          // Emit event to parent with project data
          this.$emit('project-created', {
            id: projectId,
            projectData: projectData,
            hasStartingConditionChanged: this.startingConditionReset
          });
        } else {
          // Unexpected response format
          throw new Error('Unexpected response from server');
        }


      } else {
        // Validation failed, scroll to first invalid element
        if (this.$refs.generalInfoRef && !await this.$refs.generalInfoRef.validateForm()) {
          this.scrollToInvalidElement(this.$refs.generalInfoRef);
        } else if (this.$refs.contentDetailsRef && !await this.$refs.contentDetailsRef.validateForm()) {
          this.scrollToInvalidElement(this.$refs.contentDetailsRef);
        }

        // Show notification about validation errors
        this.$store.dispatch("notifications/pushToast", { kind: "negative", title: this.$t('Please fix the highlighted errors before submitting') });
      }

      this.startingConditionReset = false;
      this.isLoading = false;
    },

    handleSubmissionError(error) {
      console.error('Error submitting project:', error);

      // Handle different types of errors
      let errorMessage = this.$t('Error creating project');

      if (error.response) {
        const status = error.response.status;
        const data = error.response.data;

        if (status === 400) {
          errorMessage = data.message || this.$t('Invalid project data. Please check your inputs.');
        } else if (status === 401) {
          errorMessage = this.$t('You are not authorized to create projects.');
        } else if (status === 403) {
          errorMessage = this.$t('You do not have permission to create projects.');
        } else if (status === 422) {
          errorMessage = data.message || this.$t('Validation failed. Please check your inputs.');
        } else if (status >= 500) {
          errorMessage = this.$t('Server error. Please try again later.');
        } else {
          errorMessage = data.message || this.$t('Error creating project');
        }
      } else if (error.request) {
        errorMessage = this.$t('Network error. Please check your connection.');
      } else {
        errorMessage = error.message || this.$t('Error creating project');
      }

      this.$store.dispatch("notifications/pushToast", { kind: "negative", title: errorMessage });

      this.isLoading = false;
    },

    async setData() {
      if (this.project) {
        this.editing = true;
        // Store original starting condition for comparison
        this.originalStartingCondition = this.project?.details?.startingCondition || "";

        this.form = {
          ...this.form,
          ...JSON.parse(
            JSON.stringify({
              ...this.project,
            })
          ),
        };
        this.$refs.generalInfoRef.setData(this.form);
        this.$refs.contentDetailsRef.setData(this.form);
        this.$refs.categorizationRef.setData(this.form);
      } else {
        // New project mode
        this.editing = false;
        this.originalStartingCondition = "";
      }
    },
  },
  mounted() {
    this.setData();
  },
  beforeDestroy() {
    this.$q.loading.hide();
  },
};
</script>

<style lang="scss" scoped>
.text-block {
  white-space: pre-line;
}

.disabledClass {
  .q-field__inner .q-field__control input {
    color: black;
    opacity: 1 !important;
  }

  .q-field__inner .q-field__control:before {
    border-color: $primary;
  }
}

.toggleGap {
  gap: 15px;

  >button {
    border-radius: 10px !important;
    border: 1px solid $yellow;
  }
}
</style>
