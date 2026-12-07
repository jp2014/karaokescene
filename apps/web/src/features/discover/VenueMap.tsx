import * as maplibregl from 'maplibre-gl';
import { useEffect, useRef } from 'react';
import type { LatLng } from '~/lib/location';
import type { VenueSummary } from '~/lib/queries';

const STYLE = 'https://basemaps.cartocdn.com/gl/dark-matter-gl-style/style.json';

function circle(center: LatLng, radiusMi: number, steps = 96) {
  const coords: [number, number][] = [];
  const dLat = radiusMi / 69;
  const dLng = radiusMi / (69 * Math.cos((center.lat * Math.PI) / 180));
  for (let i = 0; i <= steps; i++) {
    const t = (i / steps) * Math.PI * 2;
    coords.push([center.lng + dLng * Math.cos(t), center.lat + dLat * Math.sin(t)]);
  }
  return { type: 'Feature' as const, properties: {}, geometry: { type: 'Polygon' as const, coordinates: [coords] } };
}

function venuesToGeoJson(venues: VenueSummary[]) {
  return {
    type: 'FeatureCollection' as const,
    features: venues.map((v, idx) => {
      const status = v.kjNow ? 'onair' : v.isLive ? 'live' : v.tonight ? 'tonight' : 'other';
      const rank = status === 'onair' ? 0 : status === 'live' ? 1 : status === 'tonight' ? 2 : 3;
      const cleanName = v.name.replace(/^The /, '').toUpperCase();
      return {
        type: 'Feature' as const,
        id: idx + 1,
        properties: {
          id: v.id,
          name: cleanName,
          label: v.crowd.count > 0 ? `${cleanName} · ${v.crowd.count}` : cleanName,
          status,
          // Lower sortKey wins symbol placement — busiest ON AIR room (e.g. Midtown Encore · 29) always gets labeled first
          sortKey: rank * 1000 - v.crowd.count,
          crowd: v.crowd.count,
          isPremiere: v.isPremiere ? 1 : 0,
        },
        geometry: {
          type: 'Point' as const,
          coordinates: [v.lng, v.lat],
        },
      };
    }),
  };
}

function approxMi(a: LatLng, b: LatLng) {
  const dLat = (a.lat - b.lat) * 69;
  const dLng = (a.lng - b.lng) * 69 * Math.cos((a.lat * Math.PI) / 180);
  return Math.hypot(dLat, dLng);
}

function mapPadding(el: HTMLDivElement | null) {
  const isMobile = (el?.clientWidth ?? window.innerWidth) < 768;
  return isMobile
    ? { top: 112, right: 56, bottom: 268, left: 56 }
    : { top: 68, right: 92, bottom: 56, left: 86 };
}

/**
 * Last Call MapLibre canvas:
 * - Warm tungsten crowd-bloom heatmap weighted by live check-in count
 * - Native GL symbol & circle layers with crowd-weighted priority so busiest rooms always get labeled
 * - Clean base map (all competing base place_* labels hidden; subtle water context retained)
 * - Auto-framed via fitBounds with desktop/mobile safe padding so zero venue labels clip at viewport edges
 */
