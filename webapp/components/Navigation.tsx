import { motion } from 'framer-motion';
import { Compass, Bell, Route, LocateFixed, Search } from 'lucide-react';
import { useAppStore } from '../store';
import { useApi } from '../hooks/useApi';

interface TopBarProps {
  onOpenAlerts: () => void;
  onOpenSettings: () => void;
  onOpenSearch: () => void;
}

export function TopBar({ onOpenAlerts, onOpenSettings, onOpenSearch }: TopBarProps) {
  const { alerts, currentUser, isDark } = useAppStore();
  const hasAlerts = alerts.length > 0;

  return (
    <div className="fixed top-0 left-0 right-0 z-50 p-4">
      <motion.div
        initial={{ y: -20, opacity: 0 }}
        animate={{ y: 0, opacity: 1 }}
        className="flex items-center justify-between"
      >
        {/* Chap tomon - Profil va bildirishnomalar */}
        <div className="flex items-center gap-2">
          {/* Profil */}
          <motion.button
            whileTap={{ scale: 0.95 }}
            onClick={onOpenSettings}
            className={`p-2 backdrop-blur-xl rounded-full shadow-lg border ${
              isDark
                ? 'bg-gray-800/90 border-gray-700/50'
                : 'bg-white/90 border-white/50'
            }`}
          >
            <div className="w-10 h-10 rounded-full bg-gradient-to-br from-green-400 to-teal-500 flex items-center justify-center text-xl shadow-inner">
              {currentUser?.avatar || '😊'}
            </div>
          </motion.button>

          {/* Bildirishnomalar */}
          <motion.button
            whileTap={{ scale: 0.95 }}
            onClick={onOpenAlerts}
            className={`relative p-3 rounded-full shadow-lg border ${
              hasAlerts
                ? 'bg-gradient-to-br from-red-500 to-orange-500 text-white border-red-400/50'
                : isDark
                  ? 'bg-gray-800/90 backdrop-blur-xl text-gray-300 border-gray-700/50'
                  : 'bg-white/90 backdrop-blur-xl text-gray-600 border-white/50'
            }`}
          >
            <Bell className="w-6 h-6" />
            {hasAlerts && (
              <span className="absolute -top-1 -right-1 w-5 h-5 bg-red-600 text-white text-xs rounded-full flex items-center justify-center border-2 border-white font-bold">
                {alerts.length}
              </span>
            )}
          </motion.button>

          {/* Qidiruv */}
          <motion.button
            whileTap={{ scale: 0.95 }}
            onClick={onOpenSearch}
            className={`p-3 rounded-full shadow-lg border ${
              isDark
                ? 'bg-gray-800/90 backdrop-blur-xl text-gray-300 border-gray-700/50'
                : 'bg-white/90 backdrop-blur-xl text-gray-600 border-white/50'
            }`}
          >
            <Search className="w-6 h-6" />
          </motion.button>
        </div>

        {/* O'ng tomon - Bo'sh */}
        <div className="w-10"></div>
      </motion.div>
    </div>
  );
}

export function BottomActions() {
  const { setSelectedUser, selectedUser, currentUser, isDark, toggleTrajectory, showingTrajectory, trajectoryUserId, isFriendsPanelExpanded } = useAppStore();
  const { requestAndSendLocation } = useApi();

  const handleLocateMe = async () => {
    // Joylashuvni olish va serverga yuborish
    await requestAndSendLocation();

    // Har kim o'z lokatsiyasiga qaytish
    if (currentUser?.location) {
      // Avval null qilib, keyin currentUser ni set qilish - bu re-render ni majburlab chiqaradi
      setSelectedUser(null);
      setTimeout(() => {
        setSelectedUser(currentUser);
      }, 10);
    }
  };

  const handleShowTrajectory = () => {
    // Tanlangan foydalanuvchining traektoriyasini ko'rsatish/yashirish
    if (selectedUser) {
      toggleTrajectory(selectedUser.id);
    }
  };

  const isShowingThisUserTrajectory = showingTrajectory && trajectoryUserId === selectedUser?.id;

  // Do'stlar paneli ochilganda tugmalarni yashirish
  if (isFriendsPanelExpanded) {
    return null;
  }

  return (
    <div className="fixed bottom-48 right-4 z-50 flex flex-col gap-3">
      {/* Mening joylashuvim */}
      <motion.button
        whileHover={{ scale: 1.05 }}
        whileTap={{ scale: 0.95 }}
        onClick={handleLocateMe}
        title="Mening joylashuvim"
        className={`p-4 backdrop-blur-xl rounded-2xl shadow-xl border-2 transition-all ${
          isDark
            ? 'bg-gray-800/95 border-gray-700/80 text-blue-400 hover:bg-gray-700/95'
            : 'bg-white/95 border-white/80 text-blue-600 hover:bg-white'
        }`}
      >
        <LocateFixed className="w-6 h-6" />
      </motion.button>

      {/* Traektoriya tugmasi - faqat foydalanuvchi tanlanganda */}
      {selectedUser && selectedUser.id !== currentUser?.id && (
        <motion.button
          initial={{ scale: 0, opacity: 0 }}
          animate={{ scale: 1, opacity: 1 }}
          exit={{ scale: 0, opacity: 0 }}
          whileHover={{ scale: 1.08 }}
          whileTap={{ scale: 0.95 }}
          onClick={handleShowTrajectory}
          title={isShowingThisUserTrajectory ? `Traektoriyani yashirish` : `${selectedUser.name} traektoriyasi`}
          className={`relative p-5 rounded-2xl shadow-2xl transition-all ${
            isShowingThisUserTrajectory
              ? 'bg-gradient-to-br from-green-500 to-emerald-600'
              : 'bg-gradient-to-br from-purple-500 to-pink-600'
          }`}
        >
          <Route className="w-7 h-7 text-white" />
          {!isShowingThisUserTrajectory && (
            <motion.div
              className="absolute inset-0 rounded-2xl bg-white"
              initial={{ opacity: 0.3 }}
              animate={{ opacity: [0.3, 0, 0.3] }}
              transition={{ duration: 2, repeat: Infinity }}
            />
          )}
        </motion.button>
      )}
    </div>
  );
}
