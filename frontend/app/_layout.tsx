import { Stack, router, useSegments, useRootNavigationState } from 'expo-router';
import { AuthProvider, useAuth } from '../contexts/AuthContext';
import { useEffect, useState } from 'react';
import { View, ActivityIndicator, Text } from 'react-native';
import * as SplashScreen from 'expo-splash-screen';

SplashScreen.preventAutoHideAsync();

function AuthGuard({ children }: { children: React.ReactNode }) {
  const { user, loading } = useAuth();
  const segments = useSegments();
  const navigationState = useRootNavigationState();
  const [ready, setReady] = useState(false);

  useEffect(() => {
    // Wait for auth to load and navigator to be ready
    if (loading || !navigationState?.key) return;

    // Hide splash screen once we have navigation ready
    SplashScreen.hideAsync().catch(() => {});

    const inAuthScreen = segments[0] === 'auth';
    const inTabs = segments[0] === '(tabs)';

    if (user && inAuthScreen) {
      router.replace('/(tabs)');
    } else if (!user && inTabs) {
      router.replace('/auth');
    } else if (!user && !inAuthScreen) {
      router.replace('/auth');
    }

    setReady(true);
  }, [user, loading, segments, navigationState?.key]);

  // Show loading indicator while auth is loading
  if (loading || !ready) {
    return (
      <View style={{ flex: 1, alignItems: 'center', justifyContent: 'center', backgroundColor: '#007AFF' }}>
        <Text style={{ fontSize: 48, marginBottom: 16 }}>🏛️</Text>
        <Text style={{ fontSize: 28, fontWeight: '800', color: 'white', marginBottom: 8 }}>CivicApp</Text>
        <Text style={{ fontSize: 14, color: 'rgba(255,255,255,0.8)', marginBottom: 32 }}>Loading...</Text>
        <ActivityIndicator size="large" color="white" />
      </View>
    );
  }

  return <>{children}</>;
}

export default function RootLayout() {
  return (
    <AuthProvider>
      <AuthGuard>
        <Stack screenOptions={{ headerShown: false }}>
          <Stack.Screen name="(tabs)" />
          <Stack.Screen name="auth" />
          <Stack.Screen name="issue/[id]" options={{ presentation: 'card' }} />
        </Stack>
      </AuthGuard>
    </AuthProvider>
  );
}