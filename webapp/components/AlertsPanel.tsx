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
      className={`relative p-4 rounded-2xl border ${
        isDark ? `${config.bgDark} ${config.borderDark}` : `${config.bgLight} ${config.borderLight}`
      } shadow-sm`}
    >
      <div className="flex items-start gap-3">
        {/* Icon */}
        <div className={`p-3 rounded-2xl bg-gradient-to-br ${config.color} shadow-lg flex-shrink-0`}>
          <span className="text-2xl">{config.emoji}</span>
        </div>

        {/* Content */}
        <div className="flex-1 min-w-0">
          <div className="flex items-center gap-2 mb-1.5">
            {user && (
              <span className="text-lg">{user.avatar}</span>
            )}
            <p className={`font-semibold text-sm leading-snug ${
              isDark ? config.textDark : config.textLight
            }`}>
              {alert.message}
            </p>
          </div>
          <div className={`flex items-center gap-1.5 text-xs mb-3 ${
            isDark ? 'text-gray-500' : 'text-gray-500'
          }`}>
            <Clock className="w-3.5 h-3.5" />
            <span>{formatTimeAgo(alert.timestamp)}</span>
          </div>

          {/* View on map button */}
          <motion.button
            whileTap={{ scale: 0.95 }}
            onClick={onView}
            className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium transition-colors ${
              isDark
                ? 'bg-blue-500/10 text-blue-400 hover:bg-blue-500/20'
                : 'bg-blue-50 text-blue-600 hover:bg-blue-100'
            }`}
          >
            <MapPin className="w-3.5 h-3.5" />
            Xaritada ko'rish
            <ChevronRight className="w-3 h-3" />
          </motion.button>
        </div>

        {/* Dismiss button */}
        <motion.button
          whileTap={{ scale: 0.9 }}
          onClick={onDismiss}
          className={`p-1.5 rounded-lg flex-shrink-0 ${
            isDark
              ? 'hover:bg-gray-700/50 text-gray-500'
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
            <div className={`sticky top-0 backdrop-blur-xl border-b p-4 z-10 ${
              isDark
                ? 'bg-gray-900/90 border-gray-800'
                : 'bg-white/90 border-gray-200'
            }`}>
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-3">
                  <div className="w-12 h-12 rounded-2xl bg-gradient-to-br from-orange-400 to-red-500 flex items-center justify-center shadow-lg">
                    <Bell className="w-6 h-6 text-white" />
                  </div>
                  <div>
                    <h2 className={`font-bold text-lg ${isDark ? 'text-white' : 'text-gray-900'}`}>
                      Bildirishnomalar
                    </h2>
                    <p className={`text-xs ${isDark ? 'text-gray-400' : 'text-gray-500'}`}>
                      {alerts.length} ta xabar
                    </p>
                  </div>
                </div>
                <motion.button
                  whileTap={{ scale: 0.9 }}
                  onClick={onClose}
                  className={`p-2 rounded-full transition-colors ${
                    isDark
                      ? 'bg-gray-800 hover:bg-gray-700'
                      : 'bg-gray-100 hover:bg-gray-200'
                  }`}
                >
                  <X className={`w-5 h-5 ${isDark ? 'text-gray-400' : 'text-gray-600'}`} />
                </motion.button>
              </div>
            </div>

            {/* Content */}
            <div className="p-4 overflow-y-auto h-[calc(100%-80px)] space-y-4">
              {/* Critical alerts */}
              {criticalAlerts.length > 0 && (
                <div>
                  <div className="flex items-center gap-2 mb-3">
                    <span className="text-xl">🚨</span>
                    <h3 className={`font-bold text-xs uppercase tracking-wider ${
                      isDark ? 'text-red-400' : 'text-red-600'
                    }`}>
                      Muhim ogohlantirishlar
                    </h3>
                  </div>
                  <div className="space-y-3">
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
                  <div className="flex items-center gap-2 mb-3">
                    <span className="text-xl">🔔</span>
                    <h3 className={`font-bold text-xs uppercase tracking-wider ${
                      isDark ? 'text-gray-500' : 'text-gray-500'
                    }`}>
                      Boshqa xabarlar
                    </h3>
                  </div>
                  <div className="space-y-3">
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
