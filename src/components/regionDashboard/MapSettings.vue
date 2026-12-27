<template>
  <q-btn outline no-caps color="primary" class="radius-6 bg-white" icon="tune"
    :label="$t('regionDashboard.map.settings.title')">
    <q-menu anchor="bottom right" self="top right" :offset="[0, 6]" content-style="z-index: 6000">
      <div class="q-pa-md settings">
        <div v-for="{ key, options } in choices" :key="key" class="q-mb-md">
          <div class="font-14 text-weight-600 q-mb-xs">{{ $t(`regionDashboard.map.settings.${key}`) }}</div>
          <q-option-group dense type="radio" color="primary" :value="settings[key]" :options="options"
            @input="change(key, $event)" />
        </div>
        <q-toggle dense left-label color="primary" class="toggle" :label="$t('regionDashboard.map.settings.borders')"
          :value="settings.borders" @input="change('borders', $event)" />
        <q-btn flat dense no-caps color="primary" class="q-mt-sm" icon="restart_alt" :disable="!isChanged"
          :label="$t('regionDashboard.map.settings.reset')" @click="$emit('change', {})" />
      </div>
    </q-menu>
  </q-btn>
</template>

<script>
import { MAP_OPTIONS, changedMapSettings } from "src/utils/mapSettings";

export default {
  name: "MapSettings",
  props: {
    settings: { type: Object, required: true },
  },
  computed: {
    choices() {
      return ["background", "colorBy"].map((key) => ({
        key,
        options: MAP_OPTIONS[key].map((value) => ({
          value,
          label: this.$t(`regionDashboard.map.settings.${key}Options.${value}`),
        })),
      }));
    },
    isChanged() {
      return Object.keys(changedMapSettings(this.settings)).length > 0;
    },
  },
  methods: {
    change(key, value) {
      this.$emit("change", changedMapSettings({ ...this.settings, [key]: value }));
    },
  },
};
</script>

<style lang="sass" scoped>
.settings
  min-width: 240px
  color: #1b2a78

.toggle
  display: flex
  justify-content: space-between
  min-height: 32px
</style>
