<template>
  <q-dialog :value="value" @input="$emit('input', $event)">
    <q-card class="dialog radius-20 q-pa-lg" role="alertdialog" :aria-label="title">
      <h3 class="title font-20 text-weight-bold q-mt-none q-mb-sm">{{ title }}</h3>
      <p class="font-16">{{ text }}</p>
      <div class="row justify-end buttons">
        <q-btn v-close-popup outline no-caps color="primary" class="radius-6" :label="cancelLabel || $t('Cancel')" />
        <q-btn unelevated no-caps color="primary" class="radius-6" :label="confirmLabel" @click="$emit('confirm')" />
      </div>
    </q-card>
  </q-dialog>
</template>

<script>
export default {
  name: "IdeaConfirm",
  props: {
    value: { type: Boolean, required: true },
    title: { type: String, required: true },
    text: { type: String, required: true },
    confirmLabel: { type: String, required: true },
    cancelLabel: { type: String, default: null },
  },
};
</script>

<style lang="sass" scoped>
.dialog
  width: 520px
  max-width: 100%

.title
  line-height: 1.3

.buttons
  gap: 8px
</style>
