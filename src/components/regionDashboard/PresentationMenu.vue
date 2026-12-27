<template>
  <q-btn outline no-caps color="primary" class="radius-6 bg-white" icon="mdi-eye-outline"
    :label="$t('regionDashboard.presentationView')">
    <q-menu anchor="bottom right" self="top right" :offset="[0, 6]">
      <q-list class="q-py-sm">
        <q-item v-for="block in blocks" :key="block" tag="label">
          <q-item-section>{{ $t(`regionDashboard.blocks.${block}`) }}</q-item-section>
          <q-item-section side>
            <q-toggle dense color="primary" :value="visible.includes(block)" @input="toggle(block, $event)" />
          </q-item-section>
        </q-item>
      </q-list>
    </q-menu>
  </q-btn>
</template>

<script>
import { DASHBOARD_BLOCKS } from "src/utils/regionDashboard";

export default {
  name: "PresentationMenu",
  props: {
    visible: { type: Array, required: true },
  },
  data() {
    return { blocks: DASHBOARD_BLOCKS };
  },
  methods: {
    toggle(block, shown) {
      this.$emit(
        "hide",
        DASHBOARD_BLOCKS.filter((item) => (item === block ? !shown : !this.visible.includes(item)))
      );
    },
  },
};
</script>
