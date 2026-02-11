// SafeConnect - Telegram Mini App Types

export interface UserStatus {
  text: string;
  expires_at: string;
}

export interface User {
  id: string;
  name: string;
  avatar: string;
  photo_url?: string;
  status: 'online' | 'offline' | 'moving';
  role: 'friend' | 'parent' | 'child' | 'teacher';
  location: {
    lat: number;
    lng: number;
    lastUpdated: Date;
  };
  safeRoute?: SafeRoute;
  userStatus?: UserStatus;
  battery?: number; // Battery level percentage (0-100)
  distance?: number; // Distance from current user in meters
}

export interface SafeRoute {
  id: string;
  name: string;
  startPoint: { lat: number; lng: number };
  endPoint: { lat: number; lng: number };
  waypoints: { lat: number; lng: number }[];
  isActive: boolean;
  tolerance: number; // meters
}

export interface LocationAlert {
  id: string;
  userId: string;
  type: 'left_route' | 'entered_zone' | 'left_zone' | 'sos';
  message: string;
  timestamp: Date;
  location: { lat: number; lng: number };
}

export type ViewMode = 'map' | 'friends' | 'routes' | 'alerts';
