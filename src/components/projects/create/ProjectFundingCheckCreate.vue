<template>
  <q-card class="shadow-1 radius-20">
    <q-expansion-item class="shadow-1 overflow-hidden radius-20" :label="$t('projectComponents.fundingCheck.title')"
      header-class="bg-white text-black" v-model="expandedFundingCheck">

      <!-- Error Banner for Missing User Data -->
      <div v-if="!userDataValidation.isValid && !userDataValidation.pending" class="q-pa-md">
        <q-banner class="bg-negative text-black" rounded>
          <template v-slot:avatar>
            <q-icon name="warning" color="black" />
          </template>
          {{ userDataValidation.errorMessage }}
        </q-banner>
      </div>

      <!-- Warning Banner for No Matching Fundings -->
      <div
        v-else-if="userDataValidation.isValid && getFundingMatches && getFundingMatches.length > 0 && fundingMatches.length === 0"
        class="q-pa-md">
        <q-banner class="bg-warning text-black q-pa-md" rounded>
          <template v-slot:avatar>
            <q-icon name="info" color="black" />
          </template>
          {{ $t('projectComponents.fundingCheck.noMatchingFundings') }}
        </q-banner>
      </div>

      <!-- New AI funding suggestion - reviewed one at a time (Accept/Ignore) -->
      <div v-if="currentSuggestion" class="q-pa-md">
        <div class="suggestion-review-card">
          <div class="suggestion-review-icon">
            <q-icon name="auto_awesome" size="16px" />
          </div>
          <div class="suggestion-review-body">
            <div class="row items-center q-gutter-x-sm">
              <span class="suggestion-review-title">{{ $t('projectComponents.fundingCheck.newSuggestionTitle') }}</span>
              <span class="suggestion-score-chip">★ {{ (currentSuggestion.score * 100).toFixed(2) }}% {{ $t('projectComponents.fundingCheck.match') }}</span>
              <span class="suggestion-rank-hint">{{ $t('projectComponents.fundingCheck.suggestionRankHint', { rank: currentSuggestionRank, total: suggestionTotalAfter }) }}</span>
              <span class="suggestion-counter">{{ suggestionCounterText }}</span>
            </div>
            <div class="suggestion-funding-title">{{ currentSuggestion.title }}</div>
            <div class="suggestion-reasoning" v-if="currentSuggestion.reasoning">{{ currentSuggestion.reasoning }}</div>
            <div class="row items-center q-gutter-sm q-mt-sm">
              <q-btn unelevated color="primary" no-caps
                :label="$t('projectComponents.fundingCheck.acceptSuggestion')" icon="check"
                class="suggestion-accept-btn" @click="acceptSuggestion" />
              <q-btn outline no-caps :label="$t('projectComponents.fundingCheck.ignoreSuggestion')"
                class="suggestion-ignore-btn" @click="showIgnoreDialog = true" />
              <a v-if="fundingExists(currentSuggestion.external_id)" href="#" class="suggestion-view-link"
                @click.prevent="openFundingLink(currentSuggestion.external_id)">
                {{ $t('projectComponents.fundingCheck.viewGuideline') }} ↗
              </a>
            </div>
          </div>
        </div>
      </div>

      <!-- Inline undo bar after accepting/ignoring a suggestion -->
      <div v-if="suggestionUndo" class="q-mx-md q-mt-md">
        <div class="suggestion-undo-bar">
          <span>{{ suggestionUndo.text }}</span>
          <span v-if="suggestionUndo.undoable" class="suggestion-undo-link" @click="undoSuggestionAction">{{ $t('projectComponents.fundingCheck.undo') }}</span>
        </div>
      </div>

      <!-- One-time hint: drag&drop reordering is not obvious without it -->
      <div v-if="showDragHint" class="drag-hint-bar q-mx-md q-mt-md">
        <q-icon name="drag_indicator" size="18px" />
        <span>{{ $t('projectComponents.fundingCheck.dragHint') }}</span>
        <q-icon name="close" size="16px" class="drag-hint-close" @click="dismissDragHint" />
      </div>

      <!-- Confirm dialog for permanently ignoring a suggestion -->
      <StartingConditionWarningDialog :modelValue="showIgnoreDialog"
        :title="$t('projectComponents.fundingCheck.ignoreDialogTitle')"
        :detail="$t('projectComponents.fundingCheck.ignoreDialogDetail')" action=""
        :confirmLabel="$t('projectComponents.fundingCheck.ignoreSuggestion')" confirmColor="negative"
        @confirm="ignoreSuggestion" @cancel="showIgnoreDialog = false" />

      <draggable v-model="visibleOrderedMatches" handle=".funding-drag-handle" :disabled="isRefreshing"
        @change="onDragChange">
        <!-- vuedraggable requires a transition-group (not tag/footer-slot) to animate enter/reorder -->
        <transition-group name="funding-card-anim" tag="div" appear class="row q-col-gutter-sm q-px-md q-pt-md">
          <div class="col-12 col-sm-6 col-md-3 col-lg-3" v-for="(funding, index) in visibleOrderedMatches"
            :key="funding.external_id || funding.title"
            :style="{ '--funding-enter-delay': (150 + Math.max(0, index - enterDelayBase) * 90) + 'ms' }">
            <div class="funding-card shadow-0 radius-20 q-pl-md q-pt-sm q-pb-md q-pr-sm cursor-pointer transition-all"
              :class="{ 'selected': selectedCards.includes(index), 'suggestion-added': funding.isSuggestion }"
              :style="!selectedCards.includes(index) ? getFundingCardStyle(funding.score) : {}"
              @click="toggleCard(index)" @mouseenter="hoveredCard = index" @mouseleave="hoveredCard = null">

              <!-- Card content with flex layout -->
              <div class="card-content">
                <!-- Top row with index and link button -->
                <div class="row items-center justify-between q-mb-sm">
                  <div class="col">
                    <div class="row items-center">
                      <div class="funding-index text-weight-bold q-mr-sm" :style="{
                        color: !selectedCards.includes(index) ? getFundingCardStyle(funding.score).color : 'white',
                        background: !selectedCards.includes(index)
                          ? (getFundingCardStyle(funding.score).color === 'white' ? 'rgba(255,255,255,0.18)' : 'rgba(255,255,255,0.7)')
                          : 'rgba(255,255,255,0.15)'
                      }">
                        {{ index + 1 }}
                      </div>
                      <div class="funding-score text-weight-bold">
                        <q-icon name="star" size="16px" class="q-mr-xs" />
                        {{ (funding.score * 100).toFixed(2) }}%
                      </div>
                      <span v-if="funding.isSuggestion" class="suggestion-added-badge q-ml-xs" :style="{
                        color: !selectedCards.includes(index) ? getFundingCardStyle(funding.score).color : 'white',
                        background: !selectedCards.includes(index)
                          ? (getFundingCardStyle(funding.score).color === 'white' ? 'rgba(255,255,255,0.18)' : 'rgba(255,255,255,0.7)')
                          : 'rgba(255,255,255,0.15)'
                      }">{{ $t('projectComponents.fundingCheck.addedBadge') }}</span>
                    </div>
                  </div>
                  <q-icon name="mdi-drag-vertical" size="20px" class="funding-drag-handle q-mr-xs"
                    :style="{ color: !selectedCards.includes(index) ? getFundingCardStyle(funding.score).color : 'white' }"
                    :title="$t('projectComponents.fundingCheck.dragToReorder')" @click.stop />
                  <funding-source-logos :sources="sourcesFor(funding.external_id)" class="q-mr-xs" />
                  <q-btn flat dense round size="lg" icon="mdi-arrow-top-right-thin-circle-outline"
                    :style="{ color: !selectedCards.includes(index) ? getFundingCardStyle(funding.score).color : 'white' }"
                    @click.stop="openFundingLink(funding.external_id)" class="funding-link-btn"
                    :disabled="!fundingExists(funding.external_id)" />
                </div>

                <!-- Spacer to push title to bottom -->
                <div class="flex-spacer"></div>

                <!-- Title at bottom -->
                <div class="funding-title font-16 text-weight-medium q-mb-md">
                  {{ funding.title.length > 72 ? funding.title.substring(0, 72) + '...' : funding.title }}
                  <q-tooltip v-if="funding.title && funding.title.length > 72" anchor="bottom left" self="top left"
                    content-style="font-size: 14px; max-width: 300px; white-space: normal;">
                    {{ funding.title }}
                  </q-tooltip>
                </div>
              </div>
            </div>
          </div>
        </transition-group>
      </draggable>

      <div class="row q-col-gutter-sm q-px-md q-pb-md q-mt-md">
        <!-- Refresh Card -->
        <div class="col-12 col-sm-6 col-md-3 col-lg-3">
          <div class="refresh-card shadow-0 radius-20 q-pl-md q-pt-sm q-pb-md q-pr-sm cursor-pointer transition-all"
            :class="{ 'loading': isRefreshing }" @click="refreshFundingMatches()">

            <div class="card-content">
              <!-- Top row with icon -->
              <div class="row items-center justify-between q-mb-sm">
                <div class="refresh-icon">
                  <q-icon :name="isRefreshing ? 'hourglass_empty' : 'refresh'" size="sm"
                    :class="{ 'rotating': isRefreshing }" />
                </div>
              </div>

              <!-- Spacer to push title to bottom -->
              <div class="flex-spacer"></div>

              <!-- Title at bottom -->
              <div class="funding-title font-16 text-weight-bold q-mb-md">
                {{ isRefreshing ? $t('projectComponents.fundingCheck.refreshing') :
                  $t('projectComponents.fundingCheck.refresh') }}
              </div>
            </div>
          </div>
        </div>

        <!-- Fehlanzeige Card -->
        <div class="col-12 col-sm-6 col-md-3 col-lg-3">
          <div class="fehlanzeige-card shadow-0 radius-20 q-pl-md q-pt-sm q-pb-md q-pr-sm cursor-pointer transition-all"
            :class="{ 'selected': selectedCards.includes('fehlanzeige') }" @click="toggleCard('fehlanzeige')">

            <div class="card-content">
              <!-- Top row with icon -->
              <div class="row items-center justify-between q-mb-sm">
                <div class="fehlanzeige-icon">
                  <q-icon name="close" size="sm" />
                </div>
              </div>

              <!-- Spacer to push title to bottom -->
              <div class="flex-spacer"></div>

              <!-- Title at bottom -->
              <div class="funding-title font-16 text-weight-medium q-mb-md">
                {{ $t('projectComponents.fundingCheck.fehlanzeige') }}
              </div>
            </div>
          </div>
        </div>
      </div>

      <!-- Show More -->
      <div v-if="canShowMore" class="row justify-center q-pb-md">
        <q-btn flat color="primary" icon="expand_more" :label="$t('projectComponents.fundingCheck.showMore')"
          @click="showMoreMatches" />
      </div>

      <!-- Funding Comparison Section Component -->
      <FundingComparisonSection :selectedCards="selectedCards" :matches="orderedMatches" :projectData="projectData" />

      <!-- Warning Dialog for Starting Condition Changes -->
      <StartingConditionWarningDialog :modelValue="showWarningDialog" :loading="isLoading"
        :title="$t('projectComponents.fundingCheck.resetWarningTitle')"
        :detail="$t('projectComponents.fundingCheck.resetWarningDetail')"
        @confirm="proceedWithSubmission" @cancel="cancelSubmission" />

    </q-expansion-item>
  </q-card>
