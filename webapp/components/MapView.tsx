import { useEffect, useRef } from 'react';
import { MapContainer, TileLayer, Marker, Popup, Polyline, useMap } from 'react-leaflet';
import L from 'leaflet';
import { useAppStore } from '../store';
import type { User } from '../types';

// Custom marker ikonkasi - emoji bilan
const createAvatarIcon = (avatar: string, status: User['status']) => {
  const statusColor = status === 'online' ? '#10b981' : status === 'moving' ? '#3b82f6' : '#6b7280';

  return L.divIcon({
    className: 'custom-marker',
    html: `
      <div class="relative flex items-center justify-center">
        <div class="absolute -inset-1 rounded-full animate-ping opacity-30" style="background-color: ${statusColor}"></div>
        <div class="relative w-12 h-12 rounded-full bg-white shadow-lg flex items-center justify-center text-2xl border-3" style="border-color: ${statusColor}">
          ${avatar}
        </div>
        <div class="absolute -bottom-1 -right-1 w-4 h-4 rounded-full border-2 border-white" style="background-color: ${statusColor}"></div>
      </div>
    `,
    iconSize: [48, 48],
    iconAnchor: [24, 24],
    popupAnchor: [0, -24],
  });
};

// Xaritani foydalanuvchiga markazlashtirish
function FlyToUser({ user }: { user: User | null }) {
  const map = useMap();

  useEffect(() => {
    if (user) {
      map.flyTo([user.location.lat, user.location.lng], 15, {
        duration: 1,
      });
    }
  }, [user, map]);

  return null;
}

export function MapView() {
  const { users, currentUser, selectedUser, setSelectedUser, isDrawingRoute, newRoutePoints, addRoutePoint, isDark } = useAppStore();
  const mapRef = useRef<L.Map | null>(null);

  const center = currentUser?.location
    ? [currentUser.location.lat, currentUser.location.lng] as [number, number]
    : [41.311081, 69.279737] as [number, number];

  const handleMapClick = (e: L.LeafletMouseEvent) => {
    if (isDrawingRoute) {
      addRoutePoint({ lat: e.latlng.lat, lng: e.latlng.lng });
    }
  };

  // Dark mode uchun xarita uslubi
  const tileUrl = isDark
    ? 'https://{s}.basemaps.cartocdn.com/dark_all/{z}/{x}/{y}{r}.png'
    : 'https://{s}.basemaps.cartocdn.com/rastertiles/voyager/{z}/{x}/{y}{r}.png';

  return (
    <div className="absolute inset-0 z-0">
      <MapContainer
        center={center}
        zoom={14}
        className="h-full w-full"
        ref={mapRef}
        zoomControl={false}
        attributionControl={false}
        onClick={handleMapClick}
      >
        <TileLayer
          url={tileUrl}
          key={isDark ? 'dark' : 'light'}
        />

        <FlyToUser user={selectedUser} />

        {/* Joriy foydalanuvchi */}
        {currentUser && (
          <Marker
            position={[currentUser.location.lat, currentUser.location.lng]}
            icon={createAvatarIcon('📍', 'online')}
          >
            <Popup className="custom-popup">
              <div className="text-center p-2">
                <span className="text-2xl">{currentUser.avatar}</span>
                <p className="font-semibold mt-1">Siz shu yerdasiz</p>
              </div>
            </Popup>
          </Marker>
        )}

        {/* Boshqa foydalanuvchilar */}
        {users.map((user) => (
          <Marker
            key={user.id}
            position={[user.location.lat, user.location.lng]}
            icon={createAvatarIcon(user.avatar, user.status)}
            eventHandlers={{
              click: () => setSelectedUser(user),
            }}
          >
            <Popup className="custom-popup">
              <div className="text-center p-2 min-w-[120px]">
                <span className="text-3xl">{user.avatar}</span>
                <p className="font-semibold mt-1 text-gray-800">{user.name}</p>
                <p className="text-xs text-gray-500 capitalize">
                  {user.status === 'online' ? 'Onlayn' : user.status === 'moving' ? 'Harakatda' : 'Oflayn'}
                </p>
                {user.role === 'child' && user.safeRoute && (
                  <div className="mt-2 px-2 py-1 bg-green-100 rounded-full text-xs text-green-700">
                    ✓ Xavfsiz yo'lakda
                  </div>
                )}
              </div>
            </Popup>
          </Marker>
        ))}

        {/* Xavfsiz yo'laklar */}
        {users
          .filter((u) => u.safeRoute?.isActive)
          .map((user) => {
            const route = user.safeRoute!;
            const points: [number, number][] = [
              [route.startPoint.lat, route.startPoint.lng],
              ...route.waypoints.map((wp) => [wp.lat, wp.lng] as [number, number]),
              [route.endPoint.lat, route.endPoint.lng],
            ];

            return (
              <Polyline
                key={route.id}
                positions={points}
                pathOptions={{
                  color: '#10b981',
                  weight: 6,
                  opacity: 0.7,
                  dashArray: '10, 10',
                }}
              />
            );
          })}

        {/* Yangi yo'lak chizish */}
        {isDrawingRoute && newRoutePoints.length > 0 && (
          <Polyline
            positions={newRoutePoints.map((p) => [p.lat, p.lng] as [number, number])}
            pathOptions={{
              color: '#3b82f6',
              weight: 4,
              dashArray: '5, 5',
            }}
          />
        )}
      </MapContainer>
    </div>
  );
}
