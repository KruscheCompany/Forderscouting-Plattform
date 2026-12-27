<template>
  <q-badge rounded :color="meta.color" :text-color="meta.textColor" class="q-px-sm q-py-xs">
    <q-icon :name="meta.icon" size="14px" class="q-mr-xs" />
    {{ $t(meta.label) }}
  </q-badge>
</template>

<script>
import { IDEA_STATUS_META } from "src/utils/ideas";

export default {
  name: "IdeaStatusChip",
  props: {
    status: { type: String, required: true },
  },
  computed: {
    meta() {
      return IDEA_STATUS_META[this.status] || IDEA_STATUS_META.open;
    },
  },
};
</script>