</template>

<script>
import { mapGetters } from 'vuex';
import draggable from 'vuedraggable';
import StartingConditionWarningDialog from 'src/components/dialogs/StartingConditionWarningDialog.vue';
import FundingComparisonSection from 'src/components/projects/create/FundingComparisonSection.vue';
import FundingSourceLogos from 'src/components/funding/FundingSourceLogos.vue';
import { validateFundingCheckUser, needsUserDetailsRefresh } from 'src/components/projects/create/fundingCheckUserData';
import { pickFundingMatches } from 'src/components/projects/create/fundingMatchSource';

export default {
  name: "ProjectFundingCheckCreate",
  components: {
    StartingConditionWarningDialog,
    FundingComparisonSection,
    FundingSourceLogos,
    draggable
  },
  props: {
    currentTab: {
      type: String,
      default: ''
    },
    projectData: {
      type: Object,
      default: () => ({})
    },
    createdProjectId: {
      type: Number,
      default: null
    }
  },
  emits: ['funding-submitted', 'previous-step', 'next-step'],
  data() {
    return {
      expandedFundingCheck: this.currentTab === 'fundingCheck',
      refreshingUserDetails: false,
      selectedCards: [], // Array to store multiple selected cards
      selectedFunding: null,
      hoveredCard: null,
      orderedMatches: [], // fundingMatches, reorderable via drag&drop
      visibleCount: 12,
      topSetSize: 12,
      enterDelayBase: 0, // count of tiles already visible before the most recent reveal, so stagger delay resets per batch instead of growing forever
      isRefreshing: false,
      hasRefreshedMatches: false,
      isSubmitting: false,
      showWarningDialog: false,
      isLoading: false,
      pendingFundingData: null, // Store data to submit after warning confirmation
      pendingSuggestions: [], // Unread AI funding-suggestions for this project (webhook-driven, separate from live AI-proxy matches), reviewed one at a time
      suggestionIndex: 0, // Position of the suggestion currently shown for review in pendingSuggestions
      suggestionUndo: null, // { type: 'accepted'|'ignored', text, undoable, insertedAt } - drives the inline undo bar
      showIgnoreDialog: false,
      // localStorage write is a no-op without preference-cookie consent (see boot/localStorage-guard.js),
      // so the hint simply reappears each visit for those users instead of tracking dismissal any other way
      dragHintDismissed: localStorage.getItem('fundingCardDragHintSeen') === 'true',
      resetSteps: [
        { name: 'project', title: 'Project Description', icon: 'description', done: true },
        { name: 'fundingCheck', title: 'Funding Check', icon: 'monetization_on', done: true },
        { name: 'qAndA', title: 'Open Questions', icon: 'help_outline', done: false },
        { name: 'aptitude', title: 'Aptitude', icon: 'check_circle', done: false },
        { name: 'decision', title: 'Basic decision', icon: 'gavel', done: false }
      ]
    };
  },
  computed: {
    ...mapGetters('ai', ['getFundingMatches', 'getLoadingFundingMatches']),

    // Get user details from store
    userDetails() {
      return this.$store.state.userCenter.user?.userDetails || null;
    },

    // The fundings the API scoped to this user (not the unscoped
    // funding.allFundings list used by the dashboard and overview)
    scopedFundings() {
      const fundings = this.$store.state.funding.fundings;
      if (fundings) {
        return fundings;
      }
      return [];
    },

    // Check if user has required data
    userDataValidation() {
      const { isValid, hasMunicipality, hasFederalStates } = validateFundingCheckUser(this.userDetails);

      return {
        isValid,
        hasMunicipality,
        hasFederalStates,
        pending: this.refreshingUserDetails,
        errorMessage: this.getUserDataErrorMessage(hasMunicipality, hasFederalStates)
      };
    },

    // Filter funding matches based on user's municipality and federal states
    fundingMatches() {
      return pickFundingMatches({
        saved: this.projectData.fundingMatches,
        aiMatches: this.getFundingMatches,
        refreshed: this.hasRefreshedMatches,
        userValid: this.userDataValidation.isValid,
        filterAiMatches: this.filterFundingsByUserData
      });
    },

    isLoadingMatches() {
      return this.getLoadingFundingMatches || false;
    },

    // Suggestion currently shown for review (Accept/Ignore), one at a time
    currentSuggestion() {
      return this.pendingSuggestions[this.suggestionIndex] || null;
    },
    // Where this suggestion would land in the grid if accepted, for the "would rank #N of M" preview
    currentSuggestionRank() {
      if (!this.currentSuggestion) return 0;
      const higherScored = this.orderedMatches.filter(m => m.score > this.currentSuggestion.score).length;
      return higherScored + 1;
    },
    suggestionTotalAfter() {
      return this.orderedMatches.length + 1;
    },
    suggestionCounterText() {
      return this.$t('projectComponents.fundingCheck.suggestionCounter', {
        position: this.suggestionIndex + 1,
        total: this.pendingSuggestions.length
      });
    },

    // Visible slice of orderedMatches, writable so vuedraggable can reorder it in place
    visibleOrderedMatches: {
      get() {
        return this.orderedMatches.slice(0, this.visibleCount);
      },
      set(newVal) {
        this.orderedMatches.splice(0, this.visibleCount, ...newVal);
      }
    },

    canShowMore() {
      return this.visibleCount < this.orderedMatches.length;
    },
    showDragHint() {
      return !this.dragHintDismissed && this.visibleOrderedMatches.length > 1;
    },
    // Computed property to get the originally selected funding indices
    originalSelectedFundingIndices() {
      if (!this.projectData.fundingMatches || this.projectData.fundingMatches.length === 0) {
        return [];
      }

      const selectedIndices = [];

      // Add indices of selected regular fundings
      this.projectData.fundingMatches.forEach((funding, index) => {
        if (funding.selected && !funding.isFehlanzeige) {
          selectedIndices.push(index);
        }
      });

      // Check if fehlanzeige is selected
      const isFehlanzeige = this.projectData.fundingMatches.some(funding => funding.selected && funding.isFehlanzeige);
      if (isFehlanzeige) {
        selectedIndices.push('fehlanzeige');
      }

      return selectedIndices;
    },
    // Stable (external_id-based) identity of the originally saved selection, so that a card
    // moving position (drag reorder, or a new suggestion inserted ahead of it) never reads as
    // a selection change - only actually selecting/deselecting a funding should.
    originalSelectedFundingKeys() {
      const keys = new Set();
      (this.projectData.fundingMatches || []).forEach(funding => {
        if (funding.selected) {
          keys.add(funding.isFehlanzeige ? 'fehlanzeige' : String(funding.external_id));
        }
      });
      return keys;
    },
    currentSelectedFundingKeys() {
      const keys = new Set();
      this.selectedCards.forEach(index => {
        if (index === 'fehlanzeige') {
          keys.add('fehlanzeige');
          return;
        }
        const funding = this.orderedMatches[index];
        if (funding) {
          keys.add(String(funding.external_id));
        }
      });
      return keys;
    },
    // Check if user has changed their funding selection
    hasFundingSelectionChanged() {
      const originalKeys = this.originalSelectedFundingKeys;

      // If no original selection exists, this is a first-time selection (not a change)
      if (originalKeys.size === 0) {
        return false;
      }

      const currentKeys = this.currentSelectedFundingKeys;

      if (originalKeys.size !== currentKeys.size) {
        return true;
      }

      for (const key of originalKeys) {
        if (!currentKeys.has(key)) {
          return true;
        }
      }

      // No changes detected
      return false;
    },
    // Check if this is a first-time funding selection
    isFirstTimeFundingSelection() {
      const originalIndices = this.originalSelectedFundingIndices;
      return originalIndices.length === 0 && this.selectedCards.length > 0;
    },
    // True when the candidate pool itself differs from what's saved (e.g. an accepted
    // suggestion sitting unselected) - independent of whether the *selection* changed, so
    // accepting a suggestion still gets persisted at submit even without triggering the
    // reset warning (that warning is about changed selections, not a changed candidate pool)
    hasUnpersistedGridChanges() {
      const savedIds = new Set((this.projectData.fundingMatches || []).map(f => String(f.external_id || f.title)));
      const currentIds = new Set(this.orderedMatches.map(f => String(f.external_id || f.title)));
      if (savedIds.size !== currentIds.size) return true;
      for (const id of currentIds) {
        if (!savedIds.has(id)) return true;
      }
      return false;
    },
    funding() {
      return this.$store.state.funding.funding;
    },
    isAdmin() {
      return this.$store.getters["userCenter/isAdmin"];
    },
  },
  watch: {
    currentTab(newTab) {
      this.expandedFundingCheck = newTab === "fundingCheck";

      // Show error when tab becomes active and user data is invalid
      if (newTab === "fundingCheck" && !this.userDataValidation.isValid) {
        this.showUserDataError();
      }
    },

    // Watch for changes in funding matches to show error if no matches, and re-seed
    // orderedMatches for drag&drop (see syncOrderedMatches)
    fundingMatches(newMatches) {
      const matches = newMatches || [];

      if (this.expandedFundingCheck && this.userDataValidation.isValid &&
        this.getFundingMatches && this.getFundingMatches.length > 0 &&
        matches.length === 0) {
        this.$store.dispatch("notifications/pushToast", { kind: "warning", title: this.$t('projectComponents.fundingCheck.noMatchingFundings') });
      }

      this.syncOrderedMatches(matches);
    },

    // Watch for changes in originalSelectedFundingIndices to set initial selections
    originalSelectedFundingIndices: {
      immediate: true,
      handler(newIndices) {
        if (newIndices.length > 0 && this.selectedCards.length === 0) {
          this.selectedCards = [...newIndices];
        }
      }
    }
  },
  methods: {
    // Get error message based on missing user data
    getUserDataErrorMessage(hasMunicipality, hasFederalStates) {
      if (!hasMunicipality && !hasFederalStates) {
        return this.$t('projectComponents.fundingCheck.missingBoth');
      } else if (!hasMunicipality) {
        return this.$t('projectComponents.fundingCheck.missingMunicipality');
      } else if (!hasFederalStates) {
        return this.$t('projectComponents.fundingCheck.missingFederalStates');
      }
      return null;
    },

    // A match can point at a funding that was since deleted, archived or
    // unpublished; its page would only fail to load, so the link is disabled.
    fundingExists(externalId) {
      if (!externalId) return false;
      return this.scopedFundings.some(f => f.id === parseInt(externalId));
    },

    sourcesFor(externalId) {
      if (!externalId) return [];
      const funding = this.scopedFundings.find(f => f.id === parseInt(externalId));
      return funding && funding.fundingSources ? funding.fundingSources : [];
    },

    // The API already scopes /api/fundings to what this user may see, so a match is
    // kept only if its funding is in that list - no client-side hierarchy check.
    filterFundingsByUserData(aiMatches) {
      if (this.isAdmin) {
        return aiMatches;
      }
      return aiMatches.filter(match => {
        if (!match.external_id) {
          return false;
        }
        return this.fundingExists(match.external_id);
      });
    },

    async refreshUserDetailsIfStale() {
      if (!needsUserDetailsRefresh(this.userDetails)) return;
      this.refreshingUserDetails = true;
      try {
        await this.$store.dispatch('userCenter/getUserDetails');
      } finally {
        this.refreshingUserDetails = false;
      }
    },

    // Show error notification if user data is invalid
    showUserDataError() {
      if (!this.userDataValidation.isValid && !this.userDataValidation.pending) {
        this.$store.dispatch("notifications/pushToast", { kind: "negative", title: this.userDataValidation.errorMessage });
      }
    },

    getFundingCardStyle(score) {
      const pct = score * 100;
      if (pct >= 90) return { background: 'linear-gradient(135deg, #1b5e20 0%, #2e7d32 100%)', color: 'white' };
      if (pct >= 80) return { background: 'linear-gradient(135deg, #388e3c 0%, #66bb6a 100%)', color: 'white' };
      if (pct >= 70) return { background: 'linear-gradient(135deg, #e8f5e8 0%, #c8e6c9 100%)', color: '#1b5e20' };
      if (pct >= 60) return { background: 'linear-gradient(135deg, #f1f8e9 0%, #dcedc8 100%)', color: '#33691e' };
      if (pct >= 50) return { background: 'linear-gradient(135deg, #f9fbe7 0%, #f1f8e9 100%)', color: '#558b2f' };
      return { background: 'linear-gradient(135deg, #fafafa 0%, #eeeeee 100%)', color: '#616161' };
    },
    toggleExpansion() {
      this.expanded = !this.expanded;
    },
    openFundingLink(id) {
      if (
        !!id &&
        id !== (!!this.$route.params && Number(this.$route.params.id))
      ) {
        const url = `/user/newFunding/${id}`;
        window.open(url, '_blank');
      }
    },
    async refreshFundingMatches() {
      if (this.isRefreshing) return; // Prevent multiple simultaneous requests

      // Check if there are existing funding matches that would be reset
      const hasExistingMatches = this.projectData.fundingMatches && this.projectData.fundingMatches.length > 0;

      if (hasExistingMatches) {
        // Show warning dialog before proceeding
        this.showWarningDialog = true;
        return;
      }

      // If no existing matches, proceed directly
      await this.performRefresh();
    },

    async performRefresh() {
      this.isRefreshing = true;
      this.isLoading = true;

      const { startingCondition, goals, content, valuesAndBenefits } = this.projectData.details || {};
      const { financialPlan } = this.projectData;
      const finances = `${financialPlan?.description || ''} ${(financialPlan?.costAndFinance || []).map(item => `${item.title}: ${item.value} Euro`).join(', ')}`;

      try {
        // Check if projectData has the required data
        const missingFields = [];
        if (!startingCondition) missingFields.push(this.$t('newProjectIdeaForm.projectStartingCondition'));
        if (!goals) missingFields.push(this.$t('newProjectIdeaForm.projectGoals'));
        if (!content) missingFields.push(this.$t('newProjectIdeaForm.projectContent'));
        if (!valuesAndBenefits) missingFields.push(this.$t('newProjectIdeaForm.projectValue&Benefits'));
        if (!financialPlan || !financialPlan.costAndFinance) missingFields.push(this.$t('newProjectIdeaForm.financialPlan'));

        if (missingFields.length > 0) {
          this.$store.dispatch("notifications/pushToast", { kind: "negative", title: this.$t('projectComponents.fundingCheck.noProjectDataFields', { fields: missingFields.join(', ') }) });
          return;
        }



        await this.$store.dispatch('ai/matchFunding', {
          startingCondition,
          goals,
          content,
          valuesAndBenefits,
          finances
        });

        this.hasRefreshedMatches = true;
        this.$store.dispatch("notifications/pushToast", { kind: "positive", title: this.$t('projectComponents.fundingCheck.successRefresh') });

      } catch (error) {
        console.error('Error refreshing funding matches:', error);
        this.$store.dispatch("notifications/pushToast", { kind: "negative", title: this.$t('projectComponents.fundingCheck.errorRefresh') });
      } finally {
        this.isRefreshing = false;
        this.isLoading = false;
        this.selectedCards = [];
      }
    },

    proceedWithSubmission() {
      this.showWarningDialog = false;
      if (this.pendingFundingData) {
        this.performFundingUpdate(this.pendingFundingData, true); // true indicates nullify questions
        this.pendingFundingData = null;
      } else {
        this.performRefresh();
      }
    },

    cancelSubmission() {
      this.showWarningDialog = false;
      this.isLoading = false;
      this.pendingFundingData = null;
    },

    // Fetch unread webhook-driven funding-suggestions for this project (separate
    // from the live AI-proxy matches in getFundingMatches), reviewed one at a time
    async fetchPendingSuggestions() {
      if (!this.createdProjectId) return;
      try {
        const response = await this.$api.get(`/api/projects/${this.createdProjectId}/funding-suggestions`);
        this.pendingSuggestions = response.data || [];
        this.suggestionIndex = 0;
        this.suggestionUndo = null;
      } catch (error) {
        console.error('Error fetching funding suggestions:', error);
      }
    },

    // Inserts the suggestion into the grid sorted by score, unselected - it only becomes
    // part of the submitted selection if the user explicitly picks it, same as any other card
    acceptSuggestion() {
      const suggestion = this.currentSuggestion;
      if (!suggestion) return;

      const alreadyInGrid = this.orderedMatches.some(match => String(match.external_id) === String(suggestion.external_id));
      if (alreadyInGrid) {
        this.advanceSuggestionQueue();
        return;
      }

      const newMatch = {
        title: suggestion.title,
        score: suggestion.score,
        _id: suggestion.vendorMatchId,
        external_id: suggestion.external_id,
        reasoning: suggestion.reasoning,
        isSuggestion: true
      };

      let insertAt = this.orderedMatches.findIndex(match => match.score < newMatch.score);
      if (insertAt === -1) insertAt = this.orderedMatches.length;

      this.orderedMatches.splice(insertAt, 0, newMatch);
      // Shift any already-selected cards that now sit one position later
      this.selectedCards = this.selectedCards.map(index => (index !== 'fehlanzeige' && index >= insertAt) ? index + 1 : index);

      this.suggestionUndo = {
        type: 'accepted',
        text: this.$t('projectComponents.fundingCheck.suggestionAcceptedUndo'),
        undoable: true,
        insertedAt: insertAt
      };
      this.advanceSuggestionQueue();
    },

    // Persists the ignore immediately (see funding-suggestion.status on the BE) so it's
    // counted correctly in stats and never resurfaces, independent of this step's final submit
    async ignoreSuggestion() {
      this.showIgnoreDialog = false;
      const suggestion = this.currentSuggestion;
      if (!suggestion) return;

      try {
        await this.$api.patch(`/api/projects/${this.createdProjectId}/funding-suggestions/${suggestion.id}/ignore`);
      } catch (error) {
        console.error('Error ignoring funding suggestion:', error);
        this.$store.dispatch("notifications/pushToast", { kind: "negative", title: this.$t('projectComponents.fundingCheck.errorIgnoreSuggestion') });
        return;
      }

      this.suggestionUndo = {
        type: 'ignored',
        text: this.$t('projectComponents.fundingCheck.suggestionIgnoredUndo'),
        undoable: false // already persisted server-side, nothing local left to undo
      };
      this.advanceSuggestionQueue();
    },

    advanceSuggestionQueue() {
      this.suggestionIndex += 1;
    },

    // Local-only: pulls an accepted card back out of the grid, or just re-shows an ignored
    // suggestion (its BE status was already flipped and stays as-is)
    undoSuggestionAction() {
      if (!this.suggestionUndo || !this.suggestionUndo.undoable) return;

      if (this.suggestionUndo.type === 'accepted') {
        const at = this.suggestionUndo.insertedAt;
        this.orderedMatches.splice(at, 1);
        this.selectedCards = this.selectedCards
          .filter(index => index !== at)
          .map(index => (index !== 'fehlanzeige' && index > at) ? index - 1 : index);
      }

      this.suggestionIndex -= 1;
      this.suggestionUndo = null;
    },

    async performFundingUpdate(fundingMatchesWithSelection, nullifyQuestions = false) {
      try {
        const updateData = {
          id: this.createdProjectId,
          fundingMatches: fundingMatchesWithSelection,
          fundingCheckSteps: this.getUpdatedSteps(nullifyQuestions)
        };

        if (nullifyQuestions && this.createdProjectId) {
          const resetSucceeded = await this.$store.dispatch('project/resetVorpruefungTickets', {
            projectId: this.createdProjectId
          });
          if (!resetSucceeded) {
            this.isLoading = false;
            return;
          }
        }

        // Nullify questions if user proceeded after warning
        if (nullifyQuestions) {
          updateData.questions = null;
        }

        // Call editProjectIdea to add funding matches to the project
        const response = await this.$store.dispatch('project/simpleUpdateProjectIdea', {
          data: updateData
        });

        if (!response) {
          this.isLoading = false;
          return;
        }

        this.$store.dispatch('project/updateLocalProjectState', {
          data: { fundingCheckSteps: updateData.fundingCheckSteps }
        });

        // Emit success event
        this.$emit('funding-submitted', {
          fundingMatches: fundingMatchesWithSelection,
          noneSelected: this.selectedCards.includes('fehlanzeige')
        });

      } catch (error) {
        console.error('Error saving funding selection:', error);
        this.$emit('funding-selection-error', {
          message: this.$t('projectComponents.fundingCheck.errorSaving'),
          error
        });
      }
    },

    // Get updated steps based on current state and whether questions are being nullified
    getUpdatedSteps(nullifyQuestions = false) {
      // Use existing steps from projectData if available, otherwise use default steps
      const currentSteps = this.projectData.fundingCheckSteps || this.resetSteps;

      return currentSteps.map(step => {
        if (step.name === 'fundingCheck') {
          return { ...step, done: true };
        } else if (step.name === 'qAndA' && this.selectedCards.includes('fehlanzeige')) {
          return { ...step, done: false, skip: true };
        } else if (step.name === 'qAndA' && nullifyQuestions) {
          return { ...step, done: false, skip: false };
        } else if (step.name === 'qAndA') {
          return { ...step, skip: false };
        } else if (step.name === 'aptitude' && nullifyQuestions) {
          // A changed funding programme invalidates every review: finance and
          // personnel signed off on this project under the previous programme.
          return { ...step, done: false, inProgress: false };
        }
        return { ...step };
      });
    },
    async toggleCard(index) {
      // Special handling for Fehlanzeige card
      if (index === 'fehlanzeige') {
        // If fehlanzeige is selected, clear all other selections
        if (this.selectedCards.includes('fehlanzeige')) {
          this.selectedCards = [];
        } else {
          this.selectedCards = ['fehlanzeige'];
        }
        return;
      }

      // For regular funding cards, toggle selection in array
      const cardIndexInArray = this.selectedCards.indexOf(index);
      const wasSelected = cardIndexInArray !== -1;

      // If selecting a regular card, clear fehlanzeige if it was selected
      if (!wasSelected && this.selectedCards.includes('fehlanzeige')) {
        this.selectedCards = [];
      }

      // Toggle the card in selectedCards array
      if (wasSelected) {
        this.selectedCards.splice(cardIndexInArray, 1);
      } else {
        this.selectedCards.push(index);
      }

    },
    // Get funding matches with selection status property
    getFundingMatchesWithSelection() {
      const matches = this.orderedMatches || [];

      // Add selected property to all funding matches
      return matches.map((funding, index) => ({
        ...funding,
        selected: this.selectedCards.includes(index)
      }));
    },

    // Re-seed orderedMatches/visibleCount only when the underlying set of matches actually
    // changes (e.g. after a refresh) - not on every reactive recompute, so a drag isn't lost
    syncOrderedMatches(matches) {
      const list = matches || [];
      const newIds = new Set(list.map(f => f.external_id || f.title));
      // Exclude accepted-but-unsaved suggestions from the comparison - they aren't part of
      // the AI-proxy match list, so their presence shouldn't be read as "the set changed"
      // and cause an in-flight accepted suggestion to be silently wiped out.
      const currentIds = new Set(this.orderedMatches.filter(f => !f.isSuggestion).map(f => f.external_id || f.title));
      const sameSet = newIds.size === currentIds.size && [...newIds].every(id => currentIds.has(id));
      if (!sameSet) {
        this.orderedMatches = [...list];
        this.visibleCount = Math.min(this.topSetSize, list.length);
        this.enterDelayBase = 0;
      }
    },

    dismissDragHint() {
      this.dragHintDismissed = true;
      localStorage.setItem('fundingCardDragHintSeen', 'true');
    },

    showMoreMatches() {
      this.enterDelayBase = this.visibleCount;
      this.visibleCount = Math.min(this.visibleCount + 4, this.orderedMatches.length);
    },

    // Keep selectedCards pointing at the same tiles after a drag reorder
    onDragChange(evt) {
      const moved = evt && evt.moved;
      if (!moved || moved.oldIndex === moved.newIndex) {
        return;
      }
      const { oldIndex, newIndex } = moved;
      this.selectedCards = this.selectedCards.map(index => {
        if (index === 'fehlanzeige') return index;
        if (index === oldIndex) return newIndex;
        if (oldIndex < newIndex && index > oldIndex && index <= newIndex) return index - 1;
        if (oldIndex > newIndex && index >= newIndex && index < oldIndex) return index + 1;
        return index;
      });
    },
    async submitFundingCheck() {
      this.isSubmitting = true;

      try {
        let fundingMatchesWithSelection = this.getFundingMatchesWithSelection();

        // Validate that either funding matches are selected OR fehlanzeige is selected
        const hasSelection = fundingMatchesWithSelection.some(funding => funding.selected) || this.selectedCards.includes('fehlanzeige');

        if (!hasSelection) {
          this.$store.dispatch("notifications/pushToast", { kind: "negative", title: this.$t('projectComponents.fundingCheck.pleaseSelect') });
          return;
        }

        // If fehlanzeige is selected, add it as a special object to the funding matches array
        if (this.selectedCards.includes('fehlanzeige')) {
          const fehlanzeigeFunding = {
            _id: 'fehlanzeige',
            title: this.$t('projectComponents.fundingCheck.fehlanzeige'),
            score: 0,
            selected: true,
            isFehlanzeige: true
          };
          fundingMatchesWithSelection.push(fehlanzeigeFunding);
        }

        // Check if funding selection has changed and show warning
        if (this.hasFundingSelectionChanged) {
          this.pendingFundingData = fundingMatchesWithSelection;
          this.showWarningDialog = true;
          return;
        }

        // If first-time selection, call API to save without warning
        if (this.isFirstTimeFundingSelection) {
          await this.performFundingUpdate(fundingMatchesWithSelection);
          return;
        }

        // Selection itself is unchanged, but the candidate pool is (e.g. an accepted
        // suggestion sitting unselected) - persist silently, no reset warning needed
        if (this.hasUnpersistedGridChanges) {
          await this.performFundingUpdate(fundingMatchesWithSelection);
          return;
        }

        // If no changes and not first-time, just emit without API call
        this.$emit('funding-submitted', {
          fundingMatches: fundingMatchesWithSelection,
          noChange: true,
          noneSelected: this.selectedCards.includes('fehlanzeige')
        });

      } catch (error) {
        console.error('Error saving funding selection:', error);
        this.$emit('funding-selection-error', {
          message: this.$t('projectComponents.fundingCheck.errorSaving'),
          error
        });
      } finally {
        this.isSubmitting = false;
      }
    },
  },

  async created() {
    // Seed orderedMatches/visibleCount for drag&drop and the "show more" reveal
    this.syncOrderedMatches(this.fundingMatches);

    // Started in created so the first render already knows a refresh is pending
    await this.refreshUserDetailsIfStale();

    if (this.expandedFundingCheck && !this.userDataValidation.isValid) {
      this.showUserDataError();
    }
  },

  mounted() {
    // Load all fundings when component mounts
    this.$store.dispatch('funding/getFundings');

    this.fetchPendingSuggestions();
  }
};
</script>

