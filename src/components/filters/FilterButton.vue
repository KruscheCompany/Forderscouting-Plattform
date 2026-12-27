<template>
  <q-btn no-caps icon="filter_alt" color="primary" class="radius-6" :flat="!expanded" :unelevated="expanded"
    label="Filter" :aria-expanded="expanded ? 'true' : 'false'" @click="$emit('update:expanded', !expanded)">
    <q-badge v-if="activeCount" floating color="orange-9">{{ activeCount }}</q-badge>
  </q-btn>
</template>

<script>
export default {
  name: "FilterButton",
  props: {
    expanded: { type: Boolean, default: false },
    activeCount: { type: Number, default: 0 },
  },
};
</script>
