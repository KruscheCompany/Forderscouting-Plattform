<template>
  <q-item v-ripple clickable :to="to" class="menu-link" :class="{ 'menu-link--active': active }" role="link"
    :aria-current="active ? 'page' : null" :aria-label="mini ? $t(link.meta.title) : null"
    :title="mini ? $t(link.meta.title) : null">
    <q-item-section v-if="showIcon" avatar>
      <img class="icon-blue" alt="" :src="link.icon" />
      <q-badge v-if="mini && count > 0" rounded floating color="red">{{ count }}</q-badge>
    </q-item-section>
    <q-item-section v-if="!mini">{{ $t(link.meta.title) }}</q-item-section>
    <q-item-section v-if="!mini && count > 0" side>
      <span role="img" :aria-label="$t('ideas.waiting', { count })">
        <q-badge rounded color="red">{{ count }}</q-badge>
      </span>
    </q-item-section>
  </q-item>
</template>

<script>
const START_TABS = { "/watchlist": "projectIdeas", "/catkeytags": "keywords/Tags" };

export default {
  name: "MenuLink",
  props: {
    link: { type: Object, required: true },
    active: { type: Boolean, default: false },
    mini: { type: Boolean, default: false },
    showIcon: { type: Boolean, default: false },
    count: { type: Number, default: 0 },
  },
  computed: {
    to() {
      const { path } = this.link;
      return START_TABS[path] ? { path, query: { tab: START_TABS[path] } } : { path };
    },
  },
};
</script>