<style lang="scss" scoped>
// New AI funding suggestion - reviewed one at a time (Accept/Ignore)
.suggestion-review-card {
  display: flex;
  align-items: flex-start;
  gap: 14px;
  background: #f2f5fb;
  border: 1px solid #dbe3f5;
  border-radius: 8px;
  padding: 16px 18px;
}

.suggestion-review-icon {
  width: 30px;
  height: 30px;
  flex: 0 0 30px;
  border-radius: 8px;
  background: #1b2a78;
  color: #f2ec4a;
  display: flex;
  align-items: center;
  justify-content: center;
}

.suggestion-review-body {
  min-width: 0;
  flex: 1;
}

.suggestion-review-title {
  font-size: 13.5px;
  font-weight: 700;
  color: #1b2a78;
}

.suggestion-score-chip {
  font-size: 11.5px;
  font-weight: 600;
  color: #4759c4;
  background: #e6ebfa;
  border-radius: 5px;
  padding: 3px 8px;
}

.suggestion-rank-hint {
  font-size: 12px;
  color: #6b7280;
}

.suggestion-counter {
  margin-left: auto;
  font-size: 12px;
  color: #9ca3af;
}

.suggestion-funding-title {
  font-size: 13.5px;
  font-weight: 600;
  line-height: 1.5;
  margin-top: 8px;
  color: #1f2937;
}

