import { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { X, Search, MapPin, Loader2 } from 'lucide-react';
import { useAppStore } from '../store';

interface SearchResult {
  id: string;
  name: string;
  address: string;
  coordinates: [number, number]; // [lng, lat]
}

interface SearchPanelProps {
  isOpen: boolean;
  onClose: () => void;
  onSelectLocation: (coordinates: [number, number], name: string) => void;
}

export function SearchPanel({ isOpen, onClose, onSelectLocation }: SearchPanelProps) {
  const { isDark } = useAppStore();
  const [searchQuery, setSearchQuery] = useState('');
  const [searchResults, setSearchResults] = useState<SearchResult[]>([]);
  const [isSearching, setIsSearching] = useState(false);
  const [selectedLocationName, setSelectedLocationName] = useState<string | null>(null);

  const MAPBOX_TOKEN = import.meta.env.VITE_MAPBOX_TOKEN;

  // Qidiruv funksiyasi - Mapbox Geocoding API
  const searchPlaces = async (query: string) => {
    if (query.length < 3) {
      setSearchResults([]);
      return;
    }

    setIsSearching(true);
    try {
      const response = await fetch(
        `https://api.mapbox.com/geocoding/v5/mapbox.places/${encodeURIComponent(query)}.json?access_token=${MAPBOX_TOKEN}&limit=10&language=uz&types=poi,address,place`
      );
      const data = await response.json();

      const results: SearchResult[] = data.features.map((feature: any) => ({
        id: feature.id,
        name: feature.text,
        address: feature.place_name,
        coordinates: feature.center,
      }));

      setSearchResults(results);
    } catch (error) {
      console.error('Search error:', error);
      setSearchResults([]);
    } finally {
      setIsSearching(false);
    }
  };

  // Debounce qidiruv
  useEffect(() => {
    const timer = setTimeout(() => {
      searchPlaces(searchQuery);
    }, 500);

    return () => clearTimeout(timer);
  }, [searchQuery]);

  // Panel yopilganda tozalash
  useEffect(() => {
    if (!isOpen) {
      setSearchQuery('');
      setSearchResults([]);
    }
  }, [isOpen]);

  // Joyga borish funksiyasi
  const handleLocationSelect = (coordinates: [number, number], name: string) => {
    const map = (window as any).__mapboxMap;

    if (map) {
      // Haritaga borish
      map.flyTo({
        center: coordinates,
        zoom: 17,
        pitch: 60,
        duration: 2000,
        essential: true
      });

      // Joy nomini ko'rsatish
      setSelectedLocationName(name);

      // 4 sekunddan keyin yashirish
      setTimeout(() => {
        setSelectedLocationName(null);
      }, 4000);

      // Marker qo'shish
      const { Marker, Popup } = require('mapbox-gl');
      const el = document.createElement('div');
      el.className = 'search-result-marker';
      el.innerHTML = `
        <div class="relative w-12 h-12 rounded-full bg-red-500 shadow-xl flex items-center justify-center border-4 border-white">
          <span class="text-2xl">📍</span>
          <div class="absolute inset-0 rounded-full bg-red-500 animate-ping opacity-30"></div>
        </div>
      `;

      const marker = new Marker({ element: el })
        .setLngLat(coordinates)
        .setPopup(
          new Popup({ offset: 25 }).setHTML(`
            <div class="text-center p-2">
              <p class="font-semibold text-gray-800">${name}</p>
            </div>
          `)
        )
        .addTo(map);

      // 10 sekunddan keyin markerni o'chirish
      setTimeout(() => {
        marker.remove();
      }, 10000);
    }

    onSelectLocation(coordinates, name);
    onClose();
  };

  return (
    <>
      <AnimatePresence>
        {isOpen && (
          <>
            {/* Backdrop */}
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={onClose}
              className="fixed inset-0 bg-black/30 backdrop-blur-sm z-40"
            />

            {/* Search Panel - o'ng tarafdan slide */}
            <motion.div
              initial={{ x: '100%' }}
              animate={{ x: 0 }}
              exit={{ x: '100%' }}
              transition={{ type: 'spring', damping: 25, stiffness: 200 }}
              className={`fixed top-0 right-0 h-full w-full md:w-96 z-50 shadow-2xl ${
                isDark ? 'bg-gray-900' : 'bg-white'
              }`}
            >
              {/* Header */}
              <div className={`p-4 border-b ${isDark ? 'border-gray-800' : 'border-gray-200'}`}>
                <div className="flex items-center justify-between mb-4">
                  <h2 className={`text-xl font-bold ${isDark ? 'text-white' : 'text-gray-900'}`}>
                    Qidiruv
                  </h2>
                  <motion.button
                    whileTap={{ scale: 0.95 }}
                    onClick={onClose}
                    className={`p-2 rounded-full ${
                      isDark
                        ? 'bg-gray-800 text-gray-300 hover:bg-gray-700'
                        : 'bg-gray-100 text-gray-600 hover:bg-gray-200'
                    }`}
                  >
                    <X className="w-5 h-5" />
                  </motion.button>
                </div>

                {/* Qidiruv input */}
                <div className="relative">
                  <Search className={`absolute left-3 top-1/2 -translate-y-1/2 w-5 h-5 ${isDark ? 'text-gray-400' : 'text-gray-500'}`} />
                  <input
                    type="text"
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    placeholder="Joy nomini kiriting..."
                    autoFocus
                    className={`w-full pl-10 pr-10 py-3 rounded-xl border ${
                      isDark
                        ? 'bg-gray-800 border-gray-700 text-white placeholder-gray-400'
                        : 'bg-gray-50 border-gray-300 text-gray-900 placeholder-gray-500'
                    } focus:outline-none focus:ring-2 focus:ring-blue-500`}
                  />
                  {isSearching && (
                    <Loader2 className="absolute right-3 top-1/2 -translate-y-1/2 w-5 h-5 text-blue-500 animate-spin" />
                  )}
                </div>
              </div>

              {/* Search Results */}
              <div className="overflow-y-auto h-[calc(100%-120px)]">
                {searchResults.length === 0 && searchQuery.length >= 3 && !isSearching && (
                  <div className={`p-4 text-center ${isDark ? 'text-gray-400' : 'text-gray-500'}`}>
                    Hech narsa topilmadi
                  </div>
                )}

                {searchQuery.length > 0 && searchQuery.length < 3 && (
                  <div className={`p-4 text-center ${isDark ? 'text-gray-400' : 'text-gray-500'}`}>
                    Kamida 3 ta harf kiriting...
                  </div>
                )}

                {searchResults.map((result) => (
                  <motion.button
                    key={result.id}
                    whileTap={{ scale: 0.98 }}
                    onClick={() => handleLocationSelect(result.coordinates, result.name)}
                    className={`w-full p-4 border-b flex items-start gap-3 hover:bg-opacity-50 transition-colors ${
                      isDark
                        ? 'border-gray-800 hover:bg-gray-800'
                        : 'border-gray-200 hover:bg-gray-50'
                    }`}
                  >
                    <div className={`p-2 rounded-full ${isDark ? 'bg-gray-800' : 'bg-blue-50'}`}>
                      <MapPin className={`w-5 h-5 ${isDark ? 'text-blue-400' : 'text-blue-600'}`} />
                    </div>
                    <div className="flex-1 text-left">
                      <div className={`font-medium ${isDark ? 'text-white' : 'text-gray-900'}`}>
                        {result.name}
                      </div>
                      <div className={`text-sm ${isDark ? 'text-gray-400' : 'text-gray-500'}`}>
                        {result.address}
                      </div>
                    </div>
                  </motion.button>
                ))}
              </div>
            </motion.div>
          </>
        )}
      </AnimatePresence>

      {/* Tanlangan joy nomi - haritada ko'rsatish */}
      <AnimatePresence>
        {selectedLocationName && (
          <motion.div
            initial={{ opacity: 0, scale: 0.8, y: -20 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.8, y: -20 }}
            transition={{ type: 'spring', damping: 15, stiffness: 300 }}
            className="fixed top-24 left-1/2 -translate-x-1/2 z-[100] pointer-events-none"
          >
            <div className={`px-6 py-4 rounded-2xl shadow-2xl backdrop-blur-xl border-2 ${
              isDark
                ? 'bg-gray-900/95 border-blue-500 text-white'
                : 'bg-white/95 border-blue-500 text-gray-900'
            }`}>
              <div className="flex items-center gap-3">
                <motion.div
                  animate={{ scale: [1, 1.2, 1] }}
                  transition={{ duration: 1, repeat: Infinity }}
                >
                  <MapPin className="w-6 h-6 text-blue-500" />
                </motion.div>
                <div>
                  <div className="text-xs text-gray-500 uppercase tracking-wide mb-0.5">
                    Joylashuv
                  </div>
                  <div className="text-lg font-bold tracking-wide">
                    {selectedLocationName}
                  </div>
                </div>
              </div>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </>
  );
}
