import { useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { X, MessageCircle, Clock } from 'lucide-react';
import { useAppStore } from '../store';

interface StatusModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSave: (data: { text: string; duration: number }) => void;
}

const DURATION_OPTIONS = [
  { value: 1, label: '1 soat', icon: '⏰' },
  { value: 6, label: '6 soat', icon: '⏱️' },
  { value: 12, label: '12 soat', icon: '⏲️' },
];

const STATUS_EXAMPLES = [
  '🏠 Uyda',
  '💼 Ishda',
  '🎓 Darsda',
  '🚗 Yo\'lda',
  '🏋️ Sport zalida',
  '🛒 Xarid qilyapman',
  '☕ Qahvaxonada',
  '🍽️ Ovqatlanmoqda',
  '💤 Dam olyapman',
  '🎮 O\'ynamoqda',
];

export function StatusModal({ isOpen, onClose, onSave }: StatusModalProps) {
  const { currentUser, isDark } = useAppStore();
  const [statusText, setStatusText] = useState('');
  const [duration, setDuration] = useState(6);

  const handleSave = () => {
    if (statusText.trim()) {
      onSave({
        text: statusText.trim(),
        duration: duration
      });
      onClose();
      setStatusText('');
    }
  };

  const selectExample = (text: string) => {
    setStatusText(text);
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
                <div className="flex items-center gap-3">
                  <div className="w-10 h-10 rounded-full bg-gradient-to-br from-pink-500 to-rose-600 flex items-center justify-center">
                    <MessageCircle className="w-5 h-5 text-white" />
                  </div>
                  <div>
                    <h3 className={`font-bold text-lg ${isDark ? 'text-white' : 'text-gray-900'}`}>
                      Status qo'shish
                    </h3>
                    <p className={`text-xs ${isDark ? 'text-gray-400' : 'text-gray-500'}`}>
                      Hozirgi holatni bildiring
                    </p>
                  </div>
                </div>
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
            <div className="p-5 space-y-5 max-h-[60vh] overflow-y-auto">
              {/* Status Text */}
              <div>
                <label className={`block text-sm font-medium mb-2 ${isDark ? 'text-gray-300' : 'text-gray-700'}`}>
                  Status matni
                </label>
                <textarea
                  value={statusText}
                  onChange={(e) => setStatusText(e.target.value.slice(0, 50))}
                  placeholder="Nima qilyapsiz?"
                  rows={3}
                  maxLength={50}
                  className={`w-full px-4 py-3 rounded-xl border focus:outline-none focus:ring-2 focus:ring-pink-500 resize-none ${
                    isDark
                      ? 'bg-gray-800 border-gray-700 text-white placeholder-gray-500'
                      : 'bg-white border-gray-300 text-gray-900 placeholder-gray-400'
                  }`}
                />
                <p className={`mt-1 text-xs ${isDark ? 'text-gray-500' : 'text-gray-400'}`}>
                  {statusText.length}/50 belgi
                </p>
              </div>

              {/* Quick Examples */}
              <div>
                <label className={`block text-sm font-medium mb-3 ${isDark ? 'text-gray-300' : 'text-gray-700'}`}>
                  Tez tanlov
                </label>
                <div className="grid grid-cols-2 gap-2">
                  {STATUS_EXAMPLES.map((example) => (
                    <motion.button
                      key={example}
                      whileTap={{ scale: 0.95 }}
                      onClick={() => selectExample(example)}
                      className={`p-3 rounded-xl text-left text-sm transition-all ${
                        statusText === example
                          ? 'bg-pink-500 text-white'
                          : isDark
                          ? 'bg-gray-800 text-gray-300 hover:bg-gray-700'
                          : 'bg-gray-100 text-gray-700 hover:bg-gray-200'
                      }`}
                    >
                      {example}
                    </motion.button>
                  ))}
                </div>
              </div>

              {/* Duration Selection */}
              <div>
                <label className={`block text-sm font-medium mb-3 ${isDark ? 'text-gray-300' : 'text-gray-700'}`}>
                  <Clock className="w-4 h-4 inline mr-1" />
                  Davomiyligi
                </label>
                <div className="grid grid-cols-3 gap-3">
                  {DURATION_OPTIONS.map((option) => (
                    <motion.button
                      key={option.value}
                      whileTap={{ scale: 0.95 }}
                      onClick={() => setDuration(option.value)}
                      className={`p-4 rounded-2xl text-center transition-all ${
                        duration === option.value
                          ? 'bg-gradient-to-br from-pink-500 to-rose-600 text-white shadow-lg'
                          : isDark
                          ? 'bg-gray-800 text-gray-300 hover:bg-gray-700'
                          : 'bg-gray-100 text-gray-700 hover:bg-gray-200'
                      }`}
                    >
                      <div className="text-2xl mb-1">{option.icon}</div>
                      <div className="text-sm font-medium">{option.label}</div>
                    </motion.button>
                  ))}
                </div>
              </div>

              {/* Preview */}
              {statusText && (
                <motion.div
                  initial={{ opacity: 0, y: 10 }}
                  animate={{ opacity: 1, y: 0 }}
                  className={`p-4 rounded-2xl ${
                    isDark
                      ? 'bg-gradient-to-br from-pink-900/20 to-rose-900/20'
                      : 'bg-gradient-to-br from-pink-50 to-rose-50'
                  }`}
                >
                  <p className={`text-xs font-medium mb-2 ${isDark ? 'text-gray-400' : 'text-gray-500'}`}>
                    Ko'rinishi:
                  </p>
                  <div className="flex items-center gap-3">
                    <div className="w-10 h-10 rounded-full bg-gradient-to-br from-blue-500 to-indigo-600 flex items-center justify-center text-xl">
                      {currentUser?.avatar || '😊'}
                    </div>
                    <div className="flex-1">
                      <div className={`text-sm font-medium ${isDark ? 'text-white' : 'text-gray-900'}`}>
                        {currentUser?.name}
                      </div>
                      <div className={`text-sm ${isDark ? 'text-gray-300' : 'text-gray-700'}`}>
                        {statusText}
                      </div>
                    </div>
                  </div>
                </motion.div>
              )}
            </div>

            {/* Footer */}
            <div className={`p-5 border-t ${isDark ? 'border-gray-800' : 'border-gray-200'}`}>
              <motion.button
                whileTap={{ scale: 0.98 }}
                onClick={handleSave}
                disabled={!statusText.trim()}
                className={`w-full py-4 rounded-xl font-medium flex items-center justify-center gap-2 ${
                  statusText.trim()
                    ? 'bg-gradient-to-r from-pink-500 to-rose-600 text-white'
                    : 'bg-gray-300 text-gray-500 cursor-not-allowed'
                }`}
              >
                <MessageCircle className="w-5 h-5" />
                Status qo'shish
              </motion.button>
            </div>
          </motion.div>
        </>
      )}
    </AnimatePresence>
  );
}
