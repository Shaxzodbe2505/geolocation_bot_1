import { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { X, Save, Camera, Upload, User } from 'lucide-react';
import { useAppStore } from '../store';

interface ProfileEditModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSave: (data: { avatar: string; nickname: string; photoUrl?: string }) => void;
}

const EMOJI_LIST = [
  '😊', '😎', '🥳', '😇', '🤠', '🥸', '🤓', '😺', '🐶', '🐼',
  '🦊', '🐯', '🦁', '🐨', '🐻', '🐸', '🐵', '🦄', '🌟', '⭐',
  '✨', '💫', '🔥', '⚡', '💎', '👑', '🎯', '🎨', '🎭', '🎪',
  '🚀', '✈️', '🎸', '🎹', '🎤', '🎧', '📱', '💻', '🎮', '🏀',
  '⚽', '🎾', '🏆', '🥇', '🎓', '💼', '🛡️', '🔱', '⚔️', '🏹'
];

type AvatarType = 'emoji' | 'telegram' | 'custom';

export function ProfileEditModal({ isOpen, onClose, onSave }: ProfileEditModalProps) {
  const { currentUser, isDark } = useAppStore();
  const [avatar, setAvatar] = useState(currentUser?.avatar || '😊');
  const [nickname, setNickname] = useState(currentUser?.name || '');
  const [showEmojiPicker, setShowEmojiPicker] = useState(false);
  const [avatarType, setAvatarType] = useState<AvatarType>('emoji');
  const [customPhotoUrl, setCustomPhotoUrl] = useState<string>('');
  const [telegramPhotoUrl, setTelegramPhotoUrl] = useState<string>('');

  // Telegram profil rasmini olish
  useEffect(() => {
    if (isOpen) {
      console.log('ProfileEditModal opened!');
      console.log('Current avatar:', avatar);
      console.log('Current nickname:', nickname);

      if (window.Telegram?.WebApp?.initDataUnsafe?.user) {
        const tgUser = window.Telegram.WebApp.initDataUnsafe.user;
        console.log('Telegram user data:', tgUser);
        if (tgUser.photo_url) {
          setTelegramPhotoUrl(tgUser.photo_url);
          console.log('Telegram photo URL set:', tgUser.photo_url);
        }
      } else {
        console.log('No Telegram WebApp data available');
      }
    }
  }, [isOpen]);

  const handleSave = () => {
    if (nickname.trim()) {
      const data: { avatar: string; nickname: string; photoUrl?: string } = {
        avatar,
        nickname: nickname.trim()
      };

      // Agar rasm tanlangan bo'lsa
      if (avatarType === 'telegram' && telegramPhotoUrl) {
        data.photoUrl = telegramPhotoUrl;
      } else if (avatarType === 'custom' && customPhotoUrl) {
        data.photoUrl = customPhotoUrl;
      }

      console.log('ProfileEditModal - Saving data:', data);
      console.log('Avatar Type:', avatarType);

      onSave(data);
      onClose();
    }
  };

  const handleFileUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      // Rasm hajmini tekshirish (max 5MB)
      if (file.size > 5 * 1024 * 1024) {
        alert('Rasm hajmi 5MB dan kichik bo\'lishi kerak');
        return;
      }

      // Rasm turini tekshirish
      if (!file.type.startsWith('image/')) {
        alert('Faqat rasm fayllarini yuklash mumkin');
        return;
      }

      // Base64 ga o'girish
      const reader = new FileReader();
      reader.onload = (event) => {
        const base64 = event.target?.result as string;
        setCustomPhotoUrl(base64);
        setAvatarType('custom');
      };
      reader.readAsDataURL(file);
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
            className="fixed inset-0 bg-black/50 backdrop-blur-sm z-[60]"
            onClick={onClose}
          />

          {/* Modal */}
          <motion.div
            initial={{ scale: 0.9, opacity: 0, y: 20 }}
            animate={{ scale: 1, opacity: 1, y: 0 }}
            exit={{ scale: 0.9, opacity: 0, y: 20 }}
            transition={{ type: 'spring', damping: 25, stiffness: 300 }}
            className={`fixed inset-x-4 top-20 max-w-md mx-auto z-[60] rounded-3xl shadow-2xl ${
              isDark ? 'bg-gray-900' : 'bg-white'
            }`}
          >
            {/* Header */}
            <div className={`p-5 border-b ${isDark ? 'border-gray-800' : 'border-gray-200'}`}>
              <div className="flex items-center justify-between">
                <h3 className={`font-bold text-xl ${isDark ? 'text-white' : 'text-gray-900'}`}>
                  Profilni tahrirlash
                </h3>
                <motion.button
                  whileTap={{ scale: 0.9 }}
                  onClick={onClose}
                  className={`p-2 rounded-full ${
                    isDark ? 'bg-gray-800 hover:bg-gray-700' : 'bg-gray-100 hover:bg-gray-200'
                  }`}
                >
                  <X className="w-5 h-5" />
                </motion.button>
              </div>
            </div>

            {/* Content */}
            <div className="p-5 space-y-6">
              {/* Avatar Section */}
              <div className="text-center">
                <label className={`block text-sm font-medium mb-3 ${isDark ? 'text-gray-300' : 'text-gray-700'}`}>
                  Profil rasmi
                </label>

                {/* Avatar Display */}
                <div className="relative inline-block">
                  <div className="w-24 h-24 rounded-3xl bg-gradient-to-br from-blue-500 to-indigo-600 flex items-center justify-center text-5xl shadow-xl overflow-hidden">
                    {avatarType === 'emoji' && <span className="text-5xl">{avatar}</span>}
                    {avatarType === 'telegram' && telegramPhotoUrl && (
                      <img src={telegramPhotoUrl} alt="Profile" className="w-full h-full object-cover" />
                    )}
                    {avatarType === 'custom' && customPhotoUrl && (
                      <img src={customPhotoUrl} alt="Profile" className="w-full h-full object-cover" />
                    )}
                  </div>
                  <motion.button
                    whileTap={{ scale: 0.9 }}
                    onClick={() => setShowEmojiPicker(!showEmojiPicker)}
                    className="absolute -bottom-2 -right-2 p-2 rounded-full bg-gradient-to-r from-blue-500 to-indigo-600 text-white shadow-lg"
                  >
                    <Camera className="w-4 h-4" />
                  </motion.button>
                </div>

                {/* Avatar Type Selector */}
                {showEmojiPicker && (
                  <motion.div
                    initial={{ opacity: 0, y: 10 }}
                    animate={{ opacity: 1, y: 0 }}
                    className={`mt-4 p-4 rounded-2xl ${isDark ? 'bg-gray-800' : 'bg-gray-100'}`}
                  >
                    {/* Tabs */}
                    <div className="flex gap-2 mb-4">
                      {telegramPhotoUrl && (
                        <motion.button
                          whileTap={{ scale: 0.95 }}
                          onClick={() => setAvatarType('telegram')}
                          className={`flex-1 py-2 px-3 rounded-xl text-sm font-medium transition-all flex items-center justify-center gap-2 ${
                            avatarType === 'telegram'
                              ? 'bg-blue-500 text-white'
                              : isDark ? 'bg-gray-700 text-gray-300' : 'bg-white text-gray-700'
                          }`}
                        >
                          <User className="w-4 h-4" />
                          Telegram
                        </motion.button>
                      )}
                      <motion.button
                        whileTap={{ scale: 0.95 }}
                        onClick={() => setAvatarType('emoji')}
                        className={`flex-1 py-2 px-3 rounded-xl text-sm font-medium transition-all ${
                          avatarType === 'emoji'
                            ? 'bg-blue-500 text-white'
                            : isDark ? 'bg-gray-700 text-gray-300' : 'bg-white text-gray-700'
                        }`}
                      >
                        😊 Emoji
                      </motion.button>
                      <motion.button
                        whileTap={{ scale: 0.95 }}
                        onClick={() => document.getElementById('photo-upload')?.click()}
                        className={`flex-1 py-2 px-3 rounded-xl text-sm font-medium transition-all flex items-center justify-center gap-2 ${
                          avatarType === 'custom'
                            ? 'bg-blue-500 text-white'
                            : isDark ? 'bg-gray-700 text-gray-300' : 'bg-white text-gray-700'
                        }`}
                      >
                        <Upload className="w-4 h-4" />
                        Yuklash
                      </motion.button>
                      <input
                        id="photo-upload"
                        type="file"
                        accept="image/*"
                        onChange={handleFileUpload}
                        className="hidden"
                      />
                    </div>

                    {/* Emoji Grid - faqat emoji tab da */}
                    {avatarType === 'emoji' && (
                      <div className="max-h-60 overflow-y-auto">
                        <div className="grid grid-cols-8 gap-2">
                          {EMOJI_LIST.map((emoji) => (
                            <motion.button
                              key={emoji}
                              whileHover={{ scale: 1.2 }}
                              whileTap={{ scale: 0.9 }}
                              onClick={() => {
                                setAvatar(emoji);
                                setShowEmojiPicker(false);
                              }}
                              className={`text-3xl p-2 rounded-xl transition-all ${
                                avatar === emoji
                                  ? 'bg-blue-500/20 ring-2 ring-blue-500'
                                  : isDark
                                  ? 'hover:bg-gray-700'
                                  : 'hover:bg-white'
                              }`}
                            >
                              {emoji}
                            </motion.button>
                          ))}
                        </div>
                      </div>
                    )}
                  </motion.div>
                )}
              </div>

              {/* Nickname Section */}
              <div>
                <label className={`block text-sm font-medium mb-2 ${isDark ? 'text-gray-300' : 'text-gray-700'}`}>
                  Ism (Nickname)
                </label>
                <input
                  type="text"
                  value={nickname}
                  onChange={(e) => setNickname(e.target.value)}
                  placeholder="Ismingizni kiriting"
                  maxLength={20}
                  className={`w-full px-4 py-3 rounded-xl border focus:outline-none focus:ring-2 focus:ring-blue-500 ${
                    isDark
                      ? 'bg-gray-800 border-gray-700 text-white placeholder-gray-500'
                      : 'bg-white border-gray-300 text-gray-900 placeholder-gray-400'
                  }`}
                />
                <p className={`mt-1 text-xs ${isDark ? 'text-gray-500' : 'text-gray-400'}`}>
                  {nickname.length}/20 belgi
                </p>
              </div>
            </div>

            {/* Footer */}
            <div className={`p-5 border-t ${isDark ? 'border-gray-800' : 'border-gray-200'}`}>
              <div className="flex gap-3">
                <motion.button
                  whileTap={{ scale: 0.98 }}
                  onClick={onClose}
                  className={`flex-1 py-3 rounded-xl font-medium ${
                    isDark
                      ? 'bg-gray-800 text-white hover:bg-gray-700'
                      : 'bg-gray-200 text-gray-900 hover:bg-gray-300'
                  }`}
                >
                  Bekor qilish
                </motion.button>
                <motion.button
                  whileTap={{ scale: 0.98 }}
                  onClick={handleSave}
                  disabled={!nickname.trim()}
                  className={`flex-1 py-3 rounded-xl font-medium flex items-center justify-center gap-2 ${
                    nickname.trim()
                      ? 'bg-gradient-to-r from-blue-500 to-indigo-600 text-white'
                      : 'bg-gray-300 text-gray-500 cursor-not-allowed'
                  }`}
                >
                  <Save className="w-5 h-5" />
                  Saqlash
                </motion.button>
              </div>
            </div>
          </motion.div>
        </>
      )}
    </AnimatePresence>
  );
}