.suggestion-reasoning {
  font-size: 12.5px;
  line-height: 1.6;
  color: #6b7280;
  margin-top: 6px;
  max-width: 900px;
}

.suggestion-accept-btn {
  height: 34px;
  min-height: 34px;
  padding: 0 16px !important;
  border-radius: 7px;
  font-size: 13px;
  font-weight: 600;

  ::v-deep .q-icon {
    font-size: 15px;
  }

  &:hover {
    background: #152163 !important;
  }
}

.suggestion-ignore-btn {
  height: 34px;
  min-height: 34px;
  padding: 0 14px !important;
  margin-right: 8px;
  border-radius: 7px;
  font-size: 13px;
  font-weight: 600;
  border-color: #d7dced;
  color: #4b5563;

  &:hover {
    border-color: #b9c2e0;
    color: #1b2a78;
  }
}

.suggestion-view-link {
  margin-left: 4px;
  font-size: 12.5px;
  font-weight: 600;
  color: #3b5bdb;
  text-decoration: none;

  &:hover {
    color: #1b2a78;
  }
}

.suggestion-undo-bar {
  display: flex;
  align-items: center;
  gap: 12px;
  background: #f7f8fa;
  border: 1px solid #eef0f4;
  border-radius: 8px;
  padding: 11px 16px;
  font-size: 12.5px;
  color: #6b7280;
}

