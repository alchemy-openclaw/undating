// Cross-platform secure storage
// On native: uses expo-secure-store (Keychain/Keystore)
// On web: falls back to localStorage (not secure, but functional for dev/eval)

import { Platform } from 'react-native';

let SecureStore: any = null;
if (Platform.OS !== 'web') {
  // Dynamically require so web doesn't try to load the native module
  try {
    SecureStore = require('expo-secure-store');
  } catch {
    // Module not installed -- will use localStorage fallback
  }
}

export async function getItem(key: string): Promise<string | null> {
  if (SecureStore) {
    return await SecureStore.getItemAsync(key);
  }
  if (typeof localStorage !== 'undefined') {
    return localStorage.getItem(key);
  }
  return null;
}

export async function setItem(key: string, value: string): Promise<void> {
  if (SecureStore) {
    await SecureStore.setItemAsync(key, value);
  } else if (typeof localStorage !== 'undefined') {
    localStorage.setItem(key, value);
  }
}

export async function deleteItem(key: string): Promise<void> {
  if (SecureStore) {
    await SecureStore.deleteItemAsync(key);
  } else if (typeof localStorage !== 'undefined') {
    localStorage.removeItem(key);
  }
}
