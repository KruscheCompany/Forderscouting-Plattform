<template>
  <q-expansion-item class="shadow-1 overflow-hidden radius-20 col-12 q-mt-md bg-white" :label="$t(
    'projectContent.generalInformation')" header-class="bg-white text-black" v-model="expanded">
    <q-form @validation-error="scrollToInvalidElement" ref="newProjectIdeaForm" class="q-gutter-lg q-px-md ">
      <div class="row items-baseline">
        <div class="col-12 col-md-3 col-lg-2 col-xl-2">
          <p class="font-16 no-margin">
            {{ $t("newProjectIdeaForm.projectName") }}<template v-if="isIdea"> *</template>
          </p>
        </div>
        <div class="col-12 col-md-9 col-lg-10 col-xl-10">
          <q-input outlined dense class="no-shadow input-radius-6" :placeholder="$t('projectIdeaPlaceholder.title')"
            v-model="localForm.title" :maxlength="isIdea ? 200 : undefined" :rules="[(val) => !!val || $t('Required')]" />
        </div>
      </div>
      <div class="row items-center">
        <div class="col-12 col-md-3 col-lg-2 col-xl-2">
          <p class="font-16 no-margin">
            {{ $t("newProjectIdeaForm.contactPerson") }}
          </p>
        </div>
        <div class="col-12 col-md-9 col-lg-10 col-xl-10">
          <div class="row q-col-gutter-md">
            <div class="col-12 col-md-6">
              <q-input outlined dense class="no-shadow input-radius-6 disabledClass"
                :placeholder="$t('projectIdeaPlaceholder.nameSurname')" :value="!!project
                  ? localForm.info.contactName
                  : !!userDetails && userDetails.fullName
                  " disable />
            </div>
            <div class="col-12 col-md-6" v-if="(isAdmin && !isDistrictLevelProject) || needsMunicipalityPicker">
              <q-select outlined dense use-input hide-selected fill-input input-debounce="0"
                class="no-shadow input-radius-6" v-model="selectedMunicipality"
                :options="filteredMunicipalityOptions" option-value="id" option-label="title" emit-value map-options
                :rules="[(val) => !!val || $t('Required')]"
                :placeholder="$t('projectComponents.generalInfo.municipalityPlaceholder')"
                @filter="filterMunicipalities" @input="onMunicipalityInput">
                <template v-slot:no-option>
                  <q-item>
                    <q-item-section class="text-grey">{{ $t("No results") }}</q-item-section>
                  </q-item>
                </template>
              </q-select>
            </div>
            <div class="col-12 col-md-6" v-else>
              <q-input outlined dense disable class="no-shadow input-radius-6 disabledClass"
                :placeholder="$t('projectComponents.generalInfo.municipalityPlaceholder')" :value="levelTitle"
                :rules="[]" />
            </div>
            <div class="col-12 col-md-6" v-if="needsOwner">
              <OwnerSelect :municipality-id="selectedMunicipality" :value="ownerUser"
                @input="setOwnerUser" />
            </div>
          </div>
        </div>
      </div>
      <div class="row items-baseline">
        <div class="col-12 col-md-3 col-lg-2 col-xl-2">
          <p class="font-16 no-margin">
            {{ $t("newProjectIdeaForm.contactDetails") }}
          </p>
        </div>
        <div class="col-12 col-md-9 col-lg-10 col-xl-10">
          <div class="row q-col-gutter-x-md" :class="$q.screen.gt.sm ? 'q-col-gutter-y-lg' : 'q-col-gutter-y-md'">
            <div v-if="!isIdea" class="col-12 col-md-6">
              <q-input outlined dense class="no-shadow input-radius-6 disabledClass"
                :placeholder="$t('projectIdeaPlaceholder.streetNr')" :value="!!project
                  ? localForm.info.streetNo
                  : !!userDetails && userDetails.streetNo
                  " disable />
            </div>
            <div v-if="!isIdea" class="col-12 col-md-6">
              <q-input outlined dense class="no-shadow input-radius-6 disabledClass"
                :placeholder="$t('projectIdeaPlaceholder.postalCity/place')" :value="!!project
                  ? localForm.info.postalCode
                  : !!userDetails && userDetails.postalCode
                  " disable />
            </div>
            <div class="col-12 col-md-6">
              <q-input outlined dense class="no-shadow input-radius-6 disabledClass"
                :placeholder="$t('projectIdeaPlaceholder.telephone')" :value="!!project ? localForm.info.phone : !!userDetails && userDetails.phone
                  " disable />
            </div>
            <div class="col-12 col-md-6">
              <q-input outlined dense class="no-shadow input-radius-6 disabledClass"
                :placeholder="$t('projectIdeaPlaceholder.email')"
                :value="!!project ? localForm.info.email : !!user && user.email" disable />
            </div>
            <div v-if="!isIdea" class="col-12">
              <LocationSelect :currentLocation="localForm.location"
                :parentMunicipalityId="ownMunicipalityId"
                :rules="[(val) => !!(val && val.id) || $t('Required')]"
                @update:location="updateLocation" />
            </div>
          </div>
        </div>
      </div>
      <div v-if="!isIdea" class="row items-center">
        <div class="col-12 col-md-3 col-lg-2 col-xl-2" style="height: -webkit-fill-available;">
          <p class="font-16 no-margin">
            {{ $t("newProjectIdeaForm.inviteEditors") }}
          </p>
        </div>
        <div class="col-12 col-md-9 col-lg-10 col-xl-10">
          <UserSelect :editing="editingEditors" @update:user="updateEditors" />
        </div>
      </div>
      <div v-if="!isIdea" class="row items-baseline">
        <div class="col-12 col-md-3 col-lg-2 col-xl-2">
          <p class="font-16 no-margin">
            {{ $t("newProjectIdeaForm.visibility") }}
          </p>
        </div>
        <div class="col-12 col-md-9 col-lg-10 col-xl-10">
          <q-select outlined dense v-model="localForm.visibility" :options="visibilityOptions" emit-value
            :rules="[(val) => !!val || $t('Required')]" class="no-shadow input-radius-6"
            options-selected-class="text-primary">
            <template v-slot:selected>
              <template v-if="localForm.visibility">
                {{
                  localForm.visibility === "all users"
                    ? $t("visibility.allUsers")
                    : localForm.visibility === "listed only"
                      ? $t("visibility.listedOnly")
                      : ""
                }}
              </template>
              <template v-else>
                <span class="text-grey">
                  {{ $t("select") }}
                </span>
              </template>
            </template>
          </q-select>
          <p class="font-16 q-mt-none q-mb-md text-grey">
            {{
              localForm.visibility === "all users"
                ? $t("visibility.docAllUsers")
                : localForm.visibility === "listed only"
                  ? $t("visibility.docListedOnly")
                  : ""
            }}
          </p>
        </div>
      </div>
      <slot />
    </q-form>
  </q-expansion-item>
