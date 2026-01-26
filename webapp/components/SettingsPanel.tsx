import { useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { X, Moon, Sun, Monitor, MapPin, Bell, Shield } from 'lucide-react';
import { useAppStore, type ThemeMode } from '../store';

export function SettingsPanel({ isOpen, onClose }: { isOpen: boolean; onClose: () => void }) {
  const { currentUser, theme, setTheme, isDark } = useAppStore();
  const [gpsEnabled, setGpsEnabled] = useState(true);
  const [pushEnabled, setPushEnabled] = useState(true);
  const [privacyMode, setPrivacyMode] = useState<'everyone' | 'friends' | 'nobody'>('friends');

  const themeOptions: { value: ThemeMode; label: string; icon: typeof Sun }[] = [
    { value: 'light', label: 'Yorug\'', icon: Sun },
    { value: 'dark', label: 'Qorong\'u', icon: Moon },
    { value: 'system', label: 'Tizim', icon: Monitor },
  ];

  return (
    <AnimatePresence>
      {isOpen && (
        <>
          {/* Backdrop */}
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 bg-black/30 backdrop-blur-sm z-50"
            onClick={onClose}
          />

          {/* Panel */}
          <motion.div
            initial={{ x: '100%' }}
            animate={{ x: 0 }}
            exit={{ x: '100%' }}
            transition={{ type: 'spring', damping: 25, stiffness: 300 }}
            className={`fixed top-0 right-0 bottom-0 w-full max-w-md z-50 shadow-2xl ${
              isDark ? 'bg-gray-900' : 'bg-gray-50'
            }`}
          >
            {/* Header */}
            <div className={`sticky top-0 backdrop-blur-xl border-b p-4 z-10 ${
              isDark
                ? 'bg-gray-900/90 border-gray-800'
                : 'bg-white/90 border-gray-200'
            }`}>
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-3">
                  <div className="w-10 h-10 rounded-full bg-gradient-to-br from-green-400 to-teal-500 flex items-center justify-center">
                    <span className="text-xl">👤</span>
                  </div>
                  <div>
                    <h2 className={`font-bold text-lg ${isDark ? 'text-white' : 'text-gray-900'}`}>
                      Sozlamalar
                    </h2>
                    <p className={`text-xs ${isDark ? 'text-gray-400' : 'text-gray-500'}`}>
                      Ilovani sozlash
                    </p>
                  </div>
                </div>
                <motion.button
                  whileTap={{ scale: 0.9 }}
                  onClick={onClose}
                  className={`p-2 rounded-full ${
                    isDark
                      ? 'bg-gray-800 hover:bg-gray-700'
                      : 'bg-gray-100 hover:bg-gray-200'
                  } transition-colors`}
                >
                  <X className={`w-5 h-5 ${isDark ? 'text-gray-400' : 'text-gray-600'}`} />
                </motion.button>
              </div>
            </div>

            {/* Content */}
            <div className="p-4 overflow-y-auto h-[calc(100%-80px)] space-y-4">
              {/* Profile Card */}
              <div className={`p-4 rounded-2xl ${
                isDark
                  ? 'bg-blue-900/20 border border-blue-800/30'
                  : 'bg-blue-50 border border-blue-100'
              }`}>
                <div className="flex items-center gap-3">
                  <div className="w-14 h-14 rounded-2xl bg-gradient-to-br from-blue-500 to-blue-600 flex items-center justify-center text-2xl shadow-lg">
                    {currentUser?.avatar || '😊'}
                  </div>
                  <div className="flex-1">
                    <h3 className={`font-bold ${isDark ? 'text-white' : 'text-gray-900'}`}>
                      {currentUser?.name || 'Men'}
                    </h3>
                    <p className={`text-sm ${isDark ? 'text-gray-400' : 'text-gray-600'}`}>
                      Premium foydalanuvchi
                    </p>
                    <div className="flex items-center gap-1 mt-1">
                      <div className="w-2 h-2 rounded-full bg-green-500" />
                      <span className="text-xs text-green-600 dark:text-green-400">Onlayn</span>
                    </div>
                  </div>
                </div>
              </div>

              {/* Theme Section */}
              <div>
                <h3 className={`text-sm font-medium mb-2 flex items-center gap-2 ${
                  isDark ? 'text-gray-400' : 'text-gray-500'
                }`}>
                  ☀️ Mavzu (Theme)
                </h3>
                <div className="grid grid-cols-3 gap-2">
                  {themeOptions.map((option) => {
                    const Icon = option.icon;
                    const isActive = theme === option.value;
                    return (
                      <motion.button
                        key={option.value}
                        whileTap={{ scale: 0.95 }}
                        onClick={() => setTheme(option.value)}
                        className={`p-3 rounded-xl border transition-all flex flex-col items-center gap-1.5 ${
                          isActive
                            ? isDark
                              ? 'border-blue-500 bg-blue-900/30'
                              : 'border-blue-500 bg-blue-50'
                            : isDark
                              ? 'border-gray-700 bg-gray-800'
                              : 'border-gray-200 bg-white'
                        }`}
                      >
                        <Icon className={`w-5 h-5 ${isActive ? 'text-blue-500' : isDark ? 'text-gray-400' : 'text-gray-500'}`} />
                        <span className={`text-xs font-medium ${isActive ? 'text-blue-500' : isDark ? 'text-gray-400' : 'text-gray-600'}`}>
                          {option.label}
                        </span>
                      </motion.button>
                    );
                  })}
                </div>
              </div>

              {/* Umumiy sozlamalar */}
              <div className="space-y-2">
                <h3 className={`text-sm font-medium mb-2 ${
                  isDark ? 'text-gray-400' : 'text-gray-500'
                }`}>
                  Umumiy sozlamalar
                </h3>

                {/* GPS Sozlamalari */}
                <div className={`p-4 rounded-xl ${
                  isDark ? 'bg-gray-800' : 'bg-white'
                }`}>
                  <div className="flex items-center gap-3">
                    <div className={`p-2 rounded-lg ${
                      isDark ? 'bg-blue-900/30' : 'bg-blue-100'
                    }`}>
                      <MapPin className={`w-5 h-5 ${isDark ? 'text-blue-400' : 'text-blue-600'}`} />
                    </div>
                    <div className="flex-1">
                      <p className={`font-medium ${isDark ? 'text-white' : 'text-gray-900'}`}>
                        Joylashuv sozlamalari
                      </p>
                      <p className={`text-xs ${isDark ? 'text-gray-400' : 'text-gray-500'}`}>
                        GPS aniqligini boshqarish
                      </p>
                    </div>
                    <label className="relative inline-block w-12 h-6">
                      <input
                        type="checkbox"
                        checked={gpsEnabled}
                        onChange={(e) => setGpsEnabled(e.target.checked)}
                        className="sr-only peer"
                      />
                      <div className="w-full h-full bg-gray-300 dark:bg-gray-600 rounded-full peer peer-checked:bg-blue-500 transition-colors"></div>
                      <div className="absolute left-1 top-1 w-4 h-4 bg-white rounded-full transition-transform peer-checked:translate-x-6"></div>
                    </label>
                  </div>
                </div>

                {/* Bildirishnomalar */}
                <div className={`p-4 rounded-xl ${
                  isDark ? 'bg-gray-800' : 'bg-white'
                }`}>
                  <div className="flex items-center gap-3">
                    <div className={`p-2 rounded-lg ${
                      isDark ? 'bg-orange-900/30' : 'bg-orange-100'
                    }`}>
                      <Bell className={`w-5 h-5 ${isDark ? 'text-orange-400' : 'text-orange-600'}`} />
                    </div>
                    <div className="flex-1">
                      <p className={`font-medium ${isDark ? 'text-white' : 'text-gray-900'}`}>
                        Bildirishnomalar
                      </p>
                      <p className={`text-xs ${isDark ? 'text-gray-400' : 'text-gray-500'}`}>
                        Push xabarlarni boshqarish
                      </p>
                    </div>
                    <label className="relative inline-block w-12 h-6">
                      <input
                        type="checkbox"
                        checked={pushEnabled}
                        onChange={(e) => setPushEnabled(e.target.checked)}
                        className="sr-only peer"
                      />
                      <div className="w-full h-full bg-gray-300 dark:bg-gray-600 rounded-full peer peer-checked:bg-blue-500 transition-colors"></div>
                      <div className="absolute left-1 top-1 w-4 h-4 bg-white rounded-full transition-transform peer-checked:translate-x-6"></div>
                    </label>
                  </div>
                </div>

                {/* Maxfiylik */}
                <div className={`p-4 rounded-xl ${
                  isDark ? 'bg-gray-800' : 'bg-white'
                }`}>
                  <div className="flex items-center gap-3 mb-3">
                    <div className={`p-2 rounded-lg ${
                      isDark ? 'bg-green-900/30' : 'bg-green-100'
                    }`}>
                      <Shield className={`w-5 h-5 ${isDark ? 'text-green-400' : 'text-green-600'}`} />
                    </div>
                    <div className="flex-1">
                      <p className={`font-medium ${isDark ? 'text-white' : 'text-gray-900'}`}>
                        Maxfiylik
                      </p>
                      <p className={`text-xs ${isDark ? 'text-gray-400' : 'text-gray-500'}`}>
                        Kim meni ko'rishi mumkin
                      </p>
                    </div>
                  </div>
                  <div className="space-y-2 ml-11">
                    {(['everyone', 'friends', 'nobody'] as const).map((mode) => (
                      <label key={mode} className="flex items-center gap-2 cursor-pointer">
                        <input
                          type="radio"
                          name="privacy"
                          checked={privacyMode === mode}
                          onChange={() => setPrivacyMode(mode)}
                          className="w-4 h-4 text-blue-500"
                        />
                        <span className={`text-sm ${isDark ? 'text-gray-300' : 'text-gray-700'}`}>
                          {mode === 'everyone' && 'Hamma'}
                          {mode === 'friends' && 'Faqat do\'stlar'}
                          {mode === 'nobody' && 'Hech kim'}
                        </span>
                      </label>
                    ))}
                  </div>
                </div>
              </div>

              {/* Chiqish */}
              <motion.button
                whileTap={{ scale: 0.95 }}
                className={`w-full p-4 rounded-xl flex items-center justify-center gap-2 font-medium ${
                  isDark
                    ? 'bg-red-900/20 text-red-400 hover:bg-red-900/30'
                    : 'bg-red-50 text-red-600 hover:bg-red-100'
                } transition-colors`}
              >
                <span className="text-lg">🚪</span>
                Chiqish
              </motion.button>
            </div>
          </motion.div>
        </>
      )}
    </AnimatePresence>
  );
}
