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
    features: venues.map((v, idx) => ({
      type: 'Feature' as const,
      id: idx + 1,
      properties: {
        id: v.id,
        name: v.name.replace(/^The /, '').toUpperCase(),
        label: v.crowd.count > 0 ? `${v.name.replace(/^The /, '').toUpperCase()} · ${v.crowd.count}` : v.name.replace(/^The /, '').toUpperCase(),
        status: v.kjNow ? 'onair' : v.isLive ? 'live' : v.tonight ? 'tonight' : 'other',
        sortKey: v.kjNow ? 0 : v.isLive ? 1 : v.tonight ? 2 : 3,
        crowd: v.crowd.count,
        isPremiere: v.isPremiere ? 1 : 0,
      },
      geometry: {
        type: 'Point' as const,
        coordinates: [v.lng, v.lat],
      },
    })),
  };
}

/**
 * Last Call MapLibre canvas:
 * - Warm tungsten crowd-bloom heatmap weighted by live check-in count
 * - Native GL symbol & circle layers (zero DOM marker rebuilds on selection)
 * - Always-visible marquee plates so touch & desktop users immediately read rooms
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
  const meMarker = useRef<maplibregl.Marker | null>(null);
  const onSelectRef = useRef(onSelect);
  onSelectRef.current = onSelect;
  const venuesRef = useRef(venues);
  venuesRef.current = venues;

  useEffect(() => {
    if (!ref.current) return;
    const m = new maplibregl.Map({
      container: ref.current,
      style: STYLE,
      center: [center.lng, center.lat],
      zoom: 10.7,
      attributionControl: { compact: true },
    });
    m.addControl(new maplibregl.NavigationControl({ showCompass: false }), 'top-right');

    m.on('load', () => {
      loaded.current = true;
      // Collapse MapLibre compact attribution on load so it doesn't float as a wide banner on mobile
      ref.current?.querySelector('.maplibregl-ctrl-attrib')?.classList.remove('maplibregl-compact-show');

      // Warm up the base dark-matter tones & fade competing base city labels so venue plates read cleanly
      try {
        if (m.getLayer('background')) m.setPaintProperty('background', 'background-color', '#110E0C');
        if (m.getLayer('water')) m.setPaintProperty('water', 'fill-color', '#0B0D10');
        for (const layer of m.getStyle().layers ?? []) {
          if (layer.type === 'symbol' && /place_(city|town|capital|state)/i.test(layer.id)) {
            m.setPaintProperty(layer.id, 'text-opacity', 0.22);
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
        paint: { 'fill-color': '#FFB54A', 'fill-opacity': 0.03 },
      });
      m.addLayer({
        id: 'radius-line',
        type: 'line',
        source: 'radius',
        paint: { 'line-color': '#FFB54A', 'line-opacity': 0.32, 'line-width': 1.25, 'line-dasharray': [3, 3] },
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
          'heatmap-intensity': ['interpolate', ['linear'], ['zoom'], 9, 0.7, 13, 1.3],
          'heatmap-radius': ['interpolate', ['linear'], ['zoom'], 9, 28, 13, 56],
          'heatmap-opacity': 0.55,
          'heatmap-color': [
            'interpolate',
            ['linear'],
            ['heatmap-density'],
            0, 'rgba(17, 14, 12, 0)',
            0.3, 'rgba(255, 181, 74, 0.28)',
            0.7, 'rgba(255, 130, 54, 0.48)',
            1, 'rgba(255, 74, 43, 0.65)',
          ],
        },
      });

      // Premier brass outer ring
      m.addLayer({
        id: 'venues-premiere',
        type: 'circle',
        source: 'venues',
        filter: ['==', ['get', 'isPremiere'], 1],
        paint: {
          'circle-radius': 13,
          'circle-color': 'transparent',
          'circle-stroke-width': 2,
          'circle-stroke-color': '#FFB54A',
          'circle-stroke-opacity': 0.85,
        },
      });

      // Venue status pin circle
      m.addLayer({
        id: 'venues-dot',
        type: 'circle',
        source: 'venues',
        paint: {
          'circle-radius': ['case', ['==', ['get', 'status'], 'onair'], 9, ['==', ['get', 'status'], 'live'], 8, 6.5],
          'circle-color': [
            'match',
            ['get', 'status'],
            'onair', '#FF4A2B',
            'live', '#FFB54A',
            'tonight', '#1A1614',
            '#3B332D',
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

      // Always-visible marquee label plates with smart variable anchor & priority sorting
      m.addLayer({
        id: 'venues-label',
        type: 'symbol',
        source: 'venues',
        layout: {
          'text-field': ['get', 'label'],
          'text-size': 11,
          'text-font': ['Open Sans Bold', 'Arial Unicode MS Bold'],
          'text-variable-anchor': ['top', 'bottom', 'left', 'right'],
          'text-radial-offset': 1.25,
          'symbol-sort-key': ['get', 'sortKey'],
          'text-allow-overlap': false,
          'text-padding': 18,
          'text-max-width': 11,
        },
        paint: {
          'text-color': [
            'match',
            ['get', 'status'],
            'onair', '#F5EFE6',
            'live', '#FFB54A',
            '#B9AC9C',
          ],
          'text-halo-color': '#110E0C',
          'text-halo-width': 2.2,
        },
      });

      const handleClick = (e: maplibregl.MapLayerMouseEvent) => {
        const id = e.features?.[0]?.properties?.id;
        if (typeof id === 'string') onSelectRef.current(id);
      };
      m.on('click', 'venues-dot', handleClick);
      m.on('click', 'venues-label', handleClick);
      m.on('mouseenter', 'venues-dot', () => { m.getCanvas().style.cursor = 'pointer'; });
      m.on('mouseleave', 'venues-dot', () => { m.getCanvas().style.cursor = ''; });
    });

    map.current = m;
    if (import.meta.env.DEV) (window as unknown as { __ksMap: unknown }).__ksMap = m;
    return () => {
      loaded.current = false;
      meMarker.current?.remove();
      meMarker.current = null;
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

  // Update "You are here" beacon
  useEffect(() => {
    if (!map.current) return;
    if (!meMarker.current) {
      const el = document.createElement('div');
      el.className = 'ks-me-pin';
      el.innerHTML = '<svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"><path d="M12 2a3 3 0 0 0-3 3v7a3 3 0 0 0 6 0V5a3 3 0 0 0-3-3Z"/><path d="M19 10v2a7 7 0 0 1-14 0v-2"/></svg>';
      meMarker.current = new maplibregl.Marker({ element: el }).setLngLat([me.lng, me.lat]).addTo(map.current);
    } else {
      meMarker.current.setLngLat([me.lng, me.lat]);
    }
  }, [me.lat, me.lng]);

  // Update venues GeoJSON data cleanly (zero DOM rebuilds)
  useEffect(() => {
    if (!loaded.current || !map.current) return;
    const src = map.current.getSource('venues') as maplibregl.GeoJSONSource | undefined;
    src?.setData(venuesToGeoJson(venues));
  }, [venues]);

  // Update selected venue highlight & flyTo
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
        padding: { bottom: 140, top: 0, left: 0, right: 0 },
      });
    }
  }, [selectedId, venues]);

  return (
    <div className={className}>
      <div ref={ref} className="h-full w-full" />
    </div>
  );
}
