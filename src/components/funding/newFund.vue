<template>
  <q-page :class="$q.screen.gt.sm ? 'q-mx-xl' : 'q-mx-sm'" class="q-mt-lg">
    <div v-if="dataLoaded">
      <p class="text-center font-36 text-weight-regular q-my-lg ppeditorial">
        {{ $t("myData.fundings") }}
      </p>
      <div class="bg-white radius-20 q-py-lg" :class="{ 'q-px-md': $q.screen.gt.sm }">
        <q-form @validation-error="scrollToInvalidElement" ref="newFundingForm" class="q-gutter-lg q-px-md q-mb-md">
          <div class="row items-baseline">
            <div class="col-12 col-md-3">
              <p class="font-16 no-margin">
                {{ $t("projectContent.fundingGuidelines") }}
              </p>
            </div>
            <div class="col-12 col-md-9">
              <q-input outlined dense class="no-shadow input-radius-6" :placeholder="$t('official title')"
                v-model="form.title" :rules="[val => !!val || $t('Required')]" />
            </div>
          </div>
          <div class="row items-baseline">
            <div class="col-12 col-md-3">
              <p class="font-16 no-margin">
                {{ $t("funding provider") }}
              </p>
            </div>
            <div class="col-12 col-md-9">
              <div class="row q-col-gutter-x-md">
                <div class="col-12">
                  <q-input outlined dense class="no-shadow input-radius-6" :placeholder="$t('funding provider')"
                    v-model="form.provider" :rules="[val => !!val || $t('Required')]" />
                </div>
              </div>
            </div>
          </div>
          <div class="row items-baseline">
            <div class="col-12 col-md-3">
              <p class="font-16 no-margin">
                {{ $t("Contact person") }}
              </p>
            </div>
            <div class="col-12 col-md-9">
              <div class="row q-col-gutter-x-md q-col-gutter-y-lg">
                <div class="col-6">
                  <q-input outlined dense class="no-shadow input-radius-6"
                    :placeholder="$t('projectIdeaPlaceholder.firstName')" v-model="form.info.contactFirstName" />
                </div>
                <div class="col-6">
                  <q-input outlined dense class="no-shadow input-radius-6"
                    :placeholder="$t('projectIdeaPlaceholder.lastName')" v-model="form.info.contactLastName" />
                </div>
              </div>
            </div>
          </div>
          <div class="row items-baseline">
            <div class="col-12 col-md-3">
              <p class="font-16 no-margin">
                {{ $t("Contact Details (optional)") }}
              </p>
            </div>
            <div class="col-12 col-md-9">
              <div class="row q-col-gutter-x-md q-col-gutter-y-lg">
                <div class="col-6">
                  <q-input outlined dense class="no-shadow input-radius-6"
                    :placeholder="$t('projectIdeaPlaceholder.streetNr')" v-model="form.info.streetNo" />
                </div>
                <div class="col-6">
                  <q-input outlined dense class="no-shadow input-radius-6"
                    :placeholder="$t('projectIdeaPlaceholder.postalCity/place')" v-model="form.info.postalCode" />
                </div>
                <div class="col-6">
                  <q-input outlined dense class="no-shadow input-radius-6"
                    :placeholder="$t('projectIdeaPlaceholder.telephone')" v-model="form.info.phone" />
                </div>
                <div class="col-6">
                  <q-input outlined dense class="no-shadow input-radius-6"
                    :placeholder="$t('projectIdeaPlaceholder.email')" v-model="form.info.email" />
                </div>
                <!-- Location field hidden - can be re-enabled if needed -->
                <!-- <div class="col-12">
                  <MunicipalityCities :currentMunicipality="form.info.location"
                    @update:city="form.info.location = $event" />
                </div> -->
              </div>
            </div>
          </div>
          <div class="row items-center">
            <div class="col-12 col-md-3">
              <p class="font-16 no-margin">
                {{ $t("federalStates.selectFederalStates") }}
              </p>
            </div>
            <div class="col-12 col-md-9">
              <div class="row justify-end q-mb-xs">
                <q-btn flat dense no-caps size="sm" color="primary" class="q-px-sm"
                  :icon="isAllSelected('federalStates', federalStatesList) ? 'mdi-checkbox-multiple-marked' : 'mdi-checkbox-multiple-blank-outline'"
                  :label="isAllSelected('federalStates', federalStatesList) ? $t('Clear All') : $t('Select All')"
                  :disable="federalStatesList.length === 0"
                  @click="toggleSelectAll('federalStates', federalStatesList)" />
              </div>
              <q-select outlined dense v-model="form.federalStates" multiple use-chips :options="federalStatesList"
                @input="pruneTargets"
                option-label="title" class="no-shadow input-radius-6"
                :placeholder="$t('federalStates.selectFederalStates')"
                :rules="[val => (val && val.length > 0) || $t('Required')]" options-selected-class="text-primary">
              </q-select>
            </div>
          </div>
          <div class="row items-center">
            <div class="col-12 col-md-3">
              <p class="font-16 no-margin">
                {{ $t("fundingSource.fieldLabel") }}
              </p>
            </div>
            <div class="col-12 col-md-9">
              <q-select outlined dense v-model="form.fundingSources" multiple use-chips :options="fundingSourcesList"
                option-label="title" option-value="id" class="no-shadow input-radius-6"
                :placeholder="$t('fundingSource.select')" options-selected-class="text-primary" />
            </div>
          </div>
          <div class="row items-center">
            <div class="col-12 col-md-3">
              <p class="font-16 no-margin">
                {{ $t("Select Rural Districts") }}
              </p>
            </div>
            <div class="col-12 col-md-9">
              <div class="row justify-end q-mb-xs">
                <q-btn flat dense no-caps size="sm" color="primary" class="q-px-sm"
                  :icon="isAllSelected('landkreise', filteredLandkreise) ? 'mdi-checkbox-multiple-marked' : 'mdi-checkbox-multiple-blank-outline'"
                  :label="isAllSelected('landkreise', filteredLandkreise) ? $t('Clear All') : $t('Select All')"
                  :disable="!form.federalStates || form.federalStates.length === 0 || filteredLandkreise.length === 0"
                  @click="toggleSelectAll('landkreise', filteredLandkreise)" />
              </div>
              <q-select outlined dense v-model="form.landkreise" multiple use-chips
                :options="filteredLandkreise" option-label="title" class="no-shadow input-radius-6"
                :placeholder="$t('Select Rural Districts')" options-selected-class="text-primary"
                :disable="!form.federalStates || form.federalStates.length === 0">
              </q-select>
            </div>
          </div>
          <div class="row items-center">
            <div class="col-12 col-md-3">
              <p class="font-16 no-margin">
                {{ $t("Select Municipalities") }}
              </p>
            </div>
            <div class="col-12 col-md-9">
              <div class="row justify-end q-mb-xs">
                <q-btn flat dense no-caps size="sm" color="primary" class="q-px-sm"
                  :icon="isAllSelected('municipalities', filteredMunicipalities) ? 'mdi-checkbox-multiple-marked' : 'mdi-checkbox-multiple-blank-outline'"
                  :label="isAllSelected('municipalities', filteredMunicipalities) ? $t('Clear All') : $t('Select All')"
                  :disable="!form.federalStates || form.federalStates.length === 0 || filteredMunicipalities.length === 0"
                  @click="toggleSelectAll('municipalities', filteredMunicipalities)" />
              </div>
              <q-select outlined dense v-model="form.municipalities" multiple use-chips
                :options="filteredMunicipalities" option-label="title" class="no-shadow input-radius-6"
                :placeholder="$t('Select Municipalities')" options-selected-class="text-primary"
                :disable="!form.federalStates || form.federalStates.length === 0">
              </q-select>
            </div>
          </div>
          <div class="row items-center">
            <div class="col-12 col-md-3">
              <p class="font-16 no-margin">
                {{ $t("Invite Editor") }}
              </p>
            </div>
            <div class="col-12 col-md-9">
              <UserSelect :editing="!!funding ? funding.editors : []" @update:user="form.editors = $event" />
            </div>
          </div>
          <div class="row items-baseline">
            <div class="col-12 col-md-3">
              <p class="font-16 no-margin">
                {{ $t("newProjectIdeaForm.visibility") }}
              </p>
            </div>
            <div class="col-12 col-md-9">
              <q-select outlined dense v-model="form.visibility" emit-value :options="visibilityOptions"
                :rules="[val => !!val || $t('Required')]" class="no-shadow input-radius-6"
                options-selected-class="text-primary">
                <template v-slot:selected>
                  <template v-if="form.visibility">
                    {{
                      form.visibility === "only for me"
                        ? $t("visibility.onlyMe")
                        : form.visibility === "all users"
                          ? $t("visibility.allUsers")
                          : form.visibility === "listed only"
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
              <p class="font-16 q-mb-none q-mt-md text-grey">
                {{
                  form.visibility === "only for me"
                    ? $t("visibility.docOnlyMe")
                    : form.visibility === "all users"
                      ? $t("visibility.docAllUsers")
                      : form.visibility === "listed only"
                        ? $t("visibility.docListedOnly")
                        : ""
                }}
              </p>
            </div>
          </div>
          <div class="row">
            <div class="col-12">
              <q-separator class="bg-blue opacity-10" />
            </div>
          </div>

          <!-- New fields section -->
          <div class="row items-baseline">
            <div class="col-12 col-md-3">
              <p class="font-16 no-margin">
                {{ $t("Funding Period") }}
              </p>
            </div>
            <div class="col-12 col-md-9">
              <div class="row q-col-gutter-x-md">
                <div class="col-6">
                  <q-input outlined dense class="no-shadow input-radius-6" :value="dateFormatter(form.plannedStart)"
                    readonly color="primary" bg-color="white"
                    :placeholder="$t('projectIdeaPlaceholder.plannedStartDate')"
                    @click="$refs.qPlannedStartDateProxy.show()" :rules="[val => !!val || $t('Required')]">
                    <template v-slot:append>
                      <q-icon name="event" color="blue-5" class="cursor-pointer">
                        <q-popup-proxy ref="qPlannedStartDateProxy" transition-show="scale" transition-hide="scale">
                          <q-date :options="plannedStartOptions" v-model="form.plannedStart" mask="YYYY-MM-DD"
                            @input="$refs.qPlannedStartDateProxy.hide()" first-day-of-week="1"
                            :locale="datepickerLocale">
                            <div class="row items-center justify-end">
                              <q-btn v-close-popup no-caps :label="$t('Close')" color="primary" flat />
                            </div>
                          </q-date>
                        </q-popup-proxy>
                      </q-icon>
                    </template>
                  </q-input>
                </div>
                <div class="col-6">
                  <q-input outlined dense class="no-shadow input-radius-6"
                    :value="form.fundingOpen ? '' : dateFormatter(form.plannedEnd)" color="primary" readonly
                    bg-color="white" :placeholder="$t('projectIdeaPlaceholder.plannedEndDate')"
                    @click="!form.fundingOpen && $refs.qPlannedEndDateProxy.show()"
                    :rules="[val => form.fundingOpen || !!form.plannedEnd || $t('Required')]"
                    :disable="form.fundingOpen">
                    <template v-slot:append>
                      <q-icon name="event" :color="form.fundingOpen ? 'grey-5' : 'blue-5'"
                        :class="form.fundingOpen ? '' : 'cursor-pointer'">
                        <q-popup-proxy v-if="!form.fundingOpen" ref="qPlannedEndDateProxy" transition-show="scale"
                          transition-hide="scale">
                          <q-date :options="plannedEndOptions" v-model="form.plannedEnd" mask="YYYY-MM-DD"
                            @input="$refs.qPlannedEndDateProxy.hide()" first-day-of-week="1" :locale="datepickerLocale">
                            <div class="row items-center justify-end">
                              <q-btn v-close-popup no-caps :label="$t('Close')" color="primary" flat />
                            </div>
                          </q-date>
                        </q-popup-proxy>
                      </q-icon>
                    </template>
                  </q-input>
                </div>
              </div>
            </div>
          </div>
          <div class="row items-center">
            <div class="col-12 col-md-3">
              <p class="font-16 no-margin">{{ $t('fundingOpen') }}</p>
            </div>
            <div class="col-12 col-md-9">
              <q-toggle v-model="form.fundingOpen" color="primary" />
            </div>
          </div>
          <div class="row items-center">
            <div class="col-12 col-md-3">
              <p class="font-16 no-margin">{{ $t('applicationEligible') }}</p>
            </div>
            <div class="col-12 col-md-9">
              <q-toggle v-model="form.applicationEligible" color="primary" />
            </div>
          </div>
          <div class="row items-baseline">
            <div class="col-12 col-md-3">
              <p class="font-16 no-margin">{{ $t('fundingCalls.label') }}</p>
            </div>
            <div class="col-12 col-md-9">
              <FundingCalls :editing="!!funding ? (funding.fundingCalls || []) : []"
                @update:fundingCalls="form.fundingCalls = $event" />
            </div>
          </div>
          <div class="row items-baseline">
            <div class="col-12 col-md-3">
              <p class="font-16 no-margin">{{ $t('additionalInfo') }}</p>
            </div>
            <div class="col-12 col-md-9">
              <q-input outlined dense type="textarea" class="no-shadow input-radius-6"
                :placeholder="$t('additionalInfo')" v-model="form.additionalInfo" autogrow />
            </div>
          </div>

          <div class="row">
            <div class="col-12">
              <q-separator class="bg-blue opacity-10" />
            </div>
          </div>

          <!-- Rates, contributions, links & uploads section -->
          <div class="row items-baseline">
            <div class="col-12 col-md-3">
              <p class="font-16 no-margin">
                {{ $t("Funding rates") }}
              </p>
            </div>
            <div class="col-12 col-md-9">
              <q-input outlined type="textarea" autogrow class="no-shadow input-radius-6"
                v-model="form.fundingRates" :rules="[]" />
            </div>
          </div>
          <div class="row items-center">
            <div class="col-12 col-md-3">
              <p class="font-16 no-margin">
                {{ $t("Own contribution") }}
              </p>
            </div>
            <div class="col-12 col-md-9">
              <q-input outlined type="textarea" autogrow class="no-shadow input-radius-6"
                v-model="form.ownContribution" :rules="[]" />
            </div>
          </div>
          <div class="row items-center">
            <div class="col-12 col-md-3">
              <p class="font-16 no-margin">
                {{ $t("Accumulability") }}
              </p>
            </div>
            <div class="col-12 col-md-9">
              <q-btn-toggle v-model="form.accumulability" spread no-caps toggle-color="yellow" padding="12px 10px"
                color="transparent" toggle-text-color="black" text-color="black" class="no-shadow toggleGap"
                :options="accumulabilityOptions" />
            </div>
          </div>
          <div class="row items-baseline">
            <div class="col-12 col-md-3">
              <p class="font-16 no-margin">
                {{ $t("Who will be funded?") }}
              </p>
            </div>
            <div class="col-12 col-md-9">
              <q-editor outlined class="no-shadow input-radius-6" v-model="form.details.willBeFunded"
                :toolbar="editorToolbar" />
            </div>
          </div>
          <div class="row items-baseline">
            <div class="col-12 col-md-3">
              <p class="font-16 no-margin">
                Links
              </p>
            </div>
            <div class="col-12 col-md-9">
              <Links :editing="!!funding ? funding.links : []" @update:link="form.links = $event" />
            </div>
          </div>
          <div class="row items-center">
            <div class="col-12 col-md-3">
              <p class="font-16 no-margin">
                Uploads
              </p>
            </div>
            <div class="col-12 col-md-9">
              <div class="row q-col-gutter-md">
                <div class="col-12">
                  <q-file flat v-model="form.files" class="uploadInput input-radius-6 text-white" label-color="white"
                    dark bg-color="primary" :label="!!form.files && form.files.length > 0
                      ? $t('Add Files')
                      : $t('Select Files')
                      " multiple display-value="" append>
                    <template v-slot:prepend>
                      <q-icon color="white" class="on-right" name="upload" />
                    </template>
                  </q-file>
                  <div class="q-mt-sm" v-if="form.files && form.files.length > 0">
                    <q-item v-for="(file, index) in form.files" :key="index" clickable>
                      <q-item-section side>
                        <q-avatar rounded size="48px">
                          <small>{{
                            imgPreview(file).name.split(".")[1]
                            }}</small>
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
          </div>
          <div class="row">
            <div class="col-12">
              <q-separator class="bg-blue opacity-10" />
            </div>
          </div>
          <div class="row items-baseline">
            <div class="col-12 col-md-3">
              <p class="font-16 no-margin">
                {{ $t("What is funded?") }}
              </p>
            </div>
            <div class="col-12 col-md-9">
              <q-editor outlined class="no-shadow input-radius-6" v-model="form.details.funded"
                :toolbar="editorToolbar" />
            </div>
          </div>

          <CategorizationCard :collapsible="false" :requiresValidation="true" :noShadow="true"
            badgeSource="fundingGoal"
            :editingCategories="!!funding ? funding.categories : []"
            :editingTags="!!funding ? funding.tags : []"
            :tagsSuggested="taxonomySuggestions && taxonomySuggestions.tags && taxonomySuggestions.tags.suggested"
            :tagsGenerated="taxonomySuggestions && taxonomySuggestions.tags && taxonomySuggestions.tags.generated"
            :loading="isLoadingTaxonomy" @update:category="form.categories = $event"
            @update:tag="form.tags = $event" />

          <div class="row">
            <div class="col-12">
              <q-separator class="bg-blue opacity-10" />
            </div>
          </div>

          <div class="row items-baseline">
            <div class="col-12 col-md-3">
              <p class="font-16 no-margin">
                {{ $t("Funding goal") }}
              </p>
            </div>
            <div class="col-12 col-md-9">
              <q-editor outlined class="no-shadow input-radius-6" v-model="form.details.goal"
                :toolbar="editorToolbar" />
            </div>
          </div>
          <div class="row items-baseline">
            <div class="col-12 col-md-3">
              <p class="font-16 no-margin">
                {{ $t("What is not funded?") }}
              </p>
            </div>
            <div class="col-12 col-md-9">
              <q-editor outlined class="no-shadow input-radius-6" v-model="form.details.notFunded"
                :toolbar="editorToolbar" />
            </div>
          </div>
          <div class="row items-baseline">
            <div class="col-12 col-md-3">
              <p class="font-16 no-margin q-pr-md">
                {{ $t("Conditions for Applicants") }}
              </p>
            </div>
            <div class="col-12 col-md-9">
              <q-editor outlined class="no-shadow input-radius-6" v-model="form.details.condition"
                :toolbar="editorToolbar" />
            </div>
          </div>
          <div class="row">
            <div class="col-12">
              <q-separator class="bg-blue opacity-10" />
            </div>
          </div>
          <div class="row items-baseline">
            <div class="col-12 col-md-3">
              <p class="font-16 no-margin">
                {{ $t("Basis for assessment") }}
              </p>
            </div>
            <div class="col-12 col-md-9">
              <q-editor outlined class="no-shadow input-radius-6" v-model="form.assessment" :toolbar="editorToolbar" />
            </div>
          </div>
          <div class="row items-center">
            <div class="col-12 col-md-3">
              <p class="font-16 no-margin">
                {{ $t("Notes to the funding period") }}
              </p>
            </div>
            <div class="col-12 col-md-9">
              <div class="row q-col-gutter-x-md">
                <div class="col-12">
                  <q-editor outlined class="no-shadow input-radius-6" v-model="form.notes" :toolbar="editorToolbar" />
                </div>
              </div>
            </div>
          </div>
          <div class="row">
            <div class="col-12">
              <q-separator class="bg-blue opacity-10" />
            </div>
          </div>
          <div class="row justify-center">
            <div class="col-5 col-md-3 q-ml-sm">
              <q-btn :label="$t('newProjectIdeaForm.publish')"
                @click="!!funding ? editFunding(true) : submitNewFunding(true)" unelevated size="16px" color="primary"
                no-caps class="radius-6 q-py-xs full-width" :loading="isLoading" />
            </div>
          </div>
        </q-form>
      </div>
    </div>
    <ImageDialog :imageIndex="imageIndex" :image="image" type="funding" :document="!!funding ? funding : null"
      :dialogState="imageDialog" @update="(imageDialog = false), (imageIndex = null), (image = null)"
      @add-caption="updateCaption" />
  </q-page>
</template>

<script>
import { scroll } from "quasar";
const { getScrollTarget, setScrollPosition } = scroll;
import { dateFormatter } from "src/boot/dateFormatter";
import UserSelect from "components/user/UserSelect.vue";
import CategorizationCard from "components/projects/create/CategorizationCard.vue";
import FundingCalls from "src/components/funding/FundingCalls.vue";
import Links from "src/components/projects/create/Links.vue";
import ImageDialog from "components/ImageDialog.vue";
import htmlSanitizer from "src/mixins/htmlSanitizer.js";
import { municipalityOptions, pruneSelection } from "src/components/funding/fundingTargets";

export default {
  name: "newFund",
  mixins: [htmlSanitizer],
  components: {
    UserSelect,
    CategorizationCard,
    FundingCalls,
    Links,
    ImageDialog
  },
  data() {
    return {
      imageIndex: null,
      image: null,
      imageDialog: false,
      form: {
        title: "",
        visibility: "",
        provider: "",
        assessment: "",
        info: {
          contactFirstName: "",
          contactLastName: "",
          phone: "",
          email: "",
          streetNo: "",
          postalCode: "",
          location: ""
        },
        details: {
          goal: "",
          funded: "",
          notFunded: "",
          willBeFunded: "",
          condition: ""
        },
        fundingRates: "",
        ownContribution: "",
        accumulability: false,
        plannedStart: "",
        plannedEnd: "",
        notes: "",
        editors: [],
        federalStates: [],
        landkreise: [],
        fundingSources: [],
        municipalities: [],
        links: [],
        categories: [],
        tags: [],
        projects: [],
        media: null,
        files: null,
        fundingsLinkedTo: [],
        fundingOpen: false,
        applicationEligible: false,
        fundingCalls: [],
        additionalInfo: ""
      },
      accumulabilityOptions: [
        { label: "Ja", value: true },
        { label: "Nein", value: false }
      ],
      isLoading: false,
      dataLoaded: true,
      taxonomySuggestTimeout: null
    };
  },
  methods: {
    isAllSelected(field, options) {
      return options.length > 0 && (this.form[field] || []).length === options.length;
    },
    toggleSelectAll(field, options) {
      this.form[field] = this.isAllSelected(field, options) ? [] : [...options];
      if (field !== "municipalities") this.pruneTargets();
    },
    pruneTargets() {
      // @input fires before v-model has written the new value back
      this.$nextTick(() => {
        const { landkreise } = this.$store.state.landkreis;
        const { municipalities } = this.$store.state.municipality;
        if (!(landkreise || []).length || !(municipalities || []).length) return;
        const pruned = pruneSelection({
          stateIds: this.form.federalStates.map(fs => fs.id),
          landkreisIds: this.form.landkreise.map(lk => lk.id),
          municipalityIds: this.form.municipalities.map(m => m.id),
          landkreise
        });
        this.form.landkreise = this.form.landkreise.filter(lk => pruned.landkreisIds.includes(lk.id));
        this.form.municipalities = this.form.municipalities.filter(m => pruned.municipalityIds.includes(m.id));
      });
    },
    updateCaption(value, index) {
      this.form.media[index].caption = value;
    },
    addCaption(image, index) {
      this.imageDialog = true;
      this.imageIndex = index;
      this.image = image;
    },
    plannedEndOptions(date) {
      if (!!this.form.plannedStart) {
        const calendarDate = date.replace(/\//g, "-");
        return calendarDate >= this.form.plannedStart;
      } else {
        return true;
      }
    },
    plannedStartOptions(date) {
      if (!!this.form.plannedEnd) {
        const calendarDate = date.replace(/\//g, "-");
        return calendarDate <= this.form.plannedEnd;
      } else {
        return true;
      }
    },
    scrollToInvalidElement(ref) {
      const el = ref.$el;
      const target = getScrollTarget(el);
      const offset = el.offsetTop;
      const duration = 500;
      setScrollPosition(target, offset, duration);
    },
    dateFormatter,
    decodeHtmlEntities(text) {
      if (!text) return text;
      const textarea = document.createElement('textarea');
      textarea.innerHTML = text;
      let decoded = textarea.value;

      // Fix orphaned <li> tags by wrapping them in <ul>
      // Match sequences of <div><li>...</li></div> or just <li> tags
      decoded = decoded.replace(/(<div>)?<li>(.*?)<\/li>(<\/div>)?/gi, '<li>$2</li>');

      // If we have <li> tags, wrap them in a <ul>
      if (decoded.includes('<li>')) {
        // Remove any wrapping divs around list items
        decoded = decoded.replace(/<div>(<li>.*?<\/li>)<\/div>/gi, '$1');
        decoded = decoded.replace(/<div><br><\/div>/gi, '');

        // Wrap all consecutive <li> tags in a <ul>
        decoded = decoded.replace(/(<li>[\s\S]*?<\/li>)/gi, function (match) {
          // Check if already wrapped
          if (!decoded.match(new RegExp('<ul[^>]*>' + match.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')))) {
            return match;
          }
          return match;
        });

        // Wrap all <li> sequences in <ul> if not already wrapped
        if (!decoded.includes('<ul>') && !decoded.includes('<ol>')) {
          decoded = decoded.replace(/(<li>[\s\S]*<\/li>)/gi, '<ul>$1</ul>');
        }
      }

      return decoded;
    },
    imgPreview(val) {
      return {
        url: !!val.id ? `${this.appUrl}${val.url}` : URL.createObjectURL(val),
        name: val.name,
        caption: val.caption
      };
    },
    removeImg(index) {
      this.form.media.splice(index, 1);
    },
    removeFile(index) {
      this.form.files.splice(index, 1);
    },
    submitNewFunding(val) {
      const published = val;
      this.$refs.newFundingForm.validate().then(async success => {
        if (success) {
          this.isLoading = true;
          await this.checkOptionalParameters();
          // Tags not yet created in the backend (id: null, from an AI suggestion) are only
          // created now - at save/publish time - not the moment they're selected in the form.
          const tags = await this.$store.dispatch("tag/resolvePendingTags", this.form.tags);
          const res = await this.$store.dispatch("funding/createNewFunding", {
            data: {
              ...this.form,
              tags,
              federalStates: this.form.federalStates.map(fs => fs.id),
              landkreise: this.form.landkreise.map(lk => lk.id),
              fundingSources: (this.form.fundingSources || []).map(source => source.id),
              municipalities: this.form.municipalities.map(m => m.id),
              published: published,
              owner: {
                id: this.user && this.user.id
              }
            }
          });
          if (res !== false) {
            console.log("RES WASN'T FALSE");
          }
          this.isLoading = false;
        } else {
          const elements = this.$refs.newFundingForm.getValidationComponents();
          elements.map(el => {
            if (el.validate) {
              el.validate();
            }
          });
        }
      });
    },
    editFunding(val) {
      const published = val;
      this.$refs.newFundingForm.validate().then(async success => {
        if (success) {
          this.isLoading = true;
          await this.checkOptionalParameters();
          // Tags not yet created in the backend (id: null, from an AI suggestion) are only
          // created now - at save/publish time - not the moment they're selected in the form.
          const tags = await this.$store.dispatch("tag/resolvePendingTags", this.form.tags);
          const res = await this.$store.dispatch("funding/editFunding", {
            data: {
              ...this.form,
              tags,
              federalStates: this.form.federalStates.map(fs => fs.id),
              landkreise: this.form.landkreise.map(lk => lk.id),
              fundingSources: (this.form.fundingSources || []).map(source => source.id),
              municipalities: this.form.municipalities.map(m => m.id),
              published: published
              // owner: {
              //   id: this.user && this.user.id
              // }
            }
          });
          this.isLoading = false;
        } else {
          const elements = this.$refs.newFundingForm.getValidationComponents();
          elements.map(el => {
            if (el.validate) {
              el.validate();
            }
          });
        }
      });
    },
    checkOptionalParameters() {
      // Clear plannedEnd when fundingOpen is true
      if (this.form.fundingOpen) {
        this.form.plannedEnd = null;
      }
      // if Editing a funding
      if (!!this.funding) {
        console.log("Editing");
        // if (this.form.accumulability === true) {
        // this.form.fundingsLinkedTo = null;
        // this.$refs.fundings.validate();
        // }
      } else {
        console.log("Creating");
        if (
          this.form.fundingsLinkedTo &&
          this.form.fundingsLinkedTo.length < 1
        ) {
          delete this.form.fundingsLinkedTo;
        } else {
          // this.$refs.fundings.validate();
        }
        if (!!this.form.projects && this.form.projects.length < 1) {
          delete this.form.projects;
        }
      }
    },
    async setData() {
      if (!!this.$route.params && this.$route.params.id) {
        this.dataLoaded = false;
        this.$q.loading.show();
        await this.$store.dispatch("funding/getSpecificFunding", {
          id: Number(this.$route.params.id)
        });

        // Decode HTML entities in editor fields
        const decodedFunding = {
          ...this.funding,
          notes: this.decodeHtmlEntities(this.funding.notes),
          assessment: this.decodeHtmlEntities(this.funding.assessment),
          details: {
            ...this.funding.details,
            goal: this.decodeHtmlEntities(this.funding.details?.goal),
            funded: this.decodeHtmlEntities(this.funding.details?.funded),
            notFunded: this.decodeHtmlEntities(this.funding.details?.notFunded),
            willBeFunded: this.decodeHtmlEntities(this.funding.details?.willBeFunded),
            condition: this.decodeHtmlEntities(this.funding.details?.condition)
          }
        };

        this.form = {
          ...this.form,
          ...decodedFunding,
          files: this.funding.files,
          media: this.funding.media,
          fundingOpen: this.funding.fundingOpen || false,
          applicationEligible: this.funding.applicationEligible || false,
          fundingCalls: this.funding.fundingCalls || [],
          additionalInfo: this.funding.additionalInfo || ""
        };
        this.$q.loading.hide();
        this.dataLoaded = true;
      }
      this.$store.dispatch("userCenter/getUsers");
      this.$store.dispatch("federalState/getFederalStates");
      this.$store.dispatch("municipality/getMunicipalities");
      this.$store.dispatch("landkreis/getLandkreise");

      if (this.form.archived && !isAdmin) {
        this.$store.dispatch("notifications/pushToast", { kind: "negative", title: this.$t("Der Zugang zu archivierten Dokumenten ist nicht möglich") });
        this.$router.go(-1);

      }
    }
  },
  computed: {
    editorToolbar() {
      return [
        ['left', 'center', 'right', 'justify'],
        ['bold', 'italic', 'strike', 'underline', 'subscript', 'superscript'],
        ['token', 'hr', 'link'],
        ['print', 'fullscreen'],
        ['quote', 'unordered', 'ordered', 'outdent', 'indent'],
        ['undo', 'redo'],
        ['viewsource'],
      ]
    },
    datepickerLocale() {
      return {
        days: [
          this.$t("Sunday"),
          this.$t("Monday"),
          this.$t("Tuesday"),
          this.$t("Wednesday"),
          this.$t("Thursday"),
          this.$t("Friday"),
          this.$t("Saturday")
        ],
        daysShort: [
          this.$t("Sun"),
          this.$t("Mon"),
          this.$t("Tue"),
          this.$t("Wed"),
          this.$t("Thu"),
          this.$t("Fri"),
          this.$t("Sat")
        ],
        months: [
          this.$t("January"),
          this.$t("February"),
          this.$t("March"),
          this.$t("April"),
          this.$t("May"),
          this.$t("June"),
          this.$t("July"),
          this.$t("August"),
          this.$t("September"),
          this.$t("October"),
          this.$t("November"),
          this.$t("December")
        ],
        monthsShort: [
          this.$t("Jan"),
          this.$t("Feb"),
          this.$t("Mar"),
          this.$t("Apr"),
          this.$t("May"),
          this.$t("Jun"),
          this.$t("Jul"),
          this.$t("Aug"),
          this.$t("Sep"),
          this.$t("Oct"),
          this.$t("Nov"),
          this.$t("Dec")
        ]
      };
    },
    visibilityOptions() {
      return [
        {
          value: "only for me",
          label: this.$t("visibility.onlyMe")
        },
        {
          value: "all users",
          label: this.$t("visibility.allUsers")
        },
        {
          value: "listed only",
          label: this.$t("visibility.listedOnly")
        }
      ];
    },
    appUrl() {
      return process.env.VUE_APP_MAIN_URL;
    },
    userDetails() {
      return (
        this.$store.state.userCenter.user &&
        this.$store.state.userCenter.user.userDetails
      );
    },
    user() {
      return this.$store.state.userCenter.user.user;
    },
    funding() {
      return (
        !!this.$route.params.id &&
        JSON.parse(JSON.stringify(this.$store.state.funding.funding))
      );
    },
    fundingSourcesList() {
      return this.$store.state.fundingSource.sources || [];
    },
    federalStatesList() {
      return Array.isArray(this.$store.state.federalState.federalStates)
        ? this.$store.state.federalState.federalStates
        : [];
    },
    filteredMunicipalities() {
      const selectedMunicipalities = this.form.municipalities || [];
      if (!this.form.federalStates || this.form.federalStates.length === 0) {
        // If no federal states selected, only show already-selected municipalities
        return selectedMunicipalities;
      }

      const options = municipalityOptions({
        stateIds: this.form.federalStates.map(fs => fs.id),
        landkreisIds: (this.form.landkreise || []).map(lk => lk.id),
        getters: this.$store.getters,
        municipalities: this.$store.state.municipality.municipalities
      });
      const optionIds = options.map(m => m.id);
      return [
        ...options.map(({ id, title }) => ({ id, title })),
        ...selectedMunicipalities.filter(m => !optionIds.includes(m.id))
      ];
    },
    landkreiseList() {
      const landkreise = this.$store.state.landkreis.landkreise;
      return Array.isArray(landkreise)
        ? [...landkreise].sort((a, b) => a.title.localeCompare(b.title))
        : [];
    },
    filteredLandkreise() {
      if (!this.form.federalStates || this.form.federalStates.length === 0) {
        // If no federal states selected, only show already-selected rural districts
        return this.form.landkreise || [];
      }

      const selectedFederalStateIds = this.form.federalStates.map(fs => fs.id);
      const selectedLandkreisIds = (this.form.landkreise || []).map(lk => lk.id);

      return this.landkreiseList.filter(landkreis => {
        // Always include already-selected rural districts
        if (selectedLandkreisIds.includes(landkreis.id)) {
          return true;
        }

        return (landkreis.federalStates || []).some(fsId =>
          selectedFederalStateIds.includes(fsId)
        );
      });
    },
    taxonomySuggestions() {
      return this.$store.getters["ai/getTaxonomySuggestions"];
    },
    isLoadingTaxonomy() {
      return this.$store.getters["ai/getLoadingTaxonomy"];
    }
  },
  watch: {
    "form.details.funded": {
      handler(val) {
        clearTimeout(this.taxonomySuggestTimeout);
        const content = this.stripHtml(val || "").trim();
        if (content.length < 30) return;
        this.taxonomySuggestTimeout = setTimeout(() => {
          this.$store.dispatch("ai/suggestTaxonomy", { content }).catch(() => {});
        }, 1500);
      }
    }
  },
  mounted() {
    // Always refresh: the list is persisted in sessionStorage and would
    // otherwise miss sources or logos changed since the tab was opened.
    this.$store.dispatch("fundingSource/getFundingSources");
    // if (!!this.funding && !!this.$route.params.id) {
    this.setData();
    // }
  },
  beforeDestroy() {
    clearTimeout(this.taxonomySuggestTimeout);
  }
};
</script>

<style lang="scss">
.toggleGap {
  gap: 15px;

  >button {
    border-radius: 10px !important;
    border: 1px solid $yellow;
  }
}

.removeArrow input[type="number"]::-webkit-outer-spin-button,
input[type="number"]::-webkit-inner-spin-button {
  -webkit-appearance: none;
  margin: 0;
}

.removeArrow input[type="number"] {
  -moz-appearance: textfield;
}
</style>
