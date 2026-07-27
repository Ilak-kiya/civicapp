import { Redirect } from 'expo-router';

export default function Index() {
  // Redirect to tabs - AuthGuard in _layout.tsx handles auth routing
  return <Redirect href="/(tabs)" />;
}