.suggestion-undo-link {
  margin-left: auto;
  font-weight: 700;
  color: #3b5bdb;
  cursor: pointer;
}

.suggestion-added-badge {
  font-size: 9.5px;
  font-weight: 700;
  letter-spacing: 0.06em;
  text-transform: uppercase;
  border-radius: 4px;
  padding: 2px 5px;
  white-space: nowrap;
}

.drag-hint-bar {
  display: flex;
  align-items: center;
  gap: 10px;
  background: #f7f8fa;
  border-radius: 8px;
  padding: 11px 16px;
  font-size: 12.5px;
  color: #6b7280;

  .q-icon:first-child {
    color: #9ca3af;
  }

  .drag-hint-close {
    margin-left: auto;
    color: #9ca3af;
    cursor: pointer;
  }
}

.funding-card.suggestion-added {
  box-shadow: 0 0 0 2px #4759c4;
}

.funding-card {
  background: transparent;
  min-height: 160px;
  max-height: 160px;
  border: 2px solid white;
  transition: all 0.3s ease;
  position: relative;
  overflow: hidden;

  .card-content {
    display: flex;
    flex-direction: column;
    height: 100%;
    min-height: 148px; // Account for padding
  }

  .flex-spacer {
    flex: 1;
  }

  &:hover {
    border-color: #000055;
    transform: translateY(-4px);
  }

  &.selected {
    background: #000055;
    border: 0;
    box-shadow: none;

    .funding-title {
      color: white;
    }

    .funding-score {
      color: white;
    }

    .funding-preview {
      color: rgba(255, 255, 255, 0.8);
    }

    .q-icon {
      color: rgba(255, 255, 255, 0.8);
    }
  }
}

