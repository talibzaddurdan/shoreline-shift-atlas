import L from "leaflet";
import "leaflet/dist/leaflet.css";
import { setWorkerUrl } from "maplibre-gl";
import "maplibre-gl/dist/maplibre-gl.css";
import "@maplibre/maplibre-gl-leaflet";
import workerUrl from "maplibre-gl/dist/maplibre-gl-worker.mjs?worker&url";
import { useEffect, useRef } from "react";

import type { Region } from "@/lib/coast-data";
import { progress, zoneGeometry } from "@/lib/coast-model";

type ZoneLayers = { baseline: L.Polyline; current: L.Polyline; changed: L.Polygon };

export default function CoastMap({ region, year }: { region: Region; year: number }) {
  const el = useRef<HTMLDivElement>(null);
  const map = useRef<L.Map | null>(null);
  const group = useRef<L.LayerGroup | null>(null);
  const layers = useRef<ZoneLayers[]>([]);

  useEffect(() => {
    if (!el.current) return;
    setWorkerUrl(workerUrl);
    const m = L.map(el.current, { center: region.center, zoom: region.zoom, minZoom: 4 });
    L.maplibreGL({ style: "https://tiles.openfreemap.org/styles/dark" }).addTo(m);
    group.current = L.layerGroup().addTo(m);
    map.current = m;
    return () => {
      m.remove();
      map.current = null;
      group.current = null;
    };
    // The map is created once; later region changes fly to the new view.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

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
