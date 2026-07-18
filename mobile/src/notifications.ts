// Push notification registration via expo-notifications
// On web: noop (web push not supported in this eval build)

import { Platform } from 'react-native';
import * as SecureStore from './storage';
import { api } from './api';

const TOKEN_KEY = 'undating_push_token';

// On web, notifications are not available -- return null silently
export async function registerForPushNotifications(): Promise<string | null> {
  if (Platform.OS === 'web') {
    return null;
  }

  // Dynamically import so web doesn't try to load the native module
  const Notifications = await import('expo-notifications');
  const existing = await SecureStore.getItem(TOKEN_KEY);
  if (existing) return existing;

  try {
    const { status } = await Notifications.requestPermissionsAsync();
    if (status !== 'granted') return null;

    const token = (await Notifications.getExpoPushTokenAsync()).data;
    await SecureStore.setItem(TOKEN_KEY, token);

    try {
      await api.registerDevice(token, Platform.OS);
    } catch {
      // Backend might not be reachable -- token saved for retry
    }

    return token;
  } catch {
    return null;
  }
}

// Configure notification handler (no-op on web)
if (Platform.OS !== 'web') {
  try {
    const Notifications = require('expo-notifications');
    Notifications.setNotificationHandler({
      handleNotification: async () => ({
        shouldShowAlert: true,
        shouldPlaySound: true,
        shouldSetBadge: false,
      }),
    });
  } catch {
    // Module not available
  }
}
