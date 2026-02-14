import { useEffect } from 'react';
import { useAppStore } from '../store';
import { apiService } from '../services/api';
import type { User } from '../types';
import { calculateDistance, getBatteryLevel } from '../utils/location';

/**
 * API bilan ishlash uchun custom hook
 */
export function useApi() {
  const { setCurrentUser, users } = useAppStore();

  // Ilova yuklanganda foydalanuvchi ma'lumotlarini olish
  useEffect(() => {
    const initializeUser = async () => {
      try {
        const userData = await apiService.getUserInfo();
        if (userData) {
          setCurrentUser(userData);
        }
      } catch (error) {
        console.error('Failed to initialize user:', error);
      }
    };

    initializeUser();
  }, [setCurrentUser]);

  // Do'stlar ro'yxatini olish
  const loadFriends = async () => {
    try {
      const friends = await apiService.getFriendsList();
      useAppStore.setState({ users: friends });
    } catch (error) {
      console.error('Failed to load friends:', error);
    }
  };

  // Joylashuvni yangilash (battery bilan)
  const updateLocation = async (latitude: number, longitude: number) => {
    try {
      // Battery level olish
      const battery = await getBatteryLevel();

      const success = await apiService.updateLocation(latitude, longitude, battery || undefined);
      if (success) {
        // Current user joylashuvini yangilash
        const { currentUser } = useAppStore.getState();
        if (currentUser) {
          useAppStore.setState({
            currentUser: {
              ...currentUser,
              location: {
                lat: latitude,
                lng: longitude,
                lastUpdated: new Date(),
              },
              battery: battery || undefined,
            },
          });
        }
      }
      return success;
    } catch (error) {
      console.error('Failed to update location:', error);
      return false;
    }
  };

  // Barcha joylashuvlarni olish
  const loadAllLocations = async () => {
    try {
      const locations = await apiService.getAllLocations();
      console.log('📍 API dan kelgan locations:', locations);

      // Current user va friends ni ajratish
      const userId = apiService.getUserId()?.toString();
      console.log('👤 Current user ID:', userId);

      const currentUserData = locations.find((loc) => loc.id === userId);
      const friendsData = locations.filter((loc) => loc.id !== userId);

      console.log('👤 Current user data:', currentUserData);
      console.log('👥 Friends data:', friendsData);

      // Battery level olish (faqat current user uchun)
      const batteryLevel = await getBatteryLevel();

      // Current user locationini FAQAT agar hozirgi location null bo'lsa update qilish
      const { currentUser } = useAppStore.getState();
      if (currentUserData && !currentUser?.location) {
        setCurrentUser({
          ...currentUserData,
          battery: batteryLevel || undefined
        });
      }

      // Distance hisoblash (current user va friends orasida)
      const friendsWithDistance = friendsData.map(friend => {
        if (currentUserData?.location && friend.location) {
          const distance = calculateDistance(
            currentUserData.location.lat,
            currentUserData.location.lng,
            friend.location.lat,
            friend.location.lng
          );
          return { ...friend, distance };
        }
        return friend;
      });

      console.log('✅ Friends with distance:', friendsWithDistance);
      useAppStore.setState({ users: friendsWithDistance });
    } catch (error) {
      console.error('Failed to load locations:', error);
    }
  };

  // Joylashuvni olish va yuborish
  const requestAndSendLocation = async () => {
    try {
      const location = await apiService.requestLocation();
      if (location) {
        const success = await updateLocation(location.latitude, location.longitude);
        return success;
      }
      return false;
    } catch (error) {
      console.error('Failed to request location:', error);
      return false;
    }
  };

  // Real-time location tracking (har 5 sekundda - yuqori aniqlik)
  useEffect(() => {
    // Dastlab ma'lumotlarni yuklash
    loadAllLocations();

    // Har 5 sekundda yangilash
    const interval = setInterval(() => {
      loadAllLocations();
    }, 5000); // 5 sekund - real-time tracking

    return () => clearInterval(interval);
  }, []);

  // Avtomatik joylashuv kuzatuvi - FAQAT mobil qurilmalar uchun
  useEffect(() => {
    let watchId: number | null = null;

    // Mobil qurilmani aniqlash
    const isMobile = /Android|webOS|iPhone|iPad|iPod|BlackBerry|IEMobile|Opera Mini/i.test(navigator.userAgent);

    const startWatching = () => {
      // FAQAT mobil qurilmalarda location tracking
      if (!isMobile) {
        console.log('Desktop qurilma - location tracking o\'chirilgan');
        return;
      }

      if (navigator.geolocation) {
        console.log('Mobil qurilma - location tracking yoqildi');
        // watchPosition - foydalanuvchi harakatlansa avtomatik yangilanadi
        watchId = navigator.geolocation.watchPosition(
          (position) => {
            // Joylashuvni avtomatik serverga yuborish
            updateLocation(position.coords.latitude, position.coords.longitude);
          },
          (error) => {
            console.error('Geolocation watch error:', error);
          },
          {
            enableHighAccuracy: true, // GPS va Wi-Fi ishlatish
            maximumAge: 0, // Har doim yangi ma'lumot
            timeout: 5000, // 5 soniya timeout
          }
        );
      }
    };

    startWatching();

    // Cleanup
    return () => {
      if (watchId !== null) {
        navigator.geolocation.clearWatch(watchId);
      }
    };
  }, []);

  return {
    loadFriends,
    updateLocation,
    loadAllLocations,
    requestAndSendLocation,
  };
}
