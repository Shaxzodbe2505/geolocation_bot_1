/**
 * Location utility functions
 */

/**
 * Calculate distance between two coordinates using Haversine formula
 * @param lat1 Latitude of point 1
 * @param lon1 Longitude of point 1
 * @param lat2 Latitude of point 2
 * @param lon2 Longitude of point 2
 * @returns Distance in meters
 */
export function calculateDistance(
  lat1: number,
  lon1: number,
  lat2: number,
  lon2: number
): number {
  const R = 6371e3; // Earth radius in meters
  const φ1 = (lat1 * Math.PI) / 180;
  const φ2 = (lat2 * Math.PI) / 180;
  const Δφ = ((lat2 - lat1) * Math.PI) / 180;
  const Δλ = ((lon2 - lon1) * Math.PI) / 180;

  const a =
    Math.sin(Δφ / 2) * Math.sin(Δφ / 2) +
    Math.cos(φ1) * Math.cos(φ2) * Math.sin(Δλ / 2) * Math.sin(Δλ / 2);
  const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));

  return R * c; // Distance in meters
}

/**
 * Format distance for display
 * @param meters Distance in meters
 * @returns Formatted string (e.g., "2.5 km" or "350 m")
 */
export function formatDistance(meters: number): string {
  if (meters < 1000) {
    return `${Math.round(meters)} m`;
  }
  return `${(meters / 1000).toFixed(1)} km`;
}

/**
 * Get battery level from Browser API
 * @returns Battery level percentage (0-100) or null if not available
 */
export async function getBatteryLevel(): Promise<number | null> {
  try {
    // @ts-ignore - Battery API is experimental
    if ('getBattery' in navigator) {
      // @ts-ignore
      const battery = await navigator.getBattery();
      return Math.round(battery.level * 100);
    }
    return null;
  } catch (error) {
    console.error('Battery API not available:', error);
    return null;
  }
}

/**
 * Get battery color based on level
 * @param level Battery level percentage (0-100)
 * @returns Color string
 */
export function getBatteryColor(level: number): string {
  if (level > 60) return '#10b981'; // green
  if (level > 20) return '#f59e0b'; // orange
  return '#ef4444'; // red
}

/**
 * Get battery icon based on level
 * @param level Battery level percentage (0-100)
 * @returns Battery icon emoji
 */
export function getBatteryIcon(level: number): string {
  if (level > 80) return '🔋';
  if (level > 60) return '🔋';
  if (level > 40) return '🔋';
  if (level > 20) return '🪫';
  return '🪫';
}
