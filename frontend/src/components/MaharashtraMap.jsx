import { useEffect, useRef } from "react";
import L from "leaflet";
import "leaflet/dist/leaflet.css";
import { CLUSTER_FALLBACK, PALETTE } from "../lib/theme.js";
import { fmt, pctText } from "../lib/format.js";

export default function MaharashtraMap({
  stations = [],
  clusterInfo = CLUSTER_FALLBACK,
  queryLat,
  queryLon,
  nearestStations = [],
  onSelectStation,
  onPickCoords,
}) {
  const containerRef = useRef(null);
  const mapRef = useRef(null);
  const layersRef = useRef({
    stations: null,
    links: null,
    pin: null,
    canvas: null,
  });

  const onSelectRef = useRef(onSelectStation);
  const onPickRef = useRef(onPickCoords);
  onSelectRef.current = onSelectStation;
  onPickRef.current = onPickCoords;

  // Initialize Leaflet map once
  useEffect(() => {
    if (!containerRef.current || mapRef.current) return;

    const map = L.map(containerRef.current, {
      center: [19.4, 76.2],
      zoom: 6,
      minZoom: 5,
      maxZoom: 16,
      zoomControl: true,
    });

    L.tileLayer("https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png", {
      attribution: "&copy; OpenStreetMap contributors",
      maxZoom: 18,
    }).addTo(map);

    const canvasRenderer = L.canvas({ padding: 0.5 });
    const stationsGroup = L.layerGroup().addTo(map);
    const linksGroup = L.layerGroup().addTo(map);
    const pinGroup = L.layerGroup().addTo(map);

    map.on("click", (e) => {
      const la = Number(e.latlng.lat.toFixed(4));
      const lo = Number(e.latlng.lng.toFixed(4));
      if (la >= 15 && la <= 23 && lo >= 72 && lo <= 82) {
        onPickRef.current?.(la, lo);
      }
    });

    mapRef.current = map;
    layersRef.current = {
      stations: stationsGroup,
      links: linksGroup,
      pin: pinGroup,
      canvas: canvasRenderer,
    };

    return () => {
      map.remove();
      mapRef.current = null;
    };
  }, []);

  // Render station circle markers whenever filtered stations change
  useEffect(() => {
    const group = layersRef.current.stations;
    const canvas = layersRef.current.canvas;
    if (!group || !canvas) return;

    group.clearLayers();

    stations.forEach((s) => {
      const info = clusterInfo[s.cluster_id] || CLUSTER_FALLBACK[s.cluster_id];
      const color = info?.color || PALETTE.teal;

      const marker = L.circleMarker([s.latitude, s.longitude], {
        renderer: canvas,
        radius: s.is_hotspot ? 6 : 4.5,
        fillColor: color,
        color: s.is_hotspot ? PALETTE.navy : "#ffffff",
        weight: s.is_hotspot ? 1.5 : 0.8,
        opacity: 0.9,
        fillOpacity: 0.82,
      });

      marker.bindTooltip(
        `<div style="font-family:Inter,sans-serif;font-size:12px;line-height:1.4">
          <strong style="color:#163A5F">${s.station}</strong> (${s.district})<br/>
          <span style="color:#718096">Tehsil: ${s.tehsil} · Village: ${s.village}</span><br/>
          TDS: <strong>${fmt(s.mean_tds, 0)}</strong> mg/L · Hardness: <strong>${fmt(s.mean_hardness, 0)}</strong> mg/L<br/>
          Potable: <strong>${pctText(s.potable_rate, 0)}</strong> · Cluster: ${info?.name || s.cluster_id}
          ${s.is_hotspot ? '<br/><span style="color:#B97A1E;font-weight:700">★ Anomaly Hotspot</span>' : ""}
        </div>`,
        { direction: "top", offset: [0, -4] }
      );

      marker.on("click", (e) => {
        L.DomEvent.stopPropagation(e);
        onSelectRef.current?.(s);
      });

      marker.addTo(group);
    });
  }, [stations, clusterInfo]);

  // Render query pin and Spatial KNN neighbor lines
  useEffect(() => {
    const map = mapRef.current;
    const linksGroup = layersRef.current.links;
    const pinGroup = layersRef.current.pin;
    if (!map || !linksGroup || !pinGroup) return;

    linksGroup.clearLayers();
    pinGroup.clearLayers();

    if (queryLat == null || queryLon == null) return;

    nearestStations.forEach((w) => {
      L.polyline(
        [
          [queryLat, queryLon],
          [w.latitude, w.longitude],
        ],
        {
          color: PALETTE.navy,
          weight: 1.8,
          opacity: 0.55,
          dashArray: "5 5",
        }
      ).addTo(linksGroup);
    });

    L.circleMarker([queryLat, queryLon], {
      radius: 14,
      color: PALETTE.navy,
      weight: 1.5,
      fillColor: PALETTE.navy,
      fillOpacity: 0.14,
    }).addTo(pinGroup);

    const pin = L.circleMarker([queryLat, queryLon], {
      radius: 7,
      color: "#ffffff",
      weight: 2.5,
      fillColor: PALETTE.navy,
      fillOpacity: 1,
    }).addTo(pinGroup);

    pin.bindTooltip(
      `<div style="font-family:Inter,sans-serif;font-size:12px">
        <strong style="color:#163A5F">GPS Query Pin</strong><br/>
        ${fmt(queryLat, 4)}°N, ${fmt(queryLon, 4)}°E
      </div>`,
      { direction: "top", offset: [0, -6] }
    );

    map.panTo([queryLat, queryLon], { animate: true });
  }, [queryLat, queryLon, nearestStations]);

  return (
    <div
      ref={containerRef}
      className="h-[420px] w-full overflow-hidden rounded-xl border border-[#DCE5F0]"
      style={{ zIndex: 1 }}
    />
  );
}
