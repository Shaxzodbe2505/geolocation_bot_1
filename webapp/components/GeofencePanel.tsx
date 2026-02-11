import { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { X, MapPin, Bell, BellOff, Plus, Trash2 } from 'lucide-react';
import { useAppStore } from '../store';
import { apiService } from '../services/api';

interface Geofence {
  id: string;
  name: string;
  target_name: string;
  latitude: number;
  longitude: number;
  radius: number;
  alert_on_enter: boolean;
  alert_on_exit: boolean;
  is_active: boolean;
}

interface GeofencePanelProps {
  isOpen: boolean;
  onClose: () => void;
  onCreateNew: () => void;
}

export function GeofencePanel({ isOpen, onClose, onCreateNew }: GeofencePanelProps) {
  const { isDark } = useAppStore();
  const [geofences, setGeofences] = useState<Geofence[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (isOpen) {
      loadGeofences();
    }
  }, [isOpen]);

  const loadGeofences = async () => {
    setLoading(true);
    try {
      const userId = apiService.getUserId();
      if (!userId) return;

      const response = await fetch(`${apiService.apiUrl}/geofence/list`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ user_id: userId }),
      });

      const data = await response.json();
      if (data.geofences) {
        setGeofences(data.geofences);
      }
    } catch (error) {
      console.error('Failed to load geofences:', error);
    } finally {
      setLoading(false);
    }
  };

  const handleDelete = async (fenceId: string) => {
    try {
      await fetch(`${apiService.apiUrl}/geofence/delete`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ fence_id: fenceId }),
      });

      setGeofences(geofences.filter((f) => f.id !== fenceId));
    } catch (error) {
      console.error('Failed to delete geofence:', error);
    }
  };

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
              isDark ? 'bg-gray-900' : 'bg-white'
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
                  <div className="w-12 h-12 rounded-2xl bg-gradient-to-br from-purple-500 to-pink-600 flex items-center justify-center shadow-lg">
                    <MapPin className="w-6 h-6 text-white" />
                  </div>
                  <div>
                    <h2 className={`font-bold text-lg ${isDark ? 'text-white' : 'text-gray-900'}`}>
                      Xavfsiz hududlar
                    </h2>
                    <p className={`text-xs ${isDark ? 'text-gray-400' : 'text-gray-500'}`}>
                      {geofences.length} ta hudud
                    </p>
                  </div>
                </div>
                <div className="flex items-center gap-2">
                  <motion.button
                    whileTap={{ scale: 0.9 }}
                    onClick={onCreateNew}
                    className="p-2 rounded-full bg-gradient-to-r from-blue-500 to-indigo-600 text-white shadow-lg"
                  >
                    <Plus className="w-5 h-5" />
                  </motion.button>
                  <motion.button
                    whileTap={{ scale: 0.9 }}
                    onClick={onClose}
                    className={`p-2 rounded-full ${
                      isDark
                        ? 'bg-gray-800 hover:bg-gray-700'
                        : 'bg-gray-100 hover:bg-gray-200'
                    }`}
                  >
                    <X className="w-5 h-5" />
                  </motion.button>
                </div>
              </div>
            </div>

            {/* Content */}
            <div className="p-4 overflow-y-auto h-[calc(100%-80px)] space-y-3">
              {loading ? (
                <div className="text-center py-8">
                  <div className="animate-spin w-8 h-8 border-4 border-blue-500 border-t-transparent rounded-full mx-auto"></div>
                  <p className={`mt-2 text-sm ${isDark ? 'text-gray-400' : 'text-gray-600'}`}>
                    Yuklanmoqda...
                  </p>
                </div>
              ) : geofences.length === 0 ? (
                <div className="text-center py-16">
                  <div className={`w-20 h-20 rounded-full mx-auto mb-4 flex items-center justify-center ${
                    isDark ? 'bg-gray-800' : 'bg-gray-100'
                  }`}>
                    <MapPin className={`w-10 h-10 ${isDark ? 'text-gray-600' : 'text-gray-300'}`} />
                  </div>
                  <h3 className={`font-semibold mb-2 ${isDark ? 'text-gray-300' : 'text-gray-700'}`}>
                    Hududlar yo'q
                  </h3>
                  <p className={`text-sm mb-4 ${isDark ? 'text-gray-500' : 'text-gray-500'}`}>
                    Xavfsiz hudud yarating va bildirishnoma oling
                  </p>
                  <motion.button
                    whileTap={{ scale: 0.95 }}
                    onClick={onCreateNew}
                    className="px-6 py-3 rounded-xl bg-gradient-to-r from-blue-500 to-indigo-600 text-white font-medium"
                  >
                    <Plus className="w-5 h-5 inline mr-2" />
                    Hudud yaratish
                  </motion.button>
                </div>
              ) : (
                geofences.map((fence) => (
                  <motion.div
                    key={fence.id}
                    initial={{ opacity: 0, y: 20 }}
                    animate={{ opacity: 1, y: 0 }}
                    className={`p-4 rounded-2xl border ${
                      isDark
                        ? 'bg-gray-800 border-gray-700'
                        : 'bg-white border-gray-200'
                    } shadow-sm`}
                  >
                    <div className="flex items-start justify-between mb-3">
                      <div className="flex-1">
                        <h3 className={`font-semibold mb-1 ${isDark ? 'text-white' : 'text-gray-900'}`}>
                          {fence.name}
                        </h3>
                        <p className={`text-sm ${isDark ? 'text-gray-400' : 'text-gray-600'}`}>
                          {fence.target_name}
                        </p>
                      </div>
                      <motion.button
                        whileTap={{ scale: 0.9 }}
                        onClick={() => handleDelete(fence.id)}
                        className={`p-2 rounded-lg ${
                          isDark
                            ? 'bg-red-900/30 text-red-400 hover:bg-red-900/50'
                            : 'bg-red-50 text-red-600 hover:bg-red-100'
                        }`}
                      >
                        <Trash2 className="w-4 h-4" />
                      </motion.button>
                    </div>

                    <div className="flex items-center gap-4 text-xs">
                      <div className={`flex items-center gap-1 ${
                        isDark ? 'text-gray-400' : 'text-gray-600'
                      }`}>
                        <MapPin className="w-3 h-3" />
                        <span>
                          {fence.shape_type === 'circle' ? (
                            (() => {
                              try {
                                const data = JSON.parse(fence.shape_data);
                                return `${Math.round(data.radius)}m`;
                              } catch {
                                return 'Doira';
                              }
                            })()
                          ) : fence.shape_type === 'polygon' ? (
                            'Ko\'pburchak'
                          ) : fence.shape_type === 'rectangle' ? (
                            'To\'rtburchak'
                          ) : (
                            'Hudud'
                          )}
                        </span>
                      </div>
                      {(fence.alert_on_enter === 'true' || fence.alert_on_enter === true) && (
                        <div className="flex items-center gap-1 text-green-500">
                          <Bell className="w-3 h-3" />
                          <span>Kirish</span>
                        </div>
                      )}
                      {(fence.alert_on_exit === 'true' || fence.alert_on_exit === true) && (
                        <div className="flex items-center gap-1 text-orange-500">
                          <BellOff className="w-3 h-3" />
                          <span>Chiqish</span>
                        </div>
                      )}
                    </div>
                  </motion.div>
                ))
              )}
            </div>
          </motion.div>
        </>
      )}
    </AnimatePresence>
  );
}
