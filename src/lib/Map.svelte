<script lang="ts">
  import { onMount, onDestroy } from 'svelte';
  import { get } from 'svelte/store';
  import { riders, selectedRider, type Rider } from '$lib/store';

  let mapEl: HTMLDivElement;
  let L: typeof import('leaflet');
  let map: import('leaflet').Map;
  const markerMap = new Map<string, import('leaflet').Marker>();
  const polylineMap = new Map<string, import('leaflet').Polyline>();

  function makeIcon(online: boolean) {
    const color = online ? '#f97316' : '#4d607a';
    return L.divIcon({
      className: '',
      html: `<div style="
        width:16px;height:16px;
        background:${color};
        border:2.5px solid #fff;
        border-radius:50%;
        box-shadow:0 0 0 5px ${color}33,0 2px 10px rgba(0,0,0,0.6);
      "></div>`,
      iconSize: [16, 16],
      iconAnchor: [8, 8],
    });
  }

  function syncRider(rider: Rider) {
    if (!map || !L) return;
    const { riderId, riderName, latitude, longitude, trail, online, speed } = rider;

    if (markerMap.has(riderId)) {
      markerMap.get(riderId)!.setLatLng([latitude, longitude]);
      markerMap.get(riderId)!.setIcon(makeIcon(online));
      markerMap.get(riderId)!.setPopupContent(
        `<div style="font-family:Inter,sans-serif;font-size:13px;">
          <strong>${riderName}</strong><br/>
          Speed: ${speed?.toFixed(1) ?? '0'} km/h<br/>
          ${online ? '<span style="color:#10b981">● Live</span>' : '<span style="color:#f43f5e">● Offline</span>'}
        </div>`
      );
    } else {
      const marker = L.marker([latitude, longitude], { icon: makeIcon(online) })
        .addTo(map)
        .bindPopup(`<div style="font-family:Inter,sans-serif;"><strong>${riderName}</strong></div>`);
      markerMap.set(riderId, marker);
    }

    if (trail && trail.length > 1) {
      const latlngs = trail.map((p) => [p.latitude, p.longitude] as [number, number]);
      if (polylineMap.has(riderId)) {
        polylineMap.get(riderId)!.setLatLngs(latlngs);
        polylineMap.get(riderId)!.setStyle({ color: online ? '#f97316' : '#4d607a' });
      } else {
        const pl = L.polyline(latlngs, {
          color: '#f97316', weight: 3, opacity: 0.85,
          lineJoin: 'round', lineCap: 'round',
        }).addTo(map);
        polylineMap.set(riderId, pl);
      }
    }
  }

  const unsubRiders = riders.subscribe((rMap) => {
    if (!map) return;
    rMap.forEach((rider) => syncRider(rider));
  });

  const unsubSelected = selectedRider.subscribe((id) => {
    if (!map || !id) return;
    const r = get(riders).get(id);
    if (r) map.flyTo([r.latitude, r.longitude], 17, { animate: true, duration: 1.2 });
  });

  onMount(async () => {
    L = (await import('leaflet')).default;

    map = L.map(mapEl, { center: [11.0168, 76.9558], zoom: 13, zoomControl: false });
    L.control.zoom({ position: 'bottomright' }).addTo(map);

    L.tileLayer('https://{s}.basemaps.cartocdn.com/dark_all/{z}/{x}/{y}{r}.png', {
      attribution: '© OpenStreetMap © CARTO',
      subdomains: 'abcd',
      maxZoom: 20,
    }).addTo(map);

    // Sync any riders that arrived before map was ready
    get(riders).forEach((rider) => syncRider(rider));
  });

  onDestroy(() => {
    unsubRiders();
    unsubSelected();
    map?.remove();
  });
</script>

<div bind:this={mapEl} class="map-root"></div>

<style>
  .map-root { width: 100%; height: 100%; background: #080c14; }

  :global(.leaflet-popup-content-wrapper) {
    background: #0f1724; border: 1px solid #1a2540;
    border-radius: 8px; box-shadow: 0 8px 24px rgba(0,0,0,0.6); color: #e8edf5;
  }
  :global(.leaflet-popup-tip) { background: #0f1724; }
  :global(.leaflet-control-zoom a) { background: #0f1724 !important; color: #8899b4 !important; border-color: #1a2540 !important; }
  :global(.leaflet-control-zoom a:hover) { background: #141e2e !important; color: #e8edf5 !important; }
  :global(.leaflet-control-attribution) { background: rgba(8,12,20,0.7) !important; color: #4d607a !important; font-size: 9px !important; }
</style>