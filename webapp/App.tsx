import { useState, useEffect } from 'react';
import { MapView } from './components/MapView';
import { FriendsPanel } from './components/FriendsPanel';
import { TopBar, BottomActions } from './components/Navigation';
import { AlertsPanel } from './components/AlertsPanel';
import { SettingsPanel } from './components/SettingsPanel';
import { useAppStore } from './store';
import { useApi } from './hooks/useApi';
import 'leaflet/dist/leaflet.css';

function App() {
  const [isAlertsOpen, setIsAlertsOpen] = useState(false);
  const [isSettingsOpen, setIsSettingsOpen] = useState(false);
  const { isDark, theme, setTheme } = useAppStore();

  // API bilan bog'lanish
  const { loadAllLocations, requestAndSendLocation } = useApi();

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
      {/* Xarita */}
      <MapView />

      {/* Yuqori navigatsiya */}
      <TopBar
        onOpenAlerts={() => setIsAlertsOpen(true)}
        onOpenSettings={() => setIsSettingsOpen(true)}
      />

      {/* O'ng tarafdagi tugmalar */}
      <BottomActions />

      {/* Pastki do'stlar paneli */}
      <FriendsPanel />

      {/* Bildirishnomalar paneli */}
      <AlertsPanel
        isOpen={isAlertsOpen}
        onClose={() => setIsAlertsOpen(false)}
      />

      {/* Sozlamalar paneli */}
      <SettingsPanel
        isOpen={isSettingsOpen}
        onClose={() => setIsSettingsOpen(false)}
      />
    </div>
  );
}

export default App;
