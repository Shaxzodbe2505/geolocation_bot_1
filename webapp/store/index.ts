import { create } from 'zustand';
import type { User, SafeRoute, LocationAlert, ViewMode } from '../types';
import { apiService } from '../services/api';

// Demo bildirishnomalar (test uchun)
const demoAlerts: LocationAlert[] = [
  {
    id: 'alert-1',
    userId: '3',
    type: 'left_route',
    message: "Jasur xavfsiz yo'lakdan chiqdi!",
    timestamp: new Date(Date.now() - 5 * 60 * 1000), // 5 min oldin
    location: { lat: 41.306081, lng: 69.278737 },
  },
  {
    id: 'alert-2',
    userId: '2',
    type: 'entered_zone',
    message: "Malika maktab hududiga kirdi",
    timestamp: new Date(Date.now() - 15 * 60 * 1000), // 15 min oldin
    location: { lat: 41.315081, lng: 69.285737 },
  },
  {
    id: 'alert-3',
    userId: '1',
    type: 'left_zone',
    message: "Abdulla ish joyini tark etdi",
    timestamp: new Date(Date.now() - 30 * 60 * 1000), // 30 min oldin
    location: { lat: 41.311081, lng: 69.279737 },
  },
  {
    id: 'alert-4',
    userId: '3',
    type: 'entered_zone',
    message: "Jasur maktabga yetib keldi",
    timestamp: new Date(Date.now() - 2 * 60 * 60 * 1000), // 2 soat oldin
    location: { lat: 41.305081, lng: 69.272737 },
  },
];

// Demo foydalanuvchilar (test uchun)
const demoUsers: User[] = [
  {
    id: '1',
    name: 'Abdulla',
    avatar: '👨‍💻',
    status: 'online',
    role: 'friend',
    location: { lat: 41.311081, lng: 69.279737, lastUpdated: new Date() },
  },
  {
    id: '2',
    name: 'Malika',
    avatar: '👩',
    status: 'moving',
    role: 'friend',
    location: { lat: 41.315081, lng: 69.285737, lastUpdated: new Date() },
  },
  {
    id: '3',
    name: 'Jasur (o\'g\'lim)',
    avatar: '👦',
    status: 'online',
    role: 'child',
    location: { lat: 41.308081, lng: 69.275737, lastUpdated: new Date() },
    safeRoute: {
      id: 'route-1',
      name: 'Maktabga yo\'l',
      startPoint: { lat: 41.311081, lng: 69.279737 },
      endPoint: { lat: 41.305081, lng: 69.272737 },
      waypoints: [
        { lat: 41.309081, lng: 69.277737 },
        { lat: 41.307081, lng: 69.274737 },
      ],
      isActive: true,
      tolerance: 100,
    },
  },
  {
    id: '4',
    name: 'Sherzod',
    avatar: '🧑',
    status: 'offline',
    role: 'friend',
    location: { lat: 41.320081, lng: 69.290737, lastUpdated: new Date() },
  },
];

export type ThemeMode = 'light' | 'dark' | 'system';

interface AppState {
  currentUser: User | null;
  users: User[];
  selectedUser: User | null;
  viewMode: ViewMode;
  alerts: LocationAlert[];
  isDrawingRoute: boolean;
  newRoutePoints: { lat: number; lng: number }[];
  theme: ThemeMode;
  isDark: boolean;

  // Geofence drawing state
  isDrawingGeofence: boolean;
  geofenceShapeType: 'circle' | 'polygon' | 'rectangle' | null;
  geofenceDrawnShape: any | null;
  geofenceClickedLocation: { lat: number; lng: number } | null;
  shouldRefreshGeofences: boolean;

  // Trajectory state
  showingTrajectory: boolean;
  trajectoryUserId: string | null;

  // Friends panel state
  isFriendsPanelExpanded: boolean;

  // Map 3D state
  is3DMapEnabled: boolean;

  // Actions
  setCurrentUser: (user: User) => void;
  setSelectedUser: (user: User | null) => void;
  setViewMode: (mode: ViewMode) => void;
  addAlert: (alert: LocationAlert) => void;
  clearAlert: (id: string) => void;
  startDrawingRoute: () => void;
  addRoutePoint: (point: { lat: number; lng: number }) => void;
  finishRoute: (name: string, childId: string) => void;
  cancelRoute: () => void;
  updateUserLocation: (userId: string, lat: number, lng: number) => void;
  setTheme: (theme: ThemeMode) => void;

  // Geofence actions
  startDrawingGeofence: (shapeType: 'circle' | 'polygon' | 'rectangle', clickedLocation?: { lat: number; lng: number }) => void;
  finishDrawingGeofence: (shapeData: any) => void;
  cancelDrawingGeofence: () => void;
  triggerGeofenceRefresh: () => void;

