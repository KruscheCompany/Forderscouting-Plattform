<template>
  <div class="col-12">
    <q-expansion-item header-class="q-pa-md items-center" expand-icon-class="hidden"
      :value="expanded" @input="$emit('update:expanded', $event)" expand-icon-toggle>
      <template v-slot:header>
        <div class="col-8 col-md-4">
          <q-input clearable borderless outlined class="bg-white input-radius-6 no-shadow q-mb-sm q-mt-sm"
            :value="search" @input="$emit('update:search', $event)" :placeholder="$t('Search')" dense role="searchbox">
            <template v-slot:prepend>
              <q-icon name="search" />
            </template>
          </q-input>
        </div>
        <q-space />
        <div class="col-md-4 text-right">
          <FilterButton :expanded="expanded" :active-count="activeCount" @update:expanded="$emit('update:expanded', $event)" />
        </div>
      </template>

      <div class="row q-px-md q-py-md q-col-gutter-x-lg bg-yellow-2"
        style="margin-left: 0">

        <div class="col-6" :class="topColumnClass" v-if="showLandkreisFilter">
          <p class="text-black q-mb-xs font-16">
            {{ $t("ProjectDashboard.landkreisFilter") }}
          </p>
          <q-select clearable class="no-shadow q-mb-lg input-radius-4" color="primary" bg-color="white"
            :label="$t('Search')" filled :options="landkreisOptions"
            :value="selectedLandkreis" @input="$emit('update:selectedLandkreis', $event)"
            option-value="id" option-label="title">
          </q-select>
        </div>

        <div class="col-6" :class="topColumnClass" v-if="showLevelFilter">
          <p class="text-black q-mb-xs font-16">
            {{ $t("ProjectDashboard.levelFilter") }}
          </p>
          <q-select clearable class="no-shadow q-mb-lg input-radius-4" color="primary" bg-color="white"
            :label="$t('Search')" multiple filled :options="levelOptions"
            :value="selectedLevels" @input="$emit('update:selectedLevels', $event || [])"
            option-value="value" option-label="title" option-disable="header">
            <template v-slot:option="scope">
              <q-item-label v-if="scope.opt.header" header class="q-py-sm text-weight-600">
                {{ scope.opt.title }}
              </q-item-label>
              <q-item v-else v-bind="scope.itemProps" v-on="scope.itemEvents">
                <q-item-section>
                  <q-item-label>{{ scope.opt.title }}</q-item-label>
                </q-item-section>
              </q-item>
            </template>
          </q-select>
        </div>

        <div class="col-6" :class="topColumnClass">
          <p class="text-black q-mb-xs font-16">
            {{ $t("ProjectDashboard.applicationProcess") }}
          </p>
          <q-select clearable class="no-shadow q-mb-lg input-radius-4" color="primary" bg-color="white"
            :label="$t('Search')" multiple filled :options="applicationStepOptions"
            :value="selectedApplicationSteps" @input="$emit('update:selectedApplicationSteps', $event)"
            option-value="value" option-label="title">
          </q-select>
        </div>

        <div class="col-6" :class="topColumnClass">
          <p class="text-black q-mb-xs font-16">
            {{ $t("ProjectDashboard.status") }}
          </p>
          <q-select clearable class="no-shadow q-mb-lg input-radius-4" color="primary" bg-color="white"
            :label="$t('Search')" multiple filled :options="statusOptions"
            :value="selectedStatus" @input="$emit('update:selectedStatus', $event)"
            option-value="value" option-label="title">
          </q-select>
        </div>

        <div class="col-6" :class="showLevelFilter ? 'col-md-3' : 'col-md-4'" v-if="showLocationFilter">
          <p class="text-black q-mb-xs font-16">
            {{ $t("ProjectDashboard.locations") }}
          </p>
          <q-select clearable class="no-shadow q-mb-lg input-radius-4" color="primary" bg-color="white"
            :label="$t('Search')" multiple filled :options="locationOptions"
            :value="selectedLocations" @input="$emit('update:selectedLocations', $event)"
            option-value="title" option-label="title">
          </q-select>
        </div>

        <div class="col-6" :class="showLevelFilter ? 'col-md-3' : 'col-md-4'" v-if="showInvestiveFilter">
          <p class="text-black q-mb-xs font-16">
            {{ $t("ProjectDashboard.investive") }}
          </p>
          <q-select clearable class="no-shadow q-mb-lg input-radius-4" color="primary" bg-color="white"
            :label="$t('Search')" multiple filled :options="investiveOptions"
            :value="selectedInvestive" @input="$emit('update:selectedInvestive', $event)"
            option-value="value" option-label="title">
          </q-select>
        </div>

        <div class="col-6" :class="showLevelFilter ? 'col-md-3' : 'col-md-4'">
          <p class="text-black q-mb-xs font-16">
            {{ $t("ProjectDashboard.categories") }}
          </p>
          <q-select clearable class="no-shadow q-mb-lg input-radius-4" color="primary" bg-color="white"
            :label="$t('Search')" multiple filled :options="categoryOptions"
            :value="selectedCategories" @input="$emit('update:selectedCategories', $event)"
            option-value="id" option-label="title">
          </q-select>
        </div>

        <div class="col-6" :class="showLevelFilter ? 'col-md-3' : 'col-md-4'">
          <p class="text-black q-mb-xs font-16">
            {{ $t("Tags") }}
          </p>
          <q-select clearable class="no-shadow q-mb-lg input-radius-4" color="primary" bg-color="white"
            :label="$t('Search')" multiple filled :options="tagKeywordsOptions"
            :value="tagsKeywords" @input="$emit('update:tagsKeywords', $event)"
            option-value="id" option-label="title">
          </q-select>
        </div>

        <div v-if="activeCount" class="col-12 text-right">
          <q-btn flat no-caps icon="restart_alt" color="primary" class="radius-6"
            :label="$t('regionDashboard.resetFilters')" @click="reset" />
        </div>
      </div>
    </q-expansion-item>
  </div>
