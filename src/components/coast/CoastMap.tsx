import L from "leaflet";
import "leaflet/dist/leaflet.css";
import { setWorkerUrl } from "maplibre-gl";
import "maplibre-gl/dist/maplibre-gl.css";
import "@maplibre/maplibre-gl-leaflet";
import workerUrl from "maplibre-gl/dist/maplibre-gl-worker.mjs?worker&url";
import { useEffect, useRef } from "react";

import type { LatLng, Region } from "@/lib/coast-data";
import { progress, zoneGeometry } from "@/lib/coast-model";

type ZoneLayers = { baseline: L.Polyline; current: L.Polyline; changed: L.Polygon };

export type Basemap = "dark" | "satellite";

const ESRI_IMAGERY =
  "https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/{z}/{y}/{x}";

export default function CoastMap({
  region,
  year,
  basemap,
  picking,
  pin,
  onPick,
}: {
  region: Region;
  year: number;
  basemap: Basemap;
  /** When true, a click on the map reports its coordinates through onPick. */
  picking: boolean;
  pin: LatLng | null;
  onPick: (lat: number, lng: number) => void;
}) {
  const el = useRef<HTMLDivElement>(null);
  const map = useRef<L.Map | null>(null);
  const basemaps = useRef<Record<Basemap, L.Layer> | null>(null);
  const marker = useRef<L.CircleMarker | null>(null);
  const pick = useRef({ picking, onPick });
  pick.current = { picking, onPick };
  const group = useRef<L.LayerGroup | null>(null);
  const layers = useRef<ZoneLayers[]>([]);

  useEffect(() => {
    if (!el.current) return;
    setWorkerUrl(workerUrl);
    const m = L.map(el.current, {
      center: region.center,
      zoom: region.zoom,
      minZoom: 3,
      maxZoom: 18,
    });
    basemaps.current = {
      dark: L.maplibreGL({ style: "https://tiles.openfreemap.org/styles/dark" }),
      satellite: L.tileLayer(ESRI_IMAGERY, {
        maxZoom: 18,
        attribution: "Imagery © Esri, Maxar, Earthstar Geographics, and the GIS User Community",
      }),
    };
    m.on("click", (e) => {
      if (!pick.current.picking) return;
      const p = e.latlng.wrap();
      pick.current.onPick(Number(p.lat.toFixed(5)), Number(p.lng.toFixed(5)));
    });
    group.current = L.layerGroup().addTo(m);
    map.current = m;
    return () => {
      m.remove();
      map.current = null;
      group.current = null;
      basemaps.current = null;
      marker.current = null;
    };
    // The map is created once; later region changes fly to the new view.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    const m = map.current;
    const all = basemaps.current;
    if (!m || !all) return;
    const other = all[basemap === "dark" ? "satellite" : "dark"];
    if (m.hasLayer(other)) m.removeLayer(other);
    if (!m.hasLayer(all[basemap])) all[basemap].addTo(m);
  }, [basemap]);

  // Leaflet owns this element's classes, so the crosshair class is toggled by hand.
  useEffect(() => {
    el.current?.classList.toggle("cs-picking", picking);
  }, [picking]);

  useEffect(() => {
    const m = map.current;
    if (!m) return;
    marker.current?.remove();
    marker.current = null;
    if (!picking || !pin) return;
    marker.current = L.circleMarker(pin, {
      className: "cs-pin",
      radius: 8,
      interactive: false,
    }).addTo(m);
    if (!m.getBounds().pad(-0.1).contains(pin)) {
      m.flyTo(pin, Math.max(m.getZoom(), 9), { duration: 1.2 });
    }
  }, [picking, pin]);

  useEffect(() => {
    const m = map.current;
    const g = group.current;
    if (!m || !g) return;
    g.clearLayers();
    layers.current = region.zones.map((zone) => {
      const changed = L.polygon([], { className: "cs-changed", stroke: false }).addTo(g);
      const baseline = L.polyline([], { className: "cs-baseline", interactive: false }).addTo(g);
      const current = L.polyline([], { className: "cs-current", interactive: false }).addTo(g);
      changed.bindTooltip(`${zone.name} · ${region.changeLabel.toLowerCase()}`, { sticky: true });
      return { baseline, current, changed };
    });
    m.flyTo(region.center, region.zoom, { duration: 1.2 });
  }, [region]);

  useEffect(() => {
    const share = progress(region, year);
    region.zones.forEach((zone, i) => {
      const l = layers.current[i];
      if (!l) return;
      const geo = zoneGeometry(zone, share);
      l.baseline.setLatLngs(geo.baseline);
      l.current.setLatLngs(geo.current);
      l.changed.setLatLngs(geo.changed);
    });
  }, [region, year]);

  return (
    <div
      ref={el}
      data-testid="coast-map"
      className="h-full w-full"
      aria-label={`Map of ${region.name}, ${region.focus}`}
    />
  );
}
