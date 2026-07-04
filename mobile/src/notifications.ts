// Push notification registration via expo-notifications

import * as Notifications from 'expo-notifications';
import * as SecureStore from 'expo-secure-store';
import { Platform } from 'react-native';
import { api } from './api';

const TOKEN_KEY='undati...oken';

Notifications.setNotificationHandler({
  handleNotification: async () => ({
    shouldShowAlert: true,
    shouldPlaySound: true,
    shouldSetBadge: false,
  }),
});

export async function registerForPushNotifications(): Promise<string | null> {
  const existing = await SecureStore.getItemAsync(TOKEN_KEY);
  if (existing) return existing;

  const { status } = await Notifications.requestPermissionsAsync();
  if (status !== 'granted') return null;

  const token = (await Notifications.getExpoPushTokenAsync()).data;
  await SecureStore.setItemAsync(TOKEN_KEY, token);

  try {
    await api.registerDevice(token, Platform.OS);
  } catch {
    // Backend might not be reachable -- token saved for retry
  }

  return token;
}
