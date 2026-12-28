<template>
  <nav :aria-label="$t('menu.main')">
    <MenuLink v-for="link in menu.links" :key="link.path" :link="link" show-icon :mini="mini"
      :active="activePath === link.path" :count="link.path === '/ideas' ? ideaSummary.count : 0" />

    <q-separator v-if="menu.groups.length" class="menu-separator" />

    <template v-for="group in menu.groups">
      <q-btn v-if="mini" :key="group.id" flat no-caps class="menu-flyout-button"
        :class="{ 'menu-link--active': group.id === activeGroup }" :aria-label="$t(group.title)"
        :title="$t(group.title)" aria-haspopup="true" :aria-expanded="String(flyout === group.id)">
        <img class="icon-blue" alt="" :src="group.icon" />
        <q-menu anchor="top right" self="top left" :offset="[12, 14]" content-class="menu-flyout"
          @show="flyout = group.id" @hide="closeFlyout(group.id)">
          <div class="menu-flyout__title">{{ $t(group.title) }}</div>
          <MenuLink v-for="link in group.links" :key="link.path" v-close-popup :link="link"
            :active="activePath === link.path" />
        </q-menu>
      </q-btn>

      <div v-else :key="group.id">
        <q-item v-ripple clickable class="menu-link" role="button" :aria-expanded="String(isOpen(group.id))"
          :class="{ 'menu-link--active': group.id === activeGroup && !isOpen(group.id) }" @click="toggle(group.id)"
          @keydown.native.space.prevent="toggle(group.id)">
          <q-item-section avatar><img class="icon-blue" alt="" :src="group.icon" /></q-item-section>
          <q-item-section>{{ $t(group.title) }}</q-item-section>
          <q-item-section side>
            <q-icon name="expand_more" color="primary" class="menu-chevron"
              :class="{ 'rotate-180': isOpen(group.id) }" />
          </q-item-section>
        </q-item>
        <q-slide-transition>
          <div v-show="isOpen(group.id)" class="menu-group" role="group" :aria-label="$t(group.title)">
            <MenuLink v-for="link in group.links" :key="link.path" :link="link" :active="activePath === link.path" />
          </div>
        </q-slide-transition>
      </div>
    </template>

    <q-item v-if="$q.screen.lt.md" v-ripple clickable class="menu-link" role="button"
      @click="$store.dispatch('userCenter/logout')">
      <q-item-section avatar><q-icon name="logout" /></q-item-section>
      <q-item-section>{{ $t("logout") }}</q-item-section>
    </q-item>
  </nav>
</template>

<script>
import MenuLink from "components/MenuLink.vue";
import { showInMenu } from "src/router/access";
import { MENU_GROUPS, buildMenu } from "src/router/menu";
import { preferencesOf } from "src/utils/preferences";

export default {
  name: "links",
  components: { MenuLink },
  props: {
    mini: { type: Boolean, default: false },
  },
  data() {
    return {
      activePath: "",
      flyout: null,
      toggled: {},
    };
  },
  computed: {
    dashboardRoutes() {
      return this.$router.options.routes.find(({ path }) => path === "/dashboard").children;
    },
    ideaSummary() {
      return this.$store.getters["idea/summary"];
    },
    menu() {
      const roleType = this.$store.state.userCenter.user?.user?.role?.type;
      const { ideaSummary } = this;
      return buildMenu(this.dashboardRoutes.filter((link) => showInMenu(link, { roleType, ideaSummary })));
    },
    activeGroup() {
      return MENU_GROUPS.find(({ paths }) => paths.includes(this.activePath))?.id;
    },
    savedMenu() {
      return preferencesOf(this.$store.state.userCenter.user?.userDetails).menu;
    },
  },
  created() {
    this.$store.dispatch("idea/fetchSummary");
  },
  methods: {
    isOpen(id) {
      return id in this.toggled ? this.toggled[id] : Boolean(this.savedMenu.openGroups?.includes(id));
    },
    toggle(id) {
      this.$set(this.toggled, id, !this.isOpen(id));
      const openGroups = MENU_GROUPS.map((group) => group.id).filter(this.isOpen);
      this.$store.dispatch("userCenter/savePreferences", { menu: { ...this.savedMenu, openGroups } });
    },
    closeFlyout(id) {
      if (this.flyout === id) this.flyout = null;
    },
  },
  watch: {
    "$route.path": {
      immediate: true,
      handler(path) {
        // Detail pages have no menu entry; the section they were opened from stays highlighted.
        if (this.dashboardRoutes.some(({ path: linkPath, meta }) => linkPath === path && meta.showInNavigation)) {
          this.activePath = path;
        }
      },
    },
    activeGroup: {
      immediate: true,
      handler(id) {
        if (id) this.$set(this.toggled, id, true);
      },
    },
  },
};
</script>
