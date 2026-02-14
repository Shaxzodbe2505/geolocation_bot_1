import { useEffect, useRef, useState, useImperativeHandle, forwardRef } from 'react';
import mapboxgl from 'mapbox-gl';
import 'mapbox-gl/dist/mapbox-gl.css';
import { motion } from 'framer-motion';
import { useAppStore } from '../store';
import { apiService } from '../services/api';
import type { User } from '../types';

// Mapbox Access Token
mapboxgl.accessToken = import.meta.env.VITE_MAPBOX_TOKEN || 'pk.eyJ1IjoiZ2VvbG9jYXRpb25ib3QiLCJhIjoiY20wMWsxODJ5MDN5dzJsc2NmZGR5cWg0NCJ9.FiMQr8gKL5qBxK0U0e5S_A';

export function MapView3D() {
  const { users, currentUser, isDark, selectedUser, setSelectedUser } = useAppStore();
  const mapContainerRef = useRef<HTMLDivElement>(null);
  const mapRef = useRef<mapboxgl.Map | null>(null);
  const markersRef = useRef<{ [key: string]: mapboxgl.Marker }>({});
  const [is3D, setIs3D] = useState(true);
  const [mapLoaded, setMapLoaded] = useState(true);
  const [showHint, setShowHint] = useState(true); // Ko'rsatmalarni ko'rsatish

  // Ko'rsatmalarni 3 sekunddan keyin yashirish
  useEffect(() => {
    const timer = setTimeout(() => {
      setShowHint(false);
    }, 3000);
    return () => clearTimeout(timer);
  }, []);

  // Xaritani yaratish
  useEffect(() => {
    if (!mapContainerRef.current) return;
    if (mapRef.current) return; // Agar xarita allaqachon yaratilgan bo'lsa

    console.log('Creating Mapbox map...');
    console.log('Mapbox token:', mapboxgl.accessToken ? 'Token mavjud' : 'TOKEN YO\'Q!');

    try {
      const map = new mapboxgl.Map({
        container: mapContainerRef.current,
        style: isDark ? 'mapbox://styles/mapbox/dark-v11' : 'mapbox://styles/mapbox/light-v11',
        center: [
          currentUser?.location?.lng || 69.279737,
          currentUser?.location?.lat || 41.311081
        ],
        zoom: 16,
        pitch: 60,
        bearing: 0,
        attributionControl: false,
      });

      console.log('Mapbox map instance created!');

      // Navigatsiya kontrollari
      map.addControl(new mapboxgl.NavigationControl(), 'bottom-right');

      // Xatoliklarni ushlab qolish
      map.on('error', (e) => {
        console.error('Mapbox xato:', e.error);
      });

      // 3D binolar qo'shish
      map.on('load', () => {
        console.log('Mapbox map loaded successfully!');
        const layers = map.getStyle().layers;
      const labelLayerId = layers?.find(
        (layer) => layer.type === 'symbol' && (layer as any).layout?.['text-field']
      )?.id;

      // 3D buildings layer
      map.addLayer(
        {
          id: '3d-buildings',
          source: 'composite',
          'source-layer': 'building',
          filter: ['==', 'extrude', 'true'],
          type: 'fill-extrusion',
          minzoom: 15,
          paint: {
            'fill-extrusion-color': isDark ? '#1a1a1a' : '#aaa',
            'fill-extrusion-height': [
              'interpolate',
              ['linear'],
              ['zoom'],
              15,
              0,
              15.05,
              ['get', 'height']
            ],
            'fill-extrusion-base': [
              'interpolate',
              ['linear'],
              ['zoom'],
              15,
              0,
              15.05,
              ['get', 'min_height']
            ],
            'fill-extrusion-opacity': 0.6
          }
        },
        labelLayerId
      );
      });

      mapRef.current = map;
      
      // Global access uchun (SearchPanel uchun)
      (window as any).__mapboxMap = map;
    } catch (error) {
      console.error('Mapbox yaratishda xato:', error);
    }

    return () => {
      if (mapRef.current) {
        try {
          mapRef.current.remove();
        } catch (e) {
          console.error('Map remove error:', e);
        }
        mapRef.current = null;
      }
    };
  }, []);

  // Theme o'zgarganda xarita stilini yangilash
  useEffect(() => {
    if (!mapRef.current) return;

    const newStyle = isDark ? 'mapbox://styles/mapbox/dark-v11' : 'mapbox://styles/mapbox/light-v11';
    mapRef.current.setStyle(newStyle);

    // Style o'zgarganda 3D binolarni qayta qo'shish
    mapRef.current.once('style.load', () => {
      if (!mapRef.current) return;

      const layers = mapRef.current.getStyle().layers;
      const labelLayerId = layers?.find(
        (layer) => layer.type === 'symbol' && (layer as any).layout?.['text-field']
      )?.id;

      // Avval 3d-buildings layer borligini tekshirish
      if (!mapRef.current.getLayer('3d-buildings')) {
        // 3D buildings layer
        mapRef.current.addLayer(
          {
            id: '3d-buildings',
            source: 'composite',
            'source-layer': 'building',
            filter: ['==', 'extrude', 'true'],
            type: 'fill-extrusion',
            minzoom: 15,
            paint: {
              'fill-extrusion-color': isDark ? '#1a1a1a' : '#aaa',
              'fill-extrusion-height': [
                'interpolate',
                ['linear'],
                ['zoom'],
                15,
                0,
                15.05,
                ['get', 'height']
              ],
              'fill-extrusion-base': [
                'interpolate',
                ['linear'],
                ['zoom'],
                15,
                0,
                15.05,
                ['get', 'min_height']
              ],
              'fill-extrusion-opacity': 0.6
            }
          },
          labelLayerId
        );
      }

      // Markerlarni qayta qo'shish
      Object.values(markersRef.current).forEach(marker => {
        if (marker && mapRef.current) {
          marker.addTo(mapRef.current);
        }
      });
    });
  }, [isDark]);

  // Do'st tanlanganda xaritada unga borish
  useEffect(() => {
    if (!mapRef.current || !selectedUser?.location) return;

    mapRef.current.flyTo({
      center: [selectedUser.location.lng, selectedUser.location.lat],
      zoom: 17,
      duration: 1500,
    });
  }, [selectedUser]);

  // Current user marker'ini qo'shish
  useEffect(() => {
    if (!mapRef.current || !currentUser?.location) return;

    // Eski markerni o'chirish
    if (markersRef.current['current-user']) {
      markersRef.current['current-user'].remove();
    }

    // Yangi marker yaratish
    const el = document.createElement('div');
    el.className = 'current-user-marker';
    el.innerHTML = `
      <div class="relative w-14 h-14 rounded-full bg-blue-500 shadow-xl flex items-center justify-center border-4 border-white">
        <span class="text-2xl">📍</span>
        <div class="absolute inset-0 rounded-full bg-blue-500 animate-ping opacity-30"></div>
      </div>
    `;
    el.style.cursor = 'pointer';

    const marker = new mapboxgl.Marker({ element: el })
      .setLngLat([currentUser.location.lng, currentUser.location.lat])
      .addTo(mapRef.current);

    markersRef.current['current-user'] = marker;

    // Xaritani markazlashtirish (faqat birinchi marta)
    if (Object.keys(markersRef.current).length === 1) {
      mapRef.current.flyTo({
        center: [currentUser.location.lng, currentUser.location.lat],
        zoom: 14
      });
    }
  }, [currentUser?.location]);

  // Boshqa foydalanuvchilarning marker'larini qo'shish/yangilash
  useEffect(() => {
    if (!mapRef.current) return;

    // Hozirgi marker'larning ID'larini olish
    const currentMarkerIds = Object.keys(markersRef.current).filter(id => id !== 'current-user');
    const userIds = users.filter(u => u.location).map(u => u.id);

    // O'chirilgan foydalanuvchilarning marker'larini o'chirish
    currentMarkerIds.forEach(id => {
      if (!userIds.includes(id)) {
        markersRef.current[id]?.remove();
        delete markersRef.current[id];
      }
    });

    // Foydalanuvchi marker'larini qo'shish/yangilash
    users.filter(u => u.location).forEach(user => {
      if (markersRef.current[user.id]) {
        // Mavjud markerni yangilash
        markersRef.current[user.id].setLngLat([user.location.lng, user.location.lat]);
      } else {
        // Yangi marker yaratish
        const statusColor = user.status === 'online' ? '#10b981' : user.status === 'moving' ? '#3b82f6' : '#6b7280';

        const el = document.createElement('div');
        el.className = 'user-marker';
        el.innerHTML = `
          <div class="relative flex items-center cursor-pointer">
            <div class="relative w-12 h-12 rounded-full bg-white shadow-lg flex items-center justify-center overflow-hidden border-3 transition-transform hover:scale-110" style="border-color: ${statusColor};">
              ${user.photo_url
                ? `<img src="${user.photo_url}" alt="${user.name}" class="w-full h-full object-cover" />`
                : `<span class="text-2xl">${user.avatar}</span>`
              }
            </div>
            <div class="absolute -bottom-1 -right-1 w-4 h-4 rounded-full border-2 border-white" style="background-color: ${statusColor};"></div>
          </div>
        `;

        const marker = new mapboxgl.Marker({ element: el })
          .setLngLat([user.location.lng, user.location.lat])
          .addTo(mapRef.current!);

        // Popup qo'shish
        const popupContent = `
          <div class="text-center p-2 min-w-[120px]">
            <span class="text-3xl">${user.avatar}</span>
            <p class="font-semibold mt-1 text-gray-800">${user.name}</p>
            <p class="text-xs text-gray-500 capitalize">
              ${user.status === 'online' ? 'Onlayn' : user.status === 'moving' ? 'Harakatda' : 'Oflayn'}
            </p>
            ${user.battery ? `<div class="mt-2 text-xs text-gray-600">🔋 ${user.battery}%</div>` : ''}
            ${user.distance ? `<div class="mt-1 text-xs text-blue-600">📍 ${user.distance > 1000 ? `${(user.distance / 1000).toFixed(1)} km` : `${Math.round(user.distance)} m`}</div>` : ''}
          </div>
        `;

        const popup = new mapboxgl.Popup({ offset: 25 })
          .setHTML(popupContent);

        marker.setPopup(popup);
        markersRef.current[user.id] = marker;
      }
    });
  }, [users]);

  // Geofence'larni qo'shish
  useEffect(() => {
    if (!mapRef.current) return;

    const loadGeofences = async () => {
      try {
        const userId = apiService.getUserId();
        if (!userId) return;

        const response = await fetch(`${apiService.apiUrl}/geofence/list`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ user_id: userId }),
        });

        const data = await response.json();
        if (data.geofences && mapRef.current) {
          // Eski geofence layer'larini o'chirish
          if (mapRef.current.getLayer('geofences-fill')) {
            mapRef.current.removeLayer('geofences-fill');
          }
          if (mapRef.current.getLayer('geofences-outline')) {
            mapRef.current.removeLayer('geofences-outline');
          }
          if (mapRef.current.getSource('geofences')) {
            mapRef.current.removeSource('geofences');
          }

          // GeoJSON yaratish
          const features = data.geofences
            .filter((fence: any) => fence.is_active === 'true' || fence.is_active === true)
            .map((fence: any) => {
              try {
                const shapeData = JSON.parse(fence.shape_data);

                if (fence.shape_type === 'circle' && shapeData.center && shapeData.radius) {
                  const center = [shapeData.center.lng, shapeData.center.lat];
                  const radius = shapeData.radius;
                  const points = 64;
                  const coordinates = [];

                  for (let i = 0; i <= points; i++) {
                    const angle = (i / points) * 2 * Math.PI;
                    const dx = radius * Math.cos(angle) / 111320;
                    const dy = radius * Math.sin(angle) / (111320 * Math.cos(shapeData.center.lat * Math.PI / 180));
                    coordinates.push([center[0] + dx, center[1] + dy]);
                  }

                  return {
                    type: 'Feature',
                    properties: { name: fence.name, color: '#8b5cf6' },
                    geometry: { type: 'Polygon', coordinates: [coordinates] },
                  };
                } else if (fence.shape_type === 'polygon' && shapeData.points) {
                  return {
                    type: 'Feature',
                    properties: { name: fence.name, color: '#8b5cf6' },
                    geometry: {
                      type: 'Polygon',
                      coordinates: [shapeData.points.map((p: any) => [p.lng, p.lat])],
                    },
                  };
                } else if (fence.shape_type === 'rectangle' && shapeData.bounds) {
                  const { north, south, east, west } = shapeData.bounds;
                  return {
                    type: 'Feature',
                    properties: { name: fence.name, color: '#10b981' },
                    geometry: {
                      type: 'Polygon',
                      coordinates: [[
                        [west, south],
                        [east, south],
                        [east, north],
                        [west, north],
                        [west, south],
                      ]],
                    },
                  };
                }
              } catch (error) {
                console.error('Geofence parse error:', error);
              }
              return null;
            })
            .filter(Boolean);

          if (features.length > 0) {
            mapRef.current.addSource('geofences', {
              type: 'geojson',
              data: {
                type: 'FeatureCollection',
                features: features as any
              }
            });

            mapRef.current.addLayer({
              id: 'geofences-fill',
              type: 'fill',
              source: 'geofences',
              paint: {
                'fill-color': ['get', 'color'],
                'fill-opacity': 0.2
              }
            });

            mapRef.current.addLayer({
              id: 'geofences-outline',
              type: 'line',
              source: 'geofences',
              paint: {
                'line-color': ['get', 'color'],
                'line-width': 2
              }
            });
          }
        }
      } catch (error) {
        console.error('Geofence load error:', error);
      }
    };

    loadGeofences();
    const interval = setInterval(loadGeofences, 30000);
    return () => clearInterval(interval);
  }, []);

  // 3D/2D toggle
  const toggle3D = () => {
    if (!mapRef.current) return;

    const newPitch = is3D ? 0 : 60;
    mapRef.current.easeTo({
      pitch: newPitch,
      duration: 1000
    });
    setIs3D(!is3D);
  };

  return (
    <div className="absolute inset-0 z-0">
      <div ref={mapContainerRef} style={{ width: '100%', height: '100%' }} />

      {/* 3D/2D toggle tugmasi - Chap tomonda, do'stlar paneli yuqorisida */}
      <div className="absolute bottom-48 left-4 right-4 z-[60] flex justify-between items-center px-2">
        <button
          onClick={toggle3D}
          className={`w-14 h-14 rounded-full shadow-lg flex items-center justify-center transition-all ${
            is3D
              ? 'bg-blue-500 text-white'
              : isDark
              ? 'bg-gray-800 text-white'
              : 'bg-white text-gray-800'
          }`}
          title="3D rejim"
        >
          <span className="text-2xl">{is3D ? '3️⃣' : '🗺️'}</span>
        </button>
      </div>

      {/* Mening joylashuvim tugmasi - O'ng tomonda */}
      <div className="absolute bottom-24 right-4 z-[60]">
        <button
          onClick={() => {
            if (mapRef.current && currentUser?.location) {
              mapRef.current.flyTo({
                center: [currentUser.location.lng, currentUser.location.lat],
                zoom: 16,
                duration: 1500,
              });
            }
          }}
          className={`w-12 h-12 rounded-full shadow-lg flex items-center justify-center ${
            isDark ? 'bg-gray-800 text-white' : 'bg-white text-gray-800'
          }`}
          title="Mening joylashuvim"
        >
          <span className="text-xl">🎯</span>
        </button>
      </div>

      {/* Ko'rsatmalar - 3 sekunddan keyin yoqoladi */}
      {showHint && (
        <motion.div
          initial={{ opacity: 0, y: -20 }}
          animate={{ opacity: 1, y: 0 }}
          exit={{ opacity: 0, y: -20 }}
          className={`absolute top-20 left-1/2 -translate-x-1/2 px-4 py-2 rounded-full shadow-lg text-xs ${
            isDark ? 'bg-gray-800 text-white' : 'bg-white text-gray-800'
          }`}
        >
          📱 Ikki barmoq bilan surish = 3D | 💻 Ctrl/Right Click + surish = 3D
        </motion.div>
      )}
    </div>
  );
}