</template>

<script>
import FilterButton from "components/filters/FilterButton.vue";

// The filters in the panel with their empty value; the search field is not one of them.
const EMPTY_FILTERS = {
  selectedLandkreis: null,
  selectedLevels: [],
  selectedApplicationSteps: null,
  selectedStatus: null,
  selectedLocations: null,
  selectedInvestive: null,
  selectedCategories: null,
  tagsKeywords: null,
};
const isActive = (value) => (Array.isArray(value) ? value.length > 0 : Boolean(value));

export default {
  name: "ApplicationTableFilters",
  components: { FilterButton },
  props: {
    expanded: { type: Boolean, default: false },
    search: { type: String, default: "" },
    showLandkreisFilter: { type: Boolean, default: false },
    showLevelFilter: { type: Boolean, default: false },
    showLocationFilter: { type: Boolean, default: true },
    showInvestiveFilter: { type: Boolean, default: true },
    landkreisOptions: { type: Array, default: () => [] },
    // { value, title, header? }: header entries are group titles, not choices
    levelOptions: { type: Array, default: () => [] },
    applicationStepOptions: { type: Array, default: () => [] },
    statusOptions: { type: Array, default: () => [] },
    investiveOptions: { type: Array, default: () => [] },
    categoryOptions: { type: Array, default: () => [] },
    tagKeywordsOptions: { type: Array, default: () => [] },
    locationOptions: { type: Array, default: () => [] },
    selectedLandkreis: { type: Object, default: null },
    selectedLevels: { type: Array, default: () => [] },
    selectedApplicationSteps: { type: Array, default: null },
    selectedStatus: { type: Array, default: null },
    selectedLocations: { type: Array, default: null },
    selectedInvestive: { type: Array, default: null },
    selectedCategories: { type: Array, default: null },
    tagsKeywords: { type: Array, default: null },
  },
  computed: {
    activeFilters() {
      return Object.keys(EMPTY_FILTERS).filter((key) => isActive(this[key]));
    },
    activeCount() {
      return this.activeFilters.length;
    },
    topColumnClass() {
      return this.showLandkreisFilter && this.showLevelFilter ? "col-md-3" : "col-md-4";
    },
  },
  methods: {
    reset() {
      this.activeFilters.forEach((key) => this.$emit(`update:${key}`, EMPTY_FILTERS[key]));
    },
  },
};
</script>
