<template>
  <div>
    <q-select outlined dense emit-value map-options class="no-shadow input-radius-6" :value="value"
      :options="candidates" option-value="id" option-label="fullName" :loading="loading"
      :label="$t('projectCreate.owner')"
      :rules="[(val) => !!val || $t('Required')]" @input="$emit('input', $event)" />
    <p v-if="!loading && !failed && candidates.length === 0" class="text-negative font-14 q-mt-xs q-mb-none">
      {{ $t("projectCreateNoMunicipalityUsers") }}
    </p>
  </div>
</template>

<script>
export default {
  name: "OwnerSelect",
  props: {
    municipalityId: { type: Number, required: true },
    value: { type: Number, default: null },
  },
  data() {
    return {
      candidates: [],
      loading: false,
      failed: false,
    };
  },
  watch: {
    municipalityId: {
      immediate: true,
      handler() {
        this.load();
      },
    },
  },
  methods: {
    async load() {
      this.loading = true;
      this.$emit("input", null);
      const municipalityId = this.municipalityId;
      const candidates = await this.$store.dispatch("municipality/getOwnerCandidates", municipalityId);
      if (municipalityId !== this.municipalityId) return;
      // The store has already shown the error.
      this.failed = !candidates;
      this.candidates = (candidates || []).map((c) => ({ ...c, fullName: c.fullName || `#${c.id}` }));
      this.loading = false;
    },
  },
};
</script>
