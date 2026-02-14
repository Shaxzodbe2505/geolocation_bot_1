import { useState, useEffect } from 'react';
import { motion } from 'framer-motion';
import { MapView3D } from './components/MapView3D';
import { FriendsPanel } from './components/FriendsPanel';
import { TopBar, BottomActions } from './components/Navigation';
import { AlertsPanel } from './components/AlertsPanel';
import { SettingsPanel } from './components/SettingsPanel';
import { LocationStatus } from './components/LocationStatus';
import { GeofenceDrawer } from './components/GeofenceDrawer';
import { GeofencePanel } from './components/GeofencePanel';
import { GroupsPanel } from './components/GroupsPanel';
import { SOSButton } from './components/SOSButton';
import { SearchPanel } from './components/SearchPanel';
import { useAppStore } from './store';
import { useApi } from './hooks/useApi';
import { apiService } from './services/api';

function App() {
  const [isAlertsOpen, setIsAlertsOpen] = useState(false);
  const [isSettingsOpen, setIsSettingsOpen] = useState(false);
  const [isGeofencePanelOpen, setIsGeofencePanelOpen] = useState(false);
  const [isGroupsPanelOpen, setIsGroupsPanelOpen] = useState(false);
  const [isSearchOpen, setIsSearchOpen] = useState(false);
  const [isDrawerActive, setIsDrawerActive] = useState(false);
  const { isDark, theme, setTheme, addAlert, isDrawingGeofence, cancelDrawingGeofence, triggerGeofenceRefresh } = useAppStore();

  // API bilan bog'lanish
  const { loadAllLocations, requestAndSendLocation } = useApi();

  // Geofence yaratish
  const handleGeofenceComplete = async (data: any) => {
    try {
      const userId = apiService.getUserId();
      if (!userId) return;

      const response = await fetch(`${apiService.apiUrl}/geofence/create`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          user_id: userId,
          target_user_id: data.targetUser.id,
          name: data.name,
          shape_type: data.shapeType,
          shape_data: JSON.stringify(data.shapeData),
          alert_on_enter: data.alertOnEnter,
          alert_on_exit: data.alertOnExit,
        }),
      });

      const result = await response.json();
      if (result.success) {
        addAlert({
          id: Date.now().toString(),
          type: 'entered_zone',
          userId: data.targetUser.id,
          message: `"${data.name}" hududi yaratildi!`,
          timestamp: new Date(),
        });
        setIsDrawerActive(false);
        cancelDrawingGeofence();

        // Geofence'larni yangilash
        triggerGeofenceRefresh();

        // 500ms kutib panel ochish (geofence yuklash vaqti)
        setTimeout(() => {
          setIsGeofencePanelOpen(true);
        }, 500);
      }
    } catch (error) {
      console.error('Geofence yaratishda xatolik:', error);
    }
  };

  // Geofence tekshirish - har 10 sekundda, tab ko'rinayotganda
  useEffect(() => {
    let interval: number | null = null;

    const checkGeofences = async () => {
      try {
        const userId = apiService.getUserId();
        if (!userId) return;

        const response = await fetch(`${apiService.apiUrl}/geofence/check`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ user_id: userId }),
        });

        const data = await response.json();
        if (data.violations && data.violations.length > 0) {
          // Bildirishnomalar qo'shish
          data.violations.forEach((violation: any) => {
            addAlert({
              id: Date.now().toString() + Math.random(),
              type: violation.type === 'enter' ? 'entered_zone' : 'left_zone',
              userId: userId.toString(),
              message: violation.type === 'enter'
                ? `"${violation.name}" hududiga kirdi!`
                : `"${violation.name}" hududidan chiqdi!`,
              timestamp: new Date(),
            });

            // Telegram Web App vibration (agar mavjud bo'lsa)
            if (window.Telegram?.WebApp && (window as any).Telegram?.WebApp?.HapticFeedback?.notificationOccurred) {
              (window as any).Telegram.WebApp.HapticFeedback.notificationOccurred('warning');
            }
          });
        }
      } catch (error) {
        if (import.meta.env.DEV) {
          console.error('Geofence check error:', error);
        }
      }
    };

    const start = () => {
      if (interval === null) {
        interval = window.setInterval(checkGeofences, 10000);
        checkGeofences(); // Dastlab tekshirish
      }
    };

    const stop = () => {
      if (interval !== null) {
        clearInterval(interval);
        interval = null;
      }
    };

    const handleVisibility = () => {
      if (document.hidden) {
        stop();
      } else {
        start();
      }
    };

    document.addEventListener('visibilitychange', handleVisibility);
    // Dastlabki holat
    handleVisibility();

    return () => {
      document.removeEventListener('visibilitychange', handleVisibility);
      stop();
    };
  }, []);

  // Ilova yuklanganda mavzuni o'rnatish
  useEffect(() => {
    // Dark mode ni hozirgi holatga moslash
    setTheme(theme);

    // Tizim mavzusi o'zgarganda kuzatish
    const mediaQuery = window.matchMedia('(prefers-color-scheme: dark)');
    const handleChange = () => {
      if (theme === 'system') {
        setTheme('system');
      }
    };
    mediaQuery.addEventListener('change', handleChange);
    return () => mediaQuery.removeEventListener('change', handleChange);
  }, []);

  return (
    <div className={`h-screen w-screen overflow-hidden relative transition-colors duration-300 ${isDark ? 'bg-gray-900' : 'bg-gray-100'}`}>
      {/* Xarita - Mapbox 3D */}
      <MapView3D />

      {/* UI elementlar - faqat chizish rejimida emas */}
      {!isDrawingGeofence && (
        <>
          {/* Yuqori navigatsiya */}
          <TopBar
            onOpenAlerts={() => setIsAlertsOpen(true)}
            onOpenSettings={() => setIsSettingsOpen(true)}
            onOpenSearch={() => setIsSearchOpen(true)}
          />

          {/* SOS Emergency Button */}
          <SOSButton />

          {/* Location status indicator */}
          <LocationStatus />

          {/* O'ng tarafdagi tugmalar */}
          <BottomActions />

          {/* Pastki do'stlar paneli */}
          <FriendsPanel />
        </>
      )}

      {/* Bildirishnomalar paneli */}
      <AlertsPanel
        isOpen={isAlertsOpen}
        onClose={() => setIsAlertsOpen(false)}
      />

      {/* Sozlamalar paneli */}
      <SettingsPanel
        isOpen={isSettingsOpen}
        onClose={() => setIsSettingsOpen(false)}
        onOpenGroups={() => setIsGroupsPanelOpen(true)}
        onOpenGeofence={() => setIsGeofencePanelOpen(true)}
      />

      {/* Geofence Panel */}
      <GeofencePanel
        isOpen={isGeofencePanelOpen}
        onClose={() => setIsGeofencePanelOpen(false)}
        onCreateNew={() => {
          setIsGeofencePanelOpen(false);
          setIsDrawerActive(true);
        }}
      />

      {/* Geofence Drawer */}
      <GeofenceDrawer
        isActive={isDrawerActive}
        onCancel={() => {
          setIsDrawerActive(false);
          cancelDrawingGeofence();
        }}
        onComplete={handleGeofenceComplete}
      />

      {/* Groups Panel */}
      <GroupsPanel
        isOpen={isGroupsPanelOpen}
        onClose={() => setIsGroupsPanelOpen(false)}
      />

      {/* Search Panel */}
      <SearchPanel
        isOpen={isSearchOpen}
        onClose={() => setIsSearchOpen(false)}
        onSelectLocation={(coordinates, name) => {
          console.log("Selected location:", name, coordinates);
          setIsSearchOpen(false);
        }}
      />

      {/* Floating Action Buttons - chap tomonda */}
      {!isDrawingGeofence && (
        <div className="fixed bottom-4 left-4 z-30 flex flex-col gap-3">
          {/* Guruhlar tugmasi */}
          <motion.button
            whileHover={{ scale: 1.05 }}
            whileTap={{ scale: 0.95 }}
            onClick={() => setIsGroupsPanelOpen(true)}
            className={`p-4 backdrop-blur-xl rounded-2xl shadow-xl border-2 transition-all ${
              isDark
                ? 'bg-green-900/80 border-green-700/80 text-green-200 hover:bg-green-800/95'
                : 'bg-green-50/95 border-green-200/80 text-green-700 hover:bg-green-100'
            }`}
            title="Guruhlar"
          >
            <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M17 20h5v-2a3 3 0 00-5.356-1.857M17 20H7m10 0v-2c0-.656-.126-1.283-.356-1.857M7 20H2v-2a3 3 0 015.356-1.857M7 20v-2c0-.656.126-1.283.356-1.857m0 0a5.002 5.002 0 019.288 0M15 7a3 3 0 11-6 0 3 3 0 016 0zm6 3a2 2 0 11-4 0 2 2 0 014 0zM7 10a2 2 0 11-4 0 2 2 0 014 0z" />
            </svg>
          </motion.button>

          {/* Geofence tugmasi */}
          <motion.button
            whileHover={{ scale: 1.05 }}
            whileTap={{ scale: 0.95 }}
            onClick={() => setIsGeofencePanelOpen(true)}
            className={`p-4 backdrop-blur-xl rounded-2xl shadow-xl border-2 transition-all ${
              isDark
                ? 'bg-purple-900/80 border-purple-700/80 text-purple-200 hover:bg-purple-800/95'
                : 'bg-purple-50/95 border-purple-200/80 text-purple-700 hover:bg-purple-100'
            }`}
            title="Xavfsiz hududlar"
          >
            <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 20l-5.447-2.724A1 1 0 013 16.382V5.618a1 1 0 011.447-.894L9 7m0 13l6-3m-6 3V7m6 10l4.553 2.276A1 1 0 0021 18.382V7.618a1 1 0 00-.553-.894L15 4m0 13V4m0 0L9 7" />
            </svg>
          </motion.button>
        </div>
      )}
    </div>
  );
}

export default App;
