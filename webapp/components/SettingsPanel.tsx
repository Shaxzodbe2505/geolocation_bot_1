import { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { X, Moon, Sun, Monitor, MapPin, Bell, Shield, ChevronRight, LogOut, Users, MapPinned, Edit, MessageCircle } from 'lucide-react';
import { useAppStore, type ThemeMode } from '../store';
import { ProfileEditModal } from './ProfileEditModal';
import { StatusModal } from './StatusModal';

interface SettingsPanelProps {
  isOpen: boolean;
  onClose: () => void;
  onOpenGroups?: () => void;
  onOpenGeofence?: () => void;
}

// LocalStorage kalitlari
const STORAGE_KEYS = {
  GPS_ENABLED: 'geo_gps_enabled',
  GPS_ACCURACY: 'geo_gps_accuracy',
  UPDATE_FREQUENCY: 'geo_update_frequency',
  PUSH_ENABLED: 'geo_push_enabled',
  GEOFENCE_NOTIF: 'geo_geofence_notif',
  FRIENDS_NOTIF: 'geo_friends_notif',
  SOUND_ENABLED: 'geo_sound_enabled',
  VIBRATION_ENABLED: 'geo_vibration_enabled',
  PRIVACY_MODE: 'geo_privacy_mode',
  STATUS_VISIBLE: 'geo_status_visible',
  LAST_SEEN_VISIBLE: 'geo_last_seen_visible',
};

export function SettingsPanel({ isOpen, onClose, onOpenGroups, onOpenGeofence }: SettingsPanelProps) {
  const { currentUser, theme, setTheme, isDark } = useAppStore();

  // Location Settings State
  const [gpsEnabled, setGpsEnabled] = useState(() => {
    const saved = localStorage.getItem(STORAGE_KEYS.GPS_ENABLED);
    return saved !== null ? saved === 'true' : true;
  });
  const [gpsAccuracy, setGpsAccuracy] = useState<'low' | 'medium' | 'high'>(() => {
    const saved = localStorage.getItem(STORAGE_KEYS.GPS_ACCURACY);
    return (saved as 'low' | 'medium' | 'high') || 'medium';
  });
  const [updateFrequency, setUpdateFrequency] = useState<'5s' | '15s' | '30s'>(() => {
    const saved = localStorage.getItem(STORAGE_KEYS.UPDATE_FREQUENCY);
    return (saved as '5s' | '15s' | '30s') || '15s';
  });

  // Notification Settings State
  const [pushEnabled, setPushEnabled] = useState(() => {
    const saved = localStorage.getItem(STORAGE_KEYS.PUSH_ENABLED);
    return saved !== null ? saved === 'true' : true;
  });
  const [geofenceNotifications, setGeofenceNotifications] = useState(() => {
    const saved = localStorage.getItem(STORAGE_KEYS.GEOFENCE_NOTIF);
    return saved !== null ? saved === 'true' : true;
  });
  const [friendsActivityNotifications, setFriendsActivityNotifications] = useState(() => {
    const saved = localStorage.getItem(STORAGE_KEYS.FRIENDS_NOTIF);
    return saved !== null ? saved === 'true' : true;
  });
  const [soundEnabled, setSoundEnabled] = useState(() => {
    const saved = localStorage.getItem(STORAGE_KEYS.SOUND_ENABLED);
    return saved !== null ? saved === 'true' : false;
  });
  const [vibrationEnabled, setVibrationEnabled] = useState(() => {
    const saved = localStorage.getItem(STORAGE_KEYS.VIBRATION_ENABLED);
    return saved !== null ? saved === 'true' : true;
  });

  // Privacy Settings State
  const [privacyMode, setPrivacyMode] = useState<'everyone' | 'friends' | 'nobody'>(() => {
    const saved = localStorage.getItem(STORAGE_KEYS.PRIVACY_MODE);
    return (saved as 'everyone' | 'friends' | 'nobody') || 'friends';
  });
  const [statusVisible, setStatusVisible] = useState(() => {
    const saved = localStorage.getItem(STORAGE_KEYS.STATUS_VISIBLE);
    return saved !== null ? saved === 'true' : true;
  });
  const [lastSeenVisible, setLastSeenVisible] = useState(() => {
    const saved = localStorage.getItem(STORAGE_KEYS.LAST_SEEN_VISIBLE);
    return saved !== null ? saved === 'true' : true;
  });

  // Modal States
  const [isProfileEditOpen, setIsProfileEditOpen] = useState(false);
  const [isStatusModalOpen, setIsStatusModalOpen] = useState(false);
  const [isLocationSettingsOpen, setIsLocationSettingsOpen] = useState(false);
  const [isNotificationsOpen, setIsNotificationsOpen] = useState(false);
  const [isPrivacyOpen, setIsPrivacyOpen] = useState(false);

  // LocalStorage ga saqlash
  useEffect(() => {
    localStorage.setItem(STORAGE_KEYS.GPS_ENABLED, gpsEnabled.toString());
  }, [gpsEnabled]);

  useEffect(() => {
    localStorage.setItem(STORAGE_KEYS.GPS_ACCURACY, gpsAccuracy);
  }, [gpsAccuracy]);

  useEffect(() => {
    localStorage.setItem(STORAGE_KEYS.UPDATE_FREQUENCY, updateFrequency);
  }, [updateFrequency]);

  useEffect(() => {
    localStorage.setItem(STORAGE_KEYS.PUSH_ENABLED, pushEnabled.toString());
  }, [pushEnabled]);

  useEffect(() => {
    localStorage.setItem(STORAGE_KEYS.GEOFENCE_NOTIF, geofenceNotifications.toString());
  }, [geofenceNotifications]);

  useEffect(() => {
    localStorage.setItem(STORAGE_KEYS.FRIENDS_NOTIF, friendsActivityNotifications.toString());
  }, [friendsActivityNotifications]);

  useEffect(() => {
    localStorage.setItem(STORAGE_KEYS.SOUND_ENABLED, soundEnabled.toString());
  }, [soundEnabled]);

  useEffect(() => {
    localStorage.setItem(STORAGE_KEYS.VIBRATION_ENABLED, vibrationEnabled.toString());
  }, [vibrationEnabled]);

  useEffect(() => {
    localStorage.setItem(STORAGE_KEYS.PRIVACY_MODE, privacyMode);
  }, [privacyMode]);

  useEffect(() => {
    localStorage.setItem(STORAGE_KEYS.STATUS_VISIBLE, statusVisible.toString());
  }, [statusVisible]);

  useEffect(() => {
    localStorage.setItem(STORAGE_KEYS.LAST_SEEN_VISIBLE, lastSeenVisible.toString());
  }, [lastSeenVisible]);

  const handleProfileSave = async (data: { avatar: string; nickname: string; photoUrl?: string }) => {
    try {
      console.log('SettingsPanel - handleProfileSave called with:', data);

      const userId = localStorage.getItem('user_id');
      if (!userId) {
        console.error('User ID not found');
        return;
      }

      console.log('Sending request to backend with user_id:', userId);

      const response = await fetch('http://localhost:8080/api/user/update_profile', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          user_id: userId,
          avatar: data.avatar,
          nickname: data.nickname,
          photo_url: data.photoUrl,
        }),
      });

      const result = await response.json();
      if (result.success) {
        console.log('Profile updated successfully');

        // Store'ni to'liq yangilash - photo_url ham bilan
        if (currentUser) {
          useAppStore.setState({
            currentUser: {
              ...currentUser,
              avatar: data.avatar,
              name: data.nickname,
              photo_url: data.photoUrl
            }
          });
        }

        // API dan qayta yuklash (backend'da yangilangan ma'lumotlarni olish)
        setTimeout(async () => {
          try {
            const response = await fetch('http://localhost:8080/api/locations/all', {
              method: 'POST',
              headers: { 'Content-Type': 'application/json' },
              body: JSON.stringify({ user_id: userId }),
            });
            const result = await response.json();

            if (result.locations) {
              const currentUserData = result.locations.find((loc: any) => loc.id === userId);
              if (currentUserData) {
                useAppStore.setState({ currentUser: currentUserData });
              }
            }
          } catch (error) {
            console.error('Failed to reload user data:', error);
          }
        }, 500);
      }
    } catch (error) {
      console.error('Error updating profile:', error);
    }
  };

  const handleStatusSave = async (data: { text: string; duration: number }) => {
    try {
      const userId = localStorage.getItem('user_id');
      if (!userId) {
        console.error('User ID not found');
        return;
      }

      const response = await fetch('http://localhost:8080/api/status/set', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          user_id: userId,
          text: data.text,
          duration: data.duration,
        }),
      });

      const result = await response.json();
      if (result.success) {
        console.log('Status set successfully');
        window.location.reload(); // Temporary refresh to show status
      }
    } catch (error) {
      console.error('Error setting status:', error);
    }
  };

  // Logout handler
  const handleLogout = () => {
    // LocalStorage ni tozalash
    Object.values(STORAGE_KEYS).forEach(key => localStorage.removeItem(key));
    localStorage.removeItem('user_id');

    // Telegram WebApp yopish
    if (window.Telegram?.WebApp) {
      window.Telegram.WebApp.close();
    } else {
      // Development rejimda - faqat alert
      alert('Tizimdan chiqdingiz');
      window.location.reload();
    }
  };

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
            <div className="overflow-y-auto h-[calc(100%-80px)]">
              {/* Profile Card */}
              <div className={`p-5 ${
                isDark
                  ? 'bg-gradient-to-br from-blue-900/20 to-indigo-900/20'
                  : 'bg-gradient-to-br from-blue-50 to-indigo-50'
              }`}>
                <div className="flex items-center gap-4 mb-4">
                  <div className="relative">
                    <div className="w-16 h-16 rounded-2xl bg-gradient-to-br from-blue-500 to-indigo-600 flex items-center justify-center text-3xl shadow-lg overflow-hidden">
                      {currentUser?.photo_url ? (
                        <img src={currentUser.photo_url} alt={currentUser.name} className="w-full h-full object-cover" />
                      ) : (
                        currentUser?.avatar || '😊'
                      )}
                    </div>
                    <div className="absolute -bottom-1 -right-1 w-5 h-5 rounded-full bg-green-500 border-2 border-white dark:border-gray-900" />
                  </div>
                  <div className="flex-1">
                    <h3 className={`font-bold text-lg ${isDark ? 'text-white' : 'text-gray-900'}`}>
                      {currentUser?.name || 'Men'}
                    </h3>
                    <p className={`text-sm ${isDark ? 'text-gray-400' : 'text-gray-600'}`}>
                      Premium foydalanuvchi
                    </p>
                    <div className="flex items-center gap-1.5 mt-1">
                      <div className="w-2 h-2 rounded-full bg-green-500 animate-pulse" />
                      <span className={`text-xs font-medium ${isDark ? 'text-green-400' : 'text-green-600'}`}>Onlayn</span>
                    </div>
                  </div>
                </div>

                {/* Profile Actions */}
                <div className="grid grid-cols-2 gap-2">
                  <motion.button
                    whileTap={{ scale: 0.95 }}
                    onClick={() => setIsProfileEditOpen(true)}
                    className={`p-3 rounded-xl flex items-center justify-center gap-2 transition-all ${
                      isDark
                        ? 'bg-gray-800/80 hover:bg-gray-800 text-blue-400'
                        : 'bg-white/80 hover:bg-white text-blue-600'
                    }`}
                  >
                    <Edit className="w-4 h-4" />
                    <span className="text-sm font-medium">Tahrirlash</span>
                  </motion.button>

                  <motion.button
                    whileTap={{ scale: 0.95 }}
                    onClick={() => setIsStatusModalOpen(true)}
                    className={`p-3 rounded-xl flex items-center justify-center gap-2 transition-all ${
                      isDark
                        ? 'bg-gray-800/80 hover:bg-gray-800 text-pink-400'
                        : 'bg-white/80 hover:bg-white text-pink-600'
                    }`}
                  >
                    <MessageCircle className="w-4 h-4" />
                    <span className="text-sm font-medium">Status</span>
                  </motion.button>
                </div>
              </div>

              <div className="p-4 space-y-6">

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

              {/* Funksiyalar */}
              <div>
                <h3 className={`text-xs font-semibold mb-3 uppercase tracking-wide ${
                  isDark ? 'text-gray-500' : 'text-gray-400'
                }`}>
                  Funksiyalar
                </h3>

                {/* Guruhlar */}
                <motion.button
                  whileTap={{ scale: 0.98 }}
                  onClick={() => {
                    onOpenGroups?.();
                    onClose();
                  }}
                  className={`w-full p-4 rounded-2xl mb-2 flex items-center gap-3 transition-all ${
                    isDark
                      ? 'bg-gray-800 hover:bg-gray-750 active:bg-gray-700'
                      : 'bg-white hover:bg-gray-50 active:bg-gray-100'
                  } shadow-sm`}
                >
                  <div className="p-2.5 rounded-xl bg-green-500/10">
                    <Users className="w-5 h-5 text-green-500" />
                  </div>
                  <div className="flex-1 text-left">
                    <p className={`font-medium text-sm ${isDark ? 'text-white' : 'text-gray-900'}`}>
                      Guruhlar
                    </p>
                    <p className={`text-xs mt-0.5 ${isDark ? 'text-gray-500' : 'text-gray-500'}`}>
                      Oila va do'stlar guruhlari
                    </p>
                  </div>
                  <ChevronRight className={`w-5 h-5 ${isDark ? 'text-gray-600' : 'text-gray-400'}`} />
                </motion.button>

                {/* Xavfsiz hududlar (Geofence) */}
                <motion.button
                  whileTap={{ scale: 0.98 }}
                  onClick={() => {
                    onOpenGeofence?.();
                    onClose();
                  }}
                  className={`w-full p-4 rounded-2xl mb-2 flex items-center gap-3 transition-all ${
                    isDark
                      ? 'bg-gray-800 hover:bg-gray-750 active:bg-gray-700'
                      : 'bg-white hover:bg-gray-50 active:bg-gray-100'
                  } shadow-sm`}
                >
                  <div className="p-2.5 rounded-xl bg-purple-500/10">
                    <MapPinned className="w-5 h-5 text-purple-500" />
                  </div>
                  <div className="flex-1 text-left">
                    <p className={`font-medium text-sm ${isDark ? 'text-white' : 'text-gray-900'}`}>
                      Xavfsiz hududlar
                    </p>
                    <p className={`text-xs mt-0.5 ${isDark ? 'text-gray-500' : 'text-gray-500'}`}>
                      Geofence zonalari boshqaruvi
                    </p>
                  </div>
                  <ChevronRight className={`w-5 h-5 ${isDark ? 'text-gray-600' : 'text-gray-400'}`} />
                </motion.button>
              </div>

              {/* Umumiy sozlamalar */}
              <div>
                <h3 className={`text-xs font-semibold mb-3 uppercase tracking-wide ${
                  isDark ? 'text-gray-500' : 'text-gray-400'
                }`}>
                  Umumiy sozlamalar
                </h3>

                {/* GPS Sozlamalari */}
                <motion.button
                  whileTap={{ scale: 0.98 }}
                  onClick={() => setIsLocationSettingsOpen(true)}
                  className={`w-full p-4 rounded-2xl mb-2 flex items-center gap-3 transition-all ${
                    isDark
                      ? 'bg-gray-800 hover:bg-gray-750 active:bg-gray-700'
                      : 'bg-white hover:bg-gray-50 active:bg-gray-100'
                  } shadow-sm`}
                >
                  <div className="p-2.5 rounded-xl bg-blue-500/10">
                    <MapPin className="w-5 h-5 text-blue-500" />
                  </div>
                  <div className="flex-1 text-left">
                    <p className={`font-medium text-sm ${isDark ? 'text-white' : 'text-gray-900'}`}>
                      Joylashuv sozlamalari
                    </p>
                    <p className={`text-xs mt-0.5 ${isDark ? 'text-gray-500' : 'text-gray-500'}`}>
                      GPS aniqligini boshqarish
                    </p>
                  </div>
                  <ChevronRight className={`w-5 h-5 ${isDark ? 'text-gray-600' : 'text-gray-400'}`} />
                </motion.button>

                {/* Bildirishnomalar */}
                <motion.button
                  whileTap={{ scale: 0.98 }}
                  onClick={() => setIsNotificationsOpen(true)}
                  className={`w-full p-4 rounded-2xl mb-2 flex items-center gap-3 transition-all ${
                    isDark
                      ? 'bg-gray-800 hover:bg-gray-750 active:bg-gray-700'
                      : 'bg-white hover:bg-gray-50 active:bg-gray-100'
                  } shadow-sm`}
                >
                  <div className="p-2.5 rounded-xl bg-orange-500/10">
                    <Bell className="w-5 h-5 text-orange-500" />
                  </div>
                  <div className="flex-1 text-left">
                    <p className={`font-medium text-sm ${isDark ? 'text-white' : 'text-gray-900'}`}>
                      Bildirishnomalar
                    </p>
                    <p className={`text-xs mt-0.5 ${isDark ? 'text-gray-500' : 'text-gray-500'}`}>
                      Push xabarlarni boshqarish
                    </p>
                  </div>
                  <ChevronRight className={`w-5 h-5 ${isDark ? 'text-gray-600' : 'text-gray-400'}`} />
                </motion.button>

                {/* Maxfiylik */}
                <motion.button
                  whileTap={{ scale: 0.98 }}
                  onClick={() => setIsPrivacyOpen(true)}
                  className={`w-full p-4 rounded-2xl mb-2 flex items-center gap-3 transition-all ${
                    isDark
                      ? 'bg-gray-800 hover:bg-gray-750 active:bg-gray-700'
                      : 'bg-white hover:bg-gray-50 active:bg-gray-100'
                  } shadow-sm`}
                >
                  <div className="p-2.5 rounded-xl bg-green-500/10">
                    <Shield className="w-5 h-5 text-green-500" />
                  </div>
                  <div className="flex-1 text-left">
                    <p className={`font-medium text-sm ${isDark ? 'text-white' : 'text-gray-900'}`}>
                      Maxfiylik
                    </p>
                    <p className={`text-xs mt-0.5 ${isDark ? 'text-gray-500' : 'text-gray-500'}`}>
                      Kim meni ko'rishi mumkin
                    </p>
                  </div>
                  <ChevronRight className={`w-5 h-5 ${isDark ? 'text-gray-600' : 'text-gray-400'}`} />
                </motion.button>
              </div>

              {/* Chiqish */}
              <motion.button
                whileTap={{ scale: 0.98 }}
                onClick={handleLogout}
                className={`w-full p-4 rounded-2xl flex items-center justify-center gap-3 font-medium transition-all ${
                  isDark
                    ? 'bg-red-500/10 text-red-400 hover:bg-red-500/20 active:bg-red-500/30'
                    : 'bg-red-50 text-red-600 hover:bg-red-100 active:bg-red-200'
                } shadow-sm`}
              >
                <LogOut className="w-5 h-5" />
                Chiqish
              </motion.button>
              </div>
            </div>
          </motion.div>
        </>
      )}

      {/* Modals */}
      <ProfileEditModal
        isOpen={isProfileEditOpen}
        onClose={() => setIsProfileEditOpen(false)}
        onSave={handleProfileSave}
      />

      <StatusModal
        isOpen={isStatusModalOpen}
        onClose={() => setIsStatusModalOpen(false)}
        onSave={handleStatusSave}
      />

      {/* Location Settings Modal */}
      {isLocationSettingsOpen && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          className="fixed inset-0 bg-black/50 backdrop-blur-sm z-[60] flex items-center justify-center p-4"
          onClick={() => setIsLocationSettingsOpen(false)}
        >
          <motion.div
            initial={{ scale: 0.9, opacity: 0 }}
            animate={{ scale: 1, opacity: 1 }}
            exit={{ scale: 0.9, opacity: 0 }}
            onClick={(e) => e.stopPropagation()}
            className={`w-[90%] max-w-md max-h-[85vh] overflow-y-auto rounded-3xl shadow-2xl ${
              isDark ? 'bg-gray-800' : 'bg-white'
            }`}
          >
            <div className="sticky top-0 p-6 pb-4 backdrop-blur-xl bg-opacity-95 flex items-center justify-between border-b ${isDark ? 'bg-gray-800 border-gray-700' : 'bg-white border-gray-200'}">
              <h3 className={`text-xl font-bold ${isDark ? 'text-white' : 'text-gray-900'}`}>
                📍 Joylashuv sozlamalari
              </h3>
              <motion.button
                whileTap={{ scale: 0.9 }}
                onClick={() => setIsLocationSettingsOpen(false)}
                className={`p-2 rounded-full ${isDark ? 'bg-gray-700' : 'bg-gray-100'}`}
              >
                <X className="w-5 h-5" />
              </motion.button>
            </div>

            <div className="p-6 space-y-4">
              {/* GPS Yoqish/O'chirish */}
              <div className={`p-4 rounded-xl ${isDark ? 'bg-gray-700' : 'bg-gray-50'}`}>
                <div className="flex items-center justify-between">
                  <div>
                    <p className={`font-medium ${isDark ? 'text-white' : 'text-gray-900'}`}>GPS Ulashish</p>
                    <p className={`text-xs ${isDark ? 'text-gray-400' : 'text-gray-500'}`}>Joylashuvni do'stlar bilan baham ko'rish</p>
                  </div>
                  <motion.button
                    whileTap={{ scale: 0.9 }}
                    onClick={() => setGpsEnabled(!gpsEnabled)}
                    className={`w-14 h-8 rounded-full transition-colors ${
                      gpsEnabled ? 'bg-green-500' : isDark ? 'bg-gray-600' : 'bg-gray-300'
                    }`}
                  >
                    <motion.div
                      animate={{ x: gpsEnabled ? 24 : 2 }}
                      className="w-6 h-6 bg-white rounded-full mt-1"
                    />
                  </motion.button>
                </div>
              </div>

              {/* Aniqlik darajasi */}
              <div className={`p-4 rounded-xl ${isDark ? 'bg-gray-700' : 'bg-gray-50'}`}>
                <p className={`font-medium mb-3 ${isDark ? 'text-white' : 'text-gray-900'}`}>Aniqlik darajasi</p>
                <div className="grid grid-cols-3 gap-2">
                  {[
                    { value: 'low', label: 'Past' },
                    { value: 'medium', label: "O'rta" },
                    { value: 'high', label: 'Yuqori' }
                  ].map((level) => (
                    <motion.button
                      key={level.value}
                      whileTap={{ scale: 0.95 }}
                      onClick={() => setGpsAccuracy(level.value as 'low' | 'medium' | 'high')}
                      className={`py-2 rounded-lg text-sm font-medium ${
                        gpsAccuracy === level.value
                          ? 'bg-blue-500 text-white'
                          : isDark ? 'bg-gray-600 text-gray-300' : 'bg-gray-200 text-gray-700'
                      }`}
                    >
                      {level.label}
                    </motion.button>
                  ))}
                </div>
              </div>

              {/* Yangilanish chastotasi */}
              <div className={`p-4 rounded-xl ${isDark ? 'bg-gray-700' : 'bg-gray-50'}`}>
                <p className={`font-medium mb-3 ${isDark ? 'text-white' : 'text-gray-900'}`}>Yangilanish chastotasi</p>
                <div className="grid grid-cols-3 gap-2">
                  {[
                    { value: '5s', label: '5s' },
                    { value: '15s', label: '15s' },
                    { value: '30s', label: '30s' }
                  ].map((time) => (
                    <motion.button
                      key={time.value}
                      whileTap={{ scale: 0.95 }}
                      onClick={() => setUpdateFrequency(time.value as '5s' | '15s' | '30s')}
                      className={`py-2 rounded-lg text-sm font-medium ${
                        updateFrequency === time.value
                          ? 'bg-blue-500 text-white'
                          : isDark ? 'bg-gray-600 text-gray-300' : 'bg-gray-200 text-gray-700'
                      }`}
                    >
                      {time.label}
                    </motion.button>
                  ))}
                </div>
              </div>
            </div>
          </motion.div>
        </motion.div>
      )}

      {/* Notifications Modal */}
      {isNotificationsOpen && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          className="fixed inset-0 bg-black/50 backdrop-blur-sm z-[60] flex items-center justify-center p-4"
          onClick={() => setIsNotificationsOpen(false)}
        >
          <motion.div
            initial={{ scale: 0.9, opacity: 0 }}
            animate={{ scale: 1, opacity: 1 }}
            exit={{ scale: 0.9, opacity: 0 }}
            onClick={(e) => e.stopPropagation()}
            className={`w-[90%] max-w-md max-h-[85vh] overflow-y-auto rounded-3xl shadow-2xl ${
              isDark ? 'bg-gray-800' : 'bg-white'
            }`}
          >
            <div className={`sticky top-0 p-6 pb-4 backdrop-blur-xl bg-opacity-95 flex items-center justify-between border-b ${isDark ? 'bg-gray-800 border-gray-700' : 'bg-white border-gray-200'}`}>
              <h3 className={`text-xl font-bold ${isDark ? 'text-white' : 'text-gray-900'}`}>
                🔔 Bildirishnomalar
              </h3>
              <motion.button
                whileTap={{ scale: 0.9 }}
                onClick={() => setIsNotificationsOpen(false)}
                className={`p-2 rounded-full ${isDark ? 'bg-gray-700' : 'bg-gray-100'}`}
              >
                <X className="w-5 h-5" />
              </motion.button>
            </div>

            <div className="p-6 space-y-3">
              {[
                { label: 'Push xabarlar', desc: 'Barcha bildirishnomalar', state: pushEnabled, setState: setPushEnabled },
                { label: 'Geofence kirish/chiqish', desc: 'Xavfsiz hudud ogohlantirishlari', state: geofenceNotifications, setState: setGeofenceNotifications },
                { label: 'Do\'stlar harakati', desc: 'Do\'stlar faolligi', state: friendsActivityNotifications, setState: setFriendsActivityNotifications },
                { label: 'Ovoz', desc: 'Tovush bilan xabarnoma', state: soundEnabled, setState: setSoundEnabled },
                { label: 'Tebranish', desc: 'Vibratsiya yoqilsin', state: vibrationEnabled, setState: setVibrationEnabled },
              ].map((item, index) => (
                <div key={index} className={`p-4 rounded-xl ${isDark ? 'bg-gray-700' : 'bg-gray-50'}`}>
                  <div className="flex items-center justify-between">
                    <div>
                      <p className={`font-medium ${isDark ? 'text-white' : 'text-gray-900'}`}>{item.label}</p>
                      <p className={`text-xs ${isDark ? 'text-gray-400' : 'text-gray-500'}`}>{item.desc}</p>
                    </div>
                    <motion.button
                      whileTap={{ scale: 0.9 }}
                      onClick={() => item.setState(!item.state)}
                      className={`w-14 h-8 rounded-full transition-colors ${
                        item.state ? 'bg-orange-500' : isDark ? 'bg-gray-600' : 'bg-gray-300'
                      }`}
                    >
                      <motion.div
                        animate={{ x: item.state ? 24 : 2 }}
                        className="w-6 h-6 bg-white rounded-full mt-1"
                      />
                    </motion.button>
                  </div>
                </div>
              ))}
            </div>
          </motion.div>
        </motion.div>
      )}

      {/* Privacy Modal */}
      {isPrivacyOpen && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          className="fixed inset-0 bg-black/50 backdrop-blur-sm z-[60] flex items-center justify-center p-4"
          onClick={() => setIsPrivacyOpen(false)}
        >
          <motion.div
            initial={{ scale: 0.9, opacity: 0 }}
            animate={{ scale: 1, opacity: 1 }}
            exit={{ scale: 0.9, opacity: 0 }}
            onClick={(e) => e.stopPropagation()}
            className={`w-[90%] max-w-md max-h-[85vh] overflow-y-auto rounded-3xl shadow-2xl ${
              isDark ? 'bg-gray-800' : 'bg-white'
            }`}
          >
            <div className={`sticky top-0 p-6 pb-4 backdrop-blur-xl bg-opacity-95 flex items-center justify-between border-b ${isDark ? 'bg-gray-800 border-gray-700' : 'bg-white border-gray-200'}`}>
              <h3 className={`text-xl font-bold ${isDark ? 'text-white' : 'text-gray-900'}`}>
                🛡️ Maxfiylik
              </h3>
              <motion.button
                whileTap={{ scale: 0.9 }}
                onClick={() => setIsPrivacyOpen(false)}
                className={`p-2 rounded-full ${isDark ? 'bg-gray-700' : 'bg-gray-100'}`}
              >
                <X className="w-5 h-5" />
              </motion.button>
            </div>

            <div className="p-6 space-y-4">
              {/* Joylashuvni kim ko'ra oladi */}
              <div className={`p-4 rounded-xl ${isDark ? 'bg-gray-700' : 'bg-gray-50'}`}>
                <p className={`font-medium mb-3 ${isDark ? 'text-white' : 'text-gray-900'}`}>
                  Joylashuvni kim ko'rishi mumkin
                </p>
                <div className="space-y-2">
                  {[
                    { value: 'everyone', label: 'Hamma', icon: '🌍' },
                    { value: 'friends', label: "Do'stlarim", icon: '👥' },
                    { value: 'nobody', label: 'Hech kim', icon: '🔒' },
                  ].map((option) => (
                    <motion.button
                      key={option.value}
                      whileTap={{ scale: 0.98 }}
                      onClick={() => setPrivacyMode(option.value as any)}
                      className={`w-full p-3 rounded-xl flex items-center gap-3 transition-all ${
                        privacyMode === option.value
                          ? 'bg-green-500 text-white'
                          : isDark ? 'bg-gray-600 text-gray-300' : 'bg-gray-200 text-gray-700'
                      }`}
                    >
                      <span className="text-xl">{option.icon}</span>
                      <span className="font-medium">{option.label}</span>
                      {privacyMode === option.value && <span className="ml-auto">✓</span>}
                    </motion.button>
                  ))}
                </div>
              </div>

              {/* Profil ma'lumotlari */}
              <div className={`p-4 rounded-xl ${isDark ? 'bg-gray-700' : 'bg-gray-50'}`}>
                <div className="flex items-center justify-between mb-2">
                  <div>
                    <p className={`font-medium ${isDark ? 'text-white' : 'text-gray-900'}`}>Status ko'rish</p>
                    <p className={`text-xs ${isDark ? 'text-gray-400' : 'text-gray-500'}`}>Mening statusimni kim ko'rishi mumkin</p>
                  </div>
                  <motion.button
                    whileTap={{ scale: 0.9 }}
                    onClick={() => setStatusVisible(!statusVisible)}
                    className={`w-14 h-8 rounded-full transition-colors ${
                      statusVisible ? 'bg-green-500' : isDark ? 'bg-gray-600' : 'bg-gray-300'
                    }`}
                  >
                    <motion.div
                      animate={{ x: statusVisible ? 24 : 2 }}
                      className="w-6 h-6 bg-white rounded-full mt-1"
                    />
                  </motion.button>
                </div>
              </div>

              {/* Oxirgi ko'rilgan vaqt */}
              <div className={`p-4 rounded-xl ${isDark ? 'bg-gray-700' : 'bg-gray-50'}`}>
                <div className="flex items-center justify-between">
                  <div>
                    <p className={`font-medium ${isDark ? 'text-white' : 'text-gray-900'}`}>Oxirgi faollik</p>
                    <p className={`text-xs ${isDark ? 'text-gray-400' : 'text-gray-500'}`}>Oxirgi onlayn vaqtni ko'rsatish</p>
                  </div>
                  <motion.button
                    whileTap={{ scale: 0.9 }}
                    onClick={() => setLastSeenVisible(!lastSeenVisible)}
                    className={`w-14 h-8 rounded-full transition-colors ${
                      lastSeenVisible ? 'bg-green-500' : isDark ? 'bg-gray-600' : 'bg-gray-300'
                    }`}
                  >
                    <motion.div
                      animate={{ x: lastSeenVisible ? 24 : 2 }}
                      className="w-6 h-6 bg-white rounded-full mt-1"
                    />
                  </motion.button>
                </div>
              </div>
            </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
