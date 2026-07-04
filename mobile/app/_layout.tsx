import React, { useEffect } from 'react';
import { Stack } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { colors } from '../src/theme';
import { registerForPushNotifications } from '../src/notifications';
import { startLocationTracking } from '../src/location';

export default function RootLayout() {
  useEffect(() => {
    registerForPushNotifications().catch(() => {});
    startLocationTracking().catch(() => {});
  }, []);

  return (
    <>
      <StatusBar style="light" />
      <Stack
        screenOptions={{
          headerShown: false,
          contentStyle: { backgroundColor: colors.bg },
        }}
      >
        <Stack.Screen name="onboarding" />
        <Stack.Screen name="(tabs)" />
        <Stack.Screen name="undate/[id]" />
        <Stack.Screen name="feedback/[id]" />
        <Stack.Screen name="safety" />
      </Stack>
    </>
  );
}
