import React, { useEffect } from 'react';
import { Platform } from 'react-native';
import { Stack } from 'expo-router';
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
      {Platform.OS !== 'web' && (
        // expo-status-bar doesn't work on web
        <React.Suspense fallback={null}>
          {(() => {
            const { StatusBar } = require('expo-status-bar');
            return <StatusBar style="light" />;
          })()}
        </React.Suspense>
      )}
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
