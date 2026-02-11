import { useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { AlertTriangle, X } from 'lucide-react';
import { useAppStore } from '../store';

export function SOSButton() {
  const { currentUser, isDark } = useAppStore();
  const [isConfirming, setIsConfirming] = useState(false);
  const [isSending, setIsSending] = useState(false);

  const handleSOSClick = () => {
    setIsConfirming(true);
  };

  const handleConfirm = async () => {
    setIsSending(true);

    try {
      const userId = localStorage.getItem('user_id');
      if (!userId || !currentUser?.location) {
        console.error('User ID or location not found');
        return;
      }

      // SOS xabarini yuborish
      const response = await fetch('http://localhost:8080/api/sos/send', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          user_id: userId,
          latitude: currentUser.location.lat,
          longitude: currentUser.location.lng,
          message: 'YORDAM KERAK! Men xavf ostidaman!'
        }),
      });

      const result = await response.json();
      if (result.success) {
        // Success animation
        setIsConfirming(false);

        // Telegram vibration
        if (window.Telegram?.WebApp) {
          window.Telegram.WebApp.HapticFeedback?.notificationOccurred('success');
        }

        // Success notification
        alert('SOS xabari yuborildi! Barcha guruh a\'zolariga xabar ketdi.');
      }
    } catch (error) {
      console.error('Failed to send SOS:', error);
      alert('SOS xabarini yuborishda xatolik yuz berdi!');
    } finally {
      setIsSending(false);
    }
  };

  const handleCancel = () => {
    setIsConfirming(false);
  };

  return (
    <>
      {/* SOS Button */}
      <motion.button
        whileTap={{ scale: 0.9 }}
        onClick={handleSOSClick}
        className="fixed top-40 right-4 z-50 w-14 h-14 rounded-full bg-gradient-to-br from-red-500 to-red-600 text-white shadow-2xl flex items-center justify-center border-4 border-white"
        style={{
          boxShadow: '0 0 20px rgba(239, 68, 68, 0.5)'
        }}
      >
        <AlertTriangle className="w-7 h-7" />
      </motion.button>

      {/* Confirmation Modal */}
      <AnimatePresence>
        {isConfirming && (
          <>
            {/* Backdrop */}
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              className="fixed inset-0 bg-black/50 backdrop-blur-sm z-[60]"
              onClick={handleCancel}
            />

            {/* Modal */}
            <motion.div
              initial={{ scale: 0.9, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              exit={{ scale: 0.9, opacity: 0 }}
              className="fixed inset-0 z-[70] flex items-center justify-center p-4"
            >
              <div className={`w-full max-w-sm rounded-3xl shadow-2xl p-6 ${
                isDark ? 'bg-gray-800' : 'bg-white'
              }`}>
                {/* Header */}
                <div className="flex items-center justify-between mb-4">
                  <div className="flex items-center gap-3">
                    <div className="w-12 h-12 rounded-full bg-gradient-to-br from-red-500 to-red-600 flex items-center justify-center">
                      <AlertTriangle className="w-6 h-6 text-white" />
                    </div>
                    <div>
                      <h3 className={`font-bold text-lg ${isDark ? 'text-white' : 'text-gray-900'}`}>
                        SOS Xabari
                      </h3>
                      <p className={`text-xs ${isDark ? 'text-gray-400' : 'text-gray-500'}`}>
                        Favqulodda vaziyat
                      </p>
                    </div>
                  </div>
                  <motion.button
                    whileTap={{ scale: 0.9 }}
                    onClick={handleCancel}
                    className={`p-2 rounded-full ${isDark ? 'bg-gray-700' : 'bg-gray-100'}`}
                  >
                    <X className="w-5 h-5" />
                  </motion.button>
                </div>

                {/* Content */}
                <div className={`p-4 rounded-xl mb-4 ${
                  isDark ? 'bg-red-900/20 border border-red-800' : 'bg-red-50 border border-red-200'
                }`}>
                  <p className={`text-sm ${isDark ? 'text-red-200' : 'text-red-800'}`}>
                    <strong>Diqqat!</strong> SOS xabarini yuborishni tasdiqlaysizmi?
                  </p>
                  <p className={`text-xs mt-2 ${isDark ? 'text-red-300' : 'text-red-700'}`}>
                    Barcha guruh a'zolariga sizning joriy koordinatangiz va
                    "YORDAM KERAK!" xabari yuboriladi.
                  </p>
                </div>

                {/* Actions */}
                <div className="flex gap-3">
                  <motion.button
                    whileTap={{ scale: 0.98 }}
                    onClick={handleCancel}
                    disabled={isSending}
                    className={`flex-1 py-3 rounded-xl font-medium ${
                      isDark
                        ? 'bg-gray-700 text-white hover:bg-gray-600'
                        : 'bg-gray-200 text-gray-900 hover:bg-gray-300'
                    } ${isSending ? 'opacity-50 cursor-not-allowed' : ''}`}
                  >
                    Bekor qilish
                  </motion.button>
                  <motion.button
                    whileTap={{ scale: 0.98 }}
                    onClick={handleConfirm}
                    disabled={isSending}
                    className={`flex-1 py-3 rounded-xl font-medium flex items-center justify-center gap-2 ${
                      'bg-gradient-to-r from-red-500 to-red-600 text-white'
                    } ${isSending ? 'opacity-50 cursor-not-allowed' : ''}`}
                  >
                    {isSending ? (
                      <div className="w-5 h-5 border-2 border-white border-t-transparent rounded-full animate-spin" />
                    ) : (
                      <>
                        <AlertTriangle className="w-5 h-5" />
                        SOS Yuborish
                      </>
                    )}
                  </motion.button>
                </div>
              </div>
            </motion.div>
          </>
        )}
      </AnimatePresence>
    </>
  );
}
