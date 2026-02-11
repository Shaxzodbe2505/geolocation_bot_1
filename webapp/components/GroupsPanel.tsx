import { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { X, Users, Plus, UserPlus } from 'lucide-react';
import { useAppStore } from '../store';
import { apiService } from '../services/api';

interface Group {
  id: string;
  name: string;
  owner_id: string;
  members: any[];
  members_count: number;
}

interface GroupsPanelProps {
  isOpen: boolean;
  onClose: () => void;
}

export function GroupsPanel({ isOpen, onClose }: GroupsPanelProps) {
  const { isDark, users } = useAppStore();
  const [groups, setGroups] = useState<Group[]>([]);
  const [loading, setLoading] = useState(true);
  const [isCreating, setIsCreating] = useState(false);
  const [newGroupName, setNewGroupName] = useState('');
  const [selectedMembers, setSelectedMembers] = useState<string[]>([]);

  useEffect(() => {
    if (isOpen) {
      loadGroups();
    }
  }, [isOpen]);

  const loadGroups = async () => {
    setLoading(true);
    try {
      const userId = apiService.getUserId();
      if (!userId) return;

      const response = await fetch(`${apiService.apiUrl}/groups/list`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ user_id: userId }),
      });

      const data = await response.json();
      if (data.groups) {
        setGroups(data.groups);
      }
    } catch (error) {
      console.error('Failed to load groups:', error);
    } finally {
      setLoading(false);
    }
  };

  const handleCreateGroup = async () => {
    if (!newGroupName.trim()) return;

    try {
      const userId = apiService.getUserId();
      if (!userId) return;

      const response = await fetch(`${apiService.apiUrl}/groups/create`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          user_id: userId,
          name: newGroupName,
          members: selectedMembers,
        }),
      });

      const data = await response.json();
      if (data.success) {
        setIsCreating(false);
        setNewGroupName('');
        setSelectedMembers([]);
        loadGroups();
      }
    } catch (error) {
      console.error('Failed to create group:', error);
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
                  <div className="w-12 h-12 rounded-2xl bg-gradient-to-br from-green-500 to-emerald-600 flex items-center justify-center shadow-lg">
                    <Users className="w-6 h-6 text-white" />
                  </div>
                  <div>
                    <h2 className={`font-bold text-lg ${isDark ? 'text-white' : 'text-gray-900'}`}>
                      Guruhlar
                    </h2>
                    <p className={`text-xs ${isDark ? 'text-gray-400' : 'text-gray-500'}`}>
                      {groups.length} ta guruh
                    </p>
                  </div>
                </div>
                <div className="flex items-center gap-2">
                  <motion.button
                    whileTap={{ scale: 0.9 }}
                    onClick={() => setIsCreating(true)}
                    className="p-2 rounded-full bg-gradient-to-r from-green-500 to-emerald-600 text-white shadow-lg"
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
                  <div className="animate-spin w-8 h-8 border-4 border-green-500 border-t-transparent rounded-full mx-auto"></div>
                </div>
              ) : isCreating ? (
                <div className="space-y-4">
                  <input
                    type="text"
                    value={newGroupName}
                    onChange={(e) => setNewGroupName(e.target.value)}
                    placeholder="Guruh nomi (masalan: Oila)"
                    className={`w-full px-4 py-3 rounded-xl border focus:outline-none focus:ring-2 focus:ring-green-500 ${
                      isDark
                        ? 'bg-gray-800 border-gray-700 text-white'
                        : 'bg-white border-gray-300 text-gray-900'
                    }`}
                  />

                  <div>
                    <p className={`text-sm font-medium mb-2 ${isDark ? 'text-gray-300' : 'text-gray-700'}`}>
                      A'zolarni tanlang
                    </p>
                    <div className="space-y-2">
                      {users.map((user) => (
                        <label
                          key={user.id}
                          className={`flex items-center gap-3 p-3 rounded-xl cursor-pointer ${
                            isDark ? 'bg-gray-800' : 'bg-gray-50'
                          }`}
                        >
                          <input
                            type="checkbox"
                            checked={selectedMembers.includes(user.id)}
                            onChange={(e) => {
                              if (e.target.checked) {
                                setSelectedMembers([...selectedMembers, user.id]);
                              } else {
                                setSelectedMembers(selectedMembers.filter((id) => id !== user.id));
                              }
                            }}
                            className="w-5 h-5 text-green-500 rounded"
                          />
                          <span className="text-2xl">{user.avatar}</span>
                          <span className={isDark ? 'text-white' : 'text-gray-900'}>
                            {user.name}
                          </span>
                        </label>
                      ))}
                    </div>
                  </div>

                  <div className="flex gap-2">
                    <motion.button
                      whileTap={{ scale: 0.98 }}
                      onClick={() => {
                        setIsCreating(false);
                        setNewGroupName('');
                        setSelectedMembers([]);
                      }}
                      className={`flex-1 py-3 rounded-xl font-medium ${
                        isDark
                          ? 'bg-gray-800 text-white'
                          : 'bg-gray-200 text-gray-900'
                      }`}
                    >
                      Bekor qilish
                    </motion.button>
                    <motion.button
                      whileTap={{ scale: 0.98 }}
                      onClick={handleCreateGroup}
                      disabled={!newGroupName.trim()}
                      className={`flex-1 py-3 rounded-xl font-medium ${
                        newGroupName.trim()
                          ? 'bg-gradient-to-r from-green-500 to-emerald-600 text-white'
                          : 'bg-gray-300 text-gray-500 cursor-not-allowed'
                      }`}
                    >
                      Yaratish
                    </motion.button>
                  </div>
                </div>
              ) : groups.length === 0 ? (
                <div className="text-center py-16">
                  <div className={`w-20 h-20 rounded-full mx-auto mb-4 flex items-center justify-center ${
                    isDark ? 'bg-gray-800' : 'bg-gray-100'
                  }`}>
                    <Users className={`w-10 h-10 ${isDark ? 'text-gray-600' : 'text-gray-300'}`} />
                  </div>
                  <h3 className={`font-semibold mb-2 ${isDark ? 'text-gray-300' : 'text-gray-700'}`}>
                    Guruhlar yo'q
                  </h3>
                  <p className={`text-sm mb-4 ${isDark ? 'text-gray-500' : 'text-gray-500'}`}>
                    Oila yoki do'stlar guruhini yarating
                  </p>
                  <motion.button
                    whileTap={{ scale: 0.95 }}
                    onClick={() => setIsCreating(true)}
                    className="px-6 py-3 rounded-xl bg-gradient-to-r from-green-500 to-emerald-600 text-white font-medium"
                  >
                    <Plus className="w-5 h-5 inline mr-2" />
                    Guruh yaratish
                  </motion.button>
                </div>
              ) : (
                groups.map((group) => (
                  <motion.div
                    key={group.id}
                    initial={{ opacity: 0, y: 20 }}
                    animate={{ opacity: 1, y: 0 }}
                    className={`p-4 rounded-2xl border ${
                      isDark
                        ? 'bg-gray-800 border-gray-700'
                        : 'bg-white border-gray-200'
                    } shadow-sm`}
                  >
                    <div className="flex items-center justify-between mb-3">
                      <h3 className={`font-semibold ${isDark ? 'text-white' : 'text-gray-900'}`}>
                        {group.name}
                      </h3>
                      <span className={`text-xs px-2 py-1 rounded-full ${
                        isDark ? 'bg-gray-700 text-gray-300' : 'bg-gray-100 text-gray-600'
                      }`}>
                        {group.members_count} a'zo
                      </span>
                    </div>

                    <div className="flex -space-x-2">
                      {group.members.slice(0, 5).map((member, idx) => (
                        <div
                          key={idx}
                          className="w-8 h-8 rounded-full bg-gradient-to-br from-blue-500 to-indigo-600 flex items-center justify-center border-2 border-white dark:border-gray-800 text-sm"
                          title={member.name}
                        >
                          {member.avatar}
                        </div>
                      ))}
                      {group.members_count > 5 && (
                        <div className={`w-8 h-8 rounded-full flex items-center justify-center border-2 border-white dark:border-gray-800 text-xs font-medium ${
                          isDark ? 'bg-gray-700 text-gray-300' : 'bg-gray-200 text-gray-600'
                        }`}>
                          +{group.members_count - 5}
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