  // Trajectory actions
  toggleTrajectory: (userId: string | null) => void;

  // Friends panel actions
  setFriendsPanelExpanded: (expanded: boolean) => void;

  // Map 3D actions
  toggle3DMap: () => void;

  // Profile actions
  updateCurrentUserProfile: (avatar: string, nickname: string) => void;
}

// Tizim mavzusini aniqlash
const getSystemTheme = (): boolean => {
  if (typeof window !== 'undefined') {
    return window.matchMedia('(prefers-color-scheme: dark)').matches;
  }
  return false;
};

export const useAppStore = create<AppState>((set, get) => ({
  currentUser: null,
  users: [],
  selectedUser: null,
  viewMode: 'map',
  alerts: demoAlerts,
  isDrawingRoute: false,
  newRoutePoints: [],
  theme: 'system',
  isDark: getSystemTheme(),

  // Geofence state
  isDrawingGeofence: false,
  geofenceShapeType: null,
  geofenceDrawnShape: null,
  geofenceClickedLocation: null,
  shouldRefreshGeofences: false,

  // Trajectory state
  showingTrajectory: false,
  trajectoryUserId: null,

  // Friends panel state
  isFriendsPanelExpanded: false,

  // Map 3D state
  is3DMapEnabled: false,

  setCurrentUser: (user) => set({ currentUser: user }),
  setSelectedUser: (user) => set({ selectedUser: user }),
  setViewMode: (mode) => set({ viewMode: mode }),

  addAlert: (alert) => set((state) => ({
    alerts: [alert, ...state.alerts].slice(0, 50)
  })),

  clearAlert: (id) => set((state) => ({
    alerts: state.alerts.filter((a) => a.id !== id)
  })),

  startDrawingRoute: () => set({ isDrawingRoute: true, newRoutePoints: [] }),

  addRoutePoint: (point) => set((state) => ({
    newRoutePoints: [...state.newRoutePoints, point]
  })),

  finishRoute: (name, childId) => {
    const { newRoutePoints, users } = get();
    if (newRoutePoints.length < 2) return;

    const route: SafeRoute = {
      id: `route-${Date.now()}`,
      name,
      startPoint: newRoutePoints[0],
      endPoint: newRoutePoints[newRoutePoints.length - 1],
      waypoints: newRoutePoints.slice(1, -1),
      isActive: true,
      tolerance: 100,
    };

    set({
      users: users.map((u) =>
        u.id === childId ? { ...u, safeRoute: route } : u
      ),
      isDrawingRoute: false,
      newRoutePoints: [],
    });
  },

  cancelRoute: () => set({ isDrawingRoute: false, newRoutePoints: [] }),

  updateUserLocation: (userId, lat, lng) => set((state) => ({
    users: state.users.map((u) =>
      u.id === userId
        ? { ...u, location: { lat, lng, lastUpdated: new Date() } }
        : u
    ),
  })),

  setTheme: (theme) => {
    let isDark = false;
    if (theme === 'dark') {
      isDark = true;
    } else if (theme === 'system') {
      isDark = getSystemTheme();
    }

    // DOM ga dark class qo'shish yoki olib tashlash
    if (typeof document !== 'undefined') {
      if (isDark) {
        document.documentElement.classList.add('dark');
      } else {
        document.documentElement.classList.remove('dark');
      }
    }

    set({ theme, isDark });
  },

  // Geofence actions
  startDrawingGeofence: (shapeType, clickedLocation) => set({
    isDrawingGeofence: true,
    geofenceShapeType: shapeType,
    geofenceDrawnShape: null,
    geofenceClickedLocation: clickedLocation || null
  }),

  finishDrawingGeofence: (shapeData) => set({
    geofenceDrawnShape: shapeData
  }),

  cancelDrawingGeofence: () => set({
    isDrawingGeofence: false,
    geofenceShapeType: null,
    geofenceDrawnShape: null,
    geofenceClickedLocation: null
  }),

  triggerGeofenceRefresh: () => set((state) => ({
    shouldRefreshGeofences: !state.shouldRefreshGeofences
  })),

  // Trajectory actions
  toggleTrajectory: (userId) => set((state) => ({
    showingTrajectory: userId ? !state.showingTrajectory : false,
    trajectoryUserId: userId
  })),

  setFriendsPanelExpanded: (expanded) => set({ isFriendsPanelExpanded: expanded }),

  toggle3DMap: () => set((state) => ({ is3DMapEnabled: !state.is3DMapEnabled })),

  // Profile update
  updateCurrentUserProfile: (avatar, nickname) => set((state) => ({
    currentUser: state.currentUser
      ? { ...state.currentUser, avatar, name: nickname }
      : null
  })),
}));
