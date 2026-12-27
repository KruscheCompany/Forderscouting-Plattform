<template>
  <div v-if="pages > 1" class="row justify-center q-mb-lg">
    <q-pagination :value="pagination.page" :max="pages" :max-pages="$q.screen.xs ? 4 : 7" boundary-numbers direction-links
      @input="$emit('page', $event)" />
  </div>
</template>

<script>
export default {
  name: "IdeaPager",
  props: {
    // { page, pageSize, total }
    pagination: { type: Object, required: true },
  },
  computed: {
    pages() {
      return Math.ceil(this.pagination.total / this.pagination.pageSize);
    },
  },
};
</script>
