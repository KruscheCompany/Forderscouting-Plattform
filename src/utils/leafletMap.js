import L from "leaflet";
import "leaflet/dist/leaflet.css";

const HOST = "https://sgx.geodatenzentrum.de";
const tileUrl = (layer) => `${HOST}/wmts_basemapde/tile/1.0.0/${layer}/default/GLOBAL_WEBMERCATOR/{z}/{y}/{x}.png`;
const BACKGROUNDS = {
  grey: tileUrl("de_basemapde_web_raster_grau"),
  color: tileUrl("de_basemapde_web_raster_farbe"),
};
const BORDERS_URL = `${HOST}/wms_vg250`;

export const DEFAULT_VIEW = { center: [54.57, 8.95], zoom: 9 };

const link = (href, text) => `<a href="${href}" target="_blank" rel="noopener noreferrer">${text}</a>`;
const attribution = () =>
  `© GeoBasis-DE / ${link("https://www.bkg.bund.de", "BKG")} (${new Date().getFullYear()}) ` +
  link("https://creativecommons.org/licenses/by/4.0/", "CC BY 4.0");

// Wheel distance for one zoom level: about a doubling pinch, or half a notch of a mouse wheel.
const PINCH_PER_LEVEL = 50;
const LINE_HEIGHT = 20;

// Browsers report a trackpad pinch as a wheel event with ctrlKey, Safari as
// gesture events. Left alone, both zoom the whole page instead of the map.
function zoomOnPinch(map, element) {
  let distance = 0;
  let gestureZoom = 0;
  const zoomTo = (event, zoom) => map.setZoomAround(map.mouseEventToContainerPoint(event), zoom);

  const onWheel = (event) => {
    if (!event.ctrlKey && !event.metaKey) return;
    event.preventDefault();
    event.stopPropagation();
    distance += event.deltaMode === 1 ? event.deltaY * LINE_HEIGHT : event.deltaY;
    if (Math.abs(distance) < PINCH_PER_LEVEL) return;
    zoomTo(event, map.getZoom() - Math.sign(distance));
    distance = 0;
  };
  const onGestureStart = (event) => {
    event.preventDefault();
    gestureZoom = map.getZoom();
  };
  const onGestureChange = (event) => {
    event.preventDefault();
    const zoom = Math.round(gestureZoom + Math.log2(event.scale));
    if (zoom !== map.getZoom()) zoomTo(event, zoom);
  };

  // Capturing, so that Leaflet's own wheel zoom does not handle the event too.
  const options = { capture: true, passive: false };
  element.addEventListener("wheel", onWheel, options);
  element.addEventListener("gesturestart", onGestureStart, options);
  element.addEventListener("gesturechange", onGestureChange, options);
  return () => {
    element.removeEventListener("wheel", onWheel, options);
    element.removeEventListener("gesturestart", onGestureStart, options);
    element.removeEventListener("gesturechange", onGestureChange, options);
  };
}

const bordersAttribution = () =>
  `${link("https://sg.geodatenzentrum.de/web_public/gdz/datenquellen/datenquellen_vg_nuts.pdf", "VG250")} ` +
  link("https://www.govdata.de/dl-de/by-2-0", "dl-de/by-2-0");

/**
 * A map on the official basemap.de tiles.
 *
 * @param {HTMLElement} element
 * @param {{ onTilesFailed?: (failed: boolean) => void, zoomLabels: { in: string, out: string } }} options
 * @returns {{ map: L.Map, applySettings: (settings: object) => void, destroy: () => void }}
 */
export function createMap(element, { onTilesFailed = () => {}, zoomLabels }) {
  const map = L.map(element, { zoomControl: false, scrollWheelZoom: false, minZoom: 5, maxZoom: 18 });
  L.control.zoom({ zoomInTitle: zoomLabels.in, zoomOutTitle: zoomLabels.out }).addTo(map);
  map.attributionControl.setPrefix(false);
  map.setView(DEFAULT_VIEW.center, DEFAULT_VIEW.zoom);

  // The wheel scrolls the page until the user has clicked into the map.
  map.on("click focus", () => map.scrollWheelZoom.enable());
  map.on("mouseout blur", () => map.scrollWheelZoom.disable());

  const stopPinch = zoomOnPinch(map, element);

  // Anonymous requests keep the tile server from setting its cookie, and it
  // does not learn which page the map is on.
  const requests = { crossOrigin: "anonymous", referrerPolicy: "no-referrer", maxZoom: 18 };
  const tiles = L.tileLayer(BACKGROUNDS.grey, { ...requests, attribution: attribution() });
  const borders = L.tileLayer.wms(BORDERS_URL, {
    ...requests,
    layers: "vg250_vwg",
    format: "image/png",
    transparent: true,
    version: "1.3.0",
    tileSize: 512,
    zIndex: 2,
    className: "map-borders",
    attribution: bordersAttribution(),
  });
  tiles.on("tileerror", () => onTilesFailed(true));
  tiles.on("tileload", () => onTilesFailed(false));
  tiles.addTo(map);

  const observer = new ResizeObserver(() => map.invalidateSize());
  observer.observe(element);

  return {
    map,
    applySettings(settings) {
      const url = BACKGROUNDS[settings.background];
      if (tiles._url !== url) tiles.setUrl(url);
      if (settings.borders) borders.addTo(map);
      else borders.remove();
    },
    destroy() {
      observer.disconnect();
      stopPinch();
      map.remove();
    },
  };
}

// Leaflet names only <img> markers. Clustering adds and removes them, each time with a new element.
export const nameMarker = (marker, name) =>
  marker.on("add", () => marker.getElement().setAttribute("aria-label", name));

// Drawn inline: the bundler breaks the paths of Leaflet's own marker images.
export function pinIcon(color) {
  return L.divIcon({
    className: "map-pin",
    html: `<svg viewBox="0 0 24 32" width="26" height="34" aria-hidden="true"><path d="M12 1C5.9 1 1 5.9 1 12c0 8 11 19 11 19s11-11 11-19C23 5.9 18.1 1 12 1z" fill="${color}" stroke="#fff" stroke-width="1.5"/><circle cx="12" cy="12" r="4" fill="#fff"/></svg>`,
    iconSize: [26, 34],
    iconAnchor: [13, 34],
    tooltipAnchor: [0, -30],
  });
}
