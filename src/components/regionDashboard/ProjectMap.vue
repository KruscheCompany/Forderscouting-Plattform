<template>
  <section class="region-card" :class="{ expanded }">
    <div class="card-head">
      <h2 class="map-title">{{ $t("regionDashboard.map.title") }}</h2>
      <div class="row items-center q-gutter-x-sm">
        <MapSettings :settings="settings" @change="saveSettings" />
        <q-btn flat round dense color="primary" :icon="expanded ? 'fullscreen_exit' : 'fullscreen'"
          :aria-label="fullscreenLabel" @click="toggleFullscreen">
          <q-tooltip>{{ fullscreenLabel }}</q-tooltip>
        </q-btn>
      </div>
    </div>
    <slot name="filters" />
    <p v-if="tilesFailed" class="notice" role="status">{{ $t("regionDashboard.map.tilesFailed") }}</p>
    <div ref="map" class="map" role="region" :aria-label="$t('regionDashboard.map.title')" />
    <div v-if="legend.length" class="legend">
      <span v-for="entry in legend" :key="entry.id">
        <i :style="{ background: entry.color }" />
        {{ entry.title || $t("regionDashboard.noCategory") }} ({{ entry.count }})
      </span>
    </div>
    <div class="card-foot">
      <span v-if="!pins.length">{{ $t("regionDashboard.map.empty") }}</span>
      <span v-else>{{ $t("regionDashboard.map.hint") }}</span>
      <span v-if="withoutPosition">{{ $t("regionDashboard.map.withoutPosition", { count: withoutPosition }) }}</span>
    </div>
    <RequestAccessDialog :id="requestProjectId" tab="projectIdeas" type="view" :dialogState="requestDialog"
      @update="(requestDialog = $event), (requestProjectId = null)" />
  </section>
</template>

<script>
import L from "leaflet";
import "leaflet.markercluster";
import "leaflet.markercluster/dist/MarkerCluster.css";
import { colors as quasarColors } from "quasar";
import MapSettings from "components/regionDashboard/MapSettings.vue";
import RequestAccessDialog from "components/data/RequestAccessDialog.vue";
import openProject from "src/mixins/openProject";
import projectStatusLabels from "src/mixins/projectStatusLabels";
import { createMap, nameMarker, pinIcon, DEFAULT_VIEW } from "src/utils/leafletMap";
import { mapSettings } from "src/utils/mapSettings";
import { categoryColors, categoryGroup, clusterGradient, legendEntries, mapPins } from "src/utils/projectMap";

