// Location tracking via expo-location
// On web: uses navigator.geolocation

import { Platform } from 'react-native';
import { api } from './api';

let subscription: any = null;

export async function requestLocationPermission(): Promise<boolean> {
  if (Platform.OS === 'web') {
    return 'geolocation' in navigator;
  }
  const Location = await import('expo-location');
  const { status } = await Location.requestForegroundPermissionsAsync();
  return status === 'granted';
}

export async function requestBackgroundPermission(): Promise<boolean> {
  if (Platform.OS === 'web') {
    return false; // No background location on web
  }
  const Location = await import('expo-location');
  const { status } = await Location.requestBackgroundPermissionsAsync();
  return status === 'granted';
}

export async function getCurrentLocation(): Promise<{ coords: { latitude: number; longitude: number } } | null> {
  try {
    if (Platform.OS === 'web') {
      if (!('geolocation' in navigator)) return null;
      return new Promise((resolve) => {
        navigator.geolocation.getCurrentPosition(
          (pos) => resolve({ coords: { latitude: pos.coords.latitude, longitude: pos.coords.longitude } }),
          () => resolve(null),
          { enableHighAccuracy: false, timeout: 10000 }
        );
      });
    }
    const Location = await import('expo-location');
    return await Location.getCurrentPositionAsync({
      accuracy: Location.Accuracy.Balanced,
    });
  } catch {
    return null;
  }
}

export async function startLocationTracking(): Promise<void> {
  if (subscription) return;

  if (Platform.OS === 'web') {
    // On web, poll geolocation every 30s
    if (!('geolocation' in navigator)) return;
    const sendLocation = async () => {
      navigator.geolocation.getCurrentPosition(
        async (pos) => {
          try {
            await api.updateLocation(pos.coords.latitude, pos.coords.longitude);
          } catch {
            // Silent fail
          }
        },
        () => {},
        { enableHighAccuracy: false, timeout: 10000 }
      );
    };
    sendLocation(); // Send immediately
    subscription = setInterval(sendLocation, 30000);
    return;
  }

  const granted = await requestLocationPermission();
  if (!granted) return;

  const Location = await import('expo-location');
  subscription = await Location.watchPositionAsync(
    {
      accuracy: Location.Accuracy.Balanced,
      timeInterval: 30000,
      distanceInterval: 50,
    },
    async (location: any) => {
      try {
        await api.updateLocation(location.coords.latitude, location.coords.longitude);
      } catch {
        // Silent fail -- will retry on next update
      }
    }
  );
}

export async function stopLocationTracking(): Promise<void> {
  if (subscription) {
    if (Platform.OS === 'web') {
      clearInterval(subscription);
    } else {
      subscription.remove();
    }
    subscription = null;
  }
}
