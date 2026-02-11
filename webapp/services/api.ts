// Telegram Web App SDK types
declare global {
  interface Window {
    Telegram?: {
      WebApp: {
        initData: string;
        initDataUnsafe: {
          user?: {
            id: number;
            first_name: string;
            last_name?: string;
            username?: string;
            language_code?: string;
          };
          query_id?: string;
          auth_date?: number;
          hash?: string;
        };
        ready: () => void;
        expand: () => void;
        close: () => void;
        MainButton: {
          text: string;
          color: string;
          textColor: string;
          isVisible: boolean;
          isActive: boolean;
          show: () => void;
          hide: () => void;
          enable: () => void;
          disable: () => void;
          onClick: (callback: () => void) => void;
        };
      };
    };
  }
}

const API_BASE_URL = import.meta.env.VITE_API_URL || 'http://localhost:8080/api';

interface LocationData {
  lat: number;
  lng: number;
  lastUpdated?: Date;
}

interface UserData {
  id: string;
  name: string;
  avatar: string;
  status: 'online' | 'offline' | 'moving';
  role: 'parent' | 'child' | 'friend';
  location?: LocationData;
}

class ApiService {
  private initData: string;
  private userId: number | null = null;

  constructor() {
    // Telegram Web App SDK dan ma'lumot olish
    if (window.Telegram?.WebApp) {
      const tg = window.Telegram.WebApp;
      this.initData = tg.initData;

      // Foydalanuvchi ID sini olish
      if (tg.initDataUnsafe.user) {
        this.userId = tg.initDataUnsafe.user.id;
      }

      // Web App ni tayyor holatga keltirish
      tg.ready();
      tg.expand();
    } else {
      // Development rejim uchun test ma'lumotlari
      this.initData = '';
      this.userId = 1963387831; // Test user ID
      console.warn('Telegram Web App SDK topilmadi. Development rejimda ishlayapti.');
      console.log('Test user ID:', this.userId);
    }
  }

  /**
   * Foydalanuvchi ma'lumotlarini olish
   */
  async getUserInfo(): Promise<UserData | null> {
    try {
      const response = await fetch(`${API_BASE_URL}/user/info`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          user_id: this.userId,
          init_data: this.initData,
        }),
      });

      if (!response.ok) {
        throw new Error('Failed to fetch user info');
      }

      const data = await response.json();
      return data;
    } catch (error) {
      console.error('Error fetching user info:', error);
      return null;
    }
  }

  /**
   * Do'stlar ro'yxatini olish
   */
  async getFriendsList(): Promise<UserData[]> {
    try {
      const response = await fetch(`${API_BASE_URL}/friends/list`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          user_id: this.userId,
        }),
      });

      if (!response.ok) {
        throw new Error('Failed to fetch friends list');
      }

      const data = await response.json();
      return data.friends || [];
    } catch (error) {
      console.error('Error fetching friends list:', error);
      return [];
    }
  }

  /**
   * Joylashuvni yangilash (battery bilan)
   */
  async updateLocation(latitude: number, longitude: number, battery?: number): Promise<boolean> {
    try {
      const response = await fetch(`${API_BASE_URL}/location/update`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          user_id: this.userId,
          latitude,
          longitude,
          battery: battery !== undefined ? battery : null,
        }),
      });

      if (!response.ok) {
        throw new Error('Failed to update location');
      }

      const data = await response.json();
      return data.success;
    } catch (error) {
      console.error('Error updating location:', error);
      return false;
    }
  }

  /**
   * Foydalanuvchi 24 soatlik joylashuv tarixini olish
   */
  async getLocationHistory(userId: number, hours: number = 24): Promise<any[]> {
    try {
      const response = await fetch(`${API_BASE_URL}/location/history`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          user_id: userId,
          hours,
        }),
      });

      if (!response.ok) {
        throw new Error('Failed to fetch location history');
      }

      const data = await response.json();
      return data.history || [];
    } catch (error) {
      console.error('Error fetching location history:', error);
      return [];
    }
  }

  /**
   * Barcha joylashuvlarni olish
   */
  async getAllLocations(): Promise<UserData[]> {
    try {
      const response = await fetch(`${API_BASE_URL}/locations/all`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          user_id: this.userId,
        }),
      });

      if (!response.ok) {
        throw new Error('Failed to fetch locations');
      }

      const data = await response.json();
      return data.locations || [];
    } catch (error) {
      console.error('Error fetching locations:', error);
      return [];
    }
  }

  /**
   * Telegram Web App SDK orqali joylashuvni olish
   */
  async requestLocation(): Promise<{ latitude: number; longitude: number } | null> {
    return new Promise((resolve) => {
      if (navigator.geolocation) {
        navigator.geolocation.getCurrentPosition(
          (position) => {
            console.log('New location obtained:', position.coords.latitude, position.coords.longitude);
            resolve({
              latitude: position.coords.latitude,
              longitude: position.coords.longitude,
            });
          },
          (error) => {
            console.error('Error getting location:', error);
            resolve(null);
          },
          {
            enableHighAccuracy: true, // GPS ishlatish
            maximumAge: 0, // Keshdan foydalanmaslik - har doim yangi
            timeout: 10000, // 10 soniya timeout
          }
        );
      } else {
        console.error('Geolocation is not supported');
        resolve(null);
      }
    });
  }

  /**
   * User ID ni olish
   */
  getUserId(): number | null {
    return this.userId;
  }

  /**
   API URL ni olish
   **/
  get apiUrl(): string {
    return API_BASE_URL;
  }

  /**
   * Telegram Web App SDK mavjudligini tekshirish
   */
  isTelegramWebApp(): boolean {
    return !!window.Telegram?.WebApp;
  }
}

// Singleton instance
export const apiService = new ApiService();