.funding-index {
  font-size: 1.2em;
  width: 34px;
  height: 34px;
  border-radius: 50%;
  display: flex;
  align-items: center;
  justify-content: center;
}

.funding-score {
  display: flex;
  align-items: center;
  font-size: 0.9em;

  .q-icon {
    margin-top: -2px;
  }
}

.funding-link-btn {
  opacity: 0.6;
  transition: opacity 0.3s ease;

  &:hover {
    opacity: 1;
  }
}

.funding-drag-handle {
  cursor: grab;
  opacity: 0.6;
  transition: opacity 0.3s ease;

  &:hover {
    opacity: 1;
  }

  &:active {
    cursor: grabbing;
  }
}

.funding-title {
  font-size: 14px;
  line-height: 1.3;
  word-wrap: break-word;
  overflow-wrap: break-word;
  hyphens: auto;
  display: -webkit-box;
  -webkit-line-clamp: 3;
  line-clamp: 3;
  -webkit-box-orient: vertical;
  overflow: hidden;
}

.funding-preview {
  font-size: 12px;
}

.expanded-content {
  border-left: 4px solid #1976d2;
  margin-left: 8px;
}

.transition-all {
  transition: all 0.2s ease;
}

// Staggered fade+slide-in for funding cards (initial reveal & "show more"),
// delay per card comes from --funding-enter-delay set on each v-for item
.funding-card-anim-enter {
  opacity: 0;
  transform: translateY(16px);
}

