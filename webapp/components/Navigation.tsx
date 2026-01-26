import { motion } from 'framer-motion';
import { Compass, Bell, Route, LocateFixed } from 'lucide-react';
import { useAppStore } from '../store';
import { useApi } from '../hooks/useApi';

interface TopBarProps {
  onOpenAlerts: () => void;
  onOpenSettings: () => void;
}

export function TopBar({ onOpenAlerts, onOpenSettings }: TopBarProps) {
  const { alerts, currentUser, isDark } = useAppStore();
  const hasAlerts = alerts.length > 0;

  return (
    <div className="fixed top-0 left-0 right-0 z-50 p-4">
      <motion.div
        initial={{ y: -20, opacity: 0 }}
        animate={{ y: 0, opacity: 1 }}
        className="flex items-center justify-between"
      >
        {/* Logo */}
        <div className={`flex items-center gap-2 backdrop-blur-xl px-3 py-2 rounded-full shadow-lg border ${
          isDark
            ? 'bg-gray-800/90 border-gray-700/50'
            : 'bg-white/90 border-white/50'
        }`}>
          <div className="w-7 h-7 rounded-full bg-gradient-to-br from-blue-500 to-blue-600 flex items-center justify-center">
            <Compass className="w-4 h-4 text-white" />
          </div>
          <span className={`font-bold text-sm ${isDark ? 'text-white' : 'text-gray-900'}`}>
            SafeConnect
          </span>
        </div>

        {/* Actions */}
        <div className="flex items-center gap-2">
          {/* Bildirishnomalar */}
          <motion.button
            whileTap={{ scale: 0.95 }}
            onClick={onOpenAlerts}
            className={`relative p-2.5 rounded-full shadow-lg border ${
              hasAlerts
                ? 'bg-gradient-to-br from-red-500 to-orange-500 text-white border-red-400/50'
                : isDark
                  ? 'bg-gray-800/90 backdrop-blur-xl text-gray-300 border-gray-700/50'
                  : 'bg-white/90 backdrop-blur-xl text-gray-600 border-white/50'
            }`}
          >
            <Bell className="w-5 h-5" />
            {hasAlerts && (
              <span className="absolute -top-1 -right-1 w-5 h-5 bg-red-600 text-white text-xs rounded-full flex items-center justify-center border-2 border-white font-bold">
                {alerts.length}
              </span>
            )}
          </motion.button>

          {/* Profil */}
          <motion.button
            whileTap={{ scale: 0.95 }}
            onClick={onOpenSettings}
            className={`p-1.5 backdrop-blur-xl rounded-full shadow-lg border ${
              isDark
                ? 'bg-gray-800/90 border-gray-700/50'
                : 'bg-white/90 border-white/50'
            }`}
          >
            <div className="w-8 h-8 rounded-full bg-gradient-to-br from-green-400 to-teal-500 flex items-center justify-center text-lg shadow-inner">
              {currentUser?.avatar || '😊'}
            </div>
          </motion.button>
        </div>
      </motion.div>
    </div>
  );
}

export function BottomActions() {
  const { setSelectedUser, currentUser, isDrawingRoute, startDrawingRoute, cancelRoute, isDark } = useAppStore();
  const { requestAndSendLocation } = useApi();

  const handleLocateMe = async () => {
    // Joylashuvni olish va serverga yuborish
    await requestAndSendLocation();

    if (currentUser) {
      setSelectedUser(currentUser);
    }
  };

  return (
    <div className="fixed bottom-36 right-4 z-30 flex flex-col gap-3">
      {/* Mening joylashuvim */}
      <motion.button
        whileHover={{ scale: 1.05 }}
        whileTap={{ scale: 0.95 }}
        onClick={handleLocateMe}
        className={`p-3.5 backdrop-blur-xl rounded-full shadow-lg border ${
          isDark
            ? 'bg-gray-800/90 border-gray-700/50 text-blue-400'
            : 'bg-white/90 border-white/50 text-blue-600'
        }`}
      >
        <LocateFixed className="w-6 h-6" />
      </motion.button>

      {/* Qizil tugma - Share Location yoki Route */}
      <motion.button
        whileHover={{ scale: 1.05 }}
        whileTap={{ scale: 0.95 }}
        onClick={isDrawingRoute ? cancelRoute : startDrawingRoute}
        className={`p-4 rounded-full shadow-xl ${
          isDrawingRoute
            ? 'bg-gray-500 text-white'
            : 'bg-gradient-to-br from-red-500 to-red-600 text-white'
        }`}
      >
        <Route className="w-7 h-7" />
      </motion.button>
    </div>
  );
}
