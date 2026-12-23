<template>
  <q-expansion-item v-show="showSection" v-model="expanded" header-class="bg-green-1 q-px-md"
    expand-icon-class="text-blue" class="q-mt-md q-mb-lg radius-20 shadow-1 overflow-hidden bg-white">
    <template v-slot:header>
      <q-item-section avatar>
        <q-icon name="mdi-star" color="green-9" />
      </q-item-section>
      <q-item-section>
        <span class="font-16 text-weight-600 text-green-9">{{ $t("ProjectDashboard.prioritizedProjects") }}</span>
      </q-item-section>
    </template>
    <div v-if="targets.length === 0" class="priority-empty-state q-pa-xl text-center">
      <q-icon name="mdi-office-building-outline" size="40px" color="grey-5" />
      <p class="text-blue-grey-7 font-14 q-mt-sm q-mb-none">{{ $t("ProjectDashboard.selectLevelPrompt") }}</p>
    </div>
    <PriorityList v-for="target in targets" :key="`${target.type}:${target.id}`" ref="lists" :target="target"
      :editable="isEditable(target)" :search="search" :filters-expanded="filtersExpanded"
      :selected-application-steps="selectedApplicationSteps" :selected-status="selectedStatus"
      :selected-locations="selectedLocations" :selected-investive="selectedInvestive"
      :selected-categories="selectedCategories" :tags-keywords="tagsKeywords" @removed="$emit('removed')"
      @loaded="(count) => $set(counts, `${target.type}:${target.id}`, count)" />
  </q-expansion-item>
</template>

<script>
import PriorityList from "components/projectDashboard/PriorityList.vue";

export default {
  name: "PriorityTable",
  components: { PriorityList },
  props: {
    // [{ type: "landkreis" | "municipality", id, title }], one list each
    targets: { type: Array, default: () => [] },
    search: { type: String, default: "" },
    selectedApplicationSteps: { type: Array, default: null },
    selectedStatus: { type: Array, default: null },
    selectedLocations: { type: Array, default: null },
    selectedInvestive: { type: Array, default: null },
    selectedCategories: { type: Array, default: null },
    tagsKeywords: { type: Array, default: null },
    filtersExpanded: { type: Boolean, default: false },
  },
  data() {
    return {
      expanded: true,
      counts: {},
    };
  },
  computed: {
    isAdmin() {
      return this.$store.getters["userCenter/isAdmin"];
    },
    isLeader() {
      return this.$store.getters["userCenter/isLeader"];
    },
    isDistrictLeader() {
      return this.$store.getters["userCenter/isDistrictLeader"];
    },
    userDetails() {
      return (this.$store.state.userCenter.user && this.$store.state.userCenter.user.userDetails) || {};
    },
    // Leaders and admins always see the section, everyone else only when a
    // shown list has entries.
    showSection() {
      if (this.isAdmin || this.isLeader || this.isDistrictLeader) return true;
      return this.targets.some((t) => this.counts[`${t.type}:${t.id}`] > 0);
    },
  },
  methods: {
    isEditable(target) {
      if (this.isDistrictLeader) {
        return target.type === "landkreis" && target.id === this.userDetails.landkreis?.id;
      }
      if (this.isLeader) {
        return target.type === "municipality" && target.id === this.userDetails.municipality?.id;
      }
      return false;
    },
    reload() {
      (this.$refs.lists || []).forEach((list) => list.fetchList());
    },
  },
};
</script>
