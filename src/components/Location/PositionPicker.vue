<template>
  <div ref="map" class="picker" role="region" :aria-label="$t('administrativeAreas.positionPickerHint')" />
</template>

<script>
import L from "leaflet";
import { createMap, pinIcon } from "src/utils/leafletMap";

const round = (value) => Number(value.toFixed(5));

export default {
  name: "PositionPicker",
  props: {
    // [latitude, longitude], or null while there is none
    position: { type: Array, default: null },
  },
  watch: {
    position: "showPosition",
  },
  methods: {
    pick({ lat, lng }) {
      this.picked = true;
      this.$emit("pick", { latitude: round(lat), longitude: round(lng) });
    },
    showPosition() {
      const { map } = this.leaflet;
      if (!this.position) {
        this.marker.remove();
        return;
      }
      this.marker.setLatLng(this.position).addTo(map);
      // After a click or drag the map stays where the user is looking.
      if (!this.picked) map.setView(this.position, Math.max(map.getZoom(), 12));
      this.picked = false;
    },
  },
  mounted() {
    // Not in data(): Vue must not make Leaflet's objects reactive.
    this.picked = false;
    this.leaflet = createMap(this.$refs.map, {
      zoomLabels: { in: this.$t("regionDashboard.map.zoomIn"), out: this.$t("regionDashboard.map.zoomOut") },
    });
    this.marker = L.marker([0, 0], { icon: pinIcon("#0050ff"), draggable: true, keyboard: false });
    this.marker.on("dragend", () => this.pick(this.marker.getLatLng()));
    this.leaflet.map.on("click", ({ latlng }) => this.pick(latlng));
    this.showPosition();
  },
  beforeDestroy() {
    this.leaflet.destroy();
  },
};
</script>

<style lang="sass" scoped>
.picker
  height: 240px
  border-radius: 6px
  isolation: isolate
</style>
