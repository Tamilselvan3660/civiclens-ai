import React, { useEffect, useRef } from 'react';
import L from 'leaflet';

const markerSvg = `data:image/svg+xml;utf8,${encodeURIComponent(`
<svg xmlns="http://www.w3.org/2000/svg" width="32" height="42" viewBox="0 0 32 42">
  <path d="M16 0C7.2 0 0 7.2 0 16c0 12 16 26 16 26s16-14 16-26C32 7.2 24.8 0 16 0z" fill="#1D56C7"/>
  <circle cx="16" cy="15.5" r="7" fill="#ffffff"/>
  <circle cx="16" cy="15.5" r="3.5" fill="#14D0B0"/>
</svg>`)}`;

const customIcon = L.icon({
  iconUrl: markerSvg,
  iconSize: [32, 42],
  iconAnchor: [16, 42],
  popupAnchor: [0, -38],
});

export function LocationPickerMap({ latitude, longitude, onChange, height = '240px', readOnly = false }) {
  const containerRef = useRef(null);
  const mapRef = useRef(null);
  const markerRef = useRef(null);

  const lat = Number(latitude) || 28.6139391;
  const lng = Number(longitude) || 77.2090212;

  useEffect(() => {
    if (!containerRef.current || mapRef.current) return;

    const map = L.map(containerRef.current, {
      center: [lat, lng],
      zoom: 14,
      scrollWheelZoom: false,
    });

    L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
      attribution: '&copy; OpenStreetMap contributors',
    }).addTo(map);

    const marker = L.marker([lat, lng], {
      icon: customIcon,
      draggable: !readOnly,
    }).addTo(map);

    if (!readOnly) {
      marker.on('dragend', () => {
        const pos = marker.getLatLng();
        onChange?.(Number(pos.lat.toFixed(7)), Number(pos.lng.toFixed(7)));
      });
      map.on('click', (e) => {
        marker.setLatLng(e.latlng);
        onChange?.(Number(e.latlng.lat.toFixed(7)), Number(e.latlng.lng.toFixed(7)));
      });
    }

    mapRef.current = map;
    markerRef.current = marker;

    const handleResize = () => {
      map.invalidateSize();
    };

    let observer = null;
    if (typeof ResizeObserver !== 'undefined') {
      observer = new ResizeObserver(handleResize);
      observer.observe(containerRef.current);
    }
    window.addEventListener('orientationchange', handleResize);
    window.addEventListener('resize', handleResize);

    return () => {
      window.removeEventListener('orientationchange', handleResize);
      window.removeEventListener('resize', handleResize);
      observer?.disconnect();
      map.remove();
      mapRef.current = null;
      markerRef.current = null;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    if (mapRef.current && markerRef.current && latitude != null && longitude != null) {
      const next = [Number(latitude), Number(longitude)];
      markerRef.current.setLatLng(next);
      mapRef.current.setView(next, Math.max(mapRef.current.getZoom(), 14));
    }
  }, [latitude, longitude]);

  return (
    <div
      ref={containerRef}
      style={{ height, width: '100%' }}
      className="rounded-xl overflow-hidden border border-slate-200 bg-slate-100"
    />
  );
}