.funding-card-anim-enter-active {
  transition: opacity 0.35s ease, transform 0.35s ease;
  transition-delay: var(--funding-enter-delay, 0ms);
}

.funding-card-anim-move {
  transition: transform 0.3s ease;
}

// Refresh Card Styles
.refresh-card {
  background: linear-gradient(135deg, #eeeeee 0%, #e0e0e0 100%);
  border: 2px dashed #9e9e9e;
  opacity: 0.9;
  min-height: 160px;
  max-height: 160px;
  overflow: hidden;

  .card-content {
    display: flex;
    flex-direction: column;
    height: 100%;
    min-height: 148px; // Account for padding - same as funding cards
  }

  .flex-spacer {
    flex: 1;
  }

  .refresh-icon {
    font-size: 1.2em;
    width: 34px;
    height: 34px;
    border-radius: 50%;
    background: rgba(0, 0, 0, 0.08);
    display: flex;
    align-items: center;
    justify-content: center;
    color: #616161;

    .rotating {
      animation: spin 2s linear infinite;
    }
  }

  &:hover {
    border-color: #616161;
    transform: translateY(-2px);
    opacity: 1;
  }

  &.selected {
    background: linear-gradient(135deg, #9e9e9e 0%, #757575 100%);
    border: 2px solid #9e9e9e;
    color: white;

    .refresh-icon {
      background: white;
      color: #616161;
    }
  }

  &.loading {
    background: linear-gradient(135deg, #9e9e9e 0%, #757575 100%);
    border: 2px solid #9e9e9e;
    color: white;
    cursor: not-allowed;

    .refresh-icon {
      background: white;
      color: #616161;
    }

    &:hover {
      transform: none;
    }
  }
}

@keyframes spin {
  0% {
    transform: rotate(0deg);
  }

  100% {
    transform: rotate(360deg);
  }
}

// Fehlanzeige Card Styles
.fehlanzeige-card {
  background: linear-gradient(135deg, #ffebee 0%, #ffcdd2 100%);
  border: 2px dashed #f44336;
  opacity: 0.9;
  min-height: 160px;
  max-height: 160px;
  overflow: hidden;

  .card-content {
    display: flex;
    flex-direction: column;
    height: 100%;
    min-height: 148px; // Account for padding - same as funding cards
  }

  .flex-spacer {
    flex: 1;
  }

  .fehlanzeige-icon {
    font-size: 1.2em;
    width: 34px;
    height: 34px;
    border-radius: 50%;
    background: rgba(244, 67, 54, 0.2);
    display: flex;
    align-items: center;
    justify-content: center;
    color: #f44336;
  }

  &:hover {
    border-color: #d32f2f;
    transform: translateY(-2px);
    opacity: 1;
  }

  &.selected {
    background: linear-gradient(135deg, #f44336 0%, #d32f2f 100%);
    border: 2px solid #f44336;
    color: white;

    .fehlanzeige-icon {
      background: white;
      color: #f44336;
    }
  }
}

// Responsive adjustments
@media (max-width: 1023px) {
  .funding-card {
    min-height: 140px;
  }

  .refresh-card {
    min-height: 140px;
    max-height: 140px;
  }

  .fehlanzeige-card {
    min-height: 140px;
    max-height: 140px;
  }
}

@media (max-width: 767px) {
  .funding-card {
    min-height: 120px;
  }

  .funding-title {
    font-size: 13px;
    min-height: 35px;
  }

  .refresh-card {
    min-height: 140px;
    max-height: 140px;
  }

  .fehlanzeige-card {
    min-height: 140px;
    max-height: 140px;
  }
}
</style>
