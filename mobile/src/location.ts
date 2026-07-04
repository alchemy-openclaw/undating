// Location tracking via expo-location

import * as Location from 'expo-location';
import { api } from './api';

let subscription: Location.LocationSubscription | null = null;

export async function requestLocationPermission(): Promise<boolean> {
  const { status } = await Location.requestForegroundPermissionsAsync();
  return status === 'granted';
}

export async function requestBackgroundPermission(): Promise<boolean> {
  const { status } = await Location.requestBackgroundPermissionsAsync();
  return status === 'granted';
}

export async function getCurrentLocation(): Promise<Location.LocationObject | null> {
  try {
    return await Location.getCurrentPositionAsync({
      accuracy: Location.Accuracy.Balanced,
    });
  } catch {
    return null;
  }
}

export async function startLocationTracking(): Promise<void> {
  if (subscription) return;

  const granted = await requestLocationPermission();
  if (!granted) return;

  subscription = await Location.watchPositionAsync(
    {
      accuracy: Location.Accuracy.Balanced,
      timeInterval: 30000, // 30s
      distanceInterval: 50, // 50m
    },
    async (location) => {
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
    subscription.remove();
    subscription = null;
  }
}
