<template>
  <div v-if="items.length" class="funding-source-logos row items-center no-wrap" @click="onClick">
    <span v-for="item in visibleItems" :key="item.key" class="funding-source-logo" :style="circleStyle">
      <img v-if="item.src" :src="item.src" :alt="item.title" crossorigin="anonymous" @error="onImageError(item.key)" />
      <q-icon v-else :name="item.icon" :size="iconSize" color="grey-7" />
      <q-tooltip>{{ item.title }}</q-tooltip>
    </span>
    <span v-if="hiddenItems.length" class="funding-source-logo funding-source-more" :style="circleStyle">
      +{{ hiddenItems.length }}
      <q-tooltip>{{ hiddenItems.map(item => item.title).join(", ") }}</q-tooltip>
    </span>
  </div>
</template>

<script>
import {
  GENERIC_SOURCE_ICONS,
  fundingSourcesSignature,
  resolveFundingSourceLogo
} from "src/utils/fundingSourceLogo";

const MAX_VISIBLE = 3;

export default {
  name: "FundingSourceLogos",
  props: {
    sources: { type: Array, default: () => [] },
    size: { type: Number, default: 22 },
    // Inside a clickable card the logos should not open the card; inside a
    // clickable list item (filter menu) the click must reach the item.
    stopClick: { type: Boolean, default: true }
  },
  data() {
    return {
      failedAttempts: {}
    };
  },
  computed: {
    items() {
      return (this.sources || []).map(source => {
        const normalized = {
          key: source.key,
          title: source.title,
          logoUrl: source.logoUrl || source.logo?.url || null
        };
        const { primary, fallback } = resolveFundingSourceLogo(normalized, process.env.VUE_APP_MAIN_URL);
        const attempts = this.failedAttempts[source.key] || 0;
        const candidates = [primary, fallback].filter(Boolean);
        return {
          key: source.key,
          title: source.title,
          src: candidates[attempts] || null,
          icon: GENERIC_SOURCE_ICONS[source.key] || GENERIC_SOURCE_ICONS.default
        };
      });
    },
    visibleItems() {
      return this.items.slice(0, MAX_VISIBLE);
    },
    hiddenItems() {
      return this.items.slice(MAX_VISIBLE);
    },
    circleStyle() {
      return { width: `${this.size}px`, height: `${this.size}px`, fontSize: `${Math.round(this.size * 0.45)}px` };
    },
    iconSize() {
      return `${Math.round(this.size * 0.65)}px`;
    },
    sourcesSignature() {
      return fundingSourcesSignature(this.sources);
    }
  },
  watch: {
    sourcesSignature() {
      this.failedAttempts = {};
    }
  },
  methods: {
    onClick(event) {
      if (this.stopClick) event.stopPropagation();
    },
    onImageError(key) {
      this.$set(this.failedAttempts, key, (this.failedAttempts[key] || 0) + 1);
    }
  }
};
</script>

<style lang="scss" scoped>
.funding-source-logos {
  gap: 4px;
}

.funding-source-logo {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  flex: 0 0 auto;
  border-radius: 50%;
  overflow: hidden;
  background: #eceff1;
  box-shadow: 0 0 0 2px #fff;
  font-weight: 600;
  color: #455a64;

  // Crops to the circle without object-fit: html2canvas (PDF export) does
  // not support object-fit and would squash the flags.
  img {
    flex: 0 0 auto;
    height: 100%;
    width: auto;
    max-width: none;
  }
}
</style>
