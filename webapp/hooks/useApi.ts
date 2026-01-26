import { useEffect } from 'react';
import { useAppStore } from '../store';
import { apiService } from '../services/api';
import type { User } from '../types';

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

  // Joylashuvni yangilash
  const updateLocation = async (latitude: number, longitude: number) => {
    try {
      const success = await apiService.updateLocation(latitude, longitude);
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

      // Current user va friends ni ajratish
      const userId = apiService.getUserId()?.toString();
      const currentUserData = locations.find((loc) => loc.id === userId);
      const friendsData = locations.filter((loc) => loc.id !== userId);

      if (currentUserData) {
        setCurrentUser(currentUserData);
      }

      useAppStore.setState({ users: friendsData });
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

  // Real-time location tracking (har 30 sekundda)
  useEffect(() => {
    const interval = setInterval(() => {
      loadAllLocations();
    }, 30000); // 30 sekund

    // Dastlab ma'lumotlarni yuklash
    loadAllLocations();

    return () => clearInterval(interval);
  }, []);

  return {
    loadFriends,
    updateLocation,
    loadAllLocations,
    requestAndSendLocation,
  };
}
