import { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { X, Check, MapPin, Circle as CircleIcon, Square, Pentagon } from 'lucide-react';
import { useAppStore } from '../store';
import type { User as UserType } from '../types';

type ShapeType = 'circle' | 'polygon' | 'rectangle';

interface GeofenceDrawerProps {
  isActive: boolean;
  onCancel: () => void;
  onComplete: (data: {
    name: string;
    targetUser: UserType;
    shapeType: ShapeType;
    shapeData: any;
    alertOnEnter: boolean;
    alertOnExit: boolean;
  }) => void;
}

export function GeofenceDrawer({ isActive, onCancel, onComplete }: GeofenceDrawerProps) {
  const {
    users,
    isDark,
    startDrawingGeofence,
    geofenceDrawnShape,
    geofenceShapeType,
    cancelDrawingGeofence
  } = useAppStore();

  const [step, setStep] = useState<'select_user' | 'select_shape' | 'draw' | 'settings'>('select_user');
  const [selectedUser, setSelectedUser] = useState<UserType | null>(null);
  const [name, setName] = useState('');
  const [alertOnEnter, setAlertOnEnter] = useState(true);
  const [alertOnExit, setAlertOnExit] = useState(true);

  // Shakl chizilganda avtomatik sozlamalar stepiga o'tish
  useEffect(() => {
    if (geofenceDrawnShape && step === 'draw') {
      setStep('settings');
    }
  }, [geofenceDrawnShape, step]);

  const handleComplete = () => {
    if (!selectedUser || !geofenceDrawnShape || !name || !geofenceShapeType) return;

    onComplete({
      name,
      targetUser: selectedUser,
      shapeType: geofenceShapeType,
      shapeData: geofenceDrawnShape,
      alertOnEnter,
      alertOnExit,
    });

    // Reset
    setStep('select_user');
    setSelectedUser(null);
    setName('');
    cancelDrawingGeofence();
  };

  const handleCancel = () => {
    setStep('select_user');
    setSelectedUser(null);
    setName('');
    cancelDrawingGeofence();
    onCancel();
  };

  const shapeTypes = [
    {
      value: 'circle' as ShapeType,
      label: 'Doira',
      icon: CircleIcon,
      description: 'Eng sodda va tez',
      color: 'blue'
    },
    {
      value: 'polygon' as ShapeType,
      label: 'Ko\'pburchak',
      icon: Pentagon,
      description: 'Aniq shakl chizish',
      color: 'purple'
    },
    {
      value: 'rectangle' as ShapeType,
      label: 'To\'rtburchak',
      icon: Square,
      description: 'Bino/maydon uchun',
      color: 'green'
    },
  ];

  if (!isActive) return null;

  return (
    <>
      {/* Draw mode - floating ko'rsatma */}
      {step === 'draw' && (
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          className="fixed top-20 left-1/2 -translate-x-1/2 z-50"
        >
          <div className={`rounded-2xl shadow-2xl px-6 py-4 ${
            isDark ? 'bg-gray-900 border border-gray-700' : 'bg-white border border-gray-200'
          }`}>
            <div className="text-center">
              <div className="flex items-center gap-3 mb-2">
                <MapPin className={`w-5 h-5 ${isDark ? 'text-blue-400' : 'text-blue-500'}`} />
                <h3 className={`font-semibold ${isDark ? 'text-white' : 'text-gray-900'}`}>
                  {geofenceShapeType === 'circle' && 'Doira chizing'}
                  {geofenceShapeType === 'polygon' && 'Ko\'pburchak chizing'}
                  {geofenceShapeType === 'rectangle' && 'To\'rtburchak chizing'}
                </h3>
              </div>
              <p className={`text-sm mb-3 ${isDark ? 'text-gray-400' : 'text-gray-600'}`}>
                {geofenceShapeType === 'circle' && 'Xaritada bosib tortib doira chizing'}
                {geofenceShapeType === 'polygon' && 'Nuqtalarni bosib chizing, oxirida birinchi nuqtani bosing'}
                {geofenceShapeType === 'rectangle' && 'Xaritada bosib tortib to\'rtburchak chizing'}
              </p>
              <motion.button
                whileTap={{ scale: 0.95 }}
                onClick={() => {
                  cancelDrawingGeofence();
                  setStep('select_shape');
                }}
                className={`text-sm px-4 py-2 rounded-lg ${
                  isDark
                    ? 'bg-gray-800 text-gray-300 hover:bg-gray-750'
                    : 'bg-gray-100 text-gray-700 hover:bg-gray-200'
                }`}
              >
                ← Orqaga
              </motion.button>
            </div>
          </div>
        </motion.div>
      )}

      {/* UI Panel */}
      <AnimatePresence>
        {step !== 'draw' && (
          <motion.div
            initial={{ y: '100%' }}
            animate={{ y: 0 }}
            exit={{ y: '100%' }}
            transition={{ type: 'spring', damping: 25, stiffness: 300 }}
            className={`fixed bottom-0 left-0 right-0 z-50 rounded-t-3xl shadow-2xl border-t ${
              isDark
                ? 'bg-gray-900 border-gray-700'
                : 'bg-white border-gray-200'
            }`}
          >
            {/* Header */}
            <div className="p-4 border-b border-gray-200 dark:border-gray-700">
              <div className="flex items-center justify-between">
                <div>
                  <h3 className={`font-bold text-lg ${isDark ? 'text-white' : 'text-gray-900'}`}>
                    {step === 'select_user' && 'Foydalanuvchini tanlang'}
                    {step === 'select_shape' && 'Shakl turini tanlang'}
                    {step === 'settings' && 'Hudud sozlamalari'}
                  </h3>
                  <p className={`text-sm ${isDark ? 'text-gray-400' : 'text-gray-600'}`}>
                    {step === 'select_user' && 'Kimni kuzatmoqchisiz?'}
                    {step === 'select_shape' && 'Qanday shakl chizasiz?'}
                    {step === 'settings' && 'Sozlamalarni kiriting'}
                  </p>
                </div>
                <motion.button
                  whileTap={{ scale: 0.9 }}
                  onClick={handleCancel}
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

            {/* Content */}
            <div className="p-4 max-h-96 overflow-y-auto">
              {/* Step 1: Select User */}
              {step === 'select_user' && (
                <div className="space-y-2">
                  {users.map((user) => (
                    <motion.button
                      key={user.id}
                      whileTap={{ scale: 0.98 }}
                      onClick={() => {
                        setSelectedUser(user);
                        setStep('select_shape');
                      }}
                      className={`w-full p-4 rounded-2xl flex items-center gap-3 transition-colors ${
                        isDark
                          ? 'bg-gray-800 hover:bg-gray-750'
                          : 'bg-gray-50 hover:bg-gray-100'
                      }`}
                    >
                      <div className="w-12 h-12 rounded-full bg-gradient-to-br from-blue-500 to-indigo-600 flex items-center justify-center text-2xl shadow-lg">
                        {user.avatar}
                      </div>
                      <div className="flex-1 text-left">
                        <p className={`font-semibold ${isDark ? 'text-white' : 'text-gray-900'}`}>
                          {user.name}
                        </p>
                        <p className={`text-xs ${isDark ? 'text-gray-500' : 'text-gray-500'}`}>
                          {user.status === 'online' ? '🟢 Online' : '⚫ Offline'}
                        </p>
                      </div>
                    </motion.button>
                  ))}
                </div>
              )}

              {/* Step 2: Select Shape Type */}
              {step === 'select_shape' && (
                <div className="space-y-3">
                  {shapeTypes.map((shape) => {
                    const Icon = shape.icon;
                    return (
                      <motion.button
                        key={shape.value}
                        whileTap={{ scale: 0.98 }}
                        onClick={() => {
                          startDrawingGeofence(shape.value);
                          setStep('draw');
                        }}
                        className={`w-full p-4 rounded-2xl flex items-center gap-4 transition-all border-2 ${
                          isDark
                            ? 'bg-gray-800 hover:bg-gray-750 border-gray-700'
                            : 'bg-gray-50 hover:bg-gray-100 border-gray-200'
                        }`}
                      >
                        <div className={`p-3 rounded-xl bg-${shape.color}-500/10`}>
                          <Icon className={`w-6 h-6 text-${shape.color}-500`} />
                        </div>
                        <div className="flex-1 text-left">
                          <p className={`font-semibold ${isDark ? 'text-white' : 'text-gray-900'}`}>
                            {shape.label}
                          </p>
                          <p className={`text-xs ${isDark ? 'text-gray-500' : 'text-gray-500'}`}>
                            {shape.description}
                          </p>
                        </div>
                      </motion.button>
                    );
                  })}
                  <button
                    onClick={() => setStep('select_user')}
                    className={`text-sm ${isDark ? 'text-gray-400' : 'text-gray-600'} mt-2`}
                  >
                    ← Orqaga
                  </button>
                </div>
              )}

              {/* Step 4: Settings */}
              {step === 'settings' && geofenceDrawnShape && (
                <div className="space-y-4">
                  <input
                    type="text"
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    placeholder="Hudud nomi (masalan: Uyimiz)"
                    className={`w-full px-4 py-3 rounded-xl border focus:outline-none focus:ring-2 focus:ring-blue-500 ${
                      isDark
                        ? 'bg-gray-800 border-gray-700 text-white'
                        : 'bg-white border-gray-300 text-gray-900'
                    }`}
                  />

                  {geofenceShapeType === 'circle' && geofenceDrawnShape.radius && (
                    <div>
                      <label className={`text-sm font-medium mb-2 block ${isDark ? 'text-gray-300' : 'text-gray-700'}`}>
                        Radius: {geofenceDrawnShape.radius}m
                      </label>
                      <p className={`text-xs ${isDark ? 'text-gray-500' : 'text-gray-500'}`}>
                        Shaklni qayta chizish uchun "Qayta chizish" tugmasini bosing
                      </p>
                    </div>
                  )}

                  <div>
                    <label className={`text-sm font-medium mb-2 block ${isDark ? 'text-gray-300' : 'text-gray-700'}`}>
                      Bildirishnomalar
                    </label>
                    <div className="space-y-2">
                      <label className="flex items-center gap-3">
                        <input
                          type="checkbox"
                          checked={alertOnEnter}
                          onChange={(e) => setAlertOnEnter(e.target.checked)}
                          className="w-5 h-5 text-blue-500 rounded"
                        />
                        <span className={isDark ? 'text-white' : 'text-gray-900'}>
                          Hudud ichiga kirsa xabar
                        </span>
                      </label>
                      <label className="flex items-center gap-3">
                        <input
                          type="checkbox"
                          checked={alertOnExit}
                          onChange={(e) => setAlertOnExit(e.target.checked)}
                          className="w-5 h-5 text-blue-500 rounded"
                        />
                        <span className={isDark ? 'text-white' : 'text-gray-900'}>
                          Hududdan chiqsa xabar
                        </span>
                      </label>
                    </div>
                  </div>

                  <div className="flex gap-2 pt-2">
                    <motion.button
                      whileTap={{ scale: 0.98 }}
                      onClick={() => {
                        cancelDrawingGeofence();
                        setStep('draw');
                      }}
                      className={`flex-1 py-3 rounded-xl font-medium ${
                        isDark
                          ? 'bg-gray-800 text-white'
                          : 'bg-gray-200 text-gray-900'
                      }`}
                    >
                      Qayta chizish
                    </motion.button>
                    <motion.button
                      whileTap={{ scale: 0.98 }}
                      onClick={handleComplete}
                      disabled={!name.trim()}
                      className={`flex-1 py-3 rounded-xl font-medium flex items-center justify-center gap-2 ${
                        name.trim()
                          ? 'bg-gradient-to-r from-blue-500 to-indigo-600 text-white'
                          : 'bg-gray-300 text-gray-500 cursor-not-allowed'
                      }`}
                    >
                      <Check className="w-5 h-5" />
                      Yaratish
                    </motion.button>
                  </div>
                </div>
              )}
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </>
  );
}