</template>

<script>
import UserSelect from "components/user/UserSelect.vue";
import LocationSelect from "components/hierarchy/LocationSelect.vue";
import OwnerSelect from "components/projects/create/OwnerSelect.vue";
import { isDistrictLevelProject, locationParentId } from "components/projects/create/projectLevel";
import { scroll } from "quasar";
const { getScrollTarget, setScrollPosition } = scroll;
const DISTRICT_LEVEL = "landkreis";
export default {
  name: "ProjectGeneralInfo",
  emits: ['update:form-data', 'update:selected-municipality', 'update:owner-user'],
  components: {
    UserSelect,
    LocationSelect,
    OwnerSelect,
  },
  props: {
    // "idea": the short version for project ideas of guests.
    variant: {
      type: String,
      default: "project"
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
      expanded: this.currentTab === "project",
      localForm: {
        title: "",
        visibility: "",
        info: {
          contactName: "",
          phone: "",
          email: "",
          location: "",
          streetNo: "",
          postalCode: "",
        },
        location: null,
        municipality: "",
        editors: [],
      },
      isLoading: false,
      dataLoaded: true,
      // For district roles also DISTRICT_LEVEL: a project of the Landkreis itself.
      selectedMunicipality: null,
      ownerUser: null,
      municipalityFilter: "",
    };
  },
  computed: {
    isIdea() {
      return this.variant === "idea";
    },
    project() {
      // The store may still hold a project opened earlier.
      if (this.isIdea) return null;
      return this.$store.getters["project/getProject"];
    },
    isDistrictLevelProject() {
      return isDistrictLevelProject(this.project);
    },
    needsMunicipalityPicker() {
      return !this.project && this.isDistrictRole && !!this.userDetails?.landkreis;
    },
    isAdmin() {
      return this.$store.getters["userCenter/isAdmin"];
    },
    isDistrictRole() {
      return this.$store.getters["userCenter/isDistrictRole"];
    },
    isDistrictLevel() {
      return this.selectedMunicipality === DISTRICT_LEVEL;
    },
    needsOwner() {
      return this.needsMunicipalityPicker && !!this.selectedMunicipality && !this.isDistrictLevel;
    },
    municipalityOptions() {
      if (this.isAdmin) return this.$store.state.municipality.municipalitiesSimplified;
      const landkreis = this.userDetails?.landkreis;
      if (!landkreis) return [];
      const municipalities = [...(landkreis.municipalities || [])].sort((a, b) => a.title.localeCompare(b.title));
      return [
        { id: DISTRICT_LEVEL, title: `${landkreis.title} (${this.$t("projectCreate.districtProject")})` },
        ...municipalities,
      ];
    },
    levelTitle() {
      if (this.isIdea) return this.userDetails?.assignedLocation?.title || "";
      if (this.project) return this.project.municipality?.title || this.project.landkreis?.title || "";
      return this.userDetails?.municipality?.title || "";
    },
    filteredMunicipalityOptions() {
      const needle = this.municipalityFilter.toLowerCase();
      return needle
        ? this.municipalityOptions.filter((m) => m.title.toLowerCase().includes(needle))
        : this.municipalityOptions;
    },
    ownMunicipalityId() {
      return locationParentId({
        project: this.project,
        picked: this.isDistrictLevel ? null : this.selectedMunicipality,
        userDetails: this.userDetails,
        isAdmin: this.isAdmin,
        isDistrictRole: this.isDistrictRole,
      });
    },

    // Stable computed properties for child component props
    editingEditors() {
      return this.project?.editors || [];
    },

    userDetails() {
      return (
        this.$store.state.userCenter.user && this.$store.state.userCenter.user.userDetails
      );
    },
    user() {
      return this.$store.state.userCenter.user.user;
    },
    visibilityOptions() {
      return [
        { label: this.$t("visibility.allUsers"), value: "all users" },
        { label: this.$t("visibility.listedOnly"), value: "listed only" },
      ];
    },
  },
  watch: {
    currentTab(newTab) {
      this.expanded = newTab === "project";
    },
  },
  methods: {
    getCurrentFormData() {
      // Method to be called by parent to get current form data
      return this.localForm;
    },
    setSelectedMunicipality(id) {
      this.selectedMunicipality = id;
      this.$emit("update:selected-municipality", id === DISTRICT_LEVEL ? null : id);
      if (!this.needsOwner) this.setOwnerUser(null);
    },
    setOwnerUser(id) {
      this.ownerUser = id;
      this.$emit("update:owner-user", id);
    },
    onMunicipalityInput(id) {
      this.setSelectedMunicipality(id);
      this.updateLocation(null);
    },
    filterMunicipalities(val, update) {
      update(() => {
        this.municipalityFilter = val;
      });
    },
    updateLocation(location) {
      this.localForm.location = location;
      this.localForm.info.location = location?.title || "";
    },
    updateEditors(editors) {
      this.localForm.editors = editors;
    },
    async validateForm() {
      if (this.$refs.newProjectIdeaForm) {
        return await this.$refs.newProjectIdeaForm.validate();
      }
      return false;
    },
    scrollToInvalidElement(ref) {
      const el = ref.$el;
      const target = getScrollTarget(el);
      const offset = el.offsetTop;
      const duration = 500;
      setScrollPosition(target, offset, duration);
    },
    setData(formData) {
      this.localForm = {
        title: formData.title || "",
        visibility: formData.visibility || "",
        info: {
          contactName: formData.info?.contactName || "",
          phone: formData.info?.phone || "",
          email: formData.info?.email || "",
          location: formData.info?.location || "",
          streetNo: formData.info?.streetNo || "",
          postalCode: formData.info?.postalCode || "",
        },
        location:
          formData.location ||
          (formData.info?.location ? { id: null, title: formData.info.location } : null),
        municipality: formData.municipality || "",
        editors: formData.editors || [],
      };
      if (this.isAdmin) this.setSelectedMunicipality(formData.municipality?.id || null);
    }
  },
  mounted() {
    if (!this.isAdmin) return;
    if (!this.municipalityOptions.length) {
      this.$store.dispatch("municipality/getSimplifiedMunicipalities");
    }
    if (!this.project && this.userDetails?.municipality?.id) {
      this.setSelectedMunicipality(this.userDetails.municipality.id);
    }
  },
}
</script>

<style lang="scss" scoped></style>
