import { useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { ChevronUp, ChevronDown, MapPin, Clock, Navigation } from 'lucide-react';
import { useAppStore } from '../store';
import type { User } from '../types';

function UserCard({ user, onSelect, isDark }: { user: User; onSelect: () => void; isDark: boolean }) {
  const statusColors = {
    online: 'bg-emerald-500',
    moving: 'bg-blue-500',
    offline: 'bg-gray-400',
  };

  const statusText = {
    online: 'Onlayn',
    moving: 'Harakatda',
    offline: 'Oflayn',
  };

  const roleIcons = {
    friend: '👋',
    parent: '👨‍👩‍👧',
    child: '🎒',
    teacher: '👩‍🏫',
  };

  return (
    <motion.button
      onClick={onSelect}
      whileHover={{ scale: 1.02 }}
      whileTap={{ scale: 0.98 }}
      className={`w-full p-4 backdrop-blur-xl rounded-2xl shadow-sm border flex items-center gap-4 transition-all hover:shadow-md ${
        isDark 
          ? 'bg-gray-800/80 border-gray-700/50 hover:bg-gray-800/90' 
          : 'bg-white/80 border-white/50 hover:bg-white/90'
      }`}
    >
      {/* Avatar */}
      <div className="relative">
        <div className={`w-14 h-14 rounded-full flex items-center justify-center text-3xl shadow-inner ${
          isDark ? 'bg-gradient-to-br from-gray-700 to-gray-600' : 'bg-gradient-to-br from-blue-100 to-indigo-100'
        }`}>
          {user.avatar}
        </div>
        <div className={`absolute -bottom-0.5 -right-0.5 w-4 h-4 rounded-full border-2 ${isDark ? 'border-gray-800' : 'border-white'} ${statusColors[user.status]}`} />
      </div>

      {/* Ma'lumotlar */}
      <div className="flex-1 text-left">
        <div className="flex items-center gap-2">
          <h3 className={`font-semibold ${isDark ? 'text-white' : 'text-gray-800'}`}>{user.name}</h3>
          <span className="text-sm">{roleIcons[user.role]}</span>
        </div>
        <div className="flex items-center gap-2 mt-1">
          <span className={`text-xs px-2 py-0.5 rounded-full ${statusColors[user.status]} text-white`}>
            {statusText[user.status]}
          </span>
          {user.safeRoute?.isActive && (
            <span className={`text-xs px-2 py-0.5 rounded-full flex items-center gap-1 ${
              isDark ? 'bg-emerald-900/50 text-emerald-400' : 'bg-emerald-100 text-emerald-700'
            }`}>
              <Navigation className="w-3 h-3" />
              Yo'lakda
            </span>
          )}
        </div>
      </div>

      {/* Vaqt */}
      <div className={`flex flex-col items-end text-xs ${isDark ? 'text-gray-400' : 'text-gray-500'}`}>
        <Clock className="w-3.5 h-3.5 mb-1" />
        <span>5 min</span>
      </div>
    </motion.button>
  );
}

export function FriendsPanel() {
  const [isExpanded, setIsExpanded] = useState(false);
  const { users, setSelectedUser, setViewMode, isDark } = useAppStore();

  const handleSelectUser = (user: User) => {
    setSelectedUser(user);
    setViewMode('map');
    setIsExpanded(false);
  };

  return (
    <>
      {/* Backdrop */}
      <AnimatePresence>
        {isExpanded && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 bg-black/20 backdrop-blur-sm z-30"
            onClick={() => setIsExpanded(false)}
          />
        )}
      </AnimatePresence>

      {/* Panel */}
      <motion.div
        initial={false}
        animate={{
          height: isExpanded ? '70%' : 'auto',
        }}
        transition={{ type: 'spring', damping: 25, stiffness: 300 }}
        className={`fixed bottom-0 left-0 right-0 z-40 backdrop-blur-xl rounded-t-3xl shadow-2xl ${
          isDark 
            ? 'bg-gradient-to-t from-gray-900 via-gray-900/95 to-gray-900/90' 
            : 'bg-gradient-to-t from-white via-white/95 to-white/90'
        }`}
        style={{ maxHeight: '70vh' }}
      >
        {/* Handle */}
        <button
          onClick={() => setIsExpanded(!isExpanded)}
          className="w-full flex flex-col items-center pt-3 pb-2"
        >
          <div className={`w-12 h-1.5 rounded-full mb-2 ${isDark ? 'bg-gray-600' : 'bg-gray-300'}`} />
          <div className={`flex items-center gap-2 ${isDark ? 'text-gray-300' : 'text-gray-600'}`}>
            {isExpanded ? (
              <ChevronDown className="w-5 h-5" />
            ) : (
              <ChevronUp className="w-5 h-5" />
            )}
            <span className="font-medium text-sm">
              {isExpanded ? 'Yopish' : `Do'stlar (${users.length})`}
            </span>
          </div>
        </button>

        {/* Mini preview */}
        {!isExpanded && (
          <div className="px-4 pb-5 relative">
            {/* Do'stlar sarlavhasi */}
            <div className="flex items-center justify-between mb-3">
              <span className={`text-xs font-medium ${isDark ? 'text-gray-400' : 'text-gray-500'}`}>
                <span className="mr-1">👥</span>
                Do'stlar ({users.length})
              </span>
              <button
                onClick={() => setIsExpanded(true)}
                className={`text-xs font-medium ${isDark ? 'text-blue-400' : 'text-blue-600'}`}
              >
                Barchasi
              </button>
            </div>

            {/* Avatarlar qatori */}
            <div className="flex gap-4 overflow-x-auto scrollbar-hide pb-1">
              {users.map((user) => (
                <motion.button
                  key={user.id}
                  onClick={() => handleSelectUser(user)}
                  whileTap={{ scale: 0.9 }}
                  className="flex flex-col items-center gap-2 flex-shrink-0"
                >
                  <div className="relative">
                    {/* Avatar doira */}
                    <div className={`w-14 h-14 rounded-full flex items-center justify-center text-2xl shadow-lg ring-2 ${
                      user.status === 'online'
                        ? 'ring-green-500'
                        : user.status === 'moving'
                          ? 'ring-blue-500'
                          : isDark ? 'ring-gray-700' : 'ring-gray-300'
                    } ${
                      isDark
                        ? 'bg-gradient-to-br from-gray-700 to-gray-600'
                        : 'bg-gradient-to-br from-blue-100 to-indigo-100'
                    }`}>
                      {user.avatar}
                    </div>
                    {/* Status indicator */}
                    <div className={`absolute -bottom-0 -right-0 w-4 h-4 rounded-full border-3 ${
                      isDark ? 'border-gray-900' : 'border-white'
                    } ${
                      user.status === 'online'
                        ? 'bg-green-500'
                        : user.status === 'moving'
                          ? 'bg-blue-500'
                          : 'bg-gray-400'
                    }`} />
                  </div>
                  {/* Ism */}
                  <span className={`text-xs font-medium truncate max-w-[64px] ${
                    isDark ? 'text-gray-300' : 'text-gray-700'
                  }`}>
                    {user.name.split(' ')[0]}
                  </span>
                </motion.button>
              ))}
            </div>
          </div>
        )}

        {/* Full list */}
        {isExpanded && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            className="px-4 pb-8 space-y-3 overflow-y-auto"
            style={{ maxHeight: 'calc(70vh - 80px)' }}
          >
            <div className="flex items-center justify-between mb-2">
              <h2 className={`text-lg font-bold flex items-center gap-2 ${isDark ? 'text-white' : 'text-gray-800'}`}>
                <MapPin className="w-5 h-5 text-blue-500" />
                Do'stlar ro'yxati
              </h2>
            </div>

            {users.map((user) => (
              <UserCard
                key={user.id}
                user={user}
                onSelect={() => handleSelectUser(user)}
                isDark={isDark}
              />
            ))}
          </motion.div>
        )}
      </motion.div>
    </>
  );
}