export default {
  name: "ProjectMap",
  components: { MapSettings, RequestAccessDialog },
  mixins: [openProject, projectStatusLabels],
  props: {
    // Already filtered, the same rows as the project list shows.
    projects: { type: Array, required: true },
    // All categories of the region, so that filtering does not change the colours.
    categories: { type: Array, required: true },
    selectedCategories: { type: Array, default: () => [] },
  },
  data() {
    return { tilesFailed: false, expanded: false };
  },
  computed: {
    settings() {
      return mapSettings(this.$store.state.userCenter.user?.userDetails?.mapSettings);
    },
    colorBy() {
      return this.settings.colorBy;
    },
    pins() {
      if (this.colorBy === "status") return mapPins(this.projects, this.statusGroup);
      const colors = categoryColors(this.categories);
      return mapPins(this.projects, (project) => categoryGroup(project, colors, this.selectedCategories));
    },
    fullscreenLabel() {
      return this.$t(`regionDashboard.map.${this.expanded ? "exitFullscreen" : "fullscreen"}`);
    },
    legend() {
      return legendEntries(this.pins);
    },
    withoutPosition() {
      return this.projects.length - this.pins.length;
    },
  },
  watch: {
    pins: "drawPins",
    settings(settings) {
      this.leaflet.applySettings(settings);
    },
  },
  methods: {
    statusGroup({ status }) {
      const color = quasarColors.getPaletteColor(this.getStatusColor(status));
      return { id: status, title: this.getStatusText(status), color };
    },
    saveSettings(value) {
      this.$store.dispatch("userCenter/saveDisplaySetting", { key: "mapSettings", value });
    },
    // The page goes to full screen and the map covers it: menus and dialogs
    // hang on <body> and would be missing if only the map were full screen.
    toggleFullscreen() {
      this.expanded = !this.expanded;
      if (this.expanded) document.documentElement.requestFullscreen?.().catch(() => {});
      else this.leaveFullscreen();
    },
    leaveFullscreen() {
      if (document.fullscreenElement) document.exitFullscreen();
    },
    onFullscreenChange() {
      if (!document.fullscreenElement) this.expanded = false;
    },
    clusterIcon(cluster) {
      const colors = cluster.getAllChildMarkers().map((marker) => marker.options.color);
      return L.divIcon({
        className: "map-cluster",
        html: `<div style="background:${clusterGradient(colors)}"><span>${colors.length}</span></div>`,
        iconSize: [42, 42],
      });
    },
    // Built as nodes, not as HTML: titles are user input.
    tooltip({ title, village, categories }) {
      const element = document.createElement("div");
      [title, village, categories.join(", ")].filter(Boolean).forEach((text, index) => {
        const line = document.createElement(index ? "div" : "strong");
        line.textContent = text;
        element.appendChild(line);
      });
      return element;
    },
    drawPins() {
      const look = JSON.stringify(this.pins.map(({ id, position, group }) => [id, position, group]));
      if (look === this.drawnLook) return;
      this.drawnLook = look;
      this.cluster.clearLayers();
      this.cluster.addLayers(
        this.pins.map((pin) =>
          nameMarker(L.marker(pin.position, { icon: pinIcon(pin.group.color), color: pin.group.color }), pin.title)
            .bindTooltip(this.tooltip(pin), { direction: "top", className: "map-tooltip" })
            .on("click", () => this.openProject(pin.id))
            .on("keydown", ({ originalEvent }) => {
              if (![" ", "Enter"].includes(originalEvent.key)) return;
              originalEvent.preventDefault();
              this.openProject(pin.id);
            })
        )
      );
      this.showAllPins();
    },
    // Only when other projects are shown: a new colour must not move the map.
    showAllPins() {
      const shown = this.pins.map(({ id }) => id).sort((a, b) => a - b).join();
      if (shown === this.shownPins) return;
      this.shownPins = shown;
      if (this.pins.length) {
        this.leaflet.map.fitBounds(L.latLngBounds(this.pins.map(({ position }) => position)), {
          padding: [40, 40],
          maxZoom: 12,
        });
      } else {
        this.leaflet.map.setView(DEFAULT_VIEW.center, DEFAULT_VIEW.zoom);
      }
    },
  },
  mounted() {
    // Not in data(): Vue must not make Leaflet's objects reactive.
    this.leaflet = createMap(this.$refs.map, {
      onTilesFailed: (failed) => (this.tilesFailed = failed),
      zoomLabels: { in: this.$t("regionDashboard.map.zoomIn"), out: this.$t("regionDashboard.map.zoomOut") },
    });
    this.leaflet.applySettings(this.settings);
    document.addEventListener("fullscreenchange", this.onFullscreenChange);
    this.cluster = L.markerClusterGroup({
      iconCreateFunction: this.clusterIcon,
      showCoverageOnHover: false,
      maxClusterRadius: 45,
    });
    this.leaflet.map.addLayer(this.cluster);
    this.drawPins();
  },
  beforeDestroy() {
    document.removeEventListener("fullscreenchange", this.onFullscreenChange);
    this.leaveFullscreen();
    this.leaflet.destroy();
  },
};
</script>

<style lang="sass" scoped>
@import "./card"

// Above the page header, below menus and dialogs.
.expanded
  position: fixed
  inset: 0
  z-index: 3000
  border-radius: 0

  .map
    flex: 1
    height: auto
    max-height: none

.map-title
  margin: 0
  font-size: 23px
  line-height: 29px
  font-weight: 700

.map
  height: 480px
  max-height: 70vh
  border-radius: 10px
  // Leaflet's panes use z-indexes up to 1000.
  isolation: isolate

  ::v-deep
    // The borders come as thin pink lines.
    .map-borders
      filter: grayscale(1) brightness(.45)
      opacity: .55 !important

    .map-cluster div
      width: 42px
      height: 42px
      padding: 6px
      border-radius: 50%
      box-shadow: 0 2px 8px rgba(27, 42, 120, .3)

    .map-cluster span
      display: flex
      align-items: center
      justify-content: center
      width: 30px
      height: 30px
      border-radius: 50%
      background: #fff
      color: #1b2a78
      font-size: 13px
      font-weight: 700

    .map-tooltip
      max-width: 260px
      white-space: normal
      color: #1b2a78

.notice
  margin: 0
  padding: 8px 12px
  border-radius: 6px
  background: #fff4e0
  font-size: 14px
</style>