export function VenueMap({
  venues,
  center,
  radiusMi,
  me,
  selectedId,
  onSelect,
  className,
}: {
  venues: VenueSummary[];
  center: LatLng;
  radiusMi: number;
  me: LatLng;
  selectedId?: string | null;
  onSelect: (id: string) => void;
  className?: string;
}) {
  const ref = useRef<HTMLDivElement>(null);
  const map = useRef<maplibregl.Map | null>(null);
  const loaded = useRef(false);
  const framed = useRef(false);
  const onSelectRef = useRef(onSelect);
  onSelectRef.current = onSelect;
  const venuesRef = useRef(venues);
  venuesRef.current = venues;

  const fitVenues = (m: maplibregl.Map, list: VenueSummary[]) => {
    const isMobile = (ref.current?.clientWidth ?? window.innerWidth) < 768;
    const active = list.filter((v) => v.kjNow || v.isLive || v.tonight);
    const nearbyActive = isMobile ? active.filter((v) => approxMi(v, me) <= 3.6) : [];
    const pool = nearbyActive.length >= 2 ? nearbyActive : active.length >= 2 ? active : list;
    if (!pool.length) return;
    const bounds = new maplibregl.LngLatBounds();
    for (const v of pool) bounds.extend([v.lng, v.lat]);
    bounds.extend([me.lng, me.lat]);
    m.fitBounds(bounds, { padding: mapPadding(ref.current), maxZoom: isMobile ? 12.6 : 12.1, duration: 0 });
  };

  useEffect(() => {
    if (!ref.current) return;
    const m = new maplibregl.Map({
      container: ref.current,
      style: STYLE,
      center: [center.lng, center.lat],
      zoom: 10.6,
      attributionControl: { compact: true },
    });
    m.addControl(new maplibregl.NavigationControl({ showCompass: false }), 'top-right');

    m.on('load', () => {
      loaded.current = true;
      // Collapse MapLibre compact attribution on load so it stays as a compact (i) button on mobile
      ref.current?.querySelector('.maplibregl-ctrl-attrib')?.classList.remove('maplibregl-compact-show');

      // Warm up base land/water, hide ALL competing base place_* labels, keep subtle water context
      try {
        if (m.getLayer('background')) m.setPaintProperty('background', 'background-color', '#110E0C');
        if (m.getLayer('water')) m.setPaintProperty('water', 'fill-color', '#0B0D10');
        for (const layer of m.getStyle().layers ?? []) {
          if (layer.type === 'symbol') {
            if (/place_|poi|housenumber|roadname/i.test(layer.id)) {
              m.setLayoutProperty(layer.id, 'visibility', 'none');
            } else if (/water/i.test(layer.id)) {
              m.setPaintProperty(layer.id, 'text-opacity', 0.4);
            }
          }
        }
      } catch {
        // Ignore style layer differences
      }

      // Radius ring (warm tungsten hairline)
      m.addSource('radius', { type: 'geojson', data: circle(center, radiusMi) });
      m.addLayer({
        id: 'radius-fill',
        type: 'fill',
        source: 'radius',
        paint: { 'fill-color': '#FFB54A', 'fill-opacity': 0.025 },
      });
      m.addLayer({
        id: 'radius-line',
        type: 'line',
        source: 'radius',
        paint: { 'line-color': '#FFB54A', 'line-opacity': 0.28, 'line-width': 1.25, 'line-dasharray': [3, 3] },
      });

      // Venues GeoJSON source
      m.addSource('venues', {
        type: 'geojson',
        data: venuesToGeoJson(venuesRef.current),
      });

      // Crowd-bloom heatmap layer (tungsten -> onair glow where people are singing)
      m.addLayer({
        id: 'crowd-bloom',
        type: 'heatmap',
        source: 'venues',
        maxzoom: 15,
        paint: {
          'heatmap-weight': ['interpolate', ['linear'], ['get', 'crowd'], 0, 0, 5, 0.35, 25, 1],
          'heatmap-intensity': ['interpolate', ['linear'], ['zoom'], 9, 0.75, 13, 1.35],
          'heatmap-radius': ['interpolate', ['linear'], ['zoom'], 9, 28, 13, 56],
          'heatmap-opacity': 0.55,
          'heatmap-color': [
            'interpolate',
            ['linear'],
            ['heatmap-density'],
            0, 'rgba(17, 14, 12, 0)',
            0.3, 'rgba(255, 181, 74, 0.30)',
            0.7, 'rgba(255, 130, 54, 0.48)',
            1, 'rgba(255, 74, 43, 0.65)',
          ],
        },
      });

      // "You are here" GL beacon drawn UNDERNEATH venue pins so it never hides a live room
      m.addSource('me', {
        type: 'geojson',
        data: { type: 'Feature', properties: {}, geometry: { type: 'Point', coordinates: [me.lng, me.lat] } },
      });
      m.addLayer({
        id: 'me-halo',
        type: 'circle',
        source: 'me',
        paint: {
          'circle-radius': 18,
          'circle-color': 'rgba(91, 140, 255, 0.24)',
          'circle-stroke-width': 1.5,
          'circle-stroke-color': 'rgba(91, 140, 255, 0.55)',
        },
      });
      m.addLayer({
        id: 'me-dot',
        type: 'circle',
        source: 'me',
        paint: {
          'circle-radius': 7,
          'circle-color': '#5B8CFF',
          'circle-stroke-width': 2.5,
          'circle-stroke-color': '#F5EFE6',
        },
      });

      // Premier brass outer ring (busiest on top)
      m.addLayer({
        id: 'venues-premiere',
        type: 'circle',
        source: 'venues',
        filter: ['==', ['get', 'isPremiere'], 1],
        layout: { 'circle-sort-key': ['get', 'crowd'] },
        paint: {
          'circle-radius': 13,
          'circle-color': 'transparent',
          'circle-stroke-width': 2,
          'circle-stroke-color': '#FFB54A',
          'circle-stroke-opacity': 0.9,
        },
      });

      // Quiet/unscheduled venue dots (only shown when zoomed into a neighborhood >= 13 so they never collide with live labels)
      m.addLayer({
        id: 'venues-dot-other',
        type: 'circle',
        source: 'venues',
        minzoom: 13,
        filter: ['==', ['get', 'status'], 'other'],
        paint: {
          'circle-radius': 5.5,
          'circle-color': '#3B332D',
          'circle-stroke-width': 2,
          'circle-stroke-color': '#110E0C',
          'circle-opacity': 0.85,
        },
      });

      // Active venue status pin circle (onair / live / tonight — busiest on top)
      m.addLayer({
        id: 'venues-dot',
        type: 'circle',
        source: 'venues',
        filter: ['!=', ['get', 'status'], 'other'],
        layout: { 'circle-sort-key': ['get', 'crowd'] },
        paint: {
          'circle-radius': ['case', ['==', ['get', 'status'], 'onair'], 9, ['==', ['get', 'status'], 'live'], 8, 6],
          'circle-color': [
            'match',
            ['get', 'status'],
            'onair', '#FF4A2B',
            'live', '#FFB54A',
            '#1A1614',
          ],
          'circle-stroke-width': ['match', ['get', 'status'], 'tonight', 2, 2.5],
          'circle-stroke-color': [
            'match',
            ['get', 'status'],
            'tonight', '#F2E8D8',
            '#110E0C',
          ],
        },
      });

      // Selected venue wipe-blue highlight ring
      m.addLayer({
        id: 'venues-selected',
        type: 'circle',
        source: 'venues',
        filter: ['==', ['get', 'id'], ''],
        paint: {
          'circle-radius': 15,
          'circle-color': 'rgba(91, 140, 255, 0.22)',
          'circle-stroke-width': 2.5,
          'circle-stroke-color': '#5B8CFF',
        },
      });

      // Primary ON AIR & scheduled-tonight rooms label layer (cardinal anchors only — never drifts diagonally onto a neighbor pin)
      m.addLayer({
        id: 'venues-label',
        type: 'symbol',
        source: 'venues',
        filter: ['in', ['get', 'status'], ['literal', ['onair', 'tonight']]],
        layout: {
          'text-field': ['get', 'label'],
          'text-size': 10.5,
          'text-font': ['Open Sans Bold', 'Arial Unicode MS Bold'],
          'text-letter-spacing': 0.05,
          'text-variable-anchor': ['top', 'bottom', 'right', 'left'],
          'text-radial-offset': 1.15,
          'text-justify': 'auto',
          'symbol-sort-key': ['get', 'sortKey'],
          'text-allow-overlap': false,
          'text-padding': 2,
          'text-max-width': 10,
        },
        paint: {
          'text-color': [
            'match',
            ['get', 'status'],
            'onair', '#F5EFE6',
            '#D4C8B8',
          ],
          'text-halo-color': '#110E0C',
          'text-halo-width': 2.4,
        },
      });

      // Live (non-KJ-on-air yet) rooms label layer: anchors directly above its gold pin ('bottom' anchor) so Blackstone never drifts over Midtown
      m.addLayer({
        id: 'venues-label-live',
        type: 'symbol',
        source: 'venues',
        filter: ['==', ['get', 'status'], 'live'],
        layout: {
          'text-field': ['get', 'label'],
          'text-size': 10.5,
          'text-font': ['Open Sans Bold', 'Arial Unicode MS Bold'],
          'text-letter-spacing': 0.05,
          'text-variable-anchor': ['bottom', 'top', 'right', 'left'],
          'text-radial-offset': 1.35,
          'text-justify': 'auto',
          'symbol-sort-key': ['get', 'sortKey'],
          'text-allow-overlap': false,
          'text-padding': 2,
          'text-max-width': 9.5,
        },
        paint: {
          'text-color': '#FFB54A',
          'text-halo-color': '#110E0C',
          'text-halo-width': 2.4,
        },
      });

      // Quiet/unscheduled rooms label layer (only shown when zoomed in >= 13 so they never crowd live rooms)
      m.addLayer({
        id: 'venues-label-other',
        type: 'symbol',
        source: 'venues',
        minzoom: 13,
        filter: ['==', ['get', 'status'], 'other'],
        layout: {
          'text-field': ['get', 'label'],
          'text-size': 10,
          'text-font': ['Open Sans Bold', 'Arial Unicode MS Bold'],
          'text-letter-spacing': 0.06,
          'text-variable-anchor': ['top', 'bottom', 'right', 'left'],
          'text-radial-offset': 1.1,
          'text-justify': 'auto',
          'symbol-sort-key': ['get', 'sortKey'],
          'text-allow-overlap': false,
          'text-padding': 4,
        },
        paint: {
          'text-color': '#928576',
          'text-halo-color': '#110E0C',
          'text-halo-width': 2,
        },
      });

      const handleClick = (e: maplibregl.MapLayerMouseEvent) => {
        const id = e.features?.[0]?.properties?.id;
        if (typeof id === 'string') onSelectRef.current(id);
      };
      m.on('click', 'venues-dot', handleClick);
      m.on('click', 'venues-dot-other', handleClick);
      m.on('click', 'venues-label', handleClick);
      m.on('click', 'venues-label-live', handleClick);
      m.on('click', 'venues-label-other', handleClick);
      m.on('mouseenter', 'venues-dot', () => { m.getCanvas().style.cursor = 'pointer'; });
      m.on('mouseleave', 'venues-dot', () => { m.getCanvas().style.cursor = ''; });

      if (venuesRef.current.length && !framed.current) {
        framed.current = true;
        fitVenues(m, venuesRef.current);
      }
    });

    map.current = m;
    if (import.meta.env.DEV) (window as unknown as { __ksMap: unknown }).__ksMap = m;
    return () => {
      loaded.current = false;
      framed.current = false;
      m.remove();
      map.current = null;
    };
  }, []);

  // Update radius circle
  useEffect(() => {
    if (!loaded.current || !map.current) return;
    const src = map.current.getSource('radius') as maplibregl.GeoJSONSource | undefined;
    src?.setData(circle(center, radiusMi));
  }, [center.lat, center.lng, radiusMi]);

  // Update "You are here" GL beacon
  useEffect(() => {
    if (!loaded.current || !map.current) return;
    const src = map.current.getSource('me') as maplibregl.GeoJSONSource | undefined;
    src?.setData({ type: 'Feature', properties: {}, geometry: { type: 'Point', coordinates: [me.lng, me.lat] } });
  }, [me.lat, me.lng]);

  // Update venues GeoJSON data cleanly & auto-frame once data arrives
  useEffect(() => {
    const m = map.current;
    if (!loaded.current || !m) return;
    const src = m.getSource('venues') as maplibregl.GeoJSONSource | undefined;
    src?.setData(venuesToGeoJson(venues));
    if (venues.length && !framed.current) {
      framed.current = true;
      fitVenues(m, venues);
    }
  }, [venues]);

  // Update selected venue highlight & flyTo with symmetric safe padding
  useEffect(() => {
    const m = map.current;
    if (!m || !loaded.current) return;
    if (m.getLayer('venues-selected')) {
      m.setFilter('venues-selected', ['==', ['get', 'id'], selectedId ?? '']);
    }
    const v = venues.find((x) => x.id === selectedId);
    if (v) {
      m.flyTo({
        center: [v.lng, v.lat],
        zoom: Math.max(m.getZoom(), 12.6),
        speed: 1.35,
        padding: mapPadding(ref.current),
      });
    }
  }, [selectedId, venues]);

  return (
    <div className={className}>
      <div ref={ref} className="h-full w-full" />
    </div>
  );
}
