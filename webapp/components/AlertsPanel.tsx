import { useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { X, AlertTriangle, MapPin, Clock, CheckCircle, Bell, ChevronRight, Shield } from 'lucide-react';
import { useAppStore } from '../store';
import type { LocationAlert } from '../types';

function formatTimeAgo(date: Date): string {
  const now = new Date();
  const diff = now.getTime() - date.getTime();
  const minutes = Math.floor(diff / 60000);
  const hours = Math.floor(minutes / 60);

  if (minutes < 1) return "Hozir";
  if (minutes < 60) return `${minutes} min oldin`;
  if (hours < 24) return `${hours} soat oldin`;
  return `${Math.floor(hours / 24)} kun oldin`;
}

function AlertCard({ alert, onDismiss, onView, isDark }: {
  alert: LocationAlert;
  onDismiss: () => void;
  onView: () => void;
  isDark: boolean;
}) {
  const { users } = useAppStore();
  const user = users.find(u => u.id === alert.userId);

  const alertConfig = {
    left_route: {
      icon: AlertTriangle,
      emoji: '⚠️',
      color: 'from-red-500 to-orange-500',
      bgLight: 'bg-red-50',
      bgDark: 'bg-red-900/20',
      textLight: 'text-red-700',
      textDark: 'text-red-400',
      borderLight: 'border-red-200',
      borderDark: 'border-red-800/30',
    },
    entered_zone: {
      icon: CheckCircle,
      emoji: '✅',
      color: 'from-emerald-500 to-green-500',
      bgLight: 'bg-emerald-50',
      bgDark: 'bg-emerald-900/20',
      textLight: 'text-emerald-700',
      textDark: 'text-emerald-400',
      borderLight: 'border-emerald-200',
      borderDark: 'border-emerald-800/30',
    },
    left_zone: {
      icon: MapPin,
      emoji: '📍',
      color: 'from-blue-500 to-indigo-500',
      bgLight: 'bg-blue-50',
      bgDark: 'bg-blue-900/20',
      textLight: 'text-blue-700',
      textDark: 'text-blue-400',
      borderLight: 'border-blue-200',
      borderDark: 'border-blue-800/30',
    },
    sos: {
      icon: AlertTriangle,
      emoji: '🆘',
      color: 'from-red-600 to-red-500',
      bgLight: 'bg-red-100',
      bgDark: 'bg-red-900/30',
      textLight: 'text-red-800',
      textDark: 'text-red-300',
      borderLight: 'border-red-300',
      borderDark: 'border-red-700/50',
    },
  };

  const config = alertConfig[alert.type];
  const Icon = config.icon;

  return (
    <motion.div
      initial={{ opacity: 0, y: 20, scale: 0.95 }}
      animate={{ opacity: 1, y: 0, scale: 1 }}
      exit={{ opacity: 0, x: -100, scale: 0.95 }}
      className={`relative p-3 rounded-xl border ${
        isDark ? `${config.bgDark} ${config.borderDark}` : `${config.bgLight} ${config.borderLight}`
      }`}
    >
      <div className="flex items-start gap-3">
        {/* Icon */}
        <div className={`p-2 rounded-lg bg-gradient-to-br ${config.color}`}>
          <span className="text-xl">{config.emoji}</span>
        </div>

        {/* Content */}
        <div className="flex-1 min-w-0">
          <div className="flex items-center gap-2 mb-1">
            {user && (
              <span className="text-base">{user.avatar}</span>
            )}
            <p className={`font-semibold text-sm ${
              isDark ? config.textDark : config.textLight
            }`}>
              {alert.message}
            </p>
          </div>
          <div className={`flex items-center gap-1 text-xs ${
            isDark ? 'text-gray-500' : 'text-gray-500'
          }`}>
            <Clock className="w-3 h-3" />
            <span>{formatTimeAgo(alert.timestamp)}</span>
          </div>

          {/* View on map button */}
          <motion.button
            whileTap={{ scale: 0.98 }}
            onClick={onView}
            className={`mt-2 flex items-center gap-1 text-xs font-medium ${
              isDark ? 'text-blue-400' : 'text-blue-600'
            }`}
          >
            <MapPin className="w-3 h-3" />
            Xaritada ko'rish
            <ChevronRight className="w-3 h-3" />
          </motion.button>
        </div>

        {/* Dismiss button */}
        <motion.button
          whileTap={{ scale: 0.9 }}
          onClick={onDismiss}
          className={`p-1 rounded ${
            isDark
              ? 'hover:bg-gray-700 text-gray-500'
              : 'hover:bg-white/50 text-gray-400'
          } transition-colors`}
        >
          <X className="w-4 h-4" />
        </motion.button>
      </div>
    </motion.div>
  );
}

export function AlertsPanel({ isOpen, onClose }: { isOpen: boolean; onClose: () => void }) {
  const { alerts, clearAlert, setViewMode, setSelectedUser, users, isDark } = useAppStore();

  const handleViewOnMap = (alert: LocationAlert) => {
    const user = users.find(u => u.id === alert.userId);
    if (user) {
      setSelectedUser(user);
    }
    setViewMode('map');
    onClose();
  };

  const criticalAlerts = alerts.filter(a => a.type === 'left_route' || a.type === 'sos');
  const otherAlerts = alerts.filter(a => a.type !== 'left_route' && a.type !== 'sos');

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
            className="fixed top-0 right-0 bottom-0 w-full max-w-md bg-white dark:bg-gray-900 z-50 shadow-2xl"
          >
            {/* Header */}
            <div className="sticky top-0 bg-white/90 dark:bg-gray-900/90 backdrop-blur-xl border-b border-gray-100 dark:border-gray-800 p-4 z-10">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-3">
                  <div className="w-10 h-10 rounded-full bg-gradient-to-br from-orange-400 to-red-500 flex items-center justify-center">
                    <Bell className="w-5 h-5 text-white" />
                  </div>
                  <div>
                    <h2 className="font-bold text-gray-800 dark:text-white text-lg">Bildirishnomalar</h2>
                    <p className="text-xs text-gray-500 dark:text-gray-400">{alerts.length} ta xabar</p>
                  </div>
                </div>
                <motion.button
                  whileTap={{ scale: 0.9 }}
                  onClick={onClose}
                  className="p-2 rounded-full bg-gray-100 dark:bg-gray-800 hover:bg-gray-200 dark:hover:bg-gray-700 transition-colors"
                >
                  <X className="w-5 h-5 text-gray-600 dark:text-gray-400" />
                </motion.button>
              </div>
            </div>

            {/* Content */}
            <div className="p-4 overflow-y-auto h-[calc(100%-80px)] space-y-4">
              {/* Critical alerts */}
              {criticalAlerts.length > 0 && (
                <div>
                  <div className="flex items-center gap-2 mb-2">
                    <span className="text-lg">🚨</span>
                    <h3 className={`font-semibold text-xs uppercase ${
                      isDark ? 'text-red-400' : 'text-red-600'
                    }`}>
                      MUHIM OGOHLANTIRISHLAR
                    </h3>
                  </div>
                  <div className="space-y-2">
                    <AnimatePresence>
                      {criticalAlerts.map((alert) => (
                        <AlertCard
                          key={alert.id}
                          alert={alert}
                          onDismiss={() => clearAlert(alert.id)}
                          onView={() => handleViewOnMap(alert)}
                          isDark={isDark}
                        />
                      ))}
                    </AnimatePresence>
                  </div>
                </div>
              )}

              {/* Other alerts */}
              {otherAlerts.length > 0 && (
                <div>
                  <div className="flex items-center gap-2 mb-2">
                    <span className="text-lg">🔔</span>
                    <h3 className={`font-semibold text-xs uppercase ${
                      isDark ? 'text-gray-400' : 'text-gray-600'
                    }`}>
                      BOSHQA XABARLAR
                    </h3>
                  </div>
                  <div className="space-y-2">
                    <AnimatePresence>
                      {otherAlerts.map((alert) => (
                        <AlertCard
                          key={alert.id}
                          alert={alert}
                          onDismiss={() => clearAlert(alert.id)}
                          onView={() => handleViewOnMap(alert)}
                          isDark={isDark}
                        />
                      ))}
                    </AnimatePresence>
                  </div>
                </div>
              )}

              {/* Empty state */}
              {alerts.length === 0 && (
                <motion.div
                  initial={{ opacity: 0, y: 20 }}
                  animate={{ opacity: 1, y: 0 }}
                  className="flex flex-col items-center justify-center py-16 text-center"
                >
                  <div className={`w-20 h-20 rounded-full flex items-center justify-center mb-4 ${
                    isDark ? 'bg-gray-800' : 'bg-gray-100'
                  }`}>
                    <Bell className={`w-10 h-10 ${isDark ? 'text-gray-600' : 'text-gray-300'}`} />
                  </div>
                  <h3 className={`font-semibold mb-2 ${isDark ? 'text-gray-300' : 'text-gray-700'}`}>
                    Hech qanday xabar yo'q
                  </h3>
                  <p className={`text-sm max-w-[250px] ${isDark ? 'text-gray-500' : 'text-gray-500'}`}>
                    Do'stlaringiz va oila a'zolaringiz haqidagi yangiliklar shu yerda ko'rsatiladi
                  </p>
                </motion.div>
              )}
            </div>
          </motion.div>
        </>
      )}
    </AnimatePresence>
  );
}